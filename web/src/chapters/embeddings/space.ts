/**
 * Chapter 6, Embedding space tab: the word vectors Embeddings_Corpus.py trained on the corpus (word2vec with two
 * seeds and counting, data/text-models.js), read on the page. A map of the chosen branches' words (their two
 * principal components), a word's nearest neighbours and where it occurs, analogies (b − a + c) with how they
 * fare in all three models, search by meaning next to TF-IDF, and words with more than one meaning.
 */
import { h } from "../../shared/core.js";
import { analogy, cosines, neighbours, pca2, pick } from "../../engines/text/space.ts";
import { search as tfidfSearch, TfIdf, topK, type Csr } from "../../engines/text/tfidf.ts";
import { paragraphs, trLower, words, type Paragraph } from "../../engines/text/text.ts";
import type { Corpus } from "../../engines/text/corpus.ts";
import {
  bname,
  branchPicker,
  button,
  corpus,
  int,
  legend,
  MODEL_NAMES,
  MODEL_ORDER,
  nameable,
  nf,
  pct,
  plain,
  ScatterMap,
  seg,
  spaces,
  swatch,
  T,
  whenLoaded,
  type MapPoint,
  type ModelName,
  type Spaces,
  type Vectors,
} from "./page.ts";

const state = {
  model: "sgns-0" as ModelName,
  word: "kolon",
  slots: ["betonarme", "hidrolik", "ulastirma-trafik"] as (string | null)[],
  shared: false,
  abc: ["beton", "basınç", "donatı"] as [string, string, string],
  keep: false,
  query: "kolon donatısı paslanırsa ne olur",
};

/** Words with more than one meaning in the corpus (the Theory tab's last section explains why they matter). */
const POLYSEMY = ["şerit", "kemer", "şiddet", "yol", "temel", "kaynak", "akım", "kesit", "yatak", "kapasite", "dalga", "akma"];

let data: { S: Spaces; c: Corpus } | null = null;
let started = false;
const root = (): HTMLElement => document.getElementById("es-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });
const vec = (): Vectors => data!.S.models[state.model];

/** The branch of a word as a slot of the map (0–2), or −1. */
function slotOf(i: number): number {
  const b = data!.S.label[i];
  return b < 0 ? -1 : state.slots.indexOf(data!.S.names[b]);
}

// ---------------------------------------------------------------------
// The map
// ---------------------------------------------------------------------
let map: ScatterMap | null = null;
let mapNote: HTMLElement | null = null;
let mapLegend: HTMLElement | null = null;
let mapWords: HTMLSelectElement | null = null;

function drawMap(): void {
  if (!data || !map || !mapNote || !mapLegend || !mapWords) return;
  const { S } = data;
  const m = vec();
  const d = m.dim;
  const chosen = new Set(state.slots.filter(Boolean).map((b) => S.names.indexOf(b!)));
  const counts = S.file.counts;
  const fit: number[] = [];
  for (let i = 0; i < counts.length; i++) if (counts[i] >= 10 && chosen.has(S.label[i])) fit.push(i);
  if (fit.length < 3) {
    map.set({ points: [] });
    mapWords.replaceChildren();
    mapWords.disabled = true;
    mapNote.textContent = T({ tr: "Bu dallarda yeterli kelime yok.", en: "These branches have too few words." });
    return;
  }
  const P = pca2(pick(m.unit, d, fit), fit.length, d);
  // the mean of the fitted words, to put other words on the same two axes
  const mean = new Float64Array(d);
  for (const i of fit) for (let j = 0; j < d; j++) mean[j] += m.unit[i * d + j] / fit.length;
  const project = (i: number): [number, number] => {
    let a = 0;
    let b = 0;
    for (let j = 0; j < d; j++) {
      const v = m.unit[i * d + j] - mean[j];
      a += v * P.axes[j * 2];
      b += v * P.axes[j * 2 + 1];
    }
    return [a, b];
  };
  const sel = m.index.get(state.word) ?? null;
  const near = sel !== null ? neighbours(m.unit, d, m.words, sel, 8).map((n) => n.index) : [];
  const points: MapPoint[] = fit.map((i, r) => ({
    x: P.points[r * 2],
    y: P.points[r * 2 + 1],
    group: slotOf(i),
    word: m.words[i],
    index: i,
  }));
  const have = new Set(fit);
  const extra = new Set<number>();
  if (state.shared) for (let i = 0; i < counts.length; i++) if (counts[i] >= 40 && S.label[i] < 0) extra.add(i);
  for (const i of sel !== null ? [sel, ...near] : []) if (!have.has(i)) extra.add(i);
  for (const i of extra) {
    const [x, y] = project(i);
    points.push({ x, y, group: slotOf(i), word: m.words[i], index: i });
  }
  // name the most frequent words of every branch
  const named = new Set<number>();
  for (let slot = 0; slot < 3; slot++)
    fit
      .filter((i) => slotOf(i) === slot && nameable(m.words[i]))
      .slice(0, 10)
      .forEach((i) => named.add(i));
  mapWords.disabled = named.size === 0;
  mapWords.replaceChildren(
    h("option", { value: "", text: T({ tr: "Haritadan kelime seçin", en: "Choose a word from the map" }) }),
    ...Array.from(named, (i) => h("option", { value: m.words[i], text: `${m.words[i]} · ${bname(S.names[S.label[i]])}` })),
  );
  if (sel !== null && named.has(sel)) mapWords.value = m.words[sel];
  map.set({ points, named, selected: sel, neighbours: near });
  map.setLabel(
    T({
      tr: `${int(fit.length)} kelimelik harita: ${state.slots
        .filter(Boolean)
        .map((b) => bname(b!))
        .join(", ")}`,
      en: `A map of ${int(fit.length)} words: ${state.slots
        .filter(Boolean)
        .map((b) => bname(b!))
        .join(", ")}`,
    }),
  );
  mapLegend.replaceChildren(
    legend(state.slots, state.shared || extra.size ? T({ tr: "başka dal ya da ortak", en: "another branch or shared" }) : undefined),
  );
  mapNote.textContent = T({
    tr: `Seçilen dalların en az 10 kez geçen ${int(fit.length)} kelimesi. İki eksen, vektörlerdeki değişimin ${pct(P.variance[0] + P.variance[1])} kadarını gösteriyor. Haritaya tıklayın veya listeden bir kelime seçin. Haritadaki çizgiler ve aşağıdaki liste, ${d} boyutta bulunan en yakın komşuları gösterir.`,
    en: `The ${int(fit.length)} words of the chosen branches that occur at least 10 times. The two axes show ${pct(P.variance[0] + P.variance[1])} of the variation in the vectors. Click the map or choose a word from the list. The lines on the map and the list below show the nearest neighbours found in ${d} dimensions.`,
  });
}

function mapCard(): HTMLElement {
  map = new ScatterMap(T({ tr: "Kelime haritası", en: "A map of words" }), (i) => selectWord(data!.S.file.words[i]));
  mapNote = h("p", { class: "sub" });
  mapLegend = h("div");
  const choices = h("select", {
    class: "eb-input",
    "aria-label": T({ tr: "Haritadaki etiketli kelimeler", en: "Labelled words on the map" }),
  }) as HTMLSelectElement;
  mapWords = choices;
  choices.addEventListener("change", () => {
    if (choices.value) selectWord(choices.value);
  });
  const picker = branchPicker(state.slots, () => drawMap());
  const shared = h(
    "label",
    { class: "eb-check" },
    h("input", { type: "checkbox" }),
    h("span", { text: T({ tr: "Ortak kelimeleri de göster (gri)", en: "Also show shared words (grey)" }) }),
  );
  const box = shared.querySelector("input") as HTMLInputElement;
  box.checked = state.shared;
  box.addEventListener("change", () => {
    state.shared = box.checked;
    drawMap();
  });
  return card(
    h("h2", { text: T({ tr: "Harita", en: "The map" }) }),
    intro(
      T({
        tr: "En çok üç dal seçin. Her kelime, en sık geçtiği dalın rengini ve şeklini alır (sıklığının en az dörtte üçü o daldaysa); öbürleri ortak kelimedir.",
        en: "Choose up to three branches. Every word takes the colour and shape of the branch it occurs in most (if at least three quarters of its frequency is there); the others are shared words.",
      }),
    ),
    picker,
    shared,
    choices,
    mapLegend,
    map.wrap,
    mapNote,
  );
}

// ---------------------------------------------------------------------
// A word: its neighbours and where it occurs
// ---------------------------------------------------------------------
let wordBox: HTMLElement | null = null;
let wordInput: HTMLInputElement | null = null;

function selectWord(w: string): void {
  state.word = trLower(w.trim());
  if (wordInput) wordInput.value = state.word;
  drawWord();
  drawMap();
}

function drawWord(): void {
  if (!data || !wordBox) return;
  const { S } = data;
  const m = vec();
  const i = m.index.get(state.word);
  if (i === undefined) {
    wordBox.replaceChildren(
      h("p", {
        class: "banner",
        text: T({
          tr: `"${state.word}" sözlükte yok: derlemde 5'ten az geçiyor ya da hiç geçmiyor. Kelimelerle çalışan bir model onu tanımaz.`,
          en: `"${state.word}" is not in the vocabulary: it occurs fewer than 5 times in the corpus, or never. A model that works with words does not know it.`,
        }),
      }),
    );
    return;
  }
  const near = neighbours(m.unit, m.dim, m.words, i, 10);
  const B = S.names.length;
  const per = Array.from({ length: B }, (_, j) => S.count[i * B + j]);
  const most = Math.max(...per);
  const branchOf = (k: number) => (S.label[k] < 0 ? T({ tr: "ortak", en: "shared" }) : bname(S.names[S.label[k]]));
  wordBox.replaceChildren(
    h(
      "div",
      { class: "rq-pair" },
      h(
        "div",
        {},
        h("h3", {
          class: "eb-h3",
          text: T({ tr: `"${state.word}" için en yakın 10 kelime (kosinüs)`, en: `The 10 words nearest "${state.word}" (cosine)` }),
        }),
        h(
          "ol",
          { class: "eb-near" },
          ...near.map((n) => {
            const b = button(
              n.word,
              () => {
                const focused = wordBox!.contains(document.activeElement);
                selectWord(n.word);
                // the list is new: the keyboard focus goes to the first neighbour of the word just chosen
                if (focused) (wordBox!.querySelector(".eb-near .eb-link") as HTMLElement | null)?.focus();
              },
              "eb-link",
            );
            return h(
              "li",
              {},
              swatch(slotOf(n.index), 10),
              b,
              h(
                "span",
                { class: "eb-bar eb-bar-small" },
                h("span", { class: "eb-bar-fill", style: `width:${Math.max(0, n.cos * 100).toFixed(1)}%` }),
              ),
              h("span", { class: "eb-num", text: nf(n.cos, 2) }),
              h("span", { class: "eb-muted", text: branchOf(n.index) }),
            );
          }),
        ),
      ),
      h(
        "div",
        {},
        h("h3", {
          class: "eb-h3",
          text: T({
            tr: `"${state.word}" derlemde ${int(S.file.counts[i])} kez; dallara göre:`,
            en: `"${state.word}" occurs ${int(S.file.counts[i])} times in the corpus; by branch:`,
          }),
        }),
        h(
          "div",
          { class: "eb-bars" },
          ...per.map((c, j) =>
            h(
              "div",
              { class: "eb-bar-row" },
              h("span", { class: "eb-bar-name", text: bname(S.names[j]) }),
              h(
                "span",
                { class: "eb-bar" },
                h("span", { class: "eb-bar-fill", style: `width:${((100 * c) / Math.max(1, most)).toFixed(1)}%` }),
              ),
              h("span", { class: "eb-bar-value", text: int(c) }),
            ),
          ),
        ),
      ),
    ),
  );
}

function wordCard(): HTMLElement {
  const S = data!.S;
  const list = h("datalist", { id: "es-words" }, ...S.file.words.slice(0, 3000).map((w) => h("option", { value: w })));
  wordInput = h("input", {
    type: "text",
    class: "eb-input",
    list: "es-words",
    value: state.word,
    "aria-label": T({ tr: "Bir kelime", en: "A word" }),
  }) as HTMLInputElement;
  wordInput.addEventListener("change", () => selectWord(wordInput!.value));
  wordBox = h("div", { "aria-live": "polite" });
  const poly = h(
    "div",
    { class: "eb-births" },
    h("span", { text: T({ tr: "Çok anlamlı kelimeler:", en: "Words with more than one meaning:" }) }),
    ...POLYSEMY.filter((w) => S.models[state.model].index.has(w)).map((w) => button(w, () => selectWord(w), "btn small")),
  );
  drawWord();
  return card(
    h("h2", { text: T({ tr: "Bir kelime seçin", en: "Choose a word" }) }),
    intro(
      T({
        tr: "Yakınlık kosinüs benzerliğiyle ölçülür: iki vektör arasındaki açının kosinüsü, 1 aynı yön, 0 dik. Komşular kelimenin hangi bağlamlarda geçtiğini söyler. Çok anlamlı bir kelimenin komşuları birden çok dala dağılır: her kelimeye tek vektör düştüğü için anlamları karışır.",
        en: "Nearness is measured by cosine similarity: the cosine of the angle between two vectors, 1 for the same direction, 0 for perpendicular. The neighbours tell in which contexts the word occurs. The neighbours of a word with more than one meaning spread over several branches: every word gets one vector, so its meanings mix.",
      }),
    ),
    h("div", { class: "eb-tools" }, wordInput, list, poly),
    wordBox,
  );
}

// ---------------------------------------------------------------------
// Analogies
// ---------------------------------------------------------------------
let analogyBox: HTMLElement | null = null;

function drawAnalogy(): void {
  if (!data || !analogyBox) return;
  const m = vec();
  const ids = state.abc.map((w) => m.index.get(trLower(w.trim())));
  if (ids.some((i) => i === undefined)) {
    const missing = state.abc.filter((_, k) => ids[k] === undefined);
    analogyBox.replaceChildren(
      h("p", {
        class: "banner",
        text: T({ tr: `Sözlükte yok: ${missing.join(", ")}`, en: `Not in the vocabulary: ${missing.join(", ")}` }),
      }),
    );
    return;
  }
  const [a, b, c] = ids as [number, number, number];
  const r = analogy(m.unit, m.dim, m.words, [a, b, c], 5);
  const [wa, wb, wc] = [a, b, c].map((i) => m.words[i]);
  const all = state.keep ? cosinesOf(m, [a, b, c]) : null;
  const top = all ? topK(all, 5).map((j) => ({ word: m.words[j], index: j, cos: all[j] })) : r.top;
  analogyBox.replaceChildren(
    h("p", { class: "eb-analogy-q", text: `${wa} : ${wb} = ${wc} : ?   (${wb} − ${wa} + ${wc})` }),
    h(
      "ol",
      { class: "eb-near" },
      ...top.map((n) =>
        h(
          "li",
          { class: [a, b, c].includes(n.index) ? "eb-input-word" : "" },
          swatch(slotOf(n.index), 10),
          button(n.word, () => selectWord(n.word), "eb-link"),
          h(
            "span",
            { class: "eb-bar eb-bar-small" },
            h("span", { class: "eb-bar-fill", style: `width:${Math.max(0, n.cos * 100).toFixed(1)}%` }),
          ),
          h("span", { class: "eb-num", text: nf(n.cos, 2) }),
          [a, b, c].includes(n.index) ? h("span", { class: "eb-muted", text: T({ tr: "giriş kelimesi", en: "an input word" }) }) : null,
        ),
      ),
    ),
    h("p", {
      class: "sub",
      text: state.keep
        ? T({
            tr: `Girişler dışlanmayınca en yakın kelime çoğu zaman girişlerden biri; benzetme listelerinde a, b ve c bu yüzden dışlanır.`,
            en: `With the inputs kept, the nearest word is often one of them; that is why analogy tests leave a, b and c out.`,
          })
        : T({
            tr: `Girişler dışlandı. Dışlanmasalardı en yakın kelime "${r.kept.word}" olurdu.`,
            en: `The inputs are left out. Had they been kept, the nearest word would be "${r.kept.word}".`,
          }),
    }),
  );
}

function cosinesOf(m: Vectors, [a, b, c]: number[]): Float64Array {
  const d = m.dim;
  const q = new Float64Array(d);
  for (let j = 0; j < d; j++) q[j] = m.unit[b * d + j] - m.unit[a * d + j] + m.unit[c * d + j];
  const norm = Math.hypot(...q);
  for (let j = 0; j < d; j++) q[j] /= norm;
  return cosines(m.unit, d, q);
}

function analogyCard(): HTMLElement {
  const S = data!.S;
  const inputs = state.abc.map((w, k) => {
    const input = h("input", {
      type: "text",
      class: "eb-input eb-short",
      list: "es-words",
      value: w,
      "aria-label": ["a", "b", "c"][k],
    }) as HTMLInputElement;
    input.addEventListener("change", () => {
      state.abc[k] = input.value;
      drawAnalogy();
    });
    return input;
  });
  analogyBox = h("div", { "aria-live": "polite" });
  const keep = h(
    "label",
    { class: "eb-check" },
    h("input", { type: "checkbox" }),
    h("span", { text: T({ tr: "a, b ve c'yi dışlama", en: "Do not leave a, b and c out" }) }),
  );
  const keepBox = keep.querySelector("input") as HTMLInputElement;
  keepBox.checked = state.keep;
  keepBox.addEventListener("change", () => {
    state.keep = keepBox.checked;
    drawAnalogy();
  });
  // the table of the analogies written before the corpus: where the expected word lands in each model
  const rows = S.file.analogies;
  const kindOf = (r: (typeof rows)[number]) => {
    const ranks = MODEL_ORDER.map((n) => r.rank[n]);
    return ranks.every((x) => x === 1) ? 0 : ranks.some((x) => x <= 3) ? 1 : 2;
  };
  const groups: [number, { tr: string; en: string }][] = [
    [0, { tr: "Üç modelde de birinci", en: "First in all three models" }],
    [1, { tr: "Bir modelde ilk üçte", en: "In the first three of some model" }],
    [2, { tr: "Tutmayanlar", en: "Those that fail" }],
  ];
  const table = h(
    "div",
    { class: "eb-analogies" },
    ...groups.map(([g, title]) => {
      const mine = rows.filter((r) => kindOf(r) === g);
      return h(
        "details",
        { open: g === 0 ? "" : null },
        h("summary", { text: `${T(title)} (${mine.length})` }),
        h(
          "div",
          { class: "yo-table-wrap" },
          h(
            "table",
            { class: "yo-table" },
            h(
              "thead",
              {},
              h(
                "tr",
                {},
                h("th", { scope: "col", text: T({ tr: "Benzetme", en: "Analogy" }) }),
                ...MODEL_ORDER.map((n) => h("th", { scope: "col", text: T(MODEL_NAMES[n]) })),
              ),
            ),
            h(
              "tbody",
              {},
              ...mine.map((r) => {
                const [a, b, c, d] = r.words;
                const go = button(
                  `${b} − ${a} + ${c} = ${d}`,
                  () => {
                    state.abc = [a, b, c];
                    inputs.forEach((inp, k) => (inp.value = state.abc[k]));
                    drawAnalogy();
                  },
                  "eb-link",
                );
                return h(
                  "tr",
                  {},
                  h("td", {}, go),
                  ...MODEL_ORDER.map((n) => h("td", { class: r.rank[n] === 1 ? "eb-good" : "", text: `${int(r.rank[n])}.` })),
                );
              }),
            ),
          ),
        ),
      );
    }),
  );
  drawAnalogy();
  const robust = rows.filter((r) => kindOf(r) === 0).length;
  return card(
    h("h2", { text: T({ tr: "Benzetmeler: a : b = c : ?", en: "Analogies: a : b = c : ?" }) }),
    intro(
      T({
        tr: `"Kral − erkek + kadın ≈ kraliçe" hesabının bizim derlemdeki benzerleri. Cevap, b − a + c vektörüne en yakın kelimedir. Derlem yazılmadan önce ${int(rows.length)} benzetme yazıldı; ${int(robust)} tanesi sayımda ve iki word2vec tohumunda birinci çıkıyor. Tablodaki sayı, beklenen kelimenin kaçıncı çıktığı. Benzetmeler küçük bir derlemde kırılgandır: derlem büyüdükçe liste değişti.`,
        en: `Our corpus's versions of "king − man + woman ≈ queen". The answer is the word nearest the vector b − a + c. ${int(rows.length)} analogies were written before the corpus; ${int(robust)} of them come first with counting and with both word2vec seeds. The number in the table is where the expected word lands. Analogies are fragile in a small corpus: the list changed as the corpus grew.`,
      }),
    ),
    h(
      "div",
      { class: "eb-tools" },
      inputs[0],
      h("span", { text: ":" }),
      inputs[1],
      h("span", { text: "=" }),
      inputs[2],
      h("span", { text: ": ?" }),
      keep,
    ),
    analogyBox,
    table,
  );
}

// ---------------------------------------------------------------------
// Search by meaning
// ---------------------------------------------------------------------
interface Index {
  units: Paragraph[];
  tfidf: TfIdf;
  X: Csr;
  /** per model: every paragraph as the idf-weighted mean of its words' unit vectors, scaled to length 1 */
  vectors: Partial<Record<ModelName, { values: Float64Array; usable: Uint8Array }>>;
}
let index: Index | null = null;
let searchBox: HTMLElement | null = null;

function meanVector(m: Vectors, tfidf: TfIdf, ws: readonly string[]): Float64Array {
  const d = m.dim;
  const v = new Float64Array(d);
  for (const w of ws) {
    const i = m.index.get(w);
    const k = tfidf.index.get(w);
    if (i === undefined || k === undefined) continue;
    const weight = tfidf.idf[k];
    for (let j = 0; j < d; j++) v[j] += weight * m.unit[i * d + j];
  }
  const norm = Math.hypot(...v);
  if (norm > 0) for (let j = 0; j < d; j++) v[j] /= norm;
  return v;
}

function drawSearch(): void {
  if (!data || !searchBox) return;
  index ??= (() => {
    const units = paragraphs(data.c.docs);
    const tfidf = new TfIdf(units.map((u) => u.words));
    return { units, tfidf, X: tfidf.matrix(units.map((u) => u.words)), vectors: {} };
  })();
  const ix = index;
  const m = vec();
  const stored = (ix.vectors[state.model] ??= (() => {
    const values = new Float64Array(ix.units.length * m.dim);
    const usable = new Uint8Array(ix.units.length);
    ix.units.forEach((u, r) => {
      const v = meanVector(m, ix.tfidf, u.words);
      values.set(v, r * m.dim);
      usable[r] = Number(v.some((n) => n !== 0));
    });
    return { values, usable };
  })());
  const qWords = words(state.query);
  const lexical = tfidfSearch(ix.X, ix.tfidf.vector(qWords), 5).filter((hit) => hit.score > 0);
  const q = meanVector(m, ix.tfidf, qWords);
  const hasVector = q.some((n) => n !== 0);
  const scores = hasVector ? cosines(stored.values, m.dim, q) : [];
  const semantic = topK(scores, 5, (row) => !stored.usable[row]).map((row) => ({ row, score: scores[row] }));
  const known = qWords.filter((w) => ix.tfidf.index.has(w));
  const unknown = qWords.filter((w) => !ix.tfidf.index.has(w));
  const embedded = known.filter((w) => m.index.has(w));
  const noVector = known.filter((w) => !m.index.has(w));
  const list = (hits: { row: number; score: number }[], empty: string) =>
    !hits.length
      ? h("p", { class: "sub", text: empty })
      : h(
          "ol",
          { class: "eb-hits" },
          ...hits.map(({ row, score }) => {
            const u = ix.units[row];
            const d = data!.c.docs[u.doc];
            return h(
              "li",
              {},
              h(
                "div",
                { class: "eb-hit-head" },
                h("strong", { text: bname(d.branch) }),
                h("span", { class: "eb-muted", text: ` · ${d.title}` }),
                h("span", { class: "eb-num", text: nf(score, 3) }),
              ),
              h("p", { text: plain(u.text).length > 260 ? `${plain(u.text).slice(0, 260)}…` : plain(u.text) }),
              h(
                "details",
                {},
                h("summary", { text: T({ tr: "Kaynak ve tam paragraf", en: "Source and full paragraph" }) }),
                h("p", { class: "sub", text: `${T({ tr: "Derlem dosyası", en: "Corpus file" })} · ${d.file}` }),
                h("p", { text: plain(u.text) }),
              ),
            );
          }),
        );
  searchBox.replaceChildren(
    h("p", {
      class: "sub",
      text: T({
        tr: `TF-IDF sözlüğündeki kelimeler: ${known.join(", ") || "yok"}${unknown.length ? `; olmayanlar: ${unknown.join(", ")}` : ""}.`,
        en: `Words in the TF-IDF vocabulary: ${known.join(", ") || "none"}${unknown.length ? `; absent: ${unknown.join(", ")}` : ""}.`,
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: `Gömme hesabına katılan kelimeler: ${embedded.join(", ") || "yok"}.${noVector.length ? ` TF-IDF'te olup gömme sözlüğünde olmayanlar: ${noVector.join(", ")}.` : ""}`,
        en: `Words used for the embedding: ${embedded.join(", ") || "none"}.${noVector.length ? ` In TF-IDF but absent from the embedding vocabulary: ${noVector.join(", ")}.` : ""}`,
      }),
    }),
    h(
      "div",
      { class: "rq-pair" },
      h(
        "div",
        {},
        h("h3", { class: "eb-h3", text: T({ tr: "TF-IDF: aynı kelimeler", en: "TF-IDF: the same words" }) }),
        list(
          lexical,
          T({
            tr: "Eşleşen bir şey yok: sorgunun hiçbir kelimesi paragraflarda geçmiyor.",
            en: "Nothing matches: none of the query's words occurs in the paragraphs.",
          }),
        ),
      ),
      h(
        "div",
        {},
        h("h3", {
          class: "eb-h3",
          text: T({
            tr: `Gömmeler: yakın anlamlar (${T(MODEL_NAMES[state.model])})`,
            en: `Embeddings: near meanings (${T(MODEL_NAMES[state.model])})`,
          }),
        }),
        list(
          semantic,
          T(
            hasVector
              ? { tr: "Karşılaştırılacak paragraf vektörü yok.", en: "There are no paragraph vectors to compare." }
              : { tr: "Bu sorgu için kullanılabilir gömme vektörü yok.", en: "This query has no usable embedding vector." },
          ),
        ),
      ),
    ),
  );
}

function searchCard(): HTMLElement {
  const input = h("input", {
    type: "text",
    class: "eb-input eb-wide",
    value: state.query,
    "aria-label": T({ tr: "Soru", en: "Query" }),
  }) as HTMLInputElement;
  searchBox = h("div", { "aria-live": "polite" });
  const run = () => {
    state.query = input.value;
    drawSearch();
  };
  const submit = h(
    "form",
    { class: "eb-tools" },
    input,
    h("button", { type: "submit", class: "btn", text: T({ tr: "Ara", en: "Search" }) }),
  );
  submit.addEventListener("submit", (event: Event) => {
    event.preventDefault();
    run();
  });
  drawSearch();
  return card(
    h("h2", { text: T({ tr: "Anlamsal arama", en: "Search by meaning" }) }),
    intro(
      T({
        tr: `Derlemin ${int(index?.units.length ?? 0)} paragrafında iki arama. TF-IDF aynı kelimeleri bulur. Gömme araması, kullanılabilir kelime vektörlerini ağırlıklı olarak ortalar. Seyrek "aashto" sorgusunu deneyin. Sonra bir sonucu açıp tam paragrafın sorunuzla ilişkisini kontrol edin.`,
        en: `Two searches over the corpus's ${int(index?.units.length ?? 0)} paragraphs. TF-IDF looks for matching words. Embedding search takes a weighted mean of the available word vectors. Try the rare query "aashto". Then open a result to check how the full paragraph relates to your question.`,
      }),
    ),
    submit,
    button(T({ tr: "Seyrek sorgu: aashto", en: "Rare query: aashto" }), () => {
      input.value = "aashto";
      run();
    }),
    searchBox,
    h(
      "p",
      { class: "sub" },
      T({
        tr: "Bir arama sonucu soruya yakın görünebilir. Cevabın hangi cümleye dayandığını bir sonraki deneyde sınayın.",
        en: "A search result can look relevant to the question. In the next experiment, check which sentence actually supports the answer.",
      }),
      " ",
      h("a", { href: "retrieval.html#deneme", text: T({ tr: "RAG laboratuvarı", en: "RAG lab" }) }),
    ),
  );
}

// ---------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------

function render(): void {
  if (!data) return;
  const models = seg(
    MODEL_ORDER.map((n) => [n, T(MODEL_NAMES[n])] as [ModelName, string]),
    state.model,
    T({ tr: "Model", en: "Model" }),
    (v) => {
      state.model = v;
      drawMap();
      drawWord();
      drawAnalogy();
      drawSearch();
    },
  );
  const m = data.S.models[state.model];
  const head = card(
    h("h2", { text: T({ tr: "Gömme uzayı", en: "The embedding space" }) }),
    intro(
      T({
        tr: `Embeddings_Corpus.py'nin derlemle eğittiği üç model: word2vec iki ayrı tohumla ve sayım (PPMI + SVD). Sözlükte en az 5 kez geçen ${int(m.words.length)} kelime var, her biri ${m.dim} sayılık bir vektör (sayfaya sayı başına 8 bitle geldi). Modeli seçin; aşağıdaki her şey o modelle hesaplanır.`,
        en: `The three models Embeddings_Corpus.py trained on the corpus: word2vec with two seeds, and counting (PPMI + SVD). The vocabulary holds the ${int(m.words.length)} words that occur at least 5 times, each a vector of ${m.dim} numbers (sent to the page in 8 bits per number). Choose a model; everything below is computed with it.`,
      }),
    ),
    models,
  );
  root().replaceChildren(h("div", { class: "eb-tab" }, head, wordCard(), mapCard(), analogyCard(), searchCard()));
  drawMap();
}

function begin(): void {
  if (started) return;
  started = true;
  whenLoaded(
    () => Promise.all([spaces(), corpus()]),
    root(),
    ([S, c]) => {
      data = { S, c };
      render();
    },
  );
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "space") begin();
});
document.addEventListener("lang-change", () => {
  if (data) render();
});
