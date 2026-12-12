import { h } from "../../shared/core.js";
import { T, nf } from "../../shared/plots.ts";
import { stepPlayer } from "../../shared/step-player.ts";
import type { scoreSearch } from "./cases.ts";

/** Keep the reader's step on a language switch, but never carry scores over to a new search. */
export interface TracePlace {
  open: boolean;
  step: number;
}

export function scoreTrace({ terms, passages, ranking, comparable }: ReturnType<typeof scoreSearch>, limit: number, place: TracePlace) {
  const details = h("details", {
    class: "rag-evidence-review",
    id: "rr-score-trace",
    "data-expand-on-jump": true,
    open: place.open,
  }) as HTMLDetailsElement;
  const message = h("p", { class: "rr-score-message", "aria-live": "polite" });
  const rows = passages.map((passage) => {
    const filled = h("span", { class: "rr-score-fill" });
    const number = h("strong", { class: "rr-score-number" });
    const calculation = h("span", { class: "sub" });
    const row = h(
      "li",
      { "data-passage": passage.id },
      h("div", { class: "rr-score-name" }, h("b", { text: passage.id }), " ", T(passage.title)),
      h("div", { class: "rr-score-bar", "aria-hidden": "true" }, filled),
      number,
      calculation,
    );
    return { row, filled, number, calculation };
  });
  const chips = terms.map(({ term }) => h("span", { text: term }));
  const n = passages.length;
  const player = stepPlayer({
    id: "rr-score-player",
    count: terms.length + 2,
    initial: place.step,
    interval: 2600,
    paint(index) {
      place.step = index;
      const current = terms[index - 1];
      const final = index > terms.length;
      chips.forEach((chip, i) => {
        chip.classList.toggle("rr-added", i < index);
        if (i === index - 1) chip.setAttribute("aria-current", "step");
        else chip.removeAttribute("aria-current");
      });
      if (index === 0) {
        message.textContent = T({
          tr: "Her satır bir pasaj. Her adımda bir terimin katkısını ekleyeceğiz. Sizce hangi terim sıralamayı değiştirir?",
          en: "Each row is a passage. Each step adds one term’s contribution. Which term do you think will change the ranking?",
        });
      } else if (final) {
        message.textContent = ranking.length
          ? T({
              tr: `k = ${limit}. Pozitif puanları büyükten küçüğe sıralayın. İlk sırada ${ranking[0].passage.id} var. Puan sözcük benzerliğini ölçer. İddiayı sınamak için pasajı okuyun.`,
              en: `k = ${limit}. Sort positive scores in descending order. ${ranking[0].passage.id} ranks first. Scores measure word similarity. Read the passage to check the claim.`,
            })
          : T({
              tr: "Sorguda pozitif ağırlıklı terim kalmadı. Arama sonuç vermedi. Bu durum tek başına cevabın belgelerde bulunmadığını göstermez.",
              en: "No positive-weight term remains. The search returns no results. This alone cannot tell us whether the documents contain the answer.",
            });
      } else if (current.idf === null) {
        message.textContent = T({
          tr: `“${current.term}” dizinde yok. Hiçbir satıra puan eklenmez.`,
          en: `“${current.term}” is outside the index. No row gains any points.`,
        });
      } else {
        const math = `ln(${n} / ${current.df}) ≈ ${nf(current.idf, 3)}`;
        message.textContent =
          current.idf === 0
            ? T({
                tr: `“${current.term}” her pasajda var. IDF = ${math}. Bu terim pasajları ayırt edemez.`,
                en: `“${current.term}” occurs in every passage. IDF = ${math}. It cannot distinguish the passages.`,
              })
            : T({
                tr: `“${current.term}” için IDF = ${math}. Her satırda bu terimin sorgudaki ve pasajdaki normalleştirilmiş ağırlıklarını çarpın.`,
                en: `IDF for “${current.term}” = ${math}. On each row multiply the term’s normalized weights in the query and the passage.`,
              });
      }
      for (const [i, { row, filled, number, calculation }] of rows.entries()) {
        const rank = ranking.findIndex((r) => r.passage === passages[i]);
        const chosen = final && rank >= 0 && rank < limit;
        const partial = terms.slice(0, index).reduce((sum, t) => sum + t.weight * t.weights[i], 0);
        const score = final ? (ranking[rank]?.score ?? 0) : partial;
        row.classList.toggle("rr-included", chosen);
        filled.style.width = `${Math.min(100, score * 100)}%`;
        number.textContent = final && !comparable[i] ? "—" : nf(score, 3);
        calculation.textContent = current
          ? `${nf(current.weight, 3)} × ${nf(current.weights[i], 3)} ≈ +${nf(current.weight * current.weights[i], 3)}`
          : !final
            ? T({ tr: "Başlangıç", en: "Start" })
            : rank < 0
              ? comparable[i]
                ? T({ tr: "Ortak ağırlık yok", en: "No shared weight" })
                : T({ tr: "Benzerlik tanımsız", en: "Similarity undefined" })
              : chosen
                ? T({ tr: `${rank + 1}. sırada · getirildi`, en: `Rank ${rank + 1} · retrieved` })
                : T({ tr: `${rank + 1}. sırada · k sınırı dışında`, en: `Rank ${rank + 1} · outside top k` });
      }
    },
  });
  details.addEventListener("toggle", () => {
    place.open = details.open;
    if (!details.open) player.stop();
  });
  details.append(
    h("summary", { text: T({ tr: "Matematik · Pasaj puanlarını adım adım izle", en: "Math · Trace the passage scores" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "TF, terimin metinde kaç kez geçtiğidir. N toplam pasaj sayısı, df ise terimi içeren pasaj sayısıdır. Dizindeki her terim için IDF = ln(N / df). Terim ne kadar az pasajda geçerse ağırlığı o kadar artar.",
        en: "TF counts occurrences of a term in a text. N is the total number of passages and df counts passages containing the term. For each indexed term, IDF = ln(N / df). Terms found in fewer passages get more weight.",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "TF × IDF değerlerinden bir vektör oluşturup uzunluğuna böleriz. Sorgu ve pasajın ortak terimlerinden gelen katkıların toplamı kosinüs benzerliğidir. Vektörlerden biri sıfırsa benzerlik tanımsızdır ve arama o satıra puan vermez.",
        en: "We form a vector of TF × IDF values and divide it by its length. The contributions of shared terms sum to the cosine similarity. If either vector is zero, the similarity is undefined and the search assigns no score to that row.",
      }),
    }),
    player.element,
    h("div", { class: "rr-score-terms" }, ...chips),
    message,
    h("p", {
      class: "sub",
      text: T({
        tr: "Çubuk ve kalın sayı, o ana kadarki toplamı gösterir. Çarpım, seçili terimin bu toplama katkısıdır.",
        en: "The bar and bold number show the running total. The product shows the selected term’s contribution.",
      }),
    }),
    h("ul", { class: "rr-scores" }, ...rows.map((r) => r.row)),
    h("p", {
      class: "sub",
      text: T({
        tr: "Başlık ve metin birlikte sayılır. Sorguda rakam yoksa tek başına duran sayılar dizine girmez. Tekrarlanan terimler tek adımda hesaba katılır. Puanlar yuvarlamadan önce toplanır.",
        en: "Title and body count together. Standalone numbers are omitted when the query has no digits. Repeated terms are counted in one step. Scores are summed before rounding.",
      }),
    }),
  );
  return details;
}
