/**
 * Chapter 8, Theory tab: ten sections from the original architecture to GPT, transfer and ViT, each
 * next to a live demo (theory-demos.ts).
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a glossary term.
 * Every number was measured with this chapter's code (Transformer_Corpus.py, ViT_MNIST.py and their twin on the
 * page; see plans/2026-12-11_transformer.md); the demos compute theirs live or read Python's from the data file.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { familyDemo } from "./architecture-demo.ts";
import { T } from "./page.ts";
import {
  blockDemo,
  factsDemo,
  layersDemo,
  measureDemo,
  nextDemo,
  pretrainDemo,
  scaleDemo,
  tokensDemo,
  vitDemo,
  writeDemo,
} from "./theory-demos.ts";

const R = String.raw;
const { html, formula, sectionCard, nextChapterCard } = KIT as {
  html: (tag: string, attrs: object, content: Text) => HTMLElement;
  formula: (tex: string) => HTMLElement;
  sectionCard: (id: string, num: number, title: Text, paragraphs: (Node | null)[], demo: Node, mathSection?: string | null) => HTMLElement;
  nextChapterCard: () => HTMLElement | null;
};

interface Section {
  h: Text;
  p: Text[];
  model: Text;
}

const INTRO = {
  h: { tr: "Transformer: dikkati üst üste koymak", en: "The Transformer: attention, stacked" },
  p: [
    {
      tr: R`7. bölümün dikkat katmanı bir cümlenin kelimelerini birbirine baktırdı ve gizlenen bir kelimeyi tahmin etti. 2017'de "Attention Is All You Need" makalesi bu katmanı bir bloğun parçası yaptı ve blokları üst üste koydu: [[transformer|Transformer]]. Bugünkü büyük dil modelleri de bu bloklardan yapılır. Ayrıntıları biraz değişti (Matematik sekmesindeki not); asıl fark ölçek: çok daha büyüktürler ve çok daha fazla metinle eğitilirler.`,
      en: R`Chapter 7's attention layer made the words of a sentence look at each other and guessed a hidden word. In 2017 the paper "Attention Is All You Need" made this layer part of a block and stacked the blocks: the [[transformer|Transformer]]. Today's large language models are built of these blocks too. Some details changed (the note in the Math tab); the real difference is scale: they are much larger and trained on much more text.`,
    },
    {
      tr: R`Bu bölümün modeli küçük bir [[gpt|GPT]]: dört blok, 1,07 milyon parametre. 6. bölümün derlemini akan metin olarak okur ve her konumda bir sonraki token'ı tahmin etmeyi öğrenir; bu tahmini art arda yaparak yazar. Token'ları 6. bölümün BPE algoritmasından gelir, bu kez ham metinde: boşluk, rakam ve noktalama da metnin parçasıdır. Yanında küçük bir ViT, aynı blokların rakam görüntülerini de okuyabildiğini gösterir.`,
      en: R`This chapter's model is a small [[gpt|GPT]]: four blocks, 1.07 million parameters. It reads chapter 6's corpus as running text and learns to predict the next token at every place; it writes by making that prediction again and again. Its tokens come from chapter 6's BPE algorithm, this time on the raw text: spaces, digits and punctuation are part of the text too. Next to it a small ViT shows that the same blocks can read images of digits as well.`,
    },
    {
      tr: R`İlk durak <a href="#" data-go="theory:gt-family">2017'nin çeviri modeli</a>. Bir hedef parçasının hangi bilgiyi okuyabildiğini izleyin ve GPT ile BERT'e geçin. Ardından <a href="#" data-go="generate">Üretim</a>'de kendi başlangıcınızı devam ettirin. <a href="#" data-go="chat">GPT ve Sohbet</a>'te ham GPT ile soru-cevap için ince ayarlanmış kopyasını karşılaştırın.`,
      en: R`Start with <a href="#" data-go="theory:gt-family">the 2017 translation model</a>. Follow what each target piece can read, then switch to GPT and BERT. Continue your own prompt in <a href="#" data-go="generate">Generate</a>. In <a href="#" data-go="chat">GPT and Chat</a>, compare the base GPT with a copy fine-tuned for question answering.`,
    },
  ],
  compare: {
    title: { tr: "7. bölümden 8. bölüme", en: "From chapter 7 to chapter 8" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "Dikkat (Bölüm 7)", en: "Attention (chapter 7)" },
      { tr: "Transformer (bu bölüm)", en: "Transformer (this chapter)" },
    ],
    rows: [
      [
        { tr: "Katman", en: "Layers" },
        { tr: "bir dikkat katmanı", en: "one attention layer" },
        { tr: "dört blok: dikkat + ileri beslemeli ağ", en: "four blocks: attention + feed-forward network" },
      ],
      [
        { tr: "Görev", en: "Task" },
        { tr: "gizlenen kelime (iki yana bakar)", en: "a hidden word (looks both ways)" },
        { tr: "sonraki token (kendi konumu ve solu)", en: "the next token (sees its own position and the left)" },
      ],
      [
        { tr: "Token", en: "Token" },
        { tr: "kelime: 6.775 + [UNK]", en: "word: 6,775 + [UNK]" },
        { tr: "BPE parçası: 2.171, bilinmeyen yok", en: "BPE piece: 2,171, nothing unknown" },
      ],
      [
        { tr: "Girdi", en: "Input" },
        { tr: "bir cümle (en çok 32 kelime)", en: "a sentence (at most 32 words)" },
        { tr: "akan metin (128 token'lık pencere)", en: "running text (a window of 128 tokens)" },
      ],
      [
        { tr: "Çıktı", en: "Output" },
        { tr: "bir kelime", en: "one word" },
        { tr: "metin, token token", en: "text, token by token" },
      ],
      [
        { tr: "Parametre", en: "Parameters" },
        { tr: "yaklaşık 356 bin", en: "about 356 thousand" },
        { tr: "1,07 milyon", en: "1.07 million" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  block: {
    h: { tr: "Bir katmandan bir bloğa", en: "From a layer to a block" },
    p: [
      {
        tr: R`Bir Transformer bloğu iki alt katmandan oluşur. İlki 7. bölümün öz-dikkati. GPT'de her konum kendi token'ından ve solundakilerden bilgi toplar. İkincisi bir [[feed-forward|ileri beslemeli ağ]]: 2. bölümün MLP'si, her token'ın vektöründe ayrı ayrı çalışır (128 sayı → 512 nöron, GELU → 128 sayı). Dikkat token'lar arasında bilgi taşır; ileri beslemeli ağ her token'ın topladığını işler.`,
        en: R`A Transformer block has two sub-layers. The first is chapter 7's self-attention. In GPT, each position gathers information from its own token and the tokens to its left. The second is a [[feed-forward|feed-forward network]]: chapter 2's MLP, working on every token's vector alone (128 numbers → 512 neurons, GELU → 128 numbers). Attention carries information between tokens; the feed-forward network works on what each token gathered.`,
      },
      {
        tr: R`[[residual-connection|Artık bağlantı]] alt katmanın çıktısını giriş vektörüne ekler. Bloklar boyunca taşınan bu vektör artık akıştır. [[layer-norm|Katman normalizasyonu]] her vektörü merkezler, varyans ve küçük bir \(\varepsilon\) ile ölçekler, sonra öğrenilen kazanç ve kaymayı uygular. Bu model ile GPT-2 normalizasyonu alt katmandan önce, 2017 Transformer'ı sonra uygular.`,
        en: R`A [[residual-connection|residual connection]] adds the sub-layer output to its input vector. This vector carried through the blocks is the residual stream. [[layer-norm|Layer normalisation]] centres each vector, scales it using its variance and a small \(\varepsilon\), then applies a learned gain and shift. This model and GPT-2 normalise before the sub-layer. The 2017 Transformer normalised after it.`,
      },
      {
        tr: R`Demodaki tek tohumlu koşularda artık bağlantısız model 3,08 bit/karakterle token sıklığına dayanan sayım modeline yakın kaldı. Dikkatsiz model 2,04, ileri beslemesiz model 1,82 aldı. Normalizasyonsuz koşu 1,70, ana koşu 1,72 verdi. Bu yakın farkı doğrulamak için aynı deneyi birkaç tohumla ölçmek gerekir.`,
        en: R`In the demo's single-seed runs, removing residual connections gave 3.08 bits per character, close to the token-frequency baseline. Removing attention gave 2.04 and removing the feed-forward network gave 1.82. The run without normalisation gave 1.70 versus 1.72 in the main run. Repeating the experiment with several seeds would test this small difference.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> 4 blok, her blokta 4 başlıklı dikkat (128 boyut) ve 512 nöronlu bir ileri beslemeli ağ: 793 bin parametre; token vektörleri 278 bin daha. Token vektörleri girişte √128 ile çarpılır ve sinüs konum kodları eklenir (2017 makalesinin düzeni).`,
      en: R`<strong>In the chapter's model:</strong> 4 blocks, each with 4-head attention (128 dimensions) and a feed-forward network of 512 neurons: 793 thousand parameters; the token vectors 278 thousand more. The token vectors are multiplied by √128 at the input and the sine position codes are added (the 2017 paper's way).`,
    },
  },
  next: {
    h: { tr: "Bir sonraki token: nedensel maske", en: "The next token: the causal mask" },
    p: [
      {
        tr: R`Konum \(t\), kendi girdisi \(x_t\) ile solundaki token'ları görür ve \(x_{t+1}\)'i tahmin eder. [[causal-mask|Nedensel maske]] geleceği kapatır: \(j>t\) için attention skoruna softmax'tan önce \(-\infty\) eklenir ve ağırlık sıfır olur. İlk satırda yalnızca köşegen açıktır.`,
        en: R`Position \(t\) sees its own input \(x_t\) and the tokens to its left, and predicts \(x_{t+1}\). The [[causal-mask|causal mask]] hides the future: positions \(j>t\) get \(-\infty\) before softmax and receive zero weight. Only the diagonal is open in the first row.`,
      },
      {
        tr: R`Maskenin ikinci bir kazancı var: 128 token'lık bir pencere aynı anda 128 eğitim örneği verir. Her konum kendi hedefini, bir sonraki token'ı tahmin eder ve hepsinin kaybı bir ileri, bir geri geçişte hesaplanır. 5. bölümün RNN'i bir diziyi adım adım okumak zorundaydı; Transformer bütün konumları aynı anda eğitir. Büyük modellerin GPU'larda eğitilebilmesinin nedeni budur.`,
        en: R`The mask has a second gain: a window of 128 tokens gives 128 training examples at once. Every place predicts its own target, the next token, and the loss of all of them is computed in one forward and one backward pass. Chapter 5's RNN had to read a sequence step by step; the Transformer trains all places at the same time. That is why large models can be trained on GPUs.`,
      },
      {
        tr: R`Eğitimde model doğru token'ları görür, kendi tahminlerini değil. Yazarken ise her yazdığı token bir sonraki adımın girdisi olur: bir hata sonraki adımlara taşınır.`,
        en: R`In training the model sees the right tokens, not its own guesses. When it writes, every token it writes becomes the input of the next step: a mistake is carried on.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> bir eğitim adımı 32 pencere × 128 token = 4.096 tahmin; 4.000 adım 16,4 milyon tahmin, eğitim metninin 38 katı. Skorlar \(\sqrt{d_h} = \sqrt{32}\) ile bölünür: her başlık 128 sayının 32'siyle bakar.`,
      en: R`<strong>In the chapter's model:</strong> a training step is 32 windows × 128 tokens = 4,096 predictions; 4,000 steps are 16.4 million, 38 times the training text. The scores are divided by \(\sqrt{d_h} = \sqrt{32}\): every head looks with 32 of the 128 numbers.`,
    },
  },
  measure: {
    h: { tr: "Bir dil modelini ölçmek", en: "Measuring a language model" },
    p: [
      {
        tr: R`Bir [[language-model|dil modelinin]] kaybı doğru token'a verdiği olasılığın eksi logaritmasıdır. Test belgelerinde bölümün GPT'sinin ortalama kaybı 3,77 nat; [[perplexity|şaşkınlık]] \(e^{3{,}77} \approx 43\): model her adımda sanki 43 eşit olasılıklı token arasında kararsız. Ama bu sayı token'lara bağlıdır: daha büyük parçalarla her token daha çok şey taşır ve kayıp büyür. Token'ları farklı modelleri karşılaştırmak için kaybı karakter başına bite çeviririz.`,
        en: R`A [[language-model|language model]]'s loss is minus the log of the probability it gave the right token. On the test documents the chapter's GPT has a mean loss of 3.77 nats; its [[perplexity|perplexity]] is \(e^{3.77} \approx 43\): as if at every step the model were torn between 43 equally likely tokens. But this number depends on the tokens: with bigger pieces each token carries more and the loss grows. To compare models with different tokens we turn the loss into bits per character.`,
      },
      {
        tr: R`[[n-gram|N-gram]] sayım modeli bir token'ın önceki bir veya iki token'dan sonra ne sıklıkla geldiğini ölçer. Aynı test hedeflerinde tekli sayım 3,074, ikili 2,051, üçlü 1,869 ve sayfanın GPT'si 1,723 bit/karakter aldı. Pencere yenilendiğinde bütün modellerin geçmiş girdisi de yenilenir. Dikkatsiz GPT'nin 2,038 sonucu ikili sayıma yakın. Dikkat kaldırıldığında komşuların içeriği taşınamaz, ama tahmin hâlâ token kimliğine ve konum girdisine bağlı olabilir.`,
        en: R`An [[n-gram|n-gram]] counting model measures how often a token followed the previous one or two tokens. On the same test targets, unigram, bigram, trigram and the page GPT scored 3.074, 2.051, 1.869 and 1.723 bits per character. At each new window all models start with a fresh input context. The no-attention GPT's 2.038 is close to the bigram. Removing attention removes information flow from neighbours, while the prediction can still depend on token identity and the position input.`,
      },
      {
        tr: R`Grafik pencerenin ilk girdi konumunda tek token görerek yapılan tahminleri, ileriki konumlarda daha uzun önekle yapılan tahminlerle yan yana koyar. Her sütun başka hedeflerin ortalamasıdır. Bağlam uzunluğunun etkisini ölçmek için aynı hedefleri farklı önek uzunluklarıyla yeniden puanlayın.`,
        en: R`The plot compares predictions made from one visible input at the start of a window with predictions made from longer prefixes later. Each column averages different targets. To isolate the effect of context length, score the same targets again with different prefix lengths.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> eğitim akışı 432.506 token, test akışı 129.382 token (45 belge, normalize edilmiş 407.887 karakter). Üretim'deki canlı puanlama iki modelde aynı hedefleri kullanır.`,
      en: R`<strong>In the chapter's model:</strong> the training stream has 432,506 tokens and the test stream 129,382 (45 documents, 407,887 normalised characters). Live scoring in Generate uses the same targets for both models.`,
    },
  },
  tokens: {
    h: { tr: "Token'lar: boşluk da metnin parçası", en: "Tokens: the space is part of the text" },
    p: [
      {
        tr: R`6. bölümün BPE'si yalnızca kelimelerin harflerini birleştirdi; noktalama ve rakamlar atılmıştı. Metin yazacak bir model ise boşluğu, noktalamayı, rakamları da yazmalıdır. GPT-2'ninkine benzer bir yol: metin önce kaba parçalara bölünür (bir harf dizisi, tek bir rakam, bir noktalama dizisi, satır sonları) ve önündeki tek boşluk parçaya katılır: <code>▁kiriş</code>. Rakamları tek tek tutmak bu bölümün seçimi: GPT-2 rakam dizilerini bir arada bırakıp birleştirir, LLaMA gibi modeller tek tek keser. Sonra 6. bölümün BPE algoritması bu parçaların içinde birleştirir; birleştirmeler parça sınırını geçmez.`,
        en: R`Chapter 6's BPE only merged the letters of words; punctuation and digits were dropped. A model that is to write text must also write spaces, punctuation and digits. A way much like GPT-2's: the text is first cut into rough pieces (a run of letters, one digit, a run of punctuation, line breaks), and a single space in front joins the piece: <code>▁kiriş</code>. Keeping digits one by one is this chapter's choice: GPT-2 keeps runs of digits together and merges them, models such as LLaMA cut them one by one. Then chapter 6's BPE algorithm merges inside these pieces; merges never cross a piece's border.`,
      },
      {
        tr: R`2.000 birleştirmeyle sözlük 2.171 token: 169 karakter, 2.000 birleşik parça, belge başını gösteren [DOC] ve eğitimde hiç görülmemiş karakterler için [?]. Bilinmeyen kelime kalmaz: her kelime parçalara, en kötü ihtimalle harflerine bölünür. Rakamlar hep tek tek kalır, "30" iki token'dır. Büyük harfler korunur: metnin başındaki "Kolonlar" ile cümle içindeki " kolonlar" başka token'lara bölünür.`,
        en: R`With 2,000 merges the vocabulary is 2,171 tokens: 169 characters, 2,000 merged pieces, [DOC] for the start of a document and [?] for characters never seen in training. No word is unknown: every word splits into pieces, at worst into its letters. Digits always stay one by one, "30" is two tokens. Capital letters are kept: "Kolonlar" at the start of a text and " kolonlar" inside a sentence split into different tokens.`,
      },
      {
        tr: R`Kaç birleştirme? Birleştirme olmadan (karakter token'ları) bir kelime ortalama 7,5 token, diziler uzun ve model 1,91 bitte kalıyor; 4.000 birleştirmede sözlük bu derlem için büyür, nadir parçalar az görülür (1,75). Bu derlemde en iyisi 2.000 birleştirme (1,72; demo). Büyük modellerin sözlükleri on binlerce token'dır, çünkü metinleri milyarlarca kelimedir.`,
        en: R`How many merges? Without merges (character tokens) a word is 7.5 tokens on average, the sequences are long and the model stays at 1.91 bits; at 4,000 merges the vocabulary grows large for this corpus and rare pieces are seen little (1.75). On this corpus 2,000 merges is the best (1.72; demo). Large models have vocabularies of tens of thousands of tokens, because their texts have billions of words.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> eğitim metni 1,35 milyon karakter, 179 bin kelime, 432 bin token: kelime başına 2,4 token.`,
      en: R`<strong>In the chapter's model:</strong> the training text is 1.35 million characters, 179 thousand words, 432 thousand tokens: 2.4 tokens per word.`,
    },
  },
  write: {
    h: { tr: "Metin üretmek: sıcaklık, top-k, top-p", en: "Writing: temperature, top-k, top-p" },
    p: [
      {
        tr: R`Model her adımda bütün sözlüğe bir olasılık dağılımı verir; metni yazan, bu dağılımdan yapılan seçimdir. En basit seçim en olası token'dır, [[greedy-decoding|açgözlü seçim]]. Ama açgözlü seçim çoğu zaman bir döngüye girer: bu modelde "Kanalda akım" başlangıcı "akımın akımın akımın… kadar kadar kadar" diye sürer.`,
        en: R`At every step the model gives the whole vocabulary a probability distribution; what writes the text is a choice from it. The simplest choice is the most likely token, [[greedy-decoding|greedy decoding]]. But greedy decoding often falls into a loop: with this model "Kanalda akım" goes on as "akımın akımın akımın… kadar kadar kadar".`,
      },
      {
        tr: R`[[temperature|Sıcaklık]] \(T\) skorları \(T\)'ye böler: \(T < 1\) dağılımı sivriltir (güvenli ama tekrarlı metin), \(T > 1\) düzleştirir (çeşitli ama bozuk metin). [[top-k-top-p|Top-k]] yalnızca en olası \(k\) token'ı aday bırakır; top-p (çekirdek örnekleme) olasılıkları toplamı \(p\)'ye ulaşan en olası token'ları. Olasılıklar adaylar arasında yeniden dağıtılır ve bir rastgele sayı birini seçer.`,
        en: R`[[temperature|Temperature]] \(T\) divides the scores by \(T\): \(T < 1\) sharpens the distribution (safe but repetitive text), \(T > 1\) flattens it (varied but broken text). [[top-k-top-p|Top-k]] keeps only the \(k\) most likely tokens as candidates; top-p (nucleus sampling) the most likely tokens whose probabilities add up to \(p\). The probabilities are shared out among the candidates again and a random number chooses one.`,
      },
      {
        tr: R`Ayarlar modeli değiştirmez, yalnızca ondan nasıl örnek alındığını. Aynı model aynı başlangıçla başka ayarlarla başka metin yazar; aynı ayarlar ve aynı tohumla hep aynı metni (Üretim sekmesi).`,
        en: R`The settings do not change the model, only how it is sampled. The same model with the same beginning writes another text with other settings, and always the same text with the same settings and seed (Generate tab).`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> sayfanın örneklemesi Python'unkiyle aynıdır: aynı başlangıç, ayarlar ve tohumla Transformer_Corpus.py'nin generate komutu aynı token'ları yazar.`,
      en: R`<strong>In the chapter's model:</strong> the page samples exactly as Python does: with the same beginning, settings and seed the generate command of Transformer_Corpus.py writes the same tokens.`,
    },
  },
  facts: {
    h: { tr: "Akıcı ama doğru mu?", en: "Fluent, but right?" },
    p: [
      {
        tr: R`Modelin yazdığı metin Türkçeye ve inşaat mühendisliğine benzeyebilir. Ekler, alan sözcükleri ve birim yazımı tanıdık görünür. Demoda aynı başlangıcı 20 tohumla çalıştırın. İlk sayıların hangileri referans değerle eşleşiyor? Bir sayı eşleşse de birimi ve cümleyi metnin kaynağında ayrıca denetleyin.`,
        en: R`The output can look like Turkish civil-engineering prose, with familiar suffixes, terms and unit notation. Run the demo from the same prompt with 20 seeds. Which first numbers match the reference? Even when a number matches, check the unit and the sentence against a source.`,
      },
      {
        tr: R`Sonraki token hedefi metin örüntülerini öğrenmeyi sağlar. Bir iddiayı belgeyle kontrol etmeyi ayrıca öğretmek gerekir. Demo tek bir ayar ve başlangıç örneği sunar. Belirli bir yazımın eğitim metninde kaç kez geçtiği, o bilginin tüm ifadelerini saymaz. Akıcı fakat dayanaksız bir cevap [[hallucination|uydurma]] (halüsinasyon) olabilir.`,
        en: R`Next-token prediction teaches patterns in text. Checking a claim against a document is a separate skill. The demo uses one sampling setup and a small set of prompts. A count of one literal spelling does not cover every expression of the underlying fact. A fluent but unsupported response can be a [[hallucination|hallucination]].`,
      },
      {
        tr: R`Üretim sekmesinde yalnızca üretilen bölümün 8 token'lık parçaları eğitim belgelerinde aranır. Eşleşme, üretimin o belgeyle metin olarak örtüştüğü bir örnektir. Bu gözlemden bir üretim mekanizması çıkaramayız.`,
        en: R`Generate looks for eight-token spans wholly within the continuation in the training documents. A match shows an instance of text overlap. Inferring how the model generated it takes further evidence.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> sıcaklık 0,8, top-k 40, tohumlar 0–19; Python'un yazdıklarıyla aynı.`,
      en: R`<strong>In the chapter's model:</strong> temperature 0.8, top-k 40, seeds 0–19; the same as what Python writes.`,
    },
  },
  layers: {
    h: { tr: "Bloklar ve başlıklar", en: "Blocks and heads" },
    p: [
      {
        tr: R`Bir modelin içine bakmanın bir yolu [[logit-lens|logit lens]]: bloklar arasındaki artık akış da son normalizasyon ve token vektörleriyle okunabilir. Model ikinci bloktan sonra dursaydı ne yazardı? Bu modelde ilk iki bloktan sonra akış hâlâ çoğunlukla token'ın kendisini söyler (girişteki token vektörü √128 ile büyütülmüştü); tahmin 3. ve 4. bloklarda oluşur: örnek cümlede "basınç"tan sonra 3. blok "dayanım", 4. blok doğru olan "bölg(esinde)" der (demo).`,
        en: R`One way to look inside a model is the [[logit-lens|logit lens]]: the residual stream between the blocks can also be read with the last normalisation and the token vectors. What would the model write if it stopped after the second block? In this model, after the first two blocks the stream still mostly names the token itself (the token vector was scaled up by √128 at the input); the guess forms in blocks 3 and 4: in the example sentence, after "basınç" block 3 says "dayanım", block 4 the right "bölg(esinde)" (demo).`,
      },
      {
        tr: R`Başlıkların ortalama davranışı da okunur (Katmanlar sekmesi): ilk bloğun bir başlığı ağırlığının yarısından fazlasını bir önceki token'a verir; sonraki blokların başlıkları daha uzağa, daha geniş bakar. Büyük modellerde bazı başlıklar ağırlıklarının büyük kısmını metnin ilk token'ına bırakır (dikkat havuzu); bu küçük modelde [DOC]'un payı, ağırlığını eşit dağıtan bir başlığın vereceğinden pek fazla değil. Büyük modellerde bulunan önemli bir başlık türü [[induction-head|tümevarım başlığıdır]]: metinde daha önce geçmiş bir dizinin devamını kopyalar. Bunun için iki katman gerekir: birinci katmanın bir başlığı her konuma önceki token'ı yazar, ikinci katmanın bir başlığı şimdiki token'ın önceki geçişini bu bilgiyle bulur ve onun devamına bakar.`,
        en: R`The heads' mean behaviour can be read too (Layers tab): a head of the first block gives more than half its weight to the token before; the heads of the later blocks look further and wider. In large models some heads leave most of their weight on the text's first token (an attention sink); in this small model [DOC]'s share is not much more than a head spreading its weight evenly would give. An important kind of head found in large models is the [[induction-head|induction head]]: it copies the continuation of a sequence seen earlier in the text. It needs two layers: a head of the first layer writes the token before into every place, a head of the second finds the current token's earlier occurrence with it and looks at what came next.`,
      },
      {
        tr: R`Rastgele token dizileri art arda yazıldığında bu GPT'nin kaybı iki kısımda da yaklaşık 13,7 nat çıktı. Test, önekteki tekrarın tahminini ölçer. Eğitim sekmesindeki sentetik tekrar deneyinde, verilen eğitim bütçesinde iki katmanlı oyuncak başarı kazanırken tek katmanlı koşu geride kalır. Tümevarım başlıkları bağlam içi öğrenmeye katkı sağlayabilecek mekanizmalardan biridir.`,
        en: R`Repeating random token sequences gave about 13.7 nats of loss on each part for this GPT. That probe measures prediction of repeats in the prefix. In Training's synthetic repeat experiment, the two-layer toy succeeds within the given budget while the one-layer run lags. Induction heads are one candidate mechanism for in-context learning.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> 4 blok × 4 başlık. Katmanlar sekmesi her birinin haritasını ve logit lens'i bütün metin için gösterir.`,
      en: R`<strong>In the chapter's model:</strong> 4 blocks × 4 heads. The Layers tab shows each one's map, and the logit lens for the whole text.`,
    },
  },
  family: {
    h: { tr: "2017'de çeviri, 2018'de GPT ve BERT", en: "Translation in 2017, GPT and BERT in 2018" },
    p: [
      {
        tr: R`Bir çevirinin ilk kelimesini yazarken kaynak cümlenin sonunu okuyabilir misiniz? <strong>Evet, bütün kaynak elinizde.</strong> 2017'nin Transformer'ında [[encoder-decoder|kodlayıcı]] kaynak cümlede her konuma iki yönlü bir temsil verir. Kod çözücü kendi tarafında başlangıç işaretini ve o ana kadarki hedef önekini okur. Eğitimde aynı işlemin tüm hedef adımları bir anda hesaplanabilir. Nedensel maske her konumdan sonraki hedef parçalarını kapatır.`,
        en: R`When writing the first word of a translation, can you read the end of the source sentence? <strong>Yes, the entire source is available.</strong> In the 2017 Transformer the [[encoder-decoder|encoder]] builds a bidirectional representation at each source position. On the target side, the decoder reads a start marker and the target prefix so far. Training can compute all target steps at once. A causal mask hides later target pieces from each position.`,
      },
      {
        tr: R`İki akış [[cross-attention|çapraz dikkatte]] buluşur. Sorgu (Q) kod çözücüden gelir. Anahtar ve değer (K, V) için kodlayıcının bütün kaynak temsilleri kullanılabilir. Şemayı bir adım ilerletin. Hedef önekinin uzadığını, kaynak temsillerinin her adımda erişilebilir olduğunu görün. <a href="https://arxiv.org/abs/1706.03762">Vaswani ve arkadaşları, 2017</a>.`,
        en: R`The two streams meet in [[cross-attention|cross-attention]]. The query (Q) comes from the decoder. Keys and values (K, V) can come from every source representation in the encoder. Advance the diagram one step. The target prefix grows while all source representations remain available. <a href="https://arxiv.org/abs/1706.03762">Vaswani et al., 2017</a>.`,
      },
      {
        tr: R`2018'de GPT ve BERT bu tasarımın farklı parçalarını uyarladı. <strong>GPT</strong> nedensel öz-dikkatli yığını alır. Tek dizide bir sonraki token'ı tahmin eder, ayrı kaynak kodlayıcısı ve çapraz dikkat katmanı kullanmaz. <strong>BERT</strong> kodlayıcı yığınını alır. Bozulmuş girdide sağ ve sol bağlamı birlikte kullanarak saklanan token'ları tahmin eder. Öğrendiği temsiller sınıflandırma ve verilen metinden cevap aralığı seçme gibi görevlere uyarlanabilir. <a href="https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf">Radford ve arkadaşları, 2018</a> · <a href="https://aclanthology.org/N19-1423/">Devlin ve arkadaşları, 2019</a>.`,
        en: R`In 2018, GPT and BERT adapted different parts of this design. <strong>GPT</strong> uses the causal self-attention stack. It predicts the next token in one stream, with no separate source encoder or cross-attention layer. <strong>BERT</strong> uses the encoder stack. It predicts masked tokens from the left and right context of a corrupted input. Its representations can be adapted to classification and selecting answer spans in a supplied passage. <a href="https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf">Radford et al., 2018</a> · <a href="https://aclanthology.org/N19-1423/">Devlin et al., 2019</a>.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin.</strong> Şemada BERT'e geçip boşluğu bir konum sağa kaydırın. Sonra GPT'ye geçip ilk adımda görünen öneki okuyun. 7. bölümdeki küçük boşluk doldurma modeli BERT'in iki yönlü hedefini örnekliyor. Bu bölümdeki GPT ve onun <a href="#" data-go="chat">sohbet için ince ayarlanmış kopyası</a> nedensel maske kullanıyor.`,
      en: R`<strong>Try it now.</strong> Switch the diagram to BERT and move the blank one position right. Switch to GPT and read the visible prefix at the first step. Chapter 7's small fill-the-blank model illustrates BERT's bidirectional objective. This chapter's GPT and its <a href="#" data-go="chat">chat-tuned copy</a> use a causal mask.`,
    },
  },
  pretrain: {
    h: { tr: "Ön eğitim ve ince ayar", en: "Pretraining and fine-tuning" },
    p: [
      {
        tr: R`Bir sonraki token'ı tahmin etmek için model dil ve alan hakkında çok şey öğrenmelidir. Bu bilgi başka işlere taşınabilir mi? Deney: bir cümlenin 15 daldan hangisinden geldiğini bulan bir sınıflandırıcı, az etiketli cümleyle. Üç yol karşılaştırıldı (demo): ön eğitimli GPT sabit, üstünde yalnızca bir doğrusal katman; bütün modelin ince ayarı; aynı ağ rastgele ağırlıklarla, yalnızca etiketli cümlelerle.`,
        en: R`To predict the next token the model must learn a lot about the language and the field. Can this knowledge be carried to other jobs? The experiment: a classifier that finds which of 15 branches a sentence comes from, with few labelled sentences. Three ways were compared (demo): the pretrained GPT frozen with only a linear layer on top; fine-tuning the whole model; the same network from random weights, with the labelled sentences only.`,
      },
      {
        tr: R`Dal başına 10 cümleyle ön eğitimli model %37,8 (ince ayar) ya da %36,8 (sabit) alıyor, sıfırdan eğitilen ağ %14,6 (şans %6,7). Bütün etiketlerle fark kapanıyor: %57,5 ile %54,6. Bu, [[pretraining|ön eğitim]] ve [[fine-tuning|ince ayarın]] fikridir: pahalı ön eğitim bir kez etiketsiz metinle yapılır, her yeni iş az etiketle ince ayarlanır. BERT, GPT ve bugünkü büyük modeller böyle kullanılır. Ön eğitimli modeller Hugging Face'te paylaşılır; transformers kütüphanesi onları birkaç satırla indirir (Kodlama sekmesi, ★★).`,
        en: R`With 10 sentences per branch the pretrained model gets 37.8% (fine-tuned) or 36.8% (frozen), the network trained from scratch 14.6% (chance: 6.7%). With all labels the gap closes: 57.5% against 54.6%. This is the idea of [[pretraining|pretraining]] and [[fine-tuning|fine-tuning]]: the expensive pretraining is done once with unlabelled text, every new job is fine-tuned with few labels. BERT, GPT and today's large models are used this way. Pretrained models are shared on Hugging Face; the transformers library downloads them in a few lines (Coding tab, ★★).`,
      },
      {
        tr: R`7. bölümde kelime vektörlerinin düz ortalamasıyla kurulan sınıflandırıcı kendi protokolünde %60,6 aldı. Dilbilgisi ve konu bilgisi hakkında ayrı bir iddia için aynı veriyle, aynı ayrımla ve farklı hedeflerle deney kurmak gerekir. Bu tabloda Türkçe BERT değerlendirilmedi.`,
        en: R`Chapter 7's classifier with plain averaged word vectors got 60.6% under its own protocol. To compare grammar and topic information, use the same data and split with separate tasks. This table includes no Turkish BERT result.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> eğitim belgelerinden 13.508, test belgelerinden 4.019 cümle; cümlenin token vektörleri son bloktan sonra ortalanır ve bir doğrusal katman 15 dala skor verir.`,
      en: R`<strong>In the chapter's model:</strong> 13,508 sentences of the training documents, 4,019 of the test documents; the sentence's token vectors after the last block are averaged and a linear layer scores the 15 branches.`,
    },
  },
  vit: {
    h: { tr: "Görüntüler de bir dizi: ViT", en: "Images are sequences too: ViT" },
    p: [
      {
        tr: R`Transformer'ın girdisi bir vektör dizisidir; vektörlerin kelimelerden gelmesi gerekmez. [[vit|Vision Transformer]] (2020) bir görüntüyü yamalara böler: 28 × 28'lik bir MNIST rakamı 4 × 4 piksellik 49 yama; her yamanın 16 pikseli bir doğrusal katmanla 64 sayılık bir token olur. Başa bir [CLS] token'ı eklenir; son bloktan sonra rakamın kararı onun vektöründen okunur. Bloklar GPT'ninkilerle aynıdır, ama maske yoktur.`,
        en: R`The Transformer's input is a sequence of vectors; the vectors need not come from words. The [[vit|Vision Transformer]] (2020) cuts an image into patches: a 28 × 28 MNIST digit into 49 patches of 4 × 4 pixels; each patch's 16 pixels become a token of 64 numbers through a linear layer. A [CLS] token goes in front; after the last block the digit is read from its vector. The blocks are the GPT's, but without the mask.`,
      },
      {
        tr: R`ViT her yamaya öğrenilen bir konum vektörü ekler. Konum yokken yamaların sırasını değiştirmek [CLS] sonucunu değiştirmez; her yamanın içindeki piksel sırası korunur. Bu koşuda doğruluk %97,0'dan %85,0'a düştü. GPT'nin nedensel maskesi konumlara farklı önekler gösterir; modelde açık bir token sayacı yoktur.`,
        en: R`The ViT adds a learned position vector to each patch. Without positions, permuting the patches leaves the [CLS] result unchanged while preserving pixel order within each patch. In this run accuracy fell from 97.0% to 85.0%. The GPT's causal mask exposes different prefixes; the model has no explicit token counter.`,
      },
      {
        tr: R`Bu MNIST koşularında 1.000 görüntüyle CNN %97,7, ViT %87,7 aldı; 50.000 görüntüde %99,5 ve %97,0. CNN evrişimi yakın piksellerde aynı filtreyi yeniden kullanır. ViT önce yerel yamaları kodlar, ardından dikkat yamaları birleştirir. İki koşuda mimari, parametre sayısı ve ağırlık sönümü farklıdır.`,
        en: R`In these MNIST runs, with 1,000 images the CNN scored 97.7% and ViT 87.7%; with 50,000 images they scored 99.5% and 97.0%. CNN convolution reuses a filter over nearby pixels. ViT first encodes local patches, then attention joins them. The two runs differ in architecture, parameter count and weight decay.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> 4 blok, 64 boyut, 4 başlık, 50 token (49 yama + [CLS]); 205 bin parametre. CNN 582 bin parametre.`,
      en: R`<strong>In the chapter's model:</strong> 4 blocks, 64 dimensions, 4 heads, 50 tokens (49 patches + [CLS]); 205 thousand parameters. The CNN has 582 thousand.`,
    },
  },
};

const RECAP = {
  h: { tr: "Özet: bir sonraki token, ölçekte", en: "Recap: the next token, at scale" },
  p: {
    tr: R`Transformer: dikkat (token'lar arası bilgi) + ileri beslemeli ağ (token başına işlem) + artık bağlantı + normalizasyon, üst üste. GPT bunu nedensel maskeyle bir sonraki token'ı tahmin etmek için kullanır; yazmak, bu tahmini art arda yapmaktır. Bölümün modeli 1 milyon parametre ve 16 milyon token'la Türkçeye benzeyen ama uyduran bir metin yazıyor. GPT-3'te parametre 160 bin, eğitim token'ı 18 bin kat fazla (demo); bugünkü modeller daha da büyük.`,
    en: R`The Transformer: attention (information between tokens) + a feed-forward network (work on each token) + residual connections + normalisation, stacked. A GPT uses it with a causal mask to predict the next token; writing is making that prediction again and again. The chapter's model, with 1 million parameters and 16 million tokens, writes text that looks like Turkish but makes things up. GPT-3 has 160 thousand times the parameters and 18 thousand times the training tokens (demo); today's models are larger still.`,
  },
  q: {
    tr: R`Kendinizi deneyin: (1) Artık bağlantının gradyana sunduğu kısa yolu çizin. (2) Dikkatsiz GPT'de komşu bir token değişirse tahmin değişebilir mi? (3) Açgözlü üretimde aynı bağlam tekrar ederse ne olur? (4) Konum vektörü olmadan iki ViT yamasının yerleri değişirse [CLS] ne verir?`,
    en: R`Try yourself: (1) Sketch the gradient's shortcut through a residual connection. (2) Can changing a neighbouring token affect a GPT without attention? (3) What happens if the same context repeats in greedy generation? (4) Without positions, what happens to [CLS] after swapping two ViT patches?`,
  },
  a: {
    tr: R`(1) Toplama işlemi gradyana alt katmanın yanından doğrudan bir yol açar. (2) Konumu sabit tutarsanız hayır; komşu token içeriği taşınmaz. (3) Aynı bağlamdan aynı en olası token seçilir ve bir döngü oluşabilir. (4) Konum vektörleri ve maske olmadan [CLS] sonucu aynı kalır.`,
    en: R`(1) The addition provides a direct gradient path around the sub-layer. (2) With a fixed position, no: neighbouring token content cannot flow. (3) The same context selects the same most likely token and can form a loop. (4) Without position vectors and a mask, the [CLS] result is unchanged.`,
  },
  next: {
    tr: R`Çıkış görevi. <a href="#" data-go="chat">GPT ve Sohbet</a>'te bir cevap alın. Doğrulanabilir bir iddia seçin ve <a href="retrieval.html#deneme">RAG laboratuvarı</a>nda o iddiayı destekleyen bir pasaj arayın. Pasajın hangi cümlesinin iddiayı desteklediğini gösterin. Dayanak bulamazsanız cevabın hangi kısmı açıkta kaldı?`,
    en: R`Exit task. Get an answer in <a href="#" data-go="chat">GPT and Chat</a>. Choose a claim you can check and search for evidence in the <a href="retrieval.html#deneme">RAG lab</a>. Identify the sentence that supports the claim. If you find no evidence, which part of the answer remains unsupported?`,
  },
};

type Formulas = Record<number, string | Text>;
const ORDER: [string, Section, Formulas, () => HTMLElement][] = [
  ["gt-family", S.family, {}, familyDemo],
  [
    "gt-block",
    S.block,
    {
      0: R`\begin{aligned} x &\leftarrow x + \mathrm{Attention}\big(\mathrm{LN}_1(x)\big) \\ x &\leftarrow x + \mathrm{FFN}\big(\mathrm{LN}_2(x)\big) \\ \mathrm{FFN}(x) &= W_2\,\mathrm{GELU}(W_1 x + b_1) + b_2 \end{aligned}`,
      1: R`\mathrm{LN}(x) = \gamma \odot \frac{x - \mu}{\sqrt{\sigma^2 + \varepsilon}} + \beta`,
    },
    blockDemo,
  ],
  [
    "gt-next",
    S.next,
    {
      0: R`a_{ij} = \mathrm{softmax}_j\!\left(\frac{q_i\cdot k_j}{\sqrt{d_h}} + M_{ij}\right), \qquad M_{ij} = \begin{cases} 0 & j \le i \\ -\infty & j > i \end{cases}`,
      1: R`L = -\frac{1}{T}\sum_{t=1}^{T} \log p\big(x_{t+1} \mid x_1, \dots, x_t\big)`,
    },
    nextDemo,
  ],
  [
    "gt-measure",
    S.measure,
    {
      0: {
        tr: R`\text{bit/karakter} = \frac{\sum_t -\log_2 p_t}{\text{karakter sayısı}}`,
        en: R`\text{bits per character} = \frac{\sum_t -\log_2 p_t}{\text{number of characters}}`,
      },
    },
    measureDemo,
  ],
  ["gt-tokens", S.tokens, {}, tokensDemo],
  ["gt-write", S.write, { 1: R`p_i(T) = \frac{e^{z_i/T}}{\sum_j e^{z_j/T}}` }, writeDemo],
  ["gt-facts", S.facts, {}, factsDemo],
  ["gt-layers", S.layers, {}, layersDemo],
  ["gt-pretrain", S.pretrain, {}, pretrainDemo],
  ["gt-vit", S.vit, {}, vitDemo],
];

let built = false;

function build(): void {
  const panel = $("#panel-theory") as HTMLElement;
  const c = INTRO.compare;
  const table = h(
    "table",
    { class: "yo-table yo-compare" },
    h("thead", {}, h("tr", {}, ...c.head.map((t) => h("th", { scope: "col", text: T(t) })))),
    h(
      "tbody",
      {},
      ...c.rows.map(([k, a, b]) => h("tr", {}, h("th", { scope: "row", text: T(k) }), h("td", { text: T(a) }), h("td", { text: T(b) }))),
    ),
  );
  const intro = h(
    "div",
    { class: "card t-intro pc-intro", id: "gt-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );
  const sections = ORDER.map(([id, s, formulas, demo], k) => {
    const paragraphs: (Node | null)[] = [];
    s.p.forEach((p, i) => {
      paragraphs.push(html("p", {}, p));
      const f = formulas[i];
      if (f) paragraphs.push(formula(typeof f === "string" ? f : T(f)));
    });
    paragraphs.push(html("div", { class: "in-model" }, s.model));
    return sectionCard(id, k + 1, s.h, paragraphs, demo(), null);
  });
  const recap = h(
    "div",
    { class: "card t-intro", id: "gt-recap" },
    h(
      "div",
      { class: "t-intro-text" },
      h("h2", { text: T(RECAP.h) }),
      html("p", {}, RECAP.p),
      scaleDemo(),
      html("p", {}, RECAP.q),
      h("details", { class: "t-answers" }, h("summary", { text: T({ tr: "Cevaplar", en: "Answers" }) }), html("p", {}, RECAP.a)),
      html("p", {}, RECAP.next),
      nextChapterCard(),
    ),
  );
  panel.replaceChildren(intro, ...sections, recap);
  built = true;
}

/** The section at the top of the screen and where it stands, so that a language switch keeps the reading place. */
function readingPlace(): { id: string; top: number } | null {
  const panel = $("#panel-theory") as HTMLElement | null;
  if (!panel || panel.hidden) return null;
  const topbar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-h")) || 59;
  let anchor: HTMLElement | null = null;
  for (const el of panel.querySelectorAll<HTMLElement>(":scope > [id]")) {
    if (el.getBoundingClientRect().top <= topbar + 40) anchor = el;
    else break;
  }
  return anchor ? { id: anchor.id, top: anchor.getBoundingClientRect().top } : null;
}

document.addEventListener("DOMContentLoaded", build);
document.addEventListener("lang-change", () => {
  if (!built) return;
  const place = readingPlace();
  build();
  const anchor = place && document.getElementById(place.id);
  if (anchor) window.scrollBy({ top: anchor.getBoundingClientRect().top - place.top, behavior: "instant" });
});
