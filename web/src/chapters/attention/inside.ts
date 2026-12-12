/**
 * Chapter 7, Inside tab: one sentence through the main model's layer (data/attention-models.js), number by
 * number: the word vectors and position codes, one head's query, keys and values, the scores, the softmax, the
 * weighted sum, W_O and the residual connection, and the guess for a hidden word. Every number is the engine's
 * (engines/attention/model.ts: forward), the same as Attention_Corpus.py's.
 */
import { h } from "../../shared/core.js";
import { scores, softmaxInPlace, topK } from "../../engines/attention/model.ts";
import { rowMotion } from "./row-motion.ts";
import {
  bname,
  encode,
  EXAMPLES,
  hide,
  int,
  keepFocus,
  MODEL_NAMES,
  nf,
  pc,
  pct,
  run,
  seg,
  sentenceView,
  T,
  withLab,
  type Lab,
  type ModelName,
} from "./page.ts";

const state = { example: 0, hidden: EXAMPLES[0].hide as number | null, looker: EXAMPLES[0].hide, head: 0 };
interface AttentionRow {
  text: string;
  model: ModelName;
  looker: number;
  hidden: number | null;
  head: number;
}
let transferred: AttentionRow | null = null;

export function showAttentionRow(row: AttentionRow): void {
  transferred = row;
  state.hidden = row.hidden;
  state.looker = row.looker;
  state.head = row.head;
  if (L) render();
}
const SHOW = 5; // numbers shown of every vector

let L: Lab | null = null;
let started = false;
const root = (): HTMLElement => document.getElementById("ai-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });
const step = (text: string): HTMLElement => h("div", { class: "at-step" }, h("p", { text }));
const vec = (v: ArrayLike<number>, from: number, n = SHOW): string =>
  `(${Array.from({ length: n }, (_, k) => nf(v[from + k], 2)).join("; ")}; …)`;

function table(head: string[], rows: (string | number)[][], cls = ""): HTMLElement {
  return h(
    "div",
    { class: "yo-table-wrap" },
    h(
      "table",
      { class: `yo-table eb-left ${cls}`.trim() },
      h("thead", {}, h("tr", {}, ...head.map((t) => h("th", { scope: "col", text: t })))),
      h(
        "tbody",
        {},
        ...rows.map((r) =>
          h("tr", {}, ...r.map((c, k) => (k === 0 ? h("th", { scope: "row", text: String(c) }) : h("td", { text: String(c) })))),
        ),
      ),
    ),
  );
}

let motionIndex = 0;

function render(resetMotion = true): void {
  if (resetMotion) motionIndex = 0;
  const l = L!;
  const mode = transferred?.model ?? "attention";
  const w = l.models[mode];
  const uniform = w.s.mix === "uniform";
  const { d, heads, V } = w;
  const dh = d / heads;
  const input = transferred?.text ?? EXAMPLES[state.example].text;
  const { words: ws, ids } = encode(input, l.vocab, l.data.index, w.s.maxLen);
  const n = ws.length;
  if (state.hidden !== null && ids[state.hidden] >= V) state.hidden = null;
  const x = state.hidden !== null ? hide(ids, state.hidden, V) : ids;
  const shown = ws.map((word, k) => (k === state.hidden ? "[MASK]" : word));
  const p = run(w, x);
  const i = state.looker;
  const m = state.head;
  const ho = m * dh;

  // controls
  const examples = h(
    "select",
    { class: "eb-input", id: "ai-example", "aria-label": T({ tr: "Örnek cümle", en: "Example sentence" }) },
    transferred ? h("option", { value: "map", text: T({ tr: "Haritadan gelen cümle", en: "Sentence from the map" }) }) : null,
    ...EXAMPLES.map((ex, k) =>
      h("option", { value: String(k), text: `${bname(ex.branch)}: ${ex.text.length > 56 ? `${ex.text.slice(0, 54)}…` : ex.text}` }),
    ),
  ) as HTMLSelectElement;
  examples.value = transferred ? "map" : String(state.example);
  examples.addEventListener("change", () => {
    if (examples.value === "map") return;
    transferred = null;
    state.example = Number(examples.value);
    state.hidden = EXAMPLES[state.example].hide;
    state.looker = state.hidden;
    render();
  });
  const headSeg = seg(
    Array.from({ length: heads }, (_, k) => [k, T({ tr: `${k}. başlık`, en: `head ${k}` })] as [number, string]),
    m,
    T({ tr: "Başlık", en: "Head" }),
    (v) => {
      state.head = v;
      render();
    },
  );
  const hideChips = sentenceView(ws, {
    selected: state.hidden,
    hidden: state.hidden,
    unknown: (k) => ids[k] === V,
    label: T({ tr: "Gizlenecek kelime (yeniden tıklayınca geri gelir)", en: "The word to hide (click again to bring it back)" }),
    focus: "ai-hide",
    onPick: (k) => {
      if (ids[k] >= V) return;
      state.hidden = state.hidden === k ? null : k;
      if (state.hidden !== null) state.looker = k;
      render();
    },
  });
  const lookChips = sentenceView(shown, {
    selected: i,
    label: T({ tr: "Bakan kelime", en: "The word that looks" }),
    focus: "ai-look",
    onPick: (k) => {
      state.looker = k;
      render();
    },
  });
  const top = card(
    h("h2", {
      id: "ai-row",
      text: T({ tr: "İç yapı: bir cümle katmandan, sayı sayı", en: "Inside: a sentence through the layer, number by number" }),
    }),
    intro(
      T({
        tr: `${T(MODEL_NAMES[mode])} bu cümleyi işler. Gizlenecek kelimeyi ve bakan kelimeyi seçin. Her vektörün ilk ${SHOW} sayısı gösteriliyor. Vektör boyutu ${d}, başlık boyutu ${dh}.`,
        en: `${T(MODEL_NAMES[mode])} processes this sentence. Choose the word to hide and the word that looks. The first ${SHOW} numbers of each vector are shown. The vector size is ${d} and the head size is ${dh}.`,
      }),
    ),
    examples,
    transferred ? h("p", { class: "sub", lang: "tr", "data-ai-transferred": "", text: input }) : null,
    h("h3", { class: "eb-h3", text: T({ tr: "Gizlenen kelime", en: "The hidden word" }) }),
    hideChips,
    h("h3", { class: "eb-h3", text: T({ tr: "Bakan kelime", en: "The word that looks" }) }),
    lookChips,
    headSeg,
    rowMotion(w, p, shown, i, m, motionIndex, (index) => (motionIndex = index)),
  );

  // 1. the input
  const special = (id: number) => (id === V ? "[UNK]" : id === V + 1 ? "[MASK]" : "");
  const inRows = shown.map((word, k) => {
    const id = x[k];
    const eRow = id < V ? w.words.subarray(id * d, (id + 1) * d) : w.special.subarray((id - V) * d, (id - V + 1) * d);
    const P = w.P.subarray(k * d, (k + 1) * d);
    return [
      k,
      `${word}${special(id) && word !== special(id) ? ` (${special(id)})` : ""}`,
      id < V ? int(id) : special(id),
      vec(eRow, 0),
      vec(P, 0),
      vec(p.X, k * d),
    ];
  });
  const s1 = card(
    h("h2", { text: T({ tr: "1. Girdi: kelime vektörü + konum kodu", en: "1. The input: word vector + position code" }) }),
    step(
      T({
        tr: `Sözlük kimliği e vektörünü seçer. Bilinmeyen kelime [UNK], boşluk [MASK] satırını alır. x = e + P. ${mode === "nopos" ? "Konumsuz modelde P sıfırdır." : "P, konuma göre değişen sinüs kodudur."}`,
        en: `The vocabulary ID selects vector e. An unknown word uses [UNK] and a blank uses [MASK]. x = e + P. ${mode === "nopos" ? "P is zero in the position-free model." : "P is the sine code for the position."}`,
      }),
    ),
    table(
      [T({ tr: "p", en: "p" }), T({ tr: "kelime", en: "word" }), T({ tr: "numara", en: "number" }), "e", "P", "x = e + P"],
      inRows,
      "at-small",
    ),
  );

  // 2. query, keys, values of head m
  const kvRows = shown.map((word, k) => (uniform ? [word, vec(p.V, k * d + ho)] : [word, vec(p.K, k * d + ho), vec(p.V, k * d + ho)]));
  const s2 = card(
    h("h2", {
      text: T(
        uniform
          ? { tr: `2. Değerler (${m}. başlık)`, en: `2. The values (head ${m})` }
          : { tr: `2. Sorgu, anahtarlar, değerler (${m}. başlık)`, en: `2. The query, the keys, the values (head ${m})` },
      ),
    }),
    step(
      T(
        uniform
          ? {
              tr: "Eşit ağırlık koşulu, değerleri v = x W_V ile hesaplayıp sabit katsayılarla karıştırır.",
              en: "The equal-weight condition computes values with v = x W_V and mixes them with fixed coefficients.",
            }
          : {
              tr: `q = x W_Q, k = x W_K, v = x W_V; ${m}. başlık her vektörün ${ho}.–${ho + dh - 1}. sayılarını kullanır (sayılar, başlıklar gibi, 0'dan numaralanır). "${shown[i]}" kelimesinin sorgusu: ${vec(p.Q, i * d + ho)}.`,
              en: `q = x W_Q, k = x W_K, v = x W_V; head ${m} uses numbers ${ho}–${ho + dh - 1} of every vector (numbers, like heads, count from 0). The query of "${shown[i]}": ${vec(p.Q, i * d + ho)}.`,
            },
      ),
    ),
    table(
      [T({ tr: "kelime", en: "word" }), ...(uniform ? [] : [T({ tr: "anahtar k", en: "key k" })]), T({ tr: "değer v", en: "value v" })],
      kvRows,
      "at-small",
    ),
  );

  // 3. scores and softmax
  const root25 = Math.sqrt(dh);
  const sc = shown.map((_, j) => p.S[(m * n + i) * n + j]);
  const mx = Math.max(...sc);
  const ex = sc.map((s) => Math.exp(s - mx));
  const z = ex.reduce((a, b) => a + b, 0);
  const scRows = shown.map((word, j) => [word, nf(sc[j] * root25, 3), nf(sc[j], 3), nf(ex[j], 3), pct(p.A[(m * n + i) * n + j], 1)]);
  scRows.push([T({ tr: "toplam", en: "sum" }), "", "", nf(z, 3), pct(1)]);
  const weights = p.A.subarray((m * n + i) * n, (m * n + i + 1) * n);
  const s3 = uniform
    ? card(
        h("h2", { text: T({ tr: "3. Sabit karışım ağırlıkları", en: "3. Fixed mixing weights" }) }),
        step(
          T(
            n === 1
              ? {
                  tr: "Cümlede başka kelime bulunmadığı için tek ağırlık 0.",
                  en: "There is no other word in the sentence, so the only weight is 0.",
                }
              : {
                  tr: `Bakan kelimenin ağırlığı 0. Diğer ${int(n - 1)} kelimenin her biri 1/${int(n - 1)} alır.`,
                  en: `The query word gets weight 0. Each of the other ${int(n - 1)} words gets 1/${int(n - 1)}.`,
                },
          ),
        ),
        sentenceView(shown, { weights, selected: i, label: T({ tr: "Sabit ağırlıklar", en: "Fixed weights" }) }),
      )
    : card(
        h("h2", { text: T({ tr: "3. Skorlar ve softmax", en: "3. The scores and the softmax" }) }),
        step(
          T({
            tr: `"${shown[i]}" her kelimeye sorar: skor q·k, sonra √${dh} = ${nf(root25, 0)}'e bölünür. Softmax: en büyük skor çıkarılır (taşmasın diye), e üzeri alınır, toplama bölünür. Ağırlıklar %100 eder.`,
            en: `"${shown[i]}" asks every word: the score q·k, then divided by √${dh} = ${nf(root25, 0)}. Softmax: the largest score is subtracted (so that nothing overflows), the exponential is taken and divided by the sum. The weights add up to 100%.`,
          }),
        ),
        table(
          [T({ tr: "kelime j", en: "word j" }), "q·k", `q·k / ${nf(root25, 0)}`, "exp(s − max)", T({ tr: "ağırlık a", en: "weight a" })],
          scRows,
          "at-small",
        ),
        sentenceView(shown, {
          weights,
          selected: i,
          label: T({ tr: "Ağırlıklar cümlenin üstünde", en: "The weights on the sentence" }),
        }),
      );

  // 4. the weighted sum, W_O and the residual connection
  const s4 = card(
    h("h2", { text: T({ tr: "4. Ağırlıklı toplam, W_O ve artık bağlantı", en: "4. The weighted sum, W_O and the residual connection" }) }),
    step(
      T({
        tr: `${m}. başlığın sonucu c = Σ a_j v_j = ${vec(p.C, i * d + ho)}. İlk bileşeni yukarıda adım adım hesapladık. İki başlığın çıktısını yan yana koyarak ${d} sayılık C vektörünü oluştururuz. Çıkış dönüşümü C W_O = ${vec(p.O, i * d)}. Artık bağlantı, girdiyi de korur. h = x + C W_O = ${vec(p.H, i * d)}.`,
        en: `Head ${m} gives c = Σ a_j v_j = ${vec(p.C, i * d + ho)}. The animation traces its first coordinate. Placing both heads’ outputs side by side gives a vector C with ${d} numbers. The output projection produces C W_O = ${vec(p.O, i * d)}. The residual connection adds the input back, giving h = x + C W_O = ${vec(p.H, i * d)}.`,
      }),
    ),
    step(
      T({
        tr: `x'in uzunluğu ${nf(norm(p.X, i * d, d), 2)}, eklenen C W_O'nunki ${nf(norm(p.O, i * d, d), 2)}, h'ninki ${nf(norm(p.H, i * d, d), 2)}.`,
        en: `The length of x is ${nf(norm(p.X, i * d, d), 2)}, that of the added C W_O ${nf(norm(p.O, i * d, d), 2)}, that of h ${nf(norm(p.H, i * d, d), 2)}.`,
      }),
    ),
  );

  // 5. the guess
  const zs = scores(w, p.H, i * d);
  const raw = Float64Array.from(zs);
  softmaxInPlace(zs);
  const best = topK(zs, 5);
  const right = state.hidden === i ? ids[i] : null;
  let rank = 0;
  if (right !== null) for (const v of raw) if (v > raw[right]) rank++;
  const gRows = best.map((g) => [
    l.vocab[g.word],
    nf(raw[g.word] - w.bias[g.word], 3),
    nf(w.bias[g.word], 3),
    nf(raw[g.word], 3),
    pct(g.p, 2),
  ]);
  const s5 = card(
    h("h2", { text: T({ tr: "5. Tahmin", en: "5. The guess" }) }),
    step(
      T({
        tr: `h her kelimenin vektörüyle çarpılır ve sapması eklenir: z_u = h·e_u + b_u (${int(V)} kelime). Sapma b kelimenin sıklığından başladı; h·e bağlamın katkısı. Softmax olasılıkları verir.`,
        en: `h is multiplied by every word's vector and its bias is added: z_u = h·e_u + b_u (${int(V)} words). The bias b started from the word's frequency; h·e is the context's share. Softmax gives the probabilities.`,
      }),
    ),
    table([T({ tr: "kelime", en: "word" }), "h·e", "b", "z", "p"], gRows, "at-small"),
    h("p", {
      class: "ei-big",
      text:
        right !== null
          ? T({
              tr: `Gizlenen kelime "${ws[i]}": z = ${nf(raw[right], 3)}, ${int(rank + 1)}. sırada, olasılığı %${nf(zs[right] * 100, 2)}.`,
              en: `The hidden word "${ws[i]}": z = ${nf(raw[right], 3)}, ranked ${int(rank + 1)}, probability ${nf(zs[right] * 100, 2)}%.`,
            })
          : x[i] === V + 1
            ? T({
                tr: `Yazılı boşlukta en olası kelime ${l.vocab[best[0].word]} (%${pc(best[0].p)}).`,
                en: `The most likely word for the typed blank is ${l.vocab[best[0].word]} (${pc(best[0].p)}%).`,
              })
            : x[i] === V
              ? T({
                  tr: `“${shown[i]}” sözlükte yok. Model bu konumda [UNK] görüyor. Sözlükteki en olası kelime “${l.vocab[best[0].word]}” (${pct(best[0].p, 2)}).`,
                  en: `“${shown[i]}” is outside the vocabulary. The model sees [UNK]. The highest-scoring vocabulary word is “${l.vocab[best[0].word]}” (${pct(best[0].p, 2)}).`,
                })
              : T({
                  tr: `"${shown[i]}" gizli değil. Model bu kelimeyi girdide görüyor. Bu yüzden sonucu boşluk doldurma başarısı olarak sayamayız. En olası kelime “${l.vocab[best[0].word]}” (${pct(best[0].p, 2)}).`,
                  en: `"${shown[i]}" is visible in the input. This result cannot measure success at filling a blank. The most likely word is “${l.vocab[best[0].word]}” (${pct(best[0].p, 2)}).`,
                }),
    }),
  );
  keepFocus(root(), () => root().replaceChildren(h("div", { class: "eb-tab" }, top, s1, s2, s3, s4, s5)));
}

function norm(v: ArrayLike<number>, from: number, n: number): number {
  let s = 0;
  for (let k = 0; k < n; k++) s += v[from + k] ** 2;
  return Math.sqrt(s);
}

function begin(): void {
  if (started) return;
  started = true;
  withLab(root(), (l) => {
    L = l;
    render();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "inside") begin();
});
document.addEventListener("lang-change", () => {
  if (L) render(false);
});
