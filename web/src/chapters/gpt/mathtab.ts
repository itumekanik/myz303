/**
 * Chapter 9, Math tab: six focused derivations for GPT — architectural diff from 2017 Transformer,
 * causal mask & parallel tensor shapes, Pre-LN vs Post-LN gradient flow, next-token cross-entropy
 * and logit gradient, cosine warmup + clipping + AdamW, and parameter + KV-cache scaling.
 */
import { fmtNum, fmtPct, h } from "../../shared/core.js";
import { L } from "../../shared/i18n.js";
import { createLesson } from "../../shared/lesson.js";
import type { Text } from "../../shared/chapters.ts";
import { lrAt } from "../../engines/transformer/gpt.ts";
import { slider, XYPlot } from "./page.ts";
import { gptFormulaParams } from "./studio-engine.ts";

const R = String.raw;
const nf = (v: number, d = 2) => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
const big = (v: number) => fmtNum(v, 0).replace(/[.,]/g, "\\,") as string;
const T = (t: Text) => L(t) as string;
const eq = (tex: string) => h("div", { class: "m-eq", text: `\\(\\displaystyle ${tex}\\)` });
const why = (text: string) => h("p", { class: "m-why", text });
const out = () => h("div", { class: "m-widget-out" });

type State = Record<string, Record<string, number>>;

const WIDGETS: Record<string, (state: State) => HTMLElement> = {
  /** Interactive Cross-Entropy & Logit Gradient calculator. */
  celoss(state) {
    const s = (state.celoss ??= { p: 20 });
    const box = out();
    const draw = () => {
      const prob = s.p / 100;
      const loss = -Math.log(prob);
      const ppl = 1 / prob;
      const grad = prob - 1;
      box.replaceChildren(
        eq(
          R`p(y_t) = ${nf(prob, 2).replace(",", "{,}")} \;\Rightarrow\; L_t = -\ln(${nf(prob, 2).replace(",", "{,}")}) = ${nf(loss, 3).replace(",", "{,}")}\text{ nat},\quad \frac{\partial L_t}{\partial z_{y_t}} = p - 1 = ${nf(grad, 2).replace(",", "{,}")}`,
        ),
        why(
          T({
            tr: `Doğru sonraki token olasılığı %${s.p} iken yerel şaşkınlık 1/p = ${nf(ppl, 2)}. Gradyan ${nf(grad, 2)} negatif olduğundan güncelleme (−η·∇) bu token'ın logitini yukarı iter.`,
            en: `At ${s.p}% probability on the true next token, local perplexity is 1/p = ${nf(ppl, 2)}. Because the gradient ${nf(grad, 2)} is negative, the update (−η·∇) pushes that token's logit upward.`,
          }),
        ),
      );
    };
    const pSl = slider(T({ tr: "Doğru token olasılığı p (%)", en: "True token probability p (%)" }), {
      min: 2,
      max: 98,
      step: 2,
      value: s.p,
      format: (v) => fmtPct(v, 0) as string,
      onInput: (v) => {
        s.p = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "m-controls" }, pSl), box);
  },

  /** Interactive Warmup + Cosine Learning-Rate Schedule plot. */
  schedule(state) {
    const s = (state.schedule ??= { warmup: 20, steps: 200 });
    const box = out();
    const plot = new XYPlot({
      label: T({ tr: "Isınma ve kosinüs öğrenme oranı takvimi", en: "Warmup and cosine learning-rate schedule" }),
      height: 150,
      xName: T({ tr: "adım", en: "step" }),
      yName: "η / η_max",
    });
    const draw = () => {
      const xs: number[] = [];
      const ys: number[] = [];
      for (let i = 0; i <= s.steps; i += Math.max(1, Math.floor(s.steps / 50))) {
        xs.push(i);
        ys.push(lrAt(i, 1, s.warmup, s.steps));
      }
      plot.set([{ name: "η(t)", x: xs, y: ys, color: "--series-1" }], { x: [0, s.steps], y: [0, 1.05] });
      box.replaceChildren(
        why(
          T({
            tr: `İlk ${s.warmup} adımda öğrenme oranı 0'dan tepeye doğrusal ısınır (erken büyük rastgele gradyanları yumuşatmak için); sonra ${s.steps}. adıma kadar kosinüs eğrisiyle tepenin %10'una iner.`,
            en: `Over the first ${s.warmup} steps the learning rate ramps linearly from 0 to peak (taming noisy early gradients), then follows a cosine curve down to 10% of peak by step ${s.steps}.`,
          }),
        ),
      );
    };
    const wSl = slider(T({ tr: "Isınma adımı", en: "Warmup steps" }), {
      min: 5,
      max: 60,
      step: 5,
      value: s.warmup,
      format: (v) => String(v),
      onInput: (v) => {
        s.warmup = v;
        draw();
      },
    });
    const tSl = slider(T({ tr: "Toplam adım", en: "Total steps" }), {
      min: 100,
      max: 400,
      step: 20,
      value: s.steps,
      format: (v) => String(v),
      onInput: (v) => {
        s.steps = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "m-controls" }, wSl, tSl), plot.wrap, box);
  },

  /** Interactive Parameter & KV-Cache Scaling calculator. */
  scale(state) {
    const s = (state.scale ??= { layers: 12, d: 768, V: 50257, ctx: 1024 });
    const box = out();
    const draw = () => {
      const N = gptFormulaParams(s.layers, s.d, s.V, s.ctx, 4 * s.d);
      const kvFloats = 2 * s.layers * s.ctx * s.d;
      const kvMB = (kvFloats * 2) / (1024 * 1024); // fp16 = 2 bytes
      box.replaceChildren(
        eq(
          R`N \approx V d + T d + L\,(12 d^2 + 13 d) + 2d = ${big(N)} \qquad \text{KV-Cache (fp16, }T=${s.ctx}\text{)} = 2 L T d \cdot 2\text{ B} \approx ${nf(kvMB, 1).replace(",", "{,}")}\text{ MB}`,
        ),
        why(
          T({
            tr: `Katman başına matrislerin baskın terimi 12d²'dir (4d² dikkat: Q, K, V, W_O + 8d² FFN: d→4d→d). KV-Cache her katmanda hem K hem V sakladığı için bağlam uzunluğu T ile doğrusal büyür.`,
            en: `The dominant term per layer is 12d² (4d² for Q, K, V, W_O + 8d² for the 4× FFN). Because KV-Cache stores both K and V per layer, cache memory grows linearly with context length T.`,
          }),
        ),
      );
    };
    const mk = (label: string, key: string, min: number, max: number, step: number) =>
      slider(label, {
        min,
        max,
        step,
        value: s[key],
        format: (v) => fmtNum(v, 0) as string,
        onInput: (v) => {
          s[key] = v;
          draw();
        },
      });
    draw();
    return h(
      "div",
      { class: "m-widget" },
      h(
        "div",
        { class: "m-controls" },
        mk(T({ tr: "Katman L", en: "Layers L" }), "layers", 2, 48, 2),
        mk(T({ tr: "Boyut d", en: "Width d" }), "d", 64, 1600, 64),
        mk(T({ tr: "Bağlam T", en: "Context T" }), "ctx", 128, 4096, 128),
      ),
      box,
    );
  },

  /** Interactive Chinchilla Compute-Optimal & GQA KV-Cache Reduction calculator. */
  chinchillaGqa(state) {
    const s = (state.chinchillaGqa ??= { paramsB: 7, gqa: 4 });
    const box = out();
    const draw = () => {
      const N = s.paramsB * 1e9;
      const DoptB = 20 * s.paramsB; // billions of tokens
      const flopsE21 = (6 * N * (DoptB * 1e9)) / 1e21; // ZettaFLOPs (10^21)
      const savePct = Math.round((1 - 1 / s.gqa) * 100);
      const flopsStr = nf(flopsE21, flopsE21 < 1 ? 2 : 1).replace(",", "{,}");
      const tokWord = T({ tr: "token", en: "tokens" });
      box.replaceChildren(
        eq(
          R`N = ${s.paramsB}\text{B} \;\Rightarrow\; D_{\text{opt}} \approx 20N = ${DoptB}\text{B ${tokWord}}, \qquad C \approx 6ND \approx ${flopsStr}\times 10^{21}\text{ FLOP}`,
        ),
        why(
          T({
            tr: `Aynı modelde GQA paylaşım oranı H_q / H_kv = ${s.gqa} seçildiğinde uzun bağlam KV-Cache belleği 1/${s.gqa} oranına iner (%${savePct} VRAM tasarrufu), böylece çok daha uzun bağlam veya daha büyük yığın (batch) tek GPU'ya sığar.`,
            en: `With a GQA sharing factor of H_q / H_kv = ${s.gqa}, long-context KV-Cache memory shrinks by 1/${s.gqa} (${savePct}% VRAM saved), fitting longer prompts or larger batches on one GPU.`,
          }),
        ),
      );
    };
    const pSl = slider(T({ tr: "Model büyüklüğü N (milyar)", en: "Model size N (billions)" }), {
      min: 1,
      max: 70,
      step: 1,
      value: s.paramsB,
      format: (v) => `${v}B`,
      onInput: (v) => {
        s.paramsB = v;
        draw();
      },
    });
    const gSl = slider(T({ tr: "GQA kafa paylaşımı (H_q / H_kv)", en: "GQA head ratio (H_q / H_kv)" }), {
      min: 1,
      max: 8,
      step: 1,
      value: s.gqa,
      format: (v) => (v === 1 ? "1× (MHA)" : `${v}×`),
      onInput: (v) => {
        s.gqa = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "m-controls" }, pSl, gSl), box);
  },
};

const SECTIONS = [
  {
    id: "gm2-arch",
    title: { tr: "Kodlayıcı-Kod Çözücü'den GPT'ye denklem farkı", en: "From Encoder-Decoder to GPT in equations" },
    blocks: [
      {
        p: {
          tr: R`2017 Transformer kod çözücüsünde üç alt-katman vardı: maskeli öz-dikkat, kodlayıcı çıktısı \(H_{\text{enc}}\)'ye bakan çapraz dikkat ve FFN. GPT'de \(H_{\text{enc}}\) ve çapraz dikkat denklemden tamamen çıkarılır:`,
          en: R`The 2017 Transformer decoder had three sub-layers: masked self-attention, cross-attention reading encoder memory \(H_{\text{enc}}\), and an FFN. GPT deletes \(H_{\text{enc}}\) and cross-attention completely:`,
        },
      },
      {
        eq: R`\begin{aligned}
X^{(0)}_t &= E[x_t] + P[t] \in \mathbb{R}^{d} \\
\tilde X^{(l)} &= X^{(l-1)} + \mathrm{MaskedMHA}\!\big(\mathrm{LN}_1(X^{(l-1)})\big) \\
X^{(l)} &= \tilde X^{(l)} + \mathrm{FFN}\!\big(\mathrm{LN}_2(\tilde X^{(l)})\big), \quad l = 1,\dots,N \\
Z &= \mathrm{LN}_{\text{final}}\!\big(X^{(N)}\big)\,E^{\top} \in \mathbb{R}^{T \times V}
\end{aligned}`,
      },
      {
        model: {
          tr: R`<strong>Ağırlık bağlama ve giriş ölçekleme notu:</strong> Çıkış projeksiyonu ayrı bir \(V \times d\) matris yerine giriş gömme tablosunun devriği \(E^\top\) olarak paylaşılır. Öğrenilen konum vektörleriyle (GPT-2 ve bu bölümün canlı mini-GPT'si) giriş doğrudan \(X^{(0)}_t = E[x_t] + P[t]\) toplamıdır; sabit sinüs konumlarında (2017 Transformer ve Bölüm 8'in 1,07M modeli) sinüslerin \([-1,1]\) genliği gömmeleri bastırmasın diye \(E[x_t] \cdot \sqrt{d} + P[t]\) ölçeklemesi uygulanır.`,
          en: R`<strong>Weight tying &amp; embedding scale note:</strong> sharing \(E^\top\) as the output projection avoids storing a second \(V \times d\) matrix. With learned position embeddings (GPT-2 and this chapter's live mini-GPT), the input is simply \(X^{(0)}_t = E[x_t] + P[t]\); with fixed sinusoidal encodings (2017 Transformer and Chapter 8's 1.07M model), token embeddings are scaled by \(\sqrt{d}\) first so \([-1,1]\) sinusoids do not overwhelm them.`,
        },
      },
    ],
  },
  {
    id: "gm2-causal",
    title: { tr: "Nedensel maske ve paralel tensör boyutları", en: "Causal mask and parallel tensor shapes" },
    blocks: [
      {
        p: {
          tr: R`Bir mini-batch boyutu \(B\), bağlam uzunluğu \(T\), gömme boyutu \(d\) ve kafa sayısı \(H\) (\(d_h = d/H\)) olsun. Dikkat puanları tek bir toplu matris çarpımıyla hesaplanır ve üst üçgene \(-\infty\) eklenir:`,
          en: R`With batch size \(B\), sequence length \(T\), embedding width \(d\) and \(H\) heads (\(d_h = d/H\)), attention scores are computed in one batched multiply with \(-\infty\) on the upper triangle:`,
        },
      },
      {
        eq: R`S = \frac{Q K^{\top}}{\sqrt{d_h}} + M \in \mathbb{R}^{B \times H \times T \times T}, \qquad M_{ij} = \begin{cases} 0 & j \le i \\ -\infty & j > i \end{cases}`,
      },
      {
        derive: {
          title: { tr: "Neden 1 ileri geçişte T hedef birden hesaplanır?", en: "Why 1 forward pass yields all T targets" },
          steps: [
            {
              tex: R`\mathrm{softmax}(S)_{i,j} = 0 \quad \forall\, j > i`,
              why: {
                tr: "Üst üçgendeki −∞ değerleri e^(−∞) = 0 olduğundan i. satırın çıktısı yalnız 0…i girdilerine bağlıdır.",
                en: "Because exp(−∞) = 0, row i depends strictly on inputs 0…i.",
              },
            },
            {
              tex: {
                tr: R`\text{Girdi: } X = [x_0, x_1, \dots, x_{T-1}] \;\longrightarrow\; \text{Hedef: } Y = [x_1, x_2, \dots, x_T]`,
                en: R`\text{Input: } X = [x_0, x_1, \dots, x_{T-1}] \;\longrightarrow\; \text{Target: } Y = [x_1, x_2, \dots, x_T]`,
              },
              why: {
                tr: "Her i konumu kendi bağlamının son token'ı gibi davranır ve paralel olarak x_{i+1}'i tahmin eder.",
                en: "Every position i acts as the end of its prefix and predicts x_{i+1} in parallel.",
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: "gm2-preln",
    title: { tr: "Post-LN ve Pre-LN gradyan akışı", en: "Post-LN vs Pre-LN gradient flow" },
    blocks: [
      {
        p: {
          tr: R`Pre-LN bloğunda çıktı \(X^{(N)} = X^{(0)} + \sum_{l=1}^{N} \Delta^{(l)}\) biçiminde saf bir toplam olarak açılır. Zincir kuralı alındığında kaybın ilk katmana türevi doğrudan bir birim matris (\(I\)) yolu içerir:`,
          en: R`In a Pre-LN stack the output telescopes cleanly into \(X^{(N)} = X^{(0)} + \sum_{l=1}^{N} \Delta^{(l)}\). By the chain rule, the gradient back to layer 0 always includes a direct identity (\(I\)) path:`,
        },
      },
      {
        eq: R`\frac{\partial L}{\partial X^{(0)}} = \frac{\partial L}{\partial X^{(N)}}\left(I + \sum_{l=1}^{N}\frac{\partial \Delta^{(l)}}{\partial X^{(0)}}\right)`,
      },
      {
        p: {
          tr: R`Post-LN'de ise her katman \(\mathrm{LN}(\cdot)\) ile sarılı olduğundan gradyan \(N\) adet normalizasyon Jakobiyeninin çarpımından geçer ve özellikle derin ağların ilk adımlarında hassas ısınma gerektirir.`,
          en: R`In Post-LN, wrapping each sum in \(\mathrm{LN}(\cdot)\) forces gradients through \(N\) normalization Jacobians in series, making deep stacks sensitive to early step sizes.`,
        },
      },
    ],
  },
  {
    id: "gm2-loss",
    title: { tr: "Sonraki-token kaybı ve logit gradyanı", en: "Next-token loss and the logit gradient" },
    blocks: [
      {
        p: {
          tr: R`Her \(t\) konumunda sözlük olasılıkları \(p_t = \mathrm{softmax}(z_t)\) bulunur ve doğru hedef \(y_t\) için negatif log-olasılık ortalanır. Çıkış logitine göre kısmi türev şaşırtıcı derecede sadedir:`,
          en: R`At each position \(t\), vocabulary probabilities \(p_t = \mathrm{softmax}(z_t)\) are scored against target \(y_t\). The derivative with respect to logits simplifies cleanly:`,
        },
      },
      {
        eq: R`L = -\frac{1}{T}\sum_{t=0}^{T-1}\ln p_{t,y_t}, \qquad \mathrm{PPL} = e^{L}, \qquad \frac{\partial L_t}{\partial z_{t,v}} = p_{t,v} - \mathbf{1}[v = y_t]`,
      },
      { widget: "celoss" },
    ],
  },
  {
    id: "gm2-opt",
    title: { tr: "Isınma, kosinüs takvimi, kırpma ve AdamW", en: "Warmup, cosine schedule, clipping & AdamW" },
    blocks: [
      {
        p: {
          tr: R`GPT eğitimini kararlı tutan dört optimizasyon kuralı birlikte çalışır: doğrusal ısınma + kosinüs düşüşlü öğrenme oranı, küresel gradyan kırpma (\(\|g\|_2 \le 1\)) ve ağırlık sönümünü momentumdan ayıran <b>AdamW</b>.`,
          en: R`Four optimizer safeguards work together in GPT training: linear warmup + cosine learning-rate decay, global gradient norm clipping (\(\|g\|_2 \le 1\)), and decoupled weight decay via <b>AdamW</b>.`,
        },
      },
      {
        eq: R`\hat g = g \cdot \min\!\left(1,\;\frac{1}{\|g\|_2 + \varepsilon}\right), \qquad W \leftarrow (1 - \eta \lambda)W - \eta\,\frac{\hat m}{\sqrt{\hat v} + \varepsilon}`,
      },
      { widget: "schedule" },
    ],
  },
  {
    id: "gm2-scale",
    title: { tr: "12 L d² parametre hesabı ve KV-Cache belleği", en: "12 L d² parameter count and KV-Cache memory" },
    blocks: [
      {
        p: {
          tr: R`Standart \(d_{\text{ffn}} = 4d\) oranında her GPT bloğundaki ağırlık matrisleri tam \(12 d^2\) parametre tutar: dikkatte \(Q, K, V, W_O\) için \(4 d^2\), FFN'de \(W_{\text{up}}, W_{\text{down}}\) için \(8 d^2\).`,
          en: R`With the standard \(d_{\text{ffn}} = 4d\) ratio, every GPT block holds \(12 d^2\) matrix weights: \(4 d^2\) in attention (\(Q, K, V, W_O\)) and \(8 d^2\) in the FFN (\(W_{\text{up}}, W_{\text{down}}\)).`,
        },
      },
      { widget: "scale" },
    ],
  },
  {
    id: "gm2-scaling",
    title: {
      tr: "Ölçekleme yasaları (Chinchilla) ve modern GPT (RoPE · RMSNorm · SwiGLU · GQA)",
      en: "Scaling laws (Chinchilla) & modern GPT (RoPE · RMSNorm · SwiGLU · GQA)",
    },
    blocks: [
      {
        p: {
          tr: R`Bir GPT eğitiminde ileri geçiş token başına \(\approx 2N\) kayan noktalı işlem, geri geçiş \(\approx 4N\) işlem gerektirir; toplam bütçe \(C \approx 6ND\) FLOP olur. <b>Chinchilla</b> (Hoffmann ve ark., 2022) sabit eğitim bütçesi altında en düşük test kaybının kabaca \(D_{\text{opt}} \approx 20N\) dengesinde elde edildiğini gösterdi.`,
          en: R`Forward passes cost \(\approx 2N\) FLOPs per token and backward passes \(\approx 4N\), totaling \(C \approx 6ND\) FLOPs. <b>Chinchilla</b> (Hoffmann et al., 2022) showed that for a fixed training budget, validation loss is minimized near \(D_{\text{opt}} \approx 20N\).`,
        },
      },
      {
        eq: {
          tr: R`\begin{aligned}
C &\approx 6 N D, \qquad D_{\text{opt}} \approx 20 N \\
\mathrm{RMSNorm}(x) &= \frac{x}{\sqrt{\frac{1}{d}\sum_{i=1}^d x_i^2 + \varepsilon}} \odot \gamma \\
\mathrm{SwiGLU}(x) &= \big(\mathrm{SiLU}(x W_g) \odot (x W_u)\big)\,W_d \\
\mathrm{VRAM}_{\text{KV, GQA}} &= 2 L T d \cdot \frac{H_{kv}}{H_q} \cdot \text{bayt}
\end{aligned}`,
          en: R`\begin{aligned}
C &\approx 6 N D, \qquad D_{\text{opt}} \approx 20 N \\
\mathrm{RMSNorm}(x) &= \frac{x}{\sqrt{\frac{1}{d}\sum_{i=1}^d x_i^2 + \varepsilon}} \odot \gamma \\
\mathrm{SwiGLU}(x) &= \big(\mathrm{SiLU}(x W_g) \odot (x W_u)\big)\,W_d \\
\mathrm{VRAM}_{\text{KV, GQA}} &= 2 L T d \cdot \frac{H_{kv}}{H_q} \cdot \text{bytes}
\end{aligned}`,
        },
      },
      {
        p: {
          tr: R`<b>RoPE</b> (Dönen Konum Kodlaması) her iki boyut çiftini \((2k, 2k+1)\) konum açısı \(m\,\theta_k\) kadar döndürerek iç çarpımda \(q_m^\top k_n\) yalnızca göreli uzaklık \((m - n)\)'ye bağlı kalır. <b>GQA</b> ise \(H_q\) sorgu kafasını \(H_{kv} \le H_q\) anahtar/değer grubuna eşleyerek KV-Cache bellek darboğazını doğrudan azaltır.`,
          en: R`<b>RoPE</b> (Rotary Position Embedding) rotates each pair \((2k, 2k+1)\) by angle \(m\,\theta_k\), making the dot product \(q_m^\top k_n\) depend purely on relative distance \((m - n)\). <b>GQA</b> maps \(H_q\) query heads onto \(H_{kv} \le H_q\) key/value groups, directly relieving the KV-Cache memory bottleneck.`,
        },
      },
      { widget: "chinchillaGqa" },
      {
        links: [
          { tab: "theory", section: "gp-modern" },
          { tab: "code", section: "gpc-kvcache" },
        ],
      },
    ],
  },
];

createLesson({
  tab: "math",
  main: "#gpm-main",
  toc: "#gpm-toc",
  sections: SECTIONS,
  widgets: WIDGETS,
  kicker: { tr: "Kısım", en: "Section" },
});
