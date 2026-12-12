"""Train an optional GPT reader to reproduce a retrieved Turkish quotation.
The upstream retriever chooses the passage. This task scores copying, not factual correctness.
Run after train_civil.py. Browser checks exact correspondence and can always show the original.
"""
import argparse
import json
import random
import re
import torch
from train_civil import EVAL, OUT, ROOT, key
from train_transformer_chat import (E, T, Turn, EOS, ANSWER_LIMIT, sha256, json_file_hash,
                                    read_export, prompt_ids, pack, twin_of, unpack_weights, fit)

OUTPUT = OUT.with_name("transformer-quotation.js")


def examples(tok, context):
    rng = random.Random(122)
    heldout = {key(title) for title, _ in json.loads(EVAL.read_text(encoding="utf8"))["unseen"]}
    parts = {"train": [], "validation": []}
    seen = set()

    def add(sentence, topic):
        sentence = " ".join(sentence.split())
        if sentence in seen or not sentence.endswith((".", "?", "!")):
            return
        answer = tok.encode(sentence) + [EOS]
        if len(answer) > ANSWER_LIMIT or len(answer) < 8 or 1 in answer:
            return
        seen.add(sentence)
        split = "validation" if rng.random() < .06 else "train"
        # The model copies diverse spans, independent of the question wording.
        forms = ["{} konusunu açıklar mısın?", "Bana {} hakkında bilgi verir misin?", "{} hakkında kısa bir açıklama yaz.",
                 "Bu kavramı açıklayan cümle hangisi?", "Bu ne demek?", "İlgili ifadeyi bul.", "Kaynağı oku."]
        for template in rng.sample(forms, 1 if split == "validation" else 2):
            question = template.format(topic)
            text = f"Metin: {sentence} {question}"
            prompt = prompt_ids(tok, text)
            if 1 in prompt or len(prompt) + len(answer) > context:
                continue
            parts[split].append(Turn(topic, text, sentence, prompt, answer))

    for path in sorted((ROOT / "corpus").glob("*/*terim*.md")):
        for title, paragraph in re.findall(r"^\*\*([^*\n]+)\*\*\s*([^\n]+)", path.read_text(encoding="utf8"), re.M):
            title = title.rstrip(".")
            if key(title) in heldout:
                continue
            for sentence in re.split(r"(?<=[.!?])\s+", paragraph):
                add(sentence, title)
    assert not set(tuple(t.answer) for t in parts["train"]).intersection(tuple(t.answer) for t in parts["validation"])
    return parts


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check", action="store_true")
    p.add_argument("--steps", type=int, default=2200)
    p.add_argument("--eval-every", type=int, default=200)
    p.add_argument("--device", choices=("cuda", "cpu"), default="cuda" if torch.cuda.is_available() else "cpu")
    p.add_argument("--seed", type=int, default=50)
    p.add_argument("--batch", type=int, default=32)
    p.add_argument("--lr", type=float, default=0.0006)
    args = p.parse_args()
    torch.set_num_threads(3)
    gpt = read_export()["gpt"]
    settings = T.settings(**gpt["settings"])
    settings["dropout"] = 0.025
    tok = T.Tokenizer(gpt["chars"], gpt["merges"])
    parts = examples(tok, settings["context"])
    hashes = {"parent": json_file_hash(OUT),
              "splits": sha256(json.dumps({k: [(t.prompt,t.answer) for t in v] for k,v in parts.items()}).encode())}
    if args.check:
        assert json.loads(OUTPUT.read_text(encoding="utf8").split(" = ",1)[1].rstrip(";\n"))["training"]["hashes"] == hashes
        print("Quotation checkpoint parent and splits verified")
        return
    numbers = unpack_weights(json.loads(OUT.read_text(encoding="utf8").split(" = ",1)[1].rstrip(";\n"))["weights"])
    model = twin_of(lambda dtype: T.GPT(len(tok.vocab), settings, E.Rand(0), dtype), numbers)
    state, step, history = fit(model.float().to(args.device), parts, args)
    packed, _ = pack({name: state[name] for name in numbers})
    training = dict(hashes=hashes, steps=args.steps, selected=step, train=len(parts["train"]),
                    validation=len(parts["validation"]), history=history,
                    seed=args.seed, batch=args.batch, lr=args.lr, dropout=settings["dropout"])
    payload = json.dumps(dict(version=1, training=training, weights=packed), separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    tmp = OUTPUT.with_suffix(".pending.tmp")
    tmp.write_text('(window.__AI_DATA__ ||= {})["transformer-quotation"] = ' + payload + ';\n', encoding="utf8", newline="\n")
    tmp.replace(OUTPUT)
    print("Saved", OUTPUT, "selected", step)


if __name__ == "__main__":
    main()
