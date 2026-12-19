/**
 * Flagship animated SVG diagram for Chapter 9 (GPT):
 * Starts from the iconic "Attention Is All You Need" (Vaswani et al., 2017) Encoder-Decoder blueprint
 * and morphs it in 5 animated surgical steps into the Decoder-only Pre-LN GPT architecture.
 */
import { h, svg } from "../../shared/core.js";
import type { Text } from "../../shared/chapters.ts";
import { keepFocus, T } from "./page.ts";

interface StageInfo {
  id: string;
  short: Text;
  title: Text;
  summary: Text;
  kept: Text;
  changed: Text;
}

const STAGES: StageInfo[] = [
  {
    id: "vaswani",
    short: { tr: "1. 2017 Transformer", en: "1. 2017 Transformer" },
    title: {
      tr: "Başlangıç: Attention Is All You Need (2017)",
      en: "Start: Attention Is All You Need (2017)",
    },
    summary: {
      tr: "Orijinal Transformer makine çevirisi için iki kulelidir: sol tarafta kaynak cümleyi çift yönlü okuyan Kodlayıcı (Encoder), sağ tarafta hedef cümleyi soldan sağa üreten Kod Çözücü (Decoder). Ortadaki Çapraz Dikkat (Cross-Attention) köprüsü, Kodlayıcının K ve V temsillerini Kod Çözücüye taşır.",
      en: "The original Transformer has two towers for machine translation: a bidirectional Encoder on the left reading the source sentence, and a causal Decoder on the right generating the target. A Cross-Attention bridge carries Encoder K and V into the Decoder.",
    },
    kept: { tr: "Kodlayıcı (6×) + Çapraz Dikkat + Kod Çözücü (6×)", en: "Encoder (6×) + Cross-Attention + Decoder (6×)" },
    changed: { tr: "Referans mimari (Post-LN, ReLU)", en: "Reference blueprint (Post-LN, ReLU)" },
  },
  {
    id: "drop-encoder",
    short: { tr: "2. Kodlayıcıyı çıkar", en: "2. Drop Encoder" },
    title: {
      tr: "Adım 1 (Sadeleştirme): Kodlayıcı (Encoder) kulesi çıkarılır",
      en: "Step 1: Remove the Encoder tower",
    },
    summary: {
      tr: "Radford ve ark. (2018, GPT-1) kritik bir soru sordu: çeviri yerine genel dil modellemesinde ayrı bir kaynak kulesine gerçekten gerek var mı? Soru, bağlam ve cevap aynı tek metin akışının içine arka arkaya yazılabilir — bu yüzden sol Kodlayıcı bloğu tamamen kaldırılır.",
      en: "Radford et al. (2018, GPT-1) asked a pivotal question: for general language modeling, do we need a separate source tower at all? Prompt, context and answer can live in one single sequence — so the entire left Encoder tower is removed.",
    },
    kept: { tr: "Tek bir metin akışı + Kod Çözücü yığını", en: "Single token stream + Decoder stack" },
    changed: { tr: "Sol Kodlayıcı (Encoder) kulesi silindi", en: "Left Encoder tower removed" },
  },
  {
    id: "drop-cross",
    short: { tr: "3. Çapraz dikkati sil", en: "3. Drop Cross-Attn" },
    title: {
      tr: "Adım 2 (Sadeleştirme): Çapraz Dikkat (Cross-Attention) kaldırılır",
      en: "Step 2: Remove Cross-Attention",
    },
    summary: {
      tr: "Kodlayıcı gittiğine göre K ve V getirecek ayrı bir bellek kalmadı. Kod Çözücü içindeki orta alt-katman (Cross-Attention) ve köprü okları çıkarılır. Blok artık son derece yalındır: yalnızca Nedensel Öz-Dikkat (Masked Self-Attention) + İleri Beslemeli Ağ (FFN).",
      en: "With no Encoder left to supply external K and V, the middle Cross-Attention sub-layer and bridge arrows vanish. Each block is now radically clean: only Masked Causal Self-Attention + Feed-Forward Network (FFN).",
    },
    kept: { tr: "Nedensel Öz-Dikkat + FFN (2 alt-katman)", en: "Masked Causal Self-Attention + FFN (2 sub-layers)" },
    changed: { tr: "Çapraz Dikkat alt-katmanı ve K/V köprüsü silindi", en: "Cross-Attention sub-layer and K/V bridge removed" },
  },
  {
    id: "preln-gelu",
    short: { tr: "4. Pre-LN, GELU & Eᵀ", en: "4. Pre-LN, GELU & Eᵀ" },
    title: {
      tr: "Adım 3 (İyileştirme): Pre-LN artık otoyolu, GELU ve Ağırlık Bağlama",
      en: "Step 3: Pre-LN residual highway, GELU & Weight Tying",
    },
    summary: {
      tr: "GPT-1 → GPT-2 geçişinde 3 kritik mühendislik iyileştirmesi yapılır: (1) LayerNorm alt-katmanların önüne taşınır (Pre-LN), böylece dikey Artık Akış (Residual Highway) hiçbir normalizasyonla kesilmeden gradyanı doğrudan ilk katmanlara taşır; (2) ReLU yerine pürüzsüz GELU kullanılır; (3) Giriş gömme matrisi E, çıkış tahmin başlığı Eᵀ ile bağlanır (weight tying).",
      en: "From GPT-1 to GPT-2, three key upgrades land: (1) LayerNorm moves before each sub-layer (Pre-LN), leaving a clean unobstructed Residual Highway for gradients; (2) smooth GELU replaces ReLU; (3) input embedding E is tied to the output LM head Eᵀ.",
    },
    kept: { tr: "Kesintisiz artık otoyolu + GELU + E = W_outᵀ", en: "Unobstructed residual highway + GELU + E = W_outᵀ" },
    changed: { tr: "Post-LN → Pre-LN, ReLU → GELU, son LN eklendi", en: "Post-LN → Pre-LN, ReLU → GELU, final LN added" },
  },
  {
    id: "stack-gpt",
    short: { tr: "5. N× Yığ → GPT", en: "5. Stack N× → GPT" },
    title: {
      tr: "Sonuç: N× Özdeş Bloklu GPT (Decoder-Only)",
      en: "Result: N× Stacked GPT (Decoder-Only)",
    },
    summary: {
      tr: "Aynı yalın blok N kez üst üste dizilir (GPT-1: 12, GPT-2 XL: 48, GPT-3: 96 katman). Eğitimde tüm T konum aynı anda bir sonraki token'ı tahmin ederek paralel kayıp üretir; üretimde ise model her seferinde son konumun olasılık dağılımından bir token seçip akışın sonuna ekler.",
      en: "The same clean block is stacked N times (GPT-1: 12, GPT-2 XL: 48, GPT-3: 96 layers). During training all T positions predict their next token in parallel; during generation the model samples from the last position and appends one token at a time.",
    },
    kept: {
      tr: "N× [LN → Masked MHA → + → LN → FFN(GELU) → +] → LN → Eᵀ → Softmax",
      en: "N× [LN → Masked MHA → + → LN → FFN(GELU) → +] → LN → Eᵀ → Softmax",
    },
    changed: { tr: "Ölçeklenebilir tek tip GPT ailesi (GPT-1 → GPT-4+)", en: "Scalable uniform GPT family (GPT-1 → GPT-4+)" },
  },
];

const GPT_GENERATIONS = [
  {
    name: { tr: "Mini-GPT (Stüdyo)", en: "Mini-GPT (Studio)" },
    layers: 2,
    heads: 2,
    dim: 16,
    ctx: { tr: "10", en: "10" },
    params: { tr: "~5 B", en: "~5 K" },
  },
  {
    name: { tr: "GPT-1 (2018)", en: "GPT-1 (2018)" },
    layers: 12,
    heads: 12,
    dim: 768,
    ctx: { tr: "512", en: "512" },
    params: { tr: "117 M", en: "117 M" },
  },
  {
    name: { tr: "GPT-2 XL (2019)", en: "GPT-2 XL (2019)" },
    layers: 48,
    heads: 25,
    dim: 1600,
    ctx: { tr: "1.024", en: "1,024" },
    params: { tr: "1,5 Mr", en: "1.5 B" },
  },
  {
    name: { tr: "GPT-3 (2020)", en: "GPT-3 (2020)" },
    layers: 96,
    heads: 96,
    dim: 12288,
    ctx: { tr: "2.048", en: "2,048" },
    params: { tr: "175 Mr", en: "175 B" },
  },
];

const state = { stage: 0 };

function svgTextEl(x: number, y: number, text: string, cls = ""): SVGElement {
  const el = svg("text", { x, y, class: cls, "text-anchor": "middle" });
  el.textContent = text;
  return el;
}

function box(x: number, y: number, w: number, hh: number, label: string, sub: string | null, cls: string): SVGElement {
  const g = svg("g", { class: `gp-box ${cls}` });
  g.append(svg("rect", { x, y, width: w, height: hh, rx: 7 }));
  if (sub) {
    g.append(svgTextEl(x + w / 2, y + hh / 2 - 4, label, "gp-box-title"));
    g.append(svgTextEl(x + w / 2, y + hh / 2 + 11, sub, "gp-box-sub"));
  } else {
    g.append(svgTextEl(x + w / 2, y + hh / 2 + 4, label, "gp-box-title"));
  }
  return g;
}

function buildArchitectureSvg(stage: number): SVGElement {
  const el = svg("svg", {
    viewBox: "0 0 640 420",
    class: `gp-arch-svg stage-${stage}`,
    role: "img",
    "aria-label": T({
      tr: `Attention Is All You Need mimarisinden GPT'ye dönüşüm: ${STAGES[stage].title.tr}`,
      en: `Morphing Attention Is All You Need into GPT: ${STAGES[stage].title.en}`,
    }),
  });

  // Arrowhead markers
  const defs = svg("defs", {});
  const mkMarker = (id: string, cls: string) => {
    const m = svg("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" });
    m.append(svg("path", { d: "M 0 1.5 L 8.5 5 L 0 8.5 z", class: cls }));
    return m;
  };
  defs.append(
    mkMarker("gp-arr", "gp-arr-ink"),
    mkMarker("gp-arr-accent", "gp-arr-accent"),
    mkMarker("gp-arr-cut", "gp-arr-cut"),
    mkMarker("gp-arr-tie", "gp-arr-tie"),
  );
  el.append(defs);

  // Subtle stage badge inside SVG top-left
  const badge = svg("g", { class: "gp-svg-badge" });
  badge.append(svg("rect", { x: 14, y: 12, width: 230, height: 26, rx: 13 }));
  badge.append(svgTextEl(129, 29, T(STAGES[stage].short), "gp-svg-badge-text"));
  el.append(badge);

  // -----------------------------------------------------------------
  // LEFT TOWER: ENCODER (visible stage 0, crossed-out stage 1, faded gone stage >= 2)
  // -----------------------------------------------------------------
  const encState = stage === 0 ? "active" : stage === 1 ? "removing" : "removed";
  const enc = svg("g", { class: `gp-tower gp-encoder state-${encState}` });
  enc.append(svg("rect", { x: 26, y: 86, width: 214, height: 222, rx: 12, class: "gp-frame" }));
  enc.append(svgTextEl(133, 76, T({ tr: "KODLAYICI (Encoder · N×)", en: "ENCODER (N×)" }), "gp-tower-title"));

  // Input bottom -> Encoder -> top
  enc.append(
    svg("path", { d: "M 133 372 L 133 348", class: "gp-wire", "marker-end": "url(#gp-arr)" }),
    svg("path", { d: "M 133 316 L 133 292", class: "gp-wire", "marker-end": "url(#gp-arr)" }),
    svg("path", { d: "M 133 250 L 133 228", class: "gp-wire", "marker-end": "url(#gp-arr)" }),
    svg("path", { d: "M 133 196 L 133 176", class: "gp-wire", "marker-end": "url(#gp-arr)" }),
    svg("path", { d: "M 133 136 L 133 116", class: "gp-wire", "marker-end": "url(#gp-arr)" }),
  );
  // Encoder residual arcs
  enc.append(
    svg("path", { d: "M 133 298 C 40 298 40 212 60 212", class: "gp-wire-res" }),
    svg("path", { d: "M 133 184 C 40 184 40 108 60 108", class: "gp-wire-res" }),
  );

  enc.append(
    box(46, 372, 174, 34, T({ tr: "Kaynak Metin", en: "Source Text" }), "Kolon yükü taşır.", "gp-io"),
    box(46, 316, 174, 32, T({ tr: "Gömme + Konum", en: "Input Emb + Pos" }), null, "gp-emb"),
    box(
      58,
      250,
      150,
      40,
      T({ tr: "Çift Yönlü Dikkat", en: "Multi-Head Attn" }),
      T({ tr: "tüm kaynak açık", en: "bidirectional" }),
      "gp-attn",
    ),
    box(58, 198, 150, 28, T({ tr: "Topla & Norm", en: "Add & Norm" }), null, "gp-norm"),
    box(58, 138, 150, 36, T({ tr: "İleri Beslemeli (FFN)", en: "Feed Forward" }), "ReLU", "gp-ffn"),
    box(58, 94, 150, 26, T({ tr: "Topla & Norm", en: "Add & Norm" }), null, "gp-norm"),
  );

  if (stage === 1) {
    // Dramatic red surgical X over Encoder
    enc.append(
      svg("line", { x1: 30, y1: 88, x2: 236, y2: 398, class: "gp-cut-line" }),
      svg("line", { x1: 236, y1: 88, x2: 30, y2: 398, class: "gp-cut-line" }),
      box(
        52,
        200,
        162,
        34,
        T({ tr: "✕ ÇIKARILDI", en: "✕ REMOVED" }),
        T({ tr: "Tek akış yeterli", en: "Single stream suffices" }),
        "gp-removed-pill",
      ),
    );
  }
  el.append(enc);

  // -----------------------------------------------------------------
  // BRIDGE: CROSS-ATTENTION K, V WIRES (visible stage 0-1, cutting stage 2, gone stage >= 3)
  // -----------------------------------------------------------------
  const bridgeState = stage === 0 ? "active" : stage === 1 ? "dangling" : stage === 2 ? "removing" : "removed";
  const bridge = svg("g", { class: `gp-bridge state-${bridgeState}` });
  bridge.append(
    svg("path", {
      d: "M 208 107 C 278 107 264 210 342 210",
      class: stage === 2 ? "gp-wire-cut" : "gp-wire-accent gp-flow",
      "marker-end": stage === 2 ? "url(#gp-arr-cut)" : "url(#gp-arr-accent)",
    }),
    svg("rect", { x: 244, y: 146, width: 70, height: 22, rx: 11, class: "gp-kv-pill" }),
    svgTextEl(279, 161, "K, V →", "gp-kv-text"),
  );
  el.append(bridge);

  // -----------------------------------------------------------------
  // RIGHT TOWER: DECODER -> MORPHS INTO CENTERED GPT STACK!
  // -----------------------------------------------------------------
  const shiftX = stage >= 2 ? -96 : 0; // slides gracefully toward center once encoder vanishes
  const dec = svg("g", { class: `gp-tower gp-decoder stage-${stage}`, style: `transform: translateX(${shiftX}px)` });

  // Stacked N× depth cards behind block at stage 4
  if (stage === 4) {
    dec.append(
      svg("rect", { x: 326, y: 74, width: 256, height: 230, rx: 14, class: "gp-stack-ghost gp-ghost-2" }),
      svg("rect", { x: 318, y: 80, width: 256, height: 230, rx: 14, class: "gp-stack-ghost gp-ghost-1" }),
    );
  }

  // Main Decoder / GPT Block frame
  dec.append(svg("rect", { x: 310, y: 86, width: 256, height: 230, rx: 14, class: stage >= 3 ? "gp-frame gp-frame-gpt" : "gp-frame" }));
  dec.append(
    svgTextEl(
      438,
      74,
      stage < 2
        ? T({ tr: "KOD ÇÖZÜCÜ (Decoder · N×)", en: "DECODER (N×)" })
        : stage < 4
          ? T({ tr: "GPT BLOĞU (Decoder-Only)", en: "GPT BLOCK (Decoder-Only)" })
          : T({ tr: "GPT YIĞINI (N× Özdeş Blok)", en: "GPT STACK (N× Identical Blocks)" }),
      "gp-tower-title",
    ),
  );

  // Bottom Input & Embedding
  dec.append(
    box(
      344,
      374,
      188,
      34,
      stage < 2
        ? T({ tr: "Kaydırılmış Hedefler", en: "Shifted Outputs" })
        : T({ tr: "Token Akışı x₀ … xₜ₋₁", en: "Token Stream x₀ … xₜ₋₁" }),
      stage < 2
        ? T({ tr: "[BAŞLA] The column…", en: "[START] The column…" })
        : T({ tr: "tek akış: istem + cevap", en: "one stream: prompt + reply" }),
      "gp-io",
    ),
    box(344, 326, 188, 34, T({ tr: "Token Gömme (E) + Konum (P)", en: "Token Emb (E) + Pos (P)" }), null, "gp-emb"),
    svg("path", { d: "M 438 374 L 438 362", class: "gp-wire gp-flow", "marker-end": "url(#gp-arr)" }),
    svg("path", { d: "M 438 326 L 438 312", class: "gp-wire gp-flow", "marker-end": "url(#gp-arr)" }),
  );

  // Top Output Head & Softmax
  dec.append(
    box(
      344,
      20,
      188,
      38,
      stage >= 3
        ? T({ tr: "LM Başlığı (Eᵀ) + Softmax", en: "LM Head (Eᵀ) + Softmax" })
        : T({ tr: "Doğrusal + Softmax", en: "Linear + Softmax" }),
      T({ tr: "Sonraki token olasılıkları P(xₜ₊₁)", en: "Next-token probabilities P(xₜ₊₁)" }),
      "gp-head",
    ),
    svg("path", { d: "M 438 86 L 438 60", class: "gp-wire gp-flow", "marker-end": "url(#gp-arr)" }),
  );

  if (stage <= 2) {
    // Post-LN layout (2017 / GPT-1) with Cross-Attention present (stage 0-1) or crossed-out (stage 2)
    // Masked MHA at bottom of block
    dec.append(
      box(
        350,
        268,
        176,
        38,
        T({ tr: "Maskeli Öz-Dikkat", en: "Masked Self-Attn" }),
        T({ tr: "yalnız j ≤ t (nedensel)", en: "causal j ≤ t only" }),
        "gp-attn",
      ),
      box(350, 240, 176, 22, T({ tr: "Topla & Norm (Post-LN)", en: "Add & Norm (Post-LN)" }), null, "gp-norm"),
      svg("path", { d: "M 438 268 L 438 262", class: "gp-wire" }),
    );
    // Cross-Attention middle sub-layer (dimmed/crossed at stage 2)
    const crossG = svg("g", { class: stage === 2 ? "gp-sub-removing" : "gp-sub-active" });
    crossG.append(
      box(350, 192, 176, 36, T({ tr: "Çapraz Dikkat (Cross-Attn)", en: "Cross-Attention" }), "Q ← Dec · K, V ← Enc", "gp-cross"),
      box(350, 166, 176, 22, T({ tr: "Topla & Norm", en: "Add & Norm" }), null, "gp-norm"),
    );
    if (stage === 2) {
      crossG.append(
        svg("line", { x1: 350, y1: 166, x2: 526, y2: 228, class: "gp-cut-line" }),
        svg("line", { x1: 526, y1: 166, x2: 350, y2: 228, class: "gp-cut-line" }),
      );
    }
    dec.append(crossG);
    // FFN top of block
    dec.append(
      box(350, 122, 176, 34, T({ tr: "İleri Beslemeli (FFN)", en: "Feed Forward" }), "ReLU (d → 4d → d)", "gp-ffn"),
      box(350, 94, 176, 22, T({ tr: "Topla & Norm (Post-LN)", en: "Add & Norm (Post-LN)" }), null, "gp-norm"),
      svg("path", { d: "M 438 240 L 438 228", class: "gp-wire" }),
      svg("path", { d: "M 438 166 L 438 156", class: "gp-wire" }),
      svg("path", { d: "M 438 122 L 438 116", class: "gp-wire" }),
    );
  } else {
    // Stage 3 & 4: Clean Pre-LN GPT Block with Unobstructed Residual Highway + GELU + Final LN + Weight Tying!
    // Glowing unobstructed residual highway on left side of block
    dec.append(
      svg("path", { d: "M 332 316 L 332 88", class: "gp-highway gp-flow", "marker-end": "url(#gp-arr-accent)" }),
      svgTextEl(323, 204, "x", "gp-highway-label"),
      // Branch 1: LN1 -> Masked Causal MHA -> (+)
      svg("path", { d: "M 332 296 L 356 296", class: "gp-wire" }),
      box(356, 282, 184, 24, "LayerNorm₁ (Pre-LN)", null, "gp-norm gp-norm-pre"),
      svg("path", { d: "M 448 282 L 448 272", class: "gp-wire" }),
      box(
        356,
        232,
        184,
        38,
        T({ tr: "Maskeli Nedensel Dikkat", en: "Masked Causal MHA" }),
        T({ tr: "Q, K, V aynı akış · j ≤ t", en: "Q, K, V same stream · j ≤ t" }),
        "gp-attn gp-attn-glow",
      ),
      svg("path", { d: "M 448 232 L 448 214 L 341 214", class: "gp-wire-accent", "marker-end": "url(#gp-arr-accent)" }),
      svg("circle", { cx: 332, cy: 214, r: 9, class: "gp-plus-node" }),
      svgTextEl(332, 218, "+", "gp-plus-text"),
      // Branch 2: LN2 -> FFN(GELU) -> (+)
      svg("path", { d: "M 332 192 L 356 192", class: "gp-wire" }),
      box(356, 178, 184, 24, "LayerNorm₂ (Pre-LN)", null, "gp-norm gp-norm-pre"),
      svg("path", { d: "M 448 178 L 448 168", class: "gp-wire" }),
      box(356, 126, 184, 40, T({ tr: "İleri Beslemeli (FFN)", en: "Feed Forward (MLP)" }), "d → 4d (GELU) → d", "gp-ffn gp-ffn-glow"),
      svg("path", { d: "M 448 126 L 448 106 L 341 106", class: "gp-wire-accent", "marker-end": "url(#gp-arr-accent)" }),
      svg("circle", { cx: 332, cy: 106, r: 9, class: "gp-plus-node" }),
      svgTextEl(332, 110, "+", "gp-plus-text"),
      // Final LN pill at top of stack
      box(386, 62, 104, 20, T({ tr: "Son LayerNorm", en: "Final LayerNorm" }), null, "gp-norm gp-norm-pre"),
      // Weight tying dashed arc on right: E <-> Eᵀ
      svg("path", {
        d: "M 534 343 C 618 343 618 39 534 39",
        class: "gp-wire-tie",
        "marker-start": "url(#gp-arr-tie)",
        "marker-end": "url(#gp-arr-tie)",
      }),
      svg("rect", { x: 560, y: 176, width: 72, height: 34, rx: 8, class: "gp-tie-pill" }),
      svgTextEl(596, 191, "E = Wᵀ", "gp-tie-text"),
      svgTextEl(596, 204, T({ tr: "ağırlık bağ.", en: "tied" }), "gp-tie-sub"),
    );
  }

  el.append(dec);
  return el;
}

export function architectureSurgeryDemo(): HTMLElement {
  const host = h("div", { class: "t-demo eb-demo gp-surgery-demo" });
  let timer: ReturnType<typeof setInterval> | null = null;

  const stop = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  function paint() {
    const info = STAGES[state.stage];
    const pills = h(
      "div",
      { class: "gp-stage-pills", role: "tablist", "aria-label": T({ tr: "Mimari dönüşüm aşamaları", en: "Architecture morph stages" }) },
      ...STAGES.map((st, idx) => {
        const b = h("button", {
          type: "button",
          class: `btn small ${idx === state.stage ? "primary" : ""}`,
          role: "tab",
          "aria-selected": String(idx === state.stage),
          "data-focus": `gp-surg-${idx}`,
          text: T(st.short),
        });
        b.addEventListener("click", () => {
          stop();
          state.stage = idx;
          keepFocus(host, paint);
        });
        return b;
      }),
    );

    const playBtn = h("button", {
      type: "button",
      class: "btn small primary",
      text: timer ? T({ tr: "❚❚ Durdur", en: "❚❚ Pause" }) : T({ tr: "▶ Dönüşümü oynat", en: "▶ Play morph" }),
    });
    const prevBtn = h("button", {
      type: "button",
      class: "btn small",
      text: T({ tr: "← Önceki", en: "← Prev" }),
    });
    const nextBtn = h("button", {
      type: "button",
      class: "btn small",
      text: T({ tr: "Sonraki →", en: "Next →" }),
    });
    prevBtn.disabled = state.stage === 0;
    nextBtn.disabled = state.stage === STAGES.length - 1;

    prevBtn.addEventListener("click", () => {
      stop();
      if (state.stage > 0) {
        state.stage--;
        paint();
      }
    });
    nextBtn.addEventListener("click", () => {
      stop();
      if (state.stage < STAGES.length - 1) {
        state.stage++;
        paint();
      }
    });
    playBtn.addEventListener("click", () => {
      if (timer) {
        stop();
        paint();
        return;
      }
      if (state.stage === STAGES.length - 1) state.stage = 0;
      paint();
      timer = setInterval(() => {
        if (!host.isConnected || host.closest("[hidden]")) {
          stop();
          return;
        }
        if (state.stage >= STAGES.length - 1) {
          stop();
          paint();
          return;
        }
        state.stage++;
        paint();
      }, 1600);
      paint();
    });

    const stageCard = h(
      "div",
      { class: "gp-stage-note", role: "status", "aria-live": "polite" },
      h("strong", { text: T(info.title) }),
      h("p", { text: T(info.summary) }),
      h(
        "div",
        { class: "gp-stage-diff" },
        h("span", { class: "gp-diff-pill kept", text: `${T({ tr: "Kalan:", en: "Kept:" })} ${T(info.kept)}` }),
        h("span", { class: "gp-diff-pill changed", text: `${T({ tr: "Değişiklik:", en: "Change:" })} ${T(info.changed)}` }),
      ),
    );

    const genTable =
      state.stage === 4
        ? h(
            "div",
            { class: "yo-table-wrap gp-gen-wrap" },
            h(
              "table",
              { class: "yo-table compact" },
              h(
                "thead",
                {},
                h(
                  "tr",
                  {},
                  h("th", { text: T({ tr: "Model", en: "Model" }) }),
                  h("th", { text: "N" }),
                  h("th", { text: T({ tr: "Kafa", en: "Heads" }) }),
                  h("th", { text: "d" }),
                  h("th", { text: T({ tr: "Bağlam", en: "Context" }) }),
                  h("th", { text: T({ tr: "Parametre", en: "Params" }) }),
                ),
              ),
              h(
                "tbody",
                {},
                ...GPT_GENERATIONS.map((g) =>
                  h(
                    "tr",
                    {},
                    h("th", { scope: "row", text: T(g.name) }),
                    h("td", { text: String(g.layers) }),
                    h("td", { text: String(g.heads) }),
                    h("td", { text: String(g.dim) }),
                    h("td", { text: T(g.ctx) }),
                    h("td", { text: T(g.params) }),
                  ),
                ),
              ),
            ),
          )
        : null;

    const svgLegend = h(
      "div",
      { class: "pc-legend" },
      h(
        "span",
        { class: "pc-legend-item" },
        h("span", { class: "pc-swatch", style: "background:var(--series-1)" }),
        T({ tr: "Dikkat & Artık otoyol", en: "Attention & Residual highway" }),
      ),
      h(
        "span",
        { class: "pc-legend-item" },
        h("span", { class: "pc-swatch", style: "background:var(--series-3)" }),
        T({ tr: "FFN (GELU) & Ağırlık bağlama", en: "FFN (GELU) & Weight tying" }),
      ),
      h(
        "span",
        { class: "pc-legend-item" },
        h("span", { class: "pc-swatch", style: "background:var(--series-2)" }),
        T({ tr: "Çapraz dikkat / LM Başlığı", en: "Cross-Attn / LM Head" }),
      ),
      h(
        "span",
        { class: "pc-legend-item" },
        h("span", { style: "color:var(--critical);font-weight:700", text: "✕" }),
        T({ tr: "Çıkarılan parça", en: "Removed component" }),
      ),
    );

    host.replaceChildren(
      h("div", {
        class: "rq-demo-head",
        text: T({
          tr: "Attention Is All You Need (2017) → GPT (5 adımda dönüşüm)",
          en: "Attention Is All You Need (2017) → GPT (5-step morph)",
        }),
      }),
      pills,
      h("div", { class: "eb-tools" }, playBtn, prevBtn, nextBtn),
      h("div", { class: "gp-arch-stage" }, buildArchitectureSvg(state.stage)),
      svgLegend,
      stageCard,
      genTable,
    );
  }

  paint();
  return host;
}
