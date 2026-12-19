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
import { toyAttentionBridge } from "./toy-attention-demo.ts";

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
      tr: R`“Basınç” kelimesini okuduğunuzda aklınıza beton mu geliyor, su mu? “Kesitteki basınç gerilmesi” ve “borudaki su basıncı” ifadelerinde komşu kelimeler anlamı daraltır. 6. bölümdeki [[embedding|gömme]] modeli “basınç” için iki yerde de aynı statik vektörü verir; 5. bölümdeki [[rnn|RNN]] ise cümleyi tek bir gizli duruma sıkıştırıp adım adım okurdu. Bu bölümde [[attention|dikkat mekanizması]] tüm kelimelere aynı anda bakıp her kelimenin vektörünü cümleye göre günceller.`,
      en: R`Does “basınç” bring concrete or water to mind? In “kesitteki basınç gerilmesi” (compressive stress in a section) and “borudaki su basıncı” (water pressure in a pipe), the surrounding words narrow the meaning. Chapter 6’s [[embedding|embedding]] model gives “basınç” the same static vector in both sentences, while chapter 5’s [[rnn|RNN]] squeezed the past step by step into one state vector. Here [[attention|attention]] looks at every word at once and updates each word’s vector from its sentence.`,
    },
    {
      tr: R`<strong>Önce siz deneyin.</strong> “Buna güçlü kolon [MASK] kiriş denir.” (<code>[MASK]</code> gizlenmiş boşluk simgesidir.) Boşluğa hangi kelimeyi koyarsınız? <a href="#" data-go="attend">Dikkat haritasında</a> modelin tahminini bulun. 6. bölümün [[corpus|derleminde]] 210 belge ve 21.310 cümle var. Model, eğitim için ayrılan cümlelerde boşlukları doldururken dikkat ağırlıklarını nasıl hesaplayacağını öğrenir ve her yeni cümlede bu ağırlıkları yeniden hesaplar.`,
      en: R`<strong>Try it first.</strong> “Buna güçlü kolon [MASK] kiriş denir.” (<code>[MASK]</code> marks a hidden blank: “strong column, [MASK] beam”.) Which word fits? Check the model’s guess on the <a href="#" data-go="attend">attention map</a>. Chapter 6’s [[corpus|corpus]] contains 210 documents and 21,310 sentences. By filling blanks in the training split, the model learns how to compute attention weights and recomputes them for every new sentence.`,
    },
    {
      tr: R`Bölüm iki oturuma bölünebilir: 1–4. kısımlar mekanizmanın kendisi (tek vektörün sınırı, yumuşak sözlük, dikkatle ortalama, ölçek ve softmax), 5–8. kısımlar öz-dikkat katmanı (sorgu, anahtar ve değer; boşluk doldurarak öğrenmek; sıra ve konum; kafalar ve bağlama göre anlam). 6. bölümün kelime vektörleri, 3. bölümün [[softmax|softmax]]'ı ve 2. bölümün [[backprop|geri yayılımı]] burada temel kavramlardır. <b>Sekme haritası:</b> <i>Teori</i> kavramları kurar; <i>Dikkat haritası</i> cümlelerde kafa ağırlıklarını canlı gösterir, <i>Anlamlar</i> çok anlamlı kelimelerin uzayını açar, <i>İç yapı</i> adım adım çarpımları, <i>Eğitim</i> ise tarayıcıda dikkat eğitimini çalıştırır.`,
      en: R`The chapter can be split into two sessions: sections 1–4 are the mechanism itself (the limit of one vector, a soft dictionary, averaging with attention, scale and softmax), sections 5–8 the self-attention layer (query, key and value; learning by filling blanks; order and position; heads and meaning in context). Chapter 6's word vectors, chapter 3's [[softmax|softmax]] and chapter 2's [[backprop|backpropagation]] are the basics here. <b>Tab map:</b> <i>Theory</i> builds the concepts; <i>Attention map</i> inspects head weights on any sentence, <i>Meanings</i> explores polysemy spaces, <i>Inside</i> steps through products, and <i>Training</i> trains attention in the browser.`,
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
        tr: R`6. bölümün [[word2vec|word2vec]]'i "basınç"a tek bir vektör verdi. Kelime derlemde 448 kez geçiyor (426 cümlede): 92 kez Betonarme, 89 kez Hidrolik, 55 kez Yapı statiği dalında. Vektörün en yakın on komşusu iki anlamı karıştırıyor: "çekme", "dayanımı", "kısalma" betonarmeden, "durgun" (durgun suda basınç) hidrolikten. Tek bir vektör kelimenin hangi cümlede olduğunu bilemez: [[polysemy|çok anlamlılık]] çözülmez.`,
        en: R`Chapter 6's [[word2vec|word2vec]] gave "basınç" one vector. The word occurs 448 times in the corpus (in 426 sentences): 92 times in Reinforced concrete, 89 in Hydraulics, 55 in Structural analysis. The vector's ten nearest neighbours mix the two meanings: "çekme" (tension), "dayanımı" (its strength), "kısalma" (shortening) from concrete, "durgun" (still, as in the pressure in still water) from hydraulics. One vector cannot know which sentence the word is in: [[polysemy|polysemy]] stays unsolved.`,
      },
      {
        tr: R`Bağlamı katmanın en basit yolu, cümlenin diğer kelimelerinin vektörlerinin ortalamasını almaktır (6. bölümün anlamsal araması da buna yakın bir ortalama kullandı; orada nadir kelimeler daha ağır sayılıyordu). "kesitin üst bölümü basınç alt bölümü çekme taşır" cümlesinin ortalamasına en yakın kelimeler "alt, üst, çekmeyle, liflerde"; "boru ekseninin altına indiği yerlerde basınç atmosfer basıncından düşüktür" cümlesininkine "atmosfer, indiği, ekseninin, basıncına". Bağlam anlamı ayırıyor.`,
        en: R`The simplest way to bring in the context is the average of the vectors of the sentence's other words (chapter 6's search by meaning used a similar average; there, rare words weighed more). The words nearest the average of "kesitin üst bölümü basınç alt bölümü çekme taşır" (the upper part of the section carries compression, the lower part tension) are "alt, üst, çekmeyle, liflerde"; nearest that of "boru ekseninin altına indiği yerlerde basınç atmosfer basıncından düşüktür" (where the hydraulic grade line drops below the pipe's axis, the pressure is below atmospheric) are "atmosfer, indiği, ekseninin, basıncına". The context tells the meanings apart.`,
      },
      {
        tr: R`Ama ortalama her kelimeye aynı ağırlığı verir: "ve" de "debi" de \(1/(n-1)\) sayılır ve kelimelerin sırası kaybolur. Asıl soru şudur: bir kelimenin anlamını belirlerken cümlenin hangi kelimesine ne kadar bakılmalı? Dikkat bu ağırlıkları öğrenir.`,
        en: R`But the average gives every word the same weight: "ve" (and) counts \(1/(n-1)\) just like "debi" (discharge), and the order of the words is lost. The real question is: to settle a word's meaning, how much should each word of the sentence count? Attention learns these weights.`,
      },
    ],
    model: {
      tr: R`6. bölümün vektörleri: 6.775 kelime, her biri 50 sayı. Bu bölümün modeli de onlarla başlar. Demo, iki dalın cümlelerinde kelimenin tek vektörünü ve diğer kelimelerin ortalamasını karşılaştırır.`,
      en: R`Chapter 6's vectors: 6,775 words of 50 numbers each. This chapter's model starts from them too. The demo compares, in the sentences of two branches, the word's one vector with the average of the other words.`,
    },
  },
  dict: {
    h: { tr: "Yumuşak sözlük: sorgu, anahtar, değer", en: "A soft dictionary: query, key, value" },
    p: [
      {
        tr: R`Python'da bir sözlük anahtarla değer bulur: <code>birim_agirlik["çelik"]</code> 78,5 döndürür. Anahtar tam eşleşmezse sonuç yoktur: <code>birim_agirlik["profil"]</code> bir KeyError'dır. Sözlük sert bir arama yapar: eşleşen tek anahtar her şeyi alır, diğerleri hiçbir şey.`,
        en: R`In Python a dictionary finds a value by its key: <code>birim_agirlik["çelik"]</code> returns 78.5. If no key matches exactly, there is no result: <code>birim_agirlik["profil"]</code> is a KeyError. A dictionary does a hard lookup: the one matching key takes everything, the others nothing.`,
      },
      {
        tr: R`Dikkat yumuşak bir sözlüktür. [[query-key-value|Sorgu]] her anahtarla karşılaştırılır; benzerlikler [[softmax|softmax]]la toplamı 1 olan ağırlıklara çevrilir; sonuç değerlerin ağırlıklı ortalamasıdır. "profil" hiçbir anahtara eşit değil ama vektörü "çelik"inkine en yakın (kosinüs 0,65; diğer anahtarlar en çok 0,34): ağırlığın çoğu çeliğe gider ve sonuç 78,5'e yaklaşır.`,
        en: R`Attention is a soft dictionary. The [[query-key-value|query]] is compared with every key; the similarities are turned into weights that add up to 1 by [[softmax|softmax]]; the result is the weighted average of the values. "profil" (steel section) equals no key, but its vector is nearest that of "çelik" (steel) (cosine 0.65; the other keys at most 0.34): most of the weight goes to steel and the result comes near 78.5.`,
      },
      {
        tr: R`Keskinlik β softmax'ın ne kadar sert olduğunu ayarlar. β büyüdükçe ağırlık en benzer anahtarda toplanır ve dikkat sözlüğe döner; β = 0'da her anahtar eşit sayılır ve sonuç değerlerin düz ortalamasıdır (23 kN/m³). <b>Tarihten köprü:</b> Dikkat mekanizması ilk kez Bahdanau ve ark. (2014) tarafından RNN tabanlı makine çevirisinde <b>çapraz dikkat (cross-attention)</b> olarak doğdu — hedef dildeki kod çözücü (sorgu), kaynak dildeki kelimelere (anahtar/değer) tam da böyle yumuşak bir sözlük gibi bakıyordu. Öğrenilen sorgu, anahtar ve değerlerle cümlenin kendi kendisine baktığı <b>öz-dikkat</b> ise 5. kısımda.`,
        en: R`The sharpness β sets how hard the softmax is. The larger β, the more the weight gathers on the most similar key and attention turns back into a dictionary; at β = 0 every key counts the same and the result is the plain average of the values (23 kN/m³). <b>Historical bridge:</b> attention first appeared in Bahdanau et al. (2014) as <b>cross-attention</b> in RNN translation — the target decoder (query) looked back at source words (keys/values) just like a soft dictionary. Section 5 turns this inward into learned <b>self-attention</b>.`,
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
        tr: R`Şimdi ortalamayı dikkatle alalım. 2. kısımda [[cosine-similarity|kosinüs]] ve β kullanmıştık; sinir ağlarında daha hızlı olduğu için ham iç çarpım kullanır ve \(1/\sqrt d\) ile ölçekleriz (nedeni 4. kısımda). Öğrenilen tek bir sorgu vektörü q her kelimeye sorar; kelime i'nin ağırlığı \(\mathrm{softmax}_i(q\cdot x_i/\sqrt d)\). Sınıflandırıcı q'yu da öğrenir. q sıfırdan başlar: dikkat önce düz ortalamadır, eğitimde ondan uzaklaşır. Doğruluk %63,1'e çıkıyor.`,
        en: R`Now let us take the average with attention. Section 2 used [[cosine-similarity|cosine]] and β; neural networks instead use the raw dot product scaled by \(1/\sqrt d\) because it is fast matrix arithmetic (why \(\sqrt d\): section 4). A single learned query vector q asks every word; word i gets \(\mathrm{softmax}_i(q\cdot x_i/\sqrt d)\). q starts at zero (plain average) and learns alongside the classifier, lifting accuracy to 63.1%.`,
      },
      {
        tr: R`Tek bir q vektörü 15 farklı dalı birden nasıl ayırabilir? 6. bölümün gömme uzayında bağlaçlar ve genel fiiller (dolayısıyla, denir, alır, geçer, ise) kendi bölgelerinde kümelenir; q bu genel kelimelerin tersine, teknik dal terimlerinin tarafına dönmeyi öğrenir. Böylece en çok ağırlığı dal terimleri (muayene, binder, teklif, balast, dikiş, hatıl, ezilme, otobüs, aşınma), en azını genel kelimeler alır. Kimse ağırlıkları elle vermedi; dalı söyleyen kelimeler kendiliğinden öne çıktı. Bu, dikkatin en basit biçimi: sorgu sabit (öğrenilen tek bir vektör), anahtar ve değer kelimelerin kendi vektörleri.`,
        en: R`How can one query vector q serve all 15 branches at once? In chapter 6's embedding space, generic filler words and verbs (dolayısıyla, denir, alır, geçer, ise) cluster in their own region; q simply learns to point away from generic filler and toward technical domain terms (muayene, binder, teklif, balast, dikiş, hatıl, ezilme, otobüs, aşınma). Nobody set the weights by hand; informative words rose on their own. This is attention in its simplest form: one learned query vector, while keys and values are the words' own vectors.`,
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
        tr: R`Softmax büyük farklara karşı serttir: skorlar birbirinden çok uzaklaşınca ağırlığın neredeyse tamamı (≈ %100) tek bir kelimeye kilitlenir. Bu düzleşmiş bölgede bir skoru biraz oynatmak ağırlıkları neredeyse hiç değiştirmez; yani gradyan sıfıra yaklaşır ve dikkat kime bakacağını öğrenemez. [[scaled-dot-product|Ölçekli iç çarpım dikkati]] (Vaswani ve arkadaşları 2017) skoru \(\sqrt d\)'ye böler: varyans boyuttan bağımsız olarak 1'e döner.`,
        en: R`Softmax is hard against large gaps: when scores spread far apart, nearly 100% of the weight locks onto one word. In that flat regime, nudging a score barely moves the weights, so the gradient shrinks toward zero and attention cannot learn where to look. [[scaled-dot-product|Scaled dot-product attention]] (Vaswani et al. 2017) divides the score by \(\sqrt d\), bringing variance back to 1 at any dimension.`,
      },
      {
        tr: R`<b>Deneyin:</b> Sağdaki demoda önce <b>Ölçekleme yok</b> seçeneğine basın, sonra boyut \(d\)'yi 512'ye çekin: en yüksek ağırlığın nasıl %97 civarına kilitlendiğini görün; ardından <b>\(\sqrt d\)'ye böl</b>'e dönün ve dağılımın her boyutta sağlıklı kaldığını karşılaştırın. 2. kısımdaki keskinlik β da softmax'tan önce skorların ölçeğini değiştiriyordu.`,
        en: R`<b>Try it:</b> in the demo on the right, first switch to <b>Unscaled</b>, then push dimension \(d\) to 512 and watch the top weight lock around 97%; switch back to <b>Divide by \(\sqrt d\)</b> to see the weights stay healthy across every dimension. The sharpness β in section 2 changed the scale before softmax in the same way.`,
      },
    ],
    model: {
      tr: R`Modelimizde her kafa 25 sayıyla bakar: skorlar \(\sqrt{25} = 5\)'e bölünür.`,
      en: R`In our model every head looks with 25 numbers: the scores are divided by \(\sqrt{25} = 5\).`,
    },
  },
  self: {
    h: { tr: "Öz-dikkat: her kelime hem soran hem cevaplayan", en: "Self-attention: every word asks and answers" },
    p: [
      {
        tr: R`Gerçek [[self-attention|öz-dikkat]] katmanında cümlenin her kelimesi hem soran hem cevaplayan olur: her kelimenin vektörü \(x_i\), öğrenilen üç matrisle üç ayrı role bürünür — <b>sorgu</b> \(q_i = x_i W_Q\) ("neyi arıyorum?"), <b>anahtar</b> \(k_i = x_i W_K\) ("bende hangi ipucu var? — eşleşme etiketi") ve <b>değer</b> \(v_i = x_i W_V\) ("seçilirsem karşı tarafa hangi bilgiyi göndereceğim?"). Anahtar ile değerin ayrı matrisler olması, bir kelimenin <i>eşleşmek için sunduğu etiketle</i> <i>aktardığı içeriği</i> ayırır. Aşağıdaki 5 × 2 matris stüdyosu, mekanizmayı saydam biçimde görmek için \(W_Q = W_K = W_V = I\) (yani \(Q = K = V = X\)) alarak \(W_O\) ve \(+x_i\) artık bağlantısı olmadan saf çekirdek hesabı adım adım gösterir; ardından sağdaki demoda modelimizin öğrendiği tam matrislerle (\(d_h = 25\), bölen \(\sqrt{25} = 5\)) iki kafayı inceleyebilirsiniz.`,
        en: R`In a full [[self-attention|self-attention]] layer, every word both asks and answers: three learned matrices give each word vector \(x_i\) three distinct roles — <b>query</b> \(q_i = x_i W_Q\) ("what am I looking for?"), <b>key</b> \(k_i = x_i W_K\) ("what clue do I advertise?"), and <b>value</b> \(v_i = x_i W_V\) ("what content do I pass along if picked?"). Separating \(W_K\) from \(W_V\) decouples the <i>matching label</i> from the <i>payload</i>. To make every multiplication transparent, the 5 × 2 matrix studio below sets \(W_Q = W_K = W_V = I\) (\(Q = K = V = X\)) without \(W_O\) or the \(+x_i\) residual; the demo on the right then runs our full trained layer with learned projections (\(d_h = 25\), divisor \(\sqrt{25} = 5\)).`,
      },
      {
        tr: R`Sonuç bir matristir: dikkat matrisi A; satır i, kelime i'nin nereye baktığıdır. Toplanan değerler çıktı projeksiyon matrisi \(W_O\) ile (çok kafalı yapıda bütün kafaların yan yana dizilen çıktılarını tekrar ortak \(d\) boyutuna harmanlayarak) birleştirilir ve kelimenin kendi vektörüne eklenir ([[residual-connection|artık bağlantı]]: \(x_i + \dots\)); böylece kelimenin özgün kimliği korunurken cümleden gelen bağlam üzerine eklenir ve aynı kelime her cümlede farklı bir [[contextual-embedding|bağlama göre vektör]] \(h_i\) alır.`,
        en: R`The result is the attention matrix A: row i shows where word i looks. The gathered values are mixed by an output projection \(W_O\) (which blends all concatenated head outputs back into the shared \(d\)-dimensional space) and added onto the word's own vector (a [[residual-connection|residual connection]]: \(x_i + \dots\)); this keeps the word's identity intact while adding context from the sentence, yielding a [[contextual-embedding|contextual vector]] \(h_i\) that changes with every sentence.`,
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
        tr: R`Dikkat ağırlıklarını kimse elle yazmaz; ağ, eğitildiği görev boyunca kaybı azaltmaya çalışırken bu ağırlıkları kendiliğinden öğrenir. Buradaki [[masked-language-model|maskeli dil modeli]], [[bert|BERT]]'in ön eğitim hedeflerinden birinin küçük bir örneğidir. Bilinen kelimelerin yaklaşık %15'i gizlenir ve boşluğun hem solundaki hem sağındaki kelimeler ipucu verir. [[gpt|GPT]]'nin sonraki token görevinde ise hedef, girdinin hemen sağındaki henüz görünmeyen token'dır. <a href="https://arxiv.org/abs/1810.04805">BERT çalışması</a>.`,
        en: R`The network learns attention weights while pursuing an objective. The [[masked-language-model|masked language model]] here is a small example of one of [[bert|BERT]]'s pretraining objectives: about 15% of known words are hidden and clues come from both sides. In [[gpt|GPT]]'s next-token objective, the target is the unseen token immediately to the right. <a href="https://arxiv.org/abs/1810.04805">BERT paper</a>.`,
      },
      {
        tr: R`Gizlenen yerdeki çıktı \(h_i\), sözlükteki her kelimenin gömme vektörü \(e_u\) ile iç çarpılarak puanlanır ve softmax bunları olasılıklara çevirir — yani model, bağlamdan ürettiği \(h_i\) vektörüne geometrik olarak en yakın kelimeyi arar (girdide ve çıktıda aynı gömme tablosunun kullanılmasına <b>bağlı ağırlıklar</b> denir). Kayıp, doğru kelimenin olasılığının eksi logaritmasıdır ([[cross-entropy|çapraz entropi]]). [[backprop|Geri yayılım]] bu kaybın gradyanını \(W_O\)'ya, değerlere ve softmax'tan geçip \(W_Q\) ile \(W_K\)'ya taşır: boşluğu doldurmaya yarayan kelimeye bakmak kaybı düşürür, o yüzden öğrenilir.`,
        en: R`The output \(h_i\) at the blank is dotted with every word's embedding \(e_u\) and passed through softmax — geometrically, the model looks for the vocabulary word pointing closest to the context vector \(h_i\) (reusing the input embedding table at the output is called <b>tied weights</b>). The loss is minus the log probability of the true word ([[cross-entropy|cross-entropy]]). [[backprop|Backpropagation]] pushes its gradient back into \(W_O\), values, and through softmax into \(W_Q\) and \(W_K\): attending to the clues that fill the blank lowers the loss, so it is learned.`,
      },
      {
        tr: R`6.775 kelimeye eşit olasılık veren modelin kaybı \(\ln 6775 = 8{,}82\). Python'da eğitilen modellerde ilk beş isabet, kelime sıklığıyla %9,4, eşit ağırlıklı bağlamla %15,3 ve öğrenilmiş dikkatle %19,8 oldu (sözlüğü yalnızca eğitim belgelerinden kuran temiz deney de <a href="#egitim" data-go="train:">Eğitim</a> sekmesinde).`,
        en: R`A model that assigns equal probability to 6,775 words has a loss of \(\ln 6775 = 8.82\). In the Python runs, top-5 accuracy was 9.4% for word frequency, 15.3% for equal-weight context and 19.8% for learned attention (the strict training-only vocabulary comparison lives on the <a href="#egitim" data-go="train:">Training</a> tab).`,
      },
    ],
    model: {
      tr: R`Kelime vektörleri 0,001, dikkat 0,003 [[learning-rate|öğrenme oranıyla]] öğrenir ([[adam|Adam]]): hazır gelen vektörler küçük adımla ince ayarlanır. Tek öğrenme oranı (0,003) kullanılınca doğrulama kaybı 5. turda en düşüktü ama isabet 25. tura kadar artıyordu; iki ayrı oranla ikisi aynı yöne gidiyor.`,
      en: R`The word vectors train at a [[learning-rate|learning rate]] of 0.001 and attention at 0.003 ([[adam|Adam]]): pretrained vectors are fine-tuned gently. With a single rate (0.003) validation loss bottomed out at epoch 5 while accuracy kept climbing to epoch 25; two separate rates keep both moving together.`,
    },
  },
  order: {
    h: { tr: "Sıra ve konum", en: "Order and position" },
    p: [
      {
        tr: R`Konum kodları ve konuma bağlı maske olmadan öz-dikkatin skorları yalnızca kelime vektörlerinden gelir. Kelimelerin yerini değiştirince ağırlıklar ve çıktılar da onlarla birlikte yer değiştirir. "güçlü kolon zayıf kiriş" ile "zayıf kolon güçlü kiriş" cümleleri aynı kelimeleri kullanır. Sıfatın hangi isme ait olduğu ise sıraya bağlıdır.`,
        en: R`Without position codes or a position-dependent mask, self-attention scores depend only on word vectors. Reordering the words moves the matching weights and outputs with them. "güçlü kolon zayıf kiriş" (strong column, weak beam) and "zayıf kolon güçlü kiriş" (weak column, strong beam) use the same words. Which noun goes with each adjective depends on the order.`,
      },
      {
        tr: R`Çözüm, her kelimenin vektörüne konumunun kodunu eklemek: [[positional-encoding|konum kodlaması]]. Neden doğrudan 0, 1, 2… sayısını eklemiyoruz? Çünkü büyük bir sıra numarası (örneğin 31) küçük gömme bileşenlerini ezer ve eğitimde görülmemiş uzunluklarda bozulur. Transformer bunun yerine bir saatin saniye, dakika ve saat ibreleri gibi farklı frekanslarda sinüs ve kosinüs dalgaları kullanır: tüm değerler [−1, 1] aralığında kalır, hızlı dalgalar komşu konumları, yavaş dalgalar uzak konumları ayırır ve her konum benzersiz bir parmak izi alır. Konum kodunu vektörün ucuna birleştirmek yerine <b>topluyoruz</b> (\(x_p = e_p + P_p\)): böylece vektör boyutu \(d\) büyümeden kalır; yüksek boyutlu uzayda gömme ile konum dalgaları neredeyse dik yönlere yerleştiğinden ağ iki bilgiyi tek vektörün içinde ayrı ayrı okuyabilir.`,
        en: R`The answer is to add a code of its position to every word's vector: [[positional-encoding|positional encoding]]. Why not just add raw integers 0, 1, 2…? A large index like 31 would swamp small embedding coordinates and break on unseen lengths. Instead, the Transformer uses sine and cosine waves at different frequencies — like the second, minute and hour hands of a clock: every value stays in [−1, 1], fast waves separate neighbours, slow waves separate distant positions, and every slot gets a unique fingerprint. We <b>add</b> the position vector instead of concatenating it (\(x_p = e_p + P_p\)): that keeps the dimension \(d\) fixed, and in high-dimensional space embeddings and position waves occupy nearly orthogonal directions so the network reads both cleanly inside one vector.`,
      },
      {
        tr: R`İki ayrı karşılaştırma yapın. Ağırlıkları öğrenen iki eğitimde konumu açınca ilk beş isabet %15,9'dan %19,8'e, ilk tahmin %4,6'dan %6,2'ye çıktı. Konumu açık tutup eşit karışım ağırlıklarını öğrenilen ağırlıklarla karşılaştırınca ilk beş %15,3'ten %19,8'e çıktı. Eşit ağırlıklı konumlu model ile öğrenilen ağırlıklı konumsuz model arasında iki ayar değişir. <a href="#" data-go="train:">Eğitim</a> tablosu ayarları ve ölçüm kapsamını gösterir.`,
        en: R`Make two separate comparisons. With learned weights in both runs, adding positions raised top-5 from 15.9% to 19.8% and top-1 from 4.6% to 6.2%. With positions on in both runs, replacing equal mixing weights with learned weights raised top-5 from 15.3% to 19.8%. Equal weights with positions and learned weights without positions differ in both settings. See the <a href="#" data-go="train:">Training</a> table for the settings and scope of the measurement.`,
      },
    ],
    model: {
      tr: R`Sinüs kodları öğrenilmez: 32 konum × 50 sayı, girdiye eklenir. Ön denemede öğrenilen konum vektörleri sinüslerden kötü çıktı. Demo bir cümleyi karıştırır: konumsuz modelin olasılıkları yuvarlama dışında hiç değişmez.`,
      en: R`The sine codes are not learned: 32 positions × 50 numbers, added to the input. In the pilot, learned position vectors did worse than the sines. The demo shuffles a sentence: the probabilities of the model without positions do not change at all, apart from rounding.`,
    },
  },
  heads: {
    h: { tr: "Çok kafalı dikkat ve bağlama göre anlam", en: "Multi-head attention and meaning in context" },
    p: [
      {
        tr: R`Bir kafa tek bir ağırlık dağılımı verir. [[multi-head-attention|Çok kafalı dikkat]] vektörün sayılarını parçalara böler: her kafa \(W_Q, W_K, W_V\)'nin kendi sütunlarıyla bakar, sonuçlar yan yana konup \(W_O\) ile karıştırılır. Modelimizin iki kafası var, her biri 25 sayıyla çalışır. Kimse görev vermediği hâlde kafalar ayrıştı: test cümlelerinde 0. kafa kelimenin kendisine (%25) ve iki komşusuna bakıyor, 1. kafa daha geniş tarıyor (6 kelimeden uzaklara verdiği pay %19, diğerininki %8; buna karşın ağırlığın en büyük payını hâlâ kelimenin kendisine ayırıyor).`,
        en: R`One head gives one distribution of weights. [[multi-head-attention|Multi-head attention]] splits the vector's numbers into parts: every head looks with its own columns of \(W_Q, W_K, W_V\), and the results are put side by side and mixed by \(W_O\). Our model has two heads of 25 numbers each. Nobody gave them a task, yet the heads parted ways: on the test sentences head 0 looks at the word itself (25%) and its two neighbours, head 1 wider (its share for words more than 6 away is 19%, the other's 8%; still, it looks most at the word itself).`,
      },
      {
        tr: R`Çıktı h, kelimenin bağlama göre değişen temsilidir. "Basınç" en kalabalık üç dalında 236 kez geçiyor (220 cümle): başka bir cümledeki en yakın h vektörü %76 oranında aynı daldan (hep en kalabalık dalı seçmek %39, diğer kelimelerin düz ortalaması ise %87 veriyor). Düz ortalamanın bu ölçüde önde olması şaşırtıcı değil: düz ortalama cümlenin <i>bütün</i> konu kelimelerini eşit harmanlar; tek katmanlı boşluk doldurma modeli ise dalı tahmin etmek için değil, eksik kelimeyi tamamlamak için en yakın 1–2 dilbilgisi komşusuna odaklanmayı öğrenir. Bu yüzden bu ölçü geniş alan komşuluğunu sınar; anlam ayrımını görmek için cümleleri <a href="#" data-go="senses">Anlamlar</a> sekmesinde okuyun.`,
        en: R`The output h is a word's contextual representation. "Basınç" occurs 236 times in its three largest branches (220 sentences): the nearest h in another sentence comes from the same branch 76% of the time (always guessing the largest branch gives 39%, and plain averaging of the other words gives 87%). Plain averaging winning here makes sense: it blends <i>every</i> topic word in the sentence equally, whereas a single-layer blank-filling model focuses tightly on the 1–2 immediate grammatical neighbours needed to predict the missing slot. So this metric tests broad topic clustering; inspect the sentences themselves in the <a href="#" data-go="senses">Meanings</a> tab to see sense distinctions.`,
      },
      {
        tr: R`Üç uyarı. (1) <b>Dikkat tek başına yeterli değildir:</b> dikkat katmanı değer vektörlerinin ağırlıklı toplamını alır, yani konumlar arasında bilgi taşır ama her konumun içinde doğrusal olmayan bir özellik dönüşümü (MLP/FFN) yapmaz — bu yüzden Bölüm 8'deki Transformer bloğu her dikkat katmanının arkasına bir FFN (MLP) ekler. (2) <b>Dikkat ağırlıkları bir açıklama değildir:</b> bir kelimenin ağırlığının yüksek olması, modelin kararını o kelimenin belirlediğini kanıtlamaz (Jain ve Wallace 2019). (3) <b>Karesel maliyet:</b> her kelime her kelimeye baktığı için maliyet cümle uzunluğunun karesiyle büyür (32 kelimede 1.024 çift, 512 kelimede 262.144).`,
        en: R`Three cautions. (1) <b>Attention alone is not enough:</b> attention takes a weighted sum of value vectors — moving information across positions — without performing a nonlinear feature transformation inside each position, which is why chapter 8's Transformer block pairs every attention layer with an FFN (MLP). (2) <b>Attention weights are not an explanation:</b> a high weight does not prove that word decided the output (Jain and Wallace 2019). (3) <b>Quadratic cost:</b> comparing every pair grows as \(n^2\) (1,024 pairs at 32 words, 262,144 at 512).`,
      },
    ],
    model: {
      tr: R`Ön denemede ilk beş isabet bir kafada %19,1, iki kafada %19,9 ve beş kafada %19,9'du. Bu eğitimde iki kafadan beşe çıkmak skoru artırmadı. Eğitim sekmesinde kafa sayısını değiştirip kendi deneyinizi ölçün.`,
      en: R`In the pilot, top-5 was 19.1% with one head, 19.9% with two and 19.9% with five. Moving from two to five heads did not improve this run's score. Change the number of heads in the Training tab and measure your own run.`,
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
    tr: R`<b>Özet:</b> Dikkat, öğrenilen ve içeriğe bağlı ağırlıklarla alınan bir ortalamadır. Ağırlıkları sorguyla anahtarın ölçekli iç çarpımı ve softmax verir; öz-dikkatte sorgu, anahtar ve değer kelimelerin vektörlerinden üç öğrenilen matrisle üretilir. Ağırlıkları bir görev öğretir: bizde boşluk doldurma. Öz-dikkat sırayı görmez; konum kodları ekler. Kafalar farklı uzaklıklara bakar. Çıktı, kelimenin bağlamdaki vektörüdür; ama dikkat ağırlıkları bir açıklama değildir ve maliyet uzunluğun karesiyle büyür.`,
    en: R`<b>Summary:</b> attention is an average taken with learned weights that depend on the content. The weights come from the scaled dot product of query and key and a softmax; in self-attention the query, the key and the value are made from the words' vectors with three learned matrices. A task teaches the weights: for us, filling blanks. Self-attention does not see the order; position codes add it. The heads look at different distances. The output is the word's vector in context; but attention weights are not an explanation, and the cost grows with the square of the length.`,
  },
  q: {
    tr: R`<b>Kendinizi sınayın:</b> (1) Konumsuz bir modelde "güçlü kolon [MASK] kiriş" ile "kiriş [MASK] kolon güçlü" cümlelerinde [MASK] için tahminler neden aynıdır? (2) Skorları \(\sqrt d\)'ye bölmeseydik d = 512'de softmax'a ne olurdu? (3) Modelimizde iki kafa ve d = 50 varsa bir kafa kaç sayıyla bakar, skorlar neye bölünür? (4) Bir kelimenin dikkat ağırlığı yüksekse tahmini o kelime mi belirlemiştir? Önce kendiniz cevaplayın, sonra aşağıdan kontrol edin.`,
    en: R`<b>Test yourself:</b> (1) In a model without positions, why are the guesses for [MASK] the same in "güçlü kolon [MASK] kiriş" and "kiriş [MASK] kolon güçlü"? (2) Had we not divided the scores by \(\sqrt d\), what would happen to the softmax at d = 512? (3) With two heads and d = 50 in our model, how many numbers does a head look with, and what are the scores divided by? (4) If a word's attention weight is high, did that word decide the guess? Answer first, then check below.`,
  },
  a: {
    tr: R`(1) Skorlar ve değerler yalnızca kelime vektörlerinden gelir; karıştırmak her kelimenin aynı anahtar ve değerleri görmesini değiştirmez, yalnızca sıralarını; softmax ve toplam sıraya bakmaz. (2) Skorların standart sapması \(\sqrt{512} \approx 23\) olur; ağırlığın neredeyse tamamı tek bir kelimeye gider (demoda ortalama en büyük ağırlık %97 dolayında; bölününce her boyutta %35 dolayında), diğer kelimelerin gradyanı sıfıra yaklaşır. (3) 25 sayıyla; skorlar \(\sqrt{25} = 5\)'e bölünür. (4) Hayır, kanıtlamaz: ağırlık bir değerin ne kadar karıştığını söyler, değerin tahmine katkısını ve diğer yolların etkisini söylemez. Bir kelimeyi gizleyip tahminin nasıl değiştiğine bakmak daha doğrudan bir sınamadır.`,
    en: R`(1) The scores and the values come from the word vectors alone; shuffling does not change which keys and values each word sees, only their order; the softmax and the sum do not look at the order. (2) The scores' standard deviation would be \(\sqrt{512} \approx 23\); nearly all the weight would go to one word (in the demo the mean largest weight is about 97%; divided, about 35% in every dimension), and the gradients of the other words would get close to zero. (3) With 25 numbers; the scores are divided by \(\sqrt{25} = 5\). (4) No, it does not prove it: the weight says how much of a value is mixed in, not how much that value adds to the guess or what the other paths do. Hiding a word and watching how the guess changes is a more direct test.`,
  },
  next: {
    tr: R`<b>Sıradaki adım:</b> Bu bölümde cümlenin ortasındaki bir boşluğu iki yönden okuyarak doldurduk. 8. bölümde tek bir maske ekleyip ([[causal-mask|nedensel maske]]: her kelime yalnız soluna bakabilir) modeli <b>sıradaki token'ı üreten</b> bir dil modeline çeviriyoruz; üstüne ileri beslemeli ağ ve katman normalizasyonu ekleyip blokları üst üste dizince modern [[transformer|Transformer]], [[bert|BERT]] ve [[gpt|GPT]] doğuyor.`,
    en: R`<b>Next:</b> in this chapter we filled a blank in the middle by looking both ways. In chapter 8, adding one triangle mask (a [[causal-mask|causal mask]]: each token can look only to its left) turns the layer into a <b>next-token generator</b>; pairing it with a feed-forward network and layer normalization and stacking blocks yields the modern [[transformer|Transformer]], [[bert|BERT]] and [[gpt|GPT]].`,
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
      1: R`a_i = \mathrm{softmax}_i\!\left(\frac{q \cdot k_i}{\sqrt d}\right)`,
    },
    scaleDemo,
  ],
  [
    "a-self",
    S.self,
    {
      0: R`\begin{gathered} Q = XW_Q,\quad K = XW_K,\quad V = XW_V \\ \mathrm{Attention}(Q, K, V) = \mathrm{softmax}\!\left(\frac{QK^{\mathsf T}}{\sqrt{d_h}}\right)V \end{gathered}`,
      1: R`h_i = x_i + \Big(\sum_j a_{ij}\, v_j\Big)\, W_O`,
    },
    selfDemo,
  ],
  [
    "a-train",
    S.train,
    {
      1: R`L = -\ln p(w_i), \qquad p(u) = \frac{e^{\,h_i\cdot e_u + b_u}}{\sum_{u'} e^{\,h_i\cdot e_{u'} + b_{u'}}}`,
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
    const card = sectionCard(id, k + 1, s.h, paragraphs, demo(), MATH_LINKS[id] ?? null);
    if (id === "a-self") {
      card.classList.add("at-self-section");
      const headEl = card.querySelector(".t-head");
      const bridgeEl = card.querySelector(".t-bridge");
      const firstP = card.querySelector(".t-text > p:not(.t-bridge)");
      if (headEl) {
        const leading: Node[] = [headEl];
        if (bridgeEl) leading.push(bridgeEl);
        if (firstP) leading.push(firstP);
        leading.push(toyAttentionBridge());
        card.prepend(...leading);
      }
    }
    return card;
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
      h(
        "div",
        { class: "chapter-next-actions" },
        h("button", {
          class: "btn small primary",
          type: "button",
          "data-go": "attend",
          text: T({ tr: "Dikkat haritasında cümle dene →", en: "Try sentences in Attention map →" }),
        }),
        h("button", {
          class: "btn small",
          type: "button",
          "data-go": "senses",
          text: T({ tr: "Çok anlamlı kelimeleri incele →", en: "Inspect polysemy in Meanings →" }),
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
