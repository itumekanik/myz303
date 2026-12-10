"""
Writes the data files of chapter 6 (tokenization and embeddings) from the corpus and Embeddings_Corpus.py:

  public/data/text-corpus.js       the corpus: every document's branch, kind, title and text, the Turkish ones and
                                   the English translations (gzip)
  public/data/text-models.js       word vectors trained by Embeddings_Corpus.py: skip-gram with two seeds and
                                   counting (PPMI + SVD), 8 bits per number, with their histories and the analogies
  tests/fixtures/text-parity.json  numbers computed here, which tests/unit/text.test.ts computes again with the
                                   TypeScript engine (web/src/engines/text)

Run from the repository root:
    python web/tools/export_text_assets.py
The trainings are kept in runs/embeddings/ and reused; a skip-gram training takes a few minutes on a CPU.
"""
import base64
import gzip
import hashlib
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
import Embeddings_Corpus as E  # noqa: E402

WEB = ROOT / "web"
OUT = WEB / "public" / "data"
RUNS = ROOT / E.RUNS
SEEDS = (0, 1)

# a : b :: c : d, written before the corpus (plan decision 10); the briefs asked the writers to use these pairs
ANALOGIES = [
    # Turkish suffixes: plural, genitive
    ("kolon", "kolonlar", "kiriş", "kirişler", "çoğul"),
    ("kiriş", "kirişin", "kolon", "kolonun", "tamlayan"),
    ("boru", "borular", "kanal", "kanallar", "çoğul"),
    ("boru", "borunun", "kanal", "kanalın", "tamlayan"),
    ("beton", "betonun", "donatı", "donatının", "tamlayan"),
    ("kiriş", "kirişler", "boru", "borular", "çoğul, dallar arası"),
    ("taşıt", "taşıtlar", "otobüs", "otobüsler", "çoğul"),
    ("profil", "profiller", "kolon", "kolonlar", "çoğul"),
    ("tuğla", "tuğlalar", "duvar", "duvarlar", "çoğul"),
    ("beton", "betonun", "çelik", "çeliğin", "tamlayan, ünsüz yumuşaması"),
    ("beton", "betonun", "ahşap", "ahşabın", "tamlayan, ünsüz yumuşaması"),
    # materials, members and the forces they carry
    ("beton", "basınç", "donatı", "çekme", "taşıdığı kuvvet"),
    ("beton", "basınç", "çelik", "çekme", "ölçülen dayanım"),
    ("kablo", "çekme", "kemer", "basınç", "taşıdığı kuvvet"),
    ("çekme", "uzama", "basınç", "kısalma", "şekil değiştirme"),
    ("beton", "gevrek", "çelik", "sünek", "kırılma davranışı"),
    ("beton", "ezilme", "donatı", "akma", "kırılma biçimi"),
    ("kolon", "eksenel", "kiriş", "eğilme", "çalışma biçimi"),
    ("etriye", "kesme", "boyuna", "eğilme", "donatının işi"),
    ("eğilme", "moment", "kesme", "kuvvet", "kesit tesiri"),
    ("moment", "dönme", "kuvvet", "öteleme", "hareket"),
    ("gerilme", "mpa", "kuvvet", "kn", "birim"),
    ("kiriş", "sehim", "kolon", "burkulma", "denetlenen"),
    ("hiperstatik", "uygunluk", "izostatik", "denge", "çözüm koşulu"),
    ("perde", "kesme", "çerçeve", "moment", "çalışma biçimi"),
    ("kütle", "ivme", "sönüm", "hız", "hareket denklemi"),
    ("kütle", "ivme", "rijitlik", "öteleme", "hareket denklemi"),
    # materials and what harms or joins them
    ("çelik", "korozyon", "ahşap", "çürüme", "malzemeyi bozan"),
    ("ahşap", "çürüme", "çelik", "korozyon", "malzemeyi bozan (ters)"),
    ("ahşap", "kereste", "çelik", "profil", "yapıdaki biçimi"),
    ("iri", "çakıl", "ince", "kum", "agrega"),
    ("çelik", "kaynak", "ahşap", "çivi", "birleştiren"),
    ("tuğla", "harç", "çelik", "kaynak", "birleştiren"),
    ("kaynak", "dikiş", "bulon", "delik", "birleşimin izi"),
    ("çimento", "hidratasyon", "kireç", "karbonatlaşma", "sertleşme"),
    ("asfalt", "bitüm", "beton", "çimento", "bağlayıcı"),
    ("esnek", "asfalt", "rijit", "beton", "üstyapının kaplaması"),
    # water
    ("boru", "reynolds", "kanal", "froude", "akımı ayıran sayı"),
    ("reynolds", "boru", "froude", "kanal", "akımı ayıran sayı (ters)"),
    ("boru", "darcy", "kanal", "manning", "kayıp formülü"),
    ("laminer", "türbülanslı", "nehir", "sel", "iki rejim"),
    ("baraj", "hazne", "kuyu", "akifer", "suyun alındığı yer"),
    ("yağış", "hiyetograf", "debi", "hidrograf", "zamana göre grafik"),
    ("sulama", "kanal", "içme", "boru", "iletim"),
    # transport
    ("otobüs", "durak", "metro", "istasyon", "bindiği yer"),
    ("yaya", "geçit", "taşıt", "şerit", "geçtiği yer"),
    ("taşıt", "akım", "su", "debi", "akım ve debi, dallar arası"),
    ("trafik", "şok", "hidrolik", "sıçrama", "dalga ve sıçrama, dallar arası"),
    # soil, construction, earthquakes, safety, surveying
    ("kil", "kohezyon", "kum", "sürtünme", "kayma direnci"),
    ("kil", "geçirimsiz", "kum", "geçirimli", "geçirimlilik"),
    ("temel", "oturma", "şev", "kayma", "denetlenen"),
    ("spt", "darbe", "cpt", "direnç", "deneyin ölçtüğü"),
    ("dolgu", "sıkıştırma", "yarma", "kazı", "toprak işi"),
    ("ekskavatör", "kazı", "vinç", "kaldırma", "makinenin işi"),
    ("kamyon", "taşıma", "ekskavatör", "kazı", "makinenin işi"),
    ("program", "süre", "keşif", "maliyet", "planın verdiği"),
    ("ihale", "teklif", "hakediş", "ödeme", "süreç ve para"),
    ("büyüklük", "enerji", "şiddet", "hasar", "neyi anlatır"),
    ("gürültü", "kulaklık", "toz", "maske", "korunma"),
    ("iskele", "düşme", "kazı", "göçük", "tehlike"),
    ("teodolit", "açı", "nivo", "yükseklik", "aletin ölçtüğü"),
    ("kot", "nivelman", "koordinat", "poligon", "bulunma yolu"),
]

# words whose neighbours the parity test compares (and the page shows first)
PROBES = ["kolon", "kiriş", "beton", "debi", "kavşak", "çelik", "ahşap", "şerit", "kemer", "şiddet", "yol", "kaynak"]
QUERIES = ["kolon donatısı paslanırsa ne olur", "kanalda debi nasıl ölçülür", "iskelede düşmeye karşı önlem"]


def b64(data) -> str:
    raw = data if isinstance(data, bytes) else np.ascontiguousarray(data).tobytes()
    return base64.b64encode(raw).decode("ascii")


def gz(data) -> dict:
    raw = data if isinstance(data, bytes) else np.ascontiguousarray(data).tobytes()
    return {"gzip": b64(gzip.compress(raw, 9, mtime=0))}


def write_data(name: str, value) -> None:
    text = (f"/* Generated by web/tools/export_text_assets.py. Do not edit. */\n"
            f"(window.__AI_DATA__ ||= {{}})[{json.dumps(name)}] = {json.dumps(value, separators=(',', ':'), ensure_ascii=False)};\n")
    (OUT / f"{name}.js").write_text(text, encoding="utf-8", newline="\n")
    print(f"web/public/data/{name}.js  {len(text.encode('utf-8')) / 1e6:.2f} MB")


def quantize(V):
    """8 bits per number: every row divided by its largest magnitude and rounded to -127 … 127 (half up, as
    Math.round), and the scale kept."""
    m = np.abs(V).max(1)
    q = np.floor(V / np.where(m > 0, m, 1)[:, None] * 127 + 0.5).astype(np.int8)
    return q, (m / 127).astype(np.float32)


def dequantize(q, scale):
    return q.astype(np.float32) * scale[:, None]


def sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def get_run(method, seed, docs):
    """A training of Embeddings_Corpus.py with its default settings, from runs/embeddings/ or trained now."""
    path = ROOT / E.run_path(method, E.DIM, E.WINDOW, seed)
    wanted = {"epochs": E.EPOCHS, "batch": E.BATCH, "lr": E.LR, "negative": E.NEGATIVE, "subsample": E.SUBSAMPLE,
              "min_count": E.MIN_COUNT}
    if path.exists():
        saved = json.loads(str(np.load(path)["settings"]))
        if any(saved.get(k, v) != v for k, v in wanted.items()):
            print(f"{path.name} was trained with other settings: training it again")
            path.unlink()
    if not path.exists():
        print(f"training {path.name} …", flush=True)
        run = E.ppmi_embeddings(docs) if method == "ppmi" else E.sgns_embeddings(docs, seed=seed, device="cpu")
        E.save_run(run, path)
    z = np.load(path)
    return {"vocab": z["words"].tolist(), "counts": z["counts"], "vectors": z["vectors"],
            "contexts": z["contexts"] if "contexts" in z else None,
            "settings": json.loads(str(z["settings"])), "history": z["history"].tolist(),
            "singular": z["singular"].tolist() if "singular" in z else None}


def analogy_ranks(V, index, a, b, c, d):
    U = E.unit(V)
    q = U[index[b]] - U[index[a]] + U[index[c]]
    s = U @ (q / np.linalg.norm(q))
    kept = int(np.argmax(s))
    s[[index[a], index[b], index[c]]] = -np.inf
    top = np.argsort(-s, kind="stable")[:3]
    return int(1 + np.sum(s > s[index[d]])), [int(i) for i in top], kept


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    docs = E.read_corpus()
    en = E.read_corpus(lang="en")
    started = time.time()

    # ------------------------------------------------------------------ the corpus
    corpus = {"branches": list(E.BRANCHES),
              "docs": [{"b": d.branch, "f": d.file, "k": d.kind, "t": d.title, "l": d.lang, "s": d.source, "x": d.text}
                       for d in docs + en]}
    raw = json.dumps(corpus, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    write_data("text-corpus", {"json": gz(raw), "bytes": len(raw)})

    # ------------------------------------------------------------------ the trained models
    runs = {f"sgns-{s}": get_run("sgns", s, docs) for s in SEEDS}
    runs["ppmi"] = get_run("ppmi", 0, docs)
    vocab, counts = E.vocabulary(docs)
    for name, run in runs.items():
        assert run["vocab"] == vocab, f"{name} was trained on another vocabulary: delete runs/embeddings/ and run again"
    index = {w: i for i, w in enumerate(vocab)}
    models, shipped = {}, {}
    for name, run in runs.items():
        q, scale = quantize(run["vectors"])
        shipped[name] = dequantize(q, scale).astype(np.float64)   # what the page computes with
        models[name] = {"settings": run["settings"], "history": [round(h, 5) for h in run["history"]],
                        "q": gz(q), "scale": b64(scale)}
        if run["singular"]:
            models[name]["singular"] = [round(s, 4) for s in run["singular"]]
        if name == "sgns-0":   # the context vectors u of the main model, for the Inside and Math tabs
            qc, sc = quantize(run["contexts"])
            models[name]["contexts"] = {"q": gz(qc), "scale": b64(sc)}
            contexts = dequantize(qc, sc).astype(np.float64)
    table = []
    for a, b, c, d, kind in ANALOGIES:
        if not all(w in index for w in (a, b, c, d)):
            print(f"  analogy {a} : {b} = {c} : {d} left out: a word is not in the vocabulary")
            continue
        row = {"words": [a, b, c, d], "kind": kind, "rank": {}, "top": {}, "kept": {}}
        for name, V in shipped.items():
            r, top, kept = analogy_ranks(V, index, a, b, c, d)
            row["rank"][name], row["top"][name], row["kept"][name] = r, top, kept
        table.append(row)
    robust = [r for r in table if all(x == 1 for x in r["rank"].values())]
    print(f"analogies: {len(table)}; first in every model: "
          + "; ".join(f"{r['words'][1]} - {r['words'][0]} + {r['words'][2]} = {r['words'][3]}" for r in robust))
    for name in shipped:
        print(f"  {name}: {sum(r['rank'][name] == 1 for r in table)} first, {sum(r['rank'][name] <= 3 for r in table)} in the first 3")
    write_data("text-models", {"source": "Embeddings_Corpus.py", "words": vocab, "counts": counts.tolist(),
                               "models": models, "analogies": table})

    # ------------------------------------------------------------------ the fixture
    fx = {}
    samples = ["IŞIK ılık İSTANBUL'da", "TBDY'ye göre C30/37 betonda fck = 30 MPa, 4Φ16, m² ve mm⁴",
               "ΣF = 0, ΣM ve Δσ", "Ş ve ş (iki yazılış)", "KIRIŞ KOLON İZOLASYON"]
    fx["words"] = [{"text": t, "tr": E.words(t), "en": E.words(t, "en")} for t in samples]
    counter = E.Counter(w for d in docs for w in d.words)
    beta, K, points = E.heaps(docs)
    held = E.split_documents(docs)
    fx["corpus"] = {
        "docs": len(docs), "translations": len(en), "tokens": sum(counter.values()), "distinct": len(counter),
        "hash": sha("\n".join(f"{w} {counter[w]}" for w in sorted(counter))),
        "zipf": E.zipf(counter), "heaps": {"beta": beta, "K": K, "points": points},
        "held": sorted(held), "paragraphs": len(E.paragraphs(docs)),
    }
    # BPE on the whole Turkish corpus, and the cost of Turkish
    all_words = [w for d in docs for w in d.words]
    merges = E.train_bpe(all_words, E.MERGES)
    bpe = E.BPE(merges)
    fx["bpe"] = {"merges": [list(m) for m in merges], "tokens": bpe.tokens(all_words),
                 "suffixes": E.suffix_pieces(all_words, bpe),
                 "splits": {w: bpe.split(w) for w in ["kolonlarımızdakiler", "betonarme", "debisinin", "şantiyedeki", "ışık"]}}
    import io
    import contextlib
    with contextlib.redirect_stdout(io.StringIO()):
        cost = E.token_cost(docs, en)
    fx["cost"] = dict(cost)
    # TF-IDF search and the branch classifier
    units = E.paragraphs(docs)
    tfidf = E.TfIdf([u[2] for u in units])
    rows, cols, vals = tfidf.matrix([u[2] for u in units])
    fx["search"] = []
    for query in QUERIES:
        q = np.zeros((len(tfidf.vocab), 1))
        idx, val = tfidf.vector(E.words(query))
        q[idx, 0] = val
        score = E.sparse_times(rows, cols, vals, len(units), q)[:, 0]
        top = np.argsort(-score, kind="stable")[:5]
        fx["search"].append({"query": query, "rows": top.tolist(), "scores": score[top].tolist()})
    fx["tfidf"] = {"vocab": len(tfidf.vocab), "idf": {w: float(tfidf.idf[tfidf.index[w]]) for w in ["ve", "kolon", "debi", "savak"]}}
    names = E.branches(docs)
    train = [u for u in units if u[0] not in held]
    test = [u for u in units if u[0] in held]
    ctf = E.TfIdf([u[2] for u in train], min_df=2)
    label = {b: i for i, b in enumerate(names)}
    X = (*ctf.matrix([u[2] for u in train]), len(train), len(ctf.vocab))
    W, bias = E.softmax_regression(X, np.array([label[docs[u[0]].branch] for u in train]), len(names))
    r2, c2, v2 = ctf.matrix([u[2] for u in test])
    pred = np.argmax(E.sparse_times(r2, c2, v2, len(test), W) + bias, 1)
    y_test = np.array([label[docs[u[0]].branch] for u in test])
    confusion = np.zeros((len(names), len(names)), int)
    np.add.at(confusion, (y_test, pred), 1)
    fx["classify"] = {"train": len(train), "test": len(test), "features": len(ctf.vocab),
                      "accuracy": float(np.mean(pred == y_test)), "confusion": confusion.tolist(),
                      "W00": [float(x) for x in W[:5, 0]], "b": bias.tolist()}
    # counting and prediction on a small part of the corpus, all the way to the vectors
    small = [d for d in docs if d.branch in ("betonarme", "hidrolik") and int(d.file[:2]) <= 3]
    sv, sc = E.vocabulary(small, 3)
    sindex = {w: i for i, w in enumerate(sv)}
    streams = E.id_streams(small, sindex)
    r, c, n = E.cooccurrence(streams, len(sv), 2)
    pv = E.ppmi(r, c, n, len(sv))
    keep = pv > 0
    U, S = E.randomized_svd(r[keep], c[keep], pv[keep], len(sv), 6, seed=3)
    rand = E.Rand(11)
    pairs = E.epoch_pairs(streams, E.keep_probability(sc), 3, rand)
    Wt, Ct, hist = E.train_sgns(streams, sc, dim=8, window=3, negative=3, epochs=2, lr=0.05, batch=16, seed=7,
                                dtype=torch.float64, log=None)
    fx["small"] = {"files": [[d.branch, d.file] for d in small], "vocab": sv, "counts": sc.tolist(),
                   "cooc": {"entries": len(n), "total": float(n.sum()), "first": [[int(a), int(b), float(x)] for a, b, x in zip(r[:20], c[:20], n[:20])]},
                   "ppmi": {"positive": int(keep.sum()), "first": pv[:20].tolist()},
                   "svd": {"S": S.tolist(), "U": U.reshape(-1).tolist()},
                   "pairs": {"count": len(pairs[0]), "centers": pairs[0][:40].tolist(), "contexts": pairs[1][:40].tolist()},
                   "sgns": {"W": Wt.reshape(-1).tolist(), "C": Ct.reshape(-1).tolist(), "history": hist}}
    # the whole corpus: counting's singular values, and reading the shipped vectors
    ppmi_run = runs["ppmi"]
    fx["ppmi"] = {"singular": ppmi_run["singular"][:10]}
    reading = {}
    for name, V in shipped.items():
        reading[name] = {"neighbours": {w: [int(j) for j in np.argsort(-(E.unit(V) @ E.unit(V)[index[w]]), kind="stable")[1:11]]
                                        for w in PROBES if w in index}}
    rows10 = np.where(counts >= 10)[0]
    before, after, overlap = E.compare_spaces({"vocab": vocab, "vectors": shipped["sgns-0"]},
                                              {"vocab": vocab, "vectors": shipped["sgns-1"]}, rows=rows10)
    reading["align"] = {"rows": len(rows10), "before": before, "after": after, "overlap": overlap}
    lab, _ = E.word_branches(docs, vocab)
    pick = np.array([i for i in range(len(vocab)) if lab[i] in (names.index("betonarme"), names.index("hidrolik"),
                                                                 names.index("ulastirma-trafik")) and counts[i] >= 10])
    P = E.pca2(E.unit(shipped["sgns-0"][pick]))
    reading["pca"] = {"rows": pick.tolist(), "first": np.abs(P[:10]).tolist()}
    reading["labels"] = {"branch words": int(np.sum(lab >= 0)), "first": lab[:50].tolist()}
    # scores u·v of (word, context) pairs with the shipped vectors of the main model
    pairs = [("kolon", "kiriş"), ("beton", "donatı"), ("debi", "kanal"), ("otobüs", "durak"), ("kolon", "debi")]
    reading["scores"] = [{"pair": [a, b], "score": float(shipped["sgns-0"][index[a]] @ contexts[index[b]])} for a, b in pairs]
    fx["reading"] = reading
    out = WEB / "tests" / "fixtures" / "text-parity.json"
    out.write_text(json.dumps(fx, ensure_ascii=False), encoding="utf-8", newline="\n")
    print(f"wrote {out.relative_to(ROOT)} ({out.stat().st_size / 1024:.0f} KB) in {time.time() - started:.0f} s")


if __name__ == "__main__":
    main()
