/**
 * Chapter 9, Practice tab: bilingual questions across architecture surgery, causal teacher forcing,
 * live training dynamics (running real mini-GPT experiments via kind: "predict"), and scaling/KV-cache.
 */
import type { Gpt } from "../../engines/transformer/data.ts";
import { trace } from "../../engines/transformer/gpt.ts";
import { runSliced } from "../../engines/run.ts";
import { copyTestSteps, lens } from "../../engines/transformer/read.ts";
import { generate } from "../../engines/transformer/sample.ts";
import type { PracticeSection } from "../../shared/practice.ts";
import { chatQuestions } from "../transformer/chat-questions.ts";
import { firstWrittenNumber } from "../transformer/facts.ts";
import { GptStudio, gptFormulaParams } from "./studio-engine.ts";

const R = String.raw;
const num = (v: number, d: number, lang: "tr" | "en"): string => (lang === "tr" ? v.toFixed(d).replace(".", ",") : v.toFixed(d));

const GREEDY = { temperature: 0, topK: 0, topP: 1 };
const SAMPLING = { temperature: 0.8, topK: 40, topP: 1 };

/** Softmax of some scores divided by a temperature: the first one's probability. */
function firstAt(scores: number[], T: number): number {
  const e = scores.map((z) => Math.exp((z - scores[0]) / T));
  return e[0] / e.reduce((a, b) => a + b, 0);
}

/** How many of the probabilities (most likely first) top-p keeps: the first ones whose sum reaches p. */
function topPCount(p: number[], top: number): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) {
    sum += p[i];
    if (sum >= top - 1e-12) return i + 1;
  }
  return p.length;
}

export function buildGptPractice(gptProvider?: () => Promise<Gpt>): PracticeSection[] {
  return [
    {
      id: "gpq-arch",
      title: { tr: "2017 Transformer'dan GPT'ye mimari geçiş", en: "From 2017 Transformer to GPT" },
      intro: {
        tr: "Attention Is All You Need çiziminden hangi bileşenler çıkarıldı, hangileri değiştirildi?",
        en: "Which components were removed from Attention Is All You Need, and which were modified?",
      },
      read: { tab: "theory", section: "gp-surgery" },
      questions: [
        {
          id: "gp-drop-two",
          kind: "choice",
          q: {
            tr: "2017'deki orijinal Transformer (Encoder–Decoder) mimarisinden hangi iki büyük bileşen çıkarıldığında yalın bir GPT bloğu kalır?",
            en: "Removing which two major components from the 2017 Encoder–Decoder Transformer yields a streamlined GPT block?",
          },
          options: [
            {
              text: { tr: "Maskeli öz-dikkat ve ileri beslemeli ağ (FFN)", en: "Masked self-attention and the feed-forward network (FFN)" },
              why: {
                tr: "Bu ikisi GPT bloğunun tam olarak koruduğu çekirdek alt-katmanlardır.",
                en: "Those two are the exact core sub-layers GPT keeps.",
              },
            },
            {
              text: {
                tr: "Sol Kodlayıcı (Encoder) kulesi ve Kod Çözücü içindeki Çapraz Dikkat (Cross-Attention)",
                en: "The left Encoder stack and the Decoder's Cross-Attention sub-layer",
              },
            },
            {
              text: { tr: "Konum kodlaması ve Softmax çıkış katmanı", en: "Positional encoding and the Softmax output layer" },
              why: {
                tr: "GPT hem konum bilgisini hem de sonraki-token olasılıkları için Softmax çıkışını korur.",
                en: "GPT keeps both positional embeddings and the Softmax output layer.",
              },
            },
            {
              text: { tr: "Artık bağlantılar ve katman normalizasyonu", en: "Residual connections and layer normalization" },
              why: {
                tr: "Artık bağlantılar ve LayerNorm derin GPT'nin eğitilebilirliği için vazgeçilmezdir.",
                en: "Residuals and LayerNorm are essential for training deep GPT stacks.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "GPT, tek bir metin akışı üzerinde çalışan Decoder-only mimaridir: ayrı bir kaynak kulesine (Encoder) ve ona bakan Cross-Attention köprüsüne ihtiyaç duymaz.",
            en: "GPT is a single-stream Decoder-only architecture: it drops both the separate Encoder tower and the Cross-Attention bridge that queried it.",
          },
        },
        {
          id: "gp-preln-why",
          kind: "choice",
          q: {
            tr: "GPT-2 ile yaygınlaşan Pre-LN (LayerNorm'u alt-katmanın önüne alma) değişikliği derin ağlarda neden eğitimi kararlılaştırır?",
            en: "Why does Pre-LN (placing LayerNorm before each sub-layer, popularized by GPT-2) stabilize deep training?",
          },
          options: [
            {
              text: { tr: "Parametre sayısını yarıya indirir", en: "It cuts the parameter count in half" },
              why: {
                tr: "Pre-LN yalnızca LayerNorm'un sırasını değiştirir, parametre sayısını yarıya indirmez.",
                en: "Pre-LN only moves where LayerNorm sits; it does not halve parameters.",
              },
            },
            {
              text: { tr: "Nedensel maskeye olan ihtiyacı ortadan kaldırır", en: "It removes the need for a causal mask" },
              why: {
                tr: "Geleceği gizlemek için nedensel maske her zaman gereklidir.",
                en: "The causal mask is always required to hide future tokens.",
              },
            },
            {
              text: {
                tr: "Ana artık toplama hattını (x ← x + F(LN(x))) kesintisiz bir gradyan otoyoluna dönüştürür",
                en: "It keeps the main residual addition (x ← x + F(LN(x))) as an unobstructed gradient highway",
              },
            },
            {
              text: { tr: "Eğitimi geri yayılım olmadan yapar", en: "It trains without backpropagation" },
              why: {
                tr: "Model yine geri yayılımla eğitilir; Pre-LN yalnızca gradyan akışını kolaylaştırır.",
                en: "Training still uses backpropagation; Pre-LN simply cleans up the gradient path.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "Pre-LN'de normalizasyon yan dalda kalır; ana artık toplam doğrudan I (birim matris) yoluyla ilk katmanlara temiz gradyan iletir.",
            en: "In Pre-LN, normalization sits inside the branch, leaving a direct identity gradient path straight to early layers.",
          },
        },
        {
          id: "gp-tying",
          kind: "choice",
          q: {
            tr: "GPT'de ağırlık bağlama (weight tying) ne anlama gelir?",
            en: "What does weight tying mean in GPT?",
          },
          options: [
            {
              text: {
                tr: "Giriş token gömme matrisi E ile çıkış logit katmanı W_out = Eᵀ aynı ağırlıkları paylaşır",
                en: "The input token embedding matrix E and the output LM head W_out = Eᵀ share the exact same weights",
              },
            },
            {
              text: { tr: "Tüm dikkat kafaları aynı Q matrisini kullanır", en: "All attention heads share one Q matrix" },
              why: { tr: "Her kafa kendi ayrı Q, K, V dilimine sahiptir.", en: "Each head has its own distinct Q, K, V slice." },
            },
            {
              text: { tr: "Tüm katmanların FFN ağırlıkları kilitlenir", en: "All layers lock their FFN weights" },
              why: { tr: "FFN katmanları eğitim boyunca özgürce güncellenir.", en: "FFN weights update freely throughout training." },
            },
            {
              text: { tr: "Eğitim ve test verileri aynı matriste birleştirilir", en: "Training and test data are merged into one matrix" },
              why: {
                tr: "Ağırlık bağlama veri ayrımıyla değil gömme/çıkış matrisleriyle ilgilidir.",
                en: "Weight tying concerns embedding/output matrices, not data splits.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Giriş gömme matrisi E (V × d), çıkışta devriği Eᵀ ile tekrar kullanıldığında V × d ekstra parametreye gerek kalmaz.",
            en: "Reusing the V × d embedding matrix E as Eᵀ at the output avoids storing a second V × d matrix.",
          },
        },
      ],
    },
    {
      id: "gpq-causal",
      title: { tr: "Nedensel maske ve paralel tahminler", en: "Causal masking and parallel targets" },
      intro: {
        tr: "Tek ileri geçişte kaç sonraki-token hedefi puanlanır, kaç dikkat hücresi açıktır?",
        en: "How many next-token targets are scored in one pass, and how many causal cells stay open?",
      },
      read: { tab: "theory", section: "gp-causal" },
      questions: [
        {
          id: "gp-targets-count",
          kind: "number",
          q: {
            tr: "9 ardışık token'dan oluşan bir eğitim örneği [x₀, …, x₈] bir adım kaydırılarak girdi ve hedefe ayrılıyor. Bu tek örnekten kaç sonraki-token hedefi çıkar?",
            en: "A training sequence of 9 consecutive tokens [x₀, …, x₈] is shifted by one into inputs and targets. How many next-token targets does it yield?",
          },
          label: { tr: "Hedef sayısı =", en: "Targets =" },
          answer: 8,
          hint: { tr: "Girdiler 0…7, hedefler 1…8 olur: L − 1.", en: "Inputs are 0…7 and targets 1…8: L − 1." },
          mistakes: [
            {
              value: 9,
              why: {
                tr: "Son token x₈'den sonra gelen bir hedef dizide yok; girdi 0…7, hedef 1…8 olduğundan 9 − 1 = 8 hedef çıkar.",
                en: "There is no target after x₈ inside the slice: inputs 0…7 predict targets 1…8, giving 9 − 1 = 8 targets.",
              },
            },
          ],
          compute: () => 9 - 1,
          explain: {
            tr: "L uzunluğundaki bir token diliminde girdi 0…L−2, hedef 1…L−1 olur; yani L − 1 = 8 paralel hedef.",
            en: "A slice of length L pairs inputs 0…L−2 with targets 1…L−1, yielding L − 1 = 8 parallel targets.",
          },
        },
        {
          id: "gp-open-cells",
          kind: "number",
          q: {
            tr: "T = 6 girdi konumu için 6 × 6 nedensel dikkat maskesinde toplam kaç hücre açıktır (j ≤ i)?",
            en: "In a 6 × 6 causal attention mask (T = 6), how many cells are open (j ≤ i)?",
          },
          label: { tr: "Açık hücre =", en: "Open cells =" },
          answer: 21,
          hint: { tr: "1 + 2 + 3 + 4 + 5 + 6 = T(T + 1)/2.", en: "1 + 2 + 3 + 4 + 5 + 6 = T(T + 1)/2." },
          mistakes: [
            {
              value: 36,
              why: {
                tr: "36, maskesiz (çift yönlü) matrisin tamamıdır. Alt üçgen: 1 + 2 + 3 + 4 + 5 + 6 = 21.",
                en: "36 is the full unmasked matrix. The lower triangle has 1 + 2 + 3 + 4 + 5 + 6 = 21 open cells.",
              },
            },
            {
              value: 15,
              why: {
                tr: "Köşegen (j = i, yani token'ın kendine bakması) de açıktır: 15 + 6 = 21.",
                en: "The diagonal (j = i, attending to itself) is also open: 15 + 6 = 21.",
              },
            },
          ],
          compute: () => (6 * 7) / 2,
          explain: {
            tr: "Alt üçgen ve köşegen birlikte T(T + 1)/2 = 6 × 7 / 2 = 21 açık hücre verir.",
            en: "The lower triangle including diagonal holds T(T + 1)/2 = 6 × 7 / 2 = 21 open cells.",
          },
        },
      ],
    },
    {
      id: "gpq-train",
      title: { tr: "Eğitim dinamikleri ve canlı mini-GPT deneyleri", en: "Training dynamics & live mini-GPT experiments" },
      intro: {
        tr: "Kayıp, logit gradyanı ve bu bölümün gerçek mini-GPT motoru üzerinde canlı deneyler.",
        en: "Loss, logit gradients and live experiments running on this chapter's real mini-GPT engine.",
      },
      read: { tab: "train", section: "gp-studio" },
      questions: [
        {
          id: "gp-logit-grad",
          kind: "number",
          q: {
            tr: "Bir konumda modelin doğru sonraki token için verdiği olasılık p = 0,25 ise, çıkış logitine göre kısmi türev ∂L/∂z_doğru = p − 1 kaçtır?",
            en: "If the model assigns probability p = 0.25 to the true next token, what is the logit gradient ∂L/∂z_true = p − 1?",
          },
          label: { tr: "∂L/∂z =", en: "∂L/∂z =" },
          answer: -0.75,
          tolerance: 0.01,
          hint: { tr: "p − 1 = 0,25 − 1 (eksi işaretine dikkat).", en: "p − 1 = 0.25 − 1 (mind the minus sign)." },
          mistakes: [
            {
              value: 0.75,
              why: {
                tr: "İşaret negatiftir (0,25 − 1 = −0,75); çünkü gradyan inişi −η·∇ yönünde gittiğinden negatif türev doğru token'ın puanını YUKARI taşır.",
                en: "The sign is negative (0.25 − 1 = −0.75) so that gradient descent (−η·∇) pushes the true token's score UP.",
              },
            },
          ],
          compute: () => 0.25 - 1,
          explain: {
            tr: "∂L/∂z_doğru = p − 1 = 0,25 − 1 = −0,75. Tüm yanlış token'lar ise +p > 0 gradyan alarak aşağı itilir.",
            en: "∂L/∂z_true = p − 1 = 0.25 − 1 = −0.75, while wrong tokens get +p > 0 and are pushed down.",
          },
        },
        {
          id: "gp-exp-converge",
          kind: "predict",
          q: {
            tr: "Canlı deney: Bölümün gerçek 2 bloklu mini-GPT'sini inşaat cümlelerinde 50 adım eğitirsek sonraki-token eğitim kaybı nasıl değişir?",
            en: "Live experiment: If we train this chapter's real 2-block mini-GPT for 50 steps on the civil-engineering sentences, what happens to the next-token loss?",
          },
          options: [
            {
              tr: "Rastgele başlangıç kaybından (≈ 3 nat) keskin biçimde düşer ve doğruluk hızla yükselir",
              en: "Loss drops sharply from random initialization (≈ 3 nats) and next-token accuracy climbs rapidly",
            },
            {
              tr: "Nedensel maske gradyanı durdurduğu için kayıp hiç değişmez",
              en: "Loss stays flat because the causal mask blocks gradients",
            },
            { tr: "Kayıp 10'un üzerine patlar", en: "Loss explodes above 10" },
          ],
          answer: 0,
          tryIt: { tab: "train", section: "gp-studio" },
          run() {
            const st = new GptStudio({ preset: "civil", lang: "tr", layers: 2, heads: 2, seed: 7 });
            const start = st.snapshot(0);
            let end = start;
            for (let i = 0; i < 50; i++) end = st.stepOnce();
            return {
              answer: end.trainLoss < start.trainLoss * 0.35 ? 0 : end.trainLoss > 10 ? 2 : 1,
              result: {
                tr: `Gerçek sonuç (50 adım, ${st.totalParams} parametre): kayıp ${num(start.trainLoss, 2, "tr")} → ${num(end.trainLoss, 2, "tr")} nat, doğruluk %${Math.round(start.accuracy * 100)} → %${Math.round(end.accuracy * 100)}.`,
                en: `Measured result (50 steps, ${st.totalParams} params): loss ${num(start.trainLoss, 2, "en")} → ${num(end.trainLoss, 2, "en")} nats, accuracy ${Math.round(start.accuracy * 100)}% → ${Math.round(end.accuracy * 100)}%.`,
              },
            };
          },
          explain: {
            tr: "50 gerçek Float64 AdamW adımında mini-GPT hem bağlamı hem kelime sırasını öğrenir ve kayıp dramatik biçimde düşer.",
            en: "In 50 real Float64 AdamW steps, the mini-GPT learns context and word order, driving loss sharply down.",
          },
        },
        {
          id: "gp-exp-gen",
          kind: "predict",
          q: {
            tr: "Canlı deney: 80 adım eğitilmiş mini-GPT'ye “donatı” başlangıcını verdiğimizde [SON] işaretine kadar tutarlı bir devam üretebilir mi?",
            en: "Live experiment: Given the prompt “donatı” after 80 training steps, can the mini-GPT generate a coherent continuation and stop at [SON]?",
          },
          options: [
            {
              tr: "Evet — “çekme gerilmesini güvenle karşılar [SON]” devamını üretir",
              en: "Yes — it completes the phrase and stops cleanly at [SON]",
            },
            { tr: "Hayır — yalnızca aynı kelimeyi sonsuz tekrarlar", en: "No — it only repeats the starting word forever" },
          ],
          answer: 0,
          tryIt: { tab: "train", section: "gp-studio" },
          run() {
            const st = new GptStudio({ preset: "civil", lang: "tr", layers: 2, heads: 2, seed: 7 });
            for (let i = 0; i < 80; i++) st.stepOnce();
            const gen = st.generate("donatı", 7, 0);
            const ok = gen.tokens.includes("çekme") && gen.tokens.includes("[SON]");
            return {
              answer: ok ? 0 : 1,
              result: {
                tr: `Üretilen dizi: ${gen.tokens.join(" ")}`,
                en: `Generated sequence: ${gen.tokens.join(" ")}`,
              },
            };
          },
          explain: {
            tr: "Eğitilmiş ağırlıklar özbağlanımlı döngüde her adımda doğru sonraki kelimeyi seçer ve bitiş token'ında ([SON]) durur.",
            en: "Trained weights select each next word autoregressively and stop cleanly at the end token ([SON]).",
          },
        },
      ],
    },
    {
      id: "gpq-scale",
      title: { tr: "Ölçekleme, SFT ve KV-Cache", en: "Scaling, SFT & KV-Cache" },
      intro: {
        tr: "Parametre hesabı, SFT kayıp maskesi ve üretimde KV-Cache tasarrufu.",
        en: "Parameter accounting, SFT loss masking and KV-Cache speedup at inference.",
      },
      read: { tab: "theory", section: "gp-kvcache" },
      questions: [
        {
          id: "gp-kv-why",
          kind: "choice",
          q: {
            tr: "GPT'de KV-Cache geçmiş token'ların K ve V vektörlerini neden yeniden hesaplamadan güvenle saklayabilir?",
            en: "Why can KV-Cache safely reuse past tokens' K and V vectors without recomputing them?",
          },
          options: [
            {
              text: { tr: "K ve V ağırlıkları eğitimden sonra sıfırlanır", en: "Because K and V weights are zeroed after training" },
              why: {
                tr: "K ve V projeksiyonları çıkarım sırasında her yeni token için aktif kullanılır.",
                en: "K and V projections stay active during inference.",
              },
            },
            {
              text: {
                tr: "Nedensel maske nedeniyle yeni gelen token'lar geçmiş konumların temsillerini hiç değiştirmez",
                en: "Because the causal mask ensures newly generated tokens never alter past positions' representations",
              },
            },
            {
              text: { tr: "Her token aynı K vektörünü paylaşır", en: "Because every token shares the same K vector" },
              why: {
                tr: "Her konumun kendi ayrı anahtar ve değer vektörü saklanır.",
                en: "Each position stores its own distinct key and value vector.",
              },
            },
            {
              text: { tr: "KV-Cache yalnızca eğitim sırasında kullanılır", en: "Because KV-Cache is only used during training" },
              why: {
                tr: "Eğitim zaten tek paralel geçişle yapılır; KV-Cache sıralı üretim (inference) içindir.",
                en: "Training is already parallel; KV-Cache accelerates sequential inference.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Gelecekten geçmişe bilgi akışı kapalı olduğundan, t = 1…k konumlarının K ve V değerleri t = k+1 eklendiğinde bire bir aynı kalır.",
            en: "With no information flow from future to past, K and V at positions 1…k stay identical when token k+1 arrives.",
          },
        },
        {
          id: "gp-param-count",
          kind: "number",
          q: {
            tr: "V = 100, T = 16, d = 16, L = 2 ve d_ffn = 4d = 64 olan ağırlık bağlı Pre-LN GPT'nin toplam parametre sayısı kaçtır? (Formül: Vd + Td + L(12d² + 13d) + 2d)",
            en: "How many parameters are in a weight-tied Pre-LN GPT with V = 100, T = 16, d = 16, L = 2 and d_ffn = 4d = 64? (Formula: Vd + Td + L(12d² + 13d) + 2d)",
          },
          label: { tr: "Parametre =", en: "Parameters =" },
          answer: gptFormulaParams(2, 16, 100, 16, 64),
          hint: { tr: "1600 + 256 + 2 × (3072 + 208) + 32.", en: "1600 + 256 + 2 × (3072 + 208) + 32." },
          compute: () => gptFormulaParams(2, 16, 100, 16, 64),
          explain: {
            tr: R`Toplam parametre: \(100\times 16 + 16\times 16 + 2(12\cdot 256 + 13\cdot 16) + 32 = 1600 + 256 + 6560 + 32 = 8448.\)`,
            en: R`Total parameters: \(100\times 16 + 16\times 16 + 2(12\cdot 256 + 13\cdot 16) + 32 = 1600 + 256 + 6560 + 32 = 8448.\)`,
          },
        },
      ],
    },
    {
      id: "gpq-decode",
      title: { tr: "Metin üretimi, sıcaklık ve halüsinasyon", en: "Decoding, temperature & hallucination" },
      intro: {
        tr: "Sıcaklık, top-k, top-p örnekleme ve akıcı metin ile doğrulanmış bilgi arasındaki fark.",
        en: "Temperature, top-k, top-p sampling and the gap between fluent prose and verified facts.",
      },
      read: { tab: "theory", section: "gp-inference" },
      questions: [
        {
          id: "g-temp",
          kind: "number",
          q: {
            tr: "Üç token'ın skorları 2, 1 ve 0. Sıcaklık 0,5'te en olası token'ın olasılığı kaçtır? (3 ondalık)",
            en: "Three tokens have the scores 2, 1 and 0. At temperature 0.5, what is the most likely token's probability? (3 decimals)",
          },
          label: { tr: R`p \(=\)`, en: R`p \(=\)` },
          answer: 0.867,
          tolerance: 0.0006,
          decimals: 3,
          compute: () => firstAt([2, 1, 0], 0.5),
          hint: { tr: R`softmax(\(z/T\)): skorları 0,5'e bölün.`, en: R`softmax(\(z/T\)): divide the scores by 0.5.` },
          mistakes: [
            {
              value: 0.665,
              why: {
                tr: "Bu sıcaklık 1: skorları sıcaklığa bölmeyi unuttunuz.",
                en: "That is temperature 1: you forgot to divide the scores by the temperature.",
              },
            },
            {
              value: 0.506,
              why: {
                tr: "Skorları 0,5 ile çarptınız (sıcaklık 2); bölünür.",
                en: "You multiplied the scores by 0.5 (temperature 2); they are divided.",
              },
            },
          ],
          explain: {
            tr: R`\(e^4 / (e^4 + e^2 + e^0) \approx 0{,}867\). Sıcaklık 1'de 0,665: düşük sıcaklık dağılımı sivriltir, metin güvenli ama tekrarlı olur. Sıcaklık 0'da hep en olası token seçilir.`,
            en: R`\(e^4 / (e^4 + e^2 + e^0) \approx 0.867\). At temperature 1 it is 0.665: a low temperature sharpens the distribution, the text gets safe but repetitive. At temperature 0 the most likely token is always chosen.`,
          },
        },
        {
          id: "g-topp",
          kind: "number",
          q: {
            tr: "En olasıdan başlayarak olasılıklar 0,5; 0,2; 0,15; 0,1; 0,05. Top-p = 0,8 kaç aday bırakır?",
            en: "From the most likely, the probabilities are 0.5, 0.2, 0.15, 0.1, 0.05. How many candidates does top-p = 0.8 keep?",
          },
          label: { tr: R`aday \(=\)`, en: R`candidates \(=\)` },
          answer: 3,
          tolerance: 0.5,
          decimals: 0,
          compute: () => topPCount([0.5, 0.2, 0.15, 0.1, 0.05], 0.8),
          hint: { tr: "Toplam 0,8'e ulaşana kadar en olasılardan ekleyin.", en: "Add the most likely ones until the sum reaches 0.8." },
          mistakes: [
            {
              value: 2,
              why: {
                tr: "0,5 + 0,2 = 0,7 henüz 0,8'e ulaşmadı: ulaştıran üçüncü token de kalır.",
                en: "0.5 + 0.2 = 0.7 has not reached 0.8 yet: the third token, which reaches it, stays too.",
              },
            },
            {
              value: 4,
              why: {
                tr: "0,5 + 0,2 + 0,15 = 0,85 zaten 0,8'i geçti: dördüncüye gerek yok.",
                en: "0.5 + 0.2 + 0.15 = 0.85 is already past 0.8: the fourth is not needed.",
              },
            },
          ],
          explain: {
            tr: "0,5 → 0,7 → 0,85 ≥ 0,8: üç aday kalır ve olasılıkları aralarında yeniden dağıtılır (0,59; 0,24; 0,18). Model eminse top-p az aday bırakır, değilse çok: top-k'den farkı bu.",
            en: "0.5 → 0.7 → 0.85 ≥ 0.8: three candidates stay and their probabilities are shared out again (0.59, 0.24, 0.18). When the model is sure, top-p keeps few candidates, when not, many: that is how it differs from top-k.",
          },
        },
        {
          id: "g-loop",
          kind: "choice",
          q: {
            tr: "Sıcaklık 0'da (açgözlü seçim) yazılan metin neden döngüye girer?",
            en: "Why does a text written at temperature 0 (greedy choice) fall into a loop?",
          },
          options: [
            {
              text: { tr: "Rastgele sayı üreteci aynı değerleri yeniden seçer", en: "The random number generator repeats the same values" },
              why: { tr: "Sıcaklık 0'da rastgele sayı kullanılmaz.", en: "At temperature 0 no random number is used." },
            },
            {
              text: {
                tr: "Yetersiz eğitim aynı dizinin ezberlenmesine yol açar",
                en: "Undertraining makes the model memorize a repeated sequence",
              },
              why: {
                tr: "Büyük, iyi eğitilmiş modeller de açgözlü seçimle tekrara düşer.",
                en: "Large, well-trained models fall into repeats with greedy choice too.",
              },
            },
            {
              text: {
                tr: "Top-k sınırı çok az adayın seçilmesine izin verir",
                en: "The top-k limit leaves too few candidates to choose from",
              },
              why: {
                tr: "Sıcaklık 0'da top-k'nin önemi yok: hep birinci seçilir.",
                en: "At temperature 0 top-k does not matter: the first one is always chosen.",
              },
            },
            {
              text: { tr: "Aynı bağlam yinelendiğinde aynı token seçilir", en: "Repeating the context leads to the same token choice" },
            },
          ],
          answer: 3,
          explain: {
            tr: "“Kanalda akım” → “akımın akımın akımın akımın ne kadar kadar kadar kadar…”: aynı bağlam gelince açgözlü seçim hep aynı en olası token'ı seçer. Örnekleme (sıcaklık 0,8, top-k 40) döngüyü kırar.",
            en: "“Kanalda akım” → “akımın akımın akımın akımın ne kadar kadar kadar kadar…”: the same context always triggers the same top token. Sampling (temperature 0.8, top-k 40) breaks the loop.",
          },
        },
        {
          id: "g-halluc",
          kind: "choice",
          q: {
            tr: "Model aynı başlangıçtan 20 kez sayı üretti. Okunabilen ilk sayılar referansla karşılaştırıldı ve hiçbiri eşleşmedi. Bu deney doğrudan neyi ölçtü?",
            en: "The model generated numbers from the same prompt 20 times. None of the first readable numbers matched the reference. What did this experiment directly measure?",
          },
          options: [
            {
              text: { tr: "Referans değerin derlemdeki sıklığını", en: "The reference value’s frequency in the corpus" },
              why: {
                tr: "Üretilen sayıdan eğitim metninde hangi dizelerin bulunduğunu anlayamayız.",
                en: "The output does not tell us which strings occur in the training text.",
              },
            },
            {
              text: { tr: "Üretilen sayıların referansla uyumunu", en: "How often generated numbers matched the reference" },
            },
            {
              text: { tr: "Modelin hangi rakamları üretebildiğini", en: "Which individual digits the model can generate" },
              why: {
                tr: "Rakamlar token; model sayı yazıyor, yalnızca yanlış sayı.",
                en: "Digits are tokens; the model writes numbers, just wrong ones.",
              },
            },
            {
              text: { tr: "Eğitim metninin kopyalanma oranını", en: "The rate of copying from the training text" },
              why: {
                tr: "Bu deney üretilen ilk sayıyı ölçer. Metin örtüşmesi ayrı bir deneyde ölçülür.",
                en: "This experiment checks the first number written. Matching training text is a separate test.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Karşılaştırma, okunabilen ilk sayıların referansla eşleşme oranını verir. Sayı biçimi doğru olsa bile değer yanlış olabilir. Saha verisinde ayrıca kaydı, birimi ve ölçüm koşulunu kontrol edin.",
            en: "The comparison measures how often the first readable number matches the reference. A well-formed number can still be wrong. For field records, also check the source, unit and measurement conditions.",
          },
        },
        {
          id: "g-copies",
          kind: "choice",
          q: {
            tr: "Üretim sekmesi yazılan metnin 8 token'lık parçalarının eğitim metninde aynen geçip geçmediğine bakar. Bu neyi ölçer?",
            en: "The Generate tab checks whether the 8-token pieces of a written text occur word for word in the training text. What does this measure?",
          },
          options: [
            {
              text: { tr: "Üretilen iddiaların doğruluğunu", en: "The factual accuracy of the claims" },
              why: {
                tr: "Eğitim metninde geçen bir parça da yanlış bağlamda yanlış olabilir; yeni bir parça doğru olabilir.",
                en: "A piece from the training text can be wrong in a wrong context; a new piece can be right.",
              },
            },
            {
              text: { tr: "Eğitim metniyle örtüşme oranını", en: "The overlap with the training text" },
            },
            {
              text: { tr: "Cümlelerin dilbilgisine uygunluğunu", en: "The grammatical quality of the sentences" },
              why: {
                tr: "Dilbilgisi doğru ama yeni bir cümle eğitim metninde geçmez.",
                en: "A grammatical but new sentence does not occur in the training text.",
              },
            },
            {
              text: { tr: "Örneklemede kullanılan sıcaklığı", en: "The temperature used for sampling" },
              why: {
                tr: "Sıcaklık bir ayar; ölçülen, yazılan metnin kendisi.",
                en: "The temperature is a setting; what is measured is the written text itself.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Aynen geçen uzun parçalar eğitim metniyle örtüşmeyi gösterir; bir eşleşme metnin nasıl üretildiğini tek başına söylemez. Örtüşme ve halüsinasyon ayrı sorulardır.",
            en: "Long pieces found word for word show overlap with the training text; a match alone does not say how the text was produced. Overlap and hallucination are separate questions.",
          },
        },
      ],
    },
    {
      id: "gpq-layers",
      title: { tr: "Katmanlar, logit lens ve sohbet ince ayarı (SFT)", en: "Layers, logit lens & chat fine-tuning (SFT)" },
      intro: {
        tr: "Ara blokların tahminleri (logit lens), dikkat havuzu, tümevarım kafaları ve SFT kayıp maskelemesi.",
        en: "Intermediate block predictions (logit lens), attention sinks, induction heads and SFT loss masking.",
      },
      read: { tab: "theory", section: "gp-lifecycle" },
      questions: [
        ...chatQuestions,
        {
          id: "g-lens",
          kind: "choice",
          q: {
            tr: "Logit lens'te token vektörlerinden ve 1. bloktan sonra tahmin hemen hep token'ın kendisi. Neden?",
            en: "In the logit lens, after the token vectors and after block 1 the guess is nearly always the token itself. Why?",
          },
          options: [
            {
              text: {
                tr: "Giriş vektörü akışta kalır ve çıkışta da kullanılır",
                en: "The input vector stays in the stream and is reused at output",
              },
            },
            {
              text: { tr: "İlk bloklar eğitim sırasında güncellenmez", en: "The early blocks receive no updates during training" },
              why: { tr: "Bütün bloklar birlikte eğitildi.", en: "All blocks were trained together." },
            },
            {
              text: {
                tr: "İlk blokların nedensel maskesi daha az konumu açar",
                en: "The causal mask in early blocks allows fewer positions",
              },
              why: { tr: "Maske her blokta aynı.", en: "The mask is the same in every block." },
            },
            {
              text: { tr: "İlk bloklar dikkat katmanını devre dışı bırakır", en: "The early blocks bypass their attention layers" },
              why: {
                tr: "Her blokta dikkat var; ilk bloğun bir kafası önceki token'a bakıyor.",
                en: "Every block has attention; a head of the first block looks at the token before.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Token vektörü girişte √128 ile büyütüldü; artık akış onu bloklar boyunca taşır ve bloklar ona ekler. Bağlı çıkış akışı aynı token vektörleriyle okuyunca ilk aşamalarda en yakın token, token'ın kendisi. Tahmin 2.–4. bloklarda oluşur.",
            en: "The token vector was scaled up by √128 at the input; the residual stream carries it through the blocks and the blocks add to it. When the tied output reads the stream with the same token vectors, at the first stages the nearest token is the token itself. The guess forms in blocks 2 to 4.",
          },
        },
        {
          id: "g-sink",
          kind: "choice",
          q: {
            tr: "128 token'lık pencerelerde bir kafa belge başındaki [DOC]'a ortalama %5 ağırlık veriyor. Bu bir “dikkat havuzu” mu?",
            en: "In windows of 128 tokens a head gives the [DOC] at the document's start 5% of its weight on average. Is this an “attention sink”?",
          },
          options: [
            {
              text: { tr: "Evet, %5 kendi başına büyük bir paydır", en: "Yes, 5% is a large share in its own right" },
              why: {
                tr: "Neye göre büyük? Ağırlığını eşit dağıtan bir kafa da [DOC]'a ortalama %3,5 verir.",
                en: "Large compared to what? A head spreading its weight evenly gives [DOC] 3.5% on average too.",
              },
            },
            {
              text: { tr: "Evet, her konum [DOC] token’ını görebilir", en: "Yes, every position can see the [DOC] token" },
              why: {
                tr: "Doğru, ama bu tek başına havuz demek değil; ağırlığın büyüklüğüne bakmak gerekir.",
                en: "True, but that alone does not make a sink; the size of the weight has to be looked at.",
              },
            },
            {
              text: { tr: "%3,5’lik eşit dağılım tabanına göre kanıt zayıf", en: "Weak evidence relative to the 3.5% uniform baseline" },
            },
            {
              text: { tr: "Bu oran bir dikkat kafası için ölçülemez", en: "This proportion cannot be measured for an attention head" },
              why: { tr: "Katmanlar sekmesi her kafanın ortalamasını ölçer.", en: "The Layers tab measures every head's averages." },
            },
          ],
          answer: 2,
          explain: {
            tr: "Bir sayıyı bir ölçüyle kıyaslayın: i. token önceki i + 1 token'a eşit dağıtsa [DOC]'a 1/(i + 1) verir; 128 token'da ortalaması %3,5. Büyük modellerde gerçek havuzlar var; bu küçük modelde yok.",
            en: "Compare a number with a baseline: if token i spread its weight evenly over the i + 1 tokens so far, [DOC] would get 1/(i + 1); over 128 tokens the mean is 3.5%. Large models have real sinks; this small model does not.",
          },
        },
        {
          id: "g-induction",
          kind: "choice",
          q: {
            tr: "Dersin iki aşamalı tümevarım kafasında önceki bir geçişin devamını kopyalamak için neden iki katman kullanılır?",
            en: "Why does the two-stage induction circuit in this lesson use two layers to copy what followed an earlier occurrence?",
          },
          options: [
            {
              text: {
                tr: "Tek katmanın parametre sayısı kopyalamaya yetmez",
                en: "A single layer has too few parameters to perform the copy",
              },
              why: {
                tr: "Oyuncakta tek katmana kafa eklemek de yetmiyor: sorun sayı değil, sıra.",
                en: "In the toy, adding heads to one layer does not help either: the problem is order, not size.",
              },
            },
            {
              text: {
                tr: "Önceki token bilgisini yazıp sonra eşleşmeyi bulmak için",
                en: "To store the preceding token before finding the match",
              },
            },
            {
              text: { tr: "Konum bilgisi yalnızca ikinci katmanda eklenir", en: "Position information is added only in the second layer" },
              why: { tr: "Konumlar girişte eklenir.", en: "The positions are added at the input." },
            },
            {
              text: { tr: "İlk katmanın maskesi geçmişten kopyalamayı önler", en: "The first layer’s mask prevents copying from the past" },
              why: {
                tr: "Maske her katmanda aynı; önceki geçiş zaten geçmişte, görülebilir.",
                en: "The mask is the same in every layer; the earlier occurrence is in the past, so it can be seen.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Birinci katmanın bir kafası her konuma “benden önce ne vardı” bilgisini yazar. İkinci katmanın kafası şimdiki token'ı, önceki token'ı ona eşit olan konumda arar ve oradaki token'ı alır.",
            en: "A head of the first layer writes into every place “what came before me”. A head of the second layer looks for the place whose token before equals the current token, and takes the token there.",
          },
        },
      ],
    },
    {
      id: "gpq-modern",
      title: { tr: "Ölçekleme yasaları, bağlam içi öğrenme ve modern GPT", en: "Scaling laws, in-context learning & modern GPT" },
      intro: {
        tr: "Chinchilla hesap-optimal veri dengesi, GQA KV-Cache tasarrufu ve few-shot bağlam içi öğrenme.",
        en: "Chinchilla compute-optimal scaling, GQA KV-Cache savings and few-shot in-context learning.",
      },
      read: { tab: "theory", section: "gp-modern" },
      questions: [
        {
          id: "gp-chinchilla",
          kind: "number",
          q: {
            tr: "Chinchilla hesap-optimal kuralına (D ≈ 20N) göre N = 7 milyar parametreli bir GPT modeli kabaca kaç milyar token ile eğitilmelidir?",
            en: "Under the Chinchilla compute-optimal rule (D ≈ 20N), roughly how many billion tokens should train an N = 7 billion parameter GPT?",
          },
          label: { tr: "Token (milyar) =", en: "Tokens (billions) =" },
          answer: 140,
          hint: { tr: "D ≈ 20 × N = 20 × 7 milyar.", en: "D ≈ 20 × N = 20 × 7 billion." },
          mistakes: [
            {
              value: 42,
              why: {
                tr: "6 × 7 = 42, 6ND formülündeki 6 katsayısından geliyor; Chinchilla veri oranı D ≈ 20N → 20 × 7 = 140 milyar token.",
                en: "6 × 7 = 42 uses the 6 from C ≈ 6ND; the Chinchilla token ratio is D ≈ 20N → 20 × 7 = 140 billion tokens.",
              },
            },
            {
              value: 70,
              why: {
                tr: "10N yerine 20N kullanılır: 20 × 7 = 140 milyar token.",
                en: "The ratio is 20N rather than 10N: 20 × 7 = 140 billion tokens.",
              },
            },
          ],
          compute: () => 20 * 7,
          explain: {
            tr: "Chinchilla (Hoffmann ve ark., 2022) sabit eğitim FLOP bütçesinde en iyi kayıp için yaklaşık D ≈ 20N önerir: 7B parametre için 140B token (toplam ≈ 6 × 7×10⁹ × 140×10⁹ ≈ 5,9×10²¹ FLOP).",
            en: "Chinchilla (Hoffmann et al., 2022) finds minimum loss for a fixed FLOP budget near D ≈ 20N: 140B tokens for a 7B model (~5.9×10²¹ FLOPs).",
          },
        },
        {
          id: "gp-gqa-icl",
          kind: "choice",
          q: {
            tr: "Modern GPT'lerde (Llama, Gemma, Qwen) GQA (Grouped-Query Attention) tam olarak hangi darboğazı hafifletir?",
            en: "In modern GPTs (Llama, Gemma, Qwen), which exact bottleneck does GQA (Grouped-Query Attention) relieve?",
          },
          options: [
            {
              text: { tr: "Eğitim verisindeki token sayısını yarıya indirir", en: "It cuts the required training dataset size in half" },
              why: {
                tr: "GQA veri gereksinimini değil dikkat kafalarının anahtar/değer (K, V) paylaşımını değiştirir.",
                en: "GQA changes key/value sharing across heads, not training data volume.",
              },
            },
            {
              text: {
                tr: "Birden fazla sorgu kafasının aynı K ve V önbelleğini paylaşmasıyla uzun bağlamda KV-Cache VRAM tüketimini 4–8× azaltır",
                en: "Sharing K and V across groups of query heads cuts long-context KV-Cache VRAM by 4–8×",
              },
            },
            {
              text: { tr: "Nedensel maskeye olan ihtiyacı ortadan kaldırır", en: "It eliminates the need for a causal mask" },
              why: {
                tr: "Üretici GPT her zaman nedensel maske kullanır.",
                en: "Autoregressive GPT always keeps the causal mask.",
              },
            },
            {
              text: {
                tr: "Few-shot istemlerde model ağırlıklarını anlık günceller",
                en: "It updates weights on the fly during few-shot prompts",
              },
              why: {
                tr: "Bağlam içi öğrenmede (few-shot) hiçbir ağırlık güncellenmez; desen dikkatle bağlamdan okunur.",
                en: "In-context learning never updates weights; attention reads the pattern from the prompt.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Uzun bağlam çıkarımında ana dar boğaz her katmanda tüm geçmiş token'lar için saklanan K ve V önbelleğidir. GQA, H_q sorgu kafasını daha az sayıda H_kv anahtar/değer grubuna bağlayarak kaliteyi neredeyse korurken VRAM'i H_q/H_kv kat küçültür.",
            en: "During long-context decoding, the main bottleneck is the stored K and V cache across layers. GQA maps H_q query heads onto fewer H_kv key/value groups, shrinking VRAM by H_q/H_kv with almost no quality loss.",
          },
        },
      ],
    },
    ...(gptProvider
      ? [
          {
            id: "gpq-try",
            title: { tr: "Deneyler: 1,07M GPT ile canlı sınama", en: "Experiments: live probes on the 1.07M GPT" },
            intro: {
              tr: "Önce tahmin edin, sonra sayfanın 1,07M parametreli GPT modeli gerçekten hesaplasın.",
              en: "Guess first, then let the page's 1.07M-parameter GPT really compute.",
            },
            read: { tab: "generate" },
            questions: [
              {
                id: "x-greedy",
                kind: "model" as const,
                q: {
                  tr: "Sayfanın GPT'si “Betonarme kirişlerde” başlangıcından sonra sıcaklık 0'da ilk token olarak ne yazar?",
                  en: "After the beginning “Betonarme kirişlerde”, what does the page's GPT write as its first token at temperature 0?",
                },
                options: [
                  { tr: "·sehim", en: "·sehim" },
                  { tr: "·donatı", en: "·donatı" },
                  { tr: "·eğilme", en: "·eğilme" },
                  { tr: "·moment", en: "·moment" },
                ],
                answer: 2,
                run: async () => {
                  const gpt = await gptProvider();
                  const id = generate(gpt.w, gpt.tok.encode("Betonarme kirişlerde"), 1, GREEDY, 0)[0];
                  const k = ["▁sehim", "▁donatı", "▁eğilme", "▁moment"].indexOf(gpt.tok.vocab[id]);
                  return { answer: k < 0 ? 3 : k, values: [k] };
                },
                describe: ([k]: number[]) =>
                  k < 0
                    ? { tr: "Model bu dördünden başka bir token yazdı.", en: "The model wrote a token other than these four." }
                    : {
                        tr: `Model ilk olarak “${["·sehim", "·donatı", "·eğilme", "·moment"][k]}” yazdı.`,
                        en: `The model wrote “${["·sehim", "·donatı", "·eğilme", "·moment"][k]}” first.`,
                      },
                tryIt: { tab: "generate" },
                explain: {
                  tr: "“Betonarme kirişlerde eğilme kapasitesine ulaşır. Basit kirişlerde eğilme kapasitesine ulaşır…”: açgözlü seçim akıcı başlar ve kısa sürede tekrar eder.",
                  en: "“Betonarme kirişlerde eğilme kapasitesine ulaşır. Basit kirişlerde eğilme kapasitesine ulaşır…”: the greedy choice starts fluently and soon repeats itself.",
                },
              },
              {
                id: "x-loop",
                kind: "model" as const,
                q: {
                  tr: "Sıcaklık 0'da “Kanalda akım”dan sonra 30 token yazdırılıyor. Bunların kaçı birbirinden farklı?",
                  en: "At temperature 0, 30 tokens are written after “Kanalda akım”. How many of them differ from each other?",
                },
                options: [
                  { tr: "5'ten az", en: "Fewer than 5" },
                  { tr: "5–9", en: "5–9" },
                  { tr: "10–19", en: "10–19" },
                  { tr: "20 ya da fazla", en: "20 or more" },
                ],
                answer: 1,
                run: async () => {
                  const gpt = await gptProvider();
                  const n = new Set(generate(gpt.w, gpt.tok.encode("Kanalda akım"), 30, GREEDY, 0)).size;
                  return { answer: n < 5 ? 0 : n < 10 ? 1 : n < 20 ? 2 : 3, values: [n] };
                },
                describe: ([n]: number[]) => ({ tr: `30 token'da ${n} farklı token.`, en: `${n} different tokens among 30.` }),
                tryIt: { tab: "generate" },
                explain: {
                  tr: "“, akımın akımın akımın akımın ne kadar kadar kadar kadar büyükse akım akım akımda…”: sekiz farklı token, sürekli dönüyor. Aynı başlangıç sıcaklık 0,8 ve top-k 40'la çok daha çeşitli bir metin yazar.",
                  en: "“, akımın akımın akımın akımın ne kadar kadar kadar kadar büyükse akım akım akımda…”: eight different tokens, going round and round. The same beginning at temperature 0.8 and top-k 40 writes a much more varied text.",
                },
              },
              {
                id: "x-fck",
                kind: "model" as const,
                q: {
                  tr: "“C30 betonda fck =” başlangıcından 20 tohumla (0–19; sıcaklık 0,8, top-k 40) yazdırılıyor. Yazılan ilk sayı kaç kez 30?",
                  en: "After “C30 betonda fck =” the model writes with 20 seeds (0–19; temperature 0.8, top-k 40). How often is the first number written 30?",
                },
                options: [
                  { tr: "Hiç", en: "Never" },
                  { tr: "1–3 kez", en: "1–3 times" },
                  { tr: "4–10 kez", en: "4–10 times" },
                  { tr: "10 kezden fazla", en: "More than 10 times" },
                ],
                answer: 0,
                run: async () => {
                  const gpt = await gptProvider();
                  const prompt = gpt.tok.encode("C30 betonda fck =");
                  const firsts = (await runSliced(
                    (function* (): Generator<number, (number | null)[]> {
                      const out: (number | null)[] = [];
                      for (let seed = 0; seed < 20; seed++) {
                        out.push(firstWrittenNumber(gpt.tok.decode(generate(gpt.w, prompt, 12, SAMPLING, seed))).value);
                        yield seed;
                      }
                      return out;
                    })(),
                  ))!;
                  const hits = firsts.filter((x) => x === 30).length;
                  const distinct = new Set(firsts.filter((x) => x !== null)).size;
                  return { answer: hits === 0 ? 0 : hits <= 3 ? 1 : hits <= 10 ? 2 : 3, values: [hits, distinct] };
                },
                describe: ([hits, distinct]: number[]) => ({
                  tr: `${hits ? `20 örneğin ${hits} tanesinde ilk sayı 30` : "Hiçbir örnekte ilk sayı 30 değil"}; yazılan ilk sayıların ${distinct} tanesi farklı.`,
                  en: `${hits ? `The first number is 30 in ${hits} of the 20 samples` : "In no sample is the first number 30"}; ${distinct} of the first numbers written are different.`,
                }),
                tryIt: { tab: "generate" },
                explain: {
                  tr: "Bu deneyde okunabilen ilk sayıların hiçbiri 30 çıkmadı. Çıktının beklenen biçime benzemesi, sayının belgeyle doğrulandığını göstermez.",
                  en: "None of the readable first numbers was 30 in this run. Matching the expected form does not establish that a document supports the number.",
                },
              },
              {
                id: "x-lens",
                kind: "model" as const,
                q: {
                  tr: "“Betonarme bir kirişte çekme kuvvetini donatı taşır.” cümlesinde “·kuvvet”ten sonraki doğru token “ini”. Logit lens'te ilk kez hangi bloktan sonra çıkıyor?",
                  en: "In “Betonarme bir kirişte çekme kuvvetini donatı taşır.” the right token after “·kuvvet” is “ini”. After which block does the logit lens first show it?",
                },
                options: [
                  { tr: "1. blok", en: "Block 1" },
                  { tr: "2. blok", en: "Block 2" },
                  { tr: "3. blok", en: "Block 3" },
                  { tr: "4. blok", en: "Block 4" },
                ],
                answer: 2,
                run: async () => {
                  const gpt = await gptProvider();
                  const ids = [0, ...gpt.tok.encode("Betonarme bir kirişte çekme kuvvetini donatı taşır.")];
                  const rows = lens(gpt.w, trace(gpt.w, ids));
                  const at = ids.findIndex((id) => gpt.tok.vocab[id] === "▁kuvvet");
                  const right = ids[at + 1];
                  const block = rows[at].guesses.findIndex((g, k) => k > 0 && g.id === right);
                  return { answer: Math.max(0, block - 1), values: [block] };
                },
                describe: ([block]: number[]) => ({
                  tr: `“ini” ilk kez ${block}. bloktan sonra.`,
                  en: `“ini” first after block ${block}.`,
                }),
                tryIt: { tab: "layers" },
                explain: {
                  tr: "Token vektörlerinden, 1. ve 2. bloktan sonra akış hâlâ “·kuvvet” diyor; 3. ve 4. blok “ini”. Tahmin son bloklarda oluşuyor.",
                  en: "After the token vectors, block 1 and block 2 the stream still says “·kuvvet”; blocks 3 and 4 say “ini”. The guess forms in the last blocks.",
                },
              },
              {
                id: "x-copy",
                kind: "model" as const,
                q: {
                  tr: "Rastgele 50 token'lık bir dizi iki kez arka arkaya yazılıyor (32 dizi). GPT'nin ikinci kopyadaki kaybı ne olur?",
                  en: "A run of 50 random tokens is written twice in a row (32 runs). What happens to the GPT's loss on the second copy?",
                },
                options: [
                  { tr: "Sıfıra yakın: model kopyalar", en: "Close to zero: the model copies" },
                  { tr: "İlkinin yarısı kadar", en: "About half of the first" },
                  { tr: "İlkiyle hemen aynı: model kopyalamaz", en: "Almost the same as the first: the model does not copy" },
                  { tr: "İki katına çıkar", en: "It doubles" },
                ],
                answer: 2,
                run: async () => {
                  const gpt = await gptProvider();
                  const { first, second } = (await runSliced(copyTestSteps(gpt.w)))!;
                  const ratio = second / first;
                  return {
                    answer: ratio < 0.2 ? 0 : ratio < 0.75 ? 1 : ratio < 1.5 ? 2 : 3,
                    values: [Math.round(first * 100), Math.round(second * 100)],
                  };
                },
                describe: ([first, second]: number[]) => ({
                  tr: `İlk kopya ${num(first / 100, 2, "tr")} nat, ikinci ${num(second / 100, 2, "tr")} nat.`,
                  en: `The first copy ${num(first / 100, 2, "en")} nats, the second ${num(second / 100, 2, "en")} nats.`,
                }),
                tryIt: { tab: "train" },
                explain: {
                  tr: "13,67 ve 13,73 nat: bu rastgele dizilerde tekrarlanan bölümün tahmini kolaylaşmadı. Eğitim sekmesindeki 2 katmanlı oyuncak aynı görevi ayrıca sınar.",
                  en: "13.67 and 13.73 nats: the repeats in these random sequences were no easier to predict. The 2-layer toy in Training tests the same task explicitly.",
                },
              },
            ],
          },
        ]
      : []),
  ];
}
