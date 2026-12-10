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
      tr: R`Bölüm iki oturuma bölünebilir: 1–4. kısımlar metinden token'a (harfler, kelimeler, BPE ve Türkçenin token bedeli), 5–8. kısımlar token'dan vektöre (TF-IDF, sayım, word2vec) ve gömme uzayını okumaya. Bölüm 2'deki doğrusal katman ve [[gradient-descent|gradyan inişi]], Bölüm 3'teki [[softmax|softmax]] burada da temel kavramlardır.`,
      en: R`The chapter can be split into two sessions: sections 1–4 go from text to tokens (letters, words, BPE and what Turkish costs in tokens), sections 5–8 from tokens to vectors (TF-IDF, counting, word2vec) and to reading the embedding space. Chapter 2's linear layer and [[gradient-descent|gradient descent]] and chapter 3's [[softmax|softmax]] are the basics here too.`,
    },
  ],
  compare: {
    title: { tr: "Görüntüden metne", en: "From images to text" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "CNN (Bölüm 3)", en: "CNN (chapter 3)" },
      { tr: "Bu bölüm", en: "This chapter" },
    ],
    rows: [
      [
        { tr: "Girdi", en: "Input" },
        { tr: "pikseller: 0–255 arası sayılar", en: "pixels: numbers from 0 to 255" },
        { tr: "harfler: önce sayıya çevrilmeli", en: "letters: they must first become numbers" },
      ],
      [
        { tr: "Birim", en: "Unit" },
        { tr: "bir piksel", en: "a pixel" },
        { tr: "bir token: kelime, harf ya da alt-kelime", en: "a token: a word, a letter or a subword" },
      ],
      [
        { tr: "Komşuluk", en: "Neighbourhood" },
        { tr: "görüntüde yan yana", en: "side by side in the image" },
        { tr: "metinde yakın geçen kelimeler", en: "words that occur near each other" },
      ],
      [
        { tr: "Öğrenilen", en: "What is learned" },
        { tr: "filtreler", en: "filters" },
        { tr: "her kelime için bir vektör", en: "a vector for every word" },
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
        tr: R`Bilgisayar harfleri sayı olarak tutar. [[unicode|Unicode]] her harfe bir numara verir, kod noktası: "a" U+0061 (97), "ş" U+015F (351), "İ" U+0130 (304). Dosyada bu numaralar UTF-8 baytlarıyla durur: İngilizce harfler 1 bayt, Türkçenin ş, ğ, ı, ö, ü, ç, İ harfleri 2 bayt. Derlemimizin Türkçe belgeleri 1.901.555 karakter ama 2.101.617 bayt tutuyor.`,
        en: R`A computer keeps letters as numbers. [[unicode|Unicode]] gives every letter a number, a code point: "a" is U+0061 (97), "ş" U+015F (351), "İ" U+0130 (304). In a file these numbers are stored as UTF-8 bytes: English letters take 1 byte, Turkish ş, ğ, ı, ö, ü, ç, İ take 2. The Turkish documents of our corpus hold 1,901,555 characters but 2,101,617 bytes.`,
      },
      {
        tr: R`Aynı harf iki biçimde yazılabilir: "ş" tek bir kod noktasıdır, ama "s" ile ayrı bir çengel (U+0327) de ekranda "ş" görünür. Göze aynı, bilgisayara farklıdırlar: biri aranınca öbürü bulunmaz. Metin bu yüzden önce tek bir biçime getirilir (normalizasyon; NFC her harfi mümkünse tek kod noktasına toplar). Bölümün kodu her metni önce NFC'ye çevirir.`,
        en: R`One letter can be written in two ways: "ş" is a single code point, but "s" followed by a separate cedilla (U+0327) also shows as "ş". They look the same and are different to the computer: search for one and the other is not found. So text is first brought to one form (normalization; NFC puts every letter into a single code point where it can). The chapter's code turns every text into NFC first.`,
      },
      {
        tr: R`Büyük–küçük harf de dile bağlıdır. Çoğu programlama dilinin varsayılan dönüşümü "I"yı "i" yapar; Türkçede "ı" olmalı. "İ"nin küçüğü de "i" yerine "i" ve ayrı bir nokta (U+0307) olur. "IŞIK" "işik" olur; "İZMİR" ise noktası iki kez yazılmış bir "izmir". Arama ve sayım bundan bozulur. Bölümün kodu dönüşümü Türkçe kurallarla yapar: önce I → ı ve İ → i, sonra öbür harfler.`,
        en: R`Upper and lower case depend on the language too. Most programming languages turn "I" into "i" by default; in Turkish it should be "ı". The lower case of "İ" becomes "i" plus a separate dot (U+0307) instead of "i". "IŞIK" (light) becomes "işik"; "İZMİR" an "izmir" with its dot written twice. Searching and counting break. The chapter's code changes case with the Turkish rules: first I → ı and İ → i, then the other letters.`,
      },
    ],
    model: {
      tr: R`Bu bölümde bir kelime, NFC'ye ve Türkçe küçük harfe çevrilmiş metindeki harf dizileridir. Rakamlar, noktalama ve boşluk kelimeleri ayırır: "TBDY'ye" iki kelime verir (tbdy, ye), "C30/37" yalnızca "c". Her kuralın bir bedeli var; gerçek tokenizer'lar rakamları ve noktalamayı da token yapar.`,
      en: R`In this chapter a word is a run of letters in text turned into NFC and Turkish lower case. Digits, punctuation and spaces separate words: "TBDY'ye" gives two words (tbdy, ye), "C30/37" only "c". Every rule has a price; real tokenizers make tokens of digits and punctuation too.`,
    },
  },
  words: {
    h: { tr: "Kelimeler ve sözlük", en: "Words and the vocabulary" },
    p: [
      {
        tr: R`Metni kelimelere bölünce bir [[vocabulary|sözlük]] çıkar: farklı kelimelerin listesi. Derlemde 251.632 kelime, 28.081 farklı kelime var. En sık kelime "ve", 6.916 kez; kelimelerin %47'si (13.296'sı) yalnızca bir kez geçiyor. [[zipf-law|Zipf yasası]] bunu anlatır: sıklığa göre sıralanınca r. kelimenin sıklığı kabaca \(1/r^s\) ile düşer.`,
        en: R`Splitting text into words gives a [[vocabulary|vocabulary]]: the list of different words. The corpus has 251,632 words, 28,081 different ones. The most frequent word is "ve" (and), 6,916 times; 47% of the words (13,296) occur only once. [[zipf-law|Zipf's law]] describes this: sorted by frequency, the frequency of the r-th word falls roughly as \(1/r^s\).`,
      },
      {
        tr: R`Metin büyüdükçe sözlük büyümeye devam eder ([[heaps-law|Heaps yasası]]): derlemde N kelimeden sonra yaklaşık \(3{,}5\,N^{0{,}74}\) farklı kelime. On beşinci dal bile sözlüğe 1.154 yeni kelime getiriyor. Türkçe eklemeli bir dildir: bir kök onlarca biçim alır. "kolon" derlemde 30 biçimde geçiyor: kolon, kolonun, kolonların, kolonlar, kolonlarda… Demodaki 30 belgenin Türkçesi İngilizcesinden daha az kelimeyle yazılmış ama iki kattan fazla farklı kelime taşıyor.`,
        en: R`As the text grows, the vocabulary keeps growing ([[heaps-law|Heaps' law]]): in the corpus, after N words there are about \(3.5\,N^{0.74}\) different words. Even the fifteenth branch brings 1,154 new words. Turkish is agglutinative: a root takes dozens of forms. "kolon" (column) occurs in 30 forms in the corpus: kolon, kolonun, kolonların, kolonlar, kolonlarda… The Turkish of the demo's 30 documents uses fewer words than their English but carries more than twice as many different words.`,
      },
      {
        tr: R`Sözlükte olmayan bir biçim [[oov|görülmemiş kelimedir]]: kelimelerle çalışan bir model onu tanımaz. Her daldan rastgele 3 belge ayrılınca, bu 45 belgenin 54.048 kelimesinin %6,9'u öbür belgelerde hiç geçmiyor. "kolonlarımızdakiler" derlemde yok; ama "kolon", "lar", "ımız", "daki" var. Parçalara bölmek bir çıkış yolu: sonraki kısım.`,
        en: R`A form that is not in the vocabulary is an [[oov|unseen word]]: a model that works with words does not know it. With 3 documents of every branch set aside at random, 6.9% of the 54,048 words of these 45 documents never occur in the others. "kolonlarımızdakiler" (the ones in our columns) is not in the corpus; but "kolon", "lar", "ımız", "daki" are. Splitting into pieces is a way out: the next section.`,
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
        tr: R`Harflere bölmek görülmemiş kelime sorununu bitirir: derlemin bütün kelimeleri 108 sembolle yazılır (harfler ve kelime sonu işaretli biçimleri). Ama diziler uzar (kelime başına 5,86 harf) ve tek bir harf anlam taşımaz. Kelime ile harf arasında bir yol var: alt-kelimeler.`,
        en: R`Splitting into letters ends the unseen-word problem: every word of the corpus is written with 108 symbols (the letters and their forms marked as word ends). But the sequences get long (5.86 letters per word) and a single letter carries no meaning. There is a way between words and letters: subwords.`,
      },
      {
        tr: R`[[bpe|BPE]] (byte pair encoding) her kelimeyi harflerine ayırarak başlar; son harf bir kelime sonu işareti taşır. Sonra derlemde en sık yan yana gelen iki parçayı birleştirir ve bunu tekrarlar. Öğrenilen birleştirme tablosu sırayla uygulanınca yeni bir kelime de bilinen parçalara bölünür. Yöntem Gage'in 1994'teki bir sıkıştırma algoritmasıdır; Sennrich, Haddow ve Birch 2016'da çeviride kelime bölmek için kullandı.`,
        en: R`[[bpe|BPE]] (byte pair encoding) starts with every word split into letters; the last letter carries an end-of-word mark. Then it merges the two pieces that stand side by side most often in the corpus, and repeats. Applied in order, the learned table of merges also splits a new word into known pieces. The method is Gage's compression algorithm of 1994; Sennrich, Haddow and Birch used it in 2016 to split words for translation.`,
      },
      {
        tr: R`Türkçede BPE ekleri kendisi bulur. Derlemin 2.000 birleştirmelik BPE'sinde en sık kelime sonu parçaları arasında ler, lar, nın, ları, dır gibi ekler var; "-dır" 81., "-nın" 82., "-lar" 84., "-ler" 90. birleştirmede doğuyor. Kimse ek listesi vermedi: yalnızca sıklık. "kolonlarımızdakiler" artık kolon · ları · mı · z · daki · ler; derlemin bir kelimesi ortalama 1,78 token.`,
        en: R`In Turkish, BPE finds the suffixes by itself. In the corpus's BPE of 2,000 merges, the most frequent word-final pieces include suffixes such as ler, lar, nın, ları, dır; "-dır" is born at merge 81, "-nın" at 82, "-lar" at 84, "-ler" at 90. Nobody gave it a list of suffixes: frequency alone. "kolonlarımızdakiler" is now kolon · ları · mı · z · daki · ler; a word of the corpus is 1.78 tokens on average.`,
      },
      {
        tr: R`Başka alt-kelime tokenizer'ları da var: [[wordpiece|WordPiece]] (BERT) birleştirmeyi olasılıkla seçer; [[unigram-lm|Unigram]] (Kudo 2018) büyük bir parça listesinden başlayıp küçülür; [[byte-bpe|bayt düzeyi BPE]] (GPT-2) harfler yerine UTF-8 baytlarından başlar, böylece hiçbir karakter bilinmez kalmaz.`,
        en: R`There are other subword tokenizers: [[wordpiece|WordPiece]] (BERT) chooses merges by likelihood; [[unigram-lm|Unigram]] (Kudo 2018) starts from a large list of pieces and shrinks it; [[byte-bpe|byte-level BPE]] (GPT-2) starts from UTF-8 bytes instead of letters, so no character is ever unknown.`,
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
        tr: R`Dil modelleri metni token olarak okur; ücret, hız ve modelin bir seferde görebileceği metnin uzunluğu (bağlam penceresi) token'la ölçülür. Aynı içerik bir dilde daha çok token tutuyorsa o dil daha pahalıdır ve pencereye daha az sığar.`,
        en: R`Language models read text as tokens; cost, speed and the length of text a model can see at once (the context window) are measured in tokens. If the same content takes more tokens in one language, that language costs more and less of it fits in the window.`,
      },
      {
        tr: R`Ölçtük: 30 belge hem Türkçe hem İngilizce (Türkçede 28.934, İngilizcede 43.132 kelime). Her dil, aynı içeriğin yarısıyla eğitilmiş kendi BPE'siyle bölününce (2.000 birleştirme) Türkçe 56.991, İngilizce 59.345 token tutuyor: Türkçe daha az kelimeyle yazılıyor ama kelime başına daha çok token tutuyor, toplamda neredeyse eşitler (0,96 kat). İngilizceyle eğitilmiş BPE ise Türkçe metni 126.012 token'a böler: İngilizcenin 2,12 katı.`,
        en: R`We measured it: 30 documents in both Turkish and English (28,934 words in Turkish, 43,132 in English). Split by each language's own BPE (2,000 merges), trained on half of the same content, the Turkish takes 56,991 tokens and the English 59,345: Turkish is written with fewer words but more tokens per word, and in total they are almost equal (0.96 times). The BPE trained on English, though, cuts the Turkish into 126,012 tokens: 2.12 times the English.`,
      },
      {
        tr: R`Büyük dil modellerinin tokenizer'ları çoğunlukla İngilizce ağırlıklı metinle eğitilir; Türkçe metin bu yüzden daha çok token tutar, daha pahalıdır ve pencereye daha az sığar. Çok dilli tokenizer'lar bu farkı azaltmaya çalışır. Gömmelerle arama ve büyük dil modelleriyle soru cevaplama (ders planında 13. hafta) bu bedeli doğrudan öder.`,
        en: R`The tokenizers of large language models are mostly trained on text that is largely English; Turkish text therefore takes more tokens, costs more and less of it fits in the window. Multilingual tokenizers try to shrink the gap. Search with embeddings and answering questions with large language models (week 13 of the course) pay this price directly.`,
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
        tr: R`Bir kelimeyi vektöre çevirmenin en kaba yolu [[one-hot|one-hot]]: sözlükte 28.081 kelime varsa her kelime 28.081 sayılık, tek bir 1 taşıyan bir vektör. Her iki kelime birbirine eşit uzaklıktadır; "kolon" ile "sütun" arasındaki yakınlık, "kolon" ile "otobüs" arasındakinden farksızdır.`,
        en: R`The crudest way to turn a word into a vector is [[one-hot|one-hot]]: with 28,081 words in the vocabulary, every word is a vector of 28,081 numbers with a single 1. Every two words are equally far apart; "kolon" (column) is as close to "sütun" (pillar) as to "otobüs" (bus).`,
      },
      {
        tr: R`Bir belge, kelimelerinin one-hot vektörlerinin toplamıyla, yani kelime sayılarıyla temsil edilebilir: [[bag-of-words|kelime torbası]] (sıra kaybolur). [[tf-idf|TF-IDF]] bu sayıları ağırlıklandırır: her belgede geçen "ve" bir şey söylemez, az belgede geçen "savak" çok şey söyler. İki metin [[cosine-similarity|kosinüs benzerliğiyle]] karşılaştırılır.`,
        en: R`A document can stand for the sum of its words' one-hot vectors, that is, its word counts: a [[bag-of-words|bag of words]] (the order is lost). [[tf-idf|TF-IDF]] weights these counts: "ve" (and), in every document, says nothing; "savak" (weir), in few, says a lot. Two texts are compared by [[cosine-similarity|cosine similarity]].`,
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
        tr: R`Bunu saymak kolay: her kelime çifti için ±5 kelimelik pencerede kaç kez yan yana geldikleri. Bu bir birlikte geçme matrisidir; en az 5 kez geçen 6.775 kelimenin 572.486 farklı çifti birlikte geçiyor (matristeki 1.143.355 dolu hücrede her çift iki kez var: (a, b) ve (b, a)). Ham sayılarda "ve" gibi sık kelimeler baskındır. [[pmi|PMI]] "beklenenden ne kadar sık?" diye sorar; negatifleri 0 yapılınca PPMI olur.`,
        en: R`This is easy to count: for every pair of words, how often they come within ±5 words of each other. That is a co-occurrence matrix; 572,486 different pairs of the 6,775 words that occur at least 5 times occur together (every pair is in the matrix's 1,143,355 filled cells twice: (a, b) and (b, a)). In raw counts, frequent words such as "ve" (and) dominate. [[pmi|PMI]] asks "how much more often than expected?"; setting its negative values to 0 gives PPMI.`,
      },
      {
        tr: R`Matris büyük ve seyrektir (6.775 × 6.775). [[svd|SVD]] onu en güçlü k yönüne indirir: her kelime k = 50 sayılık yoğun bir vektör olur (LSA, Deerwester ve ark. 1990). İlk tekil değer öbürlerinden çok büyük (599,7); sonrakiler yavaş iner: ikincisi 215,5, ellincisi 88,1. Sayfada ve Python'da, matrisi hiç tam yazmadan, rastgele yönlerle çalışan bir SVD kullanılır.`,
        en: R`The matrix is large and sparse (6,775 × 6,775). [[svd|SVD]] brings it down to its k strongest directions: every word becomes a dense vector of k = 50 numbers (LSA, Deerwester et al. 1990). The first singular value is much larger than the others (599.7); the rest fall slowly: the second is 215.5, the fiftieth 88.1. The page and Python use an SVD that works with random directions and never writes the matrix out in full.`,
      },
    ],
    model: {
      tr: R`Bu derlemde sayım, sonraki kısmın tahmine dayanan yönteminden iyi çıktı: önceden yazılmış 108 ilişkili kelime çiftinin %51'inde kelimelerden biri öbürünün en yakın 10 komşusu arasında (word2vec'te %43–44).`,
      en: R`On this corpus, counting did better than the prediction method of the next section: in 51% of 108 related word pairs written in advance, one word is among the other's 10 nearest neighbours (43–44% with word2vec).`,
    },
  },
  w2v: {
    h: { tr: "Tahminle öğrenmek: word2vec", en: "Learning by prediction: word2vec" },
    p: [
      {
        tr: R`[[word2vec|word2vec]] (Mikolov ve ark. 2013) saymak yerine tahmin eder. Skip-gram, ortadaki kelimeden komşularını tahmin etmeye çalışır. Her kelimenin iki vektörü vardır: kelime olarak v, başka bir kelimenin bağlamı olarak u; bir çiftin puanı \(u \cdot v\).`,
        en: R`[[word2vec|word2vec]] (Mikolov et al. 2013) predicts instead of counting. Skip-gram tries to predict a word's neighbours from the word. Every word has two vectors: v as a word, u as another word's context; a pair's score is \(u \cdot v\).`,
      },
      {
        tr: R`Komşuyu 6.775 kelimenin hepsi arasından seçen tam bir softmax pahalıdır. [[negative-sampling|Negatif örnekleme]] bunun yerine daha kolay bir soru sorar: "bu çift gerçek mi, rastgele mi?" Gerçek çiftin puanı büyük, rastgele çekilmiş 5 "gürültü" kelimesininki küçük olsun. Gürültü kelimeleri sayının 0,75. kuvvetiyle orantılı çekilir; "ve", "bir" gibi çok sık kelimeler metinden rastgele atılarak seyreltilir.`,
        en: R`A full softmax choosing the neighbour among all 6,775 words is expensive. [[negative-sampling|Negative sampling]] asks an easier question instead: "is this pair real or random?" The real pair's score should be large, that of 5 randomly drawn "noise" words small. Noise words are drawn in proportion to their count to the power 0.75; very frequent words such as "ve" and "bir" are thinned out by dropping them from the text at random.`,
      },
      {
        tr: R`Gömme katmanı bir [[one-hot|one-hot]] vektörün bir matrisle çarpımıdır, yani matristen bir satır seçer: Bölüm 2'deki doğrusal katmanın biassız ve tek bir 1'li girdili hâli. İki tablonun parametresi \(2Vd = 2 \cdot 6775 \cdot 50 = 677.500\). Eğitim Bölüm 2'deki gibi gradyan inişidir; her adımda yalnızca o çiftlerin satırları değişir.`,
        en: R`An embedding layer is a [[one-hot|one-hot]] vector times a matrix, so it picks a row of the matrix: chapter 2's linear layer without a bias and with an input holding a single 1. The two tables have \(2Vd = 2 \cdot 6775 \cdot 50 = 677{,}500\) parameters. Training is gradient descent as in chapter 2; each step changes only the rows of those pairs.`,
      },
      {
        tr: R`Sayım ile tahmin aynı yere varır: Levy ve Goldberg 2014, negatif örneklemeli skip-gram'ın kaydırılmış bir PMI matrisini örtük olarak çarpanlarına ayırdığını gösterdi. Ölçtük: iki uzayın aynı kelimeleri bir döndürmeden sonra ortalama 0,73 kosinüsle örtüşüyor. [[fasttext|fastText]] (Bojanowski ve ark. 2017) ise kelimeyi harf parçalarının toplamı olarak öğrenir; görülmemiş Türkçe biçimlere de vektör verir.`,
        en: R`Counting and prediction arrive at the same place: Levy and Goldberg 2014 showed that skip-gram with negative sampling implicitly factorizes a shifted PMI matrix. We measured it: after one rotation the same words of the two spaces overlap with a mean cosine of 0.73. [[fasttext|fastText]] (Bojanowski et al. 2017) learns a word as the sum of its letter pieces; it gives unseen Turkish forms a vector too.`,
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
        tr: R`Yakınlık [[cosine-similarity|kosinüsle]] ölçülür: "kolon"un en yakın komşuları kolonun, kolonlar, kolona, kolonu, kiriş… [[word-analogy|Benzetmeler]] vektör aritmetiğidir: "kral − erkek + kadın ≈ kraliçe" gibi, \(b - a + c\)'ye en yakın kelime aranır. Derlem yazılmadan önce yazılan 62 benzetmeden 7'si sayımda ve iki word2vec tohumunda birinci: basınç − beton + donatı = çekme, uzama − çekme + basınç = kısalma, korozyon − çelik + ahşap = çürüme, kirişin − kiriş + kolon = kolonun… Girişler dışlanmazsa cevap çoğu zaman girişlerden biridir. Benzetmeler küçük bir derlemde kırılgandır: liste derlem büyüdükçe değişti.`,
        en: R`Nearness is measured by the [[cosine-similarity|cosine]]: the nearest neighbours of "kolon" are kolonun, kolonlar, kolona, kolonu, kiriş… [[word-analogy|Analogies]] are vector arithmetic: as in "king − man + woman ≈ queen", the word nearest \(b - a + c\) is sought. Of 62 analogies written before the corpus, 7 come first with counting and with both word2vec seeds: basınç − beton + donatı = çekme (compression − concrete + rebar = tension), uzama − çekme + basınç = kısalma, korozyon − çelik + ahşap = çürüme, kirişin − kiriş + kolon = kolonun… With the inputs kept, the answer is often one of them. Analogies are fragile in a small corpus: the list changed as the corpus grew.`,
      },
      {
        tr: R`<b>Uzay nasıl belirlenir?</b> Kayıp yalnızca \(u \cdot v\) iç çarpımlarına bağlıdır. Bütün kelime vektörlerini aynı dönmeyle ya da yansımayla çevirirseniz (bağlam vektörlerini de) iç çarpımlar, dolayısıyla kayıp değişmez. Bu yüzden eksenlerin kendi başına anlamı yoktur; okunacak olan komşuluklar ve açılardır. İki tohumla eğitilen iki uzayda aynı kelimenin iki vektörünün kosinüsü ortalamada −0,07: bambaşka yönler. Tek bir ortogonal dönüşüm ([[procrustes|Procrustes]]: bir dönme, bizim iki tohumda bir de yansıma) onları üst üste getirir: 0,91. Bu bölümde kısaca "dönme" derken yansımayı da katıyoruz: ikisi de açıları korur. Bölüm 5'teki gizli durum gibi: tabanı serbestti, özdeğerler aynı kalıyordu.`,
        en: R`<b>How is the space determined?</b> The loss depends only on the dot products \(u \cdot v\). Turn or mirror all word vectors in the same way (and the context vectors too) and the dot products, hence the loss, stay the same. That is why the axes mean nothing by themselves; what there is to read are neighbourhoods and angles. In two spaces trained with two seeds, the cosine between a word's two vectors is −0.07 on average: entirely different directions. A single orthogonal transformation ([[procrustes|Procrustes]]: a rotation, with our two seeds a reflection too) lays them on each other: 0.91. In this chapter "rotation" includes reflections for short: both keep angles. Like the hidden state of chapter 5: its basis was free, its eigenvalues stayed the same.`,
      },
      {
        tr: R`<b>Çok anlamlılık:</b> her kelimeye tek vektör düşer. "şerit" hem taşıt şeridi hem şerit metre; komşuları iki dala dağılıyor. "kemer" hem emniyet kemeri hem taşıyıcı kemer; "şiddet" hem riskin şiddeti hem deprem şiddeti. Bağlama göre değişen vektörler gerekir: [[polysemy|çok anlamlılığın]] çözümü dikkat mekanizması ve Transformer'dır (7. ve 8. bölümler).`,
        en: R`<b>Polysemy:</b> every word gets one vector. "şerit" is both a traffic lane and a measuring tape; its neighbours spread over two branches. "kemer" is both a safety harness and an arch; "şiddet" both a risk's severity and an earthquake's intensity. Vectors that change with the context are needed: the answer to [[polysemy|polysemy]] is the attention mechanism and the Transformer (chapters 7 and 8).`,
      },
      {
        tr: R`<b>Önyargı:</b> gömme, derlemde ne yazılıysa onu öğrenir; büyük derlemlerde toplumsal önyargılar da vektörlere geçer (Bolukbasi ve ark. 2016). Bizim derlemi bir dil modeli yazdı ve benzetmelerin kelime çiftleri bilerek birlikte kullanıldı: benzetmelerin bir kısmı bu yüzden tutuyor. Gerçek bir metinle aynı adımlar başka sonuç verebilir; Kodlama sekmesi bunu denemeyi önerir.`,
        en: R`<b>Bias:</b> an embedding learns what the corpus says; in large corpora, social biases pass into the vectors too (Bolukbasi et al. 2016). Our corpus was written by a language model, and the word pairs of the analogies were used together on purpose: that is part of why some analogies hold. The same steps on a real text may give other results; the Coding tab suggests trying it.`,
      },
    ],
    model: {
      tr: R`Demo, Python'da eğitilen iki word2vec tohumunu üç dalın kelimeleriyle aynı haritada gösterir: önce olduğu gibi, sonra döndürülmüş. Gömme uzayı sekmesinde bütün komşuları, benzetmeleri ve çok anlamlı kelimeleri gezebilirsiniz.`,
      en: R`The demo shows the two word2vec seeds trained in Python on one map with the words of three branches: first as they are, then rotated. On the Embedding space tab you can explore every neighbour, analogy and word with more than one meaning.`,
    },
  },
};

const BRIDGE: Text = {
  tr: R`<b>İkinci oturum.</b> Metni token'lara bölmeyi ve bunun Türkçedeki bedelini gördük. Şimdi token'ları vektöre çeviriyoruz: önce saymayla (TF-IDF, birlikte geçme), sonra tahminle (word2vec); sonunda gömme uzayının nasıl belirlendiğini okuyoruz.`,
  en: R`<b>Second session.</b> We have seen how to cut text into tokens and what that costs in Turkish. Now we turn tokens into vectors: first by counting (TF-IDF, co-occurrence), then by prediction (word2vec); at the end we read how the embedding space is determined.`,
};

const RECAP = {
  h: { tr: "Özet ve kendinizi sınayın", en: "Summary and self-test" },
  p: {
    tr: R`<b>Özet:</b> Bilgisayar için metin bir sayı dizisidir; Türkçe harfler Unicode'da, normalizasyonda ve büyük–küçük harfte dikkat ister. Kelimeye bölmek büyüyen bir [[vocabulary|sözlük]] ve [[oov|görülmemiş kelimeler]] verir; [[bpe|BPE]] yalnızca sıklıkla alt-kelimeleri, Türkçede ekleri bulur. Tokenizer'ın dili token sayısını, yani bedeli belirler. [[tf-idf|TF-IDF]] aynı kelimeleri eşleştirir; gömmeler yakın kelimeleri. Gömmeler sayımla ([[pmi|PPMI]] ve [[svd|SVD]]) ya da tahminle ([[word2vec|word2vec]]) öğrenilir ve ikisi aynı yere varır. Uzayda yalnızca komşuluklar ve açılar anlamlıdır; eksenler bir dönme kadar serbesttir. Her kelimeye tek vektör düştüğü için çok anlamlılık çözülmez: dikkat mekanizmasına köprü.`,
    en: R`<b>Summary:</b> to a computer, text is a sequence of numbers; Turkish letters need care in Unicode, in normalization and in case. Splitting into words gives a growing [[vocabulary|vocabulary]] and [[oov|unseen words]]; [[bpe|BPE]] finds subwords, in Turkish the suffixes, from frequency alone. The tokenizer's language decides the number of tokens, that is, the cost. [[tf-idf|TF-IDF]] matches the same words; embeddings match near words. Embeddings are learned by counting ([[pmi|PPMI]] and [[svd|SVD]]) or by prediction ([[word2vec|word2vec]]), and the two arrive at the same place. In the space only neighbourhoods and angles mean something; the axes are free up to a rotation. Every word gets one vector, so polysemy stays unsolved: the bridge to the attention mechanism.`,
  },
  q: {
    tr: R`<b>Kendinizi sınayın:</b> (1) "İŞLEM" kelimesinin Türkçe kurallarla küçük hâli nedir, dilden habersiz bir dönüşüm ne verir? (2) Sözlüğü 10.000 kelime, gömmeleri 100 boyutlu bir skip-gram'ın kaç parametresi var? (3) Bir kelime 100 belgenin 10'unda geçiyorsa idf'i kaçtır (doğal logaritmayla)? (4) İki tohumla eğitilen iki word2vec'te "kolon"un iki vektörü neden farklı ama komşuları neden büyük ölçüde aynı? Önce kendiniz cevaplayın, sonra aşağıdan kontrol edin.`,
    en: R`<b>Test yourself:</b> (1) What is the lower case of "İŞLEM" with the Turkish rules, and what does a conversion that knows no language give? (2) How many parameters does a skip-gram with a vocabulary of 10,000 words and 100-dimensional embeddings have? (3) If a word occurs in 10 of 100 documents, what is its idf (with the natural logarithm)? (4) In two word2vecs trained with two seeds, why are the two vectors of "kolon" different while its neighbours are largely the same? Answer first, then check below.`,
  },
  a: {
    tr: R`(1) "işlem"; dilden habersiz dönüşüm i ile ayrı bir noktadan (U+0307) başlayan bir "işlem" verir: göze aynı ama aranınca bulunmaz. (2) \(2 \cdot 10.000 \cdot 100 = 2.000.000\): kelime ve bağlam tabloları; yalnızca birini saymak (1.000.000) tipik bir hatadır. (3) \(\ln(100/10) = \ln 10 \approx 2{,}30\). (4) Kayıp yalnızca iç çarpımlara bağlı: bütün vektörleri döndürmek kaybı değiştirmez, bu yüzden her eğitim başka bir yöne düşer. Dönme açıları korur; komşuluklar derlemden gelir. Bizim iki tohumumuzda en yakın 10 komşunun %58'i ortak; bir dönmeden sonra iki vektörün kosinüsü 0,91.`,
    en: R`(1) "işlem"; a conversion that knows no language gives an "işlem" that starts with an i and a separate dot (U+0307): the same to the eye but not found when searched. (2) \(2 \cdot 10{,}000 \cdot 100 = 2{,}000{,}000\): the word table and the context table; counting only one of them (1,000,000) is a typical mistake. (3) \(\ln(100/10) = \ln 10 \approx 2.30\). (4) The loss depends only on dot products: rotating all vectors does not change it, so every training falls in another direction. A rotation keeps angles; neighbourhoods come from the corpus. In our two seeds, 58% of the 10 nearest neighbours are the same; after one rotation the cosine of the two vectors is 0.91.`,
  },
};

/** Sections in reading order: id, text, formulas after paragraph n, demo. */
const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["e-text", S.text, {}, textDemo],
  ["e-words", S.words, { 0: R`f(r) \approx \frac{f(1)}{r^{s}}, \qquad V(N) \approx K\,N^{\beta}` }, wordsDemo],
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
  ["e-w2v", S.w2v, { 1: R`L = -\log \sigma(u_o \cdot v) - \sum_{k=1}^{5} \log \sigma(-u_k \cdot v)` }, w2vDemo],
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
    return sectionCard(id, k + 1, s.h, paragraphs, demo(), MATH_LINKS[id] ?? null);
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
