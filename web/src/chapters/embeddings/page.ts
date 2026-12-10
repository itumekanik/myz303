/**
 * Chapter 6, tokenization and embeddings: what its tabs share. The tabs; the corpus (data/text-corpus.js) and the
 * word vectors Embeddings_Corpus.py trained (data/text-models.js), each loaded once; the colours and shapes of
 * the branches on a map; and the drawings: XYPlot (curves, also on logarithmic axes), ScatterMap (a map of
 * words) and token chips.
 */
import { TABS } from "../../shared/page.ts";
import { I18N, L } from "../../shared/i18n.js";
import { cssVar, fmtNum, h, hideTip, showTip, watchSize } from "../../shared/core.js";
import type { Text } from "../../shared/chapters.ts";
import { onThemeChange } from "../../shared/ui.ts";
import { loadCorpus, loadModels as loadModelsFile, modelOf, type Corpus, type Model, type ModelsFile } from "../../engines/text/corpus.ts";
import { unitRows, wordBranches } from "../../engines/text/space.ts";
import { BRANCHES, branchName } from "../../engines/text/text.ts";
import { BPE, bpeSteps, END, letters, type Merge } from "../../engines/text/bpe.ts";
import { runSliced } from "../../engines/run.ts";
import { countWords } from "../../engines/text/text.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  tokenizer: { tab: "#tab-tokenizer", panel: "#panel-tokenizer", hash: "#tokenizer" },
  space: { tab: "#tab-space", panel: "#panel-space", hash: "#gomme-uzayi" },
  train: { tab: "#tab-train", panel: "#panel-train", hash: "#egitim" },
  inside: { tab: "#tab-inside", panel: "#panel-inside", hash: "#ic-yapi" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

export const T = (text: Text): string => L(text) as string;
export const nf = (v: number, d = 2): string => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
export const int = (v: number): string => fmtNum(v, 0) as string;
export const pct = (v: number, d = 0): string => T({ tr: `%${nf(v * 100, d)}`, en: `${nf(v * 100, d)}%` });
/** A number inside TeX: the Turkish decimal comma needs braces. */
export const tx = (v: number, d = 2): string => nf(v, d).replace(/,/g, "{,}");
export const lang = (): "tr" | "en" => (I18N.lang === "en" ? "en" : "tr");
export const bname = (id: string): string => branchName(id, lang());

// =====================================================================
// The data files, loaded once
// =====================================================================
let corpusPromise: Promise<Corpus> | null = null;

/** The corpus: 210 Turkish documents and 30 English translations, their words split on the page (about 1 MB). */
export function corpus(): Promise<Corpus> {
  corpusPromise ??= loadCorpus();
  corpusPromise.catch(() => (corpusPromise = null)); // a file that failed to load is tried again next time
  return corpusPromise;
}

export type ModelName = "sgns-0" | "sgns-1" | "ppmi";
export const MODEL_ORDER: ModelName[] = ["sgns-0", "sgns-1", "ppmi"];
export const MODEL_NAMES: Record<ModelName, Text> = {
  "sgns-0": { tr: "word2vec (tohum 0)", en: "word2vec (seed 0)" },
  "sgns-1": { tr: "word2vec (tohum 1)", en: "word2vec (seed 1)" },
  ppmi: { tr: "sayım (PPMI + SVD)", en: "counting (PPMI + SVD)" },
};

export interface Vectors extends Model {
  /** every vector scaled to length 1 */
  unit: Float64Array;
}

export interface Spaces {
  file: ModelsFile;
  models: Record<ModelName, Vectors>;
  /** the branch of every word (its index in `names`, −1: shared), and how often it occurs in each branch */
  label: Int32Array;
  names: string[];
  count: Int32Array;
}

let spacesPromise: Promise<Spaces> | null = null;

/** The three trained models (about 1.5 MB) with their unit vectors, and the branch of every word. */
export function spaces(): Promise<Spaces> {
  spacesPromise ??= (async () => {
    const [file, c] = await Promise.all([loadModelsFile(), corpus()]);
    const models = {} as Record<ModelName, Vectors>;
    for (const name of MODEL_ORDER) {
      const m = await modelOf(file, name);
      models[name] = { ...m, unit: unitRows(m.vectors, m.words.length, m.dim) };
    }
    const { label, names, count } = wordBranches(c.docs, file.words);
    return { file, models, label, names, count };
  })();
  spacesPromise.catch(() => (spacesPromise = null));
  return spacesPromise;
}

// =====================================================================
// The two BPEs of the page, learned from the corpus once
// =====================================================================
export const MERGES = 2000;

/** A tokenizer learned on the page, with its token numbers: the base symbols first (sorted), then one per merge. */
export interface Tok {
  bpe: BPE;
  merges: Merge[];
  ids: Map<string, number>;
  base: number;
}

export function tokOf(merges: Merge[], trainingWords: Iterable<string>): Tok {
  const base = new Set<string>();
  for (const w of trainingWords) for (const s of letters(w)) base.add(s);
  const sorted = [...base].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const ids = new Map(sorted.map((s, i) => [s, i]));
  merges.forEach(([a, b], i) => ids.set(a + b, sorted.length + i));
  return { bpe: new BPE(merges), merges, ids, base: sorted.length };
}

export interface Tokenizers {
  /** the Turkish BPE (the 210 documents) and the English one (the 30 translations), 2,000 merges each */
  tr: Tok;
  en: Tok;
  /** the Turkish corpus: every word and its count, the number of words and of letters */
  counts: Map<string, number>;
  words: number;
  letters: number;
}

let bpePromise: Promise<Tokenizers> | null = null;
const bpeListeners = new Set<(merges: number) => void>();

/** The page's two BPEs, learned in slices the first time a tab asks (about a second); `progress` hears the merges. */
export function tokenizers(progress?: (merges: number) => void): Promise<Tokenizers> {
  if (progress) bpeListeners.add(progress);
  bpePromise ??= (async () => {
    const c = await corpus();
    const trWords = countWords(c.docs.map((d) => d.words));
    const enWords = countWords(c.english.map((d) => d.words));
    const tr = await runSliced(
      (function* () {
        const gen = bpeSteps(trWords, MERGES, 50);
        for (;;) {
          const r = gen.next();
          if (r.done) return r.value;
          for (const f of bpeListeners) f(r.value);
          yield;
        }
      })(),
    );
    const en = await runSliced(bpeSteps(enWords, MERGES, 50));
    let lettersTotal = 0;
    let wordsTotal = 0;
    for (const [w, n] of trWords) {
      lettersTotal += [...w].length * n;
      wordsTotal += n;
    }
    bpeListeners.clear();
    return { tr: tokOf(tr!, trWords.keys()), en: tokOf(en!, enWords.keys()), counts: trWords, words: wordsTotal, letters: lettersTotal };
  })();
  bpePromise.catch(() => (bpePromise = null));
  return bpePromise;
}

/** Runs once the data is there; shows an error in `host` if a file cannot be read. */
export function whenLoaded<D>(load: () => Promise<D>, host: HTMLElement, use: (d: D) => void): void {
  load().then(use, (e: Error) => host.replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })));
}

// =====================================================================
// Controls
// =====================================================================
export function seg<V extends string | number>(options: [V, string][], value: V, label: string, pick: (v: V) => void): HTMLElement {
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
  }) as HTMLInputElement;
  const out = h("output", { text: o.format(o.value) });
  input.addEventListener("input", () => {
    out.textContent = o.format(Number(input.value));
    o.onInput(Number(input.value));
  });
  const node = h("label", { class: "rq-slider" }, h("span", { text: label }), out, input) as HTMLElement & {
    set: (v: number) => void;
    input: HTMLInputElement;
  };
  node.set = (v: number) => {
    input.value = String(v);
    out.textContent = o.format(v);
  };
  node.input = input;
  return node;
}

export const button = (text: string, onClick: () => void, cls = "btn"): HTMLButtonElement => {
  const b = h("button", { type: "button", class: cls, text }) as HTMLButtonElement;
  b.addEventListener("click", onClick);
  return b;
};

// =====================================================================
// Branches on a map: at most three at a time, each keeps its colour and shape
// =====================================================================
/** The three series colours pass the colour-blindness checks as a set; a fourth would not (scripts of the dataviz rules). */
export const GROUP_COLORS = ["--series-1", "--series-2", "--series-3"];
export const GROUP_SHAPES = ["circle", "square", "triangle"] as const;
export const MAX_GROUPS = 3;

/**
 * Chips for the fifteen branches; up to `max` can be on at once, each in a slot that keeps its colour (a branch
 * switched on takes the first free slot; switching another one off does not repaint the rest).
 */
export function branchPicker(slots: (string | null)[], onChange: (slots: (string | null)[]) => void, max = MAX_GROUPS): HTMLElement {
  const box = h("div", { class: "eb-branches", role: "group", "aria-label": T({ tr: "Dallar", en: "Branches" }) });
  const draw = () => {
    box.replaceChildren(
      ...BRANCHES.map((b) => {
        const slot = slots.indexOf(b.id);
        const chip = h(
          "button",
          {
            type: "button",
            class: "eb-chip",
            "aria-pressed": String(slot >= 0),
            "data-slot": slot >= 0 ? String(slot) : null,
            "data-branch": b.id,
          },
          slot >= 0 ? swatch(slot) : null,
          h("span", { text: lang() === "en" ? b.en : b.tr }),
        );
        chip.addEventListener("click", () => {
          const at = slots.indexOf(b.id);
          if (at >= 0) {
            if (slots.filter(Boolean).length > 1) slots[at] = null;
          } else {
            let free = slots.indexOf(null);
            if (free < 0 && slots.length < max) free = slots.push(null) - 1;
            if (free < 0) free = 0; // all slots full: the first one makes room
            slots[free] = b.id;
          }
          const focused = box.contains(document.activeElement);
          draw();
          // the chips are new: the keyboard focus goes to the same branch's chip again
          if (focused) (box.querySelector(`[data-branch="${b.id}"]`) as HTMLElement | null)?.focus();
          onChange(slots);
        });
        return chip;
      }),
    );
  };
  draw();
  return box;
}

const SVG = "http://www.w3.org/2000/svg";

function svgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/**
 * A small mark in a slot's colour and shape (for chips and legends), the same shapes as marker() draws on the map.
 * An SVG filled with the colour's CSS variable: it follows the theme by itself, with no listener to keep.
 */
export function swatch(slot: number, size = 12): SVGSVGElement {
  const svg = svgEl("svg", { class: "eb-swatch", width: size, height: size, viewBox: "0 0 12 12", "aria-hidden": "true" }) as SVGSVGElement;
  const fill = `fill: var(${slot < 0 ? "--muted" : GROUP_COLORS[slot]})`;
  const shape = slot < 0 ? null : GROUP_SHAPES[slot];
  const r = 12 * 0.38;
  svg.append(
    shape === "square"
      ? svgEl("rect", { x: 6 - r * 0.9, y: 6 - r * 0.9, width: r * 1.8, height: r * 1.8, style: fill })
      : shape === "triangle"
        ? svgEl("polygon", { points: `6,${6 - r * 1.15} ${6 + r * 1.05},${6 + r * 0.75} ${6 - r * 1.05},${6 + r * 0.75}`, style: fill })
        : svgEl("circle", { cx: 6, cy: 6, r: shape ? r : r * 0.7, style: fill }),
  );
  return svg;
}

export const color = (name: string): string => cssVar(name) || "#888";

/** A point of a map: a circle, a square or a triangle (null: a small grey dot). */
export function marker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  shape: (typeof GROUP_SHAPES)[number] | null,
  fill: string,
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (shape === "square") ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
  else if (shape === "triangle") {
    ctx.moveTo(x, y - r * 1.15);
    ctx.lineTo(x + r * 1.05, y + r * 0.75);
    ctx.lineTo(x - r * 1.05, y + r * 0.75);
    ctx.closePath();
  } else ctx.arc(x, y, shape ? r : r * 0.7, 0, 2 * Math.PI);
  ctx.fill();
}

export function legend(groups: (string | null)[], extra?: string): HTMLElement {
  return h(
    "div",
    { class: "rq-legend" },
    ...groups.flatMap((b, slot) => (b ? [h("span", { class: "rq-key" }, swatch(slot), h("span", { text: bname(b) }))] : [])),
    extra ? h("span", { class: "rq-key" }, swatch(-1), h("span", { text: extra })) : null,
  );
}

/** A legend of lines: a short line in each colour, then its name. */
export function lineLegend(items: { color: string; text: string; dash?: number[] }[]): HTMLElement {
  return h(
    "div",
    { class: "rq-legend" },
    ...items.map((it) => {
      // an SVG stroked with the colour's CSS variable: it follows the theme without a listener
      const svg = svgEl("svg", { class: "rq-swatch", width: 56, height: 12, viewBox: "0 0 56 12", "aria-hidden": "true" });
      svg.append(
        svgEl("line", {
          x1: 2,
          y1: 6,
          x2: 54,
          y2: 6,
          style: `stroke: var(${it.color}); stroke-width: 2.4${it.dash ? `; stroke-dasharray: ${it.dash.join(" ")}` : ""}`,
        }),
      );
      return h("span", { class: "rq-key" }, svg, h("span", { text: it.text }));
    }),
  );
}

// =====================================================================
// XYPlot: curves and points, on linear or logarithmic axes
// =====================================================================
export interface XYSeries {
  x: ArrayLike<number>;
  y: ArrayLike<number>;
  /** a CSS colour variable */
  color: string;
  width?: number;
  dash?: number[];
  /** dots instead of a line */
  dots?: boolean;
  name?: string;
}

export interface XYOptions {
  /** what the picture shows, for screen readers */
  label: string;
  height?: number;
  xLog?: boolean;
  yLog?: boolean;
  xName?: string;
  yName?: string;
  /** fixed ranges (default: the data's) */
  x?: [number, number];
  y?: [number, number];
  /** the tooltip of the point nearest the pointer */
  tip?: (series: XYSeries, i: number) => { title: string; rows?: { value: string; label: string }[] } | null;
}

const LOG_LABEL = (v: number): string =>
  v >= 1e6 ? `${fmtNum(v / 1e6, 0)}M` : v >= 1e3 ? `${fmtNum(v / 1e3, 0)}k` : fmtNum(v, v < 1 ? 1 : 0);

/** Round tick values: powers of ten on a log axis, a nice step on a linear one; and how to write them. */
function ticks(lo: number, hi: number, log: boolean, room: number): { values: number[]; label: (v: number) => string } {
  if (log) {
    const values: number[] = [];
    for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++)
      if (10 ** e >= lo * 0.999 && 10 ** e <= hi * 1.001) values.push(10 ** e);
    return { values, label: LOG_LABEL };
  }
  const raw = (hi - lo) / Math.max(2, room);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
  const values: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) values.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9) + (Math.round(step / p) === 2.5 ? 1 : 0));
  return { values, label: (v) => (decimals ? nf(v, decimals) : fmtNum(v, 0)) };
}

export class XYPlot {
  readonly canvas: HTMLCanvasElement;
  readonly wrap: HTMLElement;
  private series: XYSeries[] = [];
  private readonly o: XYOptions;
  private map: { X: (v: number) => number; Y: (v: number) => number } | null = null;

  constructor(o: XYOptions) {
    this.o = o;
    this.canvas = h("canvas", { class: "eb-plot", role: "img", "aria-label": o.label }) as HTMLCanvasElement;
    this.canvas.style.height = `${o.height ?? 220}px`;
    this.wrap = h("div", { class: "eb-plot-wrap" }, this.canvas);
    watchSize(this.canvas, () => this.draw());
    onThemeChange(this, () => this.draw());
    this.canvas.addEventListener("pointermove", (e) => this.hover(e));
    this.canvas.addEventListener("pointerleave", () => hideTip());
  }

  set(series: XYSeries[], o: Partial<XYOptions> = {}): void {
    this.series = series;
    Object.assign(this.o, o);
    if (o.label) this.canvas.setAttribute("aria-label", o.label);
    this.draw();
  }

  private range(axis: "x" | "y"): [number, number] {
    const fixed = this.o[axis];
    if (fixed) return fixed;
    const log = axis === "x" ? this.o.xLog : this.o.yLog;
    let lo = Infinity;
    let hi = -Infinity;
    for (const s of this.series)
      for (let i = 0; i < s[axis].length; i++) {
        const v = s[axis][i];
        if (log && v <= 0) continue;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    if (!Number.isFinite(lo)) return log ? [1, 10] : [0, 1];
    if (log) return [10 ** Math.floor(Math.log10(lo)), 10 ** Math.ceil(Math.log10(hi))];
    if (hi === lo) return [lo - 1, hi + 1];
    const pad = (hi - lo) * 0.05;
    return [lo >= 0 && lo - pad < 0 ? 0 : lo - pad, hi + pad];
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
    const m = { l: 50, r: 12, t: this.o.yName ? 24 : 12, b: 34 };
    const iw = width - m.l - m.r;
    const ih = height - m.t - m.b;
    const [x0, x1] = this.range("x");
    const [y0, y1] = this.range("y");
    const fx = this.o.xLog ? Math.log10 : (v: number) => v;
    const fy = this.o.yLog ? Math.log10 : (v: number) => v;
    const X = (v: number) => m.l + ((fx(v) - fx(x0)) / (fx(x1) - fx(x0) || 1)) * iw;
    const Y = (v: number) => m.t + ih - ((fy(v) - fy(y0)) / (fy(y1) - fy(y0) || 1)) * ih;
    this.map = { X, Y };
    ctx.font = "11px system-ui, sans-serif";
    ctx.lineWidth = 1;
    const yt = ticks(y0, y1, !!this.o.yLog, Math.floor(ih / 32));
    const xt = ticks(x0, x1, !!this.o.xLog, Math.floor(iw / 70));
    for (const v of yt.values) {
      ctx.strokeStyle = color("--grid");
      ctx.beginPath();
      ctx.moveTo(m.l, Math.round(Y(v)) + 0.5);
      ctx.lineTo(m.l + iw, Math.round(Y(v)) + 0.5);
      ctx.stroke();
      ctx.fillStyle = color("--muted");
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(yt.label(v), m.l - 6, Y(v));
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const v of xt.values) {
      ctx.strokeStyle = color("--grid");
      ctx.beginPath();
      ctx.moveTo(Math.round(X(v)) + 0.5, m.t);
      ctx.lineTo(Math.round(X(v)) + 0.5, m.t + ih);
      ctx.stroke();
      ctx.fillText(xt.label(v), X(v), m.t + ih + 5);
    }
    ctx.strokeStyle = color("--axis");
    ctx.beginPath();
    ctx.moveTo(m.l, m.t + ih + 0.5);
    ctx.lineTo(m.l + iw, m.t + ih + 0.5);
    ctx.stroke();
    ctx.fillStyle = color("--text-2");
    ctx.font = "12px system-ui, sans-serif";
    if (this.o.xName) {
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(this.o.xName, m.l + iw, height - 1);
    }
    if (this.o.yName) {
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(this.o.yName, 4, 0);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(m.l, m.t - 2, iw, ih + 4);
    ctx.clip();
    for (const s of this.series) {
      ctx.strokeStyle = ctx.fillStyle = color(s.color);
      ctx.lineWidth = s.width ?? 2;
      ctx.setLineDash(s.dash ?? []);
      if (s.dots) {
        for (let i = 0; i < s.x.length; i++) {
          if ((this.o.xLog && s.x[i] <= 0) || (this.o.yLog && s.y[i] <= 0)) continue;
          ctx.beginPath();
          ctx.arc(X(s.x[i]), Y(s.y[i]), s.width ?? 2.5, 0, 2 * Math.PI);
          ctx.fill();
        }
        continue;
      }
      ctx.beginPath();
      let pen = false;
      let lastPx = -Infinity;
      for (let i = 0; i < s.x.length; i++) {
        if ((this.o.xLog && s.x[i] <= 0) || (this.o.yLog && s.y[i] <= 0)) continue;
        const px = X(s.x[i]);
        if (pen && px - lastPx < 0.5 && i < s.x.length - 1) continue; // long series: a point per half pixel
        if (pen) ctx.lineTo(px, Y(s.y[i]));
        else ctx.moveTo(px, Y(s.y[i]));
        pen = true;
        lastPx = px;
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.setLineDash([]);
  }

  private hover(e: PointerEvent): void {
    if (!this.map || !this.o.tip) return;
    const box = this.canvas.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    let best: [XYSeries, number] | null = null;
    let bestD = 18 * 18;
    for (const s of this.series)
      for (let i = 0; i < s.x.length; i++) {
        if ((this.o.xLog && s.x[i] <= 0) || (this.o.yLog && s.y[i] <= 0)) continue;
        const d = (this.map.X(s.x[i]) - px) ** 2 + (this.map.Y(s.y[i]) - py) ** 2;
        if (d < bestD) {
          bestD = d;
          best = [s, i];
        }
      }
    const t = best && this.o.tip(best[0], best[1]);
    if (t) showTip(e.clientX, e.clientY, t.title, t.rows ?? []);
    else hideTip();
  }
}

// =====================================================================
// ScatterMap: words on a plane
// =====================================================================
export interface MapPoint {
  x: number;
  y: number;
  /** the slot of its branch (0–2), or −1 for a word of no chosen branch */
  group: number;
  word: string;
  /** its number in the vocabulary */
  index: number;
}

export interface MapView {
  points: MapPoint[];
  /** vocabulary numbers of the words to name on the map (others are named on hover) */
  named?: Set<number>;
  /** the chosen word, and its neighbours (joined to it by thin lines) */
  selected?: number | null;
  neighbours?: number[];
  /** a second set of points drawn hollow, joined to the first by thin lines (two trainings laid on each other) */
  ghosts?: { x: number; y: number; index: number }[];
}

export class ScatterMap {
  readonly canvas: HTMLCanvasElement;
  readonly wrap: HTMLElement;
  private view: MapView = { points: [] };
  private place: ((p: { x: number; y: number }) => [number, number]) | null = null;
  private readonly onPick?: (index: number) => void;

  constructor(label: string, onPick?: (index: number) => void, height = 460) {
    this.onPick = onPick;
    this.canvas = h("canvas", { class: "eb-map", role: "img", "aria-label": label }) as HTMLCanvasElement;
    this.canvas.style.height = `${height}px`;
    this.wrap = h("div", { class: "eb-map-wrap" }, this.canvas);
    watchSize(this.canvas, () => this.draw());
    onThemeChange(this, () => this.draw());
    this.canvas.addEventListener("pointermove", (e) => {
      const p = this.nearest(e);
      if (p) showTip(e.clientX, e.clientY, p.word, []);
      else hideTip();
      this.canvas.style.cursor = p && this.onPick ? "pointer" : "";
    });
    this.canvas.addEventListener("pointerleave", () => hideTip());
    this.canvas.addEventListener("click", (e) => {
      const p = this.nearest(e);
      if (p) this.onPick?.(p.index);
    });
  }

  set(view: MapView): void {
    this.view = view;
    this.draw();
  }

  setLabel(label: string): void {
    this.canvas.setAttribute("aria-label", label);
  }

  private nearest(e: MouseEvent): MapPoint | null {
    if (!this.place) return null;
    const box = this.canvas.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    let best: MapPoint | null = null;
    let bestD = 10 * 10;
    for (const p of this.view.points) {
      const [x, y] = this.place(p);
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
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
    const pts = this.view.points;
    if (!pts.length) return;
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const p of [...pts, ...(this.view.ghosts ?? [])]) {
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    const pad = 18;
    const s = Math.min((width - 2 * pad) / (x1 - x0 || 1), (height - 2 * pad) / (y1 - y0 || 1));
    const ox = (width - s * (x1 - x0)) / 2;
    const oy = (height - s * (y1 - y0)) / 2;
    this.place = (p) => [ox + (p.x - x0) * s, height - (oy + (p.y - y0) * s)];
    const at = new Map(pts.map((p) => [p.index, p]));
    // axes through the middle of the cloud: faint, they carry no meaning of their own
    ctx.strokeStyle = color("--grid");
    ctx.lineWidth = 1;
    const [mx, my] = this.place({ x: 0, y: 0 });
    ctx.beginPath();
    ctx.moveTo(0, Math.round(my) + 0.5);
    ctx.lineTo(width, Math.round(my) + 0.5);
    ctx.moveTo(Math.round(mx) + 0.5, 0);
    ctx.lineTo(Math.round(mx) + 0.5, height);
    ctx.stroke();
    if (this.view.ghosts) {
      ctx.strokeStyle = color("--axis");
      for (const g of this.view.ghosts) {
        const p = at.get(g.index);
        if (!p) continue;
        const [ax, ay] = this.place(p);
        const [bx, by] = this.place(g);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
      ctx.strokeStyle = color("--text-2");
      for (const g of this.view.ghosts) {
        const [bx, by] = this.place(g);
        ctx.beginPath();
        ctx.arc(bx, by, 2.6, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
    const sel = this.view.selected ?? null;
    if (sel !== null && at.has(sel)) {
      const [sx, sy] = this.place(at.get(sel)!);
      ctx.strokeStyle = color("--accent");
      ctx.lineWidth = 1.2;
      for (const n of this.view.neighbours ?? []) {
        const p = at.get(n);
        if (!p) continue;
        const [nx, ny] = this.place(p);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
    }
    for (const pass of [-1, 0, 1, 2])
      for (const p of pts) {
        if (p.group !== pass) continue;
        const [x, y] = this.place(p);
        marker(ctx, x, y, pass < 0 ? 2.4 : 3.6, pass < 0 ? null : GROUP_SHAPES[pass], color(pass < 0 ? "--axis" : GROUP_COLORS[pass]));
      }
    // names: the chosen word and its neighbours first, then the others asked for, where they do not overlap
    const named = [
      ...(sel !== null ? [sel, ...(this.view.neighbours ?? [])] : []),
      ...[...(this.view.named ?? [])].filter((i) => i !== sel && !(this.view.neighbours ?? []).includes(i)),
    ];
    const taken: [number, number, number, number][] = [];
    ctx.textBaseline = "middle";
    for (const i of named) {
      const p = at.get(i);
      if (!p) continue;
      const [x, y] = this.place(p);
      const strong = i === sel;
      ctx.font = strong ? "700 13px system-ui, sans-serif" : "12px system-ui, sans-serif";
      const w = ctx.measureText(p.word).width;
      const left = x + 6 + w > width - 2 ? x - 6 - w : x + 6;
      const box: [number, number, number, number] = [left - 2, y - 8, left + w + 2, y + 8];
      if (!strong && taken.some((b) => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3])) continue;
      taken.push(box);
      ctx.lineWidth = 3;
      ctx.strokeStyle = color("--surface");
      ctx.textAlign = "left";
      ctx.strokeText(p.word, left, y);
      ctx.fillStyle = color(strong ? "--accent" : "--text");
      ctx.fillText(p.word, left, y);
    }
    if (sel !== null && at.has(sel)) {
      const [x, y] = this.place(at.get(sel)!);
      ctx.strokeStyle = color("--accent");
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
}

// =====================================================================
// Tokens as chips
// =====================================================================
/** A piece of a word as the reader sees it: the end-of-word mark </w> left out. */
export const pieceText = (p: string): string => (p.endsWith(END) ? p.slice(0, -END.length) : p);

/**
 * The tokens of a text as chips: neighbouring tokens alternate in shade so their borders show; a wider gap
 * separates words. `ids` adds each token's number under it.
 */
export function chips(words: { pieces: string[]; ids?: number[] }[], o: { ids?: boolean; label: string }): HTMLElement {
  const box = h("div", { class: "eb-tokens", role: "list", "aria-label": o.label });
  let k = 0;
  for (const w of words) {
    const word = h("span", { class: "eb-word", role: "listitem" });
    w.pieces.forEach((p, j) => {
      const id = w.ids?.[j];
      word.append(
        h(
          "span",
          {
            class: `eb-tok t${k++ % 3}${id !== undefined && id < 0 ? " unknown" : ""}`,
            title: id !== undefined ? `${p} · ${id < 0 ? "?" : `#${id}`}` : p,
          },
          h("span", { class: "eb-tok-text", text: pieceText(p) || "·" }),
          o.ids && id !== undefined ? h("span", { class: "eb-tok-id", text: id < 0 ? "?" : String(id) }) : null,
        ),
      );
    });
    box.append(word);
  }
  return box;
}

/** A paragraph as plain text: Markdown's marks (**, #, table bars) left out, spaces collapsed. */
export const plain = (text: string): string =>
  text
    .replace(/\*\*|__/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Words worth naming on a map: three letters at least (no unit symbols such as m, kn, mm). */
export const nameable = (w: string): boolean => [...w].length >= 3;

/** A short line that says what is being computed; `done()` removes it. */
export function busy(text: string): HTMLElement & { done: () => void; set: (t: string) => void } {
  const node = h("p", { class: "eb-busy", role: "status", text }) as HTMLElement & { done: () => void; set: (t: string) => void };
  node.done = () => node.remove();
  node.set = (t: string) => (node.textContent = t);
  return node;
}
