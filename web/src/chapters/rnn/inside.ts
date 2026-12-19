/**
 * Chapter 5, Inside tab: what happens inside the cells of the trained networks, step by step, on an earthquake
 * (the counterpart of the CNN chapter's layer views). The cell's drawing with one neuron's numbers, every
 * vector at the chosen moment, every signal over the whole record, the linear RNN's two neurons read as the
 * building's displacement and velocity, the weights in their blocks, and how far the activations saturate.
 * Everything is computed here: the records with engines/rnn/quake.ts, the signals with engines/rnn/signals.ts.
 */
import { cssVar, fmtPct, h, paint, watchSize } from "../../shared/core.js";
import { KINDS, paramCount, type Kind, type Model } from "../../engines/rnn/cells.ts";
import { nrmse } from "../../engines/rnn/metrics.ts";
import { DT, FREE_SEEDS, PGA, freeSample, responseState, sample, type Building, type Motion } from "../../engines/rnn/quake.ts";
import {
  blockValues,
  decodeState,
  FLAT,
  GATE_NAMES,
  neuronAt,
  paramBlocks,
  saturation,
  signalsOf,
  stateMap,
  untrained,
  type Signals,
} from "../../engines/rnn/signals.ts";
import { cellDiagram, cellName, equations, GATE_TEXT, strip, toSub } from "./cellviews.ts";
import { MAIN_RECORD } from "./lessons.ts";
import {
  BUILDINGS,
  MODEL_NAMES,
  PLOT_MARGIN,
  SeriesPlot,
  T,
  focusKey,
  legend,
  loadModels,
  nf,
  onThemeChange,
  restoreFocus,
  slider,
  type BuildingKey,
  type Loaded,
} from "./page.ts";

type Show = "test" | "strong" | "random";
const newSeed = (): number => FREE_SEEDS + Math.floor(Math.random() * 900_000);

const state = {
  building: "elastic" as BuildingKey,
  kind: "lstm" as Kind,
  trained: true,
  split: "test" as Show,
  index: 17,
  seed: newSeed(),
  pga: 0.3,
  damage: 0,
  /** the moment shown (step 0 … 999); null: the moment of the largest displacement */
  t: null as number | null,
  neuron: 0,
  speed: 1,
};

let loaded: Loaded | null = null;
let started = false;
let frame = 0;

/** The record shown and everything the model computes on it. */
interface Current {
  model: Model;
  sig: Signals;
  x: Float64Array;
  /** the true roof displacement, cm */
  y: Float64Array;
  motion: Motion;
}
let current: Current | null = null;
/** the LSTM's forget-gate reading is shown (kept across a language switch, cleared with a new record) */
let forgetRead = false;
let groundPlot: SeriesPlot;
/** the heat maps' cursors and the plots that follow the moment */
let cursors: HTMLElement[] = [];
let followers: SeriesPlot[] = [];

const root = () => document.getElementById("ri-root")!;
const buildingNow = (): Building => ({ ...BUILDINGS[state.building], damage: state.damage });
const untrainedModels = new Map<string, Model>();

function modelNow(): Model {
  const trained = loaded!.models[state.building][state.kind];
  if (state.trained) return trained;
  const key = `${state.kind}${trained.H}`;
  if (!untrainedModels.has(key)) untrainedModels.set(key, untrained(state.kind, trained.H));
  return untrainedModels.get(key)!;
}

function compute(): void {
  const b = buildingNow();
  const rec = state.split === "random" ? freeSample(state.seed, state.pga, b) : sample(state.split, state.index, b);
  const model = modelNow();
  current = { model, sig: signalsOf(model, rec.x), x: rec.x, y: rec.y, motion: rec.motion };
  state.neuron = Math.min(state.neuron, model.H - 1);
  if (state.t === null) state.t = peakOf(rec.y);
}

const peakOf = (y: ArrayLike<number>): number => {
  let best = 0;
  for (let i = 1; i < y.length; i++) if (Math.abs(y[i]) > Math.abs(y[best])) best = i;
  return best;
};

// =====================================================================
// Controls
// =====================================================================
function seg<V extends string | number>(options: [V, string][], value: V, label: string, pick: (v: V) => void): HTMLElement {
  return h(
    "div",
    { class: "seg", role: "group", "aria-label": label },
    ...options.map(([v, text]) => {
      const b = h("button", { type: "button", "aria-pressed": String(v === value), text });
      b.addEventListener("click", () => pick(v));
      return b;
    }),
  );
}

function controls(): HTMLElement {
  const [lo, hi] = PGA.train;
  const record = slider(T({ tr: "Kayıt", en: "Record" }), {
    min: 0,
    max: 49,
    step: 1,
    value: state.index,
    format: (v) => String(v),
    onInput: (v) => {
      state.index = v;
      state.t = null;
      update();
    },
  });
  const fresh = h("button", { type: "button", class: "btn small primary", text: T({ tr: "Yeni deprem", en: "New earthquake" }) });
  fresh.addEventListener("click", () => {
    state.seed = newSeed();
    state.t = null;
    update();
  });
  const pga = slider(T({ tr: "En büyük yer ivmesi (PGA)", en: "Peak ground acceleration (PGA)" }), {
    min: 0.05,
    max: 1,
    step: 0.05,
    value: state.pga,
    format: (v) => `${nf(v, 2)} g${v > hi ? T({ tr: " (eğitimde yok)", en: " (not in training)" }) : ""}`,
    onInput: (v) => {
      state.pga = v;
      update();
    },
  });
  const pick = state.split === "random" ? [h("div", { class: "rq-buttons" }, fresh), pga] : [record];
  return h(
    "div",
    { class: "card rq-controls" },
    h("h2", { text: T({ tr: "Model ve deprem", en: "Model and earthquake" }) }),
    seg(
      KINDS.map((k) => [k, T(MODEL_NAMES[k])] as [Kind, string]),
      state.kind,
      T({ tr: "Model", en: "Model" }),
      (v) => {
        state.kind = v;
        render();
      },
    ),
    seg(
      [
        ["elastic", T({ tr: "Doğrusal bina", en: "Linear building" })],
        ["yielding", T({ tr: "Akan bina", en: "Yielding building" })],
      ],
      state.building,
      T({ tr: "Bina", en: "Building" }),
      (v) => {
        state.building = v;
        state.t = null;
        render();
      },
    ),
    seg(
      [
        [1, T({ tr: "Eğitilmiş", en: "Trained" })],
        [0, T({ tr: "Eğitim öncesi", en: "Before training" })],
      ],
      state.trained ? 1 : 0,
      T({ tr: "Ağırlıklar", en: "Weights" }),
      (v) => {
        state.trained = v === 1;
        render();
      },
    ),
    seg(
      [
        ["test", T({ tr: "Test", en: "Test" })],
        ["strong", T({ tr: "Güçlü", en: "Strong" })],
        ["random", T({ tr: "Rastgele", en: "Random" })],
      ],
      state.split,
      T({ tr: "Deprem", en: "Earthquake" }),
      (v) => {
        state.split = v;
        state.t = null;
        render();
      },
    ),
    ...pick,
    h("p", { class: "sub", id: "ri-record" }),
    slider(T({ tr: "Rijitlik kaybı (hasar)", en: "Lost stiffness (damage)" }), {
      min: 0,
      max: 0.3,
      step: 0.01,
      value: state.damage,
      format: (v) => (v ? (fmtPct(v * 100, 0) as string) : T({ tr: "yok", en: "none" })),
      onInput: (v) => {
        state.damage = v;
        update();
      },
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: `Ağlar ${nf(lo, 2)}–${nf(hi, 2)} g'lik depremlerle eğitildi. "Eğitim öncesi": aynı yapı, PyTorch'un rastgele başlangıç ağırlıklarıyla.`,
        en: `The networks were trained on earthquakes of ${nf(lo, 2)}–${nf(hi, 2)} g. "Before training": the same structure with PyTorch's random starting weights.`,
      }),
    }),
  );
}

// =====================================================================
// The moment and the neuron
// =====================================================================
let timeSlider: ReturnType<typeof slider>;
let neuronOut: HTMLElement;
let signalTime: ReturnType<typeof slider>;
let signalNeuron: ReturnType<typeof slider>;
let signalStatus: HTMLElement;
let heatReadings: { title: string; values: Float64Array; offset: number; output: HTMLElement }[] = [];

function setMoment(t: number): void {
  state.t = Math.max(0, Math.min(current!.sig.steps - 1, Math.round(t)));
  timeSlider.set(state.t);
  moment();
}

function setNeuron(i: number): void {
  const H = current!.model.H;
  state.neuron = ((i % H) + H) % H;
  moment();
}

function play(): void {
  if (frame) return stop();
  const button = document.getElementById("ri-play");
  if (button) button.textContent = T({ tr: "Durdur", en: "Stop" });
  if (state.t! >= current!.sig.steps - 1) state.t = 0;
  let last = -1;
  let pos = state.t!;
  let shown = state.t!;
  const step = (now: number) => {
    if (!current) return stop();
    // the slider or a new record moved the moment while playing: go on from there
    if (state.t !== shown) pos = state.t!;
    pos += last < 0 ? 0 : ((now - last) / 1000 / DT) * state.speed;
    last = now;
    setMoment(pos);
    shown = state.t!;
    if (state.t! >= current.sig.steps - 1) return stop();
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function stop(): void {
  cancelAnimationFrame(frame);
  frame = 0;
  const button = document.getElementById("ri-play");
  if (button) button.textContent = T({ tr: "Oynat", en: "Play" });
}

// =====================================================================
// Rendering
// =====================================================================
function card(id: string, title: string, intro: string, ...body: (Node | null)[]): HTMLElement {
  return h("section", { class: "card ri-card", id }, h("h2", { text: title }), h("p", { class: "sub ri-intro", text: intro }), ...body);
}

function render(): void {
  stop();
  if (!loaded) return;
  const focus = focusKey(root());
  compute();
  const c = current!;
  groundPlot = new SeriesPlot({ label: T({ tr: "Zemin ivmesi", en: "Ground acceleration" }), unit: "g", height: 80 });
  followers = [groundPlot];
  timeSlider = slider(T({ tr: "An", en: "Moment" }), {
    min: 0,
    max: c.sig.steps - 1,
    step: 1,
    value: state.t!,
    format: (v) => `${nf(v * DT, 2)} s`,
    onInput: (v) => {
      state.t = v;
      moment();
    },
  });
  timeSlider.id = "ri-time";
  signalTime = slider(T({ tr: "Isı haritası anı", en: "Heat map moment" }), {
    min: 0,
    max: c.sig.steps - 1,
    step: 1,
    value: state.t!,
    format: (v) => `${nf(v * DT, 2)} s`,
    onInput: (v) => {
      stop();
      setMoment(v);
      announceSignals();
    },
  });
  signalTime.input.id = "ri-signal-time";
  signalNeuron = slider(T({ tr: "Isı haritası nöronu", en: "Heat map neuron" }), {
    min: 1,
    max: c.model.H,
    step: 1,
    value: state.neuron + 1,
    format: (v) => String(v),
    onInput: (v) => {
      stop();
      setNeuron(v - 1);
      announceSignals();
    },
  });
  signalNeuron.input.id = "ri-signal-neuron";
  signalStatus = h("span", { class: "visually-hidden", role: "status", "aria-atomic": "true" });
  const playButton = h("button", { type: "button", class: "btn small primary", id: "ri-play", text: T({ tr: "Oynat", en: "Play" }) });
  playButton.addEventListener("click", () => play());
  const peakButton = h("button", {
    type: "button",
    class: "btn small",
    text: T({ tr: "En büyük yer değiştirme anı", en: "Moment of the largest displacement" }),
  });
  peakButton.addEventListener("click", () => {
    stop();
    setMoment(peakOf(current!.y));
  });
  let forgetGuide: HTMLElement | null = null;
  if (c.model.kind === "lstm") {
    const result = h("p", { class: "sub", id: "ri-forget-result", role: "status" });
    const inspect = h("button", {
      type: "button",
      class: "btn small",
      text: T({ tr: "Tepe öncesinde unutma kapısını oku", en: "Read the forget gate just before the peak" }),
    });
    const write = () => {
      const record = current!;
      const peak = peakOf(record.y);
      const before = Math.max(0, peak - 1);
      const { H } = record.model;
      const forget = record.sig.gates.f;
      result.textContent = T({
        tr: `Nöron 1 için f, ${nf(before * DT, 2)} s anında ${nf(forget[before * H], 5)}, simülasyon tepesinde ${nf(forget[peak * H], 5)}. f büyüdükçe önceki hücre durumunun doğrudan taşınan payı artar.`,
        en: `For neuron 1, f is ${nf(forget[before * H], 5)} at ${nf(before * DT, 2)} s and ${nf(forget[peak * H], 5)} at the simulated peak. A larger f passes more of the previous cell state along the direct path.`,
      });
    };
    inspect.addEventListener("click", () => {
      stop();
      state.neuron = 0;
      setMoment(Math.max(0, peakOf(current!.y) - 1));
      forgetRead = true;
      write();
    });
    if (forgetRead) write();
    forgetGuide = h("div", {}, inspect, result);
  }
  const speed = seg(
    [
      [1, "×1"],
      [4, "×4"],
    ],
    state.speed,
    T({ tr: "Oynatma hızı", en: "Playback speed" }),
    (v) => {
      state.speed = v;
      for (const b of document.querySelectorAll("#ri-speed button")) b.setAttribute("aria-pressed", String(b.textContent === `×${v}`));
    },
  );
  speed.id = "ri-speed";
  const prev = h("button", {
    type: "button",
    class: "btn small icon",
    "aria-label": T({ tr: "Önceki nöron", en: "Previous neuron" }),
    text: "‹",
  });
  const next = h("button", {
    type: "button",
    class: "btn small icon",
    "aria-label": T({ tr: "Sonraki nöron", en: "Next neuron" }),
    text: "›",
  });
  prev.addEventListener("click", () => setNeuron(state.neuron - 1));
  next.addEventListener("click", () => setNeuron(state.neuron + 1));
  neuronOut = h("span", { class: "ri-neuron", id: "ri-neuron", role: "status" });
  const H = c.model.H;
  const cellCard = h(
    "section",
    { class: "card ri-card", id: "ri-cell" },
    h(
      "div",
      { class: "card-head" },
      h(
        "div",
        {},
        h("h2", { text: T({ tr: "Hücrenin içi, adım adım", en: "Inside the cell, step by step" }) }),
        h("p", {
          class: "sub",
          text: T({
            tr: `${cellName(state.kind)}, ${H} nöron. Ağ zemin ivmesini 0,1 g'ye bölerek alır (xₜ = a_g / 0,1 g; örneğin 0,25 g → 2,5) ve çıkışı 2 cm ile çarpar. Çizimdeki sayılar seçili nöronun; renkli şeritlerde kırmızı pozitif, mavi negatiftir — bir kareye tıklayarak nöron seçin.`,
            en: `${cellName(state.kind)}, ${H} neurons. The network scales ground acceleration by 0.1 g (xₜ = a_g / 0.1 g, so 0.25 g → 2.5) and multiplies its output by 2 cm. Numbers on the diagram show the selected neuron; on the strips red is positive and blue is negative — click a square to pick a neuron.`,
          }),
        }),
      ),
      h("div", { class: "rq-play" }, playButton, speed),
    ),
    h("div", { class: "ri-moment" }, timeSlider, h("div", { class: "ri-neuron-pick" }, prev, neuronOut, next), peakButton),
    groundPlot.wrap,
    h("div", {
      class: "ri-diagram",
      id: "ri-diagram",
      tabindex: "0",
      role: "group",
      "aria-label": T({ tr: "Hücrenin çizimi", en: "The cell's drawing" }),
    }),
    h("div", { class: "ri-strips", id: "ri-strips" }),
    h("div", { class: "formula ri-eq", id: "ri-eq", "aria-live": "off" }),
    h(
      "p",
      { class: "sub" },
      T({ tr: "Denklemler: ", en: "The equations: " }),
      h("a", { href: "#", "data-go": "theory:r-cell", text: T({ tr: "Teori 2", en: "Theory 2" }) }),
      ", ",
      h("a", { href: "#", "data-go": "theory:r-lstm", text: T({ tr: "Teori 7", en: "Theory 7" }) }),
      ", ",
      h("a", { href: "#", "data-go": "math:rm-lstm", text: T({ tr: "Matematik: LSTM", en: "Math: LSTM" }) }),
      ", ",
      h("a", { href: "#", "data-go": "math:rm-gru", text: T({ tr: "Matematik: GRU", en: "Math: GRU" }) }),
      ".",
    ),
  );
  root().replaceChildren(
    h(
      "div",
      { class: "rq-tab ri-tab" },
      h("div", { class: "rq-main" }, cellCard, h("div", { class: "rq-side" }, controls())),
      card(
        "ri-signals",
        T({ tr: "Sinyaller zamanda", en: "Signals over time" }),
        T({
          tr: "Isı haritalarında her satır bir nöron, her sütun bir an (0,02 s). Haritada doğrudan bir hücreye tıklayabilir ya da klavyeyle hızlı inceleme için aşağıdaki senkronize çubuğu kullanabilirsiniz; seçili hücrenin değeri her haritanın yanında yer alır.",
          en: "Each heat-map row is a neuron and each column a moment (0.02 s). Click any cell on the map directly or use the synced keyboard bar below; the selected cell value appears next to each map.",
        }),
        h("div", { class: "ri-signal-controls ri-signal-compact" }, signalTime, signalNeuron, signalStatus),
        forgetGuide,
        h("div", { id: "ri-rows" }),
      ),
      card(
        "ri-state",
        T({ tr: "Aktivasyonsuz RNN'in iki nöronu binanın durumudur", en: "The linear RNN's two neurons are the building's state" }),
        T({
          tr: "Ağ yalnızca zemin ivmesini ve tepe yer değiştirmesini gördü. Yine de iki nöronu, bir koordinat dönüşümüyle, binanın yer değiştirmesi ve hızıdır.",
          en: "The network saw only the ground acceleration and the roof displacement. Yet its two neurons are, up to a change of coordinates, the building's displacement and velocity.",
        }),
        h("div", { id: "ri-state-body" }),
      ),
      card(
        "ri-weights",
        T({ tr: "Ağırlıklar", en: "The weights" }),
        T({
          tr: "Eğitim sonunda öğrenilen ağırlıklar PyTorch adlandırmasıyla gösterilir: her kapının girdi ağırlıkları (W_i·), tekrarlayan ağırlıkları (W_h·) ve biasları (b_i·, b_h·); ardından çıktı katmanı (V, bᵧ). Renkler bloğun en büyük değerine göre: kırmızı artı, mavi eksi.",
          en: "The weights learned in training, under PyTorch's names: every gate's input weights (W_i·), recurrent weights (W_h·) and biases (b_i·, b_h·); then the output layer (V, bᵧ). Colours are relative to the block's largest value: red positive, blue negative.",
        }),
        h("div", { id: "ri-weights-body" }),
      ),
      card(
        "ri-sat",
        T({ tr: "Doyma: tanh ve σ nerede düzleşir?", en: "Saturation: where do tanh and σ go flat?" }),
        T({
          tr: "Aktivasyonların (tanh ve σ) öncesindeki ham toplamların bu deprem boyunca dağılımı (yatay eksen ham giriş a). Sol ve sağdaki gri bölgelerde eğri düzdür (|a| > 2 için tanh′ < 0,07; |a| > 4 için σ′ < 0,02): giriş değişse de çıkış neredeyse değişmez ve gradyan zayıflar.",
          en: "Distribution of pre-activation totals before tanh and σ across this earthquake (horizontal axis: raw input a). In the shaded grey outer zones the curve flattens (tanh′ < 0.07 beyond |a| > 2; σ′ < 0.02 beyond |a| > 4), so outputs barely move and gradients shrink.",
        }),
        h("div", { id: "ri-sat-body" }),
      ),
    ),
  );
  update(false);
  restoreFocus(root(), focus);
}

/** Recomputes the record and the signals (unless just done) and redraws everything. */
function update(again = true): void {
  if (!loaded) return;
  if (again) {
    compute();
    forgetRead = false;
    root().querySelector("#ri-forget-result")?.replaceChildren();
  }
  const c = current!;
  timeSlider.input.max = String(c.sig.steps - 1);
  timeSlider.set(state.t!);
  recordLine();
  groundPlot.set([{ values: c.x, style: "ground" }]);
  rows();
  stateCard();
  weightsCard();
  saturationCard();
  moment();
}

function recordLine(): void {
  const c = current!;
  const m = c.motion;
  const drawn = {
    tr: `PGA ${nf(m.pga, 2)} g, zemin frekansı ${nf(m.fg, 1)} Hz.`,
    en: `PGA ${nf(m.pga, 2)} g, soil frequency ${nf(m.fg, 1)} Hz.`,
  };
  const err = nrmse(c.sig.y, c.y);
  document.getElementById("ri-record")!.textContent =
    (state.split === "random"
      ? T({ tr: `Rastgele deprem (tohum ${state.seed}): ${drawn.tr}`, en: `Random earthquake (seed ${state.seed}): ${drawn.en}` })
      : T({
          tr: `${state.split === "strong" ? "Güçlü kayıt" : "Kayıt"} ${state.index}: ${drawn.tr}`,
          en: `${state.split === "strong" ? "Strong record" : "Record"} ${state.index}: ${drawn.en}`,
        })) +
    " " +
    T({ tr: `Bu kayıtta NRMSE ${nf(err, 3)}.`, en: `NRMSE on this record: ${nf(err, 3)}.` });
}

/** Everything that depends on the moment and the neuron. */
function moment(): void {
  const c = current;
  if (!c) return;
  const t = state.t!;
  const H = c.model.H;
  signalTime.set(t);
  signalNeuron.set(state.neuron + 1);
  for (const { values, offset, output } of heatReadings) {
    const reading = nf(values[offset + t * H + state.neuron], 5);
    if (output.textContent !== reading) output.textContent = reading;
  }
  const n = neuronAt(c.model, c.sig, t, state.neuron);
  const yCm = c.sig.y[t];
  neuronOut.textContent = T({ tr: `Nöron ${state.neuron + 1} / ${H}`, en: `Neuron ${state.neuron + 1} of ${H}` });
  document.getElementById("ri-diagram")!.replaceChildren(cellDiagram(n, yCm));
  // every vector of the cell at this moment
  const at = (v: Float64Array, row: number) => v.subarray(row * H, row * H + H);
  const pick = (i: number) => setNeuron(i);
  const stripRow = (name: string, note: string, values: Float64Array, range: "unit" | "signed" | number) =>
    h(
      "div",
      { class: "ri-strip-row" },
      h("span", { class: "ri-strip-name", text: name }),
      strip(values, { label: `${name}: ${note}`, range, selected: state.neuron, pick }),
      h("span", { class: "ri-strip-note", text: note }),
    );
  const rowsHere: HTMLElement[] = [];
  rowsHere.push(
    stripRow("hₜ₋₁", T({ tr: "önceki gizli durum", en: "previous hidden state" }), at(c.sig.h, t), H === 2 ? maxAbs(c.sig.h) : "signed"),
  );
  if (c.model.kind === "lstm")
    rowsHere.push(stripRow("cₜ₋₁", T({ tr: "önceki hücre durumu", en: "previous cell state" }), at(c.sig.c, t), maxAbs(c.sig.c)));
  for (const name of GATE_NAMES[c.model.kind])
    rowsHere.push(stripRow(name, T(GATE_TEXT[name].role), at(c.sig.gates[name], t), name === "n" || name === "g" ? "signed" : "unit"));
  if (c.model.kind === "rnn")
    rowsHere.push(stripRow("a", T({ tr: "tanh'ın girişi", en: "the input of tanh" }), at(c.sig.pre.a, t), maxAbs(c.sig.pre.a)));
  if (c.model.kind === "lstm")
    rowsHere.push(stripRow("cₜ", T({ tr: "yeni hücre durumu", en: "new cell state" }), at(c.sig.c, t + 1), maxAbs(c.sig.c)));
  rowsHere.push(
    stripRow("hₜ", T({ tr: "yeni gizli durum", en: "new hidden state" }), at(c.sig.h, t + 1), H === 2 ? maxAbs(c.sig.h) : "signed"),
  );
  document.getElementById("ri-strips")!.replaceChildren(
    h("p", {
      class: "ri-strips-head",
      text: T({ tr: `t = ${nf(t * DT, 2)} s anında bütün nöronlar`, en: `Every neuron at t = ${nf(t * DT, 2)} s` }),
    }),
    ...rowsHere,
  );
  document.getElementById("ri-eq")!.replaceChildren(...equations(n, yCm).map((line) => h("div", { text: line })));
  for (const p of followers) p.setCursor(t);
  const frac = (t + 0.5) / c.sig.steps;
  for (const cur of cursors) cur.style.left = `calc(${PLOT_MARGIN.l}px + (100% - ${PLOT_MARGIN.l + PLOT_MARGIN.r}px) * ${frac})`;
}

function announceSignals(): void {
  signalStatus.textContent = heatReadings.map(({ title, output }) => `${title} ${output.textContent}`).join(" · ");
}

const maxAbs = (v: Float64Array): number => {
  let m = 1e-12;
  for (const x of v) m = Math.max(m, Math.abs(x));
  return m;
};

// =====================================================================
// Signals over time
// =====================================================================
function rows(): void {
  const c = current!;
  const { sig } = c;
  const H = c.model.H;
  const steps = sig.steps;
  cursors = [];
  heatReadings = [];
  signalStatus.textContent = "";
  signalTime.input.max = String(steps - 1);
  signalNeuron.input.max = String(H);
  followers = [groundPlot];
  const host = document.getElementById("ri-rows")!;
  const meta = (title: string, shape: string, desc: string) =>
    h("div", { class: "layer-meta" }, h("h3", { text: title }), h("span", { class: "shape", text: shape }), h("p", { text: desc }));
  const plotRow = (title: string, shape: string, desc: string, plot: SeriesPlot) => {
    followers.push(plot);
    return h("div", { class: "layer-row" }, meta(title, shape, desc), plot.wrap);
  };
  /** A vector over time: rows are neurons, columns moments; values of (steps + 1) × H when `skipFirst`. */
  const heatRow = (title: string, desc: string, values: Float64Array, range: "unit" | "signed" | number, skipFirst = false) => {
    const grid = new Float64Array(H * steps);
    const signed = range !== "unit";
    const scale = typeof range === "number" ? range || 1 : 1;
    const o = skipFirst ? H : 0;
    const output = h("span", { class: "ri-heat-value" });
    heatReadings.push({ title, values, offset: o, output });
    for (let t = 0; t < steps; t++)
      for (let k = 0; k < H; k++) {
        const v = values[o + t * H + k];
        grid[k * steps + t] = range === "unit" ? v * 255 : Math.max(-1, Math.min(1, v / scale));
      }
    const canvas = h("canvas", {
      class: "ri-heat",
      role: "img",
      "aria-label": T({ tr: `${title}: ${H} nöron, ${steps} an`, en: `${title}: ${H} neurons, ${steps} moments` }),
    }) as HTMLCanvasElement;
    paint(canvas, grid, steps, H, signed ? "div" : "seq", signed);
    canvas.style.height = `${Math.max(24, Math.min(128, H * 4))}px`;
    const cursor = h("span", { class: "ri-cursor" });
    cursors.push(cursor);
    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect();
      stop();
      state.neuron = Math.max(0, Math.min(H - 1, Math.floor(((e.clientY - r.top) / r.height) * H)));
      setMoment(((e.clientX - r.left) / r.width) * steps);
    });
    const shape = typeof range === "number" ? `${H} × ${steps} · |max| ${nf(range, 2)}` : `${H} × ${steps}`;
    // the same margins as the plots, so every row's moment lines up
    const wrap = h("div", { class: "ri-heat-wrap" }, canvas, cursor);
    wrap.style.padding = `0 ${PLOT_MARGIN.r}px 0 ${PLOT_MARGIN.l}px`;
    const info = meta(title, shape, desc);
    info.append(h("p", {}, T({ tr: "Seçili değer ", en: "Selected value " }), output));
    return h("div", { class: "layer-row" }, info, wrap);
  };
  const input = new SeriesPlot({ label: T({ tr: "Girdi: zemin ivmesi", en: "Input: ground acceleration" }), unit: "g", height: 70 });
  input.set([{ values: c.x, style: "ground" }]);
  const out = new SeriesPlot({ label: T({ tr: "Çıktı ve gerçek", en: "Output and truth" }), unit: "cm", height: 90 });
  out.set([
    { values: sig.y, style: state.kind },
    { values: c.y, style: "truth" },
  ]);
  const list: HTMLElement[] = [
    plotRow(
      T({ tr: "Girdi xₜ", en: "Input xₜ" }),
      `1 × ${steps}`,
      T({ tr: "Zemin ivmesi; ağ onu 0,1 g'ye bölerek görür.", en: "The ground acceleration; the network sees it divided by 0.1 g." }),
      input,
    ),
  ];
  const tanh = T({ tr: "tanh çıkışı, −1 … 1", en: "a tanh output, −1 … 1" });
  if (c.model.kind === "linear")
    list.push(
      heatRow(
        T({ tr: "Gizli durum h", en: "Hidden state h" }),
        T({
          tr: "İki nöron, aktivasyonsuz: değerleri sınırsız. Aşağıdaki kart onları yer değiştirme ve hıza çevirir.",
          en: "Two neurons, no activation: their values are unbounded. The card below turns them into displacement and velocity.",
        }),
        sig.h,
        maxAbs(sig.h),
        true,
      ),
    );
  if (c.model.kind === "rnn") {
    list.push(
      heatRow(
        T({ tr: "tanh'ın girişi a", en: "Input of tanh, a" }),
        T({ tr: "a = W hₜ₋₁ + U xₜ + b; büyüdükçe tanh doyar.", en: "a = W hₜ₋₁ + U xₜ + b; the larger it is, the more tanh saturates." }),
        sig.pre.a,
        maxAbs(sig.pre.a),
      ),
    );
    list.push(heatRow(T({ tr: "Gizli durum h = tanh(a)", en: "Hidden state h = tanh(a)" }), tanh, sig.h, "signed", true));
  }
  for (const name of GATE_NAMES[c.model.kind]) {
    const isTanh = name === "n" || name === "g";
    list.push(
      heatRow(
        `${name}: ${T(GATE_TEXT[name].name)}`,
        `${T(GATE_TEXT[name].role)}. ${isTanh ? tanh : T({ tr: "σ çıkışı: 0 kapalı (koyu), 1 açık (parlak).", en: "a σ output: 0 closed (dark), 1 open (bright)." })}`,
        sig.gates[name],
        isTanh ? "signed" : "unit",
      ),
    );
  }
  if (c.model.kind === "lstm")
    list.push(
      heatRow(
        T({ tr: "Hücre durumu c", en: "Cell state c" }),
        T({
          tr: "Toplanarak güncellenen bellek: c = f c + i g. tanh'tan geçmediği için 1'i aşabilir.",
          en: "The memory updated by adding: c = f c + i g. It does not pass through tanh, so it can pass 1.",
        }),
        sig.c,
        maxAbs(sig.c),
        true,
      ),
    );
  if (c.model.kind === "gru" || c.model.kind === "lstm")
    list.push(heatRow(T({ tr: "Gizli durum h", en: "Hidden state h" }), tanh, sig.h, "signed", true));
  list.push(
    plotRow(
      T({ tr: "Çıktı ŷₜ ve gerçek", en: "Output ŷₜ and truth" }),
      `1 × ${steps}`,
      T({
        tr: "ŷ = V h + bᵧ (cm); kalın çizgi Newmark'ın gerçek tepkisi.",
        en: "ŷ = V h + bᵧ (cm); the thick line is Newmark's true response.",
      }),
      out,
    ),
  );
  host.replaceChildren(...list);
}

// =====================================================================
// The linear RNN's state
// =====================================================================
const maps = new Map<string, number[][]>();

function stateCard(): void {
  const host = document.getElementById("ri-state-body")!;
  const c = current!;
  if (c.model.kind !== "linear") {
    const go = h("button", {
      type: "button",
      class: "btn small",
      text: T({ tr: "Aktivasyonsuz RNN'e geç", en: "Switch to the linear RNN" }),
    });
    go.addEventListener("click", () => {
      state.kind = "linear";
      render();
      const target = document.getElementById("ri-state");
      target?.setAttribute("tabindex", "-1");
      target?.scrollIntoView({ block: "start" });
      target?.focus({ preventScroll: true });
    });
    host.replaceChildren(
      h("p", {
        class: "sub",
        text: T({
          tr: "Bu kart aktivasyonsuz RNN için: onun iki nöronu doğrusal bir binanın iki durum değişkeniyle aynı sayıda ve aynı biçimde. tanh'lı ağlarda durum, nöronlara doğrusal olmayan bir yolla dağılır.",
          en: "This card is for the linear RNN: its two neurons match a linear building's two state variables in number and in form. In the networks with tanh, the state is spread over the neurons in a nonlinear way.",
        }),
      }),
      go,
    );
    return;
  }
  const b = buildingNow();
  // M is fitted on the five training records as they were, on the undamaged building (the network learned that
  // one); a damaged building shows up below as a gap between what the network carries and the truth
  const healthy = BUILDINGS[state.building];
  const key = `${state.building}/${state.trained}`;
  if (!maps.has(key))
    maps.set(
      key,
      stateMap(
        c.model,
        healthy,
        [0, 1, 2, 3, 4].map((i) => sample("train", i, healthy)),
      ),
    );
  const M = maps.get(key)!;
  const truth = responseState(c.motion.acc, b);
  const { u, v } = decodeState(M, c.sig);
  const uPlot = new SeriesPlot({
    label: T({ tr: "Yer değiştirme: ağın taşıdığı ve gerçeği", en: "Displacement: what the network carries and the truth" }),
    unit: "cm",
    height: 110,
  });
  uPlot.set([
    { values: truth.u, style: "truth" },
    { values: u, style: "lstm" },
  ]);
  const vPlot = new SeriesPlot({
    label: T({ tr: "Hız: ağın taşıdığı ve gerçeği", en: "Velocity: what the network carries and the truth" }),
    unit: "cm/s",
    height: 110,
  });
  vPlot.set([
    { values: truth.v, style: "truth" },
    { values: v, style: "lstm" },
  ]);
  followers.push(uPlot, vPlot);
  const cell = (x: number) => h("td", { text: nf(x, 3) });
  const table = h(
    "table",
    { class: "yo-table ri-matrix" },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        h("th", { scope: "col", text: T({ tr: "çıktı", en: "output" }) }),
        h("th", { scope: "col", text: "h₁" }),
        h("th", { scope: "col", text: "h₂" }),
        h("th", { scope: "col", text: "xₜ" }),
      ),
    ),
    h(
      "tbody",
      {},
      h("tr", {}, h("th", { scope: "row", text: T({ tr: "u (cm)", en: "u (cm)" }) }), ...M[0].map(cell)),
      h("tr", {}, h("th", { scope: "row", text: T({ tr: "u̇ (cm/s)", en: "u̇ (cm/s)" }) }), ...M[1].map(cell)),
    ),
  );
  const eu = nrmse(u, truth.u);
  const ev = nrmse(v, truth.v);
  // which neuron carries the displacement, which the velocity: the size of each term over the record
  const rms = (k: number) => Math.sqrt(c.sig.h.reduce((s, x, j) => (j % 2 === k ? s + x * x : s), 0) / c.sig.steps);
  const term = (row: number, k: number) => Math.abs(M[row][k]) * rms(k);
  const uk = term(0, 0) >= term(0, 1) ? 0 : 1;
  const vk = term(1, 0) >= term(1, 1) ? 0 : 1;
  const alone = term(0, uk) >= 10 * term(0, 1 - uk);
  // the input weights: does the ground acceleration enter one neuron only, as it enters a building's velocity?
  const U = c.model.p.wih;
  const into = Math.abs(U[0]) < 0.05 * Math.abs(U[1]) ? 1 : Math.abs(U[1]) < 0.05 * Math.abs(U[0]) ? 0 : -1;
  const entry =
    into < 0
      ? null
      : h("p", {
          text: T({
            tr: `Girdinin ağırlıkları U = [${nf(U[0], 4)}; ${nf(U[1], 4)}]: zemin ivmesi neredeyse yalnızca h${toSub(into + 1)}${into ? "'ye" : "'e"} giriyor. Binada da öyle: yer ivmesi önce hızı değiştirir, yer değiştirme hızdan birikir.`,
            en: `The input weights are U = [${nf(U[0], 4)}; ${nf(U[1], 4)}]: the ground acceleration enters almost only h${toSub(into + 1)}. So it does in a building: the ground acceleration changes the velocity first, and the displacement builds up from the velocity.`,
          }),
        });
  const which = alone
    ? h("p", {
        text: T({
          tr: `Yer değiştirme neredeyse yalnızca h${toSub(uk + 1)} ile okunuyor (u ≈ ${nf(M[0][uk], 3)} · h${toSub(uk + 1)}): ${uk + 1}. nöron ölçeklenmiş yer değiştirmenin kendisi. Hızın büyük kısmı h${toSub(vk + 1)}'den geliyor.`,
          en: `The displacement is read almost from h${toSub(uk + 1)} alone (u ≈ ${nf(M[0][uk], 3)} · h${toSub(uk + 1)}): neuron ${uk + 1} is the scaled displacement itself. Most of the velocity comes from h${toSub(vk + 1)}.`,
        }),
      })
    : null;
  host.replaceChildren(
    h(
      "div",
      { class: "ri-state-grid" },
      h(
        "div",
        { class: "ri-state-text" },
        h("p", {
          text: T({
            tr: `Sabit bir matris, [u, u̇] = M [h₁, h₂, xₜ]. 5 eğitim kaydında en küçük karelerle bulundu; bu kayıtta yer değiştirmenin NRMSE'si ${nf(eu, 3)}, hızınki ${nf(ev, 3)}.`,
            en: `One fixed matrix, [u, u̇] = M [h₁, h₂, xₜ], found by least squares on 5 training records; on this record the displacement's NRMSE is ${nf(eu, 3)}, the velocity's ${nf(ev, 3)}.`,
          }),
        }),
        h("div", { class: "yo-table-wrap" }, table),
        which,
        entry,
        h("p", {
          class: "sub",
          text: T({
            tr: "Üçüncü sütun o adımın girdisidir. Kayıt her 0,02 s'de ortalandığı için adımın ortalama hızı ile adım sonundaki hız yarım adımlık ivme kadar ayrılır: 0,1 g × 0,01 s ≈ 0,98 cm/s. Çıktıdaki D terimi de aynı nedenle vardır.",
            en: "The third column is the step's input. The record is averaged over every 0.02 s, so the velocity over a step and at its end differ by half a step of acceleration: 0.1 g × 0.01 s ≈ 0.98 cm/s. The output's D is there for the same reason.",
          }),
        }),
        state.trained
          ? null
          : h("p", {
              class: "sub",
              text: T({
                tr: "Eğitim öncesi ağırlıklarla nöronlar binanın durumunu taşımaz: aynı yöntem iyi bir matris bulamaz.",
                en: "With the weights before training the neurons do not carry the building's state: the same method finds no good matrix.",
              }),
            }),
        state.building === "yielding"
          ? h("p", {
              class: "sub",
              text:
                eu > 0.5
                  ? T({
                      tr: `Akan binanın durumu doğrusal değildir (kalıcı ötelenme): iki doğrusal nöron onu taşıyamaz. Matrisle okunan yer değiştirmenin NRMSE'si ${nf(eu, 2)}, hep sıfır demekten iyi değil.`,
                      en: `The yielding building's state is not linear (permanent drift): two linear neurons cannot carry it. The displacement read through the matrix has an NRMSE of ${nf(eu, 2)}, no better than always saying zero.`,
                    })
                  : T({
                      tr: "Akan binanın durumu doğrusal değildir (kalıcı ötelenme); iki doğrusal nöron onu ancak yaklaşık taşır.",
                      en: "The yielding building's state is not linear (permanent drift); two linear neurons carry it only roughly.",
                    }),
            })
          : null,
      ),
      h(
        "div",
        { class: "ri-state-plots" },
        h("div", { class: "rq-plot-title", text: T({ tr: "Yer değiştirme u", en: "Displacement u" }) }),
        uPlot.wrap,
        h("div", { class: "rq-plot-title", text: T({ tr: "Hız u̇", en: "Velocity u̇" }) }),
        vPlot.wrap,
        legend([
          { style: "truth", text: T({ tr: "gerçek (Newmark)", en: "true (Newmark)" }) },
          { style: "lstm", text: T({ tr: "ağın nöronlarından okunan", en: "read from the network's neurons" }) },
        ]),
      ),
    ),
  );
}

// =====================================================================
// The weights
// =====================================================================
function weightsCard(): void {
  const host = document.getElementById("ri-weights-body")!;
  const m = current!.model;
  const blocks = paramBlocks(m.kind, m.H);
  const groups = m.kind === "linear" ? [""] : m.kind === "rnn" ? [""] : GATE_NAMES[m.kind];
  const heat = (values: Float64Array, rows: number, cols: number, label: string) => {
    const scale = maxAbs(values);
    const canvas = h("canvas", { class: "ri-weight", role: "img", "aria-label": label }) as HTMLCanvasElement;
    // a column (H × 1) is drawn lying down, like the strips above; the values keep their order
    const flat = cols === 1 && rows > 1;
    const w = flat ? rows : cols;
    const hh = flat ? 1 : rows;
    paint(
      canvas,
      values.map((v) => v / scale),
      w,
      hh,
      "div",
      true,
    );
    canvas.style.aspectRatio = `${w} / ${hh}`;
    canvas.style.width = `${Math.max(12, w * (m.H === 2 ? 40 : flat || hh === 1 ? 9 : 7))}px`;
    return canvas;
  };
  const figure = (name: string, values: Float64Array, rows: number, cols: number) =>
    h(
      "figure",
      { class: "ri-weight-fig" },
      heat(values, rows, cols, `${name}: ${rows} × ${cols}`),
      h("figcaption", { text: `${name} · ${rows}×${cols}` }),
    );
  const groupRows = groups.map((gate) => {
    const own = blocks.filter((b) => b.gate === gate && b.part !== "wout" && b.part !== "bout" && b.part !== "d");
    const title = gate
      ? `${gate}: ${T(GATE_TEXT[gate].name)}`
      : m.kind === "linear"
        ? T({ tr: "Hücre: W ve U", en: "The cell: W and U" })
        : T({ tr: "Hücre", en: "The cell" });
    return h(
      "div",
      { class: "ri-weight-row" },
      h("h3", { text: title }),
      h("div", { class: "ri-weight-figs" }, ...own.map((b) => figure(b.name, blockValues(m, b), b.rows, b.cols))),
    );
  });
  const outBlocks = blocks.filter((b) => b.part === "wout" || b.part === "bout" || b.part === "d");
  groupRows.push(
    h(
      "div",
      { class: "ri-weight-row" },
      h("h3", { text: T({ tr: "Çıktı katmanı", en: "The output layer" }) }),
      h("div", { class: "ri-weight-figs" }, ...outBlocks.map((b) => figure(b.name, blockValues(m, b), b.rows, b.cols))),
    ),
  );
  const table = h(
    "table",
    { class: "yo-table" },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        h("th", { scope: "col", text: T({ tr: "Blok", en: "Block" }) }),
        h("th", { scope: "col", text: T({ tr: "Boyut", en: "Shape" }) }),
        h("th", { scope: "col", text: T({ tr: "Parametre", en: "Parameters" }) }),
      ),
    ),
    h(
      "tbody",
      {},
      ...blocks.map((b) =>
        h(
          "tr",
          {},
          h("th", { scope: "row", text: b.name }),
          h("td", { text: `${b.rows} × ${b.cols}` }),
          h("td", { text: nf(b.rows * b.cols, 0) }),
        ),
      ),
      h(
        "tr",
        { class: "ri-total" },
        h("th", { scope: "row", text: T({ tr: "Toplam", en: "Total" }) }),
        h("td", { text: "" }),
        h("td", { text: nf(paramCount(m.kind, m.H), 0) }),
      ),
    ),
  );
  const notes: HTMLElement[] = [];
  if (m.kind === "lstm") {
    const bif = blocks.find((b) => b.name === "b_if")!;
    const bhf = blocks.find((b) => b.name === "b_hf")!;
    const fi = blockValues(m, bif);
    const fh = blockValues(m, bhf);
    let s = 0;
    for (let k = 0; k < m.H; k++) s += fi[k] + fh[k];
    notes.push(
      h("p", {
        class: "sub",
        text: T({
          tr: `Unutma kapısının biası (b_if + b_hf) eğitime 1'den başladı; ${state.trained ? "eğitimden sonra" : "şu an"} ortalaması ${nf(s / m.H, 2)}. Büyük bir bias σ'yı 1'e iter: bellek kendiliğinden korunur.`,
          en: `The forget gate's bias (b_if + b_hf) started training at 1; ${state.trained ? "after training" : "now"} its mean is ${nf(s / m.H, 2)}. A large bias pushes σ towards 1: the memory is kept by default.`,
        }),
      }),
    );
  }
  if (m.kind === "linear") {
    const W = m.p.whh;
    notes.push(
      h("p", {
        class: "sub",
        text: T({
          tr: `W = [${nf(W[0], 4)}  ${nf(W[1], 4)}; ${nf(W[2], 4)}  ${nf(W[3], 4)}]. Özdeğerleri binanın periyodunu ve sönümünü verir (Teori 4).`,
          en: `W = [${nf(W[0], 4)}  ${nf(W[1], 4)}; ${nf(W[2], 4)}  ${nf(W[3], 4)}]. Its eigenvalues give the building's period and damping (Theory 4).`,
        }),
      }),
    );
  }
  host.replaceChildren(
    h("div", { class: "ri-weights-grid" }, h("div", {}, ...groupRows), h("div", {}, h("div", { class: "yo-table-wrap" }, table), ...notes)),
  );
}

// =====================================================================
// Saturation
// =====================================================================
function saturationCard(): void {
  const host = document.getElementById("ri-sat-body")!;
  const c = current!;
  if (c.model.kind === "linear") {
    host.replaceChildren(
      h("p", {
        class: "sub",
        text: T({
          tr: "Aktivasyonsuz RNN’de tanh ve σ kullanılmadığı için hiçbir giriş doymaz. Girdi iki katına çıktığında bu ağın tahmini de iki katına çıkar. Aynı orantı doğrusal bina için geçerlidir. Ağırlıkların binayı ne kadar iyi temsil ettiğini ise tahmin hatası gösterir.",
          en: "The linear RNN uses neither tanh nor σ, so no input saturates. Doubling the input doubles this model’s prediction. The same scaling holds for a linear building. The prediction error shows how well the weights represent the building.",
        }),
      }),
    );
    return;
  }
  const s = saturation(c.sig);
  const histogram = (values: Float64Array, limit: number, title: string) => {
    const canvas = h("canvas", { class: "ri-hist", role: "img", "aria-label": title }) as HTMLCanvasElement;
    const draw = () => drawHistogram(canvas, values, limit);
    // drawn when it has a size, and again whenever the size changes (a hidden tab, a narrower window)
    watchSize(canvas, draw);
    onThemeChange(canvas, draw);
    return h("figure", { class: "ri-hist-fig" }, canvas, h("figcaption", { text: title }));
  };
  const share = (v: number) => fmtPct(v * 100, 1) as string;
  const figs: HTMLElement[] = [];
  if (s.tanh.length)
    figs.push(
      histogram(
        s.tanh,
        FLAT.tanh,
        T({
          tr: `tanh girişleri; |a| > ${FLAT.tanh} olanların payı: ${share(s.tanhFlat)}`,
          en: `tanh inputs; the share beyond |a| > ${FLAT.tanh}: ${share(s.tanhFlat)}`,
        }),
      ),
    );
  if (s.sigma.length)
    figs.push(
      histogram(
        s.sigma,
        FLAT.sigma,
        T({
          tr: `σ girişleri; |a| > ${FLAT.sigma} olanların payı: ${share(s.sigmaFlat)}`,
          en: `σ inputs; the share beyond |a| > ${FLAT.sigma}: ${share(s.sigmaFlat)}`,
        }),
      ),
    );
  // the same earthquake at 0.8 g: does the share grow? (on the yielding building it does; on the linear one hardly)
  const at08 =
    c.motion.pga < 0.8
      ? saturation(
          signalsOf(
            c.model,
            c.x.map((v) => (v * 0.8) / c.motion.pga),
          ),
        ).tanhFlat
      : null;
  const grows = at08 !== null && at08 > s.tanhFlat + 0.005;
  host.replaceChildren(
    h("div", { class: "ri-hists" }, ...figs),
    h("p", {
      class: "sub",
      id: "ri-sat-note",
      text:
        (at08 === null
          ? T({ tr: `Bu deprem ${nf(c.motion.pga, 2)} g. `, en: `This earthquake is ${nf(c.motion.pga, 2)} g. ` })
          : T({
              tr: `Bu deprem ${nf(c.motion.pga, 2)} g. Aynı deprem 0,8 g'ye büyütülse tanh girişlerinde |a| > ${FLAT.tanh} olanların payı ${share(s.tanhFlat)} yerine ${share(at08)} olurdu${grows ? ": büyük girişler tanh'ın düz bölgesine yığılır." : "."} `,
              en: `This earthquake is ${nf(c.motion.pga, 2)} g. Scaled up to 0.8 g, the share of tanh inputs beyond |a| > ${FLAT.tanh} would be ${share(at08)} instead of ${share(s.tanhFlat)}${grows ? ": large inputs pile up in tanh's flat zone." : "."} `,
            })) +
        T({
          tr: "Akan binanın LSTM'inde bu pay büyüyebilir. Doğrusal binanın tanh RNN'inde 50 test ve 50 güçlü kayıtta eşik aşımları %0 iken tahmin hatası artıyor. Tanh, eşik altında da doğrusal davranmaz (tanh 1 = 0,76). Bu pay şiddetli doymayı ölçer. Tahmin hatasının nedenini incelemek için ayrıca kontrollü deney gerekir.",
          en: "This share can grow in the yielding building's LSTM. On the linear building's tanh RNN, 50 test and 50 stronger records had 0% of inputs above the threshold, while prediction error grew. Tanh is nonlinear below the threshold too (tanh 1 = 0.76). This share measures strong saturation. Determining the cause of prediction error needs a separate controlled experiment.",
        }),
    }),
  );
}

/** A histogram of activation inputs, the flat zones beyond ±limit shaded. */
function drawHistogram(canvas: HTMLCanvasElement, values: Float64Array, limit: number): void {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 320;
  const height = canvas.clientHeight || 150;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const span = limit * 2.5;
  const bins = 60;
  const counts = new Array<number>(bins).fill(0);
  for (const v of values) {
    const k = Math.floor(((Math.max(-span, Math.min(span, v)) + span) / (2 * span)) * bins);
    counts[Math.min(bins - 1, k)]++;
  }
  const top = Math.max(...counts) || 1;
  const pad = { l: 6, r: 6, t: 6, b: 18 };
  const X = (a: number) => pad.l + ((a + span) / (2 * span)) * (width - pad.l - pad.r);
  ctx.fillStyle = cssVar("--surface-2") || "#eee";
  ctx.fillRect(pad.l, pad.t, X(-limit) - pad.l, height - pad.t - pad.b);
  ctx.fillRect(X(limit), pad.t, width - pad.r - X(limit), height - pad.t - pad.b);
  ctx.fillStyle = cssVar("--series-1") || "#36c";
  const bw = (width - pad.l - pad.r) / bins;
  counts.forEach((n, k) => {
    const hgt = (n / top) * (height - pad.t - pad.b);
    ctx.fillRect(pad.l + k * bw + 0.5, height - pad.b - hgt, Math.max(1, bw - 1), hgt);
  });
  ctx.fillStyle = cssVar("--text-2") || "#555";
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const a of [-2 * limit, -limit, 0, limit, 2 * limit]) ctx.fillText(nf(a, 0), X(a), height - 4);
}

// =====================================================================
// Start
// =====================================================================
async function begin(): Promise<void> {
  if (started) return;
  started = true;
  try {
    loaded = await loadModels();
  } catch (e) {
    started = false;
    root().replaceChildren(h("p", { class: "banner", role: "alert", text: (e as Error).message }));
    return;
  }
  render();
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "inside") void begin();
  else stop();
});
document.addEventListener("lang-change", () => {
  if (loaded) render();
});

/**
 * Opens the tab on what the Theory diagram showed: its model, building and weights, test record 17, and the step
 * whose new hidden state was clicked (called just before the link moves to this tab).
 */
export function showInside(o: {
  kind: Kind;
  building: BuildingKey;
  trained: boolean;
  t: number;
  record?: Pick<typeof state, "split" | "index" | "seed" | "pga" | "damage">;
}): void {
  stop();
  Object.assign(state, {
    split: "test",
    index: MAIN_RECORD,
    damage: 0,
    ...o.record,
    kind: o.kind,
    building: o.building,
    trained: o.trained,
    t: Math.max(0, o.t),
  });
  if (loaded) render();
}
