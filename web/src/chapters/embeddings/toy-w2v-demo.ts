/**
 * Interactive StatQuest-style 2D Word2Vec visual bridge for Chapter 6 (Theory, section 7).
 *
 * Shows a tiny 8-word, 2-linear-hidden-neuron network side-by-side with a live 2D coordinate plot
 * where each word's point (x, y) is literally its two input-to-hidden weights (w1, w2), plus an
 * instant Skip-gram vs. CBOW switcher on the exact same four civil-engineering sentences.
 */
import { h } from "../../shared/core.js";
import { I18N } from "../../shared/i18n.js";
import {
  cbowExampleFor,
  skipGramTargetsOf,
  TOY_DEFAULT_SEED,
  TOY_MAX_STEPS,
  TOY_SENTENCES,
  TOY_VOCAB,
  ToyWord2Vec,
  type ToyDomain,
  type ToyExample,
  type ToyMode,
} from "../../engines/text/toy-w2v.ts";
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

const lang = (): "tr" | "en" => (I18N.lang === "en" ? "en" : "tr");
const wordLabel = (id: number): string => (lang() === "en" ? TOY_VOCAB[id].en : TOY_VOCAB[id].tr);
const domainColor = (domain: ToyDomain): string => (domain === "struct" ? "var(--series-1)" : "var(--series-2)");

/** Signed compact number formatter for live weights/cosines (e.g. "+0,87" or "−1,67"). */
function snf(v: number, digits = 2): string {
  const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
  const s = nf(Math.abs(rounded), digits);
  return rounded > 0 ? `+${s}` : rounded < 0 ? `−${s}` : s;
}

/** Persistent demo state across TR ↔ EN language switches. */
const toyState = {
  mode: "skipgram" as ToyMode,
  models: {
    skipgram: new ToyWord2Vec("skipgram", TOY_DEFAULT_SEED),
    cbow: new ToyWord2Vec("cbow", TOY_DEFAULT_SEED),
  },
  sgWord: 0, // kolon / column
  cbowSentence: 0, // sentence 0: kolon yük taşır
  cbowTarget: 2, // yük / load (inputs: kolon + taşır)
  timer: null as number | null,
};

function stopTimer(): void {
  if (toyState.timer !== null) {
    window.clearInterval(toyState.timer);
    toyState.timer = null;
  }
}

/** Active training example for the current mode and user selection. */
function activeSelection(): {
  inputs: readonly number[];
  targets: readonly number[];
  sentenceId: number | null;
  cbowEx: ToyExample | null;
} {
  if (toyState.mode === "skipgram") {
    const w = toyState.sgWord;
    const sent = TOY_SENTENCES.find((s) => s.trOrder.includes(w)) ?? TOY_SENTENCES[0];
    return { inputs: [w], targets: skipGramTargetsOf(w), sentenceId: sent.id, cbowEx: null };
  }
  const sent = TOY_SENTENCES[toyState.cbowSentence] ?? TOY_SENTENCES[0];
  const target = sent.trOrder.includes(toyState.cbowTarget) ? toyState.cbowTarget : sent.trOrder[1];
  const inputs = sent.trOrder.filter((id) => id !== target);
  return { inputs, targets: [target], sentenceId: sent.id, cbowEx: { sentenceId: sent.id, inputs, target } };
}

/** Select a word from the network diagram, 2D scatter plot, or weight table. */
function selectWord(wordId: number): void {
  if (toyState.mode === "skipgram") {
    toyState.sgWord = wordId;
  } else {
    const ex = cbowExampleFor(wordId);
    toyState.cbowSentence = ex.sentenceId;
    toyState.cbowTarget = ex.target;
  }
}

/** Draw the 3-layer One-Hot (8) → Linear Hidden (2) → Softmax (8) neural network SVG. */
function renderNetworkSvg(model: ToyWord2Vec, onSelect: (wordId: number) => void): SVGElement {
  const sel = activeSelection();
  const fwd = model.forward(sel.inputs);
  const activeSet = new Set(sel.inputs);
  const targetSet = new Set(sel.targets);

  const W = 500;
  const H = 304;
  const xIn = 94;
  const xHid = 224;
  const xOut = 334;
  const yStart = 52;
  const yGap = 31;
  const yHid = [114, 210];

  const svg = svgEl("svg", {
    class: "eb-toy-svg",
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": T({
      tr: "8 kelimelik one-hot girdi, 2 doğrusal gizli nöron ve 8 softmax çıktıdan oluşan minik word2vec ağı",
      en: "Tiny word2vec network with 8 one-hot inputs, 2 linear hidden neurons, and 8 softmax outputs",
    }),
  });

  // Column headings
  svg.append(
    svgEl(
      "text",
      { x: xIn - 8, y: 18, "text-anchor": "middle", class: "eb-svg-head" },
      T({ tr: "One-Hot Girdi (8)", en: "One-Hot Input (8)" }),
    ),
    svgEl(
      "text",
      { x: xHid, y: 18, "text-anchor": "middle", class: "eb-svg-head" },
      T({ tr: "Doğrusal Gizli (2)", en: "Linear Hidden (2)" }),
    ),
    svgEl(
      "text",
      { x: xHid, y: 31, "text-anchor": "middle", class: "eb-svg-sub" },
      T({ tr: "aktivasyon yok, bias yok", en: "no activation, no bias" }),
    ),
    svgEl(
      "text",
      { x: xOut + 36, y: 18, "text-anchor": "middle", class: "eb-svg-head" },
      T({ tr: "Softmax Çıktı (8)", en: "Softmax Output (8)" }),
    ),
  );

  // Layer 1 edges: Input -> Hidden (background inactive edges first)
  const edgesInBg = svgEl("g");
  const edgesInFg = svgEl("g");
  for (let i = 0; i < TOY_VOCAB.length; i++) {
    const y0 = yStart + i * yGap;
    const isActive = activeSet.has(i);
    const col = domainColor(TOY_VOCAB[i].domain);
    for (let j = 0; j < 2; j++) {
      const line = svgEl("line", {
        x1: xIn + 11,
        y1: y0,
        x2: xHid - 24,
        y2: yHid[j],
        stroke: isActive ? col : "var(--axis)",
        "stroke-width": isActive ? 2.6 : 0.9,
        "stroke-opacity": isActive ? 0.95 : 0.14,
      });
      (isActive ? edgesInFg : edgesInBg).append(line);
    }
  }
  svg.append(edgesInBg);

  // Layer 2 edges: Hidden -> Output (U weights)
  const edgesOut = svgEl("g");
  const maxU = Math.max(0.5, ...model.U.flat().map(Math.abs));
  for (let k = 0; k < TOY_VOCAB.length; k++) {
    const y1 = yStart + k * yGap;
    const isTarget = targetSet.has(k);
    for (let j = 0; j < 2; j++) {
      const w = model.U[k][j];
      const norm = Math.min(1, Math.abs(w) / maxU);
      edgesOut.append(
        svgEl("line", {
          x1: xHid + 24,
          y1: yHid[j],
          x2: xOut - 10,
          y2: y1,
          stroke: isTarget ? domainColor(TOY_VOCAB[k].domain) : w >= 0 ? "var(--series-1)" : "var(--muted)",
          "stroke-width": isTarget ? 1.8 + norm * 1.1 : 0.8 + norm * 0.6,
          "stroke-opacity": isTarget ? 0.72 : 0.14 + norm * 0.12,
        }),
      );
    }
  }
  svg.append(edgesOut, edgesInFg);

  // Active weight value pills on the active Input -> Hidden wires (Skip-gram: show exact w1, w2!)
  if (sel.inputs.length === 1) {
    const idx = sel.inputs[0];
    const y0 = yStart + idx * yGap;
    const col = domainColor(TOY_VOCAB[idx].domain);
    const [w1, w2] = model.E[idx];
    const pills: [number, number, string][] = [
      [0.54, yHid[0], `w₁ ${snf(w1)}`],
      [0.54, yHid[1], `w₂ ${snf(w2)}`],
    ];
    for (const [t, yDest, label] of pills) {
      const px = xIn + 11 + (xHid - 24 - (xIn + 11)) * t;
      const py = y0 + (yDest - y0) * t;
      const g = svgEl("g", { class: "eb-svg-pill" });
      g.append(
        svgEl("rect", {
          x: px - 30,
          y: py - 9,
          width: 60,
          height: 18,
          rx: 5,
          fill: "var(--surface)",
          stroke: col,
          "stroke-width": 1.3,
        }),
        svgEl("text", { x: px, y: py + 3.5, "text-anchor": "middle", class: "eb-svg-pill-text" }, label),
      );
      svg.append(g);
    }
  } else if (sel.inputs.length === 2) {
    // CBOW badge explaining average of two rows
    const g = svgEl("g");
    g.append(
      svgEl("rect", {
        x: xHid - 46,
        y: 152,
        width: 92,
        height: 20,
        rx: 6,
        fill: "var(--surface-2)",
        stroke: "var(--border)",
        "stroke-width": 1,
      }),
      svgEl("text", { x: xHid, y: 165.5, "text-anchor": "middle", class: "eb-svg-pill-text" }, "½ (vₐ + v_b)"),
    );
    svg.append(g);
  }

  // Input nodes (clickable!)
  for (let i = 0; i < TOY_VOCAB.length; i++) {
    const y = yStart + i * yGap;
    const isActive = activeSet.has(i);
    const col = domainColor(TOY_VOCAB[i].domain);
    const val = isActive ? (sel.inputs.length === 1 ? "1" : "½") : "0";
    const g = svgEl("g", {
      class: `eb-svg-node ${isActive ? "is-active" : ""}`,
      tabindex: "0",
      role: "button",
      "aria-label": T({
        tr: `${wordLabel(i)} kelimesini seç`,
        en: `Select word ${wordLabel(i)}`,
      }),
    });
    g.addEventListener("click", () => onSelect(i));
    g.addEventListener("keydown", (e) => {
      if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") {
        e.preventDefault();
        onSelect(i);
      }
    });
    g.append(
      svgEl("rect", { x: 4, y: y - 13, width: xIn + 10, height: 26, rx: 5, fill: "transparent" }),
      svgEl(
        "text",
        {
          x: xIn - 17,
          y: y + 4,
          "text-anchor": "end",
          class: `eb-svg-word ${isActive ? "is-active" : ""}`,
          fill: isActive ? col : "var(--text-2)",
        },
        wordLabel(i),
      ),
      svgEl("circle", {
        cx: xIn,
        cy: y,
        r: 10.5,
        fill: isActive ? col : "var(--surface)",
        stroke: isActive ? col : "var(--border)",
        "stroke-width": isActive ? 2 : 1.2,
      }),
      svgEl(
        "text",
        {
          x: xIn,
          y: y + 3.5,
          "text-anchor": "middle",
          class: "eb-svg-val",
          fill: isActive ? "#ffffff" : "var(--muted)",
        },
        val,
      ),
    );
    svg.append(g);
  }

  // Hidden linear nodes (h1 = x, h2 = y)
  const hidLabels = [T({ tr: "h₁ = x", en: "h₁ = x" }), T({ tr: "h₂ = y", en: "h₂ = y" })];
  for (let j = 0; j < 2; j++) {
    const y = yHid[j];
    const col = domainColor(TOY_VOCAB[sel.inputs[0]].domain);
    svg.append(
      svgEl("circle", {
        cx: xHid,
        cy: y,
        r: 23,
        fill: "var(--surface)",
        stroke: col,
        "stroke-width": 2.4,
      }),
      svgEl("text", { x: xHid, y: y - 6, "text-anchor": "middle", class: "eb-svg-hid-tag" }, hidLabels[j]),
      svgEl("text", { x: xHid, y: y + 10, "text-anchor": "middle", class: "eb-svg-hid-num" }, snf(fwd.hidden[j])),
    );
  }

  // Output nodes + Softmax probability bars
  const barX = xOut + 66;
  const barMaxW = 58;
  for (let k = 0; k < TOY_VOCAB.length; k++) {
    const y = yStart + k * yGap;
    const p = fwd.probs[k];
    const isTarget = targetSet.has(k);
    const col = domainColor(TOY_VOCAB[k].domain);
    const barW = Math.max(2, p * barMaxW);
    svg.append(
      svgEl("circle", {
        cx: xOut,
        cy: y,
        r: 8.5,
        fill: isTarget ? col : "var(--surface)",
        stroke: isTarget ? col : "var(--border)",
        "stroke-width": isTarget ? 2 : 1.2,
      }),
      ...(isTarget ? [svgEl("text", { x: xOut, y: y + 3.5, "text-anchor": "middle", class: "eb-svg-star" }, "★")] : []),
      svgEl(
        "text",
        {
          x: xOut + 14,
          y: y + 3.5,
          class: `eb-svg-outword ${isTarget ? "is-target" : ""}`,
          fill: isTarget ? "var(--text)" : "var(--text-2)",
        },
        wordLabel(k),
      ),
      svgEl("rect", {
        x: barX,
        y: y - 6,
        width: barMaxW,
        height: 12,
        rx: 3,
        fill: "var(--surface-2)",
      }),
      svgEl("rect", {
        x: barX,
        y: y - 6,
        width: barW.toFixed(1),
        height: 12,
        rx: 3,
        fill: isTarget ? col : "var(--axis)",
        "fill-opacity": isTarget ? 0.9 : 0.45,
      }),
      svgEl(
        "text",
        {
          x: barX + barMaxW + 4,
          y: y + 3.5,
          class: `eb-svg-pct ${isTarget ? "is-target" : ""}`,
        },
        pct(p, 0),
      ),
    );
  }

  // Bottom mini legend inside SVG
  svg.append(
    svgEl(
      "text",
      { x: 10, y: H - 8, class: "eb-svg-foot" },
      toyState.mode === "skipgram"
        ? T({
            tr: "★ gerçek bağlam kelimeleri · satıra tıklayarak girdiyi değiştirin",
            en: "★ true context words · click any input word to inspect its row",
          })
        : T({
            tr: "★ hedef kelime · iki bağlam satırı gizli katmanda ortalanır",
            en: "★ target word · two context rows are averaged in the hidden layer",
          }),
    ),
  );

  return svg;
}

/** Draw the synced 2D Embedding Coordinate Map where each word sits at (x = w1, y = w2). */
function renderMapSvg(model: ToyWord2Vec, onSelect: (wordId: number) => void): SVGElement {
  const sel = activeSelection();
  const fwd = model.forward(sel.inputs);
  const activeSet = new Set(sel.inputs);

  const W = 340;
  const H = 304;
  const padL = 36;
  const padR = 22;
  const padT = 34;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // Smooth symmetric scale bound covering all coordinates & trails
  let maxCoord = 1.65;
  for (const trail of model.trails) {
    for (const [x, y] of trail) {
      maxCoord = Math.max(maxCoord, Math.abs(x) * 1.16, Math.abs(y) * 1.16);
    }
  }
  const bound = Math.ceil(maxCoord * 2) / 2; // nice half-unit bounds (2.0, 2.5, 3.0, ...)
  const sx = (x: number): number => padL + ((x + bound) / (2 * bound)) * plotW;
  const sy = (y: number): number => padT + ((bound - y) / (2 * bound)) * plotH;

  const svg = svgEl("svg", {
    class: "eb-toy-svg",
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": T({
      tr: "Her kelimenin giriş ağırlıkları (w1, w2) ile çizilmiş 2 boyutlu gömme haritası",
      en: "2D embedding map plotting every word directly at its input weights (w1, w2)",
    }),
  });

  // Title
  svg.append(
    svgEl(
      "text",
      { x: W / 2, y: 18, "text-anchor": "middle", class: "eb-svg-head" },
      T({ tr: "2B Gömme Haritası: nokta = (w₁, w₂)", en: "2D Embedding Map: point = (w₁, w₂)" }),
    ),
  );

  // Plot frame & zero axes
  const ox = sx(0);
  const oy = sy(0);
  svg.append(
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
    // Axis labels
    svgEl("text", { x: padL + plotW - 4, y: oy - 5, "text-anchor": "end", class: "eb-svg-axis" }, "x = w₁"),
    svgEl("text", { x: ox + 5, y: padT + 12, class: "eb-svg-axis" }, "y = w₂"),
    // Corner ticks
    svgEl("text", { x: padL + 2, y: padT + plotH + 13, class: "eb-svg-axis" }, `−${nf(bound, 1)}`),
    svgEl("text", { x: ox, y: padT + plotH + 13, "text-anchor": "middle", class: "eb-svg-axis" }, "0"),
    svgEl("text", { x: padL + plotW - 2, y: padT + plotH + 13, "text-anchor": "end", class: "eb-svg-axis" }, `+${nf(bound, 1)}`),
    svgEl("text", { x: padL - 5, y: padT + 6, "text-anchor": "end", class: "eb-svg-axis" }, `+${nf(bound, 1)}`),
    svgEl("text", { x: padL - 5, y: padT + plotH, "text-anchor": "end", class: "eb-svg-axis" }, `−${nf(bound, 1)}`),
  );

  // Motion trails from Step 0 (○) to current Step (●)
  for (let i = 0; i < TOY_VOCAB.length; i++) {
    const tr = model.trails[i];
    if (tr.length < 2) continue;
    const col = domainColor(TOY_VOCAB[i].domain);
    const isActive = activeSet.has(i);
    const pts = tr.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ");
    svg.append(
      svgEl("polyline", {
        points: pts,
        fill: "none",
        stroke: col,
        "stroke-width": isActive ? 2 : 1.15,
        "stroke-opacity": isActive ? 0.72 : 0.25,
        "stroke-dasharray": isActive ? "none" : "3 3",
      }),
      // Step-0 hollow origin dot
      svgEl("circle", {
        cx: sx(tr[0][0]).toFixed(1),
        cy: sy(tr[0][1]).toFixed(1),
        r: isActive ? 3.2 : 2.3,
        fill: "var(--surface)",
        stroke: col,
        "stroke-width": 1.2,
        "stroke-opacity": isActive ? 0.85 : 0.35,
      }),
    );
  }

  // CBOW midpoint visualization: dashed chord between the 2 context words + diamond h
  if (toyState.mode === "cbow" && sel.inputs.length === 2) {
    const [a, b] = sel.inputs;
    const [ax, ay] = model.E[a];
    const [bx, by] = model.E[b];
    const [hx, hy] = fwd.hidden;
    const col = domainColor(TOY_VOCAB[a].domain);
    const hpx = sx(hx);
    const hpy = sy(hy);
    svg.append(
      svgEl("line", {
        x1: sx(ax).toFixed(1),
        y1: sy(ay).toFixed(1),
        x2: sx(bx).toFixed(1),
        y2: sy(by).toFixed(1),
        stroke: col,
        "stroke-width": 1.6,
        "stroke-dasharray": "4 3",
        "stroke-opacity": 0.8,
      }),
      svgEl("polygon", {
        points: `${hpx},${hpy - 6.5} ${hpx + 6.5},${hpy} ${hpx},${hpy + 6.5} ${hpx - 6.5},${hpy}`,
        fill: "var(--surface)",
        stroke: col,
        "stroke-width": 2.2,
      }),
      svgEl("text", { x: hpx + 9, y: hpy + 3.5, class: "eb-svg-hid-tag", fill: col }, "h"),
    );
  }

  // Compute screen positions + tiny pairwise label nudge so converged pairs (kolon/kiriş, kanal/boru) never collide
  const pts = model.E.map(([x, y]) => ({ px: sx(x), py: sy(y) }));
  const lbl = pts.map(({ px, py }, i) => {
    // Default label slightly above-right (or flipped near right/top edge)
    const dx = px > padL + plotW - 58 ? -10 : 10;
    const dy = py < padT + 22 ? 15 : -9;
    return { x: px + dx, y: py + dy, anchor: dx < 0 ? "end" : "start", i };
  });
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < lbl.length; i++) {
      for (let j = i + 1; j < lbl.length; j++) {
        const dx = lbl[i].x - lbl[j].x;
        const dy = lbl[i].y - lbl[j].y;
        if (Math.abs(dx) < 42 && Math.abs(dy) < 14) {
          const push = dy === 0 ? (i < j ? -8 : 8) : dy < 0 ? -6 : 6;
          lbl[i].y = Math.max(padT + 12, Math.min(padT + plotH - 6, lbl[i].y + push));
          lbl[j].y = Math.max(padT + 12, Math.min(padT + plotH - 6, lbl[j].y - push));
        }
      }
    }
  }

  // Draw dots + labels (active on top)
  const order = [...Array(TOY_VOCAB.length).keys()].sort((a, b) => Number(activeSet.has(a)) - Number(activeSet.has(b)));
  for (const i of order) {
    const { px, py } = pts[i];
    const isActive = activeSet.has(i);
    const col = domainColor(TOY_VOCAB[i].domain);
    const g = svgEl("g", {
      class: `eb-svg-node ${isActive ? "is-active" : ""}`,
      tabindex: "0",
      role: "button",
      "aria-label": `${wordLabel(i)} (${snf(model.E[i][0])}, ${snf(model.E[i][1])})`,
    });
    g.addEventListener("click", () => onSelect(i));
    g.addEventListener("keydown", (e) => {
      if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") {
        e.preventDefault();
        onSelect(i);
      }
    });
    if (isActive) {
      g.append(
        svgEl("circle", {
          cx: px.toFixed(1),
          cy: py.toFixed(1),
          r: 11,
          fill: col,
          "fill-opacity": 0.16,
          stroke: col,
          "stroke-width": 1.6,
        }),
      );
    }
    g.append(
      svgEl("circle", {
        cx: px.toFixed(1),
        cy: py.toFixed(1),
        r: isActive ? 6.2 : 5,
        fill: col,
        stroke: "var(--surface)",
        "stroke-width": 1.6,
      }),
      svgEl(
        "text",
        {
          x: lbl[i].x.toFixed(1),
          y: lbl[i].y.toFixed(1),
          "text-anchor": lbl[i].anchor,
          class: `eb-svg-maplbl ${isActive ? "is-active" : ""}`,
          fill: isActive ? "var(--text)" : "var(--text-2)",
        },
        wordLabel(i),
      ),
    );
    svg.append(g);
  }

  // Bottom legend inside map SVG
  svg.append(
    svgEl("circle", { cx: 18, cy: H - 11, r: 4, fill: "var(--series-1)" }),
    svgEl("text", { x: 26, y: H - 7.5, class: "eb-svg-foot" }, T({ tr: "Yapı", en: "Structural" })),
    svgEl("circle", { cx: 88, cy: H - 11, r: 4, fill: "var(--series-2)" }),
    svgEl("text", { x: 96, y: H - 7.5, class: "eb-svg-foot" }, T({ tr: "Hidrolik", en: "Hydraulics" })),
    svgEl("circle", { cx: 168, cy: H - 11, r: 3.2, fill: "var(--surface)", stroke: "var(--muted)", "stroke-width": 1.2 }),
    svgEl("text", { x: 176, y: H - 7.5, class: "eb-svg-foot" }, T({ tr: "Adım 0 başlangıç", en: "Step 0 start" })),
  );

  return svg;
}

/** Build the full-width StatQuest-style 2D Word2Vec visual bridge widget. */
export function toyW2vBridge(): HTMLElement {
  // Always stop any leftover playback timer when theory rebuilds on lang-change
  stopTimer();

  const netHost = h("div", { class: "eb-toy-panel" });
  const mapHost = h("div", { class: "eb-toy-panel" });
  const sentHost = h("div", { class: "eb-toy-sents" });
  const metricsHost = h("div", { class: "eb-toy-metrics" });
  const tableHost = h("div", { class: "yo-table-wrap eb-toy-ewrap" });
  const noteHost = h("div", { class: "eb-toy-note", "aria-live": "polite" });
  const controlsHost = h("div", { class: "eb-toy-controls" });

  const currentModel = (): ToyWord2Vec => toyState.models[toyState.mode];

  // Mode toggle: Skip-gram vs CBOW
  const modeSeg = seg(
    [
      ["skipgram", T({ tr: "Skip-gram (1 → bağlam)", en: "Skip-gram (1 → context)" })],
      ["cbow", T({ tr: "CBOW (bağlam → 1)", en: "CBOW (context → 1)" })],
    ],
    toyState.mode,
    T({ tr: "Word2Vec mimarisi", en: "Word2Vec architecture" }),
    (v) => {
      stopTimer();
      toyState.mode = v as ToyMode;
      draw();
    },
  );

  // Playback & step buttons (carefully named so they never collide with #e-w2v's corpus "Eğit"/"Train" button)
  const playBtn = button(T({ tr: "▶ Oynat", en: "▶ Play" }), () => {
    if (toyState.timer !== null) {
      stopTimer();
      draw();
    } else {
      startPlay();
    }
  });
  playBtn.classList.add("primary");

  const step1Btn = button(T({ tr: "+1 adım", en: "+1 step" }), () => {
    stopTimer();
    currentModel().step(1);
    draw();
  });
  const step10Btn = button(T({ tr: "+10 adım", en: "+10 steps" }), () => {
    stopTimer();
    currentModel().step(10);
    draw();
  });
  const step50Btn = button(T({ tr: "+50 adım", en: "+50 steps" }), () => {
    stopTimer();
    currentModel().step(50);
    draw();
  });
  const resetBtn = button(T({ tr: "Sıfırla", en: "Reset" }), () => {
    stopTimer();
    currentModel().reset();
    draw();
  });

  controlsHost.append(modeSeg, h("div", { class: "eb-toy-stepbtns" }, playBtn, step1Btn, step10Btn, step50Btn, resetBtn));

  const host = h(
    "div",
    { class: "eb-w2v-bridge", id: "e-w2v-toy" },
    h(
      "div",
      { class: "eb-toy-head" },
      h("span", {
        class: "eb-toy-kicker",
        text: T({
          tr: "GÖRSEL SEZGİ KÖPRÜSÜ · 8 KELİME, 2 DOĞRUSAL NÖRON",
          en: "VISUAL INTUITION BRIDGE · 8 WORDS, 2 LINEAR NEURONS",
        }),
      }),
      h("h3", {
        class: "eb-toy-title",
        text: T({
          tr: "Ağırlıklar nasıl 2B koordinata dönüşür? (One-Hot → 2 Gizli Nöron → Softmax)",
          en: "How weights become 2D coordinates (One-Hot → 2 Hidden Neurons → Softmax)",
        }),
      }),
      h("p", {
        class: "eb-toy-lead",
        text: T({
          tr: "Bölüm 2'deki doğrusal katmanı hatırlayın: 8 kelimelik one-hot vektörünü aktivasyonsuz 2 gizli nörona bağlarsanız, her kelimenin iki giriş ağırlığı (w₁, w₂) doğrudan 2B haritadaki (x, y) koordinatı olur. Aşağıdaki 4 cümlede kolon ile kiriş (ve kanal ile boru) hiç aynı cümlede geçmez — ama aynı bağlamları paylaştıkları için ağırlıkları adım adım üst üste yapışır.",
          en: "Recall Chapter 2's linear layer: wire an 8-word one-hot input into 2 hidden neurons with no activation, and each word's two input weights (w₁, w₂) literally become its (x, y) coordinates on the 2D map. In the 4 sentences below, column and beam (and channel and pipe) never share a sentence — yet predicting the same contexts pulls their weights together.",
        }),
      }),
    ),
    controlsHost,
    sentHost,
    h("div", { class: "eb-toy-stage" }, netHost, mapHost),
    metricsHost,
    h("div", { class: "eb-toy-bottom" }, tableHost, noteHost),
  );

  function startPlay(): void {
    const model = currentModel();
    if (model.stepCount >= TOY_MAX_STEPS) model.reset();
    stopTimer();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      model.step(TOY_MAX_STEPS - model.stepCount);
      draw();
      return;
    }
    toyState.timer = window.setInterval(() => {
      if (!host.isConnected || host.closest("[hidden]")) {
        stopTimer();
        return;
      }
      const m = currentModel();
      m.step(2);
      if (m.stepCount >= TOY_MAX_STEPS) stopTimer();
      draw();
    }, 90);
    draw();
  }

  function draw(): void {
    const model = currentModel();
    const m = model.metrics();
    const sel = activeSelection();
    const activeSet = new Set(sel.inputs);
    const targetSet = new Set(sel.targets);
    const done = m.step >= TOY_MAX_STEPS;

    // 1. Update playback/step buttons
    playBtn.textContent =
      toyState.timer !== null
        ? T({ tr: "⏸ Duraklat", en: "⏸ Pause" })
        : done
          ? T({ tr: "↻ Baştan oynat", en: "↻ Replay" })
          : T({ tr: "▶ Oynat", en: "▶ Play" });
    step1Btn.disabled = done;
    step10Btn.disabled = done;
    step50Btn.disabled = done;
    resetBtn.disabled = m.step === 0 && toyState.timer === null;

    // 2. Render clickable 4-sentence mini-corpus bar
    sentHost.replaceChildren(
      h("span", { class: "eb-toy-sents-lbl", text: T({ tr: "Mini derlem (4 cümle):", en: "Mini corpus (4 sentences):" }) }),
      ...TOY_SENTENCES.map((s) => {
        const order = lang() === "en" ? s.enOrder : s.trOrder;
        const isMatched = toyState.mode === "skipgram" ? order.includes(toyState.sgWord) : s.id === toyState.cbowSentence;
        return h(
          "div",
          { class: `eb-toy-sent ${s.domain} ${isMatched ? "is-match" : ""}` },
          ...order.map((wid) => {
            const isIn = isMatched && activeSet.has(wid);
            const isOut = isMatched && targetSet.has(wid);
            const btn = h("button", {
              type: "button",
              class: `eb-toy-wchip ${isIn ? "is-in" : isOut ? "is-out" : ""}`,
              "aria-pressed": String(isIn || (toyState.mode === "cbow" && isOut)),
              title:
                toyState.mode === "skipgram"
                  ? T({ tr: "Girdi kelimesi yap", en: "Use as input word" })
                  : T({ tr: "Bu cümlede hedef kelime yap", en: "Predict this word from the other two" }),
              text: wordLabel(wid) + (isOut ? " ★" : ""),
            });
            btn.addEventListener("click", () => {
              if (toyState.mode === "skipgram") {
                toyState.sgWord = wid;
              } else {
                toyState.cbowSentence = s.id;
                toyState.cbowTarget = wid;
              }
              draw();
            });
            return btn;
          }),
        );
      }),
    );

    // 3. Render both synced SVGs
    const onWordClick = (wid: number) => {
      selectWord(wid);
      draw();
    };
    netHost.replaceChildren(renderNetworkSvg(model, onWordClick));
    mapHost.replaceChildren(renderMapSvg(model, onWordClick));

    // 4. Render live metrics pills
    const metricPill = (label: string, value: string, tone: "" | "good" | "warn" | "sep" = "") =>
      h(
        "div",
        { class: `eb-toy-metric ${tone}` },
        h("span", { class: "eb-toy-mlbl", text: label }),
        h("strong", { class: "eb-toy-mval", text: value }),
      );
    metricsHost.replaceChildren(
      metricPill(T({ tr: "Adım", en: "Step" }), `${m.step} / ${TOY_MAX_STEPS}`),
      metricPill(T({ tr: "Kayıp (CE)", en: "Loss (CE)" }), nf(m.loss, 2)),
      metricPill(`cos(${wordLabel(0)}, ${wordLabel(1)})`, snf(m.cosStruct), m.cosStruct > 0.85 ? "good" : m.cosStruct < 0 ? "warn" : ""),
      metricPill(`cos(${wordLabel(4)}, ${wordLabel(5)})`, snf(m.cosHydro), m.cosHydro > 0.85 ? "good" : m.cosHydro < 0 ? "warn" : ""),
      metricPill(`cos(${wordLabel(0)}, ${wordLabel(4)})`, snf(m.cosCross), m.cosCross < -0.4 ? "sep" : m.cosCross > 0.6 ? "warn" : ""),
    );

    // 5. Render live Weight Matrix E (8 × 2) table
    tableHost.replaceChildren(
      h(
        "table",
        { class: "yo-table eb-toy-etable" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: T({ tr: "Kelime (E satırı)", en: "Word (row of E)" }) }),
            h("th", { scope: "col", text: "w₁ (x)" }),
            h("th", { scope: "col", text: "w₂ (y)" }),
          ),
        ),
        h(
          "tbody",
          {},
          ...TOY_VOCAB.map((w) => {
            const isAct = activeSet.has(w.id);
            const tr = h(
              "tr",
              {
                class: `eb-toy-erow ${w.domain} ${isAct ? "is-active" : ""}`,
                tabindex: "0",
                role: "button",
                "aria-label": T({
                  tr: `${wordLabel(w.id)} satırını seç`,
                  en: `Select row for ${wordLabel(w.id)}`,
                }),
              },
              h("th", { scope: "row" }, h("span", { class: `eb-toy-dot ${w.domain}` }), document.createTextNode(wordLabel(w.id))),
              h("td", { class: "eb-mono", text: snf(model.E[w.id][0]) }),
              h("td", { class: "eb-mono", text: snf(model.E[w.id][1]) }),
            );
            tr.addEventListener("click", () => onWordClick(w.id));
            tr.addEventListener("keydown", (e: Event) => {
              if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") {
                e.preventDefault();
                onWordClick(w.id);
              }
            });
            return tr;
          }),
        ),
      ),
    );

    // 6. Render adaptive pedagogical narration + Skip-gram vs CBOW distinction
    const activeNames = sel.inputs.map(wordLabel).join(" + ");
    const targetNames = sel.targets.map(wordLabel).join(", ");
    const fwd = model.forward(sel.inputs);
    const targetProbSum = sel.targets.reduce((acc, tid) => acc + fwd.probs[tid], 0);
    const stageMsg =
      m.step === 0
        ? T({
            tr: `Adım 0 (rastgele başlangıç): "${wordLabel(0)}" ile "${wordLabel(4)}" neredeyse üst üste (cos ${snf(m.cosCross)}), "${wordLabel(4)}" ile "${wordLabel(5)}" ise zıt taraflarda (cos ${snf(m.cosHydro)}). Oynat'a veya +10 adım'a basın ve ağırlıkların nasıl ayrıştığını izleyin.`,
            en: `Step 0 (random start): "${wordLabel(0)}" and "${wordLabel(4)}" accidentally start on top of each other (cos ${snf(m.cosCross)}), while "${wordLabel(4)}" and "${wordLabel(5)}" are opposite (cos ${snf(m.cosHydro)}). Press Play or +10 steps to watch gradient descent organize the plane.`,
          })
        : m.step < 30
          ? T({
              tr: `Adım ${m.step}: Gradyan inişi her adımda E tablosunun 2 ağırlığını güncelliyor. Aynı bağlamları paylaşan "${wordLabel(0)}" ve "${wordLabel(1)}" birbirine yaklaşmaya başladı (cos ${snf(m.cosStruct)}).`,
              en: `Step ${m.step}: Gradient descent updates the 2 weights of table E at every step. Sharing the same context pulls "${wordLabel(0)}" and "${wordLabel(1)}" toward each other (cos ${snf(m.cosStruct)}).`,
            })
          : T({
              tr: `Adım ${m.step}: Hiçbir cümlede yan yana gelmeyen "${wordLabel(0)}" ile "${wordLabel(1)}" (cos ${snf(m.cosStruct)}) ve "${wordLabel(4)}" ile "${wordLabel(5)}" (cos ${snf(m.cosHydro)}) artık neredeyse aynı koordinatlarda! Yapı ve hidrolik kümeleri karşı taraflara ayrıldı (cos ${snf(m.cosCross)}).`,
              en: `Step ${m.step}: Even though they never appear in the same sentence, "${wordLabel(0)}" & "${wordLabel(1)}" (cos ${snf(m.cosStruct)}) and "${wordLabel(4)}" & "${wordLabel(5)}" (cos ${snf(m.cosHydro)}) now share nearly identical coordinates, while structural and hydraulic words sit on opposite sides (cos ${snf(m.cosCross)}).`,
            });

    const modeMsg =
      toyState.mode === "skipgram"
        ? T({
            tr: `Skip-gram (1 → bağlam): "${activeNames}" one-hot vektörü E matrisiyle çarpılınca yalnızca kendi satırını seçer: h = (${snf(fwd.hidden[0])}, ${snf(fwd.hidden[1])}). Çıktı Softmax'ı gerçek komşulara (${targetNames}) toplam ${pct(targetProbSum, 0)} olasılık veriyor.`,
            en: `Skip-gram (1 → context): multiplying the one-hot vector for "${activeNames}" by E simply copies its row: h = (${snf(fwd.hidden[0])}, ${snf(fwd.hidden[1])}). Softmax puts ${pct(targetProbSum, 0)} total probability on its true neighbours (${targetNames}).`,
          })
        : T({
            tr: `CBOW (bağlam → 1): İki bağlam kelimesinin (${activeNames}) vektörleri gizli katmanda ortalanır — haritadaki ◇ h elması tam ortaları: (${snf(fwd.hidden[0])}, ${snf(fwd.hidden[1])}). Softmax, ortadaki hedef "${targetNames}" için ${pct(targetProbSum, 0)} olasılık üretiyor.`,
            en: `CBOW (context → 1): the two context rows (${activeNames}) are averaged in the hidden layer — the ◇ h diamond on the map sits at their exact midpoint (${snf(fwd.hidden[0])}, ${snf(fwd.hidden[1])}). Softmax assigns ${pct(targetProbSum, 0)} probability to the target "${targetNames}".`,
          });

    noteHost.replaceChildren(
      h("p", { class: "eb-toy-stage-msg", text: stageMsg }),
      h("p", { class: "eb-toy-mode-msg", text: modeMsg }),
      h("p", {
        class: "eb-toy-scale-msg",
        text: T({
          tr: "Ölçekleme köprüsü: Burada 8 kelimelik tam Softmax ucuz. Aşağıda sözlük 6.775 kelimeye, gizli nöron sayısı 50'ye çıktığında tam Softmax yerine Negatif Örnekleme kullanacağız.",
          en: "Scaling bridge: here full Softmax over 8 words is cheap. Below, when the vocabulary grows to 6,775 words and 50 hidden neurons, we replace full Softmax with Negative Sampling.",
        }),
      }),
    );
  }

  draw();
  return host;
}
