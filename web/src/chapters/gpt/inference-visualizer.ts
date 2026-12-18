/**
 * Side-by-side 3Blue1Brown-style GPT Inference & 2D Embedding-Space Evolution visualizer
 * for Chapter 9 (Theory, section #gp-inference).
 *
 * Left panel:  Bottom-to-top GPT network (Prompt enters bottom inside context window → rises
 *              through E+P, Block 1 Attn/FFN, Block 2 Attn/FFN → ONLY the last column enters
 *              Final LN → Unembedding W_U → Softmax(z/T) → Next token exits top → curved
 *              feedback arrow appends it back into the bottom prompt!).
 * Right panel: Real 16D → 2D PCA embedding space of the trained Float64 GPT showing every
 *              vocabulary word's landmark, live Temperature/Top-k/Top-p probability halos, and
 *              the last token's residual vector flying layer-by-layer onto the next token!
 */
import { h } from "../../shared/core.js";
import { I18N } from "../../shared/i18n.js";
import { button, nf, pct, slider, T } from "./page.ts";
import {
  cosineVec,
  getInferenceModel,
  sampleCandidateToken,
  tokenEmbeddingOf,
  traceInferenceStep,
  type CachedInferenceModel,
  type InferenceLang,
  type InferenceStepTrace,
  type ScoredCandidate,
} from "./inference-engine.ts";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag: string, attrs: Record<string, string | number> = {}, ...children: (Node | string | null)[]): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const ch of children) {
    if (ch === null) continue;
    el.append(typeof ch === "string" ? document.createTextNode(ch) : ch);
  }
  return el;
}

const currentLang = (): InferenceLang => (I18N.lang === "en" ? "en" : "tr");

function snf(v: number, digits = 2): string {
  const r = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
  const s = nf(Math.abs(r), digits);
  return r > 0 ? `+${s}` : r < 0 ? `−${s}` : s;
}

/** Build a 16-cell blue(−)/red(+) color strip representing a real Float64 embedding or residual vector. */
function vecStrip(values: readonly number[], maxAbs: number, label: string): HTMLElement {
  const scale = Math.max(0.25, maxAbs);
  return h(
    "div",
    { class: "gp-vec-strip", role: "img", "aria-label": label },
    ...values.map((v, k) => {
      const mag = Math.min(1, Math.abs(v) / scale);
      const pctFill = Math.round(mag * 82);
      const hue = v >= 0 ? "var(--series-2)" : "var(--series-1)";
      return h("span", {
        class: "gp-vec-cell",
        style: `background: color-mix(in srgb, ${hue} ${pctFill}%, var(--surface-2));`,
        title: `d${k} = ${snf(v, 3)}`,
      });
    }),
  );
}

/** Format the first 4 coordinates of a 16D vector cleanly: "[+0,42; −0,18; +0,31; −0,09; …]". */
function vecPreview(values: readonly number[], n = 4): string {
  return `[${values
    .slice(0, n)
    .map((v) => snf(v, 2))
    .join("; ")}; …]`;
}

const STAGE_SHORT: readonly { tr: string; en: string }[] = [
  { tr: "1. E + P", en: "1. E + P" },
  { tr: "2. B1 Dikkat", en: "2. B1 Attn" },
  { tr: "3. B1 FFN", en: "3. B1 FFN" },
  { tr: "4. B2 Dikkat", en: "4. B2 Attn" },
  { tr: "5. B2 FFN", en: "5. B2 FFN" },
  { tr: "6. LN → W_U", en: "6. LN → W_U" },
  { tr: "7. Softmax(z/T)", en: "7. Softmax(z/T)" },
];

/** Render the real Float64 equations & live numerical breakdown for any stage 0..6 (compact inline or full pop-up). */
function renderStageMathBody(
  model: CachedInferenceModel,
  tr: InferenceStepTrace,
  stage: number,
  sampled: ScoredCandidate,
  temperature: number,
  expanded: boolean,
): HTMLElement {
  const lastRow = tr.tokenEmbeddings[tr.tokenEmbeddings.length - 1];
  const d = model.studio.cfg.dim;
  const det = tr.details;
  const rowsLimit = expanded ? d : 6;

  if (stage === 0) {
    // 1. Token Embedding × √d + Positional Code
    const rows = Array.from({ length: rowsLimit }, (_, k) =>
      h(
        "tr",
        {},
        h("th", { scope: "row", class: "eb-mono", text: `d${k}` }),
        h("td", { class: "eb-mono", text: snf(lastRow.embed[k], 3) }),
        h("td", { class: "eb-mono", text: snf(lastRow.embed[k] * det.scaleEmbed, 3) }),
        h("td", { class: "eb-mono", text: snf(lastRow.posVec[k], 3) }),
        h("td", { class: "eb-mono gp-math-res", text: snf(lastRow.inputVec[k], 3) }),
      ),
    );
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `x₀["${lastRow.token}", pos=${lastRow.pos}] = E[#${lastRow.id}] · √${d} + P[${lastRow.pos}]   (√${d} = ${nf(det.scaleEmbed, 0)}, ‖x₀‖ = ${nf(tr.stages[0].norm, 2)})`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Son girdi token'ı "${lastRow.token}" (sözlük kimliği #${lastRow.id}) için E tablosundan 16 sayılık satır okunur, √16 = 4 ile ölçeklenir ve konum ${lastRow.pos}'nin konum vektörü P[${lastRow.pos}] eklenir.`,
          en: `For the last input token "${lastRow.token}" (vocab ID #${lastRow.id}), its 16-number row is looked up in E, scaled by √16 = 4, and added to position ${lastRow.pos}'s vector P[${lastRow.pos}].`,
        }),
      }),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left gp-inf-table" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "Bileşen", en: "Dim" }) }),
              h("th", { scope: "col", text: `E["${lastRow.token}"]` }),
              h("th", { scope: "col", text: `× √${d}` }),
              h("th", { scope: "col", text: `+ P[${lastRow.pos}]` }),
              h("th", { scope: "col", text: "= x₀" }),
            ),
          ),
          h("tbody", {}, ...rows),
        ),
      ),
      !expanded
        ? h("p", {
            class: "at-toy-msub",
            text: T({
              tr: "İlk 6 bileşen gösteriliyor — tüm 16 bileşen için ⤢ Ayrıntılı açılım (Pop-up) düğmesine tıklayın.",
              en: "Showing first 6 of 16 dimensions — click ⤢ Detailed math (Pop-up) to inspect all 16.",
            }),
          })
        : null,
    );
  }

  if (stage === 1 || stage === 3) {
    // 2. Block 1 / 4. Block 2 — Pre-LN + Causal Multi-Head Self-Attention + Residual
    const bIdx = stage === 1 ? 0 : 1;
    const attn = det.attnBlocks[bIdx];
    const prevCos = tr.stages[stage - 1].cosToTop1;
    const curCos = tr.stages[stage].cosToTop1;
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `x̃ = x + MaskedMHA(LN₁(x))   |   A_h = softmax(Q_h K_hᵀ / √${attn.headDim} + M)   (√${attn.headDim} ≈ ${nf(Math.sqrt(attn.headDim), 2)})`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Blok ${bIdx + 1} önce Pre-LN uygular (μ = ${snf(attn.lnMean, 3)}, σ = ${nf(attn.lnStd, 3)}). Sonra 2 başlık (her biri ${attn.headDim} boyut) yalnızca geçmişteki token'lara (j ≤ ${lastRow.pos}) bakar; artık güncelleme ‖Δ_attn‖ = ${nf(attn.deltaNorm, 2)} eklenerek norm ${nf(attn.inNorm, 2)} → ${nf(attn.outNorm, 2)} olur (hedefe kosinüs: ${snf(prevCos, 2)} → ${snf(curCos, 2)}).`,
          en: `Block ${bIdx + 1} first applies Pre-LN (μ = ${snf(attn.lnMean, 3)}, σ = ${nf(attn.lnStd, 3)}). Two heads (${attn.headDim} dims each) attend causally to positions j ≤ ${lastRow.pos}; adding residual update ‖Δ_attn‖ = ${nf(attn.deltaNorm, 2)} moves norm ${nf(attn.inNorm, 2)} → ${nf(attn.outNorm, 2)} (cosine to target: ${snf(prevCos, 2)} → ${snf(curCos, 2)}).`,
        }),
      }),
      h(
        "div",
        { class: "gp-math-heads" },
        ...attn.heads.map((hd) =>
          h(
            "div",
            { class: "gp-math-headbox" },
            h("strong", {
              class: "gp-math-headtitle",
              text: T({
                tr: `Başlık ${hd.head} · "${lastRow.token}" nereye bakıyor?`,
                en: `Head ${hd.head} · Where does "${lastRow.token}" attend?`,
              }),
            }),
            ...hd.weights.map((wt, j) =>
              h(
                "div",
                { class: "gp-gen-prow" },
                h("span", { class: "eb-mono gp-gen-pname", text: `${j}·${wt.token}` }),
                h("span", { class: "gp-gen-pbar" }, h("span", { class: "gp-gen-pfill", style: `width: ${Math.max(1, wt.weight * 100)}%` })),
                h("span", { class: "eb-mono gp-gen-pval", text: pct(wt.weight, 1) }),
              ),
            ),
          ),
        ),
      ),
    );
  }

  if (stage === 2 || stage === 4) {
    // 3. Block 1 / 5. Block 2 — Pre-LN + FFN (16 → 32 GELU → 16) + Residual
    const bIdx = stage === 2 ? 0 : 1;
    const ffn = det.ffnBlocks[bIdx];
    const prevCos = tr.stages[stage - 1].cosToTop1;
    const curCos = tr.stages[stage].cosToTop1;
    const shownNeurons = ffn.topNeurons.slice(0, expanded ? 6 : 4);
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `x_out = x̃ + GELU(LN₂(x̃)·W₁ + b₁)·W₂ + b₂   (${d} → ${ffn.hiddenDim} nöron → ${d})`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Blok ${bIdx + 1} FFN katmanı Pre-LN (μ = ${snf(ffn.lnMean, 3)}, σ = ${nf(ffn.lnStd, 3)}) ardından vektörü ${ffn.hiddenDim} gizli nörona genişletir: ${ffn.positiveCount} / ${ffn.hiddenDim} nöron pozitif ateşlendi. Artık katkı ‖Δ_ffn‖ = ${nf(ffn.deltaNorm, 2)} eklenince hedefe kosinüs ${snf(prevCos, 2)} → ${snf(curCos, 2)} sıçrar.`,
          en: `Block ${bIdx + 1} FFN applies Pre-LN (μ = ${snf(ffn.lnMean, 3)}, σ = ${nf(ffn.lnStd, 3)}) and expands to ${ffn.hiddenDim} hidden neurons: ${ffn.positiveCount} / ${ffn.hiddenDim} fired positively. Adding ‖Δ_ffn‖ = ${nf(ffn.deltaNorm, 2)} shifts cosine to target ${snf(prevCos, 2)} → ${snf(curCos, 2)}.`,
        }),
      }),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left gp-inf-table" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "En güçlü nöron", en: "Top neuron" }) }),
              h("th", { scope: "col", text: "u (GELU öncesi)" }),
              h("th", { scope: "col", text: "GELU(u)" }),
            ),
          ),
          h(
            "tbody",
            {},
            ...shownNeurons.map((nr) =>
              h(
                "tr",
                {},
                h("th", { scope: "row", class: "eb-mono", text: `#${nr.neuron}` }),
                h("td", { class: "eb-mono", text: snf(nr.preGelu, 3) }),
                h("td", { class: "eb-mono gp-math-res", text: snf(nr.postGelu, 3) }),
              ),
            ),
          ),
        ),
      ),
    );
  }

  if (stage === 5) {
    // 6. Final LayerNorm → Tied Unembedding W_U = Eᵀ (z_v = h_final · E_v)
    const hFin = tr.stages[5].vec;
    const tgtE = tokenEmbeddingOf(model, sampled.id);
    const prods = hFin.map((v, k) => v * tgtE[k]);
    const totalDot = prods.reduce((a, b) => a + b, 0);
    const shownProds = prods.slice(0, rowsLimit);
    const restSum = prods.slice(rowsLimit).reduce((a, b) => a + b, 0);
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `h_final = LN(x_L)   |   z["${sampled.token}"] = h_final · E["${sampled.token}"] = Σ_{k=0}^{${d - 1}} h_k · E_k = ${snf(totalDot, 3)}`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Son LayerNorm (μ = ${snf(det.lnFinalMean, 3)}, σ = ${nf(det.lnFinalStd, 3)}) sonrasında yalnızca SON sütunun vektörü h_final, sözlükteki her kelimenin gömmesiyle çarpılır. "${sampled.token}" için aynı işaretli (artı×artı veya eksi×eksi) terimler pozitif toplanır ve ham logit z = ${snf(totalDot, 3)} çıkar:`,
          en: `After final LayerNorm (μ = ${snf(det.lnFinalMean, 3)}, σ = ${nf(det.lnFinalStd, 3)}), ONLY the last column's vector h_final dots against every vocabulary embedding. For "${sampled.token}", matching signs reinforce positively to produce raw logit z = ${snf(totalDot, 3)}:`,
        }),
      }),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left gp-inf-table" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "Bileşen", en: "Dim" }) }),
              h("th", { scope: "col", text: "h_final" }),
              h("th", { scope: "col", text: `× E["${sampled.token}"]` }),
              h("th", { scope: "col", text: "= çarpım" }),
            ),
          ),
          h(
            "tbody",
            {},
            ...shownProds.map((pr, k) =>
              h(
                "tr",
                {},
                h("th", { scope: "row", class: "eb-mono", text: `d${k}` }),
                h("td", { class: "eb-mono", text: snf(hFin[k], 3) }),
                h("td", { class: "eb-mono", text: snf(tgtE[k], 3) }),
                h("td", { class: "eb-mono gp-math-res", text: snf(pr, 3) }),
              ),
            ),
            !expanded
              ? h(
                  "tr",
                  {},
                  h("th", { scope: "row", class: "eb-mono", text: `d${rowsLimit}..d${d - 1}` }),
                  h("td", { class: "eb-mono", text: "…" }),
                  h("td", { class: "eb-mono", text: "…" }),
                  h("td", { class: "eb-mono", text: snf(restSum, 3) }),
                )
              : null,
            h(
              "tr",
              { class: "is-picked" },
              h("th", { scope: "row", text: T({ tr: "Toplam logit z", en: "Total logit z" }) }),
              h("td", { text: "" }),
              h("td", { text: "" }),
              h("td", { class: "eb-mono", text: snf(totalDot, 3) }),
            ),
          ),
        ),
      ),
    );
  }

  // Stage 6 (7. Softmax(z / T) + Top-k/Top-p + Sample & Append)
  const greedy = temperature <= 1e-6;
  return h(
    "div",
    { class: "gp-math-body" },
    h("code", {
      class: "gp-math-formula",
      text: greedy
        ? `T = 0 (argmax): p["${sampled.token}"] = 1,000   |   H = 0,00 bit`
        : `p_v = exp((z_v − z_max) / ${nf(temperature, 1)}) / Σ   (z_max = ${snf(det.softmaxMaxLogit, 2)}, Σ = ${nf(det.softmaxExpSum, 3)}, H = ${nf(tr.entropyBits, 2)} bit)`,
    }),
    h("p", {
      class: "gp-math-explain",
      text: greedy
        ? T({
            tr: `Sıcaklık T = 0 olduğunda olasılık kütlesinin %100'ü en yüksek ham logite sahip "${sampled.token}" kelimesine kilitlenir; rastgelelik yoktur ve seçilen kelime girdinin sonuna eklenir.`,
            en: `At Temperature T = 0, 100% of probability mass locks onto the top-logit word "${sampled.token}" with zero randomness, and it loops back to the prompt.`,
          })
        : T({
            tr: `Önce her ham logit z, sıcaklık T = ${nf(temperature, 1)}'e bölünür. Taşmayı önlemek için en büyük ölçekli skor çıkarılıp exp alınır, toplama (Σ = ${nf(det.softmaxExpSum, 3)}) bölünür; ardından Top-k/Top-p dışında kalanlar sıfırlanıp kalanlar yeniden 1'e normalize edilir.`,
            en: `Each raw logit z is divided by T = ${nf(temperature, 1)}. Subtracting the maximum scaled score before exp avoids overflow; dividing by Σ = ${nf(det.softmaxExpSum, 3)} gives raw Softmax probabilities, then Top-k/Top-p prunes the tail and renormalizes to 1.`,
          }),
    }),
    h(
      "div",
      { class: "yo-table-wrap" },
      h(
        "table",
        { class: "yo-table eb-left gp-inf-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: T({ tr: "Aday", en: "Token" }) }),
            h("th", { scope: "col", text: "z" }),
            h("th", { scope: "col", text: greedy ? "z/T" : `z/${nf(temperature, 1)}` }),
            h("th", { scope: "col", text: "exp(s−max)" }),
            h("th", { scope: "col", text: T({ tr: "Ham p", en: "Raw p" }) }),
            h("th", { scope: "col", text: T({ tr: "Nihai p", en: "Final p" }) }),
          ),
        ),
        h(
          "tbody",
          {},
          ...det.softmaxRows
            .slice(0, expanded ? 6 : 4)
            .map((r) =>
              h(
                "tr",
                { class: `${r.id === sampled.id ? "is-picked" : ""} ${!r.kept ? "is-pruned" : ""}`.trim() },
                h("th", { scope: "row", class: "eb-mono", text: r.token }),
                h("td", { class: "eb-mono", text: snf(r.logit, 2) }),
                h("td", { class: "eb-mono", text: greedy ? "—" : snf(r.scaled, 2) }),
                h("td", { class: "eb-mono", text: nf(r.expVal, 3) }),
                h("td", { class: "eb-mono", text: pct(r.rawProb, 1) }),
                h("td", { class: "eb-mono gp-math-res", text: pct(r.finalProb, 1) }),
              ),
            ),
        ),
      ),
    ),
  );
}

const STAGE_SHORT: readonly { tr: string; en: string }[] = [
  { tr: "1. E + P", en: "1. E + P" },
  { tr: "2. B1 Dikkat", en: "2. B1 Attn" },
  { tr: "3. B1 FFN", en: "3. B1 FFN" },
  { tr: "4. B2 Dikkat", en: "4. B2 Attn" },
  { tr: "5. B2 FFN", en: "5. B2 FFN" },
  { tr: "6. LN → W_U", en: "6. LN → W_U" },
  { tr: "7. Softmax(z/T)", en: "7. Softmax(z/T)" },
];

/** Render the real Float64 equations & live numerical breakdown for any stage 0..6 (compact inline or full pop-up). */
function renderStageMathBody(
  model: CachedInferenceModel,
  tr: InferenceStepTrace,
  stage: number,
  sampled: ScoredCandidate,
  temperature: number,
  expanded: boolean,
): HTMLElement {
  const lastRow = tr.tokenEmbeddings[tr.tokenEmbeddings.length - 1];
  const d = model.studio.cfg.dim;
  const det = tr.details;
  const rowsLimit = expanded ? d : 6;

  if (stage === 0) {
    // 1. Token Embedding × √d + Positional Code
    const rows = Array.from({ length: rowsLimit }, (_, k) =>
      h(
        "tr",
        {},
        h("th", { scope: "row", class: "eb-mono", text: `d${k}` }),
        h("td", { class: "eb-mono", text: snf(lastRow.embed[k], 3) }),
        h("td", { class: "eb-mono", text: snf(lastRow.embed[k] * det.scaleEmbed, 3) }),
        h("td", { class: "eb-mono", text: snf(lastRow.posVec[k], 3) }),
        h("td", { class: "eb-mono gp-math-res", text: snf(lastRow.inputVec[k], 3) }),
      ),
    );
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `x₀["${lastRow.token}", pos=${lastRow.pos}] = E[#${lastRow.id}] · √${d} + P[${lastRow.pos}]   (√${d} = ${nf(det.scaleEmbed, 0)}, ‖x₀‖ = ${nf(tr.stages[0].norm, 2)})`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Son girdi token'ı "${lastRow.token}" (sözlük kimliği #${lastRow.id}) için E tablosundan 16 sayılık satır okunur, √16 = 4 ile ölçeklenir ve konum ${lastRow.pos}'nin konum vektörü P[${lastRow.pos}] eklenir.`,
          en: `For the last input token "${lastRow.token}" (vocab ID #${lastRow.id}), its 16-number row is looked up in E, scaled by √16 = 4, and added to position ${lastRow.pos}'s vector P[${lastRow.pos}].`,
        }),
      }),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left gp-inf-table" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "Bileşen", en: "Dim" }) }),
              h("th", { scope: "col", text: `E["${lastRow.token}"]` }),
              h("th", { scope: "col", text: `× √${d}` }),
              h("th", { scope: "col", text: `+ P[${lastRow.pos}]` }),
              h("th", { scope: "col", text: "= x₀" }),
            ),
          ),
          h("tbody", {}, ...rows),
        ),
      ),
      !expanded
        ? h("p", {
            class: "at-toy-msub",
            text: T({
              tr: "İlk 6 bileşen gösteriliyor — tüm 16 bileşen için ⤢ Ayrıntılı açılım (Pop-up) düğmesine tıklayın.",
              en: "Showing first 6 of 16 dimensions — click ⤢ Detailed math (Pop-up) to inspect all 16.",
            }),
          })
        : null,
    );
  }

  if (stage === 1 || stage === 3) {
    // 2. Block 1 / 4. Block 2 — Pre-LN + Causal Multi-Head Self-Attention + Residual
    const bIdx = stage === 1 ? 0 : 1;
    const attn = det.attnBlocks[bIdx];
    const prevCos = tr.stages[stage - 1].cosToTop1;
    const curCos = tr.stages[stage].cosToTop1;
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `x̃ = x + MaskedMHA(LN₁(x))   |   A_h = softmax(Q_h K_hᵀ / √${attn.headDim} + M)   (√${attn.headDim} ≈ ${nf(Math.sqrt(attn.headDim), 2)})`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Blok ${bIdx + 1} önce Pre-LN uygular (μ = ${snf(attn.lnMean, 3)}, σ = ${nf(attn.lnStd, 3)}). Sonra 2 başlık (her biri ${attn.headDim} boyut) yalnızca geçmişteki token'lara (j ≤ ${lastRow.pos}) bakar; artık güncelleme ‖Δ_attn‖ = ${nf(attn.deltaNorm, 2)} eklenerek norm ${nf(attn.inNorm, 2)} → ${nf(attn.outNorm, 2)} olur (hedefe kosinüs: ${snf(prevCos, 2)} → ${snf(curCos, 2)}).`,
          en: `Block ${bIdx + 1} first applies Pre-LN (μ = ${snf(attn.lnMean, 3)}, σ = ${nf(attn.lnStd, 3)}). Two heads (${attn.headDim} dims each) attend causally to positions j ≤ ${lastRow.pos}; adding residual update ‖Δ_attn‖ = ${nf(attn.deltaNorm, 2)} moves norm ${nf(attn.inNorm, 2)} → ${nf(attn.outNorm, 2)} (cosine to target: ${snf(prevCos, 2)} → ${snf(curCos, 2)}).`,
        }),
      }),
      h(
        "div",
        { class: "gp-math-heads" },
        ...attn.heads.map((hd) =>
          h(
            "div",
            { class: "gp-math-headbox" },
            h("strong", {
              class: "gp-math-headtitle",
              text: T({
                tr: `Başlık ${hd.head} · "${lastRow.token}" nereye bakıyor?`,
                en: `Head ${hd.head} · Where does "${lastRow.token}" attend?`,
              }),
            }),
            ...hd.weights.map((wt, j) =>
              h(
                "div",
                { class: "gp-gen-prow" },
                h("span", { class: "eb-mono gp-gen-pname", text: `${j}·${wt.token}` }),
                h("span", { class: "gp-gen-pbar" }, h("span", { class: "gp-gen-pfill", style: `width: ${Math.max(1, wt.weight * 100)}%` })),
                h("span", { class: "eb-mono gp-gen-pval", text: pct(wt.weight, 1) }),
              ),
            ),
          ),
        ),
      ),
    );
  }

  if (stage === 2 || stage === 4) {
    // 3. Block 1 / 5. Block 2 — Pre-LN + FFN (16 → 32 GELU → 16) + Residual
    const bIdx = stage === 2 ? 0 : 1;
    const ffn = det.ffnBlocks[bIdx];
    const prevCos = tr.stages[stage - 1].cosToTop1;
    const curCos = tr.stages[stage].cosToTop1;
    const shownNeurons = ffn.topNeurons.slice(0, expanded ? 6 : 4);
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `x_out = x̃ + GELU(LN₂(x̃)·W₁ + b₁)·W₂ + b₂   (${d} → ${ffn.hiddenDim} nöron → ${d})`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Blok ${bIdx + 1} FFN katmanı Pre-LN (μ = ${snf(ffn.lnMean, 3)}, σ = ${nf(ffn.lnStd, 3)}) ardından vektörü ${ffn.hiddenDim} gizli nörona genişletir: ${ffn.positiveCount} / ${ffn.hiddenDim} nöron pozitif ateşlendi. Artık katkı ‖Δ_ffn‖ = ${nf(ffn.deltaNorm, 2)} eklenince hedefe kosinüs ${snf(prevCos, 2)} → ${snf(curCos, 2)} sıçrar.`,
          en: `Block ${bIdx + 1} FFN applies Pre-LN (μ = ${snf(ffn.lnMean, 3)}, σ = ${nf(ffn.lnStd, 3)}) and expands to ${ffn.hiddenDim} hidden neurons: ${ffn.positiveCount} / ${ffn.hiddenDim} fired positively. Adding ‖Δ_ffn‖ = ${nf(ffn.deltaNorm, 2)} shifts cosine to target ${snf(prevCos, 2)} → ${snf(curCos, 2)}.`,
        }),
      }),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left gp-inf-table" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "En güçlü nöron", en: "Top neuron" }) }),
              h("th", { scope: "col", text: "u (GELU öncesi)" }),
              h("th", { scope: "col", text: "GELU(u)" }),
            ),
          ),
          h(
            "tbody",
            {},
            ...shownNeurons.map((nr) =>
              h(
                "tr",
                {},
                h("th", { scope: "row", class: "eb-mono", text: `#${nr.neuron}` }),
                h("td", { class: "eb-mono", text: snf(nr.preGelu, 3) }),
                h("td", { class: "eb-mono gp-math-res", text: snf(nr.postGelu, 3) }),
              ),
            ),
          ),
        ),
      ),
    );
  }

  if (stage === 5) {
    // 6. Final LayerNorm → Tied Unembedding W_U = Eᵀ (z_v = h_final · E_v)
    const hFin = tr.stages[5].vec;
    const tgtE = tokenEmbeddingOf(model, sampled.id);
    const prods = hFin.map((v, k) => v * tgtE[k]);
    const totalDot = prods.reduce((a, b) => a + b, 0);
    const shownProds = prods.slice(0, rowsLimit);
    const restSum = prods.slice(rowsLimit).reduce((a, b) => a + b, 0);
    return h(
      "div",
      { class: "gp-math-body" },
      h("code", {
        class: "gp-math-formula",
        text: `h_final = LN(x_L)   |   z["${sampled.token}"] = h_final · E["${sampled.token}"] = Σ_{k=0}^{${d - 1}} h_k · E_k = ${snf(totalDot, 3)}`,
      }),
      h("p", {
        class: "gp-math-explain",
        text: T({
          tr: `Son LayerNorm (μ = ${snf(det.lnFinalMean, 3)}, σ = ${nf(det.lnFinalStd, 3)}) sonrasında yalnızca SON sütunun vektörü h_final, sözlükteki her kelimenin gömmesiyle çarpılır. "${sampled.token}" için aynı işaretli (artı×artı veya eksi×eksi) terimler pozitif toplanır ve ham logit z = ${snf(totalDot, 3)} çıkar:`,
          en: `After final LayerNorm (μ = ${snf(det.lnFinalMean, 3)}, σ = ${nf(det.lnFinalStd, 3)}), ONLY the last column's vector h_final dots against every vocabulary embedding. For "${sampled.token}", matching signs reinforce positively to produce raw logit z = ${snf(totalDot, 3)}:`,
        }),
      }),
      h(
        "div",
        { class: "yo-table-wrap" },
        h(
          "table",
          { class: "yo-table eb-left gp-inf-table" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              h("th", { scope: "col", text: T({ tr: "Bileşen", en: "Dim" }) }),
              h("th", { scope: "col", text: "h_final" }),
              h("th", { scope: "col", text: `× E["${sampled.token}"]` }),
              h("th", { scope: "col", text: "= çarpım" }),
            ),
          ),
          h(
            "tbody",
            {},
            ...shownProds.map((pr, k) =>
              h(
                "tr",
                {},
                h("th", { scope: "row", class: "eb-mono", text: `d${k}` }),
                h("td", { class: "eb-mono", text: snf(hFin[k], 3) }),
                h("td", { class: "eb-mono", text: snf(tgtE[k], 3) }),
                h("td", { class: "eb-mono gp-math-res", text: snf(pr, 3) }),
              ),
            ),
            !expanded
              ? h(
                  "tr",
                  {},
                  h("th", { scope: "row", class: "eb-mono", text: `d${rowsLimit}..d${d - 1}` }),
                  h("td", { class: "eb-mono", text: "…" }),
                  h("td", { class: "eb-mono", text: "…" }),
                  h("td", { class: "eb-mono", text: snf(restSum, 3) }),
                )
              : null,
            h(
              "tr",
              { class: "is-picked" },
              h("th", { scope: "row", text: T({ tr: "Toplam logit z", en: "Total logit z" }) }),
              h("td", { text: "" }),
              h("td", { text: "" }),
              h("td", { class: "eb-mono", text: snf(totalDot, 3) }),
            ),
          ),
        ),
      ),
    );
  }

  // Stage 6 (7. Softmax(z / T) + Top-k/Top-p + Sample & Append)
  const greedy = temperature <= 1e-6;
  return h(
    "div",
    { class: "gp-math-body" },
    h("code", {
      class: "gp-math-formula",
      text: greedy
        ? `T = 0 (argmax): p["${sampled.token}"] = 1,000   |   H = 0,00 bit`
        : `p_v = exp((z_v − z_max) / ${nf(temperature, 1)}) / Σ   (z_max = ${snf(det.softmaxMaxLogit, 2)}, Σ = ${nf(det.softmaxExpSum, 3)}, H = ${nf(tr.entropyBits, 2)} bit)`,
    }),
    h("p", {
      class: "gp-math-explain",
      text: greedy
        ? T({
            tr: `Sıcaklık T = 0 olduğunda olasılık kütlesinin %100'ü en yüksek ham logite sahip "${sampled.token}" kelimesine kilitlenir; rastgelelik yoktur ve seçilen kelime girdinin sonuna eklenir.`,
            en: `At Temperature T = 0, 100% of probability mass locks onto the top-logit word "${sampled.token}" with zero randomness, and it loops back to the prompt.`,
          })
        : T({
            tr: `Önce her ham logit z, sıcaklık T = ${nf(temperature, 1)}'e bölünür. Taşmayı önlemek için en büyük ölçekli skor çıkarılıp exp alınır, toplama (Σ = ${nf(det.softmaxExpSum, 3)}) bölünür; ardından Top-k/Top-p dışında kalanlar sıfırlanıp kalanlar yeniden 1'e normalize edilir.`,
            en: `Each raw logit z is divided by T = ${nf(temperature, 1)}. Subtracting the maximum scaled score before exp avoids overflow; dividing by Σ = ${nf(det.softmaxExpSum, 3)} gives raw Softmax probabilities, then Top-k/Top-p prunes the tail and renormalizes to 1.`,
          }),
    }),
    h(
      "div",
      { class: "yo-table-wrap" },
      h(
        "table",
        { class: "yo-table eb-left gp-inf-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: T({ tr: "Aday", en: "Token" }) }),
            h("th", { scope: "col", text: "z" }),
            h("th", { scope: "col", text: greedy ? "z/T" : `z/${nf(temperature, 1)}` }),
            h("th", { scope: "col", text: "exp(s−max)" }),
            h("th", { scope: "col", text: T({ tr: "Ham p", en: "Raw p" }) }),
            h("th", { scope: "col", text: T({ tr: "Nihai p", en: "Final p" }) }),
          ),
        ),
        h(
          "tbody",
          {},
          ...det.softmaxRows.slice(0, expanded ? 6 : 4).map((r) =>
            h(
              "tr",
              { class: `${r.id === sampled.id ? "is-picked" : ""} ${!r.kept ? "is-pruned" : ""}`.trim() },
              h("th", { scope: "row", class: "eb-mono", text: r.token }),
              h("td", { class: "eb-mono", text: snf(r.logit, 2) }),
              h("td", { class: "eb-mono", text: greedy ? "—" : snf(r.scaled, 2) }),
              h("td", { class: "eb-mono", text: nf(r.expVal, 3) }),
              h("td", { class: "eb-mono", text: pct(r.rawProb, 1) }),
              h("td", { class: "eb-mono gp-math-res", text: pct(r.finalProb, 1) }),
            ),
          ),
        ),
      ),
    ),
  );
}

interface LangInfState {
  starter: string;
  allIds: number[];
  /** 0..5 = the 6 network layers; 6 = Sample & Append feedback phase. */
  stage: number;
  temperature: number;
  topK: number;
  topP: number;
  sampleSeed: number;
}

const MAX_GEN_TOKENS = 11;

function makeInitialState(lang: InferenceLang): LangInfState {
  const m = getInferenceModel(lang);
  const starter = m.starters[0];
  const sid = m.studio.idOf.get(starter) ?? 2;
  return {
    starter,
    allIds: [0, sid],
    stage: 5, // Land on Final LN → W_U initially so full 2D path + next-token bullseye is immediately visible
    temperature: 0.8,
    topK: 6,
    topP: 0.95,
    sampleSeed: 1,
  };
}

const perLang: Partial<Record<InferenceLang, LangInfState>> = {};
let playTimer: number | null = null;

function stopLoop(): void {
  if (playTimer !== null) {
    window.clearInterval(playTimer);
    playTimer = null;
  }
}

function getState(lang: InferenceLang): LangInfState {
  return (perLang[lang] ??= makeInitialState(lang));
}

function starterIdsFor(model: CachedInferenceModel, starter: string): number[] {
  if (starter === model.studio.bos) return [0];
  const id = model.studio.idOf.get(starter);
  return id !== undefined ? [0, id] : [0];
}

/** Left SVG: Vertical bottom-to-top GPT network with last-column W_U routing & curved feedback arrow. */
function renderNetworkSvg(
  model: CachedInferenceModel,
  tr: InferenceStepTrace,
  stage: number,
  sampled: ScoredCandidate,
  temperature: number,
  onPickStage: (idx: number) => void,
): SVGElement {
  const W = 444;
  const H = 414;
  const svg = svgEl("svg", {
    class: "gp-inf-svg",
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": T({
      tr: "Alttan prompt giren, katmanlardan yukarı çıkarak yalnızca son sütunla Unembedding W_U ve Softmax üzerinden üstten sonraki token üreten ve döngüyü tekrarlayan GPT ağı",
      en: "Bottom-to-top GPT network where prompt tokens enter at the bottom, rise through blocks, route only the last column through Unembedding W_U and Softmax at the top, and loop back to the prompt",
    }),
  });

  // Arrowhead markers
  svg.append(
    svgEl(
      "defs",
      {},
      svgEl(
        "marker",
        { id: "gp-inf-arr-up", viewBox: "0 0 8 8", refX: 6.5, refY: 4, markerWidth: 5.5, markerHeight: 5.5, orient: "auto" },
        svgEl("path", { d: "M 0 1 L 7 4 L 0 7 z", fill: "var(--series-1)" }),
      ),
      svgEl(
        "marker",
        { id: "gp-inf-arr-loop", viewBox: "0 0 8 8", refX: 6.5, refY: 4, markerWidth: 6, markerHeight: 6, orient: "auto" },
        svgEl("path", { d: "M 0 1 L 7 4 L 0 7 z", fill: "var(--series-2)" }),
      ),
      svgEl(
        "marker",
        { id: "gp-inf-arr-dim", viewBox: "0 0 8 8", refX: 6.5, refY: 4, markerWidth: 4.5, markerHeight: 4.5, orient: "auto" },
        svgEl("path", { d: "M 0 1 L 7 4 L 0 7 z", fill: "var(--axis)" }),
      ),
    ),
  );

  // Header
  svg.append(
    svgEl(
      "text",
      { x: 194, y: 15, "text-anchor": "middle", class: "eb-svg-head" },
      T({ tr: "GPT Çıkarım Ağı (Alttan Üste ↑ · katmana tıklayın)", en: "GPT Inference Network (Bottom → Top ↑ · click a layer)" }),
    ),
  );

  // Active tokens geometry at bottom tray
  const boxX = 16;
  const boxW = 352;
  const activeCount = tr.activeIds.length;
  const tokenSlots = Math.max(1, activeCount);
  const slotPad = 14;
  const usableW = boxW - slotPad * 2;
  const tokenXs = tr.activeIds.map((_, idx) =>
    tokenSlots === 1 ? boxX + boxW / 2 : boxX + slotPad + 24 + (idx / (tokenSlots - 1)) * (usableW - 48),
  );
  const lastX = tokenXs[tokenXs.length - 1];

  // Top Output Pill (y = 26..64): Softmax(z/T) -> Next Token
  const topActive = stage >= 6;
  const topY = 26;
  const topH = 42;
  const tLabel = temperature <= 1e-6 ? "argmax" : `T=${nf(temperature, 1)}`;
  const topGroup = svgEl("g", {
    class: "eb-svg-node",
    tabindex: "0",
    role: "button",
    "aria-label": T({ tr: "7. Softmax ve Örnekleme aşaması", en: "7. Softmax and Sampling stage" }),
  });
  topGroup.addEventListener("click", () => onPickStage(6));
  topGroup.addEventListener("keydown", (e: Event) => {
    if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") {
      e.preventDefault();
      onPickStage(6);
    }
  });
  topGroup.append(
    svgEl("rect", {
      x: boxX,
      y: topY,
      width: boxW,
      height: topH,
      rx: 9,
      fill: topActive ? "color-mix(in srgb, var(--series-2) 16%, var(--surface))" : "var(--surface)",
      stroke: topActive ? "var(--series-2)" : "var(--border)",
      "stroke-width": topActive ? 2.2 : 1.2,
    }),
    svgEl(
      "text",
      { x: boxX + 10, y: topY + 15, class: "eb-svg-sub" },
      T({ tr: `⬆ ÇIKTI (NEXT TOKEN) · Softmax(z / ${tLabel}):`, en: `⬆ OUTPUT (NEXT TOKEN) · Softmax(z / ${tLabel}):` }),
    ),
    svgEl(
      "text",
      { x: boxX + 10, y: topY + 33, class: "gp-inf-outtok", fill: "var(--series-2)" },
      `${sampled.token}  (${pct(sampled.prob, 0)})`,
    ),
    // Runner-up pills on right half of top box
    ...tr.candidates
      .slice(1, 3)
      .map((c, idx) =>
        svgEl("text", { x: boxX + 206 + idx * 72, y: topY + 32, class: "eb-svg-axis" }, `${c.token.slice(0, 7)} ${pct(c.prob, 0)}`),
      ),
  );
  svg.append(topGroup);

  // 6 ascending layer bars (bottom -> top: index 0 at bottom, index 5 at top)
  const layerMeta: { idx: number; y: number; h: number; tr: string; en: string; kind: "embed" | "attn" | "ffn" | "unembed" }[] = [
    { idx: 0, y: 314, h: 30, tr: "1. Gömme + Konum (E + P)", en: "1. Token Embed + Pos (E + P)", kind: "embed" },
    { idx: 1, y: 270, h: 30, tr: "2. Blok 1 · Maskeli Öz-Dikkat", en: "2. Block 1 · Causal Self-Attention", kind: "attn" },
    { idx: 2, y: 230, h: 28, tr: "3. Blok 1 · FFN (GELU)", en: "3. Block 1 · FFN (GELU)", kind: "ffn" },
    { idx: 3, y: 184, h: 30, tr: "4. Blok 2 · Maskeli Öz-Dikkat", en: "4. Block 2 · Causal Self-Attention", kind: "attn" },
    { idx: 4, y: 144, h: 28, tr: "5. Blok 2 · FFN (GELU)", en: "5. Block 2 · FFN (GELU)", kind: "ffn" },
    { idx: 5, y: 92, h: 34, tr: "6. Final LN → Unembedding W_U (Eᵀ)", en: "6. Final LN → Unembedding W_U (Eᵀ)", kind: "unembed" },
  ];

  // Vertical parallel token streams behind layer boxes (all tokens through blocks 0..4; ONLY last token into layer 5 → top!)
  const streamGroup = svgEl("g");
  for (let t = 0; t < tokenXs.length; t++) {
    const x = tokenXs[t];
    const isLast = t === tokenXs.length - 1;
    // Bottom prompt tray (y=360) up to top of Block 2 FFN (y=144)
    streamGroup.append(
      svgEl("line", {
        x1: x.toFixed(1),
        y1: 358,
        x2: x.toFixed(1),
        y2: isLast ? 71 : 142,
        stroke: isLast ? "var(--series-1)" : "var(--axis)",
        "stroke-width": isLast ? 2.6 : 1.1,
        "stroke-opacity": isLast ? 0.88 : 0.28,
        "stroke-dasharray": isLast ? "none" : "3 3",
        "marker-end": isLast ? "url(#gp-inf-arr-up)" : "url(#gp-inf-arr-dim)",
      }),
    );
  }
  svg.append(streamGroup);

  // Explicit callout noting ONLY the last column feeds Unembedding W_U during inference
  svg.append(
    svgEl(
      "text",
      { x: boxX + 8, y: 137, class: "eb-svg-axis" },
      T({ tr: "↑ çıkarımda yalnız SON sütun W_U'ya gider", en: "↑ inference routes ONLY the last column to W_U" }),
    ),
  );

  // Render clickable layer bars
  for (const lm of layerMeta) {
    const isCurrent = stage === lm.idx;
    const isPassed = stage > lm.idx;
    const isUnembed = lm.kind === "unembed";
    const strokeCol = isCurrent ? "var(--series-1)" : isPassed ? "color-mix(in srgb, var(--series-1) 48%, var(--border))" : "var(--border)";
    const fillCol = isCurrent
      ? "color-mix(in srgb, var(--series-1) 17%, var(--surface))"
      : isUnembed
        ? "color-mix(in srgb, var(--series-2) 7%, var(--surface))"
        : "var(--surface)";

    const g = svgEl("g", {
      class: "eb-svg-node",
      tabindex: "0",
      role: "button",
      "aria-label": currentLang() === "en" ? lm.en : lm.tr,
    });
    g.addEventListener("click", () => onPickStage(lm.idx));
    g.addEventListener("keydown", (e: Event) => {
      if ((e as KeyboardEvent).key === "Enter" || (e as KeyboardEvent).key === " ") {
        e.preventDefault();
        onPickStage(lm.idx);
      }
    });

    const stInfo = tr.stages[lm.idx];
    g.append(
      svgEl("rect", {
        x: boxX,
        y: lm.y,
        width: boxW,
        height: lm.h,
        rx: 7,
        fill: fillCol,
        stroke: strokeCol,
        "stroke-width": isCurrent ? 2.2 : 1.1,
      }),
      svgEl(
        "text",
        {
          x: boxX + 10,
          y: lm.y + lm.h / 2 + 4,
          class: `gp-inf-layerlbl ${isCurrent ? "is-cur" : ""}`,
        },
        currentLang() === "en" ? lm.en : lm.tr,
      ),
      // Right-aligned live cosine badge toward target next token
      svgEl(
        "text",
        {
          x: boxX + boxW - 8,
          y: lm.y + lm.h / 2 + 4,
          "text-anchor": "end",
          class: `eb-svg-axis ${isCurrent ? "is-cur" : ""}`,
        },
        `cos ${snf(stInfo.cosToTop1, 2)}`,
      ),
    );
    // Glowing indicator dot on the LAST token column inside the active layer
    if (isCurrent) {
      g.append(
        svgEl("circle", {
          cx: lastX.toFixed(1),
          cy: lm.y + lm.h / 2,
          r: 6,
          fill: "var(--series-1)",
          stroke: "var(--surface)",
          "stroke-width": 1.8,
        }),
      );
    }
    svg.append(g);
  }

  // Bottom Prompt Tray (y = 358..400) inside Context Window
  const trayY = 358;
  const trayH = 44;
  svg.append(
    svgEl("rect", {
      x: boxX,
      y: trayY,
      width: boxW,
      height: trayH,
      rx: 9,
      fill: "var(--surface)",
      stroke: tr.droppedCount > 0 ? "var(--series-2)" : "var(--border)",
      "stroke-width": tr.droppedCount > 0 ? 1.8 : 1.2,
    }),
    svgEl(
      "text",
      { x: boxX + 10, y: trayY + 13, class: "eb-svg-axis" },
      T({
        tr: `⬇ GİRDİ (PROMPT) · Pencere: ${tr.activeIds.length} / ${tr.windowSize} token${tr.droppedCount > 0 ? ` (${tr.droppedCount} düştü!)` : ""}`,
        en: `⬇ INPUT (PROMPT) · Window: ${tr.activeIds.length} / ${tr.windowSize} tokens${tr.droppedCount > 0 ? ` (${tr.droppedCount} dropped!)` : ""}`,
      }),
    ),
  );

  // Individual prompt token pills along bottom tray
  const chipW = Math.min(64, Math.floor((usableW - (tokenSlots - 1) * 4) / tokenSlots));
  for (let t = 0; t < tr.activeIds.length; t++) {
    const isLast = t === tr.activeIds.length - 1;
    const cx = tokenXs[t];
    const word = model.studio.vocab[tr.activeIds[t]];
    const label = word.length > 8 ? `${word.slice(0, 7)}…` : word;
    svg.append(
      svgEl("rect", {
        x: (cx - chipW / 2).toFixed(1),
        y: trayY + 19,
        width: chipW,
        height: 19,
        rx: 5,
        fill: isLast ? "var(--series-1)" : "var(--surface-2)",
        stroke: isLast ? "var(--series-1)" : "var(--border)",
        "stroke-width": isLast ? 1.4 : 1,
      }),
      svgEl(
        "text",
        {
          x: cx.toFixed(1),
          y: trayY + 32,
          "text-anchor": "middle",
          class: "gp-inf-toktxt",
          fill: isLast ? "#ffffff" : "var(--text)",
        },
        label,
      ),
    );
  }

  // Curved Autoregressive Feedback Arrow (TOP Output → RIGHT Margin → BOTTOM Prompt!)
  const loopHot = stage >= 6;
  const loopPath = `M ${boxX + boxW + 2} ${topY + topH / 2} C ${W - 14} ${topY + topH / 2}, ${W - 14} ${trayY + trayH / 2}, ${boxX + boxW + 6} ${trayY + trayH / 2}`;
  svg.append(
    svgEl("path", {
      d: loopPath,
      fill: "none",
      stroke: "var(--series-2)",
      "stroke-width": loopHot ? 3 : 1.7,
      "stroke-opacity": loopHot ? 1 : 0.52,
      "stroke-dasharray": loopHot ? "none" : "5 4",
      "marker-end": "url(#gp-inf-arr-loop)",
    }),
    svgEl(
      "text",
      {
        x: W - 12,
        y: 214,
        "text-anchor": "middle",
        transform: `rotate(90 ${W - 12} 214)`,
        class: `gp-inf-looplbl ${loopHot ? "is-hot" : ""}`,
      },
      T({ tr: "↺ Sona ekle ve döngüyü tekrarla", en: "↺ Append & repeat loop" }),
    ),
  );

  return svg;
}

/** Right SVG: Real 16D → 2D PCA Embedding Space showing vocab landmarks, probability halos, and layer trajectory! */
function renderSpaceSvg(model: CachedInferenceModel, tr: InferenceStepTrace, stage: number, sampled: ScoredCandidate): SVGElement {
  const { space } = model;
  const W = 424;
  const H = 414;
  const padL = 30;
  const padR = 16;
  const padT = 34;
  const padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const visibleStage = Math.min(stage, tr.stages.length - 1);
  let maxCoord = space.bound;
  for (const s of tr.stages) {
    maxCoord = Math.max(maxCoord, Math.abs(s.x) * 1.15, Math.abs(s.y) * 1.15);
  }
  const bound = Math.ceil(maxCoord * 10) / 10;
  const sx = (x: number): number => padL + ((x + bound) / (2 * bound)) * plotW;
  const sy = (y: number): number => padT + ((bound - y) / (2 * bound)) * plotH;
  const ox = sx(0);
  const oy = sy(0);

  const svg = svgEl("svg", {
    class: "gp-inf-svg",
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": T({
      tr: "Gerçek 16 boyutlu GPT gömme uzayının 2B PCA haritası: sözlük kelimeleri, sıcaklık olasılık haleleri ve son token vektörünün katman katman hareketi",
      en: "2D PCA map of the real 16D GPT embedding space showing vocabulary tokens, live temperature probability halos, and the last token vector's layer-by-layer trajectory",
    }),
  });

  svg.append(
    svgEl(
      "defs",
      {},
      svgEl(
        "marker",
        { id: "gp-sp-arr", viewBox: "0 0 8 8", refX: 6.5, refY: 4, markerWidth: 5.5, markerHeight: 5.5, orient: "auto" },
        svgEl("path", { d: "M 0 1 L 7 4 L 0 7 z", fill: "var(--series-1)" }),
      ),
    ),
  );

  // Header
  svg.append(
    svgEl(
      "text",
      { x: W / 2, y: 15, "text-anchor": "middle", class: "eb-svg-head" },
      T({
        tr: `2B Gömme Uzayı (16B → 2B PCA · ${pct(space.varianceShare, 0)} varyans)`,
        en: `2D Embedding Space (16D → 2D PCA · ${pct(space.varianceShare, 0)} var)`,
      }),
    ),
    svgEl(
      "text",
      { x: W / 2, y: 27, "text-anchor": "middle", class: "eb-svg-sub" },
      T({
        tr: "Son token'ın vektörü katmanlarda evrimleşip hedef sonraki token'ın (W_U) üstüne gider",
        en: "The last token's vector evolves across layers to land on the predicted next token (W_U)",
      }),
    ),
    // Plot box & crosshairs
    svgEl("rect", {
      x: padL,
      y: padT,
      width: plotW,
      height: plotH,
      rx: 8,
      fill: "var(--surface)",
      stroke: "var(--border)",
      "stroke-width": 1,
    }),
    svgEl("line", { x1: padL, y1: oy, x2: padL + plotW, y2: oy, stroke: "var(--grid)", "stroke-width": 1, "stroke-dasharray": "4 3" }),
    svgEl("line", { x1: ox, y1: padT, x2: ox, y2: padT + plotH, stroke: "var(--grid)", "stroke-width": 1, "stroke-dasharray": "4 3" }),
    svgEl("text", { x: padL + plotW - 4, y: oy - 4, "text-anchor": "end", class: "eb-svg-axis" }, "PC1"),
    svgEl("text", { x: ox + 4, y: padT + 11, class: "eb-svg-axis" }, "PC2"),
  );

  // 1. Probability halos behind vocabulary landmarks (respond live to Temperature / Top-k / Top-p!)
  const haloGroup = svgEl("g");
  for (const pt of space.points) {
    const p = tr.probById[pt.id];
    const kept = tr.keptById[pt.id] === 1;
    if (!kept || p < 0.008) continue;
    const cx = sx(pt.x);
    const cy = sy(pt.y);
    const r = 7 + Math.sqrt(p) * 24;
    const isSampled = pt.id === sampled.id;
    haloGroup.append(
      svgEl("circle", {
        cx: cx.toFixed(1),
        cy: cy.toFixed(1),
        r: r.toFixed(1),
        fill: isSampled ? "var(--series-2)" : "var(--series-1)",
        "fill-opacity": (0.1 + p * 0.28).toFixed(2),
        stroke: isSampled ? "var(--series-2)" : "var(--series-1)",
        "stroke-width": isSampled ? 1.8 : 1,
        "stroke-opacity": (0.35 + p * 0.55).toFixed(2),
        "stroke-dasharray": isSampled ? "4 2" : "none",
      }),
    );
  }
  svg.append(haloGroup);

  // 2. Vocabulary landmarks + smart non-overlapping labels (prioritize sampled, top-4 candidates, and last prompt token)
  const lastPromptId = tr.activeIds[tr.activeIds.length - 1];
  const topIds = new Set(tr.candidates.slice(0, 5).map((c) => c.id));
  topIds.add(sampled.id);
  topIds.add(lastPromptId);

  // Draw dots for all V tokens
  const dotGroup = svgEl("g");
  for (const pt of space.points) {
    const cx = sx(pt.x);
    const cy = sy(pt.y);
    const kept = tr.keptById[pt.id] === 1;
    const isSampled = pt.id === sampled.id;
    const isPromptLast = pt.id === lastPromptId;
    dotGroup.append(
      svgEl("circle", {
        cx: cx.toFixed(1),
        cy: cy.toFixed(1),
        r: isSampled ? 5.6 : isPromptLast ? 4.8 : kept ? 3.5 : 2.6,
        fill: isSampled ? "var(--series-2)" : isPromptLast ? "var(--series-1)" : kept ? "var(--text-2)" : "var(--axis)",
        "fill-opacity": isSampled || isPromptLast ? 1 : kept ? 0.72 : 0.35,
        stroke: "var(--surface)",
        "stroke-width": 1.1,
      }),
    );
  }
  svg.append(dotGroup);

  // Smart label placement: prioritize important tokens first and skip secondary labels that would collide
  const priorityPts = [...space.points].sort((a, b) => {
    const score = (id: number) =>
      id === sampled.id ? 100 : id === lastPromptId ? 90 : topIds.has(id) ? 70 + tr.probById[id] * 20 : tr.keptById[id] ? 30 : 10;
    return score(b.id) - score(a.id);
  });
  const placed: { x: number; y: number }[] = [];
  const labelGroup = svgEl("g");
  for (const pt of priorityPts) {
    const cx = sx(pt.x);
    const cy = sy(pt.y);
    const isImp = topIds.has(pt.id);
    const flipX = cx > padL + plotW - 64;
    const lx = cx + (flipX ? -8 : 8);
    let ly = cy < padT + 18 ? cy + 13 : cy - 6;
    const collides = (x: number, y: number) => placed.some((b) => Math.abs(b.x - x) < 46 && Math.abs(b.y - y) < 12);
    if (collides(lx, ly)) {
      if (isImp) {
        // Nudge important label below/above so it is always visible
        const alt = cy + 14;
        if (!collides(lx, alt) && alt < padT + plotH - 4) ly = alt;
      } else {
        continue;
      }
    }
    placed.push({ x: lx, y: ly });
    const isSampled = pt.id === sampled.id;
    const isPromptLast = pt.id === lastPromptId;
    const p = tr.probById[pt.id];
    const lblText = isSampled ? `${pt.token} ★ ${pct(p, 0)}` : isImp && p >= 0.03 ? `${pt.token} ${pct(p, 0)}` : pt.token;
    labelGroup.append(
      svgEl(
        "text",
        {
          x: lx.toFixed(1),
          y: ly.toFixed(1),
          "text-anchor": flipX ? "end" : "start",
          class: `gp-sp-lbl ${isSampled ? "is-sampled" : isPromptLast ? "is-prompt" : isImp ? "is-cand" : "is-bg"}`,
        },
        lblText,
      ),
    );
  }
  svg.append(labelGroup);

  // 3. Layer-by-layer residual trajectory polyline (h_0 → h_1 → ... → h_visibleStage)
  const trajGroup = svgEl("g");
  for (let s = 0; s < visibleStage; s++) {
    const a = tr.stages[s];
    const b = tr.stages[s + 1];
    trajGroup.append(
      svgEl("line", {
        x1: sx(a.x).toFixed(1),
        y1: sy(a.y).toFixed(1),
        x2: sx(b.x).toFixed(1),
        y2: sy(b.y).toFixed(1),
        stroke: "var(--series-1)",
        "stroke-width": 2.3,
        "stroke-opacity": 0.9,
        "marker-end": "url(#gp-sp-arr)",
      }),
    );
  }

  // Unembedding alignment ray from Final LN (stage 5) to the sampled next token's embedding landmark
  if (stage >= 5) {
    const fin = tr.stages[tr.stages.length - 1];
    const tgt = space.points[sampled.id];
    trajGroup.append(
      svgEl("line", {
        x1: sx(fin.x).toFixed(1),
        y1: sy(fin.y).toFixed(1),
        x2: sx(tgt.x).toFixed(1),
        y2: sy(tgt.y).toFixed(1),
        stroke: "var(--series-2)",
        "stroke-width": 2,
        "stroke-dasharray": "4 3",
      }),
    );
  }

  // Stage breadcrumb dots (1..6) along the trajectory
  for (let s = 0; s <= visibleStage; s++) {
    const st = tr.stages[s];
    const cx = sx(st.x);
    const cy = sy(st.y);
    const isNow = s === visibleStage;
    if (isNow) {
      trajGroup.append(
        svgEl("circle", {
          cx: cx.toFixed(1),
          cy: cy.toFixed(1),
          r: 13,
          fill: "var(--series-1)",
          "fill-opacity": 0.18,
          stroke: "var(--series-1)",
          "stroke-width": 1.6,
        }),
      );
    }
    trajGroup.append(
      svgEl("circle", {
        cx: cx.toFixed(1),
        cy: cy.toFixed(1),
        r: isNow ? 7.5 : 5.5,
        fill: isNow ? "var(--series-1)" : "var(--surface)",
        stroke: "var(--series-1)",
        "stroke-width": 1.8,
      }),
      svgEl(
        "text",
        {
          x: cx.toFixed(1),
          y: (cy + 3.2).toFixed(1),
          "text-anchor": "middle",
          class: "gp-sp-stepnum",
          fill: isNow ? "#ffffff" : "var(--series-1)",
        },
        String(s + 1),
      ),
    );
  }
  svg.append(trajGroup);

  // Bottom status bar inside 2D SVG
  const curStage = tr.stages[visibleStage];
  const stageName = currentLang() === "en" ? curStage.labelEn : curStage.labelTr;
  svg.append(
    svgEl(
      "text",
      { x: padL, y: H - 24, class: "gp-sp-foot-hi" },
      T({
        tr: `Aktif konum: ${stageName} · cos₁₆(h, "${model.studio.vocab[tr.top1Id]}") = ${snf(curStage.cosToTop1, 2)}`,
        en: `Active state: ${stageName} · cos₁₆(h, "${model.studio.vocab[tr.top1Id]}") = ${snf(curStage.cosToTop1, 2)}`,
      }),
    ),
    svgEl("circle", { cx: padL + 4, cy: H - 9, r: 4, fill: "var(--series-1)" }),
    svgEl("text", { x: padL + 12, y: H - 5.5, class: "eb-svg-foot" }, T({ tr: "Katman yörüngesi (1→6)", en: "Layer trajectory (1→6)" })),
    svgEl("circle", { cx: padL + 154, cy: H - 9, r: 4.5, fill: "var(--series-2)" }),
    svgEl(
      "text",
      { x: padL + 163, y: H - 5.5, class: "eb-svg-foot" },
      T({ tr: "Seçilen sonraki token & olasılık halesi", en: "Sampled next token & prob halo" }),
    ),
  );

  return svg;
}

/** Build the full-width 3Blue1Brown-style GPT Inference & 2D Embedding-Space Studio for Chapter 9 (#gp-inference). */
export function gptInferenceVisualizer(): HTMLElement {
  stopLoop();

  const lang = currentLang();
  const model = getInferenceModel(lang);
  const st = getState(lang);

  const promptRow = h("div", { class: "gp-inf-prompts" });
  const ioBanner = h("div", { class: "gp-inf-io", id: "gp-inf-io" });
  const stepBar = h("div", {
    class: "gp-inf-stepbar",
    role: "group",
    "aria-label": T({ tr: "Adım seçici (1–7)", en: "Stage selector (1–7)" }),
  });
  const stepBar = h("div", { class: "gp-inf-stepbar", role: "group", "aria-label": T({ tr: "Adım seçici (1–7)", en: "Stage selector (1–7)" }) });
  const netHost = h("div", { class: "gp-inf-panel" });
  const spaceHost = h("div", { class: "gp-inf-panel" });
  const mathCard = h("div", { class: "gp-math-card", id: "gp-inf-math-card" });
  const embedHost = h("div", { class: "gp-inf-embeds", id: "gp-inf-embeds" });
  const tableHost = h("div", { class: "yo-table-wrap gp-inf-twrap" });
  const noteHost = h("div", { class: "gp-inf-note", "aria-live": "polite" });

  // Clean native <dialog> pop-up for projecting full per-step formulas & all 16D numbers
  const dialogTabs = h("div", { class: "gp-inf-stepbar" });
  const dialogTitle = h("h4", { class: "gp-dlg-title" });
  const dialogBody = h("div", { class: "gp-dlg-body" });
  const dialogClose = button(T({ tr: "× Kapat", en: "× Close" }), () => {
    if (dialog.open) dialog.close();
  });
  const dialog = h(
    "dialog",
    {
      class: "gp-inf-dialog",
      id: "gp-inf-dialog",
      "aria-label": T({ tr: "Adım ayrıntılı hesap penceresi", en: "Detailed step math pop-up" }),
    },
    h("div", { class: "gp-dlg-head" }, dialogTitle, dialogClose),
    dialogTabs,
    dialogBody,
  ) as HTMLDialogElement;
  dialog.addEventListener("click", (e: Event) => {
    if (e.target === dialog && dialog.open) dialog.close();
  });

  // Clean native <dialog> pop-up for projecting full per-step formulas & all 16D numbers
  const dialogTabs = h("div", { class: "gp-inf-stepbar" });
  const dialogTitle = h("h4", { class: "gp-dlg-title" });
  const dialogBody = h("div", { class: "gp-dlg-body" });
  const dialogClose = button(T({ tr: "× Kapat", en: "× Close" }), () => {
    if (dialog.open) dialog.close();
  });
  const dialog = h(
    "dialog",
    { class: "gp-inf-dialog", id: "gp-inf-dialog", "aria-label": T({ tr: "Adım ayrıntılı hesap penceresi", en: "Detailed step math pop-up" }) },
    h("div", { class: "gp-dlg-head" }, dialogTitle, dialogClose),
    dialogTabs,
    dialogBody,
  ) as HTMLDialogElement;
  dialog.addEventListener("click", (e: Event) => {
    if (e.target === dialog && dialog.open) dialog.close();
  });

  // Transport buttons
  const playBtn = button(T({ tr: "▶ Döngüyü oynat", en: "▶ Play loop" }), () => {
    if (playTimer !== null) {
      stopLoop();
      draw();
    } else {
      startLoop();
    }
  });
  playBtn.classList.add("primary");

  const nextLayerBtn = button(T({ tr: "Katman +1", en: "Layer +1" }), () => {
    stopLoop();
    advanceLayerOrAppend();
    draw();
  });

  const genOneBtn = button(T({ tr: "1 Token üret & ekle →", en: "Generate & append 1 →" }), () => {
    stopLoop();
    commitNextToken();
    draw();
  });

  const resampleBtn = button(T({ tr: "🎲 Yeniden örnekle", en: "🎲 Resample" }), () => {
    stopLoop();
    st.sampleSeed++;
    draw();
  });

  const resetBtn = button(T({ tr: "Sıfırla", en: "Reset" }), () => {
    stopLoop();
    st.allIds = starterIdsFor(model, st.starter);
    st.stage = 5;
    st.sampleSeed = 1;
    draw();
  });

  // Sampling sliders: Temperature T (0..2.5), Top-k (1..V), Top-p (0.1..1.0)
  const tempSlider = slider(T({ tr: "Sıcaklık T", en: "Temperature T" }), {
    min: 0,
    max: 2.5,
    step: 0.1,
    value: st.temperature,
    format: (v) => (v <= 0 ? T({ tr: "0 (açgözlü)", en: "0 (greedy)" }) : nf(v, 1)),
    onInput: (v) => {
      st.temperature = v;
      draw();
    },
  });

  const topKSlider = slider("Top-k", {
    min: 1,
    max: model.studio.cfg.V,
    step: 1,
    value: Math.min(st.topK, model.studio.cfg.V),
    format: (v) => (v >= model.studio.cfg.V ? T({ tr: "Tümü", en: "All" }) : String(v)),
    onInput: (v) => {
      st.topK = v;
      draw();
    },
  });

  const topPSlider = slider("Top-p", {
    min: 0.1,
    max: 1.0,
    step: 0.05,
    value: st.topP,
    format: (v) => nf(v, 2),
    onInput: (v) => {
      st.topP = v;
      draw();
    },
  });

  const host = h(
    "div",
    { class: "gp-inf-studio", id: "gp-inf-studio" },
    h(
      "div",
      { class: "eb-toy-head" },
      h("span", {
        class: "eb-toy-kicker",
        text: T({
          tr: "CANLI ÇIKARIM VE 2B GÖMME UZAYI SİMÜLASYONU · GERÇEK FLOAT64 GPT",
          en: "LIVE INFERENCE & 2D EMBEDDING SPACE SIMULATION · REAL FLOAT64 GPT",
        }),
      }),
      h("h3", {
        class: "eb-toy-title",
        text: T({
          tr: "Prompt alttan girer, 2B gömme uzayında katman katman evrimleşir ve üstten sonraki token çıkar",
          en: "Prompt enters below, evolves layer-by-layer in 2D embedding space, and emits the next token above",
        }),
      }),
      h("p", {
        class: "eb-toy-lead",
        text: T({
          tr: "Solda gerçek 2 katmanlı GPT ağı, sağda aynı ağın 16 boyutlu gömme uzayının 2B PCA haritası var. Katman +1 veya ▶ Döngüyü oynat'a basarak son token vektörünün (1→6) hedef kelimenin üstüne nasıl uçtuğunu görün; Sıcaklık T, Top-k ve Top-p sürgüleriyle 2B olasılık halelerinin nasıl daralıp genişlediğini deneyin.",
          en: "On the left sits a real 2-layer GPT; on the right, its 16D embedding space projected to 2D via PCA. Press Layer +1 or ▶ Play loop to watch the last token's vector fly (1→6) onto the target word, and drag Temperature T, Top-k, and Top-p to watch the 2D probability halos sharpen or spread live.",
        }),
      }),
    ),
    promptRow,
    h("div", { class: "gp-inf-controls" }, h("div", { class: "eb-toy-stepbtns" }, playBtn, nextLayerBtn, genOneBtn, resampleBtn, resetBtn)),
    h("div", { class: "gp-inf-sliders" }, tempSlider, topKSlider, topPSlider),
    ioBanner,
    stepBar,
    h("div", { class: "gp-inf-stage" }, netHost, spaceHost),
    mathCard,
    embedHost,
    h("div", { class: "gp-inf-bottom" }, tableHost, noteHost),
    dialog,
  );

  function currentTrace(): { tr: InferenceStepTrace; sampled: ScoredCandidate } {
    const tr = traceInferenceStep(model, st.allIds, {
      temperature: st.temperature,
      topK: st.topK >= model.studio.cfg.V ? 0 : st.topK,
      topP: st.topP,
    });
    const sampled = sampleCandidateToken(tr.candidates, st.sampleSeed);
    return { tr, sampled };
  }

  function commitNextToken(): void {
    const { sampled } = currentTrace();
    if (st.allIds.length >= MAX_GEN_TOKENS) {
      st.allIds = starterIdsFor(model, st.starter);
      st.stage = 0;
      st.sampleSeed++;
      return;
    }
    st.allIds = [...st.allIds, sampled.id];
    st.stage = 5;
    st.sampleSeed++;
  }

  function advanceLayerOrAppend(): void {
    if (st.stage < 6) {
      st.stage++;
    } else {
      const { sampled } = currentTrace();
      if (st.allIds.length >= MAX_GEN_TOKENS) {
        st.allIds = starterIdsFor(model, st.starter);
        st.stage = 0;
      } else {
        st.allIds = [...st.allIds, sampled.id];
        st.stage = 0;
      }
      st.sampleSeed++;
    }
  }

  function startLoop(): void {
    stopLoop();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      commitNextToken();
      draw();
      return;
    }
    // If currently at stage 5/6 or ended on [SON], start rising cleanly from layer 0
    if (st.allIds[st.allIds.length - 1] === 1 || st.allIds.length >= MAX_GEN_TOKENS) {
      st.allIds = starterIdsFor(model, st.starter);
      st.stage = 0;
    } else if (st.stage >= 5) {
      st.stage = 0;
    }
    draw();
    playTimer = window.setInterval(() => {
      if (!host.isConnected || host.closest("[hidden]")) {
        stopLoop();
        return;
      }
      if (st.stage < 6) {
        st.stage++;
      } else {
        const { sampled } = currentTrace();
        st.allIds = [...st.allIds, sampled.id];
        st.sampleSeed++;
        st.stage = 0;
        // Stop cleanly once [SON]/[END] is emitted or max length reached
        if (sampled.id === 1 || st.allIds.length >= MAX_GEN_TOKENS) {
          st.stage = 5;
          stopLoop();
        }
      }
      draw();
    }, 620);
  }

  function draw(): void {
    const { tr, sampled } = currentTrace();
    const ended = st.allIds[st.allIds.length - 1] === 1;

    playBtn.textContent = playTimer !== null ? T({ tr: "⏸ Duraklat", en: "⏸ Pause" }) : T({ tr: "▶ Döngüyü oynat", en: "▶ Play loop" });
    genOneBtn.disabled = st.allIds.length >= MAX_GEN_TOKENS;

    // 1. Prompt starter chips (6 engineering starters + [BAŞLA] 6-way fork!)
    const options = [...model.starters, model.studio.bos];
    promptRow.replaceChildren(
      h("span", { class: "eb-toy-sents-lbl", text: T({ tr: "Başlangıç promptu:", en: "Prompt starter:" }) }),
      ...options.map((tok) => {
        const isSel = st.starter === tok;
        const label = tok === model.studio.bos ? T({ tr: `${tok} (6-yol ayrımı)`, en: `${tok} (6-way fork)` }) : tok;
        const btn = h("button", {
          type: "button",
          class: `gp-inf-pchip ${isSel ? "is-sel" : ""}`,
          "aria-pressed": String(isSel),
          text: label,
        });
        btn.addEventListener("click", () => {
          stopLoop();
          st.starter = tok;
          st.allIds = starterIdsFor(model, tok);
          st.stage = 5;
          st.sampleSeed = 1;
          draw();
        });
        return btn;
      }),
    );

    // 1B. Clear GİRDİ (Input Prompt) → GPT → ÇIKTI (Predicted Next Token) ribbon!
    const baseLen = starterIdsFor(model, st.starter).length;
    const droppedTokens = st.allIds.slice(0, tr.droppedCount);
    ioBanner.replaceChildren(
      h(
        "div",
        { class: "gp-io-box is-in" },
        h(
          "div",
          { class: "gp-io-head" },
          h("span", { class: "gp-io-badge is-in", text: T({ tr: "⬇ GİRDİ (PROMPT)", en: "⬇ INPUT (PROMPT)" }) }),
          h("span", {
            class: "at-toy-msub",
            text: T({
              tr: `${tr.activeIds.length} / ${tr.windowSize} token pencere içinde`,
              en: `${tr.activeIds.length} / ${tr.windowSize} tokens in window`,
            }),
          }),
        ),
        h(
          "div",
          { class: "gp-io-tokens" },
          ...droppedTokens.map((id) =>
            h("span", {
              class: "gp-io-tok is-dropped",
              title: T({ tr: "Bağlam penceresi dolduğu için düştü", en: "Dropped from sliding context window" }),
              text: model.studio.vocab[id],
            }),
          ),
          ...tr.activeIds.map((id, idx) => {
            const globalIdx = tr.droppedCount + idx;
            const isLast = idx === tr.activeIds.length - 1;
            const isAppended = globalIdx >= baseLen;
            return h("span", {
              class: `gp-io-tok ${isLast ? "is-last" : isAppended ? "is-appended" : "is-base"}`,
              title: isLast
                ? T({ tr: "Son girdi token'ı — W_U'ya bu sütun gider", en: "Last input token — this column drives W_U" })
                : isAppended
                  ? T({ tr: "Önceki döngüde üretilip girdiye eklendi", en: "Generated in a previous loop and appended" })
                  : T({ tr: "Başlangıç prompt token'ı", en: "Initial prompt token" }),
              text: `${isAppended ? "↺ " : ""}${model.studio.vocab[id]}`,
            });
          }),
        ),
      ),
      h(
        "div",
        { class: "gp-io-arrow", "aria-hidden": "true" },
        h("span", { class: "gp-io-arr-lbl", text: "GPT" }),
        h("span", { class: "gp-io-arr-sym", text: "→" }),
      ),
      h(
        "div",
        { class: "gp-io-box is-out" },
        h(
          "div",
          { class: "gp-io-head" },
          h("span", { class: "gp-io-badge is-out", text: T({ tr: "⬆ ÇIKTI (SONRAKİ TOKEN)", en: "⬆ OUTPUT (NEXT TOKEN)" }) }),
          h("span", {
            class: "at-toy-msub",
            text: T({
              tr: `z = ${snf(sampled.logit, 2)} · p = ${pct(sampled.prob, 1)}`,
              en: `z = ${snf(sampled.logit, 2)} · p = ${pct(sampled.prob, 1)}`,
            }),
          }),
        ),
        h(
          "div",
          { class: "gp-io-outrow" },
          h("span", { class: "gp-io-outchip", text: `★ ${sampled.token}` }),
          h("span", {
            class: "gp-io-outsub",
            text: T({
              tr: "Sonraki döngüde girdinin sonuna eklenir ↺",
              en: "Appends to input prompt on next loop ↺",
            }),
          }),
        ),
      ),
    );

    // 2. Render clickable 1..7 step pill bar + synced Left (Network) + Right (2D Embedding Space) SVGs
    const onPickStage = (idx: number) => {
      stopLoop();
      st.stage = idx;
      draw();
    };
    const renderStepPills = (target: HTMLElement) => {
      target.replaceChildren(
        h("span", { class: "eb-toy-sents-lbl", text: T({ tr: "Adım hesabı:", en: "Inspect step:" }) }),
        ...STAGE_SHORT.map((lbl, idx) => {
          const btn = h("button", {
            type: "button",
            class: `gp-step-pill ${st.stage === idx ? "is-cur" : ""}`,
            "aria-pressed": String(st.stage === idx),
            text: T(lbl),
          });
          btn.addEventListener("click", () => onPickStage(idx));
          return btn;
        }),
      );
    };
    renderStepPills(stepBar);

    netHost.replaceChildren(renderNetworkSvg(model, tr, st.stage, sampled, st.temperature, onPickStage));
    spaceHost.replaceChildren(renderSpaceSvg(model, tr, st.stage, sampled));

    // 2A. Inline Live Step Computation Card + Pop-up Modal trigger
    const stageHeading =
      st.stage < 6
        ? currentLang() === "en"
          ? tr.stages[st.stage].labelEn
          : tr.stages[st.stage].labelTr
        : T({ tr: "7. Softmax(z / T) → Örnekle & Sona Ekle ↺", en: "7. Softmax(z / T) → Sample & Append ↺" });

    const openPopup = () => {
      paintDialog();
      if (typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
    };
    const paintDialog = () => {
      dialogTitle.textContent = T({
        tr: `Ayrıntılı Hesap · ${stageHeading}`,
        en: `Detailed Math · ${stageHeading}`,
      });
      renderStepPills(dialogTabs);
      dialogBody.replaceChildren(renderStageMathBody(model, tr, st.stage, sampled, st.temperature, true));
    };
    if (dialog.open) paintDialog();

    const popupBtn = button(T({ tr: "⤢ Ayrıntılı açılım (Pop-up)", en: "⤢ Detailed math (Pop-up)" }), openPopup);
    popupBtn.classList.add("small");
    mathCard.replaceChildren(
      h(
        "div",
        { class: "gp-math-head" },
        h(
          "div",
          {},
          h("span", { class: "gp-math-kicker", text: T({ tr: "SEÇİLİ ADIMIN CANLI HESABI", en: "LIVE MATH FOR SELECTED STEP" }) }),
          h("strong", { class: "gp-math-title", text: stageHeading }),
        ),
        popupBtn,
      ),
      renderStageMathBody(model, tr, st.stage, sampled, st.temperature, false),
    );

    // 2B. Live 16D Embedding & Residual-Stream Visualizer (shows actual embeddings E, P, h_layer, and W_U[target]!)
    const visStage = Math.min(st.stage, tr.stages.length - 1);
    const curStageObj = tr.stages[visStage];
    const lastEmbRow = tr.tokenEmbeddings[tr.tokenEmbeddings.length - 1];
    const sampledEmb = tokenEmbeddingOf(model, sampled.id);
    const scalePrompt = Math.max(0.3, ...tr.tokenEmbeddings.flatMap((r) => r.embed.map(Math.abs)));
    const scaleCompare = Math.max(
      0.3,
      ...lastEmbRow.embed.map(Math.abs),
      ...lastEmbRow.posVec.map(Math.abs),
      ...curStageObj.vec.map(Math.abs),
      ...sampledEmb.map(Math.abs),
    );
    const cosToSampled = cosineVec(curStageObj.vec, sampledEmb);
    let dotToSampled = 0;
    for (let k = 0; k < sampledEmb.length; k++) dotToSampled += curStageObj.vec[k] * sampledEmb[k];

    const promptEmbPanel = h(
      "div",
      { class: "gp-emb-col" },
      h(
        "div",
        { class: "at-toy-mhead" },
        h("strong", { text: T({ tr: "Girdi Token Gömmeleri E[xₜ] (16 boyut)", en: "Input Token Embeddings E[xₜ] (16D)" }) }),
        h("span", {
          class: "at-toy-msub",
          text: T({ tr: "her hücre 1 sayı (mavi − / kırmızı +)", en: "each cell = 1 number (blue − / red +)" }),
        }),
      ),
      h(
        "div",
        { class: "gp-emb-rows" },
        ...tr.tokenEmbeddings.map((row, idx) => {
          const isLast = idx === tr.tokenEmbeddings.length - 1;
          return h(
            "div",
            { class: `gp-emb-row ${isLast ? "is-last" : ""}` },
            h("span", { class: "gp-emb-lbl eb-mono", text: `${row.pos}·${row.token}` }),
            vecStrip(row.embed, scalePrompt, `E[${row.token}] (16D)`),
            h("span", { class: "gp-emb-nums eb-mono", text: vecPreview(row.embed, 3) }),
          );
        }),
      ),
    );

    const morphPanel = h(
      "div",
      { class: "gp-emb-col" },
      h(
        "div",
        { class: "at-toy-mhead" },
        h("strong", {
          text: T({
            tr: `Son Token "${lastEmbRow.token}" → Katman Evrimi ve Çıktı Eşleşmesi`,
            en: `Last Token "${lastEmbRow.token}" → Layer Evolution & Target Match`,
          }),
        }),
        h("span", {
          class: "at-toy-msub",
          text: T({
            tr: `cos₁₆(h, E["${sampled.token}"]) = ${snf(cosToSampled, 2)}`,
            en: `cos₁₆(h, E["${sampled.token}"]) = ${snf(cosToSampled, 2)}`,
          }),
        }),
      ),
      h(
        "div",
        { class: "gp-emb-rows" },
        h(
          "div",
          { class: "gp-emb-row" },
          h("span", { class: "gp-emb-lbl eb-mono", text: `E["${lastEmbRow.token}"]` }),
          vecStrip(lastEmbRow.embed, scaleCompare, `E[${lastEmbRow.token}]`),
          h("span", { class: "gp-emb-nums eb-mono", text: vecPreview(lastEmbRow.embed, 3) }),
        ),
        h(
          "div",
          { class: "gp-emb-row" },
          h("span", { class: "gp-emb-lbl eb-mono", text: `+ P[pos=${lastEmbRow.pos}]` }),
          vecStrip(lastEmbRow.posVec, scaleCompare, `P[${lastEmbRow.pos}]`),
          h("span", { class: "gp-emb-nums eb-mono", text: vecPreview(lastEmbRow.posVec, 3) }),
        ),
        h(
          "div",
          { class: "gp-emb-row is-active-layer" },
          h("span", {
            class: "gp-emb-lbl eb-mono",
            text: `h (${visStage + 1}/6)`,
          }),
          vecStrip(curStageObj.vec, scaleCompare, currentLang() === "en" ? curStageObj.labelEn : curStageObj.labelTr),
          h("span", { class: "gp-emb-nums eb-mono", text: vecPreview(curStageObj.vec, 3) }),
        ),
        h(
          "div",
          { class: "gp-emb-row is-target-emb" },
          h("span", { class: "gp-emb-lbl eb-mono", text: `W_U["${sampled.token}"]` }),
          vecStrip(sampledEmb, scaleCompare, `W_U[${sampled.token}]`),
          h("span", { class: "gp-emb-nums eb-mono", text: vecPreview(sampledEmb, 3) }),
        ),
      ),
      h("p", {
        class: "gp-emb-cap",
        text: T({
          tr: `Katman ${visStage + 1}/6 (${curStageObj.labelTr}) vektörü h ile hedef çıktı gömmesi W_U["${sampled.token}"] arasındaki iç çarpım h·E = ${snf(dotToSampled, 2)} (kosinüs ${snf(cosToSampled, 2)}). Katman +1 ile h şeridindeki mavi/kırmızı hücrelerin hedef şeride nasıl benzediğini izleyin!`,
          en: `Dot product between layer ${visStage + 1}/6 (${curStageObj.labelEn}) vector h and target embedding W_U["${sampled.token}"] is h·E = ${snf(dotToSampled, 2)} (cosine ${snf(cosToSampled, 2)}). Click Layer +1 to watch h's blue/red cells align with the target strip!`,
        }),
      }),
    );

    embedHost.replaceChildren(promptEmbPanel, morphPanel);

    // 3. Render live z → z/T → Softmax(z/T) candidate table (Top 6)
    const top6 = tr.candidates.slice(0, 6);
    const greedy = st.temperature <= 1e-6;
    tableHost.replaceChildren(
      h(
        "table",
        { class: "yo-table eb-left gp-inf-table" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: T({ tr: "Aday token", en: "Candidate" }) }),
            h("th", { scope: "col", text: "Logit z" }),
            h("th", { scope: "col", text: greedy ? "z / T (T=0)" : `z / ${nf(st.temperature, 1)}` }),
            h("th", { scope: "col", text: "Softmax p" }),
            h("th", { scope: "col", text: T({ tr: "Durum", en: "Filter" }) }),
          ),
        ),
        h(
          "tbody",
          {},
          ...top6.map((c) => {
            const isPicked = c.id === sampled.id;
            const statusText = isPicked
              ? T({ tr: "★ Seçildi", en: "★ Sampled" })
              : c.kept
                ? T({ tr: "✔ Aday", en: "✔ Kept" })
                : T({ tr: "✗ Elendi", en: "✗ Pruned" });
            return h(
              "tr",
              { class: `${isPicked ? "is-picked" : ""} ${!c.kept ? "is-pruned" : ""}`.trim() },
              h("th", { scope: "row", class: "eb-mono", text: c.token }),
              h("td", { class: "eb-mono", text: snf(c.logit, 2) }),
              h("td", { class: "eb-mono", text: greedy ? (c.rank === 0 ? "max" : "—") : snf(c.scaledLogit, 2) }),
              h("td", { class: "eb-mono", text: pct(c.prob, 1) }),
              h("td", { class: "gp-inf-status", text: statusText }),
            );
          }),
        ),
      ),
    );

    // 4. Adaptive pedagogical narration
    const seqText = st.allIds.map((id) => model.studio.vocab[id]).join(" ");
    const curS = curStageObj;
    const stageDesc =
      st.stage === 0
        ? T({
            tr: `Aşama 1 (Gömme E + P): Son token "${model.studio.vocab[tr.activeIds[tr.activeIds.length - 1]]}" kendi başlangıç vektöründe duruyor; henüz solundaki bağlamı okumadı (cos₁₆ = ${snf(curS.cosToTop1, 2)}).`,
            en: `Stage 1 (Embed E + P): the last token "${model.studio.vocab[tr.activeIds[tr.activeIds.length - 1]]}" starts at its own embedding vector before reading prior context (cos₁₆ = ${snf(curS.cosToTop1, 2)}).`,
          })
        : st.stage < 5
          ? T({
              tr: `Aşama ${st.stage + 1} (${curS.labelTr}): Nedensel dikkat ve FFN artık akışa yön ekliyor — 2B haritadaki vektör "${model.studio.vocab[tr.top1Id]}" bölgesine doğru ilerliyor (cos₁₆ = ${snf(curS.cosToTop1, 2)}).`,
              en: `Stage ${st.stage + 1} (${curS.labelEn}): causal attention and FFN add context updates — the 2D vector moves closer to "${model.studio.vocab[tr.top1Id]}" (cos₁₆ = ${snf(curS.cosToTop1, 2)}).`,
            })
          : st.stage === 5
            ? T({
                tr: `Aşama 6 (Unembedding W_U = Eᵀ): Yalnızca SON sütunun son vektörü sözlük matrisiyle çarpılır (z_v = h · E_v). Vektör 2B uzayda "${model.studio.vocab[tr.top1Id]}" üzerine hizalandığı için en yüksek ham logit ona gider (z = ${snf(tr.candidates[0].logit, 2)}).`,
                en: `Stage 6 (Unembedding W_U = Eᵀ): ONLY the last column's final vector dots against the vocabulary matrix (z_v = h · E_v). Because it lands near "${model.studio.vocab[tr.top1Id]}", that token wins the highest raw logit (z = ${snf(tr.candidates[0].logit, 2)}).`,
              })
            : T({
                tr: `Aşama 7 (Örnekle & Sona Ekle ↺): Softmax(z/T) dağılımından "${sampled.token}" (${pct(sampled.prob, 1)}) seçildi! Sağdaki geri besleme oku bu token'ı alttaki promptun sonuna ekleyip yeni döngüyü başlatır.`,
                en: `Stage 7 (Sample & Append ↺): "${sampled.token}" (${pct(sampled.prob, 1)}) was drawn from Softmax(z/T)! The feedback arrow appends it to the bottom prompt for the next pass.`,
              });

    const statsLine = T({
      tr: `Entropi H = ${nf(tr.entropyBits, 2)} bit (etkin seçenek 2ᴴ = ${nf(tr.effectiveChoices, 1)}) · Mevcut dizi (${st.allIds.length} token): ${seqText}${ended ? " · [Bitiş token'ı üretildi; +1 ile pencere kaymasını deneyebilirsiniz]" : ""}`,
      en: `Entropy H = ${nf(tr.entropyBits, 2)} bits (effective choices 2ᴴ = ${nf(tr.effectiveChoices, 1)}) · Current sequence (${st.allIds.length} tokens): ${seqText}${ended ? " · [End token reached; click +1 to keep stepping and watch context-window overflow]" : ""}`,
    });

    noteHost.replaceChildren(
      h("p", { class: "eb-toy-stage-msg", text: stageDesc }),
      h("p", { class: "gp-inf-stats", text: statsLine }),
      h("p", {
        class: "eb-toy-scale-msg",
        text: T({
          tr: "Sıcaklık ipucu: T = 0'da model hep tek en yakın kelimeye kilitlenir (H = 0 bit). T'yi 2,0'a çekin veya [BAŞLA] (6-yol ayrımı) seçip 🎲 Yeniden örnekle'ye basın — 2B uzaydaki olasılık halelerinin nasıl genişlediğini ve farklı cümleler kurduğunu izleyin!",
          en: "Temperature tip: at T = 0 the model locks onto the single nearest token (H = 0 bits). Push T to 2.0 or pick [START] (6-way fork) and click 🎲 Resample to watch the 2D probability halos widen and branch into different continuations!",
        }),
      }),
    );
  }

  draw();
  return host;
}
