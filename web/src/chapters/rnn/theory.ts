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
      tr: R`Örnek inşaat mühendisliğinden: tek katlı bir bina (periyodu 0,6 s, sönüm oranı %5) bu bölümün kendi kodunun ürettiği yapay depremlerle sarsılıyor. Ağlar yalnızca zemin ivmesini görüp binanın tepe yer değiştirmesini tahmin etmeyi öğreniyor; bina önce hep elastik, ardından elastik sınırını aşıp kalıcı şekil değiştirebilen (<b>akan / elasto-plastik</b>) bir bina. Modeller Python'da RNN_Earthquake.py ile eğitildi ve bu sayfada, tarayıcınızda çalışıyor; demolardaki her sayı gerçek modelden ya da sayfada yapılan hesaptan geliyor.`,
      en: R`The example comes from civil engineering: a one-storey building (period 0.6 s, damping ratio 5%) is shaken by synthetic earthquakes that this chapter's own code makes. The networks see only the ground acceleration and learn to predict the building's roof displacement; the building is first always elastic, then one that can yield. The models were trained in Python with RNN_Earthquake.py and run on this page, in your browser; every number in the demos comes from the real models or from a computation on the page.`,
    },
    {
      tr: R`Bölüm iki oturuma bölünebilir. 1–4. kısımlar belleğin ne olduğunu ve fizikle bağını, 5–8. kısımlar bu ağların nasıl eğitildiğini, uzun belleğin neden zor öğrenildiğini, LSTM ile GRU'nun bunu nasıl çözdüğünü ve bir mühendisin sonucu nasıl okuması gerektiğini anlatır. Bölüm 2'deki [[backprop|geri yayılım]] ve [[gradient-descent|gradyan inişi]] burada temel kavramlardır.`,
      en: R`The chapter can be split into two sessions. Sections 1–4 show what memory is and how it ties in with physics; sections 5–8 how these networks are trained, why long memory is hard to learn, how LSTM and GRU solve it and how an engineer should read the result. The [[backprop|backpropagation]] and [[gradient-descent|gradient descent]] of chapter 2 are the basics here.`,
    },
  ],
  compare: {
    title: { tr: "İleri beslemeliden RNN'e", en: "From feedforward nets to RNNs" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "MLP / CNN / YOLO (Bölüm 2–4)", en: "MLP / CNN / YOLO (chapters 2–4)" },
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
        {
          tr: "9 parametreli aktivasyonsuz (doğrusal) RNN'den 4.513 parametreli LSTM'e",
          en: "from a linear RNN with 9 parameters to an LSTM with 4,513",
        },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  seq: {
    h: { tr: "Sıralı veri: sıra önemlidir", en: "Sequences: order matters" },
    p: [
      {
        tr: R`Depremde çatının şu an nerede olduğu yalnız o andaki zemin ivmesine bağlı değildir: bir salıncağın aynı itmede kimi zaman ileri, kimi zaman geri gitmesi gibi binanın önceki konumuna ve hızına da bağlıdır. Demodaki A ve B anlarında zemin ivmeleri birbirine çok yakınken bina zıt yönlere eğiliyor. Yalnızca tek bir andaki ivmeyi (örneğin tek ondalığa yuvarlanmış değeri) gören bir [[mlp|MLP]] iki anda da aynı tahmini vermek zorunda kalır.`,
        en: R`Where a roof sits right now does not depend only on the ground acceleration right now: just as the same push sends a swing forward or backward depending on its motion, the roof depends on its prior position and velocity. At moments A and B in the demo, the ground accelerations are almost identical while the building leans in opposite directions. An [[mlp|MLP]] given just that rounded instant value is forced to predict the same answer at both times.`,
      },
      {
        tr: R`[[sequence-data|Sıralı veride]] (deprem kaydı, saatlik trafik, bir cümle) örneklerin sırası anlam taşır. Bir MLP çağrısı da girdi konumlarını ayırt edebilir (örneğin \(2x_0 - x_1\), \((1,0)\) için 2, \((0,1)\) için −1 verir), ama yalnızca o çağrıya sığdırılan sabit sayıda girdiyi görür. Bir [[rnn|RNN]] ise aynı güncellemeyi her adımda uygular ve geçmişi özetleyen bir gizli durumu bir andan ötekine taşır.`,
        en: R`In [[sequence-data|sequential data]] (an earthquake record, hourly traffic, a sentence) the order of samples carries meaning. An MLP call can distinguish input slots (for example \(2x_0 - x_1\) gives 2 for \((1,0)\) and −1 for \((0,1)\)), yet it sees only the fixed set of numbers handed to that call. An [[rnn|RNN]] applies the same update at every step and carries a hidden state summarizing the past from one instant to the next.`,
      },
      {
        tr: R`İlk çare, her adımda MLP'ye son n örneği veren kayan bir pencere kurmaktır; pencere boyu sabitken kayıt daha kısa veya uzun olabilir, ama daha geniş pencere daha çok parametre ister. Hataları [[nrmse|NRMSE]] ile ölçüyoruz (0 tam uyum, 1 her anda 0 demekle aynı hata; ayrıntı alttaki kutuda). Son 1 saniyeyi (50 örnek) gören MLP, 2.721 parametreyle 50 test kaydında NRMSE 0,61'de kaldı; 5 saniyelik pencere ve 9.121 parametreyle 0,094'e indi. 9 parametreli RNN ise 0,0023 veriyor. <b>Deneyin:</b> Sağdaki demoda <b>A anı</b> ve <b>B anı</b> düğmelerine tıklayıp neredeyse aynı ivmede zıt yönlü çatı konumlarını görün; ardından 1 s ve 5 s pencere düğmeleri arasında geçip NRMSE değerini RNN ile karşılaştırın.`,
        en: R`One workaround is a sliding window giving the MLP the last n samples at each step; the window fits records of any length, but seeing further back demands more parameters. We measure error with [[nrmse|NRMSE]] (0 is exact, 1 equals predicting zero everywhere; see the box below). An MLP seeing the last 1 s (50 samples, 2,721 parameters) reached 0.61 NRMSE on 50 test records; a 5 s window (9,121 parameters) reached 0.094. The 9-parameter RNN reaches 0.0023. <b>Try it:</b> click the <b>Moment A</b> and <b>Moment B</b> buttons in the demo to see opposite roof positions under nearly identical shaking, then switch between the 1 s and 5 s windows and compare NRMSE against the RNN.`,
      },
      {
        tr: R`<b>Başka bir yol: zamanda evrişim (1B-CNN).</b> Pencerenin ağırlık paylaşan biçimi, Bölüm 3'teki [[convolution|evrişimin]] zamandaki karşılığıdır: aynı küçük filtre kayıt boyunca kayar ve her an son birkaç örneğe bakar; katmanlar aralarına boşluk bırakılarak (<i>dilated</i>) üst üste konunca geriye bakış hızla uzar. Doğrusal bir binanın tepkisi zaten yapı dinamiğindeki <b>Duhamel integrali</b>, yani girdinin binanın dürtü tepkisiyle evrişimidir (Kodlama sekmesinde aktivasyonsuz RNN'i bu yüzden çok hızlı hesaplayabiliyoruz). Fark şu: RNN sonsuz uzunluktaki bir dürtü tepkisini yalnız 2 sayıyla taşır, evrişim sonlu bir pencereyle yetinir. Dizilerde ikisi de kullanılır; Kodlama'daki bir alıştırma 1B-CNN'i GRU ile karşılaştırır.`,
        en: R`<b>Another way: convolution in time (1D CNN).</b> A window that shares its weights is the time counterpart of chapter 3's [[convolution|convolution]]: the same small filter slides along the record, and stacking layers with gaps between taps (<i>dilated</i>) quickly extends how far back it looks. A linear building's response already is <b>Duhamel's integral</b> from structural dynamics — the input convolved with the building's impulse response (which is how the Coding tab accelerates the linear RNN). The difference: an RNN carries an infinitely long impulse response in just 2 numbers, whereas a convolution uses a finite window. Both are used on sequences; an exercise on the Coding tab compares a 1D CNN with the GRU.`,
      },
    ],
    model: {
      tr: R`[[nrmse|NRMSE]] için hata karelerinin toplamını referans değerlerin kareleri toplamına böler, sonra karekök alırız. Her an doğru tahmin edersek 0, her an sıfır dersek 1 buluruz. Burada her bir model için 50 test kaydının NRMSE değerlerini ortalıyoruz.`,
      en: R`For [[nrmse|NRMSE]], divide the sum of squared errors by the sum of squared reference values and take the square root. Perfect predictions give 0. Predicting zero at every step gives 1. For each model here, we average the NRMSE values of 50 test records.`,
    },
  },
  cell: {
    h: { tr: "Bellek: tekrarlayan hücre", en: "Memory: the recurrent cell" },
    p: [
      {
        tr: R`Bir [[rnn|tekrarlayan ağ]] her an iki şey alır: o anın girdisi \(x_t\) ve bir önceki anın [[hidden-state|gizli durumu]] \(h_{t-1}\). Üç ağırlık matrisi görev paylaşır: \(W\) önceki belleği yeni adıma taşır, \(U\) o anki sarsıntıyı belleğe katar, \(V\) ise bellekten çıktı tahminini (\(\hat y_t\)) okur (PyTorch bunları \(W_{hh}, W_{ih}\) diye adlandırır). [[tanh|tanh]] gizli durumu (−1, 1) aralığında tutarak sonsuza büyümesini engeller ve doğrusal olmayan davranışlara izin verir.`,
        en: R`A [[rnn|recurrent network]] takes two things at every instant: the current input \(x_t\) and the previous [[hidden-state|hidden state]] \(h_{t-1}\). Three weight matrices split the work: \(W\) carries prior memory forward, \(U\) mixes in the current shaking, and \(V\) reads out the prediction \(\hat y_t\) from memory (PyTorch names the first two \(W_{hh}, W_{ih}\)). [[tanh|tanh]] keeps the hidden state bounded in (−1, 1) and enables nonlinear behaviour.`,
      },
      {
        tr: R`Aynı W, U ve b her anda kullanılır. Bu, CNN'deki ağırlık paylaşımının zamandaki karşılığıdır: [[convolution|evrişim]] aynı filtreyi görüntünün her yerinde uygular, RNN aynı hücreyi kaydın her anında. Bu yüzden 20 saniyelik kayıtla da 60 saniyelik kayıtla da çalışır; parametre sayısı kaydın uzunluğuna bağlı değildir.`,
        en: R`The same W, U and b are used at every instant. This is the counterpart in time of the weight sharing of a CNN: a [[convolution|convolution]] applies the same filter everywhere in an image, an RNN the same cell at every instant of a record. That is why it works on a 20-second record and on a 60-second one alike; its number of parameters does not depend on the length of the record.`,
      },
      {
        tr: R`Ağı [[unrolling|zamanda açınca]] her an bir katman olur: 1000 anlık bir kayıt, katmanları aynı ağırlıkları paylaşan 1000 katmanlı bir ağdır. Görev türleri: çoktan çoğa (her an bir tahmin; bu bölümdeki deprem → tepki), çoktan bire (bütün kayıttan tek cevap: "hasar var mı?") ve sıradakini tahmin (zaman serisi tahmini). İlk tekrarlayan ağlar 1980'lerde önerildi (Jordan 1986, Elman 1990); LSTM 1997'de geldi.`,
        en: R`[[unrolling|Unrolled in time]], every instant becomes a layer: a record of 1000 instants is a network of 1000 layers that share the same weights. Kinds of task: many-to-many (a prediction at every instant; the earthquake → response of this chapter), many-to-one (one answer from the whole record: "is there damage?") and next-value prediction (time-series forecasting). The first recurrent networks were proposed in the 1980s (Jordan 1986, Elman 1990); LSTM came in 1997.`,
      },
      {
        tr: R`<b>Gerçek projelerde üç yaygın RNN uzantısı:</b> (1) <b>Çift yönlü (Bidirectional) RNN</b> diziyi hem baştan sona hem sondan başa okuyarak gelecekteki bağlamı da kullanır (çevrimdışı analiz ve dil sınıflandırması için güçlüdür; ancak gerçek zamanlı deprem izlemede gelecek bilinmediğinden burada kullanmıyoruz). (2) <b>Çok katmanlı (Stacked) RNN</b> bir katmanın \(h_t\) çıktısını ikinci bir RNN katmanına girdi verir. (3) <b>Kodlayıcı–Kod Çözücü (Seq2Seq)</b> tüm girdiyi tek bir son gizli durum vektöründe özetleyip farklı uzunlukta bir çıktı dizisi (ör. çeviri) üretir — bu tek-vektör darboğazı Bölüm 7'de Dikkat (Attention) mekanizmasının doğuş nedeni olacaktır.`,
        en: R`<b>Three common RNN extensions in practice:</b> (1) <b>Bidirectional RNNs</b> read both forward and backward to use future context (great for offline analysis and text, though impossible for real-time seismic monitoring where the future is unknown). (2) <b>Multi-layer (stacked) RNNs</b> feed one RNN layer's \(h_t\) sequence into another. (3) <b>Encoder–Decoder (Seq2Seq)</b> compresses an input sequence into a single final hidden vector to generate an output of different length (e.g. translation) — that single-vector bottleneck directly motivated Attention in chapter 7.`,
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
        tr: R`<b>Özet sezgi:</b> Fizikteki bir binanın bir sonraki an nereye gideceğini belirlemek için yalnızca iki sayı yeterlidir: şu anki yer değiştirmesi ve şu anki hızı. Bir sonraki 0,02 saniyede bu iki sayı doğrusal bir kurala göre güncellenir — yani fiziksel bina zaten 2 nöronlu, aktivasyonsuz bir RNN gibi davranır. Tek katlı bir bina bir [[sdof|tek serbestlik dereceli sistemdir]]: kütle m, rijitlik k, sönüm c. Zemin \(a_g\) ivmesiyle sarsılınca tepenin zemine göre yer değiştirmesi u hareket denklemini sağlar:`,
        en: R`<b>Plain-language intuition:</b> to predict where a linear building moves next, only two numbers matter: its current displacement and current velocity. Every 0.02 s step updates those two numbers by a linear rule — meaning the physical building already behaves like a 2-neuron linear RNN. Formally, a one-storey building is a [[sdof|single-degree-of-freedom system]] (mass m, stiffness k, damping c) whose roof displacement u under ground acceleration \(a_g\) obeys:`,
      },
      {
        tr: R`Yer değiştirmeyi ve hızı bir [[state-space|durum vektöründe]] toplayalım: \(s = [u, \dot u]\). Denklem birinci mertebeden olur: \(\dot s = A s + B a_g\). Tek sayılık \(\dot s = a s\) denkleminin bir adım sonraki çözümü \(s(t+\Delta t) = e^{a\Delta t}s(t)\) idi; iki boyutlu vektörde bunun bire bir karşılığı matris üsteli \(A_d = e^{A\Delta t}\)'dir. Zemin ivmesini her 0,02 saniyelik adımda sabit sayıp tam çözünce bir adımlık güncelleme çıkar:`,
        en: R`Put displacement and velocity into a [[state-space|state vector]] \(s = [u, \dot u]\). The equation becomes first order: \(\dot s = A s + B a_g\). Just as the scalar equation \(\dot s = a s\) steps forward by \(s(t+\Delta t) = e^{a\Delta t}s(t)\), the 2D vector equation steps forward by the matrix exponential \(A_d = e^{A\Delta t}\). Holding ground acceleration constant over each 0.02 s step gives the exact one-step update:`,
      },
      {
        tr: R`Bu, aktivasyonsuz ve 2 gizli nöronlu bir RNN'dir: gizli durum binanın yer değiştirmesi ve hızıdır, \(W = A_d\) ve \(U = B_d\). Yani bina bir tekrarlayan ağdır ve fizik onun ağırlıklarını zaten bilir. Demoda bina 1 cm itilip bırakılıyor: W'yi tekrar tekrar uygulayan RNN ile serbest titreşimin analitik çözümü üst üste düşer.`,
        en: R`This is a linear RNN with 2 hidden neurons: the hidden state is the building's displacement and velocity, \(W = A_d\) and \(U = B_d\). So the building is a recurrent network, and physics already knows its weights. In the demo the building is pushed 1 cm and let go: the RNN that applies W again and again and the analytic free vibration lie on top of each other.`,
      },
    ],
    model: {
      tr: R`Bu bölümün "aktivasyonsuz RNN"i tam bu biçimdedir (ayrıca \(\hat y_t = V h_t + D x_t + b_y\) biçiminde girdiden çıktıya doğrudan küçük bir \(D\) geçidi de ekler: örnekleme ortalamasından kalan anlık etkiyi yakalamak için). Ama ağırlıklarını fizikten almaz: yalnızca deprem kayıtlarından öğrenir.`,
      en: R`This chapter's "linear RNN" has exactly this form (plus a small direct feedthrough \(D\) in \(\hat y_t = V h_t + D x_t + b_y\) to catch the instantaneous effect of step averaging). But it does not take its weights from physics: it learns them from earthquake records alone.`,
    },
  },
  eigen: {
    h: { tr: "Ağ binayı tanıdı mı? Özdeğerler", en: "Has the network recognised the building? Eigenvalues" },
    p: [
      {
        tr: R`<b>Özet sezgi:</b> Bir RNN'in ağırlık matrisi \(W\)'nin sayıları ilk bakışta anlamsız görünür, ama bu matrisin iki [[eigenvalue|özdeğeri]] bize binanın tüm kimliğini (salınım periyodunu ve sönümünü) doğrudan söyler. Aktivasyonsuz RNN'i yalnızca kayıtlarla eğitelim; \(W\)'yi kimse söylemesin. Sönümlü bir salınım bir adımda karmaşık bir sayıyla çarpılır:`,
        en: R`<b>Plain-language intuition:</b> the raw entries of an RNN's weight matrix \(W\) look opaque, yet its two [[eigenvalue|eigenvalues]] reveal the building's entire physical identity (its natural period and damping). Train the linear RNN on records only; nobody tells it \(W\). In one step a damped oscillation is multiplied by a complex number:`,
      },
      {
        tr: R`Özdeğerleri karmaşık düzlemdeki <b>birim çembere</b> göre okumak çok kolaydır: çemberin <i>içindeyse</i> (\(|\lambda| < 1\)) salınım sönümlenip durur, <i>üzerindeyse</i> (\(|\lambda| = 1\)) sönümsüz sonsuza sürer, <i>dışındaysa</i> (\(|\lambda| > 1\)) patlayıp kararsızlaşır. Özdeğerin açısı salınımın frekansını ([[natural-period|periyodu]]), büyüklüğü her adımda ne kadar söndüğünü ([[damping-ratio|sönüm oranını]]) verir. Üstelik özdeğerler taban değişiminden etkilenmez: ağın gizli nöronları u ve \(\dot u\) olmak zorunda değildir, herhangi bir karışımları olabilir; özdeğerler yine aynıdır.`,
        en: R`Eigenvalues are easy to read against the <b>unit circle</b> in the complex plane: <i>inside</i> (\(|\lambda| < 1\)) oscillations decay and settle, <i>on</i> the circle (\(|\lambda| = 1\)) they ring forever without damping, and <i>outside</i> (\(|\lambda| > 1\)) they blow up. The angle gives the oscillation frequency ([[natural-period|period]]) and the radius gives how fast it fades ([[damping-ratio|damping ratio]]). Best of all, eigenvalues are invariant to basis changes: the hidden neurons need not be u and \(\dot u\) — any linear mixture yields the exact same eigenvalues.`,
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
        tr: R`Ağı zamanda açınca eğitim sıradan [[backprop|geri yayılım]] olur; adı [[bptt|zamanda geri yayılımdır]] (BPTT; Werbos 1990). Kayıp her anın hatalarının ortalamasıdır. W her anda kullanıldığı için W'nin gradyanı da her andan gelen katkıların toplamıdır (alttaki \(|_t\) işareti, \(h_{t-1}\) sabit tutularak yalnızca \(t\) anındaki \(W\) kullanımından gelen doğrudan türevi belirtir):`,
        en: R`Once the network is unrolled in time, training is ordinary [[backprop|backpropagation]]; it is called [[bptt|backpropagation through time]] (BPTT; Werbos 1990). The loss is the mean of the errors of every instant. Since W is used at every instant, its gradient is the sum of every instant's contribution (the \(|_t\) below denotes the direct derivative from using \(W\) at step \(t\) alone, holding \(h_{t-1}\) fixed):`,
      },
      {
        tr: R`Bir andaki hata geriye doğru, gizli durumdan gizli duruma yayılır: 10. saniyedeki hatanın 3. saniyedeki W kullanımına etkisi, aradaki 350 adımın türevlerinin çarpımıyla taşınır ([[chain-rule|zincir kuralı]]). 1000 adımlık bir kayıt 1000 katmanlı bir ağ gibidir: ileri yayılımın bütün ara sonuçları geri yayılım için bellekte tutulur.`,
        en: R`The error of an instant travels backwards, from hidden state to hidden state: the effect of the error at second 10 on how W was used at second 3 is carried by the product of the derivatives of the 350 steps in between ([[chain-rule|chain rule]]). A record of 1000 steps is like a network of 1000 layers: every intermediate result of the forward pass is kept in memory for the backward pass.`,
      },
      {
        tr: R`Uzun kayıtlar için [[truncated-bptt|kesilmiş BPTT]] kullanılır: kayıt pencerelere bölünür (burada 200 adım, 4 s), gizli durum pencereden pencereye taşınır ama gradyan pencere sınırında kesilir ve her pencereden sonra ağırlıklar güncellenir. Böylece hem her kayıtta 5 kat daha sık ağırlık güncellemesi yapılır hem de gradyan 1000 adım boyunca bozulmadan kalır: akan binada 16 nöronlu LSTM bütün kayıtla eğitilince NRMSE 0,25'te kaldı, 200 adımlık pencerelerle 0,12'ye indi. Akan binanın tanh RNN'i, GRU'su ve LSTM'i bu yüzden pencerelerle eğitildi.`,
        en: R`Long records use [[truncated-bptt|truncated BPTT]]: the record is cut into windows (here 200 steps, 4 s); the hidden state is carried from window to window, but the gradient stops at the window's edge and weights update after every window. That gives 5× more weight updates per record with shorter, cleaner gradient paths: on the yielding building, a 16-neuron LSTM trained on whole records stalled at 0.25 NRMSE, whereas 200-step windows brought it down to 0.12. That is why the yielding building's tanh RNN, GRU and LSTM were trained with windows.`,
      },
    ],
    model: {
      tr: R`Demo, bölümün dört eğitilmiş modelinde (doğrusal bina) 10. saniyedeki çıktının geçmişteki her anın gizli durumu \(h\) üzerindeki duyarlılığını ölçer. LSTM'in eğrisinin aşağıda görünmesi hafızasının kısa olduğu anlamına gelmez: LSTM uzun belleğini \(h\)'de değil ayrı <b>hücre durumu \(c\)</b>'de taşır (7. kısım).`,
      en: R`The demo measures how sensitive the output at second 10 is to each earlier hidden state \(h\) in the four trained models (linear building). LSTM's curve sitting lowest does not mean its memory is shortest: an LSTM carries its long-term memory in the separate <b>cell state \(c\)</b> rather than in \(h\) (section 7).`,
    },
  },
  vanish: {
    h: { tr: "Kaybolan ve patlayan gradyan", en: "Vanishing and exploding gradients" },
    p: [
      {
        tr: R`Tek bir sayıyı yüzlerce kez kendisiyle çarpın: \(0{,}9^{500} \approx 10^{-23}\) (sıfıra çöker), \(1{,}01^{500} \approx 145\) (patlar). Zamanda geri yayılım da tam bunu matrislerle yapar: her adımda sinyal bir önceki adıma \(\partial h_t / \partial h_{t-1}\) ile çarpılarak geçer. Aktivasyonsuz RNN'de bu çarpan \(W\)'dir ve k adımın bileşkesi \(W^k\) olur; [[tanh|tanh]]'lı ağda ise her adımdaki aktivasyon türevi \(\operatorname{diag}(1-h_j^2)\) de çarpıma girer. İşte [[vanishing-gradient|kaybolan]] ve [[exploding-gradient|patlayan gradyan]] bu üstel çarpımdan doğar.`,
        en: R`Multiply a single number by itself hundreds of times: \(0.9^{500} \approx 10^{-23}\) (collapses to zero), while \(1.01^{500} \approx 145\) (blows up). Backpropagation through time does the same thing with matrices: every step multiplies the signal by \(\partial h_t / \partial h_{t-1}\). In a linear RNN that factor is \(W\) and k steps give \(W^k\); with [[tanh|tanh]] each step's activation derivative \(\operatorname{diag}(1-h_j^2)\) enters the product too. That exponential product is the root of [[vanishing-gradient|vanishing]] and [[exploding-gradient|exploding gradients]].`,
      },
      {
        tr: R`Fiziksel yorum çok yalındır: <b>sönüm unutmaktır</b>. Bu bölümün binasında 0,02 saniyelik bir adımda \(|\lambda| = e^{-\zeta\omega\Delta t} \approx 0{,}9896\). 1 s sonra \(0{,}9896^{50} \approx 0{,}59\), 10 s sonra \(0{,}9896^{500} \approx 0{,}005\): bina 10 s önceki sarsıntıyı gerçekten unutmuştur. Eğitilmiş ağlar da bunu öğrenmiş: 10. saniyedeki çıktının 5 s önceki gizli duruma duyarlılığı dört modelde de \(10^{-0{,}7}\) ile \(10^{-1{,}6}\) arasında (5. kısmın demosu).`,
        en: R`The physical reading is simple: <b>damping is forgetting</b>. For this chapter's building one step of 0.02 seconds has \(|\lambda| = e^{-\zeta\omega\Delta t} \approx 0.9896\). After 1 s that is \(0.9896^{50} \approx 0.59\), after 10 s \(0.9896^{500} \approx 0.005\): the building has really forgotten the shaking of 10 s ago. The trained networks learned this too: the sensitivity of the output at second 10 to the hidden state 5 s earlier is between \(10^{-0.7}\) and \(10^{-1.6}\) in all four models (the demo of section 5).`,
      },
      {
        tr: R`Asıl sorun, belleğin gerçekten uzun olması gerektiğinde çıkar. Şiddetli bir depremde betonarme ya da çelik bir bina elastik sınırını aşıp <b>akabilir</b> (iki doğrulu / bilinear yay: rijitliği bir anda düşer) ve deprem bittiğinde eski yerine dönmeyip eğri kalır — bu <b>kalıcı ötelenme</b> akma anında oluşur ve kaydın sonuna kadar hatırlanmalıdır. Bunun için W'nin bir yönünde \(|\lambda| \approx 1\) gerekir; ama orada gradyan ya kaybolur ya patlar, eğitim kararsızlaşır (Hochreiter 1991; Bengio, Simard ve Frasconi 1994). Patlamaya karşı basit bir çare [[gradient-clipping|gradyan kırpmadır]]: gradyanın normu bir eşiği aşınca küçültülür (Pascanu ve arkadaşları 2013; bu bölümde eşik 1). Kaybolan gradyanın çaresi ise mimaride: LSTM ve GRU.`,
        en: R`The real trouble comes when memory must stay long. In a strong quake a steel or concrete building can <b>yield</b> past its elastic limit (a bilinear spring whose stiffness suddenly drops) and end up leaning permanently after the shaking stops — that <b>permanent drift</b> forms at the instant of yielding and must be remembered to the end of the record. Holding it needs \(|\lambda| \approx 1\) along some direction of W, right on the knife-edge between vanishing and exploding (Hochreiter 1991; Bengio, Simard and Frasconi 1994). Exploding gradients have a simple guard, [[gradient-clipping|gradient clipping]] (Pascanu et al. 2013; capped at norm 1 here). Vanishing gradients call for a new architecture: LSTM and GRU.`,
      },
    ],
    model: {
      tr: R`Demoda |λ| değerini değiştirin (grafikte çok küçük değerler −10'da kesilir): 0,9'da etki 1 s (50 adım) içinde 0,005'e iner; 1,01'de 10 s'de 145 katına çıkar.`,
      en: R`Change |λ| in the demo (very small values are clamped at −10 on the log axis): at 0.9 the effect falls to 0.005 within 1 s (50 steps); at 1.01 it grows 145-fold in 10 s.`,
    },
  },
  lstm: {
    h: { tr: "LSTM ve GRU: kapılı bellek", en: "LSTM and GRU: gated memory" },
    p: [
      {
        tr: R`[[lstm|LSTM]] (Hochreiter ve Schmidhuber 1997), gizli durumun yanına kesintisiz bir <b>otoyol / taşıma bandı</b> gibi çalışan [[cell-state|hücre durumu]] \(c_t\)'yi koyar. Hücre durumu matrisle çarpılarak değil <b>toplanarak</b> güncellenir; ne kadarının tutulacağını ve yeni aday bilginin (\(g_t\), \(\tanh\) çıktısı) ne kadarının ekleneceğini [[gate|kapılar]] belirler (\(\odot\) eleman eleman çarpımdır). Kapılar [[sigmoid|sigmoid]]'den geçmiş, 0 ile 1 arasında musluklar gibidir: unutma kapısı \(f\), girdi kapısı \(i\), çıktı kapısı \(o\).`,
        en: R`[[lstm|LSTM]] (Hochreiter and Schmidhuber 1997) runs a [[cell-state|cell state]] \(c_t\) beside the hidden state like an express <b>conveyor belt / highway</b>. Rather than multiplying by a matrix every step, the cell state updates by <b>addition</b>, controlled by [[gate|gates]] (\(\odot\) is element-wise multiplication) and a candidate update \(g_t\) (from \(\tanh\)). Gates are numbers in (0, 1) from a [[sigmoid|sigmoid]], acting like valves: forget gate \(f\), input gate \(i\), and output gate \(o\).`,
      },
      {
        tr: R`Doğrudan hücre yolunda her bileşen yalnızca unutma kapısıyla çarpılır (tam Jacobian türetmesi <a href="#matematik/rm-lstm" data-go="math:rm-lstm">Matematik</a> sekmesinde). Bu otoyolda 100 adım sonra \(0{,}9^{100} \approx \%0{,}003\) iken \(0{,}99^{100} \approx \%37\) kalır. İlk LSTM'de unutma kapısı yoktu; Gers, Schmidhuber ve Cummins 1999–2000'de ekledi. Eğitimde unutma kapısının biasını 0 yerine 1 ile başlatırız, çünkü \(\sigma(0)=0{,}50\) iken \(\sigma(1)\approx 0{,}73\)'tür — böylece kapılar başlangıçtan itibaren açık durur ve gradyan geriye akabilir.`,
        en: R`Along the direct cell highway each component is multiplied only by its forget gate (full Jacobian derivation on the <a href="#matematik/rm-lstm" data-go="math:rm-lstm">Math</a> tab). Over 100 steps \(0.9^{100} \approx 0.003\%\) whereas \(0.99^{100} \approx 37\%\). The original LSTM had no forget gate (added by Gers, Schmidhuber and Cummins in 1999–2000). We initialize the forget-gate bias to 1 instead of 0 because \(\sigma(1) \approx 0.73\) vs \(\sigma(0) = 0.50\), keeping memory open from epoch 1 so gradients flow back.`,
      },
      {
        tr: R`[[gru|<b>GRU</b>]] (Cho ve arkadaşları 2014), aynı kapı fikrini daha sade kurar: ayrı bir hücre durumu \(c_t\) yoktur, iki kapı yeter — sıfırlama kapısı \(r_t\) yeni adayı (\(n_t\)) kurarken geçmişten ne kadar yararlanılacağını seçer, güncelleme kapısı \(z_t\) ise eski bellekle yeni aday arasında doğrudan karışım yapar: \(h_t = (1 - z_t)\odot n_t + z_t\odot h_{t-1}\) (\(z_t \approx 1\) iken bellek olduğu gibi taşınır). Daha az parametresi vardır ve çoğu görevde LSTM ile yarışır.`,
        en: R`[[gru|<b>GRU</b>]] (Cho et al. 2014) achieves the same gated highway with less machinery: there is no separate cell state \(c_t\), just two gates — a reset gate \(r_t\) decides how much past state informs the new candidate \(n_t\), and an update gate \(z_t\) blends old memory with the new candidate via \(h_t = (1 - z_t)\odot n_t + z_t\odot h_{t-1}\) (when \(z_t \approx 1\) memory passes straight through). It uses fewer parameters and often matches or beats LSTM.`,
      },
      {
        tr: R`Akan binanın 50 test kaydında en düşük ortalama NRMSE’yi GRU verdi (0,074). Onu LSTM (0,11), tanh RNN (0,20) ve aktivasyonsuz RNN (0,92) izledi. Örnekte simülasyonun verdiği kalıcı ötelenme −1,01 cm: GRU −1,05 cm, tanh RNN −1,36 cm, LSTM −0,60 cm buldu. Doğrusal binada ise en düşük ortalama hata aktivasyonsuz RNN’de (0,0023); burada LSTM (0,021) de GRU’dan (0,030) daha iyi. Model seçimi göreve bağlıdır (doğrusal olmayan sismik tepki için bkz. Zhang ve arkadaşları, 2019, Computers & Structures).`,
        en: R`On the yielding building, the GRU had the lowest mean NRMSE over 50 test records (0.074), followed by the LSTM (0.11), tanh RNN (0.20) and linear RNN (0.92). In the example, simulated permanent drift was −1.01 cm: the GRU predicted −1.05 cm, the tanh RNN −1.36 cm and the LSTM −0.60 cm. On the linear building, the linear RNN had the lowest mean error (0.0023), and LSTM (0.021) beat GRU (0.030). Model choice depends on the task (for nonlinear seismic response with LSTMs, see Zhang et al., 2019, Computers & Structures).`,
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
        tr: R`[[extrapolation|Dışkestirim]]: modeller en büyük yer ivmesi ([[pga|PGA]]) en çok 0,4 g olan depremlerle eğitildi. Doğrusal binada 50 güçlü kayıtta (0,6–0,8 g) aktivasyonsuz RNN'in ortalama NRMSE'si 0,0022 iken GRU 0,19, LSTM 0,20, tanh RNN 0,24 veriyor. Tanh RNN'in hatası 0,058'den 0,239'a çıktı, oysa iki kümede de tanh'ın düzleştiği şiddetli doyma bölgesine (\(|a| > 2\)) giren tek bir değer bile yoktu — yani eğitim aralığı dışındaki hata artışı yalnızca doymadan değil, tanh'ın eğriliğinin eğitimde görmediği genliklere uzanmasından da kaynaklanır. Doyma payını <a href="#" data-go="inside:ri-sat">İç yapı</a> sekmesinde bina ve model seçerek karşılaştırın.`,
        en: R`[[extrapolation|Extrapolation]]: the models were trained on earthquakes with peak ground acceleration ([[pga|PGA]]) of at most 0.4 g. On 50 stronger records (0.6–0.8 g) for the linear building, the linear RNN keeps 0.0022 NRMSE while GRU jumps to 0.19, LSTM to 0.20, and tanh RNN to 0.24. Even though tanh RNN never entered the heavy saturation zone (\(|a| > 2\) where tanh goes flat), its error rose from 0.058 to 0.239 — extrapolation error comes from nonlinear curvature outside the training range, not only from extreme saturation. Compare saturation shares per building and model on the <a href="#" data-go="inside:ri-sat">Inside</a> tab.`,
      },
      {
        tr: R`[[damage-detection|Hasar tespiti]]: sağlam binanın kayıtlarıyla eğitilmiş model, hasar gören binayı tahmin edemez. Hata bir eşiği aşınca alarm verilir; eşik, sağlam binanın kayıtlarındaki hataların %99'luk dilimidir. Gürültüsüz ölçümde rijitliğinin %0,5'ini yitiren bina 50 kaydın hepsinde yakalanır; ölçüm gürültüsü %5'e çıktığında %1'lik, %10'a çıktığında ise %2'lik kayıp tüm kayıtlarda tespit edilir. %10 gürültüde %1'lik kayıp eşik sınırdadır: demoda 50 kaydın 18'inde, Python dosyasının başka bir gürültü çekilişinde 38'inde yakalanır; sınırdaki hasarın tespiti rastgele gürültü gerçekleşmesine bağlıdır. Alarmlar 4. bölümdeki gibi [[true-positive|TP]], [[false-positive|FP]] ve [[false-negative|FN]] ile sayılır. Gerçek binada ivmeölçerler ivme ölçer, yer değiştirme türetilir; bu da ek bir gürültü kaynağıdır. Ölçümlerle sürekli güncellenen böyle bir modele dijital ikiz denir.`,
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
    tr: R`<b>Özet:</b> Bir [[rnn|RNN]] geçmişi [[hidden-state|gizli durumunda]] taşır ve her anda aynı ağırlıkları kullanır. Doğrusal bir binanın hareket denklemi 2 nöronlu, aktivasyonsuz bir RNN biçiminde yazılabilir. Ağın [[eigenvalue|özdeğerleri]] binanın periyodunu ve sönümünü verir. [[bptt|Zamanda geri yayılımda]] adımların türevleri çarpılır. [[lstm|LSTM]] ve [[gru|GRU]] uzak geçmişin etkisini taşımak için kapılı bellek yolları kullanır. Akan binanın kalıcı ötelenmesi bu belleğin sınandığı bir örnek. Sonucu değerlendirirken hata ölçüsünü ve eğitim aralığını birlikte okuyun.`,
    en: R`<b>Summary:</b> An [[rnn|RNN]] carries the past in its [[hidden-state|hidden state]] and uses the same weights at every step. The equation of motion of a linear building can be written as a 2-neuron linear RNN. Its [[eigenvalue|eigenvalues]] give the building's period and damping. [[bptt|Backpropagation through time]] multiplies the step derivatives. [[lstm|LSTM]] and [[gru|GRU]] use gated memory paths to retain effects from far back. The yielding building's permanent drift tests that memory. Read the error measure together with the training range.`,
  },
  q: {
    tr: R`<b>Kendinizi sınayın:</b> (1) 16 gizli nöronlu, tek girdili bir LSTM hücresinin kaç parametresi var (PyTorch'taki gibi iki bias, çıkış katmanı hariç)? (2) Unutma kapısı 0,99'da kalırsa doğrudan hücre yolu 100 adımda etkinin ne kadarını taşır? (3) Rijitlik %19 azalınca periyot ne kadar uzar? (4) Eğitimde en çok 0,4 g görmüş bir GRU, 0,8 g'lik bir depremde neden yanılabilir? Önce kendiniz cevaplayın, sonra aşağıdan kontrol edin.`,
    en: R`<b>Test yourself:</b> (1) How many parameters does an LSTM cell with 16 hidden neurons and one input have (two biases, as in PyTorch, without the output layer)? (2) If the forget gate stays at 0.99, how much of the effect does the direct cell path carry over 100 steps? (3) How much longer is the period when the stiffness drops by 19%? (4) Why can a GRU that saw at most 0.4 g in training be wrong in an earthquake of 0.8 g? Answer first, then check below.`,
  },
  a: {
    tr: R`(1) Üç sigmoid kapısı ve bir tanh aday güncellemesi: \(4 \cdot 16 \cdot (1 + 16 + 2) = 1216\). Çıkış katmanıyla 1233. (2) Doğrudan hücre yolunda \(0{,}99^{100} \approx 0{,}37\). (3) \(T' = T/\sqrt{1 - 0{,}19} = T/0{,}9\) ile %11,1 uzar. (4) Bu bir dışkestirimdir: eğitimde hiç görmediği 0,8 g genliğinde doğrusal olmayan aktivasyonlar eğitim aralığı dışına taşar ve doğrusal binada GRU'nun NRMSE'si 0,030'dan 0,19'a fırlar (üstelik bu hata artışı, aktivasyonlar şiddetli doymaya ulaşmasa bile görülebilir).`,
    en: R`(1) Three sigmoid gates and one tanh candidate update give \(4 \cdot 16 \cdot (1 + 16 + 2) = 1216\). With the output layer, 1233. (2) On the direct cell path \(0.99^{100} \approx 0.37\). (3) \(T' = T/\sqrt{1 - 0.19} = T/0.9\), or 11.1% longer. (4) This is extrapolation: at 0.8 g, well outside its 0.4 g training range, the GRU's nonlinear activations behave unpredictably and its NRMSE on the linear building jumps from 0.030 to 0.19 (even without extreme saturation).`,
  },
  limits: {
    tr: R`<b>RNN'lerin iki temel sınırı (neden Bölüm 7'de Dikkat ve Bölüm 8'de Transformer doğdu?):</b> (1) <b>Sıralı işlem darboğazı:</b> \(h_t\)'yi hesaplamak için \(h_{t-1}\)'in bitmesi beklenmek zorundadır; bu yüzden binlerce adımlık bir kayıt ya da metin GPU üzerinde zaman ekseninde paralelleştirilemez. (2) <b>Sabit boyutlu darboğaz vektörü:</b> Bütün geçmiş — ne kadar uzun olursa olsun — tek bir sabit boyutlu \(h_t\) (veya \(c_t\)) vektörüne sıkıştırılır; uzak adımlar arasında doğrudan kestirme bağlantı yoktur. Bölüm 7'deki <b>Dikkat (Attention)</b> mekanizması her konumun geçmişteki her konuma tek adımda, paralel olarak bakmasını sağlayarak bu iki sınırı birden aşacaktır.`,
    en: R`<b>Two fundamental limits of RNNs (why Attention in ch. 7 and Transformers in ch. 8 emerged):</b> (1) <b>Sequential bottleneck:</b> computing \(h_t\) must wait for \(h_{t-1}\), so long records or documents cannot be parallelized across time on a GPU. (2) <b>Fixed-size vector bottleneck:</b> the entire past — however long — must squeeze through one fixed-width \(h_t\) (or \(c_t\)) vector with no direct shortcut to distant positions. Chapter 7's <b>Attention</b> breaks both limits by letting every position look directly at every other position in parallel.`,
  },
  next: {
    tr: R`<b>Sıradaki adım ne?</b> Deprem kayıtları zaten hazır sayılardan oluşan dizilerdi. Peki sıra <b>metin</b> olduğunda — bir yönetmelik maddesi, teknik şartname ya da kullanıcı sorusu — ağ harfleri ve kelimeleri nasıl sayılara çevirir? Bölüm 6'daki [[token|tokenleştirme]] ve [[embedding|gömme vektörleri]], dili sinir ağlarının okuyabileceği bir geometriye dönüştürür.`,
    en: R`<b>What comes next?</b> Earthquake records were already sequences of numbers. What happens when the sequence is <b>text</b> — a building code clause, a specification, or a user question? Chapter 6's [[token|tokenization]] and [[embedding|embeddings]] turn language into geometry that neural networks can compute with.`,
  },
};

/** Sections in reading order: id, text, formulas after paragraph n, demo. */
const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["r-seq", S.seq, {}, seqDemo],
  ["r-cell", S.cell, { 0: R`h_t = \tanh\big(W h_{t-1} + U x_t + b\big), \qquad \hat y_t = V h_t + b_y` }, cellDemo],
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
      if (id === "r-lstm" && i === 2) {
        paragraphs.push(
          h(
            "div",
            { class: "yo-table-wrap" },
            h(
              "table",
              { class: "yo-table yo-compare" },
              h(
                "thead",
                {},
                h(
                  "tr",
                  {},
                  h("th", { scope: "col", text: T({ tr: "Özellik", en: "Property" }) }),
                  h("th", { scope: "col", text: "LSTM" }),
                  h("th", { scope: "col", text: "GRU" }),
                ),
              ),
              h(
                "tbody",
                {},
                h(
                  "tr",
                  {},
                  h("th", { scope: "row", text: T({ tr: "Kapı sayısı", en: "Gates" }) }),
                  h("td", { text: T({ tr: "3 kapı (f, i, o) + aday g", en: "3 gates (f, i, o) + candidate g" }) }),
                  h("td", { text: T({ tr: "2 kapı (r, z) + aday n", en: "2 gates (r, z) + candidate n" }) }),
                ),
                h(
                  "tr",
                  {},
                  h("th", { scope: "row", text: T({ tr: "Bellek durumu", en: "Memory state" }) }),
                  h("td", { text: T({ tr: "İki ayrı vektör: cₜ (uzun) ve hₜ (çıktı)", en: "Two vectors: cₜ (long) & hₜ (output)" }) }),
                  h("td", { text: T({ tr: "Tek birleşik vektör: yalnızca hₜ", en: "One unified vector: hₜ only" }) }),
                ),
                h(
                  "tr",
                  {},
                  h("th", { scope: "row", text: T({ tr: "Parametre / Akan bina (H=32)", en: "Params / Yielding (H=32)" }) }),
                  h("td", { text: T({ tr: "4.513 param · NRMSE 0,11", en: "4,513 params · NRMSE 0.11" }) }),
                  h("td", { text: T({ tr: "3.393 param (−%25) · NRMSE 0,074", en: "3,393 params (−25%) · NRMSE 0.074" }) }),
                ),
              ),
            ),
          ),
        );
      }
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
      html("div", { class: "in-model" }, RECAP.limits),
      html("p", {}, RECAP.q),
      h("details", { class: "t-answers" }, h("summary", { text: T({ tr: "Cevaplar", en: "Answers" }) }), html("p", {}, RECAP.a)),
      html("p", {}, RECAP.next),
      h(
        "div",
        { class: "chapter-next-actions" },
        h("button", {
          class: "btn small primary",
          type: "button",
          "data-go": "quake",
          text: T({ tr: "Deprem simülasyonunu dene →", en: "Try the Earthquake lab →" }),
        }),
        h("button", {
          class: "btn small",
          type: "button",
          "data-go": "inside",
          text: T({ tr: "Hücrenin içini adım adım gör →", en: "Inspect cell internals →" }),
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
  panel.replaceChildren(intro, sections[0], sections[1], schematicCard(), ...sections.slice(2), recap);
  built = true;
}

document.addEventListener("DOMContentLoaded", build);
document.addEventListener("lang-change", () => {
  if (built) build();
});
