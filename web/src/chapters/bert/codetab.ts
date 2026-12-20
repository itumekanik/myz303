/**
 * Chapter 10, Coding tab: PyTorch & Hugging Face walkthrough for BERT —
 * GPT vs BERT 5-line attention diff, vectorized 15% + 80/10/10 MLM masking loop,
 * downstream task heads ([CLS], NER, Extractive QA), Sentence-BERT masked Mean Pooling +
 * Cosine Similarity (direct bridge into Ch 11 RAG), and Hugging Face AutoModelForMaskedLM.
 */
import { createLesson } from "../../shared/lesson.js";

const R = String.raw;

const DIFF_CODE = `import torch
import torch.nn as nn
import torch.nn.functional as F

class BertEmbedding(nn.Module):
    def __init__(self, vocab_size: int, d_model: int, max_len: int = 512):
        super().__init__()
        self.tok = nn.Embedding(vocab_size, d_model)
        self.seg = nn.Embedding(2, d_model)              # Segment A (0) ve Segment B (1)
        self.pos = nn.Embedding(max_len, d_model)        # Öğrenilen konum gömmesi
        self.norm = nn.LayerNorm(d_model)

    def forward(self, ids: torch.Tensor, seg_ids: torch.Tensor) -> torch.Tensor:
        pos = torch.arange(ids.size(1), device=ids.device).unsqueeze(0)
        return self.norm(self.tok(ids) + self.seg(seg_ids) + self.pos(pos))

class BidirectionalAttention(nn.Module):
    def __init__(self, d_model: int, n_heads: int):
        super().__init__()
        self.h, self.d_h = n_heads, d_model // n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model)
        self.out = nn.Linear(d_model, d_model)

    def forward(self, x: torch.Tensor, pad_mask: torch.Tensor | None = None):
        B, T, d = x.shape
        q, k, v = (t.view(B, T, self.h, self.d_h).transpose(1, 2)
                   for t in self.qkv(x).split(d, dim=-1))
        # GPT:  is_causal=True  → üst üçgen (j > i) -∞ ile kapalı
        # BERT: is_causal=False → tüm gerçek token'lar sol + sağ birbirini görür!
        # pad_mask: True at [PAD] positions (so ~pad_mask keeps real tokens visible)
        attn_mask = None if pad_mask is None else (~pad_mask)[:, None, None, :]
        y = F.scaled_dot_product_attention(q, k, v, attn_mask=attn_mask, is_causal=False)
        return self.out(y.transpose(1, 2).reshape(B, T, d))`;

const MLM_CODE = `import torch
import torch.nn.functional as F

MASK_ID, PAD_ID, CLS_ID, SEP_ID = 4, 0, 2, 3
IGNORE = -100

def apply_mlm_80_10_10(input_ids: torch.Tensor, vocab_size: int):
    """BERT ön eğitim bozma kuralı: %15 seç → %80 [MASK], %10 rastgele, %10 aynı."""
    corrupted = input_ids.clone()
    labels = torch.full_like(input_ids, IGNORE)          # Seçilmeyen %85 konum → kayıp 0

    special = (input_ids == PAD_ID) | (input_ids == CLS_ID) | (input_ids == SEP_ID)
    selected = (torch.rand_like(input_ids, dtype=torch.float) < 0.15) & ~special
    labels[selected] = input_ids[selected]               # Yalnız seçilen %15 hedef olur

    u = torch.rand_like(input_ids, dtype=torch.float)
    mask_pos = selected & (u < 0.80)                     # %80 → [MASK]
    rand_pos = selected & (u >= 0.80) & (u < 0.90)       # %10 → rastgele kelime ID
    # Kalan %10 (u >= 0.90) → orijinal token kalır, ama labels[selected] hâlâ aktiftir!

    corrupted[mask_pos] = MASK_ID
    corrupted[rand_pos] = torch.randint(5, vocab_size, (int(rand_pos.sum()),), device=input_ids.device)
    return corrupted, labels

def mlm_step(model, batch_ids, seg_ids, vocab_size):
    x_tilde, labels = apply_mlm_80_10_10(batch_ids, vocab_size)
    logits = model(x_tilde, seg_ids)                     # (B, T, V)
    return F.cross_entropy(logits.view(-1, vocab_size), labels.view(-1), ignore_index=IGNORE)`;

const HEADS_CODE = `import torch
import torch.nn as nn

class BertDownstreamHeads(nn.Module):
    """Aynı ön eğitimli Kodlayıcı çıktısı H (B, T, d) üzerine üç ayrı görev başlığı."""
    def __init__(self, encoder: nn.Module, d_model: int, n_classes: int = 3, n_tags: int = 7):
        super().__init__()
        self.encoder = encoder
        self.cls_head = nn.Linear(d_model, n_classes)    # 1) Cümle sınıflandırma ([CLS])
        self.ner_head = nn.Linear(d_model, n_tags)       # 2) Token etiketleme (NER / POS)
        self.qa_head = nn.Linear(d_model, 2)             # 3) Çıkarıcı QA (start & end yayları)

    def forward(self, ids, seg_ids, pad_mask=None):
        H = self.encoder(ids, seg_ids, pad_mask)         # (B, T, d) çift yönlü bağlam vektörleri
        cls_logits = self.cls_head(H[:, 0, :])           # Yalnız t=0 ([CLS]) konumu
        ner_logits = self.ner_head(H)                    # Her t token'ı ayrı sınıflandırılır
        qa_start, qa_end = self.qa_head(H).unbind(-1)    # Her konumun başlangıç / bitiş puanı
        return cls_logits, ner_logits, (qa_start, qa_end)`;

const SBERT_CODE = `import torch
import torch.nn.functional as F

def mean_pool(H: torch.Tensor, attention_mask: torch.Tensor) -> torch.Tensor:
    """Dolgu (padding) token'larını sıfırlayarak tüm gerçek token'ların ortalamasını al."""
    mask = attention_mask.unsqueeze(-1).type_as(H)       # (B, T, 1)
    pooled = (H * mask).sum(dim=1) / mask.sum(dim=1).clamp(min=1e-9)
    return F.normalize(pooled, p=2, dim=-1)              # L2 birim vektör → iç çarpım = kosinüs!

# Çevrimdışı indeksleme (Bi-Encoder): 1.000.000 belge yalnız BİR kez kodlanır
doc_vecs = mean_pool(H_docs, doc_mask)                   # (N_docs, d)
# Çevrimiçi sorgu: yeni soru tek ileri geçişte vektöre çevrilir
query_vec = mean_pool(H_query, query_mask)               # (1, d)
scores = (query_vec @ doc_vecs.T).squeeze(0)             # Tek matris çarpımı → O(N·d) veya ANN!
top_k = torch.topk(scores, k=5)`;

const HF_BERT_CODE = `# 1) Maskeli Dil Modelleme (Türkçe BERT ile [MASK] doldurma)
from transformers import pipeline
fill = pipeline("fill-mask", model="dbmdz/bert-base-turkish-cased")
for hit in fill("Kolonlar düşey yükleri [MASK] aktarır.", top_k=3):
    print(f"{hit['token_str']:12s}  p = {hit['score']:.3f}")

# 2) Sentence-BERT (Bi-Encoder) ile anlamsal RAG araması
from sentence_transformers import SentenceTransformer, util
encoder = SentenceTransformer("intfloat/multilingual-e5-small")
docs = [
    "passage: K-17 numunesi ikinci okumada 18 mm yer değiştirdi.",
    "passage: Saha özeti: ikinci okuma gelecek hafta için planlandı.",
]
doc_emb = encoder.encode(docs, normalize_embeddings=True)
q_emb = encoder.encode("query: K-17 ikinci ölçüm sonucu kaç mm?", normalize_embeddings=True)
print("Kosinüs benzerlikleri:", util.cos_sim(q_emb, doc_emb)[0].tolist())`;

const STANDALONE_DEMO = `"""
BERT_MLM_Demo.py — Tek dosyada çalışan mini-BERT MLM (80/10/10) ve Bi-Encoder Mean Pooling demosu.
Çalıştırmak için:  pip install torch  &&  python BERT_MLM_Demo.py
"""
import torch
import torch.nn as nn
import torch.nn.functional as F

torch.manual_seed(7)

SENTENCES = [
    "yapı deprem yüküne güvenle dayanır",
    "yapı yeraltı suyuna güvenle dayanır",
    "kolon düşey yükleri temele aktarır",
    "donatı çekme gerilmesini güvenle karşılar",
]
SPECIAL = ["[PAD]", "[CLS]", "[SEP]", "[MASK]"]
words = sorted({w for s in SENTENCES for w in s.split()})
vocab = SPECIAL + words
stoi = {w: i for i, w in enumerate(vocab)}
PAD, CLS, SEP, MASK = 0, 1, 2, 3
V, D = len(vocab), 32

class MiniBert(nn.Module):
    def __init__(self):
        super().__init__()
        self.tok = nn.Embedding(V, D)
        self.pos = nn.Embedding(16, D)
        enc = nn.TransformerEncoderLayer(D, nhead=2, dim_feedforward=64, activation="gelu", batch_first=True, norm_first=True)
        self.encoder = nn.TransformerEncoder(enc, num_layers=2, enable_nested_tensor=False)
        self.norm = nn.LayerNorm(D)

    def encode(self, ids):
        pos = torch.arange(ids.size(1), device=ids.device).unsqueeze(0)
        return self.norm(self.encoder(self.tok(ids) + self.pos(pos), src_key_padding_mask=(ids == PAD)))

    def forward(self, ids):
        return self.encode(ids) @ self.tok.weight.T   # Ağırlık bağlı MLM başlığı

def encode_batch(texts):
    rows = [[CLS] + [stoi[w] for w in t.split()] + [SEP] for t in texts]
    T = max(len(r) for r in rows)
    return torch.tensor([r + [PAD] * (T - len(r)) for r in rows], dtype=torch.long)

batch = encode_batch(SENTENCES)
model = MiniBert()
opt = torch.optim.AdamW(model.parameters(), lr=3e-2)

for step in range(1, 201):
    x = batch.clone()
    labels = torch.full_like(batch, -100)
    # Her cümlede 2. veya 3. içerik kelimesini 80/10/10 ile boz
    for row in range(len(SENTENCES)):
        col = 2 + (step + row) % 2
        labels[row, col] = batch[row, col]
        u = float(torch.rand(1))
        if u < 0.8:
            x[row, col] = MASK
        elif u < 0.9:
            x[row, col] = int(torch.randint(4, V, (1,)))
    loss = F.cross_entropy(model(x).view(-1, V), labels.view(-1), ignore_index=-100)
    opt.zero_grad()
    loss.backward()
    opt.step()
    if step in (1, 50, 100, 200):
        print(f"step {step:3d} | MLM loss = {loss.item():.4f}")

# Sağ bağlam sınavı: "yapı [MASK] yüküne ..." vs "yapı [MASK] suyuna ..."
model.eval()
with torch.inference_mode():
    for right in ("yüküne", "suyuna"):
        probe = encode_batch([f"yapı [MASK] {right} güvenle dayanır"])
        probs = model(probe)[0, 2].softmax(-1)
        top_p, top_i = probs.topk(2)
        picks = ", ".join(f"{vocab[i]} ({p*100:.1f}%)" for p, i in zip(top_p, top_i))
        print(f"Probe 'yapı [MASK] {right} ...' → {picks}")

    # Mean Pooling + Kosinüs benzerliği (Bölüm 11 RAG köprüsü)
    H = model.encode(batch)
    m = (batch != PAD).unsqueeze(-1).float()
    vecs = F.normalize((H * m).sum(1) / m.sum(1), dim=-1)
    sim = (vecs @ vecs.T).round(decimals=2)
    print("\\nCümle kosinüs benzerlik matrisi (Mean Pooling):\\n", sim)
`;

const SECTIONS = [
  {
    id: "btc-diff",
    title: { tr: "GPT vs BERT: PyTorch'ta 5 satırlık mimari fark", en: "GPT vs BERT: the 5-line difference in PyTorch" },
    blocks: [
      {
        p: {
          tr: R`Bölüm 9'da yazdığımız GPT kodu ile BERT kodu arasındaki fark şaşırtıcı derecede küçüktür: <b>(1)</b> giriş gömmesine 2 satırlık segment tablosu (<code>seg = nn.Embedding(2, d_model)</code>) eklenir; <b>(2)</b> dikkat çağrısında <code>is_causal=True</code> yerine <code>is_causal=False</code> yazılır ve yalnızca dolgu (<code>[PAD]</code>) konumları kapatılır.`,
          en: R`The PyTorch gap between Chapter 9's GPT and BERT is surprisingly small: <b>(1)</b> add a 2-row segment table (<code>seg = nn.Embedding(2, d_model)</code>) to the input embedding; <b>(2)</b> flip <code>is_causal=True</code> to <code>is_causal=False</code> and mask only padding (<code>[PAD]</code>) positions.`,
        },
      },
      {
        code: DIFF_CODE,
        name: { tr: "bert_encoder.py", en: "bert_encoder.py" },
        notes: [
          {
            at: "self.seg = nn.Embedding(2, d_model)",
            text: {
              tr: "Soru–pasaj gibi iki cümlelik girdide 0 = Cümle A, 1 = Cümle B vektörü eklenir.",
              en: "For two-segment inputs (question + passage), 0 marks Sentence A and 1 marks Sentence B.",
            },
          },
          {
            at: "attn_mask = None if pad_mask is None else (~pad_mask)[:, None, None, :]",
            text: {
              tr: "Yalnızca uzunluk eşitlemek için eklenen `[PAD]` token'ları gizlenir; gerçek kelimelerin tamamı (sol + sağ) birbirine bakar.",
              en: "Only length-padding `[PAD]` slots are hidden; all real tokens attend freely left and right.",
            },
          },
          {
            at: "y = F.scaled_dot_product_attention(q, k, v, attn_mask=attn_mask, is_causal=False)",
            text: {
              tr: "Tek bayrak değişikliği (`is_causal=False`): GPT'deki alt üçgen duvarı kalkar ve tam `T × T` çift yönlü dikkat açılır.",
              en: "One flag flip (`is_causal=False`): GPT's lower-triangular wall disappears, unlocking full `T × T` bidirectional attention.",
            },
          },
        ],
      },
      {
        links: [
          { tab: "theory", section: "bt-bidir" },
          { chapter: "gpt", tab: "code", section: "gpc-causal" },
        ],
      },
    ],
  },
  {
    id: "btc-mlm",
    title: { tr: "%15 + 80/10/10 MLM tensör maskeleme döngüsü", en: "15% + 80/10/10 MLM tensor masking loop" },
    blocks: [
      {
        p: {
          tr: R`MLM ön eğitiminde tek bir vektörel PyTorch fonksiyonu tüm <b>%15 seçim + 80/10/10 bozma</b> kuralını GPU üzerinde döngüsüz uygular. Kritik püf noktası <code>labels</code> tensörünü <code>-100</code> (<code>ignore_index</code>) ile başlatıp yalnızca seçilen %15 konuma gerçek token kimliğini kopyalamaktır.`,
          en: R`In MLM pretraining, one vectorized PyTorch function applies the entire <b>15% selection + 80/10/10 corruption</b> rule on GPU with zero Python loops. The key trick is filling <code>labels</code> with <code>-100</code> (<code>ignore_index</code>) and copying ground-truth IDs strictly into the selected 15% slots.`,
        },
      },
      {
        code: MLM_CODE,
        name: { tr: "mlm_masking.py", en: "mlm_masking.py" },
        notes: [
          {
            at: "labels = torch.full_like(input_ids, IGNORE)",
            text: {
              tr: "Seçilmeyen %85 görünür token `−100` kalır: çift yönlü dikkatte kendilerini kopyalayabilecekleri için kayıp hesabına hiç girmezler.",
              en: "The unselected 85% visible tokens stay `−100`: since bidirectional attention could copy them trivially, they contribute zero loss.",
            },
          },
          {
            at: "mask_pos = selected & (u < 0.80)",
            text: {
              tr: "Seçilenlerin %80'i `[MASK]` ile değiştirilir; %10'u rastgele kelimeye döner; kalan %10 değişmez ama `labels` içinde hedeflenmeye devam eder.",
              en: "80% of selected slots become `[MASK]`, 10% become random vocab IDs, and the last 10% stay unchanged while still being scored in `labels`.",
            },
          },
          {
            at: "return F.cross_entropy(logits.view(-1, vocab_size), labels.view(-1), ignore_index=IGNORE)",
            text: {
              tr: "Bölüm 9'daki SFT kayıp maskelemesiyle bire bir aynı `ignore_index=-100` mekanizması: yalnız hedef konumlarda ortalama alınır.",
              en: "Uses the exact same `ignore_index=-100` mechanism as Chapter 9's SFT loss masking, averaging strictly over target positions.",
            },
          },
        ],
      },
      {
        links: [
          { tab: "theory", section: "bt-mlm" },
          { tab: "math", section: "bm-mlm" },
        ],
      },
    ],
  },
  {
    id: "btc-heads",
    title: { tr: "Tek gövde, üç görev başlığı: [CLS], NER ve QA", en: "One backbone, three task heads: [CLS], NER & QA" },
    blocks: [
      {
        p: {
          tr: R`Ön eğitim bittikten sonra MLM başlığı çıkarılır ve aynı çift yönlü çıkış matrisi \(H \in \mathbb{R}^{B \times T \times d}\) üzerine ince ayar yapılacak görevin ince doğrusal başlığı takılır. Gövde kodunda tek satır değişmez:`,
          en: R`Once pretraining finishes, the MLM head is swapped out for a lightweight linear task head sitting on top of the exact same bidirectional output \(H \in \mathbb{R}^{B \times T \times d}\). Not one line of the encoder changes:`,
        },
      },
      {
        code: HEADS_CODE,
        name: { tr: "bert_task_heads.py", en: "bert_task_heads.py" },
        notes: [
          {
            at: "cls_logits = self.cls_head(H[:, 0, :])",
            text: {
              tr: "Duygu, konu veya çelişki sınıflandırması: yalnızca `t = 0` (`[CLS]`) vektörü okunur.",
              en: "Sentiment, topic, or entailment classification reads strictly the `t = 0` (`[CLS]`) vector.",
            },
          },
          {
            at: "ner_logits = self.ner_head(H)",
            text: {
              tr: "Varlık tanıma (NER): her token konumu (`K-17` → Numune, `18 mm` → Ölçüm) ayrı ayrı etiketlenir.",
              en: "Named Entity Recognition (NER): every token position (`K-17` → Specimen, `18 mm` → Measurement) gets its own label.",
            },
          },
          {
            at: "qa_start, qa_end = self.qa_head(H).unbind(-1)",
            text: {
              tr: "Çıkarıcı QA: pasajdaki her token'a 'cevabın başlangıcı' ve 'bitişi' için iki ayrı puan verilir; en yüksek `(start ≤ end)` aralığı kesilir.",
              en: "Extractive QA scores every passage token as 'answer start' and 'answer end', returning the highest-scoring span `(start ≤ end)`.",
            },
          },
        ],
      },
      {
        links: [
          { tab: "theory", section: "bt-finetune" },
          { tab: "math", section: "bm-heads" },
        ],
      },
    ],
  },
  {
    id: "btc-sbert",
    title: {
      tr: "Sentence-BERT (Bi-Encoder): Mean Pooling + Kosinüs (RAG köprüsü)",
      en: "Sentence-BERT (Bi-Encoder): Mean Pooling + Cosine (RAG bridge)",
    },
    blocks: [
      {
        p: {
          tr: R`Ham BERT'in <code>[CLS]</code> vektörü ince ayar yapılmadan cümle benzerliği aramasına uygun değildir; <b>Sentence-BERT</b> (Reimers & Gurevych, 2019) tüm gerçek token'ların <b>maskeli ortalamasını (Mean Pooling)</b> alıp L2-normalize eder ve kontrastif kayıpla eğitir. Böylece Bölüm 11'deki RAG araması tek bir matris çarpımına (veya ANN vektör indeksine) dönüşür:`,
          en: R`Raw BERT's <code>[CLS]</code> vector is poorly calibrated for off-the-shelf semantic similarity; <b>Sentence-BERT</b> (Reimers & Gurevych, 2019) applies <b>masked Mean Pooling</b> over all non-padding tokens, L2-normalizes, and trains contrastively. That turns Chapter 11's semantic RAG search into one dot-product multiply (or ANN lookup):`,
        },
      },
      {
        code: SBERT_CODE,
        name: { tr: "sbert_biencoder.py", en: "sbert_biencoder.py" },
        notes: [
          {
            at: "pooled = (H * mask).sum(dim=1) / mask.sum(dim=1).clamp(min=1e-9)",
            text: {
              tr: "Yalnızca `attention_mask == 1` olan gerçek kelimelerin vektörleri toplanır ve gerçek uzunluğa bölünür — `[PAD]` ortalamayı kirletmez.",
              en: "Sums only real tokens (`attention_mask == 1`) and divides by true length — `[PAD]` never corrupts the average.",
            },
          },
          {
            at: "return F.normalize(pooled, p=2, dim=-1)",
            text: {
              tr: "Birim küreye çekilen vektörlerde iç çarpım (`q @ docs.T`) tam olarak kosinüs benzerliğine eşittir.",
              en: "On unit-length vectors, the dot product (`q @ docs.T`) equals cosine similarity exactly.",
            },
          },
          {
            at: "scores = (query_vec @ doc_vecs.T).squeeze(0)",
            text: {
              tr: "Bi-Encoder'ın gücü: belgeler önceden bir kez kodlanıp saklanır; her yeni soruda yalnızca soru BERT'ten geçirilir.",
              en: "The Bi-Encoder advantage: documents are encoded once offline; each new query runs BERT only once.",
            },
          },
        ],
      },
      {
        links: [
          { chapter: "retrieval", tab: "theory", section: "rr-search" },
          { chapter: "retrieval", tab: "math", section: "rrm-rerank" },
        ],
      },
    ],
  },
  {
    id: "btc-hf",
    title: { tr: "Hugging Face Türkçe BERT ve kendi bilgisayarınızda deneyin", en: "Hugging Face Turkish BERT & runnable mini-BERT demo" },
    blocks: [
      {
        p: {
          tr: R`Üretimde iki yaygın kütüphane yeterlidir: maskeli doldurma ve ince ayar için <code>transformers</code>, yoğun RAG araması için <code>sentence-transformers</code>. Aşağıda ikisini de 15 satırda görüyorsunuz; hemen altında ise sıfır dış veri gerektiren, tek dosyada çalışan <code>BERT_MLM_Demo.py</code> betiğini indirip kendi bilgisayarınızda veya Colab'da çalıştırabilirsiniz:`,
          en: R`In practice two libraries cover nearly all Encoder workflows: <code>transformers</code> for MLM and task fine-tuning, and <code>sentence-transformers</code> for dense RAG search. Below are both in 15 lines, followed by a self-contained runnable <code>BERT_MLM_Demo.py</code> you can run locally or in Colab with zero external data:`,
        },
      },
      {
        code: HF_BERT_CODE,
        name: { tr: "hf_turkish_bert.py", en: "hf_turkish_bert.py" },
        notes: [
          {
            at: 'fill = pipeline("fill-mask", model="dbmdz/bert-base-turkish-cased")',
            text: {
              tr: "Türkçe vikipedi ve kitaplarla eğitilmiş açık kaynaklı BERTurk modeli: `[MASK]` konumunu sol ve sağ bağlamdan doldurur.",
              en: "Open-source BERTurk pretrained on Turkish text: fills `[MASK]` using both left and right context.",
            },
          },
          {
            at: 'encoder = SentenceTransformer("intfloat/multilingual-e5-small")',
            text: {
              tr: "Çok dilli Bi-Encoder modeli: E5 ailesi sorgulara `query:`, pasajlara `passage:` öneki koyarak Türkçe yoğun aramada yüksek doğruluk verir.",
              en: "Multilingual Bi-Encoder: the E5 family uses `query:` / `passage:` prefixes for strong Turkish dense retrieval.",
            },
          },
        ],
      },
      {
        run: {
          file: "BERT_MLM_Demo.py",
          text: STANDALONE_DEMO,
          packages: "torch",
          inRepo: false,
          colab: {
            tr: "Colab'da PyTorch hazırdır ve CPU'da bile 200 MLM adımı 2–3 saniyede tamamlanır: sağ bağlam sınavının (`yüküne` → deprem, `suyuna` → yeraltı) ve Mean Pooling kosinüs matrisinin çıktısını anında göreceksiniz.",
            en: "PyTorch is preinstalled on Colab and 200 MLM steps finish in 2–3 seconds even on CPU — printing both the right-context probe and the Mean Pooling cosine matrix.",
          },
        },
      },
      {
        links: [
          { tab: "train", section: "bt-studio" },
          { chapter: "retrieval", tab: "code", section: "rrc-hybrid" },
        ],
      },
    ],
  },
];

createLesson({
  tab: "code",
  main: "#btc-main",
  toc: "#btc-toc",
  sections: SECTIONS,
  kicker: { tr: "Adım", en: "Step" },
});
