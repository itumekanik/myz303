/** Trace one coordinate of one head with the same pass that supplies the full tables. */
import { h } from "../../shared/core.js";
import { stepPlayer } from "../../shared/step-player.ts";
import type { Pass, Weights } from "../../engines/attention/model.ts";
import { nf, pct, T } from "./page.ts";

type Stage = "values" | "scores" | "weights" | "products" | "sum";

export function rowMotion(
  w: Weights,
  pass: Pass,
  words: string[],
  i: number,
  head: number,
  initial: number,
  remember: (index: number) => void,
) {
  const uniform = w.s.mix === "uniform";
  const dim = w.d / w.heads;
  const first = head * dim;
  const n = words.length;
  const start = (head * n + i) * n;
  const weights = Array.from(pass.A.subarray(start, start + n));
  const scores = Array.from(pass.S.subarray(start, start + n));
  const values = words.map((_, j) => pass.V[j * w.d + first]);
  const products = values.map((value, j) => weights[j] * value);
  const partial: number[] = [];
  for (const term of products) partial.push((partial.at(-1) ?? 0) + term);
  const component = i * w.d + first;
  const total = pass.C[component];
  const stages: Stage[] = uniform ? ["values", "weights", "products", "sum"] : ["values", "scores", "weights", "products", "sum"];
  const names: Record<Stage, string> = {
    values: uniform ? "V" : "Q, K, V",
    scores: T({ tr: "Skor", en: "Score" }),
    weights: uniform ? T({ tr: "Sabit pay", en: "Fixed share" }) : "Softmax",
    products: T({ tr: "Katkı", en: "Contribution" }),
    sum: T({ tr: "Toplam", en: "Sum" }),
  };
  const sequence = stages.map((s) => h("li", { text: names[s] }));
  const title = h("strong");
  const explanation = h("p");
  const equation = h("p", { class: "motion-equation" });
  const cells = words.map((word, j) => {
    const value = h("strong");
    const bar = h("span", { class: "motion-bar" });
    const label = pass.ids[j] === w.V ? "[UNK]" : word;
    const cell = h(
      "li",
      { "data-position": j },
      h("span", { text: `${j} · ${label}` }),
      h("span", { class: "motion-axis", "aria-hidden": "true" }, bar),
      value,
    );
    return { cell, value, bar, label };
  });
  const graph = h("ol", { class: "motion-bars" }, ...cells.map(({ cell }) => cell));
  const board = h("div", { class: "motion-board", id: "ai-motion" });
  const j = weights.indexOf(Math.max(...weights));
  const source = `${j} · ${cells[j].label}`;
  const query = `${i} · ${cells[i].label}`;
  const maxScore = Math.max(...scores);
  const denominator = scores.reduce((sum, s) => sum + Math.exp(s - maxScore), 0);
  const series = { values, scores, weights, products, sum: partial };
  const player = stepPlayer({
    id: "ai-player",
    count: stages.length,
    initial,
    interval: 4400,
    paint(index) {
      remember(index);
      const stage = stages[index];
      board.dataset.stage = stage;
      sequence.forEach((el, k) => {
        if (k === index) el.setAttribute("aria-current", "step");
        else el.removeAttribute("aria-current");
      });
      const data = series[stage];
      const scale = Math.max(...data.map(Math.abs)) || 1;
      cells.forEach(({ cell, bar, value }, k) => {
        const v = data[k];
        cell.classList.toggle("motion-focus", k === (stage === "sum" ? n - 1 : j));
        cell.dataset.value = String(v);
        bar.style.width = `${(50 * Math.abs(v)) / scale}%`;
        bar.style.left = `${50 + (50 * Math.min(0, v)) / scale}%`;
        bar.classList.toggle("negative", v < 0);
        value.textContent = stage === "weights" ? pct(v, 1) : nf(v, 3);
      });
      switch (stage) {
        case "values":
          title.textContent = T({ tr: "Her konumun değer vektöründeki ilk sayı", en: "First coordinate of each value vector" });
          explanation.textContent = uniform
            ? T({
                tr: "Bu model her konumdan bir değer vektörü (V) üretir. Karışım oranları sabittir. Sorgu (Q) ve anahtar (K) hesaplamaz.",
                en: "Each position supplies a value vector (V). The mixing weights are fixed, so this model skips queries (Q) and keys (K).",
              })
            : T({
                tr: `“${query}” konumunun sorgusu (Q) her konumun anahtarıyla (K) karşılaştırılır. Değer (V) aktarılacak bilgiyi taşır. En yüksek skoru alan bir konumu çerçeve içinde izleyin.`,
                en: `The query (Q) at “${query}” is compared with the key (K) at each position. The value (V) carries the information to transfer. The outline follows a position with the highest score.`,
              });
          equation.textContent = uniform
            ? `${source} · v[0] = ${nf(values[j], 3)}`
            : `q[0] = ${nf(pass.Q[component], 3)} → ${source} · k[0] = ${nf(pass.K[j * w.d + first], 3)} · v[0] = ${nf(values[j], 3)}`;
          break;
        case "scores":
          title.textContent = T({ tr: "Ölçeklenmiş benzerlik skorları", en: "Scaled similarity scores" });
          explanation.textContent = T({
            tr: `Sorgu ve anahtarın ${dim} bileşenini karşılıklı çarpıp topluyoruz. Sonucu √${dim} ile bölüyoruz. Skor negatif de olabilir.`,
            en: `Multiply all ${dim} matching pairs of query and key coordinates and sum the products. Divide by √${dim}. Scores can be negative.`,
          });
          equation.textContent = `${source} · (q · k) / √${dim} ≈ ${nf(scores[j] * Math.sqrt(dim), 3)} / ${nf(Math.sqrt(dim), 0)} ≈ ${nf(scores[j], 3)}`;
          break;
        case "weights":
          title.textContent = T({ tr: "Her konumun karışımdaki payı", en: "Each position’s share of the mix" });
          explanation.textContent = uniform
            ? T({
                tr: "Bakan konumun payı sıfırdır. Başka konum varsa payı aralarında eşit bölüşürler.",
                en: "The selected position gets zero. All other positions, if any, share the weight equally.",
              })
            : T({
                tr: "Her skordan en yüksek skoru çıkarıp üstelini alıyoruz. En yüksek skor için exp(0) = 1 olur. Her sonucu bunların toplamına bölünce tüm paylar birlikte %100 eder.",
                en: "Subtract the highest score from each score and exponentiate. The top score gives exp(0) = 1. Divide each result by their sum. The shares now add up to 100%.",
              });
          equation.textContent = uniform
            ? n === 1
              ? "a = 0"
              : `${source} · a = 1 / ${n - 1} ≈ ${pct(weights[j], 1)}`
            : `${source} · a = exp(0) / ${nf(denominator, 3)} ≈ ${pct(weights[j], 1)}`;
          break;
        case "products":
          title.textContent = T({ tr: "İlk bileşene yapılan katkılar", en: "Contributions to the first coordinate" });
          explanation.textContent = T({
            tr: "Her konumun payını kendi değer vektörünün ilk sayısıyla çarpıyoruz. Pay pozitif olsa bile değer negatifse katkı da negatiftir.",
            en: "Multiply each position’s weight by the first number in its value vector. A positive weight applied to a negative number gives a negative contribution.",
          });
          equation.textContent = `${source} · a × v[0] ≈ ${nf(weights[j], 4)} × (${nf(values[j], 4)}) ≈ ${nf(products[j], 3)}`;
          break;
        case "sum":
          title.textContent = T({ tr: "Her konuma kadar biriken toplam", en: "Running total through each position" });
          explanation.textContent = T({
            tr: `Son kutu tüm katkıların toplamıdır. Aynı hesabı ${dim} bileşene uygulayınca bu başlığın çıktısını buluruz. İki başlığın sonuçları bir sonraki işlemde birleşir.`,
            en: `The last box sums all contributions. Repeating the calculation across ${dim} coordinates gives this head’s output. The two heads are combined in the next operation.`,
          });
          equation.textContent = `c[0] = Σ a × v[0] ≈ ${nf(total, 3)}`;
      }
    },
  });
  board.append(
    h("h3", {
      class: "eb-h3",
      text: T({ tr: `${head}. başlık · “${query}” nasıl bilgi topluyor?`, en: `Head ${head} · How does “${query}” gather information?` }),
    }),
    player.element,
    h("ol", { class: "motion-stages" }, ...sequence),
    title,
    graph,
    h("p", {
      class: "sub",
      text: T({
        tr: "Konumlar 0’dan başlar. Her kutunun ortasındaki çizgi sıfırdır. Ölçek adıma göre değişir. Yalnızca ekrandaki değerler yuvarlanır.",
        en: "Positions start at 0. The centre line in each box marks zero. Each step has its own scale. Only the displayed values are rounded.",
      }),
    }),
    h("div", { "aria-live": "polite", "aria-atomic": "true" }, explanation, equation),
  );
  return board;
}
