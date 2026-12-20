/**
 * Flagship animated SVG diagram for Chapter 10 (BERT):
 * Starts from the exact same "Attention Is All You Need" (Vaswani et al., 2017) blueprint as Chapter 9,
 * and morphs it in 5 animated surgical steps into the Bidirectional Encoder-only BERT architecture.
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
      tr: "Bölüm 9'daki aynı başlangıç noktası: solda tüm kaynak cümleyi iki yandan okuyan Kodlayıcı (Encoder), sağda metni soldan sağa üreten Kod Çözücü (Decoder) ve ikisini bağlayan Çapraz Dikkat (K, V) köprüsü. GPT sağ kuleyi seçmişti — BERT tam tersi, sol kuleyi seçer!",
      en: "The exact same starting blueprint as Chapter 9: a bidirectional Encoder on the left, a causal Decoder on the right, and a Cross-Attention (K, V) bridge between them. Where GPT kept the right tower, BERT keeps the left tower!",
    },
    kept: { tr: "Kodlayıcı (6×) + Çapraz Dikkat + Kod Çözücü (6×)", en: "Encoder (6×) + Cross-Attention + Decoder (6×)" },
    changed: { tr: "Referans mimari (Post-LN, ReLU)", en: "Reference blueprint (Post-LN, ReLU)" },
  },
  {
    id: "drop-decoder",
    short: { tr: "2. Kod çözücüyü çıkar", en: "2. Drop Decoder" },
    title: {
      tr: "Adım 1 (Sadeleştirme): Kod Çözücü (Decoder) kulesi çıkarılır",
      en: "Step 1: Remove the Decoder tower",
    },
    summary: {
      tr: "Devlin ve ark. (2018, BERT) şunu fark etti: sınıflandırma, varlık tanıma (NER), metin içi cevap bulma ve anlamsal arama gibi anlama görevlerinde kelime kelime üretim gerekmez — asıl ihtiyaç her kelimenin hem solunu hem sağını aynı anda görmektir. Bu yüzden sağdaki Kod Çözücü kulesi çıkarılır.",
      en: "Devlin et al. (2018, BERT) observed that understanding tasks — classification, NER, extractive QA and semantic search — do not generate text left-to-right; they need deep bidirectional context on every word. So the right Decoder tower is removed.",
    },
    kept: { tr: "Çift yönlü Kodlayıcı (Encoder) kulesi", en: "Bidirectional Encoder tower" },
    changed: { tr: "Sağ Kod Çözücü (Decoder) kulesi silindi", en: "Right Decoder tower removed" },
  },
  {
    id: "drop-cross",
    short: { tr: "3. Köprüyü sil · Tam dikkat", en: "3. Drop Bridge · Full Attn" },
    title: {
      tr: "Adım 2 (Sadeleştirme): Çapraz Dikkat köprüsü kalkar, tam T × T dikkat merkezde kalır",
      en: "Step 2: Cross-Attention bridge vanishes; full T × T attention takes center stage",
    },
    summary: {
      tr: "Kod Çözücü gidince K, V köprüsü de düşer. Merkezde kalan saf Kodlayıcı bloğu son derece yalındır: maskesiz Çift Yönlü Çok Kafalı Öz-Dikkat (her token bütün sol ve sağ komşularını görür!) + İleri Beslemeli Ağ (FFN). Nedensel üçgen maske yoktur.",
      en: "With the Decoder gone, the K, V bridge vanishes too. The pure Encoder block moves to center: unmasked Bidirectional Multi-Head Self-Attention (every token attends left AND right!) + Feed-Forward Network (FFN), with no causal mask.",
    },
    kept: { tr: "Çift Yönlü Öz-Dikkat (T × T tam açık) + FFN", en: "Bidirectional Self-Attention (full T × T) + FFN" },
    changed: { tr: "Çapraz Dikkat köprüsü silindi, sıfır nedensel maske", en: "Cross-Attention bridge removed, zero causal mask" },
  },
  {
    id: "tri-embed",
    short: { tr: "4. [CLS]/[SEP] & 3'lü Gömme", en: "4. [CLS]/[SEP] & 3-Part Emb" },
    title: {
      tr: "Adım 3 (İyileştirme): 3 Parçalı Gömme (Token + Segment + Konum) ve GELU",
      en: "Step 3: 3-Part Embeddings (Token + Segment + Position) & GELU",
    },
    summary: {
      tr: "BERT iki cümleyi tek dizide okuyabilmek için başa [CLS] özet token'ı, cümlelerin arasına [SEP] ayıracı ve girişe 3 vektörün toplamını koyar: Token E + Segment (Seg A / Seg B) + Öğrenilen Konum P. FFN içinde ReLU yerine pürüzsüz GELU kullanılır.",
      en: "To read single sentences or sentence pairs, BERT prepends [CLS], separates sentences with [SEP], and sums three learned embeddings at the bottom: Token E + Segment (Seg A / Seg B) + Position P, while replacing ReLU with smooth GELU in the FFN.",
    },
    kept: { tr: "E[tok] + S[seg] + P[pos] · GELU · Ağırlık bağlı MLM", en: "E[tok] + S[seg] + P[pos] · GELU · Tied MLM" },
    changed: { tr: "Sinüs → Öğrenilen konum, Segment eklendi, ReLU → GELU", en: "Sine → Learned pos, Segment added, ReLU → GELU" },
  },
  {
    id: "stack-bert",
    short: { tr: "5. N× Yığ · MLM & [CLS]", en: "5. Stack N× · MLM & [CLS]" },
    title: {
      tr: "Sonuç: N× Bloklu BERT (Çift Yönlü Kodlayıcı)",
      en: "Result: N× Stacked BERT (Bidirectional Encoder)",
    },
    summary: {
      tr: "Aynı çift yönlü blok N kez yığılır (BERT-Base: 12, BERT-Large: 24 katman). Ön eğitimde üstte MLM başlığı yalnızca gizlenen %15 [MASK] konumlarında kayıp üretir; ince ayarda ise [CLS] sınıflandırmaya, her token NER/QA'ya veya tüm token'ların ortalaması RAG anlamsal aramasına bağlanır!",
      en: "The identical bidirectional block stacks N times (BERT-Base: 12, BERT-Large: 24 layers). During pretraining the MLM head scores only the 15% masked tokens; downstream, [CLS] drives classification, token states drive NER/QA, and pooled vectors power RAG search!",
    },
    kept: {
      tr: "N× [Bi-MHA (T × T) + FFN(GELU)] → MLM (yalnız [MASK]) + [CLS]",
      en: "N× [Bi-MHA (T × T) + FFN(GELU)] → MLM ([MASK] only) + [CLS]",
    },
    changed: { tr: "BERT-Base / BERT-Large / RoBERTa / ModernBERT ailesi", en: "BERT-Base / BERT-Large / RoBERTa / ModernBERT family" },
  },
];

const BERT_FAMILY = [
  {
    name: { tr: "Mini-BERT (Stüdyo)", en: "Mini-BERT (Studio)" },
    layers: 2,
    heads: 2,
    dim: 16,
    ctx: { tr: "10", en: "10" },
    params: { tr: "~5 B", en: "~5 K" },
  },
  {
    name: { tr: "BERT-Base (2018)", en: "BERT-Base (2018)" },
    layers: 12,
    heads: 12,
    dim: 768,
    ctx: { tr: "512", en: "512" },
    params: { tr: "110 M", en: "110 M" },
  },
  {
    name: { tr: "BERT-Large (2018)", en: "BERT-Large (2018)" },
    layers: 24,
    heads: 16,
    dim: 1024,
    ctx: { tr: "512", en: "512" },
    params: { tr: "340 M", en: "340 M" },
  },
  {
    name: { tr: "RoBERTa-Large (2019)", en: "RoBERTa-Large (2019)" },
    layers: 24,
    heads: 16,
    dim: 1024,
    ctx: { tr: "512", en: "512" },
    params: { tr: "355 M", en: "355 M" },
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

function buildBertSurgerySvg(stage: number): SVGElement {
  const el = svg("svg", {
    viewBox: "0 0 640 426",
    class: `gp-arch-svg bt-arch-svg stage-${stage}`,
    role: "img",
    "aria-label": T({
      tr: `Attention Is All You Need mimarisinden BERT'e dönüşüm: ${STAGES[stage].title.tr}`,
      en: `Morphing Attention Is All You Need into BERT: ${STAGES[stage].title.en}`,
    }),
  });

  const defs = svg("defs", {});
  const mkMarker = (id: string, cls: string) => {
    const m = svg("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" });
    m.append(svg("path", { d: "M 0 1.5 L 8.5 5 L 0 8.5 z", class: cls }));
    return m;
  };
  defs.append(
    mkMarker("bt-arr", "gp-arr-ink"),
    mkMarker("bt-arr-accent", "gp-arr-accent"),
    mkMarker("bt-arr-cut", "gp-arr-cut"),
    mkMarker("bt-arr-tie", "gp-arr-tie"),
  );
  el.append(defs);

  // Stage badge
  const badge = svg("g", { class: "gp-svg-badge" });
  badge.append(svg("rect", { x: 14, y: 10, width: 244, height: 26, rx: 13 }));
  badge.append(svgTextEl(136, 27, T(STAGES[stage].short), "gp-svg-badge-text"));
  el.append(badge);

  // -----------------------------------------------------------------
  // LEFT TOWER: ENCODER -> SURVIVES AND SLIDES TO CENTER AS BERT!
  // -----------------------------------------------------------------
  const shiftX = stage >= 2 ? 156 : 0;
  const enc = svg("g", { class: `gp-tower bt-encoder stage-${stage}`, style: `transform: translateX(${shiftX}px)` });

  if (stage === 4) {
    enc.append(
      svg("rect", { x: 42, y: 74, width: 248, height: 224, rx: 14, class: "gp-stack-ghost gp-ghost-2" }),
      svg("rect", { x: 34, y: 80, width: 248, height: 224, rx: 14, class: "gp-stack-ghost gp-ghost-1" }),
    );
  }

  enc.append(svg("rect", { x: 26, y: 86, width: 248, height: 224, rx: 14, class: stage >= 2 ? "gp-frame gp-frame-gpt" : "gp-frame" }));
  enc.append(
    svgTextEl(
      150,
      74,
      stage < 2
        ? T({ tr: "KODLAYICI (Encoder · N×)", en: "ENCODER (N×)" })
        : stage < 4
          ? T({ tr: "BERT BLOĞU (Encoder-Only)", en: "BERT BLOCK (Encoder-Only)" })
          : T({ tr: "BERT YIĞINI (N× Özdeş Blok)", en: "BERT STACK (N× Identical Blocks)" }),
      "gp-tower-title",
    ),
  );

  // Bottom Input + Embedding
  enc.append(
    box(
      44,
      376,
      212,
      36,
      stage < 3
        ? T({ tr: "Kaynak Metin", en: "Source Text" })
        : T({ tr: "[CLS] yapı [MASK] suyuna [SEP]", en: "[CLS] beam [MASK] water [SEP]" }),
      stage < 3
        ? T({ tr: "Kolon yükü taşır.", en: "Column carries load." })
        : T({ tr: "tek cümle veya A + [SEP] + B", en: "single sentence or A + [SEP] + B" }),
      "gp-io",
    ),
    box(
      44,
      324,
      212,
      38,
      stage < 3
        ? T({ tr: "Gömme (E) + Konum (P)", en: "Input Emb (E) + Pos (P)" })
        : T({ tr: "Token E + Segment S + Konum P", en: "Token E + Segment S + Pos P" }),
      stage < 3
        ? T({ tr: "sinüs konum kodları", en: "sinusoidal positions" })
        : T({ tr: "3 vektörün toplamı (öğrenilen)", en: "sum of 3 learned embeddings" }),
      "gp-emb",
    ),
    svg("path", { d: "M 150 376 L 150 364", class: "gp-wire gp-flow", "marker-end": "url(#bt-arr)" }),
    svg("path", { d: "M 150 324 L 150 312", class: "gp-wire gp-flow", "marker-end": "url(#bt-arr)" }),
  );

  // Inside Encoder block: Bidirectional Self-Attention (FULL T × T!) + FFN
  enc.append(
    svg("path", {
      d: "M 48 302 L 48 94",
      class: stage >= 2 ? "gp-highway gp-flow" : "gp-wire-res",
      "marker-end": stage >= 2 ? "url(#bt-arr-accent)" : undefined,
    }),
    box(
      68,
      244,
      192,
      44,
      T({ tr: "Çift Yönlü Tam Öz-Dikkat", en: "Bidirectional Self-Attention" }),
      T({ tr: "T × T tam açık (sol ← + → sağ)", en: "full T × T open (left ← + → right)" }),
      "gp-attn",
    ),
    box(68, 210, 192, 24, T({ tr: "Topla & Norm", en: "Add & LayerNorm" }), null, "gp-norm"),
    box(
      68,
      142,
      192,
      44,
      T({ tr: "İleri Beslemeli (FFN)", en: "Feed Forward (MLP)" }),
      stage < 3 ? "d → 4d (ReLU) → d" : "d → 4d (GELU) → d",
      "gp-ffn",
    ),
    box(68, 108, 192, 24, T({ tr: "Topla & Norm", en: "Add & LayerNorm" }), null, "gp-norm"),
    svg("path", { d: "M 164 244 L 164 234", class: "gp-wire" }),
    svg("path", { d: "M 164 210 L 164 188", class: "gp-wire" }),
    svg("path", { d: "M 164 142 L 164 132", class: "gp-wire" }),
  );

  // Top MLM + [CLS] Heads appear once Decoder is removed (stage >= 2)
  if (stage >= 2) {
    enc.append(
      svg("path", { d: "M 110 86 L 110 60", class: "gp-wire-accent gp-flow", "marker-end": "url(#bt-arr-accent)" }),
      svg("path", { d: "M 206 86 L 206 60", class: "gp-wire-accent gp-flow", "marker-end": "url(#bt-arr-accent)" }),
      box(
        34,
        18,
        126,
        40,
        T({ tr: "MLM Başlığı (Eᵀ)", en: "MLM Head (Eᵀ)" }),
        T({ tr: "yalnız [MASK] kaybı", en: "[MASK] loss only" }),
        "gp-head",
      ),
      box(170, 18, 110, 40, T({ tr: "[CLS] Başlığı", en: "[CLS] Head" }), T({ tr: "sınıf / NSP", en: "class / NSP" }), "bt-cls-box"),
    );
    if (stage >= 3) {
      // Weight tying arc from Token E on left to MLM Head Eᵀ
      enc.append(
        svg("path", {
          d: "M 44 342 C -18 342 -18 38 32 38",
          class: "gp-wire-tie",
          "marker-start": "url(#bt-arr-tie)",
          "marker-end": "url(#bt-arr-tie)",
        }),
        svg("rect", { x: -42, y: 174, width: 64, height: 32, rx: 8, class: "gp-tie-pill" }),
        svgTextEl(-10, 189, "E = Wᵀ", "gp-tie-text"),
        svgTextEl(-10, 201, T({ tr: "bağlı", en: "tied" }), "gp-tie-sub"),
      );
    }
  }

  el.append(enc);

  // -----------------------------------------------------------------
  // BRIDGE: CROSS-ATTENTION K, V WIRES (active stage 0, dangling stage 1, cut stage 2, gone stage >= 3)
  // -----------------------------------------------------------------
  const bridgeState = stage === 0 ? "active" : stage === 1 ? "dangling" : stage === 2 ? "removing" : "removed";
  const bridge = svg("g", { class: `gp-bridge state-${bridgeState}` });
  bridge.append(
    svg("path", {
      d: "M 260 120 C 318 120 318 212 374 212",
      class: stage === 2 ? "gp-wire-cut" : "gp-wire-accent gp-flow",
      "marker-end": stage === 2 ? "url(#bt-arr-cut)" : "url(#bt-arr-accent)",
    }),
    svg("rect", { x: 282, y: 152, width: 70, height: 22, rx: 11, class: "gp-kv-pill" }),
    svgTextEl(317, 167, "K, V →", "gp-kv-text"),
  );
  el.append(bridge);

  // -----------------------------------------------------------------
  // RIGHT TOWER: DECODER (visible stage 0, crossed-out stage 1, gone stage >= 2)
  // -----------------------------------------------------------------
  const decState = stage === 0 ? "active" : stage === 1 ? "removing" : "removed";
  const dec = svg("g", { class: `gp-tower gp-encoder state-${decState}` });
  dec.append(svg("rect", { x: 368, y: 86, width: 244, height: 224, rx: 12, class: "gp-frame" }));
  dec.append(svgTextEl(490, 74, T({ tr: "KOD ÇÖZÜCÜ (Decoder · N×)", en: "DECODER (N×)" }), "gp-tower-title"));

  dec.append(
    box(
      396,
      376,
      188,
      34,
      T({ tr: "Kaydırılmış Hedefler", en: "Shifted Outputs" }),
      T({ tr: "[BAŞLA] The column…", en: "[START] The column…" }),
      "gp-io",
    ),
    box(396, 326, 188, 34, T({ tr: "Gömme + Konum", en: "Output Emb + Pos" }), null, "gp-emb"),
    box(
      396,
      260,
      188,
      36,
      T({ tr: "Maskeli Öz-Dikkat", en: "Masked Self-Attn" }),
      T({ tr: "yalnız sol (j ≤ t)", en: "causal j ≤ t" }),
      "gp-attn",
    ),
    box(396, 198, 188, 36, T({ tr: "Çapraz Dikkat", en: "Cross-Attention" }), "Q ← Dec · K, V ← Enc", "gp-cross"),
    box(396, 136, 188, 34, T({ tr: "İleri Beslemeli (FFN)", en: "Feed Forward" }), "ReLU", "gp-ffn"),
    box(
      396,
      22,
      188,
      36,
      T({ tr: "Doğrusal + Softmax", en: "Linear + Softmax" }),
      T({ tr: "sonraki kelime üretimi", en: "left-to-right output" }),
      "gp-head",
    ),
    svg("path", { d: "M 490 376 L 490 362", class: "gp-wire", "marker-end": "url(#bt-arr)" }),
    svg("path", { d: "M 490 326 L 490 298", class: "gp-wire", "marker-end": "url(#bt-arr)" }),
    svg("path", { d: "M 490 86 L 490 60", class: "gp-wire", "marker-end": "url(#bt-arr)" }),
  );

  if (stage === 1) {
    dec.append(
      svg("line", { x1: 374, y1: 88, x2: 608, y2: 404, class: "gp-cut-line" }),
      svg("line", { x1: 608, y1: 88, x2: 374, y2: 404, class: "gp-cut-line" }),
      box(
        406,
        200,
        168,
        36,
        T({ tr: "✕ ÇIKARILDI", en: "✕ REMOVED" }),
        T({ tr: "Üretim kulesi gerekmez", en: "No decoder needed" }),
        "gp-removed-pill",
      ),
    );
  }
  el.append(dec);

  return el;
}

export function bertSurgeryDemo(): HTMLElement {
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
      {
        class: "gp-stage-pills",
        role: "tablist",
        "aria-label": T({ tr: "BERT mimari dönüşüm aşamaları", en: "BERT architecture morph stages" }),
      },
      ...STAGES.map((st, idx) => {
        const b = h("button", {
          type: "button",
          class: `btn small ${idx === state.stage ? "primary" : ""}`,
          role: "tab",
          "aria-selected": String(idx === state.stage),
          "data-focus": `bt-surg-${idx}`,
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
    const prevBtn = h("button", { type: "button", class: "btn small", text: T({ tr: "← Önceki", en: "← Prev" }) });
    const nextBtn = h("button", { type: "button", class: "btn small", text: T({ tr: "Sonraki →", en: "Next →" }) });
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

    const svgLegend = h(
      "div",
      { class: "pc-legend" },
      h(
        "span",
        { class: "pc-legend-item" },
        h("span", { class: "pc-swatch", style: "background:var(--series-1)" }),
        T({ tr: "Çift yönlü dikkat", en: "Bidirectional attention" }),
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
        T({ tr: "MLM Başlığı / Çapraz Dikkat", en: "MLM Head / Cross-Attn" }),
      ),
      h(
        "span",
        { class: "pc-legend-item" },
        h("span", { style: "color:var(--critical);font-weight:700", text: "✕" }),
        T({ tr: "Çıkarılan kule", en: "Removed tower" }),
      ),
    );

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

    const famTable =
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
                ...BERT_FAMILY.map((g) =>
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

    host.classList.toggle("gp-playing", timer !== null);
    host.replaceChildren(
      h("div", {
        class: "rq-demo-head",
        text: T({
          tr: "Attention Is All You Need (2017) → BERT (5 adımda dönüşüm)",
          en: "Attention Is All You Need (2017) → BERT (5-step morph)",
        }),
      }),
      pills,
      h("div", { class: "eb-tools" }, playBtn, prevBtn, nextBtn),
      h("div", { class: "gp-arch-stage" }, buildBertSurgerySvg(state.stage)),
      svgLegend,
      stageCard,
      famTable,
    );
  }

  paint();
  return host;
}
