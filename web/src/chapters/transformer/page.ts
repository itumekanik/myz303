/**
 * Chapter 8, the Transformer: what its tabs share. The tabs; the data (the GPT and the ViT that Transformer_Corpus.py
 * and ViT_MNIST.py trained, chapter 6's corpus as streams of tokens, a trigram model counted on the training text,
 * chapter 3's MNIST test digits), loaded once and in slices; and the drawings: tokens as chips, a list of candidates
 * with bars, a heat map of weights.
 */
import { TABS } from "../../shared/page.ts";
import { h } from "../../shared/core.js";
import { loadData, unpack, type Packed } from "../../engines/data.ts";
import { runSliced } from "../../engines/run.ts";
import { loadCorpus } from "../../engines/text/corpus.ts";
import type { Doc } from "../../engines/text/text.ts";
import { streamsWithSteps, type Data } from "../../engines/transformer/corpus.ts";
import { gptOf, loadTransformer, vitOf, type Gpt, type TransformerFile } from "../../engines/transformer/data.ts";
import { NGram } from "../../engines/transformer/ngram.ts";
import { SPACE } from "../../engines/transformer/tokens.ts";
import type { VitWeights } from "../../engines/transformer/vit.ts";
import { color, pcs, pct, T } from "../../shared/plots.ts";

export * from "../../shared/plots.ts";
import { onThemeChange } from "../../shared/ui.ts";
export { keepFocus } from "../../shared/ui.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  generate: { tab: "#tab-generate", panel: "#panel-generate", hash: "#uretim" },
  chat: { tab: "#tab-chat", panel: "#panel-chat", hash: "#sohbet" },
  layers: { tab: "#tab-layers", panel: "#panel-layers", hash: "#katmanlar" },
  train: { tab: "#tab-train", panel: "#panel-train", hash: "#egitim" },
  vit: { tab: "#tab-vit", panel: "#panel-vit", hash: "#vit" },
  inside: { tab: "#tab-inside", panel: "#panel-inside", hash: "#ic-yapi" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

/** Beginnings to write from: one per branch family, and one that asks for a number (made up: see Theory 6). */
export const PROMPTS = ["Betonarme kirişlerde", "Kanalda akım", "Zemin etüdü", "Şantiyede", "C30 betonda fck ="];

/** Example sentences written for the chapter (they are not in the corpus, so the GPT never trained on them), for the Layers and Inside tabs. */
export const EXAMPLES = [
  "Betonarme bir kirişte çekme kuvvetini donatı taşır, beton ise basınç bölgesinde çalışır.",
  "Kanalda akım nehir rejimindeyse Froude sayısı birden küçüktür.",
  "Kazı sırasında yeraltı suyu çıkarsa şev stabilitesi yeniden kontrol edilir.",
];

// =====================================================================
// The data, loaded once
// =====================================================================
export interface Lab {
  docs: Doc[];
  file: TransformerFile;
  gpt: Gpt;
  /** the corpus as streams of the GPT's tokens: training, validation, test (as Python cut them) */
  data: Data;
  /** the trigram model counted on the training stream */
  trigram: NGram;
}

let gptPromise: Promise<{ file: TransformerFile; gpt: Gpt }> | null = null;

/** This chapter's file and its GPT, made once (the Coding and Practice tabs need no corpus). */
export function gptLab(): Promise<{ file: TransformerFile; gpt: Gpt }> {
  gptPromise ??= (async () => {
    const file = await loadTransformer();
    return { file, gpt: await gptOf(file.gpt) };
  })();
  gptPromise.catch(() => (gptPromise = null));
  return gptPromise;
}

let labPromise: Promise<Lab> | null = null;

/** The GPT, the corpus as tokens and the trigram model: chapter 6's corpus and this chapter's file (about 2.8 MB). */
export function lab(): Promise<Lab> {
  labPromise ??= (async () => {
    const [corpus, { file, gpt }] = await Promise.all([loadCorpus(), gptLab()]);
    const data = (await runSliced(streamsWithSteps(corpus.docs, gpt.tok)))!;
    const trigram = (await runSliced(NGram.build(data.train, gpt.tok.vocab.length, 3)))!;
    return { docs: corpus.docs, file, gpt, data, trigram };
  })();
  labPromise.catch(() => (labPromise = null)); // a file that failed to load is tried again next time
  return labPromise;
}

/** Runs once the data is there; shows an error in `host` if a file cannot be read. */
export function withLab(host: HTMLElement, use: (l: Lab) => void): void {
  lab().then(use, (e: Error) => host.replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })));
}

export interface VitLab {
  file: TransformerFile;
  vit: VitWeights;
  /** MNIST's 10,000 test digits (784 bytes each) and their labels */
  pixels: Uint8Array;
  labels: Uint8Array;
}

let vitPromise: Promise<VitLab> | null = null;

/** The ViT and chapter 3's MNIST test digits (another 2.2 MB, only for the ViT tab). */
export function vitLab(): Promise<VitLab> {
  vitPromise ??= (async () => {
    const [file, mnist] = await Promise.all([loadTransformer(), loadData<{ images: Packed; labels: Packed }>("mnist-test")]);
    const [images, labels] = await Promise.all([unpack(mnist.images), unpack(mnist.labels)]);
    const count = new DataView(labels.buffer, labels.byteOffset).getUint32(4);
    return { file, vit: await vitOf(file.vit), pixels: images.subarray(16, 16 + count * 784), labels: labels.subarray(8, 8 + count) };
  })();
  vitPromise.catch(() => (vitPromise = null));
  return vitPromise;
}

// =====================================================================
// Drawings
// =====================================================================
/** A token as the page shows it: the space it starts with as a middle dot, a line break as ↵. */
export function showToken(t: string): string {
  if (t === "[DOC]" || t === "[?]") return t;
  return t.replaceAll(SPACE, "·").replaceAll("\n", "↵");
}

/**
 * Tokens as chips. `shade` (0 … 1) colours a chip (one hue, light to dark), `note` is its tooltip, `cls` adds
 * classes (prompt, chosen, right …); `onPick` makes them buttons that keep their focus across redraws.
 */
export function tokenChips(
  pieces: readonly string[],
  o: {
    label: string;
    shade?: (i: number) => number | null;
    note?: (i: number) => string;
    cls?: (i: number) => string;
    selected?: number | null;
    onPick?: (i: number) => void;
    focus?: string;
  },
): HTMLElement {
  const box = h("div", { class: "tf-tokens", role: o.onPick ? "group" : "list", "aria-label": o.label });
  pieces.forEach((p, i) => {
    const shade = o.shade?.(i) ?? null;
    const attrs: Record<string, string | null> = {
      class: ["tf-tok", o.cls?.(i) ?? "", i === o.selected ? "selected" : "", shade !== null ? "shaded" : ""].filter(Boolean).join(" "),
      style: shade !== null ? `--w: ${Math.round(Math.max(0, Math.min(1, shade)) * 100)}%` : null,
      title: o.note ? o.note(i) : showToken(p),
    };
    const text = h("span", { class: "tf-tok-text", text: showToken(p) });
    if (o.onPick) {
      const b = h(
        "button",
        { type: "button", ...attrs, "aria-pressed": String(i === o.selected), "data-focus": o.focus ? `${o.focus}-${i}` : null },
        text,
      );
      b.addEventListener("click", () => o.onPick!(i));
      box.append(b);
    } else box.append(h("span", { role: "listitem", ...attrs }, text));
  });
  return box;
}

/**
 * Candidates for the next token with bars; `chosen` is marked (the token that was written). When the chosen token is
 * not among them, `far` adds it after a gap, with its place among all the candidates (rank 0 is the first).
 */
export function candidateList(
  list: { id: number; p: number }[],
  vocab: readonly string[],
  chosen?: number | null,
  far?: { id: number; p: number; rank: number } | null,
): HTMLElement {
  const top = Math.max(...list.map((g) => g.p), 1e-9);
  const row = (g: { id: number; p: number }, tick: string | null): HTMLElement =>
    h(
      "li",
      { class: tick ? "chosen" : null },
      h("span", { class: "tf-cand-tok", text: showToken(vocab[g.id]) }),
      h(
        "span",
        { class: "eb-bar eb-bar-small", "aria-hidden": "true" },
        h("span", { class: "eb-bar-fill", style: `width: ${Math.max(2, Math.min(100, (100 * g.p) / top))}%` }),
      ),
      h("span", { class: "eb-num", text: g.p < 0.001 ? T({ tr: "<%0,1", en: "<0.1%" }) : pct(g.p, 1) }),
      tick ? h("span", { class: "tf-tick", text: tick }) : null,
    );
  const rows = list.map((g) => row(g, g.id === chosen ? T({ tr: "✓ yazılan", en: "✓ written" }) : null));
  if (far && !list.some((g) => g.id === far.id))
    rows.push(
      h("li", { class: "tf-gap", "aria-hidden": "true", text: "…" }),
      row(far, T({ tr: `✓ yazılan: ${far.rank + 1}. aday`, en: `✓ written: candidate ${far.rank + 1}` })),
    );
  return h("ol", { class: "tf-cands" }, ...rows);
}

/** The k most likely tokens of a probability vector, the most likely first (ties: the smaller number). */
export function topK(p: ArrayLike<number>, k: number): { id: number; p: number }[] {
  const best: { id: number; p: number }[] = [];
  for (let u = 0; u < p.length; u++) {
    if (best.length === k && p[u] <= best[k - 1].p) continue;
    let at = best.length;
    while (at > 0 && best[at - 1].p < p[u]) at--;
    best.splice(at, 0, { id: u, p: p[u] });
    if (best.length > k) best.pop();
  }
  return best;
}

/**
 * A heat map of weights on a canvas (rows × cols, values 0 … 1): one hue from the page's background to the series
 * colour. `cell` is the size of a cell in CSS pixels.
 */
export function heatCanvas(
  values: ArrayLike<number>,
  rows: number,
  cols: number,
  o: { label: string; cell?: number; max?: number },
): HTMLCanvasElement {
  const cell = o.cell ?? 8;
  const canvas = h("canvas", { class: "tf-heat", role: "img", "aria-label": o.label }) as HTMLCanvasElement;
  canvas.width = cols * cell;
  canvas.height = rows * cell;
  canvas.style.width = `${cols * cell}px`;
  canvas.style.height = `${rows * cell}px`;
  const draw = () => paintHeat(canvas, values, rows, cols, cell, o.max ?? 1);
  draw();
  onThemeChange(canvas, draw); // the background is the page's surface colour
  return canvas;
}

export function paintHeat(canvas: HTMLCanvasElement, values: ArrayLike<number>, rows: number, cols: number, cell: number, max = 1): void {
  const ctx = canvas.getContext("2d")!;
  const ink = color("--series-1");
  const bg = color("--surface") || "#fff";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ink;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const v = Math.max(0, Math.min(1, values[r * cols + c] / max));
      if (v <= 0) continue;
      ctx.globalAlpha = v;
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }
  ctx.globalAlpha = 1;
}

export { pcs };
