import type { SourceAnswerCheck } from "../engines/transformer/answer-check.ts";
import { h } from "./core.js";
import { T } from "./plots.ts";

const decisions = {
  pass: { tr: "Cevap yayımlandı", en: "Answer released" },
  block: { tr: "Taslak durduruldu", en: "Draft withheld" },
  review: { tr: "Elle inceleme gerekiyor", en: "Manual review needed" },
  abstain: { tr: "GPT cevap vermedi", en: "GPT abstained" },
};

const reasons = {
  match: {
    tr: "Dayanak kimliği geçerli. Sayı ve varsa birim aynı kaynak ifadesinde bulundu. Bu eşleşme sorunun yanıtlandığını göstermez. Ölçümün hangi nesneye, zamana ve kayda ait olduğunu kontrol edin.",
    en: "The source ID is valid. The number and any unit occur together in the source. Relevance is still unverified. Check the object, time and record that the measurement describes.",
  },
  reference: {
    tr: "GPT'nin yazdığı kimlik, okuduğu kaynak cümlesine işaret etmiyor.",
    en: "The ID given by GPT does not point to the source sentence it read.",
  },
  format: {
    tr: "Taslakta denetlenebilir, tamamlanmış bir cevap ve dayanak çifti yok.",
    en: "The draft has no complete answer-and-source pair to check.",
  },
  text: {
    tr: "Kural yalnız tek bir sayıyı ve tanıdığı ölçü birimlerini karşılaştırabiliyor.",
    en: "The rule can compare only a single number and units it recognizes.",
  },
  number: { tr: "Taslağın sayısı dayanak cümlesinde bulunamadı.", en: "The draft number was not found in the cited sentence." },
  unit: {
    tr: "Taslağın birimi, soruda istenen birimle veya kaynakta aynı sayının yanındaki birimle uyuşmuyor.",
    en: "The draft unit does not match the unit requested by the question or the unit next to that number in the source.",
  },
  "model-abstention": {
    tr: "GPT yeterli bilgi olmadığını söyledi. Karşılaştırılacak bir cevap yok.",
    en: "GPT reported insufficient information. There is no answer to compare.",
  },
};

export function sourceAnswerCheckView(check: SourceAnswerCheck): HTMLElement {
  const { verdict, reason, sentence, answerAmount, sourceAmounts } = check;
  const noAmount = T({ tr: "Denetlenebilir miktar yok", en: "No checkable amount" });
  return h(
    "div",
    { class: "source-answer-check", "data-source-answer-verdict": verdict, "data-source-answer-reason": reason },
    sentence
      ? h(
          "div",
          { class: "source-answer-inputs" },
          h(
            "div",
            {},
            h("strong", { text: T({ tr: "Taslakta", en: "In the draft" }) }),
            h("p", { "data-source-answer-draft-amount": "", lang: answerAmount ? "tr" : null, text: answerAmount ?? noAmount }),
          ),
          h(
            "div",
            {},
            h("strong", { text: `${T({ tr: "Dayanakta", en: "In the source" })} · ${sentence.id}` }),
            h("p", {
              "data-source-answer-source-amounts": "",
              lang: sourceAmounts.length ? "tr" : null,
              text: sourceAmounts.join(" · ") || noAmount,
            }),
            h("blockquote", { class: "sub", lang: "tr", text: sentence.text }),
          ),
        )
      : null,
    h(
      "div",
      { class: "source-answer-decision" },
      h("strong", { text: T(decisions[verdict]) }),
      h("p", { class: "sub", text: T(reasons[reason]) }),
      verdict === "pass" ? h("p", { class: "tf-text", lang: "tr", "data-source-answer-release": "", text: check.draft }) : null,
    ),
  );
}
