/**
 * Chapter 7, Math tab: seven sections rendered by lesson.js (createLesson), with derivations revealed one line at
 * a time and widgets that compute with the chapter's engine (engines/attention) and the trained models. The
 * formulas follow Attention_Corpus.py: scaled dot-product self-attention with heads, a residual connection, tied
 * output vectors with a bias, the mean cross-entropy of the blanks, sine position codes.
 */
import { fmtNum, h } from "../../shared/core.js";
import { L } from "../../shared/i18n.js";
import { createLesson } from "../../shared/lesson.js";
import type { Text } from "../../shared/chapters.ts";
import { Rand, shuffled } from "../../engines/rand.ts";
import {
  forward,
  initWeights,
  scores,
  sentenceGrad,
  SETTINGS,
  sinusoids,
  softmaxInPlace,
  zeroGrads,
  type Settings,
} from "../../engines/attention/model.ts";
import { encode, EXAMPLES, hide, lab, slider, XYPlot } from "./page.ts";

const R = String.raw;
const nf = (v: number, d = 2) => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
/** A number inside TeX: the Turkish decimal comma needs braces. */
const tx = (v: number, d = 2) => nf(v, d).replace(/,/g, "{,}").replace(/\./g, "{.}");
const big = (v: number) => fmtNum(v, 0).replace(/[.,]/g, "\\,") as string;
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
  /** The model's numbers: word vectors (V + 2) × d, four d × d matrices, V biases; heads split, they do not add. */
  params(state) {
    const s = (state.params ??= { V: 6775, d: 50, heads: 2 });
    const box = out();
    const draw = () => {
      const V = s.V as number;
      const d = s.d as number;
      const hds = s.heads as number;
      const total = (V + 2) * d + 4 * d * d + V;
      box.replaceChildren(
        eq(
          R`\underbrace{(V+2)\,d}_{E} + \underbrace{4d^2}_{W_Q,\,W_K,\,W_V,\,W_O} + \underbrace{V}_{b} = ${big((V + 2) * d)} + ${big(4 * d * d)} + ${big(V)} = ${big(total)}`,
        ),
        why(
          T({
            tr: `${hds} başlık: her biri ${Number.isInteger(d / hds) ? d / hds : nf(d / hds, 1)} sayıyla bakar. Başlık sayısı parametre sayısını değiştirmez: başlıklar d sayıyı paylaşır. Bu bölümün modeli V = 6.775, d = 50: 355.625 sayı, %95'i kelime vektörleri.`,
            en: `${hds} heads: each looks with ${Number.isInteger(d / hds) ? d / hds : nf(d / hds, 1)} numbers. The number of heads does not change the parameter count: the heads share the d numbers. This chapter's model has V = 6,775, d = 50: 355,625 numbers, 95% of them word vectors.`,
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
      max: 200,
      step: 10,
      value: s.d as number,
      format: (x) => String(x),
      onInput: (x) => {
        s.d = x;
        draw();
      },
    });
    const hd = slider(T({ tr: "Başlık", en: "Heads" }), {
      min: 1,
      max: 10,
      step: 1,
      value: s.heads as number,
      format: (x) => String(x),
      onInput: (x) => {
        s.heads = x;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, v, d, hd, box);
  },

  /** Softmax of three scores with a temperature: weights and the Jacobian. */
  softmax(state) {
    const s = (state.softmax ??= { a: 2, b: 1, c: 0, beta: 1 });
    const box = out();
    const draw = () => {
      const z = [s.a, s.b, s.c].map((v) => (v as number) * (s.beta as number));
      const m = Math.max(...z);
      const e = z.map((v) => Math.exp(v - m));
      const sum = e.reduce((x, y) => x + y, 0);
      const a = e.map((v) => v / sum);
      const J = a.map((ai, i) => a.map((aj, j) => ai * ((i === j ? 1 : 0) - aj)));
      box.replaceChildren(
        eq(R`a = \mathrm{softmax}(\beta s) = (${a.map((v) => tx(v, 3)).join(",\\ ")})`),
        eq(
          R`\frac{\partial a_i}{\partial s_j} = \beta\, a_i(\delta_{ij} - a_j) = \beta \begin{pmatrix} ${J.map((r) => r.map((v) => tx(v, 3)).join(" & ")).join(" \\\\ ")} \end{pmatrix}`,
        ),
        why(
          T({
            tr: "Satır toplamları 0: bütün skorlara aynı sayıyı eklemek ağırlıkları değiştirmez. β büyüdükçe bir ağırlık 1'e, öbürleri ve bütün türevler 0'a gider: softmax doyar, gradyan söner.",
            en: "The rows add up to 0: adding the same number to every score does not change the weights. As β grows, one weight goes to 1, the others and all derivatives to 0: the softmax saturates and the gradient dies out.",
          }),
        ),
      );
    };
    const mk = (key: string, label: string, min: number, max: number) =>
      slider(label, {
        min,
        max,
        step: 0.1,
        value: s[key] as number,
        format: (x) => nf(x, 1),
        onInput: (x) => {
          s[key] = x;
          draw();
        },
      });
    draw();
    return h("div", { class: "m-widget" }, mk("a", "s₁", -3, 3), mk("b", "s₂", -3, 3), mk("c", "s₃", -3, 3), mk("beta", "β", 0, 10), box);
  },

  /** The variance of q·k for random vectors, measured, against d. */
  variance(state) {
    const s = (state.variance ??= { d: 50 });
    const box = out();
    const draw = () => {
      const d = s.d as number;
      const rand = new Rand(3);
      const n = 2000;
      let sum = 0;
      let sq = 0;
      for (let t = 0; t < n; t++) {
        let x = 0;
        for (let j = 0; j < d; j++) x += rand.gauss() * rand.gauss();
        sum += x;
        sq += x * x;
      }
      const mean = sum / n;
      const variance = sq / n - mean * mean;
      box.replaceChildren(
        eq(
          R`d = ${d}: \quad \widehat{\mathrm{Var}}(q\cdot k) = ${tx(variance, 1)}, \qquad \widehat{\mathrm{Var}}\!\left(\frac{q\cdot k}{\sqrt d}\right) = ${tx(variance / d, 2)}`,
        ),
        why(
          T({
            tr: "2.000 rastgele çift (bileşenler bağımsız, ortalama 0, varyans 1). Ölçülen varyans d'ye yakın; √d'ye bölününce 1'e.",
            en: "2,000 random pairs (independent components, mean 0, variance 1). The measured variance is close to d; divided by √d, close to 1.",
          }),
        ),
      );
    };
    const d = slider(T({ tr: "Boyut d", en: "Dimension d" }), {
      min: 1,
      max: 512,
      step: 1,
      value: s.d as number,
      format: (x) => String(x),
      onInput: (x) => {
        s.d = x;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, d, box);
  },

  /** The engine's gradient against finite differences, on a small random model. */
  gradcheck(state) {
    const s = (state.gradcheck ??= { seed: 1 });
    const box = out();
    const draw = () => {
      const st: Settings = { ...SETTINGS, dim: 6, heads: 2, init: "random", maxLen: 8 };
      const V = 9;
      const w = initWeights(
        V,
        st,
        null,
        Int32Array.from({ length: V }, (_, i) => i + 1),
        new Rand(s.seed as number),
      );
      const x = [3, V + 1, 5, V, 2, 7];
      const holes = [1];
      const targets = [4];
      const loss = () => sentenceGrad(w, x, holes, targets, zeroGrads(w), work(w));
      const g = zeroGrads(w);
      sentenceGrad(w, x, holes, targets, g, work(w));
      const rows: [string, number, number][] = [];
      for (const [name, i] of [
        ["Wq", 7],
        ["Wk", 20],
        ["Wv", 3],
        ["Wo", 11],
        ["words", 30],
      ] as const) {
        const p = w[name];
        const keep = p[i];
        p[i] = keep + 1e-6;
        const up = loss();
        p[i] = keep - 1e-6;
        const down = loss();
        p[i] = keep;
        rows.push([name, g[name]![i], (up - down) / 2e-6]);
      }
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
                ...[
                  { tr: "Parametre", en: "Parameter" },
                  { tr: "Motorun gradyanı", en: "The engine's gradient" },
                  { tr: "Sayısal türev", en: "Numerical derivative" },
                ].map((t) => h("th", { scope: "col", text: T(t) })),
              ),
            ),
            h(
              "tbody",
              {},
              ...rows.map(([n, a, b]) =>
                h(
                  "tr",
                  {},
                  h("th", { scope: "row", text: n }),
                  h("td", { text: a.toExponential(6) }),
                  h("td", { text: b.toExponential(6) }),
                ),
              ),
            ),
          ),
        ),
        why(
          T({
            tr: "Küçük bir model (d = 6, iki başlık, 9 kelime), bir cümle, bir boşluk. Sayısal türev: parametre ±10⁻⁶ oynatılıp kaybın farkı. Sayfanın motoru bu formülleri kullanır; PyTorch'un autograd'ıyla da adım adım aynı sayıları verir.",
            en: "A small model (d = 6, two heads, 9 words), one sentence, one blank. The numerical derivative: the parameter moved by ±10⁻⁶ and the difference of the loss. The page's engine uses these formulas; it gives the same numbers as PyTorch's autograd, step for step, too.",
          }),
        ),
      );
    };
    const again = h("button", { type: "button", class: "btn", text: T({ tr: "Başka rastgele model", en: "Another random model" }) });
    again.addEventListener("click", () => {
      s.seed = (s.seed as number) + 1;
      draw();
    });
    draw();
    return h("div", { class: "m-widget" }, again, box);
  },

  /** Shuffling a sentence: the model without positions gives the same probabilities, to rounding. */
  perm(state) {
    const s = (state.perm ??= { k: 1 });
    const box = out();
    const host = h("div", { class: "m-widget" }, box);
    const draw = () =>
      lab().then((l) => {
        const e = EXAMPLES[0];
        const { ids } = encode(e.text, l.vocab, l.data.index);
        const V = l.vocab.length;
        const base = hide(ids, e.hide, V);
        const order = [...shuffled(ids.length, new Rand(s.k as number))];
        const x = Int32Array.from(order, (i) => base[i]);
        const at = order.indexOf(e.hide);
        const diff = (name: "nopos" | "attention") => {
          const w = l.models[name];
          const a = scores(w, forward(w, base).H, e.hide * w.d);
          const b = scores(w, forward(w, x).H, at * w.d);
          softmaxInPlace(a);
          softmaxInPlace(b);
          let m = 0;
          for (let u = 0; u < a.length; u++) m = Math.max(m, Math.abs(a[u] - b[u]));
          return m;
        };
        box.replaceChildren(
          eq(
            R`\pi = (${order.join(",")}): \qquad \max_u \big|p_u - p^{\pi}_u\big| = ${tx(diff("nopos") * 1e15, 1)}\cdot 10^{-15}\ \text{(${T({ tr: "konumsuz", en: "no positions" })})}, \quad ${tx(diff("attention"), 4)}\ \text{(${T({ tr: "konumlu", en: "positions" })})}`,
          ),
          why(
            T({
              tr: `"${e.text}", "${e.text.split(" ")[e.hide]}" gizli; kelimeler π sırasına konuyor. Konumsuz modelde fark yalnızca kayan noktalı sayıların yuvarlamasından (toplamların sırası değişiyor); konumlu modelde olasılıklar gerçekten değişiyor.`,
              en: `"${e.text}", "${e.text.split(" ")[e.hide]}" hidden; the words are put in the order π. In the model without positions the difference is only the rounding of floating-point numbers (the order of the sums changes); in the model with positions the probabilities really change.`,
            }),
          ),
        );
      }, fail(host));
    const again = h("button", { type: "button", class: "btn", text: T({ tr: "Başka bir karıştırma", en: "Another shuffle" }) });
    again.addEventListener("click", () => {
      s.k = (s.k as number) + 1;
      void draw();
    });
    host.prepend(again);
    void draw();
    return host;
  },

  /** P_p · P_q of the sine codes (d = 50) against the distance |p − q|. */
  sinDot() {
    const box = out();
    const d = 50;
    const P = sinusoids(32, d);
    const xs = Array.from({ length: 32 }, (_, k) => k);
    const dot = (p: number, q: number) => {
      let s = 0;
      for (let j = 0; j < d; j++) s += P[p * d + j] * P[q * d + j];
      return s;
    };
    const plot = new XYPlot({
      label: T({
        tr: "Sinüs kodlarının iç çarpımı, konumlar arasındaki uzaklığa göre",
        en: "The dot product of the sine codes, by the distance between the positions",
      }),
      height: 200,
      xName: T({ tr: "uzaklık k = |p − q|", en: "distance k = |p − q|" }),
      yName: "P_p · P_(p+k)",
    });
    plot.set([
      { x: xs, y: xs.map((k) => dot(0, k)), color: "--series-1", name: "p = 0" },
      { x: xs.slice(0, 22), y: xs.slice(0, 22).map((k) => dot(10, 10 + k)), color: "--series-2", dash: [5, 4], name: "p = 10" },
    ]);
    box.append(
      why(
        T({
          tr: `İki eğri üst üste: iç çarpım yalnızca uzaklığa bağlı, konumun kendisine değil (p = 0 ve p = 10'dan başlayınca aynı). Kendisiyle iç çarpım d/2 = 25; uzaklık arttıkça dalgalanarak düşüyor. Dikkat skorları bu sayede "k kelime ötedeki" ilişkisini her yerde aynı biçimde öğrenebilir.`,
          en: `The two curves lie on each other: the dot product depends only on the distance, not on the position itself (the same from p = 0 and from p = 10). With itself it is d/2 = 25; it falls, with ripples, as the distance grows. Thanks to this, attention scores can learn the relation "k words away" the same way everywhere.`,
        }),
      ),
    );
    return h("div", { class: "m-widget" }, plot.wrap, box);
  },

  /** What a layer costs: the projections against the pairs. */
  cost(state) {
    const s = (state.cost ??= { n: 32, d: 50 });
    const box = out();
    const draw = () => {
      const n = s.n as number;
      const d = s.d as number;
      const proj = 4 * n * d * d;
      const pairs = 2 * n * n * d;
      box.replaceChildren(
        eq(R`\underbrace{4\,n\,d^2}_{Q,\,K,\,V,\,O} + \underbrace{2\,n^2 d}_{QK^{\mathsf T},\ AV} = ${big(proj)} + ${big(pairs)}`),
        why(
          T({
            tr: `n = ${n} kelime, d = ${d}: çarpma sayısı. ${pairs > proj ? "Çiftler baskın: cümle d'nin iki katından uzun." : "İzdüşümler baskın: cümle kısa."} İkisi n = 2d = ${2 * d} kelimede eşitlenir. Bellekte başlık başına n² = ${fmtNum(n * n, 0)} ağırlık durur.`,
            en: `n = ${n} words, d = ${d}: the number of multiplications. ${pairs > proj ? "The pairs dominate: the sentence is longer than twice d." : "The projections dominate: the sentence is short."} The two are equal at n = 2d = ${2 * d} words. The memory holds n² = ${fmtNum(n * n, 0)} weights per head.`,
          }),
        ),
      );
    };
    const n = slider(T({ tr: "Kelime n", en: "Words n" }), {
      min: 4,
      max: 2048,
      step: 4,
      value: s.n as number,
      format: (x) => String(x),
      onInput: (x) => {
        s.n = x;
        draw();
      },
    });
    const d = slider(T({ tr: "Boyut d", en: "Dimension d" }), {
      min: 16,
      max: 1024,
      step: 16,
      value: s.d as number,
      format: (x) => String(x),
      onInput: (x) => {
        s.d = x;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, n, d, box);
  },
};

/** A work space for sentenceGrad (the engine keeps its own private). */
function work(w: ReturnType<typeof initWeights>) {
  const { d, heads, V } = w;
  const L_ = w.s.maxLen;
  const f = (n: number) => new Float64Array(n);
  return {
    X: f(L_ * d),
    K: f(L_ * d),
    Vv: f(L_ * d),
    gX: f(L_ * d),
    gK: f(L_ * d),
    gV: f(L_ * d),
    q: f(d),
    a: f(heads * L_),
    c: f(d),
    o: f(d),
    hv: f(d),
    z: f(V),
    gh: f(d),
    gc: f(d),
    gq: f(d),
    ga: f(L_),
  };
}

// =====================================================================
// Sections
// =====================================================================
const MATH = [
  {
    id: "am-notation",
    title: { tr: "Gösterim, boyutlar ve parametreler", en: "Notation, sizes and parameters" },
    blocks: [
      {
        p: {
          tr: R`Bir cümle \(n\) kelime; her kelimenin vektörü \(d\) sayı. Kelime vektörleri ile konum kodlarının toplamı satır satır bir matris: \(X \in \mathbb{R}^{n \times d}\), \(x_i = e_{w_i} + P_i\). Öğrenilen dört matris \(W_Q, W_K, W_V, W_O \in \mathbb{R}^{d \times d}\); \(n_h\) başlık her biri \(d_h = d/n_h\) sütunla bakar. Bu bölümde \(d = 50\), \(n_h = 2\), \(d_h = 25\), sözlük \(V = 6775\) kelime, \(n \le 32\).`,
          en: R`A sentence has \(n\) words; every word's vector has \(d\) numbers. The word vectors plus the position codes, row by row, form a matrix: \(X \in \mathbb{R}^{n \times d}\), \(x_i = e_{w_i} + P_i\). Four learned matrices \(W_Q, W_K, W_V, W_O \in \mathbb{R}^{d \times d}\); \(n_h\) heads look with \(d_h = d/n_h\) columns each. In this chapter \(d = 50\), \(n_h = 2\), \(d_h = 25\), a vocabulary of \(V = 6775\) words, \(n \le 32\).`,
        },
      },
      {
        derive: {
          title: { tr: "Katman, satır satır", en: "The layer, row by row" },
          steps: [
            {
              tex: R`q_i = x_i W_Q, \quad k_j = x_j W_K, \quad v_j = x_j W_V`,
              why: { tr: "Her kelimenin sorgusu, anahtarı ve değeri.", en: "Every word's query, key and value." },
            },
            {
              tex: R`s^{(m)}_{ij} = \frac{q^{(m)}_i \cdot k^{(m)}_j}{\sqrt{d_h}}, \qquad a^{(m)}_{ij} = \frac{e^{s^{(m)}_{ij}}}{\sum_{j'} e^{s^{(m)}_{ij'}}}`,
              why: {
                tr: "m. başlık q, k'nin kendi \\(d_h\\) sayısını kullanır; her satırın ağırlıkları toplamı 1.",
                en: "Head m uses its own \\(d_h\\) numbers of q and k; every row's weights add up to 1.",
              },
            },
            {
              tex: R`c_i = \Big[\sum_j a^{(0)}_{ij} v^{(0)}_j\ ;\ \sum_j a^{(1)}_{ij} v^{(1)}_j\Big] \in \mathbb{R}^{d}`,
              why: { tr: "Başlıkların topladıkları yan yana.", en: "What the heads gathered, side by side." },
            },
            {
              tex: R`h_i = x_i + c_i W_O`,
              why: { tr: "Artık bağlantı: kelime kendi vektörünü korur.", en: "The residual connection: the word keeps its own vector." },
            },
          ],
        },
      },
      { widget: "params" },
      { links: [{ tab: "theory", section: "a-self" }, { tab: "inside" }] },
    ],
  },
  {
    id: "am-softmax",
    title: { tr: "Softmax ve türevi", en: "Softmax and its derivative" },
    blocks: [
      { eq: R`a_i = \frac{e^{\beta s_i}}{\sum_j e^{\beta s_j}}, \qquad \sum_i a_i = 1, \quad a_i > 0` },
      {
        derive: {
          title: { tr: "Jacobian", en: "The Jacobian" },
          steps: [
            {
              tex: R`\frac{\partial a_i}{\partial s_i} = \beta\,\frac{e^{\beta s_i} Z - e^{\beta s_i} e^{\beta s_i}}{Z^2} = \beta\, a_i (1 - a_i)`,
              why: {
                tr: "Bölümün türevi; \\(Z = \\sum_j e^{\\beta s_j}\\).",
                en: "The derivative of a quotient; \\(Z = \\sum_j e^{\\beta s_j}\\).",
              },
            },
            {
              tex: R`\frac{\partial a_i}{\partial s_j} = -\beta\, a_i a_j \quad (j \ne i)`,
              why: { tr: "Pay \\(s_j\\)'ye bağlı değil; yalnızca Z.", en: "The numerator does not depend on \\(s_j\\); only Z does." },
            },
            {
              tex: R`\frac{\partial L}{\partial s_j} = \beta\, a_j\Big(\frac{\partial L}{\partial a_j} - \sum_i a_i \frac{\partial L}{\partial a_i}\Big)`,
              why: {
                tr: "Zincir kuralı: geri yayılım bu tek satırla softmax'tan geçer (motorda gS = a(ga − Σ a·ga)).",
                en: "The chain rule: backpropagation passes the softmax with this one line (in the engine gS = a(ga − Σ a·ga)).",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`İki uç: \(\beta \to \infty\)'da softmax en büyük skora 1, öbürlerine 0 verir (sert sözlük, argmax); \(\beta = 0\)'da hepsi \(1/n\) (düz ortalama). Bütün skorlara aynı sayıyı eklemek ağırlıkları değiştirmez: hesapta önce en büyük skor çıkarılır, böylece \(e^{s}\) taşmaz.`,
          en: R`Two limits: as \(\beta \to \infty\) softmax gives the largest score 1 and the others 0 (a hard dictionary, argmax); at \(\beta = 0\) all get \(1/n\) (the plain average). Adding the same number to every score does not change the weights: in practice the largest score is subtracted first, so that \(e^{s}\) does not overflow.`,
        },
      },
      { widget: "softmax" },
      {
        links: [
          { tab: "theory", section: "a-dict" },
          { tab: "theory", section: "a-pool" },
        ],
      },
    ],
  },
  {
    id: "am-scale",
    title: { tr: "√d'ye bölmenin gerekçesi", en: "Why divide by √d" },
    blocks: [
      {
        derive: {
          title: { tr: "İç çarpımın varyansı", en: "The variance of the dot product" },
          steps: [
            {
              tex: {
                tr: R`\mathbb{E}[q_j] = \mathbb{E}[k_j] = 0,\quad \mathrm{Var}(q_j) = \mathrm{Var}(k_j) = 1,\quad \text{bağımsız}`,
                en: R`\mathbb{E}[q_j] = \mathbb{E}[k_j] = 0,\quad \mathrm{Var}(q_j) = \mathrm{Var}(k_j) = 1,\quad \text{independent}`,
              },
              why: {
                tr: "Varsayım: bileşenler bağımsız, ortalama 0, varyans 1.",
                en: "The assumption: independent components, mean 0, variance 1.",
              },
            },
            {
              tex: R`\mathrm{Var}(q_j k_j) = \mathbb{E}[q_j^2]\,\mathbb{E}[k_j^2] - \big(\mathbb{E}[q_j]\,\mathbb{E}[k_j]\big)^2 = 1`,
              why: { tr: "Bağımsız iki değişkenin çarpımı.", en: "The product of two independent variables." },
            },
            {
              tex: R`\mathrm{Var}(q\cdot k) = \sum_{j=1}^{d} \mathrm{Var}(q_j k_j) = d, \qquad \mathrm{Var}\!\left(\frac{q\cdot k}{\sqrt d}\right) = 1`,
              why: {
                tr: "Bağımsız terimlerin varyansları toplanır; √d'ye bölmek d'yi götürür.",
                en: "The variances of independent terms add up; dividing by √d takes d away.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Bölünmezse skorların yayılması \(\sqrt d\) ile büyür; softmax'ın türevi \(a_i(\delta_{ij} - a_j)\) bir ağırlık 1'e yaklaşınca her yerde 0'a yaklaşır ve öğrenme durur. Bölmek, öğrenmenin başında softmax'ı doyma bölgesinin dışında tutar. Öğrenilen \(W_Q\), \(W_K\) skorları sonra istediği kadar keskinleştirebilir.`,
          en: R`Undivided, the spread of the scores grows with \(\sqrt d\); the softmax's derivative \(a_i(\delta_{ij} - a_j)\) gets close to 0 everywhere as one weight approaches 1, and learning stops. Dividing keeps the softmax out of its saturated region at the start of learning. The learned \(W_Q\), \(W_K\) can sharpen the scores as much as they need later.`,
        },
      },
      { widget: "variance" },
      { links: [{ tab: "theory", section: "a-scale" }] },
    ],
  },
  {
    id: "am-grad",
    title: { tr: "Boşluk doldurma kaybı ve dikkatin gradyanı", en: "The loss of filling blanks and the gradient of attention" },
    blocks: [
      {
        eq: {
          tr: R`L = \frac{1}{N}\sum_{\text{boşluklar}} -\log p_{i}(w_i), \qquad p_i(u) = \frac{e^{z_{iu}}}{\sum_{u'} e^{z_{iu'}}}, \qquad z_{iu} = h_i \cdot e_u + b_u`,
          en: R`L = \frac{1}{N}\sum_{\text{blanks}} -\log p_{i}(w_i), \qquad p_i(u) = \frac{e^{z_{iu}}}{\sum_{u'} e^{z_{iu'}}}, \qquad z_{iu} = h_i \cdot e_u + b_u`,
        },
      },
      {
        derive: {
          title: { tr: "Kayıptan sorguya ve anahtara", en: "From the loss to the query and the key" },
          steps: [
            {
              tex: R`\frac{\partial L}{\partial z_{iu}} = \frac{1}{N}\big(p_i(u) - [u = w_i]\big)`,
              why: {
                tr: "Softmax ile çapraz entropinin bilinen türevi (Bölüm 3).",
                en: "The well-known derivative of softmax with cross-entropy (chapter 3).",
              },
            },
            {
              tex: R`\frac{\partial L}{\partial h_i} = \sum_u \frac{\partial L}{\partial z_{iu}}\, e_u, \qquad \frac{\partial L}{\partial e_u} \mathrel{+}= \frac{\partial L}{\partial z_{iu}}\, h_i, \qquad \frac{\partial L}{\partial b_u} \mathrel{+}= \frac{\partial L}{\partial z_{iu}}`,
              why: {
                tr: "Bağlı ağırlıklar: \\(e_u\\) çıktıda da girdide de kullanılır, iki gradyanı toplanır. Çıktı tarafında her kelime gradyan alır.",
                en: "Tied weights: \\(e_u\\) is used at the output and at the input, its two gradients add up. On the output side every word gets a gradient.",
              },
            },
            {
              tex: R`h_i = x_i + c_i W_O \;\Rightarrow\; \frac{\partial L}{\partial x_i} \mathrel{+}= \frac{\partial L}{\partial h_i}, \quad \frac{\partial L}{\partial c_i} = \frac{\partial L}{\partial h_i} W_O^{\mathsf T}, \quad \frac{\partial L}{\partial W_O} \mathrel{+}= c_i^{\mathsf T} \frac{\partial L}{\partial h_i}`,
              why: {
                tr: "Artık bağlantı gradyanı doğrudan girdiye taşır.",
                en: "The residual connection carries the gradient straight to the input.",
              },
            },
            {
              tex: R`\frac{\partial L}{\partial a_{ij}} = \frac{\partial L}{\partial c_i} \cdot v_j, \qquad \frac{\partial L}{\partial v_j} \mathrel{+}= a_{ij} \frac{\partial L}{\partial c_i}`,
              why: { tr: "c, değerlerin ağırlıklı toplamı (başlık başına).", en: "c is the weighted sum of the values (per head)." },
            },
            {
              tex: R`\frac{\partial L}{\partial s_{ij}} = a_{ij}\Big(\frac{\partial L}{\partial a_{ij}} - \sum_{j'} a_{ij'} \frac{\partial L}{\partial a_{ij'}}\Big)`,
              why: { tr: "Softmax'ın Jacobian'ı (önceki kısım).", en: "The softmax's Jacobian (the previous section)." },
            },
            {
              tex: R`\frac{\partial L}{\partial q_i} = \sum_j \frac{\partial L}{\partial s_{ij}} \frac{k_j}{\sqrt{d_h}}, \qquad \frac{\partial L}{\partial k_j} \mathrel{+}= \frac{\partial L}{\partial s_{ij}} \frac{q_i}{\sqrt{d_h}}`,
              why: {
                tr: "Sorgu ve anahtar buradan öğrenir: boşluğu doldurmaya yarayan kelimeye bakmak kaybı düşürür. Sonra \\(W_Q, W_K, W_V\\) ve x, \\(W_O\\) gibi.",
                en: "This is where the query and the key learn: looking at the word that helps fill the blank lowers the loss. Then \\(W_Q, W_K, W_V\\) and x, like \\(W_O\\).",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Yalnızca boşlukların satırları kayba ulaşır: sorgu, ağırlık ve çıktı yalnızca o satırlar için gerekir; anahtar ve değer her kelime için. Motor eğitimde bu yüzden yalnızca boşlukların satırlarını hesaplar. Adam iki adımla çalışır: kelime vektörleri ve sapmalar 0,001, dikkat 0,003.`,
          en: R`Only the rows of the blanks reach the loss: the query, the weights and the output are needed for those rows only; the keys and values for every word. That is why the engine computes only the blanks' rows in training. Adam runs with two steps: word vectors and biases 0.001, the attention 0.003.`,
        },
      },
      { widget: "gradcheck" },
      { links: [{ tab: "theory", section: "a-train" }, { tab: "train" }] },
    ],
  },
  {
    id: "am-perm",
    title: { tr: "Konumsuz dikkat sırayı görmez", en: "Attention without positions does not see the order" },
    blocks: [
      {
        p: {
          tr: R`Bir permütasyon matrisi \(\Pi\) satırların sırasını değiştirir: \(\Pi^{\mathsf T}\Pi = I\). Karıştırılmış cümle \(\Pi X\).`,
          en: R`A permutation matrix \(\Pi\) changes the order of the rows: \(\Pi^{\mathsf T}\Pi = I\). The shuffled sentence is \(\Pi X\).`,
        },
      },
      {
        derive: {
          title: { tr: "İspat", en: "The proof" },
          steps: [
            {
              tex: R`(\Pi X)W_Q = \Pi Q, \qquad (\Pi X)W_K = \Pi K, \qquad (\Pi X)W_V = \Pi V`,
              why: { tr: "Matris çarpımı satır satır: sırayı taşır.", en: "Matrix products work row by row: they carry the order along." },
            },
            {
              tex: R`(\Pi Q)(\Pi K)^{\mathsf T} = \Pi\, QK^{\mathsf T}\, \Pi^{\mathsf T}`,
              why: {
                tr: "Skor matrisinin hem satırları hem sütunları aynı biçimde yer değiştirir.",
                en: "Both the rows and the columns of the score matrix move the same way.",
              },
            },
            {
              tex: R`\mathrm{softmax}\big(\Pi S \Pi^{\mathsf T}\big) = \Pi\, \mathrm{softmax}(S)\, \Pi^{\mathsf T}`,
              why: {
                tr: "Satır satır softmax, bir satırın içindeki sırayı umursamaz.",
                en: "A row-wise softmax does not care about the order inside a row.",
              },
            },
            {
              tex: R`\Pi A \Pi^{\mathsf T}\, \Pi V = \Pi\, (AV) \;\Rightarrow\; H(\Pi X) = \Pi\, H(X)`,
              why: {
                tr: "\\(\\Pi^{\\mathsf T}\\Pi = I\\). Çıktılar aynı, yalnızca yerleri değişmiş: [MASK]'ın tahmini cümlenin sırasından bağımsız.",
                en: "\\(\\Pi^{\\mathsf T}\\Pi = I\\). The outputs are the same, only in other places: the guess for [MASK] does not depend on the sentence's order.",
              },
            },
            {
              tex: R`\Pi X + P \ne \Pi (X + P)`,
              why: {
                tr: "Konum kodu eklenince eşitlik bozulur: P konumlara bağlıdır, kelimelerle birlikte yer değiştirmez.",
                en: "Once the position code is added, the equality breaks: P belongs to the positions and does not move with the words.",
              },
            },
          ],
        },
      },
      { widget: "perm" },
      {
        h: { tr: "Sinüs kodlarının kayma özelliği", en: "The shift property of the sine codes" },
      },
      {
        derive: {
          title: { tr: "Bir kayma bir dönmedir", en: "A shift is a rotation" },
          steps: [
            {
              tex: R`\omega_i = 10000^{-2i/d}, \qquad \big(P_{p,2i},\ P_{p,2i+1}\big) = \big(\sin \omega_i p,\ \cos \omega_i p\big)`,
              why: { tr: "Her sayı çifti bir frekans.", en: "Every pair of numbers is one frequency." },
            },
            {
              tex: R`\begin{pmatrix} \sin \omega_i (p+k) \\ \cos \omega_i (p+k) \end{pmatrix} = \begin{pmatrix} \cos \omega_i k & \sin \omega_i k \\ -\sin \omega_i k & \cos \omega_i k \end{pmatrix} \begin{pmatrix} \sin \omega_i p \\ \cos \omega_i p \end{pmatrix}`,
              why: {
                tr: "Toplam formülleri. Matris yalnızca k'ye bağlı: k kelime kaymak, her konumda aynı doğrusal dönüşümdür.",
                en: "The sum formulas. The matrix depends only on k: moving k words is the same linear map at every position.",
              },
            },
            {
              tex: R`P_p \cdot P_{p+k} = \sum_i \cos(\omega_i k)`,
              why: {
                tr: "İki konumun iç çarpımı yalnızca uzaklıklarına bağlı.",
                en: "The dot product of two positions depends only on their distance.",
              },
            },
          ],
        },
      },
      { widget: "sinDot" },
      { links: [{ tab: "theory", section: "a-order" }] },
    ],
  },
  {
    id: "am-cost",
    title: { tr: "Maliyet: n² çift", en: "The cost: n² pairs" },
    blocks: [
      {
        p: {
          tr: R`Bir katmanın çarpma sayısı iki kısımdan oluşur. İzdüşümler (\(Q, K, V\) ve \(W_O\)) kelime başına \(4d^2\): toplam \(4nd^2\), cümle uzunluğuyla doğrusal. Skorlar \(QK^{\mathsf T}\) ve ağırlıklı toplam \(AV\) her kelime çifti için \(d\): toplam \(2n^2 d\), uzunluğun karesiyle. Bellekte başlık başına \(n^2\) ağırlık durur.`,
          en: R`The multiplications of a layer come in two parts. The projections (\(Q, K, V\) and \(W_O\)) cost \(4d^2\) per word: \(4nd^2\) in all, linear in the sentence length. The scores \(QK^{\mathsf T}\) and the weighted sum \(AV\) cost \(d\) per pair of words: \(2n^2 d\) in all, with the square of the length. The memory holds \(n^2\) weights per head.`,
        },
      },
      {
        eq: {
          tr: R`\text{çarpma} \approx 4\,n\,d^2 + 2\,n^2\,d, \qquad 2\,n^2 d > 4\,n\,d^2 \iff n > 2d`,
          en: R`\text{multiplications} \approx 4\,n\,d^2 + 2\,n^2\,d, \qquad 2\,n^2 d > 4\,n\,d^2 \iff n > 2d`,
        },
      },
      {
        p: {
          tr: R`Tekrarlayan ağ (Bölüm 5) kelime başına \(d^2\) ile çalışır ve toplamı \(n\) ile büyür; ama adımlar sırayla yapılmak zorundadır. Dikkatin bütün çiftleri aynı anda hesaplanır: GPU'da hızlıdır, uzun metinde ise kare büyüme sınır olur. Bizim cümlelerimiz kısa (\(n \le 32 < 2d = 100\)): izdüşümler baskın.`,
          en: R`A recurrent network (chapter 5) works with \(d^2\) per word and its total grows with \(n\); but the steps must be done in order. All pairs of attention are computed at once: fast on a GPU, while on long texts the square growth becomes the limit. Our sentences are short (\(n \le 32 < 2d = 100\)): the projections dominate.`,
        },
      },
      { widget: "cost" },
      { links: [{ tab: "theory", section: "a-heads" }] },
    ],
  },
];

createLesson({ tab: "math", main: "#am-main", toc: "#am-toc", sections: MATH, widgets: WIDGETS, kicker: { tr: "Kısım", en: "Section" } });
