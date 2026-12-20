/**
 * Chapter 9, Training tab — THE LIVE GPT TRAINING STUDIO:
 * Trains a real Float64 mini-GPT (powered by engines/transformer/gpt.ts) right in the browser
 * on next-token prediction while displaying the ENTIRE NETWORK'S COLLECTIVE STATE LIVE:
 *
 *  1. Interactive Live Whole-Network SVG X-Ray:
 *     - Every block (Embed E, Pos P, Block 1..N Masked MHA + FFN, Final LN, Tied LM Head Eᵀ)
 *     - Real-time ‖W‖, ‖x‖, ‖∇W‖, ‖ΔW‖ telemetry & animated forward/backward/update pulses
 *     - Click any module to inspect its exact stats & live 2D weight heatmap canvas!
 *  2. Slow-Motion 6-Phase Micro-Stepper (Embed → Causal Attn → FFN → Loss → Backprop → AdamW)
 *  3. Live Parallel Next-Token Prediction Table (every position t simultaneously!)
 *  4. Live All-Layers × All-Heads Causal Attention Heatmaps
 *  5. Live Loss & Perplexity XYPlot + Per-Layer Gradient Flow Health + Live Text Sampling!
 */
import { $, fmtNum, h, svg } from "../../shared/core.js";
import { I18N } from "../../shared/i18n.js";
import { scoresOf, trace } from "../../engines/transformer/gpt.ts";
import { button, color, keepFocus, nf, onThemeChange, pct, seg, slider, T, XYPlot } from "./page.ts";
import { scoreAndFilterLogits } from "./inference-engine.ts";
import {
  DEFAULT_CUSTOM,
  GptStudio,
  type HeadAttention,
  type ModuleTelemetry,
  type NetworkSnapshot,
  type PresetId,
} from "./studio-engine.ts";

type MicroPhase = "idle" | "embed" | "attn" | "ffn" | "loss" | "backprop" | "update";

const MICRO_ORDER: Exclude<MicroPhase, "idle">[] = ["embed", "attn", "ffn", "loss", "backprop", "update"];

const PHASE_COPY: Record<MicroPhase, { badge: { tr: string; en: string }; desc: { tr: string; en: string } }> = {
  idle: {
    badge: { tr: "Hazır · Canlı ağ beklemede", en: "Ready · Live network idle" },
    desc: {
      tr: "▶ Eğit ile kesintisiz eğitimi başlatın veya 🔬 Ağır çekim (6 faz) ile tek bir sonraki-token eğitim adımını tüm ağda ağır çekimde izleyin.",
      en: "Press ▶ Train for continuous training, or 🔬 Slow-motion (6 phases) to step through one next-token iteration across the whole network.",
    },
  },
  embed: {
    badge: { tr: "FAZ 1/6 · İLERİ: Gömme (E + P)", en: "PHASE 1/6 · FORWARD: Embed (E + P)" },
    desc: {
      tr: "Girdi token kimlikleri E tablosundan vektörlerini çekiyor ve konum vektörleri P[t] ile toplanıp artık akışı başlatıyor.",
      en: "Input token IDs look up rows in E and add positional vectors P[t] to initialize the residual stream.",
    },
  },
  attn: {
    badge: { tr: "FAZ 2/6 · İLERİ: Maskeli Nedensel Dikkat", en: "PHASE 2/6 · FORWARD: Masked Causal Attention" },
    desc: {
      tr: "Her bloktaki kafalar yalnızca geçmiş token'lara (j ≤ t) bakarak Q·Kᵀ/√d ağırlıklarıyla bağlamı harmanlıyor ve artık akışa ekliyor.",
      en: "Heads in every block attend only to past tokens (j ≤ t) via Q·Kᵀ/√d and add mixed context to the residual stream.",
    },
  },
  ffn: {
    badge: { tr: "FAZ 3/6 · İLERİ: FFN (GELU) & Artık Akış", en: "PHASE 3/6 · FORWARD: FFN (GELU) & Residual Stream" },
    desc: {
      tr: "Her konumun vektörü blokların FFN (d → 2d GELU → d) katmanından geçip artık akışa ekleniyor.",
      en: "Each token vector passes through the FFN (d → 2d GELU → d) and adds back onto the residual highway.",
    },
  },
  loss: {
    badge: { tr: "FAZ 4/6 · KAYIP: LM Başlığı (Eᵀ), Softmax & −ln P", en: "PHASE 4/6 · LOSS: LM Head (Eᵀ), Softmax & −ln P" },
    desc: {
      tr: "Son katman Eᵀ ile tüm sözlüğe logit puanları üretiyor; her t konumunda gerçek sonraki token için çapraz entropi kaybı paralel toplanıyor.",
      en: "Projecting by Eᵀ scores every vocabulary token; cross-entropy loss is computed in parallel for every next-token target.",
    },
  },
  backprop: {
    badge: { tr: "FAZ 5/6 · GERİ YAYILIM: ∇L = p − y (Turuncu Dalga)", en: "PHASE 5/6 · BACKPROP: ∇L = p − y (Orange Wave)" },
    desc: {
      tr: "Hata sinyali kayıptan geriye doğru hem artık otoyolundan hem her bloğun FFN ve Dikkat ağırlıklarından geçerek tüm ‖∇W‖ gradyanlarını hesapladı!",
      en: "Error gradients flowed backwards from the loss through the residual highway, every FFN, every Attention head, and Embeddings E + P!",
    },
  },
  update: {
    badge: { tr: "FAZ 6/6 · GÜNCELLEME: Gradyan Kırpma + AdamW", en: "PHASE 6/6 · UPDATE: Grad Clip + AdamW Step" },
    desc: {
      tr: "Küresel gradyan normu kontrol edildi ve AdamW tüm parametreleri güncelledi — tablodaki P(hedef) çubuklarının yükseldiğini ve kaybın düştüğünü görün!",
      en: "Global gradient norm was clipped if needed and AdamW updated every weight — watch P(target) bars rise and loss fall!",
    },
  },
};

const uiState = {
  preset: "civil" as PresetId,
  customText: { tr: DEFAULT_CUSTOM.tr, en: DEFAULT_CUSTOM.en },
  layers: 2,
  heads: 2,
  norm: "pre" as "pre" | "post",
  lr: 0.035,
  selectedModule: "b0-attn",
  promptWord: "",
  temperature: 0,
  sampleSeed: 0,
  phase: "idle" as MicroPhase,
};

let studio: GptStudio | null = null;
let studioLang: "tr" | "en" = "tr";
let snap: NetworkSnapshot | null = null;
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

function ensureStudio(forceRebuild = false): { studio: GptStudio; snap: NetworkSnapshot } {
  const lang = currentLang();
  if (!studio || forceRebuild || studioLang !== lang) {
    stopTimers();
    studioLang = lang;
    uiState.phase = "idle";
    studio = new GptStudio({
      preset: uiState.preset,
      lang,
      customText: uiState.customText[lang],
      layers: uiState.layers,
      heads: uiState.heads,
      dim: 16,
      ffn: 32,
      norm: uiState.norm,
      lr: uiState.lr,
      maxSteps: 180,
      seed: 7,
    });
    if (!studio.idOf.has(uiState.promptWord)) {
      uiState.promptWord = studio.vocab[2] ?? studio.bos;
    }
    snap = studio.snapshot(0);
    if (!snap.modules.some((m) => m.id === uiState.selectedModule)) {
      uiState.selectedModule = snap.modules.find((m) => m.kind === "attn")?.id ?? "embed";
    }
  }
  return { studio, snap: snap! };
}

// =====================================================================
// Helpers: module labels & heatmaps
// =====================================================================
function moduleTitle(m: ModuleTelemetry): string {
  switch (m.kind) {
    case "embed":
      return T({ tr: "Token Gömme (E)", en: "Token Embedding (E)" });
    case "pos":
      return T({ tr: "Konum Gömme (P)", en: "Position Embedding (P)" });
    case "attn":
      return T({ tr: `Blok ${m.layer + 1} · Maskeli Dikkat`, en: `Block ${m.layer + 1} · Masked Attn` });
    case "ffn":
      return T({ tr: `Blok ${m.layer + 1} · FFN (GELU)`, en: `Block ${m.layer + 1} · FFN (GELU)` });
    case "norm":
      return T({ tr: "Son LayerNorm", en: "Final LayerNorm" });
    case "head":
      return T({ tr: "LM Başlığı (Eᵀ)", en: "LM Head (Eᵀ)" });
  }
}

function drawWeightMatrix(canvas: HTMLCanvasElement, sample: ModuleTelemetry["sample"]): void {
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

function drawAttentionCanvas(canvas: HTMLCanvasElement, attn: HeadAttention): void {
  const cell = 18;
  const n = attn.size;
  canvas.width = n * cell;
  canvas.height = n * cell;
  canvas.style.width = `${n * cell}px`;
  canvas.style.height = `${n * cell}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ink = color("--series-1") || "#2a78d6";
  const bg = color("--surface") || "#ffffff";
  const muted = color("--border") || "#d0d7de";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (c > r) {
        // Masked future cell
        ctx.fillStyle = muted;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
      } else {
        const w = Math.max(0, Math.min(1, attn.weights[r * n + c]));
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.08 + 0.92 * w;
        ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
      }
    }
  }
  ctx.globalAlpha = 1;
}

// =====================================================================
// Live Whole-Network Collective State SVG X-Ray
// =====================================================================
function svgTxt(x: number, y: number, text: string, cls = "", anchor: "start" | "middle" | "end" = "middle"): SVGElement {
  const t = svg("text", { x, y, class: cls, "text-anchor": anchor });
  t.textContent = text;
  return t;
}

function buildLiveNetworkSvg(s: NetworkSnapshot, phase: MicroPhase, selectedId: string, onSelect: (id: string) => void): SVGElement {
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
    class: `gp-live-svg phase-${phase}`,
    role: "img",
    "aria-label": T({
      tr: `Canlı GPT ağ haritası: adım ${s.step}, ${nBlocks} blok, eğitim kaybı ${nf(s.trainLoss, 3)}`,
      en: `Live GPT network map: step ${s.step}, ${nBlocks} blocks, train loss ${nf(s.trainLoss, 3)}`,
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
  defs.append(addMarker("gpl-fwd", "gpl-arr-fwd"), addMarker("gpl-bwd", "gpl-arr-bwd"));
  el.append(defs);

  // Left vertical Residual Highway (runs from Embedding up to LM Head)
  const highwayClass = phase === "backprop" ? "gpl-highway is-bwd" : phase === "update" ? "gpl-highway is-upd" : "gpl-highway is-fwd";
  el.append(
    svg("path", {
      d: `M 76 ${embY + 6} L 76 ${topY + headH + 8}`,
      class: highwayClass,
      "marker-end": phase === "backprop" ? undefined : "url(#gpl-fwd)",
      "marker-start": phase === "backprop" ? "url(#gpl-bwd)" : undefined,
    }),
    svgTxt(42, stackTop + stackH / 2, T({ tr: "Artık", en: "Residual" }), "gpl-side-lbl"),
    svgTxt(42, stackTop + stackH / 2 + 13, T({ tr: "otoyol", en: "highway" }), "gpl-side-lbl"),
  );

  // Right vertical Backprop Gradient Channel (shows live gradient return visually!)
  el.append(
    svg("path", {
      d: `M 512 ${topY + headH + 8} L 512 ${embY + 6}`,
      class: phase === "backprop" ? "gpl-bwd-lane active" : "gpl-bwd-lane",
      "marker-end": "url(#gpl-bwd)",
    }),
    svgTxt(535, stackTop + stackH / 2, "∇L", "gpl-bwd-lbl"),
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

    // Live gradient heat bar along bottom edge of each module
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

  // TOP: LM Head (Eᵀ) + Softmax + Next-Token Loss
  renderNode(
    "lm-head",
    112,
    topY,
    364,
    headH,
    T({ tr: "LM Başlığı (Eᵀ) → Softmax → Çapraz Entropi", en: "LM Head (Eᵀ) → Softmax → Cross-Entropy" }),
    T({
      tr: `Kayıp L = ${nf(s.trainLoss, 3)} · PPL = ${nf(s.perplexity, 2)} · Doğruluk = ${pct(s.accuracy, 0)}`,
      en: `Loss L = ${nf(s.trainLoss, 3)} · PPL = ${nf(s.perplexity, 2)} · Acc = ${pct(s.accuracy, 0)}`,
    }),
    ["loss", "backprop", "update"],
    "kind-head",
  );

  // STACKED DECODER BLOCKS (top block = nBlocks - 1 down to block 0 at bottom)
  for (let visualRow = 0; visualRow < nBlocks; visualRow++) {
    const l = nBlocks - 1 - visualRow;
    const by = stackTop + visualRow * blockH;
    const ffnY = by + 8;
    const attnY = by + 62;

    // Block frame
    el.append(
      svg("rect", { x: 96, y: by, width: 394, height: blockH - 10, rx: 12, class: "gpl-block-frame" }),
      svgTxt(
        108,
        by - 4,
        T({
          tr: `Blok ${l + 1} (${uiState.norm === "pre" ? "Pre-LN" : "Post-LN"})`,
          en: `Block ${l + 1} (${uiState.norm === "pre" ? "Pre-LN" : "Post-LN"})`,
        }),
        "gpl-block-lbl",
        "start",
      ),
    );

    // Residual junction wires into highway
    el.append(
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
      T({ tr: `FFN (d=16 → 32 GELU → 16)`, en: `FFN (d=16 → 32 GELU → 16)` }),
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
      T({ tr: `Maskeli Öz-Dikkat (${uiState.heads} kafa · j ≤ t)`, en: `Masked Self-Attention (${uiState.heads} heads · j ≤ t)` }),
      attnMod ? T({ tr: `Dikkat odaklanması: ${pct(attnMod.extraMetric, 0)}`, en: `Attention focus: ${pct(attnMod.extraMetric, 0)}` }) : "",
      ["attn", "backprop", "update"],
      "kind-attn",
    );
  }

  // BOTTOM: Token Embedding E + Position Embedding P side by side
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

  // Input token footer label
  el.append(svgTxt(280, embY + 66, `${T({ tr: "Girdi:", en: "Input:" })} ${s.tokens.slice(0, -1).join("  ·  ")}`, "gpl-io-footer"));

  return el;
}

// =====================================================================
// Main Training Studio Renderer
// =====================================================================
function build(): void {
  const root = $("#gp-studio-app") as HTMLElement | null;
  if (!root) return;
  const { studio: st } = ensureStudio();

  // --- Controls (mounted once per build; never destroyed during live training ticks!) ---
  const playBtn = h("button", {
    type: "button",
    class: "btn primary",
    id: "gp-play",
    text: runTimer ? T({ tr: "❚❚ Duraklat", en: "❚❚ Pause" }) : T({ tr: "▶ Canlı eğit", en: "▶ Train live" }),
  });
  const stepBtn = h("button", {
    type: "button",
    class: "btn",
    id: "gp-step",
    text: T({ tr: "⏭ +1 Adım", en: "⏭ +1 Step" }),
  });
  const slowBtn = h("button", {
    type: "button",
    class: "btn",
    id: "gp-slow",
    text: slowTimer
      ? T({ tr: "⏹ Ağır çekimi durdur", en: "⏹ Stop slow-mo" })
      : T({ tr: "🔬 Ağır çekim (6 faz)", en: "🔬 Slow-mo (6 phases)" }),
  });
  const resetBtn = h("button", {
    type: "button",
    class: "btn",
    id: "gp-reset",
    text: T({ tr: "↺ Sıfırla", en: "↺ Reset" }),
  });

  // Dynamic hosts updated in-place by updateLive()
  const kpiStrip = h("div", { class: "gp-kpi-strip", id: "gp-kpis", role: "status" });
  const phaseBanner = h("div", { class: "gp-phase-banner", id: "gp-phase-banner", "aria-live": "polite" });
  const svgHost = h("div", { class: "gp-svg-host" });
  const inspector = h("div", { class: "gp-inspector", id: "gp-inspector" });
  const predWrap = h("div", { class: "yo-table-wrap" });
  const attnHost = h("div");
  const gradBody = h("div");
  const genDynamic = h("div");

  const plot = new XYPlot({
    label: T({ tr: "Eğitim ve doğrulama kaybı eğrisi", en: "Training and validation loss curve" }),
    height: 175,
    xName: T({ tr: "adım", en: "step" }),
    yName: T({ tr: "kayıp (nat)", en: "loss (nats)" }),
  });

  function updateLive(): void {
    const s = snap ?? st.snapshot();

    playBtn.textContent = runTimer ? T({ tr: "❚❚ Duraklat", en: "❚❚ Pause" }) : T({ tr: "▶ Canlı eğit", en: "▶ Train live" });
    slowBtn.textContent = slowTimer
      ? T({ tr: "⏹ Ağır çekimi durdur", en: "⏹ Stop slow-mo" })
      : T({ tr: "🔬 Ağır çekim (6 faz)", en: "🔬 Slow-mo (6 phases)" });

    // 1. Collective KPI strip
    const metricPill = (label: string, val: string, extraCls = "") =>
      h(
        "div",
        { class: `gp-kpi ${extraCls}` },
        h("span", { class: "gp-kpi-label", text: label }),
        h("strong", { class: "gp-kpi-val", text: val }),
      );
    kpiStrip.replaceChildren(
      metricPill(T({ tr: "Adım", en: "Step" }), `${s.step}`),
      metricPill(T({ tr: "Eğitim kaybı", en: "Train loss" }), nf(s.trainLoss, 3), s.trainLoss < 0.35 ? "good" : ""),
      metricPill(T({ tr: "Şaşkınlık (PPL)", en: "Perplexity" }), nf(s.perplexity, 2)),
      metricPill(T({ tr: "Doğruluk", en: "Next-tok acc" }), pct(s.accuracy, 0), s.accuracy >= 0.85 ? "good" : ""),
      metricPill(T({ tr: "Doğrulama kaybı", en: "Val loss" }), nf(s.valLoss, 3)),
      metricPill(
        T({ tr: "Küresel ‖g‖₂", en: "Global ‖g‖₂" }),
        s.step === 0 ? "—" : `${nf(s.rawGradNorm, 2)}${s.clipped ? " ✂" : ""}`,
        s.clipped ? "warn" : "",
      ),
      metricPill(T({ tr: "Parametre", en: "Params" }), fmtNum(s.totalParams, 0) as string),
    );

    // 2. Phase banner
    const pCopy = PHASE_COPY[uiState.phase];
    phaseBanner.className = `gp-phase-banner phase-${uiState.phase}`;
    phaseBanner.replaceChildren(
      h("span", { class: "gp-phase-tag", text: T(pCopy.badge) }),
      h("span", { class: "gp-phase-desc", text: T(pCopy.desc) }),
    );

    // 3. Whole-Network SVG + Selected Module Inspector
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
        text: T({
          tr: "Seçili modül röntgeni (şemada herhangi bir bloğa tıklayın)",
          en: "Selected module X-ray (click any block in the diagram)",
        }),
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
            tr: "Canlı ağırlık kesiti (mavi = pozitif, turuncu = negatif; koyuluk büyüklüğü gösterir). Eğitim sırasında hücrelerin netleştiğini izleyin.",
            en: "Live weight slice (blue = positive, orange = negative; opacity = magnitude). Watch cells sharpen as training progresses.",
          }),
        }),
      ),
    );

    svgHost.replaceChildren(
      buildLiveNetworkSvg(s, uiState.phase, selMod.id, (id) => {
        uiState.selectedModule = id;
        updateLive();
      }),
    );

    // 4. Parallel Next-Token Prediction Table
    predWrap.replaceChildren(
      h(
        "table",
        { class: "yo-table compact gp-pred-table", id: "gp-pred-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { text: "t" }),
            h("th", { text: T({ tr: "Görünen önek (≤ t)", en: "Visible prefix (≤ t)" }) }),
            h("th", { text: T({ tr: "Hedef y_t", en: "Target y_t" }) }),
            h("th", { text: T({ tr: "P(hedef)", en: "P(target)" }) }),
            h("th", { text: T({ tr: "En olası 3 tahmin", en: "Top-3 predictions" }) }),
            h("th", { text: "−ln P" }),
          ),
        ),
        h(
          "tbody",
          {},
          ...s.predictions.map((pr) =>
            h(
              "tr",
              { class: pr.rank === 1 ? "gp-hit-row" : "" },
              h("td", { text: String(pr.pos) }),
              h("td", { class: "gp-prefix-cell", text: pr.prefix.join(" ") }),
              h("td", {}, h("span", { class: `tf-tok ${pr.rank === 1 ? "gp-tok-hit" : "gp-tok-target"}`, text: pr.targetToken })),
              h(
                "td",
                { class: "gp-prob-cell" },
                h(
                  "span",
                  { class: "eb-bar eb-bar-small" },
                  h("span", {
                    class: `eb-bar-fill ${pr.rank === 1 ? "gp-fill-good" : ""}`,
                    style: `width:${Math.max(2, Math.round(pr.targetProb * 100))}%`,
                  }),
                ),
                h("span", { class: "eb-num", text: pct(pr.targetProb, 1) }),
              ),
              h(
                "td",
                { class: "gp-top3-cell" },
                ...pr.top3.map((g) =>
                  h("span", {
                    class: `gp-mini-cand ${g.id === pr.targetId ? "is-right" : ""}`,
                    text: `${g.token} ${pct(g.prob, 0)}`,
                  }),
                ),
              ),
              h("td", { class: "eb-num", text: nf(pr.loss, 2) }),
            ),
          ),
        ),
      ),
    );

    // 5. All-Layers × All-Heads Causal Attention Heatmaps
    const inpTokens = s.tokens.slice(0, -1);
    attnHost.replaceChildren(
      h(
        "div",
        { class: "gp-attn-grid" },
        ...s.attentions.map((att) => {
          const c = h("canvas", {
            class: "gp-attn-canvas",
            role: "img",
            "aria-label": T({
              tr: `Blok ${att.layer + 1} Kafa ${att.head + 1} nedensel dikkat haritası`,
              en: `Block ${att.layer + 1} Head ${att.head + 1} causal attention map`,
            }),
          }) as HTMLCanvasElement;
          drawAttentionCanvas(c, att);
          onThemeChange(c, () => drawAttentionCanvas(c, att));
          return h(
            "div",
            { class: "gp-attn-tile" },
            h("div", {
              class: "mini-title",
              text: T({ tr: `Blok ${att.layer + 1} · Kafa ${att.head + 1}`, en: `Block ${att.layer + 1} · Head ${att.head + 1}` }),
            }),
            c,
            h("div", { class: "gp-attn-axis", text: inpTokens.join(" · ") }),
          );
        }),
      ),
    );

    // 6. Loss Curve (in-place XYPlot update)
    const xs = st.history.map((p) => p.step);
    const trYs = st.history.map((p) => p.trainLoss);
    const valYs = st.history.map((p) => p.valLoss);
    const maxY = Math.max(1, ...trYs, ...valYs);
    plot.set(
      [
        { name: T({ tr: "Eğitim kaybı", en: "Train loss" }), x: xs, y: trYs, color: "--series-1" },
        { name: T({ tr: "Doğrulama kaybı", en: "Val loss" }), x: xs, y: valYs, color: "--series-2", dash: [5, 4] },
      ],
      { x: [0, Math.max(10, s.step)], y: [0, Math.ceil(maxY * 2) / 2] },
    );

    // 7. Layer Gradients & Residual Stream Health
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
                class: "eb-bar-fill gp-fill-grad",
                style: `width:${s.step === 0 ? 0 : Math.max(3, Math.round((m.gradNorm / peakG) * 100))}%`,
              }),
            ),
            h("span", { class: "eb-num", text: s.step === 0 ? "—" : nf(m.gradNorm, 3) }),
          ),
        ),
      ),
      h("div", {
        class: "mini-title gp-stream-title",
        text: T({ tr: "Artık akış normu ‖x‖ (katman boyunca)", en: "Residual stream norm ‖x‖ (across depth)" }),
      }),
      h(
        "div",
        { class: "gp-stream-strip" },
        ...s.streamNorms.map((stN) => h("span", { class: "gp-stream-pill", text: `${stN.label}: ${nf(stN.value, 2)}` })),
      ),
    );

    // 8. Live Autoregressive Generation Preview
    const generated = st.generate(uiState.promptWord, 7, uiState.temperature, uiState.sampleSeed);
    const promptId = st.idOf.get(uiState.promptWord.toLowerCase());
    const probeIds = promptId !== undefined ? [0, promptId] : [0];
    const probeTr = trace(st.w, probeIds);
    const probeZ = new Float64Array(st.cfg.V);
    scoresOf(st.w, probeTr.z, (probeIds.length - 1) * st.cfg.dim, probeZ);
    const probeScored = scoreAndFilterLogits(probeZ, st.vocab, { temperature: uiState.temperature, topK: 0, topP: 1 });
    genDynamic.replaceChildren(
      h(
        "div",
        { class: "tf-tokens gp-gen-out", id: "gp-gen-out" },
        ...generated.tokens.map((tok, i) =>
          h("span", {
            class: `tf-tok ${i <= 1 ? "prompt" : tok === st.eos ? "tc-ended" : "gp-tok-hit"}`,
            text: i <= 1 ? tok : `${tok} (${pct(generated.probs[i], 0)})`,
          }),
        ),
      ),
      h("div", {
        class: "mini-title",
        text: T({
          tr: `"${uiState.promptWord}" sonrası ilk adım dağılımı (H = ${nf(probeScored.entropyBits, 2)} bit):`,
          en: `First-step distribution after "${uiState.promptWord}" (H = ${nf(probeScored.entropyBits, 2)} bits):`,
        }),
      }),
      h(
        "div",
        { class: "gp-gen-probs", id: "gp-gen-probs" },
        ...probeScored.candidates
          .slice(0, 4)
          .map((c) =>
            h(
              "div",
              { class: "gp-gen-prow" },
              h("span", { class: "eb-mono gp-gen-pname", text: c.token }),
              h("span", { class: "gp-gen-pbar" }, h("span", { class: "gp-gen-pfill", style: `width: ${Math.max(1, c.prob * 100)}%` })),
              h("span", { class: "eb-mono gp-gen-pval", text: `${pct(c.prob, 0)} (z=${nf(c.logit, 1)})` }),
            ),
          ),
      ),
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
    const advancePhase = () => {
      if (!root.isConnected || root.closest("[hidden]")) {
        stopTimers();
        return;
      }
      const p = MICRO_ORDER[idx];
      uiState.phase = p;
      // Execute the real gradient + AdamW step right as we enter Backprop!
      if (p === "backprop") snap = st.stepOnce();
      updateLive();
      idx++;
      if (idx < MICRO_ORDER.length) {
        slowTimer = setTimeout(advancePhase, 820);
      } else {
        slowTimer = null;
        updateLive();
      }
    };
    advancePhase();
  });

  resetBtn.addEventListener("click", () => {
    ensureStudio(true);
    keepFocus(root, build);
  });

  // Architecture & Corpus selectors
  const presetSeg = seg<PresetId>(
    [
      ["civil", T({ tr: "İnşaat cümleleri", en: "Civil sentences" })],
      ["pattern", T({ tr: "Tekrar kalıbı", en: "Copy pattern" })],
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
    T({ tr: "Blok sayısı", en: "Number of blocks" }),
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

  const normSeg = seg<"pre" | "post">(
    [
      ["pre", "Pre-LN (GPT-2)"],
      ["post", "Post-LN (GPT-1)"],
    ],
    uiState.norm,
    T({ tr: "Normalizasyon", en: "Normalization" }),
    (v) => {
      uiState.norm = v;
      ensureStudio(true);
      keepFocus(root, build);
    },
  );

  const lrSeg = seg<string>(
    [
      ["0.015", `η = ${nf(0.015, 3)}`],
      ["0.035", `η = ${nf(0.035, 3)}`],
      ["0.06", `η = ${nf(0.06, 3)}`],
    ],
    String(uiState.lr),
    T({ tr: "Öğrenme oranı", en: "Learning rate" }),
    (v) => {
      uiState.lr = Number(v);
      ensureStudio(true);
      keepFocus(root, build);
    },
  );

  // Optional custom text box
  let customBox: HTMLElement | null = null;
  if (uiState.preset === "custom") {
    const lang = currentLang();
    const ta = h("textarea", {
      class: "eb-input gp-custom-ta",
      rows: 4,
      "aria-label": T({ tr: "Her satıra bir eğitim cümlesi yazın", en: "Enter one training sentence per line" }),
    }) as HTMLTextAreaElement;
    ta.value = uiState.customText[lang];
    const applyCustom = h("button", {
      type: "button",
      class: "btn small primary",
      text: T({ tr: "Cümleleri uygula ve sıfırla", en: "Apply sentences & reset" }),
    });
    applyCustom.addEventListener("click", () => {
      uiState.customText[lang] = ta.value;
      ensureStudio(true);
      build();
    });
    customBox = h("div", { class: "gp-custom-wrap" }, ta, applyCustom);
  }

  // Sentence selector
  const sentSelect = h(
    "select",
    { class: "eb-input", id: "gp-sentence-select", "aria-label": T({ tr: "İncelenen cümle", en: "Inspected sentence" }) },
    ...st.trainLines.map((line, i) => h("option", { value: String(i), text: `${i + 1}. ${line}` })),
  ) as HTMLSelectElement;
  sentSelect.value = String((snap ?? st.snapshot()).sentenceIndex);
  sentSelect.addEventListener("change", () => {
    snap = st.snapshot(Number(sentSelect.value));
    updateLive();
  });

  const xrayCard = h(
    "div",
    { class: "card gp-xray-card" },
    h(
      "div",
      { class: "gp-card-head" },
      h("h3", {
        text: T({ tr: "1. Tüm Ağın Canlı Durumu (Ağ Röntgeni)", en: "1. Whole-Network Live State (Network X-Ray)" }),
      }),
      phaseBanner,
    ),
    h("div", { class: "gp-xray-split" }, svgHost, inspector),
  );

  const predCard = h(
    "div",
    { class: "card" },
    h(
      "div",
      { class: "gp-card-head-row" },
      h("h3", {
        text: T({
          tr: "2. Paralel Sonraki-Token Tahmin Matrisi (Öğretmen Yönlendirmeli)",
          en: "2. Parallel Next-Token Prediction Matrix (Teacher Forcing)",
        }),
      }),
      h("label", { class: "eb-field" }, T({ tr: "Cümle:", en: "Sentence:" }), sentSelect),
    ),
    h("p", {
      class: "sub",
      text: T({
        tr: "Her satır aynı ileri geçişte eşzamanlı puanlanır. Yeşil satırlar modelin doğru sonraki token'ı 1. sıraya taşıdığını gösterir.",
        en: "Every row is scored simultaneously in one forward pass. Green rows show positions where the model ranks the true next token #1.",
      }),
    }),
    predWrap,
  );

  const attnCard = h(
    "div",
    { class: "card" },
    h("h3", {
      text: T({
        tr: "3. Tüm Katman ve Kafalarda Canlı Nedensel Dikkat (Alt Üçgen)",
        en: "3. Live Causal Attention Across All Layers & Heads (Lower Triangle)",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Gri üst üçgen nedensel maske ile kapatılmıştır (gelecek yasak). Eğitim ilerledikçe her kafanın farklı geçmiş kelimelere odaklandığını izleyin.",
        en: "The grey upper triangle is masked out (future forbidden). Watch each head specialize onto distinct past tokens during training.",
      }),
    }),
    attnHost,
  );

  const lossCard = h(
    "div",
    { class: "card" },
    h("h3", { text: T({ tr: "Kayıp eğrisi", en: "Loss curve" }) }),
    plot.wrap,
    h(
      "div",
      { class: "legend" },
      h("span", { class: "legend-item" }, h("span", { class: "key-line s1" }), T({ tr: "eğitim", en: "train" })),
      h("span", { class: "legend-item" }, h("span", { class: "key-line s2 dashed" }), T({ tr: "doğrulama", en: "validation" })),
    ),
  );

  const gradCard = h(
    "div",
    { class: "card" },
    h("h3", { text: T({ tr: "Katman gradyanları ve artık akış", en: "Layer gradients & residual stream" }) }),
    gradBody,
  );

  // 4C. Live Autoregressive Generation Preview with Current Weights!
  const starterWords = st.vocab.slice(2, Math.min(st.vocab.length, 12));
  const promptSel = h(
    "select",
    { class: "eb-input", id: "gp-gen-prompt", "aria-label": T({ tr: "Başlangıç kelimesi", en: "Starting word" }) },
    ...starterWords.map((w) => h("option", { value: w, text: w })),
  ) as HTMLSelectElement;
  if (!starterWords.includes(uiState.promptWord) && starterWords.length) uiState.promptWord = starterWords[0];
  promptSel.value = uiState.promptWord;
  promptSel.addEventListener("change", () => {
    uiState.promptWord = promptSel.value;
    updateLive();
  });

  const tempSlider = slider(T({ tr: "Sıcaklık T", en: "Temperature T" }), {
    min: 0,
    max: 2.0,
    step: 0.1,
    value: uiState.temperature,
    format: (v) => (v <= 0 ? T({ tr: "0 (açgözlü)", en: "0 (greedy)" }) : nf(v, 1)),
    onInput: (v) => {
      uiState.temperature = v;
      updateLive();
    },
  });

  const resampleBtn = button(T({ tr: "🎲 Örnekle", en: "🎲 Resample" }), () => {
    uiState.sampleSeed++;
    updateLive();
  });

  const genCard = h(
    "div",
    { class: "card" },
    h("h3", { text: T({ tr: "Anlık üretim ve sıcaklık sınaması", en: "Live generation & temperature probe" }) }),
    h("div", { class: "eb-tools" }, h("label", { class: "eb-field" }, T({ tr: "Başlangıç:", en: "Prompt:" }), promptSel), resampleBtn),
    h("div", { class: "gp-gen-temp" }, tempSlider),
    genDynamic,
    h("p", {
      class: "sub",
      text: T({
        tr: "Adım 0'da rastgele ağırlıklar anlamsız kelimeler üretir; eğitim ilerledikçe doğru cümleyi kurup [SON] ile durur. Sıcaklığı yükseltip 🎲 Örnekle ile dağılımın nasıl açıldığını görün.",
        en: "At step 0 random weights produce gibberish; as training progresses it completes the sentence and stops at [END]. Raise Temperature and click 🎲 Resample to see how sampling opens up.",
      }),
    }),
  );

  // --- Assemble Studio ---
  const headerCard = h(
    "div",
    { class: "card gp-studio-head" },
    h("h2", { text: T({ tr: "Canlı GPT Eğitim Stüdyosu (Gerçek Float64 Ağ)", en: "Live GPT Training Studio (Real Float64 Network)" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Bu sayfada önceden kaydedilmiş bir video yok: gerçek bir çok katmanlı GPT tarayıcınızda canlı eğitiliyor. ▶ Canlı eğit ile ağın tüm katmanlarının, ağırlık matrislerinin, dikkat kafalarının ve sonraki-token olasılıklarının birlikte nasıl evrildiğini izleyin.",
        en: "No pre-recorded animation here: a real multi-layer GPT trains live in your browser. Press ▶ Train live to watch every block's weights, gradients, attention heads and next-token probabilities evolve together.",
      }),
    }),
    h("p", {
      class: "try-cue",
      text: T({
        tr: "3 hızlı deney: (1) Önce 🔬 Ağır çekim (6 faz) ile tek adımın ağdaki mavi ileri ve turuncu geri dalgasını görün. (2) ▶ Canlı eğit'e basıp kaybın 3,0 → 0,1'e düşüşünü ve dikkat kafalarının netleşmesini izleyin. (3) Pre-LN / Post-LN veya Özel metin değiştirip farkı karşılaştırın.",
        en: "3 quick experiments: (1) Press 🔬 Slow-mo (6 phases) to watch the blue forward and orange backward waves. (2) Click ▶ Train live to watch loss drop from ~3.0 to <0.1 as attention heads sharpen. (3) Switch Pre-LN vs Post-LN or try Custom text.",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Ölçek notu: Bu stüdyo 6 cümlelik küçük bir öğretim kümesi kullanır; eğitim kaybının ~0,05'e inmesi ve %100 doğruluğa ulaşması eğitim örneklerini ezberlemenin doğal sonucudur. Gerçek metin genellemesi milyonlarca token gerektirir — aşağıda 1,07M parametreli arşiv GPT eğitimini ve 3,22M parametreli Türkçe Şiir GPT'yi inceleyebilirsiniz.",
        en: "Scale note: This studio uses a 6-sentence teaching set, so reaching ~0.05 loss and 100% accuracy reflects expected memorization on a toy corpus. Real generalization requires millions of tokens — inspect the 1.07M archive GPT run below or try the 3.22M Turkish Poetry GPT.",
      }),
    }),
    h("div", { class: "eb-tools gp-transport" }, playBtn, stepBtn, slowBtn, resetBtn),
    h("div", { class: "gp-config-bar" }, presetSeg, layersSeg, headsSeg, normSeg, lrSeg),
    customBox,
    kpiStrip,
  );

  const poetryBridge = h(
    "div",
    { class: "card eb-card", style: "margin-top: 1rem" },
    h("h3", {
      text: T({
        tr: "Gerçek ölçekte bir GPT denemesi: Türkçe Şiir GPT (3,22M)",
        en: "Try a larger trained GPT: Turkish Poetry GPT (3.22M)",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Yukarıdaki mini-GPT mekaniği canlı göstermek için 6 cümleyle saniyeler içinde eğitilir. Aynı GPT mimarisinin gerçek Türkçe şiir derlemiyle önceden eğitilmiş 3,22 milyon parametreli sürümünü yeniden eğitim beklemeden doğrudan tarayıcıda çalıştırabilirsiniz.",
        en: "The mini-GPT above trains in seconds on 6 sentences to expose every weight and gradient. You can also run a 3.22M-parameter character-level GPT pre-trained on real Turkish poetry directly in your browser without retraining.",
      }),
    }),
    h(
      "div",
      { class: "eb-tools" },
      h("a", {
        class: "btn small primary",
        href: "siir-gpt.html",
        text: T({ tr: "Türkçe Şiir GPT'yi aç (3,22M) →", en: "Open Turkish Poetry GPT (3.22M) →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "generate",
        text: T({ tr: "1,07M İnşaat GPT ile üret →", en: "Generate with 1.07M Civil GPT →" }),
      }),
    ),
  );

  root.replaceChildren(
    headerCard,
    xrayCard,
    predCard,
    attnCard,
    h("div", { class: "gp-bottom-grid" }, lossCard, gradCard, genCard),
    poetryBridge,
  );
  updateLive();
  mounted = true;
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "train" && !mounted) build();
});
document.addEventListener("lang-change", () => {
  if (mounted) build();
});
