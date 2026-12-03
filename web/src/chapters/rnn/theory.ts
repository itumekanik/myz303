/**
 * The RNN Theory tab: eight sections in two sessions (1–4: memory, and why a building already is a recurrent
 * network; 5–8: how such networks are trained, why long memory is hard, LSTM and GRU, and how an engineer
 * reads the result), each next to a live demo (theory-demos.ts).
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a glossary term.
 * Every number was measured with this chapter's code (RNN_Earthquake.py, the engine and its trained models;
 * see plans/2026-12-02_rnn-bolumu.md); dates and claims about papers were checked at the source.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { T } from "./page.ts";
import { schematicCard } from "./schematic.ts";
import { bpttDemo, cellDemo, eigenDemo, lstmDemo, physicsDemo, readDemo, seqDemo, vanishDemo } from "./theory-demos.ts";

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
  h: {
    tr: "Tekrarlayan ağlar: depremde bir binanın tepkisini öğrenmek",
    en: "Recurrent networks: learning a building's response to an earthquake",
  },
  p: [
    {
      tr: R`Önceki bölümlerin ağları bir girdiye bir kez bakıp cevap veriyordu: bir rakam, bir uydu karesi. Bir deprem kaydı ise zamanla gelir: 20 saniye boyunca her 0,02 saniyede bir sayı, 1000 sayı. Bir binanın şu anki yer değiştirmesi yalnızca şu anki sarsıntıya değil, öncekilerin hepsine bağlıdır. Bu bölüm geçmişi bir bellekte taşıyan ağları anlatıyor: [[rnn|tekrarlayan ağlar]] (RNN), [[lstm|LSTM]] ve [[gru|GRU]].`,
      en: R`The networks of the earlier chapters looked at an input once and answered: a digit, a satellite tile. An earthquake record comes in time: a number every 0.02 seconds for 20 seconds, 1000 numbers. A building's displacement now depends not only on the shaking now but on all of the shaking before. This chapter is about networks that carry the past in a memory: [[rnn|recurrent networks]] (RNN), [[lstm|LSTM]] and [[gru|GRU]].`,
    },
    {
      tr: R`Örnek inşaat mühendisliğinden: tek katlı bir bina (periyodu 0,6 s, sönüm oranı %5) bu bölümün kendi kodunun ürettiği yapay depremlerle sarsılıyor. Ağlar yalnızca zemin ivmesini görüp binanın tepe yer değiştirmesini tahmin etmeyi öğreniyor; bina önce hep elastik, sonra akabilen bir bina. Modeller Python'da RNN_Earthquake.py ile eğitildi ve bu sayfada, tarayıcınızda çalışıyor; demolardaki her sayı gerçek modelden ya da sayfada yapılan hesaptan geliyor.`,
      en: R`The example comes from civil engineering: a one-storey building (period 0.6 s, damping ratio 5%) is shaken by synthetic earthquakes that this chapter's own code makes. The networks see only the ground acceleration and learn to predict the building's roof displacement; the building is first always elastic, then one that can yield. The models were trained in Python with RNN_Earthquake.py and run on this page, in your browser; every number in the demos comes from the real models or from a computation on the page.`,
    },
    {
      tr: R`Bölüm iki oturuma bölünebilir. 1–4. kısımlar belleğin ne olduğunu ve fizikle bağını, 5–8. kısımlar bu ağların nasıl eğitildiğini, uzun belleğin neden zor öğrenildiğini, LSTM ile GRU'nun bunu nasıl çözdüğünü ve bir mühendisin sonucu nasıl okuması gerektiğini anlatır. Bölüm 2'deki [[backprop|geri yayılım]] ve [[gradient-descent|gradyan inişi]] burada temel kavramlardır.`,
      en: R`The chapter can be split into two sessions. Sections 1–4 show what memory is and how it ties in with physics; sections 5–8 how these networks are trained, why long memory is hard to learn, how LSTM and GRU solve it and how an engineer should read the result. The [[backprop|backpropagation]] and [[gradient-descent|gradient descent]] of chapter 2 are the basics here.`,
    },
  ],
  compare: {
    title: { tr: "MLP'den RNN'e", en: "From the MLP to the RNN" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "MLP (Bölüm 2)", en: "MLP (chapter 2)" },
      { tr: "RNN (bu bölüm)", en: "RNN (this chapter)" },
    ],
    rows: [
      [
        { tr: "Girdi", en: "Input" },
        { tr: "sabit boyutlu bir vektör", en: "a vector of fixed size" },
        { tr: "bir dizi: her an bir sayı (burada 1000 an)", en: "a sequence: one number per instant (here 1000)" },
      ],
      [
        { tr: "Bellek", en: "Memory" },
        { tr: "yok: her girdi ayrı", en: "none: every input on its own" },
        { tr: "gizli durum h, bir andan ötekine taşınır", en: "the hidden state h, carried from one instant to the next" },
      ],
      [
        { tr: "Ağırlıklar", en: "Weights" },
        { tr: "her katmanın kendi ağırlıkları", en: "each layer has its own" },
        { tr: "her anda aynı W, U, b", en: "the same W, U, b at every instant" },
      ],
      [
        { tr: "Eğitim", en: "Training" },
        { tr: "geri yayılım", en: "backpropagation" },
        { tr: "zamanda geri yayılım (BPTT)", en: "backpropagation through time (BPTT)" },
      ],
      [
        { tr: "Bu bölümde", en: "In this chapter" },
        { tr: "pencereli bir MLP: 1.153–9.121 parametre", en: "an MLP with a window: 1,153–9,121 parameters" },
        { tr: "9 parametreli doğrusal RNN'den 4.513 parametreli LSTM'e", en: "from a linear RNN with 9 parameters to an LSTM with 4,513" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  seq: {
    h: { tr: "Sıralı veri: sıra önemlidir", en: "Sequences: order matters" },
    p: [
      {
        tr: R`[[sequence-data|Sıralı veride]] örneklerin sırası anlam taşır: bir deprem kaydı, bir köprüden gelen titreşim ölçümü, bir kavşağın saatlik trafik yoğunluğu, bir cümle. Sırayı karıştırırsanız veri başka bir şey söyler. Bölüm 2'deki [[mlp|MLP]] ise girdisini sırasız bir sayı listesi olarak görür.`,
        en: R`In [[sequence-data|sequential data]] the order of the samples carries meaning: an earthquake record, a vibration measurement from a bridge, the hourly traffic at a junction, a sentence. Shuffle the order and the data say something else. The [[mlp|MLP]] of chapter 2, though, sees its input as an unordered list of numbers.`,
      },
      {
        tr: R`Bir binanın şu anki yer değiştirmesi yalnızca şu anki zemin ivmesine bağlı değildir: bina bir an önce nerede ve ne hızla hareket ediyordu, ona da bağlıdır. Demoda aynı zemin ivmesinin iki anı var: bina birinde bir yana, ötekinde öbür yana eğilmiş. Yalnızca şu anki ivmeye bakan bir ağ bu ikisini ayıramaz.`,
        en: R`A building's displacement now does not depend on the ground acceleration now alone: it also depends on where the building was a moment ago and how fast it was moving. The demo shows two instants with the same ground acceleration: at one the building leans one way, at the other the other way. A network that looks only at the acceleration now cannot tell the two apart.`,
      },
      {
        tr: R`İlk çare bir pencere: MLP'ye son n örneği vermek. Pencere kısa olursa bellek yetmez; uzun olursa parametre sayısı büyür ve kaydın uzunluğu sabitlenir. Ölçtük: son 1 saniyeyi (50 örnek) gören MLP, 2.721 parametreyle 50 test kaydında NRMSE 0,61'de kaldı; 5 saniyelik pencereyle 9.121 parametreyle 0,094'e indi. 9 parametreli bir RNN ise 0,0023 veriyor. Fark, belleğin nasıl kurulduğunda.`,
        en: R`The first remedy is a window: give the MLP the last n samples. A short window does not hold enough memory; a long one makes the parameters many and fixes the length of the record. We measured it: an MLP that sees the last second (50 samples) stayed at an NRMSE of 0.61 on 50 test records with 2,721 parameters; with a 5-second window it reached 0.094 with 9,121 parameters. An RNN with 9 parameters gives 0.0023. The difference is in how the memory is built.`,
      },
      {
        tr: R`<b>Başka bir yol: zamanda evrişim (1B-CNN).</b> Pencerenin ağırlık paylaşan biçimi, Bölüm 3'teki [[convolution|evrişimin]] zamandaki karşılığıdır: aynı küçük filtre kayıt boyunca kayar ve her an son birkaç örneğe bakar; katmanlar üst üste konunca (aralarına boşluk bırakılarak, <i>dilated</i>) geriye bakış uzar. Doğrusal bir binanın tepkisi zaten bir evrişimdir: girdinin binanın dürtü tepkisiyle evrişimi (Kodlama sekmesinde aktivasyonsuz RNN'i böyle hızlı hesaplıyoruz). Fark şu: RNN sonsuz uzunluktaki bir dürtü tepkisini 2 sayıyla taşır, evrişim sonlu bir pencereyle yetinir. Dizilerde ikisi de kullanılır; Kodlama'daki bir alıştırma 1B-CNN'i GRU ile karşılaştırır.`,
        en: R`<b>Another way: convolution in time (1D CNN).</b> A window that shares its weights is the time counterpart of the [[convolution|convolution]] of chapter 3: the same small filter slides along the record and looks at the last few samples at every instant; stacking layers (with gaps between their taps, <i>dilated</i>) lengthens how far back it sees. A linear building's response already is a convolution: the input convolved with the building's impulse response (the Coding tab computes the linear RNN quickly this way). The difference: an RNN carries an impulse response of infinite length in 2 numbers, a convolution makes do with a finite window. Both are used on sequences; an exercise on the Coding tab compares a 1D CNN with the GRU.`,
      },
    ],
    model: {
      tr: R`[[nrmse|NRMSE]]: hatanın karekök ortalaması bölü gerçek tepkininki; 0 kusursuz, 1 her an sıfır demek kadar kötü. Bu bölümdeki skorlar 50 test depremi üzerindeki ortalamalardır.`,
      en: R`[[nrmse|NRMSE]]: the root-mean-square error divided by that of the true response; 0 is perfect, 1 as bad as always saying zero. The scores in this chapter are means over 50 test earthquakes.`,
    },
  },
  cell: {
    h: { tr: "Bellek: tekrarlayan hücre", en: "Memory: the recurrent cell" },
    p: [
      {
        tr: R`Bir [[rnn|tekrarlayan ağ]] her an iki şey alır: o anın girdisi \(x_t\) ve bir önceki anın [[hidden-state|gizli durumu]] \(h_{t-1}\). İkisinden yeni gizli durumu hesaplar, ondan da bir çıktı üretir. Gizli durum ağın belleğidir: geçmişten taşınması gerekeni sayılarda tutar.`,
        en: R`A [[rnn|recurrent network]] takes two things at every instant: the input of that instant \(x_t\) and the [[hidden-state|hidden state]] of the instant before, \(h_{t-1}\). From the two it computes the new hidden state, and from that an output. The hidden state is the network's memory: it keeps in numbers what has to be carried over from the past.`,
      },
      {
        tr: R`Aynı W, U ve b her anda kullanılır. Bu, CNN'deki ağırlık paylaşımının zamandaki karşılığıdır: [[convolution|evrişim]] aynı filtreyi görüntünün her yerinde uygular, RNN aynı hücreyi kaydın her anında. Bu yüzden 20 saniyelik kayıtla da 60 saniyelik kayıtla da çalışır; parametre sayısı kaydın uzunluğuna bağlı değildir.`,
        en: R`The same W, U and b are used at every instant. This is the counterpart in time of the weight sharing of a CNN: a [[convolution|convolution]] applies the same filter everywhere in an image, an RNN the same cell at every instant of a record. That is why it works on a 20-second record and on a 60-second one alike; its number of parameters does not depend on the length of the record.`,
      },
      {
        tr: R`Ağı [[unrolling|zamanda açınca]] her an bir katman olur: 1000 anlık bir kayıt, katmanları aynı ağırlıkları paylaşan 1000 katmanlı bir ağdır. Görev türleri: çoktan çoğa (her an bir tahmin; bu bölümdeki deprem → tepki), çoktan bire (bütün kayıttan tek cevap: "hasar var mı?") ve sıradakini tahmin (zaman serisi tahmini). İlk tekrarlayan ağlar 1980'lerde önerildi (Jordan 1986, Elman 1990); LSTM 1997'de geldi. Gelecekteki girdiyi de kullanan çift yönlü RNN'ler, gerçek zamanlı tahminde kullanılamadığı için burada yok.`,
        en: R`[[unrolling|Unrolled in time]], every instant becomes a layer: a record of 1000 instants is a network of 1000 layers that share the same weights. Kinds of task: many-to-many (a prediction at every instant; the earthquake → response of this chapter), many-to-one (one answer from the whole record: "is there damage?") and next-value prediction (time-series forecasting). The first recurrent networks were proposed in the 1980s (Jordan 1986, Elman 1990); LSTM came in 1997. Bidirectional RNNs, which also use the future input, are left out: they cannot predict in real time.`,
      },
    ],
    model: {
      tr: R`Bölümün GRU'su 16 gizli nöronlu (akan bina için 32). Deprem sekmesindeki ısı haritası, gizli durumun deprem boyunca nasıl değiştiğini gösterir. Hücrenin içini, eğitilmiş ağırlıklarla ve adım adım, <a href="#" data-go="inside:ri-cell">İç yapı</a> sekmesi gösterir.`,
      en: R`The chapter's GRU has 16 hidden neurons (32 for the yielding building). The heat map on the Earthquake tab shows how the hidden state changes during the earthquake. The <a href="#" data-go="inside:ri-cell">Inside</a> tab shows the cell from the inside, step by step, with the trained weights.`,
    },
  },
  physics: {
    h: { tr: "Fizikle köprü: bina zaten bir RNN", en: "A bridge to physics: the building is an RNN" },
    p: [
      {
        tr: R`Tek katlı bir bina bir [[sdof|tek serbestlik dereceli sistemdir]]: kütle m, rijitlik k, sönüm c. Zemin \(a_g\) ivmesiyle sarsılınca tepenin zemine göre yer değiştirmesi u hareket denklemini sağlar:`,
        en: R`A one-storey building is a [[sdof|single-degree-of-freedom system]]: mass m, stiffness k, damping c. When the ground shakes with acceleration \(a_g\), the roof's displacement u relative to the ground satisfies the equation of motion:`,
      },
      {
        tr: R`Yer değiştirmeyi ve hızı bir [[state-space|durum vektöründe]] toplayalım: \(s = [u, \dot u]\). Denklem birinci mertebeden olur: \(\dot s = A s + B a_g\). Zemin ivmesini her 0,02 saniyelik adımda sabit sayıp denklemi tam çözünce bir adımlık güncelleme çıkar:`,
        en: R`Put the displacement and the velocity into a [[state-space|state vector]] \(s = [u, \dot u]\). The equation becomes first order: \(\dot s = A s + B a_g\). Holding the ground acceleration constant over each step of 0.02 seconds and solving exactly gives an update for one step:`,
      },
      {
        tr: R`Bu, aktivasyonsuz ve 2 gizli nöronlu bir RNN'dir: gizli durum binanın yer değiştirmesi ve hızıdır, \(W = A_d\) ve \(U = B_d\). Yani bina bir tekrarlayan ağdır ve fizik onun ağırlıklarını zaten bilir. Demoda bina 1 cm itilip bırakılıyor: W'yi tekrar tekrar uygulayan RNN ile serbest titreşimin analitik çözümü üst üste düşer.`,
        en: R`This is a linear RNN with 2 hidden neurons: the hidden state is the building's displacement and velocity, \(W = A_d\) and \(U = B_d\). So the building is a recurrent network, and physics already knows its weights. In the demo the building is pushed 1 cm and let go: the RNN that applies W again and again and the analytic free vibration lie on top of each other.`,
      },
    ],
    model: {
      tr: R`Bu bölümün "aktivasyonsuz RNN"i tam bu biçimdedir (ayrıca girdiden çıktıya doğrudan bir D terimi var). Ama ağırlıklarını fizikten almaz: yalnızca deprem kayıtlarından öğrenir.`,
      en: R`This chapter's "linear RNN" has exactly this form (plus a direct term D from input to output). But it does not take its weights from physics: it learns them from earthquake records alone.`,
    },
  },
  eigen: {
    h: { tr: "Ağ binayı tanıdı mı? Özdeğerler", en: "Has the network recognised the building? Eigenvalues" },
    p: [
      {
        tr: R`Aktivasyonsuz RNN'i yalnızca kayıtlarla eğitelim; W'yi kimse söylemesin. Ağın binayı öğrenip öğrenmediğini W'nin [[eigenvalue|özdeğerlerinden]] okuyabiliriz. Sönümlü bir salınım bir adımda karmaşık bir sayıyla çarpılır:`,
        en: R`Train the linear RNN on records only; nobody tells it W. Whether the network has learned the building can be read from the [[eigenvalue|eigenvalues]] of W. In one step a damped oscillation is multiplied by a complex number:`,
      },
      {
        tr: R`Özdeğerin açısı salınımın frekansını, yani [[natural-period|periyodu]]; büyüklüğü her adımda ne kadar söndüğünü, yani [[damping-ratio|sönüm oranını]] verir. Özdeğerler bir taban değişiminden etkilenmez: ağın gizli nöronları u ve \(\dot u\) olmak zorunda değildir, herhangi bir karışımları olabilir; özdeğerler yine aynıdır.`,
        en: R`The eigenvalue's angle gives the frequency of the oscillation, that is the [[natural-period|period]]; its size how much it fades in each step, that is the [[damping-ratio|damping ratio]]. A change of basis does not change eigenvalues: the network's hidden neurons need not be u and \(\dot u\); they can be any mixture of the two, and the eigenvalues stay the same.`,
      },
      {
        tr: R`Sonuç: bu bölümün aktivasyonsuz RNN'i 200 deprem kaydıyla eğitildikten sonra W'sinden T = 0,6001 s ve ζ = %5,00 okunuyor; binanın gerçek değerleri 0,6 s ve %5. Rijitliğinin %10, %20 ve %30'unu yitirmiş binalarla yeniden eğitilince ağ 0,6326, 0,6709 ve 0,7173 s buldu; beklenen 0,6325, 0,6708 ve 0,7171 s. Kayıtlardan bir yapının özelliklerini bulmaya [[system-identification|sistem tanımlama]] denir; yapı sağlığı izlemenin temel araçlarındandır. Bu kayıtlar gürültüsüz olduğu için ikisi de çok doğru çıkıyor; gerçek ölçümlerde sönüm genellikle periyottan çok daha belirsiz bulunur.`,
        en: R`The result: after training on 200 earthquake records, this chapter's linear RNN gives T = 0.6001 s and ζ = 5.00% from its W; the building's true values are 0.6 s and 5%. Trained again on buildings that lost 10%, 20% and 30% of their stiffness, the network found 0.6326, 0.6709 and 0.7173 s; the expected values are 0.6325, 0.6708 and 0.7171 s. Finding a structure's properties from records is called [[system-identification|system identification]]; it is one of the basic tools of structural health monitoring. These records carry no noise, so both come out very precise; with real measurements the damping is usually found far less precisely than the period.`,
      },
    ],
    model: {
      tr: R`Demodaki ağ bu sayfada, 60 kayıtla eğitilir; birkaç saniye sürer. Eğitim sekmesinde aynı deneyi başka bir periyot ve sönümle yapabilirsiniz.`,
      en: R`The network in the demo is trained on this page with 60 records; it takes a few seconds. On the Training tab you can run the same experiment with another period and damping.`,
    },
  },
  bptt: {
    h: { tr: "Zamanda geri yayılım", en: "Backpropagation through time" },
    p: [
      {
        tr: R`Ağı zamanda açınca eğitim sıradan [[backprop|geri yayılım]] olur; adı [[bptt|zamanda geri yayılımdır]] (BPTT; Werbos 1990). Kayıp her anın hatalarının ortalamasıdır. W her anda kullanıldığı için W'nin gradyanı da her andan gelen katkıların toplamıdır:`,
        en: R`Once the network is unrolled in time, training is ordinary [[backprop|backpropagation]]; it is called [[bptt|backpropagation through time]] (BPTT; Werbos 1990). The loss is the mean of the errors of every instant. Since W is used at every instant, the gradient of W is the sum of the contributions of every instant:`,
      },
      {
        tr: R`Bir andaki hata geriye doğru, gizli durumdan gizli duruma yayılır: 10. saniyedeki hatanın 3. saniyedeki W kullanımına etkisi, aradaki 350 adımın türevlerinin çarpımıyla taşınır ([[chain-rule|zincir kuralı]]). 1000 adımlık bir kayıt 1000 katmanlı bir ağ gibidir: ileri hesabın bütün ara sonuçları geri hesap için bellekte tutulur.`,
        en: R`The error of an instant travels backwards, from hidden state to hidden state: the effect of the error at second 10 on how W was used at second 3 is carried by the product of the derivatives of the 350 steps in between ([[chain-rule|chain rule]]). A record of 1000 steps is like a network of 1000 layers: every intermediate result of the forward pass is kept in memory for the backward pass.`,
      },
      {
        tr: R`Uzun kayıtlar için [[truncated-bptt|kesilmiş BPTT]] kullanılır: kayıt pencerelere bölünür (burada 200 adım, 4 s), gizli durum pencereden pencereye taşınır ama gradyan pencere sınırında kesilir ve her pencereden sonra ağırlıklar güncellenir. Akan binada 16 nöronlu LSTM bütün kayıtla eğitilince NRMSE 0,25'te kaldı, 200 adımlık pencerelerle 0,12'ye indi. Akan binanın tanh RNN'i, GRU'su ve LSTM'i bu yüzden pencerelerle eğitildi.`,
        en: R`Long records use [[truncated-bptt|truncated BPTT]]: the record is cut into windows (here 200 steps, 4 s); the hidden state is carried from window to window, but the gradient stops at the window's edge, and the weights are updated after every window. On the yielding building, a 16-neuron LSTM trained on whole records stayed at an NRMSE of 0.25; with windows of 200 steps it reached 0.12. That is why the yielding building's tanh RNN, GRU and LSTM were trained with windows.`,
      },
    ],
    model: {
      tr: R`Demo, bölümün dört eğitilmiş modelinde (doğrusal bina) 10. saniyedeki çıktının geçmişteki her ana ne kadar bağlı olduğunu ölçer: hatanın zamanda ne kadar geriye ulaştığını.`,
      en: R`The demo measures, in the chapter's four trained models (linear building), how much the output at second 10 depends on every instant before it: how far back in time the error reaches.`,
    },
  },
  vanish: {
    h: { tr: "Kaybolan ve patlayan gradyan", en: "Vanishing and exploding gradients" },
    p: [
      {
        tr: R`Hata bir adım geriye giderken \(\partial h_t / \partial h_{t-1}\) ile çarpılır; aktivasyonsuz RNN'de bu tam olarak W'dir. k adım geriye gidince \(W^k\) ile çarpılır. W'nin özdeğerlerinin büyüklüğü 1'den küçükse \(W^k\) üstel olarak küçülür ([[vanishing-gradient|kaybolan gradyan]]), büyükse üstel olarak büyür ([[exploding-gradient|patlayan gradyan]]). tanh'lı bir RNN'de her adıma [[tanh|tanh]]'ın türevi de (en çok 1) eklenir; çarpım daha da küçülür.`,
        en: R`Going back one step, the error is multiplied by \(\partial h_t / \partial h_{t-1}\); in the linear RNN this is exactly W. Going back k steps, it is multiplied by \(W^k\). If the eigenvalues of W are smaller than 1 in size, \(W^k\) shrinks exponentially ([[vanishing-gradient|vanishing gradient]]); if larger, it grows exponentially ([[exploding-gradient|exploding gradient]]). In an RNN with tanh, the derivative of [[tanh|tanh]] (at most 1) joins every step; the product gets smaller still.`,
      },
      {
        tr: R`Fiziksel yorum: sönüm unutmaktır. Bu bölümün binasında 0,02 saniyelik bir adımda \(|\lambda| = e^{-\zeta\omega\Delta t} \approx 0{,}9896\). 1 s sonra \(0{,}9896^{50} \approx 0{,}59\), 10 s sonra \(0{,}9896^{500} \approx 0{,}005\): bina 10 s önceki sarsıntıyı gerçekten unutmuştur. Eğitilmiş ağlar da bunu öğrenmiş: 10. saniyedeki çıktının 5 s önceki gizli duruma duyarlılığı dört modelde de \(10^{-0{,}7}\) ile \(10^{-1{,}6}\) arasında (5. kısmın demosu).`,
        en: R`The physical reading: damping is forgetting. For this chapter's building one step of 0.02 seconds has \(|\lambda| = e^{-\zeta\omega\Delta t} \approx 0.9896\). After 1 s that is \(0.9896^{50} \approx 0.59\), after 10 s \(0.9896^{500} \approx 0.005\): the building has really forgotten the shaking of 10 s ago. The trained networks learned this too: the sensitivity of the output at second 10 to the hidden state 5 s earlier is between \(10^{-0.7}\) and \(10^{-1.6}\) in all four models (the demo of section 5).`,
      },
      {
        tr: R`Sorun, belleğin gerçekten uzun olması gerektiğinde çıkar. Akan bir binanın kalıcı ötelenmesi akmanın olduğu anda kazanılır ve kaydın sonuna kadar hatırlanmalıdır. Bunun için W'nin bir yönünde \(|\lambda| \approx 1\) gerekir; ama orada gradyan ya kaybolur ya patlar, eğitim kararsızlaşır (Hochreiter 1991; Bengio, Simard ve Frasconi 1994). Patlamaya karşı basit bir çare [[gradient-clipping|gradyan kırpma]]: gradyanın normu bir eşiği aşınca gradyan küçültülür (Pascanu ve arkadaşları 2013). Bu bölümün bütün modelleri en büyük norm 1 ile kırpılarak eğitildi. Kaybolan gradyanın çaresi ise mimaride: LSTM ve GRU.`,
        en: R`The trouble comes when the memory really has to be long. A yielding building's permanent drift is acquired at the moment it yields and must be remembered to the end of the record. That needs \(|\lambda| \approx 1\) along some direction of W; but there the gradient either vanishes or explodes, and training becomes unstable (Hochreiter 1991; Bengio, Simard and Frasconi 1994). A simple remedy for exploding is [[gradient-clipping|gradient clipping]]: when the gradient's norm passes a threshold, the gradient is scaled down (Pascanu and colleagues 2013). All of this chapter's models were trained with the norm clipped at 1. The remedy for vanishing lies in the architecture: LSTM and GRU.`,
      },
    ],
    model: {
      tr: R`Demoda |λ| değerini değiştirin: 0,9'da etki 1 s (50 adım) içinde 0,005'e iner; 1,01'de 10 s'de 145 katına çıkar.`,
      en: R`Change |λ| in the demo: at 0.9 the effect falls to 0.005 within 1 s (50 steps); at 1.01 it grows 145-fold in 10 s.`,
    },
  },
  lstm: {
    h: { tr: "LSTM ve GRU: kapılı bellek", en: "LSTM and GRU: gated memory" },
    p: [
      {
        tr: R`[[lstm|LSTM]] (Hochreiter ve Schmidhuber 1997), gizli durumun yanına bir [[cell-state|hücre durumu]] c koyar. Hücre durumu çarpılarak değil toplanarak güncellenir; ne kadarının tutulacağını ve ne ekleneceğini [[gate|kapılar]] belirler. Kapılar [[sigmoid|sigmoid]]'den geçmiş, 0 ile 1 arasında sayılardır; açılıp kısılan musluklar gibidir: unutma kapısı f, girdi kapısı i, çıktı kapısı o.`,
        en: R`[[lstm|LSTM]] (Hochreiter and Schmidhuber 1997) puts a [[cell-state|cell state]] c next to the hidden state. The cell state is updated by adding, not by multiplying; [[gate|gates]] decide how much of it is kept and what is added. Gates are numbers between 0 and 1 from a [[sigmoid|sigmoid]], like taps that open and close: the forget gate f, the input gate i and the output gate o.`,
      },
      {
        tr: R`Gradyan hücre durumunda geriye giderken yalnızca f ile çarpılır: \(\partial c_t / \partial c_{t-1} = f_t\). Unutma kapısı 1'e yakınken gradyan yüzlerce adım neredeyse kaybolmadan geçer; ağ neyin hatırlanacağını kapıları ayarlayarak öğrenir. İlk LSTM'de unutma kapısı yoktu; 1999–2000'de Gers, Schmidhuber ve Cummins ekledi. Eğitime unutma kapısı açık başlamak (bias 1) yaygın bir ayardır (Jozefowicz ve arkadaşları 2015); bu bölüm de öyle yaptı. [[gru|GRU]] (Cho ve arkadaşları 2014) iki kapılı, daha az parametreli bir sadeleştirmedir: hücre durumuyla gizli durumu birleştirir.`,
        en: R`Going back through the cell state, the gradient is multiplied only by f: \(\partial c_t / \partial c_{t-1} = f_t\). While the forget gate is near 1, the gradient passes hundreds of steps almost without fading; the network learns what to remember by setting its gates. The first LSTM had no forget gate; Gers, Schmidhuber and Cummins added it in 1999–2000. Starting training with the forget gate open (bias 1) is a common setting (Jozefowicz and colleagues 2015); this chapter does it too. The [[gru|GRU]] (Cho and colleagues 2014) is a simplification with two gates and fewer parameters: it merges the cell state and the hidden state.`,
      },
      {
        tr: R`Akan binada fark açıktır. 50 test kaydında NRMSE: aktivasyonsuz RNN 0,92 (akmayı hiç gösteremez), tanh RNN 0,20, LSTM 0,11, GRU 0,074. Demodaki kayıtta gerçek kalıcı ötelenme −1,01 cm; GRU −1,05 cm buluyor, tanh RNN −1,36 cm (fazla), LSTM −0,60 cm (az). Akan binada GRU açıkça önde; doğrusal binada ise LSTM biraz önde (0,021'e karşı 0,030): hangisinin iyi olduğu göreve bağlıdır. İnşaat mühendisliğinde LSTM ile doğrusal olmayan sismik tepki tahmini için: Zhang ve arkadaşları (2019, Computers & Structures).`,
        en: R`On the yielding building the difference is plain. NRMSE on 50 test records: linear RNN 0.92 (it cannot show yielding at all), tanh RNN 0.20, LSTM 0.11, GRU 0.074. In the demo's record the true permanent drift is −1.01 cm; the GRU finds −1.05 cm, the tanh RNN −1.36 cm (too much), the LSTM −0.60 cm (too little). On the yielding building the GRU is clearly ahead; on the linear building the LSTM is a little ahead (0.021 against 0.030): which one is better depends on the task. For nonlinear seismic response prediction with LSTMs in civil engineering, see Zhang and colleagues (2019, Computers & Structures).`,
      },
    ],
    model: {
      tr: R`Akan binanın tanh RNN'i, GRU'su ve LSTM'i 32 gizli nöronlu; 200 adımlık pencerelerle ve kosinüsle azalan öğrenme oranıyla 400 epoch eğitildi (ekran kartında model başına yaklaşık 1,5 dakika). Bina ağırlığının %20'si kadar kuvvette akar, sonra rijitliğinin %10'u kalır (iki doğrulu yay); eğitim kayıtlarının %78'inde akar. Kapıların deprem boyunca her an ne kadar açık olduğunu <a href="#" data-go="inside:ri-signals">İç yapı</a> sekmesi gösterir.`,
      en: R`The yielding building's tanh RNN, GRU and LSTM have 32 hidden neurons; they were trained for 400 epochs with windows of 200 steps and a learning rate falling along a cosine (about 1.5 minutes per model on a graphics card). The building yields at a force of 20% of its weight and then keeps 10% of its stiffness (a bilinear spring); it yields in 78% of the training records. The <a href="#" data-go="inside:ri-signals">Inside</a> tab shows how open the gates are at every moment of the earthquake.`,
    },
  },
  read: {
    h: { tr: "Mühendis sonucu nasıl okur?", en: "How does an engineer read the result?" },
    p: [
      {
        tr: R`Ölçüler: NRMSE bütün kaydın hatasını, tepe hatası en büyük yer değiştirmeyi (tasarımda en çok bakılan sayı), kalıcı ötelenme hatası akan binanın sonunda kalan yer değiştirmeyi ölçer. Bir model tek bir sayıyla değil, mühendisin karar verdiği büyüklükle değerlendirilmelidir.`,
        en: R`The measures: NRMSE gives the error over the whole record, the peak error the largest displacement (the number design looks at most), the permanent drift error the displacement a yielding building is left with. A model should be judged by the quantity the engineer decides with, not by one number alone.`,
      },
      {
        tr: R`[[extrapolation|Dışkestirim]]: modeller en çok 0,4 g'lik depremlerle eğitildi. 0,6–0,8 g'lik depremlerde doğrusal binanın aktivasyonsuz RNN'i yine doğrudur (NRMSE 0,0022), çünkü fizik gerçekten doğrusaldır; tanh'lı ağlar ise doyar: GRU 0,19, LSTM 0,20, tanh RNN 0,24. Ağ, gördüğü aralığın dışında fiziğin yerini tutmaz. Başka bir bina, başka bir zemin ya da gerçek bir kayıt da aynı dikkati ister.`,
        en: R`[[extrapolation|Extrapolation]]: the models were trained on earthquakes of at most 0.4 g. On earthquakes of 0.6–0.8 g, the linear building's linear RNN is still right (NRMSE 0.0022), because the physics really is linear; the networks with tanh saturate: GRU 0.19, LSTM 0.20, tanh RNN 0.24. Outside the range it has seen, a network does not replace physics. Another building, another soil or a real record call for the same care.`,
      },
      {
        tr: R`[[damage-detection|Hasar tespiti]]: sağlam binanın kayıtlarıyla eğitilmiş model, hasar gören binayı tahmin edemez. Hata bir eşiği aşınca alarm verilir; eşik, sağlam binanın kayıtlarındaki hataların %99'luk dilimi. Gürültüsüz ölçümde rijitliğinin %0,5'ini yitiren bina 50 kaydın hepsinde yakalanıyor; ölçüm gürültüsü %5 olunca %1'lik, %10 olunca %2'lik kayıp hepsinde yakalanıyor. %10 gürültüde %1'lik kayıp sınırdadır: demoda 50 kaydın 18'inde yakalanıyor, Python dosyasının başka bir gürültü çekilişinde 38'inde. Sınırdaki bir hasarın yakalanıp yakalanmaması gürültünün kendisine bağlıdır. Alarmlar 4. bölümdeki gibi [[true-positive|TP]], [[false-positive|FP]] ve [[false-negative|FN]] ile sayılır. Gerçek binada ivmeölçerler ivme ölçer, yer değiştirme türetilir; bu da bir gürültü kaynağıdır. Ölçümlerle sürekli güncellenen böyle bir modele dijital ikiz denir.`,
        en: R`[[damage-detection|Damage detection]]: a model trained on the undamaged building's records cannot predict the building once it is damaged. When the error passes a threshold, an alarm goes off; the threshold is the 99th percentile of the errors on the undamaged building's records. With noise-free measurements, a building that lost 0.5% of its stiffness is caught on all 50 records; with 5% measurement noise a loss of 1% is caught on all of them, with 10% noise a loss of 2%. With 10% noise a loss of 1% is at the limit: the demo catches it on 18 of 50 records, another draw of the noise in the Python file on 38. Whether a damage at the limit is caught depends on the noise itself. As in chapter 4, the alarms are counted as [[true-positive|TP]], [[false-positive|FP]] and [[false-negative|FN]]. In a real building, accelerometers measure accelerations and the displacement is derived from them; one more source of noise. Such a model, updated continually with measurements, is called a digital twin.`,
      },
    ],
    model: {
      tr: R`Demoda hasarı ve gürültüyü değiştirin: 50 deprem için sağlam ve hasarlı binanın hataları ve eşik çizgisi. Gerçek deprem kayıtları sitede yok: AFAD TADAS'ın ve ESM'nin yeniden dağıtım koşulu bulunamadı. Kodlama sekmesi kendi indirdiğiniz bir kaydı modele vermeyi anlatır.`,
      en: R`Change the damage and the noise in the demo: the errors of the undamaged and the damaged building for 50 earthquakes, and the threshold line. Real earthquake records are not on the site: no redistribution terms were found for AFAD TADAS or ESM. The Coding tab shows how to give a record you downloaded yourself to the model.`,
    },
  },
};

const BRIDGE: Text = {
  tr: R`<b>İkinci oturum.</b> Belleğin ne olduğunu ve fizikle bağını gördük: doğrusal bir bina, iki sayılık belleği olan bir RNN'dir. Şimdi bu ağların nasıl eğitildiğine, uzun belleğin neden zor öğrenildiğine ve LSTM ile GRU'nun bunu nasıl çözdüğüne bakıyoruz.`,
  en: R`<b>Second session.</b> We have seen what memory is and how it ties in with physics: a linear building is an RNN with a memory of two numbers. Now we look at how these networks are trained, why long memory is hard to learn and how LSTM and GRU solve it.`,
};

const RECAP = {
  h: { tr: "Özet ve kendinizi sınayın", en: "Summary and self-test" },
  p: {
    tr: R`<b>Özet:</b> [[sequence-data|Sıralı veride]] geçmiş önemlidir; bir [[rnn|RNN]] geçmişi [[hidden-state|gizli durumunda]] taşır ve her anda aynı ağırlıkları kullanır. Doğrusal bir binanın hareket denklemi zaten 2 nöronlu, aktivasyonsuz bir RNN'dir; eğitilmiş ağın [[eigenvalue|özdeğerleri]] binanın periyodunu ve sönümünü verir. Eğitim [[bptt|zamanda geri yayılımdır]]; uzun kayıtlar pencerelere bölünür. Gradyan her adımda W ile çarpıldığı için uzak geçmişte [[vanishing-gradient|kaybolur]] ya da [[exploding-gradient|patlar]]: sönüm unutmaktır. [[lstm|LSTM]] ve [[gru|GRU]], toplamayla güncellenen kapılı bir bellekle uzun bağımlılıkları öğrenir; akan binanın kalıcı ötelenmesi bunun örneğidir. Sonuç mühendislik ölçüleriyle ve eğitim aralığının sınırlarıyla okunmalıdır.`,
    en: R`<b>Summary:</b> in [[sequence-data|sequential data]] the past matters; an [[rnn|RNN]] carries the past in its [[hidden-state|hidden state]] and uses the same weights at every instant. The equation of motion of a linear building already is a linear RNN with 2 neurons; the [[eigenvalue|eigenvalues]] of the trained network give the building's period and damping. Training is [[bptt|backpropagation through time]]; long records are cut into windows. Since the gradient is multiplied by W at every step, it [[vanishing-gradient|vanishes]] or [[exploding-gradient|explodes]] over the distant past: damping is forgetting. [[lstm|LSTM]] and [[gru|GRU]] learn long dependencies with a gated memory updated by adding; the yielding building's permanent drift is an example. The result is read with engineering measures and with the limits of the training range.`,
  },
  q: {
    tr: R`<b>Kendinizi sınayın:</b> (1) 16 gizli nöronlu, tek girdili bir LSTM hücresinin kaç parametresi var (PyTorch'taki gibi iki bias; çıkış katmanı hariç)? (2) W'nin özdeğerinin büyüklüğü 0,99 ise 100 adım önceki bir hatanın etkisi kabaca ne kadar kalır? (3) Rijitlik %19 azalınca periyot ne kadar uzar? (4) Eğitimde en çok 0,4 g görmüş bir GRU, 0,8 g'lik bir depremde neden yanılabilir? Önce kendiniz cevaplayın, sonra aşağıdan kontrol edin.`,
    en: R`<b>Test yourself:</b> (1) How many parameters does an LSTM cell with 16 hidden neurons and one input have (two biases, as in PyTorch; without the output layer)? (2) If the eigenvalue of W has size 0.99, roughly how much of the effect of an error 100 steps back is left? (3) How much longer is the period when the stiffness drops by 19%? (4) Why can a GRU that saw at most 0.4 g in training be wrong in an earthquake of 0.8 g? Answer first, then check below.`,
  },
  a: {
    tr: R`(1) \(4 \cdot 16 \cdot (1 + 16 + 2) = 1216\); dört kapıyı unutup 304 demek tipik bir hatadır. Çıkış katmanıyla 1233. (2) \(0{,}99^{100} \approx 0{,}37\). (3) \(T' = T/\sqrt{1 - 0{,}19} = T/0{,}9\): %11,1 uzar (tipik yanlışlar %19 ve %9,5). (4) tanh ve sigmoid doyar: eğitimde görmediği büyüklükteki girdilerde iç sayılar sınırlara dayanır, tahminin tepeleri basık kalır; bu bir dışkestirimdir. Ölçtük: güçlü depremlerde GRU'nun NRMSE'si 0,030'dan 0,19'a çıkıyor.`,
    en: R`(1) \(4 \cdot 16 \cdot (1 + 16 + 2) = 1216\); forgetting the four gates and saying 304 is a typical mistake. With the output layer, 1233. (2) \(0.99^{100} \approx 0.37\). (3) \(T' = T/\sqrt{1 - 0.19} = T/0.9\): 11.1% longer (typical mistakes: 19% and 9.5%). (4) tanh and sigmoid saturate: for inputs larger than any it saw in training, the inner numbers hit their limits and the predicted peaks come out flattened; this is extrapolation. We measured it: on strong earthquakes the GRU's NRMSE goes from 0.030 to 0.19.`,
  },
};

/** Sections in reading order: id, text, formulas after paragraph n, demo. */
const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["r-seq", S.seq, {}, seqDemo],
  ["r-cell", S.cell, { 0: R`h_t = \tanh\big(W h_{t-1} + U x_t + b\big), \qquad \hat y_t = V h_t + c` }, cellDemo],
  [
    "r-physics",
    S.physics,
    {
      0: R`\begin{aligned} m\,\ddot u + c\,\dot u + k\,u &= -m\,a_g \\ \Longleftrightarrow\quad \ddot u + 2\zeta\omega\,\dot u + \omega^2 u &= -a_g, \qquad \omega = \frac{2\pi}{T} \end{aligned}`,
      1: R`\begin{aligned} s_{k+1} &= A_d\, s_k + B_d\, a_k, \qquad A_d = e^{A\Delta t} \\ A &= \begin{bmatrix} 0 & 1 \\ -\omega^2 & -2\zeta\omega \end{bmatrix} \end{aligned}`,
    },
    physicsDemo,
  ],
  [
    "r-eigen",
    S.eigen,
    { 0: R`\lambda = e^{(-\zeta\omega \pm i\,\omega_D)\,\Delta t}, \qquad \omega_D = \omega\sqrt{1-\zeta^2}` },
    eigenDemo,
  ],
  [
    "r-bptt",
    S.bptt,
    {
      0: R`L = \frac{1}{N}\sum_{t=1}^{N} \big(\hat y_t - y_t\big)^2, \qquad \frac{\partial L}{\partial W} = \sum_{t=1}^{N} \frac{\partial L}{\partial h_t}\,\frac{\partial h_t}{\partial W}\Big|_{\text{t}}`,
    },
    bpttDemo,
  ],
  [
    "r-vanish",
    S.vanish,
    {
      0: {
        tr: R`\begin{gathered} \frac{\partial h_t}{\partial h_k} = \prod_{j=k+1}^{t} \operatorname{diag}\big(1 - h_j^2\big)\, W \\ \text{(aktivasyonsuz RNN: } W^{\,t-k}\text{)} \end{gathered}`,
        en: R`\begin{gathered} \frac{\partial h_t}{\partial h_k} = \prod_{j=k+1}^{t} \operatorname{diag}\big(1 - h_j^2\big)\, W \\ \text{(linear RNN: } W^{\,t-k}\text{)} \end{gathered}`,
      },
    },
    vanishDemo,
  ],
  ["r-lstm", S.lstm, { 0: R`c_t = f_t \odot c_{t-1} + i_t \odot g_t, \qquad h_t = o_t \odot \tanh(c_t)` }, lstmDemo],
  ["r-read", S.read, {}, readDemo],
];

/** The Math tab section behind each Theory section ("∑ The math →"). */
const MATH_LINKS: Record<string, string> = {
  "r-cell": "rm-notation",
  "r-physics": "rm-motion",
  "r-eigen": "rm-eigen",
  "r-bptt": "rm-bptt",
  "r-vanish": "rm-vanish",
  "r-lstm": "rm-lstm",
  "r-read": "rm-metrics",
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
    { class: "card t-intro pc-intro", id: "r-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );
  const sections = ORDER.map(([id, s, formulas, demo], k) => {
    const paragraphs: (Node | null)[] = [];
    if (id === "r-bptt") paragraphs.push(html("p", { class: "t-bridge" }, BRIDGE));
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
    { class: "card t-intro", id: "r-recap" },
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
  panel.replaceChildren(intro, schematicCard(), ...sections, recap);
  built = true;
}

document.addEventListener("DOMContentLoaded", build);
document.addEventListener("lang-change", () => {
  if (built) build();
});
