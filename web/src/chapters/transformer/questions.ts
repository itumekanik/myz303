/**
 * Chapter 8, Practice tab: questions in the order of the Theory sections, then experiments with the page's GPT and
 * ViT. tests/unit/practice.test.ts runs every `compute` and `run` (the experiments on the same data the page loads)
 * and fails if a stated answer is not what the engine and the models give.
 */
import type { Gpt } from "../../engines/transformer/data.ts";
import { trace } from "../../engines/transformer/gpt.ts";
import { runSliced } from "../../engines/run.ts";
import { copyTestSteps, lens, surprise } from "../../engines/transformer/read.ts";
import { generate } from "../../engines/transformer/sample.ts";
import { vitForward, type VitWeights } from "../../engines/transformer/vit.ts";
import type { PracticeSection } from "../../shared/practice.ts";
import { firstWrittenNumber } from "./facts.ts";
import { chatQuestions } from "./chat-questions.ts";

/** What the experiments need, loaded when the first one runs: the GPT, the ViT and MNIST's test digits. */
export interface TfLab {
  gpt: Gpt;
  vit: VitWeights;
  /** 10,000 test digits, 784 bytes each, and their labels */
  pixels: Uint8Array;
  labels: Uint8Array;
}

const R = String.raw;

/** A number with a decimal comma (tr) or point (en); no DOM here: the unit tests build these questions. */
const num = (v: number, d: number, lang: "tr" | "en"): string => (lang === "tr" ? v.toFixed(d).replace(".", ",") : v.toFixed(d));

const GREEDY = { temperature: 0, topK: 0, topP: 1 };
const SAMPLING = { temperature: 0.8, topK: 40, topP: 1 };

/** The parameters of one pre-norm block: two normalisations, Q K V, the output of attention, the feed-forward net. */
const blockParams = (d: number, f: number): number => 2 * (2 * d) + (d * 3 * d + 3 * d) + (d * d + d) + (d * f + f) + (f * d + d);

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

export function buildPractice(lab: () => Promise<TfLab>): PracticeSection[] {
  return [
    {
      id: "gx-block",
      title: { tr: "Bir katmandan bir bloğa", en: "From a layer to a block" },
      intro: {
        tr: "Bir blok: dikkat ve ileri beslemeli ağ, ikisi de akışa ekler; önlerinde katman normalizasyonu.",
        en: "A block: attention and a feed-forward network, both adding to the stream; layer normalisation in front of each.",
      },
      read: { tab: "theory", section: "gt-block" },
      questions: [
        {
          id: "g-ffn",
          kind: "choice",
          q: {
            tr: "Bir Transformer bloğundaki ileri beslemeli ağ ne yapar?",
            en: "What does the feed-forward network in a Transformer block do?",
          },
          options: [
            {
              text: { tr: "Token’lar arasında bilgi aktarır", en: "It passes information between tokens" },
              why: {
                tr: "O dikkatin işi. İleri beslemeli ağ her token'ın vektöründe ayrı ayrı, aynı ağırlıklarla çalışır.",
                en: "That is attention's job. The feed-forward network works on every token's vector alone, with the same weights.",
              },
            },
            {
              text: { tr: "Her token vektörünü ayrı işler", en: "It processes each token vector separately" },
            },
            {
              text: { tr: "Sonraki token için olasılıkları hesaplar", en: "It computes probabilities for the next token" },
              why: {
                tr: "Olasılıkları en sonda çıkış katmanı verir: akış token vektörleriyle çarpılır, softmax.",
                en: "The probabilities come at the very end from the output layer: the stream times the token vectors, then softmax.",
              },
            },
            {
              text: { tr: "Token vektörüne konum bilgisi ekler", en: "It adds position information to each vector" },
              why: {
                tr: "Konum kodları girişte, token vektörlerine bir kez eklenir.",
                en: "The position codes are added once at the input, to the token vectors.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "128 sayı → 512 nöron (GELU) → 128 sayı, her token'da ayrı: 2. bölümün MLP'si. Dikkat token'lar arasında bilgi taşır, ileri beslemeli ağ her token'ın topladığını işler.",
            en: "128 numbers → 512 neurons (GELU) → 128 numbers, on every token alone: chapter 2's MLP. Attention carries information between tokens, the feed-forward network works on what each token gathered.",
          },
        },
        {
          id: "g-params",
          kind: "number",
          q: {
            tr: R`Bir blokta kaç parametre var? Boyut \(d = 128\), ileri beslemeli ağ 512 nöron. Dikkatin Q, K, V matrisi (\(d \to 3d\)) ve çıkış matrisi (\(d \to d\)), ağın iki katmanı; hepsinin sapması var. İki normalizasyonun her birinde \(2d\) sayı (kazanç ve kayma).`,
            en: R`How many parameters does a block have? Dimension \(d = 128\), a feed-forward network of 512 neurons. Attention's Q, K, V matrix (\(d \to 3d\)) and output matrix (\(d \to d\)), the network's two layers; all with biases. Each of the two normalisations has \(2d\) numbers (gain and shift).`,
          },
          label: { tr: R`parametre \(=\)`, en: R`parameters \(=\)` },
          answer: 198272,
          tolerance: 0.5,
          decimals: 0,
          compute: () => blockParams(128, 512),
          hint: {
            tr: R`Matrisler \(d \cdot 3d + d \cdot d + d \cdot 512 + 512 \cdot d\); sapmalar ve normalizasyonlar ayrıca.`,
            en: R`The matrices \(d \cdot 3d + d \cdot d + d \cdot 512 + 512 \cdot d\); the biases and normalisations come on top.`,
          },
          mistakes: [
            {
              value: 196608,
              why: {
                tr: "Yalnızca matrisler: sapmaları (3d + d + 512 + d) ve normalizasyonların 4d sayısını ekleyin.",
                en: "Only the matrices: add the biases (3d + d + 512 + d) and the normalisations' 4d numbers.",
              },
            },
            {
              value: 197760,
              why: {
                tr: "Sapmalar tamam; iki normalizasyonun kazanç ve kaymasını (4 × 128 = 512) unuttunuz.",
                en: "The biases are right; you forgot the two normalisations' gains and shifts (4 × 128 = 512).",
              },
            },
          ],
          explain: {
            tr: R`\(512 + 49.536 + 16.512 + 66.048 + 65.664 = 198.272\). Dört blok 793.088; token vektörleri (2.171 × 128 = 277.888) ve son normalizasyonla (256) model 1.071.232 parametre. Matrislerin 2/3'ü ileri beslemeli ağda.`,
            en: R`\(512 + 49{,}536 + 16{,}512 + 66{,}048 + 65{,}664 = 198{,}272\). Four blocks make 793,088; with the token vectors (2,171 × 128 = 277,888) and the last normalisation (256) the model has 1,071,232 parameters. Two thirds of the matrices are in the feed-forward network.`,
          },
        },
        {
          id: "g-resid",
          kind: "choice",
          q: {
            tr: "Artık bağlantısız dört bloklu model yalnızca token sıklığını öğrenebildi (3,08 bit/karakter, bölümün modeli 1,72). Neden?",
            en: "Without residual connections the four-block model learned only how frequent the tokens are (3.08 bits per character; the chapter's model 1.72). Why?",
          },
          options: [
            {
              text: {
                tr: "Artık bağlantılarla birlikte eğitilebilir parametreler azaldı",
                en: "Removing the residual paths reduced the trainable parameter count",
              },
              why: {
                tr: "Artık bağlantı parametre eklemez: sayı aynı.",
                en: "A residual connection adds no parameters: the count is the same.",
              },
            },
            {
              text: { tr: "Katman normalizasyonu da bloklardan çıkarıldı", en: "Layer normalization was removed from the blocks as well" },
              why: {
                tr: "Normalizasyon yerinde. Normalizasyonsuz model ise 1,70 bitle gayet iyi öğrendi.",
                en: "The normalisation was there. And the model without normalisation learned well, 1.70 bits.",
              },
            },
            {
              text: {
                tr: "Sinyalin ve gradyanın doğrudan geçiş yolu kayboldu",
                en: "The signal and gradient lost their direct path through the blocks",
              },
            },
            {
              text: { tr: "Bloklar arasındaki dikkat hesabı devre dışı kaldı", en: "The attention mechanism in the blocks was disabled" },
              why: {
                tr: "Dikkat yerinde; dikkatsiz model bile 2,04 bit alıyor.",
                en: "Attention was there; even the model without attention gets 2.04 bits.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "Artık bağlantıyla alt katman vektöre ekler: girdi kaybolmaz ve türev toplamadan doğrudan geri akar. Onsuz başta rastgele olan dört dönüşüm üst üste biner. 2017 düzeni (normalizasyon sonra) de aynı adım boyuyla öğrenemedi (2,99); yavaş bir ayarla öğrendi (1,75).",
            en: "With a residual connection a sub-layer adds to the vector: the input is not lost and the gradient flows straight back through the sum. Without it four transformations, random at first, pile up. The 2017 layout (normalisation after) did not learn at the same step size either (2.99); with a slow schedule it did (1.75).",
          },
        },
      ],
    },
    {
      id: "gx-next",
      title: { tr: "Bir sonraki token", en: "The next token" },
      intro: {
        tr: "Nedensel maske her token'ı yalnızca öncekilere baktırır; bir pencerenin her konumu bir eğitim örneğidir.",
        en: "The causal mask lets every token look only at the ones before it; every place of a window is a training example.",
      },
      read: { tab: "theory", section: "gt-next" },
      questions: [
        {
          id: "g-mask",
          kind: "choice",
          q: {
            tr: "Nedensel maskeyle 5. konumdaki token (1'den sayarak) hangi konumlara bakabilir?",
            en: "With the causal mask, which places can the token in place 5 (counting from 1) look at?",
          },
          options: [
            {
              text: { tr: "1–4", en: "1–4" },
              why: { tr: "Token kendisine de bakar: köşegen maskelenmez.", en: "A token looks at itself too: the diagonal is not masked." },
            },
            {
              text: { tr: "Hepsine", en: "All of them" },
              why: {
                tr: "Bu kodlayıcı (BERT, ViT). GPT geleceği görseydi tahmin edeceği token'ı oradan kopyalardı.",
                en: "That is an encoder (BERT, ViT). If a GPT saw the future it would copy the token it should predict from there.",
              },
            },
            {
              text: { tr: "Yalnızca 4.", en: "Only place 4" },
              why: {
                tr: "Dikkat bütün öncekilere bakabilir. Yalnızca bir öncekine baksaydı model, kendisiyle birlikte iki token bilirdi: en çok bir üçlü sayım modelinin bildiği kadar.",
                en: "Attention can look at all earlier places. If it looked only at the one before, the model would know two tokens with itself: at most what a trigram counting model knows.",
              },
            },
            { text: { tr: "1–5", en: "1–5" } },
          ],
          answer: 3,
          explain: {
            tr: R`\(j \le i\) olan her yer: \(M_{ij} = 0\); \(j > i\) için \(-\infty\), softmax'tan sonra ağırlık 0. Dikkat haritaları bu yüzden üçgen (Katmanlar sekmesi).`,
            en: R`Every place with \(j \le i\): \(M_{ij} = 0\); for \(j > i\) it is \(-\infty\), weight 0 after softmax. This is why the attention maps are triangles (Layers tab).`,
          },
        },
        {
          id: "g-examples",
          kind: "number",
          q: {
            tr: "Bir eğitim adımı 32 pencere, her biri 128 token. Bir ileri geçişte kaç tahminin kaybı hesaplanır?",
            en: "A training step is 32 windows of 128 tokens each. How many predictions get a loss in one forward pass?",
          },
          label: { tr: R`tahmin \(=\)`, en: R`predictions \(=\)` },
          answer: 4096,
          tolerance: 0.5,
          decimals: 0,
          compute: () => 32 * 128,
          hint: { tr: "Her konum kendi sonraki token'ını tahmin eder.", en: "Every place predicts its own next token." },
          mistakes: [
            {
              value: 32,
              why: {
                tr: "Bir pencere tek örnek değil: maske sayesinde her konumu ayrı bir örnek.",
                en: "A window is not one example: thanks to the mask every place of it is one.",
              },
            },
            {
              value: 128,
              why: { tr: "Bu bir pencere; adımda 32 pencere var.", en: "That is one window; a step has 32." },
            },
          ],
          explain: {
            tr: "32 × 128 = 4.096 tahmin, hepsi bir ileri ve bir geri geçişte. 4.000 adımda 16,4 milyon tahmin: eğitim metninin 38 katı. RNN bir diziyi adım adım okumak zorundaydı; Transformer bütün konumları aynı anda eğitir.",
            en: "32 × 128 = 4,096 predictions, all in one forward and one backward pass. 4,000 steps make 16.4 million: 38 times the training text. An RNN had to read a sequence step by step; a Transformer trains all places at once.",
          },
        },
        {
          id: "g-teacher",
          kind: "choice",
          q: {
            tr: "Eğitimde model bir sonraki token'ı tahmin ederken girdisinde ne görür?",
            en: "In training, what does the model see in its input while it predicts the next token?",
          },
          options: [
            {
              text: { tr: "Kendi önceki tahminlerini", en: "Its own earlier guesses" },
              why: {
                tr: "Yazarken öyle. Eğitimde metnin doğru token'ları verilir: bütün konumlar böylece aynı anda eğitilir.",
                en: "That is so when writing. In training the text's right tokens are given: that is how all places train at once.",
              },
            },
            { text: { tr: "Metnin doğru token'larını", en: "The text's right tokens" } },
            {
              text: { tr: "Yalnızca bir önceki token'ı", en: "Only the token before" },
              why: { tr: "Pencerenin bütün öncekilerini görür (en çok 128).", en: "It sees all earlier tokens of the window (up to 128)." },
            },
            {
              text: { tr: "Bütün belgeyi", en: "The whole document" },
              why: {
                tr: "Sonrakileri maske gizler; pencere de 128 token.",
                en: "The mask hides the later ones; the window is 128 tokens, too.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Eğitimde girdi metnin kendisi, hedef bir token sonrası. Yazarken her yazılan token bir sonraki adımın girdisi olur: bir hata sonraki adımlara taşınır.",
            en: "In training the input is the text itself, the target one token later. When writing, every written token becomes the next step's input: a mistake is carried on to the next steps.",
          },
        },
      ],
    },
    {
      id: "gx-measure",
      title: { tr: "Bir dil modelini ölçmek", en: "Measuring a language model" },
      intro: {
        tr: "Kayıp, doğru token'ın olasılığının eksi logaritması; şaşkınlık onun üstel karşılığı; karakter başına bit token'ları farklı modelleri karşılaştırır.",
        en: "The loss is minus the log of the right token's probability; perplexity is its exponential; bits per character compare models with different tokens.",
      },
      read: { tab: "theory", section: "gt-measure" },
      questions: [
        {
          id: "g-ppl",
          kind: "number",
          q: {
            tr: "Test belgelerinde ortalama kayıp 3,765 nat/token. Şaşkınlık kaçtır? (1 ondalık)",
            en: "The mean loss on the test documents is 3.765 nats per token. What is the perplexity? (1 decimal)",
          },
          label: { tr: R`şaşkınlık \(=\)`, en: R`perplexity \(=\)` },
          answer: 43.2,
          tolerance: 0.06,
          decimals: 1,
          compute: () => Math.exp(3.765),
          hint: { tr: R`Nattan: \(e^{\text{kayıp}}\).`, en: R`From nats: \(e^{\text{loss}}\).` },
          mistakes: [
            {
              value: 13.6,
              why: {
                tr: R`\(2^{3{,}765}\): kayıp nat cinsinden (doğal logaritma), taban \(e\).`,
                en: R`\(2^{3.765}\): the loss is in nats (natural log), the base is \(e\).`,
              },
            },
          ],
          explain: {
            tr: R`\(e^{3{,}765} \approx 43{,}2\): model her adımda sanki 43 eşit olasılıklı token arasında kararsız. 2.171 token'lık sözlükte eşit tahminin şaşkınlığı 2.171 olurdu.`,
            en: R`\(e^{3.765} \approx 43.2\): at every step the model is as unsure as if it chose among 43 equally likely tokens. An equal guess over the 2,171 tokens of the vocabulary would have a perplexity of 2,171.`,
          },
        },
        {
          id: "g-bpc",
          kind: "number",
          q: {
            tr: "Bir ölçümde 407.887 karakterlik akışın 129.381 hedef token'ı puanlandı. Ortalama kayıp 3,765 nat/token ise karakter başına kaç bit? (3 ondalık)",
            en: "Suppose 129,381 target tokens were scored on a 407,887-character stream. At an average loss of 3.765 nats per token, how many bits per character? (3 decimals)",
          },
          label: { tr: R`bit/karakter \(=\)`, en: R`bits per character \(=\)` },
          answer: 1.723,
          tolerance: 0.0006,
          decimals: 3,
          compute: () => (3.765 * 129381) / 407887 / Math.LN2,
          hint: {
            tr: R`Toplam nat \(=\) kayıp × token; karakterlere bölün; natı bite çevirmek için \(\ln 2\)'ye bölün.`,
            en: R`Total nats \(=\) loss × tokens; divide by the characters; to turn nats into bits divide by \(\ln 2\).`,
          },
          mistakes: [
            {
              value: 1.194,
              why: {
                tr: R`Bu nat/karakter: \(\ln 2\)'ye bölmeyi unuttunuz.`,
                en: R`That is nats per character: you forgot to divide by \(\ln 2\).`,
              },
            },
            {
              value: 5.432,
              why: {
                tr: "Bu token başına bit: karakter başına için token/karakter oranıyla çarpın.",
                en: "That is bits per token: for bits per character multiply by the tokens-to-characters ratio.",
              },
            },
          ],
          explain: {
            tr: "3,765 × 129.381 / 407.887 / ln 2 ≈ 1,723. Toplam kayıp için dizinin tamamını saymak yerine puanlanan hedeflerin sayısını kullanın.",
            en: "3.765 × 129,381 / 407,887 / ln 2 ≈ 1.723. To get total loss, multiply by the number of scored targets.",
          },
        },
        {
          id: "g-bigram",
          kind: "choice",
          q: {
            tr: "Dikkatsiz GPT (her token yalnızca kendini görür) 2,04 bit/karakter alıyor. Hangi sayım modeline en yakın?",
            en: "The GPT without attention (every token sees only itself) gets 2.04 bits per character. Which counting model is it closest to?",
          },
          options: [
            {
              text: { tr: "Tekli model (3,07)", en: "The unigram model (3.07)" },
              why: {
                tr: "Model şimdiki token'ı görüyor: sıklıktan fazlasını biliyor.",
                en: "The model sees the current token: it knows more than the frequencies.",
              },
            },
            {
              text: { tr: "Üçlü model (1,87)", en: "The trigram model (1.87)" },
              why: {
                tr: "İki token geriye bakamaz: dikkat yoksa başka token görmez.",
                en: "It cannot look two tokens back: without attention it sees no other token.",
              },
            },
            { text: { tr: "İkili model (2,05)", en: "The bigram model (2.05)" } },
            {
              text: { tr: "Bölümün GPT'si (1,72)", en: "The chapter's GPT (1.72)" },
              why: {
                tr: "O dikkatle 128 token'a bakıyor; dikkatsiz model yalnızca bir token'a.",
                en: "That one looks at 128 tokens with attention; the model without attention at one token.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "2,04, ikili modelin 2,05 sonucuna yakın. Dikkatsiz GPT komşuların içeriğini kullanamaz. Şimdiki token ve sinüs konum kodu tahmini etkileyebilir.",
            en: "2.04 is close to the bigram model's 2.05. The GPT without attention cannot read its neighbours. The current token and sine position code can affect its prediction.",
          },
        },
      ],
    },
    {
      id: "gx-tokens",
      title: { tr: "Token'lar", en: "Tokens" },
      intro: {
        tr: "6. bölümün BPE'si ham metinde: boşluk, rakam ve noktalama da token; önündeki tek boşluk kelimeye katılır (▁).",
        en: "Chapter 6's BPE on the raw text: spaces, digits and punctuation are tokens too; a single space in front joins the word (▁).",
      },
      read: { tab: "theory", section: "gt-tokens" },
      questions: [
        {
          id: "g-digits",
          kind: "number",
          q: {
            tr: "“2026” sayısı kaç token'dır?",
            en: "How many tokens is the number “2026”?",
          },
          label: { tr: R`token \(=\)`, en: R`tokens \(=\)` },
          answer: 4,
          tolerance: 0.5,
          decimals: 0,
          compute: () => "2026".length,
          hint: { tr: "Ön-token'lar rakamları nasıl keser?", en: "How do the pre-tokens cut digits?" },
          mistakes: [
            {
              value: 1,
              why: {
                tr: "Rakamlar birleşmez: ön-token'lar her rakamı ayrı tutar, BPE sınırı geçmez.",
                en: "Digits are never merged: the pre-tokens keep every digit apart, and BPE does not cross that border.",
              },
            },
            {
              value: 2,
              why: { tr: "“20” ve “26” diye bölünmez: her rakam ayrı.", en: "It is not cut into “20” and “26”: every digit is apart." },
            },
          ],
          explain: {
            tr: "2 | 0 | 2 | 6. Bu bölümün seçimi; LLaMA gibi modeller de rakamları tek tek keser, GPT-2 ise rakam dizilerini bir arada bırakıp birleştirir, GPT-4 en çok üçerli gruplar kullanır. Model sayıları rakam rakam yazar; “30” iki token'dır.",
            en: "2 | 0 | 2 | 6. This is the chapter's choice; models such as LLaMA split digits one by one too, while GPT-2 keeps runs of digits together and merges them, and GPT-4 uses groups of up to three. The model writes numbers digit by digit; “30” is two tokens.",
          },
        },
        {
          id: "g-space",
          kind: "choice",
          q: {
            tr: "“basit kiriş” ifadesinde ikinci kelime nasıl token'lara bölünür?",
            en: "In “basit kiriş”, how is the second word cut into tokens?",
          },
          options: [
            {
              text: { tr: "“▁” ve “kiriş”: boşluk ayrı bir token", en: "“▁” and “kiriş”: the space is a token of its own" },
              why: {
                tr: "Ön-token'larda tek boşluk sonraki parçaya katılır; boşluk ayrı token olmaz.",
                en: "In the pre-tokens a single space joins the next piece; the space is not a token of its own.",
              },
            },
            {
              text: { tr: "“kiriş</w>”", en: "“kiriş</w>”" },
              why: {
                tr: "Bu 6. bölümün yolu; burada sona değil başa işaret konur.",
                en: "That is chapter 6's way; here the start is marked, not the end.",
              },
            },
            {
              text: { tr: "k | i | r | i | ş", en: "k | i | r | i | ş" },
              why: {
                tr: "Sık geçen kelimeler birleşmiş token'lardır: “▁kiriş” sözlükte var.",
                en: "Frequent words are merged tokens: “▁kiriş” is in the vocabulary.",
              },
            },
            { text: { tr: "“▁kiriş”: boşlukla tek token", en: "“▁kiriş”: one token, space included" } },
          ],
          answer: 3,
          explain: {
            tr: "GPT-2'nin yolu: kelimenin önündeki boşluk ona yapışır. Bu yüzden cümle içindeki “▁kiriş” ile satır başındaki “kiriş” başka token'lardır; büyük harfli “Kiriş” de.",
            en: "GPT-2's way: the space in front of a word sticks to it. So “▁kiriş” inside a sentence and “kiriş” at the start of a line are different tokens; so is “Kiriş” with a capital.",
          },
        },
        {
          id: "g-chars",
          kind: "choice",
          q: {
            tr: "Birleştirme olmadan (karakter token'larıyla) aynı GPT ne yaptı?",
            en: "What did the same GPT do without merges (with character tokens)?",
          },
          options: [
            {
              text: {
                tr: "Bilinmeyen parça kalmayınca en iyi kayba ulaştı",
                en: "It achieved the best loss by eliminating unknown tokens",
              },
              why: {
                tr: "BPE'de de bilinmeyen kelime yok; karakter modeli 1,91 bitle geride.",
                en: "BPE has no unknown words either; the character model is behind at 1.91 bits.",
              },
            },
            {
              text: {
                tr: "Kelime başına 7,5 token ve 1,91 bit/karakter elde etti",
                en: "It used 7.5 tokens per word and reached 1.91 bits per character",
              },
            },
            {
              text: {
                tr: "Birleştirmeler kalkınca sözlüğü 4.171 token’a çıktı",
                en: "Its vocabulary expanded to 4,171 tokens without merges",
              },
              why: {
                tr: "Sözlük küçülür: 169 karakter ve iki özel token.",
                en: "The vocabulary shrinks: 169 characters and two special tokens.",
              },
            },
            {
              text: { tr: "Uzayan diziler yüzünden eğitim tamamlanamadı", en: "Longer sequences prevented training from finishing" },
              why: {
                tr: "Eğitildi (bağlam 256 karakter); yalnızca BPE'li modellerin hepsinden geride (1,91'e 1,72–1,75).",
                en: "It trained (a context of 256 characters); it is only behind all the BPE models (1.91 against 1.72–1.75).",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Karakterlerle 128 token'lık pencere 17 kelime eder; model her harfi ayrı tahmin eder. 2.000 birleştirme bu derlemde en iyisi (1,72); 4.000'de nadir parçalar az görülüyor (1,75).",
            en: "With characters a window of 128 tokens is 17 words; the model predicts every letter on its own. 2,000 merges are best on this corpus (1.72); with 4,000, rare pieces are seen too little (1.75).",
          },
        },
      ],
    },
    {
      id: "gx-write",
      title: { tr: "Metin üretmek", en: "Writing" },
      intro: {
        tr: "Model her adımda bütün sözlüğe bir olasılık verir; sıcaklık, top-k ve top-p bu dağılımdan nasıl seçileceğini belirler.",
        en: "At every step the model gives the whole vocabulary a probability; temperature, top-k and top-p decide how to choose from it.",
      },
      read: { tab: "theory", section: "gt-write" },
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
            tr: "“Kanalda akım” → “akımın akımın akımın akımın ne kadar kadar kadar kadar…”: “akımın”dan (·akım | ın) sonra en olası devam yine “akımın”; dört kez sonra döngü başka bir döngüye geçiyor. Örnekleme (sıcaklık 0,8, top-k 40) döngüyü kırar.",
            en: "“Kanalda akım” → “akımın akımın akımın akımın ne kadar kadar kadar kadar…”: after “akımın” (·akım | ın) the most likely continuation is “akımın” again; after four times the loop turns into another loop. Sampling (temperature 0.8, top-k 40) breaks the loop.",
          },
        },
      ],
    },
    {
      id: "gx-facts",
      title: { tr: "Akıcı ama doğru mu?", en: "Fluent, but right?" },
      intro: {
        tr: "Model biçimi öğrenir; az geçen bir olguyu öğrenmeyebilir ve akıcı ama yanlış yazar.",
        en: "The model learns the form; a fact that occurs rarely it may not learn, and it writes fluently but wrongly.",
      },
      read: { tab: "theory", section: "gt-facts" },
      questions: [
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
            tr: "Aynen geçen uzun parçalar eğitim metniyle örtüşmeyi gösterir; bir eşleşme metnin nasıl üretildiğini tek başına söylemez. Bu model çoğunlukla uzun parçaları aynen yazmıyor: gördüğü kısa parçaları yeni biçimde birleştiriyor. Örtüşme ve uydurma ayrı sorulardır: model kopyalamadan da yanlış yazabilir.",
            en: "Long pieces found word for word show overlap with the training text; a match alone does not say how the text was produced. This model mostly does not write long pieces word for word: it puts short pieces it has seen together in new ways. Overlap and hallucination are separate questions: a model can write wrongly without copying.",
          },
        },
      ],
    },
    {
      id: "gx-layers",
      title: { tr: "Bloklar ve başlıklar", en: "Blocks and heads" },
      intro: {
        tr: "Logit lens her bloktan sonra modelin tahminini okur; başlıkların ortalamaları ne yaptıklarını söyler.",
        en: "The logit lens reads the model's guess after every block; the heads' averages tell what they do.",
      },
      read: { tab: "theory", section: "gt-layers" },
      questions: [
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
                tr: "Her blokta dikkat var; ilk bloğun bir başlığı önceki token'a bakıyor.",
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
            tr: "128 token'lık pencerelerde bir başlık belge başındaki [DOC]'a ortalama %5 ağırlık veriyor. Bu bir “dikkat havuzu” mu?",
            en: "In windows of 128 tokens a head gives the [DOC] at the document's start 5% of its weight on average. Is this an “attention sink”?",
          },
          options: [
            {
              text: { tr: "Evet, %5 kendi başına büyük bir paydır", en: "Yes, 5% is a large share in its own right" },
              why: {
                tr: "Neye göre büyük? Ağırlığını eşit dağıtan bir başlık da [DOC]'a ortalama %3,5 verir.",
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
              text: { tr: "Bu oran bir dikkat başlığı için ölçülemez", en: "This proportion cannot be measured for an attention head" },
              why: { tr: "Katmanlar sekmesi her başlığın ortalamasını ölçer.", en: "The Layers tab measures every head's averages." },
            },
          ],
          answer: 2,
          explain: {
            tr: "Bir sayıyı bir ölçüyle kıyaslayın: i. token önceki i + 1 token'a eşit dağıtsa [DOC]'a 1/(i + 1) verir; 128 token'da ortalaması %3,5. Kısa cümlelerde bu oran büyür (19 token'da %14), bu yüzden tek bir kısa cümlenin haritası yanıltabilir. Büyük modellerde gerçek havuzlar var; bu küçük modelde yok.",
            en: "Compare a number with a baseline: if token i spread its weight evenly over the i + 1 tokens so far, [DOC] would get 1/(i + 1); over 128 tokens the mean is 3.5%. In short sentences this share grows (14% at 19 tokens), so the map of one short sentence can mislead. Large models have real sinks; this small model does not.",
          },
        },
        {
          id: "g-induction",
          kind: "choice",
          q: {
            tr: "Dersin iki aşamalı tümevarım başlığında önceki bir geçişin devamını kopyalamak için neden iki katman kullanılır?",
            en: "Why does the two-stage induction circuit in this lesson use two layers to copy what followed an earlier occurrence?",
          },
          options: [
            {
              text: {
                tr: "Tek katmanın parametre sayısı kopyalamaya yetmez",
                en: "A single layer has too few parameters to perform the copy",
              },
              why: {
                tr: "Oyuncakta tek katmana başlık eklemek de yetmiyor: sorun sayı değil, sıra.",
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
            tr: "Birinci katmanın bir başlığı her konuma “benden önce ne vardı” bilgisini yazar. İkinci katmanın başlığı şimdiki token'ı, önceki token'ı ona eşit olan konumda arar ve oradaki token'ı alır. Oyuncakta iki katman uzun bir duraklamadan sonra %90'ı geçiyor, tek katman %30 dolayında kalıyor.",
            en: "A head of the first layer writes into every place “what came before me”. A head of the second layer looks for the place whose token before equals the current token, and takes the token there. In the toy two layers pass 90% after a long pause, one layer stays around 30%.",
          },
        },
      ],
    },
    {
      id: "gx-family",
      title: { tr: "Kodlayıcı, kod çözücü", en: "Encoder, decoder" },
      intro: {
        tr: "Aynı blok üç aile kurar; farkları maskelerde ve çapraz dikkatte.",
        en: "The same block builds three families; they differ in their masks and in cross-attention.",
      },
      read: { tab: "theory", section: "gt-family" },
      questions: [
        {
          id: "g-family",
          kind: "choice",
          q: {
            tr: "BERT, GPT ve bu bölümün ViT'si hangi maskeyi kullanır?",
            en: "Which mask do BERT, GPT and this chapter's ViT use?",
          },
          options: [
            {
              text: { tr: "Üçü de nedensel", en: "All three causal" },
              why: { tr: "BERT ve ViT her yönü görür: onlar kodlayıcı.", en: "BERT and the ViT see every direction: they are encoders." },
            },
            {
              text: { tr: "BERT nedensel; GPT ve ViT maskesiz", en: "BERT causal; GPT and the ViT without a mask" },
              why: {
                tr: "Tersi: GPT yazdığı için geleceği görmemeli.",
                en: "The other way round: GPT writes, so it must not see the future.",
              },
            },
            {
              text: { tr: "BERT ve ViT maskesiz; GPT nedensel", en: "BERT and the ViT without a mask; GPT causal" },
            },
            {
              text: { tr: "Üçü de maskesiz", en: "All three without a mask" },
              why: {
                tr: "Maskesiz bir GPT tahmin edeceği token'ı ileriden kopyalardı.",
                en: "A GPT without a mask would copy the token it should predict from further on.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "Kodlayıcı (BERT, ViT) her token'ı iki yanına baktırır. Kod çözücü (GPT) her konuma kendi girdisini ve solunu gösterir. Bu bölümün ViT'si GPT'nin bloğunu causal=False ile kullanır.",
            en: "An encoder (BERT, ViT) lets every token look both ways. A decoder (GPT) exposes each position's own token and its left context. This chapter's ViT uses the GPT's block with causal=False.",
          },
        },
        {
          id: "g-cross",
          kind: "choice",
          q: {
            tr: "2017'nin çeviri modelinde kod çözücünün çapraz dikkatinde sorgular, anahtarlar ve değerler nereden gelir?",
            en: "In the 2017 translation model, where do the queries, keys and values of the decoder's cross-attention come from?",
          },
          options: [
            {
              text: { tr: "Üçü de kod çözücüden", en: "All three from the decoder" },
              why: {
                tr: "Bu kod çözücünün öz-dikkati; çapraz dikkat kaynağa bakar.",
                en: "That is the decoder's self-attention; cross-attention looks at the source.",
              },
            },
            {
              text: { tr: "Üçü de kodlayıcıdan", en: "All three from the encoder" },
              why: { tr: "O zaman kod çözücü kendi yazdığını hiç sormazdı.", en: "Then the decoder would never ask about what it writes." },
            },
            {
              text: {
                tr: "Sorgular kodlayıcıdan; anahtarlar ve değerler kod çözücüden",
                en: "The queries from the encoder; keys and values from the decoder",
              },
              why: {
                tr: "Tersi: soran, yazmakta olan kod çözücü.",
                en: "The other way round: the one asking is the decoder, which is writing.",
              },
            },
            {
              text: {
                tr: "Sorgular kod çözücüden; anahtarlar ve değerler kodlayıcıdan",
                en: "The queries from the decoder; keys and values from the encoder",
              },
            },
          ],
          answer: 3,
          explain: {
            tr: "Yazılan İngilizce cümlenin her token'ı (sorgu) Türkçe kaynak cümlenin token'larına (anahtar, değer) bakar. Bugün sohbet eden modellerin çoğu yalnızca kod çözücü: soruyu da cevabı da aynı akışta okur ve yazar.",
            en: "Every token of the English sentence being written (a query) looks at the tokens of the Turkish source sentence (keys, values). Most chat models today are decoders only: they read the question and write the answer in one stream.",
          },
        },
      ],
    },
    {
      id: "gx-pretrain",
      title: { tr: "Ön eğitim ve ince ayar", en: "Pretraining and fine-tuning" },
      intro: {
        tr: "Bir sonraki token'ı tahmin ederek öğrenilen bilgi başka bir işe taşınabilir: bir cümlenin dalı.",
        en: "What is learned by predicting the next token can be carried to another task: a sentence's branch.",
      },
      read: { tab: "theory", section: "gt-pretrain" },
      questions: [
        ...chatQuestions,
        {
          id: "g-few",
          kind: "choice",
          q: {
            tr: "Dal başına 10 etiketli cümleyle ön eğitimli model %37,8, sıfırdan eğitilen aynı ağ %14,6 alıyor; bütün etiketlerle %57,5 ve %54,6. Bu ne gösterir?",
            en: "With 10 labelled sentences per branch the pretrained model gets 37.8%, the same network trained from scratch 14.6%; with all labels 57.5% and 54.6%. What does this show?",
          },
          options: [
            {
              text: { tr: "Ön eğitim iki koşulda da katkı sağlamıyor", en: "Pretraining brings no benefit in either setting" },
              why: { tr: "Az etikette fark iki buçuk kat.", en: "With few labels the difference is two and a half times." },
            },
            {
              text: { tr: "Ön eğitimin katkısı etiket azken daha büyük", en: "Pretraining helps more when labels are scarce" },
            },
            {
              text: { tr: "Her iki koşulda da sıfırdan eğitim daha başarılı", en: "Training from scratch works better in both settings" },
              why: { tr: "Her satırda ön eğitimli ince ayar önde.", en: "Pretrained fine-tuning is ahead in every row." },
            },
            {
              text: {
                tr: "Etiket sayısı iki modelin de başarısını etkilemiyor",
                en: "Neither model’s performance depends on the label count",
              },
              why: { tr: "İki yol da etiketle büyük ölçüde artıyor.", en: "Both ways rise a lot with the labels." },
            },
          ],
          answer: 1,
          explain: {
            tr: "Pahalı ön eğitim bir kez etiketsiz metinle yapılır; her yeni iş az etiketle ince ayarlanır. BERT, GPT ve bugünkü büyük modeller böyle kullanılır. (7. bölümdeki düz kelime ortalaması kendi protokolünde %60,6 aldı; bu iki protokol farklı veri ve token düzeni kullandığı için dilbilgisi ve konu hakkında doğrudan karşılaştırma yapılamaz.)",
            en: "The expensive pretraining is done once, on unlabelled text; every new task is fine-tuned with few labels. BERT, GPT and today's large models are used this way. (Chapter 7's averaged word vectors scored 60.6% under its own protocol; because the two setups use different tokenization and protocols, they do not directly compare grammar versus topic.)",
          },
        },
        {
          id: "g-probe",
          kind: "choice",
          q: {
            tr: "“Ön eğitimli model sabit” yolunda ne eğitilir?",
            en: "In the “pretrained model fixed” way, what is trained?",
          },
          options: [
            {
              text: { tr: "Çıkıştaki doğrusal sınıflandırıcı", en: "The linear classifier at the output" },
            },
            {
              text: { tr: "Küçük öğrenme oranıyla tüm model", en: "The whole model at a low learning rate" },
              why: { tr: "Bu ince ayar.", en: "That is fine-tuning." },
            },
            {
              text: { tr: "Yalnızca girişteki token vektörleri", en: "Only the input token embeddings" },
              why: { tr: "GPT'nin hiçbir sayısı değişmez.", en: "None of the GPT's numbers change." },
            },
            {
              text: { tr: "Modelin hiçbir parametresi", en: "None of the model parameters" },
              why: {
                tr: "Sınıflandırıcının son katmanı rastgele başlar; onun eğitilmesi gerekir.",
                en: "The classifier's last layer starts random; it has to be trained.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "GPT'nin son akışı cümlenin token'ları üzerinden ortalanır ve sabit bir öznitelik olur; üstündeki 128 × 15 + 15 sayı öğrenilir. Az etikette ince ayarla neredeyse aynı (%36,8 ve %37,8), çok etikette geride (%49,0 ve %57,5).",
            en: "The GPT's last stream is averaged over the sentence's tokens and becomes a fixed feature; the 128 × 15 + 15 numbers on top are learned. With few labels it is almost as good as fine-tuning (36.8% and 37.8%), with many it is behind (49.0% and 57.5%).",
          },
        },
      ],
    },
    {
      id: "gx-vit",
      title: { tr: "Görüntüler de bir dizi", en: "Images are sequences too" },
      intro: {
        tr: "ViT görüntüyü yamalara böler; her yama bir token. Bloklar aynı, maske yok.",
        en: "A ViT cuts an image into patches; every patch is a token. The blocks are the same, without a mask.",
      },
      read: { tab: "theory", section: "gt-vit" },
      questions: [
        {
          id: "g-patches",
          kind: "number",
          q: {
            tr: "28 × 28 piksellik bir rakam 7 × 7 piksellik yamalara bölünüyor. [CLS] dahil kaç token olur?",
            en: "A digit of 28 × 28 pixels is cut into patches of 7 × 7 pixels. How many tokens are there, [CLS] included?",
          },
          label: { tr: R`token \(=\)`, en: R`tokens \(=\)` },
          answer: 17,
          tolerance: 0.5,
          decimals: 0,
          compute: () => (28 / 7) ** 2 + 1,
          hint: { tr: "Bir kenarda kaç yama var?", en: "How many patches are there along a side?" },
          mistakes: [
            { value: 16, why: { tr: "[CLS]'yi unuttunuz.", en: "You forgot [CLS]." } },
            {
              value: 50,
              why: { tr: "Bu 4 × 4'lük yamalarla (49 + [CLS]).", en: "That is with 4 × 4 patches (49 + [CLS])." },
            },
          ],
          explain: {
            tr: "28 / 7 = 4 yama bir kenarda, 16 yama ve [CLS]: 17 token. Büyük yamalarla model hızlı ve burada daha da iyi (%98,2), ama dikkat haritaları kaba.",
            en: "28 / 7 = 4 patches along a side, 16 patches and [CLS]: 17 tokens. With big patches the model is fast and here even better (98.2%), but the attention maps are coarse.",
          },
        },
        {
          id: "g-matrix",
          kind: "number",
          q: {
            tr: "Bölümün ViT'sinde 50 token var (49 yama ve [CLS]). Bir başlığın dikkat matrisinde kaç ağırlık var?",
            en: "The chapter's ViT has 50 tokens (49 patches and [CLS]). How many weights are there in one head's attention matrix?",
          },
          label: { tr: R`ağırlık \(=\)`, en: R`weights \(=\)` },
          answer: 2500,
          tolerance: 0.5,
          decimals: 0,
          compute: () => 50 * 50,
          hint: { tr: "Her token her token'a bakar.", en: "Every token looks at every token." },
          mistakes: [
            {
              value: 1275,
              why: {
                tr: "Bu nedensel maskeli bir üçgen; ViT'de maske yok.",
                en: "That is a triangle with a causal mask; the ViT has no mask.",
              },
            },
          ],
          explain: {
            tr: "50 × 50 = 2.500. Dikkatin hesabı token sayısının karesiyle büyür: 224 × 224'lük bir görüntü 16 × 16'lık yamalarla 197 token, 38.809 ağırlık.",
            en: "50 × 50 = 2,500. The cost of attention grows with the square of the number of tokens: a 224 × 224 image with 16 × 16 patches is 197 tokens, 38,809 weights.",
          },
        },
        {
          id: "g-cnn",
          kind: "choice",
          q: {
            tr: "1.000 eğitim görüntüsünde CNN %97,7, ViT %87,7 başarı elde etti. 50.000 görüntüde oranlar %99,5 ve %97,0 oldu. Küçük veri kümesindeki fark için hangi açıklama bulgularla uyumlu?",
            en: "With 1,000 training images the CNN scored 97.7% and the ViT 87.7%. With 50,000 images they scored 99.5% and 97.0%. Which explanation for the gap on the smaller dataset fits the evidence?",
          },
          options: [
            {
              text: {
                tr: "ViT’nin parametre sayısının sınıflandırmaya yetmemesi",
                en: "The ViT has too few parameters to classify the images",
              },
              why: {
                tr: "ViT 205 bin, CNN 582 bin; ama küçük ViT bile (73 bin) %95,9 alıyor.",
                en: "The ViT has 205 thousand, the CNN 582 thousand; but even a small ViT (73 thousand) gets 95.9%.",
              },
            },
            {
              text: {
                tr: "CNN’in komşu piksellerde ortak filtreler kullanması",
                en: "The CNN applies shared filters to local pixel neighbourhoods",
              },
            },
            {
              text: {
                tr: "ViT’nin yamalara nedensel dikkat maskesi uygulamaması",
                en: "The ViT uses no causal attention mask over image patches",
              },
              why: {
                tr: "Maske yazmak içindir; görüntüyü sınıflandırırken her yama her yamayı görmeli.",
                en: "A mask is for writing; when classifying an image every patch should see every patch.",
              },
            },
            {
              text: { tr: "CNN’in daha çok eğitim adımıyla çalıştırılması", en: "The CNN was trained for a larger number of steps" },
              why: {
                tr: "İkisi aynı görüntülerle ve aynı adım sayısıyla eğitildi.",
                en: "Both were trained on the same images with the same number of steps.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Bu MNIST koşularında veri artınca fark daraldı. CNN'in yerel ağırlık paylaşımı olası bir açıklama. Mimari, ağırlık sönümü ve parametre sayısı da farklı.",
            en: "The gap narrowed with more data in these MNIST runs. Local weight sharing is one possible explanation. Architecture, weight decay and parameter counts also differ.",
          },
        },
      ],
    },
    {
      id: "gx-try",
      title: { tr: "Deneyler: sayfanın modelleri", en: "Experiments: the page's models" },
      intro: {
        tr: "Önce tahmin edin, sonra sayfanın GPT'si ve ViT'si gerçekten hesaplasın.",
        en: "Guess first, then let the page's GPT and ViT really compute.",
      },
      read: { tab: "generate" },
      questions: [
        {
          id: "x-greedy",
          kind: "model",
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
            const { gpt } = await lab();
            const id = generate(gpt.w, gpt.tok.encode("Betonarme kirişlerde"), 1, GREEDY, 0)[0];
            const k = ["▁sehim", "▁donatı", "▁eğilme", "▁moment"].indexOf(gpt.tok.vocab[id]);
            return { answer: k < 0 ? 3 : k, values: [k] };
          },
          describe: ([k]) =>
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
          kind: "model",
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
            const { gpt } = await lab();
            const n = new Set(generate(gpt.w, gpt.tok.encode("Kanalda akım"), 30, GREEDY, 0)).size;
            return { answer: n < 5 ? 0 : n < 10 ? 1 : n < 20 ? 2 : 3, values: [n] };
          },
          describe: ([n]) => ({ tr: `30 token'da ${n} farklı token.`, en: `${n} different tokens among 30.` }),
          tryIt: { tab: "generate" },
          explain: {
            tr: "“, akımın akımın akımın akımın ne kadar kadar kadar kadar büyükse akım akım akımda…”: sekiz farklı token, sürekli dönüyor. Aynı başlangıç sıcaklık 0,8 ve top-k 40'la çok daha çeşitli bir metin yazar.",
            en: "“, akımın akımın akımın akımın ne kadar kadar kadar kadar büyükse akım akım akımda…”: eight different tokens, going round and round. The same beginning at temperature 0.8 and top-k 40 writes a much more varied text.",
          },
        },
        {
          id: "x-fck",
          kind: "model",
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
            const { gpt } = await lab();
            const prompt = gpt.tok.encode("C30 betonda fck =");
            // twenty texts in slices: the page keeps drawing (and shows that the model is running)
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
          describe: ([hits, distinct]) => ({
            tr: `${hits ? `20 örneğin ${hits} tanesinde ilk sayı 30` : "Hiçbir örnekte ilk sayı 30 değil"}; yazılan ilk sayıların ${distinct} tanesi farklı.`,
            en: `${hits ? `The first number is 30 in ${hits} of the 20 samples` : "In no sample is the first number 30"}; ${distinct} of the first numbers written are different.`,
          }),
          tryIt: { tab: "theory", section: "gt-facts" },
          explain: {
            tr: "Bu koşuda okunabilen ilk sayıların hiçbiri 30 çıkmadı. Çıktının beklenen biçime benzemesi, sayının belgeyle doğrulandığını göstermez.",
            en: "None of the readable first numbers was 30 in this run. Matching the expected form does not establish that a document supports the number.",
          },
        },
        {
          id: "x-surprise",
          kind: "model",
          q: {
            tr: "“Kolonlar düşey yükleri temele aktarır.” cümlesinde GPT'nin en çok şaşırdığı (en düşük olasılık verdiği) token hangisi?",
            en: "In “Kolonlar düşey yükleri temele aktarır.”, which token surprises the GPT most (gets the lowest probability)?",
          },
          options: [
            { tr: "·düşey", en: "·düşey" },
            { tr: "·teme", en: "·teme" },
            { tr: ".", en: "." },
            { tr: "K", en: "K" },
          ],
          answer: 3,
          run: async () => {
            const { gpt } = await lab();
            const ids = gpt.tok.encode("Kolonlar düşey yükleri temele aktarır.");
            const p = surprise(gpt.w, [0, ...ids]);
            let worst = 0;
            for (let i = 1; i < p.length; i++) if (p[i] < p[worst]) worst = i;
            const k = ["▁düşey", "▁teme", ".", "K"].indexOf(gpt.tok.vocab[ids[worst]]);
            return { answer: k < 0 ? 0 : k, values: [Math.round(-Math.log2(p[worst]) * 10)] };
          },
          describe: ([bits]) => ({
            tr: `En pahalı token ${num(bits / 10, 1, "tr")} bit.`,
            en: `The most expensive token costs ${num(bits / 10, 1, "en")} bits.`,
          }),
          tryIt: { tab: "generate" },
          explain: {
            tr: "Metnin ilk token'ı “K” (14,6 bit): belgenin başında her şey gelebilir. Sonra “·düşey” (11,5) ve “·teme” (11,8) pahalı; ama “·teme”den sonra “le” %89,5. Üretim sekmesinin puanlama kartı her token'ı böyle gösterir.",
            en: "The text's first token “K” (14.6 bits): anything can start a document. Then “·düşey” (11.5) and “·teme” (11.8) are expensive; but after “·teme” the “le” gets 89.5%. The Generate tab's score card shows every token this way.",
          },
        },
        {
          id: "x-lens",
          kind: "model",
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
            const { gpt } = await lab();
            const ids = [0, ...gpt.tok.encode("Betonarme bir kirişte çekme kuvvetini donatı taşır.")];
            const rows = lens(gpt.w, trace(gpt.w, ids));
            const at = ids.findIndex((id) => gpt.tok.vocab[id] === "▁kuvvet");
            const right = ids[at + 1];
            const block = rows[at].guesses.findIndex((g, k) => k > 0 && g.id === right);
            return { answer: Math.max(0, block - 1), values: [block] };
          },
          describe: ([block]) => ({ tr: `“ini” ilk kez ${block}. bloktan sonra.`, en: `“ini” first after block ${block}.` }),
          tryIt: { tab: "layers" },
          explain: {
            tr: "Token vektörlerinden, 1. ve 2. bloktan sonra akış hâlâ “·kuvvet” diyor; 3. ve 4. blok “ini”. Tahmin son bloklarda oluşuyor.",
            en: "After the token vectors, block 1 and block 2 the stream still says “·kuvvet”; blocks 3 and 4 say “ini”. The guess forms in the last blocks.",
          },
        },
        {
          id: "x-copy",
          kind: "model",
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
            const { gpt } = await lab();
            const { first, second } = (await runSliced(copyTestSteps(gpt.w)))!; // 32 passes, a few seconds: in slices
            const ratio = second / first;
            return {
              answer: ratio < 0.2 ? 0 : ratio < 0.75 ? 1 : ratio < 1.5 ? 2 : 3,
              values: [Math.round(first * 100), Math.round(second * 100)],
            };
          },
          describe: ([first, second]) => ({
            tr: `İlk kopya ${num(first / 100, 2, "tr")} nat, ikinci ${num(second / 100, 2, "tr")} nat.`,
            en: `The first copy ${num(first / 100, 2, "en")} nats, the second ${num(second / 100, 2, "en")} nats.`,
          }),
          tryIt: { tab: "train" },
          explain: {
            tr: "13,67 ve 13,73 nat: bu rastgele dizilerde tekrarlanan bölümün tahmini kolaylaşmadı. Eğitim sekmesinde açık bir tekrar hedefiyle eğitilen oyuncak model aynı görevi ayrıca sınar.",
            en: "13.67 and 13.73 nats: the repeats in these random sequences were no easier to predict. The toy in Training tests a similar task with a model trained on explicit repeats.",
          },
        },
        {
          id: "x-vit",
          kind: "model",
          q: {
            tr: "Test kümesinin 247 numaralı görüntüsü (sıfırdan sayarak) bir 4. ViT ne okur?",
            en: "Test image number 247 (counting from zero) is a 4. What does the ViT read?",
          },
          options: [
            { tr: "4", en: "4" },
            { tr: "9", en: "9" },
            { tr: "6", en: "6" },
            { tr: "1", en: "1" },
          ],
          answer: 2,
          run: async () => {
            const L = await lab();
            const pass = vitForward(L.vit, L.pixels.subarray(247 * 784, 248 * 784));
            let best = 0;
            for (let c = 1; c < 10; c++) if (pass.p[c] > pass.p[best]) best = c;
            const k = [4, 9, 6, 1].indexOf(best);
            return { answer: k < 0 ? 0 : k, values: [best, Math.round(pass.p[best] * 1000), L.labels[247]] };
          },
          describe: ([best, p, label]) => ({
            tr: `ViT ${best} diyor (%${num(p / 10, 1, "tr")}); doğrusu ${label}.`,
            en: `The ViT says ${best} (${num(p / 10, 1, "en")}%); the right answer is ${label}.`,
          }),
          tryIt: { tab: "vit" },
          explain: {
            tr: "ViT bu 4'ü %88 olasılıkla 6 okuyor: kapalı üst kısmı 6'nın gövdesine benziyor. Test kümesinde ViT'nin %97'si doğru; yanlışları ViT sekmesinde görebilirsiniz.",
            en: "The ViT reads this 4 as a 6 with 88% probability: its closed top looks like the body of a 6. On the test set the ViT is 97% right; you can see its mistakes in the ViT tab.",
          },
        },
      ],
    },
  ];
}
