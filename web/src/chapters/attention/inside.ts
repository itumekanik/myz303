/**
 * Chapter 7, Inside tab: one sentence through the main model's layer (data/attention-models.js), number by
 * number: the word vectors and position codes, one head's query, keys and values, the scores, the softmax, the
 * weighted sum, W_O and the residual connection, and the guess for a hidden word. Every number is the engine's
 * (engines/attention/model.ts: forward), the same as Attention_Corpus.py's.
 */
import { h } from "../../shared/core.js";
import { scores, softmaxInPlace, topK } from "../../engines/attention/model.ts";
import { bname, encode, EXAMPLES, hide, int, keepFocus, nf, pc, pct, run, seg, sentenceView, T, withLab, type Lab } from "./page.ts";

const state = { example: 0, hidden: EXAMPLES[0].hide as number | null, looker: EXAMPLES[0].hide, head: 0 };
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

function render(): void {
  const l = L!;
  const w = l.models.attention;
  const { d, heads, V } = w;
  const dh = d / heads;
  const e = EXAMPLES[state.example];
  const { words: ws, ids } = encode(e.text, l.vocab, l.data.index);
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
    ...EXAMPLES.map((ex, k) =>
      h("option", { value: String(k), text: `${bname(ex.branch)}: ${ex.text.length > 56 ? `${ex.text.slice(0, 54)}…` : ex.text}` }),
    ),
  ) as HTMLSelectElement;
  examples.value = String(state.example);
  examples.addEventListener("change", () => {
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
    h("h2", { text: T({ tr: "İç yapı: bir cümle katmandan, sayı sayı", en: "Inside: a sentence through the layer, number by number" }) }),
    intro(
      T({
        tr: `Ana model (iki başlık, sinüs konum kodları, artık bağlantı) bir test cümlesini işliyor. Gizlenecek kelimeyi ve bakan kelimeyi seçin. Her vektörün ilk ${SHOW} sayısı gösteriliyor (vektörler ${d}, bir başlığın parçaları ${dh} sayı). Bütün sayılar sayfanın motorundan; Python'daki modelin verdiğinin aynısı.`,
        en: `The main model (two heads, sine position codes, a residual connection) processes a test sentence. Choose the word to hide and the word that looks. The first ${SHOW} numbers of every vector are shown (the vectors have ${d}, a head's part ${dh}). All numbers come from the page's engine; the same as the Python model gives.`,
      }),
    ),
    examples,
    h("h3", { class: "eb-h3", text: T({ tr: "Gizlenen kelime", en: "The hidden word" }) }),
    hideChips,
    h("h3", { class: "eb-h3", text: T({ tr: "Bakan kelime", en: "The word that looks" }) }),
    lookChips,
    headSeg,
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
        tr: `Her kelime sözlükteki numarasıyla bir satır seçer (e: 6. bölümün word2vec'iyle başlayıp ince ayarlanan vektör). Sözlükte olmayan kelime [UNK], gizlenen kelime [MASK] satırını alır. Konumu p olan kelimeye sinüs kodu P_p eklenir: x = e + P.`,
        en: `Every word picks a row by its number in the vocabulary (e: the vector that started from chapter 6's word2vec and was fine-tuned). A word not in the vocabulary takes the [UNK] row, the hidden word the [MASK] row. The word at position p gets the sine code P_p added: x = e + P.`,
      }),
    ),
    table(
      [T({ tr: "p", en: "p" }), T({ tr: "kelime", en: "word" }), T({ tr: "numara", en: "number" }), "e", "P", "x = e + P"],
      inRows,
      "at-small",
    ),
  );

  // 2. query, keys, values of head m
  const kvRows = shown.map((word, k) => [word, vec(p.K, k * d + ho), vec(p.V, k * d + ho)]);
  const s2 = card(
    h("h2", { text: T({ tr: `2. Sorgu, anahtarlar, değerler (${m}. başlık)`, en: `2. The query, the keys, the values (head ${m})` }) }),
    step(
      T({
        tr: `q = x W_Q, k = x W_K, v = x W_V; ${m}. başlık her vektörün ${ho}.–${ho + dh - 1}. sayılarını kullanır (sayılar, başlıklar gibi, 0'dan numaralanır). "${shown[i]}" kelimesinin sorgusu: ${vec(p.Q, i * d + ho)}.`,
        en: `q = x W_Q, k = x W_K, v = x W_V; head ${m} uses numbers ${ho}–${ho + dh - 1} of every vector (numbers, like heads, count from 0). The query of "${shown[i]}": ${vec(p.Q, i * d + ho)}.`,
      }),
    ),
    table([T({ tr: "kelime", en: "word" }), T({ tr: "anahtar k", en: "key k" }), T({ tr: "değer v", en: "value v" })], kvRows, "at-small"),
  );

  // 3. scores and softmax
  const root25 = Math.sqrt(dh);
  const sc = shown.map((_, j) => p.S[(m * n + i) * n + j]);
  const mx = Math.max(...sc);
  const ex = sc.map((s) => Math.exp(s - mx));
  const z = ex.reduce((a, b) => a + b, 0);
  const scRows = shown.map((word, j) => [word, nf(sc[j] * root25, 3), nf(sc[j], 3), nf(ex[j], 3), pct(p.A[(m * n + i) * n + j], 1)]);
  scRows.push([T({ tr: "toplam", en: "sum" }), "", "", nf(z, 3), pct(1)]);
  const s3 = card(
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
      weights: p.A.subarray((m * n + i) * n, (m * n + i + 1) * n),
      selected: i,
      label: T({ tr: "Ağırlıklar cümlenin üstünde", en: "The weights on the sentence" }),
    }),
  );

  // 4. the weighted sum, W_O and the residual connection
  const s4 = card(
    h("h2", { text: T({ tr: "4. Ağırlıklı toplam, W_O ve artık bağlantı", en: "4. The weighted sum, W_O and the residual connection" }) }),
    step(
      T({
        tr: `${m}. başlığın topladığı: c = Σ a_j v_j = ${vec(p.C, i * d + ho)}. İki başlığın c'leri yan yana ${d} sayı eder; W_O ile çarpılır: ${vec(p.O, i * d)}. Artık bağlantı kelimenin kendi vektörünü ekler: h = x + c W_O = ${vec(p.H, i * d)}.`,
        en: `What head ${m} gathered: c = Σ a_j v_j = ${vec(p.C, i * d + ho)}. The two heads' c side by side make ${d} numbers; they are multiplied by W_O: ${vec(p.O, i * d)}. The residual connection adds the word's own vector: h = x + c W_O = ${vec(p.H, i * d)}.`,
      }),
    ),
    step(
      T({
        tr: `x'in uzunluğu ${nf(norm(p.X, i * d, d), 2)}, eklenen c W_O'nunki ${nf(norm(p.O, i * d, d), 2)}, h'ninki ${nf(norm(p.H, i * d, d), 2)}.`,
        en: `The length of x is ${nf(norm(p.X, i * d, d), 2)}, that of the added c W_O ${nf(norm(p.O, i * d, d), 2)}, that of h ${nf(norm(p.H, i * d, d), 2)}.`,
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
          : T({
              tr: `"${shown[i]}" gizli değil: model yerindeki kelimeyi görüyor; tahmin kendisine yakın çıkar (en olası: ${l.vocab[best[0].word]}, %${pc(best[0].p)}).`,
              en: `"${shown[i]}" is not hidden: the model sees the word in place; the guess comes out near the word itself (most likely: ${l.vocab[best[0].word]}, ${pc(best[0].p)}%).`,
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
  if (L) render();
});
