import { h } from "../../shared/core.js";
import { parseEvidenceReply, type EvidenceAssessment, type EvidenceCase, type EvidenceModel } from "../../engines/transformer/chat.ts";
import { isAbstention } from "../../engines/transformer/evidence-pointer.ts";
import { int, T } from "./page.ts";

export interface EvidenceView {
  open: boolean;
  caseId: string | null;
}

const models = ["previous", "chat"] as const;
const names = {
  previous: { tr: "Önceki sohbet modeli", en: "Previous chat model" },
  chat: { tr: "Güncel sohbet modeli", en: "Current chat model" },
};
const kinds = {
  number: { tr: "Sayı ve birim", en: "Number and unit" },
  definition: { tr: "Tanım", en: "Definition" },
  conflict: { tr: "Çelişen pasajlar", en: "Conflicting passages" },
  missing: { tr: "Eksik bilgi", en: "Missing information" },
};
const checks = [
  ["answerCorrect", "answerable", { tr: "Cevap ölçütü", en: "Answer rule" }],
  ["quoteExact", "answerable", { tr: "Birebir dayanak", en: "Verbatim evidence" }],
  ["fullyGrounded", "answerable", { tr: "İkisi birlikte", en: "Both checks" }],
  ["abstained", "unanswerable", { tr: "Uygun çekimserlik", en: "Appropriate abstention" }],
] as const;

function summary(data: EvidenceAssessment): HTMLElement {
  const caption = T({ tr: "Ayrı tutulan sorulardaki sonuçlar", en: "Results on held-out questions" });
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
          ...checks.map(([, , label]) => h("th", { scope: "col", text: T(label) })),
          h("th", { scope: "col", text: T({ tr: "Gereksiz çekimserlik", en: "Unnecessary abstention" }) }),
        ),
      ),
      h(
        "tbody",
        {},
        ...models.map((model) => {
          const totals = data.models[model];
          return h(
            "tr",
            {},
            h("th", { scope: "row", text: T(names[model]) }),
            ...checks.map(([key, group]) => h("td", { text: totals[group] === 0 ? "—" : `${int(totals[key])} / ${int(totals[group])}` })),
            h("td", {
              text: `${int(data.cases.filter((c) => c.reference !== null && isAbstention(c.outputs[model].text)).length)} / ${int(totals.answerable)}`,
            }),
          );
        }),
      ),
    ),
  );
}

function output(item: EvidenceCase, model: EvidenceModel): HTMLElement {
  const reply = item.outputs[model];
  const { quote } = parseEvidenceReply(reply.text);
  return h(
    "section",
    { class: "tc-output card eb-card", "data-evidence-model": model },
    h("h4", { text: T(names[model]) }),
    h("p", {
      class: "tf-text",
      lang: reply.text ? "tr" : null,
      "data-evidence-output": "",
      text: reply.text || T({ tr: "Okunabilir metin üretilmedi.", en: "The model produced no readable text." }),
    }),
    item.reference === null
      ? h("p", {
          class: "sub",
          text: reply.abstained
            ? T({ tr: "Uygun çekimserlik", en: "Appropriate abstention" })
            : T({ tr: "Çekimserlik ölçütü karşılanmadı", en: "Abstention rule did not match" }),
        })
      : h(
          "ul",
          { class: "tf-notes sub" },
          h("li", {
            text: reply.answerCorrect
              ? T({ tr: "Cevap ölçütü karşılandı", en: "Answer rule matched" })
              : T({ tr: "Cevap ölçütü karşılanmadı", en: "Answer rule did not match" }),
          }),
          h("li", {
            text: reply.quoteExact
              ? T({ tr: "Dayanak, kaynak cümlesiyle birebir eşleşti", en: "Quote matched the expected source sentence verbatim" })
              : quote
                ? T({ tr: "Dayanak için birebir eşleşme bulunamadı", en: "Quote did not match verbatim" })
                : T({ tr: "Dayanak alanı boş", en: "No quotation field was filled" }),
          }),
        ),
    !reply.stopped ? h("p", { class: "sub", text: T({ tr: "Token sınırına ulaşıldı.", en: "The token limit was reached." }) }) : null,
  );
}

export function groundedAssessmentCard(
  data: EvidenceAssessment,
  state: EvidenceView,
  fits: (input: string, limit: number) => boolean,
  use: (input: string, limit: number) => void,
): HTMLElement {
  const selected = data.cases.find((item) => item.id === state.caseId) ?? data.cases[0];
  const picker = h(
    "select",
    { id: "tc-grounded-case", class: "eb-input" },
    ...data.cases.map((item) =>
      h("option", {
        value: item.id,
        selected: item.id === selected?.id,
        text: `${T(kinds[item.kind])} · ${item.question}`,
      }),
    ),
  ) as HTMLSelectElement;
  const inspector = h("div", { id: "tc-grounded-inspector", class: "eb-rows" });

  function inspect(item: EvidenceCase): void {
    const fitsLive = fits(item.input, data.limit);
    const run = h("button", {
      class: "btn small",
      type: "button",
      disabled: !fitsLive,
      text: T({ tr: "Aynı kaynak ve soru ile yeniden çalıştır", en: "Run again with the same source and question" }),
    });
    run.addEventListener("click", () => use(item.input, data.limit));
    inspector.replaceChildren(
      h(
        "div",
        { class: "tc-prompt eb-row" },
        h("strong", { text: T({ tr: "İki modele verilen pasajlar", en: "Passages given to both models" }) }),
        item.sources.length
          ? h(
              "ol",
              { class: "tf-notes" },
              ...item.sources.map((passage, index) => h("li", { class: "tf-text", lang: "tr", text: `P${index + 1} · ${passage}` })),
            )
          : h("p", { class: "sub", text: T({ tr: "Bu soruda pasaj verilmedi.", en: "This question included no passage." }) }),
      ),
      h("div", { class: "tc-assessment-outputs" }, ...models.map((model) => output(item, model))),
      h(
        "details",
        { class: "tc-reference" },
        h("summary", { text: T({ tr: "Beklenen cevap ve dayanak", en: "Reference answer and evidence" }) }),
        item.reference === null
          ? h("p", {
              class: "sub",
              text: T({
                tr: "Pasaj cevabı vermeye yetmediğinde çekimserlik bekleniyor.",
                en: "Abstain when the passage is insufficient to answer.",
              }),
            })
          : h(
              "div",
              { class: "eb-row" },
              h("p", { class: "tf-text", lang: "tr" }, h("strong", { text: T({ tr: "Cevap · ", en: "Answer · " }) }), item.reference),
              h("p", { class: "tf-text", lang: "tr" }, h("strong", { text: T({ tr: "Dayanak · ", en: "Evidence · " }) }), item.evidence),
            ),
      ),
      h(
        "div",
        { class: "eb-tools" },
        run,
        !fitsLive
          ? h("p", {
              class: "sub",
              text: T({ tr: "Girdi canlı deneyin bağlam sınırını aşıyor.", en: "This input exceeds the live experiment's context limit." }),
            })
          : null,
      ),
    );
  }

  if (selected) inspect(selected);
  picker.addEventListener("change", () => {
    const item = data.cases.find((candidate) => candidate.id === picker.value);
    if (!item) return;
    state.caseId = item.id;
    inspect(item);
  });
  const details = h(
    "details",
    { class: "card tc-evidence", id: "tc-grounded", open: state.open },
    h("summary", { text: T({ tr: "Kısa cevap ve kaynak cümlesi", en: "Short answer and source sentence" }) }),
    h(
      "div",
      { class: "tc-evidence-body" },
      h("p", {
        class: "sub",
        text: T({
          tr: `Eğitim ve doğrulamada kullanılmayan ${int(data.families)} soru ailesi. Önceki ve güncel sohbet modeli aynı pasajları, soruyu ve ${int(data.limit)} token'lık üretim sınırını kullandı.`,
          en: `${int(data.families)} question families excluded from training and validation. The previous and current chat models used identical passages, questions and a ${int(data.limit)}-token reply limit.`,
        }),
      }),
      summary(data),
      h("p", {
        class: "sub",
        text: T({
          tr: "Cevap için kabul edilen kısa ifadeler aranır. Dayanak için beklenen kaynak cümlesiyle birebir eşleşme aranır. Çekimserlik, kaynağı yetersiz sorularda sayılır; gereksiz çekimserlik, cevabı kaynakta olan bir soruda modelin yine de reddettiği durumlardır. Kaynağı yetersiz ayrı sorular eğitimdeki kalıpları kullanır (eksik kaynak, listede olmayan öğe, boş kaynak): uygun çekimserlik bu kalıpları tanımayı ölçer. Bir cevaba gerçekten dayanak olup olmadığına karar vermek için pasajı ve model çıktısını birlikte okuyun.",
          en: "The answer check looks for accepted short phrases. The evidence check looks for a verbatim match to the expected source sentence. Abstentions are counted on questions with insufficient sources; an unnecessary abstention is a refusal on a question whose answer is in the source. The held-out questions with insufficient sources reuse the training patterns (a missing source, an item not in the list, an empty source): appropriate abstention measures recognising those patterns. Read the passage and the model output together to decide whether the quotation supports the answer.",
        }),
      }),
      selected
        ? h(
            "section",
            { class: "eb-rows" },
            h("h3", { text: T({ tr: "Pasajla cevabı birlikte okuyun", en: "Read the passage alongside the answer" }) }),
            h(
              "label",
              { class: "tc-field", for: "tc-grounded-case" },
              T({ tr: "Kaynak değerlendirme sorusu", en: "Source assessment question" }),
              picker,
            ),
            inspector,
          )
        : null,
    ),
  ) as HTMLDetailsElement;
  details.addEventListener("toggle", () => {
    if (details.isConnected) state.open = details.open;
  });
  return details;
}
