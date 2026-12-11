import { claimHref } from "../../shared/claim-transfer.ts";
import { h } from "../../shared/core.js";
import { T } from "./page.ts";

interface WritingDraft {
  prompt: string;
  continuation: string;
}

let writingDraft: WritingDraft | null = null;
let claimDraft: { question: string; answer: string; claim: string; open: boolean } | null = null;

export function writingDraftLink(prompt: string, continuation: string): HTMLElement {
  const link = h("a", {
    class: "btn small",
    href: "#sohbet",
    "data-go": "chat",
    text: T({ tr: "Bu başlangıcı soruya dönüştür", en: "Turn this beginning into a question" }),
  });
  link.addEventListener("click", () => {
    writingDraft = { prompt, continuation };
  });
  return link;
}

export function takeWritingDraft(): WritingDraft | null {
  const pending = writingDraft;
  writingDraft = null;
  return pending;
}

/** Carry the learner's own claim. An entire model answer may include several claims. */
export function chatRouteTask(question: string, replyText: string): HTMLElement {
  if (claimDraft?.question !== question || claimDraft.answer !== replyText) {
    claimDraft = { question, answer: replyText, claim: "", open: false };
  }
  const draft = claimDraft;
  const area = h("textarea", {
    class: "eb-text",
    id: "tc-route-claim",
    maxlength: 420,
    rows: 2,
    required: true,
  }) as HTMLTextAreaElement;
  area.value = draft.claim;
  area.addEventListener("input", () => {
    draft.claim = area.value;
    area.setCustomValidity("");
  });

  const form = h(
    "form",
    { class: "eb-rows" },
    h("label", { for: area.id, text: T({ tr: "Sınayacağınız tek iddia", en: "One claim to check" }) }),
    area,
    h(
      "div",
      { class: "eb-tools" },
      h("button", {
        type: "submit",
        class: "btn primary",
        text: T({ tr: "RAG’de iddiayı sınamaya geç", en: "Check the claim in the RAG lab" }),
      }),
    ),
  );
  form.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();
    const claim = area.value.trim();
    if (!claim) {
      area.setCustomValidity(
        T({ tr: "Kaynakla sınamak istediğiniz iddiayı yazın.", en: "Enter the claim you want to check against a source." }),
      );
      area.reportValidity();
      return;
    }
    location.assign(claimHref({ question, claim }));
  });

  const details = h(
    "details",
    { class: "tc-reference", id: "tc-route-task", open: draft.open },
    h("summary", { text: T({ tr: "Kapanış görevi · Bir iddiayı kaynakla sınayın", en: "Exit task · Check a claim against a source" }) }),
    h("p", {
      class: "sub",
      text: replyText.trim()
        ? T({
            tr: "Yukarıdaki yanıttan belgeyle kontrol edilebilecek tek bir cümle seçin. Cümleyi kendi sözlerinizle de yazabilirsiniz.",
            en: "Choose one sentence from the answer above that you can verify against a document. You can restate it in your own words.",
          })
        : T({
            tr: "Asistan görünür bir cevap vermedi. İlk GPT metninden bir iddia seçin veya kendi denetlenebilir iddianızı yazın.",
            en: "The assistant produced no visible answer. Pick a claim from the first GPT text or write a verifiable claim of your own.",
          }),
    }),
    form,
  ) as HTMLDetailsElement;
  details.addEventListener("toggle", () => (draft.open = details.open));
  return details;
}
