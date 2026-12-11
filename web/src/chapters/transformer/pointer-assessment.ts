import { runSliced } from "../../engines/run.ts";
import { replySteps, type ChatPrompt } from "../../engines/transformer/chat.ts";
import type { Gpt } from "../../engines/transformer/data.ts";
import {
  loadPointerFile,
  loadPointerModel,
  pointerPrompt,
  quotePrompt,
  resolvePointerReply,
  type PointerCase,
  type PointerFile,
  type PointerOutput,
} from "../../engines/transformer/evidence-pointer.ts";
import { h } from "../../shared/core.js";
import { doublePress } from "../../shared/ui.ts";
import { int, T } from "./page.ts";

const secondPress = doublePress();

const methods = ["previous", "chat"] as const;
type Method = (typeof methods)[number];
const names = {
  previous: { tr: "Serbest alıntı (v3)", en: "Free quotation (v3)" },
  chat: { tr: "Cümle kimliği", en: "Sentence ID" },
};
type Prompts = Record<Method, ChatPrompt>;
type Replay = Record<Method, Pick<PointerOutput, "text" | "ids" | "stopped">>;

export interface PointerView {
  open: boolean;
  caseId: string | null;
  inputsOpen: boolean;
  keyOpen: boolean;
  file?: PointerFile;
  loading?: boolean;
  loadError?: boolean;
  running?: boolean;
  replayError?: boolean;
  replay?: Replay;
  revision: number;
}

const checks = [
  ["answerCorrect", "answerable", { tr: "Doğru cevap", en: "Correct answer" }],
  ["evidenceCorrect", "answerable", { tr: "Beklenen dayanak", en: "Expected evidence" }],
  ["fullyGrounded", "answerable", { tr: "İkisi birlikte", en: "Both checks" }],
  ["abstained", "unanswerable", { tr: "Uygun çekimserlik", en: "Appropriate abstention" }],
] as const;

function scoreTable(file: PointerFile): HTMLElement {
  const caption = T({ tr: "Ortak test sorularında iki model", en: "Two models on the same held-out questions" });
  return h(
    "div",
    { class: "yo-table-wrap", role: "region", tabindex: 0, "aria-label": caption },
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
          h("th", { scope: "col", text: T({ tr: "Yöntem", en: "Method" }) }),
          ...checks.map(([, , label]) => h("th", { scope: "col", text: T(label) })),
        ),
      ),
      h(
        "tbody",
        {},
        ...methods.map((method) => {
          const counts = file.assessment.models[method];
          return h(
            "tr",
            {},
            h("th", { scope: "row", text: T(names[method]) }),
            ...checks.map(([key, group]) => h("td", { text: counts[group] ? `${int(counts[key])} / ${int(counts[group])}` : "—" })),
          );
        }),
      ),
    ),
  );
}

function inputDetails(prompts: Prompts, view: PointerView): HTMLElement {
  const details = h(
    "details",
    { class: "tc-reference", id: "tc-pointer-inputs", open: view.inputsOpen },
    h("summary", { text: T({ tr: "Tam girdiler ve token kimlikleri", en: "Full inputs and token IDs" }) }),
    ...methods.map((method) =>
      h(
        "section",
        { class: "tc-prompt eb-row", "data-pointer-input": method },
        h("strong", { text: T(names[method]) }),
        h("pre", { class: "tf-text", lang: "tr", text: prompts[method].text }),
        h("p", {
          class: "tf-text sub",
          text: `${T({ tr: "Token kimlikleri", en: "Token IDs" })} · ${[0, ...prompts[method].ids].join(", ")}`,
        }),
      ),
    ),
  ) as HTMLDetailsElement;
  details.addEventListener("toggle", () => {
    if (details.isConnected) view.inputsOpen = details.open;
  });
  return details;
}

function referenceDetails(item: PointerCase, view: PointerView): HTMLElement {
  const details = h(
    "details",
    { class: "tc-reference", id: "tc-pointer-key", open: view.keyOpen },
    h("summary", { text: T({ tr: "Beklenen cevap ve cümle kimliği", en: "Reference answer and sentence ID" }) }),
    item.reference === null
      ? h("p", { class: "sub", text: T({ tr: "Bu soru için uygun çekimserlik bekleniyor.", en: "This question calls for abstention." }) })
      : h("p", { class: "tf-text", lang: "tr" }, item.reference, " · ", h("code", { text: item.evidenceId ?? "—" })),
  ) as HTMLDetailsElement;
  details.addEventListener("toggle", () => {
    if (details.isConnected) view.keyOpen = details.open;
  });
  return details;
}

function output(
  method: Method,
  item: PointerCase,
  reply: Replay[Method],
  source: ReturnType<typeof pointerPrompt>,
  showScore: boolean,
): HTMLElement {
  const raw = h("p", {
    class: "tf-text",
    lang: reply.text ? "tr" : null,
    "data-pointer-output": "",
    text: reply.text || T({ tr: "Okunabilir metin üretilmedi.", en: "The model produced no readable text." }),
  });
  const evidence = method === "chat" && source ? resolvePointerReply(reply.text, source.sentences, reply.stopped) : null;
  const lessonCheck = item.outputs[method];
  const label = evidence
    ? {
        resolved: {
          tr: "Kimlik girdide var. Tarayıcı kaynak cümlesini açtı.",
          en: "The ID is in the input. The browser opened the source sentence.",
        },
        invalid: {
          tr: "Modelin verdiği cümle kimliği geçersiz.",
          en: "The model gave an invalid sentence ID.",
        },
        missing: { tr: "Model dayanak kimliği vermedi.", en: "The model gave no evidence ID." },
        abstention: { tr: "Model çekimser kaldı.", en: "The model abstained." },
        truncated: {
          tr: "Token sınırında durdu. Cümle kimliği doğrulanamadı.",
          en: "The reply reached its token limit. The sentence ID could not be verified.",
        },
      }[evidence.kind]
    : null;
  return h(
    "section",
    { class: "card eb-card tc-output", "data-pointer-model": method },
    h("h3", { text: T(names[method]) }),
    raw,
    !reply.stopped && method === "previous"
      ? h("p", { class: "sub", text: T({ tr: "Çıktı token sınırına ulaştı.", en: "The reply reached its token limit." }) })
      : null,
    label && evidence
      ? h(
          "p",
          { class: "sub", "data-pointer-status": evidence.kind },
          evidence.id ? h("code", { text: evidence.id }) : null,
          evidence.id ? " · " : "",
          T(label),
        )
      : null,
    evidence?.sentence
      ? h(
          "blockquote",
          { class: "tc-prompt tf-text tc-pointer-quote", lang: "tr", "data-pointer-quote": evidence.sentence.id },
          evidence.sentence.text,
        )
      : null,
    showScore
      ? h(
          "ul",
          { class: "tf-notes sub" },
          ...(item.reference === null
            ? [
                h("li", {
                  text: lessonCheck.abstained
                    ? T({ tr: "Uygun çekimserlik.", en: "Appropriate abstention." })
                    : T({ tr: "Çekimserlik ölçütü karşılanmadı.", en: "The abstention criterion was missed." }),
                }),
              ]
            : [
                h("li", {
                  text: lessonCheck.answerCorrect
                    ? T({ tr: "Cevap ölçütü karşılandı.", en: "The answer criterion was met." })
                    : T({ tr: "Cevap ölçütü karşılanmadı.", en: "The answer criterion was missed." }),
                }),
                h("li", {
                  text: lessonCheck.evidenceCorrect
                    ? T({ tr: "Beklenen dayanak bulundu.", en: "The expected evidence was found." })
                    : T({ tr: "Beklenen dayanak bulunamadı.", en: "The expected evidence was missed." }),
                }),
              ]),
        )
      : null,
  );
}

function matchesExport(cases: PointerCase, replay: Replay): boolean {
  return methods.every((method) => {
    const stored = cases.outputs[method];
    const fresh = replay[method];
    return stored.stopped === fresh.stopped && stored.ids.length === fresh.ids.length && stored.ids.every((id, i) => id === fresh.ids[i]);
  });
}

function inspector(previous: Gpt, file: PointerFile, item: PointerCase, view: PointerView, render: () => void): HTMLElement {
  const source = pointerPrompt(previous.tok, item.question, item.passages, previous.w.cfg.context);
  const old = quotePrompt(previous.tok, item.question, item.passages);
  const prompts: Prompts | null = source ? { previous: old, chat: source.prompt } : null;
  const fits = source !== null && !source.omitted.length && 1 + old.ids.length + file.answer_limit <= previous.w.cfg.context;
  const replay = view.replay;
  const scored = !replay || matchesExport(item, replay);
  const run = h("button", {
    id: "tc-pointer-run",
    class: "btn small",
    type: "button",
    disabled: !fits,
    text: view.running
      ? T({ tr: "Durdur", en: "Stop" })
      : T({ tr: "Bu soruyu iki modelde yeniden çalıştır", en: "Replay this question with both models" }),
  });

  run.addEventListener("click", async () => {
    if (secondPress()) return; // a double click is one press
    if (view.running) {
      view.revision++;
      view.running = false;
      render();
      return;
    }
    if (!fits || !prompts) return;
    const current = ++view.revision;
    const cancelled = () => current !== view.revision;
    view.running = true;
    view.replayError = false;
    view.replay = undefined;
    render();
    try {
      const { model } = await loadPointerModel();
      if (cancelled()) return;
      const free = await runSliced(replySteps(previous.w, prompts.previous, file.answer_limit), cancelled);
      if (!free || cancelled()) return;
      const marked = await runSliced(replySteps(model.w, prompts.chat, file.answer_limit), cancelled);
      if (!marked || cancelled()) return;
      view.replay = {
        previous: { ...free, text: previous.tok.decode(free.ids) },
        chat: { ...marked, text: model.tok.decode(marked.ids) },
      };
    } catch {
      if (!cancelled()) view.replayError = true;
    } finally {
      if (!cancelled()) {
        view.running = false;
        render();
      }
    }
  });

  return h(
    "div",
    { class: "eb-rows", id: "tc-pointer-inspector" },
    item.passages.length
      ? h(
          "div",
          { class: "tc-prompt eb-row" },
          h("strong", { text: T({ tr: "Kaynak cümleleri", en: "Source sentences" }) }),
          h(
            "ul",
            { class: "tf-notes" },
            ...item.passages.flatMap((passage) =>
              passage.sentences.map((sentence, i) => {
                const id = `${passage.id}.${i + 1}`;
                return h("li", { class: "tf-text", lang: "tr", "data-pointer-source": id }, h("code", { text: id }), " · ", sentence);
              }),
            ),
          ),
        )
      : h("p", { class: "sub", text: T({ tr: "Bu soruda pasaj verilmedi.", en: "This question was given no passages." }) }),
    prompts ? inputDetails(prompts, view) : null,
    h("div", { class: "eb-tools" }, run),
    h("p", {
      id: "tc-pointer-run-status",
      class: "sub",
      role: "status",
      text: !fits
        ? T({ tr: "Bu karşılaştırmanın girdisi bağlam sınırına sığmıyor.", en: "The inputs for this comparison exceed the context limit." })
        : view.running
          ? T({ tr: "İki model tarayıcıda çalışıyor…", en: "Both models are running in the browser…" })
          : view.replayError
            ? T({ tr: "Yeniden çalıştırma tamamlanamadı.", en: "The replay could not finish." })
            : replay
              ? scored
                ? T({
                    tr: "Tarayıcı çıktıları kayıtlı token dizileriyle eşleşti.",
                    en: "The browser outputs matched the stored token sequences.",
                  })
                : T({
                    tr: "Tarayıcıda yeni çıktılar üretildi. Tablodaki puanlar kayıtlı çalıştırmalardan.",
                    en: "The browser produced fresh outputs. The table reports the stored runs.",
                  })
              : T({ tr: "Kayıtlı test çıktıları", en: "Stored test outputs" }),
    }),
    h(
      "div",
      { class: "tc-assessment-outputs" },
      ...methods.map((method) => output(method, item, replay?.[method] ?? item.outputs[method], source, scored)),
    ),
    referenceDetails(item, view),
  );
}

export function pointerAssessmentCard(previous: Gpt, view: PointerView, render: () => void): HTMLElement {
  async function load(): Promise<void> {
    if (view.loading || view.file) return;
    view.loading = true;
    view.loadError = false;
    render();
    try {
      view.file = await loadPointerFile();
    } catch {
      view.loadError = true;
    } finally {
      view.loading = false;
      render();
    }
  }

  const file = view.file;
  const selected = file?.assessment.cases.find((item) => item.id === view.caseId) ?? file?.assessment.cases[0];
  const picker = h(
    "select",
    { id: "tc-pointer-case", class: "eb-input" },
    ...(file?.assessment.cases.map((item) => h("option", { value: item.id, selected: item === selected, text: item.question })) ?? []),
  ) as HTMLSelectElement;
  picker.addEventListener("change", () => {
    view.caseId = picker.value;
    view.inputsOpen = false;
    view.keyOpen = false;
    view.revision++;
    view.running = false;
    view.replayError = false;
    view.replay = undefined;
    render();
  });
  const retry = h("button", {
    id: "tc-pointer-retry",
    type: "button",
    class: "btn small",
    text: T({ tr: "Yeniden yükle", en: "Retry loading" }),
  });
  retry.addEventListener("click", () => void load());
  const details = h(
    "details",
    { class: "card tc-evidence", id: "tc-pointer", open: view.open },
    h("summary", { id: "tc-pointer-summary", text: T({ tr: "Cümle kimliğiyle dayanak seçme", en: "Selecting evidence by sentence ID" }) }),
    h(
      "div",
      { class: "tc-evidence-body" },
      h("p", {
        class: "sub",
        text: T({
          tr: "İki model aynı soruları ve pasajları okudu. Ağırlıkları ve girdi biçimleri farklı. Bir model alıntıyı yazar, diğeri kaynak cümlesinin kimliğini seçer. Geçerli bir kimlik kaynağı açar. Seçilen cümlenin cevabı destekleyip desteklemediğini ayrıca kontrol edin.",
          en: "Both models read the same questions and passages. Their trained weights and input formats differ. One writes a quotation, the other selects a source sentence ID. A valid ID opens its source. Check separately whether that sentence supports the answer.",
        }),
      }),
      file && selected
        ? h(
            "div",
            { class: "eb-rows" },
            scoreTable(file),
            h("p", {
              class: "sub",
              text: T({
                tr: `İki modelin üretim sınırı ${int(file.answer_limit)} token. Beklenen dayanak için serbest alıntıda cümlenin metni, cümle seçiminde kimliği puanlandı.`,
                en: `Both models had a reply limit of ${int(file.answer_limit)} tokens. The evidence check scores the sentence text for free quotation and the sentence ID for sentence selection.`,
              }),
            }),
            h(
              "label",
              { class: "tc-field", for: "tc-pointer-case" },
              T({ tr: "Cümle seçimi sorusu", en: "Sentence selection question" }),
              picker,
            ),
            inspector(previous, file, selected, view, render),
          )
        : h(
            "div",
            { class: "eb-rows" },
            h("p", {
              class: "sub",
              role: "status",
              text: view.loadError
                ? T({ tr: "Cümle seçimi dosyası okunamadı.", en: "The sentence selection file could not be read." })
                : T({ tr: "Cümle seçimi karşılaştırması hazırlanıyor…", en: "Preparing the sentence selection comparison…" }),
            }),
            view.loadError ? retry : null,
          ),
    ),
  ) as HTMLDetailsElement;
  details.addEventListener("toggle", () => {
    if (!details.isConnected) return;
    view.open = details.open;
    if (view.open && !view.loadError) void load();
  });
  return details;
}
