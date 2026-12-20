/**
 * Interactive animated demos for Chapter 9 (GPT) Theory sections 2–6:
 * - parallelTargetsDemo: Shifted input/target stream + animated lower-triangular causal mask
 * - trainingLoopDemo: Animated 6-phase breakdown of a single next-token training iteration
 * - prelnDemo: Animated Post-LN (GPT-1) vs Pre-LN (GPT-2+) gradient highway across depth
 * - lifecycleDemo: Pretraining -> SFT -> Preference Alignment (RLHF/DPO) interactive comparator
 * - kvCacheDemo: Parallel training vs autoregressive inference (Naive O(T²) vs KV-Cache O(T))
 */
import { h, svg, svgText } from "../../shared/core.js";
import type { Text } from "../../shared/chapters.ts";
import { nf, pct, seg, slider, T } from "./page.ts";

// =====================================================================
// 2. Parallel Next-Token Teacher Forcing + Causal Mask Sweep
// =====================================================================
const PARALLEL_TR = ["[BAŞLA]", "kolon", "düşey", "yükü", "zemine", "aktarır", "[SON]"];
const PARALLEL_EN = ["[START]", "column", "transfers", "vertical", "load", "safely", "[END]"];
const parallelState = { pos: 2 };

export function parallelTargetsDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  function paint() {
    const seq = T({ tr: "tr", en: "en" }) === "tr" ? PARALLEL_TR : PARALLEL_EN;
    const inputs = seq.slice(0, seq.length - 1);
    const targets = seq.slice(1);
    const Tlen = inputs.length;
    const pos = Math.min(parallelState.pos, Tlen - 1);

    const playBtn = h("button", {
      type: "button",
      class: "btn small primary",
      text: timer ? T({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : T({ tr: "▶ Konumları tara", en: "▶ Sweep positions" }),
    });
    playBtn.addEventListener("click", () => {
      if (timer) {
        stop();
        paint();
        return;
      }
      timer = setInterval(() => {
        if (!host.isConnected || host.closest("[hidden]")) {
          stop();
          return;
        }
        parallelState.pos = (parallelState.pos + 1) % Tlen;
        paint();
      }, 950);
      paint();
    });

    // Shifted input -> target pair strip
    const strip = h(
      "div",
      { class: "gp-shift-grid" },
      h("span", { class: "gp-shift-label", text: T({ tr: "Konum t", en: "Pos t" }) }),
      ...inputs.map((_, i) => h("span", { class: `gp-shift-idx ${i === pos ? "active" : ""}`, text: `t=${i}` })),
      h("span", { class: "gp-shift-label", text: T({ tr: "Girdi x_t", en: "Input x_t" }) }),
      ...inputs.map((tok, i) => {
        const b = h("button", {
          type: "button",
          class: `tf-tok ${i === pos ? "selected" : i < pos ? "gp-tok-past" : "gp-tok-future"}`,
          "aria-pressed": String(i === pos),
          text: tok,
        });
        b.addEventListener("click", () => {
          stop();
          parallelState.pos = i;
          paint();
        });
        return b;
      }),
      h("span", { class: "gp-shift-label", text: T({ tr: "Hedef y_t", en: "Target y_t" }) }),
      ...targets.map((tok, i) =>
        h("span", {
          class: `tf-tok ${i === pos ? "gp-tok-target" : "gp-tok-dim"}`,
          text: tok,
        }),
      ),
    );

    // T × T Causal Mask Matrix
    const matrix = h(
      "table",
      { class: "gp-mask-table", "aria-label": T({ tr: "Nedensel dikkat maskesi matrisi", en: "Causal attention mask matrix" }) },
      h(
        "thead",
        {},
        h("tr", {}, h("th", { text: "Q \\ K" }), ...inputs.map((tok, j) => h("th", { class: j <= pos ? "open" : "closed", text: tok }))),
      ),
      h(
        "tbody",
        {},
        ...inputs.map((rowTok, i) =>
          h(
            "tr",
            { class: i === pos ? "active-row" : "" },
            h("th", { scope: "row", text: rowTok }),
            ...inputs.map((_, j) => {
              const allowed = j <= i;
              const isFocus = i === pos;
              return h("td", {
                class: `gp-mask-cell ${allowed ? "allowed" : "masked"} ${isFocus ? "focus" : ""}`,
                text: allowed ? (isFocus ? "✓" : "•") : "−∞",
                title: allowed
                  ? T({ tr: `t=${i}, j=${j} konumunu görebilir`, en: `t=${i} can attend to j=${j}` })
                  : T({ tr: `Gelecek gizli: softmax(−∞) = 0`, en: `Future hidden: softmax(−∞) = 0` }),
              });
            }),
          ),
        ),
      ),
    );

    const seen = inputs.slice(0, pos + 1).join(" · ");
    const readout = h("p", {
      class: "rq-readout",
      role: "status",
      text: T({
        tr: `t = ${pos} konumu yalnızca [${seen}] önekini görür ve “${targets[pos]}” hedefini tahmin eder. Nedensel maske sayesinde bu ${Tlen} kaybın tamamı tek bir paralel ileri geçişte hesaplanır (L = (L₀ + … + L₅) / ${Tlen}).`,
        en: `Position t = ${pos} sees only [${seen}] and predicts “${targets[pos]}”. Thanks to the causal mask, all ${Tlen} losses are computed simultaneously in one parallel forward pass (L = (L₀ + … + L₅) / ${Tlen}).`,
      }),
    });

    host.replaceChildren(
      h("div", {
        class: "rq-demo-head",
        text: T({ tr: "Kaydırılmış girdi/hedef ve T × T nedensel maske", en: "Shifted inputs/targets and T × T causal mask" }),
      }),
      h(
        "div",
        { class: "eb-tools" },
        playBtn,
        h("span", {
          class: "sub",
          text: T({ tr: "İncelemek için herhangi bir girdi token'ına tıklayın", en: "Click any input token to inspect its mask row" }),
        }),
      ),
      strip,
      h("div", { class: "yo-table-wrap" }, matrix),
      readout,
    );
  }

  paint();
  return host;
}

// =====================================================================
// 3. Animated 6-Phase Single Training Step Breakdown
// =====================================================================
interface PhaseSpec {
  id: string;
  label: Text;
  dir: "fwd" | "loss" | "bwd" | "opt";
  title: Text;
  formula: Text;
  body: Text;
  bars: { tok: Text; p: number; grad: number; isTarget?: boolean }[];
}

const TOK_LOAD: Text = { tr: "yükü", en: "load" };
const TOK_CONC: Text = { tr: "beton", en: "concrete" };
const TOK_BEAM: Text = { tr: "kiriş", en: "beam" };
const TOK_SOIL: Text = { tr: "zemine", en: "soil" };

const LOOP_PHASES: PhaseSpec[] = [
  {
    id: "embed",
    label: { tr: "1. Gömme", en: "1. Embed" },
    dir: "fwd",
    title: { tr: "Faz 1 — Token + Konum Gömme (E + P)", en: "Phase 1 — Token + Position Embedding (E + P)" },
    formula: { tr: "x₀ = E[id] + P[t]", en: "x₀ = E[id] + P[t]" },
    body: {
      tr: "Her token sözlükteki kimliğiyle E tablosundan kendi d-boyutlu vektörünü çeker ve sıra numarasının konum vektörü P[t] ile toplanır. Artık akış başlar.",
      en: "Each token looks up its d-dimensional row in table E and adds its positional vector P[t]. The residual stream begins.",
    },
    bars: [
      { tok: TOK_LOAD, p: 0.14, grad: 0, isTarget: true },
      { tok: TOK_CONC, p: 0.24, grad: 0 },
      { tok: TOK_BEAM, p: 0.21, grad: 0 },
      { tok: TOK_SOIL, p: 0.19, grad: 0 },
    ],
  },
  {
    id: "attend",
    label: { tr: "2. Dikkat + FFN", en: "2. Attn + FFN" },
    dir: "fwd",
    title: { tr: "Faz 2 — Maskeli Öz-Dikkat + FFN Blokları", en: "Phase 2 — Masked Self-Attention + FFN Blocks" },
    formula: { tr: "x ← x + Attn(LN₁(x));  x ← x + FFN(LN₂(x))", en: "x ← x + Attn(LN₁(x));  x ← x + FFN(LN₂(x))" },
    body: {
      tr: "Bağlamdaki önceki kelimeler (örn. “kolon”, “düşey”) maskeli dikkatte Q·Kᵀ/√d ile harmanlanır; FFN her token'ın vektörünü GELU ile zenginleştirir.",
      en: "Past words (e.g. “column”, “vertical”) mix via causal Q·Kᵀ/√d attention; the FFN refines each position independently with GELU.",
    },
    bars: [
      { tok: TOK_LOAD, p: 0.18, grad: 0, isTarget: true },
      { tok: TOK_CONC, p: 0.22, grad: 0 },
      { tok: TOK_BEAM, p: 0.18, grad: 0 },
      { tok: TOK_SOIL, p: 0.16, grad: 0 },
    ],
  },
  {
    id: "loss",
    label: { tr: "3. Softmax & Kayıp", en: "3. Softmax & Loss" },
    dir: "loss",
    title: { tr: "Faz 3 — Logitler, Softmax ve Çapraz Entropi Kaybı", en: "Phase 3 — Logits, Softmax & Cross-Entropy Loss" },
    formula: {
      tr: "z = LN(x)·Eᵀ,  p = softmax(z),  L = −ln p(yükü) = 1,71",
      en: "z = LN(x)·Eᵀ,  p = softmax(z),  L = −ln p(load) = 1.71",
    },
    body: {
      tr: "Son vektör Eᵀ ile tüm sözlüğe puan (logit) üretir. Doğru sonraki kelime “yükü” yalnızca %18 olasılık aldıysa kayıp −ln(0,18) = 1,71 nat olur; %90 alsaydı kayıp 0,11'e düşerdi.",
      en: "Multiplying by Eᵀ scores every word in the vocabulary. When the true next token “load” gets only 18%, loss is −ln(0.18) = 1.71 nats; at 90% it drops to 0.11.",
    },
    bars: [
      { tok: TOK_LOAD, p: 0.18, grad: 0, isTarget: true },
      { tok: TOK_CONC, p: 0.22, grad: 0 },
      { tok: TOK_BEAM, p: 0.18, grad: 0 },
      { tok: TOK_SOIL, p: 0.16, grad: 0 },
    ],
  },
  {
    id: "backprop",
    label: { tr: "4. Geri Yayılım", en: "4. Backprop" },
    dir: "bwd",
    title: { tr: "Faz 4 — Logit Çekişmesi & Geri Yayılım (∇L = p − y)", en: "Phase 4 — Logit Tug-of-War & Backprop (∇L = p − y)" },
    formula: {
      tr: "∂L/∂z_hedef = p − 1 = −0,82 (yukarı çek!),  ∂L/∂z_yanlış = +p (aşağı it!)",
      en: "∂L/∂z_target = p − 1 = −0.82 (pull UP!),  ∂L/∂z_wrong = +p (push DOWN!)",
    },
    body: {
      tr: "Çapraz entropinin son derece yalın türevi: doğru token'ın logitine negatif gradyan (−0,82 → güncellemede YUKARI), yanlış her token'a pozitif gradyan (+p → güncellemede AŞAĞI) gider. Bu sinyal artık otoyolundan hızla ilk bloklara kadar akar.",
      en: "Cross-entropy's clean gradient: the true token gets negative gradient (−0.82 → pushed UP), every wrong token gets positive gradient (+p → pushed DOWN). This error signal flows back through the residual highway to every layer.",
    },
    bars: [
      { tok: TOK_LOAD, p: 0.18, grad: -0.82, isTarget: true },
      { tok: TOK_CONC, p: 0.22, grad: 0.22 },
      { tok: TOK_BEAM, p: 0.18, grad: 0.18 },
      { tok: TOK_SOIL, p: 0.16, grad: 0.16 },
    ],
  },
  {
    id: "clip",
    label: { tr: "5. Gradyan Kırpma", en: "5. Grad Clip" },
    dir: "opt",
    title: { tr: "Faz 5 — Küresel Gradyan Kırpma (‖g‖₂ ≤ 1,0)", en: "Phase 5 — Global Gradient Clipping (‖g‖₂ ≤ 1.0)" },
    formula: {
      tr: "‖g‖₂ = 1,84 > 1,0  ⇒  g ← g · (1,0 / 1,84)",
      en: "‖g‖₂ = 1.84 > 1.0  ⇒  g ← g · (1.0 / 1.84)",
    },
    body: {
      tr: "Nadir veya şaşırtıcı bir token büyük bir gradyan sıçraması yaratabilir. Tüm parametrelerin toplam gradyan normu 1,0'ı aşarsa yön korunur ama boyu 1,0'a ölçeklenir — böylece eğitim patlamaz.",
      en: "A surprising token can spike gradients. Whenever the global norm across all parameters exceeds 1.0, the direction is preserved while scaling the length back to 1.0 — preventing divergence.",
    },
    bars: [
      { tok: TOK_LOAD, p: 0.18, grad: -0.45, isTarget: true },
      { tok: TOK_CONC, p: 0.22, grad: 0.12 },
      { tok: TOK_BEAM, p: 0.18, grad: 0.1 },
      { tok: TOK_SOIL, p: 0.16, grad: 0.09 },
    ],
  },
  {
    id: "adamw",
    label: { tr: "6. AdamW Adımı", en: "6. AdamW Step" },
    dir: "opt",
    title: { tr: "Faz 6 — AdamW Ağırlık Güncellemesi ve Yeni Tahmin", en: "Phase 6 — AdamW Weight Update & Sharper Prediction" },
    formula: { tr: "W ← (1 − ηλ)W − η · m̂ / (√v̂ + ε)", en: "W ← (1 − ηλ)W − η · m̂ / (√v̂ + ε)" },
    body: {
      tr: "AdamW her ağırlığa kendi geçmiş momentumu (m) ve ölçeğiyle (v) adım attırır. Aynı örneğe bir sonraki adımda tekrar bakıldığında doğru hedef “yükü”nün olasılığı yükselmiş, kayıp düşmüştür!",
      en: "AdamW updates every weight using its own momentum (m), adaptive scale (v) and decoupled weight decay. On the very next step, the true target probability rises and loss falls!",
    },
    bars: [
      { tok: TOK_LOAD, p: 0.34, grad: 0, isTarget: true },
      { tok: TOK_CONC, p: 0.17, grad: 0 },
      { tok: TOK_BEAM, p: 0.15, grad: 0 },
      { tok: TOK_SOIL, p: 0.13, grad: 0 },
    ],
  },
];

const loopState = { idx: 0 };

export function trainingLoopDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  function paint() {
    const phase = LOOP_PHASES[loopState.idx];
    const playBtn = h("button", {
      type: "button",
      class: "btn small primary",
      text: timer ? T({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : T({ tr: "▶ 6 fazı oynat", en: "▶ Play 6 phases" }),
    });
    playBtn.addEventListener("click", () => {
      if (timer) {
        stop();
        paint();
        return;
      }
      timer = setInterval(() => {
        if (!host.isConnected || host.closest("[hidden]")) {
          stop();
          return;
        }
        loopState.idx = (loopState.idx + 1) % LOOP_PHASES.length;
        paint();
      }, 1450);
      paint();
    });

    const track = h(
      "div",
      { class: "gp-phase-track", role: "tablist", "aria-label": T({ tr: "Eğitim adımı fazları", en: "Training step phases" }) },
      ...LOOP_PHASES.map((ph, i) => {
        const b = h("button", {
          type: "button",
          class: `gp-phase-chip dir-${ph.dir} ${i === loopState.idx ? "active" : i < loopState.idx ? "done" : ""}`,
          role: "tab",
          "aria-selected": String(i === loopState.idx),
          text: T(ph.label),
        });
        b.addEventListener("click", () => {
          stop();
          loopState.idx = i;
          paint();
        });
        return b;
      }),
    );

    const bars = h(
      "div",
      { class: "gp-tug-bars" },
      ...phase.bars.map((b) =>
        h(
          "div",
          { class: `gp-tug-row ${b.isTarget ? "is-target" : ""}` },
          h("span", { class: "gp-tug-tok", text: b.isTarget ? `${T(b.tok)} ★` : T(b.tok) }),
          h(
            "span",
            { class: "eb-bar" },
            h("span", { class: `eb-bar-fill ${b.isTarget ? "gp-fill-good" : ""}`, style: `width:${Math.round(b.p * 100)}%` }),
          ),
          h("span", { class: "eb-num", text: pct(b.p, 0) }),
          h("span", {
            class: `gp-tug-grad ${b.grad < 0 ? "push-up" : b.grad > 0 ? "push-down" : ""}`,
            text: b.grad < 0 ? `∇ ${nf(b.grad, 2)} ↑` : b.grad > 0 ? `∇ +${nf(b.grad, 2)} ↓` : "—",
          }),
        ),
      ),
    );

    host.replaceChildren(
      h("div", {
        class: "rq-demo-head",
        text: T({
          tr: "Tek bir eğitim adımının 6 fazı (örnek: “kolon düşey” → “yükü”)",
          en: "6 phases of one training step (example: “column vertical” → “load”)",
        }),
      }),
      h("div", { class: "eb-tools" }, playBtn),
      track,
      h(
        "div",
        { class: `gp-phase-card dir-${phase.dir}`, role: "status", "aria-live": "polite" },
        h("strong", { text: T(phase.title) }),
        h("code", { class: "gp-phase-formula", text: T(phase.formula) }),
        h("p", { text: T(phase.body) }),
      ),
      bars,
      h(
        "div",
        { class: "chapter-next-actions" },
        h("button", {
          type: "button",
          class: "btn small primary",
          "data-go": "train",
          text: T({ tr: "Canlı Eğitim Stüdyosunda gerçeğini eğit →", en: "Train the real mini-GPT in the Studio →" }),
        }),
      ),
    );
  }

  paint();
  return host;
}

// =====================================================================
// 4. Post-LN (2017/GPT-1) vs Pre-LN (GPT-2+) Depth Gradient Stability
// =====================================================================
const prelnState = { depth: 24 };

export function prelnDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div", { class: "gp-preln-body" });

  function draw() {
    const L = prelnState.depth;
    // Representative gradient-norm decay proxy: Post-LN compounds variance dampening across depth without careful warmup,
    // while Pre-LN keeps identity residual shortcut ~1.0 at initialization.
    const postRatio = Math.pow(0.92, L);
    const preRatio = 1 / Math.sqrt(1 + 0.015 * L);

    const bar = (title: string, eqText: string, ratio: number, cls: string, desc: string) =>
      h(
        "div",
        { class: `gp-preln-card ${cls}` },
        h("div", { class: "gp-preln-head" }, h("strong", { text: title }), h("code", { text: eqText })),
        h(
          "div",
          { class: "gp-preln-meter" },
          h("span", { class: "eb-bar" }, h("span", { class: "eb-bar-fill", style: `width:${Math.max(4, Math.round(ratio * 100))}%` })),
          h("span", { class: "eb-num", text: pct(ratio, 0) }),
        ),
        h("p", { class: "sub", text: desc }),
      );

    body.replaceChildren(
      bar(
        T({ tr: "Post-LN (2017 Transformer / GPT-1)", en: "Post-LN (2017 Transformer / GPT-1)" }),
        "xₗ₊₁ = LN(xₗ + F(xₗ))",
        postRatio,
        "is-post",
        T({
          tr: `${L} katmanda gradyan her blokta LN'den geçmek zorundadır: erken katmanlara ulaşan sinyal gücü başlangıçta ≈ %${nf(postRatio * 100, 0)} (uzun warmup şarttır).`,
          en: `Across ${L} layers gradients pass through LN every block: signal reaching early layers starts at ≈ ${nf(postRatio * 100, 0)}% (requires careful warmup).`,
        }),
      ),
      bar(
        T({ tr: "Pre-LN (GPT-2 / GPT-3 / Modern LLM)", en: "Pre-LN (GPT-2 / GPT-3 / Modern LLMs)" }),
        "xₗ₊₁ = xₗ + F(LN(xₗ))",
        preRatio,
        "is-pre",
        T({
          tr: `${L} katmanda bile artık toplama kesintisizdir (∂x_L/∂x_0 = I + …): erken katmanlara ulaşan sinyal gücü ≈ %${nf(preRatio * 100, 0)}, eğitim çok daha kararlıdır.`,
          en: `Even at ${L} layers the identity shortcut stays unobstructed (∂x_L/∂x_0 = I + …): signal strength stays ≈ ${nf(preRatio * 100, 0)}%, stabilizing deep training.`,
        }),
      ),
    );
  }

  const depthSlider = slider(T({ tr: "Katman derinliği (N)", en: "Stack depth (N)" }), {
    min: 2,
    max: 48,
    step: 2,
    value: prelnState.depth,
    format: (v) => String(v),
    onInput: (v) => {
      prelnState.depth = v;
      draw();
    },
  });

  draw();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Derinlik arttıkça ilk katmana ulaşan gradyan sinyali", en: "Gradient signal reaching Layer 1 as depth grows" }),
    }),
    h("div", { class: "eb-tools" }, depthSlider),
    body,
  );
  return host;
}

// =====================================================================
// 5. 3-Stage Lifecycle: Pretraining -> SFT -> Preference Alignment
// =====================================================================
type StageKey = "pretrain" | "sft" | "align";
const lifeState = { stage: "pretrain" as StageKey };

const LIFE_DATA: Record<
  StageKey,
  {
    data: Text;
    loss: Text;
    goal: Text;
    prompt: Text;
    reply: Text;
    verdict: Text;
  }
> = {
  pretrain: {
    data: { tr: "Trilyonlarca token etiketsiz ham metin (kitap, web, kod)", en: "Trillions of unlabelled raw tokens (books, web, code)" },
    loss: { tr: "Tüm token'larda sonraki-token çapraz entropisi", en: "Next-token cross-entropy on every token" },
    goal: {
      tr: "Dil yapısı, akıl yürütme ve bilgi örüntülerini ağırlıklara sıkıştırmak",
      en: "Compress grammar, reasoning and world patterns into weights",
    },
    prompt: {
      tr: "C30 betonun karakteristik basınç dayanımı nedir?",
      en: "What is the characteristic compressive strength of C30 concrete?",
    },
    reply: {
      tr: "C30 betonun karakteristik basınç dayanımı nedir? C35 beton nerede kullanılır? 2. Bölüm: Beton sınıfları ve su/çimento oranı…",
      en: "What is the characteristic compressive strength of C30 concrete? Where is C35 used? Chapter 2: Concrete grades and water-cement ratio…",
    },
    verdict: {
      tr: "Temel GPT soruyu cevaplamak yerine bir sınav kağıdını veya ders kitabını sürdürüyormuş gibi devam eder.",
      en: "Base GPT continues the text as if completing a worksheet or textbook instead of answering you.",
    },
  },
  sft: {
    data: { tr: "On binlerce seçkin Soru–Cevap ve talimat örneği", en: "Tens of thousands of curated Q&A and instruction pairs" },
    loss: {
      tr: "Yalnızca cevap + [SON] token'larında kayıp (soru maskeli)",
      en: "Loss masked to reply + [END] tokens only (prompt masked)",
    },
    goal: {
      tr: "Rol biçimini, doğrudan cevap vermeyi ve nerede duracağını öğretmek",
      en: "Teach assistant format, direct answering and when to stop",
    },
    prompt: {
      tr: "Soru: C30 betonun karakteristik basınç dayanımı nedir?\nCevap:",
      en: "Question: What is the characteristic compressive strength of C30 concrete?\nAnswer:",
    },
    reply: {
      tr: "C30/37 beton sınıfının 28 günlük karakteristik silindir basınç dayanımı f_ck = 30 MPa, küp dayanımı 37 MPa'dır. [SON]",
      en: "For C30/37 concrete, the 28-day characteristic cylinder strength is f_ck = 30 MPa and cube strength is 37 MPa. [END]",
    },
    verdict: {
      tr: "Artık doğrudan cevap verip duruyor — ancak emin olmadığı yeni bir saha değerinde hâlâ özgüvenle uydurabilir.",
      en: "Now it answers concisely and stops — yet on unfamiliar project figures it can still hallucinate confidently.",
    },
  },
  align: {
    data: { tr: "İnsan/ölçüt tercih çiftleri (tercih edilen vs reddedilen cevap)", en: "Preference pairs (chosen vs rejected responses)" },
    loss: { tr: "Ödül / tercih optimizasyonu (RLHF veya DPO)", en: "Reward / preference optimization (RLHF or DPO)" },
    goal: { tr: "Dürüst belirsizlik, güvenlik ve yararlı üslup kazandırmak", en: "Encourage calibrated honesty, helpfulness and safety" },
    prompt: {
      tr: "Soru: K-17 numunesinin ikinci okumasında C30 beton kaç mm yer değiştirdi?",
      en: "Question: How many mm did specimen K-17 move at the second reading?",
    },
    reply: {
      tr: "C30 sınıfı genel dayanımı 30 MPa'dır; ancak K-17 numunesinin ikinci okuma ölçümü bana verilen metinde yer almıyor. Doğru değer için ölçüm fişini paylaşabilir misiniz? [SON]",
      en: "C30 has f_ck = 30 MPa in general, but K-17's second-reading displacement is not in the context provided. Please share the measurement slip to verify it. [END]",
    },
    verdict: {
      tr: "Genel bilgiyi özel saha kaydından ayırıp kanıt yokken çekimser kalmayı öğrenir (Bölüm 11'de RAG ile birleşir).",
      en: "Separates general knowledge from private field records and abstains without evidence (pairing with RAG in Chapter 11).",
    },
  },
};

export function lifecycleDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div", { class: "gp-life-body" });

  function paint() {
    const d = LIFE_DATA[lifeState.stage];
    const preToks = [
      { tr: "Soru:", en: "Question:" },
      { tr: "C30", en: "C30" },
      { tr: "dayanımı", en: "strength" },
      { tr: "nedir?", en: "what is it?" },
      { tr: "30", en: "30" },
      { tr: "MPa", en: "MPa" },
    ];
    const sftMaskToks = [
      { tr: "Soru:", en: "Question:" },
      { tr: "C30", en: "C30" },
      { tr: "nedir?", en: "what is it?" },
      { tr: "Cevap:", en: "Answer:" },
    ];
    const sftActiveToks = [
      { tr: "f_ck = 30 MPa", en: "f_ck = 30 MPa" },
      { tr: "[SON]", en: "[END]" },
    ];
    const gradActive = T({ tr: "∇ aktif", en: "∇ active" });
    const gradStrip =
      lifeState.stage === "pretrain"
        ? h(
            "div",
            { class: "rag-chunk-list" },
            ...preToks.map((tok) => h("span", { class: "yo-qchip is-kept", text: `${T(tok)} · ${gradActive}` })),
          )
        : lifeState.stage === "sft"
          ? h(
              "div",
              { class: "rag-chunk-list" },
              ...sftMaskToks.map((tok) => h("span", { class: "yo-qchip is-wait", text: `${T(tok)} · mask (−100)` })),
              ...sftActiveToks.map((tok) => h("span", { class: "yo-qchip is-kept", text: `${T(tok)} · ${gradActive}` })),
            )
          : h(
              "div",
              { class: "rag-chunk-list" },
              h("span", {
                class: "yo-qchip is-kept",
                text: T({ tr: "✓ Tercih edilen (dürüst çekimserlik) ↑ +∇", en: "✓ Preferred (honest abstention) ↑ +∇" }),
              }),
              h("span", {
                class: "yo-qchip is-drop-now",
                text: T({ tr: "✕ Reddedilen (uydurma sayı) ↓ −∇", en: "✕ Rejected (hallucinated figure) ↓ −∇" }),
              }),
            );
    body.replaceChildren(
      h(
        "dl",
        { class: "gp-life-meta" },
        h("dt", { text: T({ tr: "Veri", en: "Data" }) }),
        h("dd", { text: T(d.data) }),
        h("dt", { text: T({ tr: "Kayıp", en: "Loss" }) }),
        h("dd", { text: T(d.loss) }),
        h("dt", { text: T({ tr: "Hedef", en: "Goal" }) }),
        h("dd", { text: T(d.goal) }),
      ),
      gradStrip,
      h(
        "div",
        { class: "gp-life-chat" },
        h(
          "div",
          { class: "gp-life-msg user" },
          h("span", { class: "gp-role", text: T({ tr: "Girdi", en: "Input" }) }),
          h("p", { text: T(d.prompt) }),
        ),
        h(
          "div",
          { class: "gp-life-msg model" },
          h("span", { class: "gp-role", text: T({ tr: "Model çıktısı", en: "Model output" }) }),
          h("p", { text: T(d.reply) }),
        ),
      ),
      h("p", { class: "rq-readout", role: "status", text: T(d.verdict) }),
    );
  }

  const chooser = seg<StageKey>(
    [
      ["pretrain", T({ tr: "1. Ön Eğitim", en: "1. Pretraining" })],
      ["sft", T({ tr: "2. SFT (Sohbet)", en: "2. SFT (Chat)" })],
      ["align", T({ tr: "3. Hizalama (RLHF/DPO)", en: "3. Alignment (RLHF/DPO)" })],
    ],
    lifeState.stage,
    T({ tr: "Eğitim evresi", en: "Training stage" }),
    (v) => {
      lifeState.stage = v;
      paint();
    },
  );

  paint();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Temel GPT'den güvenilir asistana: 3 eğitim evresi", en: "From base GPT to reliable assistant: 3 training stages" }),
    }),
    chooser,
    body,
  );
  return host;
}

// =====================================================================
// 6. Parallel Training vs Sequential Inference (KV-Cache)
// =====================================================================
const kvState = { t: 5, cache: true };

export function kvCacheDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div", { class: "gp-kv-body" });

  function paint() {
    const n = kvState.t;
    const naiveOps = (n * (n + 1)) / 2;
    const cacheOps = n;
    const savedPct = Math.round((1 - cacheOps / Math.max(1, naiveOps)) * 100);

    const rows = Array.from({ length: n }, (_, step) => {
      const len = step + 1;
      return h(
        "div",
        { class: "gp-kv-row" },
        h("span", { class: "gp-kv-step", text: `t=${len}` }),
        h(
          "div",
          { class: "gp-kv-cells" },
          ...Array.from({ length: len }, (_, j) => {
            const cached = kvState.cache && j < step;
            return h("span", {
              class: `gp-kv-cell ${cached ? "cached" : "fresh"}`,
              text: cached ? "KV" : "QKV",
              title: cached
                ? T({ tr: "Önbellekten okundu (yeniden hesaplanmadı)", en: "Reused from KV-cache (no recompute)" })
                : T({ tr: "Bu adımda yeniden hesaplandı", en: "Computed at this step" }),
            });
          }),
        ),
      );
    });

    body.replaceChildren(
      h("div", { class: "gp-kv-grid" }, ...rows),
      h("p", {
        class: "rq-readout",
        role: "status",
        text: kvState.cache
          ? T({
              tr: `KV-Cache AÇIK: ${n} token üretmek için yalnızca ${cacheOps} kez QKV hesaplandı; geçmiş ${naiveOps - cacheOps} K/V vektörü bellekten okundu (%${savedPct} tasarruf).`,
              en: `KV-Cache ON: generating ${n} tokens computes QKV only ${cacheOps} times; ${naiveOps - cacheOps} past K/V projections are reused (${savedPct}% saved).`,
            })
          : T({
              tr: `KV-Cache KAPALI: Her yeni token'da tüm geçmiş baştan geçirildi — toplam 1 + 2 + … + ${n} = ${naiveOps} token geçişi (O(T²)).`,
              en: `KV-Cache OFF: every new token recomputes the entire prefix — 1 + 2 + … + ${n} = ${naiveOps} token passes (O(T²)).`,
            }),
      }),
    );
  }

  const modeSeg = seg<"on" | "off">(
    [
      ["on", T({ tr: "KV-Cache açık (O(T))", en: "KV-Cache on (O(T))" })],
      ["off", T({ tr: "Önbelleksiz (O(T²))", en: "No cache (O(T²))" })],
    ],
    kvState.cache ? "on" : "off",
    T({ tr: "Üretim modu", en: "Inference mode" }),
    (v) => {
      kvState.cache = v === "on";
      paint();
    },
  );
  const lenSlider = slider(T({ tr: "Üretilen token sayısı T", en: "Generated tokens T" }), {
    min: 3,
    max: 10,
    step: 1,
    value: kvState.t,
    format: (v) => String(v),
    onInput: (v) => {
      kvState.t = v;
      paint();
    },
  });

  paint();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Üretimde KV-Cache neden hız kazandırır?", en: "Why KV-Cache speeds up generation" }),
    }),
    h("div", { class: "eb-tools" }, modeSeg, lenSlider),
    body,
  );
  return host;
}

// =====================================================================
// 7. Modern GPT Evolution (RoPE, RMSNorm, SwiGLU, GQA) & Scaling/ICL
// =====================================================================
type ModernTab = "arch" | "scaling" | "icl";
const modernState: { tab: ModernTab; kvRatio: number } = { tab: "arch", kvRatio: 4 };

export function modernGptDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div", { class: "gp-modern-body" });

  function paint() {
    if (modernState.tab === "arch") {
      const rows: [Text, Text, Text, Text][] = [
        [
          { tr: "Konum", en: "Position" },
          { tr: "Mutlak sinüs / öğrenilen P", en: "Absolute sin / learned P" },
          { tr: "RoPE (dönen konum)", en: "RoPE (rotary)" },
          { tr: "q ve k'yi açıyla döndürür; uzun bağlama kolay geneller", en: "Rotates q and k; generalizes cleanly to long context" },
        ],
        [
          { tr: "Normalizasyon", en: "Norm" },
          { tr: "LayerNorm (ortalama + varyans)", en: "LayerNorm (mean + var)" },
          { tr: "RMSNorm (yalnız karekök)", en: "RMSNorm (RMS only)" },
          { tr: "Ortalama çıkarmadan aynı kararlılık, daha hızlı çekirdek", en: "Skips mean subtraction — same stability, faster kernel" },
        ],
        [
          { tr: "FFN Aktivasyonu", en: "FFN" },
          { tr: "GELU (d → 4d → d)", en: "GELU (d → 4d → d)" },
          { tr: "SwiGLU (kapılı çift yol)", en: "SwiGLU (gated)" },
          { tr: "Bilgiyi kapıyla süzer; aynı bütçede daha düşük kayıp", en: "Multiplicative gating yields lower loss per FLOP" },
        ],
        [
          { tr: "KV-Cache / Dikkat", en: "Attention / KV" },
          { tr: "MHA (her Q'ya ayrı K, V)", en: "MHA (separate K, V per Q)" },
          { tr: "GQA / MQA (paylaşımlı K, V)", en: "GQA / MQA (shared K, V)" },
          {
            tr: "4–8 Q kafası tek K, V paylaşır → KV-Cache VRAM 4–8× düşer",
            en: "4–8 Q heads share one K, V → 4–8× smaller KV-Cache VRAM",
          },
        ],
      ];
      const table = h(
        "table",
        { class: "yo-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: T({ tr: "Parça", en: "Part" }) }),
            h("th", { scope: "col", text: "GPT-2 (2019)" }),
            h("th", { scope: "col", text: T({ tr: "Modern GPT", en: "Modern GPT" }) }),
            h("th", { scope: "col", text: T({ tr: "Neden değişti?", en: "Why it changed" }) }),
          ),
        ),
        h(
          "tbody",
          {},
          ...rows.map(([part, oldV, newV, why]) =>
            h(
              "tr",
              {},
              h("th", { scope: "row", text: T(part) }),
              h("td", { text: T(oldV) }),
              h("td", {}, h("strong", { text: T(newV) })),
              h("td", { text: T(why) }),
            ),
          ),
        ),
      );
      const kvSl = slider(T({ tr: "GQA paylaşım oranı (Q/KV kafa oranı)", en: "GQA sharing ratio (Q/KV heads)" }), {
        min: 1,
        max: 8,
        step: 1,
        value: modernState.kvRatio,
        format: (v) => (v === 1 ? "1× (MHA)" : `${v}× (GQA)`),
        onInput: (v) => {
          modernState.kvRatio = v;
          paint();
        },
      });
      const baseMB = 1024;
      const gqaMB = baseMB / modernState.kvRatio;
      body.replaceChildren(
        h("div", { class: "yo-table-wrap" }, table),
        kvSl,
        h("p", {
          class: "rq-readout",
          role: "status",
          text: T({
            tr: `Örnek 8K bağlamda MHA KV-Cache'i ${baseMB} MB iken ${modernState.kvRatio}× GQA bunu ${nf(gqaMB, 0)} MB'a indirir (%${Math.round((1 - 1 / modernState.kvRatio) * 100)} VRAM tasarrufu).`,
            en: `At an 8K context where MHA KV-Cache needs ${baseMB} MB, ${modernState.kvRatio}× GQA shrinks it to ${nf(gqaMB, 0)} MB (${Math.round((1 - 1 / modernState.kvRatio) * 100)}% VRAM saved).`,
          }),
        }),
      );
    } else if (modernState.tab === "scaling") {
      const rows: [string, string, string, Text][] = [
        ["GPT-3 (2020)", "175B", "300B", { tr: "Veri az (D/N ≈ 1,7) → eksik eğitilmiş", en: "Under-trained (D/N ≈ 1.7)" }],
        [
          "Chinchilla (2022)",
          "70B",
          T({ tr: "1,4T", en: "1.4T" }),
          { tr: "Hesap-optimal denge (D/N = 20) → GPT-3'ü yener", en: "Compute-optimal (D/N = 20) → beats larger models" },
        ],
        [
          "Llama-3 8B (2024)",
          "8B",
          "15T",
          { tr: "Çıkarım-optimal (D/N ≈ 1.875) → küçük ve hızlı", en: "Inference-optimal (D/N ≈ 1,875) → small & fast" },
        ],
      ];
      // Compact Chinchilla IsoFLOP log-log curve SVG (C1, C2, C3 fixed compute budgets)
      const isoW = 440;
      const isoH = 136;
      const isoSvg = svg("svg", {
        viewBox: `0 0 ${isoW} ${isoH}`,
        class: "tf-align-svg",
        role: "img",
        "aria-label": T({ tr: "Chinchilla IsoFLOP log-log ölçekleme eğrileri", en: "Chinchilla IsoFLOP log-log scaling curves" }),
      });
      isoSvg.append(svg("line", { x1: 36, y1: 112, x2: isoW - 14, y2: 112, stroke: "var(--grid)" }));
      isoSvg.append(svg("line", { x1: 36, y1: 14, x2: 36, y2: 112, stroke: "var(--grid)" }));
      const curves = [
        { label: "C₁ (10²⁰)", cx: 120, cy: 52, color: "var(--series-2)" },
        { label: "C₂ (10²¹)", cx: 215, cy: 70, color: "var(--series-1)" },
        { label: "C₃ (10²²)", cx: 320, cy: 88, color: "var(--series-3)" },
      ];
      // Optimal D ≈ 20N ridge connecting the U-curve minima
      isoSvg.append(
        svg("line", {
          x1: 80,
          y1: 45,
          x2: 370,
          y2: 96,
          stroke: "var(--accent)",
          "stroke-dasharray": "4 3",
          "stroke-width": 1.6,
        }),
      );
      for (const c of curves) {
        const pts: string[] = [];
        for (let dx = -68; dx <= 68; dx += 8) {
          const x = c.cx + dx;
          const y = c.cy - (dx * dx) / 140;
          if (x >= 40 && x <= isoW - 18 && y >= 16) pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        }
        isoSvg.append(svg("polyline", { points: pts.join(" "), fill: "none", stroke: c.color, "stroke-width": 2 }));
        isoSvg.append(svg("circle", { cx: c.cx, cy: c.cy, r: 4, fill: c.color }));
        isoSvg.append(svgText(c.cx, c.cy - 18, c.label, "tick", "middle"));
      }
      isoSvg.append(svgText(365, 106, "D ≈ 20N", "tick", "end"));
      isoSvg.append(svgText(isoW / 2, 128, T({ tr: "Parametre sayısı N (log ölçek)", en: "Parameters N (log scale)" }), "tick", "middle"));
      isoSvg.append(svgText(6, 22, T({ tr: "Kayıp", en: "Loss" }), "tick"));

      body.replaceChildren(
        isoSvg,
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
                h("th", { scope: "col", text: "Model" }),
                h("th", { scope: "col", text: T({ tr: "Parametre (N)", en: "Params (N)" }) }),
                h("th", { scope: "col", text: T({ tr: "Token (D)", en: "Tokens (D)" }) }),
                h("th", { scope: "col", text: T({ tr: "Strateji", en: "Regime" }) }),
              ),
            ),
            h(
              "tbody",
              {},
              ...rows.map(([m, n, d, s]) =>
                h("tr", {}, h("th", { scope: "row", text: m }), h("td", { text: n }), h("td", { text: d }), h("td", { text: T(s) })),
              ),
            ),
          ),
        ),
        h("p", {
          class: "rq-readout",
          role: "status",
          text: T({
            tr: "Kural: Eğitim hesabı C ≈ 6ND FLOP. Chinchilla sabit eğitim bütçesinde D ≈ 20N önerir; üretimde milyonlarca sorguya yanıt veren küçük modeller ise (Llama-3 8B gibi) kasıtlı olarak çok daha fazla token'la (aşırı eğitim) beslenir.",
            en: "Rule of thumb: training compute C ≈ 6ND FLOPs. Chinchilla recommends D ≈ 20N for a fixed training budget, while small serving models (like Llama-3 8B) intentionally over-train on far more tokens to stay cheap at inference.",
          }),
        }),
      );
    } else {
      body.replaceChildren(
        h(
          "div",
          { class: "in-model" },
          h("strong", { text: T({ tr: "Zero-shot (0 örnek): ", en: "Zero-shot (0 examples): " }) }),
          h("code", { text: T({ tr: "“C30 → fck = ?”", en: "“C30 → fck = ?”" }) }),
          " — ",
          T({ tr: "Model biçimi tahmin etmek zorunda kalır.", en: "The model has to guess the output format." }),
        ),
        h(
          "div",
          { class: "in-model" },
          h("strong", { text: T({ tr: "Few-shot (bağlam içi öğrenme): ", en: "Few-shot (in-context learning): " }) }),
          h("code", { text: T({ tr: "“C25 → 25 MPa | C30 → 30 MPa | C35 →”", en: "“C25 → 25 MPa | C30 → 30 MPa | C35 →”" }) }),
          " — ",
          T({
            tr: "Tek bir ağırlık bile güncellenmez! Tümevarım kafaları (Katmanlar sekmesi) önceki desenleri bağlamdan okuyup sonraki token dağılımını “35 MPa”ya odaklar.",
            en: "Not a single weight changes! Induction heads (Layers tab) match the earlier pattern inside the prompt and focus next-token probability onto “35 MPa”.",
          }),
        ),
      );
    }
  }

  const modeSeg = seg<ModernTab>(
    [
      ["arch", T({ tr: "RoPE · RMSNorm · SwiGLU · GQA", en: "RoPE · RMSNorm · SwiGLU · GQA" })],
      ["scaling", T({ tr: "Ölçekleme (Chinchilla)", en: "Scaling (Chinchilla)" })],
      ["icl", T({ tr: "Bağlam İçi Öğrenme", en: "In-Context Learning" })],
    ],
    modernState.tab,
    T({ tr: "Modern GPT görünümü", en: "Modern GPT view" }),
    (v) => {
      modernState.tab = v;
      paint();
    },
  );

  paint();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "GPT-2'den günümüz büyük dil modellerine köprü", en: "Bridge from GPT-2 to modern LLMs" }),
    }),
    h("div", { class: "eb-tools" }, modeSeg),
    body,
  );
  return host;
}
