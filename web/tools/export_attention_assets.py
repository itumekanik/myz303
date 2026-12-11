"""
Writes the data files of chapter 7 (the attention mechanism) from the corpus and Attention_Corpus.py:

  public/data/attention-models.js     three trained models (attention with positions, every word the same weight,
                                      attention without positions): word vectors in 8 bits, the rest in float32;
                                      their histories, test scores, the heads' distances, the meanings
  tests/fixtures/attention-parity.json numbers computed here, which tests/unit/attention.test.ts computes again
                                      with the TypeScript engine (web/src/engines/attention)

The page reads the corpus (text-corpus.js) and chapter 6's word vectors (text-models.js) from chapter 6's files.

Run from the repository root (after python web/tools/export_text_assets.py):
    python web/tools/export_attention_assets.py
The trainings are kept in runs/attention/ and reused; each takes one or two minutes.
"""
import contextlib
import hashlib
import io
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import Attention_Corpus as A  # noqa: E402
import Embeddings_Corpus as E  # noqa: E402
from export_text_assets import b64, dequantize, gz, quantize, sha, write_data  # noqa: E402

WEB = ROOT / "web"
MODELS = {"attention": {}, "uniform": {"mix": "uniform"}, "nopos": {"positions": "none"}}
# the tiny trainings that the unit test repeats step for step (float64)
SMALL = [
    {"dim": 8, "heads": 2, "init": "random", "epochs": 2, "batch": 16, "lr": 0.01, "lr_words": 0.005, "seed": 3,
     "branches": ("hidrolik",)},
    {"dim": 8, "heads": 2, "init": "random", "epochs": 2, "batch": 16, "lr": 0.01, "lr_words": 0.005, "seed": 4,
     "branches": ("hidrolik",), "mix": "uniform", "positions": "none", "residual": False},
    {"dim": 8, "heads": 1, "init": "random", "epochs": 2, "batch": 16, "lr": 0.01, "lr_words": 0.005, "seed": 5,
     "branches": ("yol", "olcme"), "freeze": True},
]
PARAMS = ["words", "special", "Wq", "Wk", "Wv", "Wo", "bias"]


def shipped_model(model, V):
    """The model as the page gets it: word vectors in 8 bits, the rest in float32; and the same model in float64
    with those numbers (what the page computes with)."""
    st = {k: v.detach().cpu().double().numpy() for k, v in model.state_dict().items()}
    q, scale = quantize(st["words"])
    packed = {"words": {"q": gz(q), "scale": b64(scale)}}
    numbers = {"words": dequantize(q, scale).astype(np.float64)}
    for name in PARAMS[1:]:
        f32 = st[name].astype(np.float32)
        packed[name] = b64(f32)
        numbers[name] = f32.astype(np.float64)
    twin = A.FillBlank(V, model.s, None, np.zeros(V), E.Rand(0), torch.float64)
    with torch.no_grad():
        for name in PARAMS:
            getattr(twin, name).copy_(torch.tensor(numbers[name]))
    return packed, twin


def rounded(score, digits=5):
    return {k: (round(v, digits) if isinstance(v, float) else v) for k, v in score.items()}


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    started = time.time()
    docs = E.read_corpus()
    vocab, _ = E.vocabulary(docs)
    out, fx = {"source": "Attention_Corpus.py", "vocab": {"count": len(vocab), "hash": sha("\n".join(vocab))}}, {}

    # ------------------------------------------------------------------ the three models
    out["models"], twins = {}, {}
    for name, change in MODELS.items():
        s = A.settings(**change)
        model, data, history = A.load_model(docs, A.run_path(s), s)
        assert data.vocab == vocab, "the models must use chapter 6's vocabulary"
        packed, twin = shipped_model(model, len(vocab))
        twins[name] = twin
        best = min(history, key=lambda r: r["valid"]["loss"])
        test = A.evaluate(twin, data.test)
        out["models"][name] = {
            "settings": {k: (list(v) if isinstance(v, tuple) else v) for k, v in s.items()},
            "history": [{"epoch": r["epoch"], "train": round(r["train"], 5), "valid": rounded(r["valid"])} for r in history],
            "epoch": best["epoch"], "test": rounded(test), **packed}
        print(f"{name}: kept epoch {best['epoch']}; test top-1 {test['top1']:.1%}, top-5 {test['top5']:.1%}, loss {test['loss']:.3f}")

    # word frequency alone, on the same test blanks
    counts = data.counts
    order = np.argsort(-counts, kind="stable")
    rank = np.empty(len(counts), dtype=np.int64)
    rank[order] = np.arange(len(counts))
    p = (counts + 1) / (counts.sum() + len(counts))
    rand = E.Rand(A.EVAL_SEED)
    hits = np.array([r.ids[i] for r in data.test for i in A.choose_blanks(r.ids, len(counts), rand, A.SETTINGS["blanks"])])
    out["frequency"] = {"test": rounded({"loss": float(-np.log(p[hits]).mean()), "top1": float(np.mean(rank[hits] == 0)),
                                         "top5": float(np.mean(rank[hits] < 5)), "blanks": len(hits)}),
                        "top": order[:10].tolist()}
    main_model = twins["attention"]
    out["heads"] = np.round(A.head_distances(main_model, data.test), 5).tolist()

    # the branch classifier of Theory 3, with the vectors the page has (chapter 6's, 8 bits)
    w2v = E.load_run(E.run_path("sgns", E.DIM, E.WINDOW, 0), {"dim": E.DIM, "window": E.WINDOW, "min_count": E.MIN_COUNT, "seed": 0})
    assert w2v["vocab"] == vocab
    qv, sv = quantize(w2v["vectors"])
    page_vectors = dequantize(qv, sv).astype(np.float64)
    names = E.branches(docs)
    pool = {}
    for mode in ("average", "attention"):
        m = A.train_pool(data, page_vectors, names, mode)
        acc, _, _ = A.pool_accuracy(m, data.test, page_vectors, names)
        pool[mode] = round(acc, 5)
    out["pool"] = pool
    print(f"branch classifier: average {pool['average']:.1%}, attention {pool['attention']:.1%}")
    write_data("attention-models", out)

    # ------------------------------------------------------------------ the fixture
    s = A.settings()
    every = [w for d in docs for w in A.sentences(d)]
    rows = data.train + data.valid + data.test
    fx["sentences"] = {
        "count": len(every), "words": sum(len(x) for x in every),
        "train": len(data.train), "valid": len(data.valid), "test": len(data.test),
        "hash": sha("\n".join(f"{r.doc} {' '.join(r.words)}" for r in sorted(rows, key=lambda r: r.doc))),
        "valid_docs": sorted({r.doc for r in data.valid}),
        "first": [r.ids.tolist() for r in data.train[:5]],
        "unknown": float(np.mean(np.concatenate([r.ids for r in rows]) == len(vocab))),
    }
    rand = E.Rand(5)
    fx["blanks"] = [A.choose_blanks(r.ids, len(vocab), rand, s["blanks"]).tolist() for r in data.train[:60]]
    picked = A.corpus_data(docs, A.settings(branches=("betonarme", "hidrolik", "ulastirma-trafik")))
    fx["branches"] = {"vocab": len(picked.vocab), "hash": sha("\n".join(picked.vocab)), "first": picked.vocab[:30],
                      "train": len(picked.train), "valid": len(picked.valid), "test": len(picked.test),
                      "counts": picked.counts[:30].tolist(), "ids": picked.train[7].ids.tolist()}
    fx["small"] = []
    for change in SMALL:
        with contextlib.redirect_stdout(io.StringIO()):
            model, d, history = A.train(docs, log=None, dtype=torch.float64, **change)
        st = {k: v.detach().numpy().reshape(-1).tolist() for k, v in model.state_dict().items() if k != "P"}
        best = min(history, key=lambda r: r["valid"]["loss"])
        fx["small"].append({"settings": {k: (list(v) if isinstance(v, tuple) else v) for k, v in A.settings(**change).items()},
                            "vocab": len(d.vocab), "history": history, "best": best["epoch"], "weights": st})
        print(f"small run {len(fx['small'])}: {len(d.train)} sentences, {len(d.vocab)} words, losses "
              + ", ".join(f"{r['train']:.4f}" for r in history))
    # the shipped models: one sentence's numbers, the guesses for a blank, the scores of the first test sentences
    examples = ["kolonlar düşey [MASK] taşır", "kirişlerde eğilme ve eşdeğer basınç bloğu",
                "boru içindeki akım laminer ya da türbülanslı olabilir"]
    fx["shipped"] = {}
    for name, twin in twins.items():
        entry = {"examples": []}
        for text in examples:
            words, ids = A.encode(twin, data, text)
            H, Aw = A.run_one(twin, ids)
            item = {"text": text, "ids": ids.tolist(), "H": H.numpy().reshape(-1).tolist(), "A": Aw.numpy().reshape(-1).tolist()}
            holes = np.flatnonzero(ids == len(vocab) + 1)
            if len(holes):
                with torch.no_grad():
                    pr = torch.softmax(twin.logits(H[holes[0]]), -1)
                top = torch.topk(pr, 5)
                item["top"] = [[int(j), float(q)] for q, j in zip(top.values, top.indices)]
            entry["examples"].append(item)
        entry["first300"] = A.evaluate(twin, data.test[:300])
        fx["shipped"][name] = entry
    fx["heads300"] = A.head_distances(main_model, data.test[:300]).tolist()
    sense = A.senses(docs, main_model, data, "akım", vectors=page_vectors)
    fx["senses"] = {"word": "akım", **{k: v for k, v in sense.items() if k != "by branch"}}
    # the branch classifier, two epochs (the page trains thirty)
    fx["pool"] = {}
    for mode in ("average", "attention"):
        m = A.train_pool(data, page_vectors, names, mode, epochs=2)
        acc, _, _ = A.pool_accuracy(m, data.test, page_vectors, names)
        fx["pool"][mode] = {"accuracy": acc, "q": m.q.detach().numpy().tolist(), "W": m.W.detach().numpy().reshape(-1)[:40].tolist(),
                            "b": m.b.detach().numpy().tolist()}
    path = WEB / "tests" / "fixtures" / "attention-parity.json"
    path.write_text(json.dumps(fx, ensure_ascii=False), encoding="utf-8", newline="\n")
    print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size / 1024:.0f} KB) in {time.time() - started:.0f} s")


if __name__ == "__main__":
    main()
