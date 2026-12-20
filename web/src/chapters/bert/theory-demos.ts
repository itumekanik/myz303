/**
 * Interactive animated demos for Chapter 10 (BERT) Theory sections 2–6:
 * - bidirectionalDemo: Full T×T bidirectional attention vs GPT's lower-triangular mask on right-context disambiguation
 * - mlmCorruptDemo: Interactive 15% selection -> 80% [MASK] / 10% random / 10% unchanged simulator
 * - bertLoopDemo: Animated 6-phase single MLM training step showing masked-only loss & bidirectional gradients
 * - segmentDemo: 3-part embeddings (Token + Segment A/B + Position) and NSP -> RoBERTa
 * - finetuneHeadsDemo: One pretrained BERT body -> 4 task heads (CLS, NER, Extractive QA, Dense RAG Search)
 */
import { h, svg, svgText } from "../../shared/core.js";
import type { Text } from "../../shared/chapters.ts";
import { nf, pct, seg, T } from "./page.ts";

// =====================================================================
// 2. Full T×T Bidirectional Attention vs Causal Mask
// =====================================================================
const bidirState = { mode: "bert" as "bert" | "gpt", pair: 0 as 0 | 1 };

const BIDIR_PAIRS: { tokens: { tr: string[]; en: string[] }; maskIdx: number; answer: Text; rightCue: Text }[] = [
  {
    tokens: {
      tr: ["[CLS]", "yapı", "[MASK]", "yüküne", "güvenle", "dayanır", "[SEP]"],
      en: ["[CLS]", "frame", "resists", "[MASK]", "load", "safely", "[SEP]"],
    },
    maskIdx: 2,
    answer: { tr: "deprem", en: "seismic" },
    rightCue: { tr: "yüküne", en: "load" },
  },
  {
    tokens: {
      tr: ["[CLS]", "yapı", "[MASK]", "suyuna", "güvenle", "dayanır", "[SEP]"],
      en: ["[CLS]", "frame", "resists", "[MASK]", "water", "safely", "[SEP]"],
    },
    maskIdx: 2,
    answer: { tr: "yeraltı", en: "ground" },
    rightCue: { tr: "suyuna", en: "water" },
  },
];

export function bidirectionalDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div");

  function paint() {
    const lang = T({ tr: "tr", en: "en" }) === "tr" ? "tr" : "en";
    const p = BIDIR_PAIRS[bidirState.pair];
    const toks = p.tokens[lang];
    const maskIdx = lang === "tr" ? 2 : 3;
    const isBert = bidirState.mode === "bert";

    const chips = h(
      "div",
      { class: "tf-tokens bt-context-strip" },
      ...toks.map((tk, j) => {
        const visible = isBert || j <= maskIdx;
        const isMask = j === maskIdx;
        const isRight = j > maskIdx;
        return h("span", {
          class: `tf-tok ${isMask ? "gp-tok-target" : visible ? (isRight ? "bt-tok-right" : "gp-tok-past") : "gp-tok-future"}`,
          text: isMask ? "[MASK]" : visible ? tk : "•••",
        });
      }),
    );

    const matrix = h(
      "table",
      { class: "gp-mask-table", "aria-label": T({ tr: "Dikkat görünürlük matrisi", en: "Attention visibility matrix" }) },
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          h("th", { text: "Q \\ K" }),
          ...toks.map((tk, j) => h("th", { class: isBert || j <= maskIdx ? "open" : "closed", text: tk })),
        ),
      ),
      h(
        "tbody",
        {},
        ...toks.map((rowTok, i) =>
          h(
            "tr",
            { class: i === maskIdx ? "active-row" : "" },
            h("th", { scope: "row", text: rowTok }),
            ...toks.map((_, j) => {
              const allowed = isBert || j <= i;
              const isFocus = i === maskIdx;
              const isRightFocus = isFocus && j > maskIdx && allowed;
              return h("td", {
                class: `gp-mask-cell ${allowed ? "allowed" : "masked"} ${isFocus ? "focus" : ""} ${isRightFocus ? "bt-right-cell" : ""}`,
                text: allowed ? (isFocus ? (j > maskIdx ? "←" : j < maskIdx ? "→" : "★") : "•") : "−∞",
              });
            }),
          ),
        ),
      ),
    );

    const openCount = isBert ? toks.length * toks.length : (toks.length * (toks.length + 1)) / 2;
    const readout = h("p", {
      class: "rq-readout",
      role: "status",
      text: isBert
        ? T({
            tr: `BERT (çift yönlü, ${openCount}/${toks.length * toks.length} hücre açık): [MASK] hem soldaki bağlamı hem sağdaki “${p.rightCue.tr}” ipucunu görerek cevabın “${p.answer.tr}” olduğunu anlar.`,
            en: `BERT (bidirectional, ${openCount}/${toks.length * toks.length} cells open): [MASK] sees both left context and the right cue “${p.rightCue.en}” to deduce “${p.answer.en}”.`,
          })
        : T({
            tr: `GPT (nedensel, ${openCount}/${toks.length * toks.length} hücre açık): Sağdaki “${p.rightCue.tr}” kelimesi −∞ ile gizli! İki cümlenin sol öneki bire bir aynı olduğundan model “deprem” ile “yeraltı” arasında yazı-tura atar.`,
            en: `GPT (causal, ${openCount}/${toks.length * toks.length} cells open): “${p.rightCue.en}” on the right is hidden by −∞! Both sentences share the exact same left prefix, leaving the model blind between “seismic” and “ground”.`,
          }),
    });

    body.replaceChildren(chips, h("div", { class: "yo-table-wrap" }, matrix), readout);
  }

  const modeSeg = seg<"bert" | "gpt">(
    [
      ["bert", T({ tr: "BERT (Çift yönlü · T × T)", en: "BERT (Bidirectional · T × T)" })],
      ["gpt", T({ tr: "GPT (Tek yönlü · j ≤ t)", en: "GPT (Causal · j ≤ t)" })],
    ],
    bidirState.mode,
    T({ tr: "Dikkat modu", en: "Attention mode" }),
    (v) => {
      bidirState.mode = v;
      paint();
    },
  );

  const pairSeg = seg<"0" | "1">(
    [
      ["0", T({ tr: "Cümle A (… yüküne)", en: "Sentence A (… load)" })],
      ["1", T({ tr: "Cümle B (… suyuna)", en: "Sentence B (… water)" })],
    ],
    String(bidirState.pair) as "0" | "1",
    T({ tr: "Örnek cümle", en: "Example sentence" }),
    (v) => {
      bidirState.pair = Number(v) as 0 | 1;
      paint();
    },
  );

  paint();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Sağ bağlam olmadan çözülemeyen boşluk: BERT vs GPT", en: "A blank that requires right context: BERT vs GPT" }),
    }),
    h("div", { class: "eb-tools" }, modeSeg, pairSeg),
    body,
  );
  return host;
}

// =====================================================================
// 3. MLM 15% Selection & 80 / 10 / 10 Rule Simulator
// =====================================================================
const MLM_SENT_TR = [
  "[CLS]",
  "Betonarme",
  "kirişte",
  "çekme",
  "kuvvetini",
  "donatı",
  "taşır",
  ",",
  "beton",
  "ise",
  "basınç",
  "bölgesinde",
  "çalışır",
  ".",
  "[SEP]",
];
const MLM_SENT_EN = [
  "[CLS]",
  "In",
  "a",
  "concrete",
  "beam",
  "rebar",
  "carries",
  "tension",
  "while",
  "concrete",
  "handles",
  "compression",
  "loads",
  ".",
  "[SEP]",
];
const RANDOM_POOL_TR = ["debi", "asfalt", "harita", "otobüs"];
const RANDOM_POOL_EN = ["canal", "asphalt", "survey", "traffic"];

interface MlmSlot {
  idx: number;
  kind: "mask" | "random" | "keep";
  shown: string;
}

const mlmState = { policy: "80-10-10" as "80-10-10" | "100-mask", roll: 0 };

const PRESET_ROLLS: { idx: number; kind: "mask" | "random" | "keep"; randPick: number }[][] = [
  [
    { idx: 3, kind: "mask", randPick: 0 },
    { idx: 10, kind: "mask", randPick: 1 },
  ],
  [
    { idx: 5, kind: "mask", randPick: 0 },
    { idx: 11, kind: "random", randPick: 2 },
  ],
  [
    { idx: 2, kind: "keep", randPick: 0 },
    { idx: 6, kind: "mask", randPick: 3 },
  ],
  [
    { idx: 4, kind: "mask", randPick: 1 },
    { idx: 9, kind: "random", randPick: 0 },
    { idx: 12, kind: "keep", randPick: 2 },
  ],
];

export function mlmCorruptDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div");

  function paint() {
    const lang = T({ tr: "tr", en: "en" }) === "tr" ? "tr" : "en";
    const toks = lang === "tr" ? MLM_SENT_TR : MLM_SENT_EN;
    const pool = lang === "tr" ? RANDOM_POOL_TR : RANDOM_POOL_EN;
    const picked = PRESET_ROLLS[mlmState.roll % PRESET_ROLLS.length];
    const slotMap = new Map<number, MlmSlot>();
    for (const p of picked) {
      const kind = mlmState.policy === "100-mask" ? "mask" : p.kind;
      const shown = kind === "mask" ? "[MASK]" : kind === "random" ? pool[p.randPick % pool.length] : toks[p.idx];
      slotMap.set(p.idx, { idx: p.idx, kind, shown });
    }

    const row = h(
      "div",
      { class: "bt-mlm-tokens" },
      ...toks.map((orig, i) => {
        const slot = slotMap.get(i);
        const cls = slot ? `bt-mlm-${slot.kind}` : "bt-mlm-unmasked";
        return h(
          "div",
          { class: `bt-mlm-col ${cls}` },
          h("span", { class: "tf-tok", text: slot ? slot.shown : orig }),
          h("span", {
            class: "bt-mlm-tag",
            text: slot ? `${T({ tr: "Hedef:", en: "Target:" })} ${orig}` : T({ tr: "kayıp=0", en: "loss=0" }),
          }),
        );
      }),
    );

    const readout = h("p", {
      class: "rq-readout",
      role: "status",
      text:
        mlmState.policy === "80-10-10"
          ? T({
              tr: `80/10/10 kuralı: ${toks.length - 2} kelimenin ${picked.length} tanesi (%${Math.round((picked.length / (toks.length - 2)) * 100)}) kayba seçildi. Mor = %80 [MASK], Turuncu = %10 rastgele bozma, Yeşil = %10 dokunulmayan. Geri kalanların kayıp ağırlığı 0'dır!`,
              en: `80/10/10 rule: ${picked.length} of ${toks.length - 2} content tokens (${Math.round((picked.length / (toks.length - 2)) * 100)}%) enter the loss. Purple = 80% [MASK], Orange = 10% random word, Green = 10% kept unchanged. All other tokens have loss weight 0!`,
            })
          : T({
              tr: "%100 [MASK] riski: Model yalnızca [MASK] konumu için güçlü vektör üretmeye odaklanır; ince ayarda hiç [MASK] görmediği normal kelimelerde temsiller zayıflar.",
              en: "100% [MASK] risk: the model focuses representation quality only on [MASK] slots, creating a mismatch during fine-tuning when [MASK] never appears.",
            }),
    });

    body.replaceChildren(row, readout);
  }

  const rollBtn = h("button", {
    type: "button",
    class: "btn small primary",
    text: T({ tr: "🎲 Yeni maskeleme örneği", en: "🎲 Roll new mask sample" }),
  });
  rollBtn.addEventListener("click", () => {
    mlmState.roll = (mlmState.roll + 1) % PRESET_ROLLS.length;
    paint();
  });

  const polSeg = seg<"80-10-10" | "100-mask">(
    [
      ["80-10-10", T({ tr: "BERT 80/10/10 kuralı", en: "BERT 80/10/10 rule" })],
      ["100-mask", T({ tr: "Sadece %100 [MASK]", en: "100% [MASK] only" })],
    ],
    mlmState.policy,
    T({ tr: "Maskeleme politikası", en: "Masking policy" }),
    (v) => {
      mlmState.policy = v;
      paint();
    },
  );

  paint();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({
        tr: "MLM: %15 seçim → %80 [MASK] / %10 rastgele / %10 aynı",
        en: "MLM: 15% selection → 80% [MASK] / 10% random / 10% unchanged",
      }),
    }),
    h("div", { class: "eb-tools" }, rollBtn, polSeg),
    body,
  );
  return host;
}

// =====================================================================
// 4. Animated 6-Phase Single BERT MLM Training Step
// =====================================================================
interface BertPhaseSpec {
  label: Text;
  dir: "fwd" | "loss" | "bwd" | "opt";
  title: Text;
  formula: Text;
  body: Text;
  bars: { tok: Text; p: number; grad: number; isTarget?: boolean }[];
}

const B_GROUND: Text = { tr: "yeraltı", en: "ground" };
const B_SEISMIC: Text = { tr: "deprem", en: "seismic" };
const B_PRESSURE: Text = { tr: "basınç", en: "pressure" };
const B_VERTICAL: Text = { tr: "düşey", en: "vertical" };

const BERT_LOOP_PHASES: BertPhaseSpec[] = [
  {
    label: { tr: "1. 3'lü Gömme", en: "1. 3-Part Emb" },
    dir: "fwd",
    title: { tr: "Faz 1 — Token + Segment + Konum Toplamı", en: "Phase 1 — Token + Segment + Position Sum" },
    formula: { tr: "x₀ = E[id] + S[seg] + P[t]  ([MASK] konumu t=2)", en: "x₀ = E[id] + S[seg] + P[t]  ([MASK] at t=3)" },
    body: {
      tr: "[CLS], sol kelimeler, [MASK] ve sağdaki “suyuna” kelimesi gömme vektörlerine çevrilip aynı anda Kodlayıcıya girer.",
      en: "[CLS], left tokens, [MASK], and right context “water” are embedded and fed into the Encoder simultaneously.",
    },
    bars: [
      { tok: B_GROUND, p: 0.16, grad: 0, isTarget: true },
      { tok: B_SEISMIC, p: 0.28, grad: 0 },
      { tok: B_PRESSURE, p: 0.19, grad: 0 },
      { tok: B_VERTICAL, p: 0.15, grad: 0 },
    ],
  },
  {
    label: { tr: "2. Çift Yönlü Dikkat", en: "2. Bi-Attention" },
    dir: "fwd",
    title: { tr: "Faz 2 — Tam T × T Çift Yönlü Öz-Dikkat", en: "Phase 2 — Full T × T Bidirectional Self-Attention" },
    formula: { tr: "A = softmax(Q·Kᵀ / √dₕ)  (maske YOK!)", en: "A = softmax(Q·Kᵀ / √dₕ)  (NO causal mask!)" },
    body: {
      tr: "[MASK] konumu soldaki “yapı”dan %34, sağdaki “suyuna” kelimesinden %52 ağırlık toplayarak bağlamı iki yandan birleştirir!",
      en: "The [MASK] position pulls 34% attention from left context and 52% from right cue “water”, fusing both sides at once!",
    },
    bars: [
      { tok: B_GROUND, p: 0.24, grad: 0, isTarget: true },
      { tok: B_SEISMIC, p: 0.25, grad: 0 },
      { tok: B_PRESSURE, p: 0.17, grad: 0 },
      { tok: B_VERTICAL, p: 0.14, grad: 0 },
    ],
  },
  {
    label: { tr: "3. FFN (GELU)", en: "3. FFN (GELU)" },
    dir: "fwd",
    title: { tr: "Faz 3 — Konum Bazlı FFN (GELU) ve Artık Toplama", en: "Phase 3 — Position-wise FFN (GELU) & Residual" },
    formula: { tr: "x ← x + W₂ · GELU(W₁ · LN(x) + b₁) + b₂", en: "x ← x + W₂ · GELU(W₁ · LN(x) + b₁) + b₂" },
    body: {
      tr: "Her token'ın iki yandan topladığı bağlam vektörü FFN içinde 4× genişletilip GELU ile işlenir.",
      en: "Each token's bidirectional summary expands 4× through GELU inside the FFN and adds back to the stream.",
    },
    bars: [
      { tok: B_GROUND, p: 0.24, grad: 0, isTarget: true },
      { tok: B_SEISMIC, p: 0.25, grad: 0 },
      { tok: B_PRESSURE, p: 0.17, grad: 0 },
      { tok: B_VERTICAL, p: 0.14, grad: 0 },
    ],
  },
  {
    label: { tr: "4. MLM Kaybı", en: "4. MLM Loss" },
    dir: "loss",
    title: {
      tr: "Faz 4 — Yalnız [MASK] Konumunda Çapraz Entropi (Diğerleri = 0)",
      en: "Phase 4 — Cross-Entropy ONLY at [MASK] (Others = 0)",
    },
    formula: {
      tr: "L_MLM = −ln p(yeraltı) = 1,43 nat  (görünür token ağırlığı = 0)",
      en: "L_MLM = −ln p(ground) = 1.43 nats  (unmasked weight = 0)",
    },
    body: {
      tr: "Görünür kelimelerden kayıp hesaplanmaz; yalnızca [MASK] konumunun son vektörü Eᵀ ile çarpılıp gerçek kelime “yeraltı” için puanlanır.",
      en: "Visible tokens contribute zero loss; only the [MASK] vector projects via Eᵀ to score the true hidden word “ground”.",
    },
    bars: [
      { tok: B_GROUND, p: 0.24, grad: 0, isTarget: true },
      { tok: B_SEISMIC, p: 0.25, grad: 0 },
      { tok: B_PRESSURE, p: 0.17, grad: 0 },
      { tok: B_VERTICAL, p: 0.14, grad: 0 },
    ],
  },
  {
    label: { tr: "5. İki Yana Backprop", en: "5. Bi-Backprop" },
    dir: "bwd",
    title: { tr: "Faz 5 — Geri Yayılım Hem Sola Hem Sağa Akar!", en: "Phase 5 — Gradients Flow Both Left AND Right!" },
    formula: {
      tr: "∂L/∂z_yeraltı = −0,76 ↑  ⇒  ∇E[yapı] ≠ 0 ve ∇E[suyuna] ≠ 0!",
      en: "∂L/∂z_ground = −0.76 ↑  ⇒  ∇E[frame] ≠ 0 AND ∇E[water] ≠ 0!",
    },
    body: {
      tr: "Kayıp tek bir [MASK] konumundan doğsa bile çift yönlü dikkat sayesinde gradyan hem soldaki hem sağdaki komşu kelimelerin gömme ve anahtar ağırlıklarını günceller!",
      en: "Even though loss arises only at [MASK], bidirectional attention routes gradients back into BOTH left and right neighbour weights!",
    },
    bars: [
      { tok: B_GROUND, p: 0.24, grad: -0.76, isTarget: true },
      { tok: B_SEISMIC, p: 0.25, grad: 0.25 },
      { tok: B_PRESSURE, p: 0.17, grad: 0.17 },
      { tok: B_VERTICAL, p: 0.14, grad: 0.14 },
    ],
  },
  {
    label: { tr: "6. AdamW Adımı", en: "6. AdamW Step" },
    dir: "opt",
    title: { tr: "Faz 6 — Kırpma + AdamW ve Keskinleşen Tahmin", en: "Phase 6 — Clipping + AdamW & Sharper Prediction" },
    formula: { tr: "‖g‖₂ ≤ 1,0  ⇒  W ← AdamW(W, g, η)", en: "‖g‖₂ ≤ 1.0  ⇒  W ← AdamW(W, g, η)" },
    body: {
      tr: "AdamW güncellemesinin ardından [MASK] konumu sağdaki “suyuna” ipucuna daha güçlü bağlanır ve “yeraltı” olasılığı belirgin biçimde yükselir.",
      en: "After AdamW updates every block, [MASK] attends even more sharply to “water” and “ground” jumps to rank #1.",
    },
    bars: [
      { tok: B_GROUND, p: 0.44, grad: 0, isTarget: true },
      { tok: B_SEISMIC, p: 0.19, grad: 0 },
      { tok: B_PRESSURE, p: 0.13, grad: 0 },
      { tok: B_VERTICAL, p: 0.1, grad: 0 },
    ],
  },
];

const bLoopState = { idx: 0 };

export function bertLoopDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  function paint() {
    const phase = BERT_LOOP_PHASES[bLoopState.idx];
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
        bLoopState.idx = (bLoopState.idx + 1) % BERT_LOOP_PHASES.length;
        paint();
      }, 1450);
      paint();
    });

    const track = h(
      "div",
      { class: "gp-phase-track", role: "tablist", "aria-label": T({ tr: "BERT MLM eğitim fazları", en: "BERT MLM training phases" }) },
      ...BERT_LOOP_PHASES.map((ph, i) => {
        const b = h("button", {
          type: "button",
          class: `gp-phase-chip dir-${ph.dir} ${i === bLoopState.idx ? "active" : i < bLoopState.idx ? "done" : ""}`,
          role: "tab",
          "aria-selected": String(i === bLoopState.idx),
          text: T(ph.label),
        });
        b.addEventListener("click", () => {
          stop();
          bLoopState.idx = i;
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
          tr: "Tek bir MLM eğitim adımının 6 fazı (“yapı [MASK] suyuna” → “yeraltı”)",
          en: "6 phases of one MLM step (“frame resists [MASK] water” → “ground”)",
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
          text: T({ tr: "Canlı BERT MLM Stüdyosunda eğit →", en: "Train real mini-BERT in the Studio →" }),
        }),
      ),
    );
  }

  paint();
  return host;
}

// =====================================================================
// 5. 3-Part Embeddings (Token + Segment + Position) & NSP -> RoBERTa
// =====================================================================
const segState = { nsp: "isnext" as "isnext" | "notnext" };

export function segmentDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div");

  function paint() {
    const isNext = segState.nsp === "isnext";
    const toks =
      T({ tr: "tr", en: "en" }) === "tr"
        ? isNext
          ? ["[CLS]", "Beton", "döküldü", ".", "[SEP]", "Kür", "başladı", ".", "[SEP]"]
          : ["[CLS]", "Beton", "döküldü", ".", "[SEP]", "Trafik", "ışığı", "yandı", "[SEP]"]
        : isNext
          ? ["[CLS]", "Concrete", "poured", ".", "[SEP]", "Curing", "started", ".", "[SEP]"]
          : ["[CLS]", "Concrete", "poured", ".", "[SEP]", "Traffic", "signal", "lit", "[SEP]"];

    const table = h(
      "table",
      { class: "yo-table compact bt-emb-table" },
      h(
        "tbody",
        {},
        h("tr", {}, h("th", { scope: "row", text: "Token E" }), ...toks.map((t) => h("td", { text: t }))),
        h(
          "tr",
          {},
          h("th", { scope: "row", text: "Segment S" }),
          ...toks.map((_, i) => h("td", { class: i <= 4 ? "bt-seg-a" : "bt-seg-b", text: i <= 4 ? "Seg A" : "Seg B" })),
        ),
        h("tr", {}, h("th", { scope: "row", text: T({ tr: "Konum P", en: "Pos P" }) }), ...toks.map((_, i) => h("td", { text: `P${i}` }))),
      ),
    );

    const readout = h("p", {
      class: "rq-readout",
      role: "status",
      text: isNext
        ? T({
            tr: "[CLS] çıktısı: IsNext (%94) — B cümlesi A cümlesinin gerçek devamıdır. Not: RoBERTa (2019), NSP'yi kaldırıp dinamik maskeleme ile daha uzun tam belgelerle eğitince daha yüksek doğruluk elde etti.",
            en: "[CLS] output: IsNext (94%) — sentence B genuinely follows A. Note: RoBERTa (2019) later showed dropping NSP and using dynamic masking on full documents performs even better.",
          })
        : T({
            tr: "[CLS] çıktısı: NotNext (%91) — B cümlesi başka belgeden rastgele alınmış. Segment vektörleri (Seg A ve Seg B) modelin hangi kelimenin hangi cümleye ait olduğunu ayırmasını sağlar.",
            en: "[CLS] output: NotNext (91%) — sentence B was sampled from an unrelated document. Segment vectors (Seg A and Seg B) tell BERT which tokens belong to which sentence.",
          }),
    });

    body.replaceChildren(h("div", { class: "yo-table-wrap" }, table), readout);
  }

  const chooser = seg<"isnext" | "notnext">(
    [
      ["isnext", T({ tr: "IsNext (Gerçek devam)", en: "IsNext (True continuation)" })],
      ["notnext", T({ tr: "NotNext (Rastgele çift)", en: "NotNext (Random pair)" })],
    ],
    segState.nsp,
    T({ tr: "NSP çifti", en: "NSP pair" }),
    (v) => {
      segState.nsp = v;
      paint();
    },
  );

  paint();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({
        tr: "BERT'in 3 parçalı giriş gömmesi: Token + Segment + Konum",
        en: "BERT's 3-part input embedding: Token + Segment + Position",
      }),
    }),
    chooser,
    body,
  );
  return host;
}

// =====================================================================
// 6. One Pretrained BERT Body -> 4 Downstream Task Heads (+ RAG Bridge!)
// =====================================================================
type HeadKey = "cls" | "ner" | "qa" | "rag";
const headState = { head: "cls" as HeadKey };

const HEAD_SPECS: Record<HeadKey, { input: Text; head: Text; output: Text; why: Text }> = {
  cls: {
    input: { tr: "[CLS] Kiriş sehim sınırını aştı [SEP]", en: "[CLS] Beam exceeded deflection limit [SEP]" },
    head: { tr: "Yalnız [CLS] vektörü → Doğrusal katman → Softmax", en: "Only [CLS] vector → Linear layer → Softmax" },
    output: { tr: "Dal: Yapı Mühendisliği (%96)", en: "Branch: Structural Engineering (96%)" },
    why: {
      tr: "Tüm cümleden çift yönlü bilgi toplayan tek [CLS] vektörü cümle sınıflandırması ve duygu analizi için doğrudan okunur.",
      en: "The single [CLS] vector pools bidirectional evidence across the whole sentence for classification.",
    },
  },
  ner: {
    input: { tr: "[CLS] K-17 numunesi 18 mm yer değiştirdi [SEP]", en: "[CLS] Sample K-17 moved 18 mm [SEP]" },
    head: { tr: "Her token'ın son vektörü → paylaşılan etiketleyici", en: "Every token's final vector → shared token classifier" },
    output: { tr: "K-17 [NUMUNE] · 18 mm [ÖLÇÜM]", en: "K-17 [SAMPLE] · 18 mm [MEASUREMENT]" },
    why: {
      tr: "Çift yönlü bağlam sayesinde “18” sayısının yanındaki “mm” ve “yer değiştirdi” kelimeleri onun bir yer değiştirme ölçümü olduğunu kesinleştirir.",
      en: "Bidirectional context lets “18” see both “K-17” on the left and “mm” on the right to tag it accurately.",
    },
  },
  qa: {
    input: {
      tr: "[CLS] K-17 kaç mm? [SEP] Ölçüm fişi: K-17 ikinci okumada 18 mm yer değiştirdi. [SEP]",
      en: "[CLS] How far did K-17 move? [SEP] Slip: K-17 moved 18 mm at reading 2. [SEP]",
    },
    head: {
      tr: "İki vektör (w_start, w_end) → pasajda başlangıç ve bitiş puanı",
      en: "Two vectors (w_start, w_end) → start & end span scores in passage",
    },
    output: { tr: "Çıkarılan kesit: “18 mm” (başlangıç=10, bitiş=11)", en: "Extracted span: “18 mm” (start=10, end=11)" },
    why: {
      tr: "BERT cevabı sıfırdan uydurmak yerine doğrudan verilen kaynak pasajın içindeki tam başlangıç ve bitiş token'larını işaretler!",
      en: "Instead of generating freely, extractive QA points directly to the exact start and end tokens inside the source!",
    },
  },
  rag: {
    input: {
      tr: "Soru vektörü u = mean(BERT(soru))  ↔  Pasaj vektörü v = mean(BERT(pasaj))",
      en: "Query vector u = mean(BERT(query))  ↔  Passage vector v = mean(BERT(passage))",
    },
    head: { tr: "Ortalama havuzlama (Mean Pooling) → Kosinüs benzerliği", en: "Mean Pooling → Cosine similarity" },
    output: { tr: "Anlamsal arama indeksi → Bölüm 11 (RAG)!", en: "Semantic retrieval index → Chapter 11 (RAG)!" },
    why: {
      tr: "Modern RAG sistemlerinde belgeleri arayan yoğun gömme modelleri (Sentence-BERT, E5, BGE) tam da bu çift yönlü Kodlayıcı gövdesinden türetilir!",
      en: "Modern dense retrieval models inside RAG (Sentence-BERT, E5, BGE) are built directly on this bidirectional Encoder backbone!",
    },
  },
};

export function finetuneHeadsDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo" });
  const body = h("div");

  function paint() {
    const sp = HEAD_SPECS[headState.head];
    let extra: HTMLElement | null = null;
    if (headState.head === "qa") {
      // Live QA Start / End probability span arcs highlighting "18 mm"
      const toks =
        T({ tr: "tr", en: "en" }) === "tr"
          ? ["Ölçüm:", "K-17", "ikinci", "okumada", "18", "mm", "yer", "değiştirdi"]
          : ["Slip:", "K-17", "moved", "18", "mm", "at", "reading", "two"];
      const sIdx = T({ tr: "tr", en: "en" }) === "tr" ? 4 : 3;
      const eIdx = sIdx + 1;
      const W = 460;
      const H = 96;
      const root = svg("svg", {
        viewBox: `0 0 ${W} ${H}`,
        class: "tf-align-svg",
        role: "img",
        "aria-label": T({ tr: "QA başlangıç ve bitiş olasılık yayları", en: "QA start and end span arcs" }),
      });
      const step = (W - 20) / toks.length;
      toks.forEach((tok, i) => {
        const x = 10 + i * step;
        const inSpan = i >= sIdx && i <= eIdx;
        root.append(
          svg("rect", {
            x: x + 2,
            y: 44,
            width: step - 4,
            height: 24,
            rx: 5,
            fill: inSpan ? "var(--accent-soft)" : "var(--surface-2)",
            stroke: inSpan ? "var(--accent)" : "var(--border)",
            "stroke-width": inSpan ? 1.8 : 1,
          }),
        );
        root.append(svgText(x + step / 2, 60, tok, "tick", "middle"));
        if (i === sIdx)
          root.append(svgText(x + step / 2, 34, T({ tr: `P_baş ${nf(0.91, 2)}`, en: `P_start ${nf(0.91, 2)}` }), "tick", "middle"));
        if (i === eIdx)
          root.append(svgText(x + step / 2, 86, T({ tr: `P_bit ${nf(0.94, 2)}`, en: `P_end ${nf(0.94, 2)}` }), "tick", "middle"));
      });
      const sx = 10 + sIdx * step + step / 2;
      const ex = 10 + eIdx * step + step / 2;
      root.append(
        svg("path", { d: `M${sx} 44 Q${(sx + ex) / 2} 12 ${ex} 44`, fill: "none", stroke: "var(--series-3)", "stroke-width": 2 }),
      );
      extra = h("div", { class: "rq-valve" }, root);
    } else if (headState.head === "rag") {
      // Live 3×3 Bi-Encoder Cosine Similarity Matrix bridging to Chapter 11
      const labels =
        T({ tr: "tr", en: "en" }) === "tr"
          ? ["Sorgu: K-17 ölçüm?", "P1: K-17 18 mm", "P2: Planlandı"]
          : ["Query: K-17 reading?", "P1: K-17 18 mm", "P2: Planned"];
      const sim = [
        [1.0, 0.89, 0.42],
        [0.89, 1.0, 0.38],
        [0.42, 0.38, 1.0],
      ];
      extra = h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table compact" },
          h("thead", {}, h("tr", {}, h("th", { text: "cos(u, v)" }), ...labels.map((l) => h("th", { text: l })))),
          h(
            "tbody",
            {},
            ...labels.map((rowL, r) =>
              h(
                "tr",
                {},
                h("th", { scope: "row", text: rowL }),
                ...sim[r].map((v, c) =>
                  h("td", {
                    style: `background:color-mix(in srgb, var(--series-3) ${Math.round(v * 35)}%, transparent);font-weight:${r !== c && v > 0.8 ? 700 : 400}`,
                    text: nf(v, 2),
                  }),
                ),
              ),
            ),
          ),
        ),
      );
    }
    body.replaceChildren(
      h(
        "dl",
        { class: "gp-life-meta" },
        h("dt", { text: T({ tr: "Girdi", en: "Input" }) }),
        h("dd", { text: T(sp.input) }),
        h("dt", { text: T({ tr: "Görev başlığı", en: "Task head" }) }),
        h("dd", { text: T(sp.head) }),
        h("dt", { text: T({ tr: "Çıktı", en: "Output" }) }),
        h("dd", {}, h("strong", { text: T(sp.output) })),
      ),
      extra,
      h("p", { class: "rq-readout", role: "status", text: T(sp.why) }),
    );
  }

  const chooser = seg<HeadKey>(
    [
      ["cls", T({ tr: "Sınıflandırma ([CLS])", en: "Classification ([CLS])" })],
      ["ner", T({ tr: "Etiketleme (NER)", en: "Tagging (NER)" })],
      ["qa", T({ tr: "Çıkarıcı QA (Kesit)", en: "Extractive QA (Span)" })],
      ["rag", T({ tr: "RAG Anlamsal Arama", en: "RAG Dense Search" })],
    ],
    headState.head,
    T({ tr: "İnce ayar görevi", en: "Fine-tuning task" }),
    (v) => {
      headState.head = v;
      paint();
    },
  );

  paint();
  host.append(
    h("div", {
      class: "rq-demo-head",
      text: T({ tr: "Tek ön eğitimli BERT gövdesi → 4 farklı görev başlığı", en: "One pretrained BERT body → 4 downstream task heads" }),
    }),
    chooser,
    body,
  );
  return host;
}
