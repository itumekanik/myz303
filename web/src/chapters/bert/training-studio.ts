/**
 * Chapter 10, Training tab — THE LIVE BERT MLM TRAINING STUDIO:
 * Trains a real Float64 bidirectional mini-BERT (`causal: false`, masked-only cross-entropy loss)
 * right in the browser while displaying the ENTIRE NETWORK'S COLLECTIVE STATE LIVE:
 *
 *  1. Interactive Live Whole-Network SVG X-Ray (Embed E + Pos P → Blocks 1..N Bidirectional T×T Attn + FFN → MLM Head Eᵀ)
 *  2. 6-Phase Slow-Motion MLM Micro-Stepper (3-Part Emb → Full Bi-Attn → FFN → Masked-Only Loss → Bidirectional Backprop → AdamW)
 *  3. Live [MASK] Fill-in-the-Blank Matrix across all 6 sentences (Left Context | [MASK] | Right Context | P(target))
 *  4. Live All-Layers × All-Heads FULL T×T Bidirectional Attention Heatmaps + Left vs Right context % bar!
 *  5. Live MLM Loss Curve + Per-Layer Gradient Flow + Interactive Click-Any-Word [MASK] Probe with "Hide Right Context" toggle!
 */
import { $, fmtNum, h, svg } from "../../shared/core.js";
import { I18N } from "../../shared/i18n.js";
import { color, keepFocus, nf, onThemeChange, pct, seg, T, XYPlot } from "./page.ts";
import {
  BertStudio,
  DEFAULT_BERT_CUSTOM,
  type BertHeadAttention,
  type BertModuleTelemetry,
  type BertPresetId,
  type BertSnapshot,
  type MaskPolicy,
} from "./bert-engine.ts";

type MicroPhase = "idle" | "embed" | "attn" | "ffn" | "loss" | "backprop" | "update";
const MICRO_ORDER: Exclude<MicroPhase, "idle">[] = ["embed", "attn", "ffn", "loss", "backprop", "update"];

const PHASE_COPY: Record<MicroPhase, { badge: { tr: string; en: string }; desc: { tr: string; en: string } }> = {
  idle: {
    badge: { tr: "Hazır · Çift yönlü ağ beklemede", en: "Ready · Bidirectional network idle" },
    desc: {
      tr: "▶ Canlı eğit ile mini-BERT'i MLM üzerinde eğitin veya 🔬 Ağır çekim (6 faz) ile [MASK] kaybının hem sola hem sağa nasıl yayıldığını görün.",
      en: "Press ▶ Train live to train mini-BERT on MLM, or 🔬 Slow-mo (6 phases) to watch [MASK] gradients flow into both left and right context.",
    },
  },
  embed: {
    badge: { tr: "FAZ 1/6 · İLERİ: Gömme ([CLS] … [MASK] … [SEP])", en: "PHASE 1/6 · FORWARD: Embed ([CLS] … [MASK] … [SEP])" },
    desc: {
      tr: "Cümledeki tüm token'lar (gizlenen [MASK] dahil) gömme ve konum vektörleriyle toplanıp Kodlayıcıya giriyor.",
      en: "All tokens in the sentence (including [MASK]) sum token and position embeddings before entering the Encoder.",
    },
  },
  attn: {
    badge: { tr: "FAZ 2/6 · İLERİ: Çift Yönlü Tam Dikkat (T × T)", en: "PHASE 2/6 · FORWARD: Full Bidirectional Attention (T × T)" },
    desc: {
      tr: "Nedensel maske YOK: [MASK] konumu hem solundaki hem sağındaki kelimelerden aynı anda bilgi topluyor!",
      en: "NO causal mask: [MASK] pulls context from BOTH left and right neighbours simultaneously!",
    },
  },
  ffn: {
    badge: { tr: "FAZ 3/6 · İLERİ: FFN (GELU) & Artık Akış", en: "PHASE 3/6 · FORWARD: FFN (GELU) & Residual Stream" },
    desc: {
      tr: "İki yandan toplanan bağlam her bloktaki FFN (GELU) katmanında işlenip artık otoyoluna ekleniyor.",
      en: "The fused bidirectional representation is refined by each block's GELU FFN and added to the residual highway.",
    },
  },
  loss: {
    badge: { tr: "FAZ 4/6 · MLM KAYBI: Yalnız [MASK] Konumunda −ln P", en: "PHASE 4/6 · MLM LOSS: −ln P ONLY at [MASK]" },
    desc: {
      tr: "Görünür token'ların kayıp ağırlığı 0'dır; yalnızca [MASK] konumu Eᵀ üzerinden puanlanıp gerçek gizli kelime için kayıp üretiyor.",
      en: "Visible tokens have loss weight 0; only the [MASK] position projects through Eᵀ to score the true hidden word.",
    },
  },
  backprop: {
    badge: { tr: "FAZ 5/6 · İKİ YANA GERİ YAYILIM (Sol + Sağ Gradyan!)", en: "PHASE 5/6 · BIDIRECTIONAL BACKPROP (Left + Right Grads!)" },
    desc: {
      tr: "Tek bir [MASK] kaybından doğan turuncu gradyan dalgası tam dikkat matrisi üzerinden hem sol hem sağ bağlam ağırlıklarına aktı!",
      en: "The orange gradient wave from [MASK] flowed through full attention into BOTH left and right context weights!",
    },
  },
  update: {
    badge: { tr: "FAZ 6/6 · GÜNCELLEME: Gradyan Kırpma + AdamW", en: "PHASE 6/6 · UPDATE: Grad Clip + AdamW Step" },
    desc: {
      tr: "AdamW tüm blokları güncelledi — tablodaki [MASK] hedeflerinin olasılıkları yükseldi ve dikkat haritaları sağ ipucuna kilitlendi!",
      en: "AdamW updated every block — watch [MASK] target probabilities climb as attention locks onto right-hand cues!",
    },
  },
};

const uiState = {
  preset: "civil" as BertPresetId,
  customText: { tr: DEFAULT_BERT_CUSTOM.tr, en: DEFAULT_BERT_CUSTOM.en },
  layers: 2,
  heads: 2,
  maskPolicy: "80-10-10" as MaskPolicy,
  lr: 0.035,
  selectedModule: "b0-attn",
  probeSentence: 1, // Sentence 2 ("yapı [MASK] suyuna" / "frame resists [MASK] water") shows dramatic right-context disambiguation!
  probePos: 2,
  hideRight: false,
  phase: "idle" as MicroPhase,
};

let studio: BertStudio | null = null;
let studioLang: "tr" | "en" = "tr";
let snap: BertSnapshot | null = null;
let runTimer: ReturnType<typeof setInterval> | null = null;
let slowTimer: ReturnType<typeof setTimeout> | null = null;
let mounted = false;

function currentLang(): "tr" | "en" {
  return I18N.lang === "en" ? "en" : "tr";
}

function stopTimers(): void {
  if (runTimer !== null) {
    clearInterval(runTimer);
    runTimer = null;
  }
  if (slowTimer !== null) {
    clearTimeout(slowTimer);
    slowTimer = null;
  }
}

function ensureStudio(forceRebuild = false): { studio: BertStudio; snap: BertSnapshot } {
  const lang = currentLang();
  if (!studio || forceRebuild || studioLang !== lang) {
    stopTimers();
    studioLang = lang;
    uiState.phase = "idle";
    studio = new BertStudio({
      preset: uiState.preset,
      lang,
      customText: uiState.customText[lang],
      layers: uiState.layers,
      heads: uiState.heads,
      dim: 16,
      ffn: 32,
      maskPolicy: uiState.maskPolicy,
      lr: uiState.lr,
      maxSteps: 160,
      seed: 11,
    });
    uiState.probeSentence = Math.min(uiState.probeSentence, studio.trainSeqs.length - 1);
    uiState.probePos = studio.trainFocus[uiState.probeSentence];
    snap = studio.snapshot(uiState.probeSentence);
    if (!snap.modules.some((m) => m.id === uiState.selectedModule)) {
      uiState.selectedModule = snap.modules.find((m) => m.kind === "attn")?.id ?? "embed";
    }
  }
  return { studio, snap: snap! };
}

function moduleTitle(m: BertModuleTelemetry): string {
  switch (m.kind) {
    case "embed":
      return T({ tr: "Token Gömme (E)", en: "Token Embedding (E)" });
    case "pos":
      return T({ tr: "Konum Gömme (P)", en: "Position Embedding (P)" });
    case "attn":
      return T({ tr: `Blok ${m.layer + 1} · Çift Yönlü Dikkat`, en: `Block ${m.layer + 1} · Bi-Attention` });
    case "ffn":
      return T({ tr: `Blok ${m.layer + 1} · FFN (GELU)`, en: `Block ${m.layer + 1} · FFN (GELU)` });
    case "norm":
      return T({ tr: "Son LayerNorm", en: "Final LayerNorm" });
    case "head":
      return T({ tr: "MLM Başlığı (Eᵀ)", en: "MLM Head (Eᵀ)" });
  }
}

function drawWeightMatrix(canvas: HTMLCanvasElement, sample: BertModuleTelemetry["sample"]): void {
  const cell = 14;
  canvas.width = sample.cols * cell;
  canvas.height = sample.rows * cell;
  canvas.style.width = `${sample.cols * cell}px`;
  canvas.style.height = `${sample.rows * cell}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const posCol = color("--series-1") || "#2a78d6";
  const negCol = color("--series-2") || "#d96b27";
  const bg = color("--surface") || "#ffffff";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < sample.rows; r++) {
    for (let c = 0; c < sample.cols; c++) {
      const v = sample.values[r * sample.cols + c];
      const mag = Math.min(1, Math.abs(v) / Math.max(1e-6, sample.maxAbs));
      ctx.fillStyle = v >= 0 ? posCol : negCol;
      ctx.globalAlpha = 0.1 + 0.85 * mag;
      ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFullBidirectionalAttn(canvas: HTMLCanvasElement, attn: BertHeadAttention): void {
  const cell = 18;
  const n = attn.size;
  canvas.width = n * cell;
  canvas.height = n * cell;
  canvas.style.width = `${n * cell}px`;
  canvas.style.height = `${n * cell}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ink = color("--series-1") || "#2a78d6";
  const rightInk = color("--series-3") || "#2f9e66";
  const maskBorder = color("--series-2") || "#d96b27";
  const bg = color("--surface") || "#ffffff";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const w = Math.max(0, Math.min(1, attn.weights[r * n + c]));
      // Highlight right-context cells on the [MASK] row in emerald so bidirectional lookup pops visually!
      ctx.fillStyle = r === attn.maskPos && c > attn.maskPos ? rightInk : ink;
      ctx.globalAlpha = 0.08 + 0.92 * w;
      ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
    }
  }
  // Crisp highlight band around the [MASK] row
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = maskBorder;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(0.8, attn.maskPos * cell + 0.8, n * cell - 1.6, cell - 1.6);
  ctx.globalAlpha = 1;
}

function svgTxt(x: number, y: number, text: string, cls = "", anchor: "start" | "middle" | "end" = "middle"): SVGElement {
  const t = svg("text", { x, y, class: cls, "text-anchor": anchor });
  t.textContent = text;
  return t;
}

function buildLiveBertSvg(s: BertSnapshot, phase: MicroPhase, selectedId: string, onSelect: (id: string) => void): SVGElement {
  const nBlocks = uiState.layers;
  const blockH = 122;
  const topY = 22;
  const headH = 54;
  const stackTop = topY + headH + 28;
  const stackH = nBlocks * blockH;
  const embY = stackTop + stackH + 26;
  const totalH = embY + 78;

  const maxGrad = Math.max(0.02, ...s.modules.map((m) => m.gradNorm));
  const modOf = (id: string) => s.modules.find((m) => m.id === id);

  const el = svg("svg", {
    viewBox: `0 0 560 ${totalH}`,
    class: `gp-live-svg bt-live-svg phase-${phase}`,
    role: "img",
    "aria-label": T({
      tr: `Canlı BERT ağ haritası: adım ${s.step}, ${nBlocks} blok, MLM kaybı ${nf(s.trainLoss, 3)}`,
      en: `Live BERT network map: step ${s.step}, ${nBlocks} blocks, MLM loss ${nf(s.trainLoss, 3)}`,
    }),
  });

  const defs = svg("defs", {});
  const addMarker = (id: string, cls: string) => {
    const m = svg("marker", {
      id,
      viewBox: "0 0 10 10",
      refX: 8,
      refY: 5,
      markerWidth: 5.5,
      markerHeight: 5.5,
      orient: "auto-start-reverse",
    });
    m.append(svg("path", { d: "M 0 1.5 L 8.5 5 L 0 8.5 z", class: cls }));
    return m;
  };
  defs.append(addMarker("btl-fwd", "gpl-arr-fwd"), addMarker("btl-bwd", "gpl-arr-bwd"));
  el.append(defs);

  // Left Residual Highway
  const highwayClass = phase === "backprop" ? "gpl-highway is-bwd" : phase === "update" ? "gpl-highway is-upd" : "gpl-highway is-fwd";
  el.append(
    svg("path", {
      d: `M 76 ${embY + 6} L 76 ${topY + headH + 8}`,
      class: highwayClass,
      "marker-end": phase === "backprop" ? undefined : "url(#btl-fwd)",
      "marker-start": phase === "backprop" ? "url(#btl-bwd)" : undefined,
    }),
    svgTxt(42, stackTop + stackH / 2, T({ tr: "Artık", en: "Residual" }), "gpl-side-lbl"),
    svgTxt(42, stackTop + stackH / 2 + 13, T({ tr: "akış", en: "stream" }), "gpl-side-lbl"),
  );

  // Right Backprop lane
  el.append(
    svg("path", {
      d: `M 512 ${topY + headH + 8} L 512 ${embY + 6}`,
      class: phase === "backprop" ? "gpl-bwd-lane active" : "gpl-bwd-lane",
      "marker-end": "url(#btl-bwd)",
    }),
    svgTxt(535, stackTop + stackH / 2, "∇MLM", "gpl-bwd-lbl"),
  );

  const renderNode = (
    id: string,
    x: number,
    y: number,
    w: number,
    hh: number,
    title: string,
    sub: string,
    activePhases: MicroPhase[],
    kindCls: string,
  ) => {
    const m = modOf(id);
    const isSel = id === selectedId;
    const isActive = activePhases.includes(phase);
    const gradHeat = m ? Math.min(1, m.gradNorm / maxGrad) : 0;

    const g = svg("g", {
      class: `gpl-node ${kindCls} ${isSel ? "selected" : ""} ${isActive ? "phase-lit" : ""}`,
      tabindex: "0",
      role: "button",
      "aria-pressed": String(isSel),
      "aria-label": `${title} — ${m ? `‖W‖ ${nf(m.weightNorm, 2)}, ‖∇‖ ${nf(m.gradNorm, 3)}` : ""}`,
    });
    g.append(svg("rect", { x, y, width: w, height: hh, rx: 9, class: "gpl-node-bg" }));
    if (m && s.step > 0) {
      g.append(
        svg("rect", {
          x: x + 6,
          y: y + hh - 6,
          width: Math.max(4, Math.round((w - 12) * gradHeat)),
          height: 3.5,
          rx: 2,
          class: phase === "update" ? "gpl-heat-upd" : "gpl-heat-grad",
        }),
      );
    }
    g.append(svgTxt(x + 12, y + 17, title, "gpl-node-title", "start"));
    g.append(svgTxt(x + 12, y + 31, sub, "gpl-node-sub", "start"));
    if (m) {
      const rightStats = `‖W‖ ${nf(m.weightNorm, 2)}  ·  ‖∇‖ ${nf(m.gradNorm, 3)}`;
      const rightDelta =
        s.step > 0 ? `‖x‖ ${nf(m.actNorm, 2)}  ·  Δ ${nf(m.deltaNorm, 4)}` : `‖x‖ ${nf(m.actNorm, 2)}  ·  ${m.paramCount} p`;
      g.append(svgTxt(x + w - 10, y + 17, rightStats, "gpl-node-metric", "end"));
      g.append(svgTxt(x + w - 10, y + 31, rightDelta, "gpl-node-metric-sub", "end"));
    }
    const activate = () => onSelect(id);
    g.addEventListener("click", activate);
    g.addEventListener("keydown", (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.key === "Enter" || ke.key === " ") {
        ke.preventDefault();
        activate();
      }
    });
    el.append(g);
  };

  renderNode(
    "mlm-head",
    112,
    topY,
    364,
    headH,
    T({ tr: "MLM Başlığı (Eᵀ) — Yalnız [MASK] Konumunda Kayıp", en: "MLM Head (Eᵀ) — Loss ONLY at [MASK]" }),
    T({
      tr: `MLM Kayıp = ${nf(s.trainLoss, 3)} · Doğruluk = ${pct(s.accuracy, 0)} · Sağ bağlam = ${pct(s.rightAttnShare, 0)}`,
      en: `MLM Loss = ${nf(s.trainLoss, 3)} · Acc = ${pct(s.accuracy, 0)} · Right attn = ${pct(s.rightAttnShare, 0)}`,
    }),
    ["loss", "backprop", "update"],
    "kind-head",
  );

  for (let visualRow = 0; visualRow < nBlocks; visualRow++) {
    const l = nBlocks - 1 - visualRow;
    const by = stackTop + visualRow * blockH;
    const ffnY = by + 8;
    const attnY = by + 62;

    el.append(
      svg("rect", { x: 96, y: by, width: 394, height: blockH - 10, rx: 12, class: "gpl-block-frame" }),
      svgTxt(
        108,
        by - 4,
        T({ tr: `Kodlayıcı Blok ${l + 1} (Çift Yönlü)`, en: `Encoder Block ${l + 1} (Bidirectional)` }),
        "gpl-block-lbl",
        "start",
      ),
      svg("line", { x1: 76, y1: attnY + 22, x2: 112, y2: attnY + 22, class: "gpl-tap" }),
      svg("line", { x1: 76, y1: ffnY + 22, x2: 112, y2: ffnY + 22, class: "gpl-tap" }),
      svg("circle", { cx: 76, cy: attnY + 22, r: 6.5, class: "gpl-plus" }),
      svgTxt(76, attnY + 25.5, "+", "gpl-plus-t"),
      svg("circle", { cx: 76, cy: ffnY + 22, r: 6.5, class: "gpl-plus" }),
      svgTxt(76, ffnY + 25.5, "+", "gpl-plus-t"),
    );

    const ffnMod = modOf(`b${l}-ffn`);
    const attnMod = modOf(`b${l}-attn`);

    renderNode(
      `b${l}-ffn`,
      112,
      ffnY,
      364,
      44,
      "FFN (d=16 → 32 GELU → 16)",
      ffnMod ? T({ tr: `Aktif GELU oranı: ${pct(ffnMod.extraMetric, 0)}`, en: `Active GELU ratio: ${pct(ffnMod.extraMetric, 0)}` }) : "",
      ["ffn", "backprop", "update"],
      "kind-ffn",
    );

    renderNode(
      `b${l}-attn`,
      112,
      attnY,
      364,
      44,
      T({ tr: `Çift Yönlü Tam Dikkat (${uiState.heads} kafa · T × T)`, en: `Full Bidirectional Attn (${uiState.heads} heads · T × T)` }),
      attnMod
        ? T({
            tr: `[MASK]'in sağ bağlam payı: ${pct(attnMod.extraMetric, 0)}`,
            en: `[MASK] right-context share: ${pct(attnMod.extraMetric, 0)}`,
          })
        : "",
      ["attn", "backprop", "update"],
      "kind-attn",
    );
  }

  renderNode(
    "embed",
    112,
    embY,
    220,
    46,
    T({ tr: "Token Gömme (E)", en: "Token Embed (E)" }),
    `V=${studio!.vocab.length} × d=16`,
    ["embed", "backprop", "update"],
    "kind-emb",
  );
  renderNode(
    "pos",
    342,
    embY,
    134,
    46,
    T({ tr: "Konum (P)", en: "Pos (P)" }),
    `T≤${studio!.cfg.context}`,
    ["embed", "backprop", "update"],
    "kind-pos",
  );

  el.append(svgTxt(280, embY + 66, `${T({ tr: "Girdi:", en: "Input:" })} ${s.inspectedTokens.join(" · ")}`, "gpl-io-footer"));
  return el;
}

function build(): void {
  const root = $("#bt-studio-app") as HTMLElement | null;
  if (!root) return;
  const { studio: st } = ensureStudio();

  const playBtn = h("button", {
    type: "button",
    class: "btn primary",
    id: "bt-play",
    text: runTimer ? T({ tr: "❚❚ Duraklat", en: "❚❚ Pause" }) : T({ tr: "▶ Canlı eğit", en: "▶ Train live" }),
  });
  const stepBtn = h("button", { type: "button", class: "btn", id: "bt-step", text: T({ tr: "⏭ +1 Adım", en: "⏭ +1 Step" }) });
  const slowBtn = h("button", {
    type: "button",
    class: "btn",
    id: "bt-slow",
    text: slowTimer
      ? T({ tr: "⏹ Ağır çekimi durdur", en: "⏹ Stop slow-mo" })
      : T({ tr: "🔬 Ağır çekim (6 faz)", en: "🔬 Slow-mo (6 phases)" }),
  });
  const resetBtn = h("button", { type: "button", class: "btn", id: "bt-reset", text: T({ tr: "↺ Sıfırla", en: "↺ Reset" }) });

  const kpiStrip = h("div", { class: "gp-kpi-strip", id: "bt-kpis", role: "status" });
  const phaseBanner = h("div", { class: "gp-phase-banner", id: "bt-phase-banner", "aria-live": "polite" });
  const svgHost = h("div", { class: "gp-svg-host" });
  const inspector = h("div", { class: "gp-inspector", id: "bt-inspector" });
  const mlmWrap = h("div", { class: "yo-table-wrap" });
  const attnHost = h("div");
  const gradBody = h("div");
  const probeDynamic = h("div");

  const plot = new XYPlot({
    label: T({ tr: "MLM eğitim ve doğrulama kaybı eğrisi", en: "MLM train and validation loss curve" }),
    height: 175,
    xName: T({ tr: "adım", en: "step" }),
    yName: T({ tr: "kayıp (nat)", en: "loss (nats)" }),
  });

  function updateLive(): void {
    const s = snap ?? st.snapshot(uiState.probeSentence);

    playBtn.textContent = runTimer ? T({ tr: "❚❚ Duraklat", en: "❚❚ Pause" }) : T({ tr: "▶ Canlı eğit", en: "▶ Train live" });
    slowBtn.textContent = slowTimer
      ? T({ tr: "⏹ Ağır çekimi durdur", en: "⏹ Stop slow-mo" })
      : T({ tr: "🔬 Ağır çekim (6 faz)", en: "🔬 Slow-mo (6 phases)" });

    const metricPill = (label: string, val: string, extraCls = "") =>
      h(
        "div",
        { class: `gp-kpi ${extraCls}` },
        h("span", { class: "gp-kpi-label", text: label }),
        h("strong", { class: "gp-kpi-val", text: val }),
      );
    kpiStrip.replaceChildren(
      metricPill(T({ tr: "Adım", en: "Step" }), `${s.step}`),
      metricPill(T({ tr: "MLM kaybı", en: "MLM loss" }), nf(s.trainLoss, 3), s.trainLoss < 0.35 ? "good" : ""),
      metricPill(T({ tr: "[MASK] doğruluğu", en: "[MASK] acc" }), pct(s.accuracy, 0), s.accuracy >= 0.85 ? "good" : ""),
      metricPill(T({ tr: "Doğrulama kaybı", en: "Val loss" }), nf(s.valLoss, 3)),
      metricPill(T({ tr: "Sol / Sağ dikkat", en: "Left / Right attn" }), `${pct(s.leftAttnShare, 0)} / ${pct(s.rightAttnShare, 0)}`),
      metricPill(
        T({ tr: "Küresel ‖g‖₂", en: "Global ‖g‖₂" }),
        s.step === 0 ? "—" : `${nf(s.rawGradNorm, 2)}${s.clipped ? " ✂" : ""}`,
        s.clipped ? "warn" : "",
      ),
      metricPill(T({ tr: "Parametre", en: "Params" }), fmtNum(s.totalParams, 0) as string),
    );

    const pCopy = PHASE_COPY[uiState.phase];
    phaseBanner.className = `gp-phase-banner phase-${uiState.phase}`;
    phaseBanner.replaceChildren(
      h("span", { class: "gp-phase-tag", text: T(pCopy.badge) }),
      h("span", { class: "gp-phase-desc", text: T(pCopy.desc) }),
    );

    const selMod = s.modules.find((m) => m.id === uiState.selectedModule) ?? s.modules[0];
    const wCanvas = h("canvas", {
      class: "gp-w-canvas",
      role: "img",
      "aria-label": T({ tr: `${moduleTitle(selMod)} canlı ağırlık matrisi kesiti`, en: `${moduleTitle(selMod)} live weight matrix slice` }),
    }) as HTMLCanvasElement;
    drawWeightMatrix(wCanvas, selMod.sample);
    onThemeChange(wCanvas, () => drawWeightMatrix(wCanvas, selMod.sample));

    inspector.replaceChildren(
      h("div", {
        class: "mini-title",
        text: T({ tr: "Seçili modül röntgeni (şemadan blok seçin)", en: "Selected module X-ray (click any block)" }),
      }),
      h("h4", { text: moduleTitle(selMod) }),
      h(
        "dl",
        { class: "gp-insp-grid" },
        h("dt", { text: T({ tr: "Parametre", en: "Parameters" }) }),
        h("dd", { text: selMod.kind === "head" ? T({ tr: "E ile bağlı (0 ek)", en: "Tied to E (0 extra)" }) : String(selMod.paramCount) }),
        h("dt", { text: "‖W‖₂ / RMS" }),
        h("dd", { text: `${nf(selMod.weightNorm, 3)} / ${nf(selMod.weightRms, 3)}` }),
        h("dt", { text: T({ tr: "Aktivasyon ‖x‖", en: "Activation ‖x‖" }) }),
        h("dd", { text: nf(selMod.actNorm, 3) }),
        h("dt", { text: T({ tr: "Son gradyan ‖∇W‖", en: "Last grad ‖∇W‖" }) }),
        h("dd", { text: s.step === 0 ? "—" : nf(selMod.gradNorm, 4) }),
        h("dt", { text: T({ tr: "AdamW adımı ‖ΔW‖", en: "AdamW step ‖ΔW‖" }) }),
        h("dd", { text: s.step === 0 ? "—" : nf(selMod.deltaNorm, 4) }),
      ),
      h(
        "div",
        { class: "gp-w-wrap" },
        wCanvas,
        h("p", {
          class: "sub",
          text: T({
            tr: "Canlı ağırlık kesiti (mavi = pozitif, turuncu = negatif). Çift yönlü MLM gradyanları ağırlıkları birlikte şekillendirir.",
            en: "Live weight slice (blue = positive, orange = negative). Bidirectional MLM gradients sculpt weights across every layer.",
          }),
        }),
      ),
    );

    svgHost.replaceChildren(
      buildLiveBertSvg(s, uiState.phase, selMod.id, (id) => {
        uiState.selectedModule = id;
        updateLive();
      }),
    );

    mlmWrap.replaceChildren(
      h(
        "table",
        { class: "yo-table compact gp-pred-table", id: "bt-mlm-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { text: "#" }),
            h("th", { text: T({ tr: "Sol bağlam + [MASK] + Sağ bağlam", en: "Left context + [MASK] + Right context" }) }),
            h("th", { text: T({ tr: "Gerçek kelime", en: "True word" }) }),
            h("th", { text: T({ tr: "P(hedef)", en: "P(target)" }) }),
            h("th", { text: T({ tr: "En olası 3 tahmin", en: "Top-3 predictions" }) }),
            h("th", { text: "−ln P" }),
          ),
        ),
        h(
          "tbody",
          {},
          ...s.cases.map((cs) =>
            h(
              "tr",
              { class: cs.rank === 1 ? "gp-hit-row" : "" },
              h("td", { text: String(cs.sentenceIdx + 1) }),
              h(
                "td",
                { class: "gp-prefix-cell" },
                h("span", { text: `${cs.leftTokens.join(" ")} ` }),
                h("strong", {
                  class:
                    cs.corruptionKind === "random"
                      ? "bt-inline-mask bt-inline-rand"
                      : cs.corruptionKind === "keep"
                        ? "bt-inline-mask bt-inline-keep"
                        : "bt-inline-mask",
                  title:
                    cs.corruptionKind === "random"
                      ? T({ tr: "80/10/10 kuralı: %10 rastgele bozulan konum", en: "80/10/10 rule: 10% random replacement" })
                      : cs.corruptionKind === "keep"
                        ? T({ tr: "80/10/10 kuralı: %10 değiştirilmeden kalan konum", en: "80/10/10 rule: 10% kept unchanged" })
                        : T({ tr: "%80 [MASK] ile gizlenen konum", en: "80% replaced with [MASK]" }),
                  text:
                    cs.corruptionKind === "random"
                      ? T({ tr: `[rastgele: ${cs.shownToken}]`, en: `[rand: ${cs.shownToken}]` })
                      : cs.corruptionKind === "keep"
                        ? T({ tr: `[aynı: ${cs.shownToken}]`, en: `[keep: ${cs.shownToken}]` })
                        : cs.shownToken,
                }),
                h("span", { class: "bt-inline-right", text: ` ${cs.rightTokens.join(" ")}` }),
              ),
              h("td", {}, h("span", { class: `tf-tok ${cs.rank === 1 ? "gp-tok-hit" : "gp-tok-target"}`, text: cs.targetToken })),
              h(
                "td",
                { class: "gp-prob-cell" },
                h(
                  "span",
                  { class: "eb-bar eb-bar-small" },
                  h("span", {
                    class: `eb-bar-fill ${cs.rank === 1 ? "gp-fill-good" : ""}`,
                    style: `width:${Math.max(2, Math.round(cs.targetProb * 100))}%`,
                  }),
                ),
                h("span", { class: "eb-num", text: pct(cs.targetProb, 1) }),
              ),
              h(
                "td",
                { class: "gp-top3-cell" },
                ...cs.top3.map((g) =>
                  h("span", { class: `gp-mini-cand ${g.id === cs.targetId ? "is-right" : ""}`, text: `${g.token} ${pct(g.prob, 0)}` }),
                ),
              ),
              h("td", { class: "eb-num", text: nf(cs.loss, 2) }),
            ),
          ),
        ),
      ),
    );

    attnHost.replaceChildren(
      h(
        "div",
        { class: "gp-attn-grid" },
        ...s.attentions.map((att) => {
          const c = h("canvas", {
            class: "gp-attn-canvas",
            role: "img",
            "aria-label": T({
              tr: `Blok ${att.layer + 1} Kafa ${att.head + 1} çift yönlü dikkat haritası`,
              en: `Block ${att.layer + 1} Head ${att.head + 1} bidirectional attention map`,
            }),
          }) as HTMLCanvasElement;
          drawFullBidirectionalAttn(c, att);
          onThemeChange(c, () => drawFullBidirectionalAttn(c, att));
          return h(
            "div",
            { class: "gp-attn-tile" },
            h("div", {
              class: "mini-title",
              text: T({ tr: `Blok ${att.layer + 1} · Kafa ${att.head + 1}`, en: `Block ${att.layer + 1} · Head ${att.head + 1}` }),
            }),
            c,
            h("div", {
              class: "bt-lr-badge",
              text: T({
                tr: `Sol ${pct(att.leftShare, 0)} · Sağ ${pct(att.rightShare, 0)}`,
                en: `Left ${pct(att.leftShare, 0)} · Right ${pct(att.rightShare, 0)}`,
              }),
            }),
            h("div", { class: "gp-attn-axis", text: s.inspectedTokens.join(" · ") }),
          );
        }),
      ),
    );

    const xs = st.history.map((p) => p.step);
    const trYs = st.history.map((p) => p.trainLoss);
    const valYs = st.history.map((p) => p.valLoss);
    const maxY = Math.max(1, ...trYs, ...valYs);
    plot.set(
      [
        { name: T({ tr: "MLM eğitim", en: "MLM train" }), x: xs, y: trYs, color: "--series-1" },
        { name: T({ tr: "Doğrulama", en: "Validation" }), x: xs, y: valYs, color: "--series-2", dash: [5, 4] },
      ],
      { x: [0, Math.max(10, s.step)], y: [0, Math.ceil(maxY * 2) / 2] },
    );

    const gradModules = s.modules.filter((m) => m.kind !== "head");
    const peakG = Math.max(0.01, ...gradModules.map((m) => m.gradNorm));
    gradBody.replaceChildren(
      h(
        "div",
        { class: "gp-grad-bars" },
        ...gradModules.map((m) =>
          h(
            "div",
            { class: "gp-grad-row" },
            h("span", { class: "gp-grad-name", text: moduleTitle(m) }),
            h(
              "span",
              { class: "eb-bar eb-bar-small" },
              h("span", {
                class: `eb-bar-fill gp-fill-grad`,
                style: `width:${s.step === 0 ? 0 : Math.max(3, Math.round((m.gradNorm / peakG) * 100))}%`,
              }),
            ),
            h("span", { class: "eb-num", text: s.step === 0 ? "—" : nf(m.gradNorm, 3) }),
          ),
        ),
      ),
      h("div", { class: "mini-title gp-stream-title", text: T({ tr: "Artık akış normu ‖x‖", en: "Residual stream norm ‖x‖" }) }),
      h(
        "div",
        { class: "gp-stream-strip" },
        ...s.streamNorms.map((stN) => h("span", { class: "gp-stream-pill", text: `${stN.label}: ${nf(stN.value, 2)}` })),
      ),
    );

    const probeSeq = st.trainSeqs[uiState.probeSentence];
    uiState.probePos = Math.max(1, Math.min(probeSeq.length - 2, uiState.probePos));
    const probeFull = st.probeMask(uiState.probeSentence, uiState.probePos, false);
    const probeNoRight = st.probeMask(uiState.probeSentence, uiState.probePos, true);
    const activeProbe = uiState.hideRight ? probeNoRight : probeFull;

    const clickableWords = h(
      "div",
      { class: "tf-tokens bt-probe-words", id: "bt-probe-words" },
      ...probeSeq.map((id, i) => {
        const tok = st.vocab[id];
        if (i === 0 || i === probeSeq.length - 1) return h("span", { class: "tf-tok gp-tok-dim", text: tok });
        const hidden = uiState.hideRight && i > uiState.probePos;
        const isMasked = i === uiState.probePos;
        const b = h("button", {
          type: "button",
          class: `tf-tok ${isMasked ? "gp-tok-target" : hidden ? "gp-tok-future" : ""}`,
          "aria-pressed": String(isMasked),
          text: isMasked ? "[MASK]" : hidden ? "•••" : tok,
        });
        b.addEventListener("click", () => {
          uiState.probePos = i;
          updateLive();
        });
        return b;
      }),
    );

    const probeBars = h(
      "div",
      { class: "gp-tug-bars", id: "bt-probe-out" },
      ...activeProbe.top4.map((g) => {
        const isTarget = g.token === activeProbe.targetToken;
        return h(
          "div",
          { class: `gp-tug-row ${isTarget ? "is-target" : ""}` },
          h("span", { class: "gp-tug-tok", text: isTarget ? `${g.token} ★` : g.token }),
          h(
            "span",
            { class: "eb-bar" },
            h("span", { class: `eb-bar-fill ${isTarget ? "gp-fill-good" : ""}`, style: `width:${Math.max(2, Math.round(g.prob * 100))}%` }),
          ),
          h("span", { class: "eb-num", text: pct(g.prob, 1) }),
          h("span", { class: "gp-tug-grad", text: isTarget ? T({ tr: "hedef", en: "target" }) : "" }),
        );
      }),
    );

    probeDynamic.replaceChildren(
      clickableWords,
      probeBars,
      h("p", {
        class: "sub",
        text: T({
          tr: `Hedef “${activeProbe.targetToken}”: Çift yönlü ${pct(probeFull.targetProb, 1)} vs. Yalnız sol ${pct(probeNoRight.targetProb, 1)}.`,
          en: `Target “${activeProbe.targetToken}”: Bidirectional ${pct(probeFull.targetProb, 1)} vs. Left-only ${pct(probeNoRight.targetProb, 1)}.`,
        }),
      }),
    );
  }

  playBtn.addEventListener("click", () => {
    if (runTimer) {
      stopTimers();
      uiState.phase = "idle";
      updateLive();
      return;
    }
    stopTimers();
    uiState.phase = "update";
    runTimer = setInterval(() => {
      if (!root.isConnected || root.closest("[hidden]")) {
        stopTimers();
        return;
      }
      snap = st.stepOnce();
      if (st.step >= st.opts.maxSteps || snap.trainLoss < 0.04) {
        stopTimers();
        uiState.phase = "idle";
      }
      updateLive();
    }, 95);
    updateLive();
  });

  stepBtn.addEventListener("click", () => {
    stopTimers();
    snap = st.stepOnce();
    uiState.phase = "update";
    updateLive();
  });

  slowBtn.addEventListener("click", () => {
    if (slowTimer) {
      stopTimers();
      uiState.phase = "idle";
      updateLive();
      return;
    }
    stopTimers();
    let idx = 0;
    const advance = () => {
      if (!root.isConnected || root.closest("[hidden]")) {
        stopTimers();
        return;
      }
      const p = MICRO_ORDER[idx];
      uiState.phase = p;
      if (p === "backprop") snap = st.stepOnce();
      updateLive();
      idx++;
      if (idx < MICRO_ORDER.length) slowTimer = setTimeout(advance, 820);
      else {
        slowTimer = null;
        updateLive();
      }
    };
    advance();
  });

  resetBtn.addEventListener("click", () => {
    ensureStudio(true);
    keepFocus(root, build);
  });

  const presetSeg = seg<BertPresetId>(
    [
      ["civil", T({ tr: "İnşaat (çift yönlü)", en: "Civil (bidirectional)" })],
      ["rightctx", T({ tr: "Sağ-bağlam sınavı", en: "Right-context test" })],
      ["custom", T({ tr: "Özel metin", en: "Custom text" })],
    ],
    uiState.preset,
    T({ tr: "Veri seti", en: "Dataset" }),
    (v) => {
      uiState.preset = v;
      ensureStudio(true);
      keepFocus(root, build);
    },
  );

  const layersSeg = seg<string>(
    [
      ["1", T({ tr: "1 blok", en: "1 block" })],
      ["2", T({ tr: "2 blok", en: "2 blocks" })],
      ["3", T({ tr: "3 blok", en: "3 blocks" })],
    ],
    String(uiState.layers),
    T({ tr: "Blok sayısı", en: "Blocks" }),
    (v) => {
      uiState.layers = Number(v);
      ensureStudio(true);
      keepFocus(root, build);
    },
  );

  const headsSeg = seg<string>(
    [
      ["1", T({ tr: "1 kafa", en: "1 head" })],
      ["2", T({ tr: "2 kafa", en: "2 heads" })],
    ],
    String(uiState.heads),
    T({ tr: "Kafa sayısı", en: "Heads" }),
    (v) => {
      uiState.heads = Number(v);
      ensureStudio(true);
      keepFocus(root, build);
    },
  );

  const maskSeg = seg<MaskPolicy>(
    [
      ["80-10-10", "80 / 10 / 10"],
      ["100-mask", T({ tr: "%100 [MASK]", en: "100% [MASK]" })],
    ],
    uiState.maskPolicy,
    T({ tr: "Maskeleme kuralı", en: "Mask policy" }),
    (v) => {
      uiState.maskPolicy = v;
      ensureStudio(true);
      keepFocus(root, build);
    },
  );

  let customBox: HTMLElement | null = null;
  if (uiState.preset === "custom") {
    const lang = currentLang();
    const ta = h("textarea", {
      class: "eb-input gp-custom-ta",
      rows: 4,
      "aria-label": T({ tr: "Her satıra en az 3 kelimelik cümle yazın", en: "Enter one sentence per line (3+ words)" }),
    }) as HTMLTextAreaElement;
    ta.value = uiState.customText[lang];
    const apply = h("button", {
      type: "button",
      class: "btn small primary",
      text: T({ tr: "Cümleleri uygula ve sıfırla", en: "Apply & reset" }),
    });
    apply.addEventListener("click", () => {
      uiState.customText[lang] = ta.value;
      ensureStudio(true);
      build();
    });
    customBox = h("div", { class: "gp-custom-wrap" }, ta, apply);
  }

  const xrayCard = h(
    "div",
    { class: "card gp-xray-card" },
    h(
      "div",
      { class: "gp-card-head" },
      h("h3", {
        text: T({
          tr: "1. Tüm BERT Ağının Canlı Durumu (Ağ Röntgeni)",
          en: "1. Whole-Network Live State (Live BERT X-Ray)",
        }),
      }),
      phaseBanner,
    ),
    h("div", { class: "gp-xray-split" }, svgHost, inspector),
  );

  const mlmCard = h(
    "div",
    { class: "card" },
    h("h3", {
      text: T({
        tr: "2. Canlı [MASK] Tahmin Matrisi (İlk 2 Cümleye Dikkat: Sol Bağlam Aynı, Sağ İpucu Farklı!)",
        en: "2. Live [MASK] Prediction Matrix (Notice Rows 1 & 2: Identical Left, Different Right Cue!)",
      }),
    }),
    mlmWrap,
  );

  const sentSelect = h(
    "select",
    {
      class: "eb-input",
      id: "bt-sentence-select",
      "aria-label": T({ tr: "Dikkat haritası için cümle", en: "Sentence for attention maps" }),
    },
    ...st.trainLines.map((line, i) => h("option", { value: String(i), text: `${i + 1}. ${line}` })),
  ) as HTMLSelectElement;
  sentSelect.value = String((snap ?? st.snapshot(uiState.probeSentence)).inspectedIdx);
  sentSelect.addEventListener("change", () => {
    const i = Number(sentSelect.value);
    uiState.probeSentence = i;
    uiState.probePos = st.trainFocus[i];
    snap = st.snapshot(i);
    updateLive();
  });

  const attnCard = h(
    "div",
    { class: "card" },
    h(
      "div",
      { class: "gp-card-head-row" },
      h("h3", {
        text: T({
          tr: "3. Tüm Katman ve Kafalarda Tam T × T Çift Yönlü Dikkat (Maske Yok!)",
          en: "3. Full T × T Bidirectional Attention Across All Layers & Heads (No Causal Mask!)",
        }),
      }),
      h("label", { class: "eb-field" }, T({ tr: "Cümle:", en: "Sentence:" }), sentSelect),
    ),
    h("p", {
      class: "sub",
      text: T({
        tr: "Turuncu çerçeveli satır [MASK] konumudur; yeşil hücreler sağ bağlamdan çekilen ağırlıkları gösterir (GPT'de bunların tamamı gri ve kapalıydı).",
        en: "The orange-framed row is [MASK]; emerald cells show weight pulled from right context (which GPT masked out completely).",
      }),
    }),
    attnHost,
  );

  const lossCard = h(
    "div",
    { class: "card" },
    h("h3", { text: T({ tr: "MLM kayıp eğrisi", en: "MLM loss curve" }) }),
    plot.wrap,
    h(
      "div",
      { class: "legend" },
      h("span", { class: "legend-item" }, h("span", { class: "key-line s1" }), T({ tr: "MLM eğitim", en: "MLM train" })),
      h("span", { class: "legend-item" }, h("span", { class: "key-line s2 dashed" }), T({ tr: "doğrulama", en: "validation" })),
    ),
  );

  const gradCard = h(
    "div",
    { class: "card" },
    h("h3", { text: T({ tr: "Katman gradyanları ve artık akış", en: "Layer gradients & residual stream" }) }),
    gradBody,
  );

  const hideRightSeg = seg<"full" | "left">(
    [
      ["full", T({ tr: "Çift yönlü (BERT)", en: "Bidirectional (BERT)" })],
      ["left", T({ tr: "Sağ bağlamı kapat!", en: "Hide right context!" })],
    ],
    uiState.hideRight ? "left" : "full",
    T({ tr: "Bağlam deneyi", en: "Context ablation" }),
    (v) => {
      uiState.hideRight = v === "left";
      updateLive();
    },
  );

  const probeCard = h(
    "div",
    { class: "card" },
    h("h3", { text: T({ tr: "Canlı [MASK] sınaması: sağ bağlamı kapat!", en: "Live [MASK] probe: hide right context!" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Herhangi bir kelimeye tıklayıp [MASK] yapın. Eğittikten sonra “Sağ bağlamı kapat!” ile gerçek olasılık düşüşünü ölçün:",
        en: "Click any word to replace it with [MASK]. After training, toggle “Hide right context!” to measure the real probability drop:",
      }),
    }),
    h("div", { class: "eb-tools" }, hideRightSeg),
    probeDynamic,
  );

  const headerCard = h(
    "div",
    { class: "card gp-studio-head" },
    h("h2", {
      text: T({
        tr: "Canlı BERT MLM Eğitim Stüdyosu (Gerçek Float64 Çift Yönlü Ağ)",
        en: "Live BERT MLM Training Studio (Real Float64 Bidirectional Network)",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Burada nedensel maskesi KAPALI (tam T × T çift yönlü) gerçek bir mini-BERT tarayıcınızda canlı eğitiliyor. Yalnız [MASK] konumundan çıkan kaybın hem sol hem sağ bağlamı nasıl eğittiğini canlı izleyin.",
        en: "A real bidirectional mini-BERT (causal mask OFF, full T × T attention) trains live in your browser. Watch loss computed strictly at [MASK] train both left and right context together.",
      }),
    }),
    h("p", {
      class: "try-cue",
      text: T({
        tr: "3 hızlı deney: (1) 🔬 Ağır çekim (6 faz) ile tek bir MLM adımında turuncu gradyanların sol ve sağ bağlama yayılışını izleyin. (2) ▶ Canlı eğit'e basıp 1. ve 2. satırlardaki aynı sol önekli cümlelerin nasıl ayrıştığını görün. (3) Altta “Sağ bağlamı kapat!” düğmesiyle çift yönlü gücün etkisini bizzat ölçün.",
        en: "3 quick experiments: (1) Press 🔬 Slow-mo (6 phases) to trace one MLM step across the network. (2) Click ▶ Train live to watch Rows 1 & 2 (identical left prefix!) separate cleanly. (3) Click “Hide right context!” below to measure bidirectional gain live.",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Mimari notu: Orijinal 2018 BERT Post-LN, iki segment ve 4d FFN kullanır; bu canlı mini-BERT stüdyosu hızlı ve kararlı yakınsama için Pre-LN, tek segment ve 2d FFN kullanır. 80/10/10 seçiliyken 2. tabloda gerçekten [MASK], [rastgele: …] ve [aynı: …] bozmaları aynı canlı ağırlıklarla puanlanır.",
        en: "Architecture note: original 2018 BERT uses Post-LN, two segments and a 4d FFN; this live mini-BERT studio uses Pre-LN, single segments and a 2d FFN for fast, stable convergence. With 80/10/10 active, Table 2 scores genuine [MASK], [rand: …] and [keep: …] corruptions live.",
      }),
    }),
    h("div", { class: "eb-tools gp-transport" }, playBtn, stepBtn, slowBtn, resetBtn),
    h("div", { class: "gp-config-bar" }, presetSeg, layersSeg, headsSeg, maskSeg),
    customBox,
    kpiStrip,
  );

  root.replaceChildren(headerCard, xrayCard, mlmCard, attnCard, h("div", { class: "gp-bottom-grid" }, lossCard, gradCard, probeCard));
  updateLive();
  mounted = true;
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "train" && !mounted) build();
});
document.addEventListener("lang-change", () => {
  if (mounted) build();
});
