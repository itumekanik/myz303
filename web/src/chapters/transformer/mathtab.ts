/**
 * Chapter 8, Math tab: eight sections rendered by lesson.js (createLesson), with derivations revealed one line at a
 * time and widgets that compute with the chapter's engine (engines/transformer). The formulas follow
 * Transformer_Corpus.py: pre-norm blocks of causal self-attention and a GELU feed-forward network, tied output,
 * the mean cross-entropy of the next token, AdamW with warm-up and a cosine, and ViT_MNIST.py's patches.
 */
import { fmtNum, h } from "../../shared/core.js";
import { L } from "../../shared/i18n.js";
import { createLesson } from "../../shared/lesson.js";
import type { Text } from "../../shared/chapters.ts";
import { gelu, lrAt } from "../../engines/transformer/gpt.ts";
import { slider, XYPlot } from "./lab.ts";
import { gptParameters } from "./theory-demos.ts";

const R = String.raw;
const nf = (v: number, d = 2) => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
/** A number inside TeX: the Turkish decimal comma needs braces. */
const tx = (v: number, d = 2) => nf(v, d).replace(/,/g, "{,}").replace(/\./g, "{.}");
const big = (v: number) => fmtNum(v, 0).replace(/[.,]/g, "\\,") as string;
const T = (t: Text) => L(t) as string;
const eq = (tex: string) => h("div", { class: "m-eq", text: `\\(\\displaystyle ${tex}\\)` });
const why = (text: string) => h("p", { class: "m-why", text });
const out = () => h("div", { class: "m-widget-out" });

type State = Record<string, Record<string, number | string>>;

/** The exact GELU, x·Φ(x), with an erf good to about 1e-7 (Abramowitz and Stegun 7.1.26) for the picture. */
function erf(x: number): number {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

// =====================================================================
// Widgets
// =====================================================================
const WIDGETS: Record<string, (state: State) => HTMLElement> = {
  /** Parameters and the cost of a training token. */
  params(state) {
    const s = (state.params ??= { layers: 4, d: 128, V: 2171 });
    const box = out();
    const draw = () => {
      const Ls = s.layers as number;
      const d = s.d as number;
      const V = s.V as number;
      const N = gptParameters(Ls, d, V);
      box.replaceChildren(
        eq(
          R`\underbrace{V d}_{E} + L\,\big(\underbrace{12 d^2}_{\text{${T({ tr: "matrisler", en: "matrices" })}}} + \underbrace{13 d}_{\text{${T({ tr: "biaslar, LN", en: "biases, LN" })}}}\big) + \underbrace{2d}_{\text{${T({ tr: "son LN", en: "last LN" })}}} = ${big(V * d)} + ${big(Ls * (12 * d * d + 13 * d))} + ${big(2 * d)} = ${big(N)}`,
        ),
        why(
          T({
            tr: `Eğitimde bir token yaklaşık 6N = ${fmtNum(6 * N, 0)} işlem (ileri geçiş 2N, geri geçiş 4N). Bu bölümün modeli 4.000 adımda 16,4 milyon token gördü: yaklaşık ${nf((6 * 1_071_232 * 16_384_000) / 1e14, 2)} · 10¹⁴ işlem. GPT-3 (175 milyar parametre, 300 milyar token) yaklaşık 3 · 10²³.`,
            en: `In training a token costs about 6N = ${fmtNum(6 * N, 0)} operations (forward 2N, backward 4N). This chapter's model saw 16.4 million tokens in 4,000 steps: about ${nf((6 * 1_071_232 * 16_384_000) / 1e14, 2)} · 10¹⁴ operations. GPT-3 (175 billion parameters, 300 billion tokens) about 3 · 10²³.`,
          }),
        ),
      );
    };
    const mk = (label: string, key: string, min: number, max: number, step: number) =>
      slider(label, {
        min,
        max,
        step,
        value: s[key] as number,
        format: (x) => fmtNum(x, 0) as string,
        onInput: (x) => {
          s[key] = x;
          draw();
        },
      });
    draw();
    return h(
      "div",
      { class: "m-widget" },
      mk(T({ tr: "Blok L", en: "Blocks L" }), "layers", 1, 48, 1),
      mk(T({ tr: "Genişlik d", en: "Width d" }), "d", 16, 2048, 16),
      mk(T({ tr: "Sözlük V", en: "Vocabulary V" }), "V", 100, 60000, 100),
      box,
    );
  },

  /** Layer normalisation of a small vector: shift and scale do not matter. */
  layernorm(state) {
    const s = (state.ln ??= { scale: 1, shift: 0 });
    const base = [0.8, -1.2, 2.5, 0.1, -0.4, 1.6];
    const box = out();
    const draw = () => {
      const x = base.map((v) => v * (s.scale as number) + (s.shift as number));
      const m = x.reduce((a, b) => a + b, 0) / x.length;
      const v = x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length;
      const y = x.map((xi) => (xi - m) / Math.sqrt(v + 1e-5));
      box.replaceChildren(
        eq(R`x = (${x.map((a) => tx(a, 2)).join(";\\ ")})`),
        eq(
          R`\mu = ${tx(m, 3)}, \quad \sigma = ${tx(Math.sqrt(v), 3)}, \quad \frac{x - \mu}{\sigma} = (${y.map((a) => tx(a, 2)).join(";\\ ")})`,
        ),
        why(
          T({
            tr: "Girdiyi bir sayıyla çarpmak ya da her sayısına aynı sayıyı eklemek sonucu değiştirmez: normalizasyon vektörün yalnızca biçimini tutar, ölçeğini ve konumunu siler (ε'un küçük etkisi dışında).",
            en: "Multiplying the input by a number or adding the same number to all of it does not change the result: normalisation keeps only the vector's shape and wipes out its scale and place (apart from ε's small effect).",
          }),
        ),
      );
    };
    draw();
    return h(
      "div",
      { class: "m-widget" },
      slider(T({ tr: "Ölçek", en: "Scale" }), {
        min: 0.1,
        max: 10,
        step: 0.1,
        value: s.scale as number,
        format: (v) => nf(v, 1),
        onInput: (v) => ((s.scale = v), draw()),
      }),
      slider(T({ tr: "Kayma", en: "Shift" }), {
        min: -5,
        max: 5,
        step: 0.5,
        value: s.shift as number,
        format: (v) => nf(v, 1),
        onInput: (v) => ((s.shift = v), draw()),
      }),
      box,
    );
  },

  /** How a gradient survives L layers: with and without the residual connection. */
  residual(state) {
    const s = (state.res ??= { gain: 0.5, layers: 4 });
    const box = out();
    const draw = () => {
      const g = s.gain as number;
      const n = s.layers as number;
      box.replaceChildren(
        eq(
          R`\text{${T({ tr: "artık bağlantısız", en: "no residual" })}: } ${tx(g, 2)}^{${n}} = ${tx(g ** n, 4)} \qquad \text{${T({ tr: "artık bağlantılı", en: "residual" })}: } (1 + ${tx(g, 2)})^{${n}} = ${tx((1 + g) ** n, 2)}`,
        ),
        why(
          T({
            tr: "Bir katmanın türevini tek bir sayıyla düşünün. Artık bağlantı olmadan katmanların türevleri çarpılır ve 1'den küçükse hızla söner. Artık bağlantıyla her katman 1 + türev katkısı yapar: sinyal, katman bir şey öğrenmeden önce de geçer. Gerçekte bunlar matrislerdir ve çarpım yön de değiştirir, ama fikir aynı.",
            en: "Think of a layer's derivative as one number. Without residual connections the layers' derivatives multiply and die out fast if they are below 1. With the residual connection every layer contributes 1 + its derivative: the signal passes even before the layer has learned anything. In reality these are matrices and the product turns directions too, but the idea is the same.",
          }),
        ),
      );
    };
    draw();
    return h(
      "div",
      { class: "m-widget" },
      slider(T({ tr: "Bir katmanın türevi", en: "A layer's derivative" }), {
        min: 0.05,
        max: 1.5,
        step: 0.05,
        value: s.gain as number,
        format: (v) => nf(v, 2),
        onInput: (v) => ((s.gain = v), draw()),
      }),
      slider(T({ tr: "Katman sayısı", en: "Number of layers" }), {
        min: 1,
        max: 48,
        step: 1,
        value: s.layers as number,
        format: (v) => String(v),
        onInput: (v) => ((s.layers = v), draw()),
      }),
      box,
    );
  },

  /** GELU, its tanh approximation and ReLU. */
  gelu() {
    const plot = new XYPlot({
      label: T({ tr: "GELU, tanh yaklaşımı ve ReLU", en: "GELU, its tanh approximation and ReLU" }),
      height: 200,
      x: [-4, 3],
      y: [-0.5, 3],
      xName: "x",
    });
    const xs = Array.from({ length: 141 }, (_, k) => -4 + k * 0.05);
    plot.set([
      { x: xs, y: xs.map((x) => Math.max(0, x)), color: "--series-2", dash: [5, 4], name: "ReLU" },
      { x: xs, y: xs.map((x) => 0.5 * x * (1 + erf(x / Math.SQRT2))), color: "--series-3", width: 3, name: "GELU" },
      { x: xs, y: xs.map(gelu), color: "--series-1", width: 1.5, name: T({ tr: "tanh yaklaşımı", en: "tanh approximation" }) },
    ]);
    let worst = 0;
    for (const x of xs) worst = Math.max(worst, Math.abs(gelu(x) - 0.5 * x * (1 + erf(x / Math.SQRT2))));
    return h(
      "div",
      { class: "m-widget" },
      plot.wrap,
      why(
        T({
          tr: `İki GELU çizgisi üst üste: tanh yaklaşımı bu aralıkta tam GELU'dan en çok ${nf(worst, 4)} sapıyor. GELU küçük negatif değerleri tamamen silmez (en düşük noktası x ≈ −0,75'te yaklaşık −0,17), sıfırda yumuşaktır.`,
          en: `The two GELU curves lie on each other: in this range the tanh approximation differs from the exact GELU by at most ${nf(worst, 4)}. GELU does not wipe out small negative values completely (its lowest point is about −0.17 near x ≈ −0.75) and is smooth at zero.`,
        }),
      ),
    );
  },

  /** Loss, perplexity and bits per character. */
  ppl(state) {
    const s = (state.ppl ??= { loss: 3.77, tpc: 0.317 });
    const box = out();
    const draw = () => {
      const Lv = s.loss as number;
      const tpc = s.tpc as number;
      box.replaceChildren(
        eq(
          R`\text{PPL} = e^{${tx(Lv, 2)}} = ${tx(Math.exp(Lv), 1)}, \qquad \text{bit/token} = \frac{${tx(Lv, 2)}}{\ln 2} = ${tx(Lv / Math.LN2, 2)}, \qquad \text{${T({ tr: "bit/karakter", en: "bits/character" })}} = ${tx(Lv / Math.LN2, 2)} \cdot ${tx(tpc, 3)} = ${tx((Lv / Math.LN2) * tpc, 3)}`,
        ),
        why(
          T({
            tr: "Bölümün modeli: kayıp 3,77 nat, karakter başına 0,317 hedef (test belgelerinde 129.381 puanlanan token ve 407.887 karakter). Karakter başına bir hedef puanlansaydı aynı bit/karakteri tutturmak için kaybın 1,19 nat olması gerekirdi.",
            en: "The chapter's model: loss 3.77 nats, 0.317 targets per character (129,381 scored tokens and 407,887 characters in the test documents). At one target per character, the loss would have to be 1.19 nats to match the same bits per character.",
          }),
        ),
      );
    };
    draw();
    return h(
      "div",
      { class: "m-widget" },
      slider(T({ tr: "Kayıp (nat/token)", en: "Loss (nats per token)" }), {
        min: 0.5,
        max: 8,
        step: 0.01,
        value: s.loss as number,
        format: (v) => nf(v, 2),
        onInput: (v) => ((s.loss = v), draw()),
      }),
      slider(T({ tr: "Karakter başına token", en: "Tokens per character" }), {
        min: 0.1,
        max: 1,
        step: 0.001,
        value: s.tpc as number,
        format: (v) => nf(v, 3),
        onInput: (v) => ((s.tpc = v), draw()),
      }),
      box,
    );
  },

  /** Temperature on a few scores: probabilities, entropy, top-p. */
  temperature(state) {
    const s = (state.temp ??= { T: 1, p: 1 });
    const z = [3.1, 2.6, 1.9, 1.2, 0.4, -0.5];
    const box = out();
    const draw = () => {
      const t = s.T as number;
      const e = z.map((v) => Math.exp((v - z[0]) / t));
      const sum = e.reduce((a, b) => a + b, 0);
      const p = e.map((v) => v / sum);
      let H = 0;
      for (const q of p) if (q > 0) H -= q * Math.log2(q);
      let c = 0;
      let k = 0;
      while (k < p.length && c < (s.p as number)) c += p[k++];
      box.replaceChildren(
        eq(R`p = (${p.map((q) => tx(q, 3)).join(";\\ ")}), \qquad H = -\sum_i p_i \log_2 p_i = ${tx(H, 2)}\ \text{bit}`),
        why(
          T({
            tr: `Altı token'ın skorları ${z.map((v) => nf(v, 1)).join("; ")}. Sıcaklık ${nf(t, 2)}: en olası token'ın olasılığı %${nf(p[0] * 100, 1)}. top-p = ${nf(s.p as number, 2)} ile ilk ${k} token aday kalıyor; olasılıkları toplamları 1 olacak biçimde yeniden ölçeklenir. Sıcaklık 0'a gidince H → 0 (açgözlü seçim), sonsuza gidince H → log₂ 6 ≈ 2,58 bit (hepsi eşit).`,
            en: `Six tokens' scores are ${z.map((v) => nf(v, 1)).join("; ")}. Temperature ${nf(t, 2)}: the most likely token has ${nf(p[0] * 100, 1)}%. With top-p = ${nf(s.p as number, 2)} the first ${k} tokens stay candidates; their probabilities are rescaled to add up to 1. As the temperature goes to 0, H → 0 (greedy decoding); as it goes to infinity, H → log₂ 6 ≈ 2.58 bits (all equal).`,
          }),
        ),
      );
    };
    draw();
    return h(
      "div",
      { class: "m-widget" },
      slider(T({ tr: "Sıcaklık T", en: "Temperature T" }), {
        min: 0.05,
        max: 5,
        step: 0.05,
        value: s.T as number,
        format: (v) => nf(v, 2),
        onInput: (v) => ((s.T = v), draw()),
      }),
      slider("top-p", {
        min: 0.05,
        max: 1,
        step: 0.05,
        value: s.p as number,
        format: (v) => nf(v, 2),
        onInput: (v) => ((s.p = v), draw()),
      }),
      box,
    );
  },

  /** The step size of AdamW over the training. */
  schedule(state) {
    const s = (state.sched ??= { warmup: 100, steps: 4000 });
    const plot = new XYPlot({
      label: T({ tr: "Öğrenme oranı, adım adım", en: "The step size, step by step" }),
      height: 180,
      xName: T({ tr: "adım", en: "step" }),
      yName: T({ tr: "öğrenme oranı", en: "step size" }),
      y: [0, 0.0032],
    });
    const draw = () => {
      const steps = s.steps as number;
      const xs = Array.from({ length: 201 }, (_, k) => Math.round((k * steps) / 200));
      plot.set(
        [
          {
            x: xs,
            y: xs.map((t) => lrAt(Math.min(t, steps - 1), 3e-3, s.warmup as number, steps)),
            color: "--series-1",
            width: 2,
            name: "lr",
          },
        ],
        { x: [0, steps] },
      );
    };
    draw();
    return h(
      "div",
      { class: "m-widget" },
      slider(T({ tr: "Isınma adımı", en: "Warm-up steps" }), {
        min: 0,
        max: 1000,
        step: 50,
        value: s.warmup as number,
        format: (v) => String(v),
        onInput: (v) => ((s.warmup = v), draw()),
      }),
      slider(T({ tr: "Toplam adım", en: "All steps" }), {
        min: 500,
        max: 8000,
        step: 500,
        value: s.steps as number,
        format: (v) => String(v),
        onInput: (v) => ((s.steps = v), draw()),
      }),
      plot.wrap,
    );
  },

  /** Patch size: tokens, the embedding's parameters, attention pairs. */
  patches(state) {
    const s = (state.patch ??= { P: 4 });
    const box = out();
    const draw = () => {
      const P = s.P as number;
      const n = (28 / P) ** 2;
      box.replaceChildren(
        eq(
          R`n = \left(\frac{28}{${P}}\right)^2 = ${n}, \qquad \underbrace{${P}^2 \cdot 64 + 64}_{\text{${T({ tr: "yama gömmesi", en: "patch embedding" })}}} = ${big(P * P * 64 + 64)}, \qquad (n + 1)^2 = ${big((n + 1) ** 2)}\ \text{${T({ tr: "dikkat çifti", en: "attention pairs" })}}`,
        ),
        why(
          T({
            tr: "Küçük yama: çok token, ince dikkat haritası, ama dikkatin maliyeti token sayısının karesiyle büyür. 224 × 224'lük bir fotoğrafta 16 × 16'lık yamalar 196 token verir (ViT-Base).",
            en: "Small patches: many tokens and a fine attention map, but the cost of attention grows with the square of the number of tokens. On a 224 × 224 photo, patches of 16 × 16 give 196 tokens (ViT-Base).",
          }),
        ),
      );
    };
    draw();
    const seg = h("div", { class: "seg", role: "group", "aria-label": T({ tr: "Yama boyu", en: "Patch size" }) });
    for (const P of [2, 4, 7, 14]) {
      const b = h("button", { type: "button", "aria-pressed": String(P === s.P), text: `${P} × ${P}` });
      b.addEventListener("click", () => {
        s.P = P;
        for (const o of seg.children) o.setAttribute("aria-pressed", String(o === b));
        draw();
      });
      seg.append(b);
    }
    return h("div", { class: "m-widget" }, seg, box);
  },
};

// =====================================================================
// Sections
// =====================================================================
const MATH = [
  {
    id: "gm-notation",
    title: { tr: "Gösterim, boyutlar ve maliyet", en: "Notation, sizes and cost" },
    blocks: [
      {
        p: {
          tr: R`Bir pencere \(T\) token; her token'ın akıştaki vektörü \(d\) sayı. \(L\) blok, her blokta \(n_h\) kafa, her kafa \(d_h = d / n_h\) sayıyla bakar; ileri beslemeli ağ \(4d\) nöron. Bu bölümde \(T \le 128\), \(d = 128\), \(L = 4\), \(n_h = 4\), \(d_h = 32\), sözlük \(V = 2171\). Girdi: \(x^{(0)}_t = \sqrt{d}\,e_{w_t} + P_t\) (token vektörü ve sinüs konum kodu).`,
          en: R`A window has \(T\) tokens; every token's vector in the stream has \(d\) numbers. \(L\) blocks, \(n_h\) heads per block, each looking with \(d_h = d / n_h\) numbers; the feed-forward network has \(4d\) neurons. In this chapter \(T \le 128\), \(d = 128\), \(L = 4\), \(n_h = 4\), \(d_h = 32\), a vocabulary of \(V = 2171\). The input: \(x^{(0)}_t = \sqrt{d}\,e_{w_t} + P_t\) (token vector and sine position code).`,
        },
      },
      {
        derive: {
          title: { tr: "Bir blok (normalizasyon önce)", en: "A block (normalisation first)" },
          steps: [
            {
              tex: R`u = \mathrm{LN}_1\big(x^{(\ell)}\big), \qquad Q = uW_Q,\ K = uW_K,\ V = uW_V`,
              why: {
                tr: "Normalize edilmiş akıştan sorgu, anahtar, değer (bir matris, üç parça).",
                en: "Query, key and value from the normalised stream (one matrix, three parts).",
              },
            },
            {
              tex: R`A^{(m)} = \mathrm{softmax}\!\left(\frac{Q^{(m)}K^{(m)\mathsf T}}{\sqrt{d_h}} + M\right), \qquad y = \big[A^{(1)}V^{(1)};\ \dots;\ A^{(n_h)}V^{(n_h)}\big]W_O`,
              why: {
                tr: "Maskeli dikkat, kafalar yan yana, W_O karıştırır.",
                en: "Masked attention, the heads side by side, W_O mixes them.",
              },
            },
            {
              tex: R`x' = x^{(\ell)} + y, \qquad x^{(\ell+1)} = x' + W_2\,\mathrm{GELU}\big(W_1\,\mathrm{LN}_2(x') + b_1\big) + b_2`,
              why: {
                tr: "İki artık bağlantı: dikkat ve ileri beslemeli ağ akışa ekler.",
                en: "Two residual connections: attention and the feed-forward network add to the stream.",
              },
            },
            {
              tex: R`p(w_{t+1} = v) = \mathrm{softmax}_v\!\big(\mathrm{LN}(x^{(L)}_t) \cdot e_v\big)`,
              why: {
                tr: "Son normalizasyon, sonra token vektörleriyle çarpım (girişle aynı vektörler).",
                en: "The last normalisation, then the product with the token vectors (the same vectors as at the input).",
              },
            },
          ],
        },
      },
      { widget: "params" },
      {
        callout: "info",
        title: { tr: "Bugünkü modellerde ne farklı?", en: "What is different in today's models?" },
        text: {
          tr: "Blok aynı kaldı, ayrıntılar değişti. Konumlar çoğunlukla dönen konum kodlamasıyla (RoPE) verilir: q ve k konuma göre döndürülür, böylece iki token'ın skorunda konumun payı yalnızca aralarındaki uzaklığa bağlı olur. Katman normalizasyonu yerine ortalama çıkarmayan RMSNorm, GELU yerine kapılı SwiGLU yaygındır. Uzmanların karışımında (MoE) ileri beslemeli ağ birçok ağdır ve her token yalnızca birkaçına gider: parametre çoğalır, token başına hesap çoğalmaz. Uzun bağlam için dikkatin ve önbelleğin maliyeti ayrıca küçültülür; örneğin birkaç kafa aynı anahtarları ve değerleri paylaşır.",
          en: "The block stayed the same; the details changed. Positions are mostly given by rotary embeddings (RoPE): q and k are rotated by position, so the part of a score that depends on position depends only on how far apart the two tokens are. Instead of layer normalisation RMSNorm (which does not subtract the mean), instead of GELU the gated SwiGLU are common. In a mixture of experts (MoE) the feed-forward network is many networks and every token goes to only a few of them: the parameters grow, the computation per token does not. For long contexts the cost of attention and of the cache is cut further; for example, several heads share the same keys and values.",
        },
      },
      {
        links: [{ tab: "theory", section: "gt-block" }, { tab: "inside" }, { chapter: "gpt", tab: "math", section: "gm2-scaling" }],
      },
    ],
  },
  {
    id: "gm-ln",
    title: { tr: "Katman normalizasyonu ve türevi", en: "Layer normalisation and its derivative" },
    blocks: [
      {
        eq: R`\mu = \frac1d\sum_i x_i, \quad \sigma^2 = \frac1d\sum_i (x_i-\mu)^2, \quad \hat x_i = \frac{x_i-\mu}{\sqrt{\sigma^2+\varepsilon}}, \quad y_i = \gamma_i \hat x_i + \beta_i`,
      },
      {
        derive: {
          title: { tr: "Geri geçiş", en: "The backward pass" },
          steps: [
            {
              tex: R`\frac{\partial L}{\partial \gamma_i} = \sum_t \frac{\partial L}{\partial y_{ti}}\,\hat x_{ti}, \qquad \frac{\partial L}{\partial \beta_i} = \sum_t \frac{\partial L}{\partial y_{ti}}`,
              why: { tr: "Kazanç ve kayma her token'dan katkı alır.", en: "Gain and shift get a contribution from every token." },
            },
            {
              tex: R`g_i = \gamma_i \frac{\partial L}{\partial y_i}, \qquad \frac{\partial \hat x_j}{\partial x_i} = \frac{1}{\sqrt{\sigma^2+\varepsilon}}\Big(\delta_{ij} - \frac1d - \frac{\hat x_i \hat x_j}{d}\Big)`,
              why: {
                tr: "x_i hem kendi terimini hem ortalamayı hem varyansı değiştirir.",
                en: "x_i changes its own term, the mean and the variance.",
              },
            },
            {
              tex: R`\frac{\partial L}{\partial x_i} = \frac{1}{\sqrt{\sigma^2+\varepsilon}}\Big(g_i - \overline{g} - \hat x_i\,\overline{g\hat x}\Big)`,
              why: {
                tr: "Çubuk: d sayının ortalaması. Motor tam olarak bunu hesaplar.",
                en: "The bar: the mean over the d numbers. The engine computes exactly this.",
              },
            },
          ],
        },
      },
      { widget: "layernorm" },
      { links: [{ tab: "theory", section: "gt-block" }] },
    ],
  },
  {
    id: "gm-resid",
    title: { tr: "Artık bağlantı ve gradyan", en: "The residual connection and the gradient" },
    blocks: [
      {
        derive: {
          title: { tr: "Bloklar boyunca türev", en: "The derivative through the blocks" },
          steps: [
            {
              tex: R`x^{(\ell+1)} = x^{(\ell)} + f_\ell\big(x^{(\ell)}\big) \;\Rightarrow\; \frac{\partial x^{(\ell+1)}}{\partial x^{(\ell)}} = I + J_\ell`,
              why: { tr: "J: alt katmanın Jacobian'ı.", en: "J: the sub-layer's Jacobian." },
            },
            {
              tex: R`\frac{\partial x^{(L)}}{\partial x^{(0)}} = \prod_{\ell} (I + J_\ell) = I + \sum_\ell J_\ell + \dots`,
              why: {
                tr: "Birim matris yolu: gradyan her katmandan doğrudan geçer.",
                en: "The identity path: the gradient passes every layer directly.",
              },
            },
            {
              tex: R`\text{${T({ tr: "artık bağlantısız", en: "without residual" })}:}\quad \frac{\partial x^{(L)}}{\partial x^{(0)}} = \prod_\ell J_\ell`,
              why: {
                tr: "Çarpımlar söner ya da patlar; bölümde dört blok artık bağlantısız öğrenemedi.",
                en: "The products die out or blow up; in the chapter four blocks without residual connections did not learn.",
              },
            },
          ],
        },
      },
      { widget: "residual" },
      { links: [{ tab: "theory", section: "gt-block" }] },
    ],
  },
  {
    id: "gm-gelu",
    title: { tr: "GELU", en: "GELU" },
    blocks: [
      {
        eq: {
          tr: R`\mathrm{GELU}(x) = x\,\Phi(x) \approx \tfrac12 x\Big(1 + \tanh\!\Big(\sqrt{2/\pi}\,\big(x + 0{,}044715\,x^3\big)\Big)\Big)`,
          en: R`\mathrm{GELU}(x) = x\,\Phi(x) \approx \tfrac12 x\Big(1 + \tanh\!\Big(\sqrt{2/\pi}\,\big(x + 0.044715\,x^3\big)\Big)\Big)`,
        },
      },
      {
        p: {
          tr: R`\(\Phi\) standart normal dağılımın birikimli fonksiyonu: GELU girdiyi, "pozitif olma olasılığıyla" çarpar. GPT-2 tanh yaklaşımını kullanır; bu bölüm de (Python'da <code>F.gelu(x, approximate="tanh")</code>), çünkü JavaScript'te hata fonksiyonu yok ve sayfa Python'la aynı sayıları üretmeli. Türevi: \(\tfrac12(1+t) + \tfrac12 x (1-t^2)\sqrt{2/\pi}\,(1 + 3\cdot 0{,}044715\,x^2)\), \(t = \tanh(\dots)\).`,
          en: R`\(\Phi\) is the standard normal's cumulative function: GELU multiplies its input by "the probability of being positive". GPT-2 uses the tanh approximation, and so does this chapter (in Python <code>F.gelu(x, approximate="tanh")</code>), because JavaScript has no error function and the page must give Python's numbers. Its derivative: \(\tfrac12(1+t) + \tfrac12 x (1-t^2)\sqrt{2/\pi}\,(1 + 3\cdot 0.044715\,x^2)\), \(t = \tanh(\dots)\).`,
        },
      },
      { widget: "gelu" },
    ],
  },
  {
    id: "gm-loss",
    title: { tr: "Kayıp, şaşkınlık ve bit", en: "Loss, perplexity and bits" },
    blocks: [
      { eq: R`\mathcal{L} = -\frac{1}{BT}\sum_{b=1}^{B}\sum_{t=1}^{T} \log p_\theta\big(w_{b,t+1} \mid w_{b,1}, \dots, w_{b,t}\big)` },
      {
        p: {
          tr: R`Maske sayesinde bir penceredeki \(T\) tahmin tek bir ileri geçişte hesaplanır. Çapraz entropinin skor üzerindeki türevi \(p - \mathbb{1}_{\text{doğru}}\): softmax ve logaritma sadeleşir (3. bölüm). Şaşkınlık \(e^{\mathcal L}\), token başına bit \(\mathcal L / \ln 2\), karakter başına bit token başına bitin karakter başına token sayısıyla çarpımı.`,
          en: R`Thanks to the mask the \(T\) predictions of a window are computed in one forward pass. The cross-entropy's derivative with respect to the scores is \(p - \mathbb{1}_{\text{right}}\): softmax and logarithm simplify (chapter 3). Perplexity is \(e^{\mathcal L}\), bits per token \(\mathcal L / \ln 2\), bits per character the bits per token times the tokens per character.`,
        },
      },
      { widget: "ppl" },
      { links: [{ tab: "theory", section: "gt-measure" }] },
    ],
  },
  {
    id: "gm-sample",
    title: { tr: "Sıcaklık, entropi, top-k ve top-p", en: "Temperature, entropy, top-k and top-p" },
    blocks: [
      {
        eq: R`p_i(T) = \frac{e^{z_i/T}}{\sum_j e^{z_j/T}}, \qquad \lim_{T\to 0} p = \text{argmax}, \qquad \lim_{T\to\infty} p_i = \frac1V`,
      },
      {
        p: {
          tr: R`Top-k: \(z\) sıralanır, ilk \(k\) dışındakiler atılır. Top-p: olasılıklar sıralanıp birikimli toplanır, toplam \(p\)'ye ulaşana kadarki token'lar kalır. Sonra kalanların olasılıkları toplamları 1 olacak biçimde bölünür ve \([0, 1)\)'den bir rastgele sayı \(u\) birikimli toplamda aranır. Sayfa bunu Python'la aynı sırayla yapar: aynı tohum aynı metni verir.`,
          en: R`Top-k: \(z\) is sorted and all but the first \(k\) are dropped. Top-p: the probabilities are sorted and summed up, and the tokens until the sum reaches \(p\) stay. Then the probabilities of those left are divided to add up to 1, and a random number \(u\) in \([0, 1)\) is looked up in the running sum. The page does this in the same order as Python: the same seed gives the same text.`,
        },
      },
      { widget: "temperature" },
      { links: [{ tab: "theory", section: "gt-next" }, { tab: "inside" }] },
    ],
  },
  {
    id: "gm-train",
    title: { tr: "AdamW, ısınma ve kosinüs", en: "AdamW, warm-up and a cosine" },
    blocks: [
      {
        derive: {
          title: { tr: "Bir adım", en: "One step" },
          steps: [
            {
              tex: R`\theta \leftarrow \theta\,(1 - \eta_t \lambda)`,
              why: {
                tr: "Ağırlık sönümü (yalnızca matrislere): adımdan ayrı, doğrudan.",
                en: "Weight decay (matrices only): separate from the step, directly.",
              },
            },
            {
              tex: R`m \leftarrow \beta_1 m + (1-\beta_1) g, \qquad v \leftarrow \beta_2 v + (1-\beta_2) g^2`,
              why: {
                tr: "Gradyanın ve karesinin ortalamaları (β = 0,9 ve 0,99).",
                en: "Running means of the gradient and its square (β = 0.9 and 0.99).",
              },
            },
            {
              tex: R`\theta \leftarrow \theta - \eta_t \frac{m / (1-\beta_1^t)}{\sqrt{v / (1-\beta_2^t)} + \epsilon}`,
              why: { tr: "Yanlılık düzeltmesiyle Adam adımı.", en: "The Adam step with the bias correction." },
            },
            {
              tex: R`\eta_t = \begin{cases} \eta\,\dfrac{t+1}{t_w} & t < t_w \\[4pt] \eta\Big(\tfrac{1}{10} + \tfrac{9}{10}\cdot\tfrac12\big(1 + \cos\pi\,\tfrac{t - t_w}{t_{\max} - t_w}\big)\Big) & t \ge t_w \end{cases}`,
              why: { tr: "Isınma, sonra onda bire inen kosinüs.", en: "Warm-up, then a cosine down to a tenth." },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Ayrıca gradyanın normu 1'i geçerse 1'e indirilir (kırpma). Normalizasyonu sonra yapan 2017 düzeni daha temkinli bir ayar istedi: 0,003 öğrenme oranıyla ve 100 adımlık ısınmayla hiç eğitilemedi; 0,001 öğrenme oranı ve 1.000 adımlık ısınmayla eğitildi (ikisi birlikte değişti; hangisinin yettiği ayrıca denenmedi).`,
          en: R`Also, if the gradient's norm exceeds 1 it is scaled down to 1 (clipping). The 2017 Post-LN order needed a more cautious schedule: it failed to train with a learning rate of 0.003 and 100 warm-up steps, and trained with a learning rate of 0.001 and 1,000 warm-up steps (both changed together; which one alone sufficed was not tested).`,
        },
      },
      { widget: "schedule" },
      { links: [{ tab: "theory", section: "gt-pretrain" }] },
    ],
  },
  {
    id: "gm-vit",
    title: { tr: "Yama gömmesi bir evrişimdir", en: "The patch embedding is a convolution" },
    blocks: [
      {
        p: {
          tr: R`ViT'nin ilk katmanı her \(P \times P\) yamayı bir doğrusal katmanla \(d\) sayıya çevirir: \(z_k = W\,\mathrm{vec}(\text{yama}_k) + b\). Bu, çekirdeği \(P \times P\), adımı \(P\), \(d\) çıkış kanallı bir evrişimdir (3. bölüm): çekirdekler örtüşmez. Sonra \([\text{CLS}]\) eklenir ve öğrenilen konum vektörleri toplanır: \(z_0 = c\), \(x_k = z_k + P_k\).`,
          en: R`The ViT's first layer turns every \(P \times P\) patch into \(d\) numbers with a linear layer: \(z_k = W\,\mathrm{vec}(\text{patch}_k) + b\). This is a convolution with a \(P \times P\) kernel, stride \(P\) and \(d\) output channels (chapter 3): the kernels do not overlap. Then \([\text{CLS}]\) is added and the learned position vectors are summed: \(z_0 = c\), \(x_k = z_k + P_k\).`,
        },
      },
      { widget: "patches" },
      { links: [{ tab: "theory", section: "gt-vit" }, { tab: "vit" }] },
    ],
  },
];

createLesson({ tab: "math", main: "#gm-main", toc: "#gm-toc", sections: MATH, widgets: WIDGETS, kicker: { tr: "Kısım", en: "Section" } });
