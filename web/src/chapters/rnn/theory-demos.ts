/**
 * The live demos of the RNN Theory tab, one per section. They compute everything here: the records with
 * engines/rnn/quake.ts, the networks with engines/rnn/cells.ts and the trained weights of data/rnn-models.js
 * (about 0.3 MB, loaded when the tab opens). The main record is test record 17 (PGA 0.32 g), as on the
 * Earthquake tab.
 */
import { h, svg, svgText, watchSize } from "../../shared/core.js";
import { stepPlayer } from "../../shared/step-player.ts";
import { forward, gradientThroughTime, predict, X_SCALE, type Kind, type Model } from "../../engines/rnn/cells.ts";
import { eigenvalueOf, eigenvalues, nrmse, percentile, periodDamping, residual, type Complex } from "../../engines/rnn/metrics.ts";
import { DT, ELASTIC, Rand, sample, YIELDING, yieldDisplacement, type Building } from "../../engines/rnn/quake.ts";
import { runSliced, Trainer } from "../../engines/rnn/train.ts";
import { MODEL_NAMES, SeriesPlot, T, legend, loadModels, nf, onThemeChange, slider, unitCircle, type Loaded } from "./page.ts";
import { alarmErrors, discreteBuilding, MAIN_RECORD, sameInputMoments, TOY, toyOutputs, toySteps, WINDOWS } from "./lessons.ts";

export { MAIN_RECORD };

const demo = (...children: (Node | null)[]): HTMLElement => h("div", { class: "t-demo rq-demo" }, ...children);
const caption = (): HTMLElement => h("p", { class: "sub rq-caption", "aria-live": "polite" });
const big = (): HTMLElement => h("div", { class: "rq-readout", "aria-live": "polite" });
const pct = (v: number, d = 0): string => T({ tr: `%${nf(v * 100, d)}`, en: `${nf(v * 100, d)}%` });
/** A number inside TeX (the Turkish decimal comma needs braces). */
const tex = (v: number, d = 1) => nf(v, d).replace(/,/g, "{,}");

function seg<V extends string | number>(options: [V, string][], value: V, label: string, pick: (v: V) => void): HTMLElement {
  const box = h("div", { class: "seg", role: "group", "aria-label": label });
  for (const [v, text] of options) {
    const b = h("button", { type: "button", "aria-pressed": String(v === value), text });
    b.addEventListener("click", () => {
      for (const o of box.children) o.setAttribute("aria-pressed", String(o === b));
      pick(v);
    });
    box.append(b);
  }
  return box;
}

/** Runs once the trained models are loaded; shows an error in the demo if the file cannot be read. */
function withModels(host: HTMLElement, use: (L: Loaded) => void): void {
  loadModels().then(use, (e: Error) => host.append(h("p", { class: "banner", role: "alert", text: e.message })));
}

// ---------------------------------------------------------------------
// 1. Sequences: the same ground acceleration, a different displacement; an MLP with a window
// ---------------------------------------------------------------------

export function seqDemo(): HTMLElement {
  const s = sample("test", MAIN_RECORD, ELASTIC);
  const [a, b] = sameInputMoments(s.x, s.y)!;
  const ground = new SeriesPlot({
    label: T({ tr: "Kayıt 17'nin zemin ivmesi", en: "Ground acceleration of record 17" }),
    unit: "g",
    height: 110,
  });
  const roof = new SeriesPlot({
    label: T({ tr: "Binanın tepe yer değiştirmesi", en: "The building's roof displacement" }),
    unit: "cm",
    height: 140,
  });
  ground.set([{ values: s.x, style: "ground" }]);
  ground.setMarks([
    { at: a, label: "A" },
    { at: b, label: "B" },
  ]);
  const note = caption();
  let focused: "a" | "b" = "a";
  const updateFocus = (which: "a" | "b") => {
    focused = which;
    const t = which === "a" ? a : b;
    ground.setCursor(t);
    roof.setCursor(t);
    const lbl = which === "a" ? "A" : "B";
    note.textContent = T({
      tr: `${lbl} anında (${nf(t * DT, 2)} s) zemin ivmesi ${nf(s.x[t], 3)} g, tepe yer değiştirmesi ${nf(s.y[t], 2)} cm. A (${nf(s.x[a], 3)} g → ${nf(s.y[a], 2)} cm) ile B (${nf(s.x[b], 3)} g → ${nf(s.y[b], 2)} cm) tek ondalıkta aynı ivmeye (${nf(s.x[a], 1)} g) sahipken çatı zıt yönlerdedir.`,
      en: `At ${lbl} (${nf(t * DT, 2)} s), ground acceleration is ${nf(s.x[t], 3)} g and roof displacement is ${nf(s.y[t], 2)} cm. A (${nf(s.x[a], 3)} g → ${nf(s.y[a], 2)} cm) and B (${nf(s.x[b], 3)} g → ${nf(s.y[b], 2)} cm) share the same rounded acceleration (${nf(s.x[a], 1)} g) while the roof leans opposite ways.`,
    });
  };
  const momentSeg = seg<"a" | "b">(
    [
      ["a", T({ tr: `A anı (${nf(a * DT, 2)} s)`, en: `Moment A (${nf(a * DT, 2)} s)` })],
      ["b", T({ tr: `B anı (${nf(b * DT, 2)} s)`, en: `Moment B (${nf(b * DT, 2)} s)` })],
    ],
    focused,
    T({ tr: "İncelenen an", en: "Inspected moment" }),
    updateFocus,
  );
  updateFocus("a");
  const result = big();
  const host = demo(
    momentSeg,
    ground.wrap,
    roof.wrap,
    note,
    h("div", { class: "rq-demo-head", text: T({ tr: "Bir MLP'ye son n örneği gösterelim:", en: "Let an MLP see the last n samples:" }) }),
  );
  let windowSize = 50;
  const draw = (L: Loaded) => {
    const w = L.set.window[String(windowSize)];
    const lin = L.set.buildings.elastic.models.linear;
    const gru = L.set.buildings.elastic.models.gru;
    roof.set([
      { values: w.record17, style: "rnn" },
      { values: s.y, style: "truth" },
    ]);
    roof.setMarks([
      { at: a, label: "A" },
      { at: b, label: "B" },
    ]);
    result.replaceChildren(
      h("p", {
        text: T({
          tr: `Pencere ${windowSize} örnek (${nf(w.seconds, 2)} s): ${nf(w.params, 0)} parametre, 50 test kaydında NRMSE ${nf(w.nrmse, 3)}.`,
          en: `Window of ${windowSize} samples (${nf(w.seconds, 2)} s): ${nf(w.params, 0)} parameters, NRMSE ${nf(w.nrmse, 3)} on 50 test records.`,
        }),
      }),
      h("p", {
        text: T({
          tr: `Karşılaştırma: aktivasyonsuz RNN ${nf(lin.params, 0)} parametreyle ${nf(lin.test.nrmse, 3)}, GRU ${nf(gru.params, 0)} parametreyle ${nf(gru.test.nrmse, 3)}.`,
          en: `Compare: the linear RNN gets ${nf(lin.test.nrmse, 3)} with ${nf(lin.params, 0)} parameters, the GRU ${nf(gru.test.nrmse, 3)} with ${nf(gru.params, 0)}.`,
        }),
      }),
    );
  };
  withModels(host, (L) => {
    host.append(
      seg(
        WINDOWS.map((n) => [n, `${nf(n * DT, n < 50 ? 2 : 0)} s`] as [number, string]),
        windowSize,
        T({ tr: "Pencere uzunluğu", en: "Window length" }),
        (v) => {
          windowSize = v;
          draw(L);
        },
      ),
      legend([
        { style: "truth", text: T({ tr: "gerçek", en: "true" }) },
        { style: "rnn", text: T({ tr: "pencereli MLP", en: "MLP with a window" }) },
      ]),
      result,
    );
    draw(L);
  });
  return host;
}

// ---------------------------------------------------------------------
// 2. The recurrent cell, step by step
// ---------------------------------------------------------------------

let cellIndex = 0;

export function cellDemo(): HTMLElement {
  const hs = toySteps();
  const jolted = toyOutputs(hs);
  const quiet = toyOutputs(toySteps(TOY.x.map(() => 0)));
  const comparison = h("p", { class: "sub", id: "r-cell-comparison", "aria-live": "polite" });
  const names = [T({ tr: "Sarsıntı var", en: "Jolt" }), T({ tr: "Hep sıfır girdi", en: "Zero input throughout" })];
  const limit = Math.max(...jolted.map(Math.abs), ...quiet.map(Math.abs)) * 1.1;
  const plot = new SeriesPlot({
    label: T({ tr: "Aynı ağın iki farklı girdi dizisine verdiği çıktılar", en: "Outputs of one network on two input sequences" }),
    unit: "y",
    x0: 1,
    dt: 1,
    xUnit: "",
    height: 155,
    range: [-limit, limit],
  });
  const table = h("div", { class: "yo-table-wrap" });
  const formulaBox = h("div", { class: "rq-formula" });
  const draw = (index: number) => {
    cellIndex = index;
    const t = index + 1;
    plot.set([
      { values: jolted, style: "truth", label: names[0], upTo: t },
      { values: quiet, style: "lstm", label: names[1], upTo: t },
    ]);
    plot.setCursor(index);
    const gap = nf(Math.abs(jolted[index] - quiet[index]), 3);
    comparison.textContent = T({
      tr: `t = ${t} · Sarsıntılı dizide y = ${nf(jolted[index], 3)}, sıfır girdili dizide y = ${nf(quiet[index], 3)}. ${t === 1 ? "İki dizi de sıfırla başlar. Başlangıç durumu sıfır olsa da hücrenin biasları çıktıyı etkiler." : t < 5 ? "Şu anda girdiler farklı. Beşinci adıma geldiğinizde ne olacağını tahmin edin." : `İki girdi de artık sıfır. Çıktılar arasındaki ${gap} fark, önceki girdilerin gizli durumdaki etkisini gösteriyor.`}`,
      en: `t = ${t} · With the jolt, y = ${nf(jolted[index], 3)}. With zero input throughout, y = ${nf(quiet[index], 3)}. ${t === 1 ? "Both sequences start at zero. Even from a zero initial state the cell’s biases influence the output." : t < 5 ? "The inputs differ now. Predict what happens at step five." : `Both inputs are now zero. The output gap of ${gap} shows the effect of previous inputs carried in the hidden state.`}`,
    });
    const head = ["t", "x", "h₁", "h₂", "h₃", "y"];
    const rows = TOY.x.map((xt, k) => {
      const hh = hs[k + 1];
      const shown = k + 1 <= t;
      return h(
        "tr",
        { class: k + 1 === t ? "rq-now" : null },
        h("th", { scope: "row", text: String(k + 1) }),
        h("td", { text: nf(xt, 1) }),
        ...hh.map((v) => h("td", { text: shown ? nf(v, 3) : "·" })),
        h("td", { text: shown ? nf(jolted[k], 3) : "·" }),
      );
    });
    table.replaceChildren(
      h(
        "table",
        { class: "yo-table rq-steps" },
        h("thead", {}, h("tr", {}, ...head.map((c) => h("th", { scope: "col", text: c })))),
        h("tbody", {}, ...rows),
      ),
    );
    const prev = hs[t - 1];
    const history = TOY.W[0].reduce((s, w, k) => s + w * prev[k], 0);
    const input = TOY.U[0] * TOY.x[t - 1];
    const z = history + input + TOY.b[0];
    const number = (v: number) => (v < 0 ? `(${nf(v, 3)})` : nf(v, 3));
    const products = TOY.W[0].map((w, k) => `${number(w)} × ${number(prev[k])}`).join(" + ");
    formulaBox.replaceChildren(
      h("strong", { text: T({ tr: `t = ${t} · İlk gizli nöronun hesabı`, en: `t = ${t} · Computing the first hidden unit` }) }),
      h("p", {}, h("b", { text: T({ tr: "Önceki durum", en: "Previous state" }) }), ` · ${products} ≈ ${nf(history, 3)}`),
      h(
        "p",
        {},
        h("b", { text: T({ tr: "Girdi ve bias", en: "Input and bias" }) }),
        ` · ${number(TOY.U[0])} × ${number(TOY.x[t - 1])} + ${number(TOY.b[0])} = ${nf(input + TOY.b[0], 3)}`,
      ),
      h("p", {}, h("b", { text: T({ tr: "Toplam", en: "Sum" }) }), ` · z ≈ ${number(history)} + ${number(input + TOY.b[0])} ≈ ${nf(z, 3)}`),
      h("strong", { text: `h₁ = tanh(z) ≈ ${nf(hs[t][0], 3)}` }),
    );
  };
  const player = stepPlayer({ id: "r-cell-player", count: TOY.x.length, initial: cellIndex, paint: draw });
  return demo(
    h("p", {
      class: "sub",
      text: T({
        tr: "Aynı 3 nöronlu RNN’yi aynı başlangıç durumundan iki kez çalıştırın. Bir dizide t = 2, 3 ve 4’te kısa bir sarsıntı var. Diğer dizide bütün girdiler sıfır. Beşinci adımda iki çıktıyı karşılaştırın.",
        en: "Run the same 3-neuron RNN twice from the same initial state. One input sequence has a jolt at steps 2, 3 and 4. The other is all zeros. Compare the outputs at step five.",
      }),
    }),
    player.element,
    plot.wrap,
    legend([
      { style: "truth", text: names[0] },
      { style: "lstm", text: names[1] },
    ]),
    comparison,
    h("p", {
      class: "sub",
      text: T({
        tr: "Tablo sarsıntılı diziyi gösterir. Her satırda x yeni girdi, h₁, h₂ ve h₃ güncellenen gizli durumun bileşenleri, y ise çıktıdır. Alttaki hesap h₁ için önceki satırdaki üç değeri kullanır.",
        en: "The table follows the jolt sequence. In each row, x is the new input, h₁, h₂ and h₃ are the updated hidden state and y is the output. The calculation below uses the three hidden values of the previous row to compute h₁.",
      }),
    }),
    table,
    formulaBox,
  );
}

// ---------------------------------------------------------------------
// 3. The building is an RNN: the exact discrete equation of motion
// ---------------------------------------------------------------------

export function physicsDemo(): HTMLElement {
  let T0 = 0.6;
  let zeta = 0.05;
  const plot = new SeriesPlot({ label: T({ tr: "Serbest titreşim", en: "Free vibration" }), unit: "cm", height: 150, range: [-1.1, 1.1] });
  const mats = h("div", { class: "rq-formula" });
  const note = caption();
  const draw = () => {
    const { Ad, Bd } = discreteBuilding(T0, zeta);
    // the RNN with W = A_d from h_0 = [1 cm, 0]: h_k = W^k h_0
    const steps = 250;
    const rnn = new Float64Array(steps);
    const exact = new Float64Array(steps);
    let h0 = [1, 0];
    const w = (2 * Math.PI) / T0;
    const wd = w * Math.sqrt(1 - zeta * zeta);
    let worst = 0;
    for (let k = 0; k < steps; k++) {
      rnn[k] = h0[0];
      const t = k * DT;
      exact[k] = Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
      worst = Math.max(worst, Math.abs(rnn[k] - exact[k]));
      h0 = [Ad[0][0] * h0[0] + Ad[0][1] * h0[1], Ad[1][0] * h0[0] + Ad[1][1] * h0[1]];
    }
    plot.set([
      { values: exact, style: "truth" },
      { values: rnn, style: "lstm" },
    ]);
    const n = (v: number, d = 4) => nf(v, d).replace(/,/g, "{,}");
    mats.replaceChildren(
      h("div", {
        class: "formula small",
        text: `\\(W = A_d = \\begin{bmatrix} ${n(Ad[0][0])} & ${n(Ad[0][1], 5)} \\\\ ${n(Ad[1][0], 3)} & ${n(Ad[1][1])} \\end{bmatrix}, \\quad U = B_d = \\begin{bmatrix} ${n(Bd[0] * 1e4, 3)}\\cdot 10^{-4} \\\\ ${n(Bd[1], 4)} \\end{bmatrix}\\)`,
      }),
    );
    note.textContent = T({
      tr: `T = ${nf(T0, 2)} s, ζ = %${nf(zeta * 100, 0)}: binanın 0,02 s'lik adımı, aktivasyonsuz ve 2 gizli nöronlu bir RNN'dir (h = [u, u̇]). Tepe 1 cm itilip bırakılınca RNN'in adımları ile analitik serbest titreşim arasındaki en büyük fark ${fmtSci(Math.max(worst, 1e-16))} cm: yuvarlama kadar.`,
      en: `T = ${nf(T0, 2)} s, ζ = ${nf(zeta * 100, 0)}%: the building's step of 0.02 s is a linear RNN with 2 hidden neurons (h = [u, u̇]). Pushed 1 cm at the roof and let go, the RNN's steps and the analytic free vibration differ by at most ${fmtSci(Math.max(worst, 1e-16))} cm: rounding.`,
    });
  };
  const sT = slider(T({ tr: "Periyot T", en: "Period T" }), {
    min: 0.2,
    max: 2,
    step: 0.05,
    value: T0,
    format: (v) => `${nf(v, 2)} s`,
    onInput: (v) => {
      T0 = v;
      draw();
    },
  });
  const sZ = slider(T({ tr: "Sönüm oranı ζ", en: "Damping ratio ζ" }), {
    min: 0,
    max: 0.2,
    step: 0.01,
    value: zeta,
    format: (v) => pct(v),
    onInput: (v) => {
      zeta = v;
      draw();
    },
  });
  draw();
  return demo(
    h("div", { class: "rq-slider-grid" }, sT, sZ),
    mats,
    plot.wrap,
    legend([
      { style: "truth", text: T({ tr: "analitik serbest titreşim", en: "analytic free vibration" }) },
      { style: "lstm", text: T({ tr: "RNN: h ← W h", en: "RNN: h ← W h" }) },
    ]),
    note,
  );
}

// ---------------------------------------------------------------------
// 4. Has the network recognised the building? Eigenvalues, trained here
// ---------------------------------------------------------------------

export function eigenDemo(): HTMLElement {
  let damage = 0;
  let running = false;
  let stop = false;
  const host = demo();
  const circleBox = h("div", { class: "rq-eig-box" });
  const read = big();
  const start = h("button", {
    type: "button",
    class: "btn small primary",
    text: T({ tr: "Ağı eğit (birkaç saniye)", en: "Train the network (a few seconds)" }),
  });
  // d: the damage of the building the network trains on (the buttons may have moved on since)
  const show = (path: Complex[][], epoch: number, d = damage) => {
    const Texp = 0.6 / Math.sqrt(1 - d);
    const truth = eigenvalueOf(Texp, 0.05);
    const last = path[path.length - 1];
    const pd = last ? last.map((l) => (l.im > 0 ? periodDamping(l) : null)).find((v) => v) : null;
    circleBox.replaceChildren(
      unitCircle(truth, path, T({ tr: "Birim çember ve özdeğerler", en: "The unit circle and the eigenvalues" }), 220),
    );
    read.replaceChildren(
      h("p", {
        text: T({
          tr: `Binanın özdeğeri (halka): ${nf(truth.re, 4)} ± ${nf(truth.im, 4)}i → T = ${nf(Texp, 4)} s, ζ = %5.`,
          en: `The building's eigenvalue (ring): ${nf(truth.re, 4)} ± ${nf(truth.im, 4)}i → T = ${nf(Texp, 4)} s, ζ = 5%.`,
        }),
      }),
      h("p", {
        text: pd
          ? T({
              tr: `Epoch ${epoch}: ağın W'sinden T = ${nf(pd.T, 4)} s, ζ = %${nf(pd.zeta * 100, 2)}.`,
              en: `Epoch ${epoch}: from the network's W, T = ${nf(pd.T, 4)} s, ζ = ${nf(pd.zeta * 100, 2)}%.`,
            })
          : last
            ? T({ tr: `Epoch ${epoch}: W'nin özdeğerleri henüz gerçel.`, en: `Epoch ${epoch}: W's eigenvalues are still real.` })
            : T({
                tr: "Ağ henüz eğitilmedi: mavi noktalar eğitimde görünür.",
                en: "The network is not trained yet: the blue dots appear while it trains.",
              }),
      }),
    );
  };
  const train = async () => {
    if (running) {
      stop = true;
      return;
    }
    running = true;
    stop = false;
    start.textContent = T({ tr: "Durdur", en: "Stop" });
    const d = damage;
    const b: Building = { ...ELASTIC, damage: d };
    const trainer = new Trainer({
      kind: "linear",
      H: 2,
      building: b,
      records: 60,
      options: { lr: 0.01, batch: 8, clip: 1, window: 0 },
      seed: 3,
    });
    const path: Complex[][] = [];
    // a language switch builds the tab again: this demo is then off the page and its training stops
    const halt = () => stop || !host.isConnected;
    for (let e = 0; e < 40 && !halt(); e++) {
      trainer.cosine(e, 40);
      const r = await runSliced(trainer.epochSteps(), halt);
      if (!r || halt()) break;
      path.push(eigenvalues(trainer.model.p.whh, 2));
      show(path, r.epoch, d);
    }
    running = false;
    start.textContent = T({ tr: "Yeniden eğit", en: "Train again" });
  };
  start.addEventListener("click", () => void train());
  host.append(
    seg(
      [
        [0, T({ tr: "Sağlam bina", en: "Undamaged" })],
        [0.1, T({ tr: "Rijitlik −%10", en: "Stiffness −10%" })],
        [0.2, T({ tr: "−%20", en: "−20%" })],
        [0.3, T({ tr: "−%30", en: "−30%" })],
      ],
      damage,
      T({ tr: "Bina", en: "Building" }),
      (v) => {
        damage = v;
        // a network training on the other building would be read against this one's ring: stop it
        if (running) stop = true;
        show([], 0);
      },
    ),
    h("div", { class: "rq-eig-row" }, circleBox, read),
    h("div", { class: "rq-buttons" }, start),
    h("p", {
      class: "sub",
      text: T({
        tr: "Ağ bu sayfada, 60 deprem kaydıyla eğitilir; yalnızca zemin ivmesini ve tepe yer değiştirmesini görür. Hasarlı binada periyot uzar ve ağ yeni periyodu bulur.",
        en: "The network is trained on this page, with 60 earthquake records; it sees only the ground acceleration and the roof displacement. In a damaged building the period grows, and the network finds the new one.",
      }),
    }),
  );
  show([], 0);
  return host;
}

// ---------------------------------------------------------------------
// 5. Backpropagation through time: how far back does the error reach?
// ---------------------------------------------------------------------

export function bpttDemo(): HTMLElement {
  const s = sample("test", MAIN_RECORD, ELASTIC);
  const plot = new SeriesPlot({
    label: T({ tr: "Gradyanın zamanda geriye ulaşması", en: "How far back the gradient reaches" }),
    unit: "log₁₀",
    height: 170,
    range: [-8, 0.5],
    x0: -10,
  });
  const read = big();
  const host = demo(
    h("p", {
      class: "sub",
      text: T({
        tr: "Kayıt 17'de 10. saniyedeki çıktının, önceki her andaki gizli duruma göre türevinin büyüklüğü (10. saniyedekine göre, log ölçekte). x ekseni: kaç saniye geride.",
        en: "Record 17: the size of the derivative of the output at second 10 with respect to the hidden state at every earlier instant (relative to second 10, log scale). The x axis: how many seconds back.",
      }),
    }),
    plot.wrap,
  );
  withModels(host, (L) => {
    const at = 500;
    const curves: { values: Float64Array; style: Kind | "truth" }[] = [];
    const rows: HTMLElement[] = [];
    for (const k of ["linear", "rnn", "gru", "lstm"] as Kind[]) {
      const grad = gradientThroughTime(L.models.elastic[k], s.x, at);
      const g = grad.h;
      const ref = g[at] || 1e-300;
      const logs = Float64Array.from(g, (v) => Math.max(-8, Math.log10(Math.max(v, 1e-300) / ref)));
      curves.push({ values: logs, style: k });
      const back = (sec: number) => logs[at - Math.round(sec / DT)];
      rows.push(
        h("p", {
          text: T({
            tr: `${T(MODEL_NAMES[k])}: 1 s geriye \\(10^{${tex(back(1))}}\\), 5 s geriye \\(10^{${tex(back(5))}}\\).`,
            en: `${T(MODEL_NAMES[k])}: 1 s back \\(10^{${tex(back(1))}}\\), 5 s back \\(10^{${tex(back(5))}}\\).`,
          }),
        }),
      );
      if (k === "lstm" && grad.c.length) {
        const refC = grad.c[at] || 1e-300;
        const logsC = Float64Array.from(grad.c, (v) => Math.max(-8, Math.log10(Math.max(v, 1e-300) / refC)));
        curves.push({ values: logsC, style: "truth" });
        const backC = (sec: number) => logsC[at - Math.round(sec / DT)];
        rows.push(
          h("p", {
            text: T({
              tr: `LSTM hücre durumu cₜ (otoyol): 1 s geriye \\(10^{${tex(backC(1))}}\\), 5 s geriye \\(10^{${tex(backC(5))}}\\).`,
              en: `LSTM cell state cₜ (highway): 1 s back \\(10^{${tex(backC(1))}}\\), 5 s back \\(10^{${tex(backC(5))}}\\).`,
            }),
          }),
        );
      }
    }
    plot.set(curves, [-8, 0.5]);
    read.replaceChildren(...rows);
    host.append(
      legend(
        curves.map((c) => ({
          style: c.style,
          text: c.style === "truth" ? T({ tr: "LSTM cₜ (hücre otoyolu)", en: "LSTM cₜ (cell highway)" }) : T(MODEL_NAMES[c.style]),
        })),
      ),
      read,
    );
  });
  return host;
}

// ---------------------------------------------------------------------
// 6. Vanishing and exploding: |λ|^k
// ---------------------------------------------------------------------

export function vanishDemo(): HTMLElement {
  const building = Math.exp(-0.05 * ((2 * Math.PI) / 0.6) * DT);
  let lam = building;
  const plot = new SeriesPlot({
    label: T({ tr: "|λ|^k, log ölçekte", en: "|λ|^k on a log scale" }),
    unit: "log₁₀",
    height: 170,
    range: [-10, 3],
  });
  const read = big();
  const draw = () => {
    const v = Float64Array.from({ length: 501 }, (_, k) => Math.max(-10, Math.min(3, k * Math.log10(lam))));
    plot.set([{ values: v, style: lam > 1 ? "damaged" : "lstm" }], [-10, 3]);
    const at = (k: number) => lam ** k;
    read.replaceChildren(
      h("p", {
        text: T({
          tr: `|λ| = ${nf(lam, 4)}: 1 s (50 adım) sonra ${fmtSci(at(50))}, 10 s (500 adım) sonra ${fmtSci(at(500))}.`,
          en: `|λ| = ${nf(lam, 4)}: after 1 s (50 steps) ${fmtSci(at(50))}, after 10 s (500 steps) ${fmtSci(at(500))}.`,
        }),
      }),
      h("p", {
        text:
          lam > 1
            ? T({
                tr: "|λ| > 1: etki her adımda büyür, gradyan patlar. Gradyan kırpma bunu sınırlar.",
                en: "|λ| > 1: the effect grows at every step, the gradient explodes. Gradient clipping caps it.",
              })
            : T({
                tr: "|λ| < 1: etki her adımda küçülür; uzak geçmiş unutulur, gradyan kaybolur.",
                en: "|λ| < 1: the effect shrinks at every step; the distant past is forgotten, the gradient vanishes.",
              }),
      }),
    );
  };
  const s = slider("|λ|", {
    min: 0.9,
    max: 1.02,
    step: 0.0005,
    value: Number(lam.toFixed(4)),
    format: (v) => nf(v, 4),
    onInput: (v) => {
      lam = v;
      draw();
    },
  });
  const presets = seg(
    [
      [building, T({ tr: "Bina: 0,9896", en: "Building: 0.9896" })],
      [0.95, "0,95"],
      [0.9, "0,9"],
      [1.01, "1,01"],
    ].map(
      ([v, l]) =>
        [v as number, T({ tr: l as string, en: (l as string).replace(",", ".").replace("Bina", "Building") })] as [number, string],
    ),
    lam,
    T({ tr: "Hazır değerler", en: "Presets" }),
    (v) => {
      lam = v;
      s.set(Number(v.toFixed(4)));
      draw();
    },
  );
  draw();
  // Animated backward gradient pulse comparing |λ|=0.85 decay, |λ|=1.15 explosion, and LSTM c_t highway (f=0.98)
  stopPulseGlobal();
  const pulseBox = h("div", { class: "rq-pulse-box" });
  const STEPS = 10;
  let stepBack = STEPS - 1;
  const tracks = [
    { label: { tr: "|λ| = 0,85 (sönüm)", en: "|λ| = 0.85 (vanish)" }, factor: 0.85, color: "var(--series-1)" },
    { label: { tr: "|λ| = 1,15 (patlama)", en: "|λ| = 1.15 (explode)" }, factor: 1.15, color: "var(--critical)" },
    { label: { tr: "LSTM cₜ (fₜ = 0,98)", en: "LSTM cₜ (fₜ = 0.98)" }, factor: 0.98, color: "var(--series-3)" },
  ];
  const svgHost = h("div");
  const playLabel = () =>
    pulseTimer !== null
      ? T({ tr: "❚❚ Durdur", en: "❚❚ Pause" })
      : T({ tr: "▶ Geri gradyan nabzını oynat", en: "▶ Play backward gradient pulse" });
  const btn = h("button", {
    type: "button",
    class: "btn small primary",
    text: playLabel(),
  }) as HTMLButtonElement;
  const syncBtn = () => {
    btn.textContent = playLabel();
  };
  const stopPulse = () => {
    stopPulseGlobal();
    syncBtn();
  };
  const paintPulse = () => {
    const W = 520;
    const H = 128;
    const root = svg("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "rq-pulse-svg",
      role: "img",
      "aria-label": T({ tr: "Zamanda geri gradyan nabzı animasyonu", en: "Backward gradient pulse animation through time" }),
    });
    const x0 = 152;
    const dx = (W - x0 - 20) / (STEPS - 1);
    tracks.forEach((tr, row) => {
      const y = 26 + row * 34;
      root.append(svgText(6, y + 4, T(tr.label), "tick"));
      root.append(svg("line", { x1: x0, y1: y, x2: x0 + dx * (STEPS - 1), y2: y, stroke: "var(--border)", "stroke-width": 1.5 }));
      for (let t = 0; t < STEPS; t++) {
        const dist = STEPS - 1 - t; // steps back from loss at t = STEPS-1
        const reached = dist <= stepBack;
        const mag = tr.factor ** dist;
        const r = reached ? Math.max(2.5, Math.min(13, 6.5 * Math.sqrt(mag))) : 3;
        const op = reached ? Math.max(0.15, Math.min(1, mag)) : 0.25;
        root.append(
          svg("circle", {
            cx: x0 + t * dx,
            cy: y,
            r,
            fill: tr.color,
            "fill-opacity": op,
            stroke: dist === stepBack ? "var(--text)" : "none",
            "stroke-width": 1.6,
          }),
        );
      }
    });
    root.append(svgText(x0, H - 6, "t = 1", "tick", "middle"));
    root.append(svgText(x0 + dx * (STEPS - 1), H - 6, T({ tr: "t = 10 (kayıp ←)", en: "t = 10 (loss ←)" }), "tick", "end"));
    svgHost.replaceChildren(root);
    syncBtn();
  };
  btn.addEventListener("click", () => {
    if (pulseTimer !== null) {
      stopPulse();
      return;
    }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      stepBack = STEPS - 1;
      paintPulse();
      return;
    }
    stepBack = 0;
    pulseOnStop = syncBtn;
    pulseTimer = setInterval(() => {
      if (!pulseBox.isConnected || pulseBox.closest("[hidden]")) {
        stopPulse();
        return;
      }
      if (stepBack >= STEPS - 1) {
        stopPulse();
        paintPulse();
        return;
      }
      stepBack++;
      paintPulse();
    }, 360);
    paintPulse();
  });
  pulseBox.replaceChildren(
    h(
      "div",
      { class: "rf-head" },
      h("strong", { text: T({ tr: "Zamanda geri gradyan nabzı (t=10 → t=1)", en: "Backward gradient pulse (t=10 → t=1)" }) }),
      btn,
    ),
    svgHost,
  );
  paintPulse();
  return demo(presets, s, plot.wrap, read, pulseBox);
}

let pulseTimer: ReturnType<typeof setInterval> | null = null;
let pulseOnStop: (() => void) | null = null;
function stopPulseGlobal(): void {
  if (pulseTimer !== null) {
    clearInterval(pulseTimer);
    pulseTimer = null;
  }
  const cb = pulseOnStop;
  pulseOnStop = null;
  cb?.();
}
document.addEventListener("tab-shown", (e: Event) => {
  if ((e as CustomEvent).detail !== "theory") stopPulseGlobal();
});
document.addEventListener("lang-change", () => stopPulseGlobal());

function fmtSci(v: number): string {
  if (v >= 0.01 && v < 1000) return nf(v, v < 1 ? 3 : 1);
  const e = Math.floor(Math.log10(v));
  return `\\(${tex(v / 10 ** e)}\\cdot 10^{${e}}\\)`;
}

// ---------------------------------------------------------------------
// 7. LSTM and GRU on the yielding building
// ---------------------------------------------------------------------

export function lstmDemo(): HTMLElement {
  const s = sample("test", MAIN_RECORD, YIELDING);
  const plot = new SeriesPlot({
    label: T({ tr: "Akan bina: gerçek ve tahminler", en: "Yielding building: truth and predictions" }),
    unit: "cm",
    height: 170,
  });
  const gates = new SeriesPlot({
    label: T({ tr: "LSTM'in unutma kapısı ve hücre durumu", en: "The LSTM's forget gate and cell state" }),
    unit: "",
    height: 120,
    range: [-1.05, 1.05],
  });
  const read = big();
  const host = demo(plot.wrap);
  withModels(host, (L) => {
    const kinds: Kind[] = ["rnn", "gru", "lstm"];
    const preds = kinds.map((k) => predict(L.models.yielding[k], s.x));
    plot.set([...kinds.map((k, i) => ({ values: preds[i], style: k })), { values: s.y, style: "truth" as const }]);
    // the LSTM inside: the mean forget gate, and the cell whose last value follows the permanent drift best
    const m = L.models.yielding.lstm;
    const tr = forward(
      m,
      Float64Array.from(s.x, (v) => v / X_SCALE),
    );
    const H = m.H;
    const forget = new Float64Array(tr.steps);
    for (let t = 0; t < tr.steps; t++) {
      let sum = 0;
      for (let i = 0; i < H; i++) sum += tr.gates[t * 4 * H + H + i];
      forget[t] = sum / H;
    }
    const cell = bestCell(m, tr.c, s.y);
    gates.set(
      [
        { values: forget, style: "gru" },
        { values: cell, style: "lstm" },
      ],
      [-1.05, 1.05],
    );
    const res = residual(s.y);
    read.replaceChildren(
      h("p", {
        text: T({
          tr: `Kalıcı ötelenme: gerçek ${nf(res, 2)} cm; tanh RNN ${nf(residual(preds[0]), 2)}, GRU ${nf(residual(preds[1]), 2)}, LSTM ${nf(residual(preds[2]), 2)} cm. Bu kayıtta NRMSE: tanh RNN ${nf(nrmse(preds[0], s.y), 3)}, GRU ${nf(nrmse(preds[1], s.y), 3)}, LSTM ${nf(nrmse(preds[2], s.y), 3)}.`,
          en: `Permanent drift: true ${nf(res, 2)} cm; tanh RNN ${nf(residual(preds[0]), 2)}, GRU ${nf(residual(preds[1]), 2)}, LSTM ${nf(residual(preds[2]), 2)} cm. NRMSE on this record: tanh RNN ${nf(nrmse(preds[0], s.y), 3)}, GRU ${nf(nrmse(preds[1], s.y), 3)}, LSTM ${nf(nrmse(preds[2], s.y), 3)}.`,
        }),
      }),
    );
    host.append(
      legend([{ style: "truth", text: T({ tr: "gerçek", en: "true" }) }, ...kinds.map((k) => ({ style: k, text: T(MODEL_NAMES[k]) }))]),
      read,
      h("div", { class: "rq-demo-head", text: T({ tr: "LSTM'in içi:", en: "Inside the LSTM:" }) }),
      gates.wrap,
      legend([
        { style: "gru", text: T({ tr: "unutma kapısı (32 nöronun ortalaması, 0–1)", en: "forget gate (mean of the 32 neurons, 0–1)" }) },
        { style: "lstm", text: T({ tr: "bir hücre durumu (ölçekli)", en: "one cell state (scaled)" }) },
      ]),
      h("p", {
        class: "sub",
        text: T({
          tr: "Unutma kapısı 1'e yakın kaldıkça hücre durumu taşınır. Gösterilen hücre, son değeri kalıcı ötelenmeyle en çok örtüşen hücre: binanın akmasını hatırlayan bir sayı.",
          en: "As long as the forget gate stays near 1, the cell state is carried on. The cell shown is the one whose final value matches the permanent drift best: a number that remembers the building's yielding.",
        }),
      }),
      forgetValveWidget(),
      hysteresisWidget(s.y),
    );
  });
  return host;
}

/** Interactive LSTM forget-gate "valve": see how f_t retains or flushes an impulse over 12 steps. */
let savedValveF = 0.95;

function forgetValveWidget(): HTMLElement {
  const host = h("div", { class: "rq-valve" });
  const chartBox = h("div");
  const status = h("p", { class: "sub", role: "status" });
  const draw = () => {
    const N = 12;
    const vals: number[] = [];
    let c = 1.0; // impulse stored at t = 0
    for (let t = 0; t < N; t++) {
      vals.push(c);
      c *= savedValveF;
    }
    const W = 440;
    const H = 96;
    const root = svg("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "rq-pulse-svg",
      role: "img",
      "aria-label": T({ tr: "LSTM unutma kapısı musluk grafiği", en: "LSTM forget-gate valve chart" }),
    });
    const bw = (W - 36) / N;
    vals.forEach((v, i) => {
      const hBar = Math.max(2, v * 62);
      root.append(
        svg("rect", {
          x: 18 + i * bw + 3,
          y: 74 - hBar,
          width: bw - 6,
          height: hBar,
          rx: 3,
          fill: "var(--series-3)",
          "fill-opacity": 0.25 + 0.75 * v,
        }),
      );
      root.append(svgText(18 + i * bw + bw / 2, 88, `t+${i}`, "tick", "middle"));
    });
    chartBox.replaceChildren(root);
    status.textContent = T({
      tr: `fₜ = ${nf(savedValveF, 2)}: t = 0'daki 1,00 sarsıntı belleği 11 adım sonra ${nf(vals[N - 1], 3)} olarak kalır (musluk açık → uzun bellek; kısık → hızlı unutma).`,
      en: `fₜ = ${nf(savedValveF, 2)}: an impulse of 1.00 stored at t = 0 remains ${nf(vals[N - 1], 3)} after 11 steps (open valve → long memory; closed → fast reset).`,
    });
  };
  const sl = slider(T({ tr: "Unutma kapısı musluğu fₜ", en: "Forget-gate valve fₜ" }), {
    min: 0.1,
    max: 1.0,
    step: 0.05,
    value: savedValveF,
    format: (v) => nf(v, 2),
    onInput: (v) => {
      savedValveF = v;
      draw();
    },
  });
  draw();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Unutma kapısı musluk deneyi: cₜ = fₜ · cₜ₋₁", en: "Forget-gate valve experiment: cₜ = fₜ · cₜ₋₁" }),
    }),
    sl,
    chartBox,
    status,
  );
  return host;
}

/** Live Force–Displacement Hysteresis Loop of the yielding building with a time scrubber. */
let savedHystIdx: number | null = null;

function hysteresisWidget(u: Float64Array): HTMLElement {
  // Exact bilinear hysteretic restoring force matching YIELDING (u_y = yieldDisplacement(YIELDING) ≈ 1.79 cm, α = 0.10)
  // Normalized by yield force f_y = k · u_y so dimensionless restoring force is f / f_y (yields at ±1.0, 0 at rest).
  const uy = yieldDisplacement(YIELDING);
  const alpha = YIELDING.alpha;
  const force = new Float64Array(u.length);
  let up = 0;
  for (let i = 0; i < u.length; i++) {
    const trial = (1 - alpha) * (u[i] - up);
    const fy2 = (1 - alpha) * uy;
    let f2 = trial;
    if (trial > fy2) {
      f2 = fy2;
      up = u[i] - uy;
    } else if (trial < -fy2) {
      f2 = -fy2;
      up = u[i] + uy;
    }
    force[i] = (alpha * u[i] + f2) / uy;
  }
  const uMax = Math.max(4, ...Array.from(u, (v) => Math.abs(v))) * 1.08;
  const fMax = Math.max(1.3, ...Array.from(force, (v) => Math.abs(v))) * 1.15;
  let endIdx = savedHystIdx !== null && savedHystIdx < u.length ? savedHystIdx : u.length - 1;
  const box = h("div");
  const status = h("p", { class: "sub", role: "status" });

  const draw = () => {
    const W = 440;
    const H = 170;
    const cx = W / 2;
    const cy = H / 2;
    const sx = (W / 2 - 28) / uMax;
    const sy = (H / 2 - 22) / fMax;
    const X = (val: number) => cx + val * sx;
    const Y = (val: number) => cy - val * sy;
    const root = svg("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "rq-pulse-svg",
      role: "img",
      "aria-label": T({
        tr: "Akan binanın kuvvet–yer değiştirme histerezis döngüsü",
        en: "Force–displacement hysteresis loop of the yielding building",
      }),
    });
    // Axes + elastic reference dashed line (f / f_y = u / u_y)
    root.append(svg("line", { x1: 20, y1: cy, x2: W - 20, y2: cy, stroke: "var(--grid)", "stroke-width": 1 }));
    root.append(svg("line", { x1: cx, y1: 14, x2: cx, y2: H - 14, stroke: "var(--grid)", "stroke-width": 1 }));
    root.append(
      svg("line", {
        x1: X(-uy * 1.25),
        y1: Y(-1.25),
        x2: X(uy * 1.25),
        y2: Y(1.25),
        stroke: "var(--muted)",
        "stroke-dasharray": "4 3",
        "stroke-width": 1,
      }),
    );
    const pts: string[] = [];
    for (let i = 0; i <= endIdx; i += 2) pts.push(`${X(u[i]).toFixed(1)},${Y(force[i]).toFixed(1)}`);
    pts.push(`${X(u[endIdx]).toFixed(1)},${Y(force[endIdx]).toFixed(1)}`);
    root.append(svg("polyline", { points: pts.join(" "), fill: "none", stroke: "var(--series-1)", "stroke-width": 1.8 }));
    root.append(svg("circle", { cx: X(u[endIdx]), cy: Y(force[endIdx]), r: 4.5, fill: "var(--critical)" }));
    root.append(svgText(W - 22, cy - 6, "u (cm)", "tick", "end"));
    root.append(svgText(cx + 6, 20, "f / fᵧ", "tick"));
    box.replaceChildren(root);
    status.textContent = T({
      tr: `t = ${nf(endIdx * DT, 2)} s · u = ${nf(u[endIdx], 2)} cm · f / fᵧ = ${nf(force[endIdx], 2)}. Elastik bina kesikli doğru üstünde gidip gelirdi; akan bina akma sınırını (±${nf(uy, 2)} cm) aştıkça paralelkenar döngü açar ve sıfıra dönmez (kalıcı ötelenme).`,
      en: `t = ${nf(endIdx * DT, 2)} s · u = ${nf(u[endIdx], 2)} cm · f / fᵧ = ${nf(force[endIdx], 2)}. An elastic building stays on the dashed line; once yielding exceeds ±${nf(uy, 2)} cm, the hysteresis loop opens and leaves a permanent offset.`,
    });
  };
  const sc = slider(T({ tr: "Deprem zaman gezgini t", en: "Earthquake time scrubber t" }), {
    min: 10,
    max: u.length - 1,
    step: 5,
    value: endIdx,
    format: (v) => `${nf(v * DT, 1)} s`,
    onInput: (v) => {
      endIdx = v;
      savedHystIdx = v;
      draw();
    },
  });
  draw();
  return h(
    "div",
    { class: "rq-valve" },
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Canlı Kuvvet–Yer Değiştirme Histerezis Döngüsü", en: "Live Force–Displacement Hysteresis Loop" }),
    }),
    sc,
    box,
    status,
  );
}

/** The LSTM cell (scaled to ±1) whose value over the record follows the true displacement's slow part best. */
function bestCell(m: Model, c: Float64Array, y: ArrayLike<number>): Float64Array {
  const H = m.H;
  const steps = c.length / H - 1;
  // the slow part of the displacement: a 2 s moving average
  const slow = new Float64Array(steps);
  let acc = 0;
  for (let t = 0; t < steps; t++) {
    acc += y[t];
    if (t >= 100) acc -= y[t - 100];
    slow[t] = acc / Math.min(t + 1, 100);
  }
  let best = 0;
  let bestCorr = -1;
  for (let i = 0; i < H; i++) {
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let t = 0; t < steps; t++) {
      const a = c[(t + 1) * H + i];
      const b = slow[t];
      sx += a;
      sy += b;
      sxx += a * a;
      syy += b * b;
      sxy += a * b;
    }
    const corr = Math.abs((sxy - (sx * sy) / steps) / Math.sqrt((sxx - (sx * sx) / steps) * (syy - (sy * sy) / steps) || 1));
    if (corr > bestCorr) {
      bestCorr = corr;
      best = i;
    }
  }
  const out = new Float64Array(steps);
  let peak = 1e-12;
  for (let t = 0; t < steps; t++) peak = Math.max(peak, Math.abs(c[(t + 1) * H + best]));
  for (let t = 0; t < steps; t++) out[t] = c[(t + 1) * H + best] / peak;
  return out;
}

// ---------------------------------------------------------------------
// 8. The engineer's reading: a damage alarm, and noise
// ---------------------------------------------------------------------

export function readDemo(): HTMLElement {
  let damage = 0.01;
  let noise = 0.05;
  const strip = h("canvas", { class: "rq-strip", role: "img" }) as HTMLCanvasElement;
  let lastStrip: { healthy: number[]; damaged: number[]; thr: number } | null = null;
  const repaintStrip = () => {
    if (lastStrip) paintStrip(strip, lastStrip.healthy, lastStrip.damaged, lastStrip.thr);
  };
  watchSize(strip, repaintStrip);
  onThemeChange(strip, repaintStrip);
  const read = big();
  const host = demo();
  let run = 0;
  const draw = async (L: Loaded) => {
    const mine = ++run;
    read.replaceChildren(h("p", { text: T({ tr: "Hesaplanıyor…", en: "Computing…" }) }));
    await new Promise((r) => setTimeout(r, 0));
    if (mine !== run) return;
    const m = L.models.elastic.linear;
    const thr = percentile(alarmErrors(m, "val", 50, ELASTIC, noise), 99);
    const healthy = alarmErrors(m, "test", 50, ELASTIC, noise);
    const damaged = alarmErrors(m, "test", 50, { ...ELASTIC, damage }, noise);
    if (mine !== run) return;
    const fa = healthy.filter((e) => e > thr).length;
    const det = damaged.filter((e) => e > thr).length;
    lastStrip = { healthy, damaged, thr };
    repaintStrip();
    strip.setAttribute(
      "aria-label",
      T({
        tr: `Sağlam ve hasarlı binanın hataları; eşik ${nf(thr, 3)}`,
        en: `Errors of the undamaged and the damaged building; threshold ${nf(thr, 3)}`,
      }),
    );
    read.replaceChildren(
      h("p", {
        text: T({
          tr: `Eşik: ${nf(thr, 3)} (sağlam binanın 50 doğrulama kaydındaki hataların %99'luk dilimi).`,
          en: `Threshold: ${nf(thr, 3)} (the 99th percentile of the errors on the undamaged building's 50 validation records).`,
        }),
      }),
      h("p", {
        text: T({
          tr: `Hasarlı bina (rijitlik −${pct(damage, damage < 0.01 ? 1 : 0)}): 50 kaydın ${det} tanesinde alarm (TP ${det}, FN ${50 - det}). Sağlam bina: ${fa} yanlış alarm (FP ${fa}).`,
          en: `Damaged building (stiffness −${pct(damage, damage < 0.01 ? 1 : 0)}): alarm on ${det} of 50 records (TP ${det}, FN ${50 - det}). Undamaged building: ${fa} false alarms (FP ${fa}).`,
        }),
      }),
    );
  };
  withModels(host, (L) => {
    host.append(
      seg(
        [
          [0.005, T({ tr: "−%0,5", en: "−0.5%" })],
          [0.01, T({ tr: "−%1", en: "−1%" })],
          [0.02, T({ tr: "−%2", en: "−2%" })],
          [0.05, T({ tr: "−%5", en: "−5%" })],
        ],
        damage,
        T({ tr: "Rijitlik kaybı", en: "Lost stiffness" }),
        (v) => {
          damage = v;
          void draw(L);
        },
      ),
      seg(
        [
          [0, T({ tr: "gürültü yok", en: "no noise" })],
          [0.02, T({ tr: "%2", en: "2%" })],
          [0.05, T({ tr: "%5", en: "5%" })],
          [0.1, T({ tr: "%10", en: "10%" })],
        ],
        noise,
        T({ tr: "Ölçüm gürültüsü", en: "Measurement noise" }),
        (v) => {
          noise = v;
          void draw(L);
        },
      ),
      strip,
      legend([
        { style: "ground", text: T({ tr: "sağlam bina, 50 test kaydı", en: "undamaged building, 50 test records" }) },
        { style: "damaged", text: T({ tr: "hasarlı bina, aynı 50 deprem", en: "damaged building, the same 50 earthquakes" }) },
      ]),
      read,
    );
    void draw(L);
  });
  return host;
}

/**
 * Each record's error as a dot on a log axis fitted to the data, the undamaged on top, the damaged below, each
 * dot moved up or down a little (always the same way) so that 50 dots stay visible; the threshold as a line.
 */
function paintStrip(canvas: HTMLCanvasElement, healthy: number[], damaged: number[], thr: number): void {
  const draw = () => {
    const w = canvas.clientWidth || 400;
    const hgt = 110;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(hgt * dpr);
    canvas.style.height = `${hgt}px`;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hgt);
    const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || "#888";
    const all = [...healthy, ...damaged, thr].filter((v) => v > 0);
    const lo = Math.log10(Math.min(...all)) - 0.15;
    const hi = Math.log10(Math.max(...all)) + 0.15;
    const X = (v: number) => 14 + ((Math.max(lo, Math.min(hi, Math.log10(v))) - lo) / (hi - lo)) * (w - 28);
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = css("--muted");
    ctx.textAlign = "center";
    ctx.strokeStyle = css("--grid");
    ctx.lineWidth = 1;
    // ticks at 1, 2 and 5 times the powers of ten that fall inside the range
    for (let e = Math.floor(lo); e <= Math.ceil(hi); e++) {
      for (const k of [1, 2, 5]) {
        const v = k * 10 ** e;
        const lv = Math.log10(v);
        if (lv < lo || lv > hi) continue;
        ctx.beginPath();
        ctx.moveTo(Math.round(X(v)) + 0.5, 8);
        ctx.lineTo(Math.round(X(v)) + 0.5, 82);
        ctx.stroke();
        ctx.fillText(nf(v, Math.max(0, -e)), X(v), hgt - 6);
      }
    }
    const jitter = new Rand(1);
    const row = (vals: number[], y: number, color: string) => {
      ctx.fillStyle = color;
      for (const v of vals) {
        ctx.beginPath();
        ctx.arc(X(v), y + (jitter.uniform() - 0.5) * 16, 3.2, 0, 2 * Math.PI);
        ctx.fill();
      }
    };
    row(healthy, 26, css("--text-2"));
    row(damaged, 62, css("--critical"));
    ctx.strokeStyle = css("--accent");
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(X(thr), 6);
    ctx.lineTo(X(thr), 82);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = css("--accent");
    ctx.textAlign = "left";
    ctx.fillText(T({ tr: "eşik", en: "threshold" }), X(thr) + 4, 10);
  };
  draw();
}
