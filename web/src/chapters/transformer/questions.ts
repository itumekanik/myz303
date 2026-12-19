/**
 * Chapter 8, Practice tab: questions matching the 7 Transformer Theory sections in exact reading order,
 * followed by live experiments on the page's Transformer/ViT models.
 * tests/unit/practice.test.ts runs every `compute` and `run` and fails if a stated answer disagrees.
 */
import type { Gpt } from "../../engines/transformer/data.ts";
import { surprise } from "../../engines/transformer/read.ts";
import { vitForward, type VitWeights } from "../../engines/transformer/vit.ts";
import type { PracticeSection } from "../../shared/practice.ts";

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

/** The parameters of one pre-norm block: two normalisations, Q K V, the output of attention, the feed-forward net. */
const blockParams = (d: number, f: number): number => 2 * (2 * d) + (d * 3 * d + 3 * d) + (d * d + d) + (d * f + f) + (f * d + d);

export function buildPractice(lab: () => Promise<TfLab>): PracticeSection[] {
  return [
    {
      id: "gx-family",
      title: { tr: "2017'de çeviri, 2018'de GPT ve BERT", en: "Translation in 2017, GPT and BERT in 2018" },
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
            { text: { tr: "BERT ve ViT maskesiz; GPT nedensel", en: "BERT and the ViT without a mask; GPT causal" } },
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
            tr: R`Bir blokta kaç parametre var? Boyut \(d = 128\), ileri beslemeli ağ 512 nöron. Dikkatin Q, K, V matrisi (\(d \to 3d\)) ve çıkış matrisi (\(d \to d\)), ağın iki katmanı; hepsinin biası var. İki normalizasyonun her birinde \(2d\) sayı (kazanç ve kayma).`,
            en: R`How many parameters does a block have? Dimension \(d = 128\), a feed-forward network of 512 neurons. Attention's Q, K, V matrix (\(d \to 3d\)) and output matrix (\(d \to d\)), the network's two layers; all with biases. Each of the two normalisations has \(2d\) numbers (gain and shift).`,
          },
          label: { tr: R`parametre \(=\)`, en: R`parameters \(=\)` },
          answer: 198272,
          tolerance: 0.5,
          decimals: 0,
          compute: () => blockParams(128, 512),
          hint: {
            tr: R`Matrisler \(d \cdot 3d + d \cdot d + d \cdot 512 + 512 \cdot d\); biaslar ve normalizasyonlar ayrıca.`,
            en: R`The matrices \(d \cdot 3d + d \cdot d + d \cdot 512 + 512 \cdot d\); the biases and normalisations come on top.`,
          },
          mistakes: [
            {
              value: 196608,
              why: {
                tr: "Yalnızca matrisler: biasları (3d + d + 512 + d) ve normalizasyonların 4d sayısını ekleyin.",
                en: "Only the matrices: add the biases (3d + d + 512 + d) and the normalisations' 4d numbers.",
              },
            },
            {
              value: 197760,
              why: {
                tr: "Biaslar tamam; iki normalizasyonun kazanç ve kaymasını (4 × 128 = 512) unuttunuz.",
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
            tr: "Artık bağlantıyla alt katman vektöre ekler: girdi kaybolmaz ve türev toplamadan doğrudan geri akar. Onsuz başta rastgele olan dört dönüşüm üst üste biner. 2017 düzeni (normalizasyon sonra) de aynı öğrenme oranıyla öğrenemedi (2,99); yavaş bir ayarla öğrendi (1,75).",
            en: "With a residual connection a sub-layer adds to the vector: the input is not lost and the gradient flows straight back through the sum. Without it four transformations, random at first, pile up. The 2017 layout (normalisation after) did not learn at the same step size either (2.99); with a slow schedule it did (1.75).",
          },
        },
      ],
    },
    {
      id: "gx-next",
      title: { tr: "Bir sonraki token ve konum kodlaması", en: "The next token and positional encoding" },
      intro: {
        tr: "Nedensel maske her token'ı yalnızca öncekilere baktırır; sinüs konum kodlaması sıra bilgisini taşır.",
        en: "The causal mask lets every token look only at the ones before it; sinusoidal encoding adds order.",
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
            tr: R`\(j \le i\) olan her yer: \(M_{ij} = 0\); \(j > i\) için \(-\infty\), softmax'tan sonra ağırlık 0. Nedensel dikkat haritaları bu yüzden alt üçgendir.`,
            en: R`Every place with \(j \le i\): \(M_{ij} = 0\); for \(j > i\) it is \(-\infty\), weight 0 after softmax. This is why causal attention maps are lower triangles.`,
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
      id: "gx-pretrain",
      title: { tr: "Ön eğitim ve ince ayar", en: "Pretraining and fine-tuning" },
      intro: {
        tr: "Bir sonraki token'ı tahmin ederek öğrenilen bilgi başka bir işe taşınabilir: bir cümlenin dalı.",
        en: "What is learned by predicting the next token can be carried to another task: a sentence's branch.",
      },
      read: { tab: "theory", section: "gt-pretrain" },
      questions: [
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
            tr: "Bölümün ViT'sinde 50 token var (49 yama ve [CLS]). Bir kafanın dikkat matrisinde kaç ağırlık var?",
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
            tr: "Bu MNIST eğitimlerinde veri artınca fark daraldı. CNN'in yerel ağırlık paylaşımı olası bir açıklama. Mimari, ağırlık sönümü ve parametre sayısı da farklı.",
            en: "The gap narrowed with more data in these MNIST runs. Local weight sharing is one possible explanation. Architecture, weight decay and parameter counts also differ.",
          },
        },
      ],
    },
    {
      id: "gx-try",
      title: { tr: "Deneyler: sayfanın modelleri", en: "Experiments: the page's models" },
      intro: {
        tr: "Önce tahmin edin, sonra sayfanın Transformer ve ViT modelleri gerçekten hesaplasın.",
        en: "Guess first, then let the page's Transformer and ViT models really compute.",
      },
      read: { tab: "inside" },
      questions: [
        {
          id: "x-surprise",
          kind: "model",
          q: {
            tr: "“Kolonlar düşey yükleri temele aktarır.” cümlesinde modelin en çok şaşırdığı (en düşük olasılık verdiği) token hangisi?",
            en: "In “Kolonlar düşey yükleri temele aktarır.”, which token surprises the model most (gets the lowest probability)?",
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
          tryIt: { tab: "inside" },
          explain: {
            tr: "Metnin ilk token'ı “K” (14,6 bit): belgenin başında her şey gelebilir. Sonra “·düşey” (11,5) ve “·teme” (11,8) pahalı; ama “·teme”den sonra “le” %89,5. Bölüm 9 (GPT) Üretim sekmesindeki puanlama kartı her token'ı böyle gösterir.",
            en: "The text's first token “K” (14.6 bits): anything can start a document. Then “·düşey” (11.5) and “·teme” (11.8) are expensive; but after “·teme” the “le” gets 89.5%. Chapter 9 (GPT)'s Generate tab shows every token's score this way.",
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
