"""
The attention mechanism on our own corpus (chapter 7 of the learning path): chapter 6's 210 Turkish documents on
fifteen branches of civil engineering, read sentence by sentence. One layer of self-attention learns to fill a
blank in a sentence ("kolonlar düşey [MASK] taşır"), the task BERT is trained on. Every word asks the others a
question (query), every word answers (key) and hands over what it carries (value), and the weights of the answers
are learned from the blanks alone.

The archived models use chapter 6's word2vec and compare learned attention with equal weights or omitted
positions. The train-only comparison fits its vocabulary and word2vec on the separated training documents and
tries all four combinations of those two settings. A separate example predicts a sentence's branch from its
words, by a plain average and by an average whose weights one learned query chooses.

Run:  python Attention_Corpus.py sentences                    the corpus as sentences; words with several meanings
      python Attention_Corpus.py train                        the main model (about two minutes on a CPU)
      python Attention_Corpus.py train --mix uniform          ... every other word the same weight
      python Attention_Corpus.py train --positions none       ... attention that does not see the order
      python Attention_Corpus.py compare                      the three models and word frequency on the test
      python Attention_Corpus.py compare --init train-word2vec   four runs with a vocabulary and vectors learned only from training documents
      python Attention_Corpus.py fill "kolonlar düşey [MASK] taşır"     the five best words for the blank
      python Attention_Corpus.py attend "kirişlerde eğilme ve eşdeğer basınç bloğu"    who looks at whom
      python Attention_Corpus.py heads                        how far each head looks
      python Attention_Corpus.py senses basınç akım           a word's vectors in its sentences: meanings apart?
      python Attention_Corpus.py pool                         a sentence's branch: plain average or attention?
      python Attention_Corpus.py hf "Kolonlar düşey [MASK] taşır."      ★★ the same with a Turkish BERT
Options: --heads, --mix attention|uniform, --positions sin|none, --no-residual, --init word2vec|train-word2vec|random, --freeze,
         --epochs, --lr, --lr-words, --batch, --dim, --seed, --branches betonarme hidrolik ... (train on a few
         branches, as the page does), --device cpu|cuda, --run-dir. A model's file name holds the settings that differ from the
         defaults.

Needs: pip install torch numpy, and next to this file Embeddings_Corpus.py (chapter 6) and the corpus (corpus/ or
       corpus.zip). The word vectors of chapter 6 come from runs/embeddings/ (python Embeddings_Corpus.py train
       --seed 0); if they are not there, they are trained first (about four minutes).
       hf needs  pip install transformers  and downloads a Turkish BERT (about 450 MB) the first time.
"""
import argparse
import hashlib
import json
import math
import re
import sys
import time
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from torch import nn

import Embeddings_Corpus as E   # chapter 6: the corpus, its words, the random numbers and word2vec


#--------------- Settings ---------------#
SETTINGS = {
    "dim": 50,              # numbers per word vector: chapter 6's word2vec
    "heads": 2,             # attention heads; each looks with dim / heads of the numbers
    "mix": "attention",     # "attention": learned weights; "uniform": every other word the same weight
    "positions": "sin",     # "sin": the Transformer's sine waves added to the words; "none": no order
    "residual": True,       # a word keeps its own vector and adds what it gathered
    "init": "word2vec",     # the word vectors start from chapter 6's word2vec (seed 0), or "random"
    "freeze": False,        # True: the word vectors stay as they are; only the attention learns
    "max_len": 32,          # a longer sentence is cut into pieces of this many words
    "min_words": 4,         # shorter sentences (headings, table rows) are left out
    "blanks": 0.15,         # the share of a sentence's known words hidden at a time (BERT: 15%)
    "epochs": 24,           # the epoch with the lowest validation loss is kept
    "lr": 3e-3,             # Adam's step size for the attention ...
    "lr_words": 1e-3,       # ... and a smaller one for the word vectors and their biases, which come ready
    "batch": 64,            # sentences per update
    "seed": 0,
    "branches": (),         # train on these branches only; () = all fifteen
}
#----------------------------------------#

RUNS = Path("runs/attention")
TRAIN_ONLY_RUNS = Path("runs/attention-train-only")
UNK, MASK = "[UNK]", "[MASK]"   # after the vocabulary's words: numbers V and V + 1
EVAL_SEED = 1                   # the blanks of the validation and test sentences: the same for every model
VALID_SEED = 1                  # which training document of each branch is kept for validation
POOL = {"epochs": 30, "lr": 0.01, "batch": 64, "seed": 0}    # the branch classifier of Theory 3


def settings(**changes):
    """SETTINGS with some values changed, e.g. settings(heads=1, mix="uniform"). An unknown name is an error, so
    that a typo (settings(head=1)) does not pass unnoticed."""
    unknown = set(changes) - set(SETTINGS)
    if unknown:
        raise TypeError(f"unknown settings: {', '.join(sorted(unknown))} (known: {', '.join(SETTINGS)})")
    s = {**SETTINGS, **changes}
    s["branches"] = tuple(s["branches"] or ())
    for key in ("dim", "heads", "epochs", "batch", "max_len", "min_words"):
        if s[key] < 1:
            raise SystemExit(f"{key} must be at least 1 (it is {s[key]})")
    if not 0 < s["blanks"] <= 1 or s["lr"] <= 0 or s["lr_words"] < 0:
        raise SystemExit("blanks must be in (0, 1], lr above 0, lr_words at least 0")
    if s["dim"] % s["heads"]:
        raise SystemExit(f"dim {s['dim']} must be divisible by heads {s['heads']}")
    return s


# =====================================================================
# 1. Sentences
# =====================================================================
SENTENCE_END = re.compile(r"[.!?…]\s+|\n+")


def sentences(doc):
    """The sentences of a document, each as its words (Embeddings_Corpus.words): the text is cut after . ! ? or …
    followed by white space, and at every line break (headings, list items and table rows end there). A simple
    rule: it also cuts after an abbreviation such as "vb." in the middle of a sentence."""
    out = []
    for piece in SENTENCE_END.split(doc.text):
        w = E.words(piece, doc.lang)
        if w:
            out.append(w)
    return out


@dataclass
class Sentence:
    words: list          # its words, as text
    ids: np.ndarray      # their numbers in the vocabulary; a word without a vector is [UNK] (number V)
    doc: int             # the document's number
    branch: str


def sentence_rows(docs, vocab, max_len, min_words):
    """Every sentence of the documents as word numbers. A sentence longer than max_len words is cut into pieces of
    max_len words; pieces shorter than min_words words are left out."""
    index = {w: i for i, w in enumerate(vocab)}
    rows = []
    for i, d in enumerate(docs):
        for s in sentences(d):
            for a in range(0, len(s), max_len):
                piece = s[a:a + max_len]
                if len(piece) >= min_words:
                    rows.append(Sentence(piece, np.array([index.get(w, len(vocab)) for w in piece], dtype=np.int64),
                                         i, d.branch))
    return rows


@dataclass
class Data:
    vocab: list          # the words a blank can be
    train: list          # sentences to learn from
    valid: list          # sentences that choose the epoch (one training document of each branch)
    test: list           # sentences of the documents chapter 6 keeps apart
    counts: np.ndarray   # how often each word occurs in the training sentences
    documents: dict      # document indices for each partition, even if a document has no eligible sentences
    fit_sha256: str      # training and validation documents used to fit the train-only model


def document_split(docs, selected=()):
    """Choose documents before deriving a vocabulary or encoding any sentences."""
    picked = set(selected) or {d.branch for d in docs}
    missing = picked - {d.branch for d in docs}
    if missing:
        raise SystemExit(f"no such branch: {', '.join(sorted(missing))} (the corpus has {', '.join(E.branches(docs))})")
    held = E.split_documents(docs)
    learn = [i for i, d in enumerate(docs) if i not in held and d.branch in picked]
    valid = {learn[j] for j in E.split_documents([docs[i] for i in learn], test=1, seed=VALID_SEED)}
    return {"train": [i for i in learn if i not in valid], "valid": sorted(valid),
            "test": [i for i in sorted(held) if docs[i].branch in picked]}


def document_hash(docs, indices):
    """Identify the content as well as the filenames; a changed training file gets a new cache key."""
    items = [(docs[i].branch, docs[i].file, docs[i].lang, docs[i].text) for i in indices]
    return hashlib.sha256(json.dumps(items, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).hexdigest()


def corpus_data(docs, s):
    """Encode each document partition. Train-only builds its vocabulary from training documents. The archived
    mode starts from chapter 6's vocabulary and, when scoped to branches, keeps the words occurring at least
    twice in the selected training sentences."""
    split = document_split(docs, s["branches"])
    membership = {i: part for part, indices in split.items() for i in indices}
    clean = s["init"] == "train-word2vec"
    basis = [docs[i] for i in split["train"]] if clean else docs
    vocab, _ = E.vocabulary(basis)
    rows = [r for r in sentence_rows(docs, vocab, s["max_len"], s["min_words"]) if r.doc in membership]
    if s["branches"] and not clean:     # retain parity with chapter 6 and the old browser experiment
        c = Counter(w for r in rows if membership[r.doc] == "train" for w in r.words)
        vocab = [w for w in vocab if c[w] >= 2]
        index = {w: i for i, w in enumerate(vocab)}
        for r in rows:
            r.ids = np.array([index.get(w, len(vocab)) for w in r.words], dtype=np.int64)
    train = [r for r in rows if membership[r.doc] == "train"]
    if not train or not len(vocab):
        raise SystemExit("too little text to train on")
    ids = np.concatenate([r.ids for r in train])
    counts = np.bincount(ids[ids < len(vocab)], minlength=len(vocab))
    fingerprint = document_hash(docs, split["train"] + split["valid"]) if clean else ""
    return Data(vocab, train, [r for r in rows if membership[r.doc] == "valid"],
                [r for r in rows if membership[r.doc] == "test"], counts, split, fingerprint)


def choose_blanks(ids, V, rand, share):
    """The blanks of a sentence: share of its known words (at least one), chosen at random; their positions in
    order. A word without a vector ([UNK]) is never a blank: there is nothing to predict."""
    known = np.flatnonzero(ids < V)
    if not len(known):
        return known
    k = max(1, math.floor(share * len(known) + 0.5))
    return np.sort(known[E.shuffled(len(known), rand)[:k]])


def word2vec_vectors(docs, vocab, tag=None):
    """Chapter 6's word vectors (skip-gram, seed 0) of the same corpus, from runs/embeddings/; trained first if they
    are not there. tag names a corpus of your own, as in Embeddings_Corpus.py."""
    path = E.run_path("sgns", E.DIM, E.WINDOW, 0, tag)
    if not path.exists() and len(vocab) <= E.DIM:
        raise SystemExit(f"only {len(vocab)} words occur at least {E.MIN_COUNT} times: too few for chapter 6's "
                         f"{E.DIM}-dimensional word2vec. Start from random vectors: --init random (and a smaller --dim)")
    if not path.exists():
        print(f"{path} is not there: training chapter 6's word2vec on this corpus first "
              f"(python Embeddings_Corpus.py train --seed 0{f' --corpus …' if tag else ''})")
        E.save_run(E.sgns_embeddings(docs, seed=0, device="cpu"), path)
    run = E.load_run(path, {"dim": E.DIM, "window": E.WINDOW, "min_count": E.MIN_COUNT, "seed": 0})
    index = {w: i for i, w in enumerate(run["vocab"])}
    missing = [w for w in vocab if w not in index]
    if missing:
        raise SystemExit(f"{path} was trained on another corpus ({', '.join(missing[:3])} … are not in it): "
                         "delete it and run again")
    return np.array([run["vectors"][index[w]] for w in vocab])


def train_word2vec_vectors(docs, data, device, run_dir):
    """Fit SGNS on exactly the documents that train the attention layer, in a separate cache."""
    training = data.documents["train"]
    sha = document_hash(docs, training)
    path = run_dir / f"sgns_train_{sha}.npz"
    expected = {"dim": E.DIM, "window": E.WINDOW, "min_count": E.MIN_COUNT, "seed": E.SEED,
                "epochs": E.EPOCHS, "train_sha256": sha}
    if not path.exists():
        run = E.sgns_embeddings([docs[i] for i in training], device=device)
        run["settings"]["train_sha256"] = sha
        E.save_run(run, path)
    vectors = E.load_run(path, expected)
    if vectors["settings"].get("train_sha256") != sha or vectors["vocab"] != data.vocab:
        raise SystemExit(f"{path} does not match the training documents and vocabulary")
    return vectors["vectors"]


# =====================================================================
# 2. The model: one layer of self-attention that fills blanks
# =====================================================================
def sinusoids(length, dim):
    """The position codes of the Transformer (Vaswani et al. 2017): position p gets sin(p / 10000^(2i/dim)) as its
    number 2i and cos(p / 10000^(2i/dim)) as its number 2i + 1. Fast waves tell neighbours apart, slow ones far
    places, and every position gets a different pattern."""
    p = np.arange(length)[:, None]
    angle = p / 10000 ** (np.arange(0, dim, 2) / dim)
    P = np.zeros((length, dim))
    P[:, 0::2] = np.sin(angle)
    P[:, 1::2] = np.cos(angle[:, :dim // 2])
    return P


class FillBlank(nn.Module):
    """A masked language model with one layer. Every word's vector x (its word vector plus the code of its
    position) gives a query q = x·W_Q, a key k = x·W_K and a value v = x·W_V; word i looks at word j with the weight
    softmax_j(q_i·k_j / √d_head), and gathers the weighted sum of the values. Each head does this with its own
    columns; W_O mixes the heads. With the residual connection a word keeps its own vector and adds what it
    gathered: h = x + (gathered)·W_O. A blank is a [MASK] in the sentence; the score of a word for it is h·e_word +
    b_word, with the same word vectors e as at the input (tied, as in BERT)."""

    def __init__(self, V, s, vectors, counts, rand, dtype=torch.float32):
        super().__init__()
        d = s["dim"]
        self.V, self.s = V, s
        words = vectors if vectors is not None else rand.gauss(V * d).reshape(V, d) * 0.5
        special = rand.gauss(2 * d).reshape(2, d) * 0.1                 # [UNK] and [MASK]
        bound = 1 / math.sqrt(d)                                        # the range of PyTorch's nn.Linear
        Wq, Wk, Wv, Wo = [(rand.uniform(d * d).reshape(d, d) * 2 - 1) * bound for _ in range(4)]
        t = lambda a: torch.tensor(np.asarray(a, dtype=np.float64), dtype=dtype)   # noqa: E731
        self.words = nn.Parameter(t(words), requires_grad=not s["freeze"])
        self.special = nn.Parameter(t(special))
        self.Wq, self.Wk, self.Wv, self.Wo = (nn.Parameter(t(W)) for W in (Wq, Wk, Wv, Wo))
        # the bias starts at the word's log frequency (add-one): before it learns anything from the context, the
        # model already guesses the frequent words
        self.bias = nn.Parameter(t(np.log((counts + 1) / (counts.sum() + V))))
        P = sinusoids(s["max_len"], d) if s["positions"] == "sin" else np.zeros((s["max_len"], d))
        self.register_buffer("P", t(P))
        if s["mix"] == "uniform":         # no queries and keys: the weights are fixed
            self.Wq.requires_grad_(False)
            self.Wk.requires_grad_(False)

    def forward(self, x, lengths):
        """x: a batch of sentences as word numbers (B x L, padded at the end), lengths: their lengths. Returns every
        word's new vector h (B x L x d) and the attention weights (B x heads x L x L: row i, where word i looks)."""
        B, L = x.shape
        d, h = self.s["dim"], self.s["heads"]
        X = torch.cat([self.words, self.special])[x] + self.P[:L]
        real = torch.arange(L, device=x.device)[None, :] < lengths[:, None]       # B x L: not padding

        def split(M):                                                            # B x heads x L x d/heads
            return M.view(B, L, h, d // h).transpose(1, 2)

        if self.s["mix"] == "attention":
            S = split(X @ self.Wq) @ split(X @ self.Wk).transpose(-1, -2) / math.sqrt(d // h)
        else:   # every other word of the sentence the same weight
            eye = torch.eye(L, dtype=torch.bool, device=x.device)
            S = torch.zeros(B, h, L, L, dtype=X.dtype, device=x.device).masked_fill(eye, -math.inf)
        A = torch.softmax(S.masked_fill(~real[:, None, None, :], -math.inf), -1).nan_to_num()
        C = (A @ split(X @ self.Wv)).transpose(1, 2).reshape(B, L, d)             # the heads side by side
        O = C @ self.Wo
        return (X + O if self.s["residual"] else O), A

    def logits(self, H):
        """The score of every word of the vocabulary at these positions."""
        return H @ self.words.T + self.bias


def pack(batch, blanks, V, device="cpu"):
    """A batch as tensors: the sentences padded to the longest one, [MASK] at the blanks; and where the blanks are
    and which words they hide."""
    L = max(len(r.ids) for r in batch)
    x = np.full((len(batch), L), V, dtype=np.int64)        # the padding is never looked at
    for b, r in enumerate(batch):
        x[b, :len(r.ids)] = r.ids
    rows = np.concatenate([np.full(len(p), b, dtype=np.int64) for b, p in enumerate(blanks)])
    cols = np.concatenate([np.asarray(p, dtype=np.int64) for p in blanks])
    target = x[rows, cols].copy()
    x[rows, cols] = V + 1
    lengths = np.array([len(r.ids) for r in batch])
    return [torch.tensor(a, device=device) for a in (x, lengths, rows, cols, target)]


def evaluate(model, rows, device="cpu", batch=256, seed=EVAL_SEED):
    """The mean loss and the share of blanks whose word is the first guess (top-1) or among the first five (top-5).
    The blanks are chosen with their own random numbers, so every model is tested on the same blanks."""
    rand = E.Rand(seed)
    blanks = [choose_blanks(r.ids, model.V, rand, model.s["blanks"]) for r in rows]
    loss = top1 = top5 = n = 0
    model.eval()
    with torch.no_grad():
        for a in range(0, len(rows), batch):
            part, holes = rows[a:a + batch], blanks[a:a + batch]
            if not sum(len(p) for p in holes):
                continue
            x, lengths, r, c, y = pack(part, holes, model.V, device)
            z = model.logits(model(x, lengths)[0][r, c])
            loss += F.cross_entropy(z, y, reduction="sum").item()
            rank = (z > z.gather(1, y[:, None])).sum(1)           # how many words score above the right one
            top1 += (rank == 0).sum().item()
            top5 += (rank < 5).sum().item()
            n += len(y)
    model.train()
    if not n:       # no sentences, or none with a known word (a corpus of your own with a small branch)
        return {"loss": math.nan, "top1": math.nan, "top5": math.nan, "blanks": 0}
    return {"loss": loss / n, "top1": top1 / n, "top5": top5 / n, "blanks": n}


def train(docs, log=print, device="cpu", dtype=torch.float32, tag=None, run_dir=None, **kwargs):
    """Trains a model with settings(**kwargs): Adam on the mean loss of the blanks (the word vectors with a smaller
    step), new blanks in every epoch, and the weights of the epoch with the lowest validation loss are kept.
    Returns the model, the data and the history (one row per epoch)."""
    s = settings(**kwargs)
    data = corpus_data(docs, s)
    V = len(data.vocab)
    vectors = None
    if s["init"] == "word2vec":
        vectors = word2vec_vectors(docs, data.vocab, tag)
    elif s["init"] == "train-word2vec":
        vectors = train_word2vec_vectors(docs, data, device, run_dir or TRAIN_ONLY_RUNS)
    rand = E.Rand(s["seed"])
    model = FillBlank(V, s, vectors, data.counts, rand, dtype).to(device)
    mine = [model.words, model.bias]                # the words' own numbers: fine-tuned with a smaller step
    groups = [{"params": [p for p in mine if p.requires_grad], "lr": s["lr_words"]},
              {"params": [p for p in model.parameters() if p.requires_grad and all(p is not q for q in mine)]}]
    opt = torch.optim.Adam([g for g in groups if g["params"]], lr=s["lr"])
    if log:
        n_par = sum(p.numel() for p in model.parameters() if p.requires_grad)
        log(f"{len(data.train)} sentences to learn from, {len(data.valid)} to validate, {len(data.test)} to test; "
            f"{V} words; {n_par} numbers to learn")
    history, best, best_state = [], math.inf, None
    started = time.time()
    for epoch in range(1, s["epochs"] + 1):
        order = E.shuffled(len(data.train), rand)
        total = n = 0
        for a in range(0, len(order), s["batch"]):
            batch = [data.train[j] for j in order[a:a + s["batch"]]]
            blanks = [choose_blanks(r.ids, V, rand, s["blanks"]) for r in batch]
            if not sum(len(p) for p in blanks):
                continue
            x, lengths, r, c, y = pack(batch, blanks, V, device)
            loss = F.cross_entropy(model.logits(model(x, lengths)[0][r, c]), y)
            opt.zero_grad()
            loss.backward()
            opt.step()
            total += loss.item() * len(y)
            n += len(y)
        val = evaluate(model, data.valid, device) if data.valid else None
        history.append({"epoch": epoch, "train": total / n, **({"valid": val} if val else {})})
        if val and val["loss"] < best:
            best, best_state = val["loss"], {k: v.detach().clone() for k, v in model.state_dict().items()}
        if log:
            v = f"; validation loss {val['loss']:.3f}, top-1 {val['top1']:.1%}, top-5 {val['top5']:.1%}" if val else ""
            log(f"epoch {epoch:2d}  training loss {total / n:.3f}{v}  ({time.time() - started:.0f} s)")
    if best_state is not None:
        model.load_state_dict(best_state)           # keep the epoch with the lowest validation loss
    return model, data, history


def run_path(s, tag=None, run_dir=None):
    """A model's file: the settings that differ from the defaults are in its name, so a quick test never
    overwrites the main model. tag names a corpus of your own."""
    parts = []
    for k, v in s.items():
        if v != SETTINGS[k] and not (k == "branches" and not v):
            value = "+".join(v) if k == "branches" else v
            parts.append(f"{k}-{value}")
    root = run_dir or (TRAIN_ONLY_RUNS if s["init"] == "train-word2vec" else RUNS)
    return root / ("_".join(["attention"] + parts) + (f"_{tag}" if tag else "") + ".pt")


def save_model(model, data, history, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"settings": model.s, "vocab": data.vocab, "history": history, "fit_sha256": data.fit_sha256,
                "state": {k: v.detach().cpu() for k, v in model.state_dict().items()}}, path)
    print(f"saved {path}")


def load_model(docs, path, s, device="cpu", train_if_missing=True, tag=None):
    """A saved model, or one trained now if it is not there."""
    if path.exists():
        saved = torch.load(path, weights_only=False, map_location=device)
        if saved["settings"] == s:
            data = corpus_data(docs, s)
            if saved["vocab"] == data.vocab and (not data.fit_sha256 or saved.get("fit_sha256") == data.fit_sha256):
                # its numbers come from the file: the first weights drawn here are replaced at once
                model = FillBlank(len(data.vocab), s, None, data.counts, E.Rand(s["seed"]))
                model.load_state_dict(saved["state"])
                return model.to(device), data, saved["history"]
        print(f"{path} was trained with other settings or another corpus: training it again")
    if not train_if_missing:
        raise SystemExit(f"{path} is not there yet: train it first")
    print(f"training {path.name} …")
    model, data, history = train(docs, device=device, tag=tag, run_dir=path.parent, **s)
    save_model(model, data, history, path)
    return model, data, history


# =====================================================================
# 3. Reading the model
# =====================================================================
def encode(model, data, text):
    """A sentence typed by hand: its words and their numbers ([MASK] or _ marks a blank), at most max_len words
    (the model was trained on pieces of that length), and how many words were cut after them."""
    every = []
    for i, part in enumerate(re.split(r"(\[mask\]|_+)", text, flags=re.IGNORECASE)):
        every.extend([MASK] if i % 2 else E.words(part))
    words = every[: model.s["max_len"]]
    index = {w: i for i, w in enumerate(data.vocab)}
    ids = [model.V + 1 if w == MASK else index.get(w, model.V) for w in words]
    return words, np.array(ids, dtype=np.int64), len(every) - len(words)


def run_one(model, ids):
    """One sentence through the model: its vectors h (L x d) and attention weights (heads x L x L)."""
    with torch.no_grad():
        H, A = model(torch.tensor(ids)[None], torch.tensor([len(ids)]))
    return H[0], A[0]


def fill(model, data, text, k=5):
    words, ids, cut = encode(model, data, text)
    if cut:
        print(f"note: only the first {len(words)} words are used; {cut} were cut")
    holes = np.flatnonzero(ids == model.V + 1)
    if not len(holes):
        raise SystemExit('no blank: write [MASK] (or _) where a word is missing, e.g. "kolonlar düşey [MASK] taşır"'
                         + (f" (a blank after word {len(words)} was cut)" if cut else ""))
    H, _ = run_one(model, ids)
    out = []
    for i in holes:
        with torch.no_grad():
            p = torch.softmax(model.logits(H[i]), -1)
        top = torch.topk(p, k)
        out.append((int(i), [(data.vocab[j], float(q)) for q, j in zip(top.values, top.indices)]))
    return words, out


def attend(model, data, text):
    words, ids, cut = encode(model, data, text)
    if not words:
        raise SystemExit("no words in the sentence")
    if cut:
        print(f"note: only the first {len(words)} words are used; {cut} were cut")
    _, A = run_one(model, ids)
    return words, A.numpy()


def head_distances(model, rows, reach=6):
    """How far each head looks: the mean weight a word gives to the word d places away (d < 0: before it), and to
    everything farther than reach."""
    h = model.s["heads"]
    sums = np.zeros((h, 2 * reach + 2))
    n = 0
    for r in rows:
        _, A = run_one(model, r.ids)
        A = A.numpy()
        L = len(r.ids)
        off = np.arange(L)[None, :] - np.arange(L)[:, None]
        for d in range(-reach, reach + 1):
            sums[:, d + reach] += (A * (off == d)).sum((1, 2))
        sums[:, -1] += (A * (np.abs(off) > reach)).sum((1, 2))
        n += L
    if not n:
        raise SystemExit("no sentences to measure the heads on")
    return sums / n


def occurrences(docs, data, word):
    """Every sentence of the corpus (training, validation and test) in which the word occurs, and where (a sentence
    twice if it holds the word twice)."""
    rows = data.train + data.valid + data.test
    return [(r, i) for r in rows for i, w in enumerate(r.words) if w == word]


def nearest_same_branch(vectors, branches, sentences=None):
    """For every vector, is its nearest vector (cosine) of another sentence from the same branch? The share of yes.
    sentences says which sentence every vector comes from (a word can occur twice in one sentence)."""
    U = vectors / np.maximum(np.linalg.norm(vectors, axis=1, keepdims=True), 1e-12)
    S = U @ U.T
    if sentences is None:
        np.fill_diagonal(S, -np.inf)
    else:
        same = np.array(sentences)
        S[same[:, None] == same[None, :]] = -np.inf
    near = S.argmax(1)
    return float(np.mean(np.array(branches)[near] == np.array(branches)))


def senses(docs, model, data, word, top=3, vectors=None, tag=None, run_dir=None):
    """A word's vector in each of its sentences of its `top` most frequent branches (h at its place, the word
    visible and the word hidden), against the plain average of the other words' vectors (chapter 6 gives the word
    itself one vector for every sentence). How well do the branches separate?"""
    found = occurrences(docs, data, word)
    mine = {b for b, _ in Counter(r.branch for r, _ in found).most_common(top)}
    found = [(r, i) for r, i in found if r.branch in mine]
    if len({id(r) for r, _ in found}) < 3:
        raise SystemExit(f"{word}: in {len({id(r) for r, _ in found})} sentences; a word needs at least 3")
    visible, hidden, average = [], [], []
    if vectors is not None:
        w2v = vectors
    elif model.s["init"] == "train-word2vec":
        w2v = train_word2vec_vectors(docs, data, "cpu", run_dir or TRAIN_ONLY_RUNS)
    else:
        w2v = word2vec_vectors(docs, data.vocab, tag)
    for r, i in found:
        H, _ = run_one(model, r.ids)
        visible.append(H[i].numpy())
        ids = r.ids.copy()
        ids[i] = model.V + 1
        H, _ = run_one(model, ids)
        hidden.append(H[i].numpy())
        others = [j for j in np.delete(r.ids, i) if j < model.V]
        average.append(w2v[others].mean(0) if others else np.zeros(model.s["dim"]))
    branches = [r.branch for r, _ in found]
    where = [id(r) for r, _ in found]            # which sentence: a neighbour from the same sentence does not count
    largest = Counter(branches).most_common(1)[0][1] / len(branches)
    return {"occurrences": len(found), "sentences": len(set(where)), "by branch": Counter(branches).most_common(),
            "known": word in set(data.vocab), "largest branch": largest,
            "attention, word visible": nearest_same_branch(np.array(visible), branches, where),
            "attention, word hidden": nearest_same_branch(np.array(hidden), branches, where),
            "average of the other words": nearest_same_branch(np.array(average), branches, where)}


# =====================================================================
# 4. The simplest attention: a sentence's branch
# =====================================================================
class Pool(nn.Module):
    """Which branch is a sentence from? Its words' vectors (chapter 6's word2vec, fixed) are averaged, and a
    linear layer gives the 15 scores (softmax). "average": every word the same weight. "attention": a learned
    query q asks every word; word i gets the weight softmax_i(q·x_i / √d), so the words that tell the branch can
    count more. q starts at zero: the attention starts as the plain average."""

    def __init__(self, dim, n_classes, mode, dtype=torch.float64):
        super().__init__()
        self.mode = mode
        self.q = nn.Parameter(torch.zeros(dim, dtype=dtype))
        self.W = nn.Parameter(torch.zeros(dim, n_classes, dtype=dtype))
        self.b = nn.Parameter(torch.zeros(n_classes, dtype=dtype))
        if mode == "average":
            self.q.requires_grad_(False)

    def weights(self, X, real):
        """X: B x L x d word vectors, real: B x L (a known word, not padding or [UNK])."""
        if self.mode == "average":
            s = torch.zeros(X.shape[:2], dtype=X.dtype)
        else:
            s = X @ self.q / math.sqrt(X.shape[-1])
        return torch.softmax(s.masked_fill(~real, -math.inf), -1)

    def forward(self, X, real):
        a = self.weights(X, real)
        return (a[..., None] * X).sum(1) @ self.W + self.b, a


def pool_batch(rows, vectors):
    L = max(len(r.ids) for r in rows)
    X = np.zeros((len(rows), L, vectors.shape[1]))
    real = np.zeros((len(rows), L), dtype=bool)
    V = len(vectors)
    for b, r in enumerate(rows):
        known = r.ids < V
        X[b, :len(r.ids)][known] = vectors[r.ids[known]]
        real[b, :len(r.ids)] = known
    return torch.tensor(X), torch.tensor(real)


def train_pool(data, vectors, names, mode, epochs=POOL["epochs"], lr=POOL["lr"], batch=POOL["batch"],
               seed=POOL["seed"]):
    """Adam on the mean cross-entropy, the sentences in a new random order in every epoch; float64 (the page
    computes the same)."""
    rows = [r for r in data.train if (r.ids < len(vectors)).any()]
    y = torch.tensor([names.index(r.branch) for r in rows])
    model = Pool(vectors.shape[1], len(names), mode)
    opt = torch.optim.Adam([p for p in model.parameters() if p.requires_grad], lr=lr)
    rand = E.Rand(seed)
    for _ in range(epochs):
        order = E.shuffled(len(rows), rand)
        for a in range(0, len(order), batch):
            part = order[a:a + batch]
            X, real = pool_batch([rows[j] for j in part], vectors)
            loss = F.cross_entropy(model(X, real)[0], y[part])
            opt.zero_grad()
            loss.backward()
            opt.step()
    return model


def pool_accuracy(model, rows, vectors, names):
    rows = [r for r in rows if (r.ids < len(vectors)).any()]
    X, real = pool_batch(rows, vectors)
    with torch.no_grad():
        z, a = model(X, real)
    y = torch.tensor([names.index(r.branch) for r in rows])
    return float((z.argmax(1) == y).double().mean()), a, rows


def pool(docs, tag=None):
    s = settings()
    data = corpus_data(docs, s)
    if not data.test:
        raise SystemExit("no test sentences: a branch needs at least 3 documents for one to be kept apart")
    vectors = word2vec_vectors(docs, data.vocab, tag)
    names = E.branches(docs)
    started = time.time()
    models = {mode: train_pool(data, vectors, names, mode) for mode in ("average", "attention")}
    print(f"{len(data.train)} training and {len(data.test)} test sentences, {len(names)} branches; "
          f"chapter 6's word vectors fixed; {time.time() - started:.0f} s")
    for mode, m in models.items():
        acc, _, _ = pool_accuracy(m, data.test, vectors, names)
        print(f"  {mode:9s}: {acc:.1%} of the test sentences in the right branch")
    m = models["attention"]
    score = (torch.tensor(vectors) @ m.q.detach()).numpy() / math.sqrt(vectors.shape[1])
    c = Counter(w for r in data.train for w in r.words)
    seen = np.array([c[w] >= 20 for w in data.vocab])
    order = [i for i in np.argsort(-score, kind="stable") if seen[i]]
    print("the words the query weighs most (q·x, among words with at least 20 occurrences):",
          ", ".join(data.vocab[i] for i in order[:25]))
    print("... and least:", ", ".join(data.vocab[i] for i in order[::-1][:15]))
    acc, a, rows = pool_accuracy(m, data.test, vectors, names)
    for k in [k for k in (0, 5, 17) if k < len(rows)]:
        r = rows[k]
        print(f"  [{r.branch}] " + " ".join(f"{w}({100 * float(x):.0f})" if r.ids[j] < len(vectors) else f"{w}(–)"
                                             for j, (w, x) in enumerate(zip(r.words, a[k]))))


# =====================================================================
# 5. The same with a real BERT (Hugging Face)
# =====================================================================
def hf(text, name="dbmdz/bert-base-turkish-cased"):
    """A Turkish BERT (12 layers, 12 heads, 110 million numbers, trained on 35 GB of Turkish text) fills the same
    blank. Its tokens are pieces of words (WordPiece, chapter 6's BPE's cousin); [MASK] is one piece."""
    try:
        from transformers import AutoModelForMaskedLM, AutoTokenizer
    except ImportError:
        raise SystemExit("this step needs Hugging Face's transformers:  pip install transformers")
    tok = AutoTokenizer.from_pretrained(name)
    bert = AutoModelForMaskedLM.from_pretrained(name, attn_implementation="eager")
    bert.eval()
    text = re.sub(r"\[mask\]|_+", tok.mask_token, text, flags=re.IGNORECASE)
    inputs = tok(text, return_tensors="pt")
    with torch.no_grad():
        out = bert(**inputs, output_attentions=True)
    pieces = tok.convert_ids_to_tokens(inputs["input_ids"][0])
    holes = (inputs["input_ids"][0] == tok.mask_token_id).nonzero().flatten().tolist()
    if not holes:
        raise SystemExit(f"no blank: write {tok.mask_token} where a word is missing")
    print(f"{name}: {sum(p.numel() for p in bert.parameters()) / 1e6:.0f} million numbers, "
          f"{bert.config.num_hidden_layers} layers, {bert.config.num_attention_heads} heads")
    print("pieces:", " ".join(pieces))
    for i in holes:
        p = torch.softmax(out.logits[0, i], -1)
        top = torch.topk(p, 5)
        guesses = [f"{tok.decode([j]).strip()} {float(q):.2f}" for q, j in zip(top.values, top.indices)]
        print(f"  blank {i}: " + ", ".join(guesses))
        last = out.attentions[-1][0, :, i]                      # the last layer: heads x pieces
        for head in range(min(3, last.shape[0])):
            best = torch.topk(last[head], 3)
            print(f"    last layer, head {head}: " + ", ".join(f"{pieces[j]} {float(w):.2f}"
                                                              for w, j in zip(best.values, best.indices)))


# =====================================================================
# 6. The command line
# =====================================================================
POLYSEMY = ["basınç", "akım", "hız", "temel", "şiddet", "kaplama", "kaynak"]


def show_sentences(docs):
    s = settings()
    data = corpus_data(docs, s)
    all_rows = data.train + data.valid + data.test
    every = [w for d in docs for w in sentences(d)]
    lengths = sorted(len(x) for x in every)
    print(f"{len(docs)} documents, {len(every)} sentences; words per sentence: median {lengths[len(lengths) // 2]}, "
          f"90% at most {lengths[int(0.9 * len(lengths))]}, the longest {lengths[-1]}")
    print(f"with at least {s['min_words']} words (longer ones cut at {s['max_len']}): {len(data.train)} to learn from,"
          f" {len(data.valid)} to validate, {len(data.test)} to test")
    ids = np.concatenate([r.ids for r in all_rows])
    print(f"vocabulary: chapter 6's {len(data.vocab)} words; {np.mean(ids == len(data.vocab)):.1%} of the words in "
          f"these sentences are not in it ({UNK})")
    r = (data.test[3:4] or data.test or data.valid or data.train)[0]
    print(f"a {'test' if r in data.test else 'training'} sentence: {' '.join(r.words)}\n"
          f"  as numbers: {' '.join(str(i) for i in r.ids)}")
    print("words with several meanings: how often they occur, branch by branch")
    for w in POLYSEMY:
        by = Counter(r.branch for r in all_rows for x in r.words if x == w)
        if by:
            print(f"  {w:8s} {sum(by.values()):4d}  "
                  + ", ".join(f"{E.branch_name(b)} {n}" for b, n in by.most_common(4)))


def kept_epoch(history):
    """The epoch whose weights were kept: the lowest validation loss, or the last one without validation."""
    if history and "valid" in history[0]:
        return min(history, key=lambda r: r["valid"]["loss"])["epoch"]
    return history[-1]["epoch"] if history else 0


def frequency_score(data, share):
    """Predict the same distribution at each test blank, using the training word counts."""
    counts = data.counts
    rand = E.Rand(EVAL_SEED)
    order = np.argsort(-counts, kind="stable")
    rank = np.empty(len(counts), dtype=np.int64)
    rank[order] = np.arange(len(counts))
    p = (counts + 1) / (counts.sum() + len(counts))
    hits = np.array([r.ids[i] for r in data.test for i in choose_blanks(r.ids, len(counts), rand, share)], dtype=np.int64)
    if not len(hits):
        raise SystemExit("no eligible test blanks: provide test documents containing words from the training vocabulary")
    freq = {"loss": float(-np.log(p[hits]).mean()), "top1": float(np.mean(rank[hits] == 0)),
            "top5": float(np.mean(rank[hits] < 5)), "blanks": len(hits)}
    return freq, [data.vocab[i] for i in order[:5]]


COMPARISONS = {
    "attention": ("attention, positions", "attention", "sin"),
    "uniform": ("same weight, positions", "uniform", "sin"),
    "nopos": ("attention, no positions", "attention", "none"),
    "uniform_nopos": ("same weight, no positions", "uniform", "none"),
}


def comparison_settings(base):
    for key, (label, mix, positions) in COMPARISONS.items():
        if key != "uniform_nopos" or base["init"] == "train-word2vec":
            yield key, label, settings(**{**base, "mix": mix, "positions": positions})


def compare(docs, device, tag=None, base=None, run_dir=None):
    base = base or settings()
    data = corpus_data(docs, base)
    freq, top = frequency_score(data, base["blanks"])
    rows = []
    for _, name, s in comparison_settings(base):
        model, data, history = load_model(docs, run_path(s, tag, run_dir), s, device, tag=tag)
        rows.append((name, evaluate(model, data.test, device), kept_epoch(history)))
    print(f"{freq['blanks']} blanks in {len(data.test)} test sentences ({base['blanks']:.0%} of each sentence's known words)")
    print(f"  {'':28s} top-1   top-5   loss")
    print(f"  {'word frequency alone':28s} {freq['top1']:5.1%}  {freq['top5']:6.1%}  {freq['loss']:.2f}"
          f"   (always: {', '.join(top)})")
    for name, m, epoch in rows:
        print(f"  {name:28s} {m['top1']:5.1%}  {m['top5']:6.1%}  {m['loss']:.2f}   (epoch {epoch})")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")     # Turkish letters also when the output goes to a file or a pipe
    sys.stderr.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["sentences", "train", "compare", "fill", "attend", "heads", "senses",
                                            "pool", "hf"])
    parser.add_argument("what", nargs="*", help="a sentence, or words")
    parser.add_argument("--corpus", default=str(E.CORPUS), help="a folder of your own texts (default: our corpus)")
    parser.add_argument("--heads", type=int, default=SETTINGS["heads"])
    parser.add_argument("--mix", choices=["attention", "uniform"], default=SETTINGS["mix"])
    parser.add_argument("--positions", choices=["sin", "none"], default=SETTINGS["positions"])
    parser.add_argument("--no-residual", action="store_true")
    parser.add_argument("--init", choices=["word2vec", "train-word2vec", "random"], default=SETTINGS["init"])
    parser.add_argument("--freeze", action="store_true")
    parser.add_argument("--epochs", type=int, default=SETTINGS["epochs"])
    parser.add_argument("--lr", type=float, default=SETTINGS["lr"])
    parser.add_argument("--lr-words", type=float, default=SETTINGS["lr_words"])
    parser.add_argument("--batch", type=int, default=SETTINGS["batch"])
    parser.add_argument("--dim", type=int, default=SETTINGS["dim"])
    parser.add_argument("--seed", type=int, default=SETTINGS["seed"])
    parser.add_argument("--branches", nargs="*", default=[])
    parser.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    parser.add_argument("--run-dir", type=Path, help="Use a separate checkpoint directory for this experiment")
    args = parser.parse_args()
    docs = E.read_corpus(args.corpus)
    own = Path(args.corpus).resolve()
    tag = None if own == E.CORPUS else own.stem or "own"     # "--corpus .": the folder's name, not the main model's
    chosen = settings(heads=args.heads, mix=args.mix, positions=args.positions, residual=not args.no_residual,
                      init=args.init, freeze=args.freeze, epochs=args.epochs, lr=args.lr, lr_words=args.lr_words,
                      batch=args.batch, dim=args.dim, seed=args.seed, branches=tuple(args.branches))
    if chosen["init"] != "random" and chosen["dim"] != E.DIM:
        raise SystemExit(f"chapter 6's word vectors have {E.DIM} numbers: use --dim {E.DIM}, or --init random")
    if args.command == "sentences":
        show_sentences(docs)
    elif args.command == "train":
        model, data, history = train(docs, device=args.device, tag=tag, run_dir=args.run_dir, **chosen)
        save_model(model, data, history, run_path(chosen, tag, args.run_dir))
        test = evaluate(model, data.test, args.device)
        print(f"kept epoch {kept_epoch(history)}; "
              + (f"test ({test['blanks']} blanks): top-1 {test['top1']:.1%}, top-5 {test['top5']:.1%}, "
                 f"loss {test['loss']:.2f}" if test["blanks"] else
                 "no test sentences (a branch needs at least 3 documents for one to be kept apart)"))
    elif args.command == "compare":
        compare(docs, args.device, tag, chosen, args.run_dir)
    else:
        if args.command not in ("pool", "hf"):
            model, data, _ = load_model(docs, run_path(chosen, tag, args.run_dir), chosen, tag=tag)
        if args.command == "fill":
            words, out = fill(model, data, " ".join(args.what) or "kolonlar düşey [MASK] taşır")
            print(" ".join(words))
            for i, top in out:
                print(f"  blank {i + 1}: " + ", ".join(f"{w} {p:.1%}" for w, p in top))
        elif args.command == "attend":
            words, A = attend(model, data, " ".join(args.what) or "kirişlerde eğilme ve eşdeğer basınç bloğu")
            for head in range(A.shape[0]):
                print(f"head {head}: row = the word that looks, columns = the words it looks at (weights in %)")
                print(" " * 14 + "".join(f"{w[:7]:>8s}" for w in words))
                for i, w in enumerate(words):
                    print(f"  {w[:12]:12s}" + "".join(f"{100 * x:8.0f}" for x in A[head, i]))
        elif args.command == "heads":
            dist = head_distances(model, data.test or data.valid or data.train)
            reach = (dist.shape[1] - 2) // 2
            print("the mean weight a word gives to the word d places away (d < 0: before it)")
            print("  d:     " + "".join(f"{d:+6d}" for d in range(-reach, reach + 1)) + "   far")
            for head, row in enumerate(dist):
                print(f"  head {head}:" + "".join(f"{x:6.2f}" for x in row))
        elif args.command == "senses":
            for w in [E.tr_lower(x) for x in args.what] or POLYSEMY[:5]:
                r = senses(docs, model, data, w, tag=tag, run_dir=args.run_dir)
                print(f"{w}: {r['occurrences']} times in {r['sentences']} sentences of its three largest branches, "
                      + ", ".join(f"{E.branch_name(b)} {n}" for b, n in r["by branch"]))
                if not r["known"]:
                    print(f"  note: {w} is not in the vocabulary; the model sees [UNK] in its place")
                print(f"  is the nearest vector of another sentence from the same branch? the largest branch alone "
                      f"{r['largest branch']:.0%}; attention, the word visible {r['attention, word visible']:.0%}, "
                      f"hidden {r['attention, word hidden']:.0%}; plain average of the other words "
                      f"{r['average of the other words']:.0%}")
        elif args.command == "pool":
            pool(docs, tag)
        elif args.command == "hf":
            hf(" ".join(args.what) or "Kolonlar düşey [MASK] taşır.")
