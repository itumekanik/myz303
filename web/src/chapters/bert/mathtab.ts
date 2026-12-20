/**
 * Chapter 10, Math tab: five focused derivations for BERT — Encoder-only equations,
 * full T×T bidirectional attention vs causal density, 80/10/10 masked cross-entropy,
 * 3-part embeddings, and downstream heads (CLS, NER, Extractive QA, Dense Pooling) + parameter count.
 */
import { fmtNum, h } from "../../shared/core.js";
import { L } from "../../shared/i18n.js";
import { createLesson } from "../../shared/lesson.js";
import type { Text } from "../../shared/chapters.ts";
import { slider } from "./page.ts";
import { bertFormulaParams } from "./bert-engine.ts";

const R = String.raw;
const nf = (v: number, d = 2) => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
const big = (v: number) => fmtNum(v, 0).replace(/[.,]/g, "\\,") as string;
const T = (t: Text) => L(t) as string;
const eq = (tex: string) => h("div", { class: "m-eq", text: `\\(\\displaystyle ${tex}\\)` });
const why = (text: string) => h("p", { class: "m-why", text });
const out = () => h("div", { class: "m-widget-out" });

type State = Record<string, Record<string, number>>;

const WIDGETS: Record<string, (state: State) => HTMLElement> = {
  /** Interactive Full Bidirectional (T²) vs Causal (T(T+1)/2) attention cell counter. */
  cells(state) {
    const s = (state.cells ??= { t: 8 });
    const box = out();
    const draw = () => {
      const n = s.t;
      const full = n * n;
      const causal = (n * (n + 1)) / 2;
      const extra = full - causal;
      box.replaceChildren(
        eq(
          T({
            tr: R`\text{BERT (tam): } T^2 = ${n}^2 = ${full} \qquad \text{GPT (nedensel): } \frac{T(T+1)}{2} = ${causal} \qquad \Delta = +${extra}\text{ sağ bağlantı}`,
            en: R`\text{BERT (full): } T^2 = ${n}^2 = ${full} \qquad \text{GPT (causal): } \frac{T(T+1)}{2} = ${causal} \qquad \Delta = +${extra}\text{ right links}`,
          }),
        ),
        why(
          T({
            tr: `T = ${n} token'da BERT tam ${extra} ek sağ-bağlam hücresini açık tutar (uzun dizilerde GPT'nin neredeyse 2 katı görünür dikkat hücresi).`,
            en: `At T = ${n} tokens, BERT opens ${extra} additional right-context cells (nearly 2× as many visible attention links as GPT on long sequences).`,
          }),
        ),
      );
    };
    const sl = slider(T({ tr: "Dizi uzunluğu T", en: "Sequence length T" }), {
      min: 4,
      max: 32,
      step: 2,
      value: s.t,
      format: (v) => String(v),
      onInput: (v) => {
        s.t = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "m-controls" }, sl), box);
  },

  /** Interactive 15% × (80/10/10) MLM token budget calculator. */
  mlmBudget(state) {
    const s = (state.mlmBudget ??= { len: 120 });
    const box = out();
    const draw = () => {
      const m = Math.max(1, Math.round(s.len * 0.15));
      const mask = Math.round(m * 0.8);
      const rand = Math.round(m * 0.1);
      const keep = Math.max(0, m - mask - rand);
      const unmasked = s.len - m;
      box.replaceChildren(
        eq(
          T({
            tr: R`|\mathcal{M}| \approx 0{,}15 \cdot ${s.len} = ${m} \;\Rightarrow\; \underbrace{${mask}}_{\text{[MASK]}} + \underbrace{${rand}}_{\text{rastgele}} + \underbrace{${keep}}_{\text{aynı}}, \quad \underbrace{${unmasked}}_{\text{kayıp}=0}`,
            en: R`|\mathcal{M}| \approx 0.15 \cdot ${s.len} = ${m} \;\Rightarrow\; \underbrace{${mask}}_{\text{[MASK]}} + \underbrace{${rand}}_{\text{random}} + \underbrace{${keep}}_{\text{same}}, \quad \underbrace{${unmasked}}_{\text{loss}=0}`,
          }),
        ),
        why(
          T({
            tr: `${s.len} token'lık belgede yalnızca ${m} konum MLM kaybına girer (GPT aynı belgede ${s.len - 1} tahmin yapar). Bu yüzden BERT token başına daha az kayıp sinyali üretir ama her sinyal iki yandan bağlam taşır.`,
            en: `In a ${s.len}-token document only ${m} positions enter MLM loss (GPT scores ${s.len - 1} targets). BERT gets fewer loss signals per pass, yet every signal carries deep bidirectional context.`,
          }),
        ),
      );
    };
    const sl = slider(T({ tr: "Belge uzunluğu (token)", en: "Document length (tokens)" }), {
      min: 20,
      max: 512,
      step: 20,
      value: s.len,
      format: (v) => String(v),
      onInput: (v) => {
        s.len = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "m-controls" }, sl), box);
  },

  /** Interactive BERT Parameter Counter (BERT-Base = 110M, BERT-Large = 340M). */
  bertParams(state) {
    const s = (state.bertParams ??= { layers: 12, d: 768, V: 30522, ctx: 512 });
    const box = out();
    const draw = () => {
      const N = bertFormulaParams(s.layers, s.d, s.V, s.ctx, 4 * s.d);
      box.replaceChildren(
        eq(
          R`N = \underbrace{V d + T d + 2d}_{\text{Tok + Pos + Seg}} + L\,\big(12 d^2 + 13 d\big) = ${big(N)} \approx ${nf(N / 1e6, 1).replace(",", "{,}")}\text{ M}`,
        ),
        why(
          T({
            tr: `BERT-Base (L=12, d=768, V=30.522, T=512) çekirdek katmanlarla ≈ 108,9 M (+ ~0,6 M [CLS] pooler ve gömme LN → 109,5 M) parametre tutar; BERT-Large (L=24, d=1024) yaklaşık 335 M.`,
            en: `BERT-Base (L=12, d=768, V=30,522, T=512) has ≈ 108.9M core weights (+ ~0.6M [CLS] pooler & embedding LN → 109.5M total); BERT-Large (L=24, d=1024) totals ~335M.`,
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
        mk(T({ tr: "Katman L", en: "Layers L" }), "layers", 2, 24, 2),
        mk(T({ tr: "Boyut d", en: "Width d" }), "d", 128, 1024, 128),
      ),
      box,
    );
  },
};

const SECTIONS = [
  {
    id: "bm-arch",
    title: { tr: "Kodlayıcı-Kod Çözücü'den BERT'e denklem farkı", en: "From Encoder-Decoder to BERT in equations" },
    blocks: [
      {
        p: {
          tr: R`BERT, 2017 Transformer'ının yalnızca sol Kodlayıcı (Encoder) kulesini tutar. Nedensel maske ve Çapraz Dikkat yoktur:`,
          en: R`BERT keeps solely the left Encoder tower of the 2017 Transformer — no causal mask and no Cross-Attention:`,
        },
      },
      {
        eq: R`\begin{aligned}
X^{(0)}_t &= E[x_t] + S[\mathrm{seg}(t)] + P[t] \in \mathbb{R}^{d} \\
\tilde X^{(l)} &= \mathrm{LN}_1\!\big(X^{(l-1)} + \mathrm{BiMHA}(X^{(l-1)})\big) \\
X^{(l)} &= \mathrm{LN}_2\!\big(\tilde X^{(l)} + \mathrm{FFN}_{\text{GELU}}(\tilde X^{(l)})\big), \quad l = 1,\dots,N
\end{aligned}`,
      },
      { widget: "bertParams" },
    ],
  },
  {
    id: "bm-bidir",
    title: { tr: "Tam T × T çift yönlü dikkat vs. nedensel maske", en: "Full T × T bidirectional attention vs. causal mask" },
    blocks: [
      {
        p: {
          tr: R`GPT'de puan matrisine üst üçgende \(-\infty\) ekleyen maske \(M\) varken BERT'te maske sıfırdır (\(M = 0\); yalnızca dolgu/padding konumları gizlenir):`,
          en: R`Where GPT adds an upper-triangular \(-\infty\) mask \(M\), BERT sets \(M = 0\) across all real tokens (hiding only padding):`,
        },
      },
      {
        eq: R`A = \mathrm{softmax}\!\left(\frac{Q K^{\top}}{\sqrt{d_h}}\right) \in \mathbb{R}^{B \times H \times T \times T}, \qquad \sum_{j=0}^{T-1} A_{i,j} = 1`,
      },
      { widget: "cells" },
    ],
  },
  {
    id: "bm-mlm",
    title: { tr: "Maskeli Dil Modelleme (MLM) kaybı ve 80/10/10", en: "Masked Language Modeling (MLM) loss & 80/10/10" },
    blocks: [
      {
        p: {
          tr: R`Seçilen %15 indeks kümesi \(\mathcal{M} \subset \{1,\dots,T-2\}\) üzerinde bozulmuş girdi \(\tilde x\) oluşturulur ve kayıp <b>yalnızca</b> \(i \in \mathcal{M}\) için ortalanır:`,
          en: R`A corrupted input \(\tilde x\) is formed on the selected 15% index set \(\mathcal{M}\), and cross-entropy averages <b>strictly</b> over \(i \in \mathcal{M}\):`,
        },
      },
      {
        eq: R`L_{\text{MLM}} = -\frac{1}{|\mathcal{M}|}\sum_{i \in \mathcal{M}} \ln \mathrm{softmax}\!\big(X^{(N)}_i E^{\top}\big)_{x_i}`,
      },
      { widget: "mlmBudget" },
    ],
  },
  {
    id: "bm-emb",
    title: { tr: "3 parçalı gömme: Token + Segment + Konum", en: "3-part embeddings: Token + Segment + Position" },
    blocks: [
      {
        p: {
          tr: R`İki cümleyi tek dizide birleştirirken (ör. soru + pasaj) her token'ın giriş temsili üç öğrenilen vektörün toplamıdır. Segment tablosu yalnızca \(2 \times d\) boyutundadır (\(S_A\) ve \(S_B\)).`,
          en: R`When packing two sentences (e.g. question + passage), every token starts as the sum of three learned lookup tables. The segment table needs only \(2 \times d\) numbers (\(S_A\) and \(S_B\)).`,
        },
      },
      {
        eq: R`X^{(0)}_t = \underbrace{E[x_t]}_{V \times d} + \underbrace{S[\mathrm{seg}(t)]}_{2 \times d} + \underbrace{P[t]}_{T_{\max} \times d}`,
      },
    ],
  },
  {
    id: "bm-heads",
    title: { tr: "İnce ayar başlıkları: [CLS], QA Kesiti ve RAG Havuzlama", en: "Fine-tuning heads: [CLS], Extractive QA & RAG Pooling" },
    blocks: [
      {
        p: {
          tr: R`Ön eğitimli aynı \(X^{(N)} \in \mathbb{R}^{T \times d}\) çıktısı üzerine ince ayarda farklı görev başlıkları takılır:`,
          en: R`The exact same pretrained output matrix \(X^{(N)} \in \mathbb{R}^{T \times d}\) feeds diverse task heads:`,
        },
      },
      {
        eq: {
          tr: R`\begin{aligned}
\text{Sınıflandırma: } & p = \mathrm{softmax}\!\big(W_{\text{cls}}\, X^{(N)}_{0} + b\big) \\
\text{Çıkarıcı QA: } & p_{\text{start}}(t) = \mathrm{softmax}_t\!\big(w_s \cdot X^{(N)}_t\big), \quad p_{\text{end}}(t) = \mathrm{softmax}_t\!\big(w_e \cdot X^{(N)}_t\big) \\
\text{RAG Arama Vektörü: } & u = \frac{1}{T}\sum_{t=0}^{T-1} X^{(N)}_t, \quad \mathrm{sim}(q, d) = \frac{u_q \cdot u_d}{\|u_q\|\,\|u_d\|}
\end{aligned}`,
          en: R`\begin{aligned}
\text{Classification: } & p = \mathrm{softmax}\!\big(W_{\text{cls}}\, X^{(N)}_{0} + b\big) \\
\text{Extractive QA: } & p_{\text{start}}(t) = \mathrm{softmax}_t\!\big(w_s \cdot X^{(N)}_t\big), \quad p_{\text{end}}(t) = \mathrm{softmax}_t\!\big(w_e \cdot X^{(N)}_t\big) \\
\text{RAG Dense Vector: } & u = \frac{1}{T}\sum_{t=0}^{T-1} X^{(N)}_t, \quad \mathrm{sim}(q, d) = \frac{u_q \cdot u_d}{\|u_q\|\,\|u_d\|}
\end{aligned}`,
        },
      },
    ],
  },
];

createLesson({
  tab: "math",
  main: "#btm-main",
  toc: "#btm-toc",
  sections: SECTIONS,
  widgets: WIDGETS,
  kicker: { tr: "Kısım", en: "Section" },
});
