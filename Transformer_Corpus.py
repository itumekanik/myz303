"""
The Transformer on our own corpus (chapter 8 of the learning path): chapter 6's 210 Turkish documents, read this
time as running text. A small GPT, four Transformer blocks on top of each other, learns to predict the next token
of the text, and then it writes. Its tokens come from chapter 6's BPE algorithm, run on the raw text much as GPT-2
does it: the space belongs to the next word (" kiriş") and punctuation is kept; digits stay one by one (GPT-2
merges runs of digits, LLaMA does not). Every block is
chapter 7's self-attention with a causal mask (a token sees only the tokens before it), a small feed-forward network
on every token, residual connections and layer normalisation.

Also here: counting models (n-grams) on the same tokens, sampling (temperature, top-k, top-p), what every block
would predict (the logit lens), what the heads look at, a toy that shows why copying needs two layers, and
pretraining against training from scratch. The chapter's web page runs the same model with the same random numbers.

Run:  python Transformer_Corpus.py tokens                        the tokenizer: merges, a sentence in pieces
      python Transformer_Corpus.py train                         the GPT (minutes on a GPU, about an hour on a CPU)
      python Transformer_Corpus.py train --steps 300             ... a quick try (it gets a file of its own)
      python Transformer_Corpus.py page gpt_page.npz             ... or the page's model, without training
      python Transformer_Corpus.py generate "Betonarme kirişlerde"    continue a text (--temperature, --top-k, --top-p,
                                                                 --seed, --tokens)
      python Transformer_Corpus.py score "Kolonlar düşey yükleri temele aktarır."    how surprised the model is,
                                                                 token by token, next to a counting model
      python Transformer_Corpus.py ngram                         counting models on the same tokens, and the GPT
      python Transformer_Corpus.py lens "Beton basınca iyi dayanır."    what every block would predict (logit lens)
      python Transformer_Corpus.py heads                         what the heads look at; does the model copy?
      python Transformer_Corpus.py copy --layers 1               the copying toy: one layer against two (the default)
      python Transformer_Corpus.py finetune                      a sentence's branch: pretrained against from scratch
      python Transformer_Corpus.py hf                            ★★ a Turkish BERT fine-tuned on the branches
                                                                 (--hf-model: another model of the hub)
Options: --layers, --dim, --heads, --context, --ffn (0: none), --positions sin|learned|none, --norm pre|post|none,
         --no-scale, --no-residual, --no-attention, --merges, --steps, --lr, --warmup, --batch, --dropout, --seed
         (for generate: the seed of the sampling), --branches betonarme hidrolik ... (train on a few branches),
         --device cpu|cuda, --corpus FOLDER (texts of your own). A model's file name holds the settings that differ
         from the defaults, so a quick test never overwrites the main model.

Needs: pip install torch numpy, and next to this file Embeddings_Corpus.py (chapter 6) and the corpus (corpus/ or
       corpus.zip from the chapter's Coding tab). hf needs  pip install transformers  and downloads a Turkish BERT
       (about 450 MB) the first time.
"""
import argparse
import copy
import heapq
import json
import math
import re
import sys
import time
import unicodedata
import zipfile
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from torch import nn

import Embeddings_Corpus as E   # chapter 6: the corpus, its documents, the random numbers and the BPE algorithm


#--------------- Settings ---------------#
SETTINGS = {
    "merges": 2000,         # BPE merges: the vocabulary is the characters, these pieces, [DOC] and [?]
    "layers": 4,            # Transformer blocks on top of each other
    "dim": 128,             # numbers per token vector: the width of the residual stream
    "heads": 4,             # attention heads per block; each looks with dim / heads of the numbers
    "context": 128,         # tokens the model sees at most
    "ffn": 512,             # neurons of the feed-forward network in every block (0: no feed-forward network)
    "positions": "sin",     # "sin": the 2017 paper's sine waves; "learned": a vector per position (GPT-2); "none"
    "scale": True,          # token vectors times √dim (2017 paper), so that the positions do not drown them
    "norm": "pre",          # layer normalisation before every sub-layer (GPT-2); "post": after it (2017); "none"
    "residual": True,       # every sub-layer adds to the stream instead of replacing it
    "attention": True,      # False: every token sees only itself (what is left is a bigram model)
    "causal": True,         # a token sees only the tokens before it (GPT); False: every token sees all (BERT, ViT)
    "tied": True,           # the output layer reads with the token vectors (GPT-2); False: a matrix of its own
    "init_tokens": 0.02,    # the spread of the first token vectors (and of learned position vectors: init_positions)
    "init_positions": 0.02,
    "dropout": 0.1,         # a share of the numbers set to zero while training, against learning the text by heart
    "steps": 4000,          # updates; the weights of the step with the lowest validation loss are kept
    "batch": 32,            # windows of `context` tokens per update
    "lr": 3e-3,             # AdamW's step size: it grows over `warmup` steps, then falls on a cosine to a tenth
    "warmup": 100,
    "weight_decay": 0.1,    # AdamW pulls the matrices a little towards zero at every step
    "eval_every": 100,      # steps between two looks at the validation documents
    "seed": 0,
    "branches": (),         # train on these branches only; () = all fifteen
}
#----------------------------------------#

RUNS = Path("runs/transformer")
SPACE = "▁"                # ▁ stands for the space a piece starts with: "▁kiriş" is " kiriş"
DOC, UNK = "[DOC]", "[?]"       # token 0 starts every document; token 1 is a character never seen in training
SPACES = r"[ \t\x0b\x0c\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+"   # the page lists the same characters
UNSEEN = "\uffff"               # such a character while a text is split: not a text character, never a learned piece
VALID_SEED = 1                  # which training document of each branch is kept for validation (as in chapter 7)
BETAS = (0.9, 0.99)             # AdamW's two averages


def settings(**changes):
    """SETTINGS with some values changed, e.g. settings(layers=2, positions="learned"). An unknown name or a value
    that cannot work stops with a message."""
    unknown = set(changes) - set(SETTINGS)
    if unknown:
        raise SystemExit(f"unknown setting: {', '.join(sorted(unknown))} (known: {', '.join(SETTINGS)})")
    s = {**SETTINGS, **changes}
    s["branches"] = tuple(s["branches"])
    checks = [(s["merges"] >= 0, "--merges must be 0 or more"),
              (s["layers"] >= 1, "--layers must be at least 1"),
              (s["dim"] >= 1 and s["heads"] >= 1 and s["dim"] % s["heads"] == 0,
               "--dim must be a positive multiple of --heads"),
              (s["context"] >= 2, "--context must be at least 2"),
              (s["ffn"] >= 0, "--ffn must be 0 or more"),
              (s["positions"] in ("sin", "learned", "none"), "--positions is sin, learned or none"),
              (s["norm"] in ("pre", "post", "none"), "--norm is pre, post or none"),
              (0 <= s["dropout"] < 1, "--dropout must be at least 0 and below 1"),
              (s["steps"] >= 1 and s["batch"] >= 1 and s["eval_every"] >= 1, "--steps and --batch must be at least 1"),
              (s["lr"] > 0 and s["warmup"] >= 0, "--lr must be positive, --warmup 0 or more")]
    for ok, message in checks:
        if not ok:
            raise SystemExit(message)
    return s


# =====================================================================
# 1. Tokens: chapter 6's BPE on the raw text
# =====================================================================
def normalise(text):
    """The text as the model reads it: one code point per letter (NFC), a tab or another space character (a no-break
    space from a word processor, a thin space …) is a space, runs of spaces are one space, no space at the start or
    end of a line, at most one empty line in a row."""
    text = unicodedata.normalize("NFC", text).replace("\r\n", "\n").replace("\r", "\n")
    lines = [re.sub(SPACES, " ", line).strip(" ") for line in text.split("\n")]
    return re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip("\n")


def kind(ch):
    """L a letter, N a number character (digits, ², ½), S the space, B a line break, O anything else."""
    if ch == " ":
        return "S"
    if ch == "\n":
        return "B"
    group = unicodedata.category(ch)[0]
    return group if group in "LN" else "O"


def pretokens(text):
    """The first cut before BPE, much like GPT-2's: a run of letters, one number character, a run of other characters
    (punctuation, symbols) or a run of line breaks; a single space in front of a letter, number or symbol goes with
    it (as ▁). Merges never cross these borders, so a piece is never half a word and half a comma. GPT-2 keeps a run
    of digits together; here every digit stays alone, as in LLaMA."""
    out, i, n = [], 0, len(text)
    while i < n:
        lead = ""
        if text[i] == " " and i + 1 < n and kind(text[i + 1]) in "LNO":
            lead, i = SPACE, i + 1
        k, j = kind(text[i]), i + 1
        if k in "LOB":
            while j < n and kind(text[j]) == k:
                j += 1
        out.append(lead + text[i:j])
        i = j
    return out


def train_pieces(counts, merges):
    """Chapter 6's BPE (Embeddings_Corpus.train_bpe) on pre-tokens instead of words: a pre-token starts as its
    characters (no </w> at the end: ▁ at the start already marks where a word begins); the neighbouring pair seen
    most often becomes one piece, again and again; ties go to the pair that sorts first, as on the page."""
    vocab = sorted(counts)
    syms = [list(w) for w in vocab]
    fr = [counts[w] for w in vocab]
    count, where = Counter(), defaultdict(set)
    for i, s in enumerate(syms):
        for p in zip(s, s[1:]):
            count[p] += fr[i]
            where[p].add(i)
    heap = [(-c, p) for p, c in count.items()]
    heapq.heapify(heap)
    out = []
    while heap and len(out) < merges:
        c, p = heapq.heappop(heap)
        if count.get(p) != -c:
            continue                     # an old entry: the pair's count has changed since
        if -c < 2:
            break
        a, b = p
        out.append((a, b, -c))
        changed = set()
        for i in list(where[p]):
            s, f = syms[i], fr[i]
            for q in zip(s, s[1:]):
                count[q] -= f
                where[q].discard(i)
                changed.add(q)
            new, j = [], 0
            while j < len(s):
                if j < len(s) - 1 and s[j] == a and s[j + 1] == b:
                    new.append(a + b)
                    j += 2
                else:
                    new.append(s[j])
                    j += 1
            syms[i] = new
            for q in zip(new, new[1:]):
                count[q] += f
                where[q].add(i)
                changed.add(q)
        for q in changed:
            if count[q] > 0:
                heapq.heappush(heap, (-count[q], q))
            else:
                del count[q]
                where.pop(q, None)
    return out


class Tokenizer:
    """Token numbers: 0 [DOC], 1 [?], then the characters seen in training (sorted), then one piece per merge."""

    def __init__(self, chars, merges):
        self.chars = list(chars)
        self.merges = [tuple(m) for m in merges]
        self.rank = {(a, b): i for i, (a, b, _) in enumerate(self.merges)}
        self.vocab = [DOC, UNK] + self.chars + [a + b for a, b, _ in self.merges]
        self.index = {t: i for i, t in enumerate(self.vocab)}
        self.cache = {}

    @classmethod
    def learn(cls, texts, merges):
        """The characters and merges of some texts (the training documents)."""
        counts, chars = Counter(), set()
        for t in texts:
            counts.update(pretokens(t))
            chars.update(t)
        chars.discard(" ")
        chars.discard("\n")
        chars = sorted(chars | {SPACE, "\n"})
        return cls(chars, train_pieces(counts, merges))

    def split(self, pre):
        """The pieces of a pre-token: among neighbouring pieces, the merge learned first goes first."""
        hit = self.cache.get(pre)
        if hit is None:
            s = [ch if ch in self.index else UNSEEN for ch in pre]
            while len(s) > 1:
                ranks = [self.rank.get(p, math.inf) for p in zip(s, s[1:])]
                j = min(range(len(ranks)), key=ranks.__getitem__)
                if ranks[j] == math.inf:
                    break
                s = s[:j] + [s[j] + s[j + 1]] + s[j + 2:]
            hit = self.cache[pre] = s
        return hit

    def pieces(self, text):
        return [UNK if p == UNSEEN else p for pre in pretokens(normalise(text)) for p in self.split(pre)]

    def encode(self, text):
        return [1 if p == UNSEEN else self.index[p] for pre in pretokens(normalise(text)) for p in self.split(pre)]

    def decode(self, ids):
        return "".join("" if i == 0 else "�" if i == 1 else self.vocab[i] for i in ids).replace(SPACE, " ")


# =====================================================================
# 2. The documents as streams of tokens
# =====================================================================
@dataclass
class Data:
    tok: Tokenizer
    train: np.ndarray      # the training documents as one stream of token numbers, each document after [DOC]
    valid: np.ndarray      # one training document of each branch, kept apart: it chooses the step to keep
    test: np.ndarray       # the 45 documents chapter 6 keeps apart; the GPT never trains on them
    chars: dict            # characters of each part's text: bits per character = loss / ln 2 · tokens / characters
    parts: dict = field(default_factory=dict)    # the document numbers of each part


def split_documents(docs, s):
    """Chapter 7's split: the test documents are chapter 6's (three per branch), one more document of each branch
    validates; with s["branches"], only those branches."""
    held = E.split_documents(docs)
    picked = set(s["branches"]) or {d.branch for d in docs}
    missing = picked - {d.branch for d in docs}
    if missing:
        raise SystemExit(f"no such branch: {', '.join(sorted(missing))} (the corpus has {', '.join(E.branches(docs))})")
    learn = [i for i, d in enumerate(docs) if i not in held and d.branch in picked]
    valid = {learn[j] for j in E.split_documents([docs[i] for i in learn], test=1, seed=VALID_SEED)}
    return ([i for i in learn if i not in valid], sorted(valid),
            sorted(i for i in held if docs[i].branch in picked))


def stream(tok, texts):
    out = []
    for t in texts:
        out.append(0)
        out += tok.encode(t)
    return np.array(out, dtype=np.int64)


def corpus_data(docs, s):
    train, valid, test = split_documents(docs, s)
    if not train:
        raise SystemExit("no training documents")
    text = {i: normalise(docs[i].text) for i in train + valid + test}
    tok = Tokenizer.learn([text[i] for i in train], s["merges"])
    parts = {"train": train, "valid": valid, "test": test}
    data = Data(tok, *(stream(tok, [text[i] for i in parts[k]]) for k in ("train", "valid", "test")),
                {k: sum(len(text[i]) for i in v) for k, v in parts.items()}, parts)
    if len(data.train) <= s["context"] + 1:
        raise SystemExit(f"only {len(data.train)} training tokens: too few for windows of {s['context']} (--context)")
    return data


class evaluating:
    """Switches a model to evaluation (no dropout) for a while, then back to what it was."""

    def __init__(self, model):
        self.model = model

    def __enter__(self):
        self.was = self.model.training
        self.model.eval()

    def __exit__(self, *exc):
        self.model.train(self.was)


# =====================================================================
# 3. The model: Transformer blocks with a causal mask (a GPT)
# =====================================================================
def sinusoids(length, dim):
    """The position codes of the 2017 paper (also chapter 7's): position p gets sin(p / 10000^(2i/dim)) as its
    number 2i and cos(p / 10000^(2i/dim)) as its number 2i + 1."""
    p = np.arange(length)[:, None]
    angle = p / 10000 ** (np.arange(0, dim, 2) / dim)
    P = np.zeros((length, dim))
    P[:, 0::2] = np.sin(angle)
    P[:, 1::2] = np.cos(angle[:, :dim // 2])
    return P


class Block(nn.Module):
    """One Transformer block. Attention: every token makes a query, a key and a value; token i takes the weighted
    sum of the values of tokens 0 … i (the causal mask hides the ones after it; without the mask, of all tokens, as
    in BERT and ViT); the heads' results are put side by side and mixed. Then a feed-forward network works on every
    token alone: ffn neurons with GELU, back to dim numbers. Each sub-layer adds what it computed to the stream (the
    residual connection), and a layer normalisation keeps the numbers in scale: before the sub-layer (GPT-2), or
    after the addition (2017)."""

    def __init__(self, s, dtype):
        super().__init__()
        d, f = s["dim"], s["ffn"]
        self.s = s
        self.norm1 = nn.LayerNorm(d, dtype=dtype) if s["attention"] and s["norm"] != "none" else None
        self.qkv = nn.Linear(d, 3 * d, dtype=dtype) if s["attention"] else None
        self.out = nn.Linear(d, d, dtype=dtype) if s["attention"] else None
        self.norm2 = nn.LayerNorm(d, dtype=dtype) if f and s["norm"] != "none" else None
        self.up = nn.Linear(d, f, dtype=dtype) if f else None
        self.down = nn.Linear(f, d, dtype=dtype) if f else None
        self.drop = nn.Dropout(s["dropout"])

    def attend(self, x, keep):
        B, L, d = x.shape
        h = self.s["heads"]
        q, k, v = (t.view(B, L, h, d // h).transpose(1, 2) for t in self.qkv(x).split(d, dim=2))
        if keep is None:      # PyTorch's fused attention: the same numbers, faster
            y = F.scaled_dot_product_attention(q, k, v, is_causal=self.s["causal"],
                                               dropout_p=self.s["dropout"] if self.training else 0.0)
        else:
            scores = q @ k.transpose(-1, -2) / math.sqrt(d // h)
            if self.s["causal"]:
                future = torch.ones(L, L, dtype=torch.bool, device=x.device).triu(1)
                scores = scores.masked_fill(future, -math.inf)
            A = scores.softmax(-1)
            keep.setdefault("maps", []).append(A.detach())
            y = self.drop(A) @ v
        return self.drop(self.out(y.transpose(1, 2).reshape(B, L, d)))

    def feed(self, x):
        return self.drop(self.down(F.gelu(self.up(x), approximate="tanh")))

    def forward(self, x, keep=None):
        if self.qkv is not None:
            x = self.add(x, lambda y: self.attend(y, keep), self.norm1)
        if self.up is not None:
            x = self.add(x, self.feed, self.norm2)
        return x

    def add(self, x, sub, norm):
        """x plus what the sub-layer computes, with the normalisation before (pre) or after (post) it."""
        r = 1.0 if self.s["residual"] else 0.0
        if self.s["norm"] == "post":
            return norm(r * x + sub(x))
        return r * x + sub(norm(x) if norm is not None else x)


class GPT(nn.Module):
    """Token vectors (times √dim) plus position codes, the blocks, a last normalisation (GPT-2), and the score of
    every token of the vocabulary: the stream times the same token vectors as at the input (tied, as in GPT-2), or
    times an output matrix of its own plus a bias (the copying toy needs that)."""

    def __init__(self, V, s, rand, dtype=torch.float32):
        super().__init__()
        d = s["dim"]
        self.V, self.s = V, s
        self.tokens = nn.Parameter(torch.zeros(V, d, dtype=dtype))
        if s["positions"] == "learned":
            self.positions = nn.Parameter(torch.zeros(s["context"], d, dtype=dtype))
        else:
            P = sinusoids(s["context"], d) if s["positions"] == "sin" else np.zeros((s["context"], d))
            self.register_buffer("positions", torch.tensor(P, dtype=dtype))
        self.blocks = nn.ModuleList(Block(s, dtype) for _ in range(s["layers"]))
        self.norm = nn.LayerNorm(d, dtype=dtype) if s["norm"] == "pre" else None
        self.head = None if s["tied"] else nn.Linear(d, V, dtype=dtype)
        self.drop = nn.Dropout(s["dropout"])
        init_weights(self, rand)

    def forward(self, x, keep=None):
        """x: token numbers (B x L, L ≤ context). Returns the scores of the next token at every position (B x L x V).
        keep, a dict, gets "maps" (each block's attention weights, B x heads x L x L) and "stream" (the stream before
        the first block and after every block, as copies without gradients)."""
        return self.read(self.stream(x, keep))

    def stream(self, x, keep=None):
        """The stream after the last block (B x L x dim), before the last normalisation; it keeps its gradients."""
        L = x.shape[1]
        z = self.tokens[x] * (math.sqrt(self.s["dim"]) if self.s["scale"] else 1.0) + self.positions[:L]
        z = self.drop(z)
        if keep is not None:
            keep["stream"] = [z.detach()]
        for block in self.blocks:
            z = block(z, keep)
            if keep is not None:
                keep["stream"].append(z.detach())
        return z

    def read(self, z):
        """The scores of the vocabulary for stream vectors z: the last normalisation, then the token vectors (or the
        output matrix)."""
        z = self.norm(z) if self.norm is not None else z
        return z @ self.tokens.T if self.head is None else self.head(z)


def init_weights(model, rand):
    """The first weights, drawn with mulberry32 (the page draws the same): normal numbers times 0.02 (the token and
    position vectors times init_tokens and init_positions), the two matrices that write into the stream (out, down)
    times 0.02/√(2·layers) as in GPT-2; biases 0, normalisations 1 and 0."""
    small = 0.02 / math.sqrt(2 * model.s["layers"])

    def draw(p, scale):
        with torch.no_grad():
            p.copy_(torch.tensor(rand.gauss(p.numel()).reshape(p.shape) * scale, dtype=p.dtype))

    draw(model.tokens, model.s["init_tokens"])
    if model.s["positions"] == "learned":
        draw(model.positions, model.s["init_positions"])
    for b in model.blocks:
        for lin, scale in ((b.qkv, 0.02), (b.out, small), (b.up, 0.02), (b.down, small)):
            if lin is not None:
                draw(lin.weight, scale)
                nn.init.zeros_(lin.bias)
    if model.head is not None:
        draw(model.head.weight, 0.02)
        nn.init.zeros_(model.head.bias)


def lr_at(step, s):
    """The step size at a step: warm-up, then a cosine from lr down to lr / 10 at the last step."""
    if step < s["warmup"]:
        return s["lr"] * (step + 1) / s["warmup"]
    q = (step - s["warmup"]) / max(1, s["steps"] - s["warmup"])
    return s["lr"] * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * q)))


def windows(src, n, context, rand):
    """n windows of context + 1 tokens from random places of a stream: the inputs and, one token later, the
    targets. Every position of a window is a training example: the causal mask lets the model learn them all at
    once."""
    starts = np.floor(rand.uniform(n) * (len(src) - context)).astype(np.int64)
    x = np.stack([src[i:i + context] for i in starts])
    y = np.stack([src[i + 1:i + context + 1] for i in starts])
    return torch.tensor(x), torch.tensor(y)


def evaluate(model, src, device="cpu", batch=64):
    """Score each token after the first in consecutive windows, including the final short window."""
    L = model.s["context"]
    targets = len(src) - 1
    if targets <= 0:
        return math.nan, 0
    n, tail = divmod(targets, L)
    X = torch.tensor(src[:n * L].reshape(n, L))
    Y = torch.tensor(src[1:n * L + 1].reshape(n, L))
    total = 0.0
    def loss(x, y):
        z = model(x.to(device))
        return F.cross_entropy(z.reshape(-1, z.shape[-1]).double(), y.reshape(-1).to(device),
                               reduction="sum").item()

    with evaluating(model), torch.no_grad():
        for a in range(0, n, batch):
            total += loss(X[a:a + batch], Y[a:a + batch])
        if tail:
            start = n * L
            total += loss(torch.tensor(src[start:-1]).unsqueeze(0), torch.tensor(src[start + 1:]).unsqueeze(0))
    return total / targets, targets


def bits_per_char(loss, src, chars):
    """A loss per token as bits per character: models with other tokens can be compared."""
    return loss * (len(src) - 1) / chars / math.log(2) if chars and len(src) > 1 else math.nan


def optimizer(model, s):
    """AdamW: the matrices decay, the biases and normalisations do not."""
    decay = [p for p in model.parameters() if p.requires_grad and p.dim() >= 2]
    other = [p for p in model.parameters() if p.requires_grad and p.dim() < 2]
    groups = [g for g in ({"params": decay, "weight_decay": s["weight_decay"]}, {"params": other, "weight_decay": 0.0})
              if g["params"]]
    return torch.optim.AdamW(groups, lr=s["lr"], betas=BETAS)


def train(docs, log=print, device="cpu", dtype=torch.float32, tag=None, at=None, **kwargs):
    """Trains a GPT with settings(**kwargs) and returns the model (the weights of the step with the lowest validation
    loss), the data and the history (one row per look at the validation documents). at: {step: function(model)}
    is called at those steps (the export tool takes snapshots)."""
    s = settings(**kwargs)
    data = corpus_data(docs, s)
    V = len(data.tok.vocab)
    rand = E.Rand(s["seed"])
    model = GPT(V, s, rand, dtype).to(device)
    opt = optimizer(model, s)
    if log:
        n_par = sum(p.numel() for p in model.parameters())
        log(f"{len(data.train):,} training tokens, vocabulary {V:,}, {n_par:,} parameters, "
            f"{s['steps']} steps on {device}")
    history, best, seen, running = [], None, 0, []
    started = time.time()
    for step in range(s["steps"] + 1):
        if at and step in at:
            at[step](model)
        if step % s["eval_every"] == 0 or step == s["steps"]:
            checked = len(data.valid) > 1
            valid, _ = evaluate(model, data.valid, device) if checked else (math.nan, 0)
            row = {"step": step, "train": float(np.mean(running)) if running else math.nan, "valid": valid}
            history.append(row)
            running = []
            score = (valid if math.isfinite(valid) else math.inf) if checked else -step   # no validation: the last
            if best is None or score < best[0]:
                best = (score, step, copy.deepcopy(model.state_dict()))
            if log:
                train_loss = f"{row['train']:.3f}" if step else "    –"                  # step 0: none yet
                valid_loss = f"{valid:.3f}" if checked else "    –"
                log(f"  step {step:5d}  train {train_loss}  valid {valid_loss}  ({time.time() - started:.0f} s)")
        if step == s["steps"]:
            break
        for g in opt.param_groups:
            g["lr"] = lr_at(step, s)
        x, y = windows(data.train, s["batch"], s["context"], rand)
        z = model(x.to(device))
        loss = F.cross_entropy(z.reshape(-1, V), y.reshape(-1).to(device))
        if not math.isfinite(loss.item()):
            raise SystemExit(f"the loss stopped being a number at step {step}: the training diverged. Try a smaller "
                             f"step size than --lr {s['lr']} (nothing was saved)")
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        running.append(loss.item())
        seen += x.numel()
    model.load_state_dict(best[2])
    model.best_step = best[1]
    if log:
        log(f"kept step {best[1]}; {seen:,} tokens seen ({seen / len(data.train):.0f} times the training text)")
    return model, data, history


def run_path(s, tag=None, name="gpt"):
    """A model's file: the settings that differ from the defaults are in its name. tag names a corpus of your own."""
    parts = []
    for k, v in s.items():
        if v != SETTINGS[k] and not (k == "branches" and not v):
            value = "+".join(v) if k == "branches" else v
            parts.append(f"{k}-{value}")
    return RUNS / ("_".join([name] + parts) + (f"_{tag}" if tag else "") + ".pt")


def save_model(model, data, history, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"settings": model.s, "chars": data.tok.chars, "merges": data.tok.merges, "history": history,
                "best_step": model.best_step, "state": {k: v.detach().cpu() for k, v in model.state_dict().items()}},
               path)
    print(f"saved {path}")


def load_model(docs, path, s, device="cpu", train_if_missing=True, tag=None):
    """A saved model, or one trained now if it is not there."""
    if path.exists():
        saved = torch.load(path, weights_only=False, map_location="cpu")
        if saved["settings"] == s:
            data = corpus_data(docs, s)
            if saved["chars"] == data.tok.chars and [tuple(m) for m in saved["merges"]] == data.tok.merges:
                model = GPT(len(data.tok.vocab), s, E.Rand(s["seed"]))
                model.load_state_dict(saved["state"])
                model.best_step = saved["best_step"]
                return model.to(device), data, saved["history"]
        if not train_if_missing:
            raise SystemExit(f"{path} was trained with other settings or another corpus")
        print(f"{path} was trained with other settings or another corpus: training it again")
    if not train_if_missing:
        raise SystemExit(f"{path} is not there yet: train it first")
    print(f"training {path.name} …")
    model, data, history = train(docs, device=device, tag=tag, **s)
    save_model(model, data, history, path)
    return model.to(device), data, history


def from_page(docs, path, device="cpu"):
    """The chapter page's GPT, without training: gpt_page.npz (the Coding tab's download: the weights the page runs,
    their 8-bit numbers turned back into float32) becomes the main model's file, runs/transformer/gpt.pt, in place of
    one trained here; every command uses it then. It was trained with the default settings on our corpus: the tokens
    are learned again here and must come out the same."""
    path = Path(path)
    if not path.exists():
        raise SystemExit(f"{path} is not there: download gpt_page.npz from the chapter's Coding tab")
    s = settings()
    data = corpus_data(docs, s)
    model = GPT(len(data.tok.vocab), s, E.Rand(s["seed"]))
    state = model.state_dict()
    try:
        with np.load(path) as page:
            arrays = {name: page[name] for name in page.files}
    except (zipfile.BadZipFile, ValueError, OSError):
        raise SystemExit(f"{path} is not a gpt_page.npz made by the page (a broken download?)")
    made = arrays.pop("tokenizer", None)            # the page's tokens: they must be the ones this corpus gives
    if made is not None:
        made = json.loads(bytes(made).decode("utf-8"))
        pairs = [(a, b) for a, b, _ in data.tok.merges]
        if made["chars"] != data.tok.chars or [tuple(m) for m in made["merges"]] != pairs:
            raise SystemExit(f"{path} was made with other tokens than this corpus gives: the page's model needs our "
                             "corpus (corpus/ or corpus.zip next to this file)")
    for name, array in arrays.items():
        if name not in state or tuple(state[name].shape) != array.shape:
            raise SystemExit(f"{path}: {name} does not fit this model (another corpus, or other settings?)")
        if not np.isfinite(array).all():
            raise SystemExit(f"{path}: {name} has numbers that are not finite")
        state[name] = torch.from_numpy(array)
    missing = [k for k in state if k not in arrays and k != "positions"]   # sine positions are computed
    if missing:
        raise SystemExit(f"{path} has no {', '.join(missing)}")
    model.load_state_dict(state)
    model.best_step = None
    save_model(model, data, [], run_path(s))
    loss, _ = evaluate(model.to(device), data.test, device)
    print(f"the page's model: test loss {loss:.3f}, {bits_per_char(loss, data.test, data.chars['test']):.3f} bits "
          "per character")


# =====================================================================
# 4. Writing: the next token, again and again
# =====================================================================
def next_token(scores, rand, temperature=1.0, top_k=0, top_p=1.0):
    """One token from the scores of the vocabulary. Temperature 0: the most likely one (greedy). Otherwise the
    tokens in the order of their scores; softmax(scores / temperature) on the top_k first (0: all), then only as many
    as needed to reach top_p of the probability; one uniform number chooses among them. The page does exactly this
    (sums one by one, the same random numbers)."""
    z = np.asarray(scores, dtype=np.float64)
    if temperature == 0:
        return int(np.argmax(z))
    order = np.argsort(-z, kind="stable")                      # the most likely first; ties: the smaller number
    if top_k > 0:
        order = order[:top_k]
    w = np.exp((z[order] - z[order[0]]) / temperature)
    c = np.cumsum(w)                                           # one by one, as the page adds them
    if top_p < 1:
        m = int(np.searchsorted(c, top_p * c[-1], side="left")) + 1   # the first ones whose sum reaches top_p
        order, c = order[:m], c[:m]
    u = rand.uniform() * c[-1]
    return int(order[min(int(np.searchsorted(c, u, side="right")), len(order) - 1)])


def generate(model, tok, prompt, n=60, temperature=0.8, top_k=40, top_p=1.0, seed=0, device="cpu"):
    """The prompt and n tokens after it; returns the token numbers of the prompt and of what was written."""
    rand = E.Rand(seed)
    ids = [0] + tok.encode(prompt)
    start = len(ids)
    with evaluating(model), torch.no_grad():
        for _ in range(n):
            x = torch.tensor([ids[-model.s["context"]:]], device=device)
            ids.append(next_token(model(x)[0, -1].double().cpu().numpy(), rand, temperature, top_k, top_p))
    return ids[1:start], ids[start:]


def surprise(model, ids, device="cpu"):
    """The probability the model gave every token of a text in its context (the first one after [DOC]); at most
    `context` tokens."""
    full = ([0] + list(ids))[:model.s["context"] + 1]
    if len(full) < 2:
        return np.zeros(0)
    with evaluating(model), torch.no_grad():
        p = model(torch.tensor([full[:-1]], device=device))[0].double().softmax(-1)
    targets = torch.tensor(full[1:], device=device)
    return p[torch.arange(len(targets), device=device), targets].cpu().numpy()


# =====================================================================
# 5. Counting: n-gram models on the same tokens
# =====================================================================
class NGram:
    """Interpolated Kneser–Ney (discount 0.75) of order 1, 2 or 3, counted on a stream of token numbers. The
    trigram's probability takes what its counts say, minus the discount, and gives the rest to a bigram that counts
    in how many contexts a pair was seen; that one in turn to the unigram of 'how many tokens came before this
    one' (add-one, so that no token gets zero). Order 1 is the plain frequency (add-one)."""

    D = 0.75

    def __init__(self, src, V, order=3):
        self.V, self.order = V, order
        s = [int(t) for t in src]
        self.c1 = Counter(s)
        self.N = len(s)
        self.c2 = Counter(zip(s, s[1:]))
        self.c3 = Counter(zip(s, s[1:], s[2:]))
        self.types1 = Counter(a for a, _ in self.c2)          # N1+(b •): how many different tokens follow b
        self.after1 = Counter()                               # c(b •): how often b has a next token
        for (a, _), n in self.c2.items():
            self.after1[a] += n
        self.cont1 = Counter(b for _, b in self.c2)           # N1+(• c): before how many different tokens
        self.cont2 = Counter((b, c) for _, b, c in self.c3)   # N1+(• b c)
        self.cont2_total, self.cont2_types = Counter(), Counter()
        for (b, _), n in self.cont2.items():
            self.cont2_total[b] += n                          # N1+(• b •)
            self.cont2_types[b] += 1                          # N1+(b •) among the continuations
        self.after2, self.types2 = Counter(), Counter()
        for (a, b, _), n in self.c3.items():
            self.after2[(a, b)] += n                          # c(a b •)
            self.types2[(a, b)] += 1                          # N1+(a b •)
        self.types_total = len(self.c2)

    def p_unigram(self, c):
        return (self.cont1[c] + 1) / (self.types_total + self.V)

    def p_middle(self, b, c):
        """The bigram used under the trigram: continuation counts."""
        n = self.cont2_total[b]
        if n == 0:
            return self.p_unigram(c)
        return (max(self.cont2[(b, c)] - self.D, 0) + self.D * self.cont2_types[b] * self.p_unigram(c)) / n

    def p_bigram(self, b, c):
        """The bigram at the top: raw counts."""
        n = self.after1[b]
        if n == 0:
            return self.p_unigram(c)
        return (max(self.c2[(b, c)] - self.D, 0) + self.D * self.types1[b] * self.p_unigram(c)) / n

    def p(self, context, c):
        """The probability of token c after the tokens in context (only the last order - 1 are used)."""
        if self.order == 1 or not context:
            return (self.c1[c] + 1) / (self.N + self.V) if self.order == 1 else self.p_unigram(c)
        if self.order == 2 or len(context) == 1:
            return self.p_bigram(context[-1], c)
        a, b = context[-2], context[-1]
        n = self.after2[(a, b)]
        if n == 0:
            return self.p_middle(b, c)
        return (max(self.c3[(a, b, c)] - self.D, 0) + self.D * self.types2[(a, b)] * self.p_middle(b, c)) / n

    def loss(self, src, window=None):
        """Mean −ln p after the first stream token, optionally resetting the input at each window like GPT."""
        s = [int(t) for t in src]
        if len(s) < 2:
            return math.nan
        width = window or len(s)
        return -sum(math.log(self.p(s[max(((i - 1) // width) * width, i - 2):i], s[i]))
                    for i in range(1, len(s))) / (len(s) - 1)


# =====================================================================
# 6. Reading the model
# =====================================================================
def lens(model, tok, text, device="cpu"):
    """The logit lens: after the token vectors and after every block, the token the model would write next if it
    stopped there (the last normalisation and the token vectors read the stream at that point)."""
    ids = [0] + tok.encode(text)
    ids = ids[:model.s["context"]]
    keep = {}
    with evaluating(model), torch.no_grad():
        model(torch.tensor([ids], device=device), keep)
        rows = [model.read(z)[0].softmax(-1) for z in keep["stream"]]
    out = []
    for i in range(len(ids)):
        guesses = [(tok.vocab[int(r[i].argmax())], float(r[i].max())) for r in rows]
        nxt = tok.vocab[ids[i + 1]] if i + 1 < len(ids) else ""
        out.append((tok.vocab[ids[i]], nxt, guesses))
    return out


def head_roles(model, src, device="cpu", n=64):
    """What each head does on the first `context` tokens of up to n documents of a stream (each starts with [DOC]):
    the mean weight a token gives to the token just before it, to itself and to [DOC]; and how far it looks on
    average (in tokens)."""
    L = model.s["context"]
    starts = [int(i) for i in np.flatnonzero(np.asarray(src) == 0) if i + L <= len(src)][:n]
    if not starts:
        return []
    X = torch.tensor(np.stack([src[i:i + L] for i in starts]), device=device)
    keep = {}
    with evaluating(model), torch.no_grad():
        model(X, keep)
    i = torch.arange(L, device=device)
    dist = (i[:, None] - i[None, :]).clamp(min=0).double()
    rows = []
    for layer, A in enumerate(keep["maps"]):
        A = A.double()
        for head in range(A.shape[1]):
            a = A[:, head]
            rows.append({"block": layer, "head": head,
                         "previous": float(a[:, i[1:], i[:-1]].mean()), "itself": float(a[:, i, i].mean()),
                         "first": float(a[:, 1:, 0].mean()), "distance": float((a * dist).sum(-1).mean())})
    return rows


def copy_test(model, V, device="cpu", length=50, n=32, seed=0):
    """Does the model copy? n sequences of `length` random tokens (not the most frequent ones), each written twice
    after [DOC]: the mean loss on the first and on the second copy. A model that copies predicts the second copy."""
    rand = E.Rand(seed)
    length = min(length, (model.s["context"] - 1) // 2)
    pool = np.arange(100 if V > 200 else 2, min(V, 1500))      # a tiny vocabulary: all but [DOC] and [?]
    seqs = pool[np.floor(rand.uniform(n * length) * len(pool)).astype(np.int64)].reshape(n, length)
    x = torch.tensor(np.concatenate([np.zeros((n, 1), dtype=np.int64), seqs, seqs], 1), device=device)
    with evaluating(model), torch.no_grad():
        z = model(x[:, :-1])
        loss = F.cross_entropy(z.reshape(-1, z.shape[-1]).double(), x[:, 1:].reshape(-1), reduction="none").view(n, -1)
    return float(loss[:, 1:length].mean()), float(loss[:, length + 1:].mean())


# =====================================================================
# 7. The copying toy: why two layers
# =====================================================================
TOY = {"symbols": 24, "half": 8, "layers": 2, "dim": 32, "heads": 2, "steps": 1500, "batch": 32, "lr": 5e-3,
       "seed": 0}


def toy_settings(**changes):
    unknown = set(changes) - set(TOY)
    if unknown:
        raise SystemExit(f"unknown toy setting: {', '.join(sorted(unknown))}")
    t = {**TOY, **changes}
    if t["heads"] < 1 or t["dim"] < 1 or t["half"] < 3 or t["symbols"] < t["half"] or t["layers"] < 1 or \
            t["dim"] % t["heads"] or t["steps"] < 1 or t["batch"] < 1:
        raise SystemExit("the toy needs half ≥ 3, symbols ≥ half, at least 1 layer, head, step and sequence, "
                         "and dim a multiple of heads")
    # the same GPT: attention only (no feed-forward network), positions learned, no dropout. Two choices differ from
    # the main model, found by trying: an output matrix of its own, and symbol vectors that start large (spread 1,
    # PyTorch's default). With the token vectors as output layer, or with GPT-2's small 0.02, the toy does not learn
    # to copy within a few thousand steps.
    s = settings(layers=t["layers"], dim=t["dim"], heads=t["heads"], context=2 * t["half"] - 1, ffn=0,
                 positions="learned", scale=False, tied=False, init_tokens=1.0, init_positions=0.1, dropout=0.0,
                 steps=t["steps"], batch=t["batch"], lr=t["lr"], warmup=0, weight_decay=0.0, seed=t["seed"])
    return t, s


def toy_batch(t, rand):
    """A batch of sequences of 2·half symbols: random filler, then h different symbols (3 ≤ h ≤ half, chosen at
    random) and the same h symbols again; so the repeat starts at a different place in every sequence. Returns the
    sequences and, for each target, whether a copy can predict it (the repeat after its first symbol)."""
    L = 2 * t["half"]
    x = np.zeros((t["batch"], L), dtype=np.int64)
    m = np.zeros((t["batch"], L - 1))
    for b in range(t["batch"]):
        h = 3 + int(rand.uniform() * (t["half"] - 2))
        seg = E.shuffled(t["symbols"], rand)[:h]
        f = L - 2 * h
        filler = np.floor(rand.uniform(f) * t["symbols"]).astype(np.int64) if f else np.zeros(0, dtype=np.int64)
        x[b] = np.concatenate([filler, seg, seg])
        m[b, f + h:] = 1          # targets x[f + h + 1 …]: the repeat's symbols after its first one
    return torch.tensor(x), torch.tensor(m)


def train_toy(log=print, dtype=torch.float32, **changes):
    """The toy, trained with Adam on the loss of every position; returns the model and its curve: the loss and the
    share right on the copyable targets, every 50 steps."""
    t, s = toy_settings(**changes)
    rand = E.Rand(t["seed"])
    model = GPT(t["symbols"], s, rand, dtype)
    opt = optimizer(model, s)
    curve = []
    for step in range(t["steps"]):
        x, m = toy_batch(t, rand)
        z = model(x[:, :-1])
        each = F.cross_entropy(z.reshape(-1, t["symbols"]), x[:, 1:].reshape(-1), reduction="none").view(m.shape)
        opt.zero_grad(set_to_none=True)
        each.mean().backward()
        opt.step()
        if step % 50 == 0 or step == t["steps"] - 1:
            m = m.to(each.dtype)
            right = ((z.argmax(-1) == x[:, 1:]).to(m.dtype) * m).sum() / m.sum()
            curve.append({"step": step, "loss": float((each.detach() * m).sum() / m.sum()), "right": float(right)})
            if log:
                log(f"  step {step:5d}  loss on the repeat {curve[-1]['loss']:.3f}  right {curve[-1]['right']:.0%}")
    return model, curve


# =====================================================================
# 8. Pretraining against training from scratch
# =====================================================================
SENTENCE_END = re.compile(r"(?<=[.!?…])\s+|\n+")


def labelled_sentences(docs, data, branch_names, context, min_words=4):
    """Every sentence of at least min_words words with its branch, from each part's documents: token numbers after
    [DOC], at most `context` of them."""
    out = {}
    for part in ("train", "valid", "test"):
        rows = []
        for i in data.parts[part]:
            for s in SENTENCE_END.split(normalise(docs[i].text)):
                if len(E.words(s)) >= min_words:
                    ids = ([0] + data.tok.encode(s))[:context]
                    rows.append((ids, branch_names.index(docs[i].branch)))
        out[part] = rows
    return out


class Classifier(nn.Module):
    """A sentence's branch: the GPT's stream after its last block (normalised), averaged over the sentence's
    tokens, then one linear layer."""

    def __init__(self, gpt, n_classes):
        super().__init__()
        self.gpt = gpt
        self.head = nn.Linear(gpt.s["dim"], n_classes)

    def forward(self, x, mask):
        z = self.gpt.stream(x)
        z = self.gpt.norm(z) if self.gpt.norm is not None else z
        mask = mask.clone()
        mask[:, 0] = 0                                    # [DOC] is not part of the sentence
        return self.head((z * mask[..., None]).sum(1) / mask.sum(1, keepdim=True))


def pad(rows, device):
    L = max(len(t) for t, _ in rows)
    x = torch.zeros(len(rows), L, dtype=torch.long)
    mask = torch.zeros(len(rows), L)
    for i, (t, _) in enumerate(rows):
        x[i, :len(t)] = torch.tensor(t)
        mask[i, :len(t)] = 1
    return x.to(device), mask.to(device), torch.tensor([c for _, c in rows], device=device)


def classifier_accuracy(model, rows, device):
    right = 0
    with evaluating(model), torch.no_grad():
        for a in range(0, len(rows), 256):
            x, mask, y = pad(rows[a:a + 256], device)
            right += (model(x, mask).argmax(1) == y).sum().item()
    return right / len(rows) if rows else math.nan


def finetune(docs, base, data, per_branch=None, mode="finetune", device="cpu", seed=0):
    """Trains a branch classifier on per_branch labelled sentences of each branch (None: all of them). mode:
    "probe" keeps the pretrained GPT as it is and trains only the last layer; "finetune" trains everything,
    starting from the pretrained GPT; "scratch" trains the same network from random weights. The step with the
    best validation accuracy is kept; returns (validation, test) accuracy."""
    names = E.branches(docs)
    rows = labelled_sentences(docs, data, names, base.s["context"])
    if not (rows["train"] and rows["valid"] and rows["test"]):
        raise SystemExit("finetune needs training, validation and test sentences: give every branch at least 4 files")
    rng = np.random.default_rng(seed)
    train_rows = rows["train"]
    if per_branch:
        train_rows = []
        for c in range(len(names)):
            mine = [r for r in rows["train"] if r[1] == c]
            train_rows += [mine[j] for j in rng.choice(len(mine), min(per_branch, len(mine)), replace=False)]
    torch.manual_seed(seed)
    gpt = copy.deepcopy(base) if mode != "scratch" else GPT(base.V, base.s, E.Rand(seed + 1))
    model = Classifier(gpt.to(device), len(names)).to(device)
    if mode == "probe":
        for p in model.gpt.parameters():
            p.requires_grad = False
    lr = {"probe": 3e-3, "finetune": 3e-4, "scratch": 1e-3}[mode]
    opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=lr, weight_decay=0.01)
    steps = max(300, min(3000, 20 * len(train_rows) // 32))
    best = (-1.0, None)
    for step in range(steps):
        batch = [train_rows[j] for j in rng.integers(0, len(train_rows), 32)]
        x, mask, y = pad(batch, device)
        if mode == "probe":
            model.gpt.eval()
        loss = F.cross_entropy(model(x, mask), y)
        opt.zero_grad()
        loss.backward()
        opt.step()
        if (step + 1) % 100 == 0 or step + 1 == steps:
            valid = classifier_accuracy(model, rows["valid"], device)
            if valid > best[0]:
                best = (valid, copy.deepcopy(model.state_dict()))
    model.load_state_dict(best[1])
    return best[0], classifier_accuracy(model, rows["test"], device), len(train_rows)


# =====================================================================
# 9. ★★ Hugging Face: a Turkish BERT fine-tuned on the branches
# =====================================================================
def hf(docs, name="dbmdz/bert-base-turkish-cased", per_branch=100, epochs=2, device="cpu"):
    """The same question as finetune, asked of a large pretrained model: BERTurk (110 million parameters, trained on
    35 GB of Turkish text) with a classification layer on top, fine-tuned on per_branch sentences of each branch.
    Downloads the model the first time (about 450 MB)."""
    try:
        from transformers import AutoModelForSequenceClassification, AutoTokenizer
    except ImportError:
        raise SystemExit("hf needs the transformers package: pip install transformers")
    names = E.branches(docs)
    s = settings()
    held = split_documents(docs, s)
    rng = np.random.default_rng(0)

    def sentences(ids):
        rows = []
        for i in ids:
            for t in SENTENCE_END.split(normalise(docs[i].text)):
                if len(E.words(t)) >= 4:
                    rows.append((t, names.index(docs[i].branch)))
        return rows

    train_rows, test_rows = sentences(held[0]), sentences(held[2])
    if not test_rows:
        raise SystemExit("hf needs test sentences: give every branch at least 3 files")
    picked = []
    for c in range(len(names)):
        mine = [r for r in train_rows if r[1] == c]
        picked += [mine[j] for j in rng.choice(len(mine), min(per_branch, len(mine)), replace=False)]
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForSequenceClassification.from_pretrained(name, num_labels=len(names),
                                                               ignore_mismatched_sizes=True).to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-5)

    def batches(rows, size, shuffle):
        order = rng.permutation(len(rows)) if shuffle else np.arange(len(rows))
        for a in range(0, len(rows), size):
            part = [rows[j] for j in order[a:a + size]]
            enc = tok([t for t, _ in part], padding=True, truncation=True, max_length=96, return_tensors="pt")
            yield {k: v.to(device) for k, v in enc.items()}, torch.tensor([c for _, c in part], device=device)

    print(f"{name}: {sum(p.numel() for p in model.parameters()):,} parameters; {len(picked)} labelled sentences")
    for epoch in range(epochs):
        model.train()
        for enc, y in batches(picked, 16, True):
            loss = model(**enc, labels=y).loss
            opt.zero_grad()
            loss.backward()
            opt.step()
        model.eval()
        right = 0
        with torch.no_grad():
            for enc, y in batches(test_rows, 64, False):
                right += (model(**enc).logits.argmax(-1) == y).sum().item()
        print(f"  epoch {epoch + 1}: test accuracy {right / len(test_rows):.1%} on {len(test_rows)} sentences")


# =====================================================================
# 10. The commands
# =====================================================================
def show(piece):
    """A token as the commands print it: a line break as ↵ (the space it may start with is ▁ already)."""
    return piece.replace("\n", "↵")


def show_tokens(docs, s):
    data = corpus_data(docs, s)
    tok = data.tok
    words = sum(len(docs[i].words) for i in data.parts["train"])
    print(f"{len(tok.chars)} characters + {len(tok.merges)} merges + [DOC] and [?] = {len(tok.vocab)} tokens")
    print("first merges: " + ", ".join(f"{a}+{b}" for a, b, _ in tok.merges[:20]))
    print(f"training text: {data.chars['train']:,} characters, {words:,} words, {len(data.train):,} tokens "
          f"({len(data.train) / words:.2f} per word)")
    for text in ("Kolonlar düşey yükleri temele aktarır.", "C30 betonda fck = 30 MPa'dır.",
                 "kolonlarımızdakiler"):
        print(f"  {text!r}: " + " | ".join(show(p) for p in tok.pieces(text)))


def show_heads(model, data, device):
    print("the mean weight a token gives to the token before it, to itself, to [DOC] at the start of the document; how "
          "far it looks on average (tokens)")
    L = model.s["context"]
    if not model.s["attention"]:
        print("  this model has no attention, so it has no heads")
    else:
        for r in head_roles(model, data.test if len(data.test) > L else data.train, device):
            name = f"block {r['block'] + 1} head {r['head'] + 1}"
            print(f"  {name:15s} before it {r['previous']:.2f}  itself {r['itself']:.2f}  [DOC] {r['first']:.2f}  "
                  f"distance {r['distance']:.1f}")
        even = sum(1 / (i + 1) for i in range(1, L)) / (L - 1)   # token i spreading evenly: 1/(i+1) to each
        print(f"  {'spread evenly':15s} before it {even:.2f}  itself {(even * (L - 1) + 1) / L:.2f}  [DOC] {even:.2f}  "
              f"distance {(L - 1) / 4:.1f}")
    if (L - 1) // 2 < 2:
        print(f"a context of {L} tokens has no room for the copy test (two copies of at least 2 tokens)")
        return
    first, second = copy_test(model, len(data.tok.vocab), device)
    print(f"random tokens written twice: loss on the first copy {first:.2f}, on the second {second:.2f} "
          + ("(the model copies)" if second < first - 1 else "(the model does not copy)"))


def compare_ngrams(model, data, device):
    if len(data.test) < 2:
        raise SystemExit("no test documents: a branch keeps a test document only when it has at least 3 files")
    print(f"test: {len(data.test):,} tokens, {data.chars['test']:,} characters")
    for order, name in ((1, "unigram (frequency)"), (2, "bigram"), (3, "trigram")):
        m = NGram(data.train, len(data.tok.vocab), order)
        loss = m.loss(data.test, window=model.s["context"])
        bpc = bits_per_char(loss, data.test, data.chars["test"])
        print(f"  {name:22s} loss {loss:.3f}  {bpc:.3f} bits per character")
    loss, _ = evaluate(model, data.test, device)
    print(f"  {'GPT':22s} loss {loss:.3f}  {bits_per_char(loss, data.test, data.chars['test']):.3f} bits per character")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")     # Turkish letters also when the output goes to a file or a pipe
    sys.stderr.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["tokens", "train", "generate", "score", "ngram", "lens", "heads", "copy",
                                            "finetune", "hf", "page"])
    parser.add_argument("what", nargs="*", help="a text")
    parser.add_argument("--corpus", default=str(E.CORPUS), help="a folder of your own texts (default: our corpus)")
    for name in ("merges", "layers", "dim", "heads", "context", "ffn", "steps", "batch", "warmup", "seed"):
        parser.add_argument(f"--{name}", type=int, default=None)
    parser.add_argument("--lr", type=float, default=None)
    parser.add_argument("--dropout", type=float, default=None)
    parser.add_argument("--positions", choices=["sin", "learned", "none"], default=None)
    parser.add_argument("--norm", choices=["pre", "post", "none"], default=None)
    parser.add_argument("--no-scale", action="store_true")
    parser.add_argument("--no-residual", action="store_true")
    parser.add_argument("--no-attention", action="store_true")
    parser.add_argument("--branches", nargs="*", default=[])
    parser.add_argument("--temperature", type=float, default=0.8)
    parser.add_argument("--top-k", type=int, default=40)
    parser.add_argument("--top-p", type=float, default=1.0)
    parser.add_argument("--tokens", type=int, default=60, help="tokens to write")
    parser.add_argument("--hf-model", default="dbmdz/bert-base-turkish-cased",
                        help="hf: a model of the Hugging Face hub")
    parser.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = parser.parse_args()
    if args.command == "copy":     # the toy needs no corpus
        changes = {k: getattr(args, k) for k in ("layers", "dim", "heads", "steps", "batch", "seed", "lr")
                   if getattr(args, k) is not None}
        t, _ = toy_settings(**changes)
        print(f"the copying toy: {t['symbols']} symbols, a segment of 3–{t['half']} symbols written twice, "
              f"{t['layers']} layer(s), {t['heads']} head(s)")
        _, curve = train_toy(**changes)
        good = next((r["step"] for r in curve if r["right"] >= 0.9), None)
        if good is not None:
            print(f"right on 90 % of the repeat from step {good}")
        else:
            why = ": one layer cannot find the earlier copy and take the symbol after it" if t["layers"] == 1 else ""
            print(f"not right on 90 % of the repeat within {t['steps']} steps{why}")
        sys.exit()
    docs = E.read_corpus(args.corpus)
    own = Path(args.corpus).resolve()
    tag = None if own == E.CORPUS else own.stem or "own"     # "--corpus .": the folder's name, not the main model's
    # for generate, --seed is the seed of the sampling, not a setting of the model: the main model writes
    model_keys = ("merges", "layers", "dim", "heads", "context", "ffn", "steps", "batch", "warmup", "lr", "dropout",
                  "positions", "norm") + (() if args.command == "generate" else ("seed",))
    changes = {k: getattr(args, k) for k in model_keys if getattr(args, k) is not None}
    if args.no_scale:
        changes["scale"] = False
    if args.no_residual:
        changes["residual"] = False
    if args.no_attention:
        changes["attention"] = False
    if args.branches and not args.what and args.command in ("generate", "score", "lens"):
        known, k = set(E.branches(docs)), 0       # --branches hidrolik "Kanalda akım": the text after the branches
        while k < len(args.branches) and args.branches[k] in known:
            k += 1
        if 0 < k < len(args.branches):
            args.what, args.branches = args.branches[k:], args.branches[:k]
    if args.branches:
        changes["branches"] = tuple(args.branches)
    chosen = settings(**changes)
    if args.command == "tokens":
        show_tokens(docs, chosen)
    elif args.command == "train":
        model, data, history = train(docs, device=args.device, tag=tag, **chosen)
        save_model(model, data, history, run_path(chosen, tag))
        loss, _ = evaluate(model, data.test, args.device)
        if not math.isnan(loss):
            print(f"test: loss {loss:.3f}, {bits_per_char(loss, data.test, data.chars['test']):.3f} bits per character")
    elif args.command == "hf":
        hf(docs, args.hf_model, device=args.device)
    elif args.command == "page":
        from_page(docs, " ".join(args.what) or "gpt_page.npz", args.device)
    else:
        model, data, _ = load_model(docs, run_path(chosen, tag), chosen, args.device, tag=tag)
        text = " ".join(args.what)
        if args.command == "generate":
            prompt, written = generate(model, data.tok, text or "Betonarme kirişlerde", args.tokens, args.temperature,
                                       args.top_k, args.top_p, args.seed or 0, args.device)
            print(data.tok.decode(prompt) + "⟨" + data.tok.decode(written) + "⟩")
        elif args.command == "score":
            ids = data.tok.encode(text or "Kolonlar düşey yükleri temele aktarır.")
            if not ids:
                raise SystemExit("Enter some text to score.")
            C = model.s["context"]
            if len(ids) > C:
                print(f"the model sees at most {C} tokens: the last {len(ids) - C} are left out")
                ids = ids[:C]
            p = surprise(model, ids, args.device)
            tri = NGram(data.train, len(data.tok.vocab), 3)
            full = [0] + ids
            print(f"{'token':>14s}  GPT p   bits   trigram p   bits")
            for i, t in enumerate(ids):
                q = tri.p(full[max(0, i - 1):i + 1], t)
                piece = show(data.tok.vocab[t])
                print(f"{piece:>14s}  {p[i]:6.1%} {-math.log2(p[i]):5.1f}   {q:8.1%}  {-math.log2(q):5.1f}")
        elif args.command == "ngram":
            compare_ngrams(model, data, args.device)
        elif args.command == "lens":
            rows = lens(model, data.tok, text or "Betonarme bir kirişte çekme kuvvetini donatı taşır.",
                        args.device)
            print("token → the right next token | what the model would write after the token vectors, block 1, …")
            for t, nxt, guesses in rows:
                print(f"  {show(t):>12s} → {show(nxt):12s} | " + "  ".join(show(g) for g, _ in guesses))
        elif args.command == "heads":
            show_heads(model, data, args.device)
        elif args.command == "finetune":
            for per in (10, 100, None):
                for mode in ("probe", "finetune", "scratch"):
                    valid, test, n = finetune(docs, model, data, per, mode, args.device)
                    print(f"  {n:6d} labelled sentences, {mode:8s}: test accuracy {test:.1%}")
