/**
 * Chapter 6, Math tab: eight sections rendered by lesson.js (createLesson), with derivations revealed one line at
 * a time and widgets that compute with the chapter's engine (engines/text), the corpus and the trained vectors.
 * The formulas follow Embeddings_Corpus.py: BPE with the tie rule, TF-IDF with idf = log(N/df), PPMI with context
 * smoothing 0.75 and a randomized SVD, skip-gram with negative sampling summed over a batch.
 */
import { fmtNum, h } from "../../shared/core.js";
import { L } from "../../shared/i18n.js";
import { createLesson } from "../../shared/lesson.js";
import type { Text } from "../../shared/chapters.ts";
import { idStreams, vocabulary } from "../../engines/text/count.ts";
import { pairGradient, sigmoid } from "../../engines/text/sgns.ts";
import { svdSmall } from "../../engines/text/linalg.ts";
import { lineFit } from "../../engines/text/stats.ts";
import { procrustes } from "../../engines/text/space.ts";
import { Rand } from "../../engines/rand.ts";
import { countWords, words } from "../../engines/text/text.ts";
import { pieceText, slider, spaces, corpus, tokenizers, XYPlot } from "./page.ts";

const R = String.raw;
const nf = (v: number, d = 2) => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
/** A number inside TeX: the Turkish decimal comma needs braces. */
const tx = (v: number, d = 2) => nf(v, d).replace(/,/g, "{,}").replace(/\./g, "{.}");
const T = (t: Text) => L(t) as string;
const eq = (tex: string) => h("div", { class: "m-eq", text: `\\(\\displaystyle ${tex}\\)` });
const why = (text: string) => h("p", { class: "m-why", text });
const out = () => h("div", { class: "m-widget-out" });
const fail = (host: HTMLElement) => (e: Error) => host.append(h("p", { class: "banner", role: "alert", text: e.message }));

type State = Record<string, Record<string, number | string>>;

// =====================================================================
// Widgets
// =====================================================================

const WIDGETS: Record<string, (state: State) => HTMLElement> = {
  /** Parameters of skip-gram: two tables of V × d. */
  params(state) {
    const s = (state.params ??= { V: 6775, d: 50 });
    const box = out();
    const draw = () => {
      const V = s.V as number;
      const d = s.d as number;
      box.replaceChildren(
        eq(
          R`\underbrace{${V} \cdot ${d}}_{E\ (v)} + \underbrace{${V} \cdot ${d}}_{C\ (u)} = 2Vd = ${fmtNum(2 * V * d, 0).replace(/[.,]/g, "\\,")}`,
        ),
        why(
          T({
            tr: `Bu bölümün modeli V = 6.775, d = 50: 677.500 parametre. Yalnızca E'yi saymak (${nf(V * d, 0)}) tipik bir hatadır: skip-gram'ın bir de bağlam tablosu var.`,
            en: `This chapter's model has V = 6,775, d = 50: 677,500 parameters. Counting only E (${nf(V * d, 0)}) is a typical mistake: skip-gram also has a context table.`,
          }),
        ),
      );
    };
    const v = slider(T({ tr: "Sözlük V", en: "Vocabulary V" }), {
      min: 1000,
      max: 50000,
      step: 25,
      value: s.V as number,
      format: (x) => nf(x, 0),
      onInput: (x) => {
        s.V = x;
        draw();
      },
    });
    const d = slider(T({ tr: "Boyut d", en: "Dimensions d" }), {
      min: 10,
      max: 300,
      step: 10,
      value: s.d as number,
      format: (x) => String(x),
      onInput: (x) => {
        s.d = x;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, v, d, box);
  },

  /** Zipf's and Heaps' exponents of the corpus, fitted on log–log lines. */
  fits() {
    const box = out();
    const plot = new XYPlot({
      label: T({ tr: "Zipf: log sıra ve log sıklık, uydurulan doğruyla", en: "Zipf: log rank and log frequency, with the fitted line" }),
      height: 200,
      xName: "log₁₀ r",
      yName: "log₁₀ f",
    });
    const host = h("div", { class: "m-widget" }, plot.wrap, box);
    corpus().then((c) => {
      const counts = [...countWords(c.docs.map((d) => d.words)).values()].sort((a, b) => b - a).slice(0, 1000);
      const x = counts.map((_, i) => Math.log10(i + 1));
      const y = counts.map((v) => Math.log10(v));
      const fit = lineFit(
        counts.map((_, i) => Math.log(i + 1)),
        counts.map((v) => Math.log(v)),
      );
      plot.set([
        { x, y, color: "--series-1", dots: true, width: 1.8, name: T({ tr: "Gözlemler", en: "Observations" }) },
        {
          x: [0, 3],
          y: [fit.intercept / Math.LN10, (fit.intercept + fit.slope * 3 * Math.LN10) / Math.LN10],
          color: "--series-2",
          width: 1.6,
          dash: [6, 4],
          name: T({ tr: "Uydurulan doğru", en: "Fitted line" }),
        },
      ]);
      box.replaceChildren(
        eq(
          R`\ln f(r) = ${tx(fit.intercept, 2)} ${fit.slope < 0 ? "-" : "+"} ${tx(Math.abs(fit.slope), 3)}\,\ln r \;\Rightarrow\; s = ${tx(-fit.slope, 3)}`,
        ),
        why(
          T({
            tr: "Derlemin en sık 1000 kelimesi; eğim en küçük karelerle. En sık birkaç kelime doğrunun biraz altında kalıyor: Zipf kabaca tutar. Bir kez geçen 13.296 kelime grafikte yok; yalnızca ilk 1000 sıra çizildi.",
            en: "The corpus's 1000 most frequent words; the slope by least squares. The few most frequent words lie a little below the line: Zipf holds roughly. The 13,296 words that occur once are not on the plot; only the top 1000 ranks are drawn.",
          }),
        ),
      );
    }, fail(host));
    return host;
  },

  /** A word split by the page's Turkish BPE, merge by merge. */
  bpeword(state) {
    const s = (state.bpeword ??= { word: "kolonlarımızdakiler" });
    const input = h("input", {
      type: "text",
      class: "eb-input",
      value: s.word as string,
      "aria-label": T({ tr: "Bir kelime", en: "A word" }),
    }) as HTMLInputElement;
    const box = out();
    const host = h("div", { class: "m-widget" }, input, box);
    box.textContent = T({ tr: "BPE derlemle eğitiliyor…", en: "Training BPE on the corpus…" });
    tokenizers().then((t) => {
      const draw = () => {
        s.word = input.value;
        const w = words(input.value)[0] ?? "";
        if (!w) return box.replaceChildren();
        const steps = t.tr.bpe.steps(w);
        box.replaceChildren(
          h(
            "ol",
            { class: "eb-merges" },
            ...steps.map((st, k) =>
              h(
                "li",
                { value: String(k) },
                h("code", { text: st.pieces.map((p) => pieceText(p) + (p.endsWith("</w>") ? "_" : "")).join(" · ") }),
                k
                  ? h("span", {
                      class: "eb-muted",
                      text: T({ tr: `  ← ${nf(st.merge + 1, 0)}. birleştirme`, en: `  ← merge ${nf(st.merge + 1, 0)}` }),
                    })
                  : null,
              ),
            ),
          ),
          why(
            T({
              tr: `${steps.length - 1} birleştirme uygulandı, öğrenildikleri sırayla (numaralar hiç azalmıyor); sonunda ${steps[steps.length - 1].pieces.length} token.`,
              en: `${steps.length - 1} merges applied, in the order they were learned (the numbers never decrease); ${steps[steps.length - 1].pieces.length} tokens at the end.`,
            }),
          ),
        );
      };
      input.addEventListener("input", draw);
      draw();
    }, fail(host));
    return host;
  },

  /** TF-IDF of three short texts and the cosines between them. */
  tfidf(state) {
    const s = (state.tfidf ??= { a: "kolon donatısı paspayı", b: "kolon kiriş donatısı", c: "kanal debi savak" });
    const box = out();
    const inputs = (["a", "b", "c"] as const).map((k) => {
      const input = h("input", { type: "text", class: "eb-input eb-wide", value: s[k] as string, "aria-label": k }) as HTMLInputElement;
      input.addEventListener("input", () => {
        s[k] = input.value;
        draw();
      });
      return input;
    });
    const draw = () => {
      const docs = (["a", "b", "c"] as const).map((k) => words(s[k] as string));
      const vocab = [...new Set(docs.flat())].sort();
      const df = vocab.map((w) => docs.filter((d) => d.includes(w)).length);
      const idf = df.map((n) => Math.log(3 / n));
      const vec = docs.map((d) => {
        const v = vocab.map((w, j) => d.filter((x) => x === w).length * idf[j]);
        const norm = Math.hypot(...v);
        return v.map((x) => (norm ? x / norm : 0));
      });
      const cos = (i: number, j: number) => vec[i].reduce((sum, x, k) => sum + x * vec[j][k], 0);
      box.replaceChildren(
        h(
          "div",
          { class: "yo-table-wrap" },
          h(
            "table",
            { class: "yo-table" },
            h("thead", {}, h("tr", {}, h("td", {}), ...vocab.map((w) => h("th", { scope: "col", text: w })))),
            h(
              "tbody",
              {},
              h("tr", {}, h("th", { scope: "row", text: "df" }), ...df.map((n) => h("td", { text: String(n) }))),
              h("tr", {}, h("th", { scope: "row", text: "idf" }), ...idf.map((v) => h("td", { text: nf(v, 2) }))),
              ...vec.map((v, i) =>
                h("tr", {}, h("th", { scope: "row", text: "abc"[i] }), ...v.map((x) => h("td", { text: x ? nf(x, 2) : "0" }))),
              ),
            ),
          ),
        ),
        eq(R`\cos(a,b) = ${tx(cos(0, 1), 2)}, \quad \cos(a,c) = ${tx(cos(0, 2), 2)}, \quad \cos(b,c) = ${tx(cos(1, 2), 2)}`),
        why(
          T({
            tr: "Her metin bir belge (N = 3). Üç belgede de geçen bir kelimenin idf'i ln 1 = 0'dır; ortak kelimesi olmayan iki metnin kosinüsü 0'dır, anlamları ne kadar yakın olursa olsun.",
            en: "Every text is a document (N = 3). A word in all three has idf ln 1 = 0; two texts with no word in common have cosine 0, however near their meanings.",
          }),
        ),
      );
    };
    draw();
    return h("div", { class: "m-widget" }, ...inputs, box);
  },

  /** PMI and SVD of a 6 × 6 co-occurrence table: two groups of words. */
  ppmi() {
    const W = ["kolon", "kiriş", "döşeme", "kanal", "debi", "savak"];
    const N = [
      [0, 30, 22, 2, 1, 1],
      [30, 0, 26, 1, 2, 1],
      [22, 26, 0, 1, 1, 2],
      [2, 1, 1, 0, 28, 20],
      [1, 2, 1, 28, 0, 24],
      [1, 1, 2, 20, 24, 0],
    ];
    const n = W.length;
    const total = N.flat().reduce((a, b) => a + b, 0);
    const row = N.map((r) => r.reduce((a, b) => a + b, 0));
    const pmi = N.map((r, i) => r.map((c, j) => (c ? Math.log((c * total) / (row[i] * row[j])) : -Infinity)));
    const pp = pmi.map((r) => r.map((v) => Math.max(0, v)));
    const { U, S } = svdSmall(pp.flat(), n, n);
    const E = W.map((_, i) => [0, 1].map((k) => U[i * n + k] * Math.sqrt(S[k])));
    const cell = (v: number) => (Number.isFinite(v) ? nf(v, 2) : "−∞");
    return h(
      "div",
      { class: "m-widget" },
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table" },
          h(
            "thead",
            {},
            h("tr", {}, h("th", { text: T({ tr: "sayı / PMI", en: "count / PMI" }) }), ...W.map((w) => h("th", { scope: "col", text: w }))),
          ),
          h(
            "tbody",
            {},
            ...W.map((w, i) =>
              h(
                "tr",
                {},
                h("th", { scope: "row", text: w }),
                ...W.map((_, j) => h("td", { text: i === j ? "·" : `${N[i][j]} / ${cell(pmi[i][j])}` })),
              ),
            ),
          ),
        ),
      ),
      eq(Array.from(S, (v, k) => R`\sigma_{${k + 1}} = ${tx(v, 2)}`).join(R`,\ \ `)),
      eq(W.map((w, i) => R`\text{${w}}: (${tx(E[i][0], 2)},\ ${tx(E[i][1], 2)})`).join(R`\quad `)),
      why(
        T({
          tr: `Sayıların toplamı ${total}. kolon–kiriş ${N[0][1]} kez birlikte: beklenenden sık, PMI ${nf(pmi[0][1], 2)}; kolon–debi ${N[0][4]} kez: beklenenden seyrek, PMI ${nf(pmi[0][4], 2)}, PPMI 0. İki tekil değer diğerlerinin yaklaşık iki katı: matrisin iki güçlü yönü iki kelime grubudur, k = 2 yeter. U·√Σ'nın iki sütununda her grup kendi eksenine düşüyor.`,
          en: `The counts add up to ${total}. kolon–kiriş ${N[0][1]} times together: more often than expected, PMI ${nf(pmi[0][1], 2)}; kolon–debi ${N[0][4]} times: rarer than expected, PMI ${nf(pmi[0][4], 2)}, PPMI 0. Two singular values are about twice the others: the matrix's two strong directions are the two groups of words, and k = 2 is enough. In the two columns of U·√Σ every group falls on an axis of its own.`,
        }),
      ),
    );
  },

  /** One step of skip-gram with negative sampling, in numbers. */
  step(state) {
    const s = (state.step ??= { lr: 0.5 });
    const d = 3;
    const r = new Rand(4);
    const W0 = Float64Array.from({ length: 4 * d }, () => r.gauss() * 0.4);
    const C0 = Float64Array.from({ length: 4 * d }, () => r.gauss() * 0.4);
    const box = out();
    const v3 = (M: Float64Array, i: number) => `(${[0, 1, 2].map((j) => tx(M[i * d + j], 2)).join(",\\ ")})`;
    const draw = () => {
      const lr = s.lr as number;
      const W = Float64Array.from(W0);
      const C = Float64Array.from(C0);
      const gW = new Float64Array(W.length);
      const gC = new Float64Array(C.length);
      const before = pairGradient(W, C, d, 0, 1, [2, 3], gW, gC);
      const dot = (i: number, j: number, A: Float64Array, B: Float64Array) =>
        [0, 1, 2].reduce((a, k) => a + A[i * d + k] * B[j * d + k], 0);
      const sp = dot(0, 1, W, C);
      for (let i = 0; i < W.length; i++) {
        W[i] -= lr * gW[i];
        C[i] -= lr * gC[i];
      }
      const after = pairGradient(W, C, d, 0, 1, [2, 3], new Float64Array(W.length), new Float64Array(C.length));
      box.replaceChildren(
        eq(R`v = ${v3(W0, 0)},\quad u_o = ${v3(C0, 1)},\quad u_{1} = ${v3(C0, 2)},\quad u_{2} = ${v3(C0, 3)}`),
        eq(
          R`u_o\!\cdot v = ${tx(sp, 3)},\ \ \sigma(u_o\!\cdot v) = ${tx(sigmoid(sp), 3)},\ \ \sigma(u_1\!\cdot v) = ${tx(sigmoid(dot(0, 2, W0, C0)), 3)},\ \ \sigma(u_2\!\cdot v) = ${tx(sigmoid(dot(0, 3, W0, C0)), 3)}`,
        ),
        eq(R`\frac{\partial L}{\partial v} = ${v3(gW, 0)}, \qquad \frac{\partial L}{\partial u_o} = ${v3(gC, 1)}`),
        eq(R`L: ${tx(before, 4)} \;\to\; ${tx(after, 4)} \quad (\eta = ${tx(lr, 2)})`),
        why(
          T({
            tr: `Bir adımdan sonra gerçek çiftin puanı yükselir: ${nf(dot(0, 1, W, C), 3)} (σ = ${nf(sigmoid(dot(0, 1, W, C)), 3)}); gürültü kelimelerininki düşer. Bu çiftin kaybı kaydırıcının her değerinde azalır; ama bir adım diğer çiftlerin puanlarını da değiştirir ve çok büyük adımlar toplam kaybı artırabilir. word2vec 0,025 ile başlar.`,
            en: `After one step the real pair's score rises to ${nf(dot(0, 1, W, C), 3)} (σ = ${nf(sigmoid(dot(0, 1, W, C)), 3)}) and the noise words' fall. This pair's loss falls for every value of the slider; but a step also changes the scores of other pairs, and too large steps can make the total loss grow. word2vec starts at 0.025.`,
          }),
        ),
      );
    };
    const lr = slider(T({ tr: "Adım η", en: "Step η" }), {
      min: 0.05,
      max: 3,
      step: 0.05,
      value: s.lr as number,
      format: (x) => nf(x, 2),
      onInput: (x) => {
        s.lr = x;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, lr, box);
  },

  /** The trained model's scores u·v against PMI − log 5, for frequent word pairs. */
  bridge() {
    const plot = new XYPlot({
      label: T({ tr: "Eğitilmiş word2vec'in u·v puanı ve PMI − log 5", en: "The trained word2vec's score u·v and PMI − log 5" }),
      height: 230,
      xName: "PMI − log 5",
      yName: "u·v",
    });
    const box = out();
    const host = h("div", { class: "m-widget" }, plot.wrap, box);
    Promise.all([corpus(), spaces()]).then(([c, S]) => {
      const m = S.models["sgns-0"];
      const v = vocabulary(c.docs);
      const top = 300; // the most frequent words, as words and as contexts
      const n = new Map<number, number>();
      const row = new Float64Array(v.words.length);
      for (const x of idStreams(c.docs, v.index))
        for (let i = 0; i < x.length; i++)
          for (let j = Math.max(0, i - 5); j <= Math.min(x.length - 1, i + 5); j++) {
            if (j === i) continue;
            row[x[i]]++;
            if (x[i] < top && x[j] < top) n.set(x[i] * top + x[j], (n.get(x[i] * top + x[j]) ?? 0) + 1);
          }
      let total = 0;
      for (const r of row) total += r;
      const xs: number[] = [];
      const ys: number[] = [];
      for (const [key, count] of n) {
        if (count < 20) continue;
        const i = Math.floor(key / top);
        const j = key % top;
        xs.push(Math.log((count * total) / (row[i] * row[j])) - Math.log(5));
        let dot = 0;
        for (let k = 0; k < m.dim; k++) dot += m.vectors[i * m.dim + k] * m.contexts![j * m.dim + k];
        ys.push(dot);
      }
      const fit = lineFit(xs, ys);
      const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
      const my = ys.reduce((a, b) => a + b, 0) / ys.length;
      const r =
        xs.reduce((a, x, k) => a + (x - mx) * (ys[k] - my), 0) /
        Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0) * ys.reduce((a, y) => a + (y - my) ** 2, 0));
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      plot.set([
        { x: xs, y: ys, color: "--series-1", dots: true, width: 2 },
        { x: [lo, hi], y: [fit.intercept + fit.slope * lo, fit.intercept + fit.slope * hi], color: "--series-2", width: 1.6, dash: [6, 4] },
      ]);
      box.replaceChildren(
        why(
          T({
            tr: `En sık 300 kelimenin en az 20 kez birlikte geçen ${xs.length} çifti. Korelasyon ${nf(r, 2)}: ilişki açık ama tam değil. Teori sonsuz boyutlu ve tam bir çözüm içindir; burada 50 boyut, değişken pencere ve seyreltme var, gürültü kelimeleri de sayının kendisiyle değil 0,75. kuvvetiyle çekiliyor.`,
            en: `The ${xs.length} pairs of the 300 most frequent words that occur together at least 20 times. Correlation ${nf(r, 2)}: the relation is clear but not exact. The theory is for unlimited dimensions and an exact optimum; here there are 50 dimensions, a varying window and thinning, and noise words are drawn by their counts raised to 0.75, not by the counts themselves.`,
          }),
        ),
      );
    }, fail(host));
    return host;
  },

  /** Procrustes in two dimensions: a rotated, noisy copy and the rotation found again. */
  rotate(state) {
    const s = (state.rotate ??= { angle: 70, noise: 0.05 });
    const plot = new XYPlot({
      label: T({ tr: "Bir nokta kümesi ve döndürülmüş kopyası", en: "A set of points and its rotated copy" }),
      height: 260,
      x: [-1.6, 1.6],
      y: [-1.6, 1.6],
    });
    const box = out();
    const draw = () => {
      const r = new Rand(9);
      const n = 12;
      const A = Float64Array.from({ length: n * 2 }, () => r.between(-1, 1));
      const t = ((s.angle as number) * Math.PI) / 180;
      const B = new Float64Array(n * 2);
      for (let i = 0; i < n; i++) {
        // B = A·Q with Q a rotation by t, plus noise
        B[i * 2] = Math.cos(t) * A[i * 2] + Math.sin(t) * A[i * 2 + 1] + (s.noise as number) * r.gauss();
        B[i * 2 + 1] = -Math.sin(t) * A[i * 2] + Math.cos(t) * A[i * 2 + 1] + (s.noise as number) * r.gauss();
      }
      const Rm = procrustes(A, B, n, 2);
      const back = new Float64Array(n * 2);
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) back[i * 2 + j] = B[i * 2] * Rm[j] + B[i * 2 + 1] * Rm[2 + j];
      const found = (Math.atan2(Rm[2], Rm[0]) * 180) / Math.PI;
      plot.set([
        {
          x: Array.from({ length: n }, (_, i) => A[i * 2]),
          y: Array.from({ length: n }, (_, i) => A[i * 2 + 1]),
          color: "--series-1",
          dots: true,
          width: 5,
        },
        {
          x: Array.from({ length: n }, (_, i) => B[i * 2]),
          y: Array.from({ length: n }, (_, i) => B[i * 2 + 1]),
          color: "--series-2",
          dots: true,
          width: 3.5,
        },
        {
          x: Array.from({ length: n }, (_, i) => back[i * 2]),
          y: Array.from({ length: n }, (_, i) => back[i * 2 + 1]),
          color: "--text",
          dots: true,
          width: 2,
        },
      ]);
      box.replaceChildren(
        eq(
          R`R = \begin{bmatrix} ${tx(Rm[0], 3)} & ${tx(Rm[1], 3)} \\ ${tx(Rm[2], 3)} & ${tx(Rm[3], 3)} \end{bmatrix}, \qquad \theta = ${tx(Math.abs(found), 1)}^\circ`,
        ),
        why(
          T({
            tr: "Mavi: A. Turuncu: A'nın döndürülüp gürültü eklenmiş kopyası B. Küçük noktalar B·R: Procrustes dönmeyi geri buluyor ve B'yi A'nın üstüne getiriyor.",
            en: "Blue: A. Orange: B, a rotated copy of A with noise added. The small dots: B·R; Procrustes finds the rotation again and lays B on A.",
          }),
        ),
      );
    };
    const angle = slider(T({ tr: "Dönme açısı", en: "Rotation angle" }), {
      min: 0,
      max: 180,
      step: 5,
      value: s.angle as number,
      format: (x) => `${x}°`,
      onInput: (x) => {
        s.angle = x;
        draw();
      },
    });
    const noise = slider(T({ tr: "Gürültü", en: "Noise" }), {
      min: 0,
      max: 0.4,
      step: 0.01,
      value: s.noise as number,
      format: (x) => nf(x, 2),
      onInput: (x) => {
        s.noise = x;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, angle, noise, plot.wrap, box);
  },
};

// =====================================================================
// Sections
// =====================================================================

const MATH = [
  {
    id: "em-notation",
    title: { tr: "Gösterim ve boyutlar", en: "Notation and sizes" },
    blocks: [
      {
        p: {
          tr: R`Sözlükte \(V\) kelime var, her kelimenin vektörü \(d\) sayıdan oluşuyor, derlem \(N\) kelime. Gömmeler bir matrisin satırlarıdır: \(E \in \mathbb{R}^{V \times d}\). Bu bölümde \(V = 6775\), \(d = 50\), \(N = 251\,632\).`,
          en: R`The vocabulary has \(V\) words, every word's vector has \(d\) numbers, the corpus has \(N\) words. The embeddings are the rows of a matrix: \(E \in \mathbb{R}^{V \times d}\). In this chapter \(V = 6775\), \(d = 50\), \(N = 251{,}632\).`,
        },
      },
      {
        derive: {
          title: { tr: "Gömme katmanı bir satır seçer", en: "An embedding layer picks a row" },
          steps: [
            {
              tex: R`x_i = (0, \dots, 0, \underbrace{1}_{i}, 0, \dots, 0) \in \{0, 1\}^{V}`,
              why: { tr: "i. kelimenin one-hot vektörü: tek bir 1.", en: "The one-hot vector of word i: a single 1." },
            },
            {
              tex: R`(x_i^{\mathsf T} E)_k = \sum_{j=1}^{V} (x_i)_j\, E_{jk} = E_{ik}`,
              why: { tr: "Toplamda yalnızca j = i terimi kalır.", en: "Only the term j = i survives in the sum." },
            },
            {
              tex: R`x_i^{\mathsf T} E = E_{i,:}`,
              why: {
                tr: "Çarpım E'nin i. satırıdır. Bölüm 2'nin doğrusal katmanı (biassız), ama çarpma yapılmaz: PyTorch'un nn.Embedding'i satırı doğrudan okur.",
                en: "The product is row i of E. Chapter 2's linear layer (without a bias), but nothing is multiplied: PyTorch's nn.Embedding reads the row directly.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Skip-gram'ın iki tablosu var: kelime vektörleri \(v\) (E'nin satırları) ve bağlam vektörleri \(u\) (C'nin satırları). Parametre sayısı \(2Vd\).`,
          en: R`Skip-gram has two tables: the word vectors \(v\) (rows of E) and the context vectors \(u\) (rows of C). The number of parameters is \(2Vd\).`,
        },
      },
      { widget: "params" },
      { links: [{ tab: "theory", section: "e-w2v" }] },
    ],
  },
  {
    id: "em-zipf",
    title: { tr: "Zipf ve Heaps: log–log doğrular", en: "Zipf and Heaps: lines on log–log axes" },
    blocks: [
      {
        eq: R`f(r) = C\,r^{-s} \;\Longleftrightarrow\; \log f = \log C - s \log r, \qquad V(N) = K\,N^{\beta} \;\Longleftrightarrow\; \log V = \log K + \beta \log N`,
      },
      {
        p: {
          tr: R`İki yasa da logaritmik eksenlerde doğrudur; üsler doğrunun eğimidir ve en küçük karelerle bulunur. Bölümün kodu Zipf'i en sık 1000 kelimeyle, Heaps'i karışık sırayla okunan belgelerdeki 1.000, 2.000, 5.000, … kelimelik noktalarla uydurur.`,
          en: R`Both laws are straight lines on logarithmic axes; the exponents are the slopes, found by least squares. The chapter's code fits Zipf on the 1000 most frequent words, and Heaps on the points at 1,000, 2,000, 5,000, … words of the documents read in a shuffled order.`,
        },
      },
      {
        derive: {
          title: { tr: "En küçük kareler doğrusu", en: "The least-squares line" },
          steps: [
            {
              tex: R`\min_{a,\,b}\ \sum_i \big(y_i - a - b\,x_i\big)^2`,
              why: { tr: "x = log r, y = log f.", en: "x = log r, y = log f." },
            },
            {
              tex: R`b = \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}, \qquad a = \bar y - b\,\bar x`,
              why: { tr: "Türevler sıfıra eşitlenir.", en: "Setting the derivatives to zero." },
            },
            {
              tex: R`s = -b`,
              why: { tr: "Zipf'te eğim negatiftir; üs onun tersi.", en: "Zipf's slope is negative; the exponent is its negative." },
            },
          ],
        },
      },
      { widget: "fits" },
      {
        model: {
          tr: R`Derlemde \(s = 0{,}77\) ve \(\beta = 0{,}74\). Aynı 30 belgenin Türkçesi 8.428, İngilizcesi 3.923 farklı kelime taşıyor: eklemeli bir dilde aynı içerik çok daha büyük bir sözlük ister.`,
          en: R`In the corpus \(s = 0.77\) and \(\beta = 0.74\). The same 30 documents carry 8,428 different words in Turkish and 3,923 in English: in an agglutinative language the same content needs a much larger vocabulary.`,
        },
      },
      { links: [{ tab: "theory", section: "e-words" }, { tab: "tokenizer" }] },
    ],
  },
  {
    id: "em-bpe",
    title: { tr: "BPE: öğrenmek ve bölmek", en: "BPE: learning and splitting" },
    blocks: [
      {
        derive: {
          title: { tr: "Öğrenme", en: "Learning" },
          steps: [
            {
              tex: R`w = c_1 c_2 \dots c_n \;\mapsto\; [c_1, c_2, \dots, c_n\_]`,
              why: {
                tr: "Her kelime harflerine ayrılır; son harf kelime sonu işaretini (_) taşır.",
                en: "Every word is split into letters; the last carries the end-of-word mark (_).",
              },
            },
            {
              tex: {
                tr: R`\text{sayı}(a, b) = \sum_{w} f(w)\cdot \#\{\text{w'de yan yana } a\,b\}`,
                en: R`\text{count}(a, b) = \sum_{w} f(w)\cdot \#\{a\,b \text{ side by side in } w\}`,
              },
              why: {
                tr: "Her yan yana çift, kelimenin derlemdeki sıklığıyla ağırlıklı sayılır.",
                en: "Every neighbouring pair is counted with the word's frequency in the corpus as weight.",
              },
            },
            {
              tex: {
                tr: R`(a^*, b^*) = \operatorname*{arg\,max}_{(a,\,b)} \text{sayı}(a, b)`,
                en: R`(a^*, b^*) = \operatorname*{arg\,max}_{(a,\,b)} \text{count}(a, b)`,
              },
              why: {
                tr: "Eşitlikte alfabede önce gelen çift: Python ile sayfa aynı birleştirmeleri öğrenir.",
                en: "On a tie the pair that sorts first: Python and the page learn the same merges.",
              },
            },
            {
              tex: {
                tr: R`a^*\,b^* \to a^*b^* \ \text{(her yerde)}, \qquad \text{tekrar}`,
                en: R`a^*\,b^* \to a^*b^* \ \text{(everywhere)}, \qquad \text{repeat}`,
              },
              why: {
                tr: "Birleştirme tabloya eklenir ve derlemin her yerinde uygulanır; yalnızca değişen kelimelerin çiftleri yeniden sayılır.",
                en: "The merge joins the table and is applied everywhere; only the pairs of the words that changed are counted again.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`<b>Bölmek:</b> yeni bir kelime yine harflerinden başlar; yan yana çiftlerden, tabloda en önce öğrenilmiş olan birleştirilir ve bu tekrarlanır. Bir birleştirmeyle doğan parçayı kullanan her birleştirme ondan sonra öğrenildiği için uygulanan birleştirmelerin numaraları hiç azalmaz (aynı çift kelimede iki kez geçerse aynı numara art arda gelir); tablonun ilk k birleştirmesi, bölmenin ilk adımlarıdır.`,
          en: R`<b>Splitting:</b> a new word again starts as letters; of the neighbouring pairs, the merge learned earliest in the table is applied, again and again. Every merge that uses a piece born from another merge was learned after it, so the numbers of the merges applied never decrease (a pair that occurs twice in the word gets the same number twice in a row); the table's first k merges are the first steps of the split.`,
        },
      },
      { widget: "bpeword" },
      {
        p: {
          tr: R`Sözlük büyüklüğü: temel semboller artı birleştirme sayısı (burada 108 + 2.000). Birleştirme arttıkça kelime başına token azalır (5,86 → 1,78) ama sözlük büyür; dil modelleri bu dengeyi tipik olarak birkaç on bin ile yüz binler arasında bir sözlükte kurar.`,
          en: R`The vocabulary size is the base symbols plus the number of merges (here 108 + 2,000). More merges mean fewer tokens per word (5.86 → 1.78) but a larger vocabulary; language models typically strike this balance with a vocabulary of a few tens of thousands to hundreds of thousands.`,
        },
      },
      { links: [{ tab: "theory", section: "e-bpe" }, { tab: "tokenizer" }] },
    ],
  },
  {
    id: "em-tfidf",
    title: { tr: "TF-IDF ve kosinüs", en: "TF-IDF and the cosine" },
    blocks: [
      {
        eq: R`\text{tfidf}(w, d) = \text{tf}(w, d) \cdot \ln\frac{N}{\text{df}(w)}, \qquad \hat x_d = \frac{x_d}{\lVert x_d \rVert}, \qquad \cos(d, q) = \hat x_d \cdot \hat x_q`,
      },
      {
        p: {
          tr: R`tf: kelimenin metindeki sayısı; df: kelimenin geçtiği metin sayısı; N: metin sayısı. Vektörler uzunluk 1'e ölçeklenir; o zaman iç çarpım kosinüstür ve uzun metinler kısalara üstün gelmez. scikit-learn'ün TfidfVectorizer'ı varsayılan olarak idf'e 1 ekler ve df'i yumuşatır (log((1 + N)/(1 + df)) + 1); bölümün kodu ders kitabının formülünü kullanır.`,
          en: R`tf: the word's count in the text; df: the number of texts that have the word; N: the number of texts. Vectors are scaled to length 1; then the dot product is the cosine, and long texts do not win over short ones. scikit-learn's TfidfVectorizer adds 1 to the idf and smooths df by default (log((1 + N)/(1 + df)) + 1); the chapter's code uses the textbook formula.`,
        },
      },
      { widget: "tfidf" },
      {
        derive: {
          title: { tr: "Softmax regresyonuyla dal", en: "The branch by softmax regression" },
          steps: [
            {
              tex: R`z = \hat x^{\mathsf T} W + b \in \mathbb{R}^{15}, \qquad p = \operatorname{softmax}(z)`,
              why: {
                tr: "Bölüm 2'nin doğrusal katmanı ve Bölüm 3'ün softmax'ı: 15 dal.",
                en: "Chapter 2's linear layer and chapter 3's softmax: 15 branches.",
              },
            },
            {
              tex: R`J = -\frac{1}{n}\sum_{i=1}^{n} \log p_{i,\,y_i} + \frac{\lambda}{2}\lVert W\rVert^2`,
              why: {
                tr: "Ortalama çapraz entropi ve küçük bir L2 cezası (λ = 10⁻⁴).",
                en: "The mean cross-entropy and a small L2 penalty (λ = 10⁻⁴).",
              },
            },
            {
              tex: R`\frac{\partial J}{\partial z_i} = \frac{1}{n}\,(p_i - e_{y_i}), \qquad \frac{\partial J}{\partial W} = \hat X^{\mathsf T} \frac{\partial J}{\partial Z} + \lambda W`,
              why: {
                tr: "Softmax ve çapraz entropinin bilinen gradyanı; X seyrek olduğu için çarpım ucuz. Adam, 200 tur.",
                en: "The familiar gradient of softmax with cross-entropy; X is sparse, so the product is cheap. Adam, 200 epochs.",
              },
            },
          ],
        },
      },
      { links: [{ tab: "theory", section: "e-tfidf" }, { tab: "space" }] },
    ],
  },
  {
    id: "em-ppmi",
    title: { tr: "PMI ve SVD", en: "PMI and SVD" },
    blocks: [
      {
        eq: R`\text{PMI}(w, c) = \log \frac{P(w, c)}{P(w)\,P_\alpha(c)}, \qquad P(w, c) = \frac{n_{wc}}{\sum n}, \quad P(w) = \frac{n_w}{\sum n}, \quad P_\alpha(c) = \frac{n_c^{\alpha}}{\sum_{c'} n_{c'}^{\alpha}}`,
      },
      {
        p: {
          tr: R`\(n_{wc}\): w ile c'nin ±5 kelimelik pencerede birlikte geçme sayısı. Bağımsız olsalardı \(P(w,c) = P(w)P(c)\) olurdu; PMI bundan ne kadar saptıklarını söyler. Seyrek bağlamların PMI'ı şişkin çıkar; \(\alpha = 0{,}75\) ile bağlam olasılıkları yumuşatılır (Levy, Goldberg ve Dagan 2015). PPMI = max(0, PMI): negatif değerler güvenilmez, 0 yapılır.`,
          en: R`\(n_{wc}\): how often w and c occur within ±5 words of each other. If they were independent, \(P(w,c) = P(w)P(c)\); PMI tells how far they are from that. Rare contexts get inflated PMI; \(\alpha = 0.75\) smooths the context probabilities (Levy, Goldberg and Dagan 2015). PPMI = max(0, PMI): negative values are unreliable and set to 0.`,
        },
      },
      { widget: "ppmi" },
      {
        derive: {
          title: { tr: "SVD ve k boyutlu vektörler", en: "SVD and k-dimensional vectors" },
          steps: [
            {
              tex: R`M = U\,\Sigma\,V^{\mathsf T}, \qquad \sigma_1 \ge \sigma_2 \ge \dots \ge 0`,
              why: {
                tr: "Her matris böyle yazılır: dönme, ölçekleme, dönme.",
                en: "Every matrix can be written so: a rotation, a scaling, a rotation.",
              },
            },
            {
              tex: R`M_k = U_k\,\Sigma_k\,V_k^{\mathsf T} = \operatorname*{arg\,min}_{\operatorname{rank} X \le k} \lVert M - X \rVert_F`,
              why: {
                tr: "Eckart–Young: en büyük k tekil değeri tutmak en iyi k boyutlu yaklaşımdır.",
                en: "Eckart–Young: keeping the k largest singular values gives the best k-dimensional approximation.",
              },
            },
            {
              tex: R`E = U_k\,\Sigma_k^{1/2} \in \mathbb{R}^{V \times k}`,
              why: {
                tr: "Kelime vektörleri; \\(\\Sigma\\) iki tarafa eşit bölündü.",
                en: "The word vectors; \\(\\Sigma\\) was split evenly between the two sides.",
              },
            },
            {
              tex: R`Y = M\,\Omega, \quad Y \leftarrow M M^{\mathsf T} Y \ (\times 4), \quad Q = \operatorname{orth}(Y), \quad Q^{\mathsf T} M M^{\mathsf T} Q = \tilde U \Lambda \tilde U^{\mathsf T}`,
              why: {
                tr: "Rastgele SVD: Ω, k + 10 rastgele yön; M·Mᵀ ile çarpmak onları M'nin en güçlü yönlerine çevirir; kalan küçük problem tam çözülür ve U = Q·Ũ. M hiç tam yazılmaz.",
                en: "Randomized SVD: Ω is k + 10 random directions; multiplying by M·Mᵀ turns them towards M's strongest directions; the small problem left is solved exactly and U = Q·Ũ. M is never written out in full.",
              },
            },
          ],
        },
      },
      { links: [{ tab: "theory", section: "e-count" }] },
    ],
  },
  {
    id: "em-sgns",
    title: { tr: "Skip-gram ve negatif örnekleme", en: "Skip-gram and negative sampling" },
    blocks: [
      {
        eq: {
          tr: R`L(w, c) = -\log \sigma(u_c \cdot v_w) - \sum_{k=1}^{K} \log \sigma(-u_{n_k} \cdot v_w), \qquad n_k \sim P_n(w) \propto f(w)^{0{,}75}`,
          en: R`L(w, c) = -\log \sigma(u_c \cdot v_w) - \sum_{k=1}^{K} \log \sigma(-u_{n_k} \cdot v_w), \qquad n_k \sim P_n(w) \propto f(w)^{0.75}`,
        },
      },
      {
        derive: {
          title: { tr: "Gradyanlar", en: "The gradients" },
          steps: [
            {
              tex: R`\frac{d}{dx}\log\sigma(x) = 1 - \sigma(x), \qquad \frac{d}{dx}\log\sigma(-x) = -\sigma(x)`,
              why: { tr: "σ'(x) = σ(x)(1 − σ(x)) ve σ(−x) = 1 − σ(x).", en: "σ'(x) = σ(x)(1 − σ(x)) and σ(−x) = 1 − σ(x)." },
            },
            {
              tex: R`\frac{\partial L}{\partial v_w} = \big(\sigma(u_c\cdot v_w) - 1\big)\,u_c + \sum_k \sigma(u_{n_k}\cdot v_w)\,u_{n_k}`,
              why: {
                tr: "Kelime vektörü gerçek bağlama doğru, gürültü kelimelerinden uzağa çekilir.",
                en: "The word vector is pulled towards the real context and away from the noise words.",
              },
            },
            {
              tex: R`\frac{\partial L}{\partial u_c} = \big(\sigma(u_c\cdot v_w) - 1\big)\,v_w, \qquad \frac{\partial L}{\partial u_{n_k}} = \sigma(u_{n_k}\cdot v_w)\,v_w`,
              why: { tr: "Yalnızca bu satırlar değişir: 1 + 1 + K satır.", en: "Only these rows change: 1 + 1 + K rows." },
            },
            {
              tex: {
                tr: R`\theta \leftarrow \theta - \eta_t \sum_{\text{parti}} \nabla L, \qquad \eta_t = \eta_0 \max\!\big(10^{-4},\, 1 - t/T\big)`,
                en: R`\theta \leftarrow \theta - \eta_t \sum_{\text{batch}} \nabla L, \qquad \eta_t = \eta_0 \max\!\big(10^{-4},\, 1 - t/T\big)`,
              },
              why: {
                tr: "512 çiftlik parti, kayıplar toplanır; adım 0,025'ten doğrusal düşer (T: bütün turların çift sayısı).",
                en: "Batches of 512 pairs, losses summed; the step falls linearly from 0.025 (T: the pairs of all epochs).",
              },
            },
          ],
        },
      },
      { widget: "step" },
      {
        p: {
          tr: R`<b>Seyreltme:</b> sıklığı \(f\) olan bir kelime metinde \(\min\big(1, \sqrt{t/f} + t/f\big)\) olasılıkla kalır (\(t = 10^{-3}\)). "ve" (eğitim metninde f ≈ 0,032) zamanın yaklaşık %21'inde kalır, seyrek kelimeler hep. <b>Pencere:</b> her kelime 1 ile 5 arasında bir pencere çeker; yakın komşular daha sık sayılır.`,
          en: R`<b>Thinning:</b> a word of frequency \(f\) stays in the text with probability \(\min\big(1, \sqrt{t/f} + t/f\big)\) (\(t = 10^{-3}\)). "ve" (f ≈ 0.032 in the training text) stays about 21% of the time, rare words always. <b>Window:</b> every word draws a window between 1 and 5; near neighbours are counted more often.`,
        },
      },
      { links: [{ tab: "theory", section: "e-w2v" }, { tab: "train" }] },
    ],
  },
  {
    id: "em-bridge",
    title: { tr: "Sayım ile tahminin bağı", en: "How counting and prediction meet" },
    blocks: [
      {
        derive: {
          title: { tr: "Levy ve Goldberg 2014", en: "Levy and Goldberg 2014" },
          steps: [
            {
              tex: R`\ell = \sum_{w,c} n_{wc}\,\log \sigma(x_{wc}) + K\,\frac{n_w\, n_c}{\sum n}\,\log \sigma(-x_{wc}), \qquad x_{wc} = u_c \cdot v_w`,
              why: {
                tr: "Bütün derlem üzerinden beklenen amaç: gerçek çiftler n_wc kez, w için c'nin gürültü olarak çekilmesi beklenen sayıda.",
                en: "The objective over the whole corpus: real pairs n_wc times, and c drawn as noise for w the expected number of times.",
              },
            },
            {
              tex: R`\frac{\partial \ell}{\partial x_{wc}} = n_{wc}\,\sigma(-x_{wc}) - K\,\frac{n_w n_c}{\sum n}\,\sigma(x_{wc}) = 0`,
              why: {
                tr: "Her \\(x_{wc}\\) ayrı bir serbest sayıymış gibi (boyut yeterince büyükse).",
                en: "As if every \\(x_{wc}\\) were a free number of its own (if the dimension is large enough).",
              },
            },
            {
              tex: R`e^{x_{wc}} = \frac{n_{wc} \sum n}{K\, n_w\, n_c} \;\Rightarrow\; u_c \cdot v_w = \text{PMI}(w, c) - \log K`,
              why: {
                tr: "Skip-gram, PMI matrisinin log K kadar kaydırılmışını örtük olarak çarpanlarına ayırır.",
                en: "Skip-gram implicitly factorizes the PMI matrix shifted by log K.",
              },
            },
          ],
        },
      },
      { widget: "bridge" },
      {
        p: {
          tr: R`Bu yüzden sayım ve tahmin benzer uzaylar verir: Procrustes'le hizalandıktan sonra aynı kelimenin iki vektörü ortalama 0,73 kosinüsle örtüşüyor. Fark ağırlıklandırmada: skip-gram sık çiftlere daha çok önem verir, PPMI negatifleri keser.`,
          en: R`That is why counting and prediction give similar spaces: after aligning with Procrustes, a word's two vectors overlap with a mean cosine of 0.73. They differ in weighting: skip-gram gives frequent pairs more weight, PPMI cuts the negatives.`,
        },
      },
      { links: [{ tab: "theory", section: "e-w2v" }] },
    ],
  },
  {
    id: "em-space",
    title: { tr: "Uzayı okumak: kosinüs, analoji, hizalama", en: "Reading the space: cosine, analogy, alignment" },
    blocks: [
      {
        eq: R`\cos(a, b) = \frac{a \cdot b}{\lVert a\rVert\,\lVert b\rVert}, \qquad d^* = \operatorname*{arg\,max}_{x \notin \{a,\,b,\,c\}} \cos\!\big(\hat x,\ \hat b - \hat a + \hat c\big)`,
      },
      {
        derive: {
          title: { tr: "Eksenler neden serbest?", en: "Why are the axes free?" },
          steps: [
            {
              tex: {
                tr: R`L \text{ yalnızca } x_{wc} = u_c \cdot v_w \text{ sayılarına bağlı}, \qquad X = W C^{\mathsf T}`,
                en: R`L \text{ depends only on the numbers } x_{wc} = u_c \cdot v_w, \qquad X = W C^{\mathsf T}`,
              },
              why: { tr: "Bütün puanlar W ile C'nin çarpımında.", en: "All scores are in the product of W and C." },
            },
            {
              tex: R`(W A)(C A^{-\mathsf T})^{\mathsf T} = W A A^{-1} C^{\mathsf T} = W C^{\mathsf T}`,
              why: {
                tr: "Her tersinir A için kayıp aynı: W'yi A ile, C'yi A⁻ᵀ ile çarpmak hiçbir puanı değiştirmez.",
                en: "For every invertible A the loss is the same: multiplying W by A and C by A⁻ᵀ changes no score.",
              },
            },
            {
              tex: R`A = R,\ R^{\mathsf T}R = I: \quad (aR)\cdot(bR) = a \cdot b`,
              why: {
                tr: "Dönmeler bu serbestliğin özel hâli: uzunlukları ve açıları, dolayısıyla komşulukları korur.",
                en: "Rotations are a special case of this freedom: they keep lengths and angles, so neighbourhoods too.",
              },
            },
          ],
        },
      },
      {
        derive: {
          title: { tr: "Procrustes: en iyi ortogonal dönüşüm", en: "Procrustes: the best orthogonal transformation" },
          steps: [
            {
              tex: R`\lVert B R - A \rVert_F^2 = \lVert A\rVert^2 + \lVert B\rVert^2 - 2\operatorname{tr}(R^{\mathsf T} B^{\mathsf T} A), \qquad R^{\mathsf T}R = I`,
              why: {
                tr: "‖BR‖ = ‖B‖: yalnızca iz terimi R'ye bağlı. Hatayı en küçük yapmak, iz terimini en büyük yapmaktır.",
                en: "‖BR‖ = ‖B‖: only the trace term depends on R. Making the error smallest means making the trace term largest.",
              },
            },
            {
              tex: R`B^{\mathsf T} A = U \Sigma V^{\mathsf T} \;\Rightarrow\; \operatorname{tr}(R^{\mathsf T} U \Sigma V^{\mathsf T}) = \operatorname{tr}(V^{\mathsf T} R^{\mathsf T} U\, \Sigma) \le \operatorname{tr}\Sigma`,
              why: { tr: "Vᵀ Rᵀ U ortogonaldir; köşegeni en çok 1 olabilir.", en: "Vᵀ Rᵀ U is orthogonal; its diagonal is at most 1." },
            },
            {
              tex: R`R = U V^{\mathsf T}`,
              why: {
                tr: "Vᵀ Rᵀ U = I olunca en büyük: tek bir SVD ile bulunur (Schönemann 1966). R ortogonaldir: bir dönme ya da (det R = −1 ise) yansımayla bir dönme. Bizim iki tohumda det R = −1; yansıma da açıları korur.",
                en: "The largest when Vᵀ Rᵀ U = I: found with a single SVD (Schönemann 1966). R is orthogonal: a rotation, or (if det R = −1) a rotation with a reflection. With our two seeds det R = −1; a reflection keeps angles too.",
              },
            },
          ],
        },
      },
      { widget: "rotate" },
      { links: [{ tab: "theory", section: "e-space" }, { tab: "train" }] },
    ],
  },
];

createLesson({ tab: "math", main: "#em-main", toc: "#em-toc", sections: MATH, widgets: WIDGETS, kicker: { tr: "Kısım", en: "Section" } });
