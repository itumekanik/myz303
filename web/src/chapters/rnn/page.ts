/**
 * Chapter 5, recurrent networks: what its tabs share. The tabs; the eight trained models of
 * data/rnn-models.js (written by tools/export_rnn_assets.py from the runs of RNN_Earthquake.py); the two
 * buildings; model names and colours; and SeriesPlot, a time series on a canvas with a moving cursor.
 */
import { TABS } from "../../shared/page.ts";
import { L } from "../../shared/i18n.js";
import { createPlotReader, cssVar, fmtNum, h, linearTicks, niceStep, watchSize } from "../../shared/core.js";
import type { Text } from "../../shared/chapters.ts";
import { loadData } from "../../engines/data.ts";
import { focusKey, onThemeChange, restoreFocus } from "../../shared/ui.ts";

export { focusKey, onThemeChange, restoreFocus };
import { modelFrom, type Kind, type Model } from "../../engines/rnn/cells.ts";
import type { Complex } from "../../engines/rnn/metrics.ts";
import { DT, ELASTIC, YIELDING, type Building } from "../../engines/rnn/quake.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  quake: { tab: "#tab-quake", panel: "#panel-quake", hash: "#deprem" },
  inside: { tab: "#tab-inside", panel: "#panel-inside", hash: "#ic-yapi" },
  train: { tab: "#tab-train", panel: "#panel-train", hash: "#egitim" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

export const T = (text: Text): string => L(text) as string;
export const nf = (v: number, d = 2): string => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;

export type BuildingKey = "elastic" | "yielding";
export const BUILDINGS: Record<BuildingKey, Building> = { elastic: ELASTIC, yielding: YIELDING };
export const BUILDING_NAMES: Record<BuildingKey, Text> = {
  elastic: { tr: "doğrusal (elastik) bina", en: "linear (elastic) building" },
  yielding: { tr: "akan (elasto-plastik) bina", en: "yielding building" },
};

export const MODEL_NAMES: Record<Kind, Text> = {
  linear: { tr: "Aktivasyonsuz RNN", en: "Linear RNN" },
  rnn: { tr: "tanh RNN", en: "tanh RNN" },
  gru: { tr: "GRU", en: "GRU" },
  lstm: { tr: "LSTM", en: "LSTM" },
};

/** Line colours (CSS variables) and dashes: the truth is the page's text colour, the models differ in both. */
export const STYLE: Record<Kind | "truth" | "ground" | "damaged", { color: string; dash?: number[]; width?: number }> = {
  truth: { color: "--text", width: 2.2 },
  ground: { color: "--text-2", width: 1 },
  damaged: { color: "--critical", width: 2 },
  linear: { color: "--muted", dash: [6, 4], width: 1.8 },
  rnn: { color: "--series-2", dash: [2, 3], width: 1.8 },
  gru: { color: "--series-3", width: 1.8 },
  lstm: { color: "--series-1", dash: [9, 3, 2, 3], width: 1.8 },
};

// =====================================================================
// The trained models (data/rnn-models.js)
// =====================================================================
export interface TrainedModel {
  H: number;
  epochs: number;
  seconds: number;
  /** PyTorch's state_dict, every tensor flattened */
  state: Record<string, number[]>;
  /** [epoch, training loss, validation NRMSE] */
  history: [number, number, number][];
  /** on the 50 test records (0.05–0.4 g) and on 50 stronger ones (0.6–0.8 g) */
  test: { nrmse: number; peak: number; residual: number };
  strong: { nrmse: number; peak: number; residual: number };
  params: number;
}

export interface ModelSet {
  source: string;
  buildings: Record<BuildingKey, { building: Building; models: Record<Kind, TrainedModel> }>;
  /** the MLP that sees only a window of the last n samples (Theory, section 1) */
  window: Record<string, { seconds: number; params: number; nrmse: number; record17: number[] }>;
}

export interface Loaded {
  set: ModelSet;
  models: Record<BuildingKey, Record<Kind, Model>>;
}

let loading: Promise<Loaded> | null = null;

/** The eight trained models, ready to run (the file is about 0.3 MB; loaded once). */
export function loadModels(): Promise<Loaded> {
  loading ??= loadData<ModelSet>("rnn-models").then((set) => {
    const models = {} as Record<BuildingKey, Record<Kind, Model>>;
    for (const key of ["elastic", "yielding"] as BuildingKey[]) {
      const b = set.buildings[key];
      // the file stores the yield strength Infinity as null (JSON has no Infinity)
      b.building.cy ??= Infinity;
      models[key] = {} as Record<Kind, Model>;
      for (const kind of ["linear", "rnn", "gru", "lstm"] as Kind[])
        models[key][kind] = modelFrom(kind, b.models[kind].H, b.models[kind].state);
    }
    return { set, models };
  });
  loading.catch(() => (loading = null)); // a file that failed to load is tried again next time
  return loading;
}

// =====================================================================
// SeriesPlot: time series on a canvas
// =====================================================================
export interface Line {
  values: ArrayLike<number>;
  style: keyof typeof STYLE;
  /** Override the colour's default model name when comparing two inputs to the same model. */
  label?: string;
  /** draw only up to this sample (a line that is still being drawn) */
  upTo?: number;
}

export interface PlotOptions {
  /** what the picture shows, for screen readers */
  label: string;
  /** unit of the values, shown on the axis ("cm", "g") */
  unit: string;
  /** CSS height in pixels */
  height?: number;
  /** x step per sample (default: the network's 0.02 s) */
  dt?: number;
  /** x value of the first sample (default 0) and the unit of the x ticks (default "s") */
  x0?: number;
  xUnit?: string;
  /** the y range: symmetric around 0 by default */
  range?: [number, number];
}

const colorOf = (name: string): string => cssVar(name) || "#888";

/** A plot's left and right margins (px): the time axis of a heat map drawn under it has to start and end there. */
export const PLOT_MARGIN = { l: 46, r: 10 };

/** Several time series on one canvas, with a vertical cursor; redrawn when its size or the theme changes. */
export class SeriesPlot {
  readonly canvas: HTMLCanvasElement;
  readonly wrap: HTMLElement;
  private lines: Line[] = [];
  private cursor: number | null = null;
  private marks: { at: number; label: string }[] = [];
  private readonly o: PlotOptions;
  private readonly reader = createPlotReader();

  constructor(o: PlotOptions) {
    this.o = o;
    this.canvas = h("canvas", { class: "rq-plot", role: "img", "aria-label": o.label }) as HTMLCanvasElement;
    this.canvas.style.height = `${o.height ?? 180}px`;
    this.wrap = h("div", { class: "rq-plot-wrap" }, this.canvas, this.reader.element);
    watchSize(this.canvas, () => this.draw());
    onThemeChange(this, () => this.draw());
  }

  set(lines: Line[], range?: [number, number]): void {
    this.lines = lines;
    if (range) this.o.range = range;
    this.updateReader();
    this.draw();
  }

  setCursor(i: number | null): void {
    this.cursor = i;
    this.draw();
  }

  /** Dashed vertical lines at sample indexes, with a short label on top. */
  setMarks(marks: { at: number; label: string }[]): void {
    this.marks = marks;
    this.draw();
  }

  setLabel(label: string): void {
    this.canvas.setAttribute("aria-label", label);
    this.o.label = label;
    this.updateReader();
  }

  private updateReader(): void {
    const shown = this.lines.map((line) => Math.min(line.values.length, line.upTo ?? line.values.length));
    const names: Record<Line["style"], Text> = {
      ...MODEL_NAMES,
      ground: { tr: "Zemin ivmesi", en: "Ground acceleration" },
      truth: { tr: "Referans", en: "Reference" },
      damaged: { tr: "Hasarlı bina", en: "Damaged building" },
    };
    this.reader.update(this.o.label, [
      {
        label: this.o.label,
        count: Math.max(0, ...shown),
        describe: (i: number) => ({
          title: `${nf((this.o.x0 ?? 0) + i * (this.o.dt ?? DT), 2)} ${this.o.xUnit ?? "s"}`.trim(),
          rows: this.lines.flatMap((line, k) =>
            i < shown[k]
              ? [
                  {
                    label: line.label ?? (this.lines.length === 1 ? this.o.label : T(names[line.style])),
                    value: `${line.values[i] === -Infinity ? "−∞" : nf(line.values[i], 5)} ${this.o.unit}`.trim(),
                  },
                ]
              : [],
          ),
        }),
      },
    ]);
  }

  draw(): void {
    const c = this.canvas;
    const width = c.clientWidth;
    const height = c.clientHeight;
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const m = { ...PLOT_MARGIN, t: 20, b: 22 };
    const iw = width - m.l - m.r;
    const ih = height - m.t - m.b;
    const n = Math.max(1, ...this.lines.map((l) => l.values.length));
    const dt = this.o.dt ?? DT;
    let lo = 0;
    let hi = 0;
    if (this.o.range) [lo, hi] = this.o.range;
    else {
      let peak = 1e-9;
      for (const l of this.lines) for (let i = 0; i < l.values.length; i++) peak = Math.max(peak, Math.abs(l.values[i]));
      lo = -peak * 1.08;
      hi = peak * 1.08;
    }
    const X = (i: number) => m.l + (i / Math.max(1, n - 1)) * iw;
    const Y = (v: number) => m.t + ((hi - v) / (hi - lo)) * ih;
    // grid, axes and tick labels
    ctx.font = "11px system-ui, sans-serif";
    ctx.lineWidth = 1;
    const step = niceStep(hi - lo, Math.max(5, Math.floor(ih / 24)));
    for (const t of linearTicks(lo, hi, step, (v: number) => nf(v, step < 0.1 ? 2 : step < 1 ? 1 : 0))) {
      ctx.strokeStyle = colorOf(t.v === 0 ? "--axis" : "--grid");
      ctx.beginPath();
      ctx.moveTo(m.l, Math.round(Y(t.v)) + 0.5);
      ctx.lineTo(m.l + iw, Math.round(Y(t.v)) + 0.5);
      ctx.stroke();
      ctx.fillStyle = colorOf("--muted");
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(t.label, m.l - 6, Y(t.v));
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(this.o.unit, 4, 2);
    const x0 = this.o.x0 ?? 0;
    const span = Math.max(1e-9, (n - 1) * dt);
    const xUnit = this.o.xUnit ?? "s";
    const tStep = Math.max(dt, niceStep(span, Math.max(2, Math.floor(iw / 70))));
    ctx.textAlign = "center";
    for (const t of linearTicks(x0, x0 + span, tStep, (v: number) => nf(v, tStep < 1 ? 1 : 0) + (xUnit ? ` ${xUnit}` : "")))
      ctx.fillText(t.label, X((t.v - x0) / dt), m.t + ih + 6);
    // the lines: at most two points per pixel column (min and max), so long records stay fast
    ctx.save();
    ctx.beginPath();
    ctx.rect(m.l, m.t, iw, ih);
    ctx.clip();
    for (const line of this.lines) {
      const st = STYLE[line.style];
      const last = Math.min(line.values.length, line.upTo ?? line.values.length);
      if (last === 1 && Number.isFinite(line.values[0])) {
        ctx.fillStyle = colorOf(st.color);
        ctx.beginPath();
        ctx.arc(X(0), Y(line.values[0]), 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (last < 2) continue;
      ctx.strokeStyle = colorOf(st.color);
      ctx.lineWidth = st.width ?? 1.6;
      ctx.setLineDash(st.dash ?? []);
      ctx.lineJoin = "round";
      ctx.beginPath();
      const perPixel = Math.max(1, Math.floor(last / iw / 2));
      let start = true;
      for (let i = 0; i < last; i += perPixel) {
        let a = line.values[i];
        let b = a;
        let ia = i;
        let ib = i;
        for (let k = i + 1; k < Math.min(last, i + perPixel); k++) {
          const v = line.values[k];
          if (v < a) [a, ia] = [v, k];
          if (v > b) [b, ib] = [v, k];
        }
        const [first, second] = ia <= ib ? [a, b] : [b, a];
        if (!Number.isFinite(first) || !Number.isFinite(second)) {
          start = true;
          continue;
        }
        if (start) ctx.moveTo(X(i), Y(first));
        else ctx.lineTo(X(i), Y(first));
        start = false;
        if (perPixel > 1) ctx.lineTo(X(i + perPixel / 2), Y(second));
      }
      ctx.stroke();
    }
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = colorOf("--accent");
    ctx.fillStyle = colorOf("--accent");
    ctx.lineWidth = 1.2;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "600 11px system-ui, sans-serif";
    for (const mk of this.marks) {
      ctx.beginPath();
      ctx.moveTo(X(mk.at), m.t + 12);
      ctx.lineTo(X(mk.at), m.t + ih);
      ctx.stroke();
      ctx.fillText(mk.label, X(mk.at), m.t);
    }
    ctx.setLineDash([]);
    if (this.cursor != null) {
      ctx.strokeStyle = colorOf("--accent");
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(this.cursor), m.t);
      ctx.lineTo(X(this.cursor), m.t + ih);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * The right part of the unit circle with the building's eigenvalue pair (rings) and the path a linear RNN's
 * eigenvalues took over the epochs (one list of eigenvalues per epoch).
 */
export function unitCircle(truth: Complex, path: Complex[][], label: string, size = 240): HTMLCanvasElement {
  const canvas = h("canvas", { class: "rq-eig", role: "img", "aria-label": label }) as HTMLCanvasElement;
  const draw = () => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    // real part 0.55 … 1.05, imaginary part −0.5 … 0.5; wider when the building's eigenvalue lies outside
    // (a short period: T = 0.2 s gives 0.785 ± 0.569i)
    const lo = Math.min(0.55, truth.re - 0.08);
    const R = Math.max(0.5, Math.abs(truth.im) + 0.08);
    const X = (re: number) => 20 + ((re - lo) / (1.05 - lo)) * (size - 30);
    const Y = (im: number) => size / 2 - (im / R) * (size / 2 - 10);
    ctx.strokeStyle = colorOf("--grid");
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X(lo), Y(0));
    ctx.lineTo(X(1.05), Y(0));
    ctx.stroke();
    ctx.strokeStyle = colorOf("--axis");
    ctx.beginPath();
    for (let a = -Math.PI / 2; a <= Math.PI / 2; a += 0.01) if (Math.cos(a) >= lo) ctx.lineTo(X(Math.cos(a)), Y(Math.sin(a)));
    ctx.stroke();
    ctx.fillStyle = colorOf("--muted");
    ctx.font = "10.5px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(T({ tr: "|λ| < 1 · sönüm", en: "|λ| < 1 · decay" }), X(lo + 0.02), Y(0.86 * R));
    ctx.fillText("|λ| = 1", X(Math.min(0.95, lo + 0.25)), Y(0.68 * R));
    ctx.textAlign = "right";
    ctx.fillText(T({ tr: "|λ| > 1 · patlama", en: "|λ| > 1 · explode" }), size - 4, Y(-0.84 * R));
    ctx.textAlign = "left";
    const mark = (l: Complex, color: string, r: number, ring = false) => {
      ctx.beginPath();
      ctx.arc(X(l.re), Y(l.im), r, 0, 2 * Math.PI);
      if (ring) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.fill();
      }
    };
    mark(truth, colorOf("--text"), 7, true);
    mark({ re: truth.re, im: -truth.im }, colorOf("--text"), 7, true);
    ctx.strokeStyle = colorOf("--series-1");
    ctx.lineWidth = 1.5;
    for (const sign of [1, -1]) {
      ctx.beginPath();
      path.forEach((ls, i) => {
        const l = ls.find((v) => v.im * sign > 0) ?? ls[0];
        if (i) ctx.lineTo(X(l.re), Y(l.im));
        else ctx.moveTo(X(l.re), Y(l.im));
      });
      ctx.stroke();
    }
    for (const l of path[path.length - 1] ?? []) mark(l, colorOf("--series-1"), 4.5);
  };
  draw();
  onThemeChange(canvas, draw);
  return canvas;
}

/** A legend: a short line in each series' style, then its name. */
export function legend(items: { style: keyof typeof STYLE; text: string }[]): HTMLElement {
  return h(
    "div",
    { class: "rq-legend" },
    ...items.map((it) => {
      const st = STYLE[it.style];
      const swatch = h("canvas", { class: "rq-swatch", width: 56, height: 12, "aria-hidden": "true" }) as HTMLCanvasElement;
      const paint = () => {
        const ctx = swatch.getContext("2d")!;
        ctx.clearRect(0, 0, 56, 12);
        ctx.strokeStyle = colorOf(st.color);
        ctx.lineWidth = (st.width ?? 1.6) * 1.2;
        ctx.setLineDash(st.dash ?? []);
        ctx.beginPath();
        ctx.moveTo(2, 6);
        ctx.lineTo(54, 6);
        ctx.stroke();
      };
      paint();
      onThemeChange(swatch, paint);
      return h("span", { class: "rq-key" }, swatch, h("span", { text: it.text }));
    }),
  );
}

/** A slider that reads like the other chapters' sliders. */
export function slider(
  label: string,
  o: { min: number; max: number; step: number; value: number; format: (v: number) => string; onInput: (v: number) => void },
): HTMLElement & { set: (v: number) => void; input: HTMLInputElement } {
  const input = h("input", {
    type: "range",
    min: o.min,
    max: o.max,
    step: o.step,
    value: o.value,
    "aria-label": label,
    "aria-valuetext": o.format(o.value),
  }) as HTMLInputElement;
  const out = h("output", { text: o.format(o.value), "aria-live": "off" });
  const read = (v: number) => {
    const text = o.format(v);
    out.textContent = text;
    input.setAttribute("aria-valuetext", text);
  };
  input.addEventListener("input", () => {
    read(Number(input.value));
    o.onInput(Number(input.value));
  });
  const node = h("label", { class: "rq-slider" }, h("span", { text: label }), out, input) as HTMLElement & {
    set: (v: number) => void;
    input: HTMLInputElement;
  };
  node.set = (v: number) => {
    input.value = String(v);
    read(v);
  };
  node.input = input;
  return node;
}
