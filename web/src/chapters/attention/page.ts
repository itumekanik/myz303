/**
 * Chapter 7, the attention mechanism: what its tabs share. The tabs; the data (chapter 6's corpus and word2vec,
 * the three models Attention_Corpus.py trained), loaded once; a sentence typed by hand as word numbers; and the
 * drawings of attention: a sentence whose words are shaded by a weight, a matrix of weights, a list of guesses.
 * The plots and controls come from shared/plots.ts and are passed on from here.
 */
import { TABS } from "../../shared/page.ts";
import { h } from "../../shared/core.js";
import type { Text } from "../../shared/chapters.ts";
import { loadCorpus, loadModels, modelOf } from "../../engines/text/corpus.ts";
import type { Doc } from "../../engines/text/text.ts";
import { loadAttention, MODEL_ORDER, weightsOf, type AttentionFile, type ModelName } from "../../engines/attention/data.ts";
import { forward, scores, softmaxInPlace, topK, type Pass, type Weights } from "../../engines/attention/model.ts";
import { corpusData, encodeText, sentenceRowsSteps, type Data, type Sentence } from "../../engines/attention/sentences.ts";
import { runSliced } from "../../engines/run.ts";
import { nf, pct, T } from "../../shared/plots.ts";
import { focusKey, restoreFocus } from "../../shared/ui.ts";

export * from "../../shared/plots.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  attend: { tab: "#tab-attend", panel: "#panel-attend", hash: "#dikkat" },
  senses: { tab: "#tab-senses", panel: "#panel-senses", hash: "#anlamlar" },
  train: { tab: "#tab-train", panel: "#panel-train", hash: "#egitim" },
  inside: { tab: "#tab-inside", panel: "#panel-inside", hash: "#ic-yapi" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

export { MODEL_ORDER, type ModelName };

export const MODEL_NAMES: Record<ModelName, Text> = {
  attention: { tr: "Dikkat, konumlu", en: "Attention with positions" },
  uniform: { tr: "Eşit ağırlık", en: "Same weight for every word" },
  nopos: { tr: "Dikkat, konumsuz", en: "Attention without positions" },
};

/** The two companions differ from the main model in one thing each. */
export const MODEL_NOTES: Record<ModelName, Text> = {
  attention: { tr: "öğrenilen ağırlıklar, sinüs konum kodları", en: "learned weights, sine position codes" },
  uniform: { tr: "her öbür kelimeye aynı ağırlık (düz ortalama)", en: "every other word the same weight (the plain average)" },
  nopos: { tr: "öğrenilen ağırlıklar, konum yok: sırayı görmez", en: "learned weights, no positions: it does not see the order" },
};

/**
 * Sentences of the 45 test documents (the models were never trained on them), and the word worth hiding: the main model's
 * first guess is right and both companions rank it third or lower (found on all test sentences of 5–13 words).
 */
export const EXAMPLES: { text: string; hide: number; branch: string }[] = [
  { text: "buna güçlü kolon zayıf kiriş denir", hide: 3, branch: "celik" },
  { text: "bir kirişte eğilme momenti m kesitin üst yarısında basınç alt yarısında çekme doğurur", hide: 2, branch: "celik" },
  { text: "gövde kesme kuvvetini taşır başlıklar eğilmeyi", hide: 1, branch: "celik" },
  { text: "problem kritik derinlik froude sayısı ve hidrolik sıçrama", hide: 4, branch: "hidrolik" },
  { text: "sönüm oranı ξ c c cr boyutsuzdur", hide: 0, branch: "deprem" },
  { text: "iki ucu ankastre kirişin sehimi ise basit mesnetli kirişin yalnızca beşte biridir", hide: 6, branch: "celik" },
  { text: "gidiş dönüş fark sınırı bu iş için mm", hide: 1, branch: "olcme" },
  { text: "yürüme yolunda dağınık atık takılma tehlikesi olasılık şiddet", hide: 7, branch: "is-guvenligi" },
  { text: "üç büyüklükten akım ve hız doğrudan ölçülür yoğunluk ise çoğu zaman dolaylı bulunur", hide: 10, branch: "ulastirma-trafik" },
  { text: "narinlik basınç çubuğunun burkulma boyunun atalet yarıçapına oranıdır boyutsuzdur", hide: 4, branch: "mekanik" },
  { text: "yeraltı suyu zeminden geçerken çevresindeki mineralleri çözer", hide: 0, branch: "su-kaynaklari" },
];

// =====================================================================
// The data, loaded once
// =====================================================================
export interface Lab {
  /** the 210 Turkish documents */
  docs: Doc[];
  /** chapter 6's vocabulary (6,775 words) and how often each occurs in the corpus */
  vocab: string[];
  counts: number[];
  /** chapter 6's word2vec (seed 0) as the page has it (8 bits per number), V × 50 */
  sgns: Float64Array;
  /** every sentence of the corpus with chapter 6's word numbers, in the order of the documents */
  rows: Sentence[];
  /** the sentences: training, validation (one document per branch), test (chapter 6's 45 documents) */
  data: Data;
  file: AttentionFile;
  models: Record<ModelName, Weights>;
}

let labPromise: Promise<Lab> | null = null;

/** Everything the tabs read: about 4.5 MB of data files (chapter 6's corpus and vectors, and this chapter's models). */
export function lab(): Promise<Lab> {
  labPromise ??= (async () => {
    const [corpus, text, file] = await Promise.all([loadCorpus(), loadModels(), loadAttention()]);
    const sgns = await modelOf(text, "sgns-0");
    const models = {} as Record<ModelName, Weights>;
    for (const name of MODEL_ORDER) models[name] = await weightsOf(file.models[name]);
    if (file.vocab.count !== text.words.length) throw new Error("data/attention-models.js does not match data/text-models.js");
    const rows = (await runSliced(sentenceRowsSteps(corpus.docs, text.words)))!; // a tenth of a second: in slices
    return {
      docs: corpus.docs,
      vocab: text.words,
      counts: text.counts,
      sgns: Float64Array.from(sgns.vectors),
      rows,
      data: corpusData(corpus.docs, text.words, [], undefined, rows),
      file,
      models,
    };
  })();
  labPromise.catch(() => (labPromise = null)); // a file that failed to load is tried again next time
  return labPromise;
}

/** Runs once the data is there; shows an error in `host` if a file cannot be read. */
export function withLab(host: HTMLElement, use: (l: Lab) => void): void {
  lab().then(use, (e: Error) => host.replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })));
}

// =====================================================================
// Sentences typed by hand
// =====================================================================
/** A sentence as words and word numbers (encodeText of the engine, with this page's vocabulary). */
export const encode = (text: string, vocab: readonly string[], index: Map<string, number>, maxLen = 32) =>
  encodeText(text, index, vocab.length, maxLen);

/** The k best words for row i of a pass, with their probabilities. */
export function guesses(w: Weights, pass: Pass, i: number, k = 5): { word: number; p: number }[] {
  const z = scores(w, pass.H, i * w.d);
  softmaxInPlace(z);
  return topK(z, k);
}

/** The probability of word u at row i, and its rank among all words (0: the first guess). */
export function rankOf(w: Weights, pass: Pass, i: number, u: number): { p: number; rank: number } {
  const z = scores(w, pass.H, i * w.d);
  let rank = 0;
  for (const v of z) if (v > z[u]) rank++;
  softmaxInPlace(z);
  return { p: z[u], rank };
}

/** The sentence with word `at` hidden behind [MASK]. */
export function hide(ids: Int32Array, at: number, V: number): Int32Array {
  const x = Int32Array.from(ids);
  x[at] = V + 1;
  return x;
}

export const run = forward;

// =====================================================================
// Drawings
// =====================================================================
/** How a weight is written: in per cent, without decimals (under 1%: "<1"). */
export const pc = (a: number): string => (a < 0.005 ? "<1" : nf(a * 100, 0));
/** The same with its per cent sign, where each language puts it: %12 and 12%. */
export const pcs = (a: number): string => (a < 0.005 ? T({ tr: "<%1", en: "<1%" }) : pct(a, 0));

/**
 * Draws `host` again and puts the keyboard focus back on the control that had it: the same `data-focus` key
 * (sentence chips), the same id, or the same button text in a group of the same name.
 */
export function keepFocus(host: Element, redraw: () => void): void {
  const el = document.activeElement as HTMLElement | null;
  const inside = !!el && el !== document.body && host.contains(el);
  const key = inside ? (el!.dataset.focus ?? null) : null;
  const other = inside && !key ? focusKey(host) : null;
  redraw();
  if (key) (host.querySelector(`[data-focus="${CSS.escape(key)}"]`) as HTMLElement | null)?.focus();
  else restoreFocus(host, other);
}

/**
 * A sentence as word chips. With `weights`, every chip is shaded by its weight (one hue, light to dark) and shows
 * it in per cent; `selected` marks the word that looks; `onPick` makes the words buttons.
 */
export function sentenceView(
  ws: readonly string[],
  o: {
    weights?: ArrayLike<number>;
    selected?: number | null;
    hidden?: number | null;
    unknown?: (i: number) => boolean;
    onPick?: (i: number) => void;
    label: string;
    /** with onPick: a name for the chips that survives a redraw (keepFocus finds the same word again) */
    focus?: string;
  },
): HTMLElement {
  const box = h("div", { class: "at-sentence", role: o.onPick ? "group" : "list", "aria-label": o.label });
  ws.forEach((w, i) => {
    const a = o.weights ? o.weights[i] : null;
    const cls = ["at-word", i === o.selected ? "selected" : "", i === o.hidden ? "hidden" : "", o.unknown?.(i) ? "unknown" : ""]
      .filter(Boolean)
      .join(" ");
    const attrs: Record<string, string | null> = {
      class: cls,
      style: a !== null ? `--w: ${Math.round(Math.min(1, a) * 100)}%` : null,
      title: a !== null ? `${w}: ${pcs(a)}` : w,
    };
    const inner = [
      h("span", { class: "at-word-text", text: i === o.hidden ? "[MASK]" : w }),
      a !== null ? h("span", { class: "at-word-w", text: pc(a) }) : null,
    ];
    if (o.onPick) {
      const b = h(
        "button",
        { type: "button", ...attrs, "aria-pressed": String(i === o.selected), "data-focus": o.focus ? `${o.focus}-${i}` : null },
        ...inner,
      );
      b.addEventListener("click", () => o.onPick!(i));
      box.append(b);
    } else box.append(h("span", { role: "listitem", ...attrs }, ...inner));
  });
  return box;
}

/**
 * The weights of one head as a matrix: row i is where word i looks (its weights add up to 1), column j how much
 * the words look at word j. A cell's shade is its weight; the numbers are in per cent.
 */
export function weightMatrix(
  ws: readonly string[],
  A: ArrayLike<number>,
  head: number,
  L: number,
  label: string,
  mark?: number | null,
): HTMLElement {
  const table = h(
    "table",
    { class: "at-matrix", "aria-label": label },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        h("td", { class: "at-corner" }), // a corner, not a header
        ...ws.map((w, j) => h("th", { scope: "col", class: j === mark ? "mark" : null }, h("span", { text: w }))),
      ),
    ),
    h(
      "tbody",
      {},
      ...ws.map((w, i) =>
        h(
          "tr",
          { class: i === mark ? "mark" : null },
          h("th", { scope: "row", text: w }),
          ...ws.map((_, j) => {
            const a = A[(head * L + i) * L + j];
            return h("td", { style: `--w: ${Math.round(a * 100)}%`, title: `${w} → ${ws[j]}: ${pcs(a)}`, text: pc(a) });
          }),
        ),
      ),
    ),
  );
  return h("div", { class: "at-matrix-wrap" }, table);
}

/** A list of guesses with bars; `right` is the hidden word (marked when it is among them). */
export function guessList(list: { word: number; p: number }[], vocab: readonly string[], right?: number | null): HTMLElement {
  const top = Math.max(...list.map((g) => g.p), 1e-9);
  return h(
    "ol",
    { class: "at-guesses" },
    ...list.map((g) =>
      h(
        "li",
        { class: g.word === right ? "right" : null },
        h("span", { class: "at-guess-word", text: vocab[g.word] }),
        h(
          "span",
          { class: "eb-bar eb-bar-small", "aria-hidden": "true" },
          h("span", { class: "eb-bar-fill", style: `width: ${Math.max(2, (100 * g.p) / top)}%` }),
        ),
        h("span", { class: "eb-num", text: pct(g.p, 1) }),
        g.word === right ? h("span", { class: "at-tick", text: T({ tr: "✓ gizlenen kelime", en: "✓ the hidden word" }) }) : null,
      ),
    ),
  );
}

/** The sentences of one branch's test documents with a given word: a few examples for the demos. */
export function sentencesWith(l: Lab, word: string, branch?: string): { words: string[]; ids: Int32Array; at: number; branch: string }[] {
  const out: { words: string[]; ids: Int32Array; at: number; branch: string }[] = [];
  for (const r of [...l.data.test, ...l.data.valid, ...l.data.train]) {
    if (branch && r.branch !== branch) continue;
    const at = r.words.indexOf(word);
    if (at >= 0) out.push({ words: r.words, ids: r.ids, at, branch: r.branch });
  }
  return out;
}
