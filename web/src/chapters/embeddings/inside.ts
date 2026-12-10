/**
 * Chapter 6, Inside tab: what happens inside the trained word2vec of data/text-models.js (the seed-0 model, with its
 * context vectors) and inside the page's BPE, number by number. An embedding layer picks a row; a pair's score
 * is the dot product of a word vector and a context vector; one training step with its gradients; and the merges
 * that split a word, in the order they were learned.
 */
import { h, paint } from "../../shared/core.js";
import { Rand } from "../../engines/rand.ts";
import { drawFrom, noiseCdf, pairGradient, sigmoid } from "../../engines/text/sgns.ts";
import { neighbours } from "../../engines/text/space.ts";
import { trLower, words } from "../../engines/text/text.ts";
import { bname, button, int, nf, pct, pieceText, spaces, T, tokenizers, whenLoaded, type Spaces, type Vectors } from "./page.ts";

const state = { word: "kolon", center: "kolon", context: "kiriş", noise: 1, bpe: "kolonlarımızdakiler" };
let data: Spaces | null = null;
let started = false;
const root = (): HTMLElement => document.getElementById("ei-root")!;
const card = (id: string, ...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card", id }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });
const main = (): Vectors => data!.models["sgns-0"];

/** A vector as a strip of cells, blue for negative and red for positive, scaled by `max`. */
function strip(values: ArrayLike<number>, max: number, label: string): HTMLCanvasElement {
  const c = h("canvas", { class: "ei-strip", role: "img", "aria-label": label }) as HTMLCanvasElement;
  paint(
    c,
    Array.from(values, (v) => Math.max(-1, Math.min(1, v / max))),
    values.length,
    1,
    "div",
    true,
  );
  return c;
}

const rowOf = (M: ArrayLike<number>, i: number, d: number): number[] => Array.from({ length: d }, (_, k) => M[i * d + k]);
const maxAbs = (...rows: number[][]): number => Math.max(1e-9, ...rows.flat().map(Math.abs));

function wordInput(value: string, label: string, on: (w: string) => void): HTMLInputElement {
  const input = h("input", { type: "text", class: "eb-input eb-short", list: "ei-words", value, "aria-label": label }) as HTMLInputElement;
  input.addEventListener("change", () => on(trLower(input.value.trim())));
  return input;
}

// ---------------------------------------------------------------------
// 1. The embedding layer picks a row
// ---------------------------------------------------------------------

function lookupCard(): HTMLElement {
  const box = h("div", { "aria-live": "polite" });
  const draw = () => {
    const m = main();
    const i = m.index.get(state.word);
    if (i === undefined) {
      box.replaceChildren(
        h("p", { class: "banner", text: T({ tr: `"${state.word}" sözlükte yok.`, en: `"${state.word}" is not in the vocabulary.` }) }),
      );
      return;
    }
    const d = m.dim;
    const near = neighbours(m.unit, d, m.words, i, 4);
    // the unrelated row: of a few words from far-apart branches, the one least like the chosen word
    const far = ["otobüs", "kolon", "debi", "iskele", "kil", "koordinat"]
      .map((w) => m.index.get(w))
      .filter((j): j is number => j !== undefined && j !== i)
      .reduce((best, j) => (dotUnit(m, i, j) < dotUnit(m, i, best) ? j : best));
    const rows = [i, ...near.map((n) => n.index), far];
    const scale = maxAbs(...rows.map((r) => rowOf(m.vectors, r, d)));
    box.replaceChildren(
      h("p", {
        text: T({
          tr: `"${state.word}" sözlüğün ${int(i + 1)}. kelimesi (en sık kelimeler önde). One-hot vektörü ${int(m.words.length)} sayıdan oluşur, yalnızca ${int(i + 1)}. sayı 1. Gömme katmanı bu vektörü E ile çarpmaz: E'nin ${int(i + 1)}. satırını okur.`,
          en: `"${state.word}" is word ${int(i + 1)} of the vocabulary (the most frequent first). Its one-hot vector has ${int(m.words.length)} numbers, only number ${int(i + 1)} is 1. The embedding layer does not multiply this vector by E: it reads row ${int(i + 1)} of E.`,
        }),
      }),
      h(
        "div",
        { class: "ei-rows" },
        ...rows.map((r, k) =>
          h(
            "div",
            { class: "ei-row" },
            h("span", { class: "ei-name", text: m.words[r] }),
            strip(
              rowOf(m.vectors, r, d),
              scale,
              T({ tr: `"${m.words[r]}" vektörünün ${d} sayısı`, en: `The ${d} numbers of the vector of "${m.words[r]}"` }),
            ),
            h("span", {
              class: "eb-muted",
              text:
                k === 0
                  ? T({ tr: "seçilen", en: "chosen" })
                  : k <= near.length
                    ? `cos ${nf(near[k - 1].cos, 2)}`
                    : T({ tr: `ilgisiz: cos ${nf(dotUnit(m, i, r), 2)}`, en: `unrelated: cos ${nf(dotUnit(m, i, r), 2)}` }),
            }),
          ),
        ),
      ),
      h("p", {
        class: "sub",
        text: T({
          tr: `Her şerit bir kelimenin ${d} sayısı: mavi eksi, kırmızı artı. En yakın komşuların şeritleri birbirine benziyor; tek tek sayıların anlamı yok, benzerlik bütün şeridin yönünde.`,
          en: `Every strip is a word's ${d} numbers: blue negative, red positive. The nearest neighbours' strips look alike; single numbers mean nothing, the likeness is in the direction of the whole strip.`,
        }),
      }),
    );
  };
  const input = wordInput(state.word, T({ tr: "Bir kelime", en: "A word" }), (w) => {
    state.word = w;
    draw();
  });
  draw();
  return card(
    "ei-lookup",
    h("h2", { text: T({ tr: "Gömme katmanı: bir satır seçmek", en: "The embedding layer: picking a row" }) }),
    intro(
      T({
        tr: "word2vec'in kelime tablosu E, 6.775 satır ve 50 sütun. Bir kelimenin gömmesi E'nin bir satırıdır.",
        en: "word2vec's word table E has 6,775 rows and 50 columns. A word's embedding is a row of E.",
      }),
    ),
    h("div", { class: "eb-tools" }, input),
    box,
  );
}

function dotUnit(m: Vectors, i: number, j: number): number {
  let s = 0;
  for (let k = 0; k < m.dim; k++) s += m.unit[i * m.dim + k] * m.unit[j * m.dim + k];
  return s;
}

// ---------------------------------------------------------------------
// 2. A pair's score, and 3. one training step
// ---------------------------------------------------------------------

function noiseWords(m: Vectors, seed: number, n = 5): number[] {
  const counts = Int32Array.from(data!.file.counts);
  const cdf = noiseCdf(counts);
  const r = new Rand(seed);
  return Array.from({ length: n }, () => drawFrom(cdf, r.uniform())).filter((k) => k < m.words.length);
}

function pairCard(): HTMLElement {
  const box = h("div", { "aria-live": "polite" });
  const draw = () => {
    const m = main();
    const C = m.contexts!;
    const d = m.dim;
    const i = m.index.get(state.center);
    const o = m.index.get(state.context);
    if (i === undefined || o === undefined) {
      box.replaceChildren(
        h("p", { class: "banner", text: T({ tr: "İki kelime de sözlükte olmalı.", en: "Both words must be in the vocabulary." }) }),
      );
      return;
    }
    const v = rowOf(m.vectors, i, d);
    const u = rowOf(C, o, d);
    const prod = v.map((x, k) => x * u[k]);
    const score = prod.reduce((a, b) => a + b, 0);
    const noise = noiseWords(m, state.noise);
    const scale = maxAbs(v, u);
    box.replaceChildren(
      h(
        "div",
        { class: "ei-rows" },
        h(
          "div",
          { class: "ei-row" },
          h("span", { class: "ei-name", text: `v(${state.center})` }),
          strip(v, scale, `v(${state.center})`),
          h("span", { class: "eb-muted", text: T({ tr: "kelime vektörü", en: "word vector" }) }),
        ),
        h(
          "div",
          { class: "ei-row" },
          h("span", { class: "ei-name", text: `u(${state.context})` }),
          strip(u, scale, `u(${state.context})`),
          h("span", { class: "eb-muted", text: T({ tr: "bağlam vektörü", en: "context vector" }) }),
        ),
        h(
          "div",
          { class: "ei-row" },
          h("span", { class: "ei-name", text: "v ⊙ u" }),
          strip(prod, maxAbs(prod), "v ⊙ u"),
          h("span", { class: "eb-muted", text: T({ tr: "çarpımlar", en: "products" }) }),
        ),
      ),
      h("p", {
        class: "ei-big",
        text: T({
          tr: `u·v = ${nf(score, 3)}   σ(u·v) = ${nf(sigmoid(score), 3)}: model bu çiftin gerçek olduğuna ${pct(sigmoid(score))} olasılık veriyor.`,
          en: `u·v = ${nf(score, 3)}   σ(u·v) = ${nf(sigmoid(score), 3)}: the model gives this pair a ${pct(sigmoid(score))} chance of being real.`,
        }),
      }),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { text: T({ tr: "Gürültü kelimesi (count^0,75 ile çekildi)", en: "Noise word (drawn by count^0.75)" }) }),
              h("th", { text: "u·v" }),
              h("th", { text: "σ(u·v)" }),
            ),
          ),
          h(
            "tbody",
            {},
            ...noise.map((k) => {
              let s = 0;
              for (let j = 0; j < d; j++) s += v[j] * C[k * d + j];
              return h("tr", {}, h("td", { text: m.words[k] }), h("td", { text: nf(s, 3) }), h("td", { text: nf(sigmoid(s), 3) }));
            }),
          ),
        ),
      ),
      stepBox(m, i, o, noise),
    );
  };
  const a = wordInput(state.center, T({ tr: "Kelime", en: "Word" }), (w) => {
    state.center = w;
    draw();
  });
  const b = wordInput(state.context, T({ tr: "Bağlam", en: "Context" }), (w) => {
    state.context = w;
    draw();
  });
  const again = button(T({ tr: "Başka gürültü kelimeleri", en: "Other noise words" }), () => {
    state.noise++;
    draw();
  });
  draw();
  return card(
    "ei-pair",
    h("h2", { text: T({ tr: "Bir çiftin puanı ve bir eğitim adımı", en: "A pair's score and one training step" }) }),
    intro(
      T({
        tr: "Skip-gram'ın iki tablosu var: kelime olarak v, başka bir kelimenin bağlamı olarak u. Bir çiftin puanı u·v; σ(u·v), modelin bu çiftin metinde gerçekten yan yana geldiğine verdiği olasılık. Eğitim, gerçek çiftlerin puanını yükseltip rastgele çekilen gürültü kelimelerininkini düşürür.",
        en: "Skip-gram has two tables: v as a word, u as another word's context. A pair's score is u·v; σ(u·v) is the probability the model gives to the pair really standing side by side in the text. Training raises the real pairs' scores and lowers those of randomly drawn noise words.",
      }),
    ),
    h(
      "div",
      { class: "eb-tools" },
      h("span", { text: T({ tr: "Kelime", en: "Word" }) }),
      a,
      h("span", { text: T({ tr: "bağlam", en: "context" }) }),
      b,
      again,
    ),
    box,
  );
}

/** One SGD step on the chosen pair and noise words, with the trained vectors as the start. */
function stepBox(m: Vectors, i: number, o: number, noise: number[]): HTMLElement {
  const d = m.dim;
  const C = m.contexts!;
  const rows = [i, o, ...noise];
  // a small copy with only the rows that take part: word row 0, context rows 0 (the real one) and 1… (noise)
  const W = new Float64Array(d);
  const Cs = new Float64Array((1 + noise.length) * d);
  for (let k = 0; k < d; k++) W[k] = m.vectors[i * d + k];
  [o, ...noise].forEach((r, j) => {
    for (let k = 0; k < d; k++) Cs[j * d + k] = C[r * d + k];
  });
  const gW = new Float64Array(W.length);
  const gC = new Float64Array(Cs.length);
  const lr = 0.025;
  const before = pairGradient(
    W,
    Cs,
    d,
    0,
    0,
    noise.map((_, j) => j + 1),
    gW,
    gC,
  );
  for (let k = 0; k < W.length; k++) W[k] -= lr * gW[k];
  for (let k = 0; k < Cs.length; k++) Cs[k] -= lr * gC[k];
  const after = pairGradient(
    W,
    Cs,
    d,
    0,
    0,
    noise.map((_, j) => j + 1),
    new Float64Array(W.length),
    new Float64Array(Cs.length),
  );
  const norm = (g: Float64Array, from: number) => Math.hypot(...g.subarray(from * d, (from + 1) * d));
  return h(
    "div",
    { class: "ei-step" },
    h("h3", { class: "eb-h3", text: T({ tr: "Bu çiftle bir SGD adımı (η = 0,025)", en: "One SGD step with this pair (η = 0.025)" }) }),
    h("p", {
      text: T({
        tr: `Kayıp −log σ(u_o·v) − Σ log σ(−u_k·v) = ${nf(before, 4)}. Gradyanların büyüklüğü: v için ${nf(norm(gW, 0), 4)}, u_o için ${nf(norm(gC, 0), 4)}. Adımdan sonra kayıp ${nf(after, 4)}. Değişen yalnızca ${rows.length} satır: ${int(m.words.length)} satırlık tabloların gerisine dokunulmaz.`,
        en: `The loss −log σ(u_o·v) − Σ log σ(−u_k·v) = ${nf(before, 4)}. The sizes of the gradients: ${nf(norm(gW, 0), 4)} for v, ${nf(norm(gC, 0), 4)} for u_o. After the step the loss is ${nf(after, 4)}. Only ${rows.length} rows change: the rest of the ${int(m.words.length)}-row tables is not touched.`,
      }),
    }),
  );
}

// ---------------------------------------------------------------------
// 4. How BPE splits a word
// ---------------------------------------------------------------------

function bpeCard(): HTMLElement {
  const box = h("div", { "aria-live": "polite" });
  const input = h("input", {
    type: "text",
    class: "eb-input",
    value: state.bpe,
    "aria-label": T({ tr: "Bölünecek kelime", en: "Word to split" }),
  }) as HTMLInputElement;
  box.textContent = T({ tr: "BPE derlemle eğitiliyor…", en: "Training BPE on the corpus…" });
  tokenizers().then((t) => {
    const draw = () => {
      state.bpe = input.value;
      const w = words(input.value)[0];
      if (!w) return box.replaceChildren();
      const steps = t.tr.bpe.steps(w);
      box.replaceChildren(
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
                h("th", { scope: "col", text: T({ tr: "Adım", en: "Step" }) }),
                h("th", { scope: "col", text: T({ tr: "Birleştirme (öğrenildiği sıra, sayısı)", en: "Merge (order learned, count)" }) }),
                h("th", { scope: "col", text: T({ tr: "Parçalar", en: "Pieces" }) }),
              ),
            ),
            h(
              "tbody",
              {},
              ...steps.map((s, k) => {
                const m = k ? t.tr.merges[s.merge] : null;
                return h(
                  "tr",
                  {},
                  h("td", { text: String(k) }),
                  h("td", {
                    class: "eb-mono",
                    text: m
                      ? `${pieceText(m[0])} + ${pieceText(m[1])}${m[1].endsWith("</w>") ? "_" : ""}  (#${int(s.merge + 1)}, ${int(m[2])})`
                      : T({ tr: "harfler", en: "letters" }),
                  }),
                  h("td", { class: "eb-mono", text: s.pieces.map((p) => pieceText(p) + (p.endsWith("</w>") ? "_" : "")).join(" · ") }),
                );
              }),
            ),
          ),
        ),
        h("p", {
          class: "sub",
          text: T({
            tr: `${steps.length - 1} birleştirme, öğrenildikleri sırayla; her adımda yan yana çiftlerden tabloda en önce gelen. Sonuç ${steps[steps.length - 1].pieces.length} token; parçaların token numaraları Tokenizer sekmesinde.`,
            en: `${steps.length - 1} merges, in the order they were learned; at every step, of the neighbouring pairs, the one that comes first in the table. The result is ${steps[steps.length - 1].pieces.length} tokens; the pieces' token numbers are on the Tokenizer tab.`,
          }),
        }),
      );
    };
    input.addEventListener("input", draw);
    draw();
  });
  return card(
    "ei-bpe",
    h("h2", { text: T({ tr: "BPE bir kelimeyi nasıl böler?", en: "How does BPE split a word?" }) }),
    intro(
      T({
        tr: "Sayfanın Türkçe BPE'si (2.000 birleştirme) bir kelimeyi harflerinden başlayarak, tablodaki sırayla birleştirir.",
        en: "The page's Turkish BPE (2,000 merges) merges a word starting from its letters, in the order of its table.",
      }),
    ),
    input,
    box,
  );
}

// ---------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------

function render(): void {
  if (!data) return;
  const list = h("datalist", { id: "ei-words" }, ...data.file.words.slice(0, 2500).map((w) => h("option", { value: w })));
  root().replaceChildren(
    h(
      "div",
      { class: "eb-tab" },
      h(
        "p",
        { class: "eb-intro ri-intro" },
        T({
          tr: `Bu sekme eğitilmiş modelin içine bakar: Embeddings_Corpus.py'nin 15 dalda eğittiği word2vec (tohum 0) ve sayfanın derlemden öğrendiği BPE. Dallar: ${data.names.map((b) => bname(b)).join(", ")}.`,
          en: `This tab looks inside the trained model: the word2vec (seed 0) Embeddings_Corpus.py trained on the 15 branches, and the BPE the page learned from the corpus. Branches: ${data.names.map((b) => bname(b)).join(", ")}.`,
        }),
      ),
      list,
      lookupCard(),
      pairCard(),
      bpeCard(),
    ),
  );
}

function begin(): void {
  if (started) return;
  started = true;
  whenLoaded(spaces, root(), (S) => {
    data = S;
    render();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "inside") begin();
});
document.addEventListener("lang-change", () => {
  if (data) render();
});
