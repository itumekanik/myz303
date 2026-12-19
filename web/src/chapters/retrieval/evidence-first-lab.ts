import { h } from "../../shared/core.js";
import { isBusy, setBusy } from "../../shared/ui.ts";
import { nf, T } from "../../shared/plots.ts";
import { sourceAnswerCheckView } from "../../shared/source-answer-check.ts";
import { runSliced } from "../../engines/run.ts";
import { checkSourceAnswer } from "../../engines/transformer/answer-check.ts";
import {
  evidenceFirstSteps,
  loadEvidenceFirstFile,
  selectEvidence,
  type EvidenceFirstFile,
  type EvidenceSelection,
} from "../../engines/transformer/evidence-first.ts";
import type { PointerPrompt, PointerResolution } from "../../engines/transformer/evidence-pointer.ts";
import type { Gpt } from "../../engines/transformer/data.ts";

const reasons = {
  selected: {
    tr: "Seçici bir cümle önerdi. Cevap verilmeden önce cümleyi soruyla karşılaştırın.",
    en: "The selector proposed a sentence. Compare it with the question before asking for a reply.",
  },
  empty: { tr: "Puanlanacak kaynak cümlesi yok.", en: "There are no source sentences to score." },
  threshold: { tr: "Hiçbir cümle seçim eşiğine ulaşmadı.", en: "No sentence reached the selection threshold." },
  margin: { tr: "İlk iki cümlenin puanı birbirine çok yakın.", en: "The two highest sentence scores are too close." },
};

function inspectAnswer(question: string, resolution: PointerResolution): HTMLElement {
  return h(
    "div",
    { class: "eb-rows", id: "rr-answer-check" },
    h("p", {
      class: "sub",
      text: T({
        tr: "Taslakta yazan sayı ve birim dayanakta birlikte geçiyor mu? Kontrolü açmadan önce kendi kararınızı verin.",
        en: "Do the draft number and unit appear together in the cited sentence? Make your own decision before opening the check.",
      }),
    }),
    h(
      "details",
      { class: "source-answer-details" },
      h("summary", { text: T({ tr: "Cevabı kaynakla kontrol et", en: "Check the answer against its source" }) }),
      sourceAnswerCheckView(checkSourceAnswer(question, resolution)),
      h("p", {
        class: "sub",
        text: T({
          tr: "Bu adım, kimliği ve miktarı kontrol eder. Aynı sayı başka bir nesneye aitse kural yine de geçebilir.",
          en: "This step checks the ID and amount. It can still pass when the same number describes a different object.",
        }),
      }),
      h(
        "div",
        { class: "eb-tools" },
        h("a", {
          href: "#deneme/rr-source-contrast",
          "data-go": "play:rr-source-contrast",
          text: T({ tr: "Kaynakta bir kelimeyi değiştir", en: "Change one word in the source" }),
        }),
        h("a", {
          href: "#deneme/tc-answer-check",
          "data-go": "play:tc-answer-check",
          text: T({ tr: "Kanıt kayıtlarında hatalı örnekleri karşılaştır", en: "Compare failure cases in Evidence Benchmarks" }),
        }),
      ),
    ),
  );
}

/** Whether the reader scored the sentences and answered, per question and input (kept across a language switch). */
const firstChoices = new Map<string, { ranked: boolean; answered: boolean }>();

export function evidenceFirstLab(question: string, input: PointerPrompt, model: Gpt, fullReply: string): HTMLElement {
  const key = `${question}|${input.prompt.ids.join(",")}`;
  const kept = firstChoices.get(key) ?? { ranked: false, answered: false };
  firstChoices.set(key, kept);
  const rank = h("button", {
    class: "btn small",
    type: "button",
    text: T({ tr: "Kaynak cümlelerini puanla", en: "Score the source sentences" }),
  }) as HTMLButtonElement;
  const answer = h("button", {
    class: "btn small",
    type: "button",
    "aria-disabled": "true",
    text: T({ tr: "Seçilen cümleyle cevapla", en: "Answer with the selected sentence" }),
  }) as HTMLButtonElement;
  const scores = h("ol", {
    class: "tf-notes",
    id: "rr-evidence-first-scores",
    "aria-label": T({ tr: "Cümlelerin seçici puanları", en: "Sentence ranking scores" }),
  });
  const result = h("div", { class: "rag-responses", id: "rr-evidence-first-results" });
  const verification = h("div", { class: "rag-answer-check" });
  const status = h("p", { class: "sub", role: "status" });
  const rule = h("p", { class: "sub", hidden: true });
  const element = h(
    "section",
    { class: "eb-rows rag-evidence-first", id: "rr-evidence-first" },
    h("h4", { text: T({ tr: "Önce dayanağı seç, sonra cevapla", en: "Select evidence before answering" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Küçük bir seçici, yukarıda modele gönderilen cümleleri puanlar. Bir cümle seçilirse aynı GPT yalnız o cümleyi okuyarak cevap verir. Puanları ve seçilen metni cevap üretilmeden inceleyin.",
        en: "A small ranker scores the sentences supplied to the model above. If it selects a sentence, the same GPT reads just that sentence to answer. Inspect the scores and the selected text before generating the reply.",
      }),
    }),
    h("div", { class: "eb-tools" }, rank, answer),
    status,
    rule,
    scores,
    result,
    verification,
  );
  let file: EvidenceFirstFile | null = null;
  let selection: EvidenceSelection | null = null;
  const detached = () => !element.isConnected;

  rank.addEventListener("click", () => void score());
  async function score(): Promise<void> {
    if (isBusy(rank)) return;
    kept.ranked = true;
    setBusy(rank, true); // the scores do not change: one press is enough
    status.textContent = T({ tr: "Cümle seçici yükleniyor…", en: "Loading the sentence ranker…" });
    try {
      file = await loadEvidenceFirstFile();
      if (detached()) return;
      selection = selectEvidence(file.ranker, question, input.sentences);
      const selected = selection.selected?.id;
      scores.replaceChildren(
        ...selection.candidates.map(({ sentence, score }) =>
          h(
            "li",
            { "data-evidence-first-selected": sentence.id === selected ? "true" : null },
            h("strong", { text: `${sentence.id} · ${nf(score, 3)}` }),
            sentence.id === selected ? " · " + T({ tr: "Seçilen cümle", en: "Selected sentence" }) : "",
            h("p", { class: "tf-text", lang: "tr", text: sentence.text }),
          ),
        ),
      );
      status.textContent = T(reasons[selection.kind]);
      rule.textContent = T({
        tr: `Doğrulamada seçilen puan eşiği ${nf(file.ranker.threshold, 2)} (en iyi aday tek başına yeterince güçlü olmalı), öndeki iki aday arasındaki en küçük fark ${nf(file.ranker.margin, 2)} (birinci ikinciden belirgin biçimde ayrılmalı; aksi hâlde sistem çekimser kalır).`,
        en: `Validation chose a score threshold of ${nf(file.ranker.threshold, 2)} (top candidate must be strong enough) and a minimum gap of ${nf(file.ranker.margin, 2)} between the top two (otherwise the selector abstains rather than guessing).`,
      });
      rule.hidden = false;
      setBusy(answer, !selection.selected);
    } catch {
      if (detached()) return;
      setBusy(rank, false);
      status.textContent = T({ tr: "Cümle seçici yüklenemedi. Yeniden deneyin.", en: "The sentence ranker could not load. Try again." });
    }
  }

  answer.addEventListener("click", () => void reply());
  async function reply(): Promise<void> {
    if (!file || !selection?.selected || isBusy(answer)) return;
    kept.answered = true;
    setBusy(answer, true);
    result.replaceChildren();
    verification.replaceChildren();
    status.textContent = T({ tr: "GPT seçilen cümleyi okuyor…", en: "GPT is reading the selected sentence…" });
    try {
      const run = await runSliced(evidenceFirstSteps(model, file.ranker, question, input.sentences), detached);
      if (!run || detached()) return;
      if (run.kind !== "completed") {
        status.textContent = T(
          run.kind === "context-limit"
            ? {
                tr: "Seçilen cümle ve cevap bütçesi bağlam penceresine sığmadı.",
                en: "The selected sentence and reply budget did not fit the context window.",
              }
            : reasons[run.selection.kind],
        );
        return;
      }
      const empty = T({ tr: "Görünür cevap üretmedi.", en: "The model produced no visible reply." });
      result.replaceChildren(
        h(
          "section",
          { class: "rag-response" },
          h("h4", { text: T({ tr: "Tüm cümlelerle GPT", en: "GPT with all sentences" }) }),
          h("p", { class: "tf-text", lang: "tr", text: fullReply || empty }),
        ),
        h(
          "section",
          { class: "rag-response" },
          h("h4", { text: T({ tr: "Tek cümleyle GPT taslağı", en: "GPT draft with one sentence" }) }),
          h("p", { class: "tf-text", lang: "tr", "data-evidence-first-answer": "", text: run.text || empty }),
          h("p", {
            class: "sub",
            "data-evidence-first-reference": run.resolution.kind,
            text: run.resolution.sentence
              ? T({
                  tr: `Cevap ${run.resolution.sentence.id} kimliğine işaret ediyor. Cümle ile cevabı karşılaştırın.`,
                  en: `The reply points to ${run.resolution.sentence.id}. Compare the sentence and the reply.`,
                })
              : T({ tr: "Cevapta çözülebilen bir kaynak kimliği yok.", en: "The reply has no resolvable source ID." }),
          }),
          h(
            "details",
            {},
            h("summary", { text: T({ tr: "Tek cümleli model girdisi", en: "Exact input with one sentence" }) }),
            h("pre", { class: "rag-prompt", lang: "tr", text: run.prompt.text }),
          ),
        ),
      );
      verification.replaceChildren(inspectAnswer(question, run.resolution));
      status.textContent = T({ tr: "Cevaplar karşılaştırmaya hazır.", en: "The replies are ready to compare." });
    } catch {
      if (!detached())
        status.textContent = T({ tr: "Cevap üretilemedi. Yeniden deneyin.", en: "The reply could not be generated. Try again." });
    } finally {
      if (!detached()) setBusy(answer, false);
    }
  }
  if (kept.ranked)
    queueMicrotask(async () => {
      await score();
      if (kept.answered) await reply();
    });
  return element;
}
