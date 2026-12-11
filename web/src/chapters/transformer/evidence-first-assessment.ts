import { runSliced } from "../../engines/run.ts";
import { replySteps, type ChatPrompt, type Reply } from "../../engines/transformer/chat.ts";
import type { Gpt } from "../../engines/transformer/data.ts";
import {
  evidenceFirstSteps,
  loadEvidenceFirstFile,
  selectedSentencePrompt,
  type EvidenceFirstCase,
  type EvidenceFirstCondition,
  type EvidenceFirstFile,
  type EvidenceFirstRun,
} from "../../engines/transformer/evidence-first.ts";
import {
  loadPointerModel,
  pointerPrompt,
  POINTER_REPLY_TOKENS,
  resolvePointerReply,
  type EvidenceSentence,
} from "../../engines/transformer/evidence-pointer.ts";
import { h } from "../../shared/core.js";
import { int, nf, T } from "./page.ts";

const conditions = ["all", "selected"] as const;
const names = {
  all: { tr: "Tüm kaynaklarla GPT", en: "GPT with all sources" },
  selected: { tr: "Önce dayanak, sonra GPT", en: "Evidence first, then GPT" },
};
const metrics = [
  ["answerCorrect", "answerable", { tr: "Doğru cevap", en: "Correct answer" }],
  ["evidenceCorrect", "answerable", { tr: "Beklenen dayanak", en: "Expected evidence" }],
  ["fullyGrounded", "answerable", { tr: "İkisi birlikte", en: "Both checks" }],
  ["abstained", "unanswerable", { tr: "Uygun çekimserlik", en: "Appropriate abstention" }],
] as const;
const reasons = {
  selected: { tr: "Seçici bir cümle gönderdi.", en: "The selector passed one sentence." },
  empty: { tr: "Verilen bir kaynak cümlesi yok.", en: "No source sentence was supplied." },
  threshold: { tr: "En yüksek puan seçim eşiğinin altında kaldı.", en: "The highest score was below the selection threshold." },
  margin: { tr: "En yüksek iki puan birbirine çok yakındı.", en: "The two highest scores were too close." },
};
const referenceStatus = {
  resolved: { tr: "GPT’nin kimliği verilen cümlelerden birini açıyor.", en: "GPT’s ID opens one of the supplied sentences." },
  invalid: {
    tr: "GPT’nin ürettiği dayanak kimliği bu girdiyle doğrulanamadı.",
    en: "GPT’s evidence ID could not be verified against this input.",
  },
  missing: { tr: "GPT bir dayanak kimliği vermedi.", en: "GPT provided no evidence ID." },
  abstention: { tr: "GPT çekimser kaldı.", en: "GPT abstained." },
  truncated: {
    tr: "Token sınırında durdu. Dayanak doğrulanamadı.",
    en: "The reply reached the token limit. Its evidence could not be verified.",
  },
};

interface Replay {
  all: Reply;
  selected: EvidenceFirstRun;
}

export interface EvidenceFirstView {
  open: boolean;
  caseId: string | null;
  inputsOpen: boolean;
  keyOpen: boolean;
  revision: number;
  file?: EvidenceFirstFile;
  loading?: boolean;
  loadError?: boolean;
  running?: boolean;
  replayError?: boolean;
  replay?: Replay;
}

function scores(file: EvidenceFirstFile): HTMLElement {
  const label = T({ tr: "Aynı GPT ile ayrı tutulan sorular", en: "Held-out questions with the same GPT" });
  return h(
    "div",
    { class: "yo-table-wrap", role: "region", tabindex: 0, "aria-label": label },
    h(
      "table",
      { class: "yo-table" },
      h("caption", { text: label }),
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          h("th", { scope: "col", text: T({ tr: "Koşul", en: "Condition" }) }),
          ...metrics.map(([, , title]) => h("th", { scope: "col", text: T(title) })),
        ),
      ),
      h(
        "tbody",
        {},
        ...conditions.map((condition) => {
          const counts = file.assessment.models[condition];
          return h(
            "tr",
            {},
            h("th", { scope: "row", text: T(names[condition]) }),
            ...metrics.map(([metric, group]) => h("td", { text: counts[group] ? int(counts[metric]) + " / " + int(counts[group]) : "—" })),
          );
        }),
      ),
    ),
  );
}

function inputPanel(condition: EvidenceFirstCondition, prompt: ChatPrompt | null): HTMLElement {
  return h(
    "section",
    { class: "tc-prompt eb-row", "data-evidence-first-input": condition },
    h("strong", { text: T(names[condition]) }),
    prompt
      ? h("pre", { class: "tf-text", lang: "tr", text: prompt.text })
      : h("p", { class: "sub", text: T({ tr: "GPT’ye girdi verilmedi.", en: "GPT received no input." }) }),
  );
}

function resolve(
  condition: EvidenceFirstCondition,
  output: { text: string; stopped: boolean },
  supplied: readonly EvidenceSentence[],
  item: EvidenceFirstCase,
  evaluated: boolean,
  promptSent: boolean,
): HTMLElement {
  const cited = promptSent ? resolvePointerReply(output.text, supplied, output.stopped) : null;
  const grades = item.outputs[condition];
  return h(
    "section",
    { class: "card eb-card tc-output", "data-evidence-first-output": condition },
    h("h3", { text: T(names[condition]) }),
    h("p", {
      class: "tf-text",
      lang: output.text ? "tr" : null,
      "data-evidence-first-reply": "",
      text:
        output.text ||
        T(
          promptSent
            ? { tr: "GPT okunabilir metin üretmedi.", en: "GPT produced no readable text." }
            : { tr: "Akış dayanak seçimi adımında durdu.", en: "The process stopped at evidence selection." },
        ),
    }),
    cited ? h("p", { class: "sub", "data-evidence-first-resolution": cited.kind, text: T(referenceStatus[cited.kind]) }) : null,
    cited?.sentence
      ? h("blockquote", {
          class: "tc-prompt tf-text tc-pointer-quote",
          lang: "tr",
          "data-evidence-first-citation": cited.id,
          text: cited.id + " · " + cited.sentence.text,
        })
      : null,
    evaluated
      ? h(
          "p",
          { class: "sub" },
          T(
            item.reference === null
              ? grades.abstained
                ? { tr: "Uygun çekimserlik.", en: "Appropriate abstention." }
                : { tr: "Bu girdide çekimserlik bekleniyordu.", en: "This input called for abstention." }
              : {
                  tr:
                    (grades.answerCorrect ? "Cevap doğru." : "Cevap ölçütü karşılanmadı.") +
                    (grades.evidenceCorrect ? " Beklenen dayanak bulundu." : " Beklenen dayanak bulunamadı."),
                  en:
                    (grades.answerCorrect ? "Correct answer." : "The answer criterion was missed.") +
                    (grades.evidenceCorrect ? " The expected evidence was found." : " The expected evidence was missed."),
                },
          ),
        )
      : null,
  );
}

function sameReply(saved: EvidenceFirstCase["outputs"][EvidenceFirstCondition], reply: Reply | null): boolean {
  return reply
    ? saved.stopped === reply.stopped && saved.ids.length === reply.ids.length && saved.ids.every((id, i) => id === reply.ids[i])
    : saved.promptIds === null;
}

function sameInput(ids: number[] | null, prompt: ChatPrompt | null): boolean {
  return prompt
    ? !!ids && ids.length === prompt.ids.length + 1 && ids[0] === 0 && prompt.ids.every((token, i) => ids[i + 1] === token)
    : ids === null;
}

function inspect(base: Gpt, file: EvidenceFirstFile, item: EvidenceFirstCase, view: EvidenceFirstView, render: () => void): HTMLElement {
  const built = pointerPrompt(base.tok, item.question, item.passages, base.w.cfg.context);
  const sources = built?.sentences ?? [];
  const byId = new Map(sources.map((sentence) => [sentence.id, sentence]));
  const replay = view.replay;
  const decision = replay?.selected.selection;
  const chosenId = decision ? (decision.selected?.id ?? null) : item.decision.selectedId;
  const chosen = chosenId ? byId.get(chosenId) : undefined;
  const reason = decision?.kind ?? item.decision.reason;
  const ranks = decision ? decision.candidates.map(({ sentence, score }) => ({ id: sentence.id, score })) : item.decision.scores;
  const archivedPrompt = chosen ? selectedSentencePrompt(base.tok, item.question, chosen, base.w.cfg.context) : null;
  const selectedPrompt = replay ? replay.selected.prompt : archivedPrompt;
  const all = replay ? { ...replay.all, text: base.tok.decode(replay.all.ids) } : item.outputs.all;
  const selected = replay
    ? { text: replay.selected.reply ? base.tok.decode(replay.selected.reply.ids) : "", stopped: replay.selected.reply?.stopped ?? false }
    : item.outputs.selected;
  const matches =
    !replay ||
    (chosenId === item.decision.selectedId &&
      reason === item.decision.reason &&
      sameInput(item.outputs.all.promptIds, built?.prompt ?? null) &&
      sameInput(item.outputs.selected.promptIds, selectedPrompt) &&
      sameReply(item.outputs.all, replay.all) &&
      sameReply(item.outputs.selected, replay.selected.reply));
  const run = h("button", {
    id: "tc-evidence-first-run",
    type: "button",
    class: "btn small",
    disabled: !built || !!built.omitted.length,
    text: T(view.running ? { tr: "Durdur", en: "Stop" } : { tr: "Bu soruyu iki koşulda çalıştır", en: "Run this question both ways" }),
  });
  run.addEventListener("click", async () => {
    if (view.running) {
      view.revision++;
      view.running = false;
      render();
      return;
    }
    if (!built || built.omitted.length) return;
    const revision = ++view.revision;
    const cancelled = () => view.revision !== revision;
    view.running = true;
    view.replayError = false;
    view.replay = undefined;
    render();
    try {
      const { model } = await loadPointerModel();
      if (cancelled()) return;
      const all = await runSliced(replySteps(model.w, built.prompt, POINTER_REPLY_TOKENS), cancelled);
      if (all === null || cancelled()) return;
      const selected = await runSliced(evidenceFirstSteps(model, file.ranker, item.question, built.sentences), cancelled);
      if (selected === null || cancelled()) return;
      view.replay = { all, selected };
    } catch {
      if (!cancelled()) view.replayError = true;
    } finally {
      if (!cancelled()) {
        view.running = false;
        render();
      }
    }
  });
  const inputs = h(
    "details",
    { class: "tc-reference", id: "tc-evidence-first-inputs", open: view.inputsOpen },
    h("summary", { text: T({ tr: "GPT’ye verilen tam girdiler", en: "Full inputs to GPT" }) }),
    inputPanel("all", built?.prompt ?? null),
    inputPanel("selected", selectedPrompt),
  ) as HTMLDetailsElement;
  inputs.addEventListener("toggle", () => {
    if (inputs.isConnected) view.inputsOpen = inputs.open;
  });
  const key = h(
    "details",
    { class: "tc-reference", id: "tc-evidence-first-key", open: view.keyOpen },
    h("summary", { text: T({ tr: "Beklenen cevap ve dayanak", en: "Reference answer and evidence" }) }),
    item.reference
      ? h("p", { class: "tf-text", lang: "tr" }, item.reference, item.evidenceId ? " · " + item.evidenceId : "")
      : h("p", { class: "sub", text: T({ tr: "Uygun davranış çekimser kalmak.", en: "This question calls for abstention." }) }),
  ) as HTMLDetailsElement;
  key.addEventListener("toggle", () => {
    if (key.isConnected) view.keyOpen = key.open;
  });
  return h(
    "div",
    { class: "eb-rows", id: "tc-evidence-first-inspector" },
    h(
      "section",
      { class: "tc-prompt eb-row" },
      h("strong", { text: T({ tr: "Seçicinin gördüğü kaynak cümleleri", en: "Sentences available to the selector" }) }),
      h("p", {
        class: "sub",
        text: T({
          tr:
            "Ham puan · seçim eşiği " +
            nf(file.ranker.threshold, 3) +
            " · en iyi iki puan arasındaki asgari fark " +
            nf(file.ranker.margin, 3),
          en:
            "Raw score · selection threshold " +
            nf(file.ranker.threshold, 3) +
            " · minimum gap between the two highest scores " +
            nf(file.ranker.margin, 3),
        }),
      }),
      ranks.length
        ? h(
            "ol",
            { class: "tf-notes", "aria-label": T({ tr: "Sıralama puanları", en: "Ranking scores" }) },
            ...ranks.map(({ id, score }) =>
              h(
                "li",
                { class: "tf-text", lang: "tr", "data-evidence-first-source": id },
                h("code", { text: id }),
                " · " + (byId.get(id)?.text ?? "") + " ",
                h("span", {
                  class: "sub",
                  "data-evidence-first-score": "",
                  text: T({ tr: "Puan " + nf(score, 3), en: "Score " + nf(score, 3) }),
                }),
              ),
            ),
          )
        : null,
      h("p", { class: "sub", "data-evidence-first-decision": reason }, T(reasons[reason])),
      chosen
        ? h(
            "p",
            { class: "tf-text", "data-evidence-first-chosen": chosen.id, lang: "tr" },
            h("code", { text: chosen.id }),
            " · ",
            chosen.text,
          )
        : null,
    ),
    inputs,
    h("div", { class: "eb-tools" }, run),
    h("p", {
      id: "tc-evidence-first-status",
      class: "sub",
      role: "status",
      text: T(
        !built || built.omitted.length
          ? { tr: "Girdi bağlam sınırına sığmıyor.", en: "The input exceeds the context limit." }
          : view.running
            ? { tr: "GPT iki koşulda çalışıyor…", en: "GPT is running both ways…" }
            : view.replayError
              ? { tr: "Çalıştırma tamamlanamadı.", en: "The run could not finish." }
              : replay
                ? matches
                  ? {
                      tr: "Seçim ve token dizileri kayıtlı koşuyla eşleşti.",
                      en: "The selection and token sequences matched the stored run.",
                    }
                  : {
                      tr: "Tarayıcı yeni çıktılar üretti. Tablo kayıtlı koşuları gösteriyor.",
                      en: "The browser produced fresh outputs. The table reports the stored runs.",
                    }
                : { tr: "Kayıtlı test çıktıları", en: "Stored test outputs" },
      ),
    }),
    h(
      "div",
      { class: "tc-assessment-outputs" },
      resolve("all", all, sources, item, matches, true),
      resolve("selected", selected, chosen ? [chosen] : [], item, matches, selectedPrompt !== null),
    ),
    key,
  );
}

export function evidenceFirstAssessmentCard(base: Gpt, view: EvidenceFirstView, render: () => void): HTMLElement {
  async function load() {
    if (view.loading || view.file) return;
    view.loading = true;
    view.loadError = false;
    render();
    try {
      view.file = await loadEvidenceFirstFile();
    } catch {
      view.loadError = true;
    } finally {
      view.loading = false;
      render();
    }
  }
  const file = view.file;
  const cases = file?.assessment.cases ?? [];
  const chosen = cases.find((item) => item.id === view.caseId) ?? cases[0];
  const paired = chosen?.pair
    ? cases.find((item) => item.id !== chosen.id && item.pair === chosen.pair && item.question === chosen.question)
    : undefined;
  const selector = file?.assessment.selector;
  const picker = h(
    "select",
    { id: "tc-evidence-first-case", class: "eb-input" },
    ...cases.map((item) => h("option", { value: item.id, selected: item === chosen, text: item.question })),
  ) as HTMLSelectElement;
  function choose(id: string) {
    view.caseId = id;
    view.inputsOpen = false;
    view.keyOpen = false;
    view.revision++;
    view.running = false;
    view.replayError = false;
    view.replay = undefined;
    render();
  }
  picker.addEventListener("change", () => choose(picker.value));
  const swap = paired
    ? h("button", {
        id: "tc-evidence-first-pair",
        type: "button",
        class: "btn small",
        text: T({ tr: "Aynı soruda kaynak sırasını değiştir", en: "Swap the source order for this question" }),
      })
    : null;
  swap?.addEventListener("click", () => choose(paired!.id));
  const retry = h("button", {
    id: "tc-evidence-first-retry",
    type: "button",
    class: "btn small",
    text: T({ tr: "Yeniden yükle", en: "Retry loading" }),
  });
  retry.addEventListener("click", () => void load());
  const details = h(
    "details",
    { id: "tc-evidence-first", class: "card tc-evidence", open: view.open },
    h("summary", {
      id: "tc-evidence-first-summary",
      text: T({ tr: "Önce dayanağı seç, sonra cevapla", en: "Select evidence before answering" }),
    }),
    h(
      "div",
      { class: "tc-evidence-body" },
      h("p", {
        class: "sub",
        text: T({
          tr: "İki koşulda da aynı GPT ve 32 tokenlık cevap bütçesi kullanılır. İlk koşulda GPT tüm cümleleri okur. İkinci koşulda eğitimli bir seçici kaynak cümlelerini puanlar. GPT yalnızca seçilen cümleyi okur. Seçim eşiği ve puan farkı doğrulama sorularıyla belirlendi. Yüksek puan alan cümle de yanlış dayanak olabilir.",
          en: "Both runs use the same GPT and a 32-token reply budget. In the first run GPT reads all sentences. In the second, a trained selector ranks the source sentences. GPT reads only the selected sentence. The selection threshold and score margin were set on validation questions. A highly ranked sentence can still be the wrong evidence.",
        }),
      }),
      file && chosen
        ? h(
            "div",
            { class: "eb-rows" },
            scores(file),
            selector
              ? h("p", {
                  class: "sub",
                  text: T({
                    tr:
                      "Seçici, cevaplanabilir " +
                      int(selector.answerable) +
                      " sorunun " +
                      int(selector.evidenceCorrect) +
                      " tanesinde beklenen cümleyi seçti. Cevaplanamaz " +
                      int(selector.unanswerable) +
                      " sorunun " +
                      int(selector.abstained) +
                      " tanesinde GPT’ye girdi göndermedi.",
                    en:
                      "The selector picked the reference sentence for " +
                      int(selector.evidenceCorrect) +
                      " of " +
                      int(selector.answerable) +
                      " answerable questions. It skipped GPT for " +
                      int(selector.abstained) +
                      " of " +
                      int(selector.unanswerable) +
                      " unanswerable questions.",
                  }),
                })
              : null,
            h(
              "label",
              { class: "tc-field", for: picker.id },
              T({ tr: "Dayanak sıralama sorusu", en: "Evidence ranking question" }),
              picker,
            ),
            swap ? h("div", { class: "eb-tools" }, swap) : null,
            inspect(base, file, chosen, view, render),
          )
        : h(
            "div",
            { class: "eb-rows" },
            h("p", {
              class: "sub",
              role: "status",
              text: T(
                view.loadError
                  ? { tr: "Dayanak sıralama dosyası okunamadı.", en: "The evidence ranking file could not be read." }
                  : { tr: "Dayanak sıralama karşılaştırması hazırlanıyor…", en: "Preparing the evidence ranking comparison…" },
              ),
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
