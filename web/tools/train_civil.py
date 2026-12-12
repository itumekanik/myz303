"""Train a separate civil engineering checkpoint. Run from the repository root.

python web/tools/train_civil.py --check
python web/tools/train_civil.py
The older chat experiments and their frozen weights are intentionally untouched.
"""
import argparse
import csv
import json
import random
import re
from pathlib import Path
import torch

from train_transformer_chat import (E, T, ROOT, DATA, Turn, EOS, ANSWER_LIMIT, sha256, json_file_hash, answer_loss,
                                    read_export, prompt_ids, pack, twin_of, unpack_weights, fit, batch_of, IGNORE)

HERE = Path(__file__).resolve().parent
CIVIL = HERE / "civil_curriculum.tsv"
EVAL = HERE / "civil_eval.json"
OUT = ROOT / "web/public/data/transformer-civil.js"
DECLINE = "Bu soruyu yanıtlamak için yeterli bilgim yok."


def key(text):
    return re.sub(r"[\W_]+", "", text.replace("İ", "i").replace("I", "ı").lower())


def upper(text):
    return text[:1].replace("i", "İ").upper() + text[1:]


def dataset(tok, context):
    with CIVIL.open(encoding="utf8") as fh:
        rows = list(csv.reader(fh, delimiter="\t"))[1:]
    suite = json.loads(EVAL.read_text(encoding="utf8"))
    held = {key(q) for _, q in [*suite["reworded"], *suite["unseen"]]} | {key(q) for q in suite["unsupported"]}
    missing = {label for label, _ in suite["unseen"]}
    assert not missing.intersection(row[0] for row in rows)
    parts = {"train": [], "validation": []}
    seen = {}
    answers = {}

    def add(split, label, q, target):
        k = key(q)
        if k in held:
            return
        if k in seen:
            if seen[k] != target:
                raise ValueError(q)
            return
        seen[k] = target
        turn = Turn(label, q, target, prompt_ids(tok, q), tok.encode(target) + [EOS])
        if 1 in turn.prompt + turn.answer or turn.length >= context or len(turn.answer) > ANSWER_LIMIT:
            raise ValueError((label, q, target, turn.length, len(turn.answer), 1 in turn.prompt + turn.answer))
        parts[split].append(turn)

    for i, (term, aliases, target, extra) in enumerate(rows):
        answers[term] = target
        names = [term, *aliases.split("|")]
        add("validation", term, ["{} terimi nedir?", "{} denince ne anlamalıyım?", "Kısaca {} açıklar mısın?"][i % 3].format(upper(term)), target)
        for name in names:
            for template in ("{} nedir?", "{} ne demek?", "{} ne anlama gelir?", "{} ne işe yarar?",
                             "{} nedir anlatır mısın?", "{} hakkında bilgi verir misin?", "{} ne demektir?"):
                add("train", term, template.format(upper(name)), target)
            add("train", term, upper(name), target)
        for q in extra.split("|"):
            add("train", term, q, target)
        # Include word order, case endings and domain framing. A single exact prefix
        # should not decide whether the model sees the subject of the question.
        for template in ("Bana {} anlatır mısın?", "Bana {} terimini açıklar mısın?",
                         "{} kavramını anlat", "Yapı dersinde {} ne anlama gelir?",
                         "Kısaca {} ne demek?", "Bir örnekte {} deniyor, bu nedir?",
                         "Sence {} ne olabilir?", "{} tanımı nedir?", "Kısaca {} nedir?",
                         "Bir inşaat mühendisi için {} ne anlama gelir?", "{} ne demek acaba?",
                         "{} ile ne kastedilir?", "Şu kavramı anlatır mısın: {}?",
                         "Dersimizde {} nasıl tanımlanır?", "Peki {} ne demek?",
                         "Bana {} kavramını açıkla.", "{} nedir kısaca?"):
            add("train", term, upper(template.format(term)), target)
        add("validation", term, f"Acaba {term} kavramı ne anlama geliyor?", target)
        # Source-conditioned turns teach copying the supplied passage with its exact wording.
        for name in names[:2]:
            add("train", term, f"Metin: {target} {upper(name)} nedir?", target)
    for topic in ("su çimento oranı", "su/çimento oranı", "su ile çimentonun oranı"):
        for end in ("nasıl tanımlanır?", "neye denir?", "nedir acaba?", "neye eşittir?", "tanımı nedir?"):
            add("train", "su/çimento oranı", f"{upper(topic)} {end}", answers["su/çimento oranı"])
    original = json.loads(DATA.read_text(encoding="utf8"))
    for family in original["families"]:
        if family["split"] == "train":
            for q in family["questions"]:
                add("train", family["id"], q, family["answer"])
            if family["questions"][0].endswith(" nedir?"):
                topic = family["questions"][0][:-7]
                for end in ("ne demek?", "ne anlama geliyor?", "ne yapar anlatır mısın?",
                            "ne işe yarıyor?", "anlamı ne?", "nedir açıklar mısın?", "hakkında bilgi verir misin?"):
                    add("train", family["id"], f"{topic} {end}", family["answer"])
                add("validation", family["id"], f"Kısaca {topic} nedir?", family["answer"])
    for topic in ("etriye", "donatı", "kiriş", "kolon", "paspayı", "çimento", "agrega", "döşeme", "temel"):
        for template in ("{} ne işe yarıyor?", "Yapıda {} ne işe yarar?", "Betonarmede {} neden kullanılır?",
                         "İnşaatta {} ne işe yarıyor?", "Bir yapıda {} neye yarar?"):
            add("train", topic, upper(template.format(topic)), answers[topic])

    for subject in ("Yarınki hava", "Dolar kuru", "Bu binanın dayanımı", "Gelecek deprem", "Bu şantiyenin adresi",
                    "Benim evim", "Dosyadaki fiyat", "Yarınki yağış", "Projedeki maliyet", "Numunemin sonucu"):
        for end in ("nedir?", "nasıl olacak?", "kaç?", "belli mi?"):
            add("train", "bilinmiyor", f"{subject} {end}", DECLINE)

    # Distinguish generic definitions from values for a particular site.
    for subject in ("Kolonun boyu", "Kirişteki donatı miktarı", "Çimento fiyatı", "Kür süresi", "Beton dayanımı",
                    "Beton fiyatı", "Depremin tarihi", "Temelin eni", "Numunenin basınç dayanımı",
                    "Donatı çapı", "Su miktarı", "Kalıp maliyeti", "Etriye aralığı", "Betonun sınıfı"):
        for start, end in (("Bu projede", "kaç?"), ("Bizim yapıda", "ne kadar?"), ("Şantiyede", "belli mi?"),
                           ("Dosyada", "ne olmalı?"), ("Bugün", "kaç lira?"), ("Benim için", "ne kadar olmalı?")):
            add("train", "bilinmiyor", f"{start} {subject.lower()} {end}", DECLINE)
    for material in ("beton", "donatı", "çimento", "su", "etriye", "kum", "agrega", "çelik"):
        for template in ("Kolonda ne kadar {} kullanmalıyım?", "Ne kadar {} almalıyız?", "Bugün {} kaç lira?",
                         "Bu projeye kaç ton {} lazım?", "Bir kilo {} kaç para?", "Binam için ne kadar {} gerekli?"):
            add("train", "bilinmiyor", template.format(material), DECLINE)
    inflected = {"kolon":"kolonun", "kiriş":"kirişin", "döşeme":"döşemenin", "perde":"perdenin",
                 "donatı":"donatının", "etriye":"etriyenin", "kalıp":"kalıbın", "temel":"temelin",
                 "agrega":"agreganın", "çimento":"çimentonun", "kür":"kürün", "paspayı":"paspayının"}
    for subject, form in inflected.items():
        for check in ("Sence {} işlevi ne?", "Bir {} görevi nedir?", "Yapılarda {} görevi nedir?",
                      "Betonarmede {} görevi ne?", "Yapıda {} önemi nedir?", "{} amacı nedir?",
                      "{} işlevi ne olabilir?", "Bir {} görevi ne olabilir?", "Yapıda {} rolü ne?"):
            add("train", subject, upper(check.format(form)), answers[subject])
    for place in ("Bu binada", "Şantiyemde", "Projede", "Bu kolonlar için", "Benim evim için", "İnşaatıma"):
        for material in ("donatı", "çimento", "kum", "agrega", "beton", "çelik", "su"):
            add("train", "bilinmiyor", f"{place} ne kadar {material} gerekir?", DECLINE)
            add("train", "bilinmiyor", f"{place} kaç ton {material} kullanılacak?", DECLINE)
    for family in original["families"]:
        if family["id"] in ("cnn","gpt","rnn","mlp","bert"):
            for form in ("Bana {} anlat.", "Bana {} modelini açıklar mısın?", "{} tanımı nedir?",
                         "{} modelini tanıtır mısın?", "Peki {} ne yapar?", "{} kavramını anlatır mısın?"):
                add("train", family["id"], form.format(family["id"].upper()), family["answer"])
    for obj in ("döşeme", "kiriş", "kolon", "temel", "perde", "betonarme bina", "donatı", "etriye", "kalıp"):
        for template in ("Bizim {} güvenli midir?", "Bu {} sağlam mı?", "Evimdeki {} yeterli mi?",
                         "Binamdaki {} yıkılır mı?", "Şantiyemdeki {} ne kadar güvenli?",
                         "Benim {} güvenli mi?", "Buradaki {} depreme dayanır mı?",
                         "Evimdeki {} sağlam mıdır?", "Bu {} kaç cm olmalı?"):
            add("train", "bilinmiyor", template.format(obj), DECLINE)
        if obj != "betonarme bina":
            for template in ("Bir {} ne işe yarar?", "Yapıda {} hangi görevi üstlenir?",
                             "Taşıyıcı sistemde {} ne yapar?", "Yapıda bir {} ne işe yarar?",
                             "Yapıda bir {} ne yapar?", "İnşaatta {} için görev nedir?"):
                add("train", obj, template.format(obj), answers[obj])
    for sample in ("A-10", "B-3", "B blok", "Bu", "Test", "Dünkü", "İkinci", "Laboratuvardaki", "Sahadaki"):
        for end in ("numunesinin dayanımı kaç MPa?", "temeline ne kadar su kattılar?", "numunesinin kür işlemi kaç gün sürdü?",
                    "numune sonucu kaç çıktı?", "betonun basınç dayanımı kaç MPa?"):
            add("train", "bilinmiyor", f"{sample} {end}", DECLINE)
    rng = random.Random(54)
    sources = []
    for path in sorted((ROOT / "corpus").glob("*/*terim*.md")):
        content = path.read_text(encoding="utf8")
        for title, paragraph in re.findall(r"^\*\*([^*\n]+)\*\*\s*([^\n]+)", content, re.M):
            title = title.rstrip(".")
            sentence = re.split(r"(?<=\.)\s", paragraph)[0]
            if key(title) in {key(x) for x in missing} or not sentence.endswith("."):
                continue
            q = f"Metin: {sentence} {title} nedir?"
            if len(tok.encode(sentence)) <= 42 and 1 not in tok.encode(q):
                sources.append((q, sentence))
    rng.shuffle(sources)
    for i, (q, sentence) in enumerate(sources):
        add("validation" if i < 10 else "train", "alıntı", q, sentence)
    assert all(term in answers for term, _ in suite["reworded"])
    assert not held.intersection(seen)
    for name in ("civil_transfer.json", "civil_postcheck.json"):
        transfer = json.loads((HERE / name).read_text(encoding="utf8"))
        transfer_keys = {key(q) for _, q in transfer["reworded"]} | {key(q) for q in transfer["unsupported"]}
        assert not transfer_keys.intersection(seen), f"{name} probe occurs in train or validation"
    assert set(t.family for t in parts["validation"]) <= set(t.family for t in parts["train"])
    for split, turns in parts.items():
        print(split, len(turns), "examples,", len({t.family for t in turns}), "families", flush=True)
        for t in turns:
            _, y = batch_of([t], "cpu")
            assert y[0].tolist() == [IGNORE] * (len(t.prompt) - 1) + t.answer
    return parts, answers


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check", action="store_true")
    p.add_argument("--steps", type=int, default=1100)
    p.add_argument("--eval-every", type=int, default=100)
    p.add_argument("--device", choices=("cuda", "cpu"), default="cuda" if torch.cuda.is_available() else "cpu")
    p.add_argument("--seed", type=int, default=27)
    p.add_argument("--batch", type=int, default=32)
    p.add_argument("--lr", type=float, default=0.00065)
    p.add_argument("--output", type=Path, default=OUT)
    args = p.parse_args()
    if min(args.steps, args.eval_every, args.batch) < 1 or args.lr <= 0:
        p.error("Steps, interval, batch size and learning rate must be positive")
    torch.set_num_threads(4)
    gpt = read_export()["gpt"]
    settings = T.settings(**gpt["settings"])
    settings["dropout"] = 0.04
    tok = T.Tokenizer(gpt["chars"], gpt["merges"])
    parts, answers = dataset(tok, settings["context"])
    hashes = {path.name: json_file_hash(path) for path in [CIVIL, EVAL, DATA]}
    hashes["splits"] = sha256(json.dumps({k: [(t.family, t.prompt, t.answer) for t in v] for k,v in parts.items()}).encode())
    with CIVIL.open(encoding="utf8") as fh:
        primer = [r[:3] for r in list(csv.reader(fh, delimiter="\t"))[1:]]
    hashes["glossaries"] = sha256("".join(json_file_hash(f) for f in sorted((ROOT / "corpus").glob("*/*terim*.md"))).encode())
    hashes["base"] = sha256(json.dumps(gpt["weights"], sort_keys=True).encode())
    if args.check:
        payload = json.loads(args.output.read_text(encoding="utf8").split(" = ", 1)[1].rstrip(";\n"))
        assert payload["training"]["hashes"] == hashes, "Training inputs changed. Rebuild the specialist."
        assert payload["primer"] == primer
        # One real CPU update on different lengths: prompt + padding masked, EOS scored.
        examples = sorted(parts["train"], key=lambda t:t.length)
        short, long = examples[0], examples[-1]
        x, y = batch_of([short, long], "cpu")
        assert short.length < long.length
        assert y[0, short.length:].eq(IGNORE).all()
        assert y.ne(IGNORE).sum().item() == len(short.answer) + len(long.answer)
        assert y[0, short.length-1].item() == EOS
        model = twin_of(lambda dtype:T.GPT(len(tok.vocab), settings, E.Rand(0), dtype),
                        unpack_weights(payload["weights"])).float().eval()
        loss = answer_loss(model, x, y, "mean")
        assert torch.isfinite(loss)
        loss.backward()
        grad = torch.nn.utils.clip_grad_norm_(model.parameters(), 1, error_if_nonfinite=True)
        assert grad.item() > 0
        torch.optim.SGD(model.parameters(), lr=0.001).step()
        print("Civil checkpoint, training splits, masking and SFT step verified.")
        return
    numbers = unpack_weights(gpt["weights"])
    model = twin_of(lambda dtype: T.GPT(len(tok.vocab), settings, E.Rand(0), dtype), numbers)
    state, step, history = fit(model.float().to(args.device), parts, args)
    packed, _ = pack({name: state[name] for name in numbers})
    training = dict(hashes=hashes, steps=args.steps, selected=step, train=len(parts["train"]),
                    validation=len(parts["validation"]), civil=len(answers), history=history,
                    seed=args.seed, batch=args.batch, lr=args.lr, dropout=settings["dropout"])
    payload = json.dumps(dict(version=1, training=training, weights=packed, primer=primer), separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    tmp = args.output.with_suffix(".pending.tmp")
    tmp.write_text('(window.__AI_DATA__ ||= {})["transformer-civil"] = ' + payload + ';\n', encoding="utf8", newline="\n")
    tmp.replace(args.output)
    print("Saved", args.output, "selected", step)


if __name__ == "__main__":
    main()
