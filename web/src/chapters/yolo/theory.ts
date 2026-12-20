/**
 * The YOLO Theory tab: eight sections in two sessions (1–5: how the network turns an image into boxes
 * and masks; 6–8: how it is trained, measured and read), each next to a live demo (theory-demos.ts).
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a
 * glossary term. Every number in them was measured on this chapter's models or data (see
 * plans/2026-11-26_yolo-bolumu.md); dates and claims about other papers were checked at the source.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { T } from "./page.ts";
import { areaDemo, epochDemo, gridDemo, iouDemo, masksDemo, metricsDemo, nmsDemo, resetDemos, tasksDemo } from "./theory-demos.ts";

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
  h: { tr: "Nesne tespiti ve segmentasyon: YOLO nasıl çalışır?", en: "Object detection and segmentation: how does YOLO work?" },
  p: [
    {
      tr: R`CNN bölümündeki ağ bir görüntüye tek bir cevap veriyordu: "bu bir 7". Kuş bakışı bir şehir karesinde soru başkadır: karede kaç bina var, nerede, sınırları nereden geçiyor, ne kadar alan kaplıyor? Bu bölüm, bu soruları görüntüye tek bir kez bakarak cevaplayan YOLO'yu (<i>You Only Look Once</i>) anlatıyor.`,
      en: R`The network of the CNN chapter gave an image one answer: "this is a 7". On an aerial view of a city the question is different: how many buildings are in the tile, where are they, where do their outlines run, how much area do they cover? This chapter is about YOLO (<i>You Only Look Once</i>), which answers these questions by looking at the image once.`,
    },
    {
      tr: R`Örnek gerçektir: bu bölüm için SpaceNet'in yaklaşık 0,3 m çözünürlüklü uydu görüntüleri (Las Vegas, Paris, Şanghay, Hartum) üzerinde iki YOLO26 modeli eğittik. Biri binaları ve spor sahalarını tek tek bulur; öteki her pikseli bina, yol, yeşil alan, su ya da otopark olarak boyar. İkisi de bu sayfada, tarayıcınızda çalışır; demolardaki her sayı gerçek modelden gelir.`,
      en: R`The example is real: for this chapter we trained two YOLO26 models on SpaceNet satellite images of about 0.3 m resolution (Las Vegas, Paris, Shanghai, Khartoum). One finds buildings and sports fields one by one; the other paints every pixel as building, road, green, water or parking. Both run on this page, in your browser; every number in the demos comes from the real model.`,
    },
    {
      tr: R`Bölüm iki oturuma bölünebilir. 1–5. kısımlar ağın bir görüntüden kutuları ve maskeleri nasıl ürettiğini, 6–8. kısımlar nasıl eğitildiğini, ne kadar iyi olduğunun nasıl ölçüldüğünü ve bir mühendisin sonucu nasıl okuması gerektiğini anlatır. Bölüm 3'teki [[convolution|evrişim]], [[stride|stride]] ve [[feature-map|öznitelik haritası]] burada temel kavramlardır. <b>Sekme haritası:</b> <i>Teori</i> ve <i>Tespit</i> (canlı tarayıcı modeli) temel akıştır; <i>Eğitim</i> GPU eğitimimizin eğrilerini, <i>Çıktılar</i> ise Ultralytics'in klasöründeki dosyaları ve karışıklık matrisini adım adım okumayı öğretir.`,
      en: R`The chapter can be split into two sessions. Sections 1–5 show how the network turns an image into boxes and masks; sections 6–8 how it is trained, how good it is and how an engineer should read the result. The [[convolution|convolution]], [[stride|stride]] and [[feature-map|feature map]] of chapter 3 are the basics here. <b>Tab map:</b> <i>Theory</i> and <i>Detection</i> (the live browser model) are the core path; <i>Training</i> records our GPU run's curves, while <i>Outputs</i> teaches how to read every file Ultralytics writes — including the confusion matrix — step by step.`,
    },
  ],
  compare: {
    title: { tr: "CNN bölümünden YOLO'ya", en: "From the CNN chapter to YOLO" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "SimpleCNN (Bölüm 3)", en: "SimpleCNN (chapter 3)" },
      { tr: "YOLO26n-seg (bu bölüm)", en: "YOLO26n-seg (this chapter)" },
    ],
    rows: [
      [
        { tr: "Girdi", en: "Input" },
        { tr: "28 × 28 gri rakam", en: "28 × 28 grey digit" },
        { tr: "640 × 640 renkli uydu karesi", en: "640 × 640 colour satellite tile" },
      ],
      [
        { tr: "Çıktı", en: "Output" },
        { tr: "10 olasılık", en: "10 probabilities" },
        { tr: "8400 aday: kutu, sınıf skoru, maske", en: "8400 candidates: box, class score, mask" },
      ],
      [
        { tr: "Parametre", en: "Parameters" },
        { tr: "582.218", en: "582,218" },
        { tr: "yaklaşık 3 milyon", en: "about 3 million" },
      ],
      [
        { tr: "Eğitim", en: "Training" },
        { tr: "tarayıcıda, dakikalar", en: "in the browser, minutes" },
        { tr: "ekran kartında, 81 dakika", en: "on a graphics card, 81 minutes" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  tasks: {
    h: { tr: "Ne ve nerede? Dört görev", en: "What and where? Four tasks" },
    p: [
      {
        tr: R`Aynı kareye kademeli olarak daha zor sorular sorulabilir. <b>Sınıflandırma</b> "karede bina var mı?" diye sorar ve tek cevap verir; CNN bölümündeki ağ bunu yapıyordu. Bunun hemen üst basamağı <b>tek-nesne lokalizasyonu</b>dur: CNN çıktısına tek bir kutunun 4 koordinatı \((c_x, c_y, w, h)\) eklenir; ancak bir uydu karesinde kaç bina olacağı önceden belli olmadığından çıktı boyutu sabit kalamaz. [[object-detection|<b>Nesne tespiti</b>]] bu sınırı aşıp karedeki her nesneyi bir [[bounding-box|kutu]] ve bir sınıfla bulur. [[semantic-segmentation|<b>Anlamsal segmentasyon</b>]] her pikseli bir sınıfa atar; [[instance-segmentation|<b>örnek segmentasyonu</b>]] ise her nesneye kendi maskesini verir, böylece bitişik iki bina ayrı sayılır.`,
        en: R`The same tile can be asked progressively harder questions. <b>Classification</b> asks "is there a building in the tile?" and gives one answer; the network of the CNN chapter did this. One step up is <b>single-object localization</b>: adding 4 box numbers \((c_x, c_y, w, h)\) to a CNN's output — yet an aerial tile holds a variable number of buildings, so a fixed-size head cannot list them all. [[object-detection|<b>Object detection</b>]] overcomes that limit, finding every object with a [[bounding-box|box]] and a class. [[semantic-segmentation|<b>Semantic segmentation</b>]] gives every pixel a class; [[instance-segmentation|<b>instance segmentation</b>]] gives every object its own mask, so two buildings that touch are counted apart.`,
      },
      {
        tr: R`İnşaat mühendisliğinde karşılıkları: kentsel yapı envanteri (kaç bina, ne büyüklükte), yeni ya da ruhsatsız yapıların tespiti, afet sonrası hasar taraması, yapılaşma yoğunluğu ve yeşil alan oranı. Sayılabilen nesneler (bina, saha) için örnek segmentasyonu, sayılamayan yüzeyler (yol, su, yeşil alan) için anlamsal segmentasyon uygundur; bu yüzden bu bölümde iki model var.`,
        en: R`In civil engineering they stand for: an urban building inventory (how many buildings, how large), finding new or unpermitted buildings, damage surveys after a disaster, building density and the share of green space. Instance segmentation suits objects you can count (buildings, fields), semantic segmentation surfaces you cannot (roads, water, grass); that is why this chapter has two models.`,
      },
      {
        tr: R`YOLO'yu 2015'te Joseph Redmon ve arkadaşları tanıttı (makalesi 2016'da CVPR'da yayımlandı). Fikri: görüntüyü ağdan bir kez geçirip bütün kutuları birlikte tahmin etmek; önceki yöntemler aday bölgeleri tek tek inceliyordu. Sonraki sürümlerden ikisi bu bölümde karşımıza çıkacak kavramları şekillendirdi: YOLOv8 (Ultralytics, 2023) önceden tanımlı kutu şablonlarını ("çapa" kutularını, 3. kısım) bıraktı; YOLOv10 (Tsinghua Üniversitesi, 2024) çakışan kutuları ayıklayan NMS adımını (4. kısım) gereksiz kılan bir eğitim yöntemi getirdi; YOLO26 (Ultralytics, Ocak 2026) ikisini birleştirir. <b>Deneyin:</b> Sağdaki dört görev düğmesini sırayla açıp aynı Şanghay karesinde her görevin ne kadar bilgi verdiğini karşılaştırın; bitişik binaların örnek segmentasyonunda nasıl ayrı renklendiğine bakın.`,
        en: R`YOLO was introduced in 2015 by Joseph Redmon and colleagues (the paper appeared at CVPR in 2016). The idea: pass the image through the network once and predict all boxes together; earlier methods examined candidate regions one by one. Two later steps shaped the ideas we meet below: YOLOv8 (Ultralytics, 2023) dropped predefined box templates ("anchor" boxes, section 3); YOLOv10 (Tsinghua University, 2024) added a training method that removes the duplicate-pruning NMS step (section 4); YOLO26 (Ultralytics, January 2026) combines both. <b>Try it:</b> toggle the four task buttons on the right on the same Shanghai tile and compare how much information each task returns — notice how adjacent buildings get separate colours only in instance segmentation.`,
      },
    ],
    model: {
      tr: R`Bu bölümün modelleri: YOLO26n-seg (n: nano, en küçük boy) iki sınıfla (bina, spor sahası) ve YOLO26n-sem altı sınıfla (arka plan, bina, yol, yeşil alan, su, otopark). Demodaki etiketler modelin değil, doğru etiketlerdir: binalar SpaceNet'te elle çizildi, öteki sınıflar OpenStreetMap'ten üretildi.`,
      en: R`The models of this chapter: YOLO26n-seg (n: nano, the smallest size) with two classes (building, sports field), and YOLO26n-sem with six (background, building, road, green, water, parking). The labels in the demo are the true labels, not the model's: buildings were drawn by hand in SpaceNet, the other classes made from OpenStreetMap.`,
    },
  },
  iou: {
    h: { tr: "Kutu ve IoU", en: "Boxes and IoU" },
    p: [
      {
        tr: R`Bir [[bounding-box|kutu]] dört sayıdır. İki yazılışı var: köşelerle \((x_1, y_1, x_2, y_2)\) ya da merkez ve boyutla \((c_x, c_y, w, h)\). Biri ötekine kolayca çevrilir. Görüntü koordinatlarında \((0, 0)\) sol üst köşedir ve \(y\) aşağı doğru artar.`,
        en: R`A [[bounding-box|box]] is four numbers. It has two forms: by its corners \((x_1, y_1, x_2, y_2)\), or by its centre and size \((c_x, c_y, w, h)\). One converts easily into the other. In image coordinates \((0, 0)\) is the top-left corner and \(y\) grows downwards.`,
      },
      {
        tr: R`Tahmin edilen bir kutu ne kadar doğru? Ölçüt [[iou|IoU]]'dur (<i>intersection over union</i>, kesişim bölü birleşim): iki kutunun ortak alanı, kapladıkları toplam alana bölünür. Tam örtüşmede 1, hiç örtüşmeyince 0'dır. Sezgisel bir karşılaştırma: aynı boyda iki kare tam yarı yarıya üst üste bindiğinde kesişim 0,5, birleşim 1,5 olduğundan IoU 0,5 değil yalnızca \(0{,}5/1{,}5 = 1/3 \approx 0{,}33\) çıkar — yani 0,50 eşiği göründüğünden daha sıkıdır.`,
        en: R`How right is a predicted box? The measure is [[iou|IoU]] (intersection over union): the area the two boxes share, divided by the area they cover together. It is 1 when they match exactly, 0 when they do not overlap at all. A helpful intuition check: when two equal squares overlap by half their width, the intersection is 0.5 and the union is 1.5, so IoU is not 0.5 but only \(0.5/1.5 = 1/3 \approx 0.33\) — a 0.50 threshold is stricter than it sounds.`,
      },
      {
        tr: R`Neden merkezler arasındaki mesafe değil? Mesafe boyutu görmez: 5 m kayma küçük bir ev için büyük bir hatadır, büyük bir depo için önemsizdir. IoU orana baktığı için nesnenin büyüklüğünden bağımsızdır. Bir tahmin genellikle IoU ≥ 0,5 ise doğru sayılır; 7. kısımdaki ölçümler bu eşiğe dayanır. Kutu hiç örtüşmediğinde IoU 0'a kilitlendiği için eğitimde merkez uzaklığını ve en-boy oranını da katan <b>CIoU</b> kullanılır (Kısım 6 ve <a href="#matematik/ym-iou" data-go="math:ym-iou">Matematik → IoU</a>). Segmentasyonda aynı formül kutular yerine maskelerle hesaplanır: <b>maske IoU</b>. <b>Deneyin:</b> Sağdaki tahmin kutusunu sürükleyip köşesinden boyutlandırın; IoU'nun tam 0,50 sınırını geçtiği an kutunun nasıl göründüğüne ve kutuları ayırdığınızda CIoU'nun nasıl tepki verdiğine dikkat edin.`,
        en: R`Why not the distance between the centres? Distance does not see size: a 5 m shift is a big mistake for a small house and nothing for a large warehouse. IoU looks at a ratio, so it does not depend on the size of the object. A prediction usually counts as correct when IoU ≥ 0.5; the scores of section 7 rest on this threshold. Because plain IoU stays flat at 0 when boxes do not touch, training uses <b>CIoU</b>, which adds centre distance and aspect ratio (section 6 and <a href="#math/ym-iou" data-go="math:ym-iou">Math → IoU</a>). In segmentation the same formula is computed with masks instead of boxes: <b>mask IoU</b>. <b>Try it:</b> drag and resize the predicted box on the right, watch how tightly it must fit to cross IoU = 0.50, and pull the boxes apart to see how CIoU still responds.`,
      },
    ],
    model: {
      tr: R`Tespit sekmesindeki "Referans etiketlerle karşılaştır" seçeneği maske IoU ≥ 0,5 kuralını kullanır: yeşil tespitler bu eşiği geçenlerdir.`,
      en: R`The "Compare with the reference labels" option of the Detection tab uses the rule mask IoU ≥ 0.5: the green detections are the ones that pass it.`,
    },
  },
  grid: {
    h: { tr: "Tek bakışta: üç ölçekte ızgara", en: "One look: a grid at three scales" },
    p: [
      {
        tr: R`YOLO'nun gövdesi Bölüm 3'teki gibi bir [[cnn|CNN]]'dir: görüntü önce oranı bozulmadan 640 × 640 kareye [[letterbox|letterbox]] ile sığdırılır; [[stride|stride]] 2 olan [[convolution|evrişim]] katmanları görüntüyü küçültürken kanal sayısını artırır. 8, 16 ve 32 kat küçültülmüş üç [[feature-map|öznitelik haritası]] alınır: 80 × 80, 40 × 40 ve 20 × 20. Derin ve kaba harita geniş bağlamla <b>"ne?"</b> sorusunu (ör. "bu bir spor sahası"), sığ ve ince harita ise keskin kenarlarla <b>"nerede?"</b> sorusunu daha iyi yanıtlar. <b>Boyun (Neck / FPN)</b> bu iki bilgiyi yukarıdan aşağıya ve aşağıdan yukarıya birleştirerek her ölçeğe hem keskin sınır hem zengin anlam verir; <b>baş (Head)</b> da her hücre için tahmini üretir.`,
        en: R`The backbone of YOLO is a [[cnn|CNN]] as in chapter 3: the image is first fitted into a 640 × 640 square by [[letterbox|letterboxing]] without distortion; [[convolution|convolution]] layers with [[stride|stride]] 2 shrink the image while adding channels. It takes three [[feature-map|feature maps]], 8, 16 and 32 times smaller: 80 × 80, 40 × 40 and 20 × 20. Deep coarse maps answer <b>"what?"</b> well (broad context: "a sports field"), whereas shallow fine maps answer <b>"where?"</b> well (crisp roof edges). The <b>neck (FPN/PAN)</b> fuses both top-down and bottom-up so every scale carries both sharp edges and strong semantics; the <b>head</b> then predicts for every cell.`,
      },
      {
        tr: R`Her hücre bir aday demektir — bina hücreden çok daha büyük olsa bile, binanın içine düşen o hücre kendi merkezinden binanın sol, üst, sağ ve alt duvarına kadar olan uzaklıkları söyler. Böylece her aday 38 sayı verir: dört kenara uzaklık (4 sayı; YOLO26'da önceden tanımlı çapa kutusu yoktur), iki sınıfın skoru (bina, spor sahası) ve maskesi için 32 katsayı (5. kısım).`,
        en: R`Every cell is one candidate — even when a building is much wider than one cell, a cell inside its roof simply reports the distances from its centre to the left, top, right and bottom walls of that building. Thus every candidate outputs 38 numbers: those four edge distances (YOLO26 needs no predefined anchor boxes), the scores of the two classes (building, sports field) and 32 mask coefficients (section 5).`,
      },
      {
        tr: R`Neden üç ölçek? İnce ızgaranın bir hücresi 8 model pikselidir (bu karelerde 1,6–2,4 m) ve küçük bir evi yakalar; kaba ızgaranın hücresi 32 pikseldir (6,5–10 m) ve daha geniş bir [[receptive-field|algı alanıyla]] bir futbol sahasını bütün olarak görür. Yeni YOLO'lar gövdeye küçük dikkat blokları da ekler; dikkat mekanizması Bölüm 7'nin konusu. <b>Deneyin:</b> Sağda 80×80, 40×40 ve 20×20 ölçekleri arasında geçip sarı hücrelere tıklayın; spor sahalarının ince 80×80 ızgarada hiç çıkmayıp yalnızca kaba ızgaralarda yakalandığına dikkat edin.`,
        en: R`Why three scales? A cell of the fine grid is 8 model pixels (1.6–2.4 m on these tiles) and catches a small house; a cell of the coarse grid is 32 pixels (6.5–10 m) and, with a wider [[receptive-field|receptive field]], sees a football field as a whole. Newer YOLOs also add small attention blocks to the backbone; attention is the subject of chapter 7. <b>Try it:</b> switch between the 80×80, 40×40 and 20×20 grids on the right and click glowing yellow cells — notice that sports fields never fire on the fine 80×80 grid and appear only on the coarser scales.`,
      },
    ],
    model: {
      tr: R`YOLO26n-seg'in yaklaşık 3 milyon parametresi var, SimpleCNN'in (582.218) beş katı kadar. 640 × 640 bir kare için bir geçiş bu tarayıcıda yarım saniye civarı sürer.`,
      en: R`YOLO26n-seg has about 3 million parameters, some five times SimpleCNN's 582,218. One pass over a 640 × 640 tile takes about half a second in this browser.`,
    },
  },
  nms: {
    h: { tr: "Çok fazla aday: güven eşiği ve NMS", en: "Too many candidates: the confidence threshold and NMS" },
    p: [
      {
        tr: R`8400 adayın çoğu boş zemine bakar ve skorları sıfıra yakındır. [[confidence-score|Güven eşiği]] (genellikle 0,25) bunları atar. Kalanlar arasında ise aynı binanın çatısı birkaç komşu ızgara hücresini kapladığı için o komşu hücrelerin her biri bağımsız olarak aynı binaya biraz farklı bir kutu önerir — bu yüzden tek bina için üst üste yığılmış kopya kutular doğar.`,
        en: R`Most of the 8400 candidates look at empty ground and score close to zero. The [[confidence-score|confidence threshold]] (usually 0.25) drops them. Because a single roof spans several neighbouring grid cells, each of those cells independently predicts a slightly different box for the same building — leaving clusters of overlapping duplicates.`,
      },
      {
        tr: R`[[nms|NMS]] (<i>non-maximum suppression</i>) bu kopyaları ayıklar. Her adımda bekleyen kutuların en yüksek skorlusunu tutar; onunla aynı sınıfta olan ve kutu IoU değeri eşiği aşan adayları eler. Örneğin eşik 0,70 iken IoU değeri 0,80 olan ikinci bina kutusu elenir, 0,70 olan ise sırada kalır. Başka sınıftaki kutular bu karşılaştırmadan etkilenmez. <b>Deneyin:</b> Sağda <b>İleri</b> düğmesine bir kez basıp ilk seçilen kutunun kaç kopyayı tek seferde sildiğini izleyin, sonra NMS IoU eşiğini 0,30'a indirip bitişik binaların nasıl kaybolmaya başladığına bakın.`,
        en: R`[[nms|NMS]] (non-maximum suppression) prunes those duplicates. Each step keeps the highest-scoring box still waiting, and removes other boxes of the same class whose box IoU with it exceeds the threshold. With a threshold of 0.70, a second building box at IoU 0.80 drops out while one at 0.70 stays in the queue. Other classes are unaffected. <b>Try it:</b> press <b>Next</b> once on the right to see how many duplicates the first winner wipes out at once, then lower the NMS IoU threshold to 0.30 and watch neighbouring buildings begin to vanish.`,
      },
      {
        tr: R`NMS'in bedeli var: ayrı bir adımdır, aday sayısıyla yavaşlar ve bitişik iki gerçek nesneyi tek nesneye indirebilir. YOLOv10 ve YOLO26 eğitimde ikinci bir "bire bir" baş kullanır; bu baş her nesne için tek aday seçmeyi öğrenir ve NMS gerekmez. Bizim modelde ölçtük: NMS'siz baş maske mAP50'de 0,486, NMS'li çıktı 0,492 verdi; fark çok küçük (mAP 7. kısımda). Bu sayfada NMS'li çıktı çalışıyor.`,
        en: R`NMS has a price: it is a separate step, it slows down with the number of candidates, and it can merge two real objects that touch into one. YOLOv10 and YOLO26 train a second, "one-to-one" head that learns to pick a single candidate per object, so NMS is not needed. We measured it on our model: the head without NMS gave a mask mAP50 of 0.486, the output with NMS 0.492, a very small gap (mAP is section 7). This page runs the output with NMS.`,
      },
    ],
    model: {
      tr: R`Şanghay karesinde: skoru 0,25'i geçen 103 adaydan NMS sonunda 16 nesne kalır (12 bina, 4 spor sahası). Python'daki ONNX Runtime da aynı sayıları verir.`,
      en: R`On the Shanghai tile: of the 103 candidates scoring above 0.25, 16 objects are left after NMS (12 buildings, 4 sports fields). ONNX Runtime in Python gives the same numbers.`,
    },
  },
  masks: {
    h: { tr: "Maskeler: prototipler ve katsayılar", en: "Masks: prototypes and coefficients" },
    p: [
      {
        tr: R`Her nesne için 640 × 640'lık ayrı bir maske tahmin etmek pahalı olurdu. YOLO bunun yerine YOLACT'ın (Bolya ve arkadaşları, 2019) fikrini kullanır: ağ her görüntü için 32 tane 160 × 160'lık [[mask-prototype|prototip]] harita üretir; her aday da bu prototipler için 32 katsayı verir (3. kısımdaki 38 sayının 32'si).`,
        en: R`Predicting a separate 640 × 640 mask for every object would be expensive. Instead YOLO uses the idea of YOLACT (Bolya and colleagues, 2019): for every image the network makes 32 [[mask-prototype|prototype]] maps of 160 × 160; every candidate gives 32 coefficients for them (32 of the 38 numbers of section 3).`,
      },
      {
        tr: R`Bir nesnenin maskesi, 32 yarı saydam <b>şablonun karışım tarifi</b> gibidir: her prototip haritası kendi katsayısıyla çarpılıp üst üste toplanır (pozitif katsayı o bölgeyi öne çıkarır, negatif katsayı bastırır). [[sigmoid|Sigmoid]]'den sonra 0,5'i geçen ve kutunun içinde kalan pikseller maskeyi oluşturur. Prototipler bütün nesneler için ortaktır; katsayılar her binaya özel tariftir. <b>Deneyin:</b> Sağda bir binaya tıklayın (en güçlü katsayılı prototip otomatik seçilir) ve kaydırıcıyı ters işarete çekip maskenin nasıl eriyip yer değiştirdiğini görün.`,
        en: R`Think of an object's mask as a <b>mixing recipe over 32 translucent stencils</b>: each prototype map is multiplied by its coefficient and summed (positive coefficients brighten a region, negative ones suppress it). The pixels inside the box that pass 0.5 after the [[sigmoid|sigmoid]] form the mask. The prototypes are shared by every object; the coefficients are each building's custom recipe. <b>Try it:</b> click a building on the right (its strongest prototype is selected automatically) and drag the slider to the opposite sign to watch the mask dissolve or invert.`,
      },
      {
        tr: R`160 = 640 / 4: bir prototip pikseli 4 model pikseline, bu karelerde 0,8–1,2 m'ye karşılık gelir (bir pikselin doğu-batı boyu şehre göre değişir). Maske büyütülürken bu ayrıntı sınırı kalır; 8. kısımda alana etkisini göreceğiz. Arazi örtüsü modeli (anlamsal segmentasyon) prototip yerine bir <b>yukarı örnekleme (upsampling) kod çözücüsü</b> kullanır: gövde ve boyundaki kaba öznitelik haritalarını katman katman yeniden görüntü çözünürlüğüne büyütüp her piksel için 6 sınıfın skorunu doğrudan üretir ve en yükseğini seçer; nesneleri birbirinden ayırmaz.`,
        en: R`160 = 640 / 4: one prototype pixel is 4 model pixels, 0.8–1.2 m on these tiles (the east-west size of a pixel depends on the city). That limit to the detail stays when the mask is enlarged; section 8 shows what it does to the area. The land-cover model (semantic segmentation) uses an <b>upsampling decoder</b> instead of prototypes: it progressively upsamples the backbone/neck feature maps back to full resolution, directly outputs six class scores per pixel and picks the highest — without separating individual objects.`,
      },
    ],
    model: {
      tr: R`Prototipler 32 × 160 × 160 sayıdır ve bir görüntü için bir kez hesaplanır; bir nesnenin maskesi için yalnızca 32 katsayısı gerekir. Tespit sekmesinde bir eşiği değiştirince ağın yeniden çalışmaması bundandır.`,
      en: R`The prototypes are 32 × 160 × 160 numbers, computed once per image; an object's mask needs only its 32 coefficients. That is why the network does not run again when you move a threshold in the Detection tab.`,
    },
  },
  train: {
    h: { tr: "Nasıl eğitilir?", en: "How is it trained?" },
    p: [
      {
        tr: R`Eğitim verisi, her karede doğru nesnelerin çokgenleridir. İlk soru, 8400 adaydan hangisinin hangi binadan sorumlu olacağıdır: [[label-assignment|etiket ataması]]. YOLO26 bir adayın hem sınıf skoruna hem de kutusunun gerçek kutuyla IoU'suna bakar (\(\text{skor} \times \text{IoU}^6\)): 6. kuvvet iyi hizalanmış kutuları özgüvenli ama kayık kutulara göre çarpıcı biçimde öne çıkarır — örneğin skoru 0,90 ama IoU'su 0,50 olan Aday A yalnızca \(0{,}90 \times 0{,}50^6 \approx 0{,}014\) alırken, skoru 0,60 ama IoU'su 0,85 olan Aday B \(0{,}60 \times 0{,}85^6 \approx 0{,}226\) (16 kat yüksek puan!) alır. Her nesneye en uygun adaylar atanır: bire-çok başta en fazla 10, bire bir başta tek aday; eğitim ilerledikçe ağırlık bire bir başa kayar.`,
        en: R`The training data are the outlines of the true objects in every tile. The first question is which of the 8400 candidates is responsible for which building: [[label-assignment|label assignment]]. YOLO26 scores each candidate by \(\text{score} \times \text{IoU}^6\): the 6th power dramatically favours well-aligned boxes over confident-but-shifted ones — e.g. Candidate A (score 0.90, IoU 0.50) gets \(0.90 \times 0.50^6 \approx 0.014\), whereas Candidate B (score 0.60, IoU 0.85) gets \(0.60 \times 0.85^6 \approx 0.226\) (16× higher!). Each object receives its top candidates: up to 10 in the one-to-many head and 1 in the one-to-one head, with weight shifting toward the one-to-one head during training.`,
      },
      {
        tr: R`Atanan adaylar için üç [[loss|kayıp]] hesaplanır: <b>kutu</b> (IoU'ya ek olarak merkez uzaklığını ve en-boy oranını cezalandıran CIoU ile dört uzaklık üzerinde L1), <b>sınıf</b> (her sınıf için ayrı bir evet/hayır: [[cross-entropy|ikili çapraz entropi]]; softmax değil, çünkü bir aday hiçbir sınıfa ait olmayabilir) ve <b>maske</b> (her piksel için ikili çapraz entropi). Toplam kayıp bunların ağırlıklı toplamıdır; [[optimizer|optimizasyon]] Bölüm 3'teki gibi ilerler. Ultralytics bizim eğitimde ağırlık küçültmeli Adam sürümü olan [[adam|AdamW]]'yi seçti.`,
        en: R`For the assigned candidates three [[loss|losses]] are computed: <b>box</b> (CIoU — which extends IoU with centre distance and aspect ratio — plus L1 on the four distances), <b>class</b> (a separate yes/no for every class: [[cross-entropy|binary cross-entropy]]; not softmax, because a candidate may belong to no class at all) and <b>mask</b> (binary cross-entropy for every pixel). The total is their weighted sum; [[optimizer|optimization]] works as in chapter 3. In our training Ultralytics chose [[adam|AdamW]] (Adam with decoupled weight decay).`,
      },
      {
        tr: R`Modeller COCO'da (günlük fotoğraflardan 80 sınıf) eğitilmiş ağırlıklarla başladı. COCO'da "bina" yoktur, ama kenar, köşe ve doku bilgisi her görüntüde işe yarar: [[transfer-learning|aktarım öğrenmesi]]. Ölçtük: 100 epoch sonunda sıfırdan başlayan model maske mAP50 0,32, önceden eğitilmiş model 0,49 verdi. [[data-augmentation|Veri artırma]]: kuş bakışında "yukarı" yoktur; kareler rastgele döndürüldü (±90°), yatay ve dikey çevrildi, dördü bir mozaikte birleştirildi. Eğitim ve doğrulama ayrımı Bölüm 2'deki gibidir: 528 karede eğitildi, 131 karede ölçüldü. <b>Deneyin:</b> Sağdaki Epoch düğmelerinden <b>10</b>'u seçip <i>Önceden eğitilmiş</i> ile <i>Sıfırdan</i> arasında geçiş yapın: biri binaları çoktan seçerken diğeri hâlâ neredeyse kördür.`,
        en: R`The models started from weights trained on COCO (80 classes of everyday photos). COCO has no "building", but edges, corners and textures help in every image: [[transfer-learning|transfer learning]]. We measured it: after 100 epochs the model that started from scratch gave a mask mAP50 of 0.32, the pretrained one 0.49. [[data-augmentation|Data augmentation]]: a view from above has no "up"; tiles were rotated at random (±90°), flipped both ways and joined four at a time in a mosaic. The split into training and validation is as in chapter 2: trained on 528 tiles, measured on 131. <b>Try it:</b> pick <b>10</b> in the Epoch buttons on the right and toggle between <i>Pretrained</i> and <i>From scratch</i>: one already outlines buildings while the other is still nearly blind.`,
      },
    ],
    model: {
      tr: R`100 epoch, batch 4: RTX 2060 ekran kartında 81 dakika. Eğitim sekmesinde bütün eğriler ve bu karenin her kaydedilen epoch'taki tahmini var.`,
      en: R`100 epochs, batch 4: 81 minutes on an RTX 2060 graphics card. The Training tab has all the curves and this tile's prediction at every saved epoch.`,
    },
  },
  metrics: {
    h: { tr: "Ne kadar iyi? Kesinlik, duyarlılık, mAP", en: "How good? Precision, recall, mAP" },
    p: [
      {
        tr: R`Tespit sekmesinde güven eşiği adayların hangilerinin kalacağını, NMS kutu IoU eşiği hangi çakışan kutuların bastırılacağını belirler. Ölçümde üçüncü bir eşik kullanılır: tahminleri skora göre sıralayın, her maskeyi aynı sınıftan henüz kullanılmamış referanslar arasında IoU en az 0,5 olan en iyi eşine bağlayın. Aynı binaya çizilen iki maske birden doğru sayılmaz. Eşleşen ([[true-positive|TP]]), fazladan ([[false-positive|FP]]) ve kaçan ([[false-negative|FN]]) sayılarından [[precision|kesinliği]] TP/(TP+FP), [[recall|duyarlılığı]] TP/(TP+FN) olarak hesaplayın. <i>(Bu kavramlarla ilk kez karşılaşıyorsanız <a href="#ciktilar/yr-cm-intro" data-go="outputs:yr-cm-intro">Çıktılar 6</a> ve <a href="#ciktilar/yr-ap" data-go="outputs:yr-ap">8</a> bunları küçük örneklerle sıfırdan kurar.)</i>`,
        en: R`In Detection, the confidence threshold filters candidates and the NMS box IoU threshold suppresses overlapping boxes. Evaluation uses a third threshold: sort predictions by score and match each mask to the best unused reference of the same class at IoU of at least 0.5. Two masks on one building cannot both count as correct. From matched ([[true-positive|TP]]), extra ([[false-positive|FP]]), and missed ([[false-negative|FN]]) counts, compute [[precision|precision]] as TP/(TP+FP) and [[recall|recall]] as TP/(TP+FN). <i>(If these terms are new, <a href="#ciktilar/yr-cm-intro" data-go="outputs:yr-cm-intro">Outputs 6</a> and <a href="#ciktilar/yr-ap" data-go="outputs:yr-ap">8</a> build them from scratch on tiny examples.)</i>`,
      },
      {
        tr: R`Eşiği düşürüp sıralı listeye tahmin ekledikçe duyarlılık artabilir veya aynı kalabilir. Kesinlik ise iki yönde de değişebilir. Örneğin 0,90 skorlu bir FP'nin ardından 0,70 skorlu bir TP'yi de kabul edersek kesinlik 0/1'den 1/2'ye çıkar. Bütün eşiklerdeki (R, P) noktaları PR eğrisini oluşturur; [[average-precision|AP]] bu eğrinin (küçük zikzakları sağdaki en yüksek değerle düzleyen <b>kesinlik zarfının</b>) altındaki alandır. mAP sınıf AP'lerinin ortalaması, mAP50-95 ise ayrıca 0,50–0,95 arasındaki on IoU eşiğinin ortalamasıdır.`,
        en: R`As a lower confidence threshold adds predictions to the ranked list, recall can rise or stay the same. Precision can move in either direction. For example, admitting a true positive scored 0.70 after a false positive scored 0.90 raises precision from 0/1 to 1/2. The (R, P) points trace the PR curve, and [[average-precision|AP]] is the area under its <b>precision envelope</b> (the non-increasing curve that irons out small zigzags by taking the highest precision to the right). mAP averages AP across classes; mAP50–95 also averages over ten IoU thresholds from 0.50 to 0.95.`,
      },
      {
        tr: R`Bizim modelin doğrulamadaki sayıları: bina maske AP50 0,68, spor sahası 0,31, ortalaması (mAP50) 0,49; mAP50-95 ise 0,25. Yani bir binayı bulmak, sınırını tam tutturmaktan kolaydır. Spor sahası zayıftır: eğitimde yalnızca 533 saha vardı ve etiketleri OpenStreetMap'ten geliyor; bazı sahalar haritada hiç yok, bazılarında pistin içi ile tamamı karışmış. <b>Deneyin:</b> Sağdaki güven eşiği kaydırıcısını 0,10'dan 0,70'e sürükleyin; kırmızı yanlış alarmlarla (FP) turuncu kaçan binalar (FN) arasındaki takası ve noktanın PR eğrisi üzerinde nasıl yürüdüğünü izleyin.`,
        en: R`Our model's scores on the validation set: building mask AP50 0.68, sports field 0.31, their mean (mAP50) 0.49; mAP50-95 is 0.25. So finding a building is easier than fitting its outline exactly. Sports fields are weak: there were only 533 of them in training and their labels come from OpenStreetMap; some fields are missing from the map, and for some the inner pitch and the whole track are mixed up. <b>Try it:</b> drag the confidence slider on the right from 0.10 to 0.70 to see the trade-off between red false alarms (FP) and orange missed buildings (FN) as the dot walks along the PR curve.`,
      },
    ],
    model: {
      tr: R`Demo, 51 binalı tek bir Paris karesindeki maskeleri güven sırasıyla eşleştirir ve kesinlik zarfını 101 duyarlılık düzeyinde ortalar. Eğitim raporu aynı hesabı Ultralytics doğrulayıcısıyla 131 karenin hepsinde yapar; tek karenin AP'si bütün doğrulama setininkinden farklıdır. Kutu ve maske metrikleri ayrı sütunlardadır.`,
      en: R`The demo matches masks in confidence order on a single Paris tile with 51 buildings and averages the precision envelope at 101 recall levels. The training report makes the same computation with the Ultralytics validator on all 131 tiles; one tile's AP differs from that of the whole validation set. Box and mask scores have separate columns.`,
    },
  },
  read: {
    h: { tr: "Mühendis sonucu nasıl okur?", en: "How does an engineer read the result?" },
    p: [
      {
        tr: R`Maskeden alan: piksel sayısı × bir pikselin zemindeki alanı ([[gsd|yer örnekleme aralığı, GSD]]). SpaceNet kareleri eşit enlem-boylam derecesiyle kesildiği ve boylamlar kutuplara doğru daraldığı için pikseller tam kare değildir: Paris'te yaklaşık 0,20 m × 0,30 m, Las Vegas'ta 0,24 m × 0,30 m'dir. Tespit sekmesi çatı maskelerinin birleşiminin görüntüye oranını gösterir. Kendi görüntünüzde ölçek ve çekim geometrisi bilinmediği için yalnız kaplama yüzdesi gösterilir.`,
        en: R`Mask area is pixel count × the ground area of one pixel (the [[gsd|ground sampling distance, GSD]]). Because SpaceNet tiles are sampled in equal latitude/longitude degrees and meridians converge toward the poles, pixels are not square: about 0.20 m × 0.30 m in Paris and 0.24 m × 0.30 m in Las Vegas. Detection reports the fraction of the image covered by the union of roof masks. For your own image, the scale and camera geometry are unknown, so the page reports image coverage as a percentage.`,
      },
      {
        tr: R`Bu oran, imar planında bir binanın zemine oturduğu taban alanının parsel alanına oranı olan <b>TAKS</b>'a (Taban Alanı Katsayısı) benzer ama aynı değildir: kare bir parsel değildir, yolları ve parkları da içerir; uydu tabanı değil çatıyı görür (saçak taşmaları, eğik çekimde cephe). Hata kaynakları: maske çözünürlüğü (bir prototip pikseli 0,8–1,2 m), gölgeler, siyah çatılar, bitişik nizam yapılar (Hartum'da bitişik evler tek blok görünür). 0,3 m/piksel çözünürlükte bir prototip pikseli 1,22 m'dir; 10 m × 10 m bir binada sınırın her yandan bu kadar kayması alanı %43 küçültür ya da %55 büyütür:`,
        en: R`This ratio resembles Turkey's zoning metric <b>TAKS</b> (ground-coverage ratio: a building's footprint divided by its parcel area), but is not the same: a tile is not a parcel — it includes roads and parks too — and the satellite sees the roof rather than the footprint (eaves, and on an oblique shot the facade). Sources of error: mask resolution (one prototype pixel is 0.8–1.2 m), shadows, black roofs, attached buildings (in Khartoum houses that touch look like one block). At 0.3 m per pixel one prototype pixel is 1.22 m; on a 10 m × 10 m building, moving the outline that much on every side shrinks the area by 43% or grows it by 55%:`,
      },
      {
        tr: R`Doğrulama kareleri eğitimdeki dört şehirden ayrıldı. Yeni bir şehirde çatıların, çözünürlüğün ve çekim açısının değişmesi performansı düşürebilir — buna [[domain-shift|<b>alan değişimi</b> (domain shift)]] denir ve [[generalization|genellemenin]] gerçek sınamasıdır. İstanbul'da performansı ölçmek için önce etiketli ve eğitimden ayrı bir yerel test kümesi hazırlayın; ince ayar gerekiyorsa, bunun için kullanılacak bölgelerle test bölgelerini ayırın. <b>Deneyin:</b> Sağda küçük bir evle büyük bir yapıyı seçip sınırı ±1 prototip pikseli kaydırın; aynı fiziksel hatanın yüzde olarak küçük yapıda ne kadar büyüdüğünü görün. Görüntülerin lisansı da önemlidir: SpaceNet CC BY-SA 4.0, OpenStreetMap ODbL ile paylaşılır.`,
        en: R`The validation tiles were held out from the same four cities used in training. In a new city, changes in roofs, resolution or viewing angle can lower performance — this is [[domain-shift|<b>domain shift</b>]], the real test of [[generalization|generalization]]. To measure performance in Istanbul, first prepare a labelled local test set held out from training; if you fine-tune, keep fine-tuning and test regions separate. <b>Try it:</b> pick a small house and then a large structure on the right and shift the boundary by ±1 prototype pixel — see how much bigger the percentage error is on the small footprint. Imagery licences matter too: SpaceNet is shared under CC BY-SA 4.0 and OpenStreetMap under ODbL.`,
      },
    ],
    model: {
      tr: R`Demo bir binanın maske sınırını prototip pikseli adımlarıyla kaydırır (bu Paris karesinde doğu-batı 0,8 m, kuzey-güney 1,2 m): küçük evlerin alanı büyük depolarınkinden çok daha belirsizdir.`,
      en: R`The demo moves a building's mask outline in steps of one prototype pixel (on this Paris tile 0.8 m east-west, 1.2 m north-south): the area of small houses is much less certain than that of large warehouses.`,
    },
  },
};

const BRIDGE: Text = {
  tr: R`<b>İkinci oturum.</b> Ağın bir görüntüden ne ürettiğini gördük: 8400 aday, eşik ve NMS, prototiplerden maskeler. Şimdi bunu nasıl öğrendiğine, ne kadar iyi olduğunun nasıl ölçüldüğüne ve sonucun nasıl okunacağına bakıyoruz.`,
  en: R`<b>Second session.</b> We have seen what the network makes of an image: 8400 candidates, a threshold and NMS, masks from prototypes. Now we look at how it learns this, how we measure how good it is and how to read the result.`,
};

const RECAP = {
  h: { tr: "Özet ve kendinizi sınayın", en: "Summary and self-test" },
  p: {
    tr: R`<b>Özet:</b> YOLO bir görüntüye bir kez bakar: CNN gövdesi üç ölçekte bir ızgara çıkarır ve her hücre bir aday olur (640 piksellik girişte 8400). Her aday bir kutu, sınıf skorları ve 32 maske katsayısı verir. [[confidence-score|Güven eşiği]] boş adayları, [[nms|NMS]] aynı nesnenin kopyalarını atar; maskeler 32 ortak [[mask-prototype|prototipin]] doğrusal birleşimidir. Eğitimde her nesneye uygun adaylar atanır ve kutu, sınıf ve maske kayıpları birlikte küçültülür; önceden eğitilmiş ağırlıklar büyük fark yapar. Sonuç [[iou|IoU]], [[precision|kesinlik]], [[recall|duyarlılık]] ve mAP ile ölçülür; alan gibi mühendislik sonuçları maskenin çözünürlüğü kadar güvenilirdir.`,
    en: R`<b>Summary:</b> YOLO looks at an image once: a CNN backbone produces a grid at three scales and every cell is a candidate (8400 for a 640-pixel input). Every candidate gives a box, class scores and 32 mask coefficients. The [[confidence-score|confidence threshold]] drops empty candidates, [[nms|NMS]] the copies of the same object; masks are linear combinations of 32 shared [[mask-prototype|prototypes]]. In training every object gets suitable candidates, and the box, class and mask losses are lowered together; pretrained weights make a large difference. The result is measured with [[iou|IoU]], [[precision|precision]], [[recall|recall]] and mAP; engineering results such as areas are only as reliable as the mask's resolution.`,
  },
  q: {
    tr: R`<b>Kendinizi sınayın:</b> (1) 640 yerine 512 piksellik bir giriş kaç aday üretir? (2) 3 sınıflı bir modelde her aday kaç sayı verir? (3) Güven eşiği 0,25'ten 0,05'e inerse kesinlik ve duyarlılık nasıl değişir? (4) Maske 1,2 m'lik adımlarla çözümleniyorsa, küçük evlerin mi büyük depoların mı alanı daha güvenilirdir, neden? Önce kendiniz cevaplayın, sonra aşağıdan kontrol edin.`,
    en: R`<b>Test yourself:</b> (1) How many candidates does a 512-pixel input give instead of 640? (2) In a model with 3 classes, how many numbers does each candidate give? (3) If the confidence threshold drops from 0.25 to 0.05, how do precision and recall change? (4) If the mask resolves in steps of 1.2 m, is the area of small houses or of large warehouses more reliable, and why? Answer first, then check below.`,
  },
  a: {
    tr: R`(1) \(64^2 + 32^2 + 16^2 = 4096 + 1024 + 256 = 5376\) (512'nin 8, 16 ve 32'ye bölümü). Yalnızca en ince ızgarayı sayıp 4096 demek tipik bir hatadır. (2) \(4 + 3 + 32 = 39\). Kutunun dört uzaklığına her sınıfın skoru ve 32 maske katsayısı eklenir. (3) Sabit sıralama ve eşleştirmede duyarlılık artar veya aynı kalır. Kesinlik iki yönde de değişebilir. İlk kabul edilen tahmin yanlışsa ve ikinci doğruysa kesinlik 0/1'den 1/2'ye çıkar. (4) Büyük depoların. Sınırdaki hata çevreyle büyür, alan ise kenarın karesiyle büyür. 10 m'lik bir evde dört kenarı 1,2 m kaydırmanın göreli etkisi, 100 m'lik bir depodakinden daha büyüktür.`,
    en: R`(1) \(64^2 + 32^2 + 16^2 = 4096 + 1024 + 256 = 5376\) (512 divided by 8, 16 and 32). Counting only the finest grid and saying 4096 is a typical mistake. (2) \(4 + 3 + 32 = 39\). The four box distances are followed by a score per class and 32 mask coefficients. (3) With a fixed ranking and matching rule, recall rises or stays the same. Precision can change in either direction. If the first accepted prediction is wrong and the second is right, precision rises from 0/1 to 1/2. (4) The warehouses'. Outline error grows with perimeter, while area grows with the square of the side length. Moving all four sides by 1.2 m has a larger relative effect on a 10 m house than on a 100 m warehouse.`,
  },
  next: {
    tr: R`<b>Sıradaki adım ne?</b> Buraya kadar hep tek bir <i>anlık fotoğrafa</i> baktık — pikseller uzayda komşuydu ama zaman yoktu. Bir deprem kaydında ise bugünkü yer değiştirme, saniyeler önceki sarsıntının bıraktığı hıza ve kalıcı hasara bağlıdır. Bölüm 5'teki [[rnn|RNN]] ve [[lstm|LSTM]], ağlara tam olarak bu <b>hafızayı</b> verir.`,
    en: R`<b>What comes next?</b> Everything so far has been a single <i>still snapshot</i> — pixels had spatial neighbours, but no time. In an earthquake record, a building's drift right now depends on the velocity and permanent damage built up seconds earlier. Chapter 5's [[rnn|RNN]] and [[lstm|LSTM]] give neural networks exactly that <b>memory</b>.`,
  },
};

/** Sections in reading order: id, text, formulas after paragraph n, demo. */
const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["y-tasks", S.tasks, {}, tasksDemo],
  [
    "y-iou",
    S.iou,
    {
      0: R`x_1 = c_x - \tfrac{w}{2},\quad y_1 = c_y - \tfrac{h}{2},\quad x_2 = c_x + \tfrac{w}{2},\quad y_2 = c_y + \tfrac{h}{2}`,
      1: R`\mathrm{IoU}(A, B) = \frac{|A \cap B|}{|A \cup B|} = \frac{|A \cap B|}{|A| + |B| - |A \cap B|}`,
    },
    iouDemo,
  ],
  [
    "y-grid",
    S.grid,
    {
      0: R`80^2 + 40^2 + 20^2 = 6400 + 1600 + 400 = 8400`,
      1: {
        tr: R`\underbrace{4}_{\text{kutu}} + \underbrace{2}_{\text{sınıf}} + \underbrace{32}_{\text{maske}} = 38`,
        en: R`\underbrace{4}_{\text{box}} + \underbrace{2}_{\text{classes}} + \underbrace{32}_{\text{mask}} = 38`,
      },
    },
    gridDemo,
  ],
  ["y-nms", S.nms, {}, nmsDemo],
  [
    "y-masks",
    S.masks,
    {
      0: {
        tr: R`M = \sigma\Big(\sum_{k=1}^{32} c_k\, P_k\Big), \qquad \text{maske} = \{\, M > 0{,}5 \,\} \cap \text{kutu}`,
        en: R`M = \sigma\Big(\sum_{k=1}^{32} c_k\, P_k\Big), \qquad \text{mask} = \{\, M > 0.5 \,\} \cap \text{box}`,
      },
    },
    masksDemo,
  ],
  ["y-train", S.train, {}, epochDemo],
  ["y-metrics", S.metrics, { 0: R`P = \frac{TP}{TP + FP}, \qquad R = \frac{TP}{TP + FN}` }, metricsDemo],
  [
    "y-read",
    S.read,
    {
      1: {
        tr: R`\begin{aligned} \frac{(10 - 2\cdot 1{,}22)^2}{10^2} &\approx 0{,}57 \;(-\%43) \\ \frac{(10 + 2\cdot 1{,}22)^2}{10^2} &\approx 1{,}55 \;(+\%55) \end{aligned}`,
        en: R`\begin{aligned} \frac{(10 - 2\cdot 1.22)^2}{10^2} &\approx 0.57 \;(-43\%) \\ \frac{(10 + 2\cdot 1.22)^2}{10^2} &\approx 1.55 \;(+55\%) \end{aligned}`,
      },
    },
    areaDemo,
  ],
];

/** The Math tab section behind each Theory section ("∑ The math →"). */
const MATH_LINKS: Record<string, string> = {
  "y-iou": "ym-iou",
  "y-grid": "ym-boxes",
  "y-nms": "ym-nms",
  "y-masks": "ym-mask",
  "y-train": "ym-cls",
  "y-metrics": "ym-ap",
  "y-read": "ym-area",
};

let built = false;

function build(): void {
  resetDemos();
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
    { class: "card t-intro pc-intro", id: "y-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );
  const sections = ORDER.map(([id, s, formulas, demo], k) => {
    const paragraphs: (Node | null)[] = [];
    if (id === "y-train") paragraphs.push(html("p", { class: "t-bridge" }, BRIDGE));
    s.p.forEach((p, i) => {
      paragraphs.push(html("p", {}, p));
      if (id === "y-grid" && i === 0) {
        paragraphs.push(
          h(
            "div",
            { class: "rag-theory-flow", role: "group", "aria-label": T({ tr: "YOLO veri akışı", en: "YOLO data flow" }) },
            h(
              "span",
              { class: "rag-flow-step" },
              h("strong", { text: "640×640" }),
              h("small", { text: T({ tr: "Letterbox giriş", en: "Letterbox input" }) }),
            ),
            h("span", { class: "rag-flow-arrow", "aria-hidden": "true", text: "→" }),
            h(
              "span",
              { class: "rag-flow-step" },
              h("strong", { text: T({ tr: "Gövde (CNN)", en: "Backbone (CNN)" }) }),
              h("small", { text: "80², 40², 20²" }),
            ),
            h("span", { class: "rag-flow-arrow", "aria-hidden": "true", text: "→" }),
            h(
              "span",
              { class: "rag-flow-step" },
              h("strong", { text: T({ tr: "Boyun (Neck)", en: "Neck" }) }),
              h("small", { text: T({ tr: "3 ölçeği karıştırır", en: "mixes 3 scales" }) }),
            ),
            h("span", { class: "rag-flow-arrow", "aria-hidden": "true", text: "→" }),
            h(
              "span",
              { class: "rag-flow-step" },
              h("strong", { text: T({ tr: "Baş (Head)", en: "Head" }) }),
              h("small", { text: T({ tr: "8400×38 + 32 prototip", en: "8400×38 + 32 protos" }) }),
            ),
          ),
        );
      }
      const f = formulas[i];
      if (f) paragraphs.push(formula(typeof f === "string" ? f : T(f)));
    });
    paragraphs.push(html("div", { class: "in-model" }, s.model));
    return sectionCard(id, k + 1, s.h, paragraphs, demo(), MATH_LINKS[id] ?? null);
  });
  const recap = h(
    "div",
    { class: "card t-intro", id: "y-recap" },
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
          "data-go": "detect",
          text: T({ tr: "Tespit sekmesinde canlı dene →", en: "Try live in Detection →" }),
        }),
        h("button", {
          class: "btn small",
          type: "button",
          "data-go": "outputs",
          text: T({ tr: "Çıktılar ve karışıklık matrisi →", en: "Outputs & confusion matrix →" }),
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
