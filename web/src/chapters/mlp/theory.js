/*
 * Chapter 2: the multilayer network (MLP). Everything runs in the browser, on net.js.
 *
 * Theory tab: seven sections, each with a live demo (activation functions, the hidden layer on
 * XOR, the loss and gradient descent, backpropagation step by step, how many neurons, overfitting
 * and the validation set, an MLP on images). Playground tab: train a small network on 2-D data and look inside it.
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a
 * glossary term. The panels are rebuilt on every language change; the demos keep their state.
 * Uses net.js (NET), kit.js (KIT), i18n.js (L), core.js (h, svg, $, fmtNum, lineChart, showTip, …),
 * math.js (texNum) and glossary.js (termify).
 */

/** This page's tabs (core.js navigates between them). */
import { TABS } from "../../shared/page.ts";
import { L } from "../../shared/i18n.js";
import { $, PLACE_TITLES, clamp, cssVar, fmtNum, fmtPct, h, hexToRgb, hideTip, lineChart, linearTicks, niceStep, showTip, svg, svgText } from "../../shared/core.js";
import { termify } from "../../shared/glossary/terms.js";
import { NET } from "../../engines/net.js";
import { KIT } from "../../shared/kit.js";
import { stepPlayer } from "../../shared/step-player.ts";
import { sci } from "../../shared/plots.ts";
import { BACKPROP_START } from "./backprop-example.ts";
import { OVERFIT, advanceOverfit, startOverfit, truth } from "./overfit.ts";
import { playgroundRadius, playgroundData, playgroundEpoch, playgroundFinalSet, playgroundModel } from "./playground.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  play: { tab: "#tab-play", panel: "#panel-play", hash: "#deneme" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

(() => {
const { R, seeded, nf, tx, txp, html, formula, COLORS, readColors, redrawers, observers,
  createPlane, createGraph, slider, segmented, chartHost, pointEditor, sectionCard, nextChapterCard } = KIT;
const sigma = NET.sigmoid;
const XOR = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]].map(([a, b, y]) => ({ x: [a, b], y }));
const MATH_LINKS = { "ml-act": "mm-act", "ml-hidden": "mm-forward", "ml-loss": "mm-loss", "ml-backprop": "mm-backprop", "ml-capacity": "mm-universal" };
const card = (id, num, text, paragraphs, demo) => sectionCard(id, num, text.h, paragraphs, demo, MATH_LINKS[id]);
const button = (text, cls = "btn small") => h("button", { type: "button", class: cls, text });
const msg = (text, kind = "") => { const p = h("p", { class: `pc-msg ${kind}`, role: "status" }); p.textContent = text; return p; };
const setMsg = (node, text, kind = "") => { if (node.textContent !== text) node.textContent = text; node.className = `pc-msg ${kind}`; };
const timers = new Set();          // animation timers of the demos (stopped on rebuild and when the tab is left)
const every = (ms, fn) => { const t = setInterval(fn, ms); timers.add(t); return t; };
const stop = (t) => { clearInterval(t); timers.delete(t); return 0; };

// =====================================================================
// Texts
// =====================================================================
const TEXT = {
  intro: {
    h: PLACE_TITLES["ml-intro"],
    p: [
      { tr: R`Perceptron XOR'u öğrenemedi. Çözüm perceptronları katman katman bağlamaktı; ama aradaki [[hidden-layer|gizli katmanın]] ağırlıklarını öğretecek bir kural yoktu. 1986'da David Rumelhart, Geoffrey Hinton ve Ronald Williams, <i>Nature</i>'da yayımladıkları makalede çok katmanlı ağların [[backprop|geri yayılımla]] eğitilebildiğini ve gizli katmanların kendi başlarına işe yarar öznitelikler öğrendiğini gösterdi.`,
        en: R`The perceptron could not learn XOR. The way out was to connect perceptrons in layers, but there was no rule to teach the weights of the [[hidden-layer|hidden layer]] in between. In 1986 David Rumelhart, Geoffrey Hinton and Ronald Williams showed, in a paper in <i>Nature</i>, that multilayer networks can be trained with [[backprop|backpropagation]] and that their hidden layers learn useful features by themselves.` },
      { tr: R`Bu bölümde perceptrondan üç farkı göreceğiz: basamak yerine gradyan taşıyabilen bir [[activation|aktivasyon]]; her örneği ölçen bir [[loss|kayıp fonksiyonu]]; ve hatayı katman katman geriye taşıyarak her ağırlığın [[gradient-descent|gradyan inişi]] için gereken türevini bulan geri yayılım. Sonunda bir [[mlp|MLP]]'nin neler öğrenebildiğine ve görüntülerde neden zorlandığına bakacağız. MLP, <i>multilayer perceptron</i>'un kısaltmasıdır (çok katmanlı algılayıcı, ÇKA). MLP, CNN ve RNN birer yapay sinir ağıdır (YSA).`,
        en: R`In this chapter we meet three changes from the perceptron: an [[activation|activation]] function that can carry gradients; a [[loss|loss function]] that measures every example; and backpropagation, which carries the error back layer by layer and finds the derivative [[gradient-descent|gradient descent]] needs for each weight. We finish by looking at what an [[mlp|MLP]] can learn and why it struggles with images. MLP stands for <i>multilayer perceptron</i>. MLPs, CNNs and RNNs are all artificial neural networks (ANNs).` },
      { tr: R`<b>Bu bölümün sonunda</b> şunları yapabileceksiniz: bir gizli katmanın XOR'u nasıl çözdüğünü gizli uzayda açıklamak; çapraz entropi kaybını ve çıktıdaki gradyanını yazmak; küçük bir ağda geri yayılımı adım adım hesaplamak; nöron sayısının ağın öğrenebileceklerini nasıl değiştirdiğini anlatmak; aşırı uyumu eğitim ve doğrulama hatasından tanımak; ve MLP'nin görüntülerde neden zorlandığını açıklamak.`,
        en: R`<b>By the end of this chapter</b> you will be able to: explain in the hidden space how a hidden layer solves XOR; write down the cross-entropy loss and its gradient at the output; compute backpropagation step by step on a small network; describe how the number of neurons changes what a network can learn; recognize overfitting from the training and validation errors; and explain why an MLP struggles with images.` },
    ],
    compare: {
      title: { tr: "Perceptrondan MLP'ye", en: "From the perceptron to the MLP" },
      rows: [
        [{ tr: "Aktivasyon", en: "Activation" }, { tr: "basamak → sigmoid, tanh, ReLU", en: "step → sigmoid, tanh, ReLU" }],
        [{ tr: "Katmanlar", en: "Layers" }, { tr: "tek nöron → gizli katmanlar", en: "one neuron → hidden layers" }],
        [{ tr: "Hata ölçüsü", en: "Error measure" }, { tr: "hata sayısı / perceptron ölçütü (yalnızca yanlışlar) → çapraz entropi (her örnek)", en: "mistakes / perceptron criterion (only mistakes) → cross-entropy (every example)" }],
        [{ tr: "Öğrenme", en: "Learning" }, { tr: "perceptron kuralı (tek katman) → geri yayılım + gradyan inişi (bütün katmanlar)", en: "perceptron rule (one layer) → backpropagation + gradient descent (all layers)" }],
        [{ tr: "Karar sınırı", en: "Decision boundary" }, { tr: "doğru → eğri", en: "a line → a curve" }],
      ],
    },
    fact: {
      title: { tr: "Tarihten", en: "History" },
      text: { tr: R`Geri yayılımın matematiği daha eskidir: Seppo Linnainmaa 1970'te otomatik türevin "ters mod"unu tanımladı, Paul Werbos 1974'teki doktora tezinde yöntemin sinir ağlarını eğitmek için kullanılabileceğini önerdi. 1986 makalesi ise gizli katmanların ne öğrendiğini gösterdi ve yöntemi yaygınlaştırdı.`,
        en: R`The mathematics of backpropagation is older: Seppo Linnainmaa described the "reverse mode" of automatic differentiation in 1970, and Paul Werbos proposed using the method to train neural networks in his 1974 PhD thesis. The 1986 paper showed what hidden layers learn and made the method widely known.` },
    },
  },
  act: {
    h: PLACE_TITLES["ml-act"],
    p1: { tr: R`1. bölümün sonunda gördüğümüz gibi, gizli katmanı öğretmek için hatayı gizli nöronlara kadar geriye taşımamız gerekir. Gradyan inişi her ağırlığı kaybı azaltan yönde biraz oynatır; bunun için "bu ağırlığı biraz değiştirirsem kayıp ne kadar değişir?" sorusunun cevabı, yani türev gerekir. Gizli bir ağırlığın etkisi kayba, gizli nöronun aktivasyonundan geçerek ulaşır. Basamak fonksiyonunun eğimi her yerde 0'dır (\(z = 0\)'da tanımsız): ağırlığı biraz oynatmak nöronun çıktısını ya hiç değiştirmez ya da birden 0'dan 1'e atlatır. Geriye taşınacak bir işaret yoktur. (Perceptron kuralı bu sorunu basamağın türevini hiç almadan, doğrudan \(z\)'ye bakarak atlıyordu; bu hile yalnızca tek katmanda işe yarar.)`,
      en: R`As we saw at the end of chapter 1, to teach the hidden layer we have to carry the error back to the hidden neurons. Gradient descent nudges every weight in the direction that lowers the loss; for that it needs the answer to "if I change this weight a little, how much does the loss change?", that is, a derivative. A hidden weight reaches the loss through the hidden neuron's activation. The slope of the step function is 0 everywhere (undefined at \(z = 0\)): nudging the weight either does not change the neuron's output at all or makes it jump from 0 to 1. There is no signal to carry back. (The perceptron rule got around this by looking at \(z\) directly, never differentiating the step; that trick works only for a single layer.)` },
    p2: { tr: R`[[sigmoid|Sigmoid]], puanı 0 ile 1 arasında bir sayıya dönüştürür. İkili sınıflandırmada bu çıktıyı modelin sınıf 1 için verdiği olasılık olarak okuruz. Diklik \(k\) arttıkça \(\sigma(kz)\), sıfırın iki yanında basamağa yaklaşır. Tam sıfırda ise her zaman 0,5 verir.`,
      en: R`The [[sigmoid|sigmoid]] maps a score to a number between 0 and 1. In binary classification we read this output as the probability the model assigns to class 1. As the steepness \(k\) increases, \(\sigma(kz)\) approaches a step on either side of zero. At zero it always gives 0.5.` },
    p3a: { tr: R`<b>Peki neden doğrusal olmayan (eğri) bir aktivasyon şart?</b> Aktivasyon koymasak (\(f(z) = z\)) türev her yerde 1 olurdu, ama iki doğrusal katmanı üst üste koymak tek bir doğrusal katmana indirgenir (\(W_2(W_1 x + b_1) + b_2 = W' x + b'\)); böyle bir ağ ne kadar derin olursa olsun yalnızca tek bir doğru çizer ve XOR'u asla çözemez. Katmanların veriyi bükebilmesi için araya eğri bir aktivasyon gerekir.`,
      en: R`<b>Why must the activation be nonlinear?</b> If we used a straight line \(f(z) = z\), the derivative would be 1 everywhere, yet stacking linear layers collapses into a single linear layer (\(W_2(W_1 x + b_1) + b_2 = W' x + b'\)): no matter how deep, the network could still draw only one straight line and never solve XOR. Bending the space requires a curved activation.` },
    p3b: { tr: R`<b>Eğim ve kaybolan gradyan:</b> Kesikli eğri türevi, yani eğimi gösterir. Önce \(z = 0\) seçin: sigmoidin eğimi burada en yüksektir (\(k = 1\) iken \(0{,}25\), genel kural \(k/4\)). Şimdi \(k = 1\) ve \(z = 5\) yapın: eğim neredeyse sıfıra iner. Uçlarda eğimin sıfıra yaklaşması derin ağlarda [[vanishing-gradient|gradyanın kaybolmasına]] yol açar (örneğin 4 sigmoid katmanında \(0{,}25^4 \approx 0{,}004\)).`,
      en: R`<b>Slope and vanishing gradients:</b> the dashed curve shows the derivative (slope). Start at \(z = 0\): the sigmoid is steepest here (\(0.25\) for \(k = 1\), or \(k/4\) in general). Now set \(k = 1\) and \(z = 5\): the slope nearly vanishes, which causes [[vanishing-gradient|vanishing gradients]] in deep networks (e.g. \(0.25^4 \approx 0.004\) over 4 layers).` },
    p3c: { tr: R`<b>Diğer aktivasyonları deneyin:</b> Sağdaki düğmelerle [[tanh|tanh]] (−1 ile 1 arasında, sıfır merkezli) ve modern derin ağların gözdesi [[relu|ReLU]] (\(\max(0, z)\), pozitif tarafta hep 1 eğimli) fonksiyonlarını karşılaştırın.`,
      en: R`<b>Compare other activations:</b> use the buttons on the right to inspect [[tanh|tanh]] (zero-centered, −1 to 1) and the workhorse of deep learning, [[relu|ReLU]] (\(\max(0, z)\), constant slope 1 for \(z > 0\)).` },
    model: { tr: R`<b>Perceptrondan farkı:</b> basamağı sigmoidle değiştirmek tek bir nöronun karar sınırını değiştirmez: \(\sigma(z) > 0{,}5 \iff z > 0\), sınır yine bir doğrudur. Yeni olan, artık her ağırlığın kaybı nasıl etkilediğinin hesaplanabilmesi.`,
      en: R`<b>The difference from the perceptron:</b> swapping the step for the sigmoid does not change a single neuron's decision boundary: \(\sigma(z) > 0.5 \iff z > 0\), the boundary is still a line. What is new is that we can now compute how every weight affects the loss.` },
  },
  hidden: {
    h: PLACE_TITLES["ml-hidden"],
    p1: { tr: R`XOR’da iki girdi farklıysa hedef 1, aynıysa 0’dır. Dört köşeyi bu hedeflere göre tek bir doğruyla ayıramadık. Peki <b>noktaların koordinatlarını değiştirsek</b>? İki nöronlu bir [[hidden-layer|gizli katman]] kuruyoruz. Her nöron iki girdiyi alır ve sigmoid ile bir sayı üretir. Bu iki sayıyı yeni koordinatlar \((h_1,h_2)\) olarak kullanırız.`,
      en: R`XOR has target 1 when the inputs differ and 0 when they match. One straight line could not separate those four corners by target. What if we <b>change the coordinates of the points</b>? Build a [[hidden-layer|hidden layer]] with two neurons. Each takes both inputs and produces one number using a sigmoid. These two numbers become the new coordinates \((h_1,h_2)\).` },
    p2: { tr: R`Çıktı nöronu bu yeni koordinatları \(v_1,v_2\) ağırlıkları ve \(c\) biası ile birleştirir. \(\hat y\) artık modelin sınıf 1 için verdiği olasılıktır. Karar kuralımız basit. Olasılık 0,5’i aşarsa 1, aksi hâlde 0 seçeriz. İki sınıf arasındaki sınır <b>gizli uzayda</b> bir doğrudur. Girdi uzayında aynı sınır eğri olabilir.`,
      en: R`The output neuron combines the new coordinates using weights \(v_1,v_2\) and bias \(c\). Now \(\hat y\) is the model’s probability for class 1. We choose class 1 if that probability exceeds 0.5 and class 0 otherwise. The boundary is a straight line in <b>hidden space</b>. In the input space that same boundary can curve.` },
    p3: { tr: R`<b>İlk başlangıçta Eğit’e basın.</b> Tabloda önce \((0,1)\) ile \((1,0)\) satırlarını karşılaştırın; ikisinin de hedefi 1'dir ve gizli koordinatları birbirine yaklaşır. Şimdi hedefi 0 olan iki satıra bakın: ikisinin de doğrunun aynı tarafında kalması için üst üste binmesi gerekir mi? Bu örnekte [[backprop|geri yayılım]] ağırlıkların kaybı nasıl etkilediğini hesaplar, gradyan inişi de onları günceller.`,
      en: R`<b>Press Train on the first start.</b> Compare rows \((0,1)\) and \((1,0)\) in the table. Both have target 1. How close did their hidden coordinates get? Now look at the two rows with target 0. Do those points have to be close to fall on the same side of the line? Here [[backprop|backpropagation]] calculates how the weights affect the loss and gradient descent updates them.` },
    model: { tr: R`<b>Bazen takılır ([[local-minimum|yerel minimum]]).</b> İlk başlangıcı eğittikten sonra <b>Yeni başlangıç</b>'a iki kez basıp başlangıç 3'ü eğitin. Kayıp 0,35 dolayında düzleşirse sağdaki gizli uzayda farklı etiketli iki noktanın üst üste geldiğini göreceksiniz: 2 nöronlu küçük ağ bazen bu tuzakta takılır; yeni bir başlangıç ya da daha fazla gizli nöron bundan kurtarır. 3. ve 4. kısımlarda kaybı ve geri yayılımı öğrendikten sonra, alttaki isteğe bağlı “Gizli katmandaki gradyanı ölç” kutusuna dönüp bu tuzağın sayısal izini görebilirsiniz.`,
      en: R`<b>Some runs stall ([[local-minimum|local minimum]]).</b> After training the first start, press <b>New start</b> twice to train start 3. When loss levels off near 0.35, look at the hidden plane: two differently labelled points collide on the same spot — a small 2-neuron trap that a fresh start or more hidden neurons avoids. After learning loss and backpropagation in sections 3–4, return to the optional “Measure the hidden-layer gradient” box below to inspect this stall numerically.` },
  },
  loss: {
    h: PLACE_TITLES["ml-loss"],
    p1: { tr: R`1. bölümün Matematik sekmesinde perceptron kuralının da bir kaybı (perceptron ölçütünü) azaltan bir gradyan inişi olduğunu gördük. Ama o kayıp yalnızca yanlış sınıflanan noktalara bakar: doğru taraftaki bir nokta, sınıra ne kadar yakın olursa olsun, kayba hiçbir şey katmaz. Çıktı artık 0 ile 1 arasında bir olasılık olduğuna göre daha iyisini yapabiliriz: [[loss|kayıp fonksiyonu]], modelin her örnekte doğru cevaba ne kadar olasılık verdiğini tek ve sürekli değişen bir sayıyla ölçsün. Olasılık veren bir çıktı için standart seçim [[cross-entropy|ikili çapraz entropidir]]:`,
      en: R`In chapter 1 (Math tab) we saw that the perceptron rule is gradient descent on a loss called the perceptron criterion. But that loss looks only at misclassified points: a point on the right side adds nothing, however close to the boundary it sits. Now that the output is a probability between 0 and 1, the [[loss|loss function]] can measure with one smooth number how much probability the model gives the right answer on every example. The standard choice is [[cross-entropy|binary cross-entropy]]:` },
    p2: { tr: R`Formül bir anahtar gibi çalışır: hedef \(y = 1\) ise ikinci terim sıfırlanır ve yalnızca \(-\ln(\hat y)\) kalır (tahmin 0,9 iken kayıp \(\approx 0{,}105\); 0,1 iken \(\approx 2{,}303\)). Hedef \(y = 0\) ise ilk terim sıfırlanır ve \(-\ln(1-\hat y)\) kalır; yani her iki durumda da doğru sınıfa verilen olasılığın eksi logaritmasını alırız. Büyük veri setlerinde tüm veriyi her adımda toplamak yavaş olacağından örnekler [[batch|mini-batch]] denen küçük gruplar hâlinde verilir ve her adım o gruptaki ortalama kaybın gradyanıyla atılır.`,
      en: R`The formula acts like a 0/1 switch: when \(y = 1\), the second term drops out and only \(-\ln(\hat y)\) remains (0.9 gives loss \(\approx 0.105\); 0.1 gives \(\approx 2.303\)); when \(y = 0\), only \(-\ln(1-\hat y)\) remains — in either case, \(-\ln(p_{\text{correct}})\). On large datasets, computing every example per step is slow, so examples are grouped into small [[batch|mini-batches]] and each update uses the mean loss of one batch.` },
    p3: { tr: R`Sağdaki örnekte modelin tek bir ağırlığı var: \(\hat y = \sigma(w x)\). Üstteki grafik ortalama kaybı \(w\)'nin fonksiyonu olarak çizer. [[gradient-descent|Gradyan inişi]] her adımda, 1. bölümdeki gibi, eğimin tersine gider: \(w \leftarrow w - \eta\, L'(w)\). Önce <b>Bir adım</b>'a basın: \(w\) hangi yöne gidecek? Sonra [[learning-rate|öğrenme oranı]] \(\eta\)'yı büyütüp <b>Baştan</b> ile yeniden deneyin: adımlar uzar; çok büyükse minimumun üstünden atlar.`,
      en: R`In the example on the right the model has a single weight: \(\hat y = \sigma(w x)\). The top graph plots the average loss as a function of \(w\). [[gradient-descent|Gradient descent]], as in chapter 1, steps against the slope every time: \(w \leftarrow w - \eta\, L'(w)\). First press <b>One step</b>: which way will \(w\) go? Then raise the [[learning-rate|learning rate]] \(\eta\) and try again with <b>Restart</b>: the steps get longer; too large and they jump over the minimum.` },
    model: { tr: R`<b>MSE’yi (Ortalama Kare Hata) deneyin:</b> Sağda <b>MSE</b>'ye geçip \(w = -2{,}5\) solundaki düzlüğe bakın — model çok emin ve yanlışken sigmoid doyduğu için \(\hat y(1-\hat y)\) çarpanı eğimi neredeyse sıfırlar ve adımlar çok yavaşlar. Çapraz entropide ise sigmoid türevi payda ile sadeleşir: tek örnekte \(dL/dz = \hat y - y\) olur ve çok yanlış tahminde bile güçlü bir düzeltme sinyali üretir. Ağırlığın gradyanı için bunu \(x\) ile çarparız.`,
      en: R`<b>Try MSE (Mean Squared Error):</b> switch to <b>MSE</b> on the right and look at the flat plateau on the left near \(w = -2.5\) — when the model is confident yet wrong, the saturated sigmoid factor \(\hat y(1-\hat y)\) flattens the slope and slows steps to a crawl. With cross-entropy, the sigmoid derivative cancels out: one example gives \(dL/dz = \hat y - y\), keeping a strong learning signal even when very wrong. Multiply by \(x\) for the weight gradient.` },
    softmaxBridge: { tr: R`<b>İki sınıftan 10 sınıfa köprü (3. bölüm):</b> İki sınıfta tek bir sigmoid olasılığı \(\hat y = \sigma(z)\) yeterlidir (öteki sınıfın olasılığı \(1 - \hat y\)'dir). Üç veya daha fazla sınıfta — örneğin 3. bölümdeki 0–9 arası 10 rakamda — ağ her sınıf için ayrı bir skor (logit) üretir ve [[softmax|<b>Softmax</b>]] bu skorları toplamı 1 olan olasılıklara çevirir. İki sınıfta Softmax tam olarak sigmoide, çok sınıflı çapraz entropi de buradaki ikili çapraz entropiye indirgenir.`,
      en: R`<b>Bridge from 2 classes to 10 classes (chapter 3):</b> with two classes, one sigmoid probability \(\hat y = \sigma(z)\) is enough (the other class gets \(1 - \hat y\)). With three or more classes — such as the 10 digits 0–9 in chapter 3 — the network outputs one score (logit) per class and [[softmax|<b>Softmax</b>]] turns them into probabilities summing to 1. For two classes, Softmax reduces exactly to the sigmoid, and multiclass cross-entropy reduces to binary cross-entropy here.` },
  },
  backprop: {
    h: PLACE_TITLES["ml-backprop"],
    p1: { tr: R`Gradyan inişi her ağırlık için \(\partial L / \partial w\)'yu ister ("diğer ağırlıklar sabitken yalnızca \(w\) biraz değişirse kayıp ne kadar değişir?", yani kısmi türev). Çıktı katmanında bu kolaydır. Peki gizli bir ağırlık kaybı ne kadar etkiler? Etkisi bir dişli çark zinciri gibi ilerler: \(w_{11} \to z_1 \to h_1 \to z_o \to \hat y \to L\) (\(z_o\), çıktı nöronunun toplamı). Birinci dişli ikinciyi 2 kat, ikinci üçüncüyü 3 kat çeviriyorsa toplam etki \(2 \times 3 = 6\)'dır; [[chain-rule|zincir kuralı]] aynı şeyi türevlerle söyler: \(\frac{\partial c}{\partial a} = \frac{\partial c}{\partial b}\cdot\frac{\partial b}{\partial a}\).`,
      en: R`Gradient descent needs \(\partial L / \partial w\) for every weight ("holding other weights fixed, how much does the loss change when \(w\) nudges?"). That is easy at the output layer, but a hidden weight reaches the loss through a chain of gears: \(w_{11} \to z_1 \to h_1 \to z_o \to \hat y \to L\) (\(z_o\) is the output neuron's sum). Just as gear ratios multiply (\(2\times 3 = 6\)), the [[chain-rule|chain rule]] multiplies local sensitivities: \(\frac{\partial c}{\partial a} = \frac{\partial c}{\partial b}\cdot\frac{\partial b}{\partial a}\).` },
    p2: { tr: R`[[backprop|Geri yayılım]] bunu düzenli bir sırayla yapar. Önce [[forward-pass|ileri yayılımda]] her nöronun değeri hesaplanır. Ardından kayıptan geriye doğru her nöronun “hata payı” (hata sinyali) \(\delta = \partial L/\partial z\) bulunur: <b>(1)</b> İlk iki kesir \((\partial L/\partial \hat y)(\partial \hat y/\partial z_o)\) sadeleşip Geri 1'i (\(\hat y - y\)) verir; Geri 2 hemen çıktı ağırlıklarının (\(v_1, v_2, c\)) gradyanını alır. <b>(2)</b> Bir gizli nöronun \(\delta\)'sı, sonraki katmanın \(\delta\)'larının ağırlıklarla toplanıp kendi aktivasyon eğimiyle çarpılmasıdır; her ağırlığın gradyanı da girdisi × hedef nöronun \(\delta\)'sıdır.`,
      en: R`[[backprop|Backpropagation]] runs this in clean order. First the [[forward-pass|forward pass]] computes every neuron's value. Then, moving backwards from the loss, it computes each neuron's “blame signal” \(\delta = \partial L/\partial z\): <b>(1)</b> the first two fractions \((\partial L/\partial \hat y)(\partial \hat y/\partial z_o)\) cancel into Backward 1 (\(\hat y - y\)), and Backward 2 reads off the output weight gradients (\(v_1, v_2, c\)); <b>(2)</b> each hidden neuron's \(\delta\) sums the next layer's \(\delta\)s through the connecting weights and multiplies by its own activation slope, and every weight gradient is simply its input × the target neuron's \(\delta\).` },
    p3: { tr: R`<b>Bir örneği izleyin.</b> \((1,0)\) için önce ikinci girdiye bağlı ağırlıkların gradyanını tahmin edin. <b>Oynat</b> ile ileri yayılımı, ardından geri yayılımı izleyin. Mavi sayılar ağın hesapladığı değerleri, turuncu sayılar gradyanları gösterir. Son adımda seçili örneğin kaybı ile dört örneğin ortalamasını karşılaştırın. Sonra \((0,0)\) örneğini deneyin. Hangi parametreler hâlâ değişebilir?`,
      en: R`<b>Trace one example.</b> For \((1,0)\), predict the gradients of the weights connected to the second input. Press <b>Play</b> to follow the forward pass and then backpropagation. Blue numbers show the forward values and orange numbers show gradients. At the last step compare the loss on this example with the mean across all four. Now try \((0,0)\). Which parameters can still change?` },
    model: { tr: R`<b>Neden geriye?</b> Gradyanları sondan başa hesaplamak her ara sonucu bir kez kullanır: geri yayılımın maliyeti, ağırlık sayısı ne olursa olsun, yaklaşık iki ileri yayılım kadardır (Matematik, 4. kısım). Her ağırlığı tek tek oynatıp kaybı yeniden ölçmek (sayısal türev) ise en az ağırlık sayısı kadar ileri yayılım ister: SimpleCNN için 582 bin. Artık geri yayılımı gördüğünüze göre <a href="#teori/ml-hidden" data-go="theory:ml-hidden">2. kısımdaki</a> <i>Gizli katmandaki gradyanı ölç</i> kutusunu açıp takılan bir XOR başlangıcında gradyanın nasıl küçüldüğünü inceleyebilirsiniz.`,
      en: R`<b>Why backwards?</b> Computing the gradients from the end to the start uses every intermediate result once: the backward pass costs about two forward passes, whatever the number of weights (Math, section 4). Nudging each weight in turn and measuring the loss again (a numerical derivative) would take at least as many forward passes as there are weights: 582 thousand for SimpleCNN. Now that you have seen backpropagation, you can revisit the <i>Measure the hidden-layer gradient</i> box in <a href="#teori/ml-hidden" data-go="theory:ml-hidden">section 2</a> to inspect why a stalled XOR start stops moving.` },
  },
  capacity: {
    h: PLACE_TITLES["ml-capacity"],
    p1: { tr: R`<b>Yeni problem türü — 2B sınıflandırmadan 1B eğri uydurmaya (regresyon):</b> 1–4. kısımlarda 2B noktaları 0/1 sınıflarına ayırdık; burada ise tek bir sayı \(x\)'ten sürekli bir \(y\) değeri tahmin ediyoruz. Çıktı bir olasılık değil sürekli sayı olduğu için son katmanda sigmoid yok ve kayıp ortalama kare hatadır (MSE). Sağdaki ağ (1 girdi → \(H\) gizli tanh nöron → 1 doğrusal çıktı) seçilen eğriye [[adam|Adam]] ile uyduruluyor (3. bölümde ayrıntısıyla anlatılıyor). İnce renkli eğriler gizli nöronların tek tek katkılarıdır: her biri bir “yumuşak basamak”, ağın çıktısı ise onların ağırlıklı toplamı.`,
      en: R`<b>A shift in task — from 2D classification to 1D curve fitting (regression):</b> sections 1–4 separated 2D points into 0/1 classes; here we predict a continuous value \(y\) from a single number \(x\). Because the output is continuous rather than a probability, there is no sigmoid at the output and the loss is squared error (MSE). The network on the right (1 input → \(H\) hidden tanh neurons → 1 linear output) is fitted to the curve with [[adam|Adam]] (covered in chapter 3). The thin colored curves are each hidden neuron's “soft step”; the output is their weighted sum.` },
    p2: { tr: R`Nöron sayısını artırın: daha çok basamak, daha ince ayrıntı. [[universal-approximation|Evrensel yaklaşım teoremi]] (Cybenko 1989, Hornik 1991) bunu kesinleştirir: tek gizli katmanlı bir ağ, yeterince nöronla, \([-1, 1]\) gibi kapalı ve sınırlı bir aralıktaki (matematikte kompakt küme) her sürekli fonksiyona istenen yakınlıkta yaklaşabilir.`,
      en: R`Add neurons: more steps, finer detail. The [[universal-approximation|universal approximation theorem]] (Cybenko 1989, Hornik 1991) makes this precise: with enough neurons, a single hidden layer can approximate any continuous function on a finite closed interval like \([-1, 1]\) (a compact set) as closely as we like.` },
    p3: { tr: R`Ama teorem kaç nöron gerektiğini ya da gradyan inişinin o ağırlıkları bulacağını söylemez. Pratikte derin (çok katmanlı) ağlar aynı işi çoğu zaman çok daha az nöronla yapar. Ayrıca eğitim noktalarına mükemmel uymak, yeni noktalarda iyi [[generalization|genelleme]] demek değildir.`,
      en: R`But the theorem does not say how many neurons it takes, or that gradient descent will find those weights. In practice deep (many-layer) networks often do the same job with far fewer neurons. And fitting the training points perfectly does not mean good [[generalization|generalization]] to new points.` },
    model: { tr: R`<b>Deneyin:</b> <b>Tepe</b> hedefini 1 ve 2 nöronla deneyin. Tek bir tanh eğrisi önce yükselip sonra alçalabilir mi? İki nöronun katkısını izleyin. <b>Basamak</b> hedefinde ise tanh dikleşebilir ama sürekli kalır. 2 ve 3 nöronu aynı epoch sonunda karşılaştırın: \(H\) değişince başlangıç [[seed|tohumu]] ve ağırlıkları da değişir; daha geniş ağın temsil gücü artar, fakat aynı sürede daha düşük kayba ulaşması garanti değildir.`,
      en: R`<b>Try it:</b> run the <b>Bump</b> target with 1 and 2 neurons. Can one tanh curve rise and then fall? Watch how the two contributions combine. For <b>Step</b>, tanh can get steeper yet stays continuous. Compare 2 and 3 neurons after the same epochs: changing \(H\) also changes the starting [[seed|seed]] and weights, so wider capacity does not guarantee lower loss in a fixed epoch budget.` },
  },
  general: {
    h: PLACE_TITLES["ml-general"],
    p1: { tr: R`Bir ağın asıl işi eğitim noktalarına uymak değil, hiç görmediği yeni noktalarda doğru tahmin yapmaktır: buna [[generalization|genelleme]] denir. Genellemeyi ölçmek için veri üçe bölünür. [[train-set|Eğitim seti]] ağırlıkları öğrenmek için kullanılır. [[val-set|Doğrulama seti]] eğitimde kullanılmaz; eğitim sürerken ağın ne kadar genellediğini izlemeye ve nöron sayısı, epoch sayısı, \(\eta\) gibi [[hyperparameter|hiperparametreleri]] seçmeye yarar. [[test-set|Test seti]] ise en sonda, bütün seçimler bittikten sonra bir kez kullanılır.`,
      en: R`A network's real job is not to fit its training points but to predict well on new points it has never seen: this is called [[generalization|generalization]]. To measure it, the data are split three ways. The [[train-set|training set]] is used to learn the weights. The [[val-set|validation set]] is not trained on; it shows how well the network generalizes while it trains, and it is used to choose [[hyperparameter|hyperparameters]] such as the number of neurons, the number of epochs and \(\eta\). The [[test-set|test set]] is used once, at the very end, after every choice has been made.` },
    p2: { tr: R`Sağdaki demoda 12 eğitim noktası (dolu) kesikli eğriden gürültüyle alınmış; içi boş 60 nokta aynı eğriden alınmış doğrulama noktalarıdır ve ağ onları hiç görmez. Ağ büyüdükçe eğitim noktalarının hepsinden geçmeyi öğrenir ve eğitim hatası sıfıra yaklaşır. Ama eğri gürültüyü de izleyerek kıvrılır ve doğrulama hatası bir noktadan sonra yükselir. Bu, [[overfitting|aşırı uyumdur]] (overfitting): ağ eğrinin kuralını değil, eğitim noktalarının gürültüsünü öğrenmiştir. Tersi, ağın eğitim noktalarına bile uyamaması, [[underfitting|yetersiz öğrenmedir]].`,
      en: R`In the demo on the right, 12 training points (filled) are taken from the dashed curve with noise; the 60 open points are validation points from the same curve, which the network never sees. The bigger the network, the better it learns to pass through every training point, and the training error approaches zero. But the curve bends to follow the noise too, and after a while the validation error rises. This is [[overfitting|overfitting]]: the network has learned the noise of the training points instead of the rule of the curve. The opposite, a network that cannot fit even its training points, is [[underfitting|underfitting]].` },
    p3: { tr: R`Doğrulama hatasının en düşük olduğu an, eğitimi durdurmak için iyi bir yerdir: buna [[early-stopping|erken durdurma]] denir. Doğrulama seti deneme sınavı gibidir — ona bakarak defalarca seçim yapınca sonuç biraz iyimserleşir; asıl karne bu yüzden en sonda bir kez açılan final sınavında (test seti) ölçülür ve test sonucuna bakıp model bir daha değiştirilmez. Aşırı uyuma karşı diğer başlıca yöntemler şunlardır: daha çok veri veya görüntü döndürme/kırpma gibi <b>veri artırma</b> (data augmentation), daha küçük bir model, ağırlıkların aşırı büyümesini cezalandıran <b>L2 ağırlık zayıflatma</b> (weight decay, \(\lambda \sum w^2\)) ve [[dropout|dropout]] (3. bölümde).`,
      en: R`The moment the validation error is lowest is a good place to stop training: this is called [[early-stopping|early stopping]]. Think of validation as practice exams — tuning choices against it makes its score slightly optimistic, which is why the honest grade comes once from the unseen final exam (the test set), without tweaking the model afterwards. Other key remedies for overfitting are more data or <b>data augmentation</b> (e.g. rotating/cropping images), a smaller model, <b>L2 weight decay</b> (adding \(\lambda \sum w^2\) to keep weights small), and [[dropout|dropout]] (chapter 3).` },
    model: { tr: R`<b>3. bölümdeki SimpleCNN'de:</b> MNIST'in 60.000 eğitim görüntüsünden 12.000'i doğrulama için ayrılır (<code>validation_split = 0.2</code>) ve ağırlıklar kalan 48.000 görüntüyle öğrenilir. Her epoch'tan sonra doğrulama doğruluğuna bakılır. 3. bölümde göreceğimiz %99,29 sonucu ise eğitim bittikten sonra ayrı 10.000 test görüntüsünde bir kez ölçülür.`,
      en: R`<b>In Chapter 3's SimpleCNN:</b> 12,000 of MNIST's 60,000 training images are set aside for validation (<code>validation_split = 0.2</code>), and weights learn from the other 48,000. Validation accuracy is checked after every epoch. The 99.29% score we will meet in chapter 3 is measured once, after training, on the separate 10,000 test images.` },
    try: { tr: R`<b>Deneyin</b> (önce tahmin edin): \(H = 2\) ile eğitin, sonra \(H = 40\) ile. Hangisinde iki hata birbirinden ayrılıyor? 40 nöronda doğrulama hatası en düşük değerine hangi epoch'ta iniyor? Eğitim bitince yeşil eğri o anı, yani erken durdurulmuş ağı gösterir: son eğriyle karşılaştırın. <b>Başka veri</b> ile aynı deneyi tekrarlayın: etki her veride aynı büyüklükte değildir. Aynısını sınıflandırmada görmek için Deneme alanında <b>Gürültülü</b> veriyi deneyin.`,
      en: R`<b>Try it</b> (predict first): train with \(H = 2\), then with \(H = 40\). In which do the two errors part ways? With 40 neurons, at which epoch does the validation error reach its lowest? When training ends, the green curve shows that moment, the early-stopped network: compare it with the final curve. Repeat with <b>Other data</b>: the effect is not equally large for every data set. To see the same in classification, try the <b>Noisy</b> data in the Playground.` },
  },
  images: {
    h: PLACE_TITLES["ml-images"],
    p1: { tr: R`Bir MLP görüntüyü nasıl görür? 28×28 piksellik bir MNIST rakamı [[flatten|düzleştirilip]] 784 sayılık bir vektör olur ve her gizli nöron bu 784 sayının her birine ayrı bir ağırlık verir. 512 gizli nöronlu tek bir katman \(784 \cdot 512 + 512 = 401\,920\) [[parameter|parametre]] demektir. İyi eğitilmiş bir MLP, MNIST'te yaklaşık %98 doğruluğa ulaşabilir.`,
      en: R`How does an MLP see an image? A 28×28-pixel MNIST digit is [[flatten|flattened]] into a vector of 784 numbers, and every hidden neuron gives each of those 784 numbers its own weight. A single layer of 512 hidden neurons is \(784 \cdot 512 + 512 = 401{,}920\) [[parameter|parameters]]. A well-trained MLP can reach about 98% accuracy on MNIST.` },
    p2: { tr: R`[[fully-connected|Tam bağlı katmanın]] yapısı piksel komşuluğunu bilmez: bir insan için piksellerin yerini karıştırmak görüntüyü bozar ama MLP için fark etmez — iki pikselin sırasını ve onlara bağlı iki ağırlık sütununu birlikte değiştirirseniz ağırlıklı toplam ve çıktı birebir aynı kalır. Tersine, bir insan için rakamı 1 piksel sağa kaydırmak hiçbir şeyi değiştirmezken MLP'nin işi bozulur: sağdaki 32 mürekkepli pikselin kaçı aynı girişte kaldı? Geri kalanı başka ağırlıklara denk gelir; çünkü MLP, evrişimin yaptığı gibi aynı ağırlıkları farklı konumlarda kendiliğinden paylaşmaz.`,
      en: R`A [[fully-connected|fully connected layer]] has no built-in sense of pixel neighbourhoods: shuffling pixel positions ruins an image for a human, yet if you swap two pixels together with their attached weight columns in the first layer, the weighted sum and network output stay identical. Conversely, shifting a digit 1 pixel right changes nothing for a human, yet breaks an MLP's inputs: how many of the 32 inked pixels on the right stay in the same slot? The rest hit completely different weights because an MLP does not share weights across locations the way convolution does.` },
    p3: { tr: R`[[convolution|Evrişim]] iki sorunu birden çözer: küçük bir filtre (SimpleCNN'in ilk evrişim katmanında 5×5 = 25 ağırlık) yalnızca komşu piksellere bakar ve aynı ağırlıklar görüntünün her yerinde kullanılır. Aynı deseni her yerde aynı ağırlıklarla aradığı için, SimpleCNN'in öznitelik çıkaran iki evrişim katmanı toplam yalnızca 52.096 parametreyle çalışır. Sonraki bölümün konusu bu.`,
      en: R`[[convolution|Convolution]] solves both problems at once: a small filter (5×5 = 25 weights in the first convolution layer of SimpleCNN) looks only at neighbouring pixels, and the same weights are used everywhere in the image. Because it looks for the same pattern everywhere with the same weights, the two convolution layers that extract SimpleCNN's features need only 52,096 parameters in all. That is the subject of the next chapter.` },
    model: { tr: R`<b>SimpleCNN'in sonu zaten bir MLP:</b> [[fully-connected|FC1]] (1024 → 512, ReLU) ve FC2 (512 → 10). Evrişim katmanları görüntüden öznitelikleri çıkarır, MLP de bu özniteliklerden sınıfa karar verir. Parametrelerin çoğu da bu kısımdadır: FC1 tek başına 524.800 parametre, bütün modelin %90'ı. Bu yüzden SimpleCNN'in toplamı (582 bin), yukarıdaki tek katmanlı MLP'den (402 bin) az değildir; evrişimin kazancı parametre sayısında değil, komşuluğu kullanması ve aynı deseni her konumda tanımasındadır.`,
      en: R`<b>SimpleCNN ends with an MLP:</b> [[fully-connected|FC1]] (1024 → 512, ReLU) and FC2 (512 → 10). The convolution layers extract features from the image and the MLP decides the class from those features. Most of the parameters are there too: FC1 alone has 524,800, 90% of the whole model. So SimpleCNN's total (582 thousand) is not smaller than the one-layer MLP above (402 thousand); what convolution gains is not a smaller parameter count but using the neighbours and recognizing the same pattern at every position.` },
    recap: { tr: R`<b>Özet.</b> Gizli katmanlar doğrusal olmayan aktivasyonlarla noktaları bir doğrunun ayırabileceği yeni koordinatlara taşıyabilir. Geri yayılım kaybın gradyanlarını hesaplar, gradyan inişi ağırlıkları günceller. Eğitimde daha az hata yapmak yeni örneklerde başarıyı garanti etmez. Ayarları doğrulama verisiyle seçer, sabitlediğimiz modeli en son ayrı bir test setinde ölçeriz. Sıradaki bölümde CNN’in aynı ağırlıkları görüntünün farklı yerlerinde nasıl kullandığını göreceğiz.`,
      en: R`<b>Recap.</b> With nonlinear activations, hidden layers can map points to coordinates where a line separates the classes. Backpropagation computes gradients of the loss and gradient descent updates the weights. Fewer training errors do not guarantee better results on new examples. Choose settings on validation data, then evaluate the fixed model on a separate test set. The next chapter shows how a CNN uses the same weights at different image locations.` },
  },
};

// =====================================================================
// Theory 1 · activation functions and their derivatives
// =====================================================================
const AS = { fn: "sigmoid", z: 1, k: 1 };
const ACTS = {
  step: { name: { tr: "Basamak", en: "Step" }, f: (z) => (z > 0 ? 1 : 0), d: (z) => (Math.abs(z) < 1e-9 ? null : 0) },
  sigmoid: { name: { tr: "Sigmoid", en: "Sigmoid" }, f: (z, k) => sigma(k * z), d: (z, k) => k * sigma(k * z) * (1 - sigma(k * z)) },
  tanh: { name: { tr: "tanh", en: "tanh" }, f: (z) => Math.tanh(z), d: (z) => 1 - Math.tanh(z) ** 2 },
  relu: { name: { tr: "ReLU", en: "ReLU" }, f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : z < 0 ? 0 : null) },
};
const ACT_TEX = {
  step: R`H(z) = \begin{cases} 1 & z > 0 \\ 0 & z \le 0 \end{cases}`,
  sigmoid: R`\sigma(kz) = \frac{1}{1 + e^{-kz}}`,
  tanh: R`\tanh z = \frac{e^{z} - e^{-z}}{e^{z} + e^{-z}}`,
  relu: R`\mathrm{ReLU}(z) = \max(0,\, z)`,
};

function buildActDemo() {
  const host = h("div", { class: "pc-demo" });
  const stage = h("div", { class: "pc-stage" });
  const graph = createGraph(stage, { x: [-6, 6], y: [-1.25, 1.6], xTicks: [-6, -4, -2, 0, 2, 4, 6], yTicks: [-1, -0.5, 0, 0.5, 1, 1.5],
    label: L({ tr: "Aktivasyon fonksiyonu ve türevi", en: "The activation function and its derivative" }), xName: "z" });
  const legend = h("div", { class: "legend" },
    h("span", { class: "legend-item" }, h("span", { class: "key-line s1" }), L({ tr: "fonksiyon f(z)", en: "function f(z)" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-line s2 dashed" }), L({ tr: "türev f′(z)", en: "derivative f′(z)" })),
    h("span", { class: "legend-item" }, h("span", { class: "pc-swatch dashed", style: "color:var(--text)" }), L({ tr: "z noktasındaki teğet", en: "tangent at z" })));
  const kSlider = slider(L({ tr: "Diklik k", en: "Steepness k" }), { min: 0.5, max: 10, step: 0.5, value: AS.k, onInput: (v) => { AS.k = v; update(); } });
  const zSlider = slider("z", { min: -6, max: 6, step: 0.1, value: AS.z, onInput: (v) => { AS.z = v; update(); } });
  const seg = segmented(Object.entries(ACTS).map(([k, a]) => [k, L(a.name)]), AS.fn, (v) => { AS.fn = v; update(); }, L({ tr: "Aktivasyon", en: "Activation" }));
  const out = h("div", { class: "pc-live" });
  const note = msg("");
  host.append(h("div", { class: "t-controls" }, seg), stage, legend, h("div", { class: "t-controls" }, zSlider, kSlider), out, note);

  function update() {
    const a = ACTS[AS.fn];
    const k = AS.fn === "sigmoid" ? AS.k : 1;
    kSlider.hidden = AS.fn !== "sigmoid";
    const f = (z) => a.f(z, k);
    const d = (z) => a.d(z, k);
    const z = AS.z;
    const fz = f(z);
    const dz = d(z);
    // Keep the full positive ReLU branch and the peak k/4 visible.
    const top = AS.fn === "relu" ? 6 : Math.max(1.5, Math.ceil(k / 2) / 2);
    graph.y = [-1.25, top + 0.15];
    graph.yTicks = AS.fn === "relu" ? [-1, 0, 1, 2, 3, 4, 5, 6] : Array.from({ length: 2 * top + 3 }, (_, i) => i / 2 - 1);
    const tangent = dz == null ? [] : [{ from: [z - 1.3, fz - 1.3 * dz], to: [z + 1.3, fz + 1.3 * dz], color: COLORS.text, width: 1.4, dash: true }];
    graph.draw({
      curves: [{ f, color: COLORS.lineB, width: 2.8 }, { f: d, color: COLORS.line, width: 2, dash: true }],
      segments: tangent,
      vlines: [{ x: z }],
      points: [{ x: z, y: fz, color: COLORS.lineB, ring: true }],
    });
    const dTex = dz == null ? R`\text{${L({ tr: "tanımsız", en: "undefined" })}}` : tx(dz, 3);
    out.textContent = `\\(${ACT_TEX[AS.fn]}\\qquad f(${tx(z, 1)}) = ${tx(fz, 3)},\\quad f'(${tx(z, 1)}) = ${dTex}\\)`;
    const notes = {
      step: [L({ tr: "Eğim her yerde 0 (z = 0'da tanımsız): ağırlığı biraz değiştirmek çıktıyı değiştirmez, gradyan inişi ilerleyemez.", en: "The slope is 0 everywhere (undefined at z = 0): a small change of a weight does not change the output, gradient descent cannot move." }), "bad"],
      sigmoid: [AS.k > 4
        ? L({ tr: `k = ${nf(AS.k, 1)}: neredeyse basamak. Türev ortada çok büyük, başka her yerde neredeyse 0.`, en: `k = ${nf(AS.k, 1)}: almost a step. The derivative is very large in the middle and almost 0 everywhere else.` })
        : L({ tr: "Türev en fazla k/4'tür (z = 0'da). |z| büyüdükçe 0'a iner: nöron doyar.", en: "The derivative is at most k/4 (at z = 0). It falls to 0 as |z| grows: the neuron saturates." }), ""],
      tanh: [L({ tr: "Çıktı −1 ile 1 arasında, sıfır merkezli. Türevi en fazla 1, uçlarda yine 0'a iner.", en: "The output lies between −1 and 1, centred on zero. Its derivative is at most 1, and again falls to 0 at the ends." }), ""],
      relu: [L({ tr: "z > 0 iken eğim hep 1: aktivasyon, geriye giden gradyanı küçültmez. z < 0 iken 0: o nöron bu örnekte öğrenmez.", en: "For z > 0 the slope is always 1: the activation does not shrink the gradient going back. For z < 0 it is 0: that neuron does not learn from this example." }), "good"],
    };
    setMsg(note, ...notes[AS.fn]);
  }
  redrawers.add(update);
  update();
  return host;
}

// =====================================================================
// Theory 2 · the hidden layer on XOR, in the input space and the hidden space
// =====================================================================
const HS = { seed: 1, net: null, history: [], timer: 0, status: "idle" };
const HS_LR = 2;
const HS_MAX = 4000;
function resetHidden() {
  HS.net = NET.create([2, 2, 1], { act: "sigmoid", out: "sigmoid", rand: seeded(HS.seed) });
  HS.history = [NET.lossOf(HS.net, XOR)];
  HS.status = "idle";
}
resetHidden();

function buildHiddenDemo() {
  const host = h("div", { class: "pc-demo" });
  const leftHost = h("div", { class: "pc-stage" });
  const rightHost = h("div", { class: "pc-stage" });
  const two = h("div", { class: "pc-two ml-spaces" },
    h("div", {}, h("div", { class: "mini-title", text: L({ tr: "Girdi uzayı (x₁, x₂)", en: "Input space (x₁, x₂)" }) }), leftHost),
    h("div", {}, h("div", { class: "mini-title", text: L({ tr: "Gizli uzay (h₁, h₂)", en: "Hidden space (h₁, h₂)" }) }), rightHost));
  const left = createPlane(leftHost, { label: L({ tr: "Girdi uzayı", en: "Input space" }) });
  const right = createPlane(rightHost, { domain: [-0.15, 1.15, -0.15, 1.15], ticks: [0, 1], axes: ["h₁", "h₂"], label: L({ tr: "Gizli uzay", en: "Hidden space" }) });
  const play = button("", "btn primary");
  const again = button(L({ tr: "Yeni başlangıç", en: "New start" }));
  const status = msg("");
  const lossHost = chartHost(150);
  const net = h("div", { class: "ml-mini-net" });
  const rows = h("tbody");
  const titles = ["(x₁, x₂)", "h₁", "h₂", "ŷ", L({ tr: "Sınıf", en: "Class" }), L({ tr: "Hedef y", en: "Target y" })];
  const trace = h("div", { class: "table-wrap" }, h("table", { id: "ml-hidden-values", class: "data-table compact",
    "aria-label": L({ tr: "XOR girdileri, gizli koordinatlar ve tahminler", en: "XOR inputs, hidden coordinates and predictions" }) },
    h("thead", {}, h("tr", {}, ...titles.map((text) => h("th", { scope: "col", text })))), rows));
  const probeReadout = h("p", { class: "sub", id: "ml-hidden-gradient" });
  const probe = h("details", {}, h("summary", { text: L({ tr: "Gizli katmandaki gradyanı ölç", en: "Measure the hidden-layer gradient" }) }), probeReadout);
  const planeLegend = h("div", { class: "pc-legend" },
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch", style: "background:var(--series-3)" }), L({ tr: "Sınıf 1", en: "Class 1" })),
    h("span", { class: "pc-legend-item" }, h("span", { style: "color:var(--critical);font-weight:700", text: "✕" }), L({ tr: "Sınıf 0", en: "Class 0" })),
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch dashed", style: "color:var(--series-1)" }), L({ tr: "h₁, h₂ sınırları", en: "h₁, h₂ boundaries" })),
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch line", style: "color:var(--text)" }), L({ tr: "ŷ = 0,5 sınırı", en: "ŷ = 0.5 boundary" })));
  host.append(h("div", { class: "t-controls" }, play, again), two, planeLegend, status, trace,
    h("div", { class: "mini-title", text: L({ tr: "Kayıp (ortalama çapraz entropi)", en: "Loss (mean cross-entropy)" }) }), lossHost, probe, net,
    h("a", { href: "#teori/ml-loss", "data-go": "theory:ml-loss",
      text: L({ tr: "Sıradaki adım: bu kaybı ölçen çapraz entropiyi ve gradyan inişini gör (3. kısım) →", en: "Next: see the cross-entropy loss and gradient descent behind this curve (section 3) →" }) }));

  function measure() {
    if (!probe.open) return;
    const { W, b } = NET.gradient(HS.net, XOR)[0];
    const max = sci(Math.max(...[...W.flat(), ...b].map(Math.abs)), 2);
    const activations = XOR.flatMap(({ x }) => NET.forward(HS.net, x).as[1]);
    const nearFlat = activations.filter((a) => a * (1 - a) < 0.02).length;
    probeReadout.textContent = L({
      tr: `Gizli katmanda en büyük mutlak gradyan ${max}. Dört örnekteki ${activations.length} gizli aktivasyonun ${nearFlat} tanesinde sigmoid eğimi 0,02’nin altında.`,
      en: `The largest absolute hidden-layer gradient is ${max}. The sigmoid slope is below 0.02 for ${nearFlat} of ${activations.length} hidden activations across the four examples.`,
    });
  }
  probe.addEventListener("toggle", measure);

  const running = () => Boolean(HS.timer);
  play.addEventListener("click", () => {
    if (running()) { HS.timer = stop(HS.timer); update(); return; }
    if (["done", "plateau", "limit"].includes(HS.status)) resetHidden();
    HS.timer = every(30, () => {
      for (let k = 0; k < 8; k++) {
        NET.trainEpoch(HS.net, XOR, { lr: HS_LR });
        HS.history.push(NET.lossOf(HS.net, XOR));
      }
      const solved = NET.accuracy(HS.net, XOR) === 1 && HS.history.at(-1) < 0.05;
      // stuck: after 1000 epochs the loss has hardly moved in the last 400
      const h = HS.history;
      const flat = HS.net.epoch >= 1000 && h.length > 400 && h.at(-400) - h.at(-1) < 0.002 && h.at(-1) > 0.05;
      if (solved || flat || HS.net.epoch >= HS_MAX) {
        HS.status = solved ? "done" : flat ? "plateau" : "limit";
        HS.timer = stop(HS.timer);
      } else HS.status = "running";
      update();
    });
    update();
  });
  again.addEventListener("click", () => {
    HS.timer = stop(HS.timer);
    HS.seed += 1;
    resetHidden();
    update();
  });

  function update() {
    const n = HS.net;
    const [L1, L2] = n.layers;
    const outputs = XOR.map(({ x }) => NET.forward(n, x));
    const colors = [COLORS.lineB, COLORS.line];
    left.draw({
      prob: (x1, x2) => NET.predict(n, [x1, x2]),
      contour: true,
      lines: L1.W.map((w, j) => ({ w, b: L1.b[j], ghost: true, color: colors[j], label: `h${j ? "₂" : "₁"}` })),
      points: XOR.map((d, i) => ({ ...d, wrong: (outputs[i].out[0] > 0.5 ? 1 : 0) !== d.y })),
      coords: true,
    });
    rows.replaceChildren(...XOR.map(({ x, y }, i) => {
      const { as, out } = outputs[i];
      const pred = out[0] > 0.5 ? 1 : 0;
      return h("tr", {}, h("th", { scope: "row", text: `(${x.join(", ")})` }),
        ...[...as[1], out[0]].map((v) => h("td", { text: nf(v, 3) })),
        h("td", { class: pred === y ? "pc-ok" : "pc-bad", text: String(pred) }), h("td", { text: String(y) }));
    }));
    const hiddenPts = XOR.map((d, i) => ({ x: outputs[i].as[1], y: d.y, label: `(${d.x[0]}, ${d.x[1]})` }));
    hiddenPts.forEach((p, i) => {   // points that land on the same spot share one label
      const twin = hiddenPts.findIndex((q, k) => k < i && q.label && Math.hypot(q.x[0] - p.x[0], q.x[1] - p.x[1]) < 0.08);
      if (twin >= 0) { hiddenPts[twin].label += ` ${p.label}`; p.label = ""; }
    });
    right.draw({
      prob: (h1, h2) => sigma(L2.W[0][0] * h1 + L2.W[0][1] * h2 + L2.b[0]),
      lines: [{ w: L2.W[0], b: L2.b[0] }],
      points: hiddenPts,
      coords: true,
    });
    play.textContent = running() ? L({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : L({ tr: "▶ Eğit", en: "▶ Train" });
    const lossNow = HS.history.at(-1);
    const right_ = Math.round(NET.accuracy(n, XOR) * 4);
    const texts = {
      idle: [L({ tr: `Rastgele ağırlıklar (başlangıç ${HS.seed}). ${right_}/4 doğru. Eğit'e basın.`, en: `Random weights (start ${HS.seed}). ${right_}/4 right. Press Train.` }), ""],
      running: [L({ tr: `Epoch ${n.epoch} · kayıp ${nf(lossNow, 3)} · ${right_}/4 doğru`, en: `Epoch ${n.epoch} · loss ${nf(lossNow, 3)} · ${right_}/4 right` }), ""],
      done: [L({ tr: `Çözüldü ✓ ${n.epoch} epoch'ta. Sağda: dört nokta gizli uzayda artık bir doğruyla ayrılıyor.`, en: `Solved ✓ in ${n.epoch} epochs. On the right: in the hidden space the four points are now separated by a line.` }), "good"],
      plateau: [L({ tr: `Kayıp son yaklaşık 400 epoch’ta 0,002’den az iyileşti. Epoch ${n.epoch} · kayıp ${nf(lossNow, 3)} · ${right_}/4 doğru.`, en: `Loss improved by less than 0.002 over roughly 400 epochs. Epoch ${n.epoch} · loss ${nf(lossNow, 3)} · ${right_}/4 correct.` }), "bad"],
      limit: [L({ tr: `Eğitim ${n.epoch} epoch sınırına ulaştı. Kayıp ${nf(lossNow, 3)}, doğru ${right_}/4.`, en: `The run reached its limit of ${n.epoch} epochs. Loss ${nf(lossNow, 3)}, correct ${right_}/4.` }), "bad"],
    };
    setMsg(status, ...texts[HS.status]);
    measure();
    const hist = HS.history;
    const yMax = Math.max(0.8, Math.ceil(Math.max(...hist) * 5) / 5);
    const stepX = Math.max(1, Math.ceil(hist.length / 300));
    const pts = hist.filter((_, i) => i % stepX === 0).map((v, i) => [i + 1, v]);
    const xMax = Math.max(pts.length, 5);
    const epochAt = (i) => (i - 1) * stepX;
    lineChart(lossHost, {
      label: L({ tr: "Kayıp", en: "Loss" }), empty: "",
      x: { min: 1, max: xMax, ticks: linearTicks(1, xMax, Math.max(1, niceStep(xMax, 5)), (v) => fmtNum(epochAt(v), 0)) },
      y: { min: 0, max: yMax, ticks: linearTicks(0, yMax, 0.2, (v) => fmtNum(v, 1)) },
      series: [{ points: pts, color: "var(--series-2)" }],
      tooltip: (i) => ({ title: `Epoch ${epochAt(i + 1)}`, rows: [{ value: nf(pts[i][1], 3), label: L({ tr: "kayıp", en: "loss" }), color: "var(--series-2)" }] }),
    });
    net.replaceChildren(miniNetDiagram(n));
  }
  HS.update = update;
  redrawers.add(update);
  update();
  return host;
}

/** A small SVG of a 2-2-1 network with its weights (for the hidden-layer demo). */
function miniNetDiagram(n) {
  const [L1, L2] = n.layers;
  const pos = { x1: [40, 40], x2: [40, 120], h1: [190, 40], h2: [190, 120], y: [330, 80] };
  const root = svg("svg", { viewBox: "0 0 380 160", class: "ml-net-svg", role: "img", "aria-label": L({ tr: "Ağın ağırlıkları", en: "The network's weights" }) });
  const edge = (a, b, w, labelAt = 0.5) => {
    const [x1, y1] = pos[a];
    const [x2, y2] = pos[b];
    root.append(svg("line", { x1, y1, x2, y2, class: `ml-edge ${w >= 0 ? "pos" : "neg"}`, style: `stroke-width:${(1 + Math.min(4, Math.abs(w))).toFixed(1)}px` }));
    const lx = x1 + (x2 - x1) * labelAt;
    const ly = y1 + (y2 - y1) * labelAt;
    root.append(svgText(lx, ly - 5, nf(w, 1), "ml-edge-label", "middle"));
  };
  edge("x1", "h1", L1.W[0][0], 0.3); edge("x2", "h1", L1.W[0][1], 0.3);
  edge("x1", "h2", L1.W[1][0], 0.7); edge("x2", "h2", L1.W[1][1], 0.7);
  edge("h1", "y", L2.W[0][0]); edge("h2", "y", L2.W[0][1]);
  const node = (k, label, bias) => {
    const [x, y] = pos[k];
    root.append(svg("circle", { cx: x, cy: y, r: 17, class: "ml-node" }), svgText(x, y + 5, label, "ml-node-label", "middle"));
    if (bias != null) root.append(svgText(x, y + 34, `b = ${nf(bias, 1)}`, "ml-edge-label", "middle"));
  };
  node("x1", "x₁"); node("x2", "x₂"); node("h1", "h₁", L1.b[0]); node("h2", "h₂", L1.b[1]); node("y", "ŷ", L2.b[0]);
  return root;
}

// =====================================================================
// Theory 3 · the loss as a function of one weight, and gradient descent on it
// =====================================================================
const LD = { x: [-2.0, -1.2, -0.4, 0.3, 0.8, 1.5, 2.2], y: [0, 0, 1, 0, 1, 1, 1] };
const LS = { w: -2.5, eta: 1, loss: "bce", trail: [], timer: 0 };
const LS_START = -2.5;
const LS_STEPS = 200;   // the automatic run stops here
const lowest = {};
/** The loss at its minimum, from a fine grid of w. */
function lowestLoss() {
  if (lowest[LS.loss] == null) {
    let best = Infinity;
    for (let w = -10; w <= 10; w += 0.01) best = Math.min(best, lossAt(w));
    lowest[LS.loss] = best;
  }
  return lowest[LS.loss];
}
const lossAt = (w, kind = LS.loss) => LD.x.reduce((s, x, i) => s + (kind === "bce" ? NET.bceLogit(w * x, LD.y[i]) : NET.lossOne(sigma(w * x), LD.y[i], kind)), 0) / LD.x.length;
const gradAt = (w, kind = LS.loss) => LD.x.reduce((s, x, i) => {
  const p = sigma(w * x);
  return s + (kind === "mse" ? (p - LD.y[i]) * p * (1 - p) * x : (p - LD.y[i]) * x);
}, 0) / LD.x.length;

function buildLossDemo() {
  const host = h("div", { class: "pc-demo" });
  const top = h("div", { class: "pc-stage" });
  const bottom = h("div", { class: "pc-stage" });
  const gLoss = createGraph(top, { x: [-3, 7], y: [0, 3], xTicks: [-2, 0, 2, 4, 6], yTicks: [0, 1, 2, 3], xName: "w", yName: "L(w)",
    label: L({ tr: "Kayıp, w'nin fonksiyonu olarak", en: "The loss as a function of w" }) });
  const gData = createGraph(bottom, { x: [-2.6, 2.6], y: [-0.15, 1.15], xTicks: [-2, -1, 0, 1, 2], yTicks: [0, 0.5, 1], xName: "x", yName: "ŷ", ratio: 2.4,
    label: L({ tr: "Veri ve modelin olasılığı", en: "The data and the model's probability" }) });
  const lossSeg = segmented([["bce", L({ tr: "Çapraz entropi", en: "Cross-entropy" })], ["mse", "MSE"]], LS.loss, (v) => { LS.loss = v; reset(); }, L({ tr: "Kayıp", en: "Loss" }));
  const eta = slider("η", { min: 0.1, max: 20, step: 0.1, value: LS.eta, onInput: (v) => { LS.eta = v; update(); } });
  const one = button(L({ tr: "Bir adım", en: "One step" }));
  const auto = button("", "btn primary");
  const again = button(L({ tr: "Baştan", en: "Restart" }));
  const out = h("div", { class: "pc-live" });
  const status = msg("");
  host.append(h("div", { class: "t-controls" }, lossSeg, eta), top,
    h("div", { class: "t-controls" }, auto, one, again), out, status,
    h("div", { class: "mini-title", text: L({ tr: "Veri: ŷ = σ(w·x)", en: "Data: ŷ = σ(w·x)" }) }), bottom);

  const step = () => {
    LS.trail.push(LS.w);
    LS.w = clamp(LS.w - LS.eta * gradAt(LS.w), -50, 50);
  };
  const flat = () => Math.abs(gradAt(LS.w)) < 2e-4;
  const done = () => flat() || LS.trail.length >= LS_STEPS;
  // A saturated σ is flat far from the minimum too, so the slope alone does not prove it
  const atMinimum = () => flat() && lossAt(LS.w) - lowestLoss() < 0.01;
  function reset() {
    LS.timer = stop(LS.timer);
    LS.w = LS_START;
    LS.trail = [];
    update();
  }
  one.addEventListener("click", () => { LS.timer = stop(LS.timer); step(); update(); });
  again.addEventListener("click", reset);
  auto.addEventListener("click", () => {
    if (LS.timer) { LS.timer = stop(LS.timer); update(); return; }
    if (done()) { LS.w = LS_START; LS.trail = []; }
    LS.timer = every(350, () => { step(); if (done()) LS.timer = stop(LS.timer); update(); });
    update();
  });

  function update() {
    const bce = LS.loss === "bce";
    gLoss.y = bce ? [0, 3] : [0, 0.4];
    gLoss.yTicks = bce ? [0, 1, 2, 3] : [0, 0.1, 0.2, 0.3, 0.4];
    const w = LS.w;
    // the axis grows when a large step lands outside it
    const lo = Math.min(-3, Math.floor(Math.min(w, ...LS.trail.slice(-25))) - 1);
    const hi = Math.max(7, Math.ceil(Math.max(w, ...LS.trail.slice(-25))) + 1);
    const tickStep = hi - lo > 14 ? 5 : 2;
    gLoss.x = [lo, hi];
    gLoss.xTicks = [];
    for (let t = Math.ceil(lo / tickStep) * tickStep; t <= hi; t += tickStep) gLoss.xTicks.push(t);
    const L0 = lossAt(w);
    const g = gradAt(w);
    const span = bce ? 0.9 : 1.6;
    gLoss.draw({
      curves: [{ f: (v) => lossAt(v), color: COLORS.lineB, width: 2.6 }],
      segments: [{ from: [w - span, L0 - span * g], to: [w + span, L0 + span * g], color: COLORS.line, width: 2 }],
      points: [...LS.trail.slice(-25).map((v) => ({ x: v, y: lossAt(v), r: 3, color: COLORS.muted })), { x: w, y: L0, color: COLORS.line, ring: true }],
    });
    gData.draw({
      curves: [{ f: (x) => sigma(w * x), color: COLORS.lineB, width: 2.4 }],
      segments: [{ from: [-2.6, 0.5], to: [2.6, 0.5], color: COLORS.muted, width: 1, dash: true }],
      points: LD.x.map((x, i) => ({ x, y: LD.y[i], color: LD.y[i] ? COLORS.one : COLORS.zero })),
    });
    const next = w - LS.eta * g;
    out.textContent = `\\(L'(w) = ${tx(g, 3)}\\qquad w \\leftarrow w - \\eta\\,L'(w) = ${tx(w)} - ${tx(LS.eta, 1)} \\cdot ${txp(g, 3)} = ${tx(next)}\\)`;
    auto.textContent = LS.timer ? L({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : L({ tr: "▶ Otomatik", en: "▶ Run" });
    const steps = LS.trail.length;
    const lastJump = steps ? Math.abs(LS.trail.at(-1) - w) : 0;
    let text = L({ tr: `Adım ${steps} · w = ${nf(w)} · L = ${nf(L0, 3)}`, en: `Step ${steps} · w = ${nf(w)} · L = ${nf(L0, 3)}` });
    let kind = "";
    if (steps && atMinimum()) { text += L({ tr: " · minimumda ✓ (eğim ≈ 0)", en: " · at the minimum ✓ (slope ≈ 0)" }); kind = "good"; }
    else if (steps && flat()) {
      text += L({ tr: " · eğim ≈ 0 ama burası minimum değil: σ doymuş, adımlar artık w'yi oynatamıyor", en: " · slope ≈ 0 but this is not the minimum: σ is saturated and the steps no longer move w" }); kind = "bad";
    } else if (steps >= LS_STEPS) {
      text += L({ tr: ` · ${LS_STEPS} adım doldu, minimuma henüz varmadı`, en: ` · ${LS_STEPS} steps used, the minimum is not reached yet` }); kind = "bad";
    }
    else if (steps && Math.sign(gradAt(LS.trail.at(-1))) !== Math.sign(g) && lastJump > 0.5) {
      text += L({ tr: " · η büyük: adım minimumun üstünden atladı (eğimin işareti değişti)", en: " · η is large: the step jumped over the minimum (the slope changed sign)" }); kind = "bad";
    } else if (!bce && w < -1 && steps > 5) {
      text += L({ tr: " · MSE burada çok düz: adımlar küçük", en: " · MSE is very flat here: tiny steps" }); kind = "bad";
    }
    setMsg(status, text, kind);
  }
  LS.update = update;
  redrawers.add(update);
  update();
  return host;
}

// =====================================================================
// Theory 4 · backpropagation, step by step, on a 2-2-1 network
// =====================================================================
const BP = { k: 0, ex: 2, eta: 0.5, p: null };
const resetBp = () => { BP.p = structuredClone(BACKPROP_START); BP.k = 0; };
resetBp();

/** Every number of one forward and backward pass. */
function bpCompute(p, x, y) {
  const z = p.W.map((row, j) => row[0] * x[0] + row[1] * x[1] + p.b[j]);
  const hh = z.map(sigma);
  const zo = p.v[0] * hh[0] + p.v[1] * hh[1] + p.c;
  const yh = sigma(zo);
  const loss = NET.bceLogit(zo, y);
  const dzo = yh - y;
  const gv = hh.map((hj) => dzo * hj);
  const gc = dzo;
  const dh = p.v.map((vj) => dzo * vj);
  const dz = dh.map((d, j) => d * hh[j] * (1 - hh[j]));
  const gW = dz.map((d) => [d * x[0], d * x[1]]);
  const gb = [...dz];
  return { x, y, z, h: hh, zo, yh, loss, dzo, gv, gc, dh, dz, gW, gb };
}
function bpUpdated(p, c, eta) {
  return {
    W: p.W.map((row, j) => row.map((w, i) => w - eta * c.gW[j][i])),
    b: p.b.map((b, j) => b - eta * c.gb[j]),
    v: p.v.map((v, j) => v - eta * c.gv[j]),
    c: p.c - eta * c.gc,
  };
}

/** The steps: [first step at which a quantity shows] and the text of each step. */
const BP_SHOW = { z: 1, h: 2, zo: 3, yh: 4, loss: 5, dzo: 6, gv: 7, dh: 8, dz: 9, gW: 10, upd: 11 };
function bpSteps(c, p, eta) {
  const n2 = bpUpdated(p, c, eta);
  const c2 = bpCompute(n2, c.x, c.y);
  const j2 = (f) => `${f(0)},\\qquad ${f(1)}`;
  return [
    { title: { tr: "Başlangıç: ağırlıklar ve örnek", en: "Start: the weights and the example" },
      tex: R`\mathbf x = (${c.x[0]},\ ${c.x[1]}),\quad y = ${c.y}`,
      why: { tr: "Oynat’a basın veya İleri ile tek adım gidin. Mavi oklar tahmine, turuncu oklar gradyanlara giden yolu gösterir. Uygula’ya basana kadar ağırlıklar sabit kalır.", en: "Press Play or take one step with Next. Blue arrows trace the prediction and orange arrows trace the gradients. The weights stay fixed until you press Apply." } },
    { title: { tr: "İleri 1: gizli nöronların toplamı", en: "Forward 1: the hidden neurons' sums" },
      tex: j2((j) => R`z_${j + 1} = w_{${j + 1}1}x_1 + w_{${j + 1}2}x_2 + b_${j + 1} = ${tx(c.z[j], 3)}`),
      why: { tr: "Her gizli nöron, perceptron gibi, girdilerin ağırlıklı toplamını alır.", en: "Each hidden neuron takes the weighted sum of the inputs, like a perceptron." } },
    { title: { tr: "İleri 2: gizli nöronların çıktısı", en: "Forward 2: the hidden neurons' outputs" },
      tex: j2((j) => R`h_${j + 1} = \sigma(z_${j + 1}) = ${tx(c.h[j], 3)}`),
      why: { tr: "Sigmoid toplamı 0 ile 1 arasına sıkıştırır.", en: "The sigmoid squeezes the sum between 0 and 1." } },
    { title: { tr: "İleri 3: çıktı nöronunun toplamı", en: "Forward 3: the output neuron's sum" },
      tex: R`z_o = v_1 h_1 + v_2 h_2 + c = ${tx(p.v[0])}\cdot ${tx(c.h[0], 3)} + ${txp(p.v[1])}\cdot ${tx(c.h[1], 3)} + ${tx(p.c)} = ${tx(c.zo, 3)}`,
      why: { tr: "Çıktı nöronunun girdileri gizli nöronların çıktılarıdır.", en: "The output neuron's inputs are the hidden neurons' outputs." } },
    { title: { tr: "İleri 4: tahmin", en: "Forward 4: the prediction" },
      tex: R`\hat y = \sigma(z_o) = ${tx(c.yh, 3)}`,
      why: { tr: "Ağın cevabı: sınıf 1 olma olasılığı.", en: "The network's answer: the probability of class 1." } },
    { title: { tr: "Kayıp", en: "The loss" },
      tex: R`L = -\big[y\ln\hat y + (1-y)\ln(1-\hat y)\big] = -\ln ${tx(c.y ? c.yh : 1 - c.yh, 3)} = ${tx(c.loss, 3)}`,
      why: { tr: "Doğru cevaba verilen olasılık ne kadar küçükse kayıp o kadar büyük. Şimdi geriye dönüyoruz.", en: "The smaller the probability given to the right answer, the larger the loss. Now we go back." } },
    { title: { tr: "Geri 1: çıktı nöronunun hatası", en: "Backward 1: the output neuron's error" },
      tex: R`\delta_o = \frac{\partial L}{\partial z_o} = \hat y - y = ${tx(c.yh, 3)} - ${c.y} = ${tx(c.dzo, 3)}`,
      why: c.dzo < 0
        ? { tr: R`Çapraz entropi ile sigmoid birlikte bu kadar basit bir türev verir (Matematik, 3. kısım). Negatif: \(z_o\) büyürse kayıp azalır.`, en: R`Cross-entropy and the sigmoid together give this simple derivative (Math, section 3). Negative: if \(z_o\) grows, the loss falls.` }
        : { tr: R`Çapraz entropi ile sigmoid birlikte bu kadar basit bir türev verir (Matematik, 3. kısım). Pozitif: \(z_o\) küçülürse kayıp azalır.`, en: R`Cross-entropy and the sigmoid together give this simple derivative (Math, section 3). Positive: if \(z_o\) shrinks, the loss falls.` } },
    { title: { tr: "Geri 2: çıktı ağırlıklarının gradyanı", en: "Backward 2: the gradients of the output weights" },
      tex: R`\frac{\partial L}{\partial v_j} = \delta_o\, h_j:\quad ${tx(c.gv[0], 3)},\ \ ${tx(c.gv[1], 3)}\qquad \frac{\partial L}{\partial c} = \delta_o = ${tx(c.gc, 3)}`,
      why: { tr: "Bir ağırlığın gradyanı = girdisi × hedef nöronun δ'sı. Büyük bir girdiden gelen ağırlık kaybı daha çok etkiler.", en: "A weight's gradient = its input × the δ of the neuron it feeds. A weight with a large input affects the loss more." } },
    { title: { tr: "Geri 3: hata gizli nöronlara geçer", en: "Backward 3: the error reaches the hidden neurons" },
      tex: j2((j) => R`\frac{\partial L}{\partial h_${j + 1}} = \delta_o\, v_${j + 1} = ${tx(c.dh[j], 3)}`),
      why: { tr: "Bu, geri yayılımın kalbi: gizli nöronun 'doğru cevabı' yok, ama kayba katkısı çıktı ağırlığı üzerinden ölçülebilir.", en: "This is the heart of backpropagation: a hidden neuron has no 'right answer', but its effect on the loss can be measured through the output weight." } },
    { title: { tr: "Geri 4: gizli nöronların hatası", en: "Backward 4: the hidden neurons' errors" },
      tex: j2((j) => R`\delta_${j + 1} = \frac{\partial L}{\partial h_${j + 1}}\, h_${j + 1}(1-h_${j + 1}) = ${tx(c.dz[j], 4)}`),
      why: { tr: "Zincir kuralı: sigmoid'in eğimiyle çarp. σ'(z) = σ(z)(1 − σ(z)) en fazla 0,25: ağırlıklar büyük değilse hata geriye giderken küçülür.", en: "The chain rule: multiply by the sigmoid's slope. σ'(z) = σ(z)(1 − σ(z)) is at most 0.25: if the weights are not large, the error shrinks as it goes back." } },
    { title: { tr: "Geri 5: gizli ağırlıkların gradyanı", en: "Backward 5: the gradients of the hidden weights" },
      tex: R`\frac{\partial L}{\partial w_{ji}} = \delta_j\, x_i:\quad ${tx(c.gW[0][0], 4)},\ ${tx(c.gW[0][1], 4)},\ ${tx(c.gW[1][0], 4)},\ ${tx(c.gW[1][1], 4)}`,
      why: { tr: "Her ağırlık için ilgili girdiyi δ ile çarpın. Girdi sıfırsa gradyan da sıfırdır. Bias için çarpan her zaman 1’dir. Sıfır girdilerle bile bias değişebilir.", en: "For each weight multiply its input by δ. A zero input gives a zero gradient. A bias always has a multiplier of 1, so it can change even with zero inputs." } },
    { title: { tr: "Güncellemeyi önizle", en: "Preview the update" },
      tex: R`\theta \leftarrow \theta - \eta\,\frac{\partial L}{\partial \theta}\ \ (\eta = ${tx(eta, 1)}):\qquad \hat y = ${tx(c.yh, 3)} \to ${tx(c2.yh, 3)},\quad L = ${tx(c.loss, 3)} \to ${tx(c2.loss, 3)}`,
      why: { tr: "Her parametrenin eski değerinden öğrenme oranı ile gradyanının çarpımını çıkarın. Son sütun bu değişiklikleri birlikte uygularsanız alacağınız değerleri gösterir.", en: "For each parameter subtract its gradient times the learning rate from its old value. The final column previews what you would get by applying all these changes together." } },
  ];
}

function buildBackpropDemo() {
  const host = h("div", { class: "pc-demo" });
  const exSeg = segmented(XOR.map((d, i) => [String(i), `x = (${d.x[0]}, ${d.x[1]}), y = ${d.y}`]), String(BP.ex),
    (v) => { BP.ex = Number(v); player.go(0); }, L({ tr: "Örnek", en: "Example" }));
  exSeg.classList.add("seg-wrap");
  const diagram = h("div", { class: "ml-bp-diagram" });
  const stepTitle = h("div", { class: "ml-bp-title" });
  const texBox = h("div", { class: "pc-live ml-bp-tex" });
  const why = h("p", { class: "m-why" });
  const comparison = h("p", { class: "m-why", id: "ml-bp-comparison" });
  const apply = button(L({ tr: "Uygula ve yeni tur", en: "Apply and go again" }));
  const reset = button(L({ tr: "İlk ağırlıklara dön", en: "Restore initial weights" }));
  const table = h("div", { class: "ml-bp-table" });
  const player = stepPlayer({ id: "ml-bp-steps", count: BP_SHOW.upd + 1, initial: BP.k, interval: 3600, paint: update });
  const bpLegend = h("div", { class: "pc-legend" },
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch", style: "background:var(--series-1)" }), L({ tr: "İleri değerler / pozitif ağırlık", en: "Forward values / positive weight" })),
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch", style: "background:var(--series-2)" }), L({ tr: "Geri gradyanlar / negatif ağırlık", en: "Backward gradients / negative weight" })));
  host.append(h("div", { class: "t-controls" }, exSeg), diagram, bpLegend,
    player.element, h("div", { class: "ml-bp-step" }, stepTitle, texBox, why, comparison),
    h("div", { class: "t-controls" }, apply, reset), table);
  apply.addEventListener("click", () => {
    const d = XOR[BP.ex];
    BP.p = bpUpdated(BP.p, bpCompute(BP.p, d.x, d.y), BP.eta);
    player.go(0);
    player.element.querySelector(".step-play").focus({ preventScroll: true });
  });
  reset.addEventListener("click", () => { resetBp(); player.go(0); });

  function update(index) {
    BP.k = index;
    const d = XOR[BP.ex];
    const c = bpCompute(BP.p, d.x, d.y);
    const steps = bpSteps(c, BP.p, BP.eta);
    const s = steps[BP.k];
    stepTitle.textContent = L(s.title);
    texBox.textContent = `\\(\\displaystyle ${s.tex}\\)`;
    why.innerHTML = termify(L(s.why));
    apply.hidden = BP.k !== BP_SHOW.upd;
    comparison.hidden = apply.hidden;
    if (!comparison.hidden) {
      const next = bpUpdated(BP.p, c, BP.eta);
      const mean = (p) => XOR.reduce((sum, { x, y }) => sum + bpCompute(p, x, y).loss, 0) / XOR.length;
      const single = `${nf(c.loss, 3)} → ${nf(bpCompute(next, d.x, d.y).loss, 3)}`;
      const all = `${nf(mean(BP.p), 3)} → ${nf(mean(next), 3)}`;
      comparison.textContent = L({
        tr: `Seçili örneğin kaybı ${single}. Dört XOR örneğinin ortalama kaybı ${all}. Tek örnekteki iyileşme, ortalamanın da düşeceğini garanti eder mi?`,
        en: `Selected example loss ${single}. Mean loss over all four XOR examples ${all}. Does improving one example guarantee a lower mean?`,
      });
    }
    diagram.replaceChildren(bpDiagram(c, BP.p, BP.k));
    table.replaceChildren(bpTable(c, BP.p, BP.k));
  }
  return host;
}

function bpDiagram(c, p, k) {
  const show = (key) => k >= BP_SHOW[key];
  const active = {
    1: ["h1", "h2"], 2: ["h1", "h2"], 3: ["o"], 4: ["o"], 5: ["L"], 6: ["o"], 7: ["o"], 8: ["h1", "h2"], 9: ["h1", "h2"], 10: ["h1", "h2"], 11: [],
  }[k] || [];
  const pos = { x1: [52, 70], x2: [52, 200], h1: [222, 70], h2: [222, 200], o: [392, 135], L: [496, 135] };
  const root = svg("svg", { viewBox: "0 0 540 270", class: "ml-net-svg ml-bp-svg", role: "img", "aria-label": L({ tr: "Geri yayılım şeması", en: "Backpropagation diagram" }) });
  // The loss reaches each hidden unit through its own output weight. Show both
  // paths explicitly, and stop at the weight when computing its gradient.
  const flow = (a, b, back, t = back ? 0.28 : 0.72) => {
    const [x, y] = pos[a];
    const dx = pos[b][0] - x, dy = pos[b][1] - y;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI + (back ? 180 : 0);
    const color = back ? "var(--series-2)" : "var(--series-1)";
    root.append(svg("path", { "data-flow": back ? "backward" : "forward",
      transform: `translate(${x + t * dx} ${y + t * dy}) rotate(${angle})`,
      d: "M -10 -6 L 4 0 L -10 6 Z", fill: color, stroke: "var(--surface)", "stroke-width": 1.5 }));
  };
  const edge = (a, b, w, gradient, at) => {
    const [x1, y1] = pos[a];
    const [x2, y2] = pos[b];
    root.append(svg("line", { x1, y1, x2, y2, class: `ml-edge ${w >= 0 ? "pos" : "neg"}`, style: `stroke-width:${(1.2 + Math.min(3, Math.abs(w) * 2)).toFixed(1)}px` }));
    const lx = x1 + (x2 - x1) * at;
    const ly = y1 + (y2 - y1) * at;
    root.append(svgText(lx, ly - 6, nf(w), "ml-edge-label", "middle"));
    if (gradient != null) root.append(svgText(lx, ly + 13, nf(gradient, 3), "ml-grad", "middle"));
    if (k === (b === "o" ? BP_SHOW.zo : BP_SHOW.z)) flow(a, b, false);
    if (k === (b === "o" ? BP_SHOW.gv : BP_SHOW.gW)) flow(a, b, true, at + 0.06);
    if (k === BP_SHOW.dh && b === "o") flow(a, b, true);
  };
  const gW = show("gW") ? c.gW : null;
  const gv = show("gv") ? c.gv : null;
  edge("x1", "h1", p.W[0][0], gW?.[0][0], 0.6); edge("x2", "h1", p.W[0][1], gW?.[0][1], 0.27);
  edge("x1", "h2", p.W[1][0], gW?.[1][0], 0.27); edge("x2", "h2", p.W[1][1], gW?.[1][1], 0.6);
  edge("h1", "o", p.v[0], gv?.[0], 0.5); edge("h2", "o", p.v[1], gv?.[1], 0.5);
  root.append(svg("line", { x1: pos.o[0] + 26, y1: 135, x2: pos.L[0] - 22, y2: 135, class: "ml-edge" }));
  if (k === BP_SHOW.loss) flow("o", "L", false, 0.60);
  if (k === BP_SHOW.dzo) flow("o", "L", true, 0.44);
  const node = (key, label, above, below, bias) => {
    const [x, y] = pos[key];
    const r = key === "L" ? 20 : 26;
    root.append(svg("circle", { cx: x, cy: y, r, class: `ml-node${active.includes(key) ? " active" : ""}` }),
      svgText(x, bias == null ? y + 5 : y + 1, label, "ml-node-label", "middle"));
    if (bias != null) root.append(svgText(x, y + 16, bias, "ml-bias", "middle"));
    above.forEach((t, i) => root.append(svgText(x, y - r - 8 - (above.length - 1 - i) * 15, t, "ml-val", "middle")));
    below.forEach((t, i) => root.append(svgText(x, y + r + 16 + i * 15, t, "ml-grad", "middle")));
  };
  node("x1", "x₁", [`${c.x[0]}`], []);
  node("x2", "x₂", [`${c.x[1]}`], []);
  for (const j of [0, 1]) {
    const above = [];
    if (show("z")) above.push(`z = ${nf(c.z[j], 2)}`);
    if (show("h")) above.push(`h = ${nf(c.h[j], 2)}`);
    const below = [];
    if (show("dh")) below.push(`∂L/∂h = ${nf(c.dh[j], 3)}`);
    if (show("dz")) below.push(`δ = ${nf(c.dz[j], 4)}`);
    node(`h${j + 1}`, `h${j ? "₂" : "₁"}`, above, below, `b = ${nf(p.b[j])}`);
  }
  const oAbove = [];
  if (show("zo")) oAbove.push(`z = ${nf(c.zo, 2)}`);
  if (show("yh")) oAbove.push(`ŷ = ${nf(c.yh, 3)}`);
  node("o", "ŷ", oAbove, show("dzo") ? [`δ = ${nf(c.dzo, 3)}`] : [], `c = ${nf(p.c)}`);
  node("L", "L", show("loss") ? [nf(c.loss, 3)] : [], []);
  return root;
}

function bpTable(c, p, k) {
  const upd = k >= BP_SHOW.upd ? bpUpdated(p, c, BP.eta) : null;
  const rows = [
    ["w₁₁", p.W[0][0], k >= BP_SHOW.gW ? c.gW[0][0] : null, upd?.W[0][0]],
    ["w₁₂", p.W[0][1], k >= BP_SHOW.gW ? c.gW[0][1] : null, upd?.W[0][1]],
    ["b₁", p.b[0], k >= BP_SHOW.gW ? c.gb[0] : null, upd?.b[0]],
    ["w₂₁", p.W[1][0], k >= BP_SHOW.gW ? c.gW[1][0] : null, upd?.W[1][0]],
    ["w₂₂", p.W[1][1], k >= BP_SHOW.gW ? c.gW[1][1] : null, upd?.W[1][1]],
    ["b₂", p.b[1], k >= BP_SHOW.gW ? c.gb[1] : null, upd?.b[1]],
    ["v₁", p.v[0], k >= BP_SHOW.gv ? c.gv[0] : null, upd?.v[0]],
    ["v₂", p.v[1], k >= BP_SHOW.gv ? c.gv[1] : null, upd?.v[1]],
    ["c", p.c, k >= BP_SHOW.gv ? c.gc : null, upd?.c],
  ];
  const head = h("tr", {}, ...[L({ tr: "Parametre", en: "Parameter" }), L({ tr: "Değer", en: "Value" }), "∂L/∂θ", L({ tr: "Yeni değer", en: "New value" })].map((t) => h("th", { text: t })));
  const body = rows.map(([name, v, g, n]) => h("tr", {}, h("td", { text: name }), h("td", { class: "num", text: nf(v, 3) }),
    h("td", { class: "num ml-grad-cell", text: g == null ? "" : nf(g, 4) }), h("td", { class: "num", text: n == null ? "" : nf(n, 3) })));
  return h("table", { class: "pc-table" }, h("thead", {}, head), h("tbody", {}, ...body));
}

// =====================================================================
// Theory 5 · how many neurons: fitting a curve with H tanh neurons
// =====================================================================
const TARGETS = {
  wave: { name: { tr: "Dalga", en: "Wave" }, f: (x) => Math.sin(3 * x) * 0.9 + 0.2 * x },
  step: { name: { tr: "Basamak", en: "Step" }, f: (x) => (x > 0.1 ? 0.8 : -0.8) },
  bump: { name: { tr: "Tepe", en: "Bump" }, f: (x) => 1.6 * Math.exp(-(x * x) / 0.06) - 0.6 },
  abs: { name: { tr: "Mutlak değer", en: "Absolute value" }, f: (x) => 2 * Math.abs(x) - 1 },
};
const CP = { target: "wave", hidden: 1, net: null, state: {}, timer: 0, parts: true };
const CP_X = Array.from({ length: 41 }, (_, i) => -1 + i * 0.05);
const CP_MAX = 3000;
const cpData = () => CP_X.map((x) => ({ x: [x], y: TARGETS[CP.target].f(x) }));
function resetCapacity() {
  CP.net = NET.create([1, CP.hidden, 1], { act: "tanh", out: "linear", rand: seeded(11 + CP.hidden) });
  // spread the first guesses over the interval: steeper slopes, centres between −1 and 1
  CP.net.layers[0].W.forEach((row, j) => { row[0] *= 3; CP.net.layers[0].b[j] = (j / Math.max(1, CP.hidden - 1) * 2 - 1) * Math.abs(row[0]) * 0.8; });
  CP.state = {};
}
resetCapacity();

function buildCapacityDemo() {
  const host = h("div", { class: "pc-demo" });
  const stage = h("div", { class: "pc-stage" });
  const graph = createGraph(stage, { x: [-1.05, 1.05], y: [-1.6, 1.6], xTicks: [-1, -0.5, 0, 0.5, 1], yTicks: [-1, 0, 1], xName: "x", yName: "y",
    label: L({ tr: "Ağın çıktısı ve hedef eğri", en: "The network's output and the target curve" }) });
  const targetSeg = segmented(Object.entries(TARGETS).map(([k, t]) => [k, L(t.name)]), CP.target, (v) => { CP.target = v; restart(); }, L({ tr: "Hedef", en: "Target" }));
  const hidden = slider(L({ tr: "Gizli nöron H", en: "Hidden neurons H" }), { min: 1, max: 12, step: 1, value: CP.hidden, fmt: (v) => fmtNum(v, 0), onInput: (v) => { CP.hidden = v; restart(); } });
  const parts = h("input", { type: "checkbox" });
  parts.checked = CP.parts;
  parts.addEventListener("change", () => { CP.parts = parts.checked; update(); });
  const play = button("", "btn primary");
  const status = msg("");
  const legend = h("div", { class: "legend" },
    h("span", { class: "legend-item" }, h("span", { class: "key-line muted dashed" }), L({ tr: "hedef", en: "target" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-line s1" }), L({ tr: "ağın çıktısı", en: "network output" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-line thin" }), L({ tr: "nöronların katkıları", en: "neurons' contributions" })));
  host.append(h("div", { class: "t-controls" }, targetSeg), h("div", { class: "t-controls" }, hidden),
    stage, legend, h("div", { class: "t-controls" }, play, h("label", { class: "pg-check" }, parts, L({ tr: "Nöronların katkılarını göster", en: "Show the neurons' contributions" }))), status);

  function restart() {
    const was = Boolean(CP.timer);
    CP.timer = stop(CP.timer);
    resetCapacity();
    if (was) start();
    update();
  }
  function start() {
    if (CP.net.epoch >= CP_MAX) resetCapacity();
    const data = cpData();
    CP.timer = every(30, () => {
      for (let k = 0; k < 25; k++) NET.trainEpoch(CP.net, data, { lr: 0.03, loss: "mse", optimizer: "adam", state: CP.state });
      if (CP.net.epoch >= CP_MAX) CP.timer = stop(CP.timer);
      update();
    });
  }
  play.addEventListener("click", () => {
    if (CP.timer) CP.timer = stop(CP.timer); else start();
    update();
  });

  function update() {
    const n = CP.net;
    const [L1, L2] = n.layers;
    const tgt = TARGETS[CP.target].f;
    const palette = ["--series-1", "--series-2", "--series-3", "--critical", "--accent-strong", "--muted"].map(cssVar);
    const curves = [];
    if (CP.parts) {
      L1.W.forEach((row, j) => curves.push({ f: (x) => L2.W[0][j] * Math.tanh(row[0] * x + L1.b[j]), color: palette[j % palette.length], width: 1.2 }));
    }
    curves.push({ f: tgt, color: COLORS.muted, width: 2, dash: true });
    curves.push({ f: (x) => NET.predict(n, [x]), color: COLORS.lineB, width: 3 });
    graph.draw({ curves, points: CP_X.filter((_, i) => i % 2 === 0).map((x) => ({ x, y: tgt(x), r: 2.5, color: COLORS.text2 })) });
    play.textContent = CP.timer ? L({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : L({ tr: "▶ Eğit", en: "▶ Train" });
    const mse = NET.lossOf(n, cpData(), "mse") * 2;
    const good = mse < 0.005;
    setMsg(status, L({ tr: `H = ${CP.hidden} nöron (${NET.paramCount([1, CP.hidden, 1])} parametre) · başlangıç tohumu ${11 + CP.hidden} · epoch ${n.epoch}/${CP_MAX} · eğitim noktalarında ortalama kare hata ${nf(mse, 4)}`,
      en: `H = ${CP.hidden} neurons (${NET.paramCount([1, CP.hidden, 1])} parameters) · initial seed ${11 + CP.hidden} · epoch ${n.epoch}/${CP_MAX} · mean squared error on training points ${nf(mse, 4)}` }),
      n.epoch >= CP_MAX ? (good ? "good" : "bad") : "");
  }
  CP.update = update;
  redrawers.add(update);
  update();
  return host;
}

// =====================================================================
// Theory 6 · memorizing or generalizing: training and validation error (overfit.ts)
// =====================================================================
const OV = { hidden: 2, data: 1, run: null, timer: 0 };
OV.run = startOverfit(OV.hidden, OV.data);

function buildGeneralDemo() {
  const host = h("div", { class: "pc-demo" });
  const stage = h("div", { class: "pc-stage" });
  const graph = createGraph(stage, { x: [-1.05, 1.05], y: [-1.6, 1.6], xTicks: [-1, -0.5, 0, 0.5, 1], yTicks: [-1, 0, 1], xName: "x", yName: "y",
    label: L({ tr: "Eğitim ve doğrulama noktaları, ağın çıktısı", en: "Training and validation points, and the network's output" }) });
  const sizes = segmented(OVERFIT.sizes.map((n) => [String(n), L({ tr: `${n} nöron`, en: `${n} neurons` })]), String(OV.hidden),
    (v) => { OV.hidden = Number(v); restart(); }, L({ tr: "Gizli nöron sayısı", en: "Number of hidden neurons" }));
  const play = button("", "btn primary");
  const again = button(L({ tr: "Baştan", en: "Restart" }));
  const other = button(L({ tr: "Başka veri", en: "Other data" }));
  const status = msg("");
  const legend = h("div", { class: "legend" },
    h("span", { class: "legend-item" }, h("span", { class: "key-dot" }), L({ tr: "eğitim noktası", en: "training point" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-dot hollow" }), L({ tr: "doğrulama noktası", en: "validation point" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-line muted dashed" }), L({ tr: "gerçek eğri", en: "true curve" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-line s1" }), L({ tr: "ağın çıktısı", en: "network output" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-line s3" }), L({ tr: "en iyi doğrulama anı (eğitim bitince)", en: "best validation moment (when training ends)" })));
  const chart = chartHost(190);
  const errLegend = h("div", { class: "legend" },
    h("span", { class: "legend-item" }, h("span", { class: "key-line s1" }), L({ tr: "eğitim hatası", en: "training error" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-line s2" }), L({ tr: "doğrulama hatası", en: "validation error" })),
    h("span", { class: "legend-item" }, h("span", { class: "key-dot" }), L({ tr: "en düşük doğrulama epoch'u", en: "lowest validation epoch" })));
  host.append(h("div", { class: "t-controls" }, sizes), stage, legend,
    h("div", { class: "mini-title", text: L({ tr: "Ortalama kare hata (epoch'a göre)", en: "Mean squared error (by epoch)" }) }), chart, errLegend,
    h("div", { class: "t-controls" }, play, again, other), status);

  function restart() {
    const was = Boolean(OV.timer);
    OV.timer = stop(OV.timer);
    OV.run = startOverfit(OV.hidden, OV.data);
    if (was) start();
    update();
  }
  function start() {
    if (OV.run.net.epoch >= OVERFIT.epochs) OV.run = startOverfit(OV.hidden, OV.data);
    OV.timer = every(30, () => {
      advanceOverfit(OV.run, 20);
      if (OV.run.net.epoch >= OVERFIT.epochs) OV.timer = stop(OV.timer);
      update();
    });
  }
  play.addEventListener("click", () => {
    if (OV.timer) OV.timer = stop(OV.timer); else start();
    update();
  });
  again.addEventListener("click", restart);
  other.addEventListener("click", () => { OV.data = (OV.data % 3) + 1; restart(); });

  function update() {
    const run = OV.run;
    const done = run.net.epoch >= OVERFIT.epochs;
    const curves = [{ f: truth, color: COLORS.muted, width: 2, dash: true }];
    if (done && run.best.epoch < run.net.epoch) curves.push({ f: (x) => NET.predict(run.best.net, [x]), color: COLORS.one, width: 1.8 });
    curves.push({ f: (x) => NET.predict(run.net, [x]), color: COLORS.lineB, width: 3 });
    graph.draw({
      curves,
      points: [
        ...run.val.map((p) => ({ x: p.x[0], y: p.y, r: 2.6, hollow: true, color: COLORS.muted })),
        ...run.train.map((p) => ({ x: p.x[0], y: p.y, r: 4, color: COLORS.text })),
      ],
    });
    const n = OVERFIT.epochs / OVERFIT.every + 1;
    const epochAt = (i) => (i - 1) * OVERFIT.every;
    const peak = Math.max(0.3, ...run.history.map((p) => Math.max(p.train, p.val)));
    const top = Math.min(1.0, Math.ceil(peak * 10) / 10);
    const yStep = top <= 0.4 ? 0.1 : 0.2;
    const at = (v) => Math.min(v, top);
    const bestIndex = run.history.findIndex((p) => p.epoch === run.best.epoch) + 1;
    lineChart(chart, {
      label: L({ tr: "Eğitim ve doğrulama hatası", en: "Training and validation error" }),
      empty: "",
      x: { min: 1, max: n, ticks: [0, 1000, 2000, 3000, 4000].map((e) => ({ v: e / OVERFIT.every + 1, label: fmtNum(e, 0) })) },
      y: { min: 0, max: top, ticks: linearTicks(0, top, yStep, (v) => fmtNum(v, 1)) },
      series: [
        { points: run.history.map((p, i) => [i + 1, at(p.train)]), color: "var(--series-1)" },
        { points: run.history.map((p, i) => [i + 1, at(p.val)]), color: "var(--series-2)" },
        ...(run.best.epoch > 0 ? [{ points: [[bestIndex, at(run.best.val)]], color: "var(--text-2)", markers: true, hoverDot: false }] : []),
      ],
      tooltip: (i) => ({
        title: `Epoch ${epochAt(i + 1)}`,
        rows: [
          { value: nf(run.history[i].train, 3), label: L({ tr: "eğitim hatası", en: "training error" }), color: "var(--series-1)" },
          { value: nf(run.history[i].val, 3), label: L({ tr: "doğrulama hatası", en: "validation error" }), color: "var(--series-2)" },
        ],
      }),
    });
    play.textContent = OV.timer ? L({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : L({ tr: "▶ Eğit", en: "▶ Train" });
    const last = run.history.at(-1);
    const rose = done && last.val > run.best.val * 1.2;
    const params = NET.paramCount([1, OV.hidden, 1]);
    setMsg(status, L({
      tr: `${OV.hidden} nöron (${params} parametre, ${run.train.length} eğitim noktası) · epoch ${run.net.epoch} · eğitim hatası ${nf(last.train, 3)} · doğrulama hatası ${nf(last.val, 3)} · en düşük doğrulama hatası ${nf(run.best.val, 3)} (epoch ${run.best.epoch})${done ? (rose ? " · aşırı uyum: doğrulama hatası en düşük değerinden yükseldi" : " · iki hata birbirine yakın kaldı") : ""}`,
      en: `${OV.hidden} neurons (${params} parameters, ${run.train.length} training points) · epoch ${run.net.epoch} · training error ${nf(last.train, 3)} · validation error ${nf(last.val, 3)} · lowest validation error ${nf(run.best.val, 3)} (epoch ${run.best.epoch})${done ? (rose ? " · overfitting: the validation error rose from its lowest" : " · the two errors stayed close") : ""}`,
    }), done ? (rose ? "bad" : "good") : "");
  }
  OV.update = update;
  redrawers.add(update);
  update();
  return host;
}

// =====================================================================
// Theory 7 · an MLP on images: shift a digit by one pixel
// =====================================================================
const DIGIT = [
  "..............",
  "..............",
  "...########...",
  "...########...",
  ".........##...",
  "........##....",
  ".......##.....",
  "......##......",
  "......##......",
  ".....##.......",
  ".....##.......",
  "....##........",
  "..............",
  "..............",
];
const GN = DIGIT.length;
const IM = { dx: 0, dy: 0 };
const pixel = (r, c, dx = 0, dy = 0) => {
  const rr = r - dy;
  const cc = c - dx;
  return rr >= 0 && rr < GN && cc >= 0 && cc < GN && DIGIT[rr][cc] === "#" ? 1 : 0;
};

function buildPixelSwap() {
  const swapPixels = h("input", { type: "checkbox" });
  const swapColumns = h("input", { type: "checkbox" });
  const result = h("output", { role: "status", id: "ml-pixel-swap-value" });
  function update() {
    const x = swapPixels.checked ? [0, 1] : [1, 0];
    const w = swapColumns.checked ? [-0.4, 0.8] : [0.8, -0.4];
    const z = w[0] * x[0] + w[1] * x[1] + 0.1;
    result.textContent = `x = (${x.join("; ")}) · w = (${w.map((value) => nf(value, 1)).join("; ")}) · z = ${nf(z, 1)} · ŷ = ${nf(sigma(z), 3)}`;
  }
  swapPixels.addEventListener("change", update);
  swapColumns.addEventListener("change", update);
  update();
  return h("details", { id: "ml-pixel-swap" },
    h("summary", { text: L({ tr: "İki piksel ve iki ağırlık sütunu", en: "Two pixels and two weight columns" }) }),
    h("p", { class: "sub", text: L({ tr: "Bu küçük nöronda b = 0,1. Önce yalnızca iki pikselin yerini, ardından ağırlık sütunlarının yerini değiştirin. İlk çıktı hangi adımda geri geliyor?", en: "For this small neuron b = 0.1. Swap the pixels first, then move the two weight columns as well. When does the original output come back?" }) }),
    h("div", { class: "t-controls" },
      h("label", { class: "pg-check" }, swapPixels, L({ tr: "Piksellerin yerini değiştir", en: "Swap the pixels" })),
      h("label", { class: "pg-check" }, swapColumns, L({ tr: "Ağırlık sütunlarının yerini değiştir", en: "Swap the weight columns" }))),
    result);
}

function buildImageDemo() {
  const host = h("div", { class: "pc-demo" });
  const grid = h("div", { class: "ml-digit", style: `--n:${GN}`, role: "img", "aria-label": L({ tr: "Kaydırılan rakam", en: "The shifted digit" }) });
  const strips = h("div", { class: "ml-strips" });
  const status = msg("");
  const move = (dx, dy, label) => {
    const b = button(label);
    b.addEventListener("click", () => { IM.dx = clamp(IM.dx + dx, -3, 3); IM.dy = clamp(IM.dy + dy, -2, 2); update(); });
    return b;
  };
  const reset = button(L({ tr: "Yerine koy", en: "Put back" }));
  reset.addEventListener("click", () => { IM.dx = 0; IM.dy = 0; update(); });
  host.append(h("div", { class: "ml-image-row" }, grid,
    h("div", { class: "ml-arrows" }, move(0, -1, "↑"), h("div", {}, move(-1, 0, "←"), move(1, 0, "→")), move(0, 1, "↓"), reset)),
  h("div", { class: "mini-title", text: L({ tr: `MLP'nin gördüğü: ${GN * GN} sayılık vektör (satır satır)`, en: `What the MLP sees: a vector of ${GN * GN} numbers (row by row)` }) }),
  strips, status, buildPixelSwap());

  function strip(values, marks) {
    const row = h("div", { class: "ml-strip" });
    values.forEach((v, i) => row.append(h("span", { class: `${v ? "on" : ""}${marks?.[i] ? " changed" : ""}` })));
    return row;
  }
  function update() {
    const cells = [];
    const now = [];
    const orig = [];
    for (let r = 0; r < GN; r++) {
      for (let c = 0; c < GN; c++) {
        const v = pixel(r, c, IM.dx, IM.dy);
        const o = pixel(r, c);
        now.push(v);
        orig.push(o);
        cells.push(h("span", { class: `${v ? "on" : ""}${o && !v ? " ghost" : ""}` }));
      }
    }
    grid.replaceChildren(...cells);
    const changed = now.map((v, i) => v !== orig[i]);
    strips.replaceChildren(
      h("div", { class: "ml-strip-label", text: L({ tr: "Yerinde", en: "In place" }) }), strip(orig),
      h("div", { class: "ml-strip-label", text: L({ tr: `Kaydırılmış (${IM.dx >= 0 ? "+" : ""}${IM.dx}, ${IM.dy >= 0 ? "+" : ""}${IM.dy})`, en: `Shifted (${IM.dx >= 0 ? "+" : ""}${IM.dx}, ${IM.dy >= 0 ? "+" : ""}${IM.dy})` }) }), strip(now, changed));
    const ink = orig.filter(Boolean).length;
    const kept = orig.filter((v, i) => v && now[i]).length;
    const diff = changed.filter(Boolean).length;
    setMsg(status, IM.dx || IM.dy
      ? L({ tr: `${diff} girdi değişti. Mürekkepli ${ink} pikselden yalnızca ${kept} tanesi aynı yerde kaldı: MLP için bu, büyük ölçüde başka bir girdi.`, en: `${diff} inputs changed. Of the ${ink} inked pixels only ${kept} stayed in place: to an MLP this is largely a different input.` })
      : L({ tr: "Okları kullanarak rakamı kaydırın.", en: "Use the arrows to move the digit." }),
    IM.dx || IM.dy ? (kept / ink < 0.5 ? "bad" : "") : "");
  }
  update();
  return host;
}

// =====================================================================
// Theory tab: assembling the sections
// =====================================================================
function buildTheory() {
  const panel = $("#panel-theory");
  const I = TEXT.intro;
  const compare = h("div", { class: "pc-bio" }, h("div", { class: "mini-title", text: L(I.compare.title) }),
    h("dl", {}, ...I.compare.rows.flatMap(([a, b]) => [html("dt", {}, a), html("dd", {}, b)])));
  const fact = h("div", { role: "note", class: "tut-callout info" }, h("span", { class: "tut-callout-icon", text: "ℹ️", "aria-hidden": "true" }),
    h("div", {}, h("strong", { text: L(I.fact.title) }), html("p", {}, I.fact.text)));
  const introCard = h("div", { class: "card t-intro pc-intro", id: "ml-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: L(I.h) }), ...I.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, compare, fact));
  const A = TEXT.act;
  const Hd = TEXT.hidden;
  const Ls = TEXT.loss;
  const B = TEXT.backprop;
  const C = TEXT.capacity;
  const G = TEXT.general;
  const Im = TEXT.images;
  const inModel = (t) => html("div", { class: "in-model" }, t);
  panel.replaceChildren(
    introCard,
    card("ml-act", 1, A, [html("p", {}, A.p1), formula(R`\sigma(z) = \frac{1}{1 + e^{-z}} \qquad \sigma'(z) = \sigma(z)\,\big(1 - \sigma(z)\big)`), html("p", {}, A.p2), html("p", {}, A.p3a), html("p", {}, A.p3b), html("p", {}, A.p3c),
      html("p", { class: "sub" }, { tr: R`ReLU'nun \(z = 0\) köşesinde tek bir türevi yoktur. Bu dersteki hesap, geri yayılımda o noktada 0 kullanır.`, en: R`ReLU has a corner at \(z = 0\). This lesson uses a value of 0 for backpropagation at that point.` }),
      inModel(A.model)], buildActDemo()),
    card("ml-hidden", 2, Hd, [html("p", {}, Hd.p1), formula(R`h_j = \sigma(w_{j1}x_1 + w_{j2}x_2 + b_j) \qquad \hat y = \sigma(v_1 h_1 + v_2 h_2 + c)`), html("p", {}, Hd.p2), html("p", {}, Hd.p3), inModel(Hd.model)], buildHiddenDemo()),
    card("ml-loss", 3, Ls, [html("p", {}, Ls.p1), formula(R`L = -\big[\,y \ln \hat y + (1 - y)\ln(1 - \hat y)\,\big]`), html("p", {}, Ls.p2), html("p", {}, Ls.p3), inModel(Ls.model), html("div", { class: "in-model" }, Ls.softmaxBridge)], buildLossDemo()),
    card("ml-backprop", 4, B, [html("p", {}, B.p1), formula(R`\frac{\partial L}{\partial w_{11}} = \frac{\partial L}{\partial \hat y}\cdot\frac{\partial \hat y}{\partial z_o}\cdot\frac{\partial z_o}{\partial h_1}\cdot\frac{\partial h_1}{\partial z_1}\cdot\frac{\partial z_1}{\partial w_{11}}`),
      formula(L({ tr: R`= \underbrace{(\hat y - y)}_{\text{Geri 1}}\cdot\underbrace{v_1}_{\text{Geri 3}}\cdot\underbrace{h_1(1 - h_1)}_{\text{Geri 4}}\cdot\underbrace{x_1}_{\text{Geri 5}}`,
        en: R`= \underbrace{(\hat y - y)}_{\text{Backward 1}}\cdot\underbrace{v_1}_{\text{Backward 3}}\cdot\underbrace{h_1(1 - h_1)}_{\text{Backward 4}}\cdot\underbrace{x_1}_{\text{Backward 5}}` })), html("p", {}, B.p2), html("p", {}, B.p3), inModel(B.model)], buildBackpropDemo()),
    card("ml-capacity", 5, C, [html("p", {}, C.p1), formula(R`\hat y(x) = c + \sum_{j=1}^{H} v_j \tanh(w_j x + b_j)`), html("p", {}, C.p2), html("p", {}, C.p3), inModel(C.model)], buildCapacityDemo()),
    card("ml-general", 6, G, [html("p", {}, G.p1), html("p", {}, G.p2), html("p", {}, G.p3), html("p", {}, G.try), inModel(G.model)], buildGeneralDemo()),
    card("ml-images", 7, Im, [html("p", {}, Im.p1), html("p", {}, Im.p2), html("p", {}, Im.p3), inModel(Im.model), html("p", {}, Im.recap),
      h("div", { class: "chapter-next-actions" },
        h("a", { href: "#deneme", class: "btn small", "data-go": "play:", text: L({ tr: "Deneme alanında kendin dene →", en: "Try it in the Playground →" }) }),
        h("a", { href: "#alistirma", class: "btn small", "data-go": "practice:", text: L({ tr: "Alıştırmalarla pekiştir →", en: "Test yourself in Practice →" }) })),
      nextChapterCard()], buildImageDemo()));
}

// =====================================================================
// Playground: train a network on 2-D data and look inside it
// =====================================================================
const PG = {
  preset: "circle", dataSeed: 1, weightSeed: 1, data: [], cls: 1, layers: 1, width: 4, act: "tanh", lrIndex: 4, speedIndex: 2,
  net: null, history: [], running: false, raf: 0, focus: null, final: null, sharedStart: false, invalidLoss: false,
};
const LRS = [0.003, 0.01, 0.03, 0.1, 0.3, 1, 3];
const SPEEDS = [1, 5, 20, 60, 200];
const PRESETS = ["xor", "circle", "moons", "spiral", "blobs", "noisy", "empty"];
const presetName = (k) => L({
  xor: { tr: "XOR", en: "XOR" }, circle: { tr: "Daire", en: "Circle" }, moons: { tr: "İki hilal", en: "Two moons" },
  spiral: { tr: "Spiral", en: "Spiral" }, blobs: { tr: "İki küme", en: "Two blobs" }, noisy: { tr: "Gürültülü", en: "Noisy" }, empty: { tr: "Boş", en: "Empty" }, custom: { tr: "Özel", en: "Custom" },
}[k]);

const trainPoints = () => PG.data.filter((p) => !p.validation);
const validationPoints = () => PG.data.filter((p) => p.validation);

function pgReset() {
  PG.net = playgroundModel(PG.layers, PG.width, PG.act, PG.weightSeed, PG.sharedStart);
  PG.history = [];
  PG.focus = null;
  PG.final = null;
  PG.invalidLoss = false;
}
PG.data = playgroundData(PG.preset, PG.dataSeed);
PG.radius = playgroundRadius(PG.data);
pgReset();

function pgEpoch() {
  if (PG.invalidLoss) return;
  const loss = playgroundEpoch(PG.net, PG.data, LRS[PG.lrIndex]);
  if (!loss) return;
  if (!Number.isFinite(loss.train) || (loss.val !== null && !Number.isFinite(loss.val))) {
    PG.invalidLoss = true;
    pgStop();
    return;
  }
  PG.history.push(loss);
}

function buildPlay() {
  const panel = $("#panel-play");
  pgStop();
  const intro = h("div", { class: "card pg-intro" },
    h("h2", { text: L({ tr: "Deneme alanı: bir sinir ağını kendiniz eğitin", en: "Playground: train a neural network yourself" }) }),
    html("p", { class: "sub" }, {
      tr: R`<b>Daireyle başlayın.</b> Tek bir doğru içteki ve dıştaki noktaları ayırabilir mi? Önce 0 gizli katmanla, sonra 1 katmanla eğitin. Halkalı noktalar doğrulama için ayrılır. Ayarları bunlarla karşılaştırın, bir model seçince ayrı son testi açın.`,
      en: R`<b>Start with Circle.</b> Can one line separate the inner and outer points? Train with 0 hidden layers, then with 1. Ringed points are reserved for validation. Compare settings with those points and open the separate final test once you settle on a model.` }),
    h("details", {},
      h("summary", { text: L({ tr: "Başka deneyler", en: "More experiments" }) }),
      html("ul", { class: "sub" }, {
        tr: R`<li>Spiralde aynı veri ve epoch bütçesiyle tek ve iki gizli katmanı karşılaştırın.</li><li>Gürültülü veride 2 ve 8 nöronun eğitim ve doğrulama kayıplarını izleyin. En düşük doğrulama kaybı hangi epoch'ta?</li><li>Önce her aktivasyonu kendi başlatma kuralıyla eğitin. Sonra <b>Ortak başlangıç ağırlıkları</b> seçeneğini açın. Veri, katman boyutları, öğrenme oranı ve epoch sayısı aynıyken yalnız aktivasyonu değiştirin.</li>`,
        en: R`<li>On Spiral, compare one and two hidden layers on the same data and epoch budget.</li><li>On Noisy, compare training and validation loss with 2 and 8 neurons. Which epoch has the lowest validation loss?</li><li>First train each activation with its own initialization rule. Then enable <b>Shared starting weights</b>. Change only the activation while keeping the data, layer sizes, learning rate and number of epochs fixed.</li>`,
      })));

  const presets = segmented(PRESETS.map((k) => [k, presetName(k)]), PG.preset, (k) => {
    if (PG.final) PG.dataSeed++;
    PG.preset = k;
    PG.data = playgroundData(k, PG.dataSeed);
    restart();
  }, L({ tr: "Hazır veri", en: "Dataset" }));
  const cls = segmented([["1", L({ tr: "● Sınıf 1", en: "● Class 1" })], ["0", L({ tr: "✕ Sınıf 0", en: "✕ Class 0" })]], String(PG.cls),
    (v) => { PG.cls = Number(v); }, L({ tr: "Eklenecek nokta", en: "Point to add" }));
  const regen = button(L({ tr: "Yeniden üret", en: "Regenerate" }));
  regen.addEventListener("click", () => { PG.dataSeed++; if (PG.preset !== "custom") PG.data = playgroundData(PG.preset, PG.dataSeed); restart(); });

  const stage = h("div", { class: "pc-stage pg-plane" });
  const focusNote = h("p", { class: "sub ml-focus-note" });
  const coordinates = pointEditor({ min: -PG.radius, max: PG.radius, add: addPoint, describe: (point) =>
    [`Epoch ${PG.net.epoch}`, ...pointValues(point).map(({ label, value }) => `${label} = ${value}`)].join(" · ") });
  const stageLegend = h("div", { class: "pc-legend" },
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch", style: "background:var(--series-3)" }), L({ tr: "Sınıf 1", en: "Class 1" })),
    h("span", { class: "pc-legend-item" }, h("span", { style: "color:var(--critical);font-weight:700", text: "✕" }), L({ tr: "Sınıf 0", en: "Class 0" })),
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch val-ring" }), L({ tr: "Doğrulama noktası", en: "Validation point" })));
  const stageCard = h("div", { class: "card pg-stage" },
    h("div", { class: "t-controls" }, presets, regen),
    h("div", { class: "t-controls" }, h("span", { class: "mini-title pc-inline", text: L({ tr: "Tıklayınca ekle:", en: "Click adds:" }) }), cls),
    coordinates.form, stage, stageLegend, focusNote);
  const plane = createPlane(stage, { domain: [-PG.radius, PG.radius, -PG.radius, PG.radius], ticks: [-1, 0, 1], label: L({ tr: "Deneme alanı düzlemi", en: "Playground plane" }) });
  plane.canvas.classList.add("pg-canvas");
  plane.canvas.addEventListener("click", (event) => {
    if (PG.final) return;
    const box = plane.canvas.getBoundingClientRect();
    const px = event.clientX - box.left;
    const py = event.clientY - box.top;
    const hit = PG.data.findIndex((p) => {
      const [qx, qy] = plane.toPx(...p.x);
      return Math.hypot(qx - px, qy - py) < 8;
    });
    if (hit >= 0) {
      if (PG.data[hit].validation) return;
      PG.data.splice(hit, 1);
      dataChanged();
    } else {
      addPoint(plane.toData(px, py));
    }
  });
  plane.canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const box = plane.canvas.getBoundingClientRect();
    const [x, y] = plane.toData(event.clientX - box.left, event.clientY - box.top);
    showTip(event.clientX, event.clientY, `x₁ = ${nf(x)}, x₂ = ${nf(y)}`, pointValues([x, y]));
  });
  function pointValues(point) {
    if (PG.invalidLoss) return [{ value: "—", label: L({ tr: "Bu eğitim durdu", en: "This run has stopped" }) }];
    const values = NET.forward(PG.net, point);
    const p = values.out[0];
    const rows = [{ value: nf(p, 3), label: L({ tr: "ŷ: sınıf 1 olasılığı", en: "ŷ: probability of class 1" }), color: p > 0.5 ? COLORS.one : COLORS.zero }];
    if (PG.focus) rows.unshift({ value: nf(values.as[PG.focus.l + 1][PG.focus.j], 3), label: L({
      tr: `Aktivasyon (${neuronName(PG.focus)})`, en: `Activation (${neuronName(PG.focus)})`,
    }), color: "var(--accent)" });
    return rows;
  }
  plane.canvas.addEventListener("pointerleave", hideTip);

  // Architecture and training controls
  const layers = segmented([0, 1, 2, 3].map((v) => [String(v), String(v)]), String(PG.layers), (v) => { PG.layers = Number(v); restart(); },
    L({ tr: "Gizli katman sayısı", en: "Number of hidden layers" }));
  const width = slider(L({ tr: "Nöron / katman", en: "Neurons / layer" }), { min: 1, max: 8, step: 1, value: PG.width, fmt: (v) => fmtNum(v, 0), onInput: (v) => { PG.width = v; restart(); } });
  const act = segmented([["sigmoid", "Sigmoid"], ["tanh", "tanh"], ["relu", "ReLU"]], PG.act, (v) => { PG.act = v; restart(); }, L({ tr: "Aktivasyon", en: "Activation" }));
  const sharedStart = h("input", { type: "checkbox" });
  sharedStart.checked = PG.sharedStart;
  sharedStart.addEventListener("change", () => { PG.sharedStart = sharedStart.checked; restart(); });
  const architectureNote = h("p", { class: "sub" });
  const lr = slider("η", { min: 0, max: LRS.length - 1, step: 1, value: PG.lrIndex, fmt: (i) => fmtNum(LRS[i], LRS[i] < 0.01 ? 3 : LRS[i] < 0.1 ? 2 : 1), onInput: (i) => { PG.lrIndex = i; } });
  const speed = slider(L({ tr: "Hız", en: "Speed" }), { min: 0, max: SPEEDS.length - 1, step: 1, value: PG.speedIndex,
    fmt: (i) => L({ tr: `${SPEEDS[i]} epoch/sn`, en: `${SPEEDS[i]} epochs/s` }), onInput: (i) => { PG.speedIndex = i; } });
  const play = button("", "btn primary pg-play");
  const one = button(L({ tr: "Tek epoch", en: "One epoch" }));
  const again = button(L({ tr: "Aynı başlangıca dön", en: "Return to the same start" }));
  const fresh = button(L({ tr: "Yeni başlangıç ağırlıkları", en: "New starting weights" }));
  const finalTest = button(L({ tr: "Modeli sabitle ve son testi aç", en: "Lock the model and open the final test" }));
  finalTest.title = L({ tr: "En az 1 epoch eğitip duraklattıktan sonra hiç görülmemiş son test setini tek kez açar.", en: "Available after training at least 1 epoch and pausing; runs a one-time check on unseen final test data." });
  const trainingControls = [
    again, fresh, sharedStart, coordinates.addButton, ...cls.querySelectorAll("button"), ...layers.querySelectorAll("button"),
    ...act.querySelectorAll("button"), width.querySelector("input"), lr.querySelector("input"),
  ];
  play.addEventListener("click", () => (PG.running ? pgStop() : pgStart()));
  one.addEventListener("click", () => { pgStop(); pgEpoch(); update(true); });
  again.addEventListener("click", () => { pgStop(); restart(); });
  fresh.addEventListener("click", () => { PG.weightSeed++; pgStop(); restart(); });
  finalTest.addEventListener("click", () => {
    if (PG.running || PG.final || PG.invalidLoss || !PG.net.epoch || PG.preset === "custom") return;
    const heldOut = playgroundFinalSet(PG.preset, PG.dataSeed);
    if (!heldOut.length) return;
    PG.final = { count: heldOut.length, right: Math.round(NET.accuracy(PG.net, heldOut) * heldOut.length) };
    update(true);
    status.focus({ preventScroll: true });
  });
  const tiles = h("div", { class: "pg-tiles ml-tiles" });
  const status = msg("");
  status.tabIndex = -1;
  const diagramHost = h("div", { class: "ml-diagram" });
  const neuron = h("select");
  let neuronOptions = "";
  const neuronName = ({ l, j }) => L({ tr: `Katman ${l + 1}, nöron ${j + 1}`, en: `Layer ${l + 1}, neuron ${j + 1}` });
  neuron.addEventListener("change", () => {
    const [l, j] = neuron.value.split(":").map(Number);
    PG.focus = neuron.value ? { l, j } : null;
    update(true);
  });
  const side = h("div", { class: "card pg-side" },
    h("h2", { text: L({ tr: "Ağ", en: "Network" }) }),
    h("div", { class: "pg-controls" },
      h("div", { class: "ml-field" }, h("span", { class: "pc-slider-name", text: L({ tr: "Gizli katman", en: "Hidden layers" }) }), layers),
      width,
      h("div", { class: "ml-field" }, h("span", { class: "pc-slider-name", text: L({ tr: "Aktivasyon", en: "Activation" }) }), act),
      h("label", { class: "pg-check" }, sharedStart, L({ tr: "Ortak başlangıç ağırlıkları", en: "Shared starting weights" })),
      architectureNote),
    diagramHost,
    h("p", { class: "sub", text: L({ tr: "Her kare o nöronun düzlemdeki haritasıdır; bir gizli nörona tıklayarak soldaki büyük düzlemde inceleyin (mavi = +, turuncu = − ağırlık).", en: "Each square shows that neuron's map over the plane; click any hidden neuron to inspect it on the left (blue = +, orange = − weight)." }) }),
    h("label", { class: "ml-probe" }, L({ tr: "Düzlemde gösterilen nöron", en: "Neuron shown on the plane" }), neuron),
    h("h2", { text: L({ tr: "Eğitim", en: "Training" }) }),
    h("div", { class: "pg-controls" }, lr, speed),
    h("div", { class: "pg-buttons" }, play, one, again, fresh, finalTest),
    status, tiles);
  const layout = h("div", { class: "pg-layout" }, stageCard, side);
  const chartLoss = chartHost(190);
  const charts = h("div", { class: "card chart-card" }, h("div", { class: "card-head" }, h("div", {},
    h("h2", { text: L({ tr: "Kayıp", en: "Loss" }) }),
    h("p", { class: "sub", text: L({ tr: "Her epoch sonrasında eğitim (mavi, düz) ve doğrulama (turuncu, kesikli) noktalarının ortalama çapraz entropisi.", en: "Mean cross-entropy after each epoch on training points (solid blue) and validation points (dashed orange)." }) }))), chartLoss);
  panel.replaceChildren(intro, layout, charts);

  // The network diagram: a canvas with every neuron's output over the plane
  const diagram = createNetDiagram(diagramHost, (focus) => {
    const selected = PG.focus;
    const hidden = focus && focus.l < PG.net.layers.length - 1;
    PG.focus = hidden && !(selected && focus.l === selected.l && focus.j === selected.j) ? focus : null;
    update(true);
  });

  function restart() {
    const was = PG.running;
    pgStop();
    if (PG.preset !== "custom") {
      PG.radius = playgroundRadius(PG.data);
      plane.setDomain([-PG.radius, PG.radius, -PG.radius, PG.radius]);
      coordinates.setBounds(-PG.radius, PG.radius);
    }
    pgReset();
    if (was) pgStart();
    update(true);
  }

  function dataChanged() {
    PG.preset = "custom";
    presets.set("custom");
    pgStop();
    pgReset();
    update(true);
  }

  function addPoint(x) {
    if (PG.final) return;
    PG.data.push({ x, y: PG.cls });
    dataChanged();
  }

  let lastFull = 0;
  let lastChart = 0;
  PG.update = update;
  function update(full = true) {
    const n = PG.net;
    const now = performance.now();
    if (full || now - lastFull > 90) {
      lastFull = now;
      const f = PG.focus;
      const optionsKey = n.sizes.join(",");
      if (neuronOptions !== optionsKey) {
        neuronOptions = optionsKey;
        neuron.replaceChildren(
          h("option", { value: "", text: L({ tr: "Ağın çıktısı", en: "Network output" }) }),
          ...n.layers.slice(0, -1).flatMap((layer, l) => layer.b.map((_, j) => h("option", {
            value: `${l}:${j}`, text: neuronName({ l, j }),
          }))),
        );
      }
      neuron.value = f && f.l < n.layers.length - 1 ? `${f.l}:${f.j}` : "";
      diagramHost.hidden = PG.invalidLoss;
      neuron.disabled = PG.invalidLoss;
      architectureNote.textContent = PG.layers === 0
        ? L({ tr: "Tek sigmoidli lojistik sınıflandırıcı. Karar sınırı Perceptron’daki gibi bir doğru.", en: "Logistic classifier with a single sigmoid. Its decision boundary is a line, as in the Perceptron." })
        : L({ tr: `Veri tohumu ${PG.dataSeed} · ağırlık tohumu ${PG.weightSeed}`, en: `Data seed ${PG.dataSeed} · weight seed ${PG.weightSeed}` });
      const predict = NET.predictor(n);
      let prob = (x1, x2) => predict(x1, x2);
      if (f) {
        const hidden = new Float64Array(n.layers.reduce((s, L) => s + L.b.length, 0));
        const offset = n.layers.slice(0, f.l).reduce((s, L) => s + L.b.length, 0) + f.j;
        const scale = neuronScale(n, f.l);
        prob = (x1, x2) => { predict(x1, x2, hidden); return scale(hidden[offset]); };
      }
      plane.draw({
        prob: PG.invalidLoss ? undefined : prob,
        contour: !PG.invalidLoss && !f,
        points: PG.data.map((p) => ({ ...p })),
        radius: Math.max(3, Math.min(5, plane.size / 110)),
      });
      if (!PG.invalidLoss) diagram.draw(n, PG.focus);
      const scales = {
        tanh: { tr: "Renk −1 ile 1 arasındaki aktivasyonu gösterir.", en: "Color represents activation from −1 to 1." },
        relu: { tr: "Renk 0’da nötrdür ve 1’de en koyu seviyeye ulaşır. Aktivasyon 1’i aşabilir.", en: "Color is neutral at 0 and reaches full intensity at 1. The activation can exceed 1." },
        sigmoid: { tr: "Renk 0 ile 1 arasındaki aktivasyonu gösterir.", en: "Color represents activation from 0 to 1." },
      };
      focusNote.textContent = PG.invalidLoss
        ? L({ tr: "Haritayı yeniden çizmek için ağırlıkları sıfırlayın.", en: "Restart the weights to draw the map again." })
        : f ? `${neuronName(f)}. ${L(scales[n.layers[f.l].act])}`
          : L({ tr: "Renk sınıf 1 olasılığını, çizgi 0,5 sınırını gösterir.", en: "Color shows the probability of class 1. The line marks 0.5." });
    }
    play.textContent = PG.running ? L({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : L({ tr: "▶ Eğit", en: "▶ Train" });
    const train = trainPoints();
    const val = validationPoints();
    const acc = !PG.invalidLoss && train.length ? NET.accuracy(n, train) : null;
    const valAcc = !PG.invalidLoss && val.length ? NET.accuracy(n, val) : null;
    const last = PG.invalidLoss ? null : PG.history.at(-1);
    const lossNow = last?.train;
    const tile = (label, value) => h("div", { class: "pg-tile" }, h("span", { class: "tile-label", text: label }), h("span", { class: "pg-tile-value", text: value }));
    tiles.replaceChildren(
      tile("Epoch", fmtNum(n.epoch, 0)),
      tile(L({ tr: "Eğitim doğruluğu", en: "Training accuracy" }), acc == null ? "—" : `${fmtPct(acc * 100, 0)} (${Math.round(acc * train.length)}/${train.length})`),
      tile(L({ tr: "Doğrulama doğruluğu", en: "Validation accuracy" }), valAcc == null ? "—" : `${fmtPct(valAcc * 100, 0)} (${Math.round(valAcc * val.length)}/${val.length})`),
      tile(L({ tr: "Parametre", en: "Parameters" }), fmtNum(NET.paramCount(n.sizes), 0)),
      tile(L({ tr: "Eğitim kaybı", en: "Training loss" }), lossNow == null ? "—" : nf(lossNow, 3)),
      tile(L({ tr: "Doğrulama kaybı", en: "Validation loss" }), last?.val == null ? "—" : nf(last.val, 3)));
    const points = L({ tr: `${train.length} eğitim${val.length ? `, ${val.length} doğrulama` : ""} noktası`, en: `${train.length} training${val.length ? `, ${val.length} validation` : ""} points` });
    const locked = PG.final !== null;
    for (const control of trainingControls) control.disabled = locked;
    play.disabled = one.disabled = locked || PG.invalidLoss;
    regen.disabled = PG.preset === "custom" || PG.preset === "empty";
    sharedStart.disabled = locked || PG.layers === 0;
    finalTest.hidden = PG.preset === "custom" || PG.preset === "empty";
    finalTest.disabled = locked || PG.invalidLoss || PG.running || n.epoch === 0;
    if (PG.final) {
      const { right, count } = PG.final;
      setMsg(status, L({ tr: `Son test: ${right}/${count} doğru (${fmtPct(right / count * 100, 1)}). Model sabitlendi. Yeni deney için veriyi yeniden üretin.`, en: `Final test: ${right}/${count} correct (${fmtPct(right / count * 100, 1)}). The model is locked. Regenerate the data to start a new experiment.` }), "good");
    }
    else if (PG.invalidLoss) setMsg(status, L({ tr: "Kayıp hesaplanamadığı için eğitim durdu. Öğrenme oranını küçültüp aynı ağırlıklarla tekrar deneyin.", en: "Training stopped when loss could not be computed. Try a smaller learning rate with the same starting weights." }), "bad");
    else if (!train.length) setMsg(status, L({ tr: "Önce düzleme nokta ekleyin ya da hazır veri seçin.", en: "Add points to the plane or pick a dataset first." }), "bad");
    else if (lossNow >= 5) setMsg(status, L({ tr: "Kayıp yüksek. Aynı başlangıçla daha küçük bir öğrenme oranını deneyin.", en: "Loss is high. Try a smaller learning rate from the same start." }), "bad");
    else if (acc === 1 && n.epoch && valAcc != null && valAcc < 0.9) setMsg(status, L({ tr: `Bütün eğitim noktaları doğru, ama doğrulama noktalarında doğruluk yalnızca %${Math.round(valAcc * 100)}. Bu fark aşırı uyum belirtisi olabilir.`, en: `Every training point is right, but only ${Math.round(valAcc * 100)}% of the validation points are right. This gap may be a sign of overfitting.` }), "bad");
    else if (acc === 1 && n.epoch) setMsg(status, L({ tr: `Bütün eğitim noktaları doğru ✓ (${n.epoch}. epoch)`, en: `Every training point is right ✓ (epoch ${n.epoch})` }), "good");
    else if (PG.layers === 0 && n.epoch > 200 && acc < 0.95) setMsg(status, L({ tr: "Gizli katman yok: ağ yalnızca bir doğru çizebilir. Bir gizli katman ekleyin.", en: "No hidden layer: the network can only draw a line. Add a hidden layer." }), "bad");
    else setMsg(status, PG.running ? L({ tr: "Eğitiliyor…", en: "Training…" }) : L({ tr: `${points}. Eğit'e basın.`, en: `${points}. Press Train.` }));
    if (full || now - lastChart > 250) { lastChart = now; drawLossChart(chartLoss, PG.history); }
  }
  update(true);
}

/** Maps activations to color: tanh from −1 to 1, ReLU from neutral at zero to full strength at one. */
function neuronScale(net, l) {
  const act = net.layers[l].act;
  if (act === "tanh") return (a) => (a + 1) / 2;
  if (act === "relu") return (a) => 0.5 + Math.min(0.5, a / 2);
  return (a) => a;
}

function drawLossChart(host, history) {
  const stepX = Math.max(1, Math.ceil(history.length / 300));
  const kept = history.filter((_, i) => i % stepX === 0);
  const pts = kept.map((v, i) => [i + 1, v.train]);
  const valPts = kept[0]?.val == null ? [] : kept.map((v, i) => [i + 1, v.val]);
  const xMax = Math.max(pts.length, 5);
  const top = Math.max(0.2, ...pts.map((p) => p[1]), ...valPts.map((p) => p[1]));
  const yStep = niceStep(top, 4);
  const epochAt = (i) => (i - 1) * stepX + 1;
  lineChart(host, {
    label: L({ tr: "Kayıp", en: "Loss" }),
    empty: L({ tr: "Henüz epoch yok", en: "No epochs yet" }),
    x: { min: 1, max: xMax, ticks: linearTicks(1, xMax, Math.max(1, niceStep(xMax, 6)), (v) => fmtNum(epochAt(v), 0)) },
    y: { min: 0, max: Math.ceil(top / yStep) * yStep, ticks: linearTicks(0, top, yStep, (v) => fmtNum(v, yStep < 0.1 ? 2 : 1)) },
    series: [{ points: pts, color: "var(--series-1)" }, ...(valPts.length ? [{ points: valPts, color: "var(--series-2)", dash: "5 3" }] : [])],
    tooltip: (i) => ({ title: `Epoch ${epochAt(i + 1)}`, rows: [
      { value: nf(pts[i][1], 3), label: L({ tr: "eğitim kaybı", en: "training loss" }), color: "var(--series-1)" },
      ...(valPts.length ? [{ value: nf(valPts[i][1], 3), label: L({ tr: "doğrulama kaybı", en: "validation loss" }), color: "var(--series-2)" }] : []),
    ] }),
  });
}

/**
 * The playground's network: columns of neurons, each drawn as a small picture of its output over
 * the plane, joined by lines (blue = positive weight, orange = negative, thicker = larger).
 * onPick({ l, j }) is called when a hidden or output neuron is clicked.
 */
function createNetDiagram(host, onPick) {
  const canvas = h("canvas", { class: "ml-diagram-canvas", role: "img", "aria-label": L({ tr: "Ağın şeması", en: "The network's diagram" }) });
  host.append(canvas);
  const ctx = canvas.getContext("2d");
  const tile = document.createElement("canvas");
  const N = 18;
  tile.width = N;
  tile.height = N;
  let current = null;
  let focus = null;
  let boxes = [];
  const view = KIT.fitCanvas(canvas, () => render());

  function layout(net) {
    const cols = net.sizes.length;
    const W = view.w;
    const H = view.h;
    const maxN = Math.max(...net.sizes);
    const size = Math.max(16, Math.min(34, (H - 16) / maxN - 6, (W - 20) / (cols * 2)));
    const xs = net.sizes.map((_, c) => 26 + size / 2 + (c * (W - 36 - size)) / Math.max(1, cols - 1));
    return net.sizes.map((n, c) => Array.from({ length: n }, (_, j) => {
      const gap = Math.min(size + 8, (H - 8) / n);
      const y0 = H / 2 - ((n - 1) * gap) / 2;
      return { x: xs[c], y: y0 + j * gap, size };
    }));
  }

  function render() {
    if (!current || !view.w) return;
    const net = current;
    const dpr = canvas.width / view.w;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    const pos = layout(net);
    // edges
    net.layers.forEach((L, l) => {
      L.W.forEach((row, j) => row.forEach((w, i) => {
        const a = pos[l][i];
        const b = pos[l + 1][j];
        ctx.strokeStyle = w >= 0 ? COLORS.lineB : COLORS.line;
        ctx.globalAlpha = Math.min(1, 0.25 + Math.abs(w) / 2);
        ctx.lineWidth = Math.min(4, 0.5 + Math.abs(w));
        ctx.beginPath();
        ctx.moveTo(a.x + a.size / 2, a.y);
        ctx.bezierCurveTo((a.x + b.x) / 2, a.y, (a.x + b.x) / 2, b.y, b.x - b.size / 2, b.y);
        ctx.stroke();
      }));
    });
    ctx.globalAlpha = 1;
    // neurons: the output of each one over the plane
    const predict = NET.predictor(net);
    const total = net.layers.reduce((s, L) => s + L.b.length, 0);
    const values = Array.from({ length: total }, () => new Float64Array(N * N));
    const hidden = new Float64Array(total);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        predict(PG.radius * (2 * (c + 0.5) / N - 1), PG.radius * (1 - 2 * (r + 0.5) / N), hidden);
        for (let k = 0; k < total; k++) values[k][r * N + c] = hidden[k];
      }
    }
    const one = hexToRgb(COLORS.one);
    const zero = hexToRgb(COLORS.zero);
    const surface = hexToRgb(COLORS.surface);
    const paint = (box, value, label, picked) => {
      const sctx = tile.getContext("2d");
      const img = sctx.createImageData(N, N);
      for (let k = 0; k < N * N; k++) {
        const v = value(k);
        const rgb = v > 0.5 ? one : zero;
        const s = Math.min(1, Math.abs(v - 0.5) * 2) * 0.75;
        img.data[k * 4] = Math.round(surface[0] + (rgb[0] - surface[0]) * s);
        img.data[k * 4 + 1] = Math.round(surface[1] + (rgb[1] - surface[1]) * s);
        img.data[k * 4 + 2] = Math.round(surface[2] + (rgb[2] - surface[2]) * s);
        img.data[k * 4 + 3] = 255;
      }
      sctx.putImageData(img, 0, 0);
      const x = box.x - box.size / 2;
      const y = box.y - box.size / 2;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tile, x, y, box.size, box.size);
      ctx.strokeStyle = picked ? COLORS.accent : COLORS.axis;
      ctx.lineWidth = picked ? 3 : 1;
      ctx.strokeRect(x + 0.5, y + 0.5, box.size - 1, box.size - 1);
      if (label) {
        ctx.font = "italic 12px Cambria, 'Times New Roman', serif";
        ctx.fillStyle = COLORS.text2;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(label, box.x, box.y + box.size / 2 + 2);
      }
    };
    // inputs: x₁ grows to the right, x₂ upwards
    paint(pos[0][0], (k) => ((k % N) + 0.5) / N, "");
    paint(pos[0][1], (k) => 1 - (Math.floor(k / N) + 0.5) / N, "");
    ctx.font = "italic 13px Cambria, 'Times New Roman', serif";
    ctx.fillStyle = COLORS.text2;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    pos[0].forEach((box, i) => ctx.fillText(i ? "x₂" : "x₁", box.x - box.size / 2 - 4, box.y));
    boxes = [];
    let offset = 0;
    net.layers.forEach((L, l) => {
      const scale = neuronScale(net, l);
      L.b.forEach((_, j) => {
        const vals = values[offset + j];
        const box = pos[l + 1][j];
        paint(box, (k) => scale(vals[k]), l === net.layers.length - 1 ? "ŷ" : "", focus && focus.l === l && focus.j === j);
        boxes.push({ ...box, l, j });
      });
      offset += L.b.length;
    });
  }

  canvas.addEventListener("click", (event) => {
    const r = canvas.getBoundingClientRect();
    const x = event.clientX - r.left;
    const y = event.clientY - r.top;
    const hit = boxes.find((b) => Math.abs(b.x - x) <= b.size / 2 + 3 && Math.abs(b.y - y) <= b.size / 2 + 3);
    if (hit) onPick({ l: hit.l, j: hit.j });
  });
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const r = canvas.getBoundingClientRect();
    const hit = boxes.find((b) => Math.abs(b.x - (event.clientX - r.left)) <= b.size / 2 + 3 && Math.abs(b.y - (event.clientY - r.top)) <= b.size / 2 + 3);
    canvas.style.cursor = hit ? "pointer" : "";
    if (!hit) return hideTip();
    const last = hit.l === current.layers.length - 1;
    showTip(event.clientX, event.clientY, last ? L({ tr: "Çıktı nöronu", en: "Output neuron" }) : L({ tr: `${hit.l + 1}. gizli katman, nöron ${hit.j + 1}`, en: `Hidden layer ${hit.l + 1}, neuron ${hit.j + 1}` }), [
      { value: L({ tr: "tıklayın", en: "click" }), label: L({ tr: "büyük düzlemde göster", en: "show it on the big plane" }) },
    ]);
  });
  canvas.addEventListener("pointerleave", hideTip);
  return {
    draw(net, f) { current = net; focus = f; render(); },
  };
}

function pgStart() {
  if (PG.invalidLoss || !trainPoints().length) { PG.update?.(); return; }
  PG.running = true;
  let last = performance.now();
  let acc = 0;
  let lastDraw = 0;
  let drawGap = 0;   // ms between redraws; grows when drawing is slow, so the page stays responsive
  const frame = (now) => {
    if (!PG.running) return;
    acc += ((now - last) / 1000) * SPEEDS[PG.speedIndex];
    last = now;
    let steps = Math.min(40, Math.floor(acc));
    acc -= Math.floor(acc);
    const started = performance.now();
    while (PG.running && steps-- > 0 && performance.now() - started < 10) pgEpoch();
    if (!PG.running) return;
    if (now - lastDraw >= drawGap) {
      const before = performance.now();
      PG.update?.(false);
      const cost = performance.now() - before;
      drawGap = cost > 12 ? 2 * cost : 0;
      lastDraw = now;
    }
    PG.raf = requestAnimationFrame(frame);
  };
  PG.raf = requestAnimationFrame(frame);
  PG.update?.(true);
}
function pgStop() {
  const was = PG.running;
  PG.running = false;
  cancelAnimationFrame(PG.raf);
  if (was) PG.update?.(true);
}

// =====================================================================
// Wiring
// =====================================================================
let built = false;
function stopAll() {
  for (const t of [...timers]) stop(t);
  HS.timer = 0;
  LS.timer = 0;
  CP.timer = 0;
  OV.timer = 0;
}
function buildAll() {
  stopAll();
  for (const o of observers.splice(0)) o.disconnect();
  redrawers.clear();
  buildTheory();
  buildPlay();
  built = true;
}

document.addEventListener("DOMContentLoaded", buildAll);
document.addEventListener("lang-change", () => { if (built) buildAll(); });
document.addEventListener("theme-change", () => {
  readColors();
  for (const redraw of redrawers) redraw();
  if (built) PG.update?.(true);
});
document.addEventListener("tab-shown", (event) => {
  if (event.detail !== "play") pgStop();
  if (event.detail !== "theory") {
    stopAll();
    for (const demo of [HS, LS, CP, OV]) demo.update?.();
  }
});
})();
