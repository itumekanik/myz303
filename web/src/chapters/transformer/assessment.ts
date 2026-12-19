import { h } from "../../shared/core.js";
import type { AssessmentCase, AssessmentModel, AssessmentOutcome, ChatAssessment } from "../../engines/transformer/chat.ts";
import { int, T } from "./page.ts";

export interface AssessmentView {
  open: boolean;
  caseId: string | null;
  rubricOpen: boolean;
}

const models = ["base", "previous", "chat"] as const;
const names = {
  base: { tr: "Temel GPT", en: "Base GPT" },
  previous: { tr: "Önceki sohbet modeli", en: "Previous chat model" },
  chat: { tr: "Güncel sohbet modeli", en: "Current chat model" },
};
const outcomes: Record<AssessmentOutcome, { tr: string; en: string }> = {
  correct: { tr: "Kavramlar eşleşti", en: "Required concepts matched" },
  wrong: { tr: "Tanımlı çelişki", en: "Flagged contradiction" },
  unverified: { tr: "Eşleşme doğrulanamadı", en: "Match unverified" },
  abstained: { tr: "Uygun çekimserlik", en: "Appropriate abstention" },
  unnecessary_abstention: { tr: "Gereksiz çekimserlik", en: "Unnecessary abstention" },
  unsupported: { tr: "Dayanaksız yanıt", en: "Unsupported answer" },
  no_answer: { tr: "Çıktı yok", en: "No output" },
};

const answerOutcomes = ["correct", "wrong", "unverified", "unnecessary_abstention"] as const;
const abstentionOutcomes = ["abstained", "unsupported"] as const;

function assessmentTable(data: ChatAssessment, expectAnswer: boolean): HTMLElement {
  const denominator = expectAnswer ? data.answerable : data.unanswerable;
  const selected = expectAnswer ? answerOutcomes : abstentionOutcomes;
  const caption = T({
    tr: expectAnswer ? `Cevaplanabilir ${int(denominator)} soru` : `Cevaplanamaz ${int(denominator)} soru`,
    en: expectAnswer ? `${int(denominator)} answerable questions` : `${int(denominator)} unanswerable questions`,
  });
  const columns = [...selected, "no_answer"] as const;
  return h(
    "div",
    { class: "yo-table-wrap", tabindex: 0, role: "region", "aria-label": caption },
    h(
      "table",
      { class: "yo-table" },
      h("caption", { text: caption }),
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          h("th", { scope: "col", text: T({ tr: "Model", en: "Model" }) }),
          ...columns.map((key) => h("th", { scope: "col", text: T(outcomes[key]) })),
        ),
      ),
      h(
        "tbody",
        {},
        ...models.map((model) => {
          const scores = data.models[model];
          const numbers = selected.map((key) => scores[key]);
          const missing = denominator - numbers.reduce((sum, count) => sum + count, 0);
          return h(
            "tr",
            {},
            h("th", { scope: "row", text: T(names[model]) }),
            ...[...numbers, missing].map((count) => h("td", { text: `${int(count)} / ${int(denominator)}` })),
          );
        }),
      ),
    ),
  );
}

function rubric(data: ChatAssessment, state: AssessmentView, item: AssessmentCase): HTMLElement {
  const expectAnswer = item.expected === "answer";
  const needed = item.required.map((group) => h("li", { lang: "tr", text: group.join(" / ") }));
  const panel = h(
    "details",
    { class: "tc-reference", id: "tc-assessment-rubric", open: state.rubricOpen },
    h("summary", { text: T({ tr: "Referans yanıtı ve puanlama kuralını aç", en: "Reveal the reference answer and scoring rule" }) }),
    h("p", { class: "tf-text", lang: "tr", text: item.reference }),
    h("p", {
      class: "sub",
      text: expectAnswer
        ? T({
            tr: "Her satırdaki ifadelerden en az biri aranır. Kavram eşleşmesi için bütün satırlar karşılanmalıdır.",
            en: "The rubric looks for at least one phrase per line. All lines must match to credit the required concepts.",
          })
        : T({
            tr: "Çekimserlik için çıktının tamamı kabul edilen ifadelerden biriyle eşleşmelidir.",
            en: "To count as an abstention, the complete output must match an accepted phrase.",
          }),
    }),
    h(
      "ul",
      { class: "tf-notes" },
      ...(expectAnswer ? needed : data.abstention_phrases.map((phrase) => h("li", { lang: "tr", text: phrase }))),
    ),
    item.contradictions.length
      ? h(
          "div",
          { class: "eb-row" },
          h("p", { class: "sub", text: T({ tr: "Kuralın aradığı çelişki ifadeleri", en: "Phrases the rubric flags as contradictions" }) }),
          h("ul", { class: "tf-notes" }, ...item.contradictions.map((phrase) => h("li", { lang: "tr", text: phrase }))),
        )
      : null,
  ) as HTMLDetailsElement;
  panel.addEventListener("toggle", () => {
    if (panel.isConnected) state.rubricOpen = panel.open;
  });
  return panel;
}

function modelOutput(model: AssessmentModel, { outputs }: AssessmentCase): HTMLElement {
  const reply = outputs[model];
  return h(
    "section",
    { class: "tc-output card eb-card" },
    h("h4", { text: T(names[model]) }),
    h("p", { class: "sub", text: T(outcomes[reply.outcome]) }),
    reply.text
      ? h("p", { class: "tf-text", lang: "tr", text: reply.text })
      : h("p", { class: "sub", text: T({ tr: "Okunabilir metin üretilmedi.", en: "The model produced no readable text." }) }),
  );
}

export function assessmentCard(
  data: ChatAssessment,
  state: AssessmentView,
  fits: (input: string) => boolean,
  use: (input: string) => void,
): HTMLElement {
  const found = data.cases.find((item) => item.id === state.caseId) ?? data.cases[0];
  const choose = h(
    "select",
    { id: "tc-assessment-case", class: "eb-input" },
    ...data.cases.map((item) => h("option", { value: item.id, selected: item.id === found?.id, text: item.question })),
  ) as HTMLSelectElement;
  const inspection = h("div", { class: "eb-rows", id: "tc-assessment-inspector" });

  function inspect(item: AssessmentCase): void {
    const tryCase = h("button", {
      type: "button",
      class: "btn small",
      id: "tc-assessment-try",
      text: T({ tr: "Girdiyi canlı deneye aktar", en: "Use this input in the live experiment" }),
      disabled: !fits(item.input),
    });
    tryCase.addEventListener("click", () => use(item.input));
    inspection.replaceChildren(
      h("p", {
        class: "sub",
        text:
          item.expected === "answer"
            ? T({ tr: "Bu soru cevaplanabilir olarak işaretlendi.", en: "This question is marked as answerable." })
            : T({ tr: "Bu soruda çekimserlik bekleniyor.", en: "This question calls for abstention." }),
      }),
      item.source
        ? h(
            "div",
            { class: "tc-prompt eb-row" },
            h("strong", { text: T({ tr: "Üç modele verilen kaynak", en: "Source given to all three models" }) }),
            h("p", { class: "tf-text", lang: "tr", text: item.source }),
          )
        : h("p", {
            class: "sub",
            text: T({ tr: "Bu soruda modele kaynak verilmedi.", en: "The models received no source for this question." }),
          }),
      h("div", { class: "tc-assessment-outputs" }, ...models.map((model) => modelOutput(model, item))),
      rubric(data, state, item),
      h(
        "div",
        { class: "eb-tools" },
        tryCase,
        !fits(item.input)
          ? h("p", {
              class: "sub",
              text: T({ tr: "Girdi canlı deneyin bağlam sınırını aşıyor.", en: "This input exceeds the live experiment's context limit." }),
            })
          : null,
      ),
    );
  }

  if (found) inspect(found);
  choose.addEventListener("change", () => {
    const item = data.cases.find((candidate) => candidate.id === choose.value);
    if (!item) return;
    state.caseId = item.id;
    state.rubricOpen = false;
    inspect(item);
  });
  const details = h(
    "details",
    { class: "card tc-evidence", id: "tc-assessment", open: state.open },
    h("summary", { text: T({ tr: "Yanıt, hata ve çekimserlik denetimi", en: "Answer, error and abstention assessment" }) }),
    h(
      "div",
      { class: "tc-evidence-body" },
      h("p", {
        class: "sub",
        text: T({
          tr: `Ayrı değerlendirmede ${int(data.families)} soru ailesi kullanıldı. Üç model aynı soruyu ve varsa aynı pasajı gördü. Aşağıdaki sonuçlar kaydedilmiş üretimlerden hesaplandı.`,
          en: `The separate assessment used ${int(data.families)} question families. All three models saw the same question and the same passage when one was provided. The scores below come from recorded outputs.`,
        }),
      }),
      assessmentTable(data, true),
      assessmentTable(data, false),
      h("p", {
        class: "sub",
        text: T({
          tr: "Otomatik kural, beklenen kavram ifadelerini ve tanımlı çelişkileri arar. Aynı fikrin başka kelimelerle anlatılması eşleşmeden kalabilir. Cevaplanamaz bir soruda kabul edilen çekimserlik ifadelerine uymayan dolu çıktı, dayanaksız olarak sayılır. Çıktıdaki iddiayı referans ve varsa pasajla karşılaştırın.",
          en: "The automatic rule looks for required concept phrases and listed contradictions. Different wording can leave a valid answer unverified. For an unanswerable question, a non-empty output outside the accepted abstention phrases counts as unsupported. Compare the claim with the reference and any supplied passage.",
        }),
      }),
      found
        ? h(
            "section",
            { class: "eb-rows" },
            h("h3", { text: T({ tr: "Bir soruda üç model", en: "Three models on one question" }) }),
            h(
              "label",
              { class: "tc-field", for: "tc-assessment-case" },
              T({ tr: "Değerlendirme sorusu", en: "Assessment question" }),
              choose,
            ),
            inspection,
          )
        : null,
    ),
  ) as HTMLDetailsElement;
  details.addEventListener("toggle", () => {
    if (details.isConnected) state.open = details.open;
  });
  return details;
}
