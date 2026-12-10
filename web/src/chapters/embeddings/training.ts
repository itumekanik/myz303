/**
 * Chapter 6, Training tab: word vectors trained in this browser, with the algorithms of Embeddings_Corpus.py
 * (engines/text: the same random numbers, the same batches). word2vec epoch by epoch, or counting at once; the
 * loss, a map and a word's neighbours change as it learns. Then a second training with another seed: its map
 * looks different, until a rotation (Procrustes) lays it on the first.
 */
import { h } from "../../shared/core.js";
import { runSliced } from "../../engines/run.ts";
import { cooccurrence, idStreams, positive, ppmi, randomizedSvd, svdVectors, vocabulary } from "../../engines/text/count.ts";
import { SkipGram } from "../../engines/text/sgns.ts";
import { compareSpaces, neighbourOverlap, neighbours, pca2, pick, unitRows, wordBranches } from "../../engines/text/space.ts";
import { times } from "../../engines/text/linalg.ts";
import { BRANCHES, trLower, type Doc } from "../../engines/text/text.ts";
import {
  button,
  corpus,
  int,
  legend,
  lineLegend,
  MAX_GROUPS,
  nameable,
  nf,
  pct,
  ScatterMap,
  seg,
  slider,
  swatch,
  T,
  whenLoaded,
  XYPlot,
  type MapPoint,
} from "./page.ts";
import type { Corpus } from "../../engines/text/corpus.ts";

type Method = "sgns" | "ppmi";
type Tokens = "word" | "stem";

const state = {
  method: "sgns" as Method,
  branches: new Set(["betonarme", "hidrolik", "ulastirma-trafik"]),
  tokens: "word" as Tokens,
  dim: 50,
  window: 5,
  negative: 5,
  epochs: 10,
  seed: 0,
  probe: "kolon",
  view: "first" as "first" | "second" | "before" | "after",
};

/** A finished (or running) training. */
interface Run {
  method: Method;
  seed: number;
  words: string[];
  counts: Int32Array;
  index: Map<string, number>;
  dim: number;
  unit: Float64Array;
  history: number[];
  seconds: number;
  /** the branch of every word in this training's documents, and the branches */
  label: Int32Array;
  names: string[];
  /** the map's branches (at most three of the training's) */
  slots: string[];
}

let c: Corpus | null = null;
let runs: Run[] = [];
let running = false;
let stopAsked = false;
let started = false;
const root = (): HTMLElement => document.getElementById("ew-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);

/** The documents of the chosen branches, their words cut to 6 letters for "stems". */
function trainingDocs(): Doc[] {
  const docs = c!.docs.filter((d) => state.branches.has(d.branch));
  return state.tokens === "stem" ? docs.map((d) => ({ ...d, words: d.words.map((w) => w.slice(0, 6)) })) : docs;
}

const cut = (w: string): string => (state.tokens === "stem" ? w.slice(0, 6) : w);

// ---------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------
let status!: HTMLElement;
let lossPlot!: XYPlot;
let map!: ScatterMap;
let mapNote!: HTMLElement;
let mapLegend!: HTMLElement;
let nearBox!: HTMLElement;
let alignBox!: HTMLElement;
let actions!: HTMLElement;
let probeInput!: HTMLInputElement;
let lossLegend!: HTMLElement;

/** The runs that have learned something (a run that has not finished its first epoch has no vectors yet). */
const ready = (): Run[] => runs.filter((r) => r.unit.length);

function drawLoss(): void {
  const series = runs
    .filter((r) => r.method === "sgns" && r.history.length)
    .map((r, k) => ({
      x: r.history.map((_, i) => i + 1),
      y: r.history,
      color: k ? "--series-2" : "--series-1",
      dash: k ? [6, 4] : undefined,
      width: 2,
      name: T({ tr: `tohum ${r.seed}`, en: `seed ${r.seed}` }),
    }));
  lossPlot.set(series);
  lossLegend.replaceChildren(series.length > 1 ? lineLegend(series.map((s) => ({ color: s.color, dash: s.dash, text: s.name }))) : "");
}

/** The map of one run (or of the second laid on the first, before or after the rotation). */
function drawMap(): void {
  const [first, second] = ready();
  if (!first) {
    map.set({ points: [] });
    mapNote.textContent = T({ tr: "Eğitim başlayınca harita burada belirecek.", en: "The map appears here once training starts." });
    return;
  }
  const shown = state.view === "second" && second ? second : first;
  const d = shown.dim;
  const fit: number[] = [];
  for (let i = 0; i < shown.words.length; i++) {
    const b = shown.label[i];
    if (shown.counts[i] >= 10 && b >= 0 && shown.slots.includes(shown.names[b])) fit.push(i);
  }
  if (fit.length < 3) {
    map.set({ points: [] });
    mapNote.textContent = T({ tr: "Haritaya konacak kadar kelime yok.", en: "Too few words for a map." });
    return;
  }
  const P = pca2(pick(shown.unit, d, fit), fit.length, d);
  const slotOf = (i: number) => {
    const b = shown.label[i];
    return b < 0 ? -1 : shown.slots.indexOf(shown.names[b]);
  };
  const points: MapPoint[] = fit.map((i, r) => ({
    x: P.points[r * 2],
    y: P.points[r * 2 + 1],
    group: slotOf(i),
    word: shown.words[i],
    index: i,
  }));
  const probe = shown.index.get(cut(trLower(state.probe)));
  const near = probe !== undefined ? neighbours(shown.unit, d, shown.words, probe, 6).map((n) => n.index) : [];
  const named = new Set<number>();
  for (let slot = 0; slot < MAX_GROUPS; slot++)
    fit
      .filter((i) => slotOf(i) === slot && nameable(shown.words[i]))
      .slice(0, 8)
      .forEach((i) => named.add(i));
  let ghosts: { x: number; y: number; index: number }[] | undefined;
  if (second && (state.view === "before" || state.view === "after")) {
    // the second run's vectors on the first run's two axes: as they are, or rotated onto the first
    const mean = new Float64Array(d);
    for (const i of fit) for (let j = 0; j < d; j++) mean[j] += first.unit[i * d + j] / fit.length;
    let B = pick(second.unit, d, fit);
    if (state.view === "after") B = times(B, alignment!.R, fit.length, d, d);
    ghosts = fit.map((i, r) => {
      let x = 0;
      let y = 0;
      for (let j = 0; j < d; j++) {
        const v = B[r * d + j] - mean[j];
        x += v * P.axes[j * 2];
        y += v * P.axes[j * 2 + 1];
      }
      return { x, y, index: i };
    });
  }
  map.set({ points, named, selected: probe ?? null, neighbours: near, ghosts });
  mapLegend.replaceChildren(legend(shown.slots));
  mapNote.textContent =
    state.view === "before"
      ? T({
          tr: "Dolu işaretler birinci eğitim, içi boş halkalar ikinci eğitimin aynı kelimeleri, birincinin eksenlerinde; ince çizgiler aynı kelimeyi birleştiriyor. Döndürmeden önce ikinci eğitim bambaşka bir yerde.",
          en: "Filled marks are the first training, hollow rings the same words of the second, on the first one's axes; thin lines join the same word. Before the rotation the second training lies somewhere else entirely.",
        })
      : state.view === "after"
        ? T({
            tr: "İkinci eğitimin vektörleri tek bir dönmeyle (Procrustes) birincinin üstüne getirildi: kelimelerin çoğu yerine oturuyor. Komşuluklar ve açılar derlemden gelir; eksenlerin kendi başına anlamı yoktur.",
            en: "The second training's vectors were laid on the first by a single rotation (Procrustes): most words fall into place. Neighbourhoods and angles come from the corpus; the axes mean nothing by themselves.",
          })
        : T({
            tr: `${int(fit.length)} kelime (haritadaki dalların en az 10 kez geçen kelimeleri), iki ana bileşen; değişimin ${pct(P.variance[0] + P.variance[1])}'i.`,
            en: `${int(fit.length)} words (those of the map's branches that occur at least 10 times), two principal components; ${pct(P.variance[0] + P.variance[1])} of the variation.`,
          });
}

function drawNear(): void {
  const done = ready();
  const r = done[state.view === "second" && done[1] ? 1 : 0];
  if (!r) {
    nearBox.replaceChildren();
    return;
  }
  const i = r.index.get(cut(trLower(state.probe)));
  if (i === undefined) {
    nearBox.replaceChildren(
      h("p", {
        class: "sub",
        text: T({ tr: `"${state.probe}" bu eğitimin sözlüğünde yok.`, en: `"${state.probe}" is not in this training's vocabulary.` }),
      }),
    );
    return;
  }
  nearBox.replaceChildren(
    h(
      "ol",
      { class: "eb-near" },
      ...neighbours(r.unit, r.dim, r.words, i, 8).map((n) => {
        const b = r.label[n.index];
        const slot = b < 0 ? -1 : r.slots.indexOf(r.names[b]);
        return h(
          "li",
          {},
          swatch(slot, 10),
          h("span", { text: n.word }),
          h(
            "span",
            { class: "eb-bar eb-bar-small" },
            h("span", { class: "eb-bar-fill", style: `width:${Math.max(0, n.cos * 100).toFixed(1)}%` }),
          ),
          h("span", { class: "eb-num", text: nf(n.cos, 2) }),
        );
      }),
    ),
  );
}

let alignment: { before: number; after: number; overlap: number; R: Float64Array } | null = null;

function drawAlign(): void {
  if (!alignment || runs.length < 2) {
    alignBox.replaceChildren();
    return;
  }
  alignBox.replaceChildren(
    h("p", {
      text: T({
        tr: `İki eğitimde aynı kelimenin iki vektörü arasındaki kosinüs, ortalamada ${nf(alignment.before, 2)}: eksenler bambaşka. Bir dönmeden sonra ${nf(alignment.after, 2)} (dönme, kelimelerin yarısıyla bulundu ve öbür yarısında ölçüldü). En yakın 10 komşunun ${pct(alignment.overlap)}'i iki eğitimde ortak; dönme komşulukları değiştirmez.`,
        en: `The cosine between a word's two vectors in the two trainings is ${nf(alignment.before, 2)} on average: the axes are entirely different. After one rotation it is ${nf(alignment.after, 2)} (the rotation was fitted on half of the words and measured on the other half). ${pct(alignment.overlap)} of the 10 nearest neighbours are the same in both trainings; a rotation does not change neighbourhoods.`,
      }),
    }),
  );
}

function drawActions(): void {
  const views = seg(
    (
      [
        ["first", T({ tr: `Tohum ${runs[0]?.seed ?? state.seed}`, en: `Seed ${runs[0]?.seed ?? state.seed}` })],
        ["second", T({ tr: `Tohum ${runs[1]?.seed ?? state.seed + 1}`, en: `Seed ${runs[1]?.seed ?? state.seed + 1}` })],
        ["before", T({ tr: "Üst üste, döndürmeden", en: "Together, unrotated" })],
        ["after", T({ tr: "Üst üste, döndürerek", en: "Together, rotated" })],
      ] as [typeof state.view, string][]
    ).filter(([v]) => v === "first" || ready().length > 1),
    state.view,
    T({ tr: "Harita", en: "Map" }),
    (v) => {
      state.view = v;
      drawMap();
      drawNear();
    },
  );
  const again =
    runs.length === 1 && !running
      ? button(
          T({ tr: `İkinci tohumla eğit (tohum ${runs[0].seed + 1})`, en: `Train with a second seed (seed ${runs[0].seed + 1})` }),
          () => void train(runs[0].seed + 1, true),
        )
      : null;
  actions.replaceChildren(views, again ?? "");
}

// ---------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------

async function train(seed: number, second = false): Promise<void> {
  if (!c || running) return;
  if (!second) {
    runs = [];
    alignment = null;
    state.view = "first";
  }
  running = true;
  stopAsked = false;
  render();
  const docs = trainingDocs();
  const v = vocabulary(docs);
  const streams = idStreams(docs, v.index);
  const tokens = streams.reduce((s, x) => s + x.length, 0);
  const { label, names } = wordBranches(docs, v.words);
  const run: Run = {
    method: state.method,
    seed,
    words: v.words,
    counts: v.counts,
    index: v.index,
    dim: state.dim,
    unit: new Float64Array(0),
    history: [],
    seconds: 0,
    label,
    names,
    slots: BRANCHES.map((b) => b.id)
      .filter((b) => state.branches.has(b))
      .slice(0, MAX_GROUPS),
  };
  runs.push(run);
  const started = performance.now();
  if (state.method === "sgns") {
    const sg = new SkipGram(streams, v.counts, {
      dim: state.dim,
      window: state.window,
      negative: state.negative,
      epochs: state.epochs,
      seed,
      batch: 512,
    });
    for (let e = 0; e < state.epochs; e++) {
      const t0 = performance.now();
      const loss = await runSliced(
        (function* () {
          const gen = sg.epochSteps();
          for (;;) {
            const r = gen.next();
            if (r.done) return r.value;
            status.textContent = T({
              tr: `Tohum ${seed}: tur ${e + 1} / ${state.epochs}, ${pct(r.value)}`,
              en: `Seed ${seed}: epoch ${e + 1} / ${state.epochs}, ${pct(r.value)}`,
            });
            yield;
          }
        })(),
        () => stopAsked,
      );
      if (loss === null) break;
      run.history.push(loss);
      run.unit = unitRows(sg.W, v.words.length, state.dim);
      run.seconds = (performance.now() - started) / 1000;
      status.textContent = T({
        tr: `Tohum ${seed}: tur ${e + 1} / ${state.epochs} bitti; çift başına kayıp ${nf(loss, 3)}; tur başına ${nf((performance.now() - t0) / 1000, 1)} s. ${int(v.words.length)} kelimelik sözlük, ${int(tokens)} token.`,
        en: `Seed ${seed}: epoch ${e + 1} / ${state.epochs} done; loss per pair ${nf(loss, 3)}; ${nf((performance.now() - t0) / 1000, 1)} s per epoch. A vocabulary of ${int(v.words.length)} words, ${int(tokens)} tokens.`,
      });
      drawLoss();
      drawMap();
      drawNear();
    }
  } else {
    status.textContent = T({ tr: "Birlikte geçmeler sayılıyor…", en: "Counting co-occurrences…" });
    await new Promise((r) => setTimeout(r, 0));
    const co = cooccurrence(streams, v.words.length, state.window);
    const A = positive(co, ppmi(co));
    let product = 0;
    const svd = await runSliced(
      (function* () {
        const gen = randomizedSvd(A, state.dim, seed);
        for (;;) {
          const r = gen.next();
          if (r.done) return r.value;
          status.textContent = T({ tr: `SVD: çarpım ${++product} / 10`, en: `SVD: product ${++product} / 10` });
          yield;
        }
      })(),
      () => stopAsked,
    );
    if (svd) {
      run.unit = unitRows(svdVectors(svd, v.words.length), v.words.length, state.dim);
      run.seconds = (performance.now() - started) / 1000;
      status.textContent = T({
        tr: `Tohum ${seed}: sayım bitti, ${nf(run.seconds, 1)} s. ${int(v.words.length)} kelimelik sözlük, ${int(co.vals.length)} kelime çifti birlikte geçiyor, ${int(A.vals.length)} tanesinin PPMI'ı 0'dan büyük. Rastgele olan yalnızca SVD'nin başlangıç yönleri.`,
        en: `Seed ${seed}: counting done, ${nf(run.seconds, 1)} s. A vocabulary of ${int(v.words.length)} words; ${int(co.vals.length)} word pairs occur together, ${int(A.vals.length)} of them with a PPMI above 0. Only the SVD's starting directions are random.`,
      });
      drawMap();
      drawNear();
    }
  }
  if (!run.unit.length) runs.pop(); // stopped before anything was learned
  if (runs.length === 2 && second) {
    const [a, b] = runs;
    const rows: number[] = [];
    for (let i = 0; i < a.words.length; i++) if (a.counts[i] >= 10) rows.push(i);
    const A = pick(a.unit, a.dim, rows);
    const B = pick(b.unit, b.dim, rows);
    const cmp = compareSpaces(A, B, rows.length, a.dim, 0);
    alignment = { before: cmp.before, after: cmp.after, overlap: neighbourOverlap(A, B, rows.length, a.dim), R: cmp.R };
    state.view = "after";
  }
  running = false;
  render();
}

// ---------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------

function settings(): HTMLElement {
  const lock = running;
  const methods = seg(
    [
      ["sgns", T({ tr: "word2vec (tahmin)", en: "word2vec (prediction)" })],
      ["ppmi", T({ tr: "Sayım (PPMI + SVD)", en: "Counting (PPMI + SVD)" })],
    ],
    state.method,
    T({ tr: "Yöntem", en: "Method" }),
    (v) => {
      state.method = v as Method;
      render();
    },
  );
  const tokens = seg(
    [
      ["word", T({ tr: "Kelime", en: "Word" })],
      ["stem", T({ tr: "İlk 6 harf (kök)", en: "First 6 letters (stem)" })],
    ],
    state.tokens,
    T({ tr: "Token", en: "Token" }),
    (v) => (state.tokens = v as Tokens),
  );
  const branches = h(
    "div",
    { class: "eb-branches", role: "group", "aria-label": T({ tr: "Eğitimin dalları", en: "The training's branches" }) },
    ...BRANCHES.map((b) => {
      const on = state.branches.has(b.id);
      const chip = h("button", { type: "button", class: "eb-chip", "aria-pressed": String(on), text: T(b) });
      chip.addEventListener("click", () => {
        if (state.branches.has(b.id)) {
          if (state.branches.size > 1) state.branches.delete(b.id);
        } else state.branches.add(b.id);
        render();
      });
      return chip;
    }),
  );
  const words = c ? c.docs.filter((d) => state.branches.has(d.branch)).reduce((s, d) => s + d.words.length, 0) : 0;
  const perEpoch = (words / 50_000) * 0.65 * (state.dim / 50) * ((state.negative + 1) / 6) * (state.window / 5);
  const sliders = [
    slider(T({ tr: "Boyut", en: "Dimensions" }), {
      min: 10,
      max: 100,
      step: 10,
      value: state.dim,
      format: (v) => String(v),
      onInput: (v) => (state.dim = v),
    }),
    slider(T({ tr: "Pencere (her yanda)", en: "Window (each side)" }), {
      min: 1,
      max: 10,
      step: 1,
      value: state.window,
      format: (v) => String(v),
      onInput: (v) => (state.window = v),
    }),
    ...(state.method === "sgns"
      ? [
          slider(T({ tr: "Gürültü kelimesi (çift başına)", en: "Noise words (per pair)" }), {
            min: 1,
            max: 15,
            step: 1,
            value: state.negative,
            format: (v) => String(v),
            onInput: (v) => (state.negative = v),
          }),
          slider(T({ tr: "Tur (epoch)", en: "Epochs" }), {
            min: 1,
            max: 30,
            step: 1,
            value: state.epochs,
            format: (v) => String(v),
            onInput: (v) => (state.epochs = v),
          }),
        ]
      : []),
  ];
  const seedInput = h("input", {
    type: "number",
    class: "eb-input eb-short",
    min: 0,
    max: 99999,
    value: state.seed,
    "aria-label": T({ tr: "Tohum", en: "Seed" }),
  }) as HTMLInputElement;
  seedInput.addEventListener("change", () => (state.seed = Math.max(0, Math.floor(Number(seedInput.value) || 0))));
  const go = running
    ? button(T({ tr: "■ Durdur", en: "■ Stop" }), () => (stopAsked = true))
    : button(T({ tr: "▶ Eğit", en: "▶ Train" }), () => void train(state.seed));
  const box = h(
    "div",
    { class: "rq-controls" },
    h("h2", { text: T({ tr: "Ayarlar", en: "Settings" }) }),
    methods,
    h("div", { class: "eb-h3", text: T({ tr: "Dallar (derlemin bir kısmı)", en: "Branches (part of the corpus)" }) }),
    branches,
    tokens,
    ...sliders,
    h("label", { class: "eb-seed" }, h("span", { text: T({ tr: "Tohum", en: "Seed" }) }), seedInput),
    h("p", {
      class: "sub",
      text:
        state.method === "sgns"
          ? T({
              tr: `${int(words)} kelime. Bir tur bu bilgisayarda kabaca ${nf(Math.max(0.1, perEpoch), 1)} s sürebilir (Python'daki model 15 dalda 30 tur eğitildi). Harita ilk üç dalı gösterir.`,
              en: `${int(words)} words. An epoch may take roughly ${nf(Math.max(0.1, perEpoch), 1)} s on this computer (the Python model was trained on all 15 branches for 30 epochs). The map shows the first three branches.`,
            })
          : T({
              tr: `${int(words)} kelime. Sayım tek seferde biter: birlikte geçme, PPMI ve SVD.`,
              en: `${int(words)} words. Counting finishes in one go: co-occurrence, PPMI and SVD.`,
            }),
    }),
    go,
  );
  if (lock) for (const el of box.querySelectorAll("button, input")) if (el !== go) (el as HTMLButtonElement).disabled = true;
  return box;
}

function render(): void {
  if (!c) return;
  const said = status?.textContent ?? "";
  status = h("p", { class: "rq-status", "aria-live": "polite", text: said });
  lossPlot = new XYPlot({
    label: T({ tr: "Tur tur kayıp", en: "The loss, epoch by epoch" }),
    height: 180,
    xName: T({ tr: "tur", en: "epoch" }),
    yName: T({ tr: "çift başına kayıp", en: "loss per pair" }),
    tip: (s, i) => ({ title: T({ tr: `Tur ${i + 1}`, en: `Epoch ${i + 1}` }), rows: [{ value: nf(s.y[i], 3), label: s.name ?? "" }] }),
  });
  map = new ScatterMap(T({ tr: "Eğitilen vektörlerin haritası", en: "A map of the trained vectors" }), (i) => {
    const done = ready();
    const r = done[state.view === "second" && done[1] ? 1 : 0];
    state.probe = r.words[i];
    probeInput.value = state.probe;
    drawMap();
    drawNear();
  });
  mapNote = h("p", { class: "sub" });
  mapLegend = h("div");
  lossLegend = h("div");
  nearBox = h("div", { "aria-live": "polite" });
  alignBox = h("div", { class: "rq-readout", "aria-live": "polite" });
  actions = h("div", { class: "rq-play" });
  probeInput = h("input", {
    type: "text",
    class: "eb-input",
    value: state.probe,
    "aria-label": T({ tr: "İzlenen kelime", en: "The word to follow" }),
  }) as HTMLInputElement;
  probeInput.addEventListener("change", () => {
    state.probe = probeInput.value;
    drawMap();
    drawNear();
  });
  root().replaceChildren(
    h(
      "div",
      { class: "rq-main" },
      h(
        "div",
        { class: "eb-tab" },
        card(
          h("h2", { text: T({ tr: "Tarayıcıda eğitim", en: "Training in the browser" }) }),
          h("p", {
            class: "eb-intro",
            text: T({
              tr: "word2vec burada, bu bilgisayarda eğitiliyor: Embeddings_Corpus.py'deki algoritmanın aynısı, aynı rastgele sayılarla. Harita ve izlenen kelimenin komşuları her turdan sonra yenilenir. Bitince aynı ayarlarla ikinci bir tohum eğitin: iki harita farklı görünür, bir dönme onları üst üste getirir.",
              en: "word2vec is trained here, on this computer: the same algorithm as in Embeddings_Corpus.py, with the same random numbers. The map and the followed word's neighbours are redrawn after every epoch. When it is done, train a second seed with the same settings: the two maps look different, and a rotation lays them on each other.",
            }),
          }),
          status,
          actions,
          mapLegend,
          map.wrap,
          mapNote,
          alignBox,
        ),
        card(h("h2", { text: T({ tr: "Kayıp", en: "The loss" }) }), lossLegend, lossPlot.wrap),
        card(h("h2", { text: T({ tr: "İzlenen kelime", en: "The word followed" }) }), probeInput, nearBox),
      ),
      h("div", { class: "card eb-card" }, settings()),
    ),
  );
  drawActions();
  drawLoss();
  drawMap();
  drawNear();
  drawAlign();
  if (!runs.length && !running) status.textContent = T({ tr: "Ayarları seçip Eğit'e basın.", en: "Choose the settings and press Train." });
}

function begin(): void {
  if (started) return;
  started = true;
  whenLoaded(corpus, root(), (corp) => {
    c = corp;
    render();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "train") begin();
});
document.addEventListener("lang-change", () => {
  if (c && !running) render();
});
