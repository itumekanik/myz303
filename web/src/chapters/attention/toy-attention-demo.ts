/**
 * Interactive hand-traceable 2D Self-Attention Matrix Studio for Chapter 7 (Theory, section 5: #a-self).
 *
 * Follows a spreadsheet-transparent structure (5 words × 2 editable numbers, Q = K = V = X):
 *   X (5×2) → Scaled Scores QKᵀ/√2 (+ optional −∞ Causal Mask) → exp(S) & Σ → Softmax A → Output Y = A·V
 * Every matrix cell is clickable to inspect its exact step-by-step arithmetic, alongside a live 2D vector
 * shift plot (○ X → ● A·V) showing how the same static word ("basınç") moves into opposite regions across
 * Concrete vs. Hydraulics sentences — and freezes at position 0 when the causal mask (−∞) is enabled.
 */
import { h } from "../../shared/core.js";
import { I18N } from "../../shared/i18n.js";
import {
  clampCoord,
  clonePresetVectors,
  computeToyAttention,
  presetById,
  TOY_ATTN_MAX,
  TOY_ATTN_MIN,
  type ToyAttnPresetId,
  type ToyAttnResult,
} from "../../engines/attention/toy-self-attention.ts";
import { button, nf, pct, seg, T } from "./page.ts";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag: string, attrs: Record<string, string | number> = {}, ...children: (Node | string | null)[]): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const ch of children) {
    if (ch === null) continue;
    el.append(typeof ch === "string" ? document.createTextNode(ch) : ch);
  }
  return el;
}

const isEn = (): boolean => I18N.lang === "en";

/** Compact signed decimal formatter ("+0,30", "−0,40", "0,00"). */
function snf(v: number, digits = 2): string {
  const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
  const s = nf(Math.abs(rounded), digits);
  return rounded > 0 ? `+${s}` : rounded < 0 ? `−${s}` : s;
}

/** Persistent studio state across TR ↔ EN language switches. */
const toyAttnState = {
  preset: "concrete" as ToyAttnPresetId,
  causal: false,
  vectors: {
    concrete: clonePresetVectors("concrete"),
    hydraulics: clonePresetVectors("hydraulics"),
  } as Record<ToyAttnPresetId, [number, number][]>,
  focusRow: 0, // "basınç" / "stress" / "pressure"
  focusCol: 1, // "beton" / "su" (shows both strong context pull AND causal masking!)
};

function currentWords(): string[] {
  const p = presetById(toyAttnState.preset);
  return p.words.map((w) => (isEn() ? w.en : w.tr));
}

function currentVectors(): [number, number][] {
  return toyAttnState.vectors[toyAttnState.preset];
}

function isModified(): boolean {
  const def = presetById(toyAttnState.preset).words;
  const cur = currentVectors();
  return def.some((w, i) => Math.abs(cur[i][0] - w.vec[0]) > 1e-6 || Math.abs(cur[i][1] - w.vec[1]) > 1e-6);
}

/** Draw the compact 2D plane showing every word's static input ○ X[i] and arrow → contextual output ● Y[i]. */
function renderShiftSvg(words: string[], res: ToyAttnResult, onSelectRow: (i: number) => void): SVGElement {
  const W = 296;
  const H = 236;
  const padL = 32;
  const padR = 16;
  const padT = 26;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  let maxCoord = 1.35;
  for (let i = 0; i < res.X.length; i++) {
    maxCoord = Math.max(
      maxCoord,
      Math.abs(res.X[i][0]) * 1.15,
      Math.abs(res.X[i][1]) * 1.15,
      Math.abs(res.outputs[i][0]) * 1.15,
      Math.abs(res.outputs[i][1]) * 1.15,
    );
  }
  const bound = Math.ceil(maxCoord * 2) / 2;
  const sx = (x: number): number => padL + ((x + bound) / (2 * bound)) * plotW;
  const sy = (y: number): number => padT + ((bound - y) / (2 * bound)) * plotH;
  const ox = sx(0);
  const oy = sy(0);

  const svg = svgEl("svg", {
    class: "at-toy-svg",
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": T({
      tr: "Kelimelerin başlangıç vektörlerinden (X) dikkat sonrası vektörlerine (A·V) 2B hareketi",
      en: "2D shift of every word from its input vector (X) to its contextual output vector (A·V)",
    }),
  });

  // Arrowhead marker definitions (accent for active word, muted for others)
  const defs = svgEl(
    "defs",
    {},
    svgEl(
      "marker",
      { id: "at-toy-arr-hi", viewBox: "0 0 8 8", refX: 6.5, refY: 4, markerWidth: 6, markerHeight: 6, orient: "auto" },
      svgEl("path", { d: "M 0 1 L 7 4 L 0 7 z", fill: "var(--series-1)" }),
    ),
    svgEl(
      "marker",
      { id: "at-toy-arr-lo", viewBox: "0 0 8 8", refX: 6.5, refY: 4, markerWidth: 5, markerHeight: 5, orient: "auto" },
      svgEl("path", { d: "M 0 1 L 7 4 L 0 7 z", fill: "var(--muted)" }),
    ),
  );
  svg.append(defs);

  // Title & axes
  svg.append(
    svgEl(
      "text",
      { x: W / 2, y: 15, "text-anchor": "middle", class: "eb-svg-head" },
      T({ tr: "2B Kayma: ○ Girdi X → ● Çıktı A·V", en: "2D Shift: ○ Input X → ● Output A·V" }),
    ),
    svgEl("rect", {
      x: padL,
      y: padT,
      width: plotW,
      height: plotH,
      rx: 6,
      fill: "var(--surface)",
      stroke: "var(--border)",
      "stroke-width": 1,
    }),
    svgEl("line", { x1: padL, y1: oy, x2: padL + plotW, y2: oy, stroke: "var(--grid)", "stroke-width": 1, "stroke-dasharray": "4 3" }),
    svgEl("line", { x1: ox, y1: padT, x2: ox, y2: padT + plotH, stroke: "var(--grid)", "stroke-width": 1, "stroke-dasharray": "4 3" }),
    svgEl("text", { x: padL + plotW - 4, y: oy - 4, "text-anchor": "end", class: "eb-svg-axis" }, "x₁"),
    svgEl("text", { x: ox + 4, y: padT + 11, class: "eb-svg-axis" }, "x₂"),
    svgEl("text", { x: padL + 2, y: padT + plotH + 12, class: "eb-svg-axis" }, `−${nf(bound, 1)}`),
    svgEl("text", { x: ox, y: padT + plotH + 12, "text-anchor": "middle", class: "eb-svg-axis" }, "0"),
    svgEl("text", { x: padL + plotW - 2, y: padT + plotH + 12, "text-anchor": "end", class: "eb-svg-axis" }, `+${nf(bound, 1)}`),
    svgEl("text", { x: padL - 4, y: padT + 6, "text-anchor": "end", class: "eb-svg-axis" }, `+${nf(bound, 1)}`),
    svgEl("text", { x: padL - 4, y: padT + plotH, "text-anchor": "end", class: "eb-svg-axis" }, `−${nf(bound, 1)}`),
  );

  // Draw inactive words first, active focusRow on top
  const order = [0, 1, 2, 3, 4].sort((a, b) => Number(a === toyAttnState.focusRow) - Number(b === toyAttnState.focusRow));
  for (const i of order) {
    const isAct = i === toyAttnState.focusRow;
    const x0 = sx(res.X[i][0]);
    const y0 = sy(res.X[i][1]);
    const x1 = sx(res.outputs[i][0]);
    const y1 = sy(res.outputs[i][1]);
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const col = isAct ? "var(--series-1)" : "var(--muted)";

    const g = svgEl("g", {
      class: `eb-svg-node ${isAct ? "is-active" : ""}`,
      tabindex: "0",
      role: "button",
      "aria-label": `${words[i]}: X=(${nf(res.X[i][0], 2)}, ${nf(res.X[i][1], 2)}) → Y=(${nf(res.outputs[i][0], 2)}, ${nf(res.outputs[i][1], 2)})`,
    });
    g.addEventListener("click", () => onSelectRow(i));
    g.addEventListener("keydown", (e: Event) => {
      if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") {
        e.preventDefault();
        onSelectRow(i);
      }
    });

    if (dist > 6) {
      g.append(
        svgEl("line", {
          x1: x0.toFixed(1),
          y1: y0.toFixed(1),
          x2: x1.toFixed(1),
          y2: y1.toFixed(1),
          stroke: col,
          "stroke-width": isAct ? 2.2 : 1.15,
          "stroke-opacity": isAct ? 0.92 : 0.45,
          "marker-end": isAct ? "url(#at-toy-arr-hi)" : "url(#at-toy-arr-lo)",
        }),
      );
    }

    // Hollow start dot ○ at X[i]
    g.append(
      svgEl("circle", {
        cx: x0.toFixed(1),
        cy: y0.toFixed(1),
        r: isAct ? 4.8 : 3.4,
        fill: "var(--surface)",
        stroke: col,
        "stroke-width": isAct ? 2 : 1.3,
        "stroke-opacity": isAct ? 1 : 0.65,
      }),
    );

    // Solid destination dot ● at Y[i] = (A·V)[i]
    if (isAct) {
      g.append(
        svgEl("circle", {
          cx: x1.toFixed(1),
          cy: y1.toFixed(1),
          r: 9.5,
          fill: "var(--series-1)",
          "fill-opacity": 0.16,
          stroke: "var(--series-1)",
          "stroke-width": 1.3,
        }),
      );
    }
    g.append(
      svgEl("circle", {
        cx: x1.toFixed(1),
        cy: y1.toFixed(1),
        r: isAct ? 5.2 : 3.8,
        fill: isAct ? "var(--series-1)" : "var(--series-2)",
        "fill-opacity": isAct ? 1 : 0.72,
        stroke: "var(--surface)",
        "stroke-width": 1.3,
      }),
    );

    // Label placed cleanly near X[i] (for unmoved points) or Y[i] (for active)
    const lx = (isAct ? x1 : x0) + ((isAct ? x1 : x0) > padL + plotW - 46 ? -8 : 8);
    const ly = (isAct ? y1 : y0) + ((isAct ? y1 : y0) < padT + 18 ? 13 : -7);
    const anchor = (isAct ? x1 : x0) > padL + plotW - 46 ? "end" : "start";
    g.append(
      svgEl(
        "text",
        {
          x: lx.toFixed(1),
          y: ly.toFixed(1),
          "text-anchor": anchor,
          class: `eb-svg-maplbl ${isAct ? "is-active" : ""}`,
          fill: isAct ? "var(--text)" : "var(--text-2)",
        },
        words[i],
      ),
    );
    svg.append(g);
  }

  // Footer legend
  svg.append(
    svgEl("circle", { cx: 18, cy: H - 9, r: 3.5, fill: "var(--surface)", stroke: "var(--series-1)", "stroke-width": 1.6 }),
    svgEl("text", { x: 26, y: H - 5.5, class: "eb-svg-foot" }, T({ tr: "Girdi X", en: "Input X" })),
    svgEl("circle", { cx: 88, cy: H - 9, r: 3.8, fill: "var(--series-1)" }),
    svgEl("text", { x: 96, y: H - 5.5, class: "eb-svg-foot" }, T({ tr: "Çıktı A·V (seçili)", en: "Output A·V (focus)" })),
  );

  return svg;
}

/** Build a clickable 5×5 intermediate matrix card (Scores S, Exp E + Σ, or Softmax A). */
function renderMatrixCard(opts: {
  title: string;
  subtitle: string;
  words: string[];
  res: ToyAttnResult;
  kind: "scores" | "exp" | "weights";
  onPickCell: (i: number, j: number) => void;
}): HTMLElement {
  const { title, subtitle, words, res, kind, onPickCell } = opts;
  const showSumCol = kind === "exp" || kind === "weights";

  const rows = words.map((w, i) => {
    const isRowFocus = i === toyAttnState.focusRow;
    const cells = words.map((colW, j) => {
      const isColFocus = j === toyAttnState.focusCol;
      const isCellFocus = isRowFocus && isColFocus;
      const isMasked = res.masked[i][j];

      let txt: string;
      let shadeBg = "";
      if (kind === "scores") {
        txt = isMasked ? "−∞" : nf(res.scores[i][j], 2);
      } else if (kind === "exp") {
        txt = isMasked ? "0" : nf(res.exps[i][j], 2);
      } else {
        const a = res.weights[i][j];
        txt = isMasked ? nf(0, 2) : nf(a, 2);
        if (!isMasked) {
          const strength = Math.min(1, a * 1.45);
          shadeBg = `background: color-mix(in srgb, var(--series-1) ${Math.round(strength * 72)}%, transparent);${
            strength > 0.65 ? " color: var(--cm-strong);" : ""
          }`;
        }
      }

      const btn = h("button", {
        type: "button",
        class: `at-toy-cellbtn ${isMasked ? "is-masked" : ""} ${isCellFocus ? "is-focus" : ""}`,
        style: shadeBg || undefined,
        "aria-pressed": String(isCellFocus),
        title: `${w} → ${colW}: ${kind === "weights" ? pct(res.weights[i][j], 1) : txt}`,
        text: txt,
      });
      btn.addEventListener("click", () => onPickCell(i, j));

      return h(
        "td",
        {
          class: `at-toy-cell ${isRowFocus ? "is-row" : ""} ${isColFocus ? "is-col" : ""} ${isCellFocus ? "is-focus" : ""} ${isMasked ? "is-masked" : ""}`,
        },
        btn,
      );
    });

    const sumCell = showSumCol
      ? h("td", {
          class: `at-toy-sumcell eb-mono ${isRowFocus ? "is-row" : ""}`,
          text: kind === "exp" ? nf(res.rowSums[i], 2) : nf(1, 2),
        })
      : null;

    return h(
      "tr",
      { class: isRowFocus ? "is-row" : "" },
      h("th", { scope: "row", class: isRowFocus ? "is-row" : "", text: w }),
      ...cells,
      sumCell,
    );
  });

  return h(
    "div",
    { class: "at-toy-mcard" },
    h("div", { class: "at-toy-mhead" }, h("strong", { text: title }), h("span", { class: "at-toy-msub", text: subtitle })),
    h(
      "div",
      { class: "yo-table-wrap" },
      h(
        "table",
        { class: "yo-table at-toy-mat" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: "" }),
            ...words.map((w, j) => h("th", { scope: "col", class: j === toyAttnState.focusCol ? "is-col" : "", text: w })),
            showSumCol ? h("th", { scope: "col", class: "at-toy-sumhead", text: "Σ" }) : null,
          ),
        ),
        h("tbody", {}, ...rows),
      ),
    ),
  );
}

/** Module-level playback timer so tab hides, language rebuilds and manual interactions always stop playback cleanly. */
let toyPlayTimer: ReturnType<typeof setInterval> | null = null;
let toyPlayOnStop: (() => void) | null = null;
function stopToyAuto(): void {
  if (toyPlayTimer !== null) {
    clearInterval(toyPlayTimer);
    toyPlayTimer = null;
  }
  const cb = toyPlayOnStop;
  toyPlayOnStop = null;
  cb?.();
}
document.addEventListener("tab-shown", (e: Event) => {
  if ((e as CustomEvent).detail !== "theory") stopToyAuto();
});

/** Build the full-width transparent 2D Self-Attention Matrix Studio for Chapter 7 (#a-self). */
export function toyAttentionBridge(): HTMLElement {
  stopToyAuto();
  const inputWrap = h("div", { class: "at-toy-mcard" });
  const outputWrap = h("div", { class: "at-toy-mcard" });
  const svgWrap = h("div", { class: "at-toy-svgcard" });
  const matsWrap = h("div", { class: "at-toy-mats" });
  const inspectorWrap = h("div", { class: "at-toy-inspector", "aria-live": "polite" });

  // Keep references to the 5×2 numeric inputs so typing updates live without losing focus
  let coordInputs: [HTMLInputElement, HTMLInputElement][] = [];
  let inputRows: HTMLTableRowElement[] = [];

  const presetSeg = seg(
    [
      ["concrete", T({ tr: "Betonarme (basınç · beton…)", en: "Concrete (stress · concrete…)" })],
      ["hydraulics", T({ tr: "Hidrolik (basınç · su…)", en: "Hydraulics (pressure · water…)" })],
    ],
    toyAttnState.preset,
    T({ tr: "Örnek cümle", en: "Preset sentence" }),
    (v) => {
      stopToyAuto();
      toyAttnState.preset = v as ToyAttnPresetId;
      rebuildInputTable();
      paintComputed();
    },
  );

  const maskSeg = seg(
    [
      ["unmasked", T({ tr: "Maskesiz (Çift yönlü · BERT)", en: "Unmasked (Bidirectional · BERT)" })],
      ["causal", T({ tr: "Nedensel maske (−∞ · GPT ön izleme)", en: "Causal mask (−∞ · GPT preview)" })],
    ],
    toyAttnState.causal ? "causal" : "unmasked",
    T({ tr: "Dikkat maskesi (Bölüm 8–10 ön izlemesi)", en: "Attention mask (Ch. 8–10 preview)" }),
    (v) => {
      stopToyAuto();
      toyAttnState.causal = v === "causal";
      paintComputed();
    },
  );

  const resetBtn = button(T({ tr: "Sıfırla", en: "Reset" }), () => {
    stopToyAuto();
    toyAttnState.vectors[toyAttnState.preset] = clonePresetVectors(toyAttnState.preset);
    rebuildInputTable();
    paintComputed();
  });

  /** Build the editable 5×2 input matrix X (rebuilt only on preset switch / reset / language rebuild). */
  function rebuildInputTable(): void {
    const words = currentWords();
    const vecs = currentVectors();
    coordInputs = [];
    inputRows = [];

    const tbodyRows = words.map((w, i) => {
      const mkNum = (dim: 0 | 1): HTMLInputElement => {
        const inp = h("input", {
          type: "number",
          class: "at-toy-num",
          step: "0.1",
          min: String(TOY_ATTN_MIN),
          max: String(TOY_ATTN_MAX),
          value: String(vecs[i][dim]),
          "aria-label": `${w} x${dim + 1}`,
        }) as HTMLInputElement;
        inp.addEventListener("focus", () => {
          if (toyAttnState.focusRow !== i) {
            toyAttnState.focusRow = i;
            paintComputed();
          }
        });
        inp.addEventListener("input", () => {
          stopToyAuto();
          const parsed = Number.parseFloat(inp.value);
          if (Number.isFinite(parsed)) {
            vecs[i][dim] = clampCoord(parsed);
            toyAttnState.focusRow = i;
            paintComputed();
          }
        });
        return inp;
      };
      const in0 = mkNum(0);
      const in1 = mkNum(1);
      coordInputs.push([in0, in1]);

      const wordBtn = h("button", {
        type: "button",
        class: "at-toy-rowbtn",
        text: `${i} · ${w}`,
      });
      wordBtn.addEventListener("click", () => {
        stopToyAuto();
        toyAttnState.focusRow = i;
        paintComputed();
      });

      const tr = h(
        "tr",
        { class: i === toyAttnState.focusRow ? "is-row" : "" },
        h("th", { scope: "row" }, wordBtn),
        h("td", {}, in0),
        h("td", {}, in1),
      ) as HTMLTableRowElement;
      inputRows.push(tr);
      return tr;
    });

    inputWrap.replaceChildren(
      h(
        "div",
        { class: "at-toy-mhead" },
        h("strong", { text: T({ tr: "1. Girdi Vektörleri X (5 × 2)", en: "1. Input Vectors X (5 × 2)" }) }),
        h("span", { class: "at-toy-msub", text: T({ tr: "Q = K = V = X · sayıları değiştirin", en: "Q = K = V = X · edit any number" }) }),
      ),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left at-toy-io" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "Kelime", en: "Word" }) }),
              h("th", { scope: "col", text: "x₁" }),
              h("th", { scope: "col", text: "x₂" }),
            ),
          ),
          h("tbody", {}, ...tbodyRows),
        ),
      ),
    );
  }

  /** Recompute and redraw all derived panels without touching the active <input> nodes. */
  function paintComputed(): void {
    const words = currentWords();
    const vecs = currentVectors();
    const res = computeToyAttention(vecs, toyAttnState.causal);
    const i = toyAttnState.focusRow;
    const j = toyAttnState.focusCol;

    resetBtn.disabled = !isModified();
    inputRows.forEach((tr, r) => tr.classList.toggle("is-row", r === i));

    // Sync clamped values if out of range without breaking typing
    for (let r = 0; r < coordInputs.length; r++) {
      for (let d = 0; d < 2; d++) {
        const el = coordInputs[r][d];
        if (document.activeElement !== el) el.value = String(res.X[r][d]);
      }
    }

    const onPickCell = (r: number, c: number) => {
      stopToyAuto();
      toyAttnState.focusRow = r;
      toyAttnState.focusCol = c;
      paintComputed();
    };
    const onPickRow = (r: number) => {
      stopToyAuto();
      toyAttnState.focusRow = r;
      paintComputed();
    };

    // Output Matrix Y = A · V (5 × 2)
    const outRows = words.map((w, r) => {
      const shift = res.shifts[r];
      const frozen = shift < 1e-6;
      const rowBtn = h("button", { type: "button", class: "at-toy-rowbtn", text: `${r} · ${w}` });
      rowBtn.addEventListener("click", () => onPickRow(r));
      return h(
        "tr",
        { class: r === i ? "is-row" : "" },
        h("th", { scope: "row" }, rowBtn),
        h("td", { class: "eb-mono", text: snf(res.outputs[r][0], 3) }),
        h("td", { class: "eb-mono", text: snf(res.outputs[r][1], 3) }),
        h("td", {
          class: `eb-mono at-toy-delta ${frozen ? "is-frozen" : ""}`,
          text: frozen ? T({ tr: "0 (sabit)", en: "0 (fixed)" }) : `Δ ${nf(shift, 2)}`,
        }),
      );
    });
    outputWrap.replaceChildren(
      h(
        "div",
        { class: "at-toy-mhead" },
        h("strong", { text: T({ tr: "5. Yeni Vektörler Y = A · V", en: "5. New Vectors Y = A · V" }) }),
        h("span", { class: "at-toy-msub", text: T({ tr: "bağlamla güncellenmiş çıktı", en: "contextualized output" }) }),
      ),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left at-toy-io" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "Kelime", en: "Word" }) }),
              h("th", { scope: "col", text: "y₁" }),
              h("th", { scope: "col", text: "y₂" }),
              h("th", { scope: "col", text: T({ tr: "Kayma", en: "Shift" }) }),
            ),
          ),
          h("tbody", {}, ...outRows),
        ),
      ),
    );

    // 2D Shift SVG
    svgWrap.replaceChildren(renderShiftSvg(words, res, onPickRow));

    // Three 5×5 intermediate matrices (Scores, Exp + Σ, Softmax A)
    matsWrap.replaceChildren(
      renderMatrixCard({
        title: T({ tr: "2. Ölçekli Skorlar S = QKᵀ / √2", en: "2. Scaled Scores S = QKᵀ / √2" }),
        subtitle: toyAttnState.causal
          ? T({ tr: "j > i için −∞ maskesi", en: "−∞ mask for j > i" })
          : T({ tr: "her çiftin benzerliği", en: "pairwise similarity" }),
        words,
        res,
        kind: "scores",
        onPickCell,
      }),
      renderMatrixCard({
        title: T({ tr: "3. Üstel E = exp(S)", en: "3. Exponentials E = exp(S)" }),
        subtitle: toyAttnState.causal
          ? T({ tr: "exp(−∞) = 0 · satır toplamı Σ", en: "exp(−∞) = 0 · row sum Σ" })
          : T({ tr: "tüm sayılar pozitif · toplam Σ", en: "all positive · row sum Σ" }),
        words,
        res,
        kind: "exp",
        onPickCell,
      }),
      renderMatrixCard({
        title: T({ tr: "4. Softmax A = E / Σ", en: "4. Softmax A = E / Σ" }),
        subtitle: T({ tr: "her satırın toplamı 1,00", en: "every row sums to 1.00" }),
        words,
        res,
        kind: "weights",
        onPickCell,
      }),
    );

    // Live cell-by-cell arithmetic inspector for (i, j)
    const maskedCell = res.masked[i][j];
    const [qi0, qi1] = res.X[i];
    const [kj0, kj1] = res.X[j];
    const dotVal = res.dots[i][j];
    const scoreVal = res.scores[i][j];
    const expVal = res.exps[i][j];
    const sumVal = res.rowSums[i];
    const wVal = res.weights[i][j];
    const [yi0, yi1] = res.outputs[i];

    const step1 = maskedCell
      ? T({
          tr: `1) Skor S[${i},${j}]: sütun j = ${j} > satır i = ${i} olduğu için nedensel maske skoru −∞ yapar (ham iç çarpım ${nf(dotVal, 2)} gizlenir).`,
          en: `1) Score S[${i},${j}]: since column j = ${j} > row i = ${i}, the causal mask overwrites the score with −∞ (raw dot product ${nf(dotVal, 2)} is blocked).`,
        })
      : T({
          tr: `1) Skor S[${i},${j}]: (${nf(qi0, 2)} × ${nf(kj0, 2)} + ${nf(qi1, 2)} × ${nf(kj1, 2)}) / √2 = ${nf(dotVal, 3)} / 1,414 = ${nf(scoreVal, 3)}.`,
          en: `1) Score S[${i},${j}]: (${nf(qi0, 2)} × ${nf(kj0, 2)} + ${nf(qi1, 2)} × ${nf(kj1, 2)}) / √2 = ${nf(dotVal, 3)} / 1.414 = ${nf(scoreVal, 3)}.`,
        });

    const step2 = maskedCell
      ? T({
          tr: `2) Üstel E[${i},${j}] ve Softmax A[${i},${j}]: exp(−∞) = 0 → A[${i},${j}] = 0 / ${nf(sumVal, 3)} = 0,000 (%0,0). Gelecekteki "${words[j]}" kelimesi sıfır pay alır.`,
          en: `2) Exp E[${i},${j}] and Softmax A[${i},${j}]: exp(−∞) = 0 → A[${i},${j}] = 0 / ${nf(sumVal, 3)} = 0.000 (0.0%). Future word "${words[j]}" gets zero weight.`,
        })
      : T({
          tr: `2) Üstel ve Softmax: exp(${nf(scoreVal, 3)}) = ${nf(expVal, 3)}; satır toplamı Σ = ${nf(sumVal, 3)} → ağırlık A[${i},${j}] = ${nf(expVal, 3)} / ${nf(sumVal, 3)} = ${nf(wVal, 3)} (${pct(wVal, 1)}).`,
          en: `2) Exp and Softmax: exp(${nf(scoreVal, 3)}) = ${nf(expVal, 3)}; row sum Σ = ${nf(sumVal, 3)} → weight A[${i},${j}] = ${nf(expVal, 3)} / ${nf(sumVal, 3)} = ${nf(wVal, 3)} (${pct(wVal, 1)}).`,
        });

    const terms0 = words.map((_, col) => `${nf(res.weights[i][col], 2)}·(${snf(res.X[col][0], 2)})`).join(" + ");
    const terms1 = words.map((_, col) => `${nf(res.weights[i][col], 2)}·(${snf(res.X[col][1], 2)})`).join(" + ");
    const step3 = T({
      tr: `3) Çıktı Y["${words[i]}"] = Σ A[${i},k]·X[k]:  y₁ = ${terms0} = ${snf(yi0, 3)}  |  y₂ = ${terms1} = ${snf(yi1, 3)}  (başlangıç X = (${snf(qi0, 2)}; ${snf(qi1, 2)}) → çıktı Y = (${snf(yi0, 3)}; ${snf(yi1, 3)})).`,
      en: `3) Output Y["${words[i]}"] = Σ A[${i},k]·X[k]:  y₁ = ${terms0} = ${snf(yi0, 3)}  |  y₂ = ${terms1} = ${snf(yi1, 3)}  (input X = (${snf(qi0, 2)}, ${snf(qi1, 2)}) → output Y = (${snf(yi0, 3)}, ${snf(yi1, 3)})).`,
    });

    const maskInsight = toyAttnState.causal
      ? T({
          tr: `Nedensel maske açık: 0. kelime ("${words[0]}") sağına bakamadığı için %100 kendine bakar ve vektörü hiç değişmez (${snf(res.X[0][0], 2)}; ${snf(res.X[0][1], 2)}). Son kelime ("${words[4]}") ise tüm geçmişi gördüğü için maskesiz çıktıyla birebir aynıdır.`,
          en: `Causal mask on: word 0 ("${words[0]}") cannot peek ahead, so it attends 100% to itself and stays frozen at (${snf(res.X[0][0], 2)}, ${snf(res.X[0][1], 2)}). The last word ("${words[4]}") sees the entire past, so its output matches the unmasked block identically.`,
        })
      : T({
          tr: `Deneyin: Yukarıdan "Hidrolik" cümlesine geçip aynı "${words[0]}" (${snf(res.X[0][0], 2)}; ${snf(res.X[0][1], 2)}) vektörünün nasıl ters yöne kaydığını görün; sonra "Nedensel maske (−∞ · GPT)" seçeneğine basıp üst üçgenin nasıl 0'a düştüğünü izleyin.`,
          en: `Try it: switch to the "Hydraulics" preset to watch the exact same (${snf(res.X[0][0], 2)}, ${snf(res.X[0][1], 2)}) vector move in the opposite direction, then toggle "Causal mask (−∞ · GPT)" to see the upper triangle collapse to 0.`,
        });

    inspectorWrap.replaceChildren(
      h(
        "div",
        { class: "at-toy-insp-head" },
        h("strong", {
          text: T({
            tr: `Seçili hücre hesabı: satır ${i} ("${words[i]}") → sütun ${j} ("${words[j]}")`,
            en: `Selected cell trace: row ${i} ("${words[i]}") → column ${j} ("${words[j]}")`,
          }),
        }),
        h("span", {
          class: "at-toy-msub",
          text: T({ tr: "Matrislerde herhangi bir hücreye tıklayın", en: "Click any cell in the matrices above" }),
        }),
      ),
      h("p", { class: "at-toy-eq eb-mono", text: step1 }),
      h("p", { class: "at-toy-eq eb-mono", text: step2 }),
      h("p", { class: "at-toy-eq eb-mono", text: step3 }),
      h("p", { class: "at-toy-takeaway", text: maskInsight }),
      h("p", {
        class: "eb-toy-scale-msg",
        text: T({
          tr: "Ölçekleme köprüsü: Burada her çarpımı elle izleyebilmek için Q = K = V = X (d = 2) kullandık. Aşağıdaki 50 boyutlu gerçek modelde ağ ayrı W_Q, W_K, W_V matrisleri öğrenerek asimetrik dikkat desenleri kurar.",
          en: "Scaling bridge: here we used Q = K = V = X (d = 2) so every product is transparent by hand. In the 50D model below, learned W_Q, W_K, W_V matrices make the attention matrix asymmetric and task-specific.",
        }),
      }),
    );
  }

  rebuildInputTable();
  paintComputed();

  const playBtn = h("button", {
    type: "button",
    class: "btn small primary",
    text: T({ tr: "▶ 5 Kelimeyi Oynat", en: "▶ Play 5 Words" }),
  }) as HTMLButtonElement;
  const resetPlayLabel = () => {
    playBtn.textContent = T({ tr: "▶ 5 Kelimeyi Oynat", en: "▶ Play 5 Words" });
  };
  playBtn.addEventListener("click", () => {
    if (toyPlayTimer !== null) {
      stopToyAuto();
      return;
    }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      toyAttnState.focusRow = (toyAttnState.focusRow + 1) % 5;
      paintComputed();
      return;
    }
    toyAttnState.focusRow = 0;
    paintComputed();
    playBtn.textContent = T({ tr: "❚❚ Durdur", en: "❚❚ Pause" });
    toyPlayOnStop = resetPlayLabel;
    toyPlayTimer = setInterval(() => {
      if (!playBtn.isConnected || playBtn.closest("[hidden]")) {
        stopToyAuto();
        return;
      }
      if (toyAttnState.focusRow >= 4) {
        stopToyAuto();
        return;
      }
      toyAttnState.focusRow++;
      paintComputed();
    }, 900);
  });

  return h(
    "div",
    { class: "at-self-bridge", id: "a-self-toy" },
    h(
      "div",
      { class: "eb-toy-head" },
      h("span", {
        class: "eb-toy-kicker",
        text: T({
          tr: "ELLE İZLENEBİLİR MATRİS AKIŞI · 5 KELİME × 2 BOYUT",
          en: "HAND-TRACEABLE MATRIX PIPELINE · 5 WORDS × 2 DIMENSIONS",
        }),
      }),
      h("h3", {
        class: "eb-toy-title",
        text: T({
          tr: "Öz-dikkat adım adım: X → QKᵀ/√2 → exp → Softmax A → Yeni Vektörler A·V",
          en: "Self-attention step by step: X → QKᵀ/√2 → exp → Softmax A → New Vectors A·V",
        }),
      }),
      h("p", {
        class: "eb-toy-lead",
        text: T({
          tr: "50 boyutlu matrisleri elle takip etmek zordur. Burada her kelime yalnızca 2 düzenlenebilir sayıdan oluşur: tüm ara tabloları tek ekranda izleyin, herhangi bir hücreye tıklayıp formülünü görün ve aynı sayılar üzerinde Maskesiz (çift yönlü) ile Nedensel Maskeli (−∞) öz-dikkati kıyaslayın.",
          en: "50-dimensional vectors are hard to verify by hand. Here each word is just 2 editable numbers: watch every intermediate table on one screen, click any cell to inspect its exact arithmetic, and toggle Unmasked (bidirectional) vs. Causal Mask (−∞) on the exact same numbers.",
        }),
      }),
    ),
    h("div", { class: "at-toy-controls" }, presetSeg, maskSeg, playBtn, resetBtn),
    h("div", { class: "at-toy-toprow" }, inputWrap, outputWrap, svgWrap),
    matsWrap,
    inspectorWrap,
  );
}
