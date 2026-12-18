/**
 * Chapter 5, Theory: the network unrolled in time (the counterpart of the CNN chapter's architecture diagram).
 * Five steps of the chosen cell on test record 17, with the trained weights or the ones before training: the
 * ground acceleration enters each step from below, the prediction leaves upwards, and the hidden state (the
 * LSTM's cell state too) flows from step to step as a column of coloured squares, one per neuron. Inside a gated
 * cell, bars show how open its gates are on average. The cells link to the Theory sections that explain them,
 * the dashed arrow to backpropagation through time, the states to the Inside tab.
 */
import { h, lutColor, svg } from "../../shared/core.js";
import { KINDS, X_SCALE, type Kind, type Model } from "../../engines/rnn/cells.ts";
import { DT, sample } from "../../engines/rnn/quake.ts";
import { GATE_NAMES, signalsOf, untrained, type Signals } from "../../engines/rnn/signals.ts";
import { arrow, frame, label, line, type Group } from "./cellviews.ts";
import { nrmse } from "../../engines/rnn/metrics.ts";
import { showInside } from "./inside.ts";
import { MAIN_RECORD } from "./lessons.ts";
import {
  BUILDINGS,
  MODEL_NAMES,
  T,
  focusKey,
  loadModels,
  nf,
  onThemeChange,
  restoreFocus,
  slider,
  type BuildingKey,
  type Loaded,
} from "./page.ts";

const state = {
  kind: "rnn" as Kind,
  building: "elastic" as BuildingKey,
  trained: true,
  /** the middle step of the five; null: the moment of the largest displacement */
  t: null as number | null,
};

let loaded: Loaded | null = null;
const untrainedModels = new Map<string, Model>();

function modelNow(): Model {
  const m = loaded!.models[state.building][state.kind];
  if (state.trained) return m;
  const key = `${state.kind}${m.H}`;
  if (!untrainedModels.has(key)) untrainedModels.set(key, untrained(state.kind, m.H));
  return untrainedModels.get(key)!;
}

function seg<V extends string | number>(options: [V, string][], value: V, labelText: string, pick: (v: V) => void): HTMLElement {
  return h(
    "div",
    { class: "seg", role: "group", "aria-label": labelText },
    ...options.map(([v, text]) => {
      const b = h("button", { type: "button", "aria-pressed": String(v === value), text });
      b.addEventListener("click", () => pick(v));
      return b;
    }),
  );
}

/** The card: controls, the drawing, a caption. Built at once; the drawing comes when the models are loaded. */
export function schematicCard(): HTMLElement {
  const card = h("div", { class: "card ri-schematic", id: "r-schematic" });
  // one theme listener per card; it redraws whatever the card shows now
  let drawNow = () => {};
  onThemeChange(card, () => drawNow());
  const fill = () => {
    if (!loaded) return;
    const focus = focusKey(card);
    const rec = sample("test", MAIN_RECORD, BUILDINGS[state.building]);
    const m = modelNow();
    const sig = signalsOf(m, rec.x);
    if (state.t === null) {
      let best = 2;
      for (let i = 2; i < rec.y.length - 2; i++) if (Math.abs(rec.y[i]) > Math.abs(rec.y[best])) best = i;
      state.t = best;
    }
    const time = slider(T({ tr: "Ortadaki adımın anı", en: "The moment of the middle step" }), {
      min: 2,
      max: sig.steps - 3,
      step: 1,
      value: state.t,
      format: (v) => `${nf(v * DT, 2)} s`,
      onInput: (v) => {
        state.t = v;
        draw();
      },
    });
    const controls = h(
      "div",
      { class: "ri-sch-controls" },
      seg(
        KINDS.map((k) => [k, T(MODEL_NAMES[k])] as [Kind, string]),
        state.kind,
        T({ tr: "Hücre", en: "Cell" }),
        (v) => {
          state.kind = v;
          fill();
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
          fill();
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
          fill();
        },
      ),
      time,
    );
    const host = h("div", {
      class: "schematic-scroll",
      tabindex: "0",
      role: "group",
      "aria-label": T({ tr: "Zamanda açılmış ağ", en: "The network unrolled in time" }),
    });
    const caption = h("figcaption");
    const err = nrmse(sig.y, rec.y);
    const draw = () => {
      host.replaceChildren(unrolled(m, sig, rec.y, state.t!));
      caption.textContent = T({
        tr: `Test kaydı ${MAIN_RECORD}, ${nf((state.t! - 2) * DT, 2)}–${nf((state.t! + 2) * DT, 2)} s. Alttaki sayılar zemin ivmesi (ağ onu 0,1 g'ye bölerek görür); her kutu aynı hücre, aynı ağırlıklarla; kutular arasındaki sütunlar gizli durumun ${m.H} nöronu (kırmızı artı, mavi eksi)${m.kind === "lstm" ? ", soldaki sütun hücre durumu c" : ""}. ${!state.trained ? `Eğitim öncesi ağırlıklarla aynı yapı tahmin edemez (bu kayıtta NRMSE ${nf(err, 2)}): yapı tek başına yetmez, ağırlıklar öğrenilir.` : err < 0.3 ? `Tahmin gerçeğe yakın (bu kayıtta NRMSE ${nf(err, 3)}).` : `Bu model bu binayı tahmin edemiyor (bu kayıtta NRMSE ${nf(err, 2)})${m.kind === "linear" ? ": aktivasyonsuz bir ağ akmayı gösteremez" : ""}.`} Kutulara tıklayınca ilgili kısım açılır; içini adım adım İç yapı sekmesi gösterir.`,
        en: `Test record ${MAIN_RECORD}, ${nf((state.t! - 2) * DT, 2)}–${nf((state.t! + 2) * DT, 2)} s. The numbers below are the ground acceleration (the network sees it divided by 0.1 g); every box is the same cell with the same weights; the columns between them are the hidden state's ${m.H} neurons (red positive, blue negative)${m.kind === "lstm" ? ", the left column the cell state c" : ""}. ${!state.trained ? `With the weights before training the same structure cannot predict (NRMSE ${nf(err, 2)} on this record): the structure alone is not enough, the weights are learned.` : err < 0.3 ? `The prediction is close to the truth (NRMSE ${nf(err, 3)} on this record).` : `This model cannot predict this building (NRMSE ${nf(err, 2)} on this record)${m.kind === "linear" ? ": a network without activation cannot show yielding" : ""}.`} Click a box to open its section; the Inside tab shows it step by step.`,
      });
    };
    card.replaceChildren(
      h("h2", { text: T({ tr: "Zamanda açılmış ağ", en: "The network unrolled in time" }) }),
      h("p", {
        class: "sub try-cue",
        text: T({
          tr: "Bölüm haritası: önce hızlıca göz atın; 2. ve 7. kısımları okuduktan sonra buraya dönüp hücre türlerini (RNN / GRU / LSTM) ve 'Eğitim öncesi' anahtarını karşılaştırabilirsiniz.",
          en: "Chapter map: skim it now, then come back after sections 2 and 7 to switch between cells (RNN / GRU / LSTM) and toggle 'Before training'.",
        }),
      }),
      controls,
      h("figure", { class: "schematic" }, host, caption),
    );
    draw();
    drawNow = draw;
    restoreFocus(card, focus);
  };
  card.append(h("p", { class: "placeholder", text: T({ tr: "Modeller yükleniyor…", en: "Loading the models…" }) }));
  loadModels()
    .then((l) => {
      loaded = l;
      fill();
    })
    .catch((e: Error) => card.replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })));
  return card;
}

/** A state vector as a column of squares: two columns of half the neurons each (one for two neurons). */
function column(g: Group, words: Group, cx: number, cy: number, values: ArrayLike<number>, scale: number, title: string): void {
  const H = values.length;
  const cols = H > 2 ? 2 : 1;
  const rows = Math.ceil(H / cols);
  const s = H > 16 ? 6 : H > 2 ? 9 : 14;
  const x0 = cx - (cols * s) / 2;
  const y0 = cy - (rows * s) / 2;
  for (let k = 0; k < H; k++) {
    const v = Math.max(-1, Math.min(1, values[k] / scale));
    g.append(
      svg("rect", {
        x: x0 + (k % cols) * s,
        y: y0 + Math.floor(k / cols) * s,
        width: s,
        height: s,
        fill: lutColor("div", (v + 1) * 127.5),
        class: "ri-sq",
      }),
    );
  }
  g.append(svg("rect", { x: x0 - 0.5, y: y0 - 0.5, width: cols * s + 1, height: rows * s + 1, class: "ri-sq-frame" }));
  label(words, cx, y0 - 6, title, "ri-lbl", "middle");
}

const maxAbs = (v: ArrayLike<number>): number => {
  let m = 1e-12;
  for (let i = 0; i < v.length; i++) m = Math.max(m, Math.abs(v[i]));
  return m;
};

function unrolled(m: Model, sig: Signals, truth: ArrayLike<number>, t: number): SVGSVGElement {
  const H = m.H;
  const steps = [t - 2, t - 1, t, t + 1, t + 2];
  const name = T(MODEL_NAMES[m.kind]);
  const { root, g } = frame(
    1120,
    320,
    T({
      tr: `${name}, zamanda açılmış: beş adım, her birinde aynı hücre; gizli durum adımdan adıma geçer`,
      en: `${name} unrolled in time: five steps, the same cell in each; the hidden state passes from step to step`,
    }),
    "ri-sch-svg",
  );
  // it holds links, so it is a group, not a picture (as the CNN chapter's diagram)
  root.setAttribute("role", "group");
  const hScale = m.kind === "linear" ? maxAbs(sig.h) : 1;
  const cScale = m.kind === "lstm" ? maxAbs(sig.c) : 1;
  const at = (v: Float64Array, row: number) => v.subarray(row * H, row * H + H);
  const X = (k: number) => 170 + k * 195;
  label(
    g,
    560,
    22,
    T({
      tr: "Her adımda aynı hücre ve aynı ağırlıklar (W, U, b): ağırlıklar zamanda paylaşılır",
      en: "The same cell and the same weights (W, U, b) at every step: the weights are shared in time",
    }),
    "ri-lbl",
    "middle",
  );
  // the words and the gates' bars: drawn over the links, and clicks pass through them to the links
  const words = svg("g", { class: "ri-sch-words" }) as Group;
  // the states between the cells: before step k is row steps[k] of h (and c)
  const stateAt = (cx: number, row: number, first: boolean) => {
    const link = svg("a", {
      href: "#",
      "data-go": "inside:ri-cell",
      class: "ri-sch-link",
      "aria-label": T({
        tr: `${nf(row * DT, 2)} s anındaki gizli durum: İç yapı sekmesinde adım adım`,
        en: `The hidden state at ${nf(row * DT, 2)} s: step by step on the Inside tab`,
      }),
    }) as unknown as Group;
    if (m.kind === "lstm") {
      column(link, words, cx - 11, 150, at(sig.c, row), cScale, "c");
      column(link, words, cx + 11, 150, at(sig.h, row), hScale, "h");
    } else column(link, words, cx, 150, at(sig.h, row), hScale, "h");
    if (first) label(words, cx, 238, T({ tr: "önceki adımdan", en: "from the step before" }), "ri-lbl", "middle");
    // the Inside tab opens on this model and on the step that made this state
    link.addEventListener("click", () => showInside({ kind: state.kind, building: state.building, trained: state.trained, t: row - 1 }));
    g.append(link);
  };
  stateAt(X(0) - 100, steps[0], true);
  steps.forEach((step, k) => {
    const cx = X(k);
    const now = step === t;
    // into the cell from the state on its left, out to the state on its right
    arrow(g, [
      [cx - 100 + (m.kind === "lstm" ? 24 : 14), 150],
      [cx - 66, 150],
    ]);
    arrow(g, [
      [cx + 66, 150],
      [cx + 95 - (m.kind === "lstm" ? 24 : 14), 150],
    ]);
    // the cell
    const cell = svg("a", {
      href: "#",
      "data-go": m.kind === "gru" || m.kind === "lstm" ? "theory:r-lstm" : "theory:r-cell",
      class: "ri-sch-link",
    }) as unknown as Group;
    cell.setAttribute(
      "aria-label",
      T({
        tr: `${name} hücresi, ${nf(step * DT, 2)} s: ${m.kind === "gru" || m.kind === "lstm" ? "Teori 7" : "Teori 2"}`,
        en: `${name} cell, ${nf(step * DT, 2)} s: ${m.kind === "gru" || m.kind === "lstm" ? "Theory 7" : "Theory 2"}`,
      }),
    );
    cell.append(svg("rect", { x: cx - 65, y: 106, width: 130, height: 88, rx: 9, class: now ? "ri-box ri-sch-now" : "ri-box" }));
    label(words, cx, 124, name, "ri-box-title", "middle");
    gatesInside(words, m, sig, step, cx);
    g.append(cell);
    // the state the cell makes comes after it, also for the keyboard
    stateAt(cx + 100, step + 1, false);
    // the input from below, the output upwards
    arrow(g, [
      [cx, 246],
      [cx, 197],
    ]);
    label(g, cx, 262, `${nf(sig.x[step] * X_SCALE, 3)} g`, "ri-val", "middle");
    label(g, cx, 278, `${now ? "t" : `t${step - t > 0 ? "+" : "−"}${Math.abs(step - t)}`} · ${nf(step * DT, 2)} s`, "ri-lbl", "middle");
    arrow(g, [
      [cx, 104],
      [cx, 74],
    ]);
    label(g, cx, 52, `ŷ = ${nf(sig.y[step], 2)} cm`, "ri-val", "middle");
    label(g, cx, 66, T({ tr: `gerçek ${nf(truth[step], 2)}`, en: `true ${nf(truth[step], 2)}` }), "ri-lbl", "middle");
  });
  // training: the error flows back through the same steps
  const back = svg("a", { href: "#", "data-go": "theory:r-bptt", class: "ri-sch-link" }) as unknown as Group;
  line(
    back,
    [
      [1080, 300],
      [60, 300],
    ],
    "ri-wire ri-back",
  );
  arrow(
    back,
    [
      [90, 300],
      [56, 300],
    ],
    "ri-wire ri-back",
  );
  label(
    back,
    560,
    294,
    T({
      tr: "Eğitimde: kayıp → zamanda geri yayılım (aynı adımlardan geriye) → Adam bütün ağırlıkları günceller",
      en: "In training: the loss → backpropagation through time (back through the same steps) → Adam updates every weight",
    }),
    "ri-sch-back",
    "middle",
  );
  g.append(back, words);
  return root;
}

/** Inside a cell box: the gates' mean opening as bars (gated cells), or the cell's formula. */
function gatesInside(g: Group, m: Model, sig: Signals, step: number, cx: number): void {
  const names = GATE_NAMES[m.kind];
  if (!names.length) {
    label(g, cx, 158, m.kind === "linear" ? "h = W h + U x" : "h = tanh(W h + U x + b)", "ri-lbl", "middle");
    return;
  }
  const H = m.H;
  const bars = names.filter((n) => n !== "n" && n !== "g");
  const w = 16;
  const gap = 10;
  const x0 = cx - (bars.length * w + (bars.length - 1) * gap) / 2;
  bars.forEach((name, k) => {
    const v = sig.gates[name].subarray(step * H, step * H + H);
    let mean = 0;
    for (const x of v) mean += x / H;
    const x = x0 + k * (w + gap);
    g.append(svg("rect", { x, y: 136, width: w, height: 36, rx: 2, class: "ri-gate" }));
    g.append(svg("rect", { x: x + 1, y: 137 + 34 * (1 - mean), width: w - 2, height: 34 * mean, rx: 2, class: "ri-bar-fill" }));
    label(g, x + w / 2, 186, name, "ri-lbl", "middle");
  });
}
