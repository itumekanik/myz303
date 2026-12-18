/**
 * Chapter 9, Practice tab: bilingual questions across architecture surgery, causal teacher forcing,
 * live training dynamics (running real mini-GPT experiments via kind: "predict"), and scaling/KV-cache.
 */
import type { PracticeSection } from "../../shared/practice.ts";
import { GptStudio, gptFormulaParams } from "./studio-engine.ts";

const R = String.raw;
const num = (v: number, d: number, lang: "tr" | "en"): string => (lang === "tr" ? v.toFixed(d).replace(".", ",") : v.toFixed(d));

export function buildGptPractice(): PracticeSection[] {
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
              text: { tr: "Tüm dikkat başlıkları aynı Q matrisini kullanır", en: "All attention heads share one Q matrix" },
              why: { tr: "Her başlık kendi ayrı Q, K, V dilimine sahiptir.", en: "Each head has its own distinct Q, K, V slice." },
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
            tr: "9 ardışık tokendan oluşan bir eğitim örneği [x₀, …, x₈] bir adım kaydırılarak girdi ve hedefe ayrılıyor. Bu tek örnekten kaç sonraki-token hedefi çıkar?",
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
            tr: R`\(100\times 16 + 16\times 16 + 2(12\cdot 256 + 13\cdot 16) + 32 = 1600 + 256 + 6560 + 32 = 8448.\)`,
            en: R`\(100\times 16 + 16\times 16 + 2(12\cdot 256 + 13\cdot 16) + 32 = 1600 + 256 + 6560 + 32 = 8448.\)`,
          },
        },
      ],
    },
  ];
}
