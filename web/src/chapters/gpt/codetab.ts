/**
 * Chapter 9, Coding tab: focused PyTorch & Hugging Face walkthrough for Decoder-only GPT —
 * CausalSelfAttention, Pre-LN GPTBlock + Weight Tying, KV-Cache generate() loop,
 * parallel next-token training + SFT loss masking (ignore_index=-100), and AutoModelForCausalLM.
 */
import PY from "../../../../Transformer_Corpus.py";
import PYCHAT from "../../../tools/train_transformer_chat.py";
import { createLesson } from "../../shared/lesson.js";

const R = String.raw;
const F = "Transformer_Corpus.py";
const FC = "web/tools/train_transformer_chat.py";

const KV_CACHE_CODE = `import torch
import torch.nn as nn
import torch.nn.functional as F

class CachedCausalAttention(nn.Module):
    def __init__(self, d_model: int, n_heads: int):
        super().__init__()
        self.h = n_heads
        self.d_h = d_model // n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model)
        self.out = nn.Linear(d_model, d_model)

    def forward(self, x: torch.Tensor, past_kv=None):
        B, L, d = x.shape
        q, k, v = (t.view(B, L, self.h, self.d_h).transpose(1, 2)
                   for t in self.qkv(x).split(d, dim=-1))
        if past_kv is not None:
            k = torch.cat([past_kv[0], k], dim=2)
            v = torch.cat([past_kv[1], v], dim=2)
        y = F.scaled_dot_product_attention(q, k, v, is_causal=(past_kv is None))
        return self.out(y.transpose(1, 2).reshape(B, L, d)), (k, v)

@torch.inference_mode()
def generate_cached(model, prompt_ids, max_new=32, temperature=0.8, top_p=0.9):
    device = next(model.parameters()).device
    ids = torch.tensor([prompt_ids], dtype=torch.long, device=device)
    logits, cache = model(ids, past_kvs=None)           # 1) Prefill: tüm istem tek geçişte
    out = list(prompt_ids)
    for _ in range(max_new):
        if temperature <= 0:
            next_tok = logits[:, -1, :].argmax(dim=-1, keepdim=True)
        else:
            scores = logits[:, -1, :] / temperature
            probs = scores.softmax(dim=-1)
            sorted_p, sorted_idx = probs.sort(descending=True)
            keep = sorted_p.cumsum(dim=-1) - sorted_p < top_p
            sorted_p = sorted_p.masked_fill(~keep, 0.0)
            sorted_p /= sorted_p.sum(dim=-1, keepdim=True)
            next_tok = sorted_idx.gather(-1, torch.multinomial(sorted_p, 1))
        out.append(int(next_tok))
        logits, cache = model(next_tok, past_kvs=cache)  # 2) Decode: yalnız 1 yeni token!
    return out`;

const HF_CAUSAL_CODE = `import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

model_id = "ytu-ce-cosmos/turkish-gpt2-large"   # veya herhangi bir açık Decoder-only model
tok = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id, torch_dtype=torch.float16, device_map="auto")

prompt = "Betonarme bir kirişte çekme donatısının temel görevi,"
inputs = tok(prompt, return_tensors="pt").to(model.device)

with torch.inference_mode():
    output_ids = model.generate(
        **inputs,
        max_new_tokens=48,
        use_cache=True,          # KV-Cache açık: adım başına O(T) bellek okuma
        do_sample=True,
        temperature=0.7,         # z / T ölçeklemesi
        top_k=40,
        top_p=0.9,
        pad_token_id=tok.eos_token_id,
    )

print(tok.decode(output_ids[0], skip_special_tokens=True))`;

const SECTIONS = [
  {
    id: "gpc-causal",
    title: { tr: "CausalSelfAttention: tek maske, paralel eğitim", en: "CausalSelfAttention: one mask, parallel training" },
    blocks: [
      {
        p: {
          tr: R`GPT bloğunu Bölüm 8'deki genel Transformer bloğundan ayıran kritik satır <b>nedensel maskedir</b>. Dersin gerçek kodu <code>${F}</code> içinde iki eşdeğer yol birlikte durur: hızlı eğitim için PyTorch'un <code>F.scaled_dot_product_attention(..., is_causal=True)</code> çekirdeği, haritaları incelemek (<code>keep</code>) için ise açık <code>triu(1)</code> + <code>masked_fill(-math.inf)</code> işlemi.`,
          en: R`The single decisive line separating GPT from an encoder block is the <b>causal mask</b>. Inside the course's real file <code>${F}</code>, both equivalent paths live side by side: PyTorch's fused <code>F.scaled_dot_product_attention(..., is_causal=True)</code> for speed, and an explicit <code>triu(1)</code> + <code>masked_fill(-math.inf)</code> path when recording maps for inspection.`,
        },
      },
      {
        file: {
          source: F,
          from: "class Block(nn.Module):",
          to: "        return r * x + sub(norm(x) if norm is not None else x)",
          notes: [
            {
              at: 'self.qkv = nn.Linear(d, 3 * d, dtype=dtype) if s["attention"] else None',
              text: {
                tr: "Tek bir doğrusal projeksiyonla Q, K, V birlikte üretilir (3d çıkış); sonra d genişliğinde üçe bölünüp H kafaya ayrılır.",
                en: "One linear projection produces Q, K, V together (3d outputs), then splits into 3 and reshapes across H heads.",
              },
            },
            {
              at: 'y = F.scaled_dot_product_attention(q, k, v, is_causal=self.s["causal"],',
              text: {
                tr: "`is_causal=True` iken FlashAttention / SDPA bellek-verimli alt üçgen maskesini çekirdek içinde uygular.",
                en: "With `is_causal=True`, FlashAttention / SDPA fuses the lower-triangular mask directly inside the kernel.",
              },
            },
            {
              at: "future = torch.ones(L, L, dtype=torch.bool, device=x.device).triu(1)",
              text: {
                tr: "Köşegenin üstündeki (j > i) tüm gelecek hücreleri `True` olur ve `−∞` ile kapatılır → `softmax(−∞) = 0`.",
                en: "Every future cell above the diagonal (j > i) becomes `True` and receives `−∞` → `softmax(−∞) = 0`.",
              },
            },
            {
              at: 'if self.s["norm"] == "post":',
              text: {
                tr: "Pre-LN (GPT-2+) `x + sub(norm(x))` ile temiz artık otoyolu korur; Post-LN (2017 / GPT-1) ise `norm(x + sub(x))` yapar.",
                en: "Pre-LN (GPT-2+) keeps the residual stream clean with `x + sub(norm(x))`; Post-LN (2017 / GPT-1) wraps the sum in `norm(...)`.",
              },
            },
          ],
        },
      },
      {
        links: [
          { tab: "theory", section: "gp-causal" },
          { tab: "math", section: "gm2-causal" },
        ],
      },
    ],
  },
  {
    id: "gpc-block",
    title: { tr: "Pre-LN GPT yığını ve ağırlık bağlama (Weight Tying)", en: "Pre-LN GPT stack & Weight Tying" },
    blocks: [
      {
        p: {
          tr: R`<code>GPT</code> sınıfı giriş gömmesini konumla toplar, <code>N</code> özdeş <code>Block</code>'tan geçirir, son <code>LayerNorm</code>'u uygular ve çıkış logitlerini ayrı bir matris yerine giriş gömme tablosunun devriğiyle (<code>z @ self.tokens.T</code>) hesaplar.`,
          en: R`The <code>GPT</code> module adds token and position embeddings, runs <code>N</code> identical <code>Block</code> layers, applies the final <code>LayerNorm</code>, and ties the output head to the transpose of the token table (<code>z @ self.tokens.T</code>).`,
        },
      },
      {
        file: {
          source: F,
          from: "class GPT(nn.Module):",
          to: "        return z @ self.tokens.T if self.head is None else self.head(z)",
          notes: [
            {
              at: 'self.norm = nn.LayerNorm(d, dtype=dtype) if s["norm"] == "pre" else None',
              text: {
                tr: "Pre-LN'de ana akış bloklar boyunca hiç normalize edilmediği için son çıkıştan hemen önce tek bir `LN_final` gerekir.",
                en: "Because Pre-LN leaves the residual stream unnormalized across blocks, one final `LN_final` sits right before the LM head.",
              },
            },
            {
              at: 'self.head = None if s["tied"] else nn.Linear(d, V, dtype=dtype)',
              text: {
                tr: "Ağırlık bağlama (`tied=True`) V × d parametreyi (bu modelde 277.888 ağırlık) sıfır ek bellekle paylaşır.",
                en: "Weight tying (`tied=True`) reuses the V × d table (277,888 weights here) at zero extra memory cost.",
              },
            },
            {
              at: "return z @ self.tokens.T if self.head is None else self.head(z)",
              text: {
                tr: "Her t konumunun çıkış vektörü sözlükteki her token vektörüyle iç çarpım yapar → (B, L, V) logit tensörü.",
                en: "Each position vector dots against every vocabulary embedding → (B, L, V) logit tensor.",
              },
            },
          ],
        },
      },
      {
        links: [
          { tab: "theory", section: "gp-surgery" },
          { tab: "math", section: "gm2-arch" },
        ],
      },
    ],
  },
  {
    id: "gpc-kvcache",
    title: { tr: "KV-Cache'li generate() döngüsü: Prefill ve Decode", en: "KV-Cache generate() loop: Prefill & Decode" },
    blocks: [
      {
        p: {
          tr: R`Eğitimde tüm dizi tek paralel geçişte işlenir. Üretimde ise her yeni token için geçmiş <code>K</code> ve <code>V</code> tensörlerini baştan hesaplamak yerine önbellekte (<code>past_kv</code>) biriktiririz. İlk çağrı istemin tamamını işler (<b>Prefill</b>); sonraki her adım ağa <b>yalnızca 1 yeni token</b> gönderir (<b>Decode</b>).`,
          en: R`Training processes the whole window in parallel. At inference, instead of recomputing past <code>K</code> and <code>V</code> tensors on every new token, we append them to <code>past_kv</code>. The first call encodes the prompt (<b>Prefill</b>); each subsequent step feeds <b>just 1 new token</b> (<b>Decode</b>).`,
        },
      },
      {
        code: KV_CACHE_CODE,
        name: { tr: "kv_cache_generate.py (örnek)", en: "kv_cache_generate.py (reference)" },
        notes: [
          {
            at: "k = torch.cat([past_kv[0], k], dim=2)",
            text: {
              tr: "Geçmiş anahtar ve değerler zaman ekseninde (`dim=2`) eklenir; eski konumlar yeniden projekte edilmez.",
              en: "Past keys and values concatenate along the sequence axis (`dim=2`); past tokens are never re-projected.",
            },
          },
          {
            at: "y = F.scaled_dot_product_attention(q, k, v, is_causal=(past_kv is None))",
            text: {
              tr: "Prefill'de (`past_kv is None`) alt üçgen maske gerekir; Decode'da (`L=1`) tek yeni sorgu zaten tüm geçmişi görebilir (`is_causal=False`).",
              en: "Prefill (`past_kv is None`) needs the causal mask; during Decode (`L=1`) the single new query attends freely to all cached keys (`is_causal=False`).",
            },
          },
          {
            at: "keep = sorted_p.cumsum(dim=-1) - sorted_p < top_p",
            text: {
              tr: "Top-p (çekirdek örnekleme): birikimli olasılık `p`'yi aşana kadarki çekirdek kümesi korunur, kuyruktaki zayıf adaylar sıfırlanır.",
              en: "Top-p (nucleus sampling): keeps the smallest prefix whose cumulative probability reaches `p` and zeroes out the tail.",
            },
          },
          {
            at: "logits, cache = model(next_tok, past_kvs=cache)",
            text: {
              tr: "Sonraki adımda modele tüm geçmiş değil, şekli `(1, 1)` olan tek yeni token gider → O(T²) yerine O(T) iş.",
              en: "The next iteration feeds only the `(1, 1)` newly sampled token instead of the whole prefix → O(T) instead of O(T²).",
            },
          },
        ],
      },
      {
        links: [
          { tab: "theory", section: "gp-kvcache" },
          { tab: "math", section: "gm2-scaling" },
        ],
      },
    ],
  },
  {
    id: "gpc-train-sft",
    title: { tr: "Ön eğitim kaydırması ve SFT kayıp maskelemesi (-100)", en: "Pretraining shift & SFT loss masking (-100)" },
    blocks: [
      {
        p: {
          tr: R`Ön eğitimde hedef <code>y</code>, girdi <code>x</code>'in tam bir adım sola kaydırılmış hâlidir ve <b>her konum</b> kayba girer. <b>SFT (Sohbet İnce Ayarı)</b> aşamasında ise soru (<code>turn.prompt</code>) modele okutulur ama hedef dizisinde <code>IGNORE = -100</code> ile maskelenir — böylece <code>F.cross_entropy</code> gradyanı yalnızca asistan cevabı ve <code>EOS</code> durma işareti üzerinden günceller. İşte dersin gerçek sohbet eğitim betiğinden (<code>${FC}</code>) bire bir kesit:`,
          en: R`During pretraining, target <code>y</code> is input <code>x</code> shifted by one and <b>every position</b> contributes to loss. In <b>SFT (Chat Fine-Tuning)</b>, the user prompt still enters the forward pass, yet its target slots are filled with <code>IGNORE = -100</code> so <code>F.cross_entropy</code> trains strictly on the assistant reply and stop token (<code>EOS</code>). Here is the exact code from <code>${FC}</code>:`,
        },
      },
      {
        file: {
          source: FC,
          from: "def batch_of(turns, device):",
          to: "    return F.cross_entropy(logits, targets[selected], reduction=reduction)",
          notes: [
            {
              at: "inputs.append(turn.prompt + turn.answer[:-1] + padding)",
              text: {
                tr: "Girdi tüm soruyu + cevabın son token hariç kısmını içerir; böylece model cevabı üretirken soruya dikkatle bakabilir.",
                en: "The input holds the entire question plus the answer (minus its last token) so attention can read the full prompt.",
              },
            },
            {
              at: "targets.append([IGNORE] * (len(turn.prompt) - 1) + turn.answer + [IGNORE] * len(padding))",
              text: {
                tr: "Soru konumları ve dolgu (padding) `−100` ile maskelenir: model kullanıcı sorusunu ezberlemeye zorlanmaz.",
                en: "Prompt tokens and padding receive `−100`: the model is never penalized for predicting the user's question.",
              },
            },
            {
              at: "selected = targets.ne(IGNORE)",
              text: {
                tr: "Yalnızca cevap ve bitiş (`EOS`) konumlarının logitleri hesaplanıp çapraz entropiye verilir.",
                en: "Only reply and end-of-sequence (`EOS`) positions are projected to vocabulary logits and scored.",
              },
            },
          ],
        },
      },
      {
        run: {
          file: F,
          text: PY,
          packages: "torch numpy",
          args: "tokens",
          writefile: true,
          colab: {
            tr: "Bölüm 8'deki Kodlama sekmesinden `Embeddings_Corpus.py` ve `corpus.zip` dosyalarını indirip aynı klasöre koyduğunuzda `python Transformer_Corpus.py train` gerçek 1,07M parametreli GPT'yi eğitir.",
            en: "Place `Embeddings_Corpus.py` and `corpus.zip` (available in Chapter 8's Coding tab) alongside this file to train the real 1.07M-parameter GPT with `python Transformer_Corpus.py train`.",
          },
        },
      },
      { links: [{ tab: "train", section: "tw-chat-training" }, { tab: "chat" }] },
    ],
  },
  {
    id: "gpc-hf",
    title: { tr: "Hugging Face AutoModelForCausalLM ile pratik kullanım", en: "Practical usage with Hugging Face AutoModelForCausalLM" },
    blocks: [
      {
        p: {
          tr: R`Gerçek projelerde sıfırdan GPT eğitmek yerine Hugging Face <code>transformers</code> kütüphanesiyle önceden eğitilmiş bir <b>Causal LM</b> yükleriz. Aşağıdaki 18 satırda bu bölümde öğrendiğiniz her kavram (<code>use_cache=True</code> KV-Cache, <code>temperature</code>, <code>top_k</code>, <code>top_p</code>) doğrudan bir argüman olarak görünür:`,
          en: R`In production projects, you rarely pretrain from scratch — instead you load a pretrained <b>Causal LM</b> through Hugging Face <code>transformers</code>. Every concept from this chapter (<code>use_cache=True</code> KV-Cache, <code>temperature</code>, <code>top_k</code>, <code>top_p</code>) maps directly to one keyword argument below:`,
        },
      },
      {
        code: HF_CAUSAL_CODE,
        name: { tr: "hf_gpt_generate.py", en: "hf_gpt_generate.py" },
        notes: [
          {
            at: "model = AutoModelForCausalLM.from_pretrained",
            text: {
              tr: "`AutoModelForCausalLM`, model mimarisi GPT-2, Llama, Gemma veya Qwen olsun, aynı nedensel Decoder arayüzünü sunar.",
              en: "`AutoModelForCausalLM` exposes one unified causal-decoder interface whether the backbone is GPT-2, Llama, Gemma, or Qwen.",
            },
          },
          {
            at: "use_cache=True,",
            text: {
              tr: "Adım 3'te yazdığımız `past_kv` önbelleğini dahili olarak açar; modern modellerde GQA paylaşımıyla VRAM'i 4–8× küçültür.",
              en: "Enables the `past_kv` cache from Section 3 internally; in modern models GQA sharing trims its VRAM by 4–8×.",
            },
          },
          {
            at: "do_sample=True,",
            text: {
              tr: "`False` yaparsanız sıcaklık 0 (açgözlü / greedy) seçim çalışır; `True` iken `temperature`, `top_k` ve `top_p` birlikte uygulanır.",
              en: "Set `False` for greedy decoding (T = 0); with `True`, `temperature`, `top_k` and `top_p` sample sequentially.",
            },
          },
        ],
      },
      {
        callout: "tip",
        title: { tr: "Sohbet (Chat/Instruct) modellerinde şablon kuralı", en: "Chat templates for Instruct models" },
        text: {
          tr: "SFT ile eğitilmiş bir sohbet modeli yüklediğinizde ham metin yerine <code>tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)</code> kullanın; böylece modelin SFT sırasında öğrendiği rol ve durma (EOS) işaretleri bire bir korunur.",
          en: "When loading an SFT/Instruct chat model, always format turns with <code>tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)</code> so the role markers and EOS stop tokens learned during SFT match verbatim.",
        },
      },
      { links: [{ tab: "theory", section: "gp-modern" }, { tab: "generate" }, { chapter: "bert", tab: "code", section: "btc-diff" }] },
    ],
  },
];

createLesson({
  tab: "code",
  main: "#gpc-main",
  toc: "#gpc-toc",
  sections: SECTIONS,
  kicker: { tr: "Adım", en: "Step" },
  sources: [
    { name: F, text: PY },
    { name: FC, text: PYCHAT },
  ],
});
