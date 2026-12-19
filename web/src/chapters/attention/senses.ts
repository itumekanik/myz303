/**
 * Chapter 7, Meanings tab: a word with several meanings ("basınç": the stress in concrete, the pressure of water)
 * in every sentence it occurs in. Chapter 6 gave it one vector for all of them; the attention layer gives it a new
 * one in each sentence (h at its place). A map of those vectors (their two principal components), coloured by
 * branch; what the model expects in the word's place, branch by branch; and how well three kinds of vectors keep
 * the branches apart, honestly next to chapter 6's plain average of the other words.
 */
import { h } from "../../shared/core.js";
import { runSliced } from "../../engines/run.ts";
import { pca2 } from "../../engines/text/space.ts";
import { trLower } from "../../engines/text/text.ts";
import { scores, topK } from "../../engines/attention/model.ts";
import { averageOfOthers, contextVectors, nearestSameGroupSteps, occurrences } from "../../engines/attention/read.ts";
import type { Sentence } from "../../engines/attention/sentences.ts";
import {
  bname,
  branchPicker,
  busy,
  button,
  int,
  keepFocus,
  legend,
  pct,
  ScatterMap,
  seg,
  sentenceView,
  T,
  withLab,
  type Lab,
  type MapPoint,
} from "./page.ts";

/** Words with more than one meaning in the corpus, with their largest branches (Attention_Corpus.POLYSEMY). */
export const POLYSEMY = ["basınç", "akım", "hız", "temel", "şiddet", "kaplama", "kaynak"];

type Mode = "visible" | "hidden" | "average";

const MODES: Record<Mode, { tr: string; en: string }> = {
  visible: { tr: "Dikkat: kelime yerinde", en: "Attention: the word in place" },
  hidden: { tr: "Dikkat: kelime gizli", en: "Attention: the word hidden" },
  average: { tr: "Diğer kelimelerin düz ortalaması", en: "Plain average of the other words" },
};

const state = {
  word: "basınç",
  mode: "visible" as Mode,
  slots: [] as (string | null)[],
  picked: null as number | null,
  byDocument: false,
};

type Occurrence = { row: Sentence; at: number };

interface Found {
  word: string;
  /** the occurrences in the chosen branches, and their vectors in the three ways (n × d each) */
  shown: Occurrence[];
  vectors: Record<Mode, Float64Array>;
  share: Record<Mode, number>;
  /** for every occurrence, the one of another sentence with the nearest vector (−1: none) */
  nearest: Record<Mode, Int32Array>;
  largest: number;
}

let L: Lab | null = null;
let started = false;
/** the chosen word's vectors; null while they are computed */
let found: Found | null = null;
/** the request being computed: a newer one (another word, other branches) cancels the older */
let job = 0;
let occ: { word: string; all: Occurrence[] } | null = null;
const root = (): HTMLElement => document.getElementById("as-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });
const allRows = (l: Lab): Sentence[] => [...l.data.train, ...l.data.valid, ...l.data.test];

/** The branches of a word's sentences, the most frequent first (ties: the order they were met). */
function byBranch(all: { row: Sentence }[]): { branch: string; n: number }[] {
  const by = new Map<string, number>();
  for (const o of all) by.set(o.row.branch, (by.get(o.row.branch) ?? 0) + 1);
  return [...by.entries()].map(([branch, n]) => ({ branch, n })).sort((a, b) => b.n - a.n);
}

/** Every occurrence of the chosen word (kept for the last word asked). */
function occurrencesOf(word: string): Occurrence[] {
  if (occ?.word !== word) occ = { word, all: occurrences(allRows(L!), word) };
  return occ.all;
}

/**
 * A word's sentences in the chosen branches and their vectors; the shares of same-branch neighbours. It yields
 * every 8 occurrences: a frequent word has thousands, a second of work in one piece.
 */
function* computeSteps(word: string, slots: (string | null)[], all: Occurrence[]): Generator<unknown, Found> {
  const l = L!;
  const chosen = new Set(slots.filter(Boolean) as string[]);
  const shown = all.filter((o) => chosen.has(o.row.branch));
  const w = l.models.attention;
  const d = w.d;
  const visible = new Float64Array(shown.length * d);
  const hidden = new Float64Array(shown.length * d);
  for (let k = 0; k < shown.length; k += 8) {
    const part = shown.slice(k, k + 8);
    visible.set(contextVectors(w, part, false), k * d);
    hidden.set(contextVectors(w, part, true), k * d);
    yield;
  }
  const vectors: Record<Mode, Float64Array> = { visible, hidden, average: averageOfOthers(l.sgns, d, shown) };
  const groups = shown.map((o) => o.row.branch);
  const where = shown.map((o) => o.row); // a neighbour from the same sentence does not count
  const share = {} as Record<Mode, number>;
  const nearest = {} as Record<Mode, Int32Array>;
  for (const m of Object.keys(vectors) as Mode[]) {
    const r = yield* nearestSameGroupSteps(vectors[m], shown.length, d, groups, where);
    share[m] = r.share;
    nearest[m] = r.nearest;
  }
  const counts = byBranch(shown);
  return { word, shown, vectors, share, nearest, largest: shown.length ? counts[0].n / shown.length : 0 };
}

/** Computes the chosen word's vectors in slices, then draws them; meanwhile the cards say they are being computed. */
async function load(): Promise<void> {
  const my = ++job;
  found = null;
  render();
  const f = await runSliced(computeSteps(state.word, [...state.slots], occurrencesOf(state.word)), () => my !== job);
  if (!f || my !== job) return;
  found = f;
  render();
}

const waiting = (): HTMLElement =>
  busy(
    T({
      tr: `"${state.word}" kelimesinin cümlelerdeki vektörleri hesaplanıyor…`,
      en: `Computing the vectors of "${state.word}" in its sentences…`,
    }),
  );

/** A few words around the word, for a tooltip. */
const snippet = (r: Sentence, at: number): string =>
  `${at > 3 ? "… " : ""}${r.words.slice(Math.max(0, at - 3), at + 4).join(" ")}${at + 4 < r.words.length ? " …" : ""}`;

// ---------------------------------------------------------------------
// The word
// ---------------------------------------------------------------------
function chooseWord(word: string): void {
  const w = trLower(word.trim());
  if (!w) return; // an empty box asks for nothing
  state.word = w;
  state.picked = null;
  state.slots = byBranch(occurrencesOf(w))
    .slice(0, 3)
    .map((b) => b.branch);
  void load();
}

function wordCard(): HTMLElement {
  const input = h("input", {
    type: "text",
    id: "as-word",
    class: "eb-input eb-short",
    value: state.word,
    "aria-label": T({ tr: "Kelime", en: "Word" }),
  }) as HTMLInputElement;
  input.addEventListener("change", () => chooseWord(input.value));
  const all = occurrencesOf(state.word);
  const counts = byBranch(all);
  const known = L!.data.index.has(state.word);
  return card(
    h("h2", { text: T({ tr: "Bir kelime, birçok cümle", en: "One word, many sentences" }) }),
    intro(
      T({
        tr: `6. bölümün word2vec'i her kelimeye tek bir vektör verdi: "basınç" betonarmede gerilme, hidrolikte suyun basıncı olsa da vektörü aynıydı. Dikkat katmanı bir kelimeye geçtiği her cümlede yeni bir vektör verir: kelimenin yerindeki çıktı h, kendi vektörüyle cümleden topladıklarının toplamıdır. Bir kelime seçin; geçtiği cümleler derlemin bütün belgelerinden.`,
        en: `Chapter 6's word2vec gave every word one vector: "basınç" is stress in reinforced concrete and the pressure of water in hydraulics, but its vector was the same. The attention layer gives a word a new vector in every sentence it occurs in: the output h at its place, its own vector plus what it gathered from the sentence. Choose a word; its sentences come from all the documents of the corpus.`,
      }),
    ),
    h(
      "div",
      { class: "eb-tools" },
      input,
      button(T({ tr: "Göster", en: "Show" }), () => chooseWord(input.value)),
    ),
    h(
      "div",
      { class: "eb-tools", role: "group", "aria-label": T({ tr: "Birkaç anlamı olan kelimeler", en: "Words with several meanings" }) },
      ...POLYSEMY.map((w) => button(w, () => chooseWord(w), "btn small")),
    ),
    all.length
      ? h("p", {
          class: "sub",
          text: T({
            tr: `"${state.word}" ${int(all.length)} kez geçiyor (${int(new Set(all.map((o) => o.row)).size)} cümlede): ${counts
              .slice(0, 6)
              .map((c) => `${bname(c.branch)} ${int(c.n)}`)
              .join(", ")}${counts.length > 6 ? ", …" : "."}`,
            en: `"${state.word}" occurs ${int(all.length)} times (in ${int(new Set(all.map((o) => o.row)).size)} sentences): ${counts
              .slice(0, 6)
              .map((c) => `${bname(c.branch)} ${int(c.n)}`)
              .join(", ")}${counts.length > 6 ? ", …" : "."}`,
          }),
        })
      : h("p", {
          class: "banner",
          role: "status",
          text: known
            ? T({ tr: `"${state.word}" hiçbir cümlede yok.`, en: `"${state.word}" is in no sentence.` })
            : T({
                tr: `"${state.word}" sözlükte yok (derlemde 5'ten az geçiyor): model onu [UNK] olarak görür.`,
                en: `"${state.word}" is not in the vocabulary (it occurs fewer than 5 times): the model sees it as [UNK].`,
              }),
        }),
  );
}

// ---------------------------------------------------------------------
// The map
// ---------------------------------------------------------------------
let map: ScatterMap | null = null;
let pickedBox: HTMLElement | null = null;
let pointNumber: HTMLInputElement | null = null;
let scopeReading: HTMLElement | null = null;
let projection: { data: Found; mode: Mode; points: MapPoint[] } | null = null;
const documentNeighbours = new WeakMap<Found, Partial<Record<Mode, Int32Array>>>();
let neighbourJob = 0;

const documentResult = (f: Found) => documentNeighbours.get(f)?.[state.mode];

async function findDocumentNeighbours(): Promise<void> {
  const job = ++neighbourJob;
  const f = found;
  if (!f || !state.byDocument || documentResult(f)) return;
  const mode = state.mode;
  const groups = f.shown.map((o) => o.row.branch);
  const documents = f.shown.map((o) => o.row.doc);
  const result = await runSliced(
    nearestSameGroupSteps(f.vectors[mode], f.shown.length, L!.models.attention.d, groups, documents),
    () => neighbourJob !== job || found !== f,
  );
  if (!result || neighbourJob !== job || found !== f) return;
  documentNeighbours.set(f, { ...documentNeighbours.get(f), [mode]: result.nearest });
  drawMap();
}

function drawScopeReading(f: Found): void {
  const nearest = state.byDocument ? documentResult(f) : f.nearest[state.mode];
  if (!scopeReading) return;
  if (!nearest) {
    scopeReading.textContent = T({ tr: "Farklı belgelerde komşu aranıyor…", en: "Finding neighbours in other documents…" });
    return;
  }
  let eligible = 0;
  let sameBranch = 0;
  nearest.forEach((k, i) => {
    if (k < 0) return;
    eligible++;
    if (f.shown[i].row.branch === f.shown[k].row.branch) sameBranch++;
  });
  scopeReading.textContent = eligible
    ? T({
        tr: `Aynı daldan en yakın komşu: ${int(sameBranch)} / ${int(eligible)} geçiş.`,
        en: `Nearest neighbour from the same branch: ${int(sameBranch)} / ${int(eligible)} occurrences.`,
      })
    : T({ tr: "Seçili kapsamda karşılaştırılabilir komşu yok.", en: "There are no eligible neighbours in this scope." });
}

function drawMap(): void {
  const f = found;
  if (!f || !map) return;
  drawScopeReading(f);
  if (state.picked !== null && state.picked >= f.shown.length) state.picked = null;
  const n = f.shown.length;
  if (n < 3) {
    map.set({ points: [] });
    return;
  }
  if (projection?.data !== f || projection.mode !== state.mode) {
    const { points } = pca2(f.vectors[state.mode], n, L!.models.attention.d);
    projection = {
      data: f,
      mode: state.mode,
      points: f.shown.map((o, k) => ({
        x: points[2 * k],
        y: points[2 * k + 1],
        group: state.slots.indexOf(o.row.branch),
        word: snippet(o.row, o.at),
        index: k,
      })),
    };
  }
  const near = state.picked !== null ? nearestOf(state.picked) : -1;
  map.set({ points: projection.points, selected: state.picked, neighbours: near >= 0 ? [near] : [] });
  if (pointNumber && state.picked !== null) pointNumber.value = String(state.picked + 1);
  map.setLabel(
    T({
      tr: `"${f.word}" kelimesinin ${int(n)} geçişteki vektörlerinin haritası (${T(MODES[state.mode])}), dallara göre renkli`,
      en: `A map of the vectors of "${f.word}" at its ${int(n)} occurrences (${T(MODES[state.mode])}), coloured by branch`,
    }),
  );
  drawPicked();
}

const nearestOf = (k: number): number => (state.byDocument ? (documentResult(found!)?.[k] ?? -1) : found!.nearest[state.mode][k]);

function drawPicked(): void {
  const f = found;
  if (!pickedBox || !f) return;
  if (state.picked === null || state.picked >= f.shown.length) {
    pickedBox.replaceChildren(
      h("p", {
        class: "sub",
        text: T({
          tr: "Bir nokta veya cümle numarası seçin. Cümlesi ve en yakın komşusu burada görünür.",
          en: "Select a point or a sentence number. Its sentence and nearest neighbour appear here.",
        }),
      }),
    );
    return;
  }
  const show = (k: number, head: string) => {
    const o = f.shown[k];
    return h(
      "div",
      { class: "eb-row", "data-attention-doc": o.row.doc },
      h("div", { class: "eb-row-head" }, h("strong", { text: head }), h("span", { class: "eb-count", text: bname(o.row.branch) })),
      h("p", { class: "sub", lang: "tr", text: L!.docs[o.row.doc].title }),
      sentenceView(o.row.words, { selected: o.at, label: head }),
    );
  };
  const near = nearestOf(state.picked);
  const chosen = show(
    state.picked,
    T({
      tr: `Seçilen cümle (${state.picked + 1} / ${f.shown.length})`,
      en: `The chosen sentence (${state.picked + 1} / ${f.shown.length})`,
    }),
  );
  if (near < 0) {
    pickedBox.replaceChildren(
      chosen,
      h("p", {
        class: "sub",
        text:
          state.byDocument && !documentResult(f)
            ? ""
            : T({ tr: "Seçili kapsamda aday komşu yok.", en: "There is no eligible neighbour in this scope." }),
      }),
    );
    return;
  }
  const same = f.shown[near].row.branch === f.shown[state.picked].row.branch;
  pickedBox.replaceChildren(
    chosen,
    show(near, T({ tr: "Vektörü en yakın cümle", en: "The sentence with the nearest vector" })),
    h("p", {
      class: "sub",
      text: same
        ? T({ tr: "İkisi aynı daldan.", en: "Both come from the same branch." })
        : T({ tr: "İkisi farklı dallardan.", en: "They come from different branches." }),
    }),
  );
}

function mapCard(f: Found | null): HTMLElement {
  const pick = (k: number) => {
    state.picked = k;
    drawMap();
  };
  map = new ScatterMap(T({ tr: "Kelimenin cümlelerdeki vektörleri", en: "The word's vectors in its sentences" }), pick, 420);
  pickedBox = h("div", { id: "as-neighbours", class: "eb-rows", "aria-live": "polite" });
  scopeReading = h("p", { id: "as-neighbour-scope-reading", class: "sub", role: "status" });
  const scope = h("input", { type: "checkbox", id: "as-other-docs" }) as HTMLInputElement;
  scope.checked = state.byDocument;
  scope.addEventListener("change", () => {
    state.byDocument = scope.checked;
    drawMap();
    void findDocumentNeighbours();
  });
  // the points one by one, for the keyboard (the map itself takes clicks only)
  const step = (by: number) => {
    const n = found?.shown.length ?? 0;
    if (!n) return;
    pick(state.picked === null ? (by > 0 ? 0 : n - 1) : (state.picked + by + n) % n);
  };
  const count = f?.shown.length ?? 0;
  pointNumber = null;
  let jump: HTMLFormElement | null = null;
  if (count >= 3) {
    const input = h("input", {
      id: "as-point-number",
      type: "number",
      min: 1,
      max: count,
      step: 1,
      value: (state.picked ?? 0) + 1,
      required: true,
    }) as HTMLInputElement;
    pointNumber = input;
    jump = h(
      "form",
      { class: "point-editor" },
      h("label", {}, T({ tr: "Cümle numarası", en: "Sentence number" }), input),
      h("button", { type: "submit", class: "btn small", text: T({ tr: "Cümleyi seç", en: "Select sentence" }) }),
    ) as HTMLFormElement;
    jump.addEventListener("submit", (event) => {
      event.preventDefault();
      const index = input.valueAsNumber - 1;
      if (Number.isInteger(index) && index >= 0 && index < count) pick(index);
    });
  }
  const walk = h(
    "div",
    { class: "eb-tools", role: "group", "aria-label": T({ tr: "Haritanın noktaları", en: "The map's points" }) },
    button(T({ tr: "◀ Önceki nokta", en: "◀ Previous point" }), () => step(-1), "btn small"),
    button(T({ tr: "Sonraki nokta ▶", en: "Next point ▶" }), () => step(1), "btn small"),
  );
  const modes = seg(
    (Object.keys(MODES) as Mode[]).map((m) => [m, T(MODES[m])] as [Mode, string]),
    state.mode,
    T({ tr: "Vektör", en: "Vector" }),
    (v) => {
      state.mode = v;
      drawMap();
      void findDocumentNeighbours();
    },
  );
  const picker = branchPicker(state.slots, () => {
    state.picked = null;
    void load();
  });
  return card(
    h("h2", { text: T({ tr: "Cümlelerdeki vektörlerin haritası", en: "A map of the vectors in the sentences" }) }),
    intro(
      T({
        tr: `Her nokta kelimenin bir cümledeki vektörü; renk cümlenin dalı. Harita 50 boyutlu vektörlerin en çok yayıldığı iki yönü gösterir (PCA). "Kelime yerinde": çıktı h. "Kelime gizli": aynı cümlede kelime [MASK] olunca h; artık yalnızca bağlamın söyledikleri. "Düz ortalama": 6. bölümün vektörleriyle diğer kelimelerin ortalaması, dikkatsiz bağlam. 6. bölümün word2vec'i kelimenin kendisine bu haritada tek bir nokta verirdi. En çok üç dal seçilebilir.`,
        en: `Every point is the word's vector in one sentence; the colour is the sentence's branch. The map shows the two directions along which the 50-dimensional vectors spread the most (PCA). "The word in place": the output h. "The word hidden": h in the same sentence with the word turned into [MASK]; only what the context says. "Plain average": the mean of the other words with chapter 6's vectors, context without attention. Chapter 6's word2vec would give the word itself a single point on this map. Up to three branches can be chosen.`,
      }),
    ),
    picker,
    modes,
    !f
      ? waiting()
      : f.shown.length >= 3
        ? map.wrap
        : h("p", {
            class: "banner",
            role: "status",
            text: T({ tr: "Bu dallarda en az üç cümle gerekir.", en: "These branches need at least three sentences." }),
          }),
    legend(state.slots),
    f && f.shown.length >= 3 ? walk : null,
    jump,
    f
      ? h(
          "label",
          { class: "eb-check" },
          scope,
          T({ tr: "Yalnız farklı belgelerden komşu ara", en: "Only find neighbours in other documents" }),
        )
      : null,
    f ? scopeReading : null,
    f ? pickedBox : null,
  );
}

// ---------------------------------------------------------------------
// What the model expects in the word's place
// ---------------------------------------------------------------------
function expectCard(f: Found | null): HTMLElement {
  const w = L!.models.attention;
  const d = w.d;
  const groups = state.slots.filter(Boolean) as string[];
  const column = (g: Found, b: string): HTMLElement => {
    const ks = g.shown.map((o, k) => (o.row.branch === b ? k : -1)).filter((k) => k >= 0);
    if (!ks.length)
      return h(
        "div",
        { class: "at-model" },
        h("h3", { class: "eb-h3", text: `${bname(b)} (0)` }),
        h("p", { class: "sub", text: T({ tr: "Kelime bu dalda geçmiyor.", en: "The word does not occur in this branch." }) }),
      );
    const mean = new Float64Array(d);
    for (const k of ks) for (let j = 0; j < d; j++) mean[j] += g.vectors.hidden[k * d + j] / ks.length;
    const z = scores(w, mean);
    for (let u = 0; u < z.length; u++) z[u] -= w.bias[u]; // h·e(u): the word's frequency share b(u) left out
    const top = topK(z, 8);
    return h(
      "div",
      { class: "at-model" },
      h("h3", { class: "eb-h3", text: `${bname(b)} (${int(ks.length)})` }),
      h(
        "ol",
        { class: "at-guesses" },
        ...top.map((t) =>
          h("li", { class: L!.vocab[t.word] === g.word ? "right" : null }, h("span", { class: "at-guess-word", text: L!.vocab[t.word] })),
        ),
      ),
    );
  };
  const cols = f ? groups.map((b) => column(f, b)) : [];
  return card(
    h("h2", { text: T({ tr: "Kelimenin yerinde model ne bekliyor?", en: "What does the model expect in the word's place?" }) }),
    intro(
      T({
        tr: `Kelime gizliyken bir dalın cümlelerindeki vektörlerin ortalaması alınıp boşluk doldurulursa: modelin o daldaki bağlamdan beklediği kelimeler. Skordan kelimenin sıklık payı (b) çıkarıldı; yoksa her listenin başında "ve", "bir" olurdu. Aynı boşluk, her dalda başka bir kelime ailesi çağırıyor.`,
        en: `Average the vectors of one branch's sentences with the word hidden, and fill the blank with that: the words the model expects from the context in that branch. The word's frequency share (b) was taken out of the score; otherwise every list would start with "ve" and "bir". The same blank calls up a different family of words in each branch.`,
      }),
    ),
    !f
      ? waiting()
      : groups.length
        ? h("div", { class: "at-models" }, ...cols)
        : h("p", { class: "sub", text: T({ tr: "Bir dal seçin.", en: "Choose a branch." }) }),
  );
}

// ---------------------------------------------------------------------
// How well the branches separate
// ---------------------------------------------------------------------
let tableBox: HTMLElement | null = null;
const table: Map<string, Found> = new Map();

function shareRow(f: Found): HTMLElement {
  return h(
    "tr",
    {},
    h("th", { scope: "row", text: f.word }),
    h("td", { text: int(f.shown.length) }),
    h("td", { text: pct(f.largest) }),
    h("td", { text: pct(f.share.visible) }),
    h("td", { text: pct(f.share.hidden) }),
    h("td", { text: pct(f.share.average) }),
  );
}

function drawTable(): void {
  if (!tableBox) return;
  const rows = POLYSEMY.map((w) => table.get(w)).filter(Boolean) as Found[];
  tableBox.replaceChildren(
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
            ...[
              { tr: "Kelime", en: "Word" },
              { tr: "Geçiş", en: "Occurrences" },
              { tr: "En kalabalık dal", en: "Largest branch" },
              MODES.visible,
              MODES.hidden,
              MODES.average,
            ].map((t) => h("th", { scope: "col", text: T(t) })),
          ),
        ),
        h("tbody", {}, ...rows.map(shareRow)),
      ),
    ),
    ...(rows.length < POLYSEMY.length
      ? [busy(T({ tr: `Hesaplanıyor: ${rows.length} / ${POLYSEMY.length}`, en: `Computing: ${rows.length} / ${POLYSEMY.length}` }))]
      : []),
  );
}

function shareCard(): HTMLElement {
  tableBox = h("div", { "aria-live": "polite" });
  drawTable();
  return card(
    h("h2", { text: T({ tr: "Alan komşuluğu", en: "Topic neighbours" }) }),
    intro(
      T({
        tr: `Başka bir cümledeki en yakın kelime vektörü aynı daldan mı? Tablo, kelimenin en sık geçtiği üç dalda bu soruya verilen evet oranını gösterir (aynı belgedeki farklı cümleler de aday olabilir; yukarıdaki belge filtresi haritadaki seçili kelimeye uygulanır). "En kalabalık dal" hep en sık dalı seçmenin sonucudur. Cümlenin diğer kelimelerinin düz ortalaması yedi örneğin altısında dikkat vektöründen 6–9 puan yüksektir — çünkü düz ortalama cümledeki tüm konu kelimelerini eşit harmanlar; tek katmanlı boşluk doldurma modeli ise dalı değil eksik kelimeyi tahmin etmek için en yakın 1–2 komşuya odaklanmayı öğrenir. Farklı anlamlar için cümleleri okuyup kullanımın neye işaret ettiğine bakın.`,
        en: `Is the nearest word vector from another sentence in the same branch? The table shows the yes rate in the word's three largest branches (other sentences from the same document may also qualify; the filter above applies to the selected word on the map). "Largest branch" always guesses the most common branch. Plain averaging beats the attention vector by 6–9 points on six of seven words — because it blends every topic word equally, whereas a single-layer blank-filling model learns to focus narrowly on the 1–2 neighbours that predict the missing slot. Read the sentences themselves to compare the word's senses.`,
      }),
    ),
    tableBox,
  );
}

async function fillTable(): Promise<void> {
  const l = L!;
  for (const w of POLYSEMY) {
    if (table.has(w)) continue;
    const f = await runSliced(
      (function* () {
        const all = occurrences(allRows(l), w);
        yield;
        const slots = byBranch(all)
          .slice(0, 3)
          .map((b) => b.branch);
        return yield* computeSteps(w, slots, all);
      })(),
    );
    if (f) table.set(w, f);
    drawTable();
  }
}

// ---------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------
function render(): void {
  if (!L) return;
  const f = found;
  keepFocus(root(), () => {
    root().replaceChildren(h("div", { class: "eb-tab" }, wordCard(), mapCard(f), expectCard(f), shareCard()));
    drawMap();
    void findDocumentNeighbours();
  });
}

function begin(): void {
  if (started) return;
  started = true;
  withLab(root(), (l) => {
    L = l;
    state.slots = byBranch(occurrencesOf(state.word))
      .slice(0, 3)
      .map((b) => b.branch);
    void load();
    void fillTable();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "senses") begin();
});
document.addEventListener("lang-change", () => {
  if (L) render();
});
