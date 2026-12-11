/**
 * Chapter 7, Theory tab: eight sections in two sessions (1–4: the mechanism; 5–8: the self-attention layer),
 * each next to a live demo (theory-demos.ts).
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a glossary term.
 * Every number was measured with this chapter's code (Attention_Corpus.py and its twin on the page; see
 * plans/2026-12-10_dikkat-mekanizmasi.md); the demos compute theirs live.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { T } from "./page.ts";
import { dictDemo, fillDemo, headsDemo, limitDemo, orderDemo, poolDemo, scaleDemo, selfDemo } from "./theory-demos.ts";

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
  h: { tr: "Dikkat mekanizması: kelimeler birbirine bakar", en: "The attention mechanism: words look at each other" },
  p: [
    {
      tr: R`6. bölüm her kelimeye bir vektör verdi. Ama bir kelimenin anlamı cümlesine bağlıdır: "basınç" bir betonarme cümlesinde kesitteki gerilme, bir hidrolik cümlesinde suyun basıncıdır. 5. bölümün tekrarlayan ağı bir diziyi adım adım okuyup bütün geçmişi tek bir durum vektörüne sıkıştırdı. [[attention|Dikkat mekanizması]] başka bir yol açar: cümlenin her kelimesi öbür bütün kelimelere bakar ve hangisinden ne kadar alacağını kendisi hesaplar. Bu ağırlıkları kimse elle vermez; eğitimle öğrenilir.`,
      en: R`Chapter 6 gave every word one vector. But a word's meaning depends on its sentence: "basınç" is the stress in a section in a reinforced concrete sentence and the pressure of water in a hydraulics sentence. Chapter 5's recurrent network read a sequence step by step and squeezed the whole past into one state vector. The [[attention|attention mechanism]] opens another way: every word of the sentence looks at all the others and works out how much to take from each. Nobody sets these weights by hand; they are learned in training.`,
    },
    {
      tr: R`Örnek yine 6. bölümün [[corpus|derlemi]], bu kez cümle cümle: 210 belge, 21.310 cümle. Model tek bir dikkat katmanı; görevi BERT'in ön eğitim görevlerinden biri: cümlede gizlenen bir kelimeyi tahmin etmek. Sayfadaki sayılar bölümün koduyla hesaplandı (ön denemeden aktarılan birkaç sayı dışında): Python'da Attention_Corpus.py, tarayıcıda onun eşi; eş, eğitimi PyTorch'la adım adım aynı sayılarla yapar.`,
      en: R`The example is chapter 6's [[corpus|corpus]] again, this time sentence by sentence: 210 documents, 21,310 sentences. The model is a single layer of attention; its task is one of BERT's pre-training tasks: to guess a word hidden in a sentence. The numbers on the page were computed with the chapter's code (apart from a few carried over from the pilot): Attention_Corpus.py in Python and its twin in the browser, which trains with the same numbers as PyTorch, step for step.`,
    },
    {
      tr: R`Bölüm iki oturuma bölünebilir: 1–4. kısımlar mekanizmanın kendisi (tek vektörün sınırı, yumuşak sözlük, dikkatle ortalama, ölçek ve softmax), 5–8. kısımlar öz-dikkat katmanı (sorgu, anahtar ve değer; boşluk doldurarak öğrenmek; sıra ve konum; başlıklar ve bağlama göre anlam). 6. bölümün kelime vektörleri, 3. bölümün [[softmax|softmax]]'ı ve 2. bölümün [[backprop|geri yayılımı]] burada temel kavramlardır.`,
      en: R`The chapter can be split into two sessions: sections 1–4 are the mechanism itself (the limit of one vector, a soft dictionary, averaging with attention, scale and softmax), sections 5–8 the self-attention layer (query, key and value; learning by filling blanks; order and position; heads and meaning in context). Chapter 6's word vectors, chapter 3's [[softmax|softmax]] and chapter 2's [[backprop|backpropagation]] are the basics here.`,
    },
  ],
  compare: {
    title: { tr: "Tekrarlayan ağdan dikkate", en: "From the recurrent network to attention" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "RNN (Bölüm 5)", en: "RNN (chapter 5)" },
      { tr: "Dikkat (bu bölüm)", en: "Attention (this chapter)" },
    ],
    rows: [
      [
        { tr: "Okuma", en: "Reading" },
        { tr: "adım adım, sırayla", en: "step by step, in order" },
        { tr: "bütün kelimeler birden", en: "all words at once" },
      ],
      [
        { tr: "Hafıza", en: "Memory" },
        { tr: "tek bir durum vektörü", en: "one state vector" },
        { tr: "her kelimenin kendi vektörü", en: "every word's own vector" },
      ],
      [
        { tr: "Uzak iki kelime arası", en: "Between two far words" },
        { tr: "n adım", en: "n steps" },
        { tr: "tek adım", en: "one step" },
      ],
      [
        { tr: "Paralel hesap", en: "Parallel computing" },
        { tr: "zor: adımlar sırayla", en: "hard: the steps go in order" },
        { tr: "kolay: hepsi aynı anda", en: "easy: all at the same time" },
      ],
      [
        { tr: "Maliyet (n kelime)", en: "Cost (n words)" },
        { tr: "n ile büyür", en: "grows with n" },
        { tr: "n² ile büyür (her çift)", en: "grows with n² (every pair)" },
      ],
      [
        { tr: "Sıra", en: "Order" },
        { tr: "yapısında var", en: "built in" },
        { tr: "ayrıca eklenir (konum kodları)", en: "added separately (position codes)" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  limit: {
    h: { tr: "Tek vektörün sınırı", en: "The limit of one vector" },
    p: [
      {
        tr: R`6. bölümün word2vec'i "basınç"a tek bir vektör verdi. Kelime derlemde 448 kez geçiyor (426 cümlede): 92 kez Betonarme, 89 kez Hidrolik, 55 kez Yapı statiği dalında. Vektörün en yakın on komşusu iki anlamı karıştırıyor: "çekme", "dayanımı", "kısalma" betonarmeden, "durgun" (durgun suda basınç) hidrolikten. Tek bir vektör kelimenin hangi cümlede olduğunu bilemez: [[polysemy|çok anlamlılık]] çözülmez.`,
        en: R`Chapter 6's word2vec gave "basınç" one vector. The word occurs 448 times in the corpus (in 426 sentences): 92 times in Reinforced concrete, 89 in Hydraulics, 55 in Structural analysis. The vector's ten nearest neighbours mix the two meanings: "çekme" (tension), "dayanımı" (its strength), "kısalma" (shortening) from concrete, "durgun" (still, as in the pressure in still water) from hydraulics. One vector cannot know which sentence the word is in: [[polysemy|polysemy]] stays unsolved.`,
      },
      {
        tr: R`Bağlamı katmanın en basit yolu, cümlenin öbür kelimelerinin vektörlerinin ortalaması (6. bölümün anlamsal araması da buna yakın bir ortalama kullandı; orada nadir kelimeler daha ağır sayılıyordu). "kesitin üst bölümü basınç alt bölümü çekme taşır" cümlesinin ortalamasına en yakın kelimeler "alt, üst, çekmeyle, liflerde"; "boru ekseninin altına indiği yerlerde basınç atmosfer basıncından düşüktür" cümlesininkine "atmosfer, indiği, ekseninin, basıncına". Bağlam anlamı ayırıyor.`,
        en: R`The simplest way to bring in the context is the average of the vectors of the sentence's other words (chapter 6's search by meaning used a similar average; there, rare words weighed more). The words nearest the average of "kesitin üst bölümü basınç alt bölümü çekme taşır" (the upper part of the section carries compression, the lower part tension) are "alt, üst, çekmeyle, liflerde"; nearest that of "boru ekseninin altına indiği yerlerde basınç atmosfer basıncından düşüktür" (where the hydraulic grade line drops below the pipe's axis, the pressure is below atmospheric) are "atmosfer, indiği, ekseninin, basıncına". The context tells the meanings apart.`,
      },
      {
        tr: R`Ama ortalama her kelimeye aynı ağırlığı verir: "ve" de "debi" de \(1/(n-1)\) sayılır ve kelimelerin sırası kaybolur. Asıl soru şudur: bir kelimenin anlamını belirlerken cümlenin hangi kelimesine ne kadar bakılmalı? Dikkat bu ağırlıkları öğrenir.`,
        en: R`But the average gives every word the same weight: "ve" (and) counts \(1/(n-1)\) just like "debi" (discharge), and the order of the words is lost. The real question is: to settle a word's meaning, how much should each word of the sentence count? Attention learns these weights.`,
      },
    ],
    model: {
      tr: R`6. bölümün vektörleri: 6.775 kelime, her biri 50 sayı. Bu bölümün modeli de onlarla başlar. Demo, iki dalın cümlelerinde kelimenin tek vektörünü ve öbür kelimelerin ortalamasını karşılaştırır.`,
      en: R`Chapter 6's vectors: 6,775 words of 50 numbers each. This chapter's model starts from them too. The demo compares, in the sentences of two branches, the word's one vector with the average of the other words.`,
    },
  },
  dict: {
    h: { tr: "Yumuşak sözlük: sorgu, anahtar, değer", en: "A soft dictionary: query, key, value" },
    p: [
      {
        tr: R`Python'da bir sözlük anahtarla değer bulur: <code>birim_agirlik["çelik"]</code> 78,5 döndürür. Anahtar tam eşleşmezse sonuç yoktur: <code>birim_agirlik["profil"]</code> bir KeyError'dır. Sözlük sert bir arama yapar: eşleşen tek anahtar her şeyi alır, öbürleri hiçbir şey.`,
        en: R`In Python a dictionary finds a value by its key: <code>birim_agirlik["çelik"]</code> returns 78.5. If no key matches exactly, there is no result: <code>birim_agirlik["profil"]</code> is a KeyError. A dictionary does a hard lookup: the one matching key takes everything, the others nothing.`,
      },
      {
        tr: R`Dikkat yumuşak bir sözlüktür. [[query-key-value|Sorgu]] her anahtarla karşılaştırılır; benzerlikler [[softmax|softmax]]la toplamı 1 olan ağırlıklara çevrilir; sonuç değerlerin ağırlıklı ortalamasıdır. "profil" hiçbir anahtara eşit değil ama vektörü "çelik"inkine en yakın (kosinüs 0,65; öbür anahtarlar en çok 0,34): ağırlığın çoğu çeliğe gider ve sonuç 78,5'e yaklaşır.`,
        en: R`Attention is a soft dictionary. The [[query-key-value|query]] is compared with every key; the similarities are turned into weights that add up to 1 by [[softmax|softmax]]; the result is the weighted average of the values. "profil" (steel section) equals no key, but its vector is nearest that of "çelik" (steel) (cosine 0.65; the other keys at most 0.34): most of the weight goes to steel and the result comes near 78.5.`,
      },
      {
        tr: R`Keskinlik β softmax'ın ne kadar sert olduğunu ayarlar. β büyüdükçe ağırlık en benzer anahtarda toplanır ve dikkat sözlüğe döner; β = 0'da her anahtar eşit sayılır ve sonuç değerlerin düz ortalamasıdır (23 kN/m³). Öğrenen bir ağda sorgu, anahtar ve değerin kendileri de öğrenilir: 5. kısım.`,
        en: R`The sharpness β sets how hard the softmax is. The larger β, the more the weight gathers on the most similar key and attention turns back into a dictionary; at β = 0 every key counts the same and the result is the plain average of the values (23 kN/m³). In a network that learns, the query, the keys and the values are learned too: section 5.`,
      },
    ],
    model: {
      tr: R`Demonun anahtarları 6. bölümün malzeme vektörleri, değerleri derlemimizdeki birim hacim ağırlıkları: betonarme 25, çelik 78,5, kereste 4–6, dolu tuğla 17–19, gazbeton 4–7, su 9,81, kum 17–21 kN/m³ (aralıkların ortası alındı). Benzerlik kosinüs.`,
      en: R`The demo's keys are chapter 6's vectors of materials, its values the unit weights in our corpus: reinforced concrete 25, steel 78.5, timber 4–6, solid brick 17–19, aerated concrete 4–7, water 9.81, sand 17–21 kN/m³ (the middle of a range). The similarity is the cosine.`,
    },
  },
  pool: {
    h: { tr: "Dikkatle ortalama: hangi kelime sayılır?", en: "Averaging with attention: which word counts?" },
    p: [
      {
        tr: R`Bir cümlenin 15 daldan hangisinden geldiğini bulalım. Ortalamaya dayanan en basit yol: cümlenin kelime vektörlerinin (6. bölümün word2vec'i) ortalaması, üstüne doğrusal bir katman ve softmax. Test cümlelerinin %60,6'sı doğru dala gidiyor.`,
        en: R`Let us find which of the 15 branches a sentence comes from. The simplest way built on an average: the average of the sentence's word vectors (chapter 6's word2vec), a linear layer on top and softmax. 60.6% of the test sentences go to the right branch.`,
      },
      {
        tr: R`Şimdi ortalamayı dikkatle alalım. Öğrenilen tek bir sorgu vektörü q her kelimeye sorar; kelime i'nin ağırlığı \(\mathrm{softmax}_i(q\cdot x_i/\sqrt d)\) (\(\sqrt d\)'nin nedeni 4. kısımda). Sınıflandırıcı q'yu da öğrenir. q sıfırdan başlar: dikkat önce düz ortalamadır, eğitimde ondan uzaklaşır. Doğruluk %63,1'e çıkıyor.`,
        en: R`Now let us take the average with attention. A single learned query vector q asks every word; word i gets the weight \(\mathrm{softmax}_i(q\cdot x_i/\sqrt d)\) (why \(\sqrt d\): section 4). The classifier learns q too. q starts at zero: attention starts as the plain average and moves away from it in training. Accuracy rises to 63.1%.`,
      },
      {
        tr: R`Kazanç küçük ama ağırlıklar okunuyor. En çok ağırlığı dal terimleri alıyor: muayene, binder, teklif, balast, dikiş, hatıl, ezilme, otobüs, aşınma. En azını her dalda geçebilen genel kelimeler, bağlaçlar ve fiiller: dolayısıyla, denir, alır, geçer, ise, toplamı, demektir. Kimse ağırlıkları elle vermedi; dalı söyleyen kelimeler kendiliğinden öne çıktı. Bu, dikkatin en basit biçimi: sorgu sabit (öğrenilen tek bir vektör), anahtar ve değer kelimelerin kendi vektörleri.`,
        en: R`The gain is small, but the weights can be read. The most weight goes to the branches' terms: muayene (inspection), binder, teklif (bid), balast (ballast), dikiş (seam), hatıl (bond beam), ezilme (crushing), otobüs (bus), aşınma (wear). The least goes to general words that any branch may use, conjunctions and verbs: dolayısıyla (therefore), denir (is called), alır (takes), geçer (passes), ise (as for), toplamı (its sum), demektir (means). Nobody set the weights by hand; the words that tell the branch came forward by themselves. This is attention in its simplest form: the query is fixed (one learned vector), the keys and values are the words' own vectors.`,
      },
    ],
    model: {
      tr: R`q 50 sayı, W 50 × 15, b 15: toplam 815 sayı; düz ortalamanın 765 sayısına yalnızca q eklendi. Demo ikisini de sayfada, Python'la aynı adımlarla eğitir: 13.562 cümle, 30 tur, Adam; 6. bölümün vektörleri sabit.`,
      en: R`q is 50 numbers, W 50 × 15, b 15: 815 numbers in all; only q was added to the plain average's 765. The demo trains both on the page with Python's steps: 13,562 sentences, 30 epochs, Adam; chapter 6's vectors fixed.`,
    },
  },
  scale: {
    h: { tr: "Ölçekli iç çarpım ve softmax", en: "Scaled dot product and softmax" },
    p: [
      {
        tr: R`Benzerliğin ölçüsü iç çarpımdır: \(q\cdot k = \sum_j q_j k_j\); iki vektör aynı yöne baktıkça büyür. Ama boyut büyüdükçe iç çarpım da büyür: bileşenleri ortalaması 0, varyansı 1 olan bağımsız rastgele sayılarsa \(q\cdot k\)'nin varyansı d'dir, standart sapması \(\sqrt d\).`,
        en: R`The measure of similarity is the dot product: \(q\cdot k = \sum_j q_j k_j\); it grows as two vectors point the same way. But it also grows with the dimension: if the components are independent random numbers with mean 0 and variance 1, the variance of \(q\cdot k\) is d, its standard deviation \(\sqrt d\).`,
      },
      {
        tr: R`Softmax büyük farklara karşı serttir: skorlar birbirinden çok uzaklaşınca ağırlığın neredeyse tamamı en büyük skora gider. O zaman öbür kelimelerin gradyanı da sıfıra yaklaşır ve dikkat öğrenmekte zorlanır. [[scaled-dot-product|Ölçekli iç çarpım dikkati]] (Vaswani ve arkadaşları 2017) skoru \(\sqrt d\)'ye böler: varyans boyuttan bağımsız olarak 1'e döner.`,
        en: R`Softmax is hard against large gaps: when the scores spread far apart, nearly all the weight goes to the largest one. Then the gradients of the other words get close to zero too, and attention struggles to learn. [[scaled-dot-product|Scaled dot-product attention]] (Vaswani et al. 2017) divides the score by \(\sqrt d\): the variance is back to 1 whatever the dimension.`,
      },
      {
        tr: R`Bölmek softmax'ın sıcaklığını sabitler. Demoda boyutu büyütün: bölünmeden en büyük ağırlık 1'e yaklaşır; bölününce boyuttan bağımsız kalır. 2. kısımdaki keskinlik β da aynı işi görüyordu: skorları bir sayıyla çarpmak.`,
        en: R`Dividing fixes the softmax's temperature. Raise the dimension in the demo: undivided, the largest weight approaches 1; divided, it stays the same whatever the dimension. The sharpness β of section 2 did the same job: multiplying the scores by a number.`,
      },
    ],
    model: {
      tr: R`Modelimizde her başlık 25 sayıyla bakar: skorlar \(\sqrt{25} = 5\)'e bölünür.`,
      en: R`In our model every head looks with 25 numbers: the scores are divided by \(\sqrt{25} = 5\).`,
    },
  },
  self: {
    h: { tr: "Öz-dikkat: her kelime hem soran hem cevaplayan", en: "Self-attention: every word asks and answers" },
    p: [
      {
        tr: R`[[self-attention|Öz-dikkatte]] sorgu, anahtar ve değer aynı cümleden gelir. Her kelimenin vektörü \(x_i\) öğrenilen üç ayrı matrisle çarpılır: sorgusu \(q_i = x_i W_Q\) (ne arıyorum?), anahtarı \(k_i = x_i W_K\) (bende ne var?), değeri \(v_i = x_i W_V\) (bakana ne vereceğim?). Kelime i, kelime j'ye \(a_{ij} = \mathrm{softmax}_j(q_i\cdot k_j/\sqrt d)\) ağırlığıyla bakar.`,
        en: R`In [[self-attention|self-attention]] the query, the keys and the values come from the same sentence. Every word's vector \(x_i\) is multiplied by three separate learned matrices: its query \(q_i = x_i W_Q\) (what am I looking for?), its key \(k_i = x_i W_K\) (what do I have?), its value \(v_i = x_i W_V\) (what will I give whoever looks at me?). Word i looks at word j with the weight \(a_{ij} = \mathrm{softmax}_j(q_i\cdot k_j/\sqrt d)\).`,
      },
      {
        tr: R`Sonuç bir matristir: dikkat matrisi A; satır i, kelime i'nin nereye baktığı. Her kelime topladığını kendi vektörüne ekler ([[residual-connection|artık bağlantı]]): böylece aynı kelime her cümlede farklı bir h alır, [[contextual-embedding|bağlama göre bir vektör]].`,
        en: R`The result is a matrix: the attention matrix A; row i is where word i looks. Every word adds what it gathered to its own vector (a [[residual-connection|residual connection]]): so the same word gets a different h in every sentence, a [[contextual-embedding|vector that depends on the context]].`,
      },
      {
        tr: R`Anahtarla sorgunun ayrı matrislerden gelmesi önemli: "zayıf"ın "kiriş"e bakması, "kiriş"in "zayıf"a bakmasıyla aynı olmak zorunda değil; üstelik softmax her satırı ayrı normalleştirir: matris simetrik değildir. Bütün kelimeler aynı anda hesaplanır: tekrarlayan ağ gibi bir önceki adımı beklemek yok.`,
        en: R`That the key and the query come from different matrices matters: "zayıf" (weak) looking at "kiriş" (beam) need not be the same as "kiriş" looking at "zayıf"; besides, the softmax normalizes every row on its own: the matrix is not symmetric. All words are computed at the same time: no waiting for the previous step as in a recurrent network.`,
      },
    ],
    model: {
      tr: R`Ana modelde \(W_Q, W_K, W_V, W_O\) 50 × 50: 10.000 sayı. Kelime vektörleri 6.775 × 50 = 338.750 sayı; 6. bölümün word2vec'iyle başlayıp ince ayarlandı. Demo, modelin bir cümledeki dikkat matrisini gösterir; bütün cümleler için Dikkat haritası sekmesi.`,
      en: R`In the main model \(W_Q, W_K, W_V, W_O\) are 50 × 50: 10,000 numbers. The word vectors are 6,775 × 50 = 338,750 numbers; they start from chapter 6's word2vec and are fine-tuned. The demo shows the model's attention matrix for one sentence; for any sentence, the Attention map tab.`,
    },
  },
  train: {
    h: { tr: "Boşluk doldurma: ağırlıklar nasıl öğrenilir?", en: "Filling blanks: how the weights are learned" },
    p: [
      {
        tr: R`Dikkat ağırlıklarına kimse etiket vermez. Ağ bir göreve göre eğitilir ve ağırlıklar o görevi iyi yapacak biçimde oluşur. Görevimiz BERT'in ön eğitim görevlerinden biri, [[masked-language-model|maskeli dil modeli]]: her cümlenin bilinen kelimelerinin %15'i [MASK] olur ve model gizlenen kelimeyi 6.775 kelime arasından tahmin eder.`,
        en: R`Nobody labels the attention weights. The network is trained for a task, and the weights take the shape that does the task well. Our task is one of BERT's pre-training tasks, a [[masked-language-model|masked language model]]: 15% of every sentence's known words become [MASK] and the model guesses the hidden word among 6,775.`,
      },
      {
        tr: R`Gizlenen yerdeki çıktı h her kelimenin vektörüyle çarpılır ve softmax olasılıklara çevirir; vektörler girdidekilerin aynısıdır (bağlı ağırlıklar). Kayıp, doğru kelimenin olasılığının eksi logaritmasıdır ([[cross-entropy|çapraz entropi]]). [[backprop|Geri yayılım]] bu kaybın gradyanını \(W_O\)'ya, değerlere ve softmax'tan geçip \(W_Q\) ile \(W_K\)'ya taşır: boşluğu doldurmaya yarayan kelimeye bakmak kaybı düşürür, o yüzden öğrenilir.`,
        en: R`The output h at the hidden place is multiplied by every word's vector and softmax turns that into probabilities; the vectors are the same as at the input (tied weights). The loss is minus the logarithm of the right word's probability ([[cross-entropy|cross-entropy]]). [[backprop|Backpropagation]] carries the gradient of this loss to \(W_O\), to the values and, through the softmax, to \(W_Q\) and \(W_K\): looking at the word that helps fill the blank lowers the loss, so it is learned.`,
      },
      {
        tr: R`Hiç bilgi yokken 6.775 kelimeden birini seçmenin kaybı \(\ln 6775 = 8{,}82\). Yalnızca kelime sıklığını bilen bir model (her boşluğa "ve, bir, m, bu, için") test boşluklarında 7,62'ye iniyor; ilk beş tahmininde doğru kelime %9,4. Bağlamı eşit ağırlıkla okuyan model 6,34 ve %15,3; dikkat 6,07 ve %19,8. Eğitimde 13.562 cümle ve her turda yeni boşluklar kullanıldı; [[val-set|doğrulama]] kaybının en düşük olduğu 21. tur saklandı ([[early-stopping|erken durdurma]]).`,
        en: R`With no information at all, picking one of 6,775 words costs \(\ln 6775 = 8.82\). A model that knows only how frequent the words are (for every blank "ve, bir, m, bu, için") gets down to 7.62 on the test blanks; the right word is among its first five guesses 9.4% of the time. The model that reads the context with equal weights gets 6.34 and 15.3%; attention 6.07 and 19.8%. Training used 13,562 sentences with new blanks in every epoch; the epoch with the lowest [[val-set|validation]] loss, the 21st, was kept ([[early-stopping|early stopping]]).`,
      },
    ],
    model: {
      tr: R`Kelime vektörleri 0,001, dikkat 0,003 adımla öğrenir (Adam): hazır gelen vektörler küçük adımla ince ayarlanır. Tek adım (0,003) kullanılınca doğrulama kaybı 5. turda en düşüktü ama isabet 25. tura kadar artıyordu; iki adımla ikisi aynı yöne gidiyor.`,
      en: R`The word vectors learn with a step of 0.001, the attention with 0.003 (Adam): the vectors that come ready are fine-tuned with a small step. With one step (0.003) the validation loss was lowest at epoch 5 while the hit rate kept rising until epoch 25; with two steps both go the same way.`,
    },
  },
  order: {
    h: { tr: "Sıra ve konum", en: "Order and position" },
    p: [
      {
        tr: R`Öz-dikkat kelimelerin sırasını görmez. Skorlar yalnızca vektörlerden hesaplanır: cümlenin kelimelerini karıştırırsanız her kelime aynı ağırlıkları ve aynı çıktıyı alır, yalnızca yerleri değişir. "güçlü kolon zayıf kiriş" ile "zayıf kolon güçlü kiriş" konumsuz bir model için aynı cümledir. Oysa Türkçede sıra anlam taşır: sıfat isminden önce gelir, fiil sona.`,
        en: R`Self-attention does not see the order of the words. The scores are computed from the vectors alone: shuffle the words of a sentence and every word gets the same weights and the same output, only in another place. "güçlü kolon zayıf kiriş" (strong column, weak beam) and "zayıf kolon güçlü kiriş" (weak column, strong beam) are the same sentence for a model without positions. Yet in Turkish the order carries meaning: the adjective comes before its noun, the verb at the end.`,
      },
      {
        tr: R`Çözüm, her kelimenin vektörüne konumunun kodunu eklemek: [[positional-encoding|konum kodlaması]]. Transformer sinüs dalgaları kullanır. Hızlı dalgalar komşu konumları, yavaş dalgalar uzak konumları ayırır ve her konum farklı bir desen alır.`,
        en: R`The answer is to add a code of its position to every word's vector: [[positional-encoding|positional encoding]]. The Transformer uses sine waves. Fast waves tell neighbouring positions apart, slow waves far ones, and every position gets a different pattern.`,
      },
      {
        tr: R`Fark ölçülebilir. Aynı model konumsuz eğitildiğinde test boşluklarında ilk beş isabet %15,9: eşit ağırlıklı modelin %15,3'ünden pek iyi değil. Konum kodlarıyla %19,8; ilk tahmin %4,6'dan %6,2'ye çıkıyor. İlk beş tahminde sırayı görmeyen dikkat düz ortalamanın biraz süslüsü. Kayıpta ise konumlu modele yakın (6,13; konumlu 6,07, eşit ağırlık 6,34): olasılıkları daha iyi dağıtıyor ama doğru kelimeyi öne koyamıyor.`,
        en: R`The difference can be measured. The same model trained without positions finds the right word among its first five 15.9% of the time: hardly better than the equal-weight model's 15.3%. With position codes it is 19.8%, and the first guess rises from 4.6% to 6.2%. In its first five guesses, attention that does not see the order is a slightly dressed-up plain average. In loss, though, it is close to the model with positions (6.13; with positions 6.07, the same weight 6.34): it spreads its probabilities better but cannot put the right word first.`,
      },
    ],
    model: {
      tr: R`Sinüs kodları öğrenilmez: 32 konum × 50 sayı, girdiye eklenir. Ön denemede öğrenilen konum vektörleri sinüslerden kötü çıktı. Demo bir cümleyi karıştırır: konumsuz modelin olasılıkları yuvarlama dışında hiç değişmez.`,
      en: R`The sine codes are not learned: 32 positions × 50 numbers, added to the input. In the pilot, learned position vectors did worse than the sines. The demo shuffles a sentence: the probabilities of the model without positions do not change at all, apart from rounding.`,
    },
  },
  heads: {
    h: { tr: "Çok başlı dikkat ve bağlama göre anlam", en: "Multi-head attention and meaning in context" },
    p: [
      {
        tr: R`Bir başlık tek bir ağırlık dağılımı verir. [[multi-head-attention|Çok başlı dikkat]] vektörün sayılarını parçalara böler: her başlık \(W_Q, W_K, W_V\)'nin kendi sütunlarıyla bakar, sonuçlar yan yana konup \(W_O\) ile karıştırılır. Modelimizin iki başlığı var, her biri 25 sayıyla. Kimse görev vermediği halde başlıklar ayrıştı: test cümlelerinde 0. başlık kelimenin kendisine (%25) ve iki komşusuna bakıyor, 1. başlık daha geniş (6 kelimeden uzaklara verdiği pay %19, öbürününki %8; yine de en çok kelimenin kendisine bakıyor).`,
        en: R`One head gives one distribution of weights. [[multi-head-attention|Multi-head attention]] splits the vector's numbers into parts: every head looks with its own columns of \(W_Q, W_K, W_V\), and the results are put side by side and mixed by \(W_O\). Our model has two heads of 25 numbers each. Nobody gave them a task, yet the heads parted ways: on the test sentences head 0 looks at the word itself (25%) and its two neighbours, head 1 wider (its share for words more than 6 away is 19%, the other's 8%; still, it looks most at the word itself).`,
      },
      {
        tr: R`Çıktı h, kelimenin bağlamdaki anlamıdır. "basınç" en kalabalık üç dalında 236 kez geçiyor (220 cümle). Her geçişin h vektörüne başka bir cümleden en yakın geçiş %76 aynı daldan; hep en kalabalık dalı söylemek %39 verir. Dürüst bir not: cümlenin öbür kelimelerinin düz ortalaması dalları daha da iyi ayırıyor, %87. Konuyu ayırmak için dikkat gerekmiyor; dikkatin farkı boşluk doldurmada, sıranın ve yakındaki belirleyici kelimenin önemli olduğu yerde (Anlamlar sekmesi).`,
        en: R`The output h is the word's meaning in context. "basınç" occurs 236 times in its three largest branches (220 sentences). For each occurrence, the nearest h from another sentence is from the same branch 76% of the time; always saying the largest branch gives 39%. An honest note: the plain average of the sentence's other words tells the branches apart even better, 87% of the time. Telling the topic takes no attention; attention makes its difference in filling blanks, where the order and the telling word nearby count (the Meanings tab).`,
      },
      {
        tr: R`İki uyarı. Dikkat ağırlıkları bir açıklama değildir: bir kelimenin ağırlığının yüksek olması, modelin kararını o kelimenin belirlediğini kanıtlamaz (Jain ve Wallace 2019). Ve her kelime her kelimeye baktığı için maliyet cümle uzunluğunun karesiyle büyür: 32 kelimede 1.024 çift, 512 kelimede 262.144. Uzun metinler için daha az çifte bakan dikkat türleri geliştirildi.`,
        en: R`Two warnings. Attention weights are not an explanation: a word's high weight does not prove that the word decided the model's answer (Jain and Wallace 2019). And since every word looks at every word, the cost grows with the square of the sentence length: 1,024 pairs for 32 words, 262,144 for 512. Kinds of attention that look at fewer pairs were developed for long texts.`,
      },
    ],
    model: {
      tr: R`Ön denemede 1 başlık ilk beşte %19,1, 2 başlık %19,9, 5 başlık yine %19,9 verdi: bu derlem için iki başlık yetiyor. Eğitim sekmesinde başlık sayısını değiştirip kendiniz deneyebilirsiniz.`,
      en: R`In the pilot, 1 head gave 19.1% top-5, 2 heads 19.9%, 5 heads 19.9% again: two heads are enough for this corpus. You can change the number of heads in the Training tab and try it yourself.`,
    },
  },
};

const BRIDGE: Text = {
  tr: R`<b>İkinci oturum.</b> Dikkatin parçalarını gördük: ağırlıklı ortalama, benzerlik, softmax ve ölçek. Şimdi onları bir katmanda birleştiriyoruz: cümlenin her kelimesi hem soran hem cevaplayan olur, ağırlıklar boşluk doldurarak öğrenilir, sıra konum kodlarıyla eklenir.`,
  en: R`<b>Second session.</b> We have seen the parts of attention: a weighted average, similarity, softmax and scale. Now we put them together in one layer: every word of the sentence both asks and answers, the weights are learned by filling blanks, and the order is added by position codes.`,
};

const RECAP = {
  h: { tr: "Özet ve kendinizi sınayın", en: "Summary and self-test" },
  p: {
    tr: R`<b>Özet:</b> Dikkat, öğrenilen ve içeriğe bağlı ağırlıklarla alınan bir ortalamadır. Ağırlıkları sorguyla anahtarın ölçekli iç çarpımı ve softmax verir; öz-dikkatte sorgu, anahtar ve değer kelimelerin vektörlerinden üç öğrenilen matrisle üretilir. Ağırlıkları bir görev öğretir: bizde boşluk doldurma. Öz-dikkat sırayı görmez; konum kodları ekler. Başlıklar farklı uzaklıklara bakar. Çıktı, kelimenin bağlamdaki vektörüdür; ama dikkat ağırlıkları bir açıklama değildir ve maliyet uzunluğun karesiyle büyür.`,
    en: R`<b>Summary:</b> attention is an average taken with learned weights that depend on the content. The weights come from the scaled dot product of query and key and a softmax; in self-attention the query, the key and the value are made from the words' vectors with three learned matrices. A task teaches the weights: for us, filling blanks. Self-attention does not see the order; position codes add it. The heads look at different distances. The output is the word's vector in context; but attention weights are not an explanation, and the cost grows with the square of the length.`,
  },
  q: {
    tr: R`<b>Kendinizi sınayın:</b> (1) Konumsuz bir modelde "güçlü kolon [MASK] kiriş" ile "kiriş [MASK] kolon güçlü" cümlelerinde [MASK] için tahminler neden aynıdır? (2) Skorları \(\sqrt d\)'ye bölmeseydik d = 512'de softmax'a ne olurdu? (3) Modelimizde iki başlık ve d = 50 varsa bir başlık kaç sayıyla bakar, skorlar neye bölünür? (4) Bir kelimenin dikkat ağırlığı yüksekse tahmini o kelime mi belirlemiştir? Önce kendiniz cevaplayın, sonra aşağıdan kontrol edin.`,
    en: R`<b>Test yourself:</b> (1) In a model without positions, why are the guesses for [MASK] the same in "güçlü kolon [MASK] kiriş" and "kiriş [MASK] kolon güçlü"? (2) Had we not divided the scores by \(\sqrt d\), what would happen to the softmax at d = 512? (3) With two heads and d = 50 in our model, how many numbers does a head look with, and what are the scores divided by? (4) If a word's attention weight is high, did that word decide the guess? Answer first, then check below.`,
  },
  a: {
    tr: R`(1) Skorlar ve değerler yalnızca kelime vektörlerinden gelir; karıştırmak her kelimenin aynı anahtar ve değerleri görmesini değiştirmez, yalnızca sıralarını; softmax ve toplam sıraya bakmaz. (2) Skorların standart sapması \(\sqrt{512} \approx 23\) olur; ağırlığın neredeyse tamamı tek bir kelimeye gider (demoda ortalama en büyük ağırlık %97 dolayında; bölününce her boyutta %35 dolayında), öbür kelimelerin gradyanı sıfıra yaklaşır. (3) 25 sayıyla; skorlar \(\sqrt{25} = 5\)'e bölünür. (4) Hayır, kanıtlamaz: ağırlık bir değerin ne kadar karıştığını söyler, değerin tahmine katkısını ve öbür yolların etkisini söylemez. Bir kelimeyi gizleyip tahminin nasıl değiştiğine bakmak daha doğrudan bir sınamadır.`,
    en: R`(1) The scores and the values come from the word vectors alone; shuffling does not change which keys and values each word sees, only their order; the softmax and the sum do not look at the order. (2) The scores' standard deviation would be \(\sqrt{512} \approx 23\); nearly all the weight would go to one word (in the demo the mean largest weight is about 97%; divided, about 35% in every dimension), and the gradients of the other words would get close to zero. (3) With 25 numbers; the scores are divided by \(\sqrt{25} = 5\). (4) No, it does not prove it: the weight says how much of a value is mixed in, not how much that value adds to the guess or what the other paths do. Hiding a word and watching how the guess changes is a more direct test.`,
  },
  next: {
    tr: R`<b>Sıradaki adım:</b> 8. bölümde bu katman ileri beslemeli bir ağ, artık bağlantılar ve katman normalizasyonuyla birleşip üst üste konunca Transformer olur. Kodlayıcı ve kod çözücü, BERT ve GPT, alt-kelime token'larıyla dil modelleri oradan çıkar.`,
    en: R`<b>Next:</b> in chapter 8 this layer, combined with a feed-forward network, residual connections and layer normalization and stacked, becomes the Transformer. Encoders and decoders, BERT and GPT, and language models on subword tokens come from there.`,
  },
};

/** Sections in reading order: id, text, formulas after paragraph n, demo. */
const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["a-limit", S.limit, { 1: R`\bar{x}_i = \frac{1}{n-1}\sum_{j \ne i} x_j` }, limitDemo],
  [
    "a-dict",
    S.dict,
    {
      1: {
        tr: R`\text{sonuç} = \sum_i a_i\, v_i, \qquad a_i = \frac{e^{\beta s_i}}{\sum_j e^{\beta s_j}}, \qquad s_i = \cos(q, k_i)`,
        en: R`\text{result} = \sum_i a_i\, v_i, \qquad a_i = \frac{e^{\beta s_i}}{\sum_j e^{\beta s_j}}, \qquad s_i = \cos(q, k_i)`,
      },
    },
    dictDemo,
  ],
  [
    "a-pool",
    S.pool,
    { 1: R`a_i = \mathrm{softmax}_i\!\left(\frac{q\cdot x_i}{\sqrt d}\right), \qquad c = \sum_i a_i\, x_i, \qquad z = c\,W + b` },
    poolDemo,
  ],
  [
    "a-scale",
    S.scale,
    {
      0: R`\mathrm{Var}(q\cdot k) = \sum_{j=1}^{d} \mathrm{Var}(q_j k_j) = d`,
      1: R`\mathrm{Attention}(Q, K, V) = \mathrm{softmax}\!\left(\frac{QK^{\mathsf T}}{\sqrt d}\right)V`,
    },
    scaleDemo,
  ],
  [
    "a-self",
    S.self,
    {
      0: R`\begin{gathered} Q = XW_Q,\quad K = XW_K,\quad V = XW_V \\ A = \mathrm{softmax}\!\left(\frac{QK^{\mathsf T}}{\sqrt d}\right) \end{gathered}`,
      1: R`h_i = x_i + \Big(\sum_j a_{ij}\, v_j\Big)\, W_O`,
    },
    selfDemo,
  ],
  [
    "a-train",
    S.train,
    {
      1: R`L = -\log p(w_i), \qquad p(u) = \frac{e^{\,h_i\cdot e_u + b_u}}{\sum_{u'} e^{\,h_i\cdot e_{u'} + b_{u'}}}`,
    },
    fillDemo,
  ],
  [
    "a-order",
    S.order,
    { 1: R`P_{p,\,2i} = \sin\!\left(\frac{p}{10000^{2i/d}}\right), \qquad P_{p,\,2i+1} = \cos\!\left(\frac{p}{10000^{2i/d}}\right)` },
    orderDemo,
  ],
  ["a-heads", S.heads, { 0: R`\mathrm{MultiHead}(X) = \big[\,\mathrm{head}_0\,;\ \mathrm{head}_1\,\big]\, W_O` }, headsDemo],
];

/** The Math tab section behind each Theory section ("∑ The math →"). */
const MATH_LINKS: Record<string, string> = {
  "a-dict": "am-softmax",
  "a-pool": "am-softmax",
  "a-scale": "am-scale",
  "a-self": "am-notation",
  "a-train": "am-grad",
  "a-order": "am-perm",
  "a-heads": "am-cost",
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
    { class: "card t-intro pc-intro", id: "a-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );
  const sections = ORDER.map(([id, s, formulas, demo], k) => {
    const paragraphs: (Node | null)[] = [];
    if (id === "a-self") paragraphs.push(html("p", { class: "t-bridge" }, BRIDGE));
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
    { class: "card t-intro", id: "a-recap" },
    h(
      "div",
      { class: "t-intro-text" },
      h("h2", { text: T(RECAP.h) }),
      html("p", {}, RECAP.p),
      html("p", {}, RECAP.q),
      h("details", { class: "t-answers" }, h("summary", { text: T({ tr: "Cevaplar", en: "Answers" }) }), html("p", {}, RECAP.a)),
      html("p", {}, RECAP.next),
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
