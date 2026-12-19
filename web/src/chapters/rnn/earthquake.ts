/**
 * Chapter 5, Earthquake tab: the chapter's building (T = 0.6 s, 5 % damping), elastic or yielding, under a
 * record of the test set; its true roof displacement (Newmark) next to the four trained networks; the building
 * swaying as the record plays; the hidden state of one network; and a damage alarm from the prediction error.
 * Everything is computed here, in the browser: the records with engines/rnn/quake.ts, the networks with
 * engines/rnn/cells.ts and the weights of data/rnn-models.js.
 */
import { fmtPct, h, paint } from "../../shared/core.js";
import { forward, KINDS, predict, X_SCALE, type Kind, type Model } from "../../engines/rnn/cells.ts";
import { nrmse, percentile, residual } from "../../engines/rnn/metrics.ts";
import { DT, FREE_SEEDS, PGA, freeSample, sample, type Building } from "../../engines/rnn/quake.ts";
import { runSliced } from "../../engines/rnn/train.ts";
import { showInside } from "./inside.ts";
import { sameInputMoments } from "./lessons.ts";
import {
  BUILDINGS,
  MODEL_NAMES,
  SeriesPlot,
  STYLE,
  T,
  legend,
  loadModels,
  focusKey,
  nf,
  onThemeChange,
  restoreFocus,
  slider,
  type BuildingKey,
  type Loaded,
} from "./page.ts";

/** A record of the test set, of the strong set, or a random one that is in no set. */
type Show = "test" | "strong" | "random";

/** A seed no set uses, so the networks have never seen its earthquake. */
const newSeed = (): number => FREE_SEEDS + Math.floor(Math.random() * 900_000);

const state = {
  building: "elastic" as BuildingKey,
  split: "test" as Show,
  index: 17,
  seed: newSeed(),
  pga: 0.3,
  damage: 0,
  show: { linear: true, rnn: true, gru: true, lstm: true } as Record<Kind, boolean>,
  memory: "gru" as Kind,
  speed: 1,
  fixedScale: false,
};

let loaded: Loaded | null = null;
let started = false;
/** The record shown, the building's response to it and every model's prediction. */
interface Shown {
  x: Float64Array;
  y: Float64Array;
  pga: number;
  fg: number;
  t1: number;
  t2: number;
  preds: Record<Kind, Float64Array>;
}
let current: Shown | null = null;
let ground: SeriesPlot;
let roof: SeriesPlot;
let frame = 0;
let visibleStep = 0;

const root = () => document.getElementById("rq-root")!;

/** The building with the chosen damage. */
const buildingNow = (): Building => ({ ...BUILDINGS[state.building], damage: state.damage });

// The alarm threshold of a model: the 99th percentile of its errors on the 50 healthy validation records
const thresholds = new Map<string, Promise<number>>();

export function* thresholdSteps(m: Model, b: Building): Generator<void, number> {
  const errors: number[] = [];
  for (let i = 0; i < 50; i++) {
    const s = sample("val", i, b);
    errors.push(nrmse(predict(m, s.x), s.y));
    yield;
  }
  return percentile(errors, 99);
}

function thresholdOf(kind: Kind): Promise<number> {
  const key = `${state.building}/${kind}`;
  let p = thresholds.get(key);
  if (!p) {
    p = runSliced(thresholdSteps(loaded!.models[state.building][kind], BUILDINGS[state.building])) as Promise<number>;
    thresholds.set(key, p);
  }
  return p;
}

function compute(): void {
  const b = buildingNow();
  const s = state.split === "random" ? freeSample(state.seed, state.pga, b) : sample(state.split, state.index, b);
  const preds = {} as Record<Kind, Float64Array>;
  for (const k of KINDS) preds[k] = predict(loaded!.models[state.building][k], s.x);
  current = { x: s.x, y: s.y, pga: s.motion.pga, fg: s.motion.fg, t1: s.motion.t1, t2: s.motion.t2, preds };
}

// =====================================================================
// The swaying building
// =====================================================================
class BuildingView {
  readonly canvas = h("canvas", { class: "rq-building", role: "img" }) as HTMLCanvasElement;
  private truth = 0;
  private model = 0;
  private kind: Kind = "gru";
  private scale = 1;

  constructor() {
    onThemeChange(this, () => this.draw());
  }

  set(truth: number, model: number, kind: Kind, scale: number): void {
    this.truth = truth;
    this.model = model;
    this.kind = kind;
    this.scale = scale;
    this.draw();
  }

  draw(): void {
    const c = this.canvas;
    const w = c.clientWidth || 220;
    const hgt = c.clientHeight || 200;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(w * dpr);
    c.height = Math.round(hgt * dpr);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hgt);
    const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888";
    const base = hgt - 28;
    const top = 40;
    const half = w * 0.22;
    const cx = w / 2;
    ctx.strokeStyle = css("--axis");
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, base + 0.5);
    ctx.lineTo(w - 10, base + 0.5);
    ctx.stroke();
    const limit = Math.max(0, cx - half - 10);
    let clipped = false;
    const frame = (u: number, color: string, dash: number[], width: number) => {
      const dx = Math.max(-limit, Math.min(limit, u * this.scale));
      clipped ||= dx !== u * this.scale;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      // columns bend into a smooth S between the fixed base and the moving roof
      for (const x0 of [cx - half, cx + half]) {
        ctx.moveTo(x0, base);
        ctx.bezierCurveTo(x0, base - (base - top) * 0.5, x0 + dx, top + (base - top) * 0.5, x0 + dx, top);
      }
      ctx.moveTo(cx - half + dx - 8, top);
      ctx.lineTo(cx + half + dx + 8, top);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const st = STYLE[this.kind];
    frame(this.model, css(st.color), st.dash ?? [5, 3], 2);
    frame(this.truth, css("--text"), [], 3);
    ctx.fillStyle = css("--muted");
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      clipped ? T({ tr: "Sınır aşıldı • çizim kırpıldı", en: "Outside frame • drawing clipped" }) : `${nf(this.scale, 2)} px/cm`,
      cx,
      hgt - 8,
      w - 6,
    );
  }
}

let view: BuildingView;
let buildingScale = 1;
const FIXED_SCALE = 2; // CSS pixels per cm

// =====================================================================
// Rendering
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
  const record = slider(T({ tr: "Kayıt", en: "Record" }), {
    min: 0,
    max: 49,
    step: 1,
    value: state.index,
    format: (v) => String(v),
    onInput: (v) => {
      state.index = v;
      update();
    },
  });
  // a random earthquake: a new seed at every press; the PGA scales the same earthquake
  const fresh = h("button", {
    type: "button",
    class: "btn small primary",
    id: "rq-new",
    text: T({ tr: "Yeni deprem", en: "New earthquake" }),
  });
  fresh.addEventListener("click", () => {
    state.seed = newSeed();
    update();
  });
  const [lo, hi] = PGA.train;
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
  const pick =
    state.split === "random"
      ? [
          h("div", { class: "rq-buttons" }, fresh),
          pga,
          h("p", {
            class: "sub",
            text: T({
              tr: `Ağlar ${nf(lo, 2)}–${nf(hi, 2)} g'lik depremlerle eğitildi. PGA'yı değiştirmek aynı depremi büyütür ya da küçültür.`,
              en: `The networks were trained on earthquakes of ${nf(lo, 2)}–${nf(hi, 2)} g. Changing the PGA makes the same earthquake stronger or weaker.`,
            }),
          }),
        ]
      : [record];
  const damage = slider(T({ tr: "Rijitlik kaybı (hasar)", en: "Lost stiffness (damage)" }), {
    min: 0,
    max: 0.3,
    step: 0.01,
    value: state.damage,
    format: (v) => (v ? (fmtPct(v * 100, 0) as string) : T({ tr: "yok", en: "none" })),
    onInput: (v) => {
      state.damage = v;
      update();
    },
  });
  const checks = KINDS.map((k) => {
    const input = h("input", { type: "checkbox", checked: state.show[k] }) as HTMLInputElement;
    input.addEventListener("change", () => {
      state.show[k] = input.checked;
      update();
    });
    return h("label", { class: "yo-check" }, input, h("span", { text: T(MODEL_NAMES[k]) }));
  });
  return h(
    "div",
    { class: "card rq-controls" },
    h("h2", { text: T({ tr: "Bina ve deprem", en: "Building and earthquake" }) }),
    seg(
      [
        ["elastic", T({ tr: "Doğrusal bina", en: "Linear building" })],
        ["yielding", T({ tr: "Akan bina", en: "Yielding building" })],
      ],
      state.building,
      T({ tr: "Bina", en: "Building" }),
      (v) => {
        state.building = v;
        render();
      },
    ),
    seg(
      [
        ["test", T({ tr: "Test (0,05–0,4 g)", en: "Test (0.05–0.4 g)" })],
        ["strong", T({ tr: "Güçlü (0,6–0,8 g)", en: "Strong (0.6–0.8 g)" })],
        ["random", T({ tr: "Rastgele", en: "Random" })],
      ],
      state.split,
      T({ tr: "Deprem", en: "Earthquake" }),
      (v) => {
        state.split = v;
        render();
      },
    ),
    ...pick,
    h("p", { class: "sub", id: "rq-record" }),
    damage,
    h("fieldset", { class: "rq-models" }, h("legend", { text: T({ tr: "Gösterilen modeller", en: "Models shown" }) }), ...checks),
  );
}

function render(): void {
  cancelAnimationFrame(frame);
  frame = 0;
  if (!loaded) return;
  // a control that rebuilds the tab keeps the keyboard focus
  const focus = focusKey(root());
  ground = new SeriesPlot({ label: T({ tr: "Zemin ivmesi", en: "Ground acceleration" }), unit: "g", height: 110 });
  roof = new SeriesPlot({ label: T({ tr: "Tepe yer değiştirmesi", en: "Roof displacement" }), unit: "cm", height: 230 });
  view = new BuildingView();
  const fixed = h("input", { type: "checkbox", id: "rq-fixed-scale" }) as HTMLInputElement;
  fixed.checked = state.fixedScale;
  fixed.addEventListener("change", () => {
    state.fixedScale = fixed.checked;
    update();
  });
  const play = h("button", { type: "button", class: "btn small primary", id: "rq-play", text: T({ tr: "Oynat", en: "Play" }) });
  play.addEventListener("click", () => (frame ? stop() : start()));
  const speed = seg(
    [
      [1, "×1"],
      [4, "×4"],
    ],
    state.speed,
    T({ tr: "Oynatma hızı", en: "Playback speed" }),
    (v) => {
      state.speed = v;
      for (const b of document.querySelectorAll("#rq-speed button")) b.setAttribute("aria-pressed", String(b.textContent === `×${v}`));
    },
  );
  speed.id = "rq-speed";
  const memoryPick = seg(
    KINDS.map((k) => [k, T(MODEL_NAMES[k])] as [Kind, string]),
    state.memory,
    T({ tr: "Belleği gösterilen model", en: "Model whose memory is shown" }),
    (v) => {
      state.memory = v;
      for (const b of document.querySelectorAll("#rq-memory-pick button"))
        b.setAttribute("aria-pressed", String(b.textContent === T(MODEL_NAMES[v])));
      update();
    },
  );
  memoryPick.id = "rq-memory-pick";
  const inside = h("a", {
    href: "#ic-yapi/ri-cell",
    "data-go": "inside:ri-cell",
    class: "btn small",
    text: T({ tr: "Bu anı İç yapı’da incele", en: "Inspect this moment in Inside" }),
  });
  inside.addEventListener("click", () => {
    stop();
    const { building, memory, split, index, seed, pga, damage } = state;
    showInside({ kind: memory, building, trained: true, t: visibleStep, record: { split, index, seed, pga, damage } });
  });
  root().replaceChildren(
    h("p", {
      class: "sub try-cue",
      text: T({
        tr: "3 adımlık tur: (1) Aşağıda A ve B anlarına tıklayıp aynı ivmede çatının nasıl ters yöne gittiğini görün; (2) 'Akan (elasto-plastik) bina'ya geçip aktivasyonsuz RNN'in kalıcı ötelenmeyi nasıl kaçırdığını, GRU'nun nasıl yakaladığını karşılaştırın; (3) Tekrar 'Doğrusal bina'ya dönüp 'Rijitlik kaybı (hasar)' kaydırıcısını %2'ye çekerek alarmın nasıl tetiklendiğini izleyin.",
        en: "3-step tour: (1) click moments A and B below to see the roof lean opposite ways under nearly identical shaking; (2) switch to 'Yielding building' to watch the linear RNN miss permanent drift while GRU tracks it; (3) switch back to 'Linear building' and raise 'Stiffness loss (damage)' to 2% to watch the alarm fire.",
      }),
    }),
    h(
      "div",
      { class: "rq-tab" },
      h(
        "div",
        { class: "rq-main" },
        h(
          "div",
          { class: "card rq-view" },
          h(
            "div",
            { class: "card-head" },
            h(
              "div",
              {},
              h("h2", { text: T({ tr: "Bir deprem, bir bina, dört ağ", en: "One earthquake, one building, four networks" }) }),
              h("p", { class: "sub", id: "rq-description" }),
            ),
            h("div", { class: "rq-play" }, play, speed),
          ),
          h("div", {
            class: "rq-plot-title",
            text: T({ tr: "Zemin ivmesi (ağın girdisi)", en: "Ground acceleration (the networks' input)" }),
          }),
          ground.wrap,
          h("div", {
            class: "rq-plot-title",
            text: T({ tr: "Tepe yer değiştirmesi: simülasyon ve tahminler", en: "Roof displacement: simulation and predictions" }),
          }),
          roof.wrap,
          h("div", { id: "rq-legend" }),
          h("div", { id: "rq-compare", class: "rq-alert" }),
          h("div", { class: "rq-alert", id: "rq-alert", role: "status" }),
        ),
        h(
          "div",
          { class: "rq-side" },
          controls(),
          h(
            "div",
            { class: "card rq-building-card" },
            h("h2", { text: T({ tr: "Bina", en: "The building" }) }),
            view.canvas,
            h("p", { class: "sub", id: "rq-moment" }),
            h("label", {}, fixed, T({ tr: " Karşılaştırma için ölçeği sabitle", en: " Fix scale for comparisons" })),
            h("p", { class: "sub", id: "rq-building-note" }),
          ),
        ),
      ),
      h(
        "div",
        { class: "card rq-memory" },
        h(
          "div",
          { class: "card-head" },
          h(
            "div",
            {},
            h("h2", { text: T({ tr: "Ağın belleği: gizli durum", en: "The network's memory: its hidden state" }) }),
            h("p", {
              class: "sub",
              text: T({
                tr: "Her satır bir gizli nöronu, her sütun bir zaman adımını (0,02 s) gösterir. Kırmızı değerler pozitif, mavi değerler negatiftir. Ağ, geçmiş ivmelerden öğrendiği bilgiyi bu sayılarda taşır. Tek bir nöronun hızı ya da konumu temsil etmesi gerekmez.",
                en: "Each row is a hidden neuron and each column a time step (0.02 s). Red values are positive, blue values negative. These numbers carry information from past accelerations. No single neuron has to represent velocity or position.",
              }),
            }),
          ),
          memoryPick,
        ),
        h("canvas", { class: "rq-heat", id: "rq-heat", role: "img" }),
        h("div", { class: "rq-buttons" }, inside),
      ),
      h("div", { class: "card rq-results", id: "rq-results" }),
      h(
        "div",
        { class: "card" },
        h("h2", { text: T({ tr: "Alarm neden çalar?", en: "What triggers the alarm?" }) }),
        h("a", {
          href: "#teori/r-read",
          "data-go": "theory:r-read",
          text: T({
            tr: "Alarm deneyinde ölçüm gürültüsünü artırın. Hasarsız binadaki yanlış alarmlar bize ne anlatıyor?",
            en: "Increase measurement noise in the alarm experiment. What do false alarms on an undamaged building tell us?",
          }),
        }),
      ),
    ),
  );
  update();
  restoreFocus(root(), focus);
}

/** Playback, the two comparison buttons and the link to Inside all use the same time step. */
function showMoment(i: number): void {
  const c = current!;
  visibleStep = i;
  ground.setCursor(i);
  roof.setCursor(i);
  view.set(c.y[i], c.preds[state.memory][i], state.memory, buildingScale);
  const note = T({
    tr: `${nf(i * DT)} s · Simülasyon ${nf(c.y[i])} cm · ${T(MODEL_NAMES[state.memory])} ${nf(c.preds[state.memory][i])} cm`,
    en: `${nf(i * DT)} s · Simulation ${nf(c.y[i])} cm · ${T(MODEL_NAMES[state.memory])} ${nf(c.preds[state.memory][i])} cm`,
  });
  view.canvas.setAttribute("aria-label", note);
  document.getElementById("rq-moment")!.textContent = note;
}

function compareMoments(c: Shown): void {
  const pair = sameInputMoments(c.x, c.y);
  const marks = (pair ?? []).map((at, j) => ({ at, label: j ? "B" : "A" }));
  ground.setMarks(marks);
  roof.setMarks(marks);
  const host = document.getElementById("rq-compare")!;
  host.replaceChildren();
  if (!pair) return;
  const [a, b] = pair;
  const gap = nf(Math.abs(c.y[a] - c.y[b]));
  host.append(
    h("strong", { text: T({ tr: "İvmeler birbirine yakın. Peki ya çatı?", en: "Similar accelerations. What about the roof?" }) }),
    h(
      "div",
      { class: "rq-buttons" },
      ...marks.map(({ at, label }) => {
        const button = h("button", {
          type: "button",
          class: "btn small",
          text: `${label} · ${nf(at * DT)} s · ${nf(c.x[at], 3)} g → ${nf(c.y[at])} cm`,
        });
        button.addEventListener("click", () => {
          stop();
          showMoment(at);
        });
        return button;
      }),
    ),
    h("p", {
      text: T({
        tr: `A ve B’yi sırayla seçin. Simülasyonda çatının zemine göre konumu ${gap} cm değişiyor. Önceki konum ve hız da hareketi etkiler. RNN geçmiş bilgiyi hangi yolla bir sonraki adıma taşır?`,
        en: `Select A and B in turn. The simulated roof positions relative to the ground differ by ${gap} cm. Earlier position and velocity also affect motion. How does the RNN carry information to the next step?`,
      }),
    }),
  );
}

/** Recomputes the record and the predictions and redraws everything that depends on them. */
function update(): void {
  if (!loaded) return;
  compute();
  const c = current!;
  const L = loaded;
  const set = L.set.buildings[state.building];
  const b = set.building;
  const period = nf(b.T / Math.sqrt(1 - state.damage), 3);
  document.getElementById("rq-description")!.textContent = T({
    tr: `Tek katlı binanın başlangıç periyodu ${period} s, sönüm oranı %${nf(b.zeta * 100, 0)}. ${state.building === "yielding" ? `Kuvvet bina ağırlığının %${nf(b.cy * 100, 0)}’sine ulaştığında akma başlar. Yükleme sürerken rijitlik başlangıç değerinin %${nf(b.alpha * 100, 0)}’una iner.` : "Bina elastik kalır."} Ağlar yapay bir depremin zemin ivmesini okuyup çatının zemine göre yer değiştirmesini tahmin eder.`,
    en: `This one-storey building has an initial period of ${period} s and a damping ratio of ${nf(b.zeta * 100, 0)}%. ${state.building === "yielding" ? `It yields at a force of ${nf(b.cy * 100, 0)}% of its weight. Under continued loading the stiffness falls to ${nf(b.alpha * 100, 0)}% of its initial value.` : "It stays elastic."} The networks read synthetic ground acceleration and predict roof displacement relative to the ground.`,
  });
  const drawn = {
    tr: `PGA ${nf(c.pga, 2)} g, zemin frekansı ${nf(c.fg, 1)} Hz, güçlü kısım ${nf(c.t1, 1)}–${nf(c.t2, 1)} s.`,
    en: `PGA ${nf(c.pga, 2)} g, soil frequency ${nf(c.fg, 1)} Hz, strong part ${nf(c.t1, 1)}–${nf(c.t2, 1)} s.`,
  };
  // the Python call that makes the same earthquake (with a decimal point in either language)
  const call = `ground_motion(${state.seed}, ${state.pga.toFixed(2)}, ${state.pga.toFixed(2)})`;
  document.getElementById("rq-record")!.textContent =
    state.split === "random"
      ? T({
          tr: `Rastgele deprem (tohum ${state.seed}): ${drawn.tr} Hiçbir kümede yok: ağlar onu ilk kez görüyor. RNN_Earthquake.py'de aynı deprem: ${call}.`,
          en: `Random earthquake (seed ${state.seed}): ${drawn.en} It is in no set: the networks see it for the first time. The same earthquake in RNN_Earthquake.py: ${call}.`,
        })
      : T({ tr: `Kayıt ${state.index}: ${drawn.tr}`, en: `Record ${state.index}: ${drawn.en}` });
  ground.set([{ values: c.x, style: "ground" }]);
  const shown = KINDS.filter((k) => state.show[k]);
  const lines = [
    ...shown.map((k) => ({ values: c.preds[k], style: k })),
    { values: c.y, style: state.damage ? ("damaged" as const) : ("truth" as const) },
  ];
  roof.set(lines);
  roof.setLabel(
    T({ tr: "Tepe yer değiştirmesi; en büyük değerler: ", en: "Roof displacement; largest values: " }) +
      [[T({ tr: "simülasyon", en: "simulation" }), c.y] as const, ...shown.map((k) => [T(MODEL_NAMES[k]), c.preds[k]] as const)]
        .map(([name, v]) => `${name} ${nf(Math.max(...Array.from(v, Math.abs)), 2)} cm`)
        .join(", "),
  );
  const legendHost = document.getElementById("rq-legend")!;
  legendHost.replaceChildren(
    legend([
      {
        style: state.damage ? "damaged" : "truth",
        text: state.damage
          ? T({ tr: "simülasyon (hasarlı bina)", en: "simulation (damaged building)" })
          : T({ tr: "simülasyon (Newmark çözümü)", en: "simulation (Newmark solution)" }),
      },
      ...shown.map((k) => ({ style: k, text: T(MODEL_NAMES[k]) })),
    ]),
  );
  // the building at the largest displacement, the selected model next to it
  const peakAt = c.y.reduce((best, v, i) => (Math.abs(v) > Math.abs(c.y[best]) ? i : best), 0);
  const peak = Math.abs(c.y[peakAt]);
  buildingScale = state.fixedScale ? FIXED_SCALE : 45 / (peak || 1);
  compareMoments(c);
  showMoment(frame ? visibleStep : peakAt);
  document.getElementById("rq-building-note")!.textContent = T({
    tr: `Kalın çizgi Newmark simülasyonu, kesikli çizgi ${T(MODEL_NAMES[state.memory])} tahmini. ${state.fixedScale ? "Sabit" : "Otomatik"} ölçek ${nf(buildingScale, 2)} px/cm. Simülasyonda yer değiştirmenin mutlak değeri ${nf(peakAt * DT, 2)} s anında en büyük değerine ulaştı (${nf(peak, 3)} cm).`,
    en: `The thick line is the Newmark simulation and the dashed line is the ${T(MODEL_NAMES[state.memory])} prediction. ${state.fixedScale ? "Fixed" : "Automatic"} scale of ${nf(buildingScale, 2)} px/cm. The largest absolute simulated displacement was ${nf(peak, 3)} cm at ${nf(peakAt * DT, 2)} s.`,
  });
  // the memory of the selected model
  const m = L.models[state.building][state.memory];
  const tr = forward(
    m,
    Float64Array.from(c.x, (v) => v / X_SCALE),
  );
  const H = m.H;
  const steps = tr.steps;
  let maxAbs = 1e-12;
  for (let i = H; i < tr.h.length; i++) maxAbs = Math.max(maxAbs, Math.abs(tr.h[i]));
  const norm = m.kind === "linear" ? maxAbs : 1;
  const values = new Float64Array(H * steps);
  for (let t = 0; t < steps; t++) for (let k = 0; k < H; k++) values[k * steps + t] = tr.h[(t + 1) * H + k] / norm;
  const heat = document.getElementById("rq-heat") as HTMLCanvasElement;
  paint(heat, values, steps, H, "div", true);
  heat.style.height = `${Math.max(48, Math.min(160, H * 6))}px`;
  heat.setAttribute(
    "aria-label",
    T({
      tr: `${T(MODEL_NAMES[state.memory])} gizli durumu: ${H} nöron, ${steps} adım`,
      en: `${T(MODEL_NAMES[state.memory])} hidden state: ${H} neurons, ${steps} steps`,
    }),
  );
  results(set);
  void alarm();
}

function results(set: Loaded["set"]["buildings"][BuildingKey]): void {
  const c = current!;
  const yielding = state.building === "yielding";
  const head = [
    T({ tr: "Model", en: "Model" }),
    T({ tr: "Parametre", en: "Parameters" }),
    T({ tr: "Bu kayıtta NRMSE", en: "NRMSE on this record" }),
    T({ tr: "Tepe (cm)", en: "Peak (cm)" }),
    ...(yielding ? [T({ tr: "Kalıcı ötelenme (cm)", en: "Permanent drift (cm)" })] : []),
    T({ tr: "50 test kaydında NRMSE", en: "NRMSE, 50 test records" }),
    T({ tr: "Güçlü depremlerde NRMSE", en: "NRMSE, strong records" }),
  ];
  const peakOf = (v: ArrayLike<number>) => Math.max(...Array.from(v, Math.abs));
  const rows = [
    [
      T({ tr: "Simülasyon (Newmark)", en: "Simulation (Newmark)" }),
      "",
      "",
      nf(peakOf(c.y), 2),
      ...(yielding ? [nf(residual(c.y), 2)] : []),
      "",
      "",
    ],
    ...KINDS.map((k) => {
      const p = c.preds[k];
      const tm = set.models[k];
      return [
        T(MODEL_NAMES[k]),
        nf(tm.params, 0),
        nf(nrmse(p, c.y), 3),
        nf(peakOf(p), 2),
        ...(yielding ? [nf(residual(p), 2)] : []),
        nf(tm.test.nrmse, 3),
        nf(tm.strong.nrmse, 3),
      ];
    }),
  ];
  const host = document.getElementById("rq-results")!;
  host.replaceChildren(
    h("h2", { text: T({ tr: "Sayılarla", en: "In numbers" }) }),
    h(
      "div",
      { class: "yo-table-wrap" },
      h(
        "table",
        { class: "yo-table" },
        h("thead", {}, h("tr", {}, ...head.map((t) => h("th", { scope: "col", text: t })))),
        h(
          "tbody",
          {},
          ...rows.map(([first, ...rest]) => h("tr", {}, h("th", { scope: "row", text: first }), ...rest.map((v) => h("td", { text: v })))),
        ),
      ),
    ),
    h("p", {
      class: "sub",
      text: T({
        tr: "NRMSE için hata kareleri toplamını simülasyondaki yer değiştirmelerin kareleri toplamına bölüp karekök alın. 0 tam uyumdur. 1, her anda sıfır tahmin etmekle aynı hata düzeyidir. Daha küçük değer daha iyidir.",
        en: "For NRMSE, divide the sum of squared errors by the sum of squared simulated displacements and take the square root. Zero is a perfect fit. One means the same error as predicting zero at every step. Lower is better.",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: `“Bu kayıtta” sütunu seçtiğiniz binaya ve rijitlik kaybına göre hesaplanır. Son iki sütun hasarsız bina için 50’şer kaydın sabit ortalamalarıdır. Test kayıtları eğitim aralığında (0,05–0,4 g), güçlü kayıtlar bu aralığın üzerindedir (0,6–0,8 g).${yielding ? " Kalıcı ötelenmeyi son saniyedeki yer değiştirmelerin ortalamasıyla kestiriyoruz." : ""}`,
        en: `“On this record” uses your current building and stiffness loss. The final two columns are fixed averages over 50 records each for the undamaged building. Test records lie within the training range (0.05–0.4 g), strong records above it (0.6–0.8 g).${yielding ? " We estimate permanent drift by averaging displacement over the final second." : ""}`,
      }),
    }),
  );
}

let alarmRun = 0;

/** The damage alarm (elastic building) and the notes on strong records. */
async function alarm(): Promise<void> {
  const host = document.getElementById("rq-alert");
  if (!host || !current) return;
  const notes: HTMLElement[] = [];
  const most = PGA.train[1];
  if (state.split === "random" && state.pga > most)
    notes.push(
      h("p", {
        text: T({
          tr: `Bu depremin en büyük yer ivmesi ${nf(state.pga, 2)} g. Ağlar eğitimde en çok ${nf(most, 1)} g gördü. Bu aralığın dışında tahmin yapmaya dışkestirim denir. Aynı kaydın PGA değerini artırın. Hangi modelin bu kayıttaki NRMSE değeri değişiyor?`,
          en: `Peak ground acceleration is ${nf(state.pga, 2)} g. The networks saw up to ${nf(most, 1)} g in training. Predicting outside that range is extrapolation. Increase the PGA of this same record. Which model’s NRMSE changes on this record?`,
        }),
      }),
    );
  if (state.split === "strong")
    notes.push(
      h("p", {
        text: T({
          tr: "Bu depremler eğitimdekilerden güçlü (0,6–0,8 g, eğitimde en çok 0,4 g). Bu bir dışkestirim. Test ve Güçlü sütunlarında her modelin NRMSE'sini karşılaştırın. Doyma payını İç yapı sekmesinde ayrıca inceleyin.",
          en: "These earthquakes are stronger than the training records (0.6–0.8 g, at most 0.4 g in training). This is extrapolation. Compare each model's NRMSE in the Test and Strong columns. Inspect saturation separately on the Inside tab.",
        }),
      }),
    );
  const run = ++alarmRun;
  if (state.damage > 0) {
    const T2 = BUILDINGS[state.building].T / Math.sqrt(1 - state.damage);
    notes.push(
      h("p", {
        text: T({
          tr: `Modeller sağlam binayla eğitildi. Bina rijitliğinin %${nf(state.damage * 100, 0)}'ini yitirdi: periyodu ${nf(BUILDINGS[state.building].T, 2)} s'den ${nf(T2, 3)} s'ye uzadı.`,
          en: `The models were trained on the undamaged building. The building lost ${nf(state.damage * 100, 0)}% of its stiffness: its period grew from ${nf(BUILDINGS[state.building].T, 2)} s to ${nf(T2, 3)} s.`,
        }),
      }),
    );
  }
  if (state.building === "elastic") {
    const kind: Kind = "linear";
    const err = nrmse(current.preds[kind], current.y);
    const line = h("p", {
      class: "rq-alarm-line",
      text: T({ tr: "Hasar alarmı: eşik hesaplanıyor…", en: "Damage alarm: computing the threshold…" }),
    });
    notes.push(line);
    host.replaceChildren(...notes);
    const thr = await thresholdOf(kind);
    if (run !== alarmRun) return;
    const on = err > thr;
    line.classList.toggle("on", on);
    line.textContent = T({
      tr: `Hasar alarmı (${T(MODEL_NAMES[kind])}). Newmark simülasyonuna göre gürültüsüz NRMSE ${nf(err, 6)}, sağlam doğrulama eşiği ${nf(thr, 6)} (50 kaydın %99'luk dilimi). Hata eşiği ${on ? "aştı → ALARM" : "aşmadı → alarm yok"}. Saha ölçümünde karşılaştırma için tepe yer değiştirmesi de gerekir.`,
      en: `Damage alarm (${T(MODEL_NAMES[kind])}). Noise-free NRMSE against the Newmark simulation is ${nf(err, 6)}, with a threshold of ${nf(thr, 6)} (the 99th percentile on 50 undamaged validation records). The error ${on ? "passed the threshold → ALARM" : "stayed at or below the threshold → no alarm"}. A field comparison would also need a roof displacement signal.`,
    });
    return;
  }
  host.replaceChildren(...notes);
}

// =====================================================================
// Playing the record
// =====================================================================
function start(): void {
  if (!current) return;
  const button = document.getElementById("rq-play")!;
  button.textContent = T({ tr: "Durdur", en: "Stop" });
  // Every frame reads the record shown now, so a new record, damage or model plays on from the same moment; the
  // position grows by the time since the last frame, so a new speed applies from then on.
  let pos = 0;
  let last = -1;
  const step = (now: number) => {
    const c = current;
    if (!c) return stop();
    pos += last < 0 ? 0 : ((now - last) / 1000 / DT) * state.speed;
    last = now;
    const i = Math.min(c.y.length - 1, Math.floor(pos));
    showMoment(i);
    if (i >= c.y.length - 1) {
      stop();
      return;
    }
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function stop(): void {
  cancelAnimationFrame(frame);
  frame = 0;
  const button = document.getElementById("rq-play");
  if (button) button.textContent = T({ tr: "Oynat", en: "Play" });
}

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
  if ((e as CustomEvent).detail === "quake") void begin();
  else stop();
});
document.addEventListener("lang-change", () => {
  if (loaded) render();
});
