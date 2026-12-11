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
import { averageOfOthers, contextVectors, nearestSameGroup, occurrences } from "../../engines/attention/read.ts";
import type { Sentence } from "../../engines/attention/sentences.ts";
import {
  bname,
  branchPicker,
  busy,
  button,
  int,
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
  average: { tr: "Öbür kelimelerin düz ortalaması", en: "Plain average of the other words" },
};

const state = {
  word: "basınç",
  mode: "visible" as Mode,
  slots: [] as (string | null)[],
  picked: null as number | null,
};

interface Found {
  word: string;
  all: { row: Sentence; at: number }[];
  /** the occurrences in the chosen branches, and their vectors in the three ways (n × d each) */
  shown: { row: Sentence; at: number }[];
  vectors: Record<Mode, Float64Array>;
  share: Record<Mode, number>;
  largest: number;
}

let L: Lab | null = null;
let started = false;
let found: Found | null = null;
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

/** A word's sentences in the chosen branches and their vectors; the shares of same-branch neighbours. */
function compute(word: string, slots: (string | null)[]): Found {
  const l = L!;
  const all = occurrences(allRows(l), word);
  const chosen = new Set(slots.filter(Boolean) as string[]);
  const shown = all.filter((o) => chosen.has(o.row.branch));
  const w = l.models.attention;
  const vectors: Record<Mode, Float64Array> = {
    visible: contextVectors(w, shown, false),
    hidden: contextVectors(w, shown, true),
    average: averageOfOthers(l.sgns, w.d, shown),
  };
  const groups = shown.map((o) => o.row.branch);
  const share = {} as Record<Mode, number>;
  for (const m of Object.keys(vectors) as Mode[]) share[m] = nearestSameGroup(vectors[m], shown.length, w.d, groups).share;
  const counts = byBranch(shown);
  return { word, all, shown, vectors, share, largest: shown.length ? counts[0].n / shown.length : 0 };
}

/** A few words around the word, for a tooltip. */
const snippet = (r: Sentence, at: number): string =>
  `${at > 3 ? "… " : ""}${r.words.slice(Math.max(0, at - 3), at + 4).join(" ")}${at + 4 < r.words.length ? " …" : ""}`;

// ---------------------------------------------------------------------
// The word
// ---------------------------------------------------------------------
function chooseWord(word: string): void {
  const l = L!;
  const w = trLower(word.trim());
  state.word = w;
  state.picked = null;
  found = null;
  const all = occurrences(allRows(l), w);
  state.slots = byBranch(all)
    .slice(0, 3)
    .map((b) => b.branch);
  render();
}

function wordCard(): HTMLElement {
  const input = h("input", {
    type: "text",
    class: "eb-input eb-short",
    value: state.word,
    "aria-label": T({ tr: "Kelime", en: "Word" }),
  }) as HTMLInputElement;
  input.addEventListener("change", () => chooseWord(input.value));
  const f = found!;
  const counts = byBranch(f.all);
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
    h("div", { class: "eb-tools" }, ...POLYSEMY.map((w) => button(w, () => chooseWord(w), "btn small"))),
    f.all.length
      ? h("p", {
          class: "sub",
          text: T({
            tr: `"${state.word}" ${int(f.all.length)} cümlede: ${counts
              .slice(0, 6)
              .map((c) => `${bname(c.branch)} ${int(c.n)}`)
              .join(", ")}${counts.length > 6 ? ", …" : ""}.`,
            en: `"${state.word}" is in ${int(f.all.length)} sentences: ${counts
              .slice(0, 6)
              .map((c) => `${bname(c.branch)} ${int(c.n)}`)
              .join(", ")}${counts.length > 6 ? ", …" : ""}.`,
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

function drawMap(): void {
  const f = found;
  if (!f || !map) return;
  const n = f.shown.length;
  if (n < 3) {
    map.set({ points: [] });
    return;
  }
  const d = L!.models.attention.d;
  const { points } = pca2(f.vectors[state.mode], n, d);
  const pts: MapPoint[] = f.shown.map((o, k) => ({
    x: points[2 * k],
    y: points[2 * k + 1],
    group: state.slots.indexOf(o.row.branch),
    word: snippet(o.row, o.at),
    index: k,
  }));
  map.set({ points: pts, selected: state.picked, neighbours: state.picked !== null ? [nearestOf(state.picked)] : [] });
  map.setLabel(
    T({
      tr: `"${f.word}" kelimesinin ${int(n)} cümledeki vektörlerinin haritası (${T(MODES[state.mode])}), dallara göre renkli`,
      en: `A map of the vectors of "${f.word}" in ${int(n)} sentences (${T(MODES[state.mode])}), coloured by branch`,
    }),
  );
  drawPicked();
}

function nearestOf(k: number): number {
  const f = found!;
  return nearestSameGroup(
    f.vectors[state.mode],
    f.shown.length,
    L!.models.attention.d,
    f.shown.map((o) => o.row.branch),
  ).nearest[k];
}

function drawPicked(): void {
  const f = found;
  if (!pickedBox || !f) return;
  if (state.picked === null || state.picked >= f.shown.length) {
    pickedBox.replaceChildren(
      h("p", {
        class: "sub",
        text: T({
          tr: "Bir noktaya tıklayın: cümlesi ve en yakın komşusu burada görünür.",
          en: "Click a point: its sentence and its nearest neighbour show here.",
        }),
      }),
    );
    return;
  }
  const show = (k: number, head: string) => {
    const o = f.shown[k];
    return h(
      "div",
      { class: "eb-row" },
      h("div", { class: "eb-row-head" }, h("strong", { text: head }), h("span", { class: "eb-count", text: bname(o.row.branch) })),
      sentenceView(o.row.words, { selected: o.at, label: head }),
    );
  };
  const near = nearestOf(state.picked);
  const same = f.shown[near].row.branch === f.shown[state.picked].row.branch;
  pickedBox.replaceChildren(
    show(state.picked, T({ tr: "Seçilen cümle", en: "The chosen sentence" })),
    show(near, T({ tr: "Vektörü en yakın cümle", en: "The sentence with the nearest vector" })),
    h("p", {
      class: "sub",
      text: same
        ? T({ tr: "İkisi aynı daldan.", en: "Both come from the same branch." })
        : T({ tr: "İkisi farklı dallardan.", en: "They come from different branches." }),
    }),
  );
}

function mapCard(): HTMLElement {
  map = new ScatterMap(
    T({ tr: "Kelimenin cümlelerdeki vektörleri", en: "The word's vectors in its sentences" }),
    (k) => {
      state.picked = k;
      drawMap();
    },
    420,
  );
  pickedBox = h("div", { class: "eb-rows", "aria-live": "polite" });
  const modes = seg(
    (Object.keys(MODES) as Mode[]).map((m) => [m, T(MODES[m])] as [Mode, string]),
    state.mode,
    T({ tr: "Vektör", en: "Vector" }),
    (v) => {
      state.mode = v;
      drawMap();
    },
  );
  const picker = branchPicker(state.slots, () => {
    found = compute(state.word, state.slots);
    state.picked = null;
    render();
  });
  const f = found!;
  return card(
    h("h2", { text: T({ tr: "Cümlelerdeki vektörlerin haritası", en: "A map of the vectors in the sentences" }) }),
    intro(
      T({
        tr: `Her nokta kelimenin bir cümledeki vektörü; renk cümlenin dalı. Harita 50 boyutlu vektörlerin en çok yayıldığı iki yönü gösterir (PCA). "Kelime yerinde": çıktı h. "Kelime gizli": aynı cümlede kelime [MASK] olunca h; artık yalnızca bağlamın söyledikleri. "Düz ortalama": 6. bölümün vektörleriyle öbür kelimelerin ortalaması, dikkatsiz bağlam. 6. bölümün word2vec'i kelimenin kendisine bu haritada tek bir nokta verirdi. En çok üç dal seçilebilir.`,
        en: `Every point is the word's vector in one sentence; the colour is the sentence's branch. The map shows the two directions along which the 50-dimensional vectors spread the most (PCA). "The word in place": the output h. "The word hidden": h in the same sentence with the word turned into [MASK]; only what the context says. "Plain average": the mean of the other words with chapter 6's vectors, context without attention. Chapter 6's word2vec would give the word itself a single point on this map. Up to three branches can be chosen.`,
      }),
    ),
    picker,
    modes,
    f.shown.length >= 3
      ? map.wrap
      : h("p", {
          class: "banner",
          role: "status",
          text: T({ tr: "Bu dallarda en az üç cümle gerekir.", en: "These branches need at least three sentences." }),
        }),
    legend(state.slots),
    pickedBox,
  );
}

// ---------------------------------------------------------------------
// What the model expects in the word's place
// ---------------------------------------------------------------------
function expectCard(): HTMLElement {
  const f = found!;
  const w = L!.models.attention;
  const d = w.d;
  const groups = state.slots.filter(Boolean) as string[];
  const cols = groups.map((b) => {
    const ks = f.shown.map((o, k) => (o.row.branch === b ? k : -1)).filter((k) => k >= 0);
    const mean = new Float64Array(d);
    for (const k of ks) for (let j = 0; j < d; j++) mean[j] += f.vectors.hidden[k * d + j] / ks.length;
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
          h("li", { class: L!.vocab[t.word] === f.word ? "right" : null }, h("span", { class: "at-guess-word", text: L!.vocab[t.word] })),
        ),
      ),
    );
  });
  return card(
    h("h2", { text: T({ tr: "Kelimenin yerinde model ne bekliyor?", en: "What does the model expect in the word's place?" }) }),
    intro(
      T({
        tr: `Kelime gizliyken bir dalın cümlelerindeki vektörlerin ortalaması alınıp boşluk doldurulursa: modelin o daldaki bağlamdan beklediği kelimeler. Skordan kelimenin sıklık payı (b) çıkarıldı; yoksa her listenin başında "ve", "bir" olurdu. Aynı boşluk, her dalda başka bir kelime ailesi çağırıyor.`,
        en: `Average the vectors of one branch's sentences with the word hidden, and fill the blank with that: the words the model expects from the context in that branch. The word's frequency share (b) was taken out of the score; otherwise every list would start with "ve" and "bir". The same blank calls up a different family of words in each branch.`,
      }),
    ),
    groups.length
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
              { tr: "Cümle", en: "Sentences" },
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
    h("h2", { text: T({ tr: "Dallar ne kadar ayrılıyor?", en: "How far apart are the branches?" }) }),
    intro(
      T({
        tr: `Her cümle için: vektörü en yakın (kosinüs) öbür cümle aynı daldan mı? Tablo evet oranını gösteriyor, her kelimenin en kalabalık üç dalında. "En kalabalık dal" sütunu hep aynı dalı tahmin etmenin payıdır. Bağlam anlamı ayırıyor: üç vektör de bu tahminin çok üstünde. Ama dürüst olmak gerekirse, konuyu ayırmaya cümlenin düz ortalaması da yetiyor, hatta biraz daha iyi. Dikkatin farkı başka işte: boşluk doldurmada sıra ve yakındaki belirleyici kelime önemli (Dikkat haritası ve Eğitim sekmeleri). Dikkatin vektörü cümlenin konusunu değil, o yere ne gelebileceğini taşıyor.`,
        en: `For every sentence: is the other sentence with the nearest vector (cosine) from the same branch? The table shows the share of yes, in each word's three largest branches. The "largest branch" column is the share of always guessing the same branch. Context tells the meanings apart: all three vectors are far above that guess. But to be honest, the plain average of the sentence is enough to tell the topic, even a little better. Attention makes its difference elsewhere: in filling blanks, where the order and the telling word nearby count (the Attention map and Training tabs). Attention's vector carries not the sentence's topic but what can stand in that place.`,
      }),
    ),
    tableBox,
  );
}

async function fillTable(): Promise<void> {
  const l = L!;
  for (const w of POLYSEMY) {
    if (table.has(w)) continue;
    const slots = byBranch(occurrences(allRows(l), w))
      .slice(0, 3)
      .map((b) => b.branch);
    const f = await runSliced(
      (function* () {
        yield;
        return compute(w, slots);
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
  if (!found || found.word !== state.word) found = compute(state.word, state.slots);
  root().replaceChildren(h("div", { class: "eb-tab" }, wordCard(), mapCard(), expectCard(), shareCard()));
  drawMap();
}

function begin(): void {
  if (started) return;
  started = true;
  withLab(root(), (l) => {
    L = l;
    state.slots = byBranch(occurrences(allRows(l), state.word))
      .slice(0, 3)
      .map((b) => b.branch);
    render();
    void fillTable();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "senses") begin();
});
document.addEventListener("lang-change", () => {
  if (L) render();
});
