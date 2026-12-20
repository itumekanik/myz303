/**
 * Chapter 8, Theory tab: seven sections from the original Encoder-Decoder architecture to blocks,
 * causal masking, measuring, BPE tokens, pretraining and ViT, each next to a live demo (theory-demos.ts).
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a glossary term.
 * Every number was measured with this chapter's code (Transformer_Corpus.py, ViT_MNIST.py and their twin on the
 * page; see plans/2026-12-11_transformer.md); the demos compute theirs live or read Python's from the data file.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { familyDemo } from "./architecture-demo.ts";
import { T } from "./lab.ts";
import { blockDemo, measureDemo, nextDemo, pretrainDemo, scaleDemo, tokensDemo, vitDemo } from "./theory-demos.ts";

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
      tr: R`İlk durak <a href="#" data-go="theory:gt-family">2017'nin çeviri modeli</a>: Kodlayıcı–Kod Çözücü mimarisinde hedef parçasının hangi bilgiyi okuyabildiğini izleyin ve GPT ile BERT'e geçin. Ardından <a href="#" data-go="inside">İç yapı</a>'da tek bir bloğu sayı sayı açın, <a href="#" data-go="vit">ViT</a>'te aynı blokların rakam görüntülerini nasıl okuduğunu görün. <b>6 sekmenin haritası:</b> <i>Teori → İç yapı → ViT</i> mimari çekirdektir; <i>Matematik</i>, <i>Kodlama</i> ve <i>Alıştırma</i> derinleşmek içindir. Metin üretimi, sohbet ince ayarı (SFT), katman röntgeni ve canlı GPT eğitimi bir sonraki durak olan <a href="gpt.html">Bölüm 9: GPT</a>'de odaklanmıştır.`,
      en: R`Start with <a href="#" data-go="theory:gt-family">the 2017 translation model</a>: watch which source and target pieces stay visible, then switch to GPT and BERT. Next, open one block number by number in <a href="#" data-go="inside">Inside</a> and see the same blocks read digit images in <a href="#" data-go="vit">ViT</a>. <b>Map of the 6 tabs:</b> <i>Theory → Inside → ViT</i> form the architectural core; <i>Math</i>, <i>Coding</i> and <i>Practice</i> go deeper. Full text generation, SFT chat, layer inspection (logit lens) and live GPT training live next door in <a href="gpt.html">Chapter 9: GPT</a>.`,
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
        { tr: "6.775 kelime + [UNK] ve [MASK]", en: "6,775 words + [UNK] and [MASK]" },
        { tr: "2.171 token, [DOC] ve [?] dahil", en: "2,171 tokens including [DOC] and [?]" },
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
        tr: R`Bir Transformer bloğu iki alt katmandan oluşur. İlki 7. bölümün öz-dikkati: GPT'de her konum kendi token'ından ve solundakilerden bilgi toplar. İkincisi bir [[feed-forward|ileri beslemeli ağ]]: 2. bölümün [[mlp|MLP]]'si her token'ın vektöründe ayrı ayrı çalışır; önce vektörü 4 kat geniş bir çalışma masasına açar (128 → 512 nöron, [[gelu|GELU]] aktivasyonu), sonra tekrar 128 sayıya indirir. Dikkat token'lar arasında bilgi taşır; ileri beslemeli ağ her token'ın topladığını kendi içinde işler.`,
        en: R`A Transformer block has two sub-layers. The first is chapter 7's self-attention: in GPT, each position gathers information from its own token and those to its left. The second is a [[feed-forward|feed-forward network]]: chapter 2's [[mlp|MLP]] running independently on each token, first expanding the vector 4× onto a wider workbench (128 → 512 neurons with [[gelu|GELU]]), then projecting back to 128. Attention moves information between tokens; the feed-forward network processes what each token gathered.`,
      },
      {
        tr: R`[[residual-connection|Artık bağlantı]] alt katmanın çıktısını giriş vektörüne ekler; bloklar boyunca taşınan bu vektör <b>artık akıştır</b> (gradyan için kesintisiz bir otoyol açar). [[layer-norm|Katman normalizasyonu]] (LayerNorm), Bölüm 3'teki [[batchnorm|BatchNorm]]'dan farklı olarak başka örneklere değil <b>yalnızca tek bir token'ın kendi 128 sayısına</b> bakarak ortalamayı 0, standart sapmayı 1 yapar ve öğrenilen γ, β ile ölçekler — böylece batch boyutundan ve cümle uzunluğundan bağımsız çalışır. Bu model ile GPT-2 normalizasyonu alt katmandan önce (Pre-LN), 2017 Transformer'ı sonra uygular.`,
        en: R`A [[residual-connection|residual connection]] adds each sub-layer's output back onto its input; this vector flowing through the blocks is the <b>residual stream</b> (opening a clean gradient highway). Unlike chapter 3's [[batchnorm|BatchNorm]], [[layer-norm|Layer normalisation]] (LayerNorm) normalises <b>each token's own 128 numbers independently</b> of the rest of the batch or sequence length, then applies learned γ and β. This model and GPT-2 apply LayerNorm before each sub-layer (Pre-LN); the 2017 Transformer applied it after.`,
      },
      {
        tr: R`Demodaki tek tohumlu eğitimlerde artık bağlantısız model 3,08 bit/karakterle token sıklığına dayanan sayım modeline yakın kaldı. Dikkatsiz model 2,04, ileri beslemesiz model 1,82 aldı. Normalizasyonsuz eğitim 1,70, ana eğitim 1,72 verdi — 4 bloklu bu kadar sığ bir ağda normalizasyonsuz eğitim ayakta kalabiliyor, oysa onlarca katmanlı büyük modellerde normalizasyon olmadan eğitim hızla patlar (yakın farkı sınamak için birkaç tohum gerekir).`,
        en: R`In the demo's single-seed runs, removing residual connections gave 3.08 bits per character, close to the token-frequency baseline. Removing attention gave 2.04 and removing the feed-forward network gave 1.82. The run without normalisation gave 1.70 versus 1.72 in the main run — a shallow 4-block network can survive without normalisation, whereas deep models with dozens of blocks diverge quickly without it (testing that small gap would take several seeds).`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> 4 blok, her blokta 4 kafalı dikkat (128 boyut) ve 512 nöronlu bir ileri beslemeli ağ: 793 bin parametre; token vektörleri 278 bin daha. Token vektörleri girişte √128 ile büyütülüp sinüs konum kodları eklenir (2017 makalesinin düzeni: böylece [−1, 1] aralığındaki konum sinyali kelime vektörünü bastırmaz).`,
      en: R`<strong>In the chapter's model:</strong> 4 blocks, each with 4-head attention (128 dimensions) and a feed-forward network of 512 neurons: 793 thousand parameters; the token vectors 278 thousand more. Token vectors are scaled by √128 before adding sine position codes (the 2017 paper's convention so the [−1, 1] position signal does not drown out the token embedding).`,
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
        tr: R`Dört token alın. Girdi [A, B, C], hedef [B, C, D] olsun. İlk konum yalnız A’yı görüp B’yi tahmin eder. İkincisi A ve B’yi görüp C’yi tahmin eder. Sonuncusu üçünü görüp D’yi tahmin eder. Eğitimde bu üç tahmini aynı anda hesaplayabiliriz. Aynı kuralla akıştan alınan 129 ardışık token, 128 girdi konumu ve 128 hedef verir.`,
        en: R`Take four tokens. Use [A, B, C] as inputs and [B, C, D] as targets. The first position sees only A and predicts B. The second sees A and B and predicts C. The last sees all three and predicts D. Training can compute these three predictions in parallel. The same shift turns 129 consecutive tokens from the stream into 128 input positions and 128 targets.`,
      },
      {
        tr: R`Eğitimde model doğru token'ları görür, kendi tahminlerini değil. Yazarken ise her yazdığı token bir sonraki adımın girdisi olur: bir hata sonraki adımlara taşınır. Dikkat katmanı sırayı kendiliğinden bilmediği için 2017 Transformer'ı her \(t\) konumuna farklı frekanslarda sinüs ve kosinüs dalgalarından oluşan sabit bir <b>konum kodlaması (PE)</b> ekler; böylece yakın ve uzak konumlar vektör uzayında ayırt edilir (GPT-2 ve ViT bunun yerine öğrenilen konum vektörleri kullanır).`,
        en: R`In training the model sees the right tokens, not its own guesses. When it writes, every token it writes becomes the input of the next step: a mistake is carried on. Because attention is order-agnostic by itself, the 2017 Transformer adds a fixed <b>sinusoidal positional encoding (PE)</b> of multi-frequency sine and cosine waves to each position \(t\) so relative distances stay distinguishable (GPT-2 and ViT use learned position vectors instead).`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> bir eğitim adımı 32 pencere × 128 token = 4.096 tahmin; 4.000 adım 16,4 milyon tahmin, eğitim metninin 38 katı. Skorlar \(\sqrt{d_h} = \sqrt{32}\) ile bölünür: her kafa 128 sayının 32'siyle bakar. Nedensel üretim ve canlı eğitim akışlarını <a href="gpt.html">Bölüm 9: GPT</a>'de, çift yönlü maskesiz kodlayıcıyı <a href="bert.html">Bölüm 10: BERT</a>'te ayrıntılı inceleyeceğiz.`,
      en: R`<strong>In the chapter's model:</strong> a training step is 32 windows × 128 tokens = 4,096 predictions; 4,000 steps are 16.4 million, 38 times the training text. The scores are divided by \(\sqrt{d_h} = \sqrt{32}\): every head looks with 32 of the 128 numbers. We explore causal generation and live training in depth in <a href="gpt.html">Chapter 9: GPT</a>, and bidirectional unmasked encoders in <a href="bert.html">Chapter 10: BERT</a>.`,
    },
  },
  measure: {
    h: { tr: "Bir dil modelini ölçmek", en: "Measuring a language model" },
    p: [
      {
        tr: R`Bir [[language-model|dil modelinin]] kaybı doğru token'a verdiği olasılığın eksi doğal logaritmasıdır (birimi <b>nat</b>; \(1\text{ nat} = 1/\ln 2 \approx 1{,}44\text{ bit}\)). Test belgelerinde bölümün GPT'sinin ortalama kaybı 3,77 nat; [[perplexity|şaşkınlık]] \(e^{3{,}77} \approx 43\): model her adımda sanki 43 eşit olasılıklı token arasında kararsız. Ama bu sayı token'lara bağlıdır: daha büyük parçalarla her token daha çok şey taşır ve kayıp büyür. Token'ları farklı modelleri adil karşılaştırmak için kaybı karakter başına bite çeviririz.`,
        en: R`A [[language-model|language model]]'s loss is minus the natural log of the probability it gave the right token (in <b>nats</b>; \(1\text{ nat} = 1/\ln 2 \approx 1.44\text{ bits}\)). On the test documents the chapter's GPT has a mean loss of 3.77 nats; its [[perplexity|perplexity]] is \(e^{3.77} \approx 43\), as if torn between 43 equally likely tokens at each step. Because larger token pieces carry more information per step, comparing different tokenizers fairly requires converting loss to bits per character.`,
      },
      {
        tr: R`[[n-gram|N-gram]] sayım modeli bir token'ın önceki bir veya iki token'dan sonra ne sıklıkla geldiğini ölçer. Aynı test hedeflerinde tekli sayım 3,074, ikili 2,051, üçlü 1,869 ve sayfanın GPT'si 1,723 bit/karakter aldı. Pencere yenilendiğinde bütün modellerin geçmiş girdisi de yenilenir. Dikkatsiz GPT'nin 2,038 sonucu ikili sayıma yakın. Dikkat kaldırıldığında komşuların içeriği taşınamaz, ama tahmin hâlâ token kimliğine ve konum girdisine bağlı olabilir.`,
        en: R`An [[n-gram|n-gram]] counting model measures how often a token followed the previous one or two tokens. On the same test targets, unigram, bigram, trigram and the page GPT scored 3.074, 2.051, 1.869 and 1.723 bits per character. At each new window all models start with a fresh input context. The no-attention GPT's 2.038 is close to the bigram. Removing attention removes information flow from neighbours, while the prediction can still depend on token identity and the position input.`,
      },
      {
        tr: R`<b>Daha uzun bağlam tahmini kolaylaştırır:</b> model metnin başında tek token görürken zorlanır, ilerledikçe cümleyi ve konuyu tanıyıp daha doğru tahmin yapar. Grafikte her sütun farklı hedeflerin ortalamasıdır; bağlam uzunluğunun saf etkisini görmek için altta aynı 250 test hedefini farklı önek uzunluklarıyla yeniden puanladık.`,
        en: R`<b>Longer context makes prediction easier:</b> the model struggles with just one visible token at the start of a window, then sharpens as the sentence unfolds. Because each column averages different targets, the probe below isolates context length cleanly by scoring the exact same 250 test targets under shorter and longer prefixes.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> eğitim akışı 432.506 token, test akışı 129.382 token (45 belge, normalize edilmiş 407.887 karakter). <a href="gpt.html#uretim">Bölüm 9 (GPT) Üretim</a> sekmesindeki canlı puanlama iki modelde aynı hedefleri kullanır.`,
      en: R`<strong>In the chapter's model:</strong> the training stream has 432,506 tokens and the test stream 129,382 (45 documents, 407,887 normalised characters). Live scoring in <a href="gpt.html#uretim">Chapter 9 (GPT) Generate</a> uses the same targets for both models.`,
    },
  },
  tokens: {
    h: { tr: "Token'lar: boşluk da metnin parçası", en: "Tokens: the space is part of the text" },
    p: [
      {
        tr: R`6. bölümün [[bpe|BPE]]'si yalnızca kelimelerin harflerini birleştirdi; noktalama ve rakamlar atılmıştı. Metin yazacak bir model ise boşluğu, noktalamayı, rakamları da yazmalıdır. GPT-2'ninkine benzer bir yol: metin önce kaba parçalara bölünür (bir harf dizisi, tek bir rakam, bir noktalama dizisi, satır sonları) ve önündeki tek boşluk parçaya katılır: <code>▁kiriş</code> (ekrandaki kutularda bu öndeki boşluk <code>·kiriş</code> olarak da görünür). Rakamları tek tek tutmak bu bölümün seçimi: GPT-2 rakam dizilerini bir arada bırakıp birleştirir, LLaMA gibi modeller tek tek keser. Sonra 6. bölümün BPE algoritması bu parçaların içinde birleştirir; birleştirmeler parça sınırını geçmez.`,
        en: R`Chapter 6's [[bpe|BPE]] only merged the letters of words; punctuation and digits were dropped. A model that is to write text must also write spaces, punctuation and digits. Much like GPT-2, text is first split into rough pieces (letters, a single digit, punctuation, line breaks) and a single leading space attaches to the piece: <code>▁kiriş</code> (shown compactly as <code>·kiriş</code> in token chips). Keeping digits one by one is this chapter's choice (GPT-2 merges multi-digit runs; LLaMA splits digits singly). Then chapter 6's BPE merges inside each piece without crossing boundaries.`,
      },
      {
        tr: R`Sözlükte 169 karakter, 2.000 birleşik parça ve iki özel işaret var. Toplam 2.171 token eder. [DOC] bir belgenin başını gösterir. Yeni bir kelime bilinen karakterlerden oluşuyorsa model onu küçük parçalara ayırabilir. Eğitimde görmediği her karakterin yerine [?] koyar. Aşağıdaki metne bir emoji ekleyip deneyin. Rakamlar ayrı kalır, “30” iki token eder. Büyük harfler de korunur.`,
        en: R`The vocabulary has 169 characters, 2,000 merged pieces and two special markers, for 2,171 tokens in total. [DOC] marks the start of a document. A new word made of known characters can be split into smaller pieces. Each character unseen in training becomes [?]. Try adding an emoji to the text below. Digits stay separate, so “30” takes two tokens. Capital letters are preserved.`,
      },
      {
        tr: R`Kaç birleştirme seçmeli? Birleştirme olmadan (karakter token'ları) bir kelime ortalama 7,5 token'a bölünür; diziler uzar ve model 1,91 bit/karakterde kalır. 4.000 birleştirmede ise sözlük bu derlem için fazla büyür ve nadir parçalar az görülür (1,75). Bu derlemde en iyi denge 2.000 birleştirmedir (1,72; demo). Büyük modellerin sözlükleri on binlerce token'dır, çünkü milyarlarca kelimelik derlemlerle eğitilirler.`,
        en: R`How many merges? Without merges (character tokens) a word is 7.5 tokens on average, the sequences are long and the model stays at 1.91 bits; at 4,000 merges the vocabulary grows large for this corpus and rare pieces are seen little (1.75). On this corpus 2,000 merges is the best (1.72; demo). Large models have vocabularies of tens of thousands of tokens, because their texts have billions of words.`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> eğitim metni 1,35 milyon karakter, 179 bin kelime, 432 bin token: kelime başına 2,4 token.`,
      en: R`<strong>In the chapter's model:</strong> the training text is 1.35 million characters, 179 thousand words, 432 thousand tokens: 2.4 tokens per word.`,
    },
  },
  family: {
    h: { tr: "2017'de çeviri, 2018'de GPT ve BERT", en: "Translation in 2017, GPT and BERT in 2018" },
    p: [
      {
        tr: R`“Kolon yükü taşır.” cümlesini İngilizceye çevirelim. Türkçe cümle <strong>kaynak</strong>, İngilizce çeviri <strong>hedef</strong>. [[encoder-decoder|Kodlayıcı]] daha ilk adımda “taşır” dahil bütün kaynağı okur. Kod çözücü hedef tarafında önce yalnız [BAŞLA] işaretini görür. Bir adım ilerleyince [BAŞLA] ve “The” görünür, sıradaki hedef “column”dır. Hedefin o ana kadar görünen kısmına <strong>önek</strong> denir.`,
        en: R`Translate “Kolon yükü taşır.” into English. The Turkish sentence is the <strong>source</strong> and the English translation is the <strong>target</strong>. The [[encoder-decoder|encoder]] reads the entire source, including “taşır” (carries), from the start. On the target side the decoder initially sees only [START]. One step later it sees [START] and “The”, and the next target is “column”. The part of the target visible so far is called the <strong>prefix</strong>.`,
      },
      {
        tr: R`İki akış [[cross-attention|çapraz dikkatte]] buluşur: sorgular (\(Q_{\text{dec}}\)) yazmakta olan kod çözücüden, anahtarlar ve değerler (\(K_{\text{enc}}, V_{\text{enc}}\)) ise kodlayıcının bütün kaynak temsillerinden gelir. Şemayı bir adım ilerletin; hedef önekinin uzadığını, kaynak temsillerinin ise her adımda erişilebilir kaldığını görün. <a href="https://arxiv.org/abs/1706.03762">Vaswani ve arkadaşları, 2017</a>.`,
        en: R`The two streams meet in [[cross-attention|cross-attention]]: queries (\(Q_{\text{dec}}\)) come from the decoder writing the target, while keys and values (\(K_{\text{enc}}, V_{\text{enc}}\)) come from all source representations in the encoder. Advance the diagram one step; notice the target prefix grows while every source token stays reachable. <a href="https://arxiv.org/abs/1706.03762">Vaswani et al., 2017</a>.`,
      },
      {
        tr: R`2018'de [[gpt|GPT modeli]] ve [[bert|BERT modeli]] bu tasarımın farklı parçalarını uyarladı. <strong>GPT</strong>, her konumun yalnızca kendi soluna bakabildiği [[causal-mask|nedensel]] (soldan sağa) öz-dikkat yığınını alır; ayrı bir kaynak kodlayıcısı ve çapraz dikkat olmadan tek akışta bir sonraki token'ı tahmin eder. <strong>BERT</strong> ise her kelimenin hem soluna hem sağına bakabildiği <b>çift yönlü</b> kodlayıcı yığınını alır; gizlenen token'ları iki yandan okuyarak tahmin eder (sınıflandırma ve metin içi cevap bulma işlerinde güçlüdür). Şimdi bu yığınların içindeki tek bir bloğu açıp parçalarına bakalım. <a href="https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf">Radford ve arkadaşları, 2018</a> · <a href="https://aclanthology.org/N19-1423/">Devlin ve arkadaşları, 2019</a>.`,
        en: R`In 2018, the [[gpt|GPT model]] and [[bert|BERT model]] adapted different halves of this design. <strong>GPT</strong> takes the [[causal-mask|causal]] (left-to-right, seeing only past tokens) self-attention stack and predicts the next token in one stream, with no separate encoder or cross-attention. <strong>BERT</strong> takes the <b>bidirectional</b> encoder stack (seeing both left and right context) to fill masked tokens, excelling at classification and span extraction. Next, let us open a single block inside these stacks. <a href="https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf">Radford et al., 2018</a> · <a href="https://aclanthology.org/N19-1423/">Devlin et al., 2019</a>.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin.</strong> Şemada BERT'e geçip boşluğu bir konum sağa kaydırın. Sonra GPT'ye geçip ilk adımda görünen öneki okuyun. 7. bölümdeki küçük boşluk doldurma modeli BERT'in çift yönlü hedefini örnekliyor; nedensel üretim ve sohbet ince ayarını <a href="gpt.html">Bölüm 9: GPT</a>'de, çift yönlü BERT'i <a href="bert.html">Bölüm 10: BERT</a>'te canlı eğiteceğiz.`,
      en: R`<strong>Try it now.</strong> Switch the diagram to BERT and move the blank one position right. Switch to GPT and read the visible prefix at the first step. Chapter 7's small fill-the-blank model previews BERT's bidirectional objective; we train causal generation and chat SFT live in <a href="gpt.html">Chapter 9: GPT</a> and bidirectional BERT in <a href="bert.html">Chapter 10: BERT</a>.`,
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
        tr: R`7. bölümde kelime vektörlerinin düz ortalamasıyla kurulan sınıflandırıcı kendi protokolünde %60,6 aldı. Dilbilgisi ve konu bilgisini ayrı ayrı kıyaslamak için aynı veri kümesi ve aynı veri ayrımı üzerinde kontrollü deneyler kurmak gerekir. Bu tabloda Türkçe BERT değerlendirilmedi.`,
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
        tr: R`Transformer'ın girdisi bir vektör dizisidir; vektörlerin kelimelerden gelmesi gerekmez. [[vit|Vision Transformer]] (2020) bir görüntüyü yamalara böler: 28 × 28'lik bir MNIST rakamı 4 × 4 piksellik 49 yama; her yamanın 16 pikseli bir doğrusal katmanla 64 sayılık bir token olur. Başa hiçbir belirli piksel yamasına ait olmayan özel bir <code>[CLS]</code> özet token'ı eklenir; katmanlar boyunca tüm 49 yamadan bilgi toplayan bu tarafsız token'ın son vektöründen rakam kararı okunur. Bloklar GPT'ninkilerle aynıdır, ama maske yoktur.`,
        en: R`The Transformer's input is a sequence of vectors; the vectors need not come from words. The [[vit|Vision Transformer]] (2020) cuts an image into patches: a 28 × 28 MNIST digit into 49 patches of 4 × 4 pixels, each projected linearly into a 64-number token. A dedicated <code>[CLS]</code> summary token — tied to no single patch — sits at the front, attends to all 49 patches through the blocks, and carries the final digit decision. The blocks match GPT's, without a causal mask.`,
      },
      {
        tr: R`ViT her yamaya öğrenilen bir konum vektörü ekler. Konum yokken yamaların sırasını değiştirmek [CLS] sonucunu değiştirmez (her yamanın içindeki 4 × 4 piksel sırası korunduğu için model yalnızca yerel çizgi parçalarından tahmin yapabilir). Bu eğitimde konumları kapatınca doğruluk %97,0'dan %85,0'a düştü.`,
        en: R`The ViT adds a learned position vector to each patch. Without positions, permuting the patches leaves [CLS] unchanged (only the 4 × 4 pixel order inside each patch survives, forcing the model to guess from an unordered bag of strokes). Turning positions off dropped accuracy here from 97.0% to 85.0%.`,
      },
      {
        tr: R`Bu MNIST eğitimlerinde 1.000 görüntüyle CNN %97,7, ViT %87,7 aldı; 50.000 görüntüde %99,5 ve %97,0. CNN evrişimi yakın piksel komşuluğunu ve ağırlık paylaşımını mimarisinde hazır taşır; ViT ise yerel yamalar arasındaki uzamsal ilişkiyi veriden öğrenmek zorunda olduğu için az veride daha çok zorlanır (iki eğitimde mimari, parametre sayısı ve ağırlık sönümü farklıdır).`,
        en: R`In these MNIST runs, with 1,000 images the CNN scored 97.7% and ViT 87.7%; with 50,000 images they scored 99.5% and 97.0%. A CNN builds locality and weight sharing directly into its convolutions, whereas ViT must learn spatial relationships between patches from data, making it hungrier for examples (architecture, parameter count and weight decay also differ between the two runs).`,
      },
    ],
    model: {
      tr: R`<strong>Bölümün modelinde:</strong> 4 blok, 64 boyut, 4 kafa, 50 token (49 yama + [CLS]); 205 bin parametre. CNN 582 bin parametre.`,
      en: R`<strong>In the chapter's model:</strong> 4 blocks, 64 dimensions, 4 heads, 50 tokens (49 patches + [CLS]); 205 thousand parameters. The CNN has 582 thousand.`,
    },
  },
};

const RECAP = {
  h: { tr: "Özet: bir blok, üç mimari aile, her veri türü", en: "Recap: one block, three families, any modality" },
  p: {
    tr: R`Transformer: dikkat (token'lar arası bilgi) + ileri beslemeli ağ (token başına işlem) + artık bağlantı + normalizasyon, üst üste. Maske ve çapraz dikkat seçimiyle aynı evrensel blok üç aile kurar: 2017 Kodlayıcı–Kod Çözücü çeviri modeli, nedensel GPT ve çift yönlü BERT — hatta görüntüyü yamalara bölen ViT. Bölümün 1,07M parametreli modeli ölçeklendikçe modern büyük dil modellerine dönüşür (demo).`,
    en: R`The Transformer: attention (information between tokens) + a feed-forward network (work on each token) + residual connections + normalisation, stacked. Changing the mask and cross-attention turns the exact same block into three families: the 2017 Encoder–Decoder, causal GPT, and bidirectional BERT — plus ViT over image patches. Scaling this chapter's 1.07M-parameter blueprint produces modern LLMs (demo).`,
  },
  q: {
    tr: R`Kendinizi deneyin: (1) Artık bağlantının gradyana sunduğu kısa yolu çizin. (2) Dikkatsiz bir blokta komşu bir token değişirse tahmin değişebilir mi? (3) 2017 çeviri modelinin çapraz dikkatinde Q, K ve V hangi kulelerden gelir? (4) Konum vektörü olmadan iki ViT yamasının yerleri değişirse [CLS] ne verir?`,
    en: R`Try yourself: (1) Sketch the gradient's shortcut through a residual connection. (2) Can changing a neighbouring token affect a block without attention? (3) In the 2017 translation model's cross-attention, which towers supply Q, K and V? (4) Without positions, what happens to [CLS] after swapping two ViT patches?`,
  },
  a: {
    tr: R`(1) Toplama işlemi gradyana alt katmanın yanından doğrudan bir yol açar. (2) Konumu sabit tutarsanız hayır; komşu token içeriği taşınmaz. (3) Sorgular (Q) yazmakta olan kod çözücüden, anahtarlar (K) ve değerler (V) kaynak cümleyi okuyan kodlayıcıdan gelir. (4) Konum vektörleri ve maske olmadan [CLS] sonucu aynı kalır.`,
    en: R`(1) The addition provides a direct gradient path around the sub-layer. (2) With a fixed position, no: neighbouring token content cannot flow. (3) Queries (Q) come from the decoder writing the target; keys (K) and values (V) come from the encoder reading the source. (4) Without position vectors and a mask, the [CLS] result is unchanged.`,
  },
  next: {
    tr: R`<b>Sıradaki adım:</b> <a href="gpt.html">Bölüm 9: GPT</a>'de 2017 çiziminden nedensel Kod Çözücü koluna geçiyor; canlı Float64 eğitimi, 2B gömme uzayı simülasyonu, 1,07M GPT metin üretimi, sohbet ince ayarı (SFT) ve logit lens katman analizini birlikte uyguluyoruz. Ardından <a href="bert.html">Bölüm 10: BERT</a> çift yönlü Kodlayıcıyı, <a href="retrieval.html">Bölüm 11: RAG</a> ise ikisini harici kanıtlarla birleştirmeyi öğretecek.`,
    en: R`<b>What comes next?</b> In <a href="gpt.html">Chapter 9: GPT</a> we isolate the causal Decoder half of the 2017 blueprint and explore live Float64 training, the 2D embedding-space visualizer, 1.07M GPT generation, SFT chat, and layer logit lens. Next, <a href="bert.html">Chapter 10: BERT</a> covers the bidirectional Encoder and <a href="retrieval.html">Chapter 11: RAG</a> unites them with external evidence.`,
  },
};

const BRIDGES: Record<string, Text> = {
  "gt-tokens": {
    tr: R`<b>İkinci oturum · Token'lama, ölçüm, transfer ve görüntüler (4–7. kısımlar).</b> 2017 Kodlayıcı–Kod Çözücü haritasını, evrensel bloğu ve maske/konum kurallarını gördük. Şimdi ham metin BPE'sine, dil modeli metriklerine, ön eğitim transferine ve aynı blokların ViT ile görüntüleri nasıl okuduğuna bakıyoruz.`,
    en: R`<b>Second session · Tokenisation, evaluation, transfer and vision (sections 4–7).</b> We have covered the 2017 Encoder–Decoder blueprint, the universal block, and masks/positions. Now we look at raw-text BPE, language-model metrics, pretraining transfer, and how the same blocks read images in ViT.`,
  },
};

type Formulas = Record<number, string | Text>;
const ORDER: [string, Section, Formulas, () => HTMLElement][] = [
  [
    "gt-family",
    S.family,
    {
      1: R`\mathrm{CrossAttn}(Q_{\text{dec}}, K_{\text{enc}}, V_{\text{enc}}) = \mathrm{softmax}\!\left(\frac{Q_{\text{dec}} K_{\text{enc}}^{\mathsf T}}{\sqrt{d_h}}\right) V_{\text{enc}}`,
    },
    familyDemo,
  ],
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
      0: R`\begin{aligned} M_{ij} &= \begin{cases} 0 & j \le i \\ -\infty & j > i \end{cases} \\[4pt] s_{ij} &= \frac{q_i\cdot k_j}{\sqrt{d_h}} + M_{ij}, \quad a_{ij} = \mathrm{softmax}_j(s_{ij}) \end{aligned}`,
      2: R`\mathrm{PE}_{(t,2k)} = \sin\!\left(\frac{t}{10000^{2k/d}}\right), \qquad \mathrm{PE}_{(t,2k+1)} = \cos\!\left(\frac{t}{10000^{2k/d}}\right)`,
    },
    nextDemo,
  ],
  ["gt-tokens", S.tokens, {}, tokensDemo],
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
  ["gt-pretrain", S.pretrain, {}, pretrainDemo],
  ["gt-vit", S.vit, {}, vitDemo],
];

const MATH_LINKS: Record<string, string> = {
  "gt-family": "gm-notation",
  "gt-block": "gm-ln",
  "gt-next": "gm-notation",
  "gt-measure": "gm-loss",
  "gt-pretrain": "gm-train",
  "gt-vit": "gm-vit",
};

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
    if (BRIDGES[id]) paragraphs.push(html("p", { class: "t-bridge" }, BRIDGES[id]));
    s.p.forEach((p, i) => {
      paragraphs.push(html("p", {}, p));
      const f = formulas[i];
      if (f) paragraphs.push(formula(typeof f === "string" ? f : T(f)));
    });
    paragraphs.push(html("div", { class: "in-model" }, s.model));
    return sectionCard(id, k + 1, s.h, paragraphs, demo(), MATH_LINKS[id] ?? null);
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
      h(
        "div",
        { class: "chapter-next-actions" },
        h("button", {
          class: "btn small primary",
          type: "button",
          "data-go": "inside",
          text: T({ tr: "İç yapı sekmesinde bloğu aç →", en: "Open a block in Inside →" }),
        }),
        h("button", {
          class: "btn small",
          type: "button",
          "data-go": "vit",
          text: T({ tr: "ViT sekmesinde görüntü dene →", en: "Try digits in ViT →" }),
        }),
        h("button", {
          class: "btn small",
          type: "button",
          "data-go": "practice",
          text: T({ tr: "Alıştırmalarla pekiştir →", en: "Check with practice →" }),
        }),
        h("a", {
          class: "btn small",
          href: "gpt.html",
          text: T({ tr: "Bölüm 9: GPT (Üretim, Sohbet & Canlı Eğitim) →", en: "Chapter 9: GPT (Generate, Chat & Live Training) →" }),
        }),
      ),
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
