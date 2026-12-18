/**
 * Chapter 8, Inside tab: a short text through one block of the GPT (data/transformer-models.js), number by number:
 * the token vectors (times √d) and the position codes, the normalisation, one head's query, keys and values, the
 * scores with the causal mask, the softmax, the weighted sum, W_O and the residual connection, the feed-forward
 * network with GELU, and at the end the guess for the next token. Every number is the engine's
 * (engines/transformer/gpt.ts: trace), the same as Transformer_Corpus.py's.
 */
import { h } from "../../shared/core.js";
import { scoresOf, softmaxInPlace, trace, type Trace } from "../../engines/transformer/gpt.ts";
import { candidateList, int, keepFocus, nf, pcs, seg, showToken, T, tokenChips, topK, withLab, type Lab } from "./page.ts";

const TEXTS = ["Beton basınca dayanır.", "Kolonlar düşey yükleri taşır.", "Kanalda akım hızlanır."];
const SHOW = 5; // numbers shown of every vector

const state = { text: 0, block: 0, head: 0, at: null as number | null };

let L: Lab | null = null;
let started = false;
const root = (): HTMLElement => document.getElementById("ti-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });
const step = (title: string, text: string, ...rest: (Node | null)[]): HTMLElement =>
  h("div", { class: "at-step" }, h("p", {}, h("strong", { text: title }), " ", text), ...rest);
const vec = (v: ArrayLike<number>, from: number, n = SHOW): string =>
  `(${Array.from({ length: n }, (_, k) => nf(v[from + k], 3)).join("; ")}; …)`;
const norm = (v: ArrayLike<number>, from: number, d: number): number => {
  let s = 0;
  for (let k = 0; k < d; k++) s += v[from + k] ** 2;
  return Math.sqrt(s);
};

function table(head: string[], rows: string[][]): HTMLElement {
  return h(
    "div",
    { class: "yo-table-wrap" },
    h(
      "table",
      { class: "yo-table eb-left tf-inside" },
      h("thead", {}, h("tr", {}, ...head.map((t) => h("th", { scope: "col", text: t })))),
      h(
        "tbody",
        {},
        ...rows.map((r) => h("tr", {}, ...r.map((c, k) => (k === 0 ? h("th", { scope: "row", text: c }) : h("td", { text: c }))))),
      ),
    ),
  );
}

function render(): void {
  const l = L!;
  const { w, tok } = l.gpt;
  const { dim: d, heads, ffn } = w.cfg;
  const dh = d / heads;
  const ids = [0, ...tok.encode(TEXTS[state.text])];
  const n = ids.length;
  const pieces = ids.map((id) => tok.vocab[id]);
  const i = state.at === null || state.at >= n ? n - 1 : state.at;
  const tr: Trace = trace(w, ids);
  const b = tr.blocks[state.block];
  const m = state.head;
  const scale = Math.sqrt(d);

  const controls = h(
    "div",
    { class: "eb-rows" },
    h(
      "div",
      { class: "eb-tools" },
      seg(
        TEXTS.map((t, k) => [k, t] as [number, string]),
        state.text,
        T({ tr: "Metin", en: "Text" }),
        (v) => {
          state.text = v;
          state.at = null;
          keepFocus(root(), render);
        },
      ),
    ),
    h(
      "div",
      { class: "eb-tools" },
      h("span", { class: "eb-count", text: T({ tr: "Blok", en: "Block" }) }),
      seg(
        w.blocks.map((_, k) => [k, String(k + 1)] as [number, string]),
        state.block,
        T({ tr: "Blok", en: "Block" }),
        (v) => {
          state.block = v;
          keepFocus(root(), render);
        },
      ),
      h("span", { class: "eb-count", text: T({ tr: "Başlık", en: "Head" }) }),
      seg(
        Array.from({ length: heads }, (_, k) => [k, String(k + 1)] as [number, string]),
        m,
        T({ tr: "Başlık", en: "Head" }),
        (v) => {
          state.head = v;
          keepFocus(root(), render);
        },
      ),
    ),
    tokenChips(pieces, {
      label: T({ tr: "Bakan token: birine tıklayın", en: "The token that looks: click one" }),
      selected: i,
      onPick: (k) => {
        state.at = k;
        keepFocus(root(), render);
      },
      focus: "ti-tok",
    }),
  );

  // 1. token vectors and positions
  const embedRows = ids.map((id, t) => {
    const e = Array.from({ length: SHOW }, (_, k) => w.tokens[id * d + k] * scale);
    const p = w.positions ? Array.from({ length: SHOW }, (_, k) => w.positions![t * d + k]) : [];
    return [showToken(pieces[t]), String(id), vec(e, 0), w.positions ? vec(p, 0) : "—", vec(tr.x, t * d)];
  });
  const s1 = step(
    T({ tr: "1. Token vektörleri ve konumlar.", en: "1. Token vectors and positions." }),
    T({
      tr: `Her token'ın 128 sayılık vektörü √128 ≈ ${nf(scale, 2)} ile çarpılır ve konumunun sinüs kodu eklenir: akış böyle başlar. İlk ${SHOW} sayı:`,
      en: `Every token's vector of 128 numbers is multiplied by √128 ≈ ${nf(scale, 2)} and its place's sine code is added: that is how the stream starts. The first ${SHOW} numbers:`,
    }),
    table(
      [
        T({ tr: "Token", en: "Token" }),
        T({ tr: "Numara", en: "Number" }),
        T({ tr: "e · √d", en: "e · √d" }),
        T({ tr: "Konum kodu", en: "Position code" }),
        T({ tr: "Toplam x", en: "Sum x" }),
      ],
      embedRows,
    ),
  );

  // 2. normalisation
  const r1 = b.r1[i];
  const sigma = Math.sqrt(Math.max(0, 1 / (r1 * r1) - 1e-5));
  const s2 = step(
    T({
      tr: `2. Bloğa giren akış ve normalizasyon (blok ${state.block + 1}).`,
      en: `2. The stream entering block ${state.block + 1}, and the normalisation.`,
    }),
    T({
      tr: `“${showToken(pieces[i])}” konumunda akış ${vec(b.x0, i * d)}, uzunluğu ${nf(norm(b.x0, i * d, d), 2)}. Ortalaması ${nf(b.m1[i], 3)}, standart sapması σ = ${nf(sigma, 3)}. Her sayıdan ortalamayı çıkarıp √(σ² + 10⁻⁵) ile böleriz. Küçük sabit sıfıra bölmeyi önler. Öğrenilen kazanç ve kaymayı uygulayınca ${vec(b.h1, i * d)} elde ederiz.`,
      en: `At “${showToken(pieces[i])}” the stream is ${vec(b.x0, i * d)}, of length ${nf(norm(b.x0, i * d, d), 2)}. Its mean is ${nf(b.m1[i], 3)}, its standard deviation σ = ${nf(sigma, 3)}. Subtract the mean and divide by √(σ² + 10⁻⁵). The small constant prevents division by zero. Applying the learned gain and shift gives ${vec(b.h1, i * d)}.`,
    }),
  );

  // 3. query, keys, values of head m
  const d3 = 3 * d;
  const q = (t: number) => vec(b.qkv, t * d3 + m * dh);
  const kv = Array.from({ length: n }, (_, t) => [
    showToken(pieces[t]),
    vec(b.qkv, t * d3 + d + m * dh, 4),
    vec(b.qkv, t * d3 + 2 * d + m * dh, 4),
  ]);
  const s3 = step(
    T({ tr: `3. Başlık ${m + 1}: sorgu, anahtarlar, değerler.`, en: `3. Head ${m + 1}: query, keys, values.` }),
    T({
      tr: `Normalize edilmiş vektör tek bir matrisle 3 × 128 sayıya çıkar; her başlık bunlardan kendine düşen ${dh} sayıyı kullanır. “${showToken(pieces[i])}” token'ının sorgusu q = ${q(i)}. Her token'ın anahtarı ve değeri:`,
      en: `One matrix takes the normalised vector to 3 × 128 numbers; every head uses its own ${dh} of each. The query of “${showToken(pieces[i])}” is q = ${q(i)}. Every token's key and value:`,
    }),
    table([T({ tr: "Token", en: "Token" }), T({ tr: "Anahtar k", en: "Key k" }), T({ tr: "Değer v", en: "Value v" })], kv),
  );

  // 4. scores, mask, softmax
  const scoreRows: string[][] = [];
  for (let j = 0; j < n; j++) {
    if (j > i) {
      scoreRows.push([showToken(pieces[j]), T({ tr: "maske: −∞", en: "mask: −∞" }), "0"]);
      continue;
    }
    let s = 0;
    for (let k = 0; k < dh; k++) s += b.qkv[i * d3 + m * dh + k] * b.qkv[j * d3 + d + m * dh + k];
    scoreRows.push([showToken(pieces[j]), nf(s / Math.sqrt(dh), 3), pcs(b.A[(m * n + i) * n + j])]);
  }
  const s4 = step(
    T({ tr: "4. Skorlar, maske ve softmax.", en: "4. Scores, the mask and softmax." }),
    T({
      tr: `Skor q · k / √${dh}. Gelecekteki konumların skoru −∞ olur ve ağırlığı sıfıra iner. Softmax seçili konumun kendisi ve öncekiler için toplamı 1 olan ağırlıklar üretir.`,
      en: `The score is q · k / √${dh}. Later positions get a score of −∞ and a weight of zero. Softmax assigns weights summing to 1 across the selected position and all earlier ones.`,
    }),
    table(
      [T({ tr: "Bakılan token", en: "Token looked at" }), T({ tr: "Skor", en: "Score" }), T({ tr: "Ağırlık", en: "Weight" })],
      scoreRows,
    ),
  );

  // 5. mix, W_O, residual
  const s5 = step(
    T({ tr: "5. Karışım, W_O ve artık bağlantı.", en: "5. The mix, W_O and the residual connection." }),
    T({
      tr: `Başlığın sonucu değerlerin ağırlıklı toplamı: ${vec(b.y, i * d + m * dh)}. Dört başlığın sonuçları yan yana 128 sayı olur, W_O onları karıştırır: o = ${vec(b.o, i * d)}. Artık bağlantı bunu akışa ekler: x + o = ${vec(b.x1, i * d)}; uzunluk ${nf(norm(b.x0, i * d, d), 2)} → ${nf(norm(b.x1, i * d, d), 2)}.`,
      en: `The head's result is the weighted sum of the values: ${vec(b.y, i * d + m * dh)}. The four heads' results side by side are 128 numbers, which W_O mixes: o = ${vec(b.o, i * d)}. The residual connection adds it to the stream: x + o = ${vec(b.x1, i * d)}; length ${nf(norm(b.x0, i * d, d), 2)} → ${nf(norm(b.x1, i * d, d), 2)}.`,
    }),
  );

  // 6. the feed-forward network
  let positive = 0;
  for (let k = 0; k < ffn; k++) if (b.u[i * ffn + k] > 0) positive++;
  const s6 = step(
    T({ tr: "6. İleri beslemeli ağ.", en: "6. The feed-forward network." }),
    T({
      tr: `Akış yeniden normalize edilir ve ${int(ffn)} nörona çıkar: ${vec(b.u, i * ffn)}. GELU her sayıyı yumuşak bir geçişle ölçekler. Negatif bir girdi küçük bir negatif çıktı verebilir. Pozitif girdi sayısı ${int(positive)}. İlk çıktılar ${vec(b.g, i * ffn)}. İkinci matris 128 sayıya döner: ${vec(b.f, i * d)}, ve artık bağlantıyla eklenir: ${vec(b.x2, i * d)}; uzunluk ${nf(norm(b.x2, i * d, d), 2)}. Bu, ${state.block + 1}. bloğun çıktısı ve ${state.block + 1 < L!.gpt.w.cfg.layers ? "sonraki bloğun girdisi" : "son normalizasyonun girdisi; ardından çıkış skorları gelir"}.`,
      en: `The stream is normalised again and goes up to ${int(ffn)} neurons: ${vec(b.u, i * ffn)}. GELU scales each number smoothly. A negative input can produce a small negative output. There are ${int(positive)} positive inputs. First outputs ${vec(b.g, i * ffn)}. The second matrix goes back to 128 numbers: ${vec(b.f, i * d)}, added through the residual connection: ${vec(b.x2, i * d)}; length ${nf(norm(b.x2, i * d, d), 2)}. This is block ${state.block + 1}'s output and ${state.block + 1 < L!.gpt.w.cfg.layers ? "the next block's input" : "the input of the last normalisation; the output scores come after it"}.`,
    }),
  );

  // 7. after the last block: the guess
  const z = scoresOf(w, tr.z, i * d);
  softmaxInPlace(z);
  const next = i + 1 < n ? ids[i + 1] : null;
  const s7 = step(
    T({ tr: "7. Son bloktan sonra: tahmin.", en: "7. After the last block: the guess." }),
    T({
      tr:
        `Dört bloktan sonra (yukarıda hangi bloğu seçerseniz seçin bu adım tüm ağın son çıktısını gösterir) akış son kez normalize edilir ve her token'ın vektörüyle çarpılır: 2.171 skor, softmax'la olasılık. “${showToken(pieces[i])}” token'ından sonra en olası beş token` +
        (next !== null ? ` (metinde gelen: “${showToken(tok.vocab[next])}”):` : ":"),
      en:
        `After all four blocks (whichever block you inspect above, this step shows the full network's final output), the stream is normalised a last time and multiplied by every token's vector: 2,171 scores, probabilities through softmax. The five most likely tokens after “${showToken(pieces[i])}”` +
        (next !== null ? ` (the text goes on with “${showToken(tok.vocab[next])}”):` : ":"),
    }),
    candidateList(topK(z, 5), tok.vocab, next),
  );

  root().replaceChildren(
    h(
      "div",
      { class: "eb-tab" },
      card(
        h("h2", { text: T({ tr: "Bir metin bir bloktan geçiyor", en: "A text through a block" }) }),
        intro(
          T({
            tr: "Kısa bir metin, sayfadaki GPT'nin bir bloğundan sayı sayı. Bir blok, bir başlık ve bakan bir token seçin; her vektörün ilk birkaç sayısı gösterilir. Sayılar motorun ve Python'unkiyle aynı.",
            en: "A short text through a block of the page's GPT, number by number. Pick a block, a head and a token that looks; the first few numbers of every vector are shown. The numbers are the engine's and the same as Python's.",
          }),
        ),
        controls,
        s1,
        s2,
        s3,
        s4,
        s5,
        s6,
        s7,
      ),
    ),
  );
}

function start(): void {
  if (started) return;
  started = true;
  withLab(root(), (l) => {
    L = l;
    keepFocus(root(), render);
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "inside") start();
});
document.addEventListener("lang-change", () => {
  if (L) keepFocus(root(), render);
});
