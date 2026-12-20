/**
 * The live demos of the Theory tab of chapter 7, one per section. They compute on the page with engines/attention
 * and the data the tabs share (page.ts: chapter 6's corpus and vectors, the three trained models), loaded the
 * first time a demo needs it. The Theory tab is built again when the language changes (theory.ts): what the demos
 * were given and learned is kept here, and a training that is still running draws into the demo on the page now.
 */
import { h, svg, svgText } from "../../shared/core.js";
import { Rand, shuffled } from "../../engines/rand.ts";
import { runSliced } from "../../engines/run.ts";
import { unitRows } from "../../engines/text/space.ts";
import { branchesOf, trLower } from "../../engines/text/text.ts";
import { forward, scores, sinusoids, softmaxInPlace } from "../../engines/attention/model.ts";
import { poolAccuracy, poolForward, readable, trainPoolSteps, type Pool } from "../../engines/attention/pool.ts";
import type { Sentence } from "../../engines/attention/sentences.ts";
import {
  bname,
  button,
  encode,
  EXAMPLES,
  guesses,
  guessList,
  hide,
  int,
  keepFocus,
  lab,
  lineLegend,
  MODEL_NAMES,
  nf,
  pc,
  pcs,
  pct,
  rankOf,
  sci,
  seg,
  sentenceView,
  slider,
  T,
  weightMatrix,
  XYPlot,
  type Lab,
} from "./page.ts";

const demo = (...children: (Node | null)[]): HTMLElement => h("div", { class: "t-demo eb-demo" }, ...children);
const readout = (): HTMLElement => h("div", { class: "rq-readout", "aria-live": "polite" });
const head = (text: string): HTMLElement => h("div", { class: "rq-demo-head", text });
const loading = (): HTMLElement => h("p", { class: "eb-busy", text: T({ tr: "Veri yükleniyor…", en: "Loading the data…" }) });

/** Runs `use` once the data is there (at once if it is); an error replaces the demo's body. */
function withData(body: HTMLElement, use: (l: Lab) => void): void {
  body.replaceChildren(loading());
  lab().then(
    (l) => use(l),
    (e: Error) => body.replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })),
  );
}

/** What a demo shows, kept through a language switch (the demos are built again then). */
const kept = {
  limit: { word: "basınç", k: 0 },
  dict: { query: "profil", beta: 10 },
  pool: { result: null as Pooled | null, running: false, progress: "", sentence: 0 },
  scale: { dim: 6, scaled: true, draw: 0 },
  self: { example: 0, head: 0 },
  fill: { example: 0, at: EXAMPLES[0].hide },
  order: { shuffle: 0 },
  heads: { head: 0, length: 32 },
};
const onPage: { pool?: () => void } = {};

/** Chapter 6's vectors as unit vectors (for cosines), made once. */
let units: Float64Array | null = null;
const unitsOf = (l: Lab): Float64Array => (units ??= unitRows(l.sgns, l.vocab.length, 50));

/** The k words nearest a vector (cosine with chapter 6's unit vectors), leaving out some. */
function nearest(l: Lab, v: ArrayLike<number>, k: number, skip: number[] = []): string[] {
  const U = unitsOf(l);
  const d = 50;
  let n = 0;
  for (let j = 0; j < d; j++) n += v[j] * v[j];
  n = Math.sqrt(n) || 1;
  const best: [number, number][] = [];
  for (let u = 0; u < l.vocab.length; u++) {
    if (skip.includes(u)) continue;
    let s = 0;
    for (let j = 0; j < d; j++) s += U[u * d + j] * v[j];
    s /= n;
    if (best.length < k || s > best[best.length - 1][0]) {
      best.push([s, u]);
      best.sort((a, b) => b[0] - a[0]);
      if (best.length > k) best.pop();
    }
  }
  return best.map(([, u]) => l.vocab[u]);
}

const vectorOf = (l: Lab, u: number): Float64Array => l.sgns.subarray(u * 50, (u + 1) * 50);

// ---------------------------------------------------------------------
// 1. The limit of one vector
// ---------------------------------------------------------------------
const LIMIT_WORDS = ["basınç", "akım", "şiddet"];
/** The sentences the Theory text quotes come first. */
const QUOTED = [
  "kesitin üst bölümü basınç alt bölümü çekme taşır",
  "boru ekseninin altına indiği yerlerde basınç atmosfer basıncından düşüktür",
];

/** A word's sentences of 7–13 words in its two largest branches: test documents first. */
function sentencesOf(l: Lab, word: string): { branches: string[]; rows: Map<string, { row: Sentence; at: number }[]> } {
  const by = new Map<string, { row: Sentence; at: number }[]>();
  for (const row of [...l.data.test, ...l.data.valid, ...l.data.train]) {
    const at = row.words.indexOf(word);
    if (at < 0 || row.words.length < 7 || row.words.length > 13) continue;
    if (!by.has(row.branch)) by.set(row.branch, []);
    by.get(row.branch)!.push({ row, at });
  }
  const all = new Map<string, number>();
  for (const row of [...l.data.train, ...l.data.valid, ...l.data.test])
    for (const w of row.words) if (w === word) all.set(row.branch, (all.get(row.branch) ?? 0) + 1);
  const branches = [...all.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([b]) => b)
    .filter((b) => by.has(b))
    .slice(0, 2);
  for (const list of by.values()) {
    const first = list.findIndex((o) => QUOTED.includes(o.row.words.join(" ")));
    if (first > 0) list.unshift(...list.splice(first, 1));
  }
  return { branches, rows: by };
}

export function limitDemo(): HTMLElement {
  const k = kept.limit;
  const body = h("div", { class: "eb-rows" });
  const words = seg(
    LIMIT_WORDS.map((w) => [w, w] as [string, string]),
    k.word,
    T({ tr: "Kelime", en: "Word" }),
    (v) => {
      k.word = v;
      k.k = 0;
      draw();
    },
  );
  const more = button(T({ tr: "Başka cümleler", en: "Other sentences" }), () => {
    k.k++;
    draw();
  });
  const draw = () =>
    withData(body, (l) => {
      const u = l.data.index.get(k.word)!;
      const { branches, rows } = sentencesOf(l, k.word);
      const own = nearest(l, vectorOf(l, u), 10, [u]);
      const parts: Node[] = [
        h("p", {
          class: "rq-readout",
          text: T({
            tr: `6. bölümün vektörü (her cümlede aynı): en yakın kelimeler ${own.join(", ")}.`,
            en: `Chapter 6's vector (the same in every sentence): the nearest words are ${own.join(", ")}.`,
          }),
        }),
      ];
      for (const b of branches) {
        const list = rows.get(b)!;
        const { row, at } = list[k.k % list.length];
        const avg = new Float64Array(50);
        let n = 0;
        row.ids.forEach((id, i) => {
          if (i === at || id >= l.vocab.length) return;
          const v = vectorOf(l, id);
          for (let j = 0; j < 50; j++) avg[j] += v[j];
          n++;
        });
        for (let j = 0; j < 50; j++) avg[j] /= Math.max(1, n);
        parts.push(
          h(
            "div",
            { class: "eb-row" },
            h("div", { class: "eb-row-head" }, h("strong", { text: bname(b) })),
            sentenceView(row.words, { selected: at, label: bname(b) }),
            h("p", {
              class: "sub",
              text: T({
                tr: `Diğer kelimelerin ortalamasına en yakın: ${nearest(l, avg, 6).join(", ")}`,
                en: `Nearest the average of the other words: ${nearest(l, avg, 6).join(", ")}`,
              }),
            }),
          ),
        );
      }
      body.replaceChildren(...parts);
    });
  draw();
  return demo(head(T({ tr: "Bir kelime, iki dal", en: "One word, two branches" })), h("div", { class: "eb-tools" }, words, more), body);
}

// ---------------------------------------------------------------------
// 2. A soft dictionary
// ---------------------------------------------------------------------
/** Unit weights in kN/m³ from our corpus (the middle of a range where the corpus gives one). */
export const UNIT_WEIGHTS: [string, number][] = [
  ["betonarme", 25],
  ["çelik", 78.5],
  ["kereste", 5],
  ["tuğla", 18],
  ["gazbeton", 5.5],
  ["su", 9.81],
  ["kum", 19],
];
const DICT_QUERIES = ["profil", "briket", "çakıl", "ahşap", "harç", "kil", "donatı"];

export function dictDemo(): HTMLElement {
  const k = kept.dict;
  const body = h("div", { class: "eb-rows" });
  const input = h("input", {
    type: "text",
    class: "eb-input eb-short",
    value: k.query,
    "aria-label": T({ tr: "Sorgu", en: "Query" }),
  }) as HTMLInputElement;
  input.addEventListener("change", () => {
    k.query = trLower(input.value.trim());
    draw();
  });
  const beta = slider(T({ tr: "Keskinlik β", en: "Sharpness β" }), {
    min: 0,
    max: 30,
    step: 0.5,
    value: k.beta,
    format: (v) => nf(v, 1),
    onInput: (v) => {
      k.beta = v;
      draw();
    },
  });
  const draw = () =>
    withData(body, (l) => {
      const q = l.data.index.get(k.query);
      if (q === undefined) {
        body.replaceChildren(
          h("p", {
            class: "banner",
            role: "status",
            text: T({
              tr: `"${k.query}" sözlükte yok: vektörü olmayan bir sorgu soramaz.`,
              en: `"${k.query}" is not in the vocabulary: a query without a vector cannot ask.`,
            }),
          }),
        );
        return;
      }
      const U = unitsOf(l);
      const cos = UNIT_WEIGHTS.map(([w]) => {
        const u = l.data.index.get(w)!;
        let s = 0;
        for (let j = 0; j < 50; j++) s += U[q * 50 + j] * U[u * 50 + j];
        return s;
      });
      const z = cos.map((c) => Math.exp(k.beta * (c - Math.max(...cos))));
      const sum = z.reduce((a, b) => a + b, 0);
      const a = z.map((x) => x / sum);
      const mixed = a.reduce((s, x, i) => s + x * UNIT_WEIGHTS[i][1], 0);
      const top = cos.indexOf(Math.max(...cos));
      body.replaceChildren(
        h(
          "div",
          { class: "eb-bars" },
          ...UNIT_WEIGHTS.map(([w, v], i) =>
            h(
              "div",
              { class: "eb-bar-row" },
              h("span", { class: "eb-bar-name", text: `${w} (${nf(v, v % 1 ? 2 : 1)})` }),
              h("span", { class: "eb-bar" }, h("span", { class: "eb-bar-fill", style: `width: ${Math.max(1, a[i] * 100)}%` })),
              h("span", { class: "eb-bar-value", text: `${pcs(a[i])} · cos ${nf(cos[i], 2)}` }),
            ),
          ),
        ),
        h("p", {
          class: "rq-readout",
          text: T({
            tr: `Yumuşak sözlük: Σ aᵢ·vᵢ = ${nf(mixed, 1)} kN/m³. Sert sözlük (en benzer anahtar): ${UNIT_WEIGHTS[top][0]} → ${nf(UNIT_WEIGHTS[top][1], 1)} kN/m³.`,
            en: `Soft dictionary: Σ aᵢ·vᵢ = ${nf(mixed, 1)} kN/m³. Hard dictionary (the most similar key): ${UNIT_WEIGHTS[top][0]} → ${nf(UNIT_WEIGHTS[top][1], 1)} kN/m³.`,
          }),
        }),
        h("p", {
          class: "sub rq-caption",
          text:
            k.beta === 0
              ? T({
                  tr: "β = 0: her anahtar eşit sayılır, sonuç değerlerin düz ortalaması.",
                  en: "β = 0: every key counts the same; the result is the plain average of the values.",
                })
              : T({
                  tr: `β büyüdükçe ağırlık en benzer anahtarda toplanır (şimdi %${pc(Math.max(...a))}).`,
                  en: `The larger β, the more the weight gathers on the most similar key (now ${pc(Math.max(...a))}%).`,
                }),
        }),
      );
    });
  draw();
  return demo(
    head(T({ tr: "Birim hacim ağırlıkları sözlüğü", en: "A dictionary of unit weights" })),
    h(
      "div",
      { class: "eb-tools" },
      input,
      ...DICT_QUERIES.map((w) =>
        button(
          w,
          () => {
            k.query = w;
            input.value = w;
            draw();
          },
          "btn small",
        ),
      ),
    ),
    beta,
    body,
  );
}

// ---------------------------------------------------------------------
// 3. Averaging with attention: the branch classifier
// ---------------------------------------------------------------------
interface Pooled {
  average: number;
  attention: number;
  most: string[];
  least: string[];
  models: { average: Pool; attention: Pool };
  names: string[];
  test: Sentence[];
  /** chapter 6's vectors the classifiers read */
  vectors: Float64Array;
}

async function trainPools(l: Lab): Promise<void> {
  const k = kept.pool;
  if (k.running) return;
  k.running = true;
  const names = branchesOf(l.docs);
  const train = readable(l.data.train, l.vocab.length);
  const test = readable(l.data.test, l.vocab.length);
  const labels = Int32Array.from(train, (r) => names.indexOf(r.branch));
  const testLabels = Int32Array.from(test, (r) => names.indexOf(r.branch));
  const models = {} as Pooled["models"];
  for (const mode of ["average", "attention"] as const) {
    const m = await runSliced(
      (function* () {
        const gen = trainPoolSteps(train, labels, l.sgns, 50, names.length, mode);
        let last = "";
        for (;;) {
          const r = gen.next();
          if (r.done) return r.value;
          const text = T({
            tr: `${mode === "average" ? "Düz ortalama" : "Dikkat"}: ${pct(r.value)}`,
            en: `${mode === "average" ? "Plain average" : "Attention"}: ${pct(r.value)}`,
          });
          if (text !== last) {
            k.progress = last = text;
            onPage.pool?.();
          }
          yield;
        }
      })(),
    );
    models[mode] = m!;
  }
  const count = new Map<string, number>();
  for (const r of l.data.train) for (const w of r.words) count.set(w, (count.get(w) ?? 0) + 1);
  const q = models.attention.q;
  const ranked = l.vocab
    .map((w, u) => {
      let s = 0;
      for (let j = 0; j < 50; j++) s += l.sgns[u * 50 + j] * q[j];
      return [s, w] as [number, string];
    })
    .filter(([, w]) => (count.get(w) ?? 0) >= 20)
    .sort((a, b) => b[0] - a[0]);
  k.result = {
    average: poolAccuracy(models.average, test, testLabels, l.sgns),
    attention: poolAccuracy(models.attention, test, testLabels, l.sgns),
    most: ranked.slice(0, 12).map(([, w]) => w),
    least: ranked
      .slice(-8)
      .reverse()
      .map(([, w]) => w),
    models,
    names,
    test: test.filter((r) => r.words.length >= 6 && r.words.length <= 16),
    vectors: l.sgns,
  };
  k.running = false;
  onPage.pool?.();
}

export function poolDemo(): HTMLElement {
  const k = kept.pool;
  const body = h("div", { class: "eb-rows" });
  const go = button(T({ tr: "İki sınıflandırıcıyı eğit", en: "Train both classifiers" }), () => {
    void lab().then((l) => trainPools(l));
    paint();
  });
  const paint = () => {
    go.disabled = k.running || !!k.result;
    const r = k.result;
    if (!r) {
      body.replaceChildren(
        h("p", {
          class: k.running ? "eb-busy" : "sub",
          role: "status",
          text: k.running
            ? k.progress || T({ tr: "Başlıyor…", en: "Starting…" })
            : T({
                tr: "Düz ortalama ve tek sorgulu dikkat, Python'daki adımlarla eğitilir: 13.562 cümle, 30 tur. Bu bilgisayarda birkaç saniye sürer.",
                en: "The plain average and attention with one query are trained with Python's steps: 13,562 sentences, 30 epochs. It takes a few seconds on this computer.",
              }),
        }),
      );
      return;
    }
    const s = r.test[k.sentence % r.test.length];
    const lab_ = withPredictions(r, s);
    body.replaceChildren(
      h("p", {
        class: "rq-readout",
        text: T({
          tr: `Test cümlelerinde doğru dal: düz ortalama ${pct(r.average, 1)}, dikkat ${pct(r.attention, 1)}.`,
          en: `The right branch on the test sentences: plain average ${pct(r.average, 1)}, attention ${pct(r.attention, 1)}.`,
        }),
      }),
      h("p", {
        class: "sub",
        text: T({
          tr: `En çok ağırlık alan kelimeler (q·x): ${r.most.join(", ")}. En az alanlar: ${r.least.join(", ")}.`,
          en: `The words that get the most weight (q·x): ${r.most.join(", ")}. The least: ${r.least.join(", ")}.`,
        }),
      }),
      h(
        "div",
        { class: "eb-row-head" },
        h("strong", { text: T({ tr: `Bir test cümlesi (${bname(s.branch)})`, en: `A test sentence (${bname(s.branch)})` }) }),
        button(
          T({ tr: "Sonraki", en: "Next" }),
          () => {
            k.sentence++;
            paint();
          },
          "btn small",
        ),
      ),
      sentenceView(s.words, { weights: lab_.a, label: T({ tr: "Dikkatin ağırlıkları", en: "The attention's weights" }) }),
      h("p", {
        class: "sub rq-caption",
        text: T({
          tr: `Tahmin: düz ortalama ${bname(r.names[lab_.average])}, dikkat ${bname(r.names[lab_.attention])}.`,
          en: `Guess: plain average ${bname(r.names[lab_.average])}, attention ${bname(r.names[lab_.attention])}.`,
        }),
      }),
    );
  };
  onPage.pool = paint;
  paint();
  return demo(
    head(T({ tr: "Cümlenin dalı: düz ortalama mı, dikkat mi?", en: "A sentence's branch: plain average or attention?" })),
    go,
    body,
  );
}

function withPredictions(r: Pooled, s: Sentence): { a: Float64Array; average: number; attention: number } {
  const best = (z: Float64Array) => z.reduce((b, v, y) => (v > z[b] ? y : b), 0);
  const att = poolForward(r.models.attention, r.vectors, s.ids);
  const avg = poolForward(r.models.average, r.vectors, s.ids);
  return { a: att.a, average: best(avg.z), attention: best(att.z) };
}

// ---------------------------------------------------------------------
// 4. Scaled dot product and softmax
// ---------------------------------------------------------------------
const DIMS = [2, 4, 8, 16, 32, 64, 128, 256, 512];
const KEYS = 8;

/** A query and KEYS keys with independent N(0, 1) numbers; the softmax weights of q·k (divided by √d if scaled). */
function draw(d: number, scaled: boolean, rand: Rand): { s: number[]; a: number[] } {
  const q = Array.from({ length: d }, () => rand.gauss());
  const s: number[] = [];
  for (let i = 0; i < KEYS; i++) {
    let x = 0;
    for (let j = 0; j < d; j++) x += q[j] * rand.gauss();
    s.push(scaled ? x / Math.sqrt(d) : x);
  }
  const m = Math.max(...s);
  const e = s.map((x) => Math.exp(x - m));
  const z = e.reduce((a, b) => a + b, 0);
  return { s, a: e.map((x) => x / z) };
}

/**
 * The mean of the largest weight over many draws, for every size, scaled and not: computed once, in slices, the
 * first time the demo is drawn (5,400 draws of up to 512 numbers, too long for one go when the tab opens).
 */
let curves: { scaled: number[]; raw: number[] } | null = null;
let curvesJob: Promise<{ scaled: number[]; raw: number[] }> | null = null;
function* maxCurveSteps(): Generator<unknown, { scaled: number[]; raw: number[] }> {
  const out = { scaled: [] as number[], raw: [] as number[] };
  for (const scaled of [true, false])
    for (const d of DIMS) {
      const rand = new Rand(7);
      let sum = 0;
      for (let t = 0; t < 300; t++) {
        sum += Math.max(...draw(d, scaled, rand).a);
        if (t % 20 === 19) yield;
      }
      (scaled ? out.scaled : out.raw).push(sum / 300);
    }
  return out;
}
const maxCurves = (): Promise<{ scaled: number[]; raw: number[] }> => (curvesJob ??= runSliced(maxCurveSteps()).then((c) => (curves = c!)));

export function scaleDemo(): HTMLElement {
  const k = kept.scale;
  const bars = h("div", { class: "eb-bars" });
  const out = readout();
  const dim = slider(T({ tr: "Boyut d", en: "Dimension d" }), {
    min: 0,
    max: DIMS.length - 1,
    step: 1,
    value: k.dim,
    format: (v) => String(DIMS[v]),
    onInput: (v) => {
      k.dim = v;
      paint();
    },
  });
  const scale = seg(
    [
      ["yes", T({ tr: "√d'ye böl", en: "Divide by √d" })],
      ["no", T({ tr: "Ölçekleme yok", en: "Unscaled" })],
    ],
    k.scaled ? "yes" : "no",
    T({ tr: "Ölçek", en: "Scale" }),
    (v) => {
      k.scaled = v === "yes";
      paint();
    },
  );
  const again = button(T({ tr: "Yeni çekiliş", en: "New draw" }), () => {
    k.draw++;
    paint();
  });
  const plot = new XYPlot({
    label: T({
      tr: "Rastgele vektörlerde en büyük softmax ağırlığının ortalaması, boyuta göre",
      en: "The mean largest softmax weight with random vectors, by dimension",
    }),
    height: 190,
    xLog: true,
    xName: T({ tr: "boyut d", en: "dimension d" }),
    yName: T({ tr: "en büyük ağırlık", en: "largest weight" }),
    y: [0, 1],
    tip: (s, i) => ({ title: `d = ${DIMS[i]}`, rows: [{ value: nf(Number(s.y[i]), 2), label: s.name ?? "" }] }),
  });
  const curve = (c: { scaled: number[]; raw: number[] }) =>
    plot.set([
      { x: DIMS, y: c.scaled, color: "--series-1", name: T({ tr: "√d'ye bölünmüş", en: "divided by √d" }) },
      { x: DIMS, y: c.raw, color: "--series-2", name: T({ tr: "bölünmemiş", en: "not divided" }) },
      { x: DIMS, y: c.scaled, color: "--series-1", dots: true, width: 3, name: T({ tr: "√d'ye bölünmüş", en: "divided by √d" }) },
      { x: DIMS, y: c.raw, color: "--series-2", dots: true, width: 3, name: T({ tr: "bölünmemiş", en: "not divided" }) },
    ]);
  if (curves) curve(curves);
  else
    void maxCurves().then((c) => {
      curve(c);
      paint();
    });
  const paint = () => {
    const c = curves;
    const d = DIMS[k.dim];
    const { s, a } = draw(d, k.scaled, new Rand(100 + k.draw));
    const mean = s.reduce((x, y) => x + y, 0) / s.length;
    const sd = Math.sqrt(s.reduce((x, y) => x + (y - mean) ** 2, 0) / s.length);
    const maxGrad = Math.max(...a.map((w) => w * (1 - w)));
    bars.replaceChildren(
      ...a.map((w, i) =>
        h(
          "div",
          { class: "eb-bar-row" },
          h("span", {
            class: "eb-bar-name",
            text: T({ tr: `anahtar ${i + 1}: skor ${nf(s[i], 2)}`, en: `key ${i + 1}: score ${nf(s[i], 2)}` }),
          }),
          h("span", { class: "eb-bar" }, h("span", { class: "eb-bar-fill", style: `width: ${Math.max(1, w * 100)}%` })),
          h("span", { class: "eb-bar-value", text: pcs(w) }),
        ),
      ),
    );
    out.textContent =
      T({
        tr: `d = ${d}: skorların yayılması (std) ${nf(sd, 2)}, en büyük ağırlık %${pc(Math.max(...a))}, en büyük Softmax gradyanı max|∂a/∂s| = ${nf(maxGrad, 4)}.`,
        en: `d = ${d}: score spread (sd) ${nf(sd, 2)}, largest weight ${pc(Math.max(...a))}%, peak Softmax gradient max|∂a/∂s| = ${nf(maxGrad, 4)}.`,
      }) +
      (c
        ? T({
            tr: ` Ortalamada (300 çekiliş) en büyük ağırlık %${pc((k.scaled ? c.scaled : c.raw)[k.dim])}.`,
            en: ` On average (300 draws) the largest weight is ${pc((k.scaled ? c.scaled : c.raw)[k.dim])}%.`,
          })
        : T({ tr: " Ortalama hesaplanıyor…", en: " Computing the average…" }));
  };
  paint();
  return demo(
    head(T({ tr: "Bir sorgu, sekiz rastgele anahtar", en: "One query, eight random keys" })),
    h("div", { class: "eb-tools" }, dim, scale, again),
    bars,
    out,
    plot.wrap,
    lineLegend([
      { color: "--series-1", text: T({ tr: "√d'ye bölünmüş", en: "divided by √d" }) },
      { color: "--series-2", text: T({ tr: "bölünmemiş", en: "not divided" }) },
    ]),
  );
}

// ---------------------------------------------------------------------
// 5. Self-attention: the matrix of a sentence
// ---------------------------------------------------------------------
const SELF_EXAMPLES = [
  "buna güçlü kolon zayıf kiriş denir",
  "kesitin üst bölümü basınç alt bölümü çekme taşır",
  "boru ekseninin altına indiği yerlerde basınç atmosfer basıncından düşüktür",
];

export function selfDemo(): HTMLElement {
  const k = kept.self;
  const body = h("div", { class: "eb-rows" });
  const examples = seg(
    SELF_EXAMPLES.map((_, i) => [i, `${i + 1}`] as [number, string]),
    k.example,
    T({ tr: "Örnek cümle", en: "Example sentence" }),
    (v) => {
      k.example = v;
      paint();
    },
  );
  const heads = seg(
    [0, 1].map((i) => [i, T({ tr: `${i}. kafa`, en: `head ${i}` })] as [number, string]),
    k.head,
    T({ tr: "Kafa", en: "Head" }),
    (v) => {
      k.head = v;
      paint();
    },
  );
  const paint = () =>
    withData(body, (l) => {
      const w = l.models.attention;
      const { words: ws, ids } = encode(SELF_EXAMPLES[k.example], l.vocab, l.data.index);
      const p = forward(w, ids);
      const L = ws.length;
      let best = [0, 1, 0];
      for (let i = 0; i < L; i++)
        for (let j = 0; j < L; j++) {
          const diff = Math.abs(p.A[(k.head * L + i) * L + j] - p.A[(k.head * L + j) * L + i]);
          if (diff > best[2]) best = [i, j, diff];
        }
      const [i, j] = best;
      const a = (x: number, y: number) => pc(p.A[(k.head * L + x) * L + y]);
      body.replaceChildren(
        weightMatrix(ws, p.A, k.head, L, T({ tr: `${k.head}. kafanın dikkat matrisi`, en: `The attention matrix of head ${k.head}` })),
        h("p", {
          class: "rq-readout",
          text: T({
            tr: `Matris simetrik değil: "${ws[i]}" → "${ws[j]}" %${a(i, j)}, "${ws[j]}" → "${ws[i]}" %${a(j, i)}. Sorgu ve anahtar ayrı matrislerden gelir.`,
            en: `The matrix is not symmetric: "${ws[i]}" → "${ws[j]}" ${a(i, j)}%, "${ws[j]}" → "${ws[i]}" ${a(j, i)}%. The query and the key come from different matrices.`,
          }),
        }),
        h("p", {
          class: "sub rq-caption",
          text: T({
            tr: `X: ${L} × 50 (kelime vektörü + konum kodu). Q, K, V: ${L} × 50, iki kafaya 25'er sayı. Bu cümlede ${L} × ${L} = ${L * L} ağırlık, kafa başına.`,
            en: `X: ${L} × 50 (word vector + position code). Q, K, V: ${L} × 50, 25 numbers for each of the two heads. In this sentence ${L} × ${L} = ${L * L} weights, per head.`,
          }),
        }),
      );
    });
  paint();
  return demo(
    head(T({ tr: "Ana modelin dikkat matrisi", en: "The main model's attention matrix" })),
    h("div", { class: "eb-tools" }, examples, heads),
    body,
  );
}

// ---------------------------------------------------------------------
// 6. Filling blanks
// ---------------------------------------------------------------------
export function fillDemo(): HTMLElement {
  const k = kept.fill;
  const body = h("div", { class: "eb-rows" });
  const examples = h(
    "select",
    { class: "eb-input", "aria-label": T({ tr: "Örnek cümle", en: "Example sentence" }) },
    ...EXAMPLES.map((e, i) => h("option", { value: String(i), text: e.text.length > 56 ? `${e.text.slice(0, 54)}…` : e.text })),
  ) as HTMLSelectElement;
  examples.value = String(k.example);
  examples.addEventListener("change", () => {
    k.example = Number(examples.value);
    k.at = EXAMPLES[k.example].hide;
    paint();
  });
  const paint = () =>
    withData(body, (l) => {
      const V = l.vocab.length;
      const { words: ws, ids } = encode(EXAMPLES[k.example].text, l.vocab, l.data.index);
      if (ids[k.at] >= V) k.at = EXAMPLES[k.example].hide;
      const x = hide(ids, k.at, V);
      const right = ids[k.at];
      const freqTop = l.file.frequency.top.slice(0, 5);
      const total = l.data.counts.reduce((a, b) => a + b, 0);
      const freq = freqTop.map((u) => ({ word: u, p: (l.data.counts[u] + 1) / (total + V) }));
      const col = (title: string, list: { word: number; p: number }[], note: string) =>
        h(
          "div",
          { class: "at-model" },
          h("h3", { class: "eb-h3", text: title }),
          guessList(list, l.vocab, right),
          h("p", { class: "sub", text: note }),
        );
      const model = (name: "uniform" | "attention") => {
        const w = l.models[name];
        const p = forward(w, x);
        const r = rankOf(w, p, k.at, right);
        return col(
          T(MODEL_NAMES[name]),
          guesses(w, p, k.at, 5),
          T({ tr: `"${ws[k.at]}" ${int(r.rank + 1)}. sırada.`, en: `"${ws[k.at]}" ranked ${int(r.rank + 1)}.` }),
        );
      };
      const chips = sentenceView(ws, {
        selected: k.at,
        hidden: k.at,
        unknown: (i) => ids[i] === V,
        label: T({ tr: "Gizlenecek kelimeyi seçin", en: "Choose the word to hide" }),
        focus: "t-hide",
        onPick: (i) => {
          if (ids[i] < V) {
            k.at = i;
            paint();
          }
        },
      });
      keepFocus(body, () =>
        body.replaceChildren(
          chips,
          h(
            "div",
            { class: "at-models" },
            col(
              T({ tr: "Yalnızca sıklık", en: "Frequency alone" }),
              freq,
              T({ tr: "Her boşluğa aynı tahmin.", en: "The same guess for every blank." }),
            ),
            model("uniform"),
            model("attention"),
          ),
        ),
      );
    });
  paint();
  return demo(head(T({ tr: "Bir kelimeyi gizleyin", en: "Hide a word" })), examples, body);
}

// ---------------------------------------------------------------------
// 7. Order and position
// ---------------------------------------------------------------------
export function orderDemo(): HTMLElement {
  const k = kept.order;
  const body = h("div", { class: "eb-rows" });
  const mix = button(T({ tr: "Kelimeleri karıştır", en: "Shuffle the words" }), () => {
    k.shuffle++;
    paint();
  });
  const back = button(T({ tr: "Asıl sıra", en: "The real order" }), () => {
    k.shuffle = 0;
    paint();
  });
  const waves = new XYPlot({
    label: T({ tr: "Konum kodlarının üç sayısı, konuma göre", en: "Three numbers of the position codes, by position" }),
    height: 170,
    xName: T({ tr: "konum p", en: "position p" }),
    y: [-1.05, 1.05],
  });
  const P = sinusoids(32, 50);
  const xs = Array.from({ length: 32 }, (_, p) => p);
  waves.set(
    [0, 10, 30].map((dim, i) => ({
      x: xs,
      y: xs.map((p) => P[p * 50 + dim]),
      color: ["--series-1", "--series-2", "--series-3"][i],
      name: `${dim}`,
    })),
  );
  const paint = () =>
    withData(body, (l) => {
      const V = l.vocab.length;
      const e = EXAMPLES[0];
      const { words: ws, ids } = encode(e.text, l.vocab, l.data.index);
      const right = ids[e.hide];
      const base = hide(ids, e.hide, V);
      const order = k.shuffle ? [...shuffled(ws.length, new Rand(k.shuffle))] : ws.map((_, i) => i);
      const x = Int32Array.from(order, (i) => base[i]);
      const shownWords = order.map((i) => (i === e.hide ? "[MASK]" : ws[i]));
      const at = order.indexOf(e.hide);
      const probs = (name: "nopos" | "attention", xx: Int32Array, i: number) => {
        const w = l.models[name];
        const z = scores(w, forward(w, xx).H, i * w.d);
        softmaxInPlace(z);
        return z;
      };
      const diff = (name: "nopos" | "attention") => {
        const a = probs(name, base, e.hide);
        const b = probs(name, x, at);
        let m = 0;
        for (let u = 0; u < a.length; u++) m = Math.max(m, Math.abs(a[u] - b[u]));
        return m;
      };
      const col = (name: "nopos" | "attention") => {
        const w = l.models[name];
        const p = forward(w, x);
        return h(
          "div",
          { class: "at-model" },
          h("h3", { class: "eb-h3", text: T(MODEL_NAMES[name]) }),
          guessList(guesses(w, p, at, 5), l.vocab, right),
        );
      };
      body.replaceChildren(
        sentenceView(shownWords, {
          selected: at,
          label: T({ tr: "Cümle (karıştırılmış olabilir)", en: "The sentence (perhaps shuffled)" }),
        }),
        h("div", { class: "at-models" }, col("nopos"), col("attention")),
        h("p", {
          class: "rq-readout",
          text: k.shuffle
            ? T({
                tr: `Asıl sıraya göre olasılıkların en büyük değişimi: konumsuz modelde ${sci(diff("nopos"))} (yalnızca yuvarlama), konumlu modelde ${nf(diff("attention") * 100, 1)} puan.`,
                en: `The largest change of the probabilities against the real order: ${sci(diff("nopos"))} in the model without positions (rounding only), ${nf(diff("attention") * 100, 1)} points in the model with positions.`,
              })
            : T({
                tr: "Asıl sıra. Karıştırın: konumsuz modelin tahminleri hiç değişmez.",
                en: "The real order. Shuffle: the guesses of the model without positions do not change at all.",
              }),
        }),
      );
    });
  paint();
  return demo(
    head(T({ tr: "Sırayı bozmak", en: "Breaking the order" })),
    h("div", { class: "eb-tools" }, mix, back),
    body,
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Sinüs konum kodları: 0., 10. ve 30. sayı", en: "Sine position codes: numbers 0, 10 and 30" }),
    }),
    waves.wrap,
    lineLegend([
      { color: "--series-1", text: T({ tr: "0. sayı (hızlı dalga)", en: "number 0 (fast wave)" }) },
      { color: "--series-2", text: T({ tr: "10. sayı", en: "number 10" }) },
      { color: "--series-3", text: T({ tr: "30. sayı (yavaş dalga)", en: "number 30 (slow wave)" }) },
    ]),
  );
}

// ---------------------------------------------------------------------
// 8. Heads, and what attention costs
// ---------------------------------------------------------------------
export function headsDemo(): HTMLElement {
  const k = kept.heads;
  const body = h("div", { class: "eb-rows" });
  const cost = readout();
  const heads = seg(
    [0, 1].map((i) => [i, T({ tr: `${i}. kafa`, en: `head ${i}` })] as [number, string]),
    k.head,
    T({ tr: "Kafa", en: "Head" }),
    (v) => {
      k.head = v;
      paint();
    },
  );
  const length = slider(T({ tr: "Cümle uzunluğu n", en: "Sentence length n" }), {
    min: 3,
    max: 11,
    step: 1,
    value: Math.log2(k.length),
    format: (v) => int(2 ** v),
    onInput: (v) => {
      k.length = 2 ** v;
      paintCost();
    },
  });
  const paintCost = () => {
    const n = k.length;
    cost.textContent = T({
      tr: `${int(n)} kelime: kafa başına ${int(n * n)} ağırlık; skorlar için ${int(n * n * 25)} çarpma (d_h = 25). Uzunluk iki katına çıkınca iş dört katına çıkar.`,
      en: `${int(n)} words: ${int(n * n)} weights per head; ${int(n * n * 25)} multiplications for the scores (d_h = 25). Twice the length, four times the work.`,
    });
  };
  const paint = () =>
    withData(body, (l) => {
      const e = EXAMPLES[8];
      const V = l.vocab.length;
      const { words: ws, ids } = encode(e.text, l.vocab, l.data.index);
      const p = forward(l.models.attention, hide(ids, e.hide, V));
      const L = ws.length;
      const row = p.A.subarray((k.head * L + e.hide) * L, (k.head * L + e.hide + 1) * L);
      const dist = l.file.heads[k.head];
      const reach = (dist.length - 2) / 2;
      body.replaceChildren(
        sentenceView(ws, {
          weights: row,
          selected: e.hide,
          hidden: e.hide,
          label: T({ tr: `${k.head}. kafanın ağırlıkları`, en: `The weights of head ${k.head}` }),
        }),
        h("p", {
          class: "sub rq-caption",
          text: T({
            tr: `Bütün test cümlelerinde bu kafa kendisine %${pc(dist[reach])}, bir önceki ve sonraki kelimeye %${pc(dist[reach - 1])} ve %${pc(dist[reach + 1])}, 6 kelimeden uzaklara %${pc(dist[dist.length - 1])} verir.`,
            en: `Over all test sentences this head gives itself ${pc(dist[reach])}%, the word before and after ${pc(dist[reach - 1])}% and ${pc(dist[reach + 1])}%, words more than 6 away ${pc(dist[dist.length - 1])}%.`,
          }),
        }),
      );
    });
  paint();
  paintCost();
  return demo(head(T({ tr: "İki kafa, iki bakış", en: "Two heads, two ways of looking" })), heads, body, multiHeadFlowSvg(), length, cost);
}

/** Compact Split → Parallel Attend → Concat (Wₒ) architectural flow diagram for Multi-Head Attention. */
function multiHeadFlowSvg(): HTMLElement {
  const W = 500;
  const H = 112;
  const root = svg("svg", {
    viewBox: `0 0 ${W} ${H}`,
    class: "tf-align-svg",
    role: "img",
    "aria-label": T({
      tr: "Çok kafalı dikkat akışı: W_Q, W_K, W_V ile bölme, paralel dikkat ve Wₒ ile birleştirme",
      en: "Multi-head attention flow: project via W_Q, W_K, W_V, attend in parallel, concat via Wₒ",
    }),
  });
  const box = (x: number, y: number, w: number, hh: number, label: string, sub: string, color: string) => {
    root.append(svg("rect", { x, y, width: w, height: hh, rx: 7, fill: color, "fill-opacity": 0.14, stroke: color, "stroke-width": 1.4 }));
    const t1 = svgText(x + w / 2, y + hh / 2 - 2, label, "tick", "middle");
    t1.setAttribute("fill", "var(--text)");
    t1.setAttribute("font-weight", "600");
    const t2 = svgText(x + w / 2, y + hh / 2 + 12, sub, "tick", "middle");
    t2.setAttribute("fill", "var(--text-2)");
    root.append(t1, t2);
  };
  box(6, 34, 72, 44, "x (d=50)", T({ tr: "girdi", en: "input" }), "var(--muted)");
  box(
    118,
    10,
    136,
    40,
    T({ tr: "Kafa 0 (dₕ=25)", en: "Head 0 (dₕ=25)" }),
    T({ tr: "W_Q,W_K,W_V (50→25) · yakın", en: "W_Q,W_K,W_V (50→25) · local" }),
    "var(--series-1)",
  );
  box(
    118,
    62,
    136,
    40,
    T({ tr: "Kafa 1 (dₕ=25)", en: "Head 1 (dₕ=25)" }),
    T({ tr: "W_Q,W_K,W_V (50→25) · geniş", en: "W_Q,W_K,W_V (50→25) · wide" }),
    "var(--series-2)",
  );
  box(282, 34, 96, 44, T({ tr: "Birleştir", en: "Concat" }), "25 + 25 = 50", "var(--series-3)");
  box(404, 34, 90, 44, "× Wₒ", T({ tr: "kafa harmanı", en: "mix heads" }), "var(--accent)");
  for (const [x1, y1, x2, y2] of [
    [78, 48, 118, 30],
    [78, 64, 118, 82],
    [254, 30, 282, 48],
    [254, 82, 282, 64],
    [378, 56, 404, 56],
  ]) {
    root.append(svg("line", { x1, y1, x2, y2, stroke: "var(--muted)", "stroke-width": 1.4 }));
  }
  return h("div", { class: "rq-valve" }, root);
}
