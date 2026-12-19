import type { Text } from "../../shared/chapters.ts";
import { h } from "../../shared/core.js";
import { isBusy, setBusy } from "../../shared/ui.ts";
import { int, T } from "../../shared/plots.ts";
import { runSliced } from "../../engines/run.ts";
import { replySteps, type ChatPrompt } from "../../engines/transformer/chat.ts";
import { loadPointerModel, pointerPrompt, POINTER_REPLY_TOKENS, resolvePointerReply } from "../../engines/transformer/evidence-pointer.ts";
import type { Passage } from "./cases.ts";
import { evidenceFirstLab } from "./evidence-first-lab.ts";

/** The source the reader compared and whether they ran it, per question and runs (kept across a language switch). */
const pointerChoices = new Map<string, { context: string; ran: boolean }>();

export interface CitationRun {
  kind: "retrieved" | "gold";
  label: Text;
  prompt: ChatPrompt;
  passages: readonly Passage[];
  reply: string;
}

const outcomes = {
  resolved: { tr: "Kimlik, verilen kaynakta bulundu.", en: "The ID was found in the supplied source." },
  invalid: { tr: "Geçerli bir kaynak cümlesi kimliği seçilmedi.", en: "The model did not select a valid source sentence ID." },
  missing: { tr: "Model bir kaynak cümlesi kimliği vermedi.", en: "The model did not provide a source sentence ID." },
  abstention: { tr: "Model yeterli bilgi olmadığını belirtti.", en: "The model reported insufficient information." },
  truncated: {
    tr: "Üretim token sınırında durdu. Kimlik doğrulanamadı.",
    en: "Generation hit the token limit. The ID could not be verified.",
  },
};

function promptView(title: Text, prompt: ChatPrompt): HTMLElement {
  return h(
    "details",
    {},
    h("summary", { text: T(title) }),
    h("pre", { class: "rag-prompt", lang: "tr", text: prompt.text }),
    h("p", {
      class: "sub",
      text: T({
        tr: `${int(prompt.ids.length + 1)} girdi token’ı · başlangıç işareti dahil`,
        en: `${int(prompt.ids.length + 1)} input tokens · including the start marker`,
      }),
    }),
  );
}

/** Replay a comparison with the complete context already seen by the quote model. */
export function citationLab(question: string, runs: readonly CitationRun[]): HTMLElement {
  const context = h(
    "select",
    { id: "rr-pointer-condition", class: "eb-input" },
    ...runs.map(({ kind, label }) => h("option", { value: kind, text: T(label) })),
  ) as HTMLSelectElement;
  context.value = runs.find(({ kind }) => kind === "gold")?.kind ?? runs[0].kind;
  const key = `${question}|${runs.map((r) => `${r.kind}:${r.prompt.ids.join(",")}`).join(";")}`;
  const kept = pointerChoices.get(key);
  if (kept) context.value = kept.context;
  const start = h("button", {
    type: "button",
    class: "btn small",
    text: T({ tr: "Cümle kimliğiyle çalıştır", en: "Run with sentence IDs" }),
  }) as HTMLButtonElement;
  const status = h("p", { class: "sub", role: "status" });
  const result = h("div", { class: "rag-responses", id: "rr-pointer-results" });
  const nextLab = h("div", { hidden: true });
  const element = h(
    "section",
    { class: "eb-rows rag-pointer", id: "rr-pointer" },
    h("h3", { text: T({ tr: "Aynı kaynağı cümle kimliğiyle okuyun", en: "Read the same source using sentence IDs" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "İki denemede soru, pasajların metni, 32 token bütçesi ve en olası token seçimi ortak. Modeller farklı ağırlıklar ve kendi kaynak biçimleriyle çalışır. İlk kutu yukarıdaki denemeden alınan gerçek çıktıyı tekrar gösterir.",
        en: "Both runs share the question, passage text, 32-token budget and greedy decoding. The models use different weights and their own source formats. The first panel repeats the actual output from the corresponding run above.",
      }),
    }),
    h(
      "div",
      { class: "eb-tools" },
      h("label", { for: context.id, text: T({ tr: "Karşılaştırma kaynağı", en: "Source for the comparison" }) }),
      context,
      start,
    ),
    status,
    result,
    nextLab,
  );
  let revision = 0;

  function clearOutput() {
    result.replaceChildren();
    nextLab.replaceChildren();
    nextLab.hidden = true;
  }

  context.addEventListener("change", () => {
    revision++;
    pointerChoices.set(key, { context: context.value, ran: false });
    setBusy(start, false);
    status.textContent = "";
    clearOutput();
  });

  start.addEventListener("click", () => void compare());
  async function compare(): Promise<void> {
    const run = runs.find(({ kind }) => kind === context.value);
    if (!run || isBusy(start)) return;
    pointerChoices.set(key, { context: context.value, ran: true });
    const request = ++revision;
    const cancelled = () => request !== revision || !element.isConnected;
    setBusy(start, true);
    clearOutput();
    status.textContent = T({ tr: "Cümle kimliği modeli hazırlanıyor…", en: "Loading the sentence-ID model…" });
    try {
      const { model } = await loadPointerModel();
      if (cancelled()) return;
      const passages = run.passages.map(({ id, sentences }) => ({ id, sentences: sentences.map(({ tr }) => tr) }));
      const input = pointerPrompt(model.tok, question, passages, model.w.cfg.context);
      if (!input || input.omitted.length) {
        status.textContent = T({
          tr: "Cümle kimlikleri eklenince pasajların tümü bağlama sığmadı. Aynı metinle karşılaştırmak için daha az pasaj seçin.",
          en: "The complete passages no longer fit once sentence IDs are added. Choose fewer passages to compare the same text.",
        });
        return;
      }
      status.textContent = T({ tr: "Model cevap ve dayanak kimliği üretiyor…", en: "Generating an answer and a source ID…" });
      const reply = await runSliced(replySteps(model.w, input.prompt, POINTER_REPLY_TOKENS), cancelled);
      if (!reply || cancelled()) return;
      const raw = model.tok.decode(reply.ids).trim();
      const parsed = resolvePointerReply(raw, input.sentences, reply.stopped);
      const noReply = T({ tr: "Görünür cevap üretmedi.", en: "The model produced no visible reply." });
      result.replaceChildren(
        h(
          "section",
          { class: "rag-response" },
          h("h4", { text: T({ tr: "Serbest alıntı", en: "Free quotation" }) }),
          h("p", { class: "tf-text", "data-pointer-quote-reply": "", lang: "tr", text: run.reply || noReply }),
          promptView({ tr: "Serbest alıntının girdisi", en: "Free-quotation input" }, run.prompt),
        ),
        h(
          "section",
          { class: "rag-response" },
          h("h4", { text: T({ tr: "Cümle kimliği", en: "Sentence ID" }) }),
          h("p", { class: "tf-text", "data-pointer-reply": "", lang: "tr", text: raw || noReply }),
          h("p", { class: "sub", "data-pointer-outcome": parsed.kind, text: T(outcomes[parsed.kind]) }),
          parsed.sentence
            ? h(
                "div",
                { class: "in-model eb-rows", "data-source-id": parsed.sentence.id },
                h("strong", { text: parsed.sentence.id }),
                h("blockquote", { class: "tf-text", lang: "tr", text: parsed.sentence.text }),
                h("p", {
                  class: "sub",
                  text: T({
                    tr: "Cümle, kaynaktan doğrudan getirildi. Cevabın hangi kısmını desteklediğini kontrol edin.",
                    en: "The sentence was fetched directly from the source. Check which part of the reply it supports.",
                  }),
                }),
              )
            : null,
          promptView({ tr: "Cümle kimliği modelinin girdisi", en: "Sentence-ID model input" }, input.prompt),
        ),
      );
      nextLab.replaceChildren(evidenceFirstLab(question, input, model, raw));
      nextLab.hidden = false;
      status.textContent = T({ tr: "İki çıktı hazır.", en: "Both replies are ready." });
    } catch {
      if (!cancelled()) status.textContent = T({ tr: "Model çalıştırılamadı. Yeniden deneyin.", en: "The model run failed. Try again." });
    } finally {
      if (!cancelled()) setBusy(start, false);
    }
  }
  if (kept?.ran) queueMicrotask(() => void compare());
  return element;
}
