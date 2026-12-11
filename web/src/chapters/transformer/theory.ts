/**
 * Chapter 8, Theory tab: ten sections in two sessions (1–5: a GPT itself; 6–10: reading it and its place), each
 * next to a live demo (theory-demos.ts).
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a glossary term.
 * Every number was measured with this chapter's code (Transformer_Corpus.py, ViT_MNIST.py and their twin on the
 * page; see plans/2026-12-11_transformer.md); the demos compute theirs live or read Python's from the data file.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { T } from "./page.ts";
import {
  blockDemo,
  factsDemo,
  familyDemo,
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
      tr: R`Sayfadaki sayılar bölümün koduyla hesaplandı: Python'da Transformer_Corpus.py ve ViT_MNIST.py, tarayıcıda onların eşi. Eş, Python'un eğittiği modelleri aynı sayılarla çalıştırır ve aynı tohumla aynı metni yazar. Bölüm iki oturuma bölünebilir: 1–5. kısımlar bir GPT'nin kendisi (blok, sonraki token, ölçmek, token'lar, yazmak), 6–10. kısımlar onu okumak ve yerini görmek (uydurma, katmanlar, aileler, ön eğitim, görüntüler).`,
      en: R`The numbers on the page were computed with the chapter's code: Transformer_Corpus.py and ViT_MNIST.py in Python, and their twin in the browser. The twin runs the models Python trained with the same numbers and writes the same text with the same seed. The chapter can be split into two sessions: sections 1–5 are a GPT itself (the block, the next token, measuring, tokens, writing), sections 6–10 reading it and seeing its place (making things up, the blocks, the families, pretraining, images).`,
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
        { tr: "sonraki token (yalnızca geçmişe bakar)", en: "the next token (looks only back)" },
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
        tr: R`Bir Transformer bloğu iki alt katmandan oluşur. İlki 7. bölümün öz-dikkati: her token öncekilere bakar ve onlardan bilgi toplar. İkincisi bir [[feed-forward|ileri beslemeli ağ]]: 2. bölümün MLP'si, her token'ın vektöründe ayrı ayrı çalışır (128 sayı → 512 nöron, GELU → 128 sayı). Dikkat token'lar arasında bilgi taşır; ileri beslemeli ağ her token'ın topladığını işler.`,
        en: R`A Transformer block has two sub-layers. The first is chapter 7's self-attention: every token looks at the ones before it and gathers from them. The second is a [[feed-forward|feed-forward network]]: chapter 2's MLP, working on every token's vector alone (128 numbers → 512 neurons, GELU → 128 numbers). Attention carries information between tokens; the feed-forward network works on what each token gathered.`,
      },
      {
        tr: R`İki parça daha bloğu ayakta tutar. [[residual-connection|Artık bağlantı]]: alt katman vektörü değiştirmez, ona ekler; bloklar boyunca akan bu vektöre artık akış (residual stream) denir. [[layer-norm|Katman normalizasyonu]]: her vektörü ortalaması 0, varyansı 1 olacak biçimde ölçekler, sonra öğrenilen bir kazançla çarpar ve bir kayma ekler. GPT-2'den beri normalizasyon alt katmandan önce yapılır; 2017'nin düzeninde sonraydı.`,
        en: R`Two more parts hold the block together. The [[residual-connection|residual connection]]: a sub-layer does not replace the vector, it adds to it; the vector that flows through the blocks is called the residual stream. [[layer-norm|Layer normalisation]]: it scales every vector to mean 0 and variance 1, then multiplies by a learned gain and adds a shift. Since GPT-2 the normalisation comes before the sub-layer; in the 2017 order it came after.`,
      },
      {
        tr: R`Her parçanın işini görmek için aynı model, bir parçası eksik olarak eğitildi (demo). Artık bağlantı olmadan dört blok öğrenemiyor: 3,08 bit/karakter, yalnızca token sıklığını bilen bir modelin düzeyi (bölümün modeli 1,72); yazdığı bir rakam ve virgül yığını. Dikkat olmadan model 2,04 bite, ileri beslemeli ağ olmadan 1,82 bite kötüleşiyor. Normalizasyonsuz model ise biraz daha iyi bile çıktı (1,70): dört blokluk bir modelde normalizasyon gerekmiyor. Onu vazgeçilmez yapan derinlik: onlarca bloklu modellerde eğitimi kararlı tutar.`,
        en: R`To see what each part does, the same model was trained with one part missing (demo). Without residual connections four blocks do not learn: 3.08 bits per character, the level of a model that only knows how frequent each token is (the chapter's model gets 1.72); what it writes is a heap of digits and commas. Without attention the model gets worse, 2.04 bits; without the feed-forward network 1.82. The model without normalisation even came out slightly better (1.70): a model of four blocks does not need it. Depth is what makes it indispensable: in models of dozens of blocks it keeps training stable.`,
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
        tr: R`GPT'nin görevi basittir: bir metnin şimdiye kadarki token'larından bir sonrakini tahmin etmek. Bunun için her token yalnızca kendinden öncekilere bakmalıdır; sonrakileri görseydi tahmin edeceği token'ı oradan kopyalardı. [[causal-mask|Nedensel maske]] bunu sağlar: dikkat skorlarında geleceğe düşen yerlere softmax'tan önce \(-\infty\) eklenir, ağırlıkları sıfır olur.`,
        en: R`A GPT's task is simple: from the tokens of a text so far, predict the next one. For that every token must look only at the ones before it; if it saw the later ones, it would copy the token it should predict from there. The [[causal-mask|causal mask]] makes sure of this: \(-\infty\) is added to the scores of the future places before the softmax, so their weights are zero.`,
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
        tr: R`Eski ve dürüst bir rakip, sayarak kurulan [[n-gram|n-gram]] modelleridir: bir token'ın olasılığı, eğitim metninde önceki bir ya da iki token'dan sonra ne sıklıkla geldiğidir (az görülen durumlar için Kneser–Ney yumuşatmasıyla). Aynı token'larla tekli model 3,07, ikili 2,05, üçlü 1,87 bit/karakter alıyor; GPT 1,72. Dikkatsiz GPT (2,04) ikili modelin düzeyinde: her token yalnızca kendini görünce model, önceki token'a bakan bir sayım modelinden fazlasını bilemez.`,
        en: R`An old and honest rival is the [[n-gram|n-gram]] model built by counting: a token's probability is how often it came after the one or two tokens before it in the training text (with Kneser–Ney smoothing for what was seen rarely). With the same tokens the unigram model gets 3.07, the bigram 2.05, the trigram 1.87 bits per character; the GPT 1.72. The GPT without attention (2.04) is at the bigram's level: when every token sees only itself, the model cannot know more than a counting model that looks at the token before.`,
      },
      {
        tr: R`GPT bağlamın ne kadarını kullanıyor? Bir pencerenin ilk token'ında kayıp 4,87 nat, 17. token'da (öncesinde 16 token varken) 3,77; sonrası pek düşmüyor (demo). Model en çok en yakın 10–16 token'a dayanıyor: küçük bir model ve 430 bin token'lık bir derlem için şaşırtıcı değil.`,
        en: R`How much of the context does the GPT use? At a window's first token the loss is 4.87 nats, at the 17th (with 16 tokens before it) 3.77; after that it hardly falls (demo). The model mostly leans on the nearest 10–16 tokens: no surprise for a small model and a corpus of 430 thousand tokens.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> eğitim metni 432.506 token, test metni 129.382 token (45 belge, 407.887 karakter). Kayıp ve bit, sayfadaki modelle (ağırlıkları 8 bit) hesaplandı.`,
      en: R`<strong>In the chapter's model:</strong> the training text is 432,506 tokens, the test text 129,382 (45 documents, 407,887 characters). Loss and bits were computed with the page's model (weights in 8 bits).`,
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
        tr: R`Modelin yazdığı metin Türkçeye ve inşaat mühendisliğine benzer: doğru ekler, alanın terimleri, "= sayı birim" biçimi. Ama anlamı yoktur ve sayıları uydurmadır. "C30 betonda fck =" başlangıcından 20 kez yazdırın (demo): 20 farklı sayı geliyor, hiçbiri 30 değil. Derlemde "fck = 30" bir kez yazıyor.`,
        en: R`The text the model writes looks like Turkish and like civil engineering: the right suffixes, the field's terms, the form "= number unit". But it has no meaning and its numbers are made up. Let it write 20 times from "C30 betonda fck =" (demo): 20 different numbers come, none of them 30. The corpus says "fck = 30" once.`,
      },
      {
        tr: R`Neden? 432 bin token'lık metinde her olgu bir ya da birkaç kez geçer. Model eğitim metnini 38 kez okudu, yani böyle bir olguyu ancak birkaç düzine kez gördü; bir milyon parametre bu kadar tekil bilgiyi saklamaya yetmez. Model biçimi ve sık kalıpları öğrendi, tek tük geçen olguyu öğrenmedi. Büyük dil modelleri çok daha fazlasını ezberler, ama sorun ölçekle kaybolmaz: az geçen bir olgu sorulduğunda akıcı ve yanlış bir cevap yazabilirler. Buna [[hallucination|uydurma]] (halüsinasyon) denir; doğrulamak 13. haftanın konusu.`,
        en: R`Why? In 432 thousand tokens of text each fact occurs once or a few times. The model read the training text 38 times, so it saw such a fact only a few dozen times; a million parameters cannot keep so many single facts. The model learned the form and the frequent patterns, not the fact that appears only here and there. Large language models remember far more, but the problem does not go away with scale: asked about a rare fact they can write a fluent, wrong answer. This is called [[hallucination|hallucination]] (making things up); checking it is the subject of week 13.`,
      },
      {
        tr: R`Ezber ayrı bir sorudur. Üretim sekmesindeki arama, yazılan metnin 8 token'lık parçalarının eğitim metninde aynen geçip geçmediğine bakar: bu model çoğunlukla kopyalamıyor, gördüğü parçaları yeni biçimde birleştiriyor.`,
        en: R`Memory is a separate question. The search in the Generate tab checks whether the written text's runs of 8 tokens stand word for word in the training text: this model mostly does not copy, it puts pieces it saw together in new ways.`,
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
        tr: R`Bölümün modeli kopyalamıyor: rastgele token'lardan bir dizi iki kez yazılınca ikinci kopyanın kaybı düşmüyor (13,7 ve 13,7 nat). Eğitim sekmesindeki oyuncak bunu küçük ölçekte gösterir: iki katmanlı model uzun bir duraklamadan sonra kopyalamayı birden öğrenir, tek katmanlı öğrenemez. Büyük modellerin bir metne verilen örneklerden öğrenmesinin (bağlam içi öğrenme) ilk adımı bu başlıklardır.`,
        en: R`The chapter's model does not copy: when a run of random tokens is written twice, the second copy's loss does not fall (13.7 and 13.7 nats). The toy in the Training tab shows it at a small scale: the two-layer model learns to copy all at once after a long plateau, the one-layer model cannot. These heads are the first step of large models learning from examples given in a text (in-context learning).`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> 4 blok × 4 başlık. Katmanlar sekmesi her birinin haritasını ve logit lens'i bütün metin için gösterir.`,
      en: R`<strong>In the chapter's model:</strong> 4 blocks × 4 heads. The Layers tab shows each one's map, and the logit lens for the whole text.`,
    },
  },
  family: {
    h: { tr: "Kodlayıcı, kod çözücü ve ikisi birden", en: "Encoder, decoder, and both" },
    p: [
      {
        tr: R`Aynı blokla üç aile kurulur; farkları maskelerdedir (demo). [[encoder-decoder|Kodlayıcıda]] (BERT, 2018) her token iki yanını görür: 7. bölümün katmanı böyleydi; boşluk doldurarak eğitilir, metni anlamaya ve sınıflandırmaya uygundur. Kod çözücüde (GPT, 2018) her token yalnızca öncekileri görür; bir sonraki token'ı tahmin ederek eğitilir ve yazabilir.`,
        en: R`Three families are built from the same block; they differ in their masks (demo). In an [[encoder-decoder|encoder]] (BERT, 2018) every token sees both sides: chapter 7's layer was like that; it is trained by filling blanks and is suited to understanding and classifying text. In a decoder (GPT, 2018) every token sees only the ones before; it is trained by predicting the next token and can write.`,
      },
      {
        tr: R`2017'nin asıl Transformer'ı ikisini birden kullanır: bir kodlayıcı kaynak cümleyi (örneğin Türkçe) okur, bir kod çözücü hedef cümleyi (İngilizce) yazar. Kod çözücünün her bloğunda bir dikkat daha vardır, [[cross-attention|çapraz dikkat]]: sorgular kod çözücüden, anahtarlar ve değerler kodlayıcıdan gelir. Bu bölümde çeviri modeli eğitilmedi: derlemin 30 çevrilmiş belgesi bir çeviri modeline yetmez.`,
        en: R`2017's original Transformer uses both: an encoder reads the source sentence (say Turkish), a decoder writes the target sentence (English). Every block of the decoder has one more attention, [[cross-attention|cross-attention]]: the queries come from the decoder, the keys and values from the encoder. No translation model was trained in this chapter: the corpus's 30 translated documents are not enough for one.`,
      },
      {
        tr: R`Bugün sohbet eden büyük modellerin çoğu yalnızca kod çözücüdür: soruyu da cevabı da aynı akışta okur ve yazar.`,
        en: R`Most large models that chat today are decoders only: they read the question and write the answer in the same stream.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> yalnızca kod çözücü (nedensel maske). Bloğun kodu ViT'de maskesiz, yani kodlayıcı olarak kullanılıyor.`,
      en: R`<strong>In the chapter's model:</strong> a decoder only (causal mask). The block's code is used without the mask, as an encoder, in the ViT.`,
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
        tr: R`Dürüst bir not: 7. bölümdeki dal sınıflandırıcısı 6. bölümün kelime vektörlerinin düz ortalamasıyla %60,6 alıyordu. Bu küçük GPT'nin temsili konudan çok sırayı ve dilbilgisini taşıyor. Milyarlarca kelimeyle eğitilmiş bir Türkçe BERT bu işte çok daha iyidir.`,
        en: R`An honest note: chapter 7's branch classifier got 60.6% with the plain average of chapter 6's word vectors. This small GPT's representation carries order and grammar more than topic. A Turkish BERT trained on billions of words is far better at this job.`,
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
        tr: R`Sıra burada yerdir: her yamaya öğrenilen bir konum vektörü eklenir. Konum vektörleri olmadan yamalar bir küme olur ve doğruluk %97,0'dan %85,0'a düşer. GPT'de konumların yokluğu az fark ediyordu (1,72 yerine 1,81 bit), çünkü nedensel maske sırayı zaten veriyordu: her token kaç token gördüğünü bilir.`,
        en: R`Here the order is the place: a learned position vector is added to every patch. Without position vectors the patches become a set and the accuracy falls from 97.0% to 85.0%. In the GPT the missing positions made little difference (1.81 bits instead of 1.72), because the causal mask gives the order already: every token knows how many tokens it sees.`,
      },
      {
        tr: R`3. bölümün CNN'iyle aynı görüntülerle karşılaştırınca (ViT sekmesi): 1.000 görüntüde CNN %97,7, ViT %87,7; 50.000 görüntüde %99,5 ile %97,0. CNN'in evrişimi "yakın pikseller birlikte önemlidir" varsayımını hazır getirir; ViT bunu veriden öğrenmek zorundadır. ViT makalesinde ViT ancak yüz milyonlarca görüntüyle CNN'leri geçmişti.`,
        en: R`Compared with chapter 3's CNN on the same images (ViT tab): with 1,000 images the CNN gets 97.7%, the ViT 87.7%; with 50,000, 99.5% against 97.0%. The CNN's convolution brings the assumption "nearby pixels matter together" ready-made; the ViT has to learn it from the data. In the ViT paper the ViT beat CNNs only with hundreds of millions of images.`,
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
    tr: R`Kendinizi deneyin: (1) Artık bağlantı olmayınca dört blok neden öğrenemiyor? (2) Dikkatsiz bir GPT neden ikili sayım modeline döner? (3) Sıcaklık 0'da yazılan metin neden döngüye girer? (4) Konum vektörleri ViT'de neden GPT'dekinden önemli?`,
    en: R`Try yourself: (1) Why do four blocks not learn without residual connections? (2) Why does a GPT without attention become a bigram counting model? (3) Why does the text written at temperature 0 fall into a loop? (4) Why do position vectors matter more in the ViT than in the GPT?`,
  },
  a: {
    tr: R`(1) Her alt katman vektörü baştan yazar; başlangıçta rastgele olan dört katmandan geçen sinyal ve gradyan bozulur. Artık bağlantıyla girdi kaybolmaz, gradyan doğrudan geri akar. (2) Her token yalnızca kendi vektörünü görür; bir sonraki token'ı yalnızca şimdiki token'dan tahmin edebilir, ikili modelin yaptığı da budur. (3) En olası token her adımda aynı bağlamda aynıdır; metin bir kez kendini tekrarlayınca bağlam da tekrar eder. (4) ViT'de maske yok: konumlar olmadan yamalar bir kümedir. GPT'de nedensel maske her token'a kaç token gördüğünü zaten söyler.`,
    en: R`(1) Every sub-layer writes the vector anew; through four layers that start random, the signal and the gradient fall apart. With residual connections the input is not lost and the gradient flows straight back. (2) Every token sees only its own vector; it can predict the next token from the current one only, which is what a bigram model does. (3) The most likely token is the same in the same context; once the text repeats itself, the context repeats too. (4) The ViT has no mask: without positions the patches are a set. In the GPT the causal mask already tells every token how many tokens it sees.`,
  },
  next: {
    tr: R`Öğrenme yolunun son bölümü buydu. 13. hafta büyük dil modellerini ele alır: ön eğitimin ölçeği, talimat ayarı, insan geri bildirimi, RAG ve uydurmayı denetlemek.`,
    en: R`This was the last chapter of the learning path. Week 13 is about large language models: the scale of pretraining, instruction tuning, human feedback, RAG and checking what they make up.`,
  },
};

type Formulas = Record<number, string | Text>;
const ORDER: [string, Section, Formulas, () => HTMLElement][] = [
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
  ["gt-family", S.family, {}, familyDemo],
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
