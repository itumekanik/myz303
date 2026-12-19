/*
 * Chapter 1: the perceptron. Everything runs in the browser.
 *
 * Theory tab: five sections, each with a live demo (the neuron, the decision boundary, the
 * learning rule, linear separability, XOR). Playground tab: place points and watch a
 * perceptron learn to separate them.
 *
 * Texts are { tr, en } pairs of HTML; \( TeX \) is typeset by math.js and [[key|text]] links a
 * glossary term. The panels are rebuilt on every language change; the demos keep their state.
 * Uses kit.js (the plane, sliders, number formatting), i18n.js (L), core.js (h, svg, $,
 * fmtNum, lineChart, showTip, …), math.js (texNum) and glossary.js (termify).
 */

/** This page's tabs (core.js navigates between them). */
import { TABS } from "../../shared/page.ts";
import { L } from "../../shared/i18n.js";
import { $, PLACE_TITLES, clamp, fmtNum, fmtPct, h, hideTip, lineChart, linearTicks, lutColor, niceStep, showTip, svg, svgText } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import { stepPlayer } from "../../shared/step-player.ts";
import { gateRuleStep, gateScore, ruleStep, stepFn, zOf } from "./model.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  play: { tab: "#tab-play", panel: "#panel-play", hash: "#deneme" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

(() => {
const { R, seeded, gauss, nf, tx, txs, txp, html, formula, COLORS, readColors, redrawers, observers,
  createPlane, slider, segmented, chartHost, pointEditor } = KIT;

// =====================================================================
// The perceptron and its data
// =====================================================================
const INPUTS = [[0, 0], [0, 1], [1, 0], [1, 1]];
const GATES = {
  and: { name: "AND", y: [0, 0, 0, 1], solution: [[0.5, 0.5], -0.75], hint: { tr: "ikisi de 1 mi?", en: "are both 1?" } },
  or: { name: "OR", y: [0, 1, 1, 1], solution: [[0.5, 0.5], -0.25], hint: { tr: "en az biri 1 mi?", en: "is at least one 1?" } },
  nand: { name: "NAND", y: [1, 1, 1, 0], solution: [[-0.5, -0.5], 0.75], hint: { tr: "ikisi birden 1 değil mi?", en: "not both 1?" } },
  xor: { name: "XOR", y: [0, 1, 1, 0], solution: null, hint: { tr: "yalnızca biri mi 1?", en: "is exactly one 1?" } },
};
const gatePoints = (gate) => INPUTS.map((x, i) => ({ x, y: GATES[gate].y[i] }));


// =====================================================================
// Pieces of this chapter's demos (the plane, sliders and colors are in kit.js)
// =====================================================================
/** Shows z and the class under the pointer. */
function planeTooltip(plane, model, score = zOf) {
  plane.canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const box = plane.canvas.getBoundingClientRect();
    const [x, y] = plane.toData(event.clientX - box.left, event.clientY - box.top);
    const m = model();
    if (!m) return hideTip();
    const z = score(m.w, m.b, [x, y]);
    showTip(event.clientX, event.clientY, `x₁ = ${nf(x)}, x₂ = ${nf(y)}`, [
      { value: nf(z), label: "z = w·x + b" },
      { value: String(stepFn(z)), label: L({ tr: "çıktı ŷ", en: "output ŷ" }), color: stepFn(z) ? COLORS.one : COLORS.zero },
    ]);
  });
  plane.canvas.addEventListener("pointerleave", hideTip);
}

const gateSeg = (current, onPick, gates = ["and", "or", "nand", "xor"]) =>
  segmented(gates.map((g) => [g, GATES[g].name]), current, onPick, L({ tr: "Mantık kapısı", en: "Logic gate" }));

/** Mistakes per epoch as a line chart. */
function mistakesChart(host, history, { max = null } = {}) {
  const n = history.length;
  const top = Math.max(max ?? 0, 1, ...history);
  const yStep = niceStep(top, 4);
  const xMax = Math.max(n, 5);
  lineChart(host, {
    label: L({ tr: "Epoch başına hata sayısı", en: "Mistakes per epoch" }),
    empty: L({ tr: "Henüz epoch yok", en: "No epochs yet" }),
    x: { min: 1, max: xMax, ticks: linearTicks(1, xMax, Math.max(1, niceStep(xMax, 6)), (v) => fmtNum(v, 0)) },
    y: { min: 0, max: Math.ceil(top / yStep) * yStep, ticks: linearTicks(0, top, yStep, (v) => fmtNum(v, 0)) },
    series: [{ points: history.map((m, i) => [i + 1, m]), color: "var(--series-2)", markers: n <= 40 }],
    tooltip: (i) => ({ title: `Epoch ${i + 1}`, rows: [{ value: fmtNum(history[i], 0), label: L({ tr: "hata", en: "mistakes" }), color: "var(--series-2)" }] }),
  });
}

/** The boundary equation in TeX: 0,5 x₁ + 0,5 x₂ − 0,7 = 0. */
const boundaryTex = (w, b) => `${tx(w[0])}\\,x_1 ${txs(w[1])}\\,x_2 ${txs(b)} = 0`;

// =====================================================================
// Texts
// =====================================================================
const TEXT = {
  intro: {
    h: PLACE_TITLES["p-intro"],
    p: [
      { tr: R`İki sensörden gelen bilgiye bakıp “alarm çal (1) / çalma (0)” kararı veren basit bir düzenek düşünün: her sinyale bir önem katsayısı verip toplar, toplam bir eşiği geçerse 1 dersiniz. 1958'de psikolog Frank Rosenblatt bu fikri örneklerden kendi başına öğrenebilen [[perceptron|perceptron]] modeline dönüştürdü. Girdileri [[weight|ağırlıklarla]] çarpıp toplar; puan eşiği aşarsa 1, diğer durumlarda 0 verir. Yanlış cevap verdiğinde ağırlıklarını değiştirerek o örneğin puanını doğru sınıfın tarafına yaklaştırır. Böylece ağırlıkları <b>örneklerden öğrenir</b>.`,
        en: R`Picture a simple alarm that reads two sensors and decides “trigger (1)” or “stay quiet (0)”: multiply each signal by an importance weight, add them up, and fire if the sum clears a threshold. In 1958 the psychologist Frank Rosenblatt turned this idea into the [[perceptron|perceptron]], which learns its weights from data. After a wrong answer, an update nudges that example's score toward the correct side — so the neuron <b>learns from examples</b>.` },
      { tr: R`Modern derin ağlarda da pek çok nöron önce ağırlıklı toplamı ve eşiği ayarlayan [[bias|bias]] terimini hesaplar, sonra bir [[activation|aktivasyon fonksiyonu]] uygular. Bu bölümde dört girdi çifti üzerinde tek bir nöronun neleri çözebildiğini ve nerede takıldığını keşfedeceğiz.`,
        en: R`Neurons in modern deep networks follow the same blueprint: a weighted sum plus a threshold-setting [[bias|bias]], passed through an [[activation|activation function]]. Here we use four input combinations to discover what one neuron can solve and where it hits a wall.` },
      { tr: R`<b>Bu bölümün sonunda</b> şunları yapabileceksiniz: bir perceptronun çıktısını elle hesaplamak; ağırlıkların ve biasın karar sınırını nasıl döndürüp kaydırdığını açıklamak; öğrenme kuralını adım adım uygulamak; öğrenmenin neden ancak veri [[linear-separability|doğrusal ayrılabilir]] olduğunda bittiğini ve tek bir perceptronun XOR'u neden öğrenemediğini açıklamak.`,
        en: R`<b>By the end of this chapter</b> you will be able to: compute a perceptron's output by hand; explain how the weights and the bias turn and shift the decision boundary; apply the learning rule step by step; explain why learning ends only when the data is [[linear-separability|linearly separable]], and why a single perceptron cannot learn XOR.` },
    ],
    bio: {
      title: { tr: "Biyolojik nörondan yapay nörona", en: "From the biological neuron to the artificial one" },
      rows: [
        [{ tr: "Dendritler sinyal toplar", en: "Dendrites collect signals" }, { tr: R`girdiler \(x_1, x_2, \dots\)`, en: R`inputs \(x_1, x_2, \dots\)` }],
        [{ tr: "Sinapsların gücü", en: "The strength of the synapses" }, { tr: R`ağırlıklar \(w_1, w_2, \dots\)`, en: R`weights \(w_1, w_2, \dots\)` }],
        [{ tr: "Hücre gövdesi sinyalleri toplar", en: "The cell body adds the signals up" }, { tr: R`ağırlıklı toplam \(z\)`, en: R`weighted sum \(z\)` }],
        [{ tr: "Eşik aşılırsa nöron ateşlenir", en: "Past a threshold the neuron fires" }, { tr: R`bias \(b\) ve basamak fonksiyonu`, en: R`bias \(b\) and the step function` }],
        [{ tr: "Akson sinyali iletir", en: "The axon passes the signal on" }, { tr: R`çıktı \(\hat y\) (0 ya da 1)`, en: R`output \(\hat y\) (0 or 1)` }],
      ],
    },
    fact: {
      title: { tr: "Tarihten", en: "From history" },
      text: { tr: R`Rosenblatt'ın makalesi <i>"The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain"</i> (Psychological Review, 1958). Perceptron önce bir IBM 704 bilgisayarında benzetimle gösterildi; donanım hâli <b>Mark I Perceptron</b> (1960), 20×20 = 400 ışık algılayıcısından oluşan bir "göze" bağlıydı ve ağırlıkları elektrik motorlarının çevirdiği potansiyometrelerdi. Basit şekilleri ayırt etmeyi öğrenebiliyordu.`,
        en: R`Rosenblatt's paper: <i>"The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain"</i> (Psychological Review, 1958). The perceptron was first shown as a simulation on an IBM 704 computer; its hardware version, the <b>Mark I Perceptron</b> (1960), was wired to an "eye" of 20×20 = 400 light sensors, and its weights were potentiometers turned by electric motors. It could learn to tell simple shapes apart.` },
    },
  },
  neuron: {
    h: PLACE_TITLES["p-neuron"],
    p1: { tr: R`İki düğmeyle çalışan bir lamba düşünün. Bir düğmenin değeri basılıyken 1, bırakıldığında 0 olsun. Lamba yalnızca iki düğmeye de basıldığında yansın. Bu kurala [[logic-gate|AND (VE) kapısı]] denir. Perceptron her girdi değerini kendi ağırlığıyla çarpar, çarpımları toplar ve sabit bir terim olan [[bias|bias]] değerini ekler. Böylece bir puan elde ederiz.`,
      en: R`Imagine a lamp with two buttons. A button is 1 when pressed and 0 when released. We want the lamp to light only when both buttons are pressed. This rule is called an [[logic-gate|AND gate]]. The perceptron multiplies each input by its weight, adds the products and adds a constant term called the [[bias|bias]]. The result is a score.` },
    p2: { tr: R`<b>Bias neden eşik demektir?</b> “Toplam \(T\) eşiğini aşsın” koşulu \(w_1x_1 + w_2x_2 > T\) demektir; \(T\)'yi sola atarsak \(w_1x_1 + w_2x_2 - T > 0\) olur. Yani \(b = -T\)'dir: daha sıkı (büyük) bir eşik, daha <i>negatif</i> bir \(b\) anlamına gelir. Tabloda \(y\) istenen cevap, \(\hat y\) ise tahmindir. [[step-function|Basamak fonksiyonu]] puanı tahmine çevirir; eşitliğe dikkat edin, puan tam sıfırken çıktı 0 olur.`,
      en: R`<b>Why is bias a threshold?</b> Requiring \(w_1x_1 + w_2x_2 > T\) is identical to \(w_1x_1 + w_2x_2 - T > 0\), so \(b = -T\): a stricter (higher) threshold simply means a more <i>negative</i> \(b\). In the table, \(y\) is the target and \(\hat y\) is the prediction. A [[step-function|step function]] turns the score into a prediction; watch the exact boundary, where \(z = 0\) gives output 0.` },
    p3: { tr: R`<b>İlk hesabı birlikte yapalım.</b> Başlangıçta \((1,0)\) için puan \(0{,}5\cdot 1+0{,}5\cdot 0-0{,}2=0{,}3\) çıkar. Puan pozitif olduğu için tahmin 1'dir; oysa ikinci düğmeye basılmadığı için hedef 0 olmalıdır. Şimdi diğer hatalı satırı bulun.`,
      en: R`<b>Work through the first prediction.</b> At the starting settings the score for \((1,0)\) is \(0.5\cdot 1+0.5\cdot 0-0.2=0.3\). The score is positive, so the prediction is 1. The second button is released, so the target is 0. Find the other incorrect row.` },
    p4: { tr: R`Bir düğmeye basmak, puana o girdinin [[weight|ağırlığını]] ekler. Bias ise <b>her satırın</b> puanına eklenir. İki ağırlığı da 0,5’te tutun. \(b\) değerini −0,5 yapmadan önce hangi satırların değişeceğini tahmin edin. Sonra −1’i deneyin. Hangi değerlerde dört tahmin de tutuyor?`,
      en: R`Pressing one button adds its [[weight|weight]] to the score. The bias is added to <b>every row</b>. Keep both weights at 0.5. Predict which rows will change when you set \(b\) to −0.5, then try it. Try −1 as well. Which values give four correct predictions?` },
    model: { tr: R`<b>Bugünkü ağlarda:</b> Rosenblatt'ın perceptronunda girdiler bir görüntüden, 400 ışık algılayıcısından geliyordu; burada anlaşılır olsun diye iki girdi kullanıyoruz. CNN bölümündeki (3. bölüm) SimpleCNN'in son katmanındaki her nöron da aynı ağırlıklı toplamı 512 girdiyle hesaplar.`,
      en: R`<b>In today's networks:</b> the inputs of Rosenblatt's perceptron came from an image, from 400 light sensors; here we use two inputs to keep things clear. Every neuron in the last layer of SimpleCNN (the CNN chapter, chapter 3) computes the same weighted sum, over 512 inputs.` },
  },
  boundary: {
    h: PLACE_TITLES["p-boundary"],
    p1: { tr: R`Tablodaki her satırı düzlemde bir nokta olarak çizin. İki girdi, noktanın \((x_1,x_2)\) koordinatlarıdır. Ağırlıklardan en az biri sıfırdan farklıysa puanı sıfır olan noktalar bir doğru oluşturur.`,
      en: R`Plot each row of the table as a point with coordinates \((x_1,x_2)\). If at least one weight is nonzero, the points with a score of zero form a straight line.` },
    p2: { tr: R`Bu doğru [[decision-boundary|karar sınırıdır]]. \(z>0\) olan tarafta çıktı 1’dir. Diğer tarafta ve <b>doğrunun üzerinde</b> çıktı 0’dır. İki ağırlık da sıfırsa her noktada \(z=b\) olur. O zaman noktaları birbirinden ayıran bir sınır yoktur.`,
      en: R`This line is the [[decision-boundary|decision boundary]]. The output is 1 on the side where \(z>0\). It is 0 on the other side and <b>on the line itself</b>. If both weights are zero, every point has \(z=b\). In that case there is no boundary separating points.` },
    p3: { tr: R`Ağırlık vektörü \(\mathbf w = (w_1, w_2)\) sınıra <b>diktir</b> ve 1 tarafını gösterir: \(\mathbf w\) yönünde ilerlemek \(z\) puanını en hızlı büyütürken, ona dik (sınır boyunca) yürümek puanı hiç değiştirmez. Bu yüzden \(\mathbf w\)'yi döndürmek sınırı döndürür. Bias ise sınırı kendine paralel kaydırır; sınırın orijine uzaklığı \(|b| / \lVert \mathbf w \rVert\)'dir (\(\lVert \mathbf w \rVert = \sqrt{w_1^2 + w_2^2}\), \(\mathbf w\)'nin uzunluğu). \(\mathbf w\) ile \(b\)'yi aynı pozitif sayıyla çarpmak sınırı yerinden oynatmaz, yalnızca \(z\)'nin büyüklüğünü değiştirir.`,
      en: R`The weight vector \(\mathbf w = (w_1, w_2)\) is <b>perpendicular</b> to the boundary and points to the 1 side: moving along \(\mathbf w\) raises \(z\) fastest, while moving perpendicular to \(\mathbf w\) (along the boundary) leaves \(z\) unchanged. Turning \(\mathbf w\) therefore turns the boundary. The bias shifts the boundary parallel to itself; its distance from the origin is \(|b| / \lVert \mathbf w \rVert\) (\(\lVert \mathbf w \rVert = \sqrt{w_1^2 + w_2^2}\), the length of \(\mathbf w\)). Multiplying \(\mathbf w\) and \(b\) by the same positive number does not move the boundary; it only scales \(z\).` },
    p4: { tr: R`<b>Deneyin:</b> Sağda sınırın ortasındaki tutamağı sürükleyerek sınırı kaydırın (\(b\) değişir), \(\mathbf w\) okunun ucunu sürükleyerek döndürün (\(\mathbf w\) değişir). Fareyle düzlemin üzerinde gezinince her noktanın \(z\) değeri görünür. Sonra <b>w ve b'yi 2 ile çarp</b>'a basın: sınır kıpırdamaz, yalnızca \(\lVert\mathbf w\rVert\) ve \(z\) değerleri iki katına çıkar. İkiden fazla girdide fikir aynıdır: 3 girdide sınır bir düzlem, \(n\) girdide bir [[hyperplane|hiper düzlemdir]].`,
      en: R`<b>Try it:</b> on the right, drag the handle in the middle of the boundary to shift it (\(b\) changes) and the tip of the \(\mathbf w\) arrow to turn it (\(\mathbf w\) changes). Hover over the plane to see the \(z\) value of any point. Then press <b>Multiply w and b by 2</b>: the boundary does not move; only \(\lVert\mathbf w\rVert\) and the \(z\) values double. With more than two inputs the idea is the same: with 3 inputs the boundary is a plane, with \(n\) inputs a [[hyperplane|hyperplane]].` },
    model: { tr: R`<b>Aynı perceptron:</b> Bu düzlem yukarıdaki 1. kısmın perceptronunu gösterir. Birinde yaptığınız değişiklik ötekine de yansır; tablodaki dört satır buradaki dört noktadır.`,
      en: R`<b>The same perceptron:</b> this plane shows the perceptron of section 1. A change in one shows in the other; the four rows of the table are the four points here.` },
  },
  rule: {
    h: PLACE_TITLES["p-rule"],
    p1: { tr: R`Ağırlıkları elle bulmak iki girdide kolay, ancak 400 girdide pratikte imkânsızdır. Rosenblatt'ın [[perceptron-rule|öğrenme kuralı]] bunu örneklerden kendi başına yapar. Örnekler sırayla gösterilir: perceptron doğru tahmin yaparsa ağırlıklar değişmez; hata yaparsa ağırlıklar \(e = y - \hat y\) hatasına göre düzeltilir (\(y\) doğru etiket, \(\hat y\) model tahmini, \(\eta\) küçük pozitif bir sayı):`,
      en: R`Finding the weights by hand is easy with two inputs but practically impossible with 400. Rosenblatt's [[perceptron-rule|learning rule]] does it by itself, from examples. The examples are shown one by one. If the perceptron answers right, nothing changes; if it answers wrong, the weights are corrected according to the error \(e = y - \hat y\) (\(y\) is the right answer, \(\hat y\) the perceptron's answer, \(\eta\) a small positive number):` },
    cases: [
      { tr: R`<b>\(y = 1\), \(\hat y = 0\)</b> (1 olmalıydı, \(e = +1\)): \(\mathbf w\)'ye \(\eta\,\mathbf x\), \(b\)'ye \(\eta\) eklenir. Bu örneğin \(z\)'si büyür.`, en: R`<b>\(y = 1\), \(\hat y = 0\)</b> (should have been 1, \(e = +1\)): \(\eta\,\mathbf x\) is added to \(\mathbf w\) and \(\eta\) to \(b\). This example's \(z\) grows.` },
      { tr: R`<b>\(y = 0\), \(\hat y = 1\)</b> (0 olmalıydı, \(e = -1\)): \(\mathbf w\)'den \(\eta\,\mathbf x\), \(b\)'den \(\eta\) çıkarılır. \(z\) küçülür.`, en: R`<b>\(y = 0\), \(\hat y = 1\)</b> (should have been 0, \(e = -1\)): \(\eta\,\mathbf x\) is subtracted from \(\mathbf w\) and \(\eta\) from \(b\). \(z\) shrinks.` },
      { tr: R`<b>Doğru cevap</b> (\(e = 0\)): değişiklik yok.`, en: R`<b>Right answer</b> (\(e = 0\)): no change.` },
    ],
    p2: { tr: R`<b>Neden \(\mathbf x\) ile çarpıyoruz?</b> Yeni ağırlıkla aynı örneğin puanı \((\mathbf w + \eta e \mathbf x)\cdot\mathbf x + (b + \eta e) = z + \eta e(\lVert\mathbf x\rVert^2 + 1)\) olur. Parantez içi karelerin toplamı artı 1 olduğundan her zaman pozitiftir: puan \(e = +1\) iken kesinlikle artar, \(e = -1\) iken kesinlikle azalır; değeri 0 olan bir girdinin ağırlığı ise değişmez. [[learning-rate|Öğrenme oranı]] \(\eta\) her düzeltmenin büyüklüğüdür. Bütün örneklerin bir kez gösterilmesine [[epoch|epoch]] denir; bir epoch boyunca hiç hata olmazsa öğrenme biter.`,
      en: R`<b>Why multiply by \(\mathbf x\)?</b> On the same example, the updated score is \((\mathbf w + \eta e \mathbf x)\cdot\mathbf x + (b + \eta e) = z + \eta e(\lVert\mathbf x\rVert^2 + 1)\). Because squares plus 1 are always positive, the score strictly rises when \(e = +1\) and strictly falls when \(e = -1\), while any input equal to 0 keeps its weight unchanged. The [[learning-rate|learning rate]] \(\eta\) sets the step size. Showing every example once is an [[epoch|epoch]]; an epoch with zero mistakes ends learning.` },
    p3: { tr: R`<b>İlk güncellemeyi izleyin.</b> AND için <b>Sonraki örnek</b> düğmesine basın. \((0,0)\) satırında iki girdi de sıfır olduğu için yalnızca bias değişir. Mavi halka işlenen örneği, kesikli doğru eski sınırı gösterir. <b>Önceki örnek</b> ile geri dönün. Öğrenme oranını 0,05 yapıp aynı örneği yeniden işleyin. Puan azalsa bile tahmin neden aynı kaldı?`,
      en: R`<b>Watch the first update.</b> With AND selected, press <b>Next example</b>. Both inputs are zero at \((0,0)\), so only the bias changes. The blue ring marks the example and the dashed line shows the old boundary. Go back with <b>Previous example</b>, set the learning rate to 0.05, then try that row again. Why did the prediction stay the same even though the score fell?` },
    model: { tr: R`<b>Çok katmanlı ağa geçerken</b> eğitimde neyi azaltacağımızı bir sayıyla ifade ederiz. Buna [[loss|kayıp]] denir. [[gradient|Gradyan]], her ağırlığın küçük bir değişiminin kaybı nasıl etkileyeceğini gösterir. [[gradient-descent|Gradyan inişinde]] ağırlıkları gradyanın ters yönünde değiştiririz.`,
      en: R`<b>Moving to a multilayer network</b>, we express what we want to minimize as a number called the [[loss|loss]]. The [[gradient|gradient]] tells us how a small change in each weight would affect the loss. [[gradient-descent|Gradient descent]] moves the weights in the opposite direction to the gradient.` },
  },
  converge: {
    h: PLACE_TITLES["p-converge"],
    p1: { tr: R`İki sınıfı tek bir doğruyla ayırmak mümkünse veriye [[linear-separability|doğrusal ayrılabilir]] denir. <b>Perceptron yakınsama teoremi</b> (Novikoff, 1962), veri doğrusal ayrılabilirse perceptron kuralının sonlu sayıda düzeltmeden sonra bütün örnekleri doğru sınıflandıracağını söyler; başlangıç ağırlıkları ve örneklerin sırası ne olursa olsun.`,
      en: R`If one straight line can separate the two classes, the data is called [[linear-separability|linearly separable]]. The <b>perceptron convergence theorem</b> (Novikoff, 1962) says that if the data is linearly separable, the perceptron rule classifies every example correctly after a finite number of corrections, whatever the starting weights and the order of the examples.` },
    p2: { tr: R`Teorem bir üst sınır verir. Ağırlıklar sıfırdan başlarsa düzeltme sayısı en fazla \((R/\gamma)^2\)'dir; burada \(R\) verinin yayılım yarıçapı (en uzak noktanın uzaklığı), \(\gamma\) ise iki sınıf arasındaki güvenli koridoru ölçen [[margin|marjdır]]. \(R\) sabitken marj daraldıkça üst sınır hızla büyür; gerçek düzeltme sayısı ise başlangıca, noktalara ve gösterilme sırasına bağlıdır.`,
      en: R`The theorem gives an upper bound. From zero weights there are at most \((R/\gamma)^2\) corrections, where \(R\) is the data radius (distance of the farthest point) and \(\gamma\) is the separator's [[margin|margin]] measuring the safe corridor between the two classes. With \(R\) fixed, a tighter margin makes the upper bound grow rapidly, while the actual count depends on the starting point, data and order.` },
    space3d: {
      summary: { tr: "Sürgüdeki “Boşluk” ile tablodaki γ neden biraz farklı?", en: "Why does the slider's “Gap” differ slightly from γ in the table?" },
      text: { tr: R`Sürgüdeki “Boşluk”, 2B düzlemdeki koridor genişliğidir. Novikoff ispatı bias \(b\)'yi ayrı bir terim olarak taşımak yerine her noktaya üçüncü bir \(1\) koordinatı ekler: \(\tilde{\mathbf x} = (x_1, x_2, 1)\) ve \(\tilde{\mathbf w} = (w_1, w_2, b)\). Tablodaki \(\gamma\) ve \(R\), ispatla tam uyumlu olması için bu 3B genişletilmiş uzayda ölçüldüğünden 2B boşluktan biraz daha küçüktür.`,
        en: R`The slider's “Gap” is the corridor width in the 2D plane. Instead of carrying the bias \(b\) separately, Novikoff's proof augments every point with a third coordinate \(1\): \(\tilde{\mathbf x} = (x_1, x_2, 1)\) and \(\tilde{\mathbf w} = (w_1, w_2, b)\). The table's \(\gamma\) and \(R\) are measured in that 3D augmented space to match the proof, so \(\gamma\) is slightly smaller than the 2D gap.` },
    },
    p3: { tr: R`<b>Deneyin:</b> Önce geniş bir boşlukla (0,36), sonra çok dar bir boşlukla (0,04) <b>Eğit</b>'e basın: \((R/\gamma)^2\) üst sınırının nasıl fırladığını ve dar boşlukta genelde daha çok düzeltme gerektiğini görün. Ardından 0,02 ile 0,04'ü karşılaştırın: boşluk ayarı doğruya yakın noktaları elediği için aynı [[seed|tohumla]] bile kalan noktalar değişebilir ve gerçek sayı üst sınırın altında kaldığı sürece daha büyük boşlukta bazen biraz daha fazla düzeltme çıkabilir.`,
      en: R`<b>Try it:</b> press <b>Train</b> first at a wide gap (0.36) and then at a narrow gap (0.04) to watch the \((R/\gamma)^2\) bound soar and the required steps grow. Then compare 0.02 against 0.04: because changing the gap rejects points near the line, the retained points shift even with the same [[seed|seed]], reminding us that \((R/\gamma)^2\) is an upper bound rather than an exact count.` },
    model: { tr: R`<b>Dikkat:</b> Perceptron örnekleri ayıran <i>ilk</i> sınırda durur, en iyisinde değil. Sınır bir sınıfa çok yakın kalabilir; o yakınlara düşen yeni bir örnek kolayca yanlış sınıflanabilir. Sonraki yöntemler (örneğin destek vektör makineleri) marjı en büyük yapan sınırı arar.`,
      en: R`<b>Note:</b> the perceptron stops at the <i>first</i> boundary that separates the examples, not the best one. The boundary can end up very close to one class, and a new example that falls near it can easily be misclassified. Later methods (support vector machines, for example) look for the boundary with the largest margin.` },
  },
  xor: {
    h: PLACE_TITLES["p-xor"],
    p1: { tr: R`XOR ("ya biri ya öteki") kapısı, girdilerden yalnızca biri 1 olduğunda 1 verir. Dört noktaya bakın: iki yeşil nokta bir köşegende, iki kırmızı çarpı diğer köşegende. Hiçbir doğru yeşilleri bir yana, kırmızıları diğer yana ayıramaz: XOR doğrusal ayrılabilir değildir ve tek bir perceptron onu <b>asla</b> öğrenemez. Kural sonsuza kadar düzeltme yapar, hata hiçbir epoch'ta sıfıra inmez. Buna [[xor-problem|XOR problemi]] denir.`,
      en: R`The XOR ("one or the other") gate gives 1 when exactly one of the inputs is 1. Look at the four points: the two green dots are on one diagonal, the two red crosses on the other. No straight line can put the greens on one side and the reds on the other: XOR is not linearly separable, and a single perceptron can <b>never</b> learn it. The rule keeps correcting forever and the mistakes never reach zero in an epoch. This is called the [[xor-problem|XOR problem]].` },
    try: { tr: R`<b>Deneyin:</b> Önce tahmin edin: epoch başına hata hiç 0'a inecek mi? Sonra sağda <b>Eğit</b>'e basın ve grafiği izleyin.`,
      en: R`<b>Try it:</b> first predict: will the mistakes per epoch ever reach 0? Then press <b>Train</b> on the right and watch the chart.` },
    p2: { tr: R`<b>Neden tek doğru yetmez?</b> İki yeşil noktayı birleştiren köşegenin orta noktası \((0{,}5,\, 0{,}5)\); iki kırmızı noktanın orta noktası da aynıdır. Bu orta noktanın puanı \(z(0{,}5,\, 0{,}5) = \frac{1}{2}(w_1 + b) + \frac{1}{2}(w_2 + b)\), yani iki yeşil ucun puanlarının tam ortalamasıdır — aynı şekilde iki kırmızı ucun da ortalamasıdır. İki yeşil uçta puan pozitifse ortada da pozitif, iki kırmızı uçta sıfır veya negatifse aynı ortada sıfır veya negatif olmalıdır. İki koşul birlikte sağlanamaz.`,
      en: R`<b>Why does one line fall short?</b> Both the green diagonal and the red diagonal share the midpoint \((0.5,\, 0.5)\). Its score is \(z(0.5,\, 0.5) = \frac{1}{2}(w_1 + b) + \frac{1}{2}(w_2 + b)\), which is the exact average of the two green endpoints — and also the exact average of the two red endpoints. Positive green corners force a positive midpoint score, while nonpositive red corners force a nonpositive score at the very same point. Those two requirements cannot hold together.` },
    minsky: {
      title: { tr: "Tarihten · Minsky ve Papert (1969)", en: "History · Minsky & Papert (1969)" },
      text: { tr: R`Marvin Minsky ve Seymour Papert, <i>Perceptrons</i> (1969) kitabında tek katmanlı bir perceptronun XOR (eşlik/parity) ve şekil bağlantılılığı gibi doğrusal ayrılabilir olmayan problemleri çözemeyeceğini matematiksel olarak kanıtladı. Bu bulgu sinir ağı araştırmalarına verilen desteği uzun süre yavaşlattı (ilk “yapay zekâ kışı”); engel ancak 1980'lerde çok katmanlı ağların [[backprop|geri yayılımla]] eğitilmesiyle (2. bölüm) aşıldı.`,
        en: R`In <i>Perceptrons</i> (1969), Marvin Minsky and Seymour Papert proved mathematically that a single-layer perceptron cannot solve non-linearly-separable tasks such as XOR (parity) or connectedness. The result chilled neural-network funding for over a decade (the first “AI winter”) until multilayer networks trained with [[backprop|backpropagation]] (chapter 2) broke through in the 1980s.` },
    },
    p3: { tr: R`<b>İki katman</b> seçeneğine geçip <b>Oynat</b> düğmesine basın. İlk katmanda OR, en az bir girdinin 1 olup olmadığını sınar (mavi doğrunun üstü); NAND, iki girdinin birden 1 olduğu durumu eler (turuncu doğrunun altı). Düzlemdeki yeşil şerit, her iki koşulun birden sağlandığı (AND = 1) ara bölgedir. Kesikli bağlantılar 0, düz bağlantılar 1 taşır. \((0,1)\) ve \((1,0)\) hangi ara sonuçları üretiyor? Burada [[hidden-layer|gizli katmanın]] görevini biz belirledik. Bir sonraki bölümde bu ara gösterimi ağın kendisi öğrenecek.`,
      en: R`Switch to <b>Two layers</b> and press <b>Play</b>. In the first layer, OR checks that at least one input is 1 (above the blue line) and NAND rules out both being 1 (below the orange line). The green band on the plane is the slice where both hold together (AND = 1). Dashed lines carry 0 and solid lines carry 1. What intermediate values do \((0,1)\) and \((1,0)\) produce? Here we chose the tasks of the [[hidden-layer|hidden layer]]. In the next chapter the network learns an intermediate representation itself.` },
    model: { tr: R`<b>Neden geri yayılım basamak fonksiyonuyla çalışmaz?</b> Basamak fonksiyonunun eğimi \(z = 0\) dışında her yerde 0'dır, \(z = 0\)'da ise tanımsızdır; hata sinyali ondan geriye geçemez. Bu yüzden çok katmanlı ağlar sigmoid ya da [[relu|ReLU]] gibi eğimi olan aktivasyonlar kullanır.`,
      en: R`<b>Why doesn't backpropagation work with the step function?</b> Its slope is 0 everywhere except at \(z = 0\), where it is undefined; no error signal can pass back through it. That is why multilayer networks use activations with a slope, such as the sigmoid or [[relu|ReLU]].` },
    recap: { tr: R`<b>Özet:</b> Perceptron \(z = w_1x_1 + w_2x_2 + b\) toplamını hesaplar ve \(z > 0\) ise 1, değilse 0 der. Karar sınırı \(z = 0\) doğrusudur: \(\mathbf w\) onu döndürür, \(b\) kaydırır. Öğrenme kuralı her hatada \(\mathbf w\)'ye \(\eta\,e\,\mathbf x\), \(b\)'ye \(\eta\,e\) ekler. Veri doğrusal ayrılabilirse kural sonlu sayıda düzeltmeden sonra durur; değilse, XOR'daki gibi, hiç durmaz. Perceptronları katmanlara dizmek XOR'u çözer, ama gizli katmanı eğitmek için basamak yerine türevlenebilir bir aktivasyon ve geri yayılım gerekir: sıradaki bölümün konusu.`,
      en: R`<b>Recap:</b> the perceptron computes \(z = w_1x_1 + w_2x_2 + b\) and says 1 if \(z > 0\), otherwise 0. The decision boundary is the line \(z = 0\): \(\mathbf w\) turns it, \(b\) shifts it. The learning rule adds \(\eta\,e\,\mathbf x\) to \(\mathbf w\) and \(\eta\,e\) to \(b\) at every mistake. If the data is linearly separable the rule stops after a finite number of corrections; if not, as with XOR, it never stops. Stacking perceptrons in layers solves XOR, but training the hidden layer needs a differentiable activation instead of the step, and backpropagation: the subject of the next chapter.` },
  },
};

// =====================================================================
// Theory 1 · the neuron (shared state with section 2)
// =====================================================================
const initialGate = () => ({ w: [0.5, 0.5], b: -0.2, gate: "and", x: [1, 0] });
const P = initialGate();
const neuronViews = new Set();   // sections 1 and 2 redraw together
const neuronChanged = () => { for (const view of neuronViews) view(); };

function neuronDiagram() {
  const box = h("div", { class: "pc-neuron" });
  const root = svg("svg", { viewBox: "0 0 640 250", role: "group", "aria-label": L({ tr: "Yapay nöron: girişleri değiştirmek için tıklayın", en: "The artificial neuron: click the inputs to change them" }) });
  box.append(root);
  const g = (cls) => svg("g", { class: cls });
  const edges = g("pc-edges");
  const nodes = g("pc-nodes");
  root.append(edges, nodes);

  const inPos = [[70, 70], [70, 190]];
  const sum = [330, 130];
  const stepBox = [446, 130];
  const out = [572, 130];
  const edgeEls = inPos.map(([x, y], i) => {
    const line = svg("line", { x1: x + 30, y1: y, x2: sum[0] - 34, y2: sum[1] + (i ? 12 : -12), class: "pc-edge" });
    const wLabel = svgText((x + sum[0]) / 2 - 6, (y + sum[1]) / 2 + (i ? 26 : -16), "", "pc-wlabel", "middle");
    const prod = svgText((x + sum[0]) / 2 + 6, (y + sum[1]) / 2 + (i ? -6 : 14), "", "pc-prod", "middle");
    edges.append(line, wLabel, prod);
    return { line, wLabel, prod };
  });
  const biasLine = svg("line", { x1: sum[0], y1: 22, x2: sum[0], y2: sum[1] - 36, class: "pc-edge bias" });
  const biasHead = svg("path", { d: `M${sum[0] - 5},${sum[1] - 44} L${sum[0]},${sum[1] - 35} L${sum[0] + 5},${sum[1] - 44}`, class: "pc-head" });
  const biasLabel = svgText(sum[0] + 10, 30, "", "pc-wlabel", "start");
  edges.append(biasLine, biasHead, biasLabel,
    svg("line", { x1: sum[0] + 34, y1: sum[1], x2: stepBox[0] - 34, y2: stepBox[1], class: "pc-edge" }),
    svg("line", { x1: stepBox[0] + 34, y1: stepBox[1], x2: out[0] - 30, y2: out[1], class: "pc-edge" }));

  const inputs = inPos.map(([x, y], i) => {
    const grp = svg("g", { class: "pc-input", tabindex: 0, role: "button" });
    grp.append(svg("circle", { cx: x, cy: y, r: 28 }), svgText(x, y + 7, "", "pc-in-value", "middle"),
      svgText(x - 40, y + 6, "", "pc-in-name", "end"));
    grp.querySelectorAll("text")[1].innerHTML = `x<tspan baseline-shift="sub" font-size="12">${i + 1}</tspan>`;
    const toggle = () => { P.x[i] = 1 - P.x[i]; neuronChanged(); };
    grp.addEventListener("click", toggle);
    grp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    nodes.append(grp);
    return grp;
  });
  const sumNode = svg("g", { class: "pc-sum" });
  sumNode.append(svg("circle", { cx: sum[0], cy: sum[1], r: 34 }), svgText(sum[0], sum[1] + 10, "Σ", "pc-sigma", "middle"));
  const zLabel = svgText(sum[0], sum[1] + 58, "", "pc-zlabel", "middle");
  const stepNode = svg("g", { class: "pc-step" });
  stepNode.append(svg("rect", { x: stepBox[0] - 34, y: stepBox[1] - 30, width: 68, height: 60, rx: 9 }),
    svg("path", { d: `M${stepBox[0] - 22},${stepBox[1] + 14} H${stepBox[0]} V${stepBox[1] - 14} H${stepBox[0] + 22}`, class: "pc-step-glyph" }));
  const stepLabel = svgText(stepBox[0], stepBox[1] + 52, "", "pc-caption", "middle");
  const outNode = svg("g", { class: "pc-out" });
  outNode.append(svg("circle", { cx: out[0], cy: out[1], r: 28 }), svgText(out[0], out[1] + 7, "", "pc-in-value", "middle"));
  const outLabel = svgText(out[0], out[1] + 52, "", "pc-caption", "middle");
  nodes.append(sumNode, zLabel, stepNode, stepLabel, outNode, outLabel);
  const live = h("div", { class: "pc-live" });
  const hint = h("p", {
    class: "sub",
    text: L({
      tr: "İpucu: x₁, x₂ dairelerine veya tablo satırlarına tıklayabilirsiniz · kırmızı bağlantı pozitif, mavi bağlantı negatif ağırlığı gösterir.",
      en: "Tip: click the x₁, x₂ circles or any table row · red edges show positive weights, blue edges show negative weights.",
    }),
  });
  box.append(live, hint);

  const weightColor = (w) => lutColor("div", 127.5 + 127.5 * clamp(w / 2, -1, 1));
  box.update = () => {
    const z = gateScore(P.w, P.b, P.x);
    const yHat = stepFn(z);
    root.setAttribute("aria-label", L({ tr: `Perceptron: x₁ = ${P.x[0]}, x₂ = ${P.x[1]}, z = ${nf(z)}, çıktı ${yHat}`, en: `Perceptron: x₁ = ${P.x[0]}, x₂ = ${P.x[1]}, z = ${nf(z)}, output ${yHat}` }));
    edgeEls.forEach((e, i) => {
      e.line.style.stroke = weightColor(P.w[i]);
      e.line.style.strokeWidth = 1.5 + 3.5 * Math.min(1, Math.abs(P.w[i]) / 2);
      e.line.style.opacity = P.x[i] ? 1 : 0.35;
      e.wLabel.innerHTML = `w<tspan baseline-shift="sub" font-size="11">${i + 1}</tspan> = ${nf(P.w[i])}`;
      e.prod.textContent = `${nf(P.w[i])}·${P.x[i]} = ${nf(P.w[i] * P.x[i])}`;
    });
    biasLine.style.stroke = weightColor(P.b);
    biasLabel.textContent = `b = ${nf(P.b)}`;
    inputs.forEach((grp, i) => {
      grp.classList.toggle("on", P.x[i] === 1);
      grp.querySelector("text").textContent = String(P.x[i]);
      grp.setAttribute("aria-label", L({ tr: `Girdi x${i + 1} = ${P.x[i]}; değiştirmek için tıklayın`, en: `Input x${i + 1} = ${P.x[i]}; click to change` }));
    });
    zLabel.textContent = `z = ${nf(z)}`;
    stepLabel.textContent = L({ tr: "z > 0 ?", en: "z > 0 ?" });
    outNode.classList.toggle("on", yHat === 1);
    outNode.querySelector("text").textContent = String(yHat);
    outLabel.innerHTML = L({ tr: "çıktı ŷ", en: "output ŷ" });
    live.textContent = `\\(z = ${txp(P.w[0])}\\cdot ${P.x[0]} + ${txp(P.w[1])}\\cdot ${P.x[1]} ${txs(P.b)} = ${tx(z)} ${z > 0 ? ">" : "\\le"} 0 \\;\\Rightarrow\\; \\hat y = ${yHat}\\)`;
  };
  return box;
}

function buildNeuronDemo() {
  const demo = h("div", { class: "t-demo" });
  const diagram = neuronDiagram();
  const sliders = [
    slider("w₁", { min: -2, max: 2, step: 0.05, value: P.w[0], onInput: (v) => { P.w[0] = v; neuronChanged(); } }),
    slider("w₂", { min: -2, max: 2, step: 0.05, value: P.w[1], onInput: (v) => { P.w[1] = v; neuronChanged(); } }),
    slider("b", { min: -2, max: 2, step: 0.05, value: P.b, onInput: (v) => { P.b = v; neuronChanged(); } }),
  ];
  const reset = h("button", { type: "button", class: "btn small", text: L({ tr: "Başlangıçtaki AND", en: "Reset to initial AND" }) });
  reset.addEventListener("click", () => { Object.assign(P, initialGate()); neuronChanged(); });
  const check = h("details", {},
    h("summary", { text: L({ tr: "AND için b aralığını kontrol et", en: "Check the range of b for AND" }) }),
    h("p", { text: L({
      tr: "İki ağırlık da 0,5 iken tek düğmeye basınca 0,5 + b ≤ 0 olmalı. İkisine de basınca 1 + b > 0 olmalı. Bu iki koşul birlikte −1 < b ≤ −0,5 verir. Hiçbirine basılmadığında puan b olduğu için bu satır da doğru çıkar.",
      en: "With both weights at 0.5, pressing one button requires 0.5 + b ≤ 0. Pressing both requires 1 + b > 0. Together these give −1 < b ≤ −0.5. With both buttons released the score is b, which is negative, so that row is correct too.",
    }) }));
  const seg = gateSeg(P.gate, (g) => { P.gate = g; neuronChanged(); });
  const solve = h("button", { type: "button", class: "btn small", text: L({ tr: "Bir çözüm göster", en: "Show a solution" }) });
  solve.addEventListener("click", () => {
    const sol = GATES[P.gate].solution;
    if (!sol) { msg.dataset.flash = "1"; neuronChanged(); return; }
    P.w = [...sol[0]];
    P.b = sol[1];
    neuronChanged();
  });
  const table = h("table", { class: "data-table compact pc-truth" });
  const msg = h("p", { class: "pc-msg", role: "status" });
  demo.append(
    h("div", { class: "t-controls" }, h("span", { class: "mini-title pc-inline", text: L({ tr: "Hedef kapı", en: "Target gate" }) }), seg, reset, solve),
    diagram,
    h("div", { class: "t-controls" }, ...sliders),
    h("div", { class: "table-wrap" }, table),
    msg, check);

  const update = () => {
    diagram.update();
    sliders[0].set(P.w[0]);
    sliders[1].set(P.w[1]);
    sliders[2].set(P.b);
    seg.set(P.gate);
    const gate = GATES[P.gate];
    let right = 0;
    const rows = INPUTS.map((x, i) => {
      const z = gateScore(P.w, P.b, x);
      const yHat = stepFn(z);
      const ok = yHat === gate.y[i];
      if (ok) right++;
      const current = x[0] === P.x[0] && x[1] === P.x[1];
      const tr = h("tr", { class: `${current ? "current" : ""} ${ok ? "" : "wrong"}`.trim(), tabindex: 0 },
        h("td", { text: String(x[0]) }), h("td", { text: String(x[1]) }), h("td", { text: nf(z) }),
        h("td", { text: String(yHat) }), h("td", { text: String(gate.y[i]) }),
        h("td", { class: ok ? "pc-ok" : "pc-bad", text: ok ? "✓" : "✗" }));
      const pick = () => {
        P.x = [...x];
        neuronChanged();
        table.tBodies[0].rows[i].focus({ preventScroll: true });
      };
      tr.addEventListener("click", pick);
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      return tr;
    });
    table.replaceChildren(
      h("thead", {}, h("tr", {}, ...["x₁", "x₂", "z", "ŷ", L({ tr: `${gate.name} hedefi y`, en: `${gate.name} target y` }), ""].map((c) => h("th", { text: c })))),
      h("tbody", {}, ...rows));
    const flash = msg.dataset.flash === "1";
    delete msg.dataset.flash;
    msg.className = `pc-msg ${right === 4 ? "good" : ""}`;
    if (right === 4) msg.textContent = L({ tr: `4/4 doğru: bu ağırlıklarla perceptron ${gate.name} kapısını hesaplıyor.`, en: `4/4 right: with these weights the perceptron computes the ${gate.name} gate.` });
    else if (P.gate === "xor") {
      msg.replaceChildren(L({ tr: `${right}/4 doğru. XOR için 4/4 yapan ağırlık yok; nedenini `, en: `${right}/4 right. No weights get 4/4 for XOR; see why in ` }),
        h("a", { href: "#", "data-go": "theory:p-xor", text: L({ tr: "5. kısımda görün", en: "section 5" }) }), ".");
      if (flash) msg.classList.add("flash");
    } else msg.textContent = L({ tr: `${right}/4 doğru. Hedef: ${gate.name} (${L(gate.hint)}). Ağırlıkları ve biası değiştirin.`, en: `${right}/4 right. Target: ${gate.name} (${L(gate.hint)}). Change the weights and the bias.` });
  };
  neuronViews.add(update);
  update();
  return demo;
}

// =====================================================================
// Theory 2 · the decision boundary (draggable)
// =====================================================================
function buildBoundaryDemo() {
  const demo = h("div", { class: "t-demo" });
  const seg = gateSeg(P.gate, (g) => { P.gate = g; neuronChanged(); });
  const scale = h("button", { type: "button", class: "btn small", text: L({ tr: "w ve b'yi 2 ile çarp", en: "Multiply w and b by 2" }) });
  const half = h("button", { type: "button", class: "btn small", text: L({ tr: "… ½ ile çarp", en: "… by ½" }) });
  // Doubling must keep every value inside the sliders' range [-2, 2]: clamping one of them would move the boundary
  const canDouble = () => Math.max(Math.abs(P.w[0]), Math.abs(P.w[1]), Math.abs(P.b)) <= 1 + 1e-9;
  scale.addEventListener("click", () => { if (!canDouble()) return; P.w = P.w.map((v) => v * 2); P.b *= 2; neuronChanged(); });
  half.addEventListener("click", () => { P.w = P.w.map((v) => v / 2); P.b /= 2; neuronChanged(); });
  demo.append(h("div", { class: "t-controls" }, seg, scale, half));
  const stage = h("div", { class: "pc-stage" });
  demo.append(stage);
  const plane = createPlane(stage, { label: L({ tr: "Karar sınırı ve dört girdi noktası", en: "The decision boundary and the four input points" }) });
  planeTooltip(plane, () => P, gateScore);

  // Two handles over the canvas: shift (middle of the boundary) and turn (tip of w)
  const shiftHandle = h("button", { type: "button", class: "pc-handle shift", "aria-label": L({ tr: "Sınırı kaydır (ok tuşları)", en: "Shift the boundary (arrow keys)" }) });
  const turnHandle = h("button", { type: "button", class: "pc-handle turn", "aria-label": L({ tr: "w'yi döndür (ok tuşları)", en: "Turn w (arrow keys)" }) });
  plane.wrap.append(shiftHandle, turnHandle);
  plane.afterDraw = () => {
    for (const [el, key] of [[shiftHandle, "foot"], [turnHandle, "tip"]]) {
      const p = plane.handles?.[key];
      el.hidden = !p;
      if (!p) continue;
      const [px, py] = plane.toPx(...p);
      const inside = px >= 0 && py >= 0 && px <= plane.size && py <= plane.size;
      el.hidden = !inside;
      el.style.left = `${px}px`;
      el.style.top = `${py}px`;
    }
  };
  const norm = () => Math.hypot(P.w[0], P.w[1]);
  const pointer = (event) => {
    const box = plane.canvas.getBoundingClientRect();
    return plane.toData(event.clientX - box.left, event.clientY - box.top);
  };
  const shiftTo = (p) => { P.b = clamp(-(P.w[0] * p[0] + P.w[1] * p[1]), -2, 2); };
  /** Turning keeps ‖w‖, so a component can pass the sliders' ±2; scaling w and b together keeps the same line. */
  const fitSliders = () => {
    const scale = Math.max(Math.abs(P.w[0]), Math.abs(P.w[1])) / 2;
    if (scale > 1) {
      P.w = P.w.map((v) => v / scale);
      P.b /= scale;
    }
    P.b = clamp(P.b, -2, 2);
  };
  const turnTo = (p) => {
    const f = plane.handles?.foot;
    if (!f) return;
    const ang = Math.atan2(p[1] - f[1], p[0] - f[0]);
    const n = norm();
    P.w = [n * Math.cos(ang), n * Math.sin(ang)];
    P.b = -(P.w[0] * f[0] + P.w[1] * f[1]);
    fitSliders();
  };
  for (const [el, move] of [[shiftHandle, shiftTo], [turnHandle, turnTo]]) {
    el.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      el.setPointerCapture(event.pointerId);
      el.classList.add("dragging");
    });
    el.addEventListener("pointermove", (event) => {
      if (!el.hasPointerCapture(event.pointerId)) return;
      move(pointer(event));
      neuronChanged();
    });
    const end = () => el.classList.remove("dragging");
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }
  shiftHandle.addEventListener("keydown", (event) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    if (!d) return;
    event.preventDefault();
    P.b = clamp(Math.round((P.b + 0.05 * d) * 20) / 20, -2, 2);   // on the slider's grid: -0.5, not -0.49999999999999994
    neuronChanged();
  });
  turnHandle.addEventListener("keydown", (event) => {
    const d = { ArrowUp: 1, ArrowLeft: 1, ArrowDown: -1, ArrowRight: -1 }[event.key];
    if (!d || !plane.handles) return;
    event.preventDefault();
    const f = plane.handles.foot;
    const ang = Math.atan2(P.w[1], P.w[0]) + d * (5 * Math.PI / 180);
    const n = norm();
    P.w = [n * Math.cos(ang), n * Math.sin(ang)];
    P.b = -(P.w[0] * f[0] + P.w[1] * f[1]);
    fitSliders();
    neuronChanged();
  });

  const readout = h("div", { class: "pc-readout" });
  const legend = h("div", { class: "pc-legend" },
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch", style: "background:var(--series-3)" }), L({ tr: "Sınıf 1 (y = 1)", en: "Class 1 (y = 1)" })),
    h("span", { class: "pc-legend-item" }, h("span", { style: "color:var(--critical);font-weight:700", text: "✕" }), L({ tr: "Sınıf 0 (y = 0)", en: "Class 0 (y = 0)" })),
    h("span", { class: "pc-legend-item" }, h("span", { class: "pc-swatch ring" }), L({ tr: "Yanlış taraf", en: "Misclassified" })));
  demo.append(legend, readout);
  const update = () => {
    seg.set(P.gate);
    scale.disabled = !canDouble();
    scale.title = scale.disabled
      ? L({ tr: "Değerler sürgü sınırı (±2) içinde kalmalı: önce “… ½ ile çarp” düğmesine basın.", en: "Values must stay within the ±2 slider range: press “… by ½” first." })
      : "";
    const gate = GATES[P.gate];
    plane.draw({
      classify: (x, y) => stepFn(gateScore(P.w, P.b, [x, y])),
      lines: [{ w: P.w, b: P.b }],
      normal: { w: P.w, b: P.b },
      points: INPUTS.map((x, i) => ({ x, y: gate.y[i], wrong: stepFn(gateScore(P.w, P.b, x)) !== gate.y[i] })),
      coords: true,
    });
    const n = norm();
    const wrong = INPUTS.filter((x, i) => stepFn(gateScore(P.w, P.b, x)) !== gate.y[i]).length;
    readout.replaceChildren(
      h("div", { class: "pc-eq", text: n > 1e-9 ? `\\(${boundaryTex(P.w, P.b)}\\)` : L({ tr: "w = 0: sınır yok, her nokta aynı sınıfta", en: "w = 0: no boundary, every point is in the same class" }) }),
      h("div", { class: "t-stats" },
        h("span", {}, `\\(\\lVert\\mathbf w\\rVert = ${tx(n)}\\)`),
        n > 1e-9 ? h("span", {}, L({ tr: "orijine uzaklık ", en: "distance from the origin " }), `\\(|b|/\\lVert\\mathbf w\\rVert = ${tx(Math.abs(P.b) / n)}\\)`) : null,
        h("span", { class: wrong ? "pc-bad" : "pc-ok" }, wrong
          ? L({ tr: `${gate.name}: ${wrong} nokta yanlış tarafta (kesikli halka)`, en: `${gate.name}: ${wrong} ${wrong === 1 ? "point" : "points"} on the wrong side (dashed ring)` })
          : L({ tr: `${gate.name}: her nokta doğru tarafta ✓`, en: `${gate.name}: every point on the right side ✓` }))));
  };
  neuronViews.add(update);
  update();
  return demo;
}

// =====================================================================
// Theory 3 · the learning rule, one example at a time
// =====================================================================
// Chosen so AND, OR and NAND all end with every point clearly off the boundary
const RULE_START = { w: [-0.4, 0.4], b: 0.1 };
const RS = { gate: "and", eta: 0.2, model: null, i: 0, epoch: 1, mistakes: 0, history: [], log: [], last: null, done: false, timer: 0 };
const ruleProbe = { bias: -1, label: 1 };

function buildRuleProbe() {
  const bias = h("select", {}, ...[-1, 0].map((b) => h("option", { value: b, selected: b === ruleProbe.bias, text: fmtNum(b, 0) })));
  const label = h("select", {}, ...[0, 1].map((y) => h("option", { value: y, selected: y === ruleProbe.label, text: String(y) })));
  const result = h("p", { id: "p-rule-probe-result", role: "status" });

  function update() {
    ruleProbe.bias = Number(bias.value);
    ruleProbe.label = Number(label.value);
    const point = [0, 0];
    const model = { w: [0, 0], b: ruleProbe.bias };
    const before = ruleStep(model, point, ruleProbe.label, 0.2);
    const score = zOf(model.w, model.b, point);
    const prediction = stepFn(score);
    result.textContent = L({
      tr: `Puan z ${nf(before.z, 1)} → ${nf(score, 1)} · tahmin ${before.yHat} → ${prediction} · hedef ${ruleProbe.label} · ${before.e ? "bias güncellendi" : "güncelleme yok"}.`,
      en: `Score z ${nf(before.z, 1)} → ${nf(score, 1)} · prediction ${before.yHat} → ${prediction} · target ${ruleProbe.label} · ${before.e ? "bias updated" : "no update"}.`,
    });
  }

  bias.addEventListener("change", update);
  label.addEventListener("change", update);
  update();
  return h("details", { id: "p-rule-probe" },
    h("summary", { text: L({ tr: "Puan değişince sınıf da değişir mi?", en: "Does the class change when the score does?" }) }),
    h("p", { text: L({
      tr: "Tek örnekte x = (0, 0), w = (0, 0) ve η = 0,2. Başlangıç puanını sıfır seçin, ardından iki etiketi de deneyin. Hangi durumda düzeltme yapılır?",
      en: "For this single example x = (0, 0), w = (0, 0) and η = 0.2. Set the starting score to zero and try both labels. When does an update happen?",
    }) }),
    h("div", { class: "t-controls" },
      h("label", {}, L({ tr: "Başlangıç puanı z ", en: "Starting score z " }), bias),
      h("label", {}, L({ tr: "Hedef etiket y ", en: "Target label y " }), label)),
    result);
}
function resetRule() {
  RS.model = { w: [...RULE_START.w], b: RULE_START.b };
  Object.assign(RS, { i: 0, epoch: 1, mistakes: 0, history: [], log: [], last: null, done: false });
}
resetRule();

function ruleNext() {
  if (RS.done) return;
  const k = RS.i;
  const res = gateRuleStep(RS.model, INPUTS[k], GATES[RS.gate].y[k], RS.eta);
  RS.last = { ...res, k, epoch: RS.epoch, eta: RS.eta };
  RS.log.push(RS.last);
  if (res.e) RS.mistakes++;
  RS.i++;
  if (RS.i === INPUTS.length) {
    RS.history.push(RS.mistakes);
    if (RS.mistakes === 0) RS.done = true;
    else if (RS.epoch >= 30) RS.done = true;
    else {
      RS.epoch++;
      RS.i = 0;
      RS.mistakes = 0;
    }
  }
}

function buildRuleDemo() {
  const demo = h("div", { class: "t-demo" });
  const seg = gateSeg(RS.gate, (g) => { RS.gate = g; stop(); resetRule(); update(); });
  const eta = slider("η", { min: 0.05, max: 1, step: 0.05, value: RS.eta, onInput: (v) => { RS.eta = v; } });
  const next = h("button", { type: "button", class: "btn small primary", text: L({ tr: "Sonraki örnek ›", en: "Next example ›" }) });
  const prev = h("button", { type: "button", class: "btn small", text: L({ tr: "‹ Önceki örnek", en: "‹ Previous example" }) });
  const epochBtn = h("button", { type: "button", class: "btn small", text: L({ tr: "Epoch'u bitir »", en: "Finish the epoch »" }) });
  const play = h("button", { type: "button", class: "btn small" });
  const reset = h("button", { type: "button", class: "btn small", text: L({ tr: "Baştan", en: "Start over" }) });
  demo.append(h("div", { class: "t-controls" }, seg, eta), h("div", { class: "t-controls" }, prev, next, epochBtn, play, reset));
  const status = h("p", { class: "pc-msg", role: "status" });
  const stage = h("div", { class: "pc-stage" });
  demo.append(status, h("div", { class: "pc-rule-grid" }, stage, h("div", { class: "pc-calc" })));
  const plane = createPlane(stage, { label: L({ tr: "Öğrenme kuralı: sınır her düzeltmede hareket eder", en: "The learning rule: the boundary moves at each correction" }) });
  planeTooltip(plane, () => RS.model, gateScore);
  const calc = demo.querySelector(".pc-calc");
  const table = h("table", { class: "data-table compact pc-log" });
  demo.append(h("div", { class: "table-wrap pc-log-wrap" }, table));

  function stop() {
    clearInterval(RS.timer);
    RS.timer = 0;
    play.textContent = L({ tr: "▶ Oynat", en: "▶ Play" });
  }
  next.addEventListener("click", () => { stop(); ruleNext(); update(); });
  prev.addEventListener("click", () => {
    stop();
    const step = RS.log.pop();
    if (!step) return;
    RS.model = step.before;
    RS.epoch = step.epoch;
    RS.i = step.k;
    RS.eta = step.eta;
    RS.last = RS.log.at(-1);
    RS.history.length = RS.epoch - 1;
    RS.mistakes = RS.log.slice(RS.history.length * INPUTS.length).filter((row) => row.e).length;
    RS.done = false;
    update();
  });
  epochBtn.addEventListener("click", () => {
    stop();
    const epoch = RS.epoch;
    do ruleNext(); while (!RS.done && RS.epoch === epoch && RS.i !== 0);
    update();
  });
  play.addEventListener("click", () => {
    if (RS.timer) { stop(); return; }
    if (RS.done) resetRule();
    play.textContent = L({ tr: "❚❚ Durdur", en: "❚❚ Pause" });
    RS.timer = setInterval(() => {
      ruleNext();
      update();
      if (RS.done || !demo.isConnected) stop();
    }, 2000);
  });
  reset.addEventListener("click", () => { stop(); resetRule(); update(); });
  stop();
  RS.stop = stop;

  function update() {
    seg.set(RS.gate);
    eta.set(RS.eta);
    const m = RS.model;
    const gate = GATES[RS.gate];
    const last = RS.last;
    const lines = [];
    if (last?.e) lines.push({ w: last.before.w, b: last.before.b, ghost: true });
    lines.push({ w: m.w, b: m.b });
    plane.draw({
      classify: (x, y) => stepFn(gateScore(m.w, m.b, [x, y])),
      lines,
      normal: { w: m.w, b: m.b },
      points: INPUTS.map((x, i) => ({ x, y: gate.y[i], current: last && last.k === i, wrong: stepFn(gateScore(m.w, m.b, x)) !== gate.y[i] })),
      coords: true,
    });
    next.disabled = RS.done;
    prev.disabled = !RS.log.length;
    epochBtn.disabled = RS.done;

    // The calculation for the last example
    if (!last) {
      calc.replaceChildren(h("p", { class: "sub", text: L({
        tr: `Başlangıç: w = (${nf(m.w[0])}; ${nf(m.w[1])}), b = ${nf(m.b)}. İlk örneği görmek için "Sonraki örnek"e basın.`,
        en: `Start: w = (${nf(m.w[0])}, ${nf(m.w[1])}), b = ${nf(m.b)}. Press "Next example" to see the first example.` }) }));
    } else {
      const { x, y, z, yHat, e, before, after } = last;
      const rows = [
        h("div", { class: "pc-calc-head", text: L({ tr: `Epoch ${last.epoch}, örnek ${last.k + 1}: x = (${x[0]}, ${x[1]}), hedef y = ${y}`, en: `Epoch ${last.epoch}, example ${last.k + 1}: x = (${x[0]}, ${x[1]}), target y = ${y}` }) }),
        h("div", { text: `\\(z = ${txp(before.w[0])}\\cdot ${x[0]} + ${txp(before.w[1])}\\cdot ${x[1]} ${txs(before.b)} = ${tx(z)} \\;\\Rightarrow\\; \\hat y = ${yHat}\\)` }),
        h("div", { text: `\\(e = y - \\hat y = ${y} - ${yHat} = ${e}\\)` }),
      ];
      if (!e) rows.push(h("div", { class: "pc-ok", text: L({ tr: "Doğru cevap: ağırlıklar değişmez.", en: "Right answer: the weights stay." }) }));
      else {
        const k = `${tx(last.eta)}\\cdot(${e})`;
        const newZ = gateScore(after.w, after.b, x);
        const changed = stepFn(newZ) === y;
        rows.push(
          h("div", { text: `\\(w_1 \\leftarrow ${tx(before.w[0])} + ${k}\\cdot ${x[0]} = ${tx(after.w[0])}\\)` }),
          h("div", { text: `\\(w_2 \\leftarrow ${tx(before.w[1])} + ${k}\\cdot ${x[1]} = ${tx(after.w[1])}\\)` }),
          h("div", { text: `\\(b \\leftarrow ${tx(before.b)} + ${k} = ${tx(after.b)}\\)` }),
          h("div", { class: changed ? "pc-ok" : "pc-bad", text: L({
            tr: `Aynı örnekte puan ${nf(z)} → ${nf(newZ)}, tahmin ${yHat} → ${stepFn(newZ)}. ${changed ? "Bu örnek artık doğru." : "Tek güncelleme sınıfı değiştirmeye yetmedi."}`,
            en: `On the same example the score went from ${nf(z)} to ${nf(newZ)}, prediction ${yHat} → ${stepFn(newZ)}. ${changed ? "This example is now correct." : "One update did not change the class."}`,
          }) }));
      }
      calc.replaceChildren(...rows);
    }

    // Status
    const converged = RS.done && RS.history.at(-1) === 0;
    status.className = `pc-msg ${converged ? "good" : RS.done ? "bad" : ""}`;
    if (converged) status.textContent = L({ tr: `Epoch ${RS.epoch} hiç hatasız geçti: perceptron ${gate.name}'i öğrendi ✓ (toplam ${RS.log.filter((r) => r.e).length} düzeltme)`, en: `Epoch ${RS.epoch} passed without a mistake: the perceptron has learned ${gate.name} ✓ (${RS.log.filter((r) => r.e).length} corrections in all)` });
    else if (RS.done) status.textContent = RS.gate === "xor"
      ? L({ tr: "30 epoch sonunda hâlâ hata var. XOR’u tek doğruyla ayırmanın neden mümkün olmadığını 5. kısımda inceleyin.", en: "Mistakes remain after 30 epochs. Section 5 explains why a single line cannot separate XOR." })
      : L({ tr: "30 epoch sınırına ulaştınız. Bu sonuç tek başına verinin ayrılamayacağını göstermez. Baştan başlayıp farklı bir öğrenme oranı deneyin.", en: "You reached the 30-epoch limit. That alone cannot prove the data are inseparable. Restart with a different learning rate." });
    else status.textContent = L({ tr: `Epoch ${RS.epoch} · bu epoch'ta şu ana kadar ${RS.mistakes} hata${RS.history.length ? ` · önceki epoch'lar: ${RS.history.join(", ")}` : ""}`, en: `Epoch ${RS.epoch} · ${RS.mistakes} ${RS.mistakes === 1 ? "mistake" : "mistakes"} so far in this epoch${RS.history.length ? ` · earlier epochs: ${RS.history.join(", ")}` : ""}` });

    // Log of the steps (latest first)
    const head = ["#", "Epoch", "x", "y", "z", "ŷ", "e", "w₁", "w₂", "b"];
    table.replaceChildren(
      h("caption", { class: "sub", text: L({ tr: "Adım günlüğü (en son adım en üstte)", en: "Step log (newest step at the top)" }) }),
      h("thead", {}, h("tr", {}, ...head.map((c) => h("th", { text: c })))),
      h("tbody", {}, ...(RS.log.length ? RS.log.map((r, n) => h("tr", { class: r.e ? "pc-upd" : "" },
        h("td", { text: String(n + 1) }), h("td", { text: String(r.epoch) }), h("td", { text: `(${r.x[0]}, ${r.x[1]})` }),
        h("td", { text: String(r.y) }), h("td", { text: nf(r.z) }), h("td", { text: String(r.yHat) }),
        h("td", { text: r.e > 0 ? "+1" : String(r.e) }), h("td", { text: nf(r.after.w[0]) }), h("td", { text: nf(r.after.w[1]) }),
        h("td", { text: nf(r.after.b) }))).reverse()
        : [h("tr", { class: "empty" }, h("td", { colspan: head.length, text: L({ tr: "Henüz adım yok", en: "No steps yet" }) }))])));
  }
  update();
  return demo;
}

// =====================================================================
// Theory 4 · margin and the number of corrections
// =====================================================================
const CV = { gap: 0.2, seed: 7, runs: [], data: null, model: null, history: [] };

/** n points in the unit square, labeled by a fixed line, with nothing closer to it than gap/2. */
function separableData(gap, seed, n = 40) {
  const rand = seeded(seed);
  const ang = rand() * Math.PI * 2;
  const u = [Math.cos(ang), Math.sin(ang)];
  const c = [0.5, 0.5];
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 20000) {
    const x = [0.04 + rand() * 0.92, 0.04 + rand() * 0.92];
    const s = u[0] * (x[0] - c[0]) + u[1] * (x[1] - c[1]);
    if (Math.abs(s) < gap / 2) continue;
    pts.push({ x, y: s > 0 ? 1 : 0 });
  }
  // Theorem bound with this separator, in the augmented space (x1, x2, 1)
  const wt = [u[0], u[1], -(u[0] * c[0] + u[1] * c[1])];
  const nt = Math.hypot(...wt);
  let gamma = Infinity;
  let R = 0;
  for (const p of pts) {
    const t = p.y ? 1 : -1;
    gamma = Math.min(gamma, (t * (wt[0] * p.x[0] + wt[1] * p.x[1] + wt[2])) / nt);
    R = Math.max(R, Math.hypot(p.x[0], p.x[1], 1));
  }
  return { pts, true: { w: [u[0], u[1]], b: wt[2] }, gamma, bound: Math.floor((R / gamma) ** 2) };
}

function trainToConvergence(pts, eta = 0.5, maxEpochs = 500) {
  const model = { w: [0, 0], b: 0 };
  const history = [];
  let corrections = 0;
  for (let epoch = 0; epoch < maxEpochs; epoch++) {
    let m = 0;
    for (const p of pts) if (ruleStep(model, p.x, p.y, eta).e) m++;
    history.push(m);
    corrections += m;
    if (!m) break;
  }
  return { model, history, corrections, converged: history.at(-1) === 0 };
}

function buildConvergeDemo() {
  const demo = h("div", { class: "t-demo" });
  const gap = slider(L({ tr: "Boşluk", en: "Gap" }), { min: 0.02, max: 0.4, step: 0.02, value: CV.gap, onInput: (v) => { CV.gap = v; CV.data = null; CV.model = null; CV.history = []; update(); } });
  const train = h("button", { type: "button", class: "btn small primary", text: L({ tr: "Eğit", en: "Train" }) });
  const fresh = h("button", { type: "button", class: "btn small", text: L({ tr: "Yeni veri", en: "New data" }) });
  const clear = h("button", { type: "button", class: "btn small", text: L({ tr: "Tabloyu temizle", en: "Clear the table" }) });
  demo.append(h("div", { class: "t-controls" }, gap, train, fresh, clear));
  const grid = h("div", { class: "pc-two" });
  const stage = h("div", { class: "pc-stage" });
  const right = h("div", { class: "pc-side-stack" });
  grid.append(stage, right);
  demo.append(grid);
  const plane = createPlane(stage, { domain: [-0.1, 1.1, -0.1, 1.1], ticks: [0, 0.5, 1], label: L({ tr: "Doğrusal ayrılabilir iki sınıf", en: "Two linearly separable classes" }) });
  planeTooltip(plane, () => CV.model);
  const chart = chartHost(150);
  const table = h("table", { class: "data-table compact" });
  right.append(h("div", { class: "mini-title", text: L({ tr: "Epoch başına hata", en: "Mistakes per epoch" }) }), chart,
    h("div", { class: "table-wrap" }, table));

  train.addEventListener("click", () => {
    CV.data ??= separableData(CV.gap, CV.seed);
    const res = trainToConvergence(CV.data.pts);
    CV.model = res.model;
    CV.history = res.history;
    CV.runs.push({ gap: CV.gap, seed: CV.seed, gamma: CV.data.gamma, corrections: res.corrections, epochs: res.history.length, bound: CV.data.bound, converged: res.converged });
    update();
  });
  fresh.addEventListener("click", () => { CV.seed++; CV.data = null; CV.model = null; CV.history = []; update(); });
  clear.addEventListener("click", () => { CV.runs = []; update(); });

  function update() {
    gap.set(CV.gap);
    CV.data ??= separableData(CV.gap, CV.seed);
    const m = CV.model;
    plane.draw({
      classify: m ? (x, y) => stepFn(zOf(m.w, m.b, [x, y])) : null,
      lines: m ? [{ w: m.w, b: m.b }] : [],
      normal: m ? { w: m.w, b: m.b, length: 0.22 } : null,
      points: CV.data.pts.map((p) => ({ ...p, wrong: m ? stepFn(zOf(m.w, m.b, p.x)) !== p.y : false })),
    });
    mistakesChart(chart, CV.history);
    const head = [L({ tr: "Boşluk", en: "Gap" }), L({ tr: "Tohum", en: "Seed" }), "γ",
      L({ tr: "Düzeltme", en: "Corrections" }), "Epoch", L({ tr: "Teorem sınırı", en: "Theorem bound" })];
    table.replaceChildren(
      h("thead", {}, h("tr", {}, ...head.map((c) => h("th", { text: c })))),
      h("tbody", {}, ...(CV.runs.length ? CV.runs.map((r) => h("tr", { title: r.converged ? null : L({ tr: `${r.epochs} epoch'ta bitmedi: eğitim burada kesildi`, en: `Not finished after ${r.epochs} epochs: training was cut off here` }) },
        h("td", { text: nf(r.gap) }), h("td", { text: r.seed }), h("td", { text: nf(r.gamma, 3) }),
        h("td", { text: `${fmtNum(r.corrections, 0)}${r.converged ? "" : "+"}` }), h("td", { text: `${fmtNum(r.epochs, 0)}${r.converged ? "" : "+"}` }),
        h("td", { text: `≤ ${fmtNum(r.bound, 0)}` }))).reverse()
        : [h("tr", { class: "empty" }, h("td", { colspan: head.length, text: L({ tr: "Eğit'e basın", en: "Press Train" }) }))])));
  }
  update();
  return demo;
}

// =====================================================================
// Theory 5 · XOR: one perceptron fails, two layers succeed
// =====================================================================
const XS = { mode: "one", model: null, i: 0, row: 0, mistakes: 0, history: [], timer: 0 };
const XOR_START = { w: [0.3, -0.2], b: 0.1 };
const resetXor = () => Object.assign(XS, { model: { w: [...XOR_START.w], b: XOR_START.b }, i: 0, mistakes: 0, history: [] });
resetXor();
const HIDDEN = [
  { name: "OR", w: [1, 1], b: -0.5, color: "lineB" },
  { name: "NAND", w: [-1, -1], b: 1.5, color: "line" },
];
const twoLayer = (x) => {
  const hdn = HIDDEN.map((n) => stepFn(zOf(n.w, n.b, x)));
  return { hdn, out: stepFn(zOf([1, 1], -1.5, hdn)) };
};

function buildXorDemo() {
  const demo = h("div", { class: "t-demo" });
  const play = h("button", { type: "button", class: "btn small primary" });
  const reset = h("button", { type: "button", class: "btn small", text: L({ tr: "Baştan", en: "Start over" }) });
  const oneControls = h("div", { class: "t-controls" }, play, reset);
  const seg = segmented([["one", L({ tr: "Tek perceptron", en: "One perceptron" })], ["two", L({ tr: "İki katman", en: "Two layers" })]], XS.mode,
    (m) => { XS.mode = m; stop(); rows.stop(); update(); }, L({ tr: "Model", en: "Model" }));
  demo.append(h("div", { class: "t-controls" }, seg), oneControls);
  const status = h("p", { class: "pc-msg", role: "status" });
  const grid = h("div", { class: "pc-two" });
  const stage = h("div", { class: "pc-stage" });
  const side = h("div", { class: "pc-side-stack" });
  grid.append(stage, side);
  const twoControls = h("div");
  demo.append(twoControls, status, grid);
  const plane = createPlane(stage, { label: L({ tr: "XOR'un dört noktası", en: "The four points of XOR" }) });
  planeTooltip(plane, () => (XS.mode === "one" ? XS.model : null), gateScore);
  const chart = chartHost(150);
  const chartBox = h("div", {}, h("div", { class: "mini-title", text: L({ tr: "Epoch başına hata (tek perceptron)", en: "Mistakes per epoch (one perceptron)" }) }), chart);
  const net = h("div", { class: "pc-net" });
  const table = h("table", { class: "data-table compact pc-truth" });
  const twoBox = h("div", { class: "pc-side-stack" }, net, h("div", { class: "table-wrap" }, table));
  side.append(chartBox, twoBox);

  function stop() {
    clearInterval(XS.timer);
    XS.timer = 0;
    play.textContent = L({ tr: "▶ Eğit", en: "▶ Train" });
  }
  const stepOnce = () => {
    const y = GATES.xor.y[XS.i];
    if (gateRuleStep(XS.model, INPUTS[XS.i], y, 0.25).e) XS.mistakes++;
    XS.i++;
    if (XS.i === 4) {
      XS.history.push(XS.mistakes);
      XS.i = 0;
      XS.mistakes = 0;
    }
  };
  play.addEventListener("click", () => {
    if (XS.timer) { stop(); return; }
    if (XS.history.length >= 60) resetXor();
    play.textContent = L({ tr: "❚❚ Durdur", en: "❚❚ Pause" });
    XS.timer = setInterval(() => {
      stepOnce();
      if (XS.history.length >= 60 || !demo.isConnected) stop();
      update();
    }, 120);
  });
  reset.addEventListener("click", () => { stop(); resetXor(); update(); });
  stop();
  XS.stop = () => { if (XS.timer) { stop(); update(); } };

  // The diagram, point and truth-table row follow the same pair of inputs.
  const drawNet = (x, result) => {
    const values = { x1: x[0], x2: x[1], h1: result.hdn[0], h2: result.hdn[1], o: result.out };
    const root = svg("svg", { viewBox: "0 0 360 170", role: "img", "aria-label": L({ tr: "İki katmanlı ağ: x₁ ve x₂, OR ve NAND nöronlarına, onlar da AND nöronuna bağlı", en: "Two-layer network: x₁ and x₂ feed an OR and a NAND neuron, which feed an AND neuron" }) });
    const pos = { x1: [40, 45], x2: [40, 125], h1: [170, 45], h2: [170, 125], o: [300, 85] };
    for (const [a, b] of [["x1", "h1"], ["x2", "h1"], ["x1", "h2"], ["x2", "h2"], ["h1", "o"], ["h2", "o"]]) {
      root.append(svg("line", { x1: pos[a][0] + 20, y1: pos[a][1], x2: pos[b][0] - 24, y2: pos[b][1],
        class: "pc-edge thin", style: values[a] ? "stroke:var(--accent);stroke-width:3" : "stroke-dasharray:4 3" }));
    }
    const node = (key, label, cls, sub) => {
      root.append(svg("circle", { cx: pos[key][0], cy: pos[key][1], r: key[0] === "x" ? 20 : 24,
        style: values[key] ? "fill:var(--accent-soft)" : null, class: `pc-net-node ${cls}` }));
      root.append(svgText(pos[key][0], pos[key][1] - 2, label, "pc-net-label", "middle"),
        svgText(pos[key][0], pos[key][1] + 13, String(values[key]), "pc-net-label", "middle"));
      if (sub) root.append(svgText(pos[key][0], pos[key][1] + 40, sub, "pc-caption", "middle"));
    };
    node("x1", "x₁", "in");
    node("x2", "x₂", "in");
    node("h1", "OR", "h1");
    node("h2", "NAND", "h2", L({ tr: "gizli katman", en: "hidden layer" }));
    node("o", "AND", "o", L({ tr: "çıktı", en: "output" }));
    net.replaceChildren(root);
  };
  // Keep the same DOM rows so keyboard focus survives each frame.
  const truthRows = INPUTS.map((x, i) => {
    const r = twoLayer(x);
    const row = h("tr", { tabindex: 0 },
      h("td", { text: String(x[0]) }), h("td", { text: String(x[1]) }), h("td", { text: String(r.hdn[0]) }),
      h("td", { text: String(r.hdn[1]) }), h("td", { text: String(r.out) }), h("td", { class: "pc-ok", text: `${GATES.xor.y[i]} ✓` }));
    const pick = () => { rows.go(i); row.focus({ preventScroll: true }); };
    row.addEventListener("click", pick);
    row.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    return row;
  });
  table.append(
    h("thead", {}, h("tr", {}, ...["x₁", "x₂", "OR", "NAND", "AND → ŷ", "XOR"].map((c) => h("th", { text: c })))),
    h("tbody", {}, ...truthRows));
  const rows = stepPlayer({ id: "p-xor-steps", count: INPUTS.length, initial: XS.row, interval: 2600,
    paint: (row) => { XS.row = row; update(); } });
  twoControls.append(rows.element);

  function update() {
    seg.set(XS.mode);
    const one = XS.mode === "one";
    oneControls.hidden = !one;
    twoControls.hidden = one;
    chartBox.hidden = !one;
    twoBox.hidden = one;
    if (one) {
      const m = XS.model;
      plane.draw({
        classify: (x, y) => stepFn(gateScore(m.w, m.b, [x, y])),
        lines: [{ w: m.w, b: m.b }],
        normal: { w: m.w, b: m.b },
        points: INPUTS.map((x, i) => ({ x, y: GATES.xor.y[i], wrong: stepFn(gateScore(m.w, m.b, x)) !== GATES.xor.y[i], current: XS.timer && XS.i === i })),
        coords: true,
      });
      mistakesChart(chart, XS.history, { max: 4 });
      const zeros = XS.history.filter((m_) => m_ === 0).length;
      status.className = `pc-msg ${XS.history.length >= 10 ? "bad" : ""}`;
      status.textContent = XS.history.length
        ? L({ tr: `${XS.history.length} epoch: epoch başına hata ${Math.min(...XS.history)} ile ${Math.max(...XS.history)} arasında kaldı, hatasız epoch sayısı ${zeros}. Sınır her epoch'ta yer değiştiriyor ama dört noktayı asla ayıramıyor.`,
          en: `${XS.history.length} epochs: the mistakes per epoch stayed between ${Math.min(...XS.history)} and ${Math.max(...XS.history)}, epochs without a mistake: ${zeros}. The boundary moves in every epoch but never separates the four points.` })
        : L({ tr: "Eğit'e basın ve perceptronun XOR'u öğrenmeye çalışmasını izleyin.", en: "Press Train and watch the perceptron try to learn XOR." });
    } else {
      plane.draw({
        classify: (x, y) => twoLayer([x, y]).out,
        lines: HIDDEN.map((n) => ({ w: n.w, b: n.b, color: COLORS[n.color], label: n.name })),
        points: INPUTS.map((x, i) => ({ x, y: GATES.xor.y[i], current: i === XS.row })),
        coords: true,
      });
      status.className = "pc-msg good";
      const x = INPUTS[XS.row];
      const result = twoLayer(x);
      drawNet(x, result);
      const [or, nand] = result.hdn;
      const path = `(${x.join(", ")}) → OR = ${or}, NAND = ${nand} → AND = ${result.out}`;
      status.textContent = path + ". " + (!or
        ? L({ tr: "Hiçbir girdi 1 olmadığı için OR sıfır.", en: "Neither input is 1, so OR gives zero." })
        : !nand ? L({ tr: "İki girdi de 1 olduğu için NAND sıfır.", en: "Both inputs are 1, so NAND gives zero." })
        : L({ tr: "İki koşul da sağlanıyor. Bu nokta iki doğrunun arasında.", en: "Both conditions hold. This point lies between the two lines." }));
      truthRows.forEach((row, i) => {
        row.classList.toggle("current", i === XS.row);
        if (i === XS.row) row.setAttribute("aria-current", "true");
        else row.removeAttribute("aria-current");
      });
    }
  }
  return demo;
}

// =====================================================================
// Theory tab: assembling the sections
// =====================================================================
const MATH_LINKS = { "p-neuron": "pm-notation", "p-boundary": "pm-geometry", "p-rule": "pm-rule", "p-converge": "pm-converge", "p-xor": "pm-xor" };

const sectionCard = (id, num, text, paragraphs, demo) => KIT.sectionCard(id, num, text.h, paragraphs, demo, MATH_LINKS[id]);

function buildTheory() {
  const panel = $("#panel-theory");
  const intro = TEXT.intro;
  const bio = h("div", { class: "pc-bio" }, h("div", { class: "mini-title", text: L(intro.bio.title) }),
    h("dl", {}, ...intro.bio.rows.flatMap(([a, b]) => [html("dt", {}, a), html("dd", {}, b)])));
  const fact = h("div", { role: "note", class: "tut-callout info" }, h("span", { class: "tut-callout-icon", text: "ℹ️", "aria-hidden": "true" }),
    h("div", {}, h("strong", { text: L(intro.fact.title) }), html("p", {}, intro.fact.text)));
  const introCard = h("div", { class: "card t-intro pc-intro", id: "p-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: L(intro.h) }), ...intro.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, bio, fact));

  const N = TEXT.neuron;
  const B = TEXT.boundary;
  const Rt = TEXT.rule;
  const C = TEXT.converge;
  const X = TEXT.xor;
  const cases = h("ul", { class: "pc-cases" }, ...Rt.cases.map((c) => html("li", {}, c)));
  panel.replaceChildren(
    introCard,
    sectionCard("p-neuron", 1, N, [html("p", {}, N.p1), formula(R`z = w_1 x_1 + w_2 x_2 + b`), html("p", {}, N.p2),
      formula(R`\hat y = \begin{cases} 1 & z > 0 \\ 0 & z \le 0 \end{cases}`), html("p", {}, N.p3), html("p", {}, N.p4),
      html("div", { class: "in-model" }, N.model)], buildNeuronDemo()),
    sectionCard("p-boundary", 2, B, [html("p", {}, B.p1), formula(R`w_1 x_1 + w_2 x_2 + b = 0`), html("p", {}, B.p2), html("p", {}, B.p3),
      html("p", {}, B.p4), html("div", { class: "in-model" }, B.model)], buildBoundaryDemo()),
    sectionCard("p-rule", 3, Rt, [html("p", {}, Rt.p1), formula(R`\mathbf w \leftarrow \mathbf w + \eta\,(y - \hat y)\,\mathbf x \qquad b \leftarrow b + \eta\,(y - \hat y)`),
      cases, html("p", {}, Rt.p2), html("p", {}, Rt.p3), buildRuleProbe(), html("div", { class: "in-model" }, Rt.model)], buildRuleDemo()),
    sectionCard("p-converge", 4, C, [html("p", {}, C.p1), html("p", {}, C.p2), formula(R`\text{${L({ tr: "düzeltme sayısı", en: "corrections" })}} \;\le\; \left(\frac{R}{\gamma}\right)^{2}`),
      h("details", { id: "p-converge-3d" }, h("summary", { text: L(C.space3d.summary) }), html("p", {}, C.space3d.text)),
      html("p", {}, C.p3), html("div", { class: "in-model" }, C.model)], buildConvergeDemo()),
    sectionCard("p-xor", 5, X, [html("p", {}, X.p1), html("p", {}, X.try), html("p", {}, X.p2),
      h("div", { role: "note", class: "tut-callout info" }, h("span", { class: "tut-callout-icon", text: "ℹ️", "aria-hidden": "true" }),
        h("div", {}, h("strong", { text: L(X.minsky.title) }), html("p", {}, X.minsky.text))),
      html("p", {}, X.p3), html("div", { class: "in-model" }, X.model),
      h("details", { id: "p-loss-bridge" },
        h("summary", { text: L({ tr: "2. bölüme köprü: iki doğru tahminin kaybı eşit midir?", en: "Bridge to chapter 2: do two correct predictions have the same loss?" }) }),
        html("p", {}, { tr: R`Sonraki bölümde ağ, basamak yerine sınıf 1 için bir olasılık verir. Hedef 1 ve karar eşiği 0,5 olsun. Hem 0,6 hem 0,9 doğru sınıfı seçer. [[cross-entropy|Çapraz entropi]] kaybı ise \(-\ln(0{,}6) \approx 0{,}51\) ve \(-\ln(0{,}9) \approx 0{,}11\) olur. Doğru sınıfa daha yüksek olasılık veren tahminin kaybı daha küçüktür.`,
          en: R`In the next chapter the network outputs a probability for class 1 instead of a hard step. Suppose the target is 1 and the decision threshold is 0.5. Both 0.6 and 0.9 give the right class. Their [[cross-entropy|cross-entropy]] losses are \(-\ln(0.6) \approx 0.51\) and \(-\ln(0.9) \approx 0.11\). Giving the correct class a higher probability lowers the loss.` })),
      html("p", {}, X.recap),
      h("div", { class: "chapter-next-actions" },
        h("a", { href: "#deneme", class: "btn small", "data-go": "play:", text: L({ tr: "Deneme alanında kendin dene →", en: "Try it in the Playground →" }) }),
        h("a", { href: "#alistirma", class: "btn small", "data-go": "practice:", text: L({ tr: "Alıştırmalarla pekiştir →", en: "Test yourself in Practice →" }) })),
      KIT.nextChapterCard()], buildXorDemo()));
}

// =====================================================================
// Playground
// =====================================================================
const PG = {
  data: [], cls: 1, preset: "blobs", eta: 0.2, speed: 8, shuffle: true,
  start: { w: [0.4, -0.3], b: 0.1 }, orderSeed: 1, weightSeed: 1, orderRand: seeded(1),
  model: { w: [0.4, -0.3], b: 0.1 }, epoch: 0, i: 0, order: [], mistakes: 0, history: [], weights: [],
  running: false, raf: 0, acc: 0, status: "idle", current: -1, seed: 3,
};
const PRESETS = ["and", "or", "xor", "blobs", "overlap", "ring", "empty"];
const presetName = (k) => ({
  and: "AND", or: "OR", xor: "XOR",
  blobs: L({ tr: "İki küme", en: "Two clusters" }), overlap: L({ tr: "İç içe kümeler", en: "Overlapping clusters" }),
  ring: L({ tr: "Halka", en: "Ring" }), empty: L({ tr: "Boş", en: "Empty" }),
})[k];

function makePreset(key) {
  const rand = seeded(PG.seed);
  const pts = [];
  if (GATES[key]) return gatePoints(key);
  if (key === "blobs" || key === "overlap") {
    const sd = key === "blobs" ? 0.11 : 0.22;
    const [a, b] = key === "blobs" ? [[0.15, 0.25], [0.85, 0.8]] : [[0.3, 0.35], [0.7, 0.65]];
    for (let i = 0; i < 25; i++) pts.push({ x: [a[0] + sd * gauss(rand), a[1] + sd * gauss(rand)], y: 0 });
    for (let i = 0; i < 25; i++) pts.push({ x: [b[0] + sd * gauss(rand), b[1] + sd * gauss(rand)], y: 1 });
  } else if (key === "ring") {
    for (let i = 0; i < 22; i++) {
      const r = 0.28 * Math.sqrt(rand()); const t = rand() * Math.PI * 2;
      pts.push({ x: [0.5 + r * Math.cos(t), 0.5 + r * Math.sin(t)], y: 1 });
    }
    for (let i = 0; i < 30; i++) {
      const r = 0.55 + 0.25 * rand(); const t = rand() * Math.PI * 2;
      pts.push({ x: [0.5 + r * Math.cos(t), 0.5 + r * Math.sin(t)], y: 0 });
    }
  }
  return pts.map((p) => ({ ...p, x: p.x.map((v) => clamp(v, -0.45, 1.45)) }));
}

function pgResetRun() {
  PG.model = { w: [...PG.start.w], b: PG.start.b };
  PG.orderRand = seeded(PG.orderSeed);
  Object.assign(PG, { epoch: 0, i: 0, order: [], mistakes: 0, history: [], weights: [{ w: [...PG.model.w], b: PG.model.b }], status: "idle", current: -1 });
}
function pgNewOrder() {
  PG.order = PG.data.map((_, k) => k);
  if (PG.shuffle) {
    for (let k = PG.order.length - 1; k > 0; k--) {
      const j = Math.floor(PG.orderRand() * (k + 1));
      [PG.order[k], PG.order[j]] = [PG.order[j], PG.order[k]];
    }
  }
}
/** One example; returns false when training has ended. */
function pgStep() {
  if (!PG.data.length) { PG.status = "nodata"; return false; }
  if (PG.status === "converged" || PG.status === "limit") return false;
  if (PG.i === 0) {
    if (PG.epoch === 0 || PG.order.length !== PG.data.length) pgNewOrder();
    PG.epoch++;
    PG.mistakes = 0;
  }
  const k = PG.order[PG.i];
  const p = PG.data[k];
  PG.current = k;
  if (ruleStep(PG.model, p.x, p.y, PG.eta).e) {
    PG.mistakes++;
    PG.weights.push({ w: [...PG.model.w], b: PG.model.b });
  }
  PG.i++;
  if (PG.i >= PG.data.length) {
    PG.history.push(PG.mistakes);
    PG.i = 0;
    if (PG.mistakes === 0) { PG.status = "converged"; PG.current = -1; return false; }
    if (PG.epoch >= 300) { PG.status = "limit"; PG.current = -1; return false; }
    pgNewOrder();
  }
  PG.status = "running";
  return true;
}
const pgEpoch = () => { do { if (!pgStep()) return; } while (PG.i !== 0); };

function buildPlay() {
  const panel = $("#panel-play");
  pgStop();
  const intro = h("div", { class: "card pg-intro" },
    h("h2", { text: L({ tr: "Deneme alanı: perceptronu kendiniz eğitin", en: "Playground: train a perceptron yourself" }) }),
    html("p", { class: "sub" }, {
      tr: R`<b>Bir epoch deneyin.</b> İki kümede ilk epoch'un kaç hata yapacağını tahmin edin ve sonucu okuyun. <b>Aynı eğitimi baştan al</b> ile tekrarlayın. Sonra <b>Yeni örnek sırası</b> ile yalnızca sırayı değiştirin. Veriler, ilk ağırlıklar ve öğrenme oranı aynıyken hata sayısı veya karar sınırı değişti mi?`,
      en: R`<b>Try one epoch.</b> On Two clusters, predict how many mistakes the first epoch will make and read the result. Repeat with <b>Reset to replay the same run</b>. Then change only the order with <b>New example order</b>. Did the number of mistakes or the decision boundary change with the data, starting weights and learning rate held fixed?` }),
    h("details", {}, h("summary", { text: L({ tr: "Başka deneyler", en: "More experiments" }) }),
      html("p", { class: "sub" }, {
        tr: R`Hazır bir veri seçin veya kendi noktalarınızı ekleyin. Düzleme tıklamak seçili sınıftan nokta ekler, bir noktaya tıklamak onu siler. İki kümede diğer kümenin ortasına tek bir aykırı nokta yerleştirin. Ardından Halka’yı eğitin ve hata sayısının sıfıra ulaşıp ulaşmadığına bakın.`,
        en: R`Pick a preset or add your own points. Clicking the plane adds a point of the selected class. Clicking a point removes it. Place an outlier in the middle of the opposite cluster in Two clusters. Then train on Ring and check whether the number of mistakes reaches zero.` })));

  const presets = segmented(PRESETS.map((k) => [k, presetName(k)]), PG.preset, (k) => {
    PG.preset = k;
    PG.data = makePreset(k);
    pgStop();
    pgResetRun();
    update();
  }, L({ tr: "Hazır veri", en: "Dataset" }));
  const cls = segmented([["1", L({ tr: "● Sınıf 1", en: "● Class 1" })], ["0", L({ tr: "✕ Sınıf 0", en: "✕ Class 0" })]], String(PG.cls),
    (v) => { PG.cls = Number(v); }, L({ tr: "Eklenecek nokta", en: "Point to add" }));
  cls.classList.add("pg-cls");
  const reshuffle = h("button", { type: "button", class: "btn small", text: L({ tr: "Yeniden üret", en: "Regenerate" }) });
  reshuffle.addEventListener("click", () => { PG.seed++; if (PG.preset !== "custom") PG.data = makePreset(PG.preset); pgStop(); pgResetRun(); update(); });

  const stage = h("div", { class: "pc-stage pg-plane" });
  const coordinates = pointEditor({
    min: -0.5, max: 1.5,
    add: (x) => { PG.data.push({ x, y: PG.cls }); dataChanged(); },
    describe: (x) => {
      const z = zOf(PG.model.w, PG.model.b, x);
      return `Epoch ${PG.epoch} · z = ${nf(z, 3)} · ŷ = ${stepFn(z)}`;
    },
  });
  const stageCard = h("div", { class: "card pg-stage" },
    h("div", { class: "t-controls" }, presets, reshuffle),
    h("div", { class: "t-controls" }, h("span", { class: "mini-title pc-inline", text: L({ tr: "Tıklayınca ekle:", en: "Click adds:" }) }), cls),
    coordinates.form, stage,
    h("p", { class: "sub", text: L({ tr: "Fareyle gezinince her noktanın z değeri görünür. Kesikli halka: şu an yanlış sınıflanan nokta; mavi halka: kuralın baktığı örnek.", en: "Hover to see the z value of any point. Dashed ring: a point misclassified right now; blue ring: the example the rule is looking at." }) }));
  const plane = createPlane(stage, { label: L({ tr: "Deneme alanı düzlemi", en: "Playground plane" }) });
  planeTooltip(plane, () => PG.model);
  plane.canvas.classList.add("pg-canvas");
  plane.canvas.addEventListener("click", (event) => {
    const box = plane.canvas.getBoundingClientRect();
    const px = event.clientX - box.left;
    const py = event.clientY - box.top;
    const hit = PG.data.findIndex((p) => {
      const [qx, qy] = plane.toPx(...p.x);
      return Math.hypot(qx - px, qy - py) < 11;
    });
    if (hit >= 0) PG.data.splice(hit, 1);
    else PG.data.push({ x: plane.toData(px, py), y: PG.cls });
    dataChanged();
  });

  function dataChanged() {
    PG.preset = "custom";
    presets.set("custom");
    const was = PG.running;
    pgStop();
    pgResetRun();
    if (was) pgStart();
    update();
  }

  // Controls
  const eta = slider("η", { min: 0.02, max: 1, step: 0.02, value: PG.eta, onInput: (v) => {
    PG.eta = v;
    pgStop();
    pgResetRun();
    update();
  } });
  const speeds = [1, 4, 8, 30, 120, 1000];
  const speed = slider(L({ tr: "Hız", en: "Speed" }), { min: 0, max: speeds.length - 1, step: 1, value: speeds.indexOf(PG.speed),
    fmt: (i) => L({ tr: `${speeds[i]} örnek/sn`, en: `${speeds[i]} examples/s` }), onInput: (i) => { PG.speed = speeds[i]; } });
  const shuffle = h("input", { type: "checkbox" });
  shuffle.checked = PG.shuffle;
  shuffle.addEventListener("change", () => { PG.shuffle = shuffle.checked; pgStop(); pgResetRun(); update(); });
  const play = h("button", { type: "button", class: "btn primary pg-play" });
  const one = h("button", { type: "button", class: "btn small", text: L({ tr: "Tek örnek", en: "One example" }) });
  const epoch = h("button", { type: "button", class: "btn small", text: L({ tr: "Tek epoch", en: "One epoch" }) });
  const randomize = h("button", { type: "button", class: "btn small", text: L({ tr: "Ağırlıkları rastgele yap", en: "Random weights" }) });
  const replay = h("button", { type: "button", class: "btn small", text: L({ tr: "Aynı eğitimi baştan al", en: "Reset to replay the same run" }) });
  const newOrder = h("button", { type: "button", class: "btn small", text: L({ tr: "Yeni örnek sırası", en: "New example order" }) });
  play.addEventListener("click", () => (PG.running ? pgStop() : pgStart()));
  one.addEventListener("click", () => { pgStop(); if (pgFinished()) pgResetRun(); pgStep(); update(); });
  epoch.addEventListener("click", () => { pgStop(); if (pgFinished()) pgResetRun(); pgEpoch(); update(); });
  randomize.addEventListener("click", () => {
    pgStop();
    const rand = seeded(++PG.weightSeed);
    PG.start = { w: [rand() * 2 - 1, rand() * 2 - 1], b: rand() - 0.5 };
    pgResetRun();
    update();
  });
  replay.addEventListener("click", () => { pgStop(); pgResetRun(); update(); });
  newOrder.addEventListener("click", () => { PG.orderSeed++; pgStop(); pgResetRun(); update(); });
  const tiles = h("div", { class: "pg-tiles" });
  const status = h("p", { class: "pc-msg", role: "status" });
  const runInfo = h("p", { class: "sub", id: "pc-run-info" });
  const side = h("div", { class: "card pg-side" },
    h("h2", { text: L({ tr: "Eğitim", en: "Training" }) }),
    h("div", { class: "pg-controls" }, eta, speed,
      h("label", { class: "pg-check" }, shuffle, L({ tr: "Her epoch'ta örneklerin sırasını karıştır", en: "Shuffle the examples every epoch" }))),
    h("div", { class: "pg-btn-groups" },
      h("div", { class: "pg-btn-group", role: "group", "aria-label": L({ tr: "Oynatma kontrolleri", en: "Playback controls" }) },
        h("span", { class: "pg-group-label", text: L({ tr: "Adım ve oynatma", en: "Step & play" }) }),
        h("div", { class: "pg-buttons" }, play, one, epoch)),
      h("div", { class: "pg-btn-group", role: "group", "aria-label": L({ tr: "Deney sıfırlama kontrolleri", en: "Experiment reset controls" }) },
        h("span", { class: "pg-group-label", text: L({ tr: "Deneyi yeniden başlat", en: "Restart experiment" }) }),
        h("div", { class: "pg-buttons" }, replay, newOrder, randomize))),
    runInfo, status, tiles);
  const layout = h("div", { class: "pg-layout" }, stageCard, side);

  const chartM = chartHost(190);
  const chartW = chartHost(190);
  const charts = h("div", { class: "row two" },
    h("div", { class: "card chart-card" }, h("div", { class: "card-head" }, h("div", {},
      h("h2", { text: L({ tr: "Epoch başına hata", en: "Mistakes per epoch" }) }),
      h("p", { class: "sub", text: L({ tr: "Sıfıra inerse veri doğrusal ayrılabilir ve eğitim biter.", en: "If it reaches zero, the data is linearly separable and training ends." }) }))), chartM),
    h("div", { class: "card chart-card" }, h("div", { class: "card-head" }, h("div", {},
      h("h2", { text: L({ tr: "Ağırlıkların yolculuğu", en: "How the weights travel" }) }),
      h("p", { class: "sub", text: L({ tr: "Her düzeltmeden sonra w₁, w₂ ve b.", en: "w₁, w₂ and b after every correction." }) })),
      h("div", { class: "legend" },
        h("span", { class: "legend-item" }, h("span", { class: "key-line s1" }), "w₁"),
        h("span", { class: "legend-item" }, h("span", { class: "key-line s2" }), "w₂"),
        h("span", { class: "legend-item" }, h("span", { class: "key-line s3" }), "b"))), chartW));
  panel.replaceChildren(intro, layout, charts);

  PG.update = update;
  function update() {
    const m = PG.model;
    plane.draw({
      classify: (x, y) => stepFn(zOf(m.w, m.b, [x, y])),
      lines: [{ w: m.w, b: m.b }],
      normal: { w: m.w, b: m.b, length: 0.3 },
      points: PG.data.map((p, k) => ({ ...p, current: k === PG.current, wrong: stepFn(zOf(m.w, m.b, p.x)) !== p.y })),
      coords: GATES[PG.preset] != null,
    });
    play.textContent = PG.running ? L({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : L({ tr: "▶ Eğit", en: "▶ Train" });
    const right = PG.data.filter((p) => stepFn(zOf(m.w, m.b, p.x)) === p.y).length;
    const tile = (label, value) => h("div", { class: "pg-tile" }, h("span", { class: "tile-label", text: label }), h("span", { class: "pg-tile-value", text: value }));
    tiles.replaceChildren(
      tile("Epoch", fmtNum(PG.epoch, 0)),
      tile(L({ tr: "Bu epoch'ta hata", en: "Mistakes this epoch" }), PG.epoch ? fmtNum(PG.i === 0 ? (PG.history.at(-1) ?? 0) : PG.mistakes, 0) : "—"),
      tile(L({ tr: "Doğruluk", en: "Accuracy" }), PG.data.length ? `${fmtPct((right / PG.data.length) * 100, 0)} (${right}/${PG.data.length})` : "—"),
      tile("w₁", nf(m.w[0])), tile("w₂", nf(m.w[1])), tile("b", nf(m.b)));
    const corrections = PG.weights.length - 1;
    newOrder.disabled = !PG.shuffle;
    const order = PG.shuffle ? L({ tr: `sıra tohumu ${PG.orderSeed}`, en: `order seed ${PG.orderSeed}` }) : L({ tr: "eklenme sırası", en: "insertion order" });
    const current = PG.current < 0 ? "" : ` · ${L({ tr: "son örnek", en: "last example" })} ${PG.current + 1}/${PG.data.length}`;
    runInfo.textContent = `${presetName(PG.preset)}${PG.preset === "custom" ? "" : ` · ${L({ tr: "veri tohumu", en: "data seed" })} ${PG.seed}`} · ${order}${current}`;
    const msgs = {
      idle: [L({ tr: `${PG.data.length} nokta. Eğit'e basın.`, en: `${PG.data.length} points. Press Train.` }), ""],
      nodata: [L({ tr: "Önce düzleme tıklayarak nokta ekleyin ya da hazır bir veri seçin.", en: "First add points by clicking the plane, or pick a dataset." }), "bad"],
      running: [PG.running
        ? L({ tr: `Eğitiliyor… ${corrections} düzeltme yapıldı.`, en: `Training… ${corrections} corrections so far.` })
        : L({ tr: `Duraklatıldı · ${corrections} düzeltme.`, en: `Paused · ${corrections} corrections.` }), ""],
      converged: [L({ tr: `Yakınsadı ✓ Epoch ${PG.epoch} hatasız geçti; toplam ${corrections} düzeltme. Veri doğrusal ayrılabilir.`, en: `Converged ✓ Epoch ${PG.epoch} had no mistakes; ${corrections} corrections in all. The data is linearly separable.` }), "good"],
      limit: [L({ tr: `300 epoch'ta hata sıfıra inmedi (en az ${Math.min(...(PG.history.length ? PG.history : [0]))}). Eğitim epoch sınırına ulaştı. Bu sonuçla tek başına verinin doğrusal ayrılabilirliğine karar veremeyiz.`, en: `After 300 epochs the mistakes did not reach zero (lowest ${Math.min(...(PG.history.length ? PG.history : [0]))}). The run reached its limit. This result alone does not decide whether the data is linearly separable.` }), "bad"],
    };
    const [text, cls_] = msgs[PG.status] || msgs.idle;
    status.textContent = text;
    status.className = `pc-msg ${cls_}`;
    mistakesChart(chartM, PG.history);
    const ws = PG.weights;
    // At most about 400 points on the chart: a long run keeps every correction, the chart need not
    const stride = Math.ceil(ws.length / 400) || 1;
    const shown = [];
    for (let k = 0; k < ws.length; k += stride) shown.push(k);
    if (ws.length && shown.at(-1) !== ws.length - 1) shown.push(ws.length - 1);
    let lo = -1;
    let hi = 1;
    for (const v of ws) {
      lo = Math.min(lo, v.w[0], v.w[1], v.b);
      hi = Math.max(hi, v.w[0], v.w[1], v.b);
    }
    const yStep = niceStep(hi - lo, 4);
    const xMax = Math.max(ws.length, 5);
    lineChart(chartW, {
      label: L({ tr: "Ağırlıklar ve bias", en: "Weights and bias" }),
      empty: "",
      x: { min: 1, max: xMax, ticks: linearTicks(1, xMax, Math.max(1, niceStep(xMax, 6)), (v) => fmtNum(v - 1, 0)) },
      y: { min: Math.floor(lo / yStep) * yStep, max: Math.ceil(hi / yStep) * yStep, ticks: linearTicks(Math.floor(lo / yStep) * yStep, Math.ceil(hi / yStep) * yStep, yStep, (v) => fmtNum(v, 1)) },
      series: [
        { points: shown.map((k) => [k + 1, ws[k].w[0]]), color: "var(--series-1)" },
        { points: shown.map((k) => [k + 1, ws[k].w[1]]), color: "var(--series-2)" },
        { points: shown.map((k) => [k + 1, ws[k].b]), color: "var(--series-3)" },
      ],
      tooltip: (i) => {
        const k = shown[i];
        return { title: k ? L({ tr: `${k}. düzeltmeden sonra`, en: `After correction ${k}` }) : L({ tr: "Başlangıç", en: "Start" }), rows: [
          { value: nf(ws[k].w[0]), label: "w₁", color: "var(--series-1)" },
          { value: nf(ws[k].w[1]), label: "w₂", color: "var(--series-2)" },
          { value: nf(ws[k].b), label: "b", color: "var(--series-3)" },
        ] };
      },
    });
  }
  update();
}
const pgFinished = () => PG.status === "converged" || PG.status === "limit";

function pgStart() {
  if (pgFinished()) pgResetRun();
  if (!PG.data.length) { PG.status = "nodata"; PG.update?.(); return; }
  PG.running = true;
  PG.acc = 0;
  let last = performance.now();
  let lastDraw = 0;
  let drawGap = 40;   // ms between redraws; grows when drawing is slow, so the page stays responsive
  const frame = (now) => {
    if (!PG.running) return;
    PG.acc += ((now - last) / 1000) * PG.speed;
    last = now;
    let steps = Math.floor(PG.acc);
    PG.acc -= steps;
    let alive = true;
    const started = performance.now();
    while (steps-- > 0 && alive && performance.now() - started < 10) alive = pgStep();
    if (!alive) PG.running = false;
    if (!alive || now - lastDraw > drawGap) {
      const before = performance.now();
      PG.update?.();
      drawGap = Math.max(40, 2 * (performance.now() - before));
      lastDraw = now;
    }
    if (PG.running) PG.raf = requestAnimationFrame(frame);
  };
  PG.raf = requestAnimationFrame(frame);
  PG.update?.();
}
function pgStop() {
  PG.running = false;
  cancelAnimationFrame(PG.raf);
  PG.update?.();
}

// =====================================================================
// Wiring
// =====================================================================
PG.data = makePreset(PG.preset);
pgResetRun();

let built = false;
function buildAll() {
  for (const o of observers.splice(0)) o.disconnect();
  redrawers.clear();
  neuronViews.clear();
  clearInterval(RS.timer);
  clearInterval(XS.timer);
  RS.timer = 0;
  XS.timer = 0;
  buildTheory();
  buildPlay();
  built = true;
}

document.addEventListener("DOMContentLoaded", buildAll);
document.addEventListener("lang-change", () => { if (built) buildAll(); });
document.addEventListener("theme-change", () => {
  readColors();
  for (const redraw of redrawers) redraw();
  if (built) for (const view of neuronViews) view();
});
document.addEventListener("tab-shown", (event) => {
  if (event.detail !== "play") pgStop();
  if (event.detail !== "theory") {
    RS.stop?.();
    XS.stop?.();
  }
});
})();
