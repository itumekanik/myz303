/**
 * Chapter 10, Practice tab: bilingual questions across 2017->BERT surgery, full bidirectional attention,
 * 80/10/10 MLM training (including live Float64 mini-BERT experiments!), and downstream heads / RAG bridge.
 */
import type { PracticeSection } from "../../shared/practice.ts";
import { BertStudio, bertFormulaParams } from "./bert-engine.ts";

const R = String.raw;
const num = (v: number, d: number, lang: "tr" | "en"): string => (lang === "tr" ? v.toFixed(d).replace(".", ",") : v.toFixed(d));

export function buildBertPractice(): PracticeSection[] {
  return [
    {
      id: "btq-arch",
      title: { tr: "2017 Transformer'dan BERT'e mimari geçiş", en: "From 2017 Transformer to BERT" },
      intro: {
        tr: "GPT ile BERT, 2017 Transformer çiziminin hangi zıt yarısını alır?",
        en: "Which opposite halves of the 2017 Transformer do GPT and BERT keep?",
      },
      read: { tab: "theory", section: "bt-surgery" },
      questions: [
        {
          id: "bt-drop-decoder",
          kind: "choice",
          q: {
            tr: "2017 Attention Is All You Need mimarisinden hangi iki büyük bileşen çıkarılınca BERT gövdesi kalır?",
            en: "Removing which two major components from Attention Is All You Need leaves the BERT backbone?",
          },
          options: [
            {
              text: { tr: "Sol Kodlayıcı (Encoder) kulesi ve FFN katmanı", en: "The left Encoder stack and the FFN sub-layer" },
              why: {
                tr: "Kodlayıcı ve FFN tam olarak BERT'in koruduğu çekirdektir.",
                en: "The Encoder and FFN are the exact core BERT keeps.",
              },
            },
            {
              text: { tr: "Konum gömmeleri ve katman normalizasyonu", en: "Positional embeddings and layer normalization" },
              why: { tr: "BERT öğrenilen konum gömmelerini ve LayerNorm'u korur.", en: "BERT retains learned positions and LayerNorm." },
            },
            {
              text: {
                tr: "Sağ Kod Çözücü (Decoder) kulesi ve Çapraz Dikkat (Cross-Attention) köprüsü",
                en: "The right Decoder stack and the Cross-Attention bridge",
              },
            },
            {
              text: { tr: "Çok başlıklı öz-dikkat ve artık bağlantılar", en: "Multi-head self-attention and residual connections" },
              why: {
                tr: "Çift yönlü çok başlıklı öz-dikkat BERT'in kalbidir.",
                en: "Bidirectional multi-head self-attention is the heart of BERT.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "GPT sol Kodlayıcıyı çıkarıp sağ Kod Çözücüyü tutmuştu; BERT ise sağ Kod Çözücüyü ve Çapraz Dikkati çıkarıp çift yönlü Kodlayıcıyı tutar.",
            en: "Whereas GPT kept the causal Decoder, BERT drops the Decoder and Cross-Attention to keep the bidirectional Encoder.",
          },
        },
        {
          id: "bt-open-cells",
          kind: "number",
          q: {
            tr: "T = 7 token'lık bir cümlede BERT'in maskesiz çift yönlü dikkat matrisinde (7 × 7) kaç hücre açıktır?",
            en: "In a 7-token sentence, how many cells are open in BERT's unmasked bidirectional attention matrix (7 × 7)?",
          },
          label: { tr: "Açık hücre =", en: "Open cells =" },
          answer: 49,
          hint: { tr: "Nedensel maske olmadığı için tüm T × T matris açıktır.", en: "With no causal mask, all T × T cells are open." },
          mistakes: [
            {
              value: 28,
              why: {
                tr: "28 = 7×8/2 nedensel maskeli GPT'deki alt üçgendir; BERT'te üst üçgen de açık olduğundan 7 × 7 = 49'dur.",
                en: "28 = 7×8/2 is GPT's causal lower triangle; BERT opens the entire 7 × 7 = 49 matrix.",
              },
            },
          ],
          compute: () => 7 * 7,
          explain: {
            tr: "BERT'te her konum solundaki ve sağındaki tüm konumlara bakabildiğinden 7 × 7 = 49 hücrenin tamamı açıktır.",
            en: "Every position attends to all left and right positions, leaving all 7 × 7 = 49 cells open.",
          },
        },
      ],
    },
    {
      id: "btq-mlm",
      title: { tr: "Maskeli Dil Modelleme ve 80 / 10 / 10", en: "Masked Language Modeling & 80 / 10 / 10" },
      intro: {
        tr: "MLM kaybı neden yalnızca %15 seçili konumda hesaplanır ve neden %100 [MASK] kullanılmaz?",
        en: "Why does MLM loss run only on 15% selected slots, and why not 100% [MASK]?",
      },
      read: { tab: "theory", section: "bt-mlm" },
      questions: [
        {
          id: "bt-why-80-10-10",
          kind: "choice",
          q: {
            tr: "BERT, MLM için seçtiği %15 token'ın hepsini [MASK] yapmak yerine neden %10'unu rastgele kelimeyle değiştirip %10'una dokunmaz?",
            en: "Why does BERT replace 10% with random words and keep 10% unchanged instead of turning all 15% into [MASK]?",
          },
          options: [
            {
              text: { tr: "Parametre sayısını azaltmak için", en: "To reduce the parameter count" },
              why: {
                tr: "Maskeleme kuralı yalnızca eğitim verisini değiştirir, model boyutunu değil.",
                en: "Masking only changes training inputs, not model size.",
              },
            },
            {
              text: {
                tr: "İnce ayarda [MASK] hiç görünmeyeceğinden modelin normal kelimeler için de güçlü bağlamsal vektörler üretmesini zorlamak için",
                en: "Because [MASK] never appears in fine-tuning, forcing BERT to build rich contextual vectors for ordinary unmasked words too",
              },
            },
            {
              text: { tr: "Nedensel maskeyi taklit etmek için", en: "To imitate a causal mask" },
              why: {
                tr: "80/10/10 kuralı çift yönlülüğü bozmaz, yalnızca eğitim–ince ayar uyumsuzluğunu giderir.",
                en: "80/10/10 preserves full bidirectionality while fixing train/fine-tune mismatch.",
              },
            },
            {
              text: { tr: "Softmax hesaplamasını hızlandırmak için", en: "To speed up softmax" },
              why: { tr: "Softmax aynı %15 seçili konumun hepsinde hesaplanır.", en: "Softmax runs on all 15% selected slots regardless." },
            },
          ],
          answer: 1,
          explain: {
            tr: "%10 rastgele ve %10 dokunulmayan kuralı, modelin bir kelimenin güvenilir olup olmadığını bilmemesini sağlar ve tüm konumlarda bağlamı aktif kullanmaya zorlar.",
            en: "With 10% random and 10% unchanged tokens, BERT can never blindly trust an input token and must keep strong contextual features everywhere.",
          },
        },
        {
          id: "bt-mlm-count",
          kind: "number",
          q: {
            tr: "200 token'lık bir cümlede %15 MLM seçimi yapıldığında yaklaşık kaç token MLM kaybına girer?",
            en: "In a 200-token sequence with 15% MLM selection, about how many tokens contribute to MLM loss?",
          },
          label: { tr: "Kayıptaki token =", en: "Loss tokens =" },
          answer: 30,
          hint: { tr: "200 × 0,15.", en: "200 × 0.15." },
          mistakes: [
            {
              value: 200,
              why: {
                tr: "200, tüm token sayısıdır; MLM'de yalnızca seçilen %15 = 30 token kayba girer, diğer 170'inin ağırlığı 0'dır.",
                en: "200 is the full length; MLM only scores the selected 15% = 30 tokens (weight 0 on the rest).",
              },
            },
            {
              value: 24,
              why: {
                tr: "24 (%80'i) yalnızca [MASK] yapılanlardır; %10 rastgele (3) ve %10 dokunulmayan (3) de kayba girer: toplam 30.",
                en: "24 (80%) are replaced with [MASK], yet the 10% random (3) and 10% unchanged (3) enter the loss too: 30 total.",
              },
            },
          ],
          compute: () => 200 * 0.15,
          explain: {
            tr: "Seçilen %15 = 30 token'ın tamamı (24 [MASK] + 3 rastgele + 3 aynı) MLM çapraz entropi kaybına girer.",
            en: "All 15% = 30 selected tokens (24 [MASK] + 3 random + 3 unchanged) enter MLM cross-entropy loss.",
          },
        },
      ],
    },
    {
      id: "btq-train",
      title: { tr: "Canlı mini-BERT MLM deneyleri", en: "Live mini-BERT MLM experiments" },
      intro: {
        tr: "Bu bölümün gerçek çift yönlü Float64 mini-BERT motorunu doğrudan çalıştırıp sağ bağlamın etkisini ölçün.",
        en: "Run this chapter's real bidirectional Float64 mini-BERT directly to measure right-context impact.",
      },
      read: { tab: "train", section: "bt-studio" },
      questions: [
        {
          id: "bt-exp-mlm",
          kind: "predict",
          q: {
            tr: "Canlı deney: Çift yönlü 2 bloklu mini-BERT'i 60 MLM adımı eğittiğimizde aynı sol önekli iki cümleyi (“yapı [MASK] yüküne” vs “yapı [MASK] suyuna”) ayırt edebilir mi?",
            en: "Live experiment: After 60 MLM steps, can the bidirectional 2-block mini-BERT separate two sentences with identical left prefixes (“yapı [MASK] yüküne” vs “yapı [MASK] suyuna”)?",
          },
          options: [
            {
              tr: "Evet — sağdaki “yüküne/suyuna” ipuçlarını okuyarak ikisini de doğru tahmin eder",
              en: "Yes — reading the right cues separates both cleanly",
            },
            {
              tr: "Hayır — sol bağlam aynı olduğundan ikisinde de aynı kelimeyi tahmin eder",
              en: "No — identical left prefixes force identical guesses",
            },
          ],
          answer: 0,
          tryIt: { tab: "train", section: "bt-studio" },
          run() {
            const st = new BertStudio({ preset: "civil", lang: "tr", layers: 2, heads: 2, seed: 11 });
            for (let i = 0; i < 60; i++) st.stepOnce();
            const p0 = st.probeMask(0, 2, false);
            const p1 = st.probeMask(1, 2, false);
            const ok = p0.top4[0].token === "deprem" && p1.top4[0].token === "yeraltı";
            return {
              answer: ok ? 0 : 1,
              result: {
                tr: `60 adım sonucu: Cümle 1 → “${p0.top4[0].token}” (%${Math.round(p0.top4[0].prob * 100)}), Cümle 2 → “${p1.top4[0].token}” (%${Math.round(p1.top4[0].prob * 100)}).`,
                en: `After 60 steps: Sent 1 → “${p0.top4[0].token}” (${Math.round(p0.top4[0].prob * 100)}%), Sent 2 → “${p1.top4[0].token}” (${Math.round(p1.top4[0].prob * 100)}%).`,
              },
            };
          },
          explain: {
            tr: "Çift yönlü tam dikkat, [MASK] konumunu sağdaki “yüküne” ve “suyuna” kelimelerine bağlayarak aynı sol öneğe rağmen iki hedefi kesin biçimde ayırır.",
            en: "Full bidirectional attention links [MASK] to the distinct right-hand words, cleanly separating both targets despite identical left prefixes.",
          },
        },
        {
          id: "bt-exp-hide-right",
          kind: "predict",
          q: {
            tr: "Canlı deney: Aynı 60 adım eğitilmiş mini-BERT'te “yapı [MASK] suyuna” cümlesinin sağ bağlamını gizlersek (“yapı [MASK]”) doğru hedef “yeraltı”nın olasılığı nasıl değişir?",
            en: "Live experiment: On the same trained mini-BERT, if we hide the right context of “yapı [MASK] suyuna”, what happens to P(“yeraltı”)?",
          },
          options: [
            { tr: "Hiç değişmez, çünkü model yalnızca sola bakmaktadır", en: "Unchanged, since the model only uses left context" },
            {
              tr: "Belirgin biçimde düşer, çünkü belirleyici “suyuna” ipucu kaybolur",
              en: "Drops sharply, because the decisive right cue “suyuna” vanishes",
            },
          ],
          answer: 1,
          tryIt: { tab: "train", section: "bt-studio" },
          run() {
            const st = new BertStudio({ preset: "civil", lang: "tr", layers: 2, heads: 2, seed: 11 });
            for (let i = 0; i < 60; i++) st.stepOnce();
            const full = st.probeMask(1, 2, false);
            const left = st.probeMask(1, 2, true);
            return {
              answer: left.targetProb < full.targetProb - 0.15 ? 1 : 0,
              result: {
                tr: `Ölçülen P(“yeraltı”): Çift yönlü %${num(full.targetProb * 100, 1, "tr")} → Sağ gizlenince %${num(left.targetProb * 100, 1, "tr")}.`,
                en: `Measured P(“yeraltı”): Bidirectional ${num(full.targetProb * 100, 1, "en")}% → Right hidden ${num(left.targetProb * 100, 1, "en")}%.`,
              },
            };
          },
          explain: {
            tr: "Sağdaki “suyuna” kelimesi gizlendiğinde model elinde yalnızca “yapı” kaldığı için “deprem” ile “yeraltı” arasında kararsızlaşır — çift yönlü dikkatin somut kanıtı!",
            en: "Hiding “suyuna” leaves only “yapı”, collapsing confidence between “deprem” and “yeraltı” — direct experimental proof of bidirectional context!",
          },
        },
      ],
    },
    {
      id: "btq-heads",
      title: { tr: "Görev başlıkları, parametreler ve RAG köprüsü", en: "Task heads, parameters & the RAG bridge" },
      intro: {
        tr: "BERT-Base parametre sayısı ve RAG sistemlerinde BERT ile GPT'nin iş bölümü.",
        en: "BERT parameter accounting and how BERT and GPT collaborate inside RAG.",
      },
      read: { tab: "theory", section: "bt-finetune" },
      questions: [
        {
          id: "bt-rag-role",
          kind: "choice",
          q: {
            tr: "Modern bir RAG (Bölüm 11) boru hattında BERT-benzeri çift yönlü Kodlayıcı ile GPT-benzeri Kod Çözücü nasıl birlikte çalışır?",
            en: "How do a BERT-style bidirectional Encoder and a GPT-style Decoder collaborate in a modern RAG (Chapter 11) pipeline?",
          },
          options: [
            {
              text: {
                tr: "BERT-benzeri Kodlayıcı soru ve belgeleri arama vektörlerine çevirip ilgili pasajları getirir; GPT-benzeri Kod Çözücü o pasajlardan yanıt üretir",
                en: "The BERT-style Encoder embeds queries and documents to retrieve passages; the GPT-style Decoder generates the grounded answer from them",
              },
            },
            {
              text: {
                tr: "BERT cevabı kelime kelime üretir, GPT ise metni maskeler",
                en: "BERT generates the answer token by token while GPT masks it",
              },
              why: {
                tr: "Tam tersi: üretim GPT'nin, yoğun çift yönlü temsil/arama BERT kodlayıcılarının güçlü yönüdür.",
                en: "It is the opposite: GPT excels at generation while BERT encoders excel at dense representations and search.",
              },
            },
            {
              text: { tr: "İkisi aynı anda kullanılamaz", en: "They cannot be used together" },
              why: {
                tr: "Modern RAG mimarilerinin çoğu çift yönlü kodlayıcı arayıcı + nedensel kod çözücü üretici birleşimidir.",
                en: "Most modern RAG pipelines pair a bidirectional encoder retriever with a causal decoder generator.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Çift yönlü kodlayıcı tüm belgeyi iki yandan özetleyip en alakalı pasajı bulur; nedensel GPT ise o kanıtı okuyup akıcı yanıtı yazar.",
            en: "The bidirectional encoder summarizes whole passages for sharp semantic retrieval, and the causal GPT reads that evidence to write the response.",
          },
        },
        {
          id: "bt-param-num",
          kind: "number",
          q: {
            tr: "V = 100, T = 16, d = 16, L = 2 ve d_ffn = 4d = 64 olan bir BERT Kodlayıcının toplam parametre sayısı kaçtır? (Vd + Td + 2d + L(12d² + 13d))",
            en: "What is the parameter count of a BERT Encoder with V = 100, T = 16, d = 16, L = 2 and d_ffn = 4d = 64? (Vd + Td + 2d + L(12d² + 13d))",
          },
          label: { tr: "Parametre =", en: "Parameters =" },
          answer: bertFormulaParams(2, 16, 100, 16, 64),
          hint: { tr: "1600 + 256 + 32 (Segment A/B) + 2 × 3280.", en: "1600 + 256 + 32 (Segment A/B) + 2 × 3280." },
          compute: () => bertFormulaParams(2, 16, 100, 16, 64),
          explain: {
            tr: R`\(1600 + 256 + 32 + 2(3072 + 208) = 8448.\)`,
            en: R`\(1600 + 256 + 32 + 2(3072 + 208) = 8448.\)`,
          },
        },
      ],
    },
  ];
}
