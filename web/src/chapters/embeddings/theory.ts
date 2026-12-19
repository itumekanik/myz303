/**
 * Chapter 6, Theory tab: eight sections in two sessions (1–4: from text to tokens; 5–8: from tokens to vectors,
 * and reading the space), each next to a live demo (theory-demos.ts).
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a glossary term.
 * Every number was measured with this chapter's code on our corpus (Embeddings_Corpus.py and its twin on the
 * page; see plans/2026-12-04_tokenizasyon-gommeler.md, "2. aşama: sonuçlar"); the demos compute theirs live.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { T } from "./page.ts";
import { bpeDemo, costDemo, countDemo, spaceDemo, textDemo, tfidfDemo, w2vDemo, wordsDemo } from "./theory-demos.ts";
import { toyW2vBridge } from "./toy-w2v-demo.ts";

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
  h: { tr: "Tokenizasyon ve gömmeler: metinden vektöre", en: "Tokenization and embeddings: from text to vectors" },
  p: [
    {
      tr: R`Önceki bölümlerin ağları sayılarla çalıştı: piksellerle, bir deprem kaydının ivmeleriyle. Metin ise harflerden oluşur. Bir dil modeli metni okumadan önce iki iş yapılır: metin parçalara, yani [[token|token'lara]] bölünür ve her token bir vektöre, yani bir [[embedding|gömmeye]] çevrilir. Bu bölüm ikisini de anlatıyor ve gömme uzayının nasıl belirlendiğini gösteriyor. Sonraki bölümlerin dikkat mekanizması ve Transformer'ı bu vektörlerle çalışır.`,
      en: R`The networks of the earlier chapters worked with numbers: pixels, the accelerations of an earthquake record. Text, though, is made of letters. Before a language model reads a text, two things happen: the text is cut into pieces, [[token|tokens]], and every token is turned into a vector, an [[embedding|embedding]]. This chapter is about both, and shows how the embedding space is determined. The attention mechanism and the Transformer of the next chapters work with these vectors.`,
    },
    {
      tr: R`Örnek bizim [[corpus|derlemimiz]]: inşaat mühendisliğinin 15 dalında, betonarmeden hidroliğe, zeminden iş güvenliğine 210 Türkçe belge, 251.632 kelime; 30 belgenin İngilizce çevirisi de var. Metni bu ders için Claude (bir dil modeli) yazdı; ayrı bir model her dalı teknik hatalara karşı okudu. Sayfadaki her sayı bu derlemden, bölümün koduyla hesaplandı: Python'da Embeddings_Corpus.py, tarayıcıda onun aynı sonucu veren eşi.`,
      en: R`The example is our own [[corpus|corpus]]: 210 Turkish documents, 251,632 words, on 15 branches of civil engineering, from reinforced concrete to hydraulics, from soil to occupational safety; 30 of the documents also have an English translation. Claude (a language model) wrote it for this course; another model read every branch for technical errors. Every number on the page was computed on this corpus with the chapter's code: Embeddings_Corpus.py in Python, and its twin in the browser, which gives the same results.`,
    },
    {
      tr: R`Bölüm iki oturuma bölünebilir: 1–4. kısımlar metinden token'a (harfler, kelimeler, BPE ve Türkçenin token bedeli), 5–8. kısımlar token'dan vektöre (TF-IDF, sayım, word2vec) ve gömme uzayını okumaya. Bölüm 2'deki doğrusal katman ve [[gradient-descent|gradyan inişi]], Bölüm 3'teki [[softmax|softmax]] burada da temel kavramlardır. <b>Sekme haritası:</b> <i>Teori</i> kavramları kurar; <i>Tokenizer</i> gerçek 2.000 birleştirmeli BPE'yi canlı çalıştırır, <i>Gömme uzayı</i> komşuları ve analojileri gezdirir, <i>İç yapı</i> tek bir SGD adımını gösterir, <i>Eğitim</i> ise tarayıcıda word2vec eğitir.`,
      en: R`The chapter can be split into two sessions: sections 1–4 go from text to tokens (letters, words, BPE and what Turkish costs in tokens), sections 5–8 from tokens to vectors (TF-IDF, counting, word2vec) and to reading the embedding space. Chapter 2's linear layer and [[gradient-descent|gradient descent]] and chapter 3's [[softmax|softmax]] are the basics here too. <b>Tab map:</b> <i>Theory</i> builds the concepts; <i>Tokenizer</i> runs the real 2,000-merge BPE live, <i>Embedding space</i> explores neighbours and analogies, <i>Inside</i> inspects one SGD step, and <i>Training</i> trains word2vec in the browser.`,
    },
  ],
  compare: {
    title: { tr: "Sayısal dizilerden metne", en: "From numeric signals to text" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "Görüntü / Deprem (Bölüm 3–5)", en: "Images / Quakes (chapters 3–5)" },
      { tr: "Metin (bu bölüm)", en: "Text (this chapter)" },
    ],
    rows: [
      [
        { tr: "Girdi", en: "Input" },
        { tr: "pikseller veya ivme ölçümleri (hazır sayılar)", en: "pixels or accelerations (already numbers)" },
        { tr: "harfler: önce parçalanıp sayıya çevrilmeli", en: "letters: must be split and turned into numbers first" },
      ],
      [
        { tr: "Birim", en: "Unit" },
        { tr: "bir piksel veya 0,02 s zaman adımı", en: "a pixel or a 0.02 s time step" },
        { tr: "bir token: kelime, harf ya da alt-kelime", en: "a token: a word, a letter or a subword" },
      ],
      [
        { tr: "Komşuluk", en: "Neighbourhood" },
        { tr: "görüntüde yan yana veya zamanda ardışık", en: "adjacent in space or consecutive in time" },
        { tr: "metinde yakın geçen kelimeler (bağlam)", en: "words appearing near each other (context)" },
      ],
      [
        { tr: "Öğrenilen", en: "What is learned" },
        { tr: "filtreler veya tekrarlayan ağırlıklar", en: "filters or recurrent weights" },
        { tr: "her kelime için 50 sayılık anlam vektörü", en: "a 50-number meaning vector per word" },
      ],
      [
        { tr: "Bu bölümde", en: "In this chapter" },
        { tr: "—", en: "—" },
        { tr: "6.775 kelime × 50 sayı, üç model", en: "6,775 words × 50 numbers, three models" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  text: {
    h: { tr: "Metin bir sayı dizisidir", en: "Text is a sequence of numbers" },
    p: [
      {
        tr: R`Bilgisayar harfleri sayı olarak tutar. [[unicode|Unicode]] her harfe 16 tabanında (hex) yazılan bir numara, yani kod noktası verir: "a" U+0061 (97), "ş" U+015F (351), "İ" U+0130 (304). Dosyada bu numaralar UTF-8 baytlarıyla saklanır: İngilizce harfler 1 bayt, Türkçenin ş, ğ, ı, ö, ü, ç, İ harfleri 2 bayt tutar. Derlemimizin Türkçe belgeleri 1.901.555 karakter ama 2.101.617 bayttır.`,
        en: R`A computer stores letters as numbers. [[unicode|Unicode]] assigns every letter a number written in hexadecimal, a code point: "a" is U+0061 (97), "ş" U+015F (351), "İ" U+0130 (304). In a file these code points are encoded as UTF-8 bytes: English letters take 1 byte, while Turkish ş, ğ, ı, ö, ü, ç, İ take 2. The Turkish documents of our corpus hold 1,901,555 characters but 2,101,617 bytes.`,
      },
      {
        tr: R`Aynı harf iki biçimde yazılabilir: "ş" tek bir kod noktası (bileşik, NFC) olabileceği gibi, "s" + ayrı bir çengel (U+0327; ayrık, NFD) olarak da saklanabilir. Göze aynı, bilgisayara farklıdırlar: biri aranınca diğeri bulunmaz. Metin bu yüzden önce tek bir biçime getirilir (normalizasyon; NFC her harfi mümkünse tek kod noktasına toplar). Bölümün kodu her metni önce NFC'ye çevirir.`,
        en: R`One letter can be stored in two ways: "ş" as one code point (composed, NFC), or "s" plus a separate cedilla U+0327 (decomposed, NFD). They look identical to us yet look completely different to the computer: searching for one misses the other. So text is first normalized (NFC folds each letter into a single code point where possible). The chapter's code converts every text to NFC first.`,
      },
      {
        tr: R`Büyük–küçük harf de dile bağlıdır. Çoğu programlama dilinin varsayılan dönüşümü "I"yı "i" yapar; Türkçede "ı" olmalı. "İ"nin küçüğü de "i" yerine "i" ve ayrı bir nokta (U+0307) olur. "IŞIK" "işik" olur; "İZMİR" ise noktası iki kez yazılmış bir "izmir". Arama ve sayım bundan bozulur. Bölümün kodu dönüşümü Türkçe kurallarla yapar: önce I → ı ve İ → i, sonra diğer harfler.`,
        en: R`Upper and lower case depend on the language too. Most programming languages turn "I" into "i" by default; in Turkish it should be "ı". The lower case of "İ" becomes "i" plus a separate dot (U+0307) instead of "i". "IŞIK" (light) becomes "işik"; "İZMİR" an "izmir" with its dot written twice. Searching and counting break. The chapter's code changes case with the Turkish rules: first I → ı and İ → i, then the other letters.`,
      },
    ],
    model: {
      tr: R`Bu bölümde bir kelime, NFC'ye ve Türkçe küçük harfe çevrilmiş metindeki harf dizileridir. Rakamlar, noktalama ve boşluk kelimeleri ayırır: "TBDY'ye" iki kelime verir (tbdy, ye), "C30/37" ise yalnızca "c" olur — yani bu basit kural beton sınıfı gibi teknik kodlardaki sayıları yutar! Her ön işleme kuralının bir bedeli vardır; gerçek dil modeli tokenizer'ları (Bölüm 8) rakamları ve noktalamayı da ayrı token olarak korur.`,
      en: R`In this chapter a word is a run of letters after NFC and Turkish lowercasing. Digits, punctuation and spaces split words: "TBDY'ye" becomes two words (tbdy, ye), and "C30/37" shrinks to just "c" — notice how this simple rule strips numbers from engineering codes like concrete grades! Every preprocessing rule has a trade-off; real LLM tokenizers (chapter 8) preserve digits and punctuation as tokens too.`,
    },
  },
  words: {
    h: { tr: "Kelimeler ve sözlük", en: "Words and the vocabulary" },
    p: [
      {
        tr: R`Metni kelimelere bölünce bir [[vocabulary|sözlük]] çıkar: farklı kelimelerin listesi. Derlemde 251.632 kelime, 28.081 farklı kelime var. En sık kelime "ve", 6.916 kez; kelimelerin %47'si (13.296'sı) yalnızca bir kez geçiyor. Doğal dillerin ortak özelliği olan [[zipf-law|Zipf yasası]] bunu anlatır: bir avuç bağlaç metnin büyük kısmını doldururken on binlerce teknik terim çok seyrek geçer — sıklık sıralamasında \(r\). kelimenin sıklığı kabaca \(1/r^s\) ile düşer.`,
        en: R`Splitting text into words gives a [[vocabulary|vocabulary]]: the list of different words. The corpus has 251,632 words, 28,081 different ones. The most frequent word is "ve" (and), 6,916 times; 47% of the words (13,296) occur only once. [[zipf-law|Zipf's law]], seen in every natural language, captures this sharp skew: a handful of common words dominate the text while tens of thousands of technical terms appear rarely — the \(r\)-th word's frequency falls roughly as \(1/r^s\).`,
      },
      {
        tr: R`Metin büyüdükçe sözlük büyümeye devam eder ([[heaps-law|Heaps yasası]]): derlemde N kelimeden sonra yaklaşık \(3{,}5\,N^{0{,}74}\) farklı kelime. On beşinci dal bile sözlüğe 1.154 yeni kelime getiriyor. Türkçe eklemeli bir dildir: bir kök onlarca biçim alır. "kolon" derlemde 30 biçimde geçiyor: kolon, kolonun, kolonların, kolonlar, kolonlarda… Demodaki 30 belgenin Türkçesi İngilizcesinden daha az kelimeyle yazılmış ama iki kattan fazla farklı kelime taşıyor.`,
        en: R`As the text grows, the vocabulary keeps growing ([[heaps-law|Heaps' law]]): in the corpus, after N words there are about \(3.5\,N^{0.74}\) different words. Even the fifteenth branch brings 1,154 new words. Turkish is agglutinative: a root takes dozens of forms. "kolon" (column) occurs in 30 forms in the corpus: kolon, kolonun, kolonların, kolonlar, kolonlarda… The Turkish of the demo's 30 documents uses fewer words than their English but carries more than twice as many different words.`,
      },
      {
        tr: R`Yalnızca tam kelimeleri saklayan bir sözlükte [[oov|görülmemiş kelimeler]] için ayrı birer satır yoktur; klasik modeller bunların hepsini tek bir <code>&lt;UNK&gt;</code> (bilinmeyen) kutusuna atar. Her daldan rastgele 3 belge ayırdık: bu 45 belgedeki 54.048 kelimenin %6,9’u kalan belgelerde hiç geçmedi. Örneğin “kolonlarımızdakiler” tam kelime olarak tüm derlemde bile yok. Bu kelimeyi tanıdık harf dizileriyle yazabilir miyiz?`,
        en: R`A whole-word vocabulary has no row for [[oov|unseen words]]; classical models dump all of them into one shared <code>&lt;UNK&gt;</code> (unknown) slot. We held out 3 random documents per branch: 6.9% of their 54,048 words never occur in the remaining documents. Even the full corpus lacks “kolonlarımızdakiler” (the ones in our columns). Could we build it from familiar letter pieces instead?`,
      },
    ],
    model: {
      tr: R`Derlemde ilk 1000 sırada Zipf üssü s = 0,77, Heaps üssü β = 0,74. Tokenizer sekmesi bu eğrileri ve sözlüğün dal dal büyümesini gösterir.`,
      en: R`In the corpus, on the first 1000 ranks, Zipf's exponent is s = 0.77 and Heaps' exponent β = 0.74. The Tokenizer tab shows these curves and how the vocabulary grows branch by branch.`,
    },
  },
  bpe: {
    h: { tr: "Harften alt-kelimeye: BPE", en: "From letters to subwords: BPE" },
    p: [
      {
        tr: R`Harflere bölmek, yeni kelime bilinen sembollerden oluşuyorsa onu yazabilmemizi sağlar. Bu derlemin kelimeleri 108 sembolle yazılır (harfler ve kelime sonu işaretli biçimleri). Diziler uzar (kelime başına 5,86 harf). Alt-kelimeler sık görülen harf dizilerini tek bir parçada toplar.`,
        en: R`Splitting into letters lets us write a new word when it is made of known symbols. The words of this corpus use 108 symbols (letters and their word-final forms). The sequences get long (5.86 letters per word). Subwords group common letter sequences into one piece.`,
      },
      {
        tr: R`Bu harf tabanlı [[bpe|BPE]], kelimeyi harflerine ayırır ve son harfe bir kelime sonu işareti (<code>_</code>) ekler — böylece örneğin kelimenin sonundaki <code>lar_</code> eki ile kelime içindeki <code>lar</code> hecesi karışmaz ve parçalar tekrar birleştirilirken boşlukların nerede olduğu kaybolmaz. Sonra derlemde en sık yan yana gelen iki parçayı birleştirir ve bunu tekrarlar. Yeni kelimede aynı birleştirmeler öğrenildiği sırayla uygulanır. Eğitimde görülmemiş bir temel sembol ekranda parça olarak gösterilebilir, fakat eğitim sözlüğünde kimliği yoktur; Tokenizer sekmesinde seyrek harf örneğini deneyin.`,
        en: R`This letter-based [[bpe|BPE]] starts with letters and tags the last letter with a word-end mark (<code>_</code>) — so a word-final suffix like <code>lar_</code> stays distinct from <code>lar</code> inside a word, and spaces can be restored when joining tokens back. It repeatedly merges the most frequent adjacent pair in the corpus, and splits new words by replaying those merges in learned order. A base symbol unseen in training can appear on screen without an ID in that vocabulary; try the rare-letter example in the Tokenizer tab.`,
      },
      {
        tr: R`Bu derlemde kelime sonundaki “lar” 84., “ler” 90. birleştirmede tek parça oluyor. Bu parçalar Türkçe eklerle örtüşebiliyor. Yine de BPE yalnızca komşu parçaların sıklığını kullanır. 2.000 birleştirmeden sonra “kolonlarımızdakiler” kelimesini kolon · ları · mı · z · daki · ler biçiminde böler. “z” tek başına kalmış, “larımız” farklı parçalara dağılmış. Derlemde bir kelime ortalama 1,78 token tutuyor. <b>Peki bir kelime böyle bölünürse anlam kaybolmaz mı?</b> Hayır: Bölüm 7'deki [[attention|dikkat]] katmanı yan yana gelen bu alt-kelime token'larını birbirine bağlayarak bütün kelimenin ve cümlenin anlamını yeniden örer.`,
        en: R`In this corpus, word-final “lar” and “ler” become single pieces at merges 84 and 90. These pieces can coincide with Turkish suffixes. BPE uses only the frequency of adjacent pairs. After 2,000 merges it splits “kolonlarımızdakiler” into kolon · ları · mı · z · daki · ler. The “z” stands alone and “larımız” spans several pieces. The corpus averages 1.78 tokens per word. <b>Does splitting a word like this break its meaning?</b> No: chapter 7's [[attention|attention]] layer links neighbouring subword tokens back together to reconstruct the whole word's and sentence's meaning.`,
      },
      {
        tr: R`Başka alt-kelime tokenizer'ları da var: [[wordpiece|WordPiece]] (BERT) ham çift sayısı yerine \(\text{sayı}(ab)/(\text{sayı}(a)\cdot\text{sayı}(b))\) oranıyla seçer (iki parçanın kendi başlarına ne kadar sık olduğuna göre normalize eder); [[unigram-lm|Unigram]] (Kudo 2018) büyük bir parça listesinden başlayıp küçülür; [[byte-bpe|bayt düzeyi BPE]] (GPT-2) harfler yerine UTF-8 baytlarından başlar, böylece hiçbir karakter bilinmez kalmaz.`,
        en: R`There are other subword tokenizers: [[wordpiece|WordPiece]] (BERT) picks merges by \(\text{count}(ab)/(\text{count}(a)\cdot\text{count}(b))\) rather than raw pair count, normalizing for how common each piece is on its own; [[unigram-lm|Unigram]] (Kudo 2018) starts from a large list of pieces and shrinks it; [[byte-bpe|byte-level BPE]] (GPT-2) starts from UTF-8 bytes instead of letters, so no character is ever unknown.`,
      },
    ],
    model: {
      tr: R`Demo, BPE'yi altı kelimelik bir oyuncak derlemde adım adım çalıştırır. Gerçek derlemin 2.000 birleştirmesini, sayfada eğitilmiş olarak, Tokenizer sekmesinde oynatabilirsiniz.`,
      en: R`The demo runs BPE step by step on a toy corpus of six words. The real corpus's 2,000 merges, trained on the page, can be played on the Tokenizer tab.`,
    },
  },
  cost: {
    h: { tr: "Tokenizer'ın bedeli", en: "What a tokenizer costs" },
    p: [
      {
        tr: R`Dil modelleri metni token olarak okur. Bir seferde okuyabildikleri [[context-window|bağlam penceresinin]] kapasitesi de token sayısıyla ölçülür. Aynı tokenizer ve pencereyle daha çok token gerektiren bir metin pencerede daha çok yer kaplar; token başına ücretlendirilen bir hizmette aynı içerik daha pahalıya gelir.`,
        en: R`Language models read text as tokens, and the capacity of their [[context-window|context window]] (how much text fits at once) is measured in tokens too. With the same tokenizer and window, a text that takes more tokens fills more of that window and costs more on a per-token service.`,
      },
      {
        tr: R`Ölçtük: 30 belge hem Türkçe hem İngilizce (Türkçede 28.934, İngilizcede 43.132 kelime). Her dil, aynı içeriğin yarısıyla eğitilmiş kendi BPE'siyle bölününce (2.000 birleştirme) Türkçe 56.991, İngilizce 59.345 token tutuyor: Türkçe daha az kelimeyle yazılıyor ama kelime başına daha çok token tutuyor, toplamda neredeyse eşitler (0,96 kat). İngilizceyle eğitilmiş BPE ise Türkçe metni 126.012 token'a böler: İngilizcenin 2,12 katı.`,
        en: R`We measured it: 30 documents in both Turkish and English (28,934 words in Turkish, 43,132 in English). Split by each language's own BPE (2,000 merges), trained on half of the same content, the Turkish takes 56,991 tokens and the English 59,345: Turkish is written with fewer words but more tokens per word, and in total they are almost equal (0.96 times). The BPE trained on English, though, cuts the Turkish into 126,012 tokens: 2.12 times the English.`,
      },
      {
        tr: R`Oranlar bu 30 belge, bu ön işleme ve bu iki BPE için geçerli. Başka bir dil modeli için kendi metninizde modelin tokenizer'ıyla toplam token sayısını ölçün. Kelime başına parça sayısı eklerin nasıl bölündüğünü, toplam token ise bağlam penceresine ne kadar metin sığdığını anlamaya yardım eder.`,
        en: R`These ratios apply to the 30 documents, this preprocessing and these BPEs. For another language model, measure the total token count on your text with that model's tokenizer. Pieces per word help explain how suffixes are split, and total tokens tell you how much text fits in the context window.`,
      },
    ],
    model: {
      tr: R`Demo bu hesabı sayfada, derlemin kendisiyle yeniden yapar: beş BPE eğitilir ve aynı belgeler sayılır. Seçtiğiniz bir belgenin, iki dilde de en az 12 kelimelik ilk paragrafı iki tokenizer'la yan yana bölünür.`,
      en: R`The demo does this computation again on the page, with the corpus itself: five BPEs are trained and the same documents are counted. The first paragraph with at least 12 words in both languages of a document you choose is split by both tokenizers side by side.`,
    },
  },
  tfidf: {
    h: { tr: "One-hot, kelime torbası ve TF-IDF", en: "One-hot, bag of words and TF-IDF" },
    p: [
      {
        tr: R`Bir kelimeyi vektöre çevirmenin en kaba yolu [[one-hot|one-hot]]: sözlükte 28.081 kelime varsa her kelime 28.081 sayılık, tek bir 1 taşıyan bir vektördür. Farklı herhangi iki kelime birbirine eşit uzaklıktadır; "kolon" ile "sütun" arasındaki yakınlık, "kolon" ile "otobüs" arasındakinden farksızdır.`,
        en: R`The crudest way to turn a word into a vector is [[one-hot|one-hot]]: with 28,081 words in the vocabulary, every word is a vector of 28,081 numbers with a single 1. Every two words are equally far apart; "kolon" (column) is as close to "sütun" (pillar) as to "otobüs" (bus).`,
      },
      {
        tr: R`Bir belge, kelimelerinin one-hot vektörlerinin toplamıyla, yani kelime sayılarıyla temsil edilebilir: [[bag-of-words|kelime torbası]] (sıra kaybolur). [[tf-idf|TF-IDF]] bu sayıları iki terimle ağırlıklandırır: \(\text{tf}(w, d)\) kelimenin belgedeki sayısı, \(\text{df}(w)\) kelimenin \(N\) belgenin kaçında geçtiğidir. Her belgede geçen "ve" için \(\log(N/\text{df})\) sıfıra yaklaşır, az belgede geçen "savak" büyük ağırlık alır. İki belge vektörünün yön yakınlığı [[cosine-similarity|kosinüs benzerliğiyle]] ölçülür (uzunluğa bölündüğü için uzun ve kısa metinler adil karşılaştırılır).`,
        en: R`A document can be represented by the sum of its words' one-hot vectors — its word counts: a [[bag-of-words|bag of words]] (word order is lost). [[tf-idf|TF-IDF]] weights each count with two numbers: \(\text{tf}(w, d)\) is how often word \(w\) appears in document \(d\), and \(\text{df}(w)\) is how many of the \(N\) documents contain it. A ubiquitous word like "ve" gets \(\log(N/\text{df}) \approx 0\), while a rare technical term like "savak" (weir) gets high weight. Two texts are compared by [[cosine-similarity|cosine similarity]] (dividing by vector lengths keeps long and short texts comparable).`,
      },
      {
        tr: R`Kullanımı: arama ve sınıflandırma. Derlemin 4.382 paragrafında TF-IDF ile arama yapılabilir. Bölüm 2'deki doğrusal katman ve Bölüm 3'teki [[softmax|softmax]], TF-IDF vektörlerinden paragrafın dalını öğrenebilir: her daldan 3 belge sınava ayrıldı; sınıflandırıcı hiç görmediği bu 45 belgenin 878 paragrafının %79,4'ünü doğru dala koyuyor. En çok çelik yapıları mekanikle, yolu zeminle karıştırıyor: ortak kelimeleri çok.`,
        en: R`Its uses: search and classification. The corpus's 4,382 paragraphs can be searched with TF-IDF. Chapter 2's linear layer and chapter 3's [[softmax|softmax]] can learn a paragraph's branch from its TF-IDF vector: 3 documents of every branch were set aside as a test; the classifier puts 79.4% of the 878 paragraphs of these 45 documents, which it never saw, in the right branch. It mixes up steel structures with mechanics and highways with soil most: they share many words.`,
      },
      {
        tr: R`Sınırı: "paslanırsa" gibi görülmemiş bir biçim ya da eşanlamlı bir kelime TF-IDF için yoktur; yalnızca aynı yazılış eşleşir. Kelimeler arasındaki yakınlığı yakalamak için yoğun vektörler gerekir: gömmeler.`,
        en: R`Its limit: an unseen form such as "paslanırsa" (if it rusts), or a synonym, does not exist for TF-IDF; only the same spelling matches. Capturing how near words are to each other needs dense vectors: embeddings.`,
      },
    ],
    model: {
      tr: R`Demodaki sınıflandırıcı bu sayfada eğitilir (200 tur, Adam); Python'daki eşiyle aynı karışıklık matrisini verir.`,
      en: R`The demo's classifier is trained on this page (200 epochs, Adam); it gives the same confusion matrix as its Python twin.`,
    },
  },
  count: {
    h: { tr: "Dağılım hipotezi ve sayım", en: "The distributional hypothesis and counting" },
    p: [
      {
        tr: R`"Bir kelimeyi yanındaki kelimelerden tanırsın" (Firth 1957). [[distributional-hypothesis|Dağılım hipotezi]] der ki benzer bağlamlarda geçen kelimelerin anlamları da benzerdir: "kolon" ile "kiriş" aynı cümlelerde, aynı komşularla geçer; "debi" ile "kanal" başka komşularla.`,
        en: R`"You shall know a word by the company it keeps" (Firth 1957). The [[distributional-hypothesis|distributional hypothesis]] says that words that occur in similar contexts have similar meanings: "kolon" (column) and "kiriş" (beam) occur in the same sentences with the same neighbours; "debi" (discharge) and "kanal" (channel) with other neighbours.`,
      },
      {
        tr: R`Bunu saymak kolay: her kelime çifti için ±5 kelimelik pencerede kaç kez birlikte geçtikleri. Bu bir birlikte geçme matrisidir; en az 5 kez geçen 6.775 kelimenin 572.486 farklı çifti birlikte geçiyor (simetrik hücre ve köşegen hesabı <a href="#matematik/em-ppmi" data-go="math:em-ppmi">Matematik</a> sekmesinde). Ham sayılarda "ve" gibi sık kelimeler baskındır. İki olay bağımsız olsaydı birlikte olasılıkları \(P(w)\,P(c)\) olurdu; [[pmi|PMI]] gözlenen \(P(w,c)\)'nin bu tesadüf beklentisine oranının logaritmasını alır (oran 1'den büyükse PMI > 0; seyrek kelimeleri fazla abartmamak için uygulamada \(P(c)\) yumuşatılmış \(0{,}75\). kuvvetle hesaplanır). Negatifleri 0 yapılınca <b>PPMI</b> elde edilir.`,
        en: R`This is easy to count: for every pair of words, how often they appear within ±5 words of each other. That builds a co-occurrence matrix; 572,486 distinct pairs among the 6,775 words with at least 5 occurrences co-occur (the symmetric/diagonal cell accounting is on the <a href="#matematik/em-ppmi" data-go="math:em-ppmi">Math</a> tab). Raw counts are swamped by frequent words like "ve". If two words were independent, their joint probability would be \(P(w)\,P(c)\); [[pmi|PMI]] takes the log of how much more often they actually meet than chance predicts (positive when the ratio exceeds 1; in practice \(P(c)\) is smoothed to the 0.75 power so ultra-rare words do not dominate). Clamping negatives to 0 gives <b>PPMI</b>.`,
      },
      {
        tr: R`Matris büyük ve seyrektir (6.775 × 6.775). [[svd|SVD]] onu üç parçaya ayırıp en güçlü \(k = 50\) yönüne indirir (\(U_k\) kelimelerin bu 50 eksendeki koordinatları, \(\Sigma_k\) her eksenin önem ağırlığı olan tekil değerler, \(V_k\) bağlam yönleridir). \(E = U_k\Sigma_k^{1/2}\) yazmamızın geometrik nedeni basittir: \(\Sigma_k\)'nın karekökü her eksenin ölçeğini kelime (\(U_k\)) ve bağlam (\(V_k\)) taraflarına eşit paylaştırır, böylece iki vektörün iç çarpımı doğrudan PPMI skorunu yakalar (LSA, Deerwester ve ark. 1990). İlk tekil değer diğerlerinden çok büyük (599,7 vs 215,5 ve 88,1). <b>Deneyin:</b> Sağda <i>Ham sayılar</i> ile <i>PPMI</i> arasında geçiş yapın; PPMI'da üç mühendislik dalının nasıl keskin kare bloklara ayrıldığını görün.`,
        en: R`The matrix is large and sparse (6,775 × 6,775). [[svd|SVD]] splits it into three factors and keeps the \(k = 50\) strongest directions (\(U_k\) gives word coordinates along those 50 axes, \(\Sigma_k\) holds the singular values weighting each axis's importance, and \(V_k\) gives context directions). Taking \(E = U_k\Sigma_k^{1/2}\) has a clear geometric reason: the square root splits each axis's scale symmetrically between the word side (\(U_k\)) and the context side (\(V_k\)), so dot products directly approximate PPMI scores (LSA, Deerwester et al. 1990). The first singular value is much larger than the rest (599.7 vs 215.5 and 88.1). <b>Try it:</b> toggle between <i>Raw counts</i> and <i>PPMI</i> on the right and watch three engineering branches snap into crisp diagonal blocks.`,
      },
    ],
    model: {
      tr: R`Bu derlemde sayım, sonraki kısmın tahmine dayanan yönteminden iyi çıktı: önceden yazılmış 108 ilişkili kelime çiftinin %51'inde kelimelerden biri diğerinin en yakın 10 komşusu arasında (word2vec'te %43–44).`,
      en: R`On this corpus, counting did better than the prediction method of the next section: in 51% of 108 related word pairs written in advance, one word is among the other's 10 nearest neighbours (43–44% with word2vec).`,
    },
  },
  w2v: {
    h: { tr: "Tahminle öğrenmek: word2vec", en: "Learning by prediction: word2vec" },
    p: [
      {
        tr: R`[[word2vec|word2vec]] (Mikolov ve ark. 2013) bütün derlemi tek bir dev matriste saymak yerine, tek gizli katmanlı bir sinir ağıyla bir kelimeden komşu kelimeleri tahmin eder. Gizli katmanda aktivasyon ve bias yoktur: bir [[one-hot|one-hot]] vektörü girdi tablosu \(E\) ile çarpmak yalnızca o kelimenin satırını seçer (Bölüm 2'deki doğrusal katmanın en yalın hâli). Yani eğitilen giriş ağırlıkları <b>bizzat kelimenin koordinatlarıdır</b> — aşağıdaki 8 kelimelik 2B stüdyoda aynı bağlamları paylaşan kelimelerin satırlarının gradyan inişiyle nasıl birbirine yaklaştığını canlı görebilirsiniz.`,
        en: R`Instead of counting the whole corpus into one giant matrix, [[word2vec|word2vec]] (Mikolov et al. 2013) predicts neighbouring words using a single-hidden-layer neural network. The hidden layer has no activation and no bias: multiplying a [[one-hot|one-hot]] vector by the input table \(E\) simply picks that word's row (the barest form of chapter 2's linear layer). The trained input weights <b>literally are the word's coordinates</b> — in the 8-word 2D studio below, watch words that share contexts pull together under gradient descent.`,
      },
      {
        tr: R`İki klasik mimari vardır: <b>Skip-gram</b> ortadaki kelimeden çevresindeki bağlam kelimelerini tahmin eder (yukarıda <code>1 → bağlam</code>); <b>CBOW</b> (<i>Continuous Bag of Words</i>) ise tersini yapar, çevredeki bağlam kelimelerinin vektörlerini gizli katmanda ortalayıp ortadaki hedef kelimeyi tahmin eder (<code>bağlam → 1</code>). CBOW sık kelimelerde daha hızlı ve pürüzsüzdür; Skip-gram ise her komşu çiftini ayrı eğitim örneği yaptığı için seyrek teknik terimlerde daha keskin vektörler öğrenir — bu yüzden mühendislik derlemimizde Skip-gram kullanıyoruz.`,
        en: R`There are two classic variants: <b>Skip-gram</b> predicts surrounding context words from a centre word (<code>1 → context</code> above), whereas <b>CBOW</b> (<i>Continuous Bag of Words</i>) averages the surrounding context vectors in the hidden layer to predict the middle target word (<code>context → 1</code>). CBOW is faster and smooths frequent words; Skip-gram treats every neighbour pair as its own training example, giving sharper vectors for rarer technical terms — which is why we use Skip-gram on our engineering corpus.`,
      },
      {
        tr: R`Her kelimenin iki vektörü vardır: girdi tablosu \(E\)'de merkez vektörü \(v\), çıktı tablosu \(C\)'de bağlam vektörü \(u\) (tek tablo kullanılsaydı bir kelimenin kendisiyle iç çarpımı \(v\cdot v = \|v\|^2\) hep en büyük olur ve her kelime kendi kendisini tahmin etmeye kayardı); bir çiftin puanı \(u \cdot v\)'dir.`,
        en: R`Every word has two vectors: \(v\) as a centre word in the input table \(E\), and \(u\) as a context word in the output table \(C\) (with a single table, \(v \cdot v = \|v\|^2\) would always score highest, pushing every word to predict itself); a pair's score is \(u \cdot v\).`,
      },
      {
        tr: R`Yukarıdaki 8 kelimelik oyuncak ağda tam Softmax \(p(o\mid c) = e^{u_o\cdot v_c}/\sum_{w=1}^{V} e^{u_w\cdot v_c}\) ucuzdur; ama payda bütün sözlük (\(V = 6.775\), büyük dil modellerinde \(50.000+\)) üzerinden toplandığı için her tek çiftte \(O(V)\) işlem yapmak çok pahalıdır. [[negative-sampling|Negatif örnekleme]] bu \(V\)'lik toplamı yalnızca 1 gerçek + 5 rastgele gürültü kelimesinden oluşan ikili sorulara indirir: gerçek komşu için \(\sigma(u_o\cdot v)\) büyütülür; rastgele çekilmiş 5 gürültü kelimesi için \(1 - \sigma(u_k\cdot v) = \sigma(-u_k\cdot v)\) büyütülerek (formüldeki eksi işaretinin nedeni budur) puanları aşağı itilir. Gürültü kelimeleri sıklığın 0,75. kuvvetiyle orantılı çekilir — bu üs hem çok sık bağlaçları biraz dizginler hem de seyrek kelimelere şans verir.`,
        en: R`In the 8-word toy network above, full Softmax \(p(o\mid c) = e^{u_o\cdot v_c}/\sum_{w=1}^{V} e^{u_w\cdot v_c}\) is cheap; but summing the denominator over the entire vocabulary (\(V = 6{,}775\), or \(50{,}000+\) in real LLMs) costs \(O(V)\) per pair. [[negative-sampling|Negative sampling]] replaces that full sum with 1 positive + 5 random binary checks: it pushes \(\sigma(u_o\cdot v)\) up for the true neighbour and pushes \(1 - \sigma(u_k\cdot v) = \sigma(-u_k\cdot v)\) up (hence the minus sign) for 5 random "noise" words. Noise words are drawn in proportion to count to the power 0.75, which both reins in ubiquitous stopwords and gives rarer words a chance to be sampled.`,
      },
      {
        tr: R`İki tablonun toplam parametresi \(2Vd = 2 \cdot 6775 \cdot 50 = 677.500\)'dür; eğitim Bölüm 2'deki gibi gradyan inişidir ve her adımda yalnızca o çiftlerin satırları değişir. Sayım ile tahmin aynı yere varır: Levy ve Goldberg (2014), negatif örneklemeli skip-gram'ın kaydırılmış bir PMI matrisini örtük olarak çarpanlarına ayırdığını gösterdi (ölçtük: iki uzayın aynı kelimeleri bir döndürmeden sonra ortalama 0,73 kosinüsle örtüşüyor). [[fasttext|fastText]] (Bojanowski ve ark. 2017) ise kelimeyi harf parçalarının toplamı olarak öğrenir; görülmemiş Türkçe biçimlere de vektör verir.`,
        en: R`The two tables hold \(2Vd = 2 \cdot 6775 \cdot 50 = 677{,}500\) parameters; training is gradient descent as in chapter 2, updating only the rows of each pair's words. Counting and prediction arrive at the same place: Levy and Goldberg (2014) showed that skip-gram with negative sampling implicitly factorizes a shifted PMI matrix (we measured it: after one rotation, the same words of both spaces overlap with a mean cosine of 0.73). [[fasttext|fastText]] (Bojanowski et al. 2017) learns a word as the sum of its letter pieces, giving unseen Turkish forms a vector too.`,
      },
    ],
    model: {
      tr: R`Bölümün word2vec'i 50 boyutlu, ±5 kelimelik pencereyle ve çift başına 5 gürültü kelimesiyle 30 tur eğitildi; bir turda yaklaşık 1,17 milyon çift. Python'da PyTorch'la; demo ve Eğitim sekmesi aynı algoritmayı, aynı rastgele sayılarla tarayıcıda çalıştırır.`,
      en: R`The chapter's word2vec has 50 dimensions and was trained for 30 epochs with a window of ±5 words and 5 noise words per pair; about 1.17 million pairs per epoch. In Python, with PyTorch; the demo and the Training tab run the same algorithm, with the same random numbers, in the browser.`,
    },
  },
  space: {
    h: { tr: "Gömme uzayını okumak", en: "Reading the embedding space" },
    p: [
      {
        tr: R`Yakınlık Öklid uzaklığıyla değil [[cosine-similarity|kosinüsle]] ölçülür: Öklid uzaklığı vektörün uzunluğundan (normundan) etkilenir — oysa derlemde çok sık geçen kelimeler genellikle daha uzun vektörlere sahiptir; kosinüs vektörleri birim boya bölerek yalnızca <b>yönü (açıyı)</b> karşılaştırır. Bu ölçüyle "kolon"un en yakın komşuları kolonun, kolonlar, kolona, kolonu, kiriş… [[word-analogy|Analojiler]] uzayda bir paralelkenar kurar: \(a\)'dan \(b\)'ye giden ilişki oku \((b - a)\), \(c\)'nin ucuna eklendiğinde \(b - a + c\) hedefi gösterir ("beton → basınç" oku, "donatı"nın ucuna konunca "çekme"yi gösterir). Derlem yazılmadan önce belirlenen 62 analojiden 7'si sayımda ve iki word2vec tohumunda birinci çıkar: basınç − beton + donatı = çekme, uzama − çekme + basınç = kısalma, korozyon − çelik + ahşap = çürüme, kirişin − kiriş + kolon = kolonun… Girişler dışlanmazsa cevap çoğu zaman girişlerden biridir; analojiler küçük bir derlemde kırılgandır.`,
        en: R`Nearness is measured by [[cosine-similarity|cosine similarity]] rather than Euclidean distance: Euclidean distance is skewed by vector magnitude (frequent words often grow longer vectors), whereas cosine divides out the lengths and compares pure <b>direction (angle)</b>. By cosine, the nearest neighbours of "kolon" are kolonun, kolonlar, kolona, kolonu, kiriş… [[word-analogy|Analogies]] trace a parallelogram of meaning: the relation arrow from \(a\) to \(b\) is \((b - a)\), and placing that same arrow on \(c\) lands near \(b - a + c\) (the arrow "concrete → compression" placed on "rebar" points to "tension"). Of 62 analogies written before the corpus, 7 come first in counting and both word2vec seeds: basınç − beton + donatı = çekme, uzama − çekme + basınç = kısalma, korozyon − çelik + ahşap = çürüme, kirişin − kiriş + kolon = kolonun… With the inputs kept, the answer is often one of them; analogies are fragile in a small corpus.`,
      },
      {
        tr: R`<b>Uzay nasıl belirlenir?</b> Kayıp yalnızca \(u \cdot v\) iç çarpımlarına bağlıdır. İki farklı tohumla eğitilen haritayı şeffaf kâğıtlara çizilmiş aynı şehir haritası gibi düşünün: birini döndürseniz (hatta ters çevirseniz) sokaklar arasındaki uzaklıklar ve açılar hiç değişmez, ama kuzey yönü farklı olur. Bu yüzden eksenlerin tek başına anlamı yoktur; okunacak olan komşuluklar ve açılardır. İki tohumda aynı kelimenin iki vektörünün kosinüsü ortalamada −0,07 iken, tek bir ortogonal dönüşüm ([[procrustes|Procrustes]]: iki şeffaf haritayı döndürüp üst üste oturtmak) onları 0,91 kosinüsle çakıştırır. Bölüm 5'teki gizli durum gibi: tabanı serbestti, özdeğerler aynı kalıyordu.`,
        en: R`<b>How is the space determined?</b> The loss depends only on dot products \(u \cdot v\). Picture two models trained with different seeds as two copies of the same city map drawn on tracing paper: rotating (or flipping) one sheet changes which way north points, yet every distance and angle between streets stays identical. That is why individual axes mean nothing; neighbourhoods and angles carry the meaning. Across our two seeds a word's raw vectors average −0.07 cosine, yet one orthogonal alignment ([[procrustes|Procrustes]], laying one tracing sheet over the other) brings them to 0.91. Just like chapter 5's hidden state: its basis was free while its eigenvalues stayed invariant.`,
      },
      {
        tr: R`<b>Çok anlamlılık:</b> her kelimeye tek vektör düşer. "şerit" hem taşıt şeridi hem şerit metre; komşuları iki dala dağılıyor. "kemer" hem emniyet kemeri hem taşıyıcı kemer; "şiddet" hem riskin şiddeti hem deprem şiddeti. Bağlama göre değişen vektörler gerekir: [[polysemy|çok anlamlılığın]] çözümü dikkat mekanizması ve Transformer'dır (7. ve 8. bölümler).`,
        en: R`<b>Polysemy:</b> every word gets one vector. "şerit" is both a traffic lane and a measuring tape; its neighbours spread over two branches. "kemer" is both a safety harness and an arch; "şiddet" both a risk's severity and an earthquake's intensity. Vectors that change with the context are needed: the answer to [[polysemy|polysemy]] is the attention mechanism and the Transformer (chapters 7 and 8).`,
      },
      {
        tr: R`<b>Önyargı:</b> gömme, derlemde ne yazılıysa onu öğrenir; büyük derlemlerde toplumsal önyargılar da vektörlere geçer (Bolukbasi ve ark. 2016). Bizim derlemi bir dil modeli yazdı ve analojilerin kelime çiftleri bilerek birlikte kullanıldı: analojilerin bir kısmı bu yüzden tutuyor. Gerçek bir metinle aynı adımlar başka sonuç verebilir; Kodlama sekmesi bunu denemeyi önerir.`,
        en: R`<b>Bias:</b> an embedding learns what the corpus says; in large corpora, social biases pass into the vectors too (Bolukbasi et al. 2016). Our corpus was written by a language model, and the word pairs of the analogies were used together on purpose: that is part of why some analogies hold. The same steps on a real text may give other results; the Coding tab suggests trying it.`,
      },
    ],
    model: {
      tr: R`Demo, Python'da eğitilen iki word2vec tohumunu üç dalın kelimeleriyle aynı haritada gösterir: önce olduğu gibi, sonra döndürülmüş. Gömme uzayı sekmesinde bütün komşuları, analojileri ve çok anlamlı kelimeleri gezebilirsiniz.`,
      en: R`The demo shows the two word2vec seeds trained in Python on one map with the words of three branches: first as they are, then rotated. On the Embedding space tab you can explore every neighbour, analogy and word with more than one meaning.`,
    },
  },
};

const BRIDGE: Text = {
  tr: R`<b>İkinci oturum.</b> Metni alt-kelime token'larına bölmeyi ve bunun Türkçedeki bedelini gördük. Şimdi vektörlere geçiyoruz: önce saymayla (TF-IDF, birlikte geçme), sonra tahminle (word2vec) ve uzayı okumayla. <i>Küçük bir not:</i> klasik kelime gömmelerinde komşuları ve analojileri doğrudan okuyabilmek için bu oturumda BPE parçaları yerine <b>tam kelimelerle</b> çalışıyoruz; Bölüm 8'deki Transformer ise aynı gömme tablosunu BPE token'larıyla kullanacak.`,
  en: R`<b>Second session.</b> We have seen how to cut text into subword tokens and what that costs in Turkish. Now we move to vectors: first by counting (TF-IDF, co-occurrence), then by prediction (word2vec) and reading the space. <i>Quick note:</i> to make neighbours and analogies easy to read in classical word embeddings, this session works with <b>whole words</b> rather than BPE pieces; Chapter 8's Transformer applies the very same embedding table to BPE tokens.`,
};

const RECAP = {
  h: { tr: "Özet ve kendinizi sınayın", en: "Summary and self-test" },
  p: {
    tr: R`<b>Özet:</b> Yazı, normalizasyon ve parçalama adımlarından sonra sayılara çevrilir. Kelimeye bölmek büyüyen bir [[vocabulary|sözlük]] ve [[oov|görülmemiş kelimeler]] verir. [[bpe|BPE]] sık görülen parçaları birleştirir. Metin ve tokenizer birlikte toplam token sayısını belirler. [[tf-idf|TF-IDF]] aynı kelimeleri eşleştirir. Gömmeler, farklı kelimeler arasında da benzerlik ölçmeye yarar. Sayımla ([[pmi|PPMI]] ve [[svd|SVD]]) veya tahminle ([[word2vec|word2vec]]) öğrenilen uzaylarda komşuları ve açıları karşılaştırabilirsiniz. Bu bölümün statik gömmelerinde bir kelimenin bütün kullanımları aynı vektörü paylaşır. Sıradaki bölümde bağlamın temsil üzerindeki etkisini göreceksiniz.`,
    en: R`<b>Summary:</b> Normalization and tokenization turn text into numbers. Splitting into words gives a growing [[vocabulary|vocabulary]] and [[oov|unseen words]]. [[bpe|BPE]] merges frequent pieces. The text and tokenizer jointly determine the total token count. [[tf-idf|TF-IDF]] matches the same words. Embeddings can also measure similarity between different words. Compare neighbours and angles in spaces learned by counting ([[pmi|PPMI]] and [[svd|SVD]]) or prediction ([[word2vec|word2vec]]). In these static embeddings, all uses of a word share one vector. In the next chapter, see how context changes that representation.`,
  },
  q: {
    tr: R`<b>Kendinizi sınayın:</b> (1) "İŞLEM" kelimesinin Türkçe kurallarla küçük hâli nedir, dilden habersiz bir dönüşüm ne verir? (2) Sözlüğü 10.000 kelime, gömmeleri 100 boyutlu bir skip-gram'ın kaç parametresi var? (3) Bir kelime 100 belgenin 10'unda geçiyorsa idf'i kaçtır (doğal logaritmayla)? (4) İki tohumla eğitilen iki word2vec'te "kolon"un iki vektörü neden farklı ama komşuları neden büyük ölçüde aynı? Önce kendiniz cevaplayın, sonra aşağıdan kontrol edin.`,
    en: R`<b>Test yourself:</b> (1) What is the lower case of "İŞLEM" with the Turkish rules, and what does a conversion that knows no language give? (2) How many parameters does a skip-gram with a vocabulary of 10,000 words and 100-dimensional embeddings have? (3) If a word occurs in 10 of 100 documents, what is its idf (with the natural logarithm)? (4) In two word2vecs trained with two seeds, why are the two vectors of "kolon" different while its neighbours are largely the same? Answer first, then check below.`,
  },
  a: {
    tr: R`(1) "işlem"; dilden habersiz dönüşüm i ile ayrı bir noktadan (U+0307) başlayan bir "işlem" verir: göze aynı ama aranınca bulunmaz. (2) \(2 \cdot 10.000 \cdot 100 = 2.000.000\): kelime ve bağlam tabloları; yalnızca birini saymak (1.000.000) tipik bir hatadır. (3) \(\ln(100/10) = \ln 10 \approx 2{,}30\). (4) Kayıp yalnızca iç çarpımlara bağlı: bütün vektörleri döndürmek kaybı değiştirmez, bu yüzden her eğitim başka bir yöne düşer. Dönme açıları korur; komşuluklar derlemden gelir. Bizim iki tohumumuzda en yakın 10 komşunun %58'i ortak; bir dönmeden sonra iki vektörün kosinüsü 0,91.`,
    en: R`(1) "işlem"; a conversion that knows no language gives an "işlem" that starts with an i and a separate dot (U+0307): the same to the eye but not found when searched. (2) \(2 \cdot 10{,}000 \cdot 100 = 2{,}000{,}000\): the word table and the context table; counting only one of them (1,000,000) is a typical mistake. (3) \(\ln(100/10) = \ln 10 \approx 2.30\). (4) The loss depends only on dot products: rotating all vectors does not change it, so every training falls in another direction. A rotation keeps angles; neighbourhoods come from the corpus. In our two seeds, 58% of the 10 nearest neighbours are the same; after one rotation the cosine of the two vectors is 0.91.`,
  },
  next: {
    tr: R`<b>Sıradaki adım ne?</b> Bu bölümdeki gömmeler <i>statiktir</i>: “basınç” kelimesi ister betonarme kirişte ister su borusunda geçsin hep aynı vektörü alır. Bölüm 7'deki [[attention|<b>Dikkat (Attention)</b>]] mekanizması kelimelerin cümle içinde birbirine bakmasını sağlayarak her kelimenin vektörünü bağlama göre canlı biçimde güncelleyecektir.`,
    en: R`<b>What comes next?</b> Embeddings in this chapter are <i>static</i>: “basınç” gets the exact same vector whether it describes concrete stress or water pressure. Chapter 7's [[attention|<b>Attention</b>]] mechanism lets words in a sentence look at each other and update every word's vector dynamically from its context.`,
  },
};

/** Sections in reading order: id, text, formulas after paragraph n, demo. */
const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["e-text", S.text, {}, textDemo],
  ["e-words", S.words, { 0: R`f(r) \approx \frac{f(1)}{r^{s}}`, 1: R`V(N) \approx K\,N^{\beta}` }, wordsDemo],
  [
    "e-bpe",
    S.bpe,
    {
      1: {
        tr: R`(a, b) = \operatorname*{arg\,max}_{(x,\,y)}\ \text{sayı}(x\,y) \;\Rightarrow\; a\;b \to ab`,
        en: R`(a, b) = \operatorname*{arg\,max}_{(x,\,y)}\ \text{count}(x\,y) \;\Rightarrow\; a\;b \to ab`,
      },
    },
    bpeDemo,
  ],
  [
    "e-cost",
    S.cost,
    {
      1: {
        tr: R`\frac{\text{token}_{\text{TR}}}{\text{token}_{\text{EN}}} = \frac{56\,991}{59\,345} \approx 0{,}96, \qquad \frac{126\,012}{59\,345} \approx 2{,}12`,
        en: R`\frac{\text{tokens}_{\text{TR}}}{\text{tokens}_{\text{EN}}} = \frac{56\,991}{59\,345} \approx 0.96, \qquad \frac{126\,012}{59\,345} \approx 2.12`,
      },
    },
    costDemo,
  ],
  [
    "e-tfidf",
    S.tfidf,
    {
      1: R`\text{tfidf}(w, d) = \text{tf}(w, d)\cdot \log\frac{N}{\text{df}(w)}, \qquad \cos(x, y) = \frac{x \cdot y}{\lVert x\rVert\,\lVert y\rVert}`,
    },
    tfidfDemo,
  ],
  [
    "e-count",
    S.count,
    {
      1: R`\text{PMI}(w, c) = \log \frac{P(w, c)}{P(w)\,P(c)}, \qquad \text{PPMI} = \max(0, \text{PMI})`,
      2: R`M \approx U_k\,\Sigma_k\,V_k^{\mathsf T}, \qquad E = U_k\,\Sigma_k^{1/2}`,
    },
    countDemo,
  ],
  [
    "e-w2v",
    S.w2v,
    {
      3: R`p(o \mid c) = \frac{e^{u_o \cdot v_c}}{\sum_{w=1}^{V} e^{u_w \cdot v_c}} \;\xrightarrow{\text{NS}}\; L = -\log \sigma(u_o \cdot v) - \sum_{k=1}^{5} \log \sigma(-u_k \cdot v)`,
    },
    w2vDemo,
  ],
  [
    "e-space",
    S.space,
    {
      1: R`(uR) \cdot (vR) = u \cdot v \quad (R^{\mathsf T}R = I), \qquad R = \operatorname*{arg\,min}_{R^{\mathsf T}R = I} \lVert BR - A \rVert`,
    },
    spaceDemo,
  ],
];

/** The Math tab section behind each Theory section ("∑ The math →"). */
const MATH_LINKS: Record<string, string> = {
  "e-words": "em-zipf",
  "e-bpe": "em-bpe",
  "e-tfidf": "em-tfidf",
  "e-count": "em-ppmi",
  "e-w2v": "em-sgns",
  "e-space": "em-space",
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
    { class: "card t-intro pc-intro", id: "e-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );
  const sections = ORDER.map(([id, s, formulas, demo], k) => {
    const paragraphs: (Node | null)[] = [];
    if (id === "e-tfidf") paragraphs.push(html("p", { class: "t-bridge" }, BRIDGE));
    s.p.forEach((p, i) => {
      paragraphs.push(html("p", {}, p));
      const f = formulas[i];
      if (f) paragraphs.push(formula(typeof f === "string" ? f : T(f)));
    });
    paragraphs.push(html("div", { class: "in-model" }, s.model));
    const card = sectionCard(id, k + 1, s.h, paragraphs, demo(), MATH_LINKS[id] ?? null);
    if (id === "e-w2v") {
      card.classList.add("eb-w2v-section");
      const headEl = card.querySelector(".t-head");
      const firstP = card.querySelector(".t-text > p");
      if (headEl) {
        if (firstP) card.prepend(headEl, firstP, toyW2vBridge());
        else card.prepend(headEl, toyW2vBridge());
      }
    }
    return card;
  });
  const recap = h(
    "div",
    { class: "card t-intro", id: "e-recap" },
    h(
      "div",
      { class: "t-intro-text" },
      h("h2", { text: T(RECAP.h) }),
      html("p", {}, RECAP.p),
      html("p", {}, RECAP.q),
      h("details", { class: "t-answers" }, h("summary", { text: T({ tr: "Cevaplar", en: "Answers" }) }), html("p", {}, RECAP.a)),
      html("p", {}, RECAP.next),
      h(
        "div",
        { class: "chapter-next-actions" },
        h("button", {
          class: "btn small primary",
          type: "button",
          "data-go": "tokenizer",
          text: T({ tr: "Tokenizer laboratuvarını aç →", en: "Open Tokenizer lab →" }),
        }),
        h("button", {
          class: "btn small",
          type: "button",
          "data-go": "space",
          text: T({ tr: "Gömme uzayında gezin →", en: "Explore Embedding space →" }),
        }),
        h("button", {
          class: "btn small",
          type: "button",
          "data-go": "practice",
          text: T({ tr: "Alıştırmalarla pekiştir →", en: "Check with practice →" }),
        }),
      ),
      nextChapterCard(),
    ),
  );
  panel.replaceChildren(intro, ...sections, recap);
  built = true;
}

document.addEventListener("DOMContentLoaded", build);
document.addEventListener("lang-change", () => {
  if (built) build();
});
