"""
Tokenization and embeddings on our own corpus (chapter 6 of the learning path): about 277,000 words of Turkish on
fifteen branches of civil engineering, written for this course by Claude and read by a second model (corpus/).

From text to tokens: Turkish lower case, words, Zipf's and Heaps' laws, BPE written from scratch, and what Turkish
costs in tokens. From tokens to vectors: TF-IDF search, which branch a paragraph comes from (softmax regression),
counting (co-occurrence, PPMI, SVD) and prediction (word2vec: skip-gram with negative sampling, in PyTorch).
Reading the space: nearest neighbours, analogies (b − a + c), two trainings laid on each other by an orthogonal
transformation (Procrustes: a rotation, with a reflection if needed), a map. The chapter's web page runs the same algorithms with the same random numbers.

Run:  python Embeddings_Corpus.py stats                      words, Zipf and Heaps, the vocabulary branch by branch
      python Embeddings_Corpus.py bpe                        train BPE: its first merges and the suffixes it finds
      python Embeddings_Corpus.py bpe --word kolonlarımızdakiler    ... and how it splits a word
      python Embeddings_Corpus.py cost                       the same documents in Turkish and English: tokens
      python Embeddings_Corpus.py search "kolon donatısı paslanırsa ne olur"    TF-IDF search in the paragraphs
      python Embeddings_Corpus.py classify                   which branch is a paragraph from? (softmax regression)
      python Embeddings_Corpus.py ppmi                       counting: co-occurrence, PPMI and SVD -> runs/embeddings/
      python Embeddings_Corpus.py train --seed 0             prediction: skip-gram with negative sampling (PyTorch)
      python Embeddings_Corpus.py neighbors kolon kanal      nearest neighbours (--model sgns or ppmi, --seed)
      python Embeddings_Corpus.py analogy beton basınç donatı      beton : basınç = donatı : ?
      python Embeddings_Corpus.py align                      two seeds, and counting against prediction (Procrustes)
      python Embeddings_Corpus.py map --branches betonarme hidrolik ulastirma-trafik     a map of their words (PCA)
      python Embeddings_Corpus.py hf                         the same BPE with Hugging Face's tokenizers
      python Embeddings_Corpus.py gensim                     gensim's Word2Vec and FastText; words never seen
Options: --corpus FOLDER (your own texts instead: .txt files, in subfolders by topic), --dim, --window, --epochs,
         --min-count, --merges, --seed, --device cpu|cuda. A model's file name holds its settings, so a quick test
         (--epochs 1, --min-count 2) never overwrites the default model.

Needs: pip install torch numpy matplotlib   (a CPU is enough: ppmi takes seconds, train about four minutes)
       hf needs  pip install tokenizers,  gensim needs  pip install gensim
       the corpus: the folder corpus/ next to this file, or corpus.zip from the chapter's Coding tab put there
"""
import argparse
import heapq
import itertools
import json
import math
import re
import sys
import time
import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from torch import nn


#--------------- Hyperparameters ---------------#
MIN_COUNT = 5        # a word needs this many occurrences in the corpus to get a vector
DIM = 50             # dimensions of a word vector
WINDOW = 5           # words on each side that count as a word's context
NEGATIVE = 5         # random "noise" words per (word, context) pair: negative sampling
SUBSAMPLE = 1e-3     # frequent words are dropped at random (word2vec's t)
ALPHA = 0.75         # counts are raised to this power: the noise distribution, and the context smoothing of PPMI
EPOCHS = 30
LR = 0.025           # skip-gram's step size, falling linearly towards LR / 10,000
BATCH = 512          # (word, context) pairs per update
MERGES = 2000        # BPE merges
SEED = 0
#-----------------------------------------------#

CORPUS = Path(__file__).resolve().parent / "corpus"
RUNS = Path("runs/embeddings")
# the corpus's folders, in the order of the plan: (Turkish name, English name)
BRANCHES = {
    "mekanik": ("Mekanik", "Mechanics"),
    "yapi-statigi": ("Yapı statiği", "Structural analysis"),
    "betonarme": ("Betonarme", "Reinforced concrete"),
    "celik": ("Çelik yapılar", "Steel structures"),
    "ahsap-yigma": ("Ahşap ve yığma yapılar", "Timber and masonry structures"),
    "yapi-malzemesi": ("Yapı malzemesi", "Building materials"),
    "hidrolik": ("Hidrolik", "Hydraulics"),
    "ulastirma-trafik": ("Ulaştırma ve trafik", "Transport and traffic"),
    "yapi-isletmesi": ("Yapı işletmesi", "Construction management"),
    "zemin": ("Zemin mekaniği", "Soil mechanics"),
    "deprem": ("Deprem mühendisliği", "Earthquake engineering"),
    "su-kaynaklari": ("Su kaynakları", "Water resources"),
    "yol": ("Yol ve demiryolu", "Highway and railway engineering"),
    "is-guvenligi": ("İş sağlığı ve güvenliği", "Occupational health and safety"),
    "olcme": ("Ölçme bilgisi", "Surveying"),
}
END = "</w>"         # BPE marks the end of a word: "lar" that ends a word and "lar" inside a word are different pieces


class Rand:
    """mulberry32, a small 32-bit random generator. Its numbers are the same as the web page's (rand.ts in
    web/src/engines), so a training here and one in the browser drop the same words, draw the same windows and the
    same noise words. Its state only goes up by a constant at each draw, so NumPy can make many numbers at once."""

    STEP = 0x6D2B79F5
    MASK = 0xFFFFFFFF

    def __init__(self, seed):
        self.a = seed & self.MASK

    def uniform(self, n=None):
        """n numbers in [0, 1), or one number if n is None."""
        m = 1 if n is None else n
        a = (self.a + self.STEP * np.arange(1, m + 1, dtype=np.uint64)) & self.MASK
        self.a = (self.a + self.STEP * m) & self.MASK
        t = ((a ^ (a >> 15)) * (a | 1)) & self.MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & self.MASK)) & self.MASK) ^ t
        u = ((t ^ (t >> 14)) & self.MASK) / 4294967296.0
        return float(u[0]) if n is None else u

    def gauss(self, n):
        """n standard normal numbers (Box-Muller, two uniform numbers each)."""
        u = self.uniform(2 * n)
        return np.sqrt(-2 * np.log(1 - u[0::2])) * np.cos(2 * np.pi * u[1::2])


def shuffled(n, rand):
    """0 … n-1 in a random order (Fisher-Yates, from the end), as on the web page."""
    order = list(range(n))
    if n > 1:
        picks = (rand.uniform(n - 1) * np.arange(n, 1, -1)).astype(np.int64).tolist()
        for i, j in zip(range(n - 1, 0, -1), picks):
            order[i], order[j] = order[j], order[i]
    return np.array(order, dtype=np.int64)


def power(x, alpha):
    """x ** alpha; for 0.75 as sqrt(sqrt(x³)), which JavaScript computes to the same last digit."""
    return np.sqrt(np.sqrt(x * x * x)) if alpha == 0.75 else x ** alpha


# =====================================================================
# 1. Reading the corpus
# =====================================================================
@dataclass
class Doc:
    branch: str          # the folder, e.g. "betonarme"
    file: str
    kind: str            # ders-notu, cozumlu-ornek, saha-notu, rapor, terimler, soru-cevap or vaka
    title: str
    lang: str            # tr or en
    text: str            # the document without its header
    source: str = ""     # a translation: the file name of the Turkish original
    words: list = field(default_factory=list)


def tr_lower(text):
    """Turkish lower case. Python's lower() alone turns I into i (it should be ı) and İ into i and a combining dot."""
    return text.replace("I", "ı").replace("İ", "i").lower()


LETTER_RUNS = re.compile(r"[^\W\d_]+")   # "word characters" that are not digits or _


def words(text, lang="tr"):
    """The words of a text: runs of letters, in lower case. Everything else separates words, so TBDY'ye gives
    "tbdy" and "ye", and C30/37 gives "c"."""
    text = unicodedata.normalize("NFC", text)            # one code point per letter: ş, not s and a cedilla
    text = tr_lower(text) if lang == "tr" else text.lower()
    out = []
    for run in LETTER_RUNS.findall(text):
        if run.isalpha():
            out.append(run)
        else:   # \w also takes ², ³ and ₁ (numbers, though not digits): cut them out, so that m² is the word "m"
            out.extend("".join(g) for is_letter, g in itertools.groupby(run, str.isalpha) if is_letter)
    return out


def header(text):
    """The "key: value" lines between the two --- lines at the top of a document, and the text after them."""
    lines = text.split("\n")
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                meta = {}
                for line in lines[1:i]:
                    if ":" in line:
                        key, value = line.split(":", 1)
                        meta[key.strip()] = value.strip()
                return meta, "\n".join(lines[i + 1:])
    return {}, text


def read_text(path):
    """A file's text: UTF-8, or Windows' Turkish code page (cp1254) for files saved by older editors; newlines as \n."""
    data = path.read_bytes()
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        text = data.decode("cp1254", errors="replace")
        print(f"note: {path.name} is not UTF-8; read as Windows Turkish (cp1254)", file=sys.stderr)
    text = text[1:] if text.startswith("\ufeff") else text
    return text.replace("\r\n", "\n").replace("\r", "\n")


def texts_in(folder):
    """The documents in a folder: its .txt files, and its .md files that start with a --- header (so a README.md or
    other notes are left out)."""
    if not folder.is_dir():
        return []
    return [f for f in sorted(folder.glob("*.md")) if read_text(f).startswith("---")] + sorted(folder.glob("*.txt"))


def read_corpus(root=CORPUS, lang="tr", required=True):
    """The documents of one language. root is our corpus, or a folder of your own texts: each subfolder is a branch
    (a subfolder named en/ holds translations), and the files directly in the folder form a branch named after it;
    or a single file. Documents without a word are left out."""
    root = Path(root)
    archive = root.parent / "corpus.zip"
    if not root.exists() and root == CORPUS and archive.exists():
        import zipfile
        zipfile.ZipFile(archive).extractall(root.parent)
        print(f"unpacked {archive.name}: {root.name}/ is ready")
    if not root.exists():
        raise SystemExit(f"{root} is not there. The corpus comes with the course: download corpus.zip from the Coding "
                         "tab of the chapter's page and put it next to this file (it is unpacked on the first run).")
    if root.is_file() and root.suffix.lower() == ".zip":
        raise SystemExit(f"{root} is a zip file: unpack it and give the folder (our corpus.zip is unpacked by itself "
                         "when it lies next to this file)")
    folders = sorted(p for p in root.iterdir() if p.is_dir()) if root.is_dir() else []
    if [f.name for f in folders] == ["corpus"] and not texts_in(root):
        root = folders[0]     # corpus.zip unpacked by hand into a folder of its own name: corpus/corpus/...
    if root.is_file():
        groups = [(root.stem, [root])]
    else:
        groups = []
        for folder in sorted(p for p in root.iterdir() if p.is_dir() and p.name not in ("dallar", "en")):
            groups.append((folder.name, texts_in(folder / "en" if lang == "en" else folder)))
        own = texts_in(root / "en" if lang == "en" else root)
        if own:
            groups.append((root.name, own))
    docs = []
    for branch, paths in groups:
        for path in paths:
            meta, body = header(read_text(path))
            doc = Doc(branch, path.name, meta.get("tur", ""), meta.get("baslik", path.stem), lang, body,
                      meta.get("kaynak", ""))
            doc.words = words(body, lang)
            if doc.words:
                docs.append(doc)
    if not docs and required:
        raise SystemExit(f"no documents with words in {root} (.txt files, or .md files with a --- header)")
    return docs


def branches(docs):
    """The branches of the documents: the corpus's in the order of the plan, then any others."""
    present = {d.branch for d in docs}
    return [b for b in BRANCHES if b in present] + sorted(present - set(BRANCHES))


def branch_name(b):
    return BRANCHES.get(b, (b, b))[0]


def paragraphs(docs, min_words=10):
    """The paragraphs (blocks between blank lines) with at least min_words words: what search returns and what the
    branch classifier reads. A list of (document number, text, words)."""
    out = []
    for i, d in enumerate(docs):
        for block in re.split(r"\n[ \t\r]*\n", d.text):
            w = words(block, d.lang)
            if len(w) >= min_words:
                out.append((i, block.strip(), w))
    return out


def split_documents(docs, test=3, seed=SEED):
    """test documents of every branch, chosen at random, are kept apart: the classifier never reads a paragraph of
    them, so it cannot simply recognise a document. A small branch gives at most a third of its documents.
    Returns the numbers of the test documents."""
    rand = Rand(seed)
    held = set()
    for b in branches(docs):
        ids = [i for i, d in enumerate(docs) if d.branch == b]
        held |= {ids[j] for j in shuffled(len(ids), rand)[:min(test, len(ids) // 3)]}
    return held


# =====================================================================
# 2. Words: Zipf's and Heaps' laws
# =====================================================================
def line_fit(x, y):
    """Slope and intercept of the least-squares line through the points (x, y)."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    xm, ym = x.mean(), y.mean()
    slope = np.sum((x - xm) * (y - ym)) / np.sum((x - xm) ** 2)
    return float(slope), float(ym - slope * xm)


def zipf(counts, top=1000):
    """s in f(r) ∝ r^-s: the r-th most frequent word occurs about 1/r^s times as often as the first. Fitted on the
    log-log plot of the top ranks."""
    f = sorted(counts.values(), reverse=True)[:top]
    slope, _ = line_fit(np.log(np.arange(1, len(f) + 1)), np.log(f))
    return -slope


HEAPS_MARKS = (1000, 2000, 5000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000)


def heaps(docs, seed=SEED):
    """V(N) = K·N^β: the number of different words after N words of text, the documents in a random order.
    Returns β, K and the points."""
    seen, n, points = set(), 0, []
    for i in shuffled(len(docs), Rand(seed)):
        for w in docs[i].words:
            seen.add(w)
            n += 1
            if n in HEAPS_MARKS:
                points.append((n, len(seen)))
    if not points or points[-1][0] != n:
        points.append((n, len(seen)))
    if len(points) < 2:
        return None      # under 1,000 words there is one point only: nothing to fit
    beta, log_k = line_fit(np.log([p[0] for p in points]), np.log([p[1] for p in points]))
    return beta, math.exp(log_k), points


def stats(docs):
    c = Counter(w for d in docs for w in d.words)
    n = sum(c.values())
    once = sum(1 for v in c.values() if v == 1)
    print(f"{len(docs)} documents, {n} words, {len(c)} different words; {once} of them ({once / len(c):.0%}) occur once")
    print("most frequent:", ", ".join(f"{w} {k}" for w, k in c.most_common(15)))
    if len(c) > 1:
        print(f"Zipf: the frequency of the r-th word falls like 1/r^{zipf(c):.2f}")
    fit = heaps(docs)
    if fit:
        beta, k, points = fit
        print(f"Heaps: after N words, about {k:.1f}·N^{beta:.2f} different words "
              f"({', '.join(f'{a}: {b}' for a, b in points[-3:])})")
    else:
        print("Heaps: too little text for a fit (under 1,000 words)")
    print("\nthe vocabulary, branch by branch:")
    seen = set()
    for b in branches(docs):
        mine = {w for d in docs if d.branch == b for w in d.words}
        size = sum(len(d.words) for d in docs if d.branch == b)
        print(f"  {branch_name(b):26s} {size:6d} words, {len(mine):5d} different, {len(mine - seen):5d} new"
              f"  -> {len(seen | mine):6d}")
        seen |= mine
    held = split_documents(docs)
    if not held:
        print("\ntoo few documents per branch to keep some apart (it takes 3 in a branch)")
        return
    known = {w for i, d in enumerate(docs) if i not in held for w in d.words}
    test = [w for i in sorted(held) for w in docs[i].words]
    unseen = [w for w in test if w not in known]
    each = "3 per branch" if len(held) == 3 * len(branches(docs)) else "up to 3 per branch, a third of a small one"
    print(f"\n{len(held)} documents kept apart ({each}): {len(unseen) / len(test):.1%} of their {len(test)} words "
          f"never occur in the other documents, e.g. {', '.join(sorted(set(unseen))[:8])}")


# =====================================================================
# 3. BPE: pieces of words
# =====================================================================
def train_bpe(word_list, merges=MERGES):
    """Byte pair encoding (Sennrich, Haddow and Birch 2016): every word starts as letters, the last one marked with
    </w>; then, again and again, the two neighbouring pieces seen together most often (counted over the whole text)
    become one piece. Ties go to the pair that sorts first, so Python and JavaScript learn the same merges. The
    counts are only updated for the words a merge touches, and a heap finds the next pair. Returns the merges as
    (left, right, count)."""
    freq = Counter(word_list)
    vocab = sorted(freq)
    syms = [list(w[:-1]) + [w[-1] + END] for w in vocab]
    fr = [freq[w] for w in vocab]
    count = Counter()
    where = defaultdict(set)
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
            n, j = [], 0
            while j < len(s):
                if j < len(s) - 1 and s[j] == a and s[j + 1] == b:
                    n.append(a + b)
                    j += 2
                else:
                    n.append(s[j])
                    j += 1
            syms[i] = n
            for q in zip(n, n[1:]):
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


class BPE:
    """Splits words with learned merges: the merge learned earliest among neighbouring pieces goes first."""

    def __init__(self, merges):
        self.merges = merges
        self.rank = {(a, b): i for i, (a, b, _) in enumerate(merges)}
        self.cache = {}

    def split(self, word):
        if word not in self.cache:
            s = list(word[:-1]) + [word[-1] + END]
            while len(s) > 1:
                ranks = [self.rank.get(p, math.inf) for p in zip(s, s[1:])]
                j = int(np.argmin(ranks))
                if ranks[j] == math.inf:
                    break
                s = s[:j] + [s[j] + s[j + 1]] + s[j + 2:]
            self.cache[word] = s
        return self.cache[word]

    def tokens(self, word_list):
        return sum(len(self.split(w)) for w in word_list)


def suffix_pieces(word_list, bpe, top=30):
    """The pieces BPE puts at the end of words after another piece, most frequent first (only those that almost
    always come after another piece, i.e. are almost never words of their own): Turkish suffixes."""
    tail, every = Counter(), Counter()
    for w in word_list:
        s = bpe.split(w)
        every[s[-1]] += 1
        if len(s) > 1:
            tail[s[-1]] += 1
    rows = [p for p, c in tail.most_common() if c / every[p] > 0.8 and len(p) > len(END)]
    return [p[:-len(END)] for p in rows[:top]]


def show_bpe(docs, merges, word=None):
    all_words = [w for d in docs for w in d.words]
    started = time.time()
    learned = train_bpe(all_words, merges)
    print(f"{len(learned)} merges learned from {len(all_words)} words in {time.time() - started:.1f} s")
    print("the first 30:", " ".join((a + b).replace(END, "_") for a, b, _ in learned[:30]))
    bpe = BPE(learned)
    print("pieces at the end of words (_ marks the end of a word):", " ".join(p + "_" for p in suffix_pieces(all_words, bpe)))
    born = {}
    for i, (a, b, _) in enumerate(learned):
        if b.endswith(END):
            born.setdefault((a + b)[:-len(END)], i + 1)     # the first merge that makes it, as on the web page
    print("where common suffixes were born:", ", ".join(f"-{s} merge {born[s]}" for s in ("lar", "ler", "ları", "dır", "nın")
                                                          if s in born))
    print(f"tokens per word: {bpe.tokens(all_words) / len(all_words):.2f}")
    for w in [word] if word else ["kolonlarımızdakiler", "betonarme", "debisinin", "şantiyedeki"]:
        w = tr_lower(w)
        print(f"  {w}: {' '.join(p.replace(END, '_') for p in bpe.split(w))}")


def token_cost(tr_docs, en_docs, merges=MERGES):
    """The same documents in Turkish and English (the translations in en/): tokens per word with each language's own
    BPE, and with the English BPE, as a tokenizer trained mostly on English would cut Turkish. The translated
    documents are split in two halves; each BPE learns from one half (the same content in both languages) and is
    measured on the other, then the halves swap."""
    by_name = {(d.branch, d.file): d for d in tr_docs}
    pairs = []
    for e in en_docs:
        if (e.branch, e.source) in by_name:
            pairs.append((by_name[e.branch, e.source], e))
    if not pairs:
        raise SystemExit("no translated documents (en/ folders) in this corpus")
    half = [[], []]
    for b in branches([p[0] for p in pairs]):
        for k, p in enumerate(q for q in pairs if q[0].branch == b):
            half[k % 2].append(p)
    totals = Counter()
    for train, test in ((half[0], half[1]), (half[1], half[0])):
        tr_bpe = BPE(train_bpe([w for t, _ in train for w in t.words], merges))
        en_bpe = BPE(train_bpe([w for _, e in train for w in e.words], merges))
        for t, e in test:
            totals["tr words"] += len(t.words)
            totals["en words"] += len(e.words)
            totals["tr/tr"] += tr_bpe.tokens(t.words)
            totals["en/en"] += en_bpe.tokens(e.words)
            totals["tr/en"] += en_bpe.tokens(t.words)
    translated = {(t.branch, t.file) for t, _ in pairs}
    rest = [w for d in tr_docs if (d.branch, d.file) not in translated for w in d.words]
    big = BPE(train_bpe(rest, merges))
    totals["tr/big"] = sum(big.tokens(t.words) for t, _ in pairs)
    print(f"{len(pairs)} documents in both languages: {totals['tr words']} Turkish and {totals['en words']} English words")
    print(f"  English text, English BPE:  {totals['en/en']:6d} tokens  ({totals['en/en'] / totals['en words']:.2f} per word)")
    print(f"  Turkish text, Turkish BPE:  {totals['tr/tr']:6d} tokens  ({totals['tr/tr'] / totals['tr words']:.2f} per word)"
          f"  -> {totals['tr/tr'] / totals['en/en']:.2f} times the English")
    print(f"  Turkish text, English BPE:  {totals['tr/en']:6d} tokens  ({totals['tr/en'] / totals['tr words']:.2f} per word)"
          f"  -> {totals['tr/en'] / totals['en/en']:.2f} times the English")
    print(f"  Turkish text, a Turkish BPE trained on the other {len(tr_docs) - len(pairs)} documents: {totals['tr/big']} "
          f"tokens ({totals['tr/big'] / totals['tr words']:.2f} per word)")
    return totals


# =====================================================================
# 4. TF-IDF: search, and which branch a paragraph comes from
# =====================================================================
class TfIdf:
    """A text as a vector over the vocabulary: each word's count times log(N / df), where df is the number of the
    N texts the word occurs in (a word in every text weighs nothing), scaled to length 1."""

    def __init__(self, word_lists, min_df=1):
        df = Counter(w for ws in word_lists for w in set(ws))
        self.vocab = sorted(w for w, c in df.items() if c >= min_df)
        self.index = {w: i for i, w in enumerate(self.vocab)}
        self.idf = np.array([math.log(len(word_lists) / df[w]) for w in self.vocab])

    def vector(self, ws):
        """(indices, values) of one text's vector."""
        c = Counter(w for w in ws if w in self.index)
        idx = np.array(sorted(self.index[w] for w in c), dtype=np.int64)
        val = np.array([c[self.vocab[i]] * self.idf[i] for i in idx])
        norm = math.sqrt(float(np.sum(val * val)))
        return idx, (val / norm if norm > 0 else val)

    def matrix(self, word_lists):
        """The vectors of many texts as a sparse matrix: (row of each value, column, value)."""
        rows, cols, vals = [], [], []
        for r, ws in enumerate(word_lists):
            idx, val = self.vector(ws)
            rows.append(np.full(len(idx), r))
            cols.append(idx)
            vals.append(val)
        return np.concatenate(rows), np.concatenate(cols), np.concatenate(vals)


def sparse(rows, cols, vals, shape):
    """A sparse matrix from its non-zero entries, for PyTorch's fast products."""
    index = torch.tensor(np.vstack([rows, cols]))
    return torch.sparse_coo_tensor(index, torch.tensor(vals), shape, check_invariants=False).coalesce()


def sparse_times(rows, cols, vals, n_rows, M):
    """(sparse matrix) @ M."""
    return torch.sparse.mm(sparse(rows, cols, vals, (n_rows, M.shape[0])), torch.tensor(M)).numpy()


def search(docs, query, k=5):
    units = paragraphs(docs)
    if not units:
        raise SystemExit("no paragraph of at least 10 words to search in")
    tfidf = TfIdf([u[2] for u in units])
    rows, cols, vals = tfidf.matrix([u[2] for u in units])
    q = np.zeros((len(tfidf.vocab), 1))
    idx, val = tfidf.vector(words(query))
    q[idx, 0] = val
    score = sparse_times(rows, cols, vals, len(units), q)[:, 0]
    print(f"{len(units)} paragraphs; the query's words in the vocabulary: "
          f"{', '.join(tfidf.vocab[i] for i in idx) or '(none)'}")
    if not len(idx):
        print("none of the query's words occurs in a paragraph: TF-IDF has nothing to match")
        return
    for r in np.argsort(-score, kind="stable")[:k]:
        if score[r] <= 0:
            break
        d = docs[units[r][0]]
        print(f"\n{score[r]:.3f}  {branch_name(d.branch)} / {d.title}\n  {units[r][1][:300]}")


def softmax_regression(X, y, n_classes, epochs=200, lr=0.05, l2=1e-4):
    """A linear layer (chapter 2) and softmax (chapter 3) on TF-IDF vectors: logits = X·W + b, the mean cross-entropy plus
    l2/2·|W|², full-batch Adam from zero weights (so the web page gets the same weights). X is (rows, cols, vals,
    n, features)."""
    rows, cols, vals, n, n_feat = X
    Xs, Xt = sparse(rows, cols, vals, (n, n_feat)), sparse(cols, rows, vals, (n_feat, n))
    W = np.zeros((n_feat, n_classes))
    b = np.zeros(n_classes)
    Y = np.eye(n_classes)[y]
    m = [np.zeros_like(W), np.zeros_like(b)]
    v = [np.zeros_like(W), np.zeros_like(b)]
    b1, b2, eps, b1t, b2t = 0.9, 0.999, 1e-8, 1.0, 1.0
    for _ in range(epochs):
        z = torch.sparse.mm(Xs, torch.from_numpy(W)).numpy() + b
        z -= z.max(1, keepdims=True)
        p = np.exp(z)
        p /= p.sum(1, keepdims=True)
        g = (p - Y) / n                                  # d(mean cross-entropy) / d(logits)
        gW = torch.sparse.mm(Xt, torch.from_numpy(g)).numpy()   # Xᵀ·g
        grads = [gW + l2 * W, g.sum(0)]
        b1t *= b1
        b2t *= b2
        for param, grad, mm, vv in zip((W, b), grads, m, v):
            mm *= b1
            mm += (1 - b1) * grad
            vv *= b2
            vv += (1 - b2) * grad * grad
            param -= lr * (mm / (1 - b1t)) / (np.sqrt(vv / (1 - b2t)) + eps)
    return W, b


def classify(docs):
    units = paragraphs(docs)
    names = branches(docs)
    held = split_documents(docs)
    train = [u for u in units if u[0] not in held]
    test = [u for u in units if u[0] in held]
    if len(names) < 2 or not train or not test:
        raise SystemExit("classify needs at least two branches, and a branch of at least 3 documents for the test "
                         "(a third of its documents is kept apart)")
    tfidf = TfIdf([u[2] for u in train], min_df=2)
    if not tfidf.vocab:
        raise SystemExit("too little text to classify: no word occurs in two training paragraphs")
    label = {b: i for i, b in enumerate(names)}
    y_train = np.array([label[docs[u[0]].branch] for u in train])
    y_test = np.array([label[docs[u[0]].branch] for u in test])
    X = (*tfidf.matrix([u[2] for u in train]), len(train), len(tfidf.vocab))
    started = time.time()
    W, bias = softmax_regression(X, y_train, len(names))
    rows, cols, vals = tfidf.matrix([u[2] for u in test])
    pred = np.argmax(sparse_times(rows, cols, vals, len(test), W) + bias, 1)
    print(f"{len(train)} paragraphs to learn from, {len(test)} to test (from {len(held)} documents it never saw); "
          f"{len(tfidf.vocab)} words; {time.time() - started:.1f} s")
    print(f"correct: {np.mean(pred == y_test):.1%}")
    confusion = np.zeros((len(names), len(names)), int)
    np.add.at(confusion, (y_test, pred), 1)
    print("confusion matrix (rows: the true branch, columns: the predicted one)")
    for i, b in enumerate(names):
        print(f"  {branch_name(b)[:18]:18s} " + " ".join(f"{x:3d}" for x in confusion[i]))
    print("the words that speak most for each branch (its largest weights):")
    for i, b in enumerate(names):
        top = np.argsort(-W[:, i], kind="stable")[:6]
        print(f"  {branch_name(b)}: {', '.join(tfidf.vocab[j] for j in top)}")


# =====================================================================
# 5. Counting: co-occurrence, PPMI and SVD
# =====================================================================
def vocabulary(docs, min_count=MIN_COUNT):
    """The words that get a vector: at least min_count occurrences, the most frequent first (ties alphabetically)."""
    c = Counter(w for d in docs for w in d.words)
    vocab = sorted((w for w, n in c.items() if n >= min_count), key=lambda w: (-c[w], w))
    return vocab, np.array([c[w] for w in vocab], dtype=np.int64)


def id_streams(docs, index):
    """Every document as word numbers. Words without a vector are left out (as word2vec does), so a window
    reaches over them."""
    return [np.array([index[w] for w in d.words if w in index], dtype=np.int64) for d in docs]


def cooccurrence(streams, V, window=WINDOW):
    """How often word j occurs within `window` words of word i (in the same document): a sparse V x V matrix,
    returned as rows, columns and counts, sorted by row and then column."""
    keys = []
    for x in streams:
        for k in range(1, min(window, len(x) - 1) + 1):
            keys.append(x[:-k] * V + x[k:])
            keys.append(x[k:] * V + x[:-k])
    keys, n = np.unique(np.concatenate(keys), return_counts=True)
    return keys // V, keys % V, n.astype(float)


def ppmi(rows, cols, n, V, alpha=ALPHA):
    """Positive pointwise mutual information: log P(w, c) / (P(w)·P(c)), and 0 where that is below 0. "Did the two
    words occur together more often than chance would put them together?" The context probabilities come from
    counts raised to alpha, which lifts rare contexts (Levy, Goldberg and Dagan 2015)."""
    total = float(n.sum())
    row = np.bincount(rows, weights=n, minlength=V)
    col = np.bincount(cols, weights=n, minlength=V)
    smooth = power(col, alpha)
    pc = smooth / np.cumsum(smooth)[-1]
    pmi = np.log((n / total) / ((row[rows] / total) * pc[cols]))
    return np.maximum(pmi, 0.0)


def randomized_svd(rows, cols, vals, V, k=DIM, oversample=10, iterations=4, seed=SEED):
    """The k largest singular values and left singular vectors of a sparse V x V matrix A, without ever writing
    A out in full: A is multiplied with k + 10 random directions, then 4 times with A·Aᵀ, which turns them towards
    A's strongest directions; what is left is a small problem, solved exactly (Halko, Martinsson and Tropp 2011).
    The web page does the same, with the same random directions."""
    A, At = sparse(rows, cols, vals, (V, V)), sparse(cols, rows, vals, (V, V))
    omega = torch.tensor(Rand(seed).gauss(V * (k + oversample)).reshape(V, k + oversample))
    Q = torch.linalg.qr(torch.sparse.mm(A, omega)).Q
    for _ in range(iterations):
        Q = torch.linalg.qr(torch.sparse.mm(At, Q)).Q
        Q = torch.linalg.qr(torch.sparse.mm(A, Q)).Q
    B = torch.sparse.mm(At, Q).T                       # Qᵀ·A, (k + 10) x V
    lam, vec = torch.linalg.eigh(B @ B.T)
    top = torch.argsort(lam, descending=True)[:k]
    S = torch.sqrt(torch.clamp(lam[top], min=0)).numpy()
    U = (Q @ vec[:, top]).numpy()
    return fix_signs(U), S


def fix_signs(U):
    """A singular vector may be turned around (-u is as good as u): turn each one so that its largest entry is
    positive, so that every run gets the same vectors."""
    big = np.argmax(np.abs(U), 0)
    return U * np.where(U[big, np.arange(U.shape[1])] < 0, -1.0, 1.0)


def enough_words(vocab, min_count, dim):
    if len(vocab) <= dim:
        raise SystemExit(f"only {len(vocab)} words occur at least {min_count} times, and a vector has {dim} numbers: "
                         "give more text, a smaller --min-count or a smaller --dim")


def ppmi_embeddings(docs, dim=DIM, window=WINDOW, min_count=MIN_COUNT, seed=SEED):
    vocab, counts = vocabulary(docs, min_count)
    enough_words(vocab, min_count, dim)
    index = {w: i for i, w in enumerate(vocab)}
    started = time.time()
    rows, cols, n = cooccurrence(id_streams(docs, index), len(vocab), window)
    vals = ppmi(rows, cols, n, len(vocab))
    keep = vals > 0
    U, S = randomized_svd(rows[keep], cols[keep], vals[keep], len(vocab), dim, seed=seed)
    print(f"{len(vocab)} words; {len(n)} filled cells of the co-occurrence matrix (window {window}; every pair twice, "
          f"a b and b a), {int(keep.sum())} of them above chance (PPMI > 0); SVD in {time.time() - started:.1f} s")
    print("the largest singular values:", ", ".join(f"{s:.1f}" for s in S[:10]), "…", f"{S[-1]:.1f}")
    return {"vocab": vocab, "counts": counts, "vectors": U * np.sqrt(S), "singular": S,
            "settings": {"method": "ppmi", "dim": dim, "window": window, "min_count": min_count, "seed": seed}}


# =====================================================================
# 6. Prediction: word2vec (skip-gram with negative sampling)
# =====================================================================
class SkipGram(nn.Module):
    """Two embedding tables (Mikolov et al. 2013). v (words) is a word's vector, the one we keep; u (contexts) is
    the same word when it appears next to another. The score of a pair is u·v: the model learns to give the real
    pairs of the text a high score and pairs made with random noise words a low one."""

    def __init__(self, V, dim, rand, dtype=torch.float32):
        super().__init__()
        self.words = nn.Embedding(V, dim, sparse=True, dtype=dtype)
        self.contexts = nn.Embedding(V, dim, sparse=True, dtype=dtype)
        with torch.no_grad():   # as word2vec: v uniform in ±0.5/dim, u zero
            self.words.weight.copy_(torch.tensor((rand.uniform(V * dim).reshape(V, dim) - 0.5) / dim))
            self.contexts.weight.zero_()

    def forward(self, center, context, noise):
        v = self.words(center)                                              # B x d
        pos = (v * self.contexts(context)).sum(1)                           # u_o·v for the real pairs
        neg = torch.bmm(self.contexts(noise), v.unsqueeze(2)).squeeze(2)    # B x K: u_k·v for the noise words
        return -(F.logsigmoid(pos).sum() + F.logsigmoid(-neg).sum())


def keep_probability(counts, t=SUBSAMPLE):
    """word2vec's subsampling: a word with frequency f stays with probability sqrt(t/f) + t/f (at most 1). "ve"
    and "bir" are dropped most of the time, rare words never."""
    f = counts / counts.sum()
    return np.minimum(1.0, np.sqrt(t / f) + t / f)


def noise_cdf(counts, alpha=ALPHA):
    """Noise words are drawn in proportion to count^0.75: more often than their share for rare words."""
    s = np.cumsum(power(counts.astype(float), alpha))
    return s / s[-1]


def epoch_pairs(streams, keep, window, rand):
    """One epoch's (word, context) pairs: frequent words are dropped at random, every word that stays draws its
    window (1 … window words on each side, so near words are counted more often), then the pairs are shuffled."""
    centers, contexts = [], []
    for x in streams:
        x = x[rand.uniform(len(x)) < keep[x]]
        b = 1 + (rand.uniform(len(x)) * window).astype(np.int64)
        for k in range(1, min(window, len(x) - 1) + 1):
            right = b[:-k] >= k                 # word i looks k words ahead ...
            centers.append(x[:-k][right])
            contexts.append(x[k:][right])
            left = b[k:] >= k                   # ... and word i + k looks k words back
            centers.append(x[k:][left])
            contexts.append(x[:-k][left])
    c, o = np.concatenate(centers), np.concatenate(contexts)
    order = shuffled(len(c), rand)
    return c[order], o[order]


def train_sgns(streams, counts, dim=DIM, window=WINDOW, negative=NEGATIVE, epochs=EPOCHS, lr=LR, batch=BATCH,
               t=SUBSAMPLE, seed=SEED, device="cpu", dtype=torch.float32, log=print):
    """Skip-gram with negative sampling: for every pair, the loss is -log σ(u_o·v) - Σ log σ(-u_k·v) over
    `negative` noise words k, summed over a batch; plain SGD, the step falling linearly. Returns the word vectors,
    the context vectors and the mean loss of every epoch."""
    rand = Rand(seed)
    model = SkipGram(len(counts), dim, rand, dtype).to(device)
    opt = torch.optim.SGD(model.parameters(), lr=lr)
    keep, cdf = keep_probability(counts, t), noise_cdf(counts)
    total = done = None
    history = []
    started = time.time()
    for epoch in range(1, epochs + 1):
        c, o = epoch_pairs(streams, keep, window, rand)
        if not len(c):
            raise SystemExit("no (word, context) pairs: the text is too short for skip-gram")
        noise = np.searchsorted(cdf, rand.uniform(len(c) * negative)).reshape(len(c), negative)
        if total is None:
            total, done = len(c) * epochs, 0     # the step reaches its smallest value at the end of the last epoch
        c, o, noise = (torch.tensor(a, device=device) for a in (c, o, noise))
        loss_sum = torch.zeros((), device=device, dtype=dtype)
        for s in range(0, len(c), batch):
            opt.param_groups[0]["lr"] = lr * max(1e-4, 1 - done / total)
            done += len(c[s:s + batch])
            opt.zero_grad()
            loss = model(c[s:s + batch], o[s:s + batch], noise[s:s + batch])
            loss.backward()
            opt.step()
            loss_sum += loss.detach()
        history.append(float(loss_sum) / len(c))
        if log and (epoch == 1 or epoch % 5 == 0 or epoch == epochs):
            log(f"epoch {epoch:3d}  {len(c)} pairs  loss per pair {history[-1]:.4f}  ({time.time() - started:.0f} s)")
    return (model.words.weight.detach().cpu().double().numpy(), model.contexts.weight.detach().cpu().double().numpy(),
            history)


def sgns_embeddings(docs, dim=DIM, window=WINDOW, epochs=EPOCHS, min_count=MIN_COUNT, seed=SEED, device="cpu"):
    vocab, counts = vocabulary(docs, min_count)
    enough_words(vocab, min_count, dim)
    index = {w: i for i, w in enumerate(vocab)}
    print(f"{len(vocab)} words with at least {min_count} occurrences; {dim} dimensions, window {window}, "
          f"{NEGATIVE} noise words per pair, seed {seed}, on {device}")
    started = time.time()
    W, C, history = train_sgns(id_streams(docs, index), counts, dim, window, epochs=epochs, seed=seed, device=device)
    return {"vocab": vocab, "counts": counts, "vectors": W, "contexts": C, "history": history,
            "settings": {"method": "sgns", "dim": dim, "window": window, "min_count": min_count, "seed": seed,
                         "epochs": epochs, "negative": NEGATIVE, "lr": LR, "batch": BATCH, "subsample": SUBSAMPLE,
                         "seconds": round(time.time() - started, 1)}}


def run_path(method, dim, window, seed, tag=None, min_count=MIN_COUNT, epochs=EPOCHS):
    """A training's file: its settings are in its name (those left at their defaults are left out), so a quick test
    with other settings never overwrites the default model. tag names a corpus of your own."""
    name = f"{method}_w{window}_d{dim}" + (f"_s{seed}" if method == "sgns" or seed != SEED else "")
    if min_count != MIN_COUNT:
        name += f"_m{min_count}"
    if method == "sgns" and epochs != EPOCHS:
        name += f"_e{epochs}"
    return RUNS / (name + (f"_{tag}" if tag else "") + ".npz")


def save_run(run, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    arrays = {k: v for k, v in run.items() if isinstance(v, np.ndarray)}
    np.savez(path, words=np.array(run["vocab"]), settings=json.dumps(run["settings"]),
             history=np.array(run.get("history", [])), **arrays)
    print(f"saved {path}")


def load_run(path, want):
    """A saved training; want holds the settings it must have been trained with."""
    if not path.exists():
        what = f"train --seed {want['seed']}" if path.name.startswith("sgns") else "ppmi"
        raise SystemExit(f"{path} is not there yet: run  python Embeddings_Corpus.py {what}  first (with the same "
                         "options)")
    z = np.load(path)
    settings = json.loads(str(z["settings"]))
    other = {k: settings[k] for k, v in want.items() if k in settings and settings[k] != v}
    if other:
        raise SystemExit(f"{path} was trained with other settings ({other}): train it again")
    return {"vocab": z["words"].tolist(), "counts": z["counts"], "vectors": z["vectors"], "settings": settings}


# =====================================================================
# 7. Reading the space
# =====================================================================
def unit(E):
    """Every vector scaled to length 1: then the dot product of two vectors is the cosine of their angle."""
    return E / np.maximum(np.linalg.norm(E, axis=1, keepdims=True), 1e-12)


def neighbours(E, index, word, k=10):
    U = unit(E)
    s = U @ U[index[word]]
    s[index[word]] = -np.inf
    top = np.argsort(-s, kind="stable")[:k]
    vocab = list(index)
    return [(vocab[j], float(s[j])) for j in top]


def analogy(E, index, a, b, c, k=5):
    """a is to b as c is to ?: the words whose vectors are nearest to b - a + c (3CosAdd, Mikolov et al. 2013),
    with a, b and c left out; and the nearest word when they are kept, which is often one of them."""
    U = unit(E)
    q = U[index[b]] - U[index[a]] + U[index[c]]
    s = U @ (q / np.linalg.norm(q))
    vocab = list(index)
    kept = vocab[int(np.argmax(s))]
    s[[index[a], index[b], index[c]]] = -np.inf
    top = np.argsort(-s, kind="stable")[:k]
    return [(vocab[j], float(s[j])) for j in top], kept


def procrustes(A, B):
    """The orthogonal R that lays the vectors B on A (B·R as close to A as possible): from the SVD BᵀA = UΣVᵀ,
    R = UVᵀ. R is a rotation, or a rotation with a reflection (det R = −1). Either keeps every angle, so the
    neighbours inside B do not change."""
    U, _, Vt = np.linalg.svd(B.T @ A)
    return U @ Vt


def compare_spaces(run_a, run_b, rows=None, k=10, seed=SEED):
    """How alike two spaces are: the cosine of a word's two vectors, before and after Procrustes (fitted on a
    random half of the words and measured on the other half, so that it cannot learn the words by heart), and the
    overlap of the 10 nearest neighbours (which no rotation changes)."""
    words_b = {w: i for i, w in enumerate(run_b["vocab"])}
    ia = np.array([i for i, w in enumerate(run_a["vocab"]) if w in words_b]) if rows is None else rows
    A = unit(run_a["vectors"][ia])
    B = unit(run_b["vectors"][[words_b[run_a["vocab"][i]] for i in ia]])
    order = shuffled(len(ia), Rand(seed))
    fit, test = order[: len(ia) // 2], order[len(ia) // 2:]
    before = float(np.mean(np.sum(A[test] * B[test], 1)))
    R = procrustes(A[fit], B[fit])
    after = float(np.mean(np.sum(A[test] * (B[test] @ R), 1)))
    na, nb = A @ A.T, B @ B.T
    np.fill_diagonal(na, -np.inf)
    np.fill_diagonal(nb, -np.inf)
    ta, tb = np.argsort(-na, 1, kind="stable")[:, :k], np.argsort(-nb, 1, kind="stable")[:, :k]
    overlap = float(np.mean([len(set(x) & set(y)) / k for x, y in zip(ta, tb)]))
    return before, after, overlap


def pca2(X):
    """The two directions along which the points spread the most (principal components), and the points on them.
    Each axis is turned so that its point farthest from the middle lies on the positive side, as on the web page."""
    X = X - X.mean(0)
    _, _, Vt = np.linalg.svd(X, full_matrices=False)
    P = X @ Vt[:2].T
    far = np.argmax(np.abs(P), 0)
    return P * np.where(P[far, [0, 1]] < 0, -1.0, 1.0)


def word_branches(docs, vocab, share=0.75):
    """The branch of every word: the one that holds at least 75% of its relative frequency (its count in a branch
    divided by the branch's length), or -1 if no branch does (a shared word)."""
    names = branches(docs)
    index = {w: i for i, w in enumerate(vocab)}
    count = np.zeros((len(vocab), len(names)))
    size = np.zeros(len(names))
    for d in docs:
        j = names.index(d.branch)
        size[j] += len(d.words)
        for w in d.words:
            if w in index:
                count[index[w], j] += 1
    rel = count / size
    p = rel / rel.sum(1, keepdims=True)
    return np.where(p.max(1) >= share, p.argmax(1), -1), names


def draw_map(docs, run, chosen):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    label, names = word_branches(docs, run["vocab"])
    if not all(b in names for b in chosen):
        chosen = [b for b in chosen if b in names] or names[:3]
        print(f"map: the branches {', '.join(chosen)}")
    want = [names.index(b) for b in chosen]
    rows = np.array([i for i in range(len(run["vocab"])) if label[i] in want and run["counts"][i] >= 10])
    if len(rows) < 3:
        raise SystemExit("too few words in these branches")
    P = pca2(unit(run["vectors"][rows]))
    fig, ax = plt.subplots(figsize=(10, 8))
    for k, j in enumerate(want):
        m = label[rows] == j
        ax.scatter(P[m, 0], P[m, 1], s=12, color=plt.get_cmap("tab10")(k), label=branch_name(names[j]), alpha=0.7)
    top = rows[np.argsort(-run["counts"][rows])[:60]]
    for i in top:
        r = int(np.where(rows == i)[0][0])
        ax.annotate(run["vocab"][i], P[r], fontsize=8)
    ax.legend()
    ax.set_title(f"{len(rows)} words of {len(want)} branches: {run['settings']['method']}, first two principal components")
    path = RUNS / "map.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, dpi=120, bbox_inches="tight")
    print(f"saved {path}")


# =====================================================================
# 8. The same with libraries: Hugging Face tokenizers and gensim
# =====================================================================
def hf_bpe(docs, merges=MERGES):
    """The same BPE with Hugging Face's tokenizers library (written in Rust, used by most language models): the
    same words, the same end-of-word mark, as many merges. How many of its merges are ours?"""
    try:
        from tokenizers import Tokenizer, models, pre_tokenizers, trainers
    except ImportError:
        raise SystemExit("this step needs Hugging Face's tokenizers:  pip install tokenizers")
    all_words = [w for d in docs for w in d.words]
    alphabet = {s for w in set(all_words) for s in list(w[:-1]) + [w[-1] + END]}
    started = time.time()
    ours = train_bpe(all_words, merges)
    t_ours = time.time() - started

    def train_hf(vocab_size):
        tok = Tokenizer(models.BPE(end_of_word_suffix=END))
        tok.pre_tokenizer = pre_tokenizers.WhitespaceSplit()
        trainer = trainers.BpeTrainer(vocab_size=vocab_size, min_frequency=2, end_of_word_suffix=END, show_progress=False)
        tok.train_from_iterator((" ".join(d.words) for d in docs), trainer)
        return tok, json.loads(tok.to_str())["model"]["merges"]

    started = time.time()
    tok, theirs = train_hf(2 * len(alphabet) + merges)            # its vocabulary counts its own alphabet too:
    tok, theirs = train_hf(len(tok.get_vocab()) - len(theirs) + merges)   # find that, then train with exactly `merges`
    t_hf = (time.time() - started) / 2
    theirs = [tuple(m.split(" ")) if isinstance(m, str) else tuple(m) for m in theirs]
    same_order = next((k for k, (a, b) in enumerate(zip(ours, theirs)) if (a[0], a[1]) != b), len(theirs))
    common = len({(a, b) for a, b, _ in ours} & set(theirs))
    print(f"our BPE: {len(ours)} merges in {t_ours:.1f} s; Hugging Face: {len(theirs)} merges in {t_hf:.2f} s")
    print(f"the first {same_order} merges are the same, in the same order; {common} of {len(ours)} are in both lists")
    print("(the two break ties between pairs of equal count differently, so the order drifts apart, not the pieces)")
    for w in ["kolonlarımızdakiler", "debisinin", "şantiyedeki"]:
        print(f"  {w}: ours {' '.join(p.replace(END, '_') for p in BPE(ours).split(w))}"
              f" | HF {' '.join(p.replace(END, '_') for p in tok.encode(w).tokens)}")


def gensim_models(docs, dim=DIM, window=WINDOW, epochs=EPOCHS, seed=SEED, min_count=MIN_COUNT):
    """gensim's Word2Vec (skip-gram with negative sampling, as above) and FastText, which also learns pieces of 3–6
    letters, so that a form it never saw still gets a vector from its pieces."""
    try:
        from gensim.models import FastText, Word2Vec
    except ImportError:
        raise SystemExit("this step needs gensim:  pip install gensim")
    enough_words(vocabulary(docs, min_count)[0], min_count, 1)
    sentences = [d.words for d in docs]
    common = dict(vector_size=dim, window=window, min_count=min_count, sg=1, negative=NEGATIVE, sample=SUBSAMPLE,
                  epochs=epochs, seed=seed, workers=1)
    started = time.time()
    w2v = Word2Vec(sentences, **common)
    print(f"Word2Vec: {len(w2v.wv)} words, {time.time() - started:.0f} s")
    started = time.time()
    ft = FastText(sentences, min_n=3, max_n=6, **common)
    print(f"FastText: {len(ft.wv)} words and their letter pieces, {time.time() - started:.0f} s")
    for w in ["kolon", "kolonlarımızdakiler", "paslanırsa"]:
        known = w in w2v.wv.key_to_index
        nw = ", ".join(n for n, _ in w2v.wv.most_similar(w, topn=5)) if known else "not in its vocabulary"
        nf = ", ".join(n for n, _ in ft.wv.most_similar(w, topn=5))
        print(f"  {w}: Word2Vec {nw} | FastText{'' if w in ft.wv.key_to_index else ' (from its pieces)'} {nf}")
    if not all(w in w2v.wv.key_to_index for w in ("basınç", "donatı", "beton")):
        return      # a corpus of your own without these words
    for model, name in ((w2v, "Word2Vec"), (ft, "FastText")):
        top = model.wv.most_similar(positive=["basınç", "donatı"], negative=["beton"], topn=3)
        print(f"  {name}: basınç - beton + donatı = {', '.join(f'{n} {s:.2f}' for n, s in top)}")


# =====================================================================
# 9. The command line
# =====================================================================
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")     # Turkish letters also when the output goes to a file or a pipe
    sys.stderr.reconfigure(encoding="utf-8")     # ... and in the error messages
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["stats", "bpe", "cost", "search", "classify", "ppmi", "train",
                                            "neighbors", "analogy", "align", "map", "hf", "gensim"])
    parser.add_argument("what", nargs="*", help="the query, the words, or the three words of an analogy")
    parser.add_argument("--corpus", default=str(CORPUS), help="a folder of your own texts (default: our corpus)")
    parser.add_argument("--model", choices=["sgns", "ppmi"], default="sgns")
    parser.add_argument("--word", default=None, help="bpe: a word to split")
    parser.add_argument("--branches", nargs="*", default=["betonarme", "hidrolik", "ulastirma-trafik"])
    parser.add_argument("--dim", type=int, default=DIM)
    parser.add_argument("--window", type=int, default=WINDOW)
    parser.add_argument("--epochs", type=int, default=EPOCHS)
    parser.add_argument("--min-count", type=int, default=MIN_COUNT)
    parser.add_argument("--merges", type=int, default=MERGES)
    parser.add_argument("--seed", type=int, default=SEED)
    parser.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = parser.parse_args()
    own = Path(args.corpus).resolve()
    tag = None if own == CORPUS else own.stem or "own"       # "--corpus .": the folder's name, not the main model's
    docs = read_corpus(args.corpus)

    def model(seed=args.seed, method=args.model):
        want = {"dim": args.dim, "window": args.window, "min_count": args.min_count, "seed": seed}
        if method == "sgns":
            want["epochs"] = args.epochs
        return load_run(run_path(method, args.dim, args.window, seed, tag, args.min_count, args.epochs), want)

    if args.command == "stats":
        stats(docs)
    elif args.command == "bpe":
        show_bpe(docs, args.merges, args.word)
    elif args.command == "cost":
        token_cost(docs, read_corpus(args.corpus, "en", required=False), args.merges)
    elif args.command == "search":
        search(docs, " ".join(args.what) or "kolon donatısı paslanırsa ne olur")
    elif args.command == "classify":
        classify(docs)
    elif args.command == "ppmi":
        save_run(ppmi_embeddings(docs, args.dim, args.window, args.min_count, args.seed),
                 run_path("ppmi", args.dim, args.window, args.seed, tag, args.min_count))
    elif args.command == "train":
        save_run(sgns_embeddings(docs, args.dim, args.window, args.epochs, args.min_count, args.seed, args.device),
                 run_path("sgns", args.dim, args.window, args.seed, tag, args.min_count, args.epochs))
    elif args.command == "neighbors":
        run = model()
        index = {w: i for i, w in enumerate(run["vocab"])}
        for w in [tr_lower(x) for x in args.what] or ["kolon", "debi", "kavşak"]:
            if w not in index:
                print(f"{w}: not in the vocabulary (fewer than {args.min_count} occurrences)")
                continue
            print(f"{w}: " + ", ".join(f"{n} {s:.2f}" for n, s in neighbours(run["vectors"], index, w)))
    elif args.command == "analogy":
        run = model()
        index = {w: i for i, w in enumerate(run["vocab"])}
        a, b, c = [tr_lower(x) for x in args.what] if len(args.what) == 3 else ["beton", "basınç", "donatı"]
        missing = [w for w in (a, b, c) if w not in index]
        if missing:
            raise SystemExit(f"not in the vocabulary: {', '.join(missing)}")
        top, kept = analogy(run["vectors"], index, a, b, c)
        print(f"{a} : {b} = {c} : ?   ({b} - {a} + {c})")
        print("  " + ", ".join(f"{w} {s:.2f}" for w, s in top))
        print(f"  with {a}, {b} and {c} kept, the nearest word would be: {kept}")
    elif args.command == "align":
        runs = {f"skip-gram, seed {s}": model(s, "sgns") for s in (args.seed, args.seed + 1)}
        runs["counting (PPMI + SVD)"] = model(method="ppmi")
        names = list(runs)
        rows = np.where(runs[names[0]]["counts"] >= 10)[0]      # the words with at least 10 occurrences
        for x, y in ((names[0], names[1]), (names[0], names[2])):
            before, after, overlap = compare_spaces(runs[x], runs[y], rows)
            print(f"{x} and {y}: cosine of a word's two vectors {before:.2f}, after Procrustes {after:.2f}; "
                  f"the 10 nearest neighbours overlap {overlap:.0%}")
    elif args.command == "map":
        draw_map(docs, model(), args.branches)
    elif args.command == "hf":
        hf_bpe(docs, args.merges)
    elif args.command == "gensim":
        gensim_models(docs, args.dim, args.window, args.epochs, args.seed, args.min_count)
