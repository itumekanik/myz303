/**
 * Chapter 5, pictures of a cell from the inside, shared by the Inside tab and the Theory diagram:
 * - cellDiagram: the four cells (linear RNN, tanh RNN, GRU, LSTM) as data-flow drawings, with one neuron's
 *   numbers at one step on their wires and gates (a gate's box fills as far as it is open);
 * - strip: a vector as a row of coloured squares (click one to pick that neuron);
 * - equations: the same neuron's equations, written out with its numbers.
 * The numbers come from engines/rnn/signals.ts (neuronAt), computed with the trained weights.
 */
import { h, paint, svg, svgText } from "../../shared/core.js";
import { Y_SCALE, type Kind } from "../../engines/rnn/cells.ts";
import type { GatePart, NeuronStep } from "../../engines/rnn/signals.ts";
import { T, nf } from "./page.ts";
import type { Text } from "../../shared/chapters.ts";

/** What every gate does, in a few words. */
export const GATE_TEXT: Record<string, { name: Text; role: Text }> = {
  r: {
    name: { tr: "sıfırlama", en: "reset" },
    role: { tr: "eski durumun adaya ne kadar gireceği", en: "how much of the old state enters the candidate" },
  },
  z: {
    name: { tr: "güncelleme", en: "update" },
    role: { tr: "eski durumun ne kadarının kalacağı", en: "how much of the old state stays" },
  },
  n: { name: { tr: "aday", en: "candidate" }, role: { tr: "yeni durum önerisi", en: "the proposed new state" } },
  i: { name: { tr: "girdi", en: "input" }, role: { tr: "adayın belleğe ne kadar yazılacağı", en: "how much of the candidate is written" } },
  f: { name: { tr: "unutma", en: "forget" }, role: { tr: "eski belleğin ne kadar kalacağı", en: "how much of the old memory stays" } },
  g: { name: { tr: "aday", en: "candidate" }, role: { tr: "belleğe yazılacak yeni değer", en: "the new value to write" } },
  o: {
    name: { tr: "çıkış", en: "output" },
    role: { tr: "belleğin ne kadarının dışarı verileceği", en: "how much of the memory is shown" },
  },
};

const n2 = (v: number) => nf(v, 2);

// ---------------------------------------------------------------------------------------------------------
// Drawing pieces
// ---------------------------------------------------------------------------------------------------------
export type Group = SVGGElement;

export function arrow(g: Group, points: [number, number][], cls = "ri-wire"): void {
  g.append(
    svg("path", {
      d: points.map(([x, y], k) => `${k ? "L" : "M"}${x} ${y}`).join(" "),
      class: cls,
      "marker-end": `url(#${g.dataset.head})`,
    }),
  );
}

export function line(g: Group, points: [number, number][], cls = "ri-wire"): void {
  g.append(svg("path", { d: points.map(([x, y], k) => `${k ? "L" : "M"}${x} ${y}`).join(" "), class: cls }));
}

/** An operation on the wires: ⊙ (element by element), + or 1 − z. */
export function op(g: Group, x: number, y: number, symbol: string, r = 12): void {
  g.append(svg("circle", { cx: x, cy: y, r, class: "ri-op" }));
  g.append(svgText(x, y + 4.5, symbol, "ri-op-text", "middle"));
}

/** A box: a weight (W h, U x) or an activation (tanh). */
export function box(g: Group, cx: number, cy: number, w: number, hh: number, title: string, value?: string): void {
  g.append(svg("rect", { x: cx - w / 2, y: cy - hh / 2, width: w, height: hh, rx: 6, class: "ri-box" }));
  g.append(svgText(cx, value === undefined ? cy + 4 : cy - 3, title, "ri-box-title", "middle"));
  if (value !== undefined) g.append(svgText(cx, cy + 12, value, "ri-val", "middle"));
}

/** A gate is this tall (its top and bottom are at cy ∓ GATE_H / 2). */
const GATE_H = 54;

/**
 * A gate: its activation and letter, its name, its value. A σ gate's box fills from below as far as it is open
 * (0 … 1); tanh's fills as far as its value is from 0, in the colour of its sign.
 */
function gate(g: Group, cx: number, cy: number, name: string, act: "σ" | "tanh", value: number): void {
  const w = 76;
  const hh = GATE_H;
  const x0 = cx - w / 2;
  const y0 = cy - hh / 2;
  g.append(svg("rect", { x: x0, y: y0, width: w, height: hh, rx: 7, class: "ri-gate" }));
  const open = Math.min(1, act === "σ" ? value : Math.abs(value));
  const fill = act === "σ" ? "ri-gate-fill" : value < 0 ? "ri-gate-fill neg" : "ri-gate-fill pos";
  g.append(svg("rect", { x: x0 + 1, y: y0 + 1 + (hh - 2) * (1 - open), width: w - 2, height: (hh - 2) * open, rx: 6, class: fill }));
  g.append(svgText(cx, cy - 12, `${act} · ${name}`, "ri-box-title", "middle"));
  g.append(svgText(cx, cy + 2, T(GATE_TEXT[name].name), "ri-lbl", "middle"));
  g.append(svgText(cx, cy + 18, n2(value), "ri-val", "middle"));
}

export function label(g: Group, x: number, y: number, text: string, cls = "ri-lbl", anchor = "start"): void {
  g.append(svgText(x, y, text, cls, anchor));
}

/** Every drawing has its own arrowhead, so the ids stay unique when several are on the page. */
let drawings = 0;

export function frame(width: number, height: number, aria: string, cls = "ri-cell-svg"): { root: SVGSVGElement; g: Group } {
  const root = svg("svg", { viewBox: `0 0 ${width} ${height}`, class: cls, role: "img", "aria-label": aria }) as SVGSVGElement;
  const defs = svg("defs");
  const head = `ri-head-${++drawings}`;
  const marker = svg("marker", {
    id: head,
    viewBox: "0 0 10 10",
    refX: 9,
    refY: 5,
    markerWidth: 7,
    markerHeight: 7,
    orient: "auto-start-reverse",
  });
  marker.append(svg("path", { d: "M0 0 L10 5 L0 10 z", class: "ri-head" }));
  defs.append(marker);
  const g = svg("g") as Group;
  g.dataset.head = head;
  root.append(defs, g);
  return { root, g };
}

// ---------------------------------------------------------------------------------------------------------
// The four cells
// ---------------------------------------------------------------------------------------------------------
const sub = (name: string, i: number) => `${name}${toSub(i + 1)}`;
const SUBS = "₀₁₂₃₄₅₆₇₈₉";
export const toSub = (n: number): string => String(n).replace(/\d/g, (d) => SUBS[+d]);

/** One neuron's numbers on the drawing of its cell. */
export function cellDiagram(n: NeuronStep, yCm: number): SVGSVGElement {
  const i = n.i;
  const aria = T({
    tr: `${cellName(n.kind)}, nöron ${i + 1}, adım ${n.t + 1}: girdi ${n2(n.x)}, yeni gizli durum ${n2(n.h)}`,
    en: `${cellName(n.kind)}, neuron ${i + 1}, step ${n.t + 1}: input ${n2(n.x)}, new hidden state ${n2(n.h)}`,
  });
  if (n.kind === "lstm") return lstm(n, yCm, aria);
  if (n.kind === "gru") return gru(n, yCm, aria);
  return simple(n, yCm, aria);
}

export const cellName = (kind: Kind): string =>
  T(
    {
      linear: { tr: "Aktivasyonsuz RNN hücresi", en: "Linear RNN cell" },
      rnn: { tr: "tanh RNN hücresi", en: "tanh RNN cell" },
      gru: { tr: "GRU hücresi", en: "GRU cell" },
      lstm: { tr: "LSTM hücresi", en: "LSTM cell" },
    }[kind],
  );

/** Linear and tanh RNN: W h + U x (+ b), then tanh or nothing; the output V h (+ D x). */
function simple(n: NeuronStep, yCm: number, aria: string): SVGSVGElement {
  const { root, g } = frame(640, 270, aria);
  const p = n.parts!;
  const linear = n.kind === "linear";
  label(g, 14, 84, "hₜ₋₁", "ri-name");
  label(g, 14, 100, `${sub("h", n.i)} = ${n2(n.hPrev)}`, "ri-val");
  label(g, 14, 214, "xₜ", "ri-name");
  label(g, 14, 230, n2(n.x), "ri-val");
  arrow(g, [
    [70, 92],
    [130, 92],
  ]);
  box(g, 175, 92, 88, 40, linear ? "(W h)ᵢ" : "(W h)ᵢ", n2(p.wh));
  arrow(g, [
    [70, 222],
    [130, 222],
  ]);
  box(g, 175, 222, 88, 40, "Uᵢ x", n2(p.ux));
  arrow(g, [
    [219, 92],
    [290, 92],
    [290, 143],
  ]);
  arrow(g, [
    [219, 222],
    [290, 222],
    [290, 169],
  ]);
  op(g, 290, 156, "+", 13);
  if (!linear) {
    label(g, 304, 128, `b = ${n2(p.b)}`);
    label(g, 304, 190, `aᵢ = ${n2(p.sum)}`, "ri-val");
    arrow(g, [
      [303, 156],
      [352, 156],
    ]);
    box(g, 392, 156, 76, 40, "tanh", n2(p.value));
  }
  const hx = linear ? 340 : 430;
  arrow(g, [
    [linear ? 303 : 430, 156],
    [hx + 100, 156],
  ]);
  label(g, hx + 8, 146, `${sub("h", n.i)},ₜ = ${n2(n.h)}`, "ri-name");
  // the new state goes on to the next step
  line(
    g,
    [
      [hx + 40, 156],
      [hx + 40, 252],
      [40, 252],
      [40, 116],
    ],
    "ri-wire ri-back",
  );
  label(g, 150, 266, T({ tr: "bir sonraki adımda hₜ₋₁ olur", en: "becomes hₜ₋₁ at the next step" }), "ri-lbl");
  // the output layer
  box(g, hx + 140, 156, 78, 40, linear ? "V h + D x" : "V h + bᵧ", `${n2(yCm)} cm`);
  label(g, hx + 140, 196, "ŷₜ", "ri-name", "middle");
  return root;
}

/** GRU: r and z (σ), the candidate n (tanh, its recurrent part scaled by r), h = (1 − z) ⊙ n + z ⊙ hₜ₋₁. */
function gru(n: NeuronStep, yCm: number, aria: string): SVGSVGElement {
  const { root, g } = frame(640, 300, aria);
  const G = n.gates!;
  // the state line along the top
  label(g, 10, 52, "hₜ₋₁", "ri-name");
  label(g, 10, 68, n2(n.hPrev), "ri-val");
  line(
    g,
    [
      [52, 60],
      [408, 60],
    ],
    "ri-wire ri-state",
  );
  op(g, 420, 60, "⊙");
  arrow(
    g,
    [
      [432, 60],
      [508, 60],
    ],
    "ri-wire ri-state",
  );
  op(g, 520, 60, "+");
  arrow(
    g,
    [
      [532, 60],
      [606, 60],
    ],
    "ri-wire ri-state",
  );
  label(g, 560, 50, "hₜ", "ri-name");
  label(g, 560, 82, n2(n.h), "ri-val");
  // the bus under the gates: [hₜ₋₁, xₜ]
  line(g, [
    [60, 60],
    [60, 262],
    [440, 262],
  ]);
  label(g, 128, 292, `xₜ = ${n2(n.x)}`, "ri-name");
  line(g, [
    [120, 296],
    [120, 262],
  ]);
  for (const x of [180, 290, 420])
    arrow(g, [
      [x, 262],
      [x, 206],
    ]);
  gate(g, 180, 178, "r", "σ", G.r.value);
  gate(g, 290, 178, "n", "tanh", G.n.value);
  gate(g, 420, 178, "z", "σ", G.z.value);
  // r scales the candidate's recurrent part
  arrow(g, [
    [218, 170],
    [252, 170],
  ]);
  label(g, 236, 140, "r ⊙ (W h + b)", "ri-lbl", "middle");
  // z keeps the old state, 1 − z lets the candidate in
  arrow(g, [
    [420, 151],
    [420, 72],
  ]);
  arrow(g, [
    [458, 178],
    [506, 178],
  ]);
  op(g, 520, 178, "1−", 14);
  arrow(g, [
    [520, 164],
    [520, 128],
  ]);
  arrow(g, [
    [290, 151],
    [290, 116],
    [508, 116],
  ]);
  op(g, 520, 116, "⊙");
  arrow(g, [
    [520, 104],
    [520, 72],
  ]);
  box(g, 590, 178, 86, 40, "V h + bᵧ", `${n2(yCm)} cm`);
  label(g, 590, 216, "ŷₜ", "ri-name", "middle");
  line(g, [
    [560, 60],
    [590, 60],
    [590, 158],
  ]);
  return root;
}

/** LSTM: the cell state along the top, f ⊙ cₜ₋₁ + i ⊙ g; h = o ⊙ tanh(c). */
function lstm(n: NeuronStep, yCm: number, aria: string): SVGSVGElement {
  const { root, g } = frame(640, 300, aria);
  const G = n.gates!;
  label(g, 10, 44, "cₜ₋₁", "ri-name");
  label(g, 10, 76, n2(n.cPrev!), "ri-val");
  line(
    g,
    [
      [50, 60],
      [188, 60],
    ],
    "ri-wire ri-state",
  );
  op(g, 200, 60, "⊙");
  arrow(
    g,
    [
      [212, 60],
      [313, 60],
    ],
    "ri-wire ri-state",
  );
  op(g, 325, 60, "+");
  arrow(
    g,
    [
      [337, 60],
      [606, 60],
    ],
    "ri-wire ri-state",
  );
  label(g, 560, 44, "cₜ", "ri-name");
  label(g, 560, 76, n2(n.c!), "ri-val");
  // the bus under the gates: [hₜ₋₁, xₜ]
  label(g, 10, 252, "hₜ₋₁", "ri-name");
  label(g, 10, 268, n2(n.hPrev), "ri-val");
  line(g, [
    [50, 262],
    [470, 262],
  ]);
  label(g, 96, 292, `xₜ = ${n2(n.x)}`, "ri-name");
  line(g, [
    [90, 296],
    [90, 262],
  ]);
  for (const x of [200, 280, 370, 460])
    arrow(g, [
      [x, 262],
      [x, 206],
    ]);
  gate(g, 200, 178, "f", "σ", G.f.value);
  gate(g, 280, 178, "i", "σ", G.i.value);
  gate(g, 370, 178, "g", "tanh", G.g.value);
  gate(g, 460, 178, "o", "σ", G.o.value);
  // f forgets, i ⊙ g writes
  arrow(g, [
    [200, 151],
    [200, 72],
  ]);
  arrow(g, [
    [280, 151],
    [280, 116],
    [313, 116],
  ]);
  arrow(g, [
    [370, 151],
    [370, 116],
    [337, 116],
  ]);
  op(g, 325, 116, "⊙");
  arrow(g, [
    [325, 104],
    [325, 72],
  ]);
  // o shows tanh(c)
  arrow(g, [
    [530, 60],
    [530, 92],
  ]);
  box(g, 530, 110, 56, 30, "tanh");
  arrow(g, [
    [530, 125],
    [530, 166],
  ]);
  arrow(g, [
    [498, 178],
    [518, 178],
  ]);
  op(g, 530, 178, "⊙");
  arrow(g, [
    [542, 178],
    [566, 178],
  ]);
  label(g, 570, 172, "hₜ", "ri-name");
  label(g, 570, 190, n2(n.h), "ri-val");
  box(g, 596, 240, 80, 38, "V h + bᵧ", `${n2(yCm)} cm`);
  line(g, [
    [596, 196],
    [596, 221],
  ]);
  label(g, 596, 274, "ŷₜ", "ri-name", "middle");
  return root;
}

// ---------------------------------------------------------------------------------------------------------
// A vector as a strip of squares
// ---------------------------------------------------------------------------------------------------------
export interface StripOptions {
  /** what the strip shows, for screen readers and as its title */
  label: string;
  /** "unit": 0 … 1 (σ gates); "signed": −1 … 1 (tanh outputs); a number: signed, divided by it */
  range: "unit" | "signed" | number;
  selected: number;
  pick?: (i: number) => void;
}

/** H values as H squares (two rows of 16 for 32 neurons); the selected neuron is framed. */
export function strip(values: ArrayLike<number>, o: StripOptions): HTMLElement {
  const H = values.length;
  const cols = Math.min(H, 16);
  const rows = Math.ceil(H / cols);
  const grid = new Float64Array(cols * rows);
  const signed = o.range !== "unit";
  const scale = typeof o.range === "number" ? o.range || 1 : 1;
  for (let k = 0; k < H; k++) grid[k] = o.range === "unit" ? values[k] * 255 : Math.max(-1, Math.min(1, values[k] / scale));
  const canvas = h("canvas", { class: "ri-strip-canvas", role: "img", "aria-label": o.label }) as HTMLCanvasElement;
  paint(canvas, grid, cols, rows, signed ? "div" : "seq", signed);
  canvas.style.aspectRatio = `${cols} / ${rows}`;
  const ring = h("span", { class: "ri-strip-ring" });
  const col = o.selected % cols;
  const row = Math.floor(o.selected / cols);
  ring.style.left = `${(col / cols) * 100}%`;
  ring.style.top = `${(row / rows) * 100}%`;
  ring.style.width = `${100 / cols}%`;
  ring.style.height = `${100 / rows}%`;
  const wrap = h("div", { class: "ri-strip" }, canvas, ring);
  wrap.style.setProperty("--cols", String(cols));
  if (o.pick) {
    const pick = o.pick;
    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect();
      const c = Math.min(cols - 1, Math.floor(((e.clientX - r.left) / r.width) * cols));
      const rr = Math.min(rows - 1, Math.floor(((e.clientY - r.top) / r.height) * rows));
      const k = rr * cols + c;
      if (k < H) pick(k);
    });
    canvas.style.cursor = "pointer";
  }
  return wrap;
}

// ---------------------------------------------------------------------------------------------------------
// One neuron's equations with its numbers
// ---------------------------------------------------------------------------------------------------------
const sum3 = (p: GatePart) => `${n2(p.ux)} + ${paren(p.b)} + ${paren(p.wh)} = ${n2(p.sum)}`;
const paren = (v: number) => (v < 0 ? `(${n2(v)})` : n2(v));

/** Lines of the form "name = formula = numbers = value", with the neuron's index as a subscript. */
export function equations(n: NeuronStep, yCm: number): string[] {
  const k = toSub(n.i + 1);
  const lines: string[] = [];
  if (n.kind === "linear") {
    const p = n.parts!;
    lines.push(`h${k},ₜ = (W hₜ₋₁)${k} + U${k} xₜ = ${n2(p.wh)} + ${paren(p.ux)} = ${n2(n.h)}`);
  } else if (n.kind === "rnn") {
    const p = n.parts!;
    lines.push(`a${k} = U${k} xₜ + b${k} + (W hₜ₋₁)${k} = ${sum3(p)}`);
    lines.push(`h${k},ₜ = tanh(a${k}) = tanh(${n2(p.sum)}) = ${n2(n.h)}`);
  } else {
    const G = n.gates!;
    const act = (name: string) => (name === "n" || name === "g" ? "tanh" : "σ");
    for (const name of n.kind === "gru" ? ["r", "z", "n"] : ["i", "f", "g", "o"]) {
      const p = G[name];
      const rec = n.kind === "gru" && name === "n" ? `r${k} (W hₜ₋₁ + b)${k}` : `(W hₜ₋₁)${k}`;
      lines.push(`${name}${k} = ${act(name)}(U x + b + ${rec}) = ${act(name)}(${sum3(p)}) = ${n2(p.value)}`);
    }
    if (n.kind === "gru")
      lines.push(
        `h${k},ₜ = (1 − z${k}) n${k} + z${k} h${k},ₜ₋₁ = ${n2(1 - G.z.value)} · ${paren(G.n.value)} + ${n2(G.z.value)} · ${paren(n.hPrev)} = ${n2(n.h)}`,
      );
    else {
      lines.push(
        `c${k},ₜ = f${k} c${k},ₜ₋₁ + i${k} g${k} = ${n2(G.f.value)} · ${paren(n.cPrev!)} + ${n2(G.i.value)} · ${paren(G.g.value)} = ${n2(n.c!)}`,
      );
      lines.push(`h${k},ₜ = o${k} tanh(c${k},ₜ) = ${n2(G.o.value)} · tanh(${n2(n.c!)}) = ${n2(n.h)}`);
    }
  }
  lines.push(`ŷₜ = (V hₜ ${n.kind === "linear" ? "+ D xₜ" : "+ bᵧ"}) · ${Y_SCALE} cm = ${n2(yCm)} cm`);
  return lines;
}
