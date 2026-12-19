/**
 * Chapter 6, Training tab: word vectors trained in this browser, with the algorithms of Embeddings_Corpus.py
 * (engines/text: the same random numbers, the same batches). word2vec epoch by epoch, or counting at once; the
 * loss, a map and a word's neighbours change as it learns. Then a second training with another seed and the first
 * one's settings: its map looks different, until a rotation (Procrustes) lays it on the first.
 */
import { h } from "../../shared/core.js";
import { focusKey, restoreFocus } from "../../shared/ui.ts";
import { runSliced } from "../../engines/run.ts";
import {
  cooccurrenceSteps,
  idStreams,
  pairCounts,
  positive,
  ppmi,
  randomizedSvd,
  svdVectors,
  vocabulary,
  type Coo,
} from "../../engines/text/count.ts";
import { SkipGram } from "../../engines/text/sgns.ts";
import { compareSpaces, neighbourOverlapSteps, neighbours, pca2, pick, unitRows, wordBranches } from "../../engines/text/space.ts";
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

/**
 * The settings of a training, fixed when it starts. A second seed is trained with the first one's settings, and
 * for as many epochs as the first one finished, so that the two can be compared word by word.
 */
interface Config {
  method: Method;
  branches: string[];
  tokens: Tokens;
  dim: number;
  window: number;
  negative: number;
  /** the epochs the step schedule is made for, and the epochs to train (fewer if the first training was stopped) */
  epochs: number;
  train: number;
}

const configOf = (): Config => ({
  method: state.method,
  branches: BRANCHES.map((b) => b.id).filter((b) => state.branches.has(b)),
  tokens: state.tokens,
  dim: state.dim,
  window: state.window,
  negative: state.negative,
  epochs: state.epochs,
  train: state.epochs,
});

/** A finished (or running) training. */
interface Run {
  cfg: Config;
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

/** The documents of a training's branches, their words cut to 6 letters for "stems". */
function trainingDocs(cfg: Config): Doc[] {
  const docs = c!.docs.filter((d) => cfg.branches.includes(d.branch));
  return cfg.tokens === "stem" ? docs.map((d) => ({ ...d, words: d.words.map((w) => w.slice(0, 6)) })) : docs;
}

/** The followed word as a training's vocabulary has it. */
const probeIn = (r: Run): number | undefined => {
  const w = trLower(state.probe.trim());
  return r.index.get(r.cfg.tokens === "stem" ? w.slice(0, 6) : w);
};

// ---------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------
let status!: HTMLElement;
let resultText: (() => string) | null = null;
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

/** The map of one run (or of the second laid on the first, before or after aligning it with Procrustes). */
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
  const probe = probeIn(shown);
  const near = probe !== undefined ? neighbours(shown.unit, d, shown.words, probe, 6).map((n) => n.index) : [];
  const named = new Set<number>();
  for (let slot = 0; slot < MAX_GROUPS; slot++)
    fit
      .filter((i) => slotOf(i) === slot && nameable(shown.words[i]))
      .slice(0, 8)
      .forEach((i) => named.add(i));
  let ghosts: { x: number; y: number; index: number }[] | undefined;
  if (second && alignment && (state.view === "before" || state.view === "after")) {
    // the second run's vectors on the first run's two axes: as they are, or rotated onto the first
    const mean = new Float64Array(d);
    for (const i of fit) for (let j = 0; j < d; j++) mean[j] += first.unit[i * d + j] / fit.length;
    let B = pick(second.unit, d, fit);
    if (state.view === "after") B = times(B, alignment.R, fit.length, d, d);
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
            tr: "İkinci eğitimin vektörleri tek bir ortogonal dönüşümle (Procrustes: bir dönme, gerekirse bir yansımayla) birincinin üstüne getirildi: kelimelerin çoğu yerine oturuyor. Okunacak olan komşuluklar ve açılardır; eksenlerin kendi başına anlamı yoktur.",
            en: "The second training's vectors were laid on the first by a single orthogonal transformation (Procrustes: a rotation, with a reflection if needed): most words fall into place. What there is to read are neighbourhoods and angles; the axes mean nothing by themselves.",
          })
        : T({
            tr: `${int(fit.length)} kelime (haritadaki dalların en az 10 kez geçen kelimeleri), iki ana bileşen; gösterdikleri değişim: ${pct(P.variance[0] + P.variance[1])}.`,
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
  const i = probeIn(r);
  if (i === undefined) {
    nearBox.replaceChildren(
      h("p", {
        class: "sub",
        text: T({
          tr: `"${state.probe.trim()}" bu eğitimin sözlüğünde yok.`,
          en: `"${state.probe.trim()}" is not in this training's vocabulary.`,
        }),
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
        tr: `İki eğitimde aynı kelimenin iki vektörü arasındaki kosinüs, ortalamada ${nf(alignment.before, 2)}: eksenler bambaşka. Procrustes'le hizalandıktan sonra ${nf(alignment.after, 2)} (dönüşüm, kelimelerin yarısıyla bulundu ve diğer yarısında ölçüldü). En yakın 10 komşudan iki eğitimde ortak olanlar: ${pct(alignment.overlap)}; dönme ya da yansıma komşulukları değiştirmez.`,
        en: `The cosine between a word's two vectors in the two trainings is ${nf(alignment.before, 2)} on average: the axes are entirely different. After aligning with Procrustes it is ${nf(alignment.after, 2)} (the transformation was fitted on half of the words and measured on the other half). ${pct(alignment.overlap)} of the 10 nearest neighbours are the same in both trainings; a rotation or a reflection does not change neighbourhoods.`,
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
        ["before", T({ tr: "Üst üste, hizalamadan", en: "Together, unaligned" })],
        ["after", T({ tr: "Üst üste, hizalayarak", en: "Together, aligned" })],
      ] as [typeof state.view, string][]
    ).filter(([v]) => v === "first" || alignment !== null),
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
          T({
            tr: `İkinci tohumla eğit (tohum ${runs[0].seed + 1}, ilk eğitimin ayarlarıyla)`,
            en: `Train with a second seed (seed ${runs[0].seed + 1}, with the first training's settings)`,
          }),
          () => void train(runs[0].seed + 1, true),
        )
      : null;
  if (again) again.id = "ew-again";
  actions.replaceChildren(views, again ?? "");
}

// ---------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------

async function train(seed: number, second = false): Promise<void> {
  if (!c || running) return;
  let cfg: Config;
  if (second) {
    const first = runs[0];
    cfg = { ...first.cfg, train: first.cfg.method === "sgns" ? first.history.length : first.cfg.train };
  } else {
    runs = [];
    alignment = null;
    state.view = "first";
    cfg = configOf();
  }
  resultText = null;
  running = true;
  stopAsked = false;
  render();
  const docs = trainingDocs(cfg);
  const v = vocabulary(docs);
  const streams = idStreams(docs, v.index);
  const tokens = streams.reduce((s, x) => s + x.length, 0);
  const { label, names } = wordBranches(docs, v.words);
  const run: Run = {
    cfg,
    method: cfg.method,
    seed,
    words: v.words,
    counts: v.counts,
    index: v.index,
    dim: cfg.dim,
    unit: new Float64Array(0),
    history: [],
    seconds: 0,
    label,
    names,
    slots: cfg.branches.slice(0, MAX_GROUPS),
  };
  runs.push(run);
  const started = performance.now();
  const report = (message: () => string) => {
    resultText = message;
    status.textContent = message();
  };
  if (cfg.method === "sgns") {
    const sg = new SkipGram(streams, v.counts, {
      dim: cfg.dim,
      window: cfg.window,
      negative: cfg.negative,
      epochs: cfg.epochs,
      seed,
      batch: 512,
    });
    for (let e = 0; e < cfg.train; e++) {
      const t0 = performance.now();
      const loss = await runSliced(
        (function* () {
          const gen = sg.epochSteps();
          for (;;) {
            const r = gen.next();
            if (r.done) return r.value;
            status.textContent = T({
              tr: `Tohum ${seed}: tur ${e + 1} / ${cfg.train}, ${pct(r.value)}`,
              en: `Seed ${seed}: epoch ${e + 1} / ${cfg.train}, ${pct(r.value)}`,
            });
            yield;
          }
        })(),
        () => stopAsked,
      );
      if (loss === null) {
        report(() =>
          T({
            tr: `Tohum ${seed}: durduruldu; ${run.history.length} / ${cfg.train} tur bitti.`,
            en: `Seed ${seed}: stopped; ${run.history.length} / ${cfg.train} epochs done.`,
          }),
        );
        break;
      }
      run.history.push(loss);
      run.unit = unitRows(sg.W, v.words.length, cfg.dim);
      run.seconds = (performance.now() - started) / 1000;
      const epochSeconds = (performance.now() - t0) / 1000;
      report(() =>
        T({
          tr: `Tohum ${seed}: tur ${e + 1} / ${cfg.train} bitti; çift başına kayıp ${nf(loss, 3)}; tur başına ${nf(epochSeconds, 1)} s. ${int(v.words.length)} kelimelik sözlük, ${int(tokens)} token.`,
          en: `Seed ${seed}: epoch ${e + 1} / ${cfg.train} done; loss per pair ${nf(loss, 3)}; ${nf(epochSeconds, 1)} s per epoch. A vocabulary of ${int(v.words.length)} words, ${int(tokens)} tokens.`,
        }),
      );
      drawLoss();
      drawMap();
      drawNear();
    }
  } else {
    // in slices like word2vec's epochs: the page keeps drawing and Stop works (15 branches, window 10: 3.9 million pairs)
    const say = (text: string) => {
      if (status.textContent !== text) status.textContent = text;
    };
    const counted = await runSliced(
      (function* () {
        const counting = cooccurrenceSteps(streams, v.words.length, cfg.window);
        let co: Coo;
        for (;;) {
          const r = counting.next();
          if (r.done) {
            co = r.value;
            break;
          }
          say(T({ tr: `Birlikte geçmeler sayılıyor: ${pct(r.value)}`, en: `Counting co-occurrences: ${pct(r.value)}` }));
          yield;
        }
        say(T({ tr: "PPMI hesaplanıyor…", en: "Computing PPMI…" }));
        yield;
        const vals = ppmi(co);
        yield;
        const A = positive(co, vals);
        const svd = randomizedSvd(A, cfg.dim, seed);
        for (;;) {
          const r = svd.next();
          if (r.done) return { co, A, svd: r.value };
          say(T({ tr: `SVD: çarpım ${r.value} / 10`, en: `SVD: product ${r.value} / 10` }));
          yield;
        }
      })(),
      () => stopAsked,
    );
    if (!counted) report(() => T({ tr: `Tohum ${seed}: durduruldu.`, en: `Seed ${seed}: stopped.` }));
    else {
      const { co, A, svd } = counted;
      run.unit = unitRows(svdVectors(svd, v.words.length), v.words.length, cfg.dim);
      run.seconds = (performance.now() - started) / 1000;
      const { diagonal, pairs } = pairCounts(co);
      report(() =>
        T({
          tr: `Tohum ${seed}: sayım bitti, ${nf(run.seconds, 1)} s. ${int(v.words.length)} kelimelik sözlük; birlikte geçme matrisinde ${int(co.vals.length)} dolu hücre (${int(diagonal)} köşegen hücresi dahil, ${int(pairs)} farklı sırasız çift), ${int(A.vals.length)} hücrenin PPMI'ı 0'dan büyük. Rastgele olan yalnızca SVD'nin başlangıç yönleri.`,
          en: `Seed ${seed}: counting done, ${nf(run.seconds, 1)} s. A vocabulary of ${int(v.words.length)} words; ${int(co.vals.length)} filled cells in the co-occurrence matrix (including ${int(diagonal)} diagonal cells, ${int(pairs)} distinct unordered pairs), ${int(A.vals.length)} of them with a PPMI above 0. Only the SVD's starting directions are random.`,
        }),
      );
      drawMap();
      drawNear();
    }
  }
  const incomplete = !run.unit.length || (cfg.method === "sgns" && run.history.length < cfg.train);
  const summary = () =>
    [runs[0], run]
      .map((r) =>
        r.method === "sgns"
          ? T({
              tr: `Tohum ${r.seed} · ${r.history.length}/${r.cfg.train} tur`,
              en: `Seed ${r.seed} · ${r.history.length}/${r.cfg.train} epochs`,
            })
          : T({
              tr: `Tohum ${r.seed} · ${r.unit.length ? "sayım tamamlandı" : "sayım eksik"}`,
              en: `Seed ${r.seed} · ${r.unit.length ? "count complete" : "count incomplete"}`,
            }),
      )
      .join(" / ");
  if (second && !incomplete) {
    const [a, b] = runs;
    const rows: number[] = [];
    for (let i = 0; i < a.words.length; i++) if (a.counts[i] >= 10) rows.push(i);
    const A = pick(a.unit, a.dim, rows);
    const B = pick(b.unit, b.dim, rows);
    const cmp = compareSpaces(A, B, rows.length, a.dim, 0);
    status.textContent = T({ tr: "İki eğitimin komşulukları karşılaştırılıyor…", en: "Comparing the two trainings' neighbourhoods…" });
    const overlap = await runSliced(neighbourOverlapSteps(A, B, rows.length, a.dim), () => stopAsked);
    if (overlap !== null) {
      alignment = { before: cmp.before, after: cmp.after, overlap, R: cmp.R };
      state.view = "after";
      report(() => T({ tr: `Karşılaştırma tamamlandı. ${summary()}.`, en: `Comparison complete. ${summary()}.` }));
    }
  }
  if (second && !alignment) {
    // Never compare a partial second seed. Keep the first and allow a retry.
    runs.pop();
    state.view = "first";
    report(() =>
      T({
        tr: `Karşılaştırma durduruldu. ${summary()}. İlk eğitim korunuyor.`,
        en: `Comparison stopped. ${summary()}. First run retained.`,
      }),
    );
  } else if (!run.unit.length) runs.pop();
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
  const estimate = h("p", { class: "sub" });
  const guess = () => {
    const perEpoch = (words / 50_000) * 0.65 * (state.dim / 50) * ((state.negative + 1) / 6) * (state.window / 5);
    estimate.textContent =
      state.method === "sgns"
        ? T({
            tr: `${int(words)} kelime. Bir tur bu bilgisayarda kabaca ${nf(Math.max(0.1, perEpoch), 1)} s sürebilir (Python'daki model 15 dalda 30 tur eğitildi). Harita ilk üç dalı gösterir.`,
            en: `${int(words)} words. An epoch may take roughly ${nf(Math.max(0.1, perEpoch), 1)} s on this computer (the Python model was trained on all 15 branches for 30 epochs). The map shows the first three branches.`,
          })
        : T({
            tr: `${int(words)} kelime. Sayım tek seferde biter: birlikte geçme, PPMI ve SVD.`,
            en: `${int(words)} words. Counting finishes in one go: co-occurrence, PPMI and SVD.`,
          });
  };
  guess();
  const sliders = [
    slider(T({ tr: "Boyut", en: "Dimensions" }), {
      min: 10,
      max: 100,
      step: 10,
      value: state.dim,
      format: (v) => String(v),
      onInput: (v) => {
        state.dim = v;
        guess();
      },
    }),
    slider(T({ tr: "Pencere (her yanda)", en: "Window (each side)" }), {
      min: 1,
      max: 10,
      step: 1,
      value: state.window,
      format: (v) => String(v),
      onInput: (v) => {
        state.window = v;
        guess();
      },
    }),
    ...(state.method === "sgns"
      ? [
          slider(T({ tr: "Gürültü kelimesi (çift başına)", en: "Noise words (per pair)" }), {
            min: 1,
            max: 15,
            step: 1,
            value: state.negative,
            format: (v) => String(v),
            onInput: (v) => {
              state.negative = v;
              guess();
            },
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
  go.id = "ew-go"; // the same id in both states, so the keyboard focus stays on it when the card is rebuilt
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
    estimate,
    go,
  );
  if (lock) for (const el of box.querySelectorAll("button, input")) if (el !== go) (el as HTMLButtonElement).disabled = true;
  return box;
}

function render(): void {
  if (!c) return;
  const focus = focusKey(root());
  const said = running ? (status?.textContent ?? "") : (resultText?.() ?? "");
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
    state.probe = probeInput.value.trim();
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
              tr: "word2vec burada, bu bilgisayarda eğitiliyor: Embeddings_Corpus.py'deki algoritmanın aynısı, aynı rastgele sayılarla. Harita ve izlenen kelimenin komşuları her turdan sonra yenilenir. İkinci tohumu başlatmadan tahmin edin. Aynı kelimenin koordinatları değişirken komşuları benzer kalabilir mi? Hizalamadan önce ve sonra haritaları karşılaştırın. word2vec iki tablo öğrenir. 7. bölümün hazır girdisi, merkez kelime tablosundan gelir.",
              en: "word2vec is trained here, on this computer: the same algorithm as in Embeddings_Corpus.py, with the same random numbers. The map and the followed word's neighbours are redrawn after every epoch. Predict before training a second seed. Can the coordinates change while a word keeps similar neighbours? Compare the maps before and after alignment. Of the two tables learned by word2vec, chapter 7 uses the centre word table as pretrained input.",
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
  if (!runs.length && !running)
    status.textContent = (said ? said + " " : "") + T({ tr: "Ayarları seçip Eğit'e basın.", en: "Choose the settings and press Train." });
  restoreFocus(root(), focus);
  // a button that is gone (the second seed's, once it runs) hands the focus to Train / Stop
  if (focus && !root().contains(document.activeElement)) document.getElementById("ew-go")?.focus();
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
// a training keeps running through a language switch: it writes to the module's status, plots and map, which
// render() has just rebuilt in the new language
document.addEventListener("lang-change", () => {
  if (c) render();
});
