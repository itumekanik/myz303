/**
 * Chapter 11, Coding tab: clean, zero-magic Python implementation of the full modern RAG pipeline —
 * overlapping chunking, BM25 + dense vector Hybrid RRF search, deterministic context budget packing +
 * threshold/margin abstention, and number + unit + sentence-ID verification (with downloadable demo).
 */
import { createLesson } from "../../shared/lesson.js";

const R = String.raw;

const CHUNK_CODE = `def chunk_words(text: str, size: int = 40, overlap: int = 10) -> list[str]:
    """Uzun bir raporu örtüşmeli (overlapping) parçalara böler."""
    assert 0 <= overlap < size, "overlap mutlaka size değerinden küçük olmalı"
    words = text.split()
    step = size - overlap
    chunks = []
    for start in range(0, len(words), step):
        piece = words[start : start + size]
        if not piece:
            break
        chunks.append(" ".join(piece))
        if start + size >= len(words):
            break
    return chunks`;

const HYBRID_CODE = `import math
from collections import Counter

def bm25_rank(query_tokens: list[str], docs: list[list[str]], k1: float = 1.5, b: float = 0.75) -> list[int]:
    N = len(docs)
    avgdl = max(1e-9, sum(len(d) for d in docs) / max(1, N))
    df = Counter(tok for doc in docs for tok in set(doc))
    scores = []
    for idx, doc in enumerate(docs):
        tf = Counter(doc)
        dl = len(doc)
        s = 0.0
        for t in query_tokens:
            if tf[t] == 0:
                continue
            idf = math.log((N - df[t] + 0.5) / (df[t] + 0.5) + 1.0)
            s += idf * (tf[t] * (k1 + 1)) / (tf[t] + k1 * (1 - b + b * dl / avgdl))
        scores.append((s, idx))
    return [idx for _, idx in sorted(scores, reverse=True)]

def reciprocal_rank_fusion(rankings: list[list[int]], k0: int = 60) -> list[tuple[int, float]]:
    """BM25 ve BERT Bi-Encoder sıralamalarını ham puan ölçeğine bakmadan birleştirir."""
    fused: dict[int, float] = {}
    for ranking in rankings:
        for rank, doc_id in enumerate(ranking, start=1):
            fused[doc_id] = fused.get(doc_id, 0.0) + 1.0 / (k0 + rank)
    return sorted(fused.items(), key=lambda item: item[1], reverse=True)`;

const BUDGET_CODE = `def pack_context(question: str, passages: list[str], tok_len, max_ctx: int = 128, reply_reserve: int = 32):
    """Bağlam penceresine taşmadan sığan tam pasajları ve dışarıda kalanları ayırır."""
    included, omitted = [], []
    used = 1 + tok_len(question)                         # [DOC] + soru token'ları
    for p in passages:
        need = tok_len(p)
        if used + need + reply_reserve > max_ctx:
            omitted.append(p)
            break                                        # İlk sığmayan pasajda dur (kırpmayı önle)
        included.append(p)
        used += need
    omitted.extend(passages[len(included) + len(omitted) :])
    return included, omitted

def select_evidence(scored_sentences: list[tuple[str, float]], threshold: float = 0.55, margin: float = 0.12):
    """Önce-dayanak kapıları: eşik (τ) ve ikinci adaya fark (Δ) sağlanmazsa çekimser kal."""
    ordered = sorted(scored_sentences, key=lambda x: x[1], reverse=True)
    if not ordered:
        return None, "no_candidates"
    best_id, s1 = ordered[0]
    s2 = ordered[1][1] if len(ordered) > 1 else 0.0
    if s1 < threshold:
        return None, f"abstain: s1={s1:.2f} < tau={threshold:.2f}"
    if (s1 - s2) < margin:
        return None, f"abstain: gap={s1 - s2:.2f} < margin={margin:.2f}"
    return best_id, "selected"`;

const VERIFY_CODE = `import re

AMOUNT_RE = re.compile(
    r"(?<![A-Za-z0-9/-])(?:%\\s*\\d+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?(?:\\s*(?:mm|cm|m|MPa|kN|gün)\\b|\\s*%)?)(?![A-Za-z0-9])",
    re.IGNORECASE,
)

def extract_amounts(text: str) -> set[str]:
    return {m.group(0).strip().lower().replace(",", ".") for m in AMOUNT_RE.finditer(text)}

def verify_answer_against_source(draft: str, source_sentence: str) -> tuple[bool, list[str]]:
    """Taslak cevaptaki her sayı+birim ifadesinin atıf yapılan cümlede geçtiğini denetler."""
    draft_vals = extract_amounts(draft)
    source_vals = extract_amounts(source_sentence)
    ungrounded = sorted(draft_vals - source_vals)
    return (len(ungrounded) == 0 and len(draft_vals) > 0), ungrounded`;

const STANDALONE_RAG = `"""
RAG_Pipeline_Demo.py — Tek dosyada çalışan tam RAG boru hattı:
Parçalama (overlap) → BM25 + Yoğun Vektör → Hibrit RRF → Eşik/Marj Kapısı → Bağlam Bütçesi → Sayı/Birim Doğrulama.
Sıfır dış kütüphane gerektirir! Çalıştırmak için:  python RAG_Pipeline_Demo.py
"""
import math
import re
from collections import Counter

PASSAGES = [
    ("P1.1", "K-17 numunesi ikinci okumada 18 mm yer değiştirdi."),
    ("P1.2", "K-17 numunesinde ilk okumada 12 mm kaydedildi."),
    ("P2.1", "Saha özeti: K-17 ikinci okuma gelecek hafta için planlandı."),
    ("P3.1", "C30/37 beton silindir numunesi 28 gün kür sonunda 34 MPa verdi (%12 artış)."),
]

def chunk_words(text: str, size: int = 12, overlap: int = 4) -> list[str]:
    assert 0 <= overlap < size
    words = text.split()
    step = size - overlap
    chunks = []
    for start in range(0, len(words), step):
        piece = words[start : start + size]
        if not piece:
            break
        chunks.append(" ".join(piece))
        if start + size >= len(words):
            break
    return chunks

def tokenize(text: str) -> list[str]:
    return re.findall(r"[a-zçğıöşü0-9-]+", text.casefold())

def bm25_scores(query: str, docs: list[str], k1: float = 1.5, b: float = 0.75) -> list[float]:
    tok_docs = [tokenize(d) for d in docs]
    q_toks = tokenize(query)
    N = len(tok_docs)
    avgdl = max(1e-9, sum(len(d) for d in tok_docs) / max(1, N))
    df = Counter(t for doc in tok_docs for t in set(doc))
    out = []
    for doc in tok_docs:
        tf = Counter(doc)
        s = 0.0
        for t in q_toks:
            if tf[t]:
                idf = math.log((N - df[t] + 0.5) / (df[t] + 0.5) + 1.0)
                s += idf * (tf[t] * (k1 + 1)) / (tf[t] + k1 * (1 - b + b * len(doc) / avgdl))
        out.append(s)
    return out

def rrf(rankings: list[list[int]], k0: int = 60) -> list[tuple[int, float]]:
    fused: dict[int, float] = {}
    for ranking in rankings:
        for rank, idx in enumerate(ranking, start=1):
            fused[idx] = fused.get(idx, 0.0) + 1.0 / (k0 + rank)
    return sorted(fused.items(), key=lambda x: x[1], reverse=True)

def pack_context(question: str, passages: list[str], max_words: int = 36, reply_reserve: int = 12):
    included, omitted = [], []
    used = 1 + len(question.split())
    for p in passages:
        need = len(p.split())
        if used + need + reply_reserve > max_words:
            omitted.append(p)
            break
        included.append(p)
        used += need
    omitted.extend(passages[len(included) + len(omitted) :])
    return included, omitted

def select_evidence(scored: list[tuple[str, float]], threshold: float = 0.025, margin: float = 0.0005):
    ordered = sorted(scored, key=lambda x: x[1], reverse=True)
    if not ordered:
        return None, "no_candidates"
    best_id, s1 = ordered[0]
    s2 = ordered[1][1] if len(ordered) > 1 else 0.0
    if s1 < threshold:
        return None, f"abstain: s1={s1:.4f} < tau={threshold:.4f}"
    if (s1 - s2) < margin:
        return None, f"abstain: gap={s1 - s2:.4f} < margin={margin:.4f}"
    return best_id, "selected"

AMOUNT_RE = re.compile(
    r"(?<![A-Za-z0-9/-])(?:%\\s*\\d+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?(?:\\s*(?:mm|cm|m|mpa|kn|gün)\\b|\\s*%)?)(?![A-Za-z0-9])",
    re.IGNORECASE,
)

def verify(draft: str, source: str) -> tuple[bool, list[str]]:
    norm = lambda s: {m.group(0).strip().lower().replace(",", ".") for m in AMOUNT_RE.finditer(s)}
    d_vals = norm(draft)
    s_vals = norm(source)
    missing = sorted(d_vals - s_vals)
    return (len(missing) == 0 and len(d_vals) > 0), missing

if __name__ == "__main__":
    report = " ".join(t for _, t in PASSAGES)
    print("Örtüşmeli parçalar (size=12, overlap=4):", len(chunk_words(report, 12, 4)))

    query = "K-17 ikinci okumada kaç mm yer değiştirdi?"
    texts = [t for _, t in PASSAGES]
    lex_scores = bm25_scores(query, texts)
    lex_rank = sorted(range(len(texts)), key=lambda i: lex_scores[i], reverse=True)
    # Örnek yoğun (BERT Bi-Encoder) sıralaması: anlamca P1.1 birinci, P1.2 ikinci
    dense_rank = [0, 1, 2, 3]
    fused = rrf([lex_rank, dense_rank], k0=60)
    print("\\nSorgu:", query)
    print("Hibrit RRF sıralaması:")
    for idx, score in fused:
        pid, text = PASSAGES[idx]
        print(f"  {pid}  RRF={score:.4f}  BM25={lex_scores[idx]:.2f}  | {text}")

    picked, reason = select_evidence([(PASSAGES[i][0], sc) for i, sc in fused])
    inc, om = pack_context(query, [PASSAGES[i][1] for i, _ in fused])
    print(f"\\nKapı kararı: {picked} ({reason}) | Bağlama sığan: {len(inc)}, dışarıda kalan: {len(om)}")

    best_idx = fused[0][0]
    best_id, best_text = PASSAGES[best_idx]
    for draft in ("K-17 ikinci okumada 18 mm yer değiştirdi.", "K-17 ikinci okumada 24 mm yer değiştirdi."):
        ok, bad = verify(draft, best_text)
        print(f"\\nTaslak: {draft}\\n  Kaynak ({best_id}): {best_text}\\n  Doğrulama: {'GEÇTİ' if ok else f'RED (kaynakta yok: {bad})'}")
`;

const SECTIONS = [
  {
    id: "rrc-chunk",
    title: { tr: "Örtüşmeli parçalama (Chunking + Overlap)", en: "Overlapping chunking (Chunking + Overlap)" },
    blocks: [
      {
        p: {
          tr: R`Uzun bir saha raporunu dizinlemeden önce küçük parçalara ayırırız. Sabit kesim sınırda <i>"K-17"</i> ile <i>"18 mm"</i> bilgisini ayırabileceği için kayan pencere adımını <code>step = size - overlap</code> seçerek komşu parçalar arasında %15–25 örtüşme bırakırız:`,
          en: R`Before indexing a long field report, we split it into chunks. Because hard cuts can sever <i>"K-17"</i> from <i>"18 mm"</i>, stepping by <code>size - overlap</code> preserves a 15–25% overlap across chunk boundaries:`,
        },
      },
      {
        code: CHUNK_CODE,
        name: { tr: "chunking.py", en: "chunking.py" },
        notes: [
          {
            at: "assert 0 <= overlap < size",
            text: {
              tr: "`overlap >= size` olursa adım sıfır veya negatif olur ve sonsuz döngüye girer.",
              en: "If `overlap >= size`, the step becomes zero or negative and loops forever.",
            },
          },
          {
            at: "step = size - overlap",
            text: {
              tr: "Örneğin `size = 40`, `overlap = 10` seçilirse her yeni parça bir öncekinin son 10 kelimesini koruyarak 30 kelime ilerler.",
              en: "With `size = 40` and `overlap = 10`, each chunk advances 30 words while keeping the previous 10 words as context.",
            },
          },
        ],
      },
      { links: [{ tab: "theory", section: "rr-search" }] },
    ],
  },
  {
    id: "rrc-hybrid",
    title: { tr: "BM25 + Yoğun vektör hibrit arama ve RRF birleştirme", en: "BM25 + dense hybrid search & RRF fusion" },
    blocks: [
      {
        p: {
          tr: R`Aşağıdaki iki kısa fonksiyon herhangi bir dış çerçeve olmadan <b>BM25</b> sıralamasını ve <b>RRF (Reciprocal Rank Fusion)</b> birleştirmesini çalıştırır. Bölüm 10'daki <code>sbert_biencoder.py</code> çıktısını ikinci sıralama listesi olarak <code>reciprocal_rank_fusion([bm25_ids, bert_ids])</code> içine vermeniz yeterlidir:`,
          en: R`These two compact functions implement <b>BM25</b> scoring and <b>Reciprocal Rank Fusion (RRF)</b> with zero frameworks. Simply pass Chapter 10's <code>sbert_biencoder.py</code> ranking as the second list into <code>reciprocal_rank_fusion([bm25_ids, bert_ids])</code>:`,
        },
      },
      {
        code: HYBRID_CODE,
        name: { tr: "hybrid_rrf.py", en: "hybrid_rrf.py" },
        notes: [
          {
            at: "s += idf * (tf[t] * (k1 + 1)) / (tf[t] + k1 * (1 - b + b * dl / avgdl))",
            text: {
              tr: "Matematik sekmesindeki BM25 formülünün bire bir Python karşılığı: hem terim doygunluğu (`k1`) hem uzunluk normalizasyonu (`b`) tek satırda.",
              en: "Exact line-for-line match to the Math tab's BM25 equation: both term saturation (`k1`) and length normalization (`b`).",
            },
          },
          {
            at: "fused[doc_id] = fused.get(doc_id, 0.0) + 1.0 / (k0 + rank)",
            text: {
              tr: "BM25 ve BERT'in ham puanları farklı ölçeklerde olsa da RRF yalnızca sıralama indekslerini (`rank = 1, 2, …`) toplar.",
              en: "Even though BM25 and BERT scores live on incompatible scales, RRF adds only rank positions (`rank = 1, 2, …`).",
            },
          },
        ],
      },
      {
        links: [
          { tab: "math", section: "rrm-bm25" },
          { tab: "math", section: "rrm-rrf" },
          { chapter: "bert", tab: "code", section: "btc-sbert" },
        ],
      },
    ],
  },
  {
    id: "rrc-budget",
    title: { tr: "Bağlam bütçesi paketleme ve çekimserlik kapısı", en: "Context budget packing & abstention gate" },
    blocks: [
      {
        p: {
          tr: R`Arama bittiğinde pasajları modele körlemesine yapıştırmayın: önce <b>bağlam bütçesi</b> ile sığan tam pasajları ve dışarıda kalanları açıkça kaydedin (sessiz kesme/truncation en sinsi RAG hatasıdır), ardından <b>önce-dayanak kapısıyla</b> düşük güven veya yakın yarış durumlarında çekimser kalın:`,
          en: R`Never paste retrieved passages blindly into a prompt: first run a deterministic <b>context budget</b> loop that explicitly tracks omitted passages (silent truncation is the hardest RAG bug to spot), then enforce the <b>evidence-first abstention gate</b>:`,
        },
      },
      {
        code: BUDGET_CODE,
        name: { tr: "budget_and_gates.py", en: "budget_and_gates.py" },
        notes: [
          {
            at: "if used + need + reply_reserve > max_ctx:",
            text: {
              tr: "Cevap payı (`reply_reserve`) baştan ayrılır; aksi hâlde model cevabını tamamlamadan bağlam duvarına çarpar.",
              en: "Reserves `reply_reserve` tokens upfront so the generator never hits the window ceiling mid-answer.",
            },
          },
          {
            at: "if (s1 - s2) < margin:",
            text: {
              tr: "İkinci aday birinciye `margin` kadar yakınsa karar belirsizdir → sistem uydurmak yerine `None` (çekimser) döner.",
              en: "If the runner-up sits within `margin` of the top sentence, ambiguity is too high → returns `None` (abstain).",
            },
          },
        ],
      },
      {
        links: [
          { tab: "math", section: "rrm-gates" },
          { tab: "play", section: "rr-generation" },
        ],
      },
    ],
  },
  {
    id: "rrc-verify",
    title: { tr: "Sayı + birim doğrulayıcı ve tek dosyada çalışan RAG demosu", en: "Number + unit verifier & runnable RAG demo" },
    blocks: [
      {
        p: {
          tr: R`Son savunma hattı deterministik üretim-sonrası kontroldür: GPT'nin ürettiği taslakta geçen her sayı ve birimin (<code>18 mm</code>, <code>34 MPa</code>), işaret edilen kaynak cümlede gerçekten bulunduğunu düzenli ifadeyle denetleyin. Aşağıdaki <code>RAG_Pipeline_Demo.py</code> hiçbir ek paket kurmadan saf Python'da uçtan uca çalışır:`,
          en: R`The final line of defense is deterministic post-generation verification: check with a regex that every number and unit in GPT's draft (<code>18 mm</code>, <code>34 MPa</code>) actually appears in the cited source sentence. The standalone <code>RAG_Pipeline_Demo.py</code> below runs end-to-end in pure Python with zero third-party packages:`,
        },
      },
      {
        code: VERIFY_CODE,
        name: { tr: "verify_answer.py", en: "verify_answer.py" },
        notes: [
          {
            at: "ungrounded = sorted(draft_vals - source_vals)",
            text: {
              tr: "Küme farkı: taslakta olup kaynak cümlede olmayan her değer yakalanır (ör. kaynak `18 mm` iken taslak `24 mm` yazmışsa hemen reddedilir).",
              en: "Set difference catches any value present in the draft but absent from the source sentence (e.g. `24 mm` vs `18 mm`).",
            },
          },
        ],
      },
      {
        callout: "warn",
        title: { tr: "Gerekli ama tek başına yeterli değil", en: "Necessary, not sufficient" },
        text: {
          tr: "Sayı+birim eşleşmesi uydurma sayıları yakalar; ancak kaynak cümlede 'Onaylı' yerine 'Taslak' veya 'K-17' yerine 'K-18' geçiyorsa sayı eşleşse bile iddia yanlıştır (bkz. Deneme alanındaki <i>Tek kelime farkı</i> laboratuvarı).",
          en: "Number+unit matching catches fabricated numbers, yet if the source says 'Draft' instead of 'Approved' or 'K-18' instead of 'K-17', the number still matches while the claim is false (see the <i>One-word shift</i> lab in Playground).",
        },
      },
      {
        run: {
          file: "RAG_Pipeline_Demo.py",
          text: STANDALONE_RAG,
          packages: "",
          inRepo: false,
          colab: {
            tr: "Saf Python standart kütüphanesiyle çalışır — ek kurulum bile gerekmeden tek hücrede BM25 + RRF sıralamasını ve sayı/birim doğrulamasını test edebilirsiniz.",
            en: "Uses only the Python standard library — paste and run in one cell to watch BM25 + RRF ranking and number/unit verification live.",
          },
        },
      },
      { links: [{ tab: "play", section: "rr-source-contrast" }, { tab: "practice" }] },
    ],
  },
];

createLesson({
  tab: "code",
  main: "#rrc-main",
  toc: "#rrc-toc",
  sections: SECTIONS,
  kicker: { tr: "Adım", en: "Step" },
});
