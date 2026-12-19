import { runSliced } from "../../engines/run.ts";
import { loadEvidenceFirstFile } from "../../engines/transformer/evidence-first.ts";
import { loadPointerModel } from "../../engines/transformer/evidence-pointer.ts";
import { h } from "../../shared/core.js";
import { T } from "../../shared/plots.ts";
import { isBusy, setBusy } from "../../shared/ui.ts";
import { CASES, PASSAGES } from "./cases.ts";
import { finishReply, type FinishRun } from "./compare-retrievers.ts";

const sample = PASSAGES[0];
const orders = [sample, { ...sample, sentences: [...sample.sentences].reverse() }];
const question = CASES[0].question;
const evidence = sample.sentences[0];
const state = {
  open: false,
  guesses: ["", ""],
  runs: [] as FinishRun[],
  first: 0,
  drafts: 0,
};

/** Unlike the source-order experiment, sentence IDs here are reassigned by position. */
export function positionLab(): HTMLElement {
  const run = h("button", {
    type: "button",
    class: "btn small",
    text: T({ tr: "GPT’nin iki cümle seçimini karşılaştır", en: "Compare GPT’s two sentence choices" }),
  }) as HTMLButtonElement;
  const feedback = h("p", { role: "status", class: "sub", "data-position-score": "" });
  const replies = orders.map(() => h("p", { class: "tf-text", lang: "tr" }));
  const controls = orders.map((passage, i) => {
    const choice = h(
      "select",
      { class: "eb-input", id: `rr-position-${i}` },
      h("option", { value: "", text: T({ tr: "Cümleyi seçin", en: "Pick a sentence" }) }),
      ...passage.sentences.map((_, j) => h("option", { value: `P1.${j + 1}`, text: `P1.${j + 1}` })),
    ) as HTMLSelectElement;
    choice.value = state.guesses[i];
    choice.addEventListener("change", () => {
      state.guesses[i] = choice.value;
      render();
    });
    return choice;
  });
  const panel = h(
    "details",
    { class: "rag-evidence-review", id: "rr-position-lab", "data-expand-on-jump": "true" },
    h("summary", {
      text: T({
        tr: "Cümleler yer değiştirirse kanıtı izleyebilir misiniz?",
        en: "Can you track the evidence when sentences swap places?",
      }),
    }),
    h("p", {
      text: T({
        tr: "Burada cümlelerin sırası ters çevrilirken kimlikler yeni konuma göre (P1.1, P1.2) yeniden atanır. İki dizilişte de “K-17 ikinci okumada 18 mm yer değiştirdi” iddiasını destekleyen cümleyi seçin; GPT’ye aynı soruyu iki kez sorup kanıtı takip edip edemediğini göreceğiz.",
        en: "Here the sentences reverse order and IDs (P1.1, P1.2) are reassigned by position. In both orders, pick the sentence supporting “K-17 moved 18 mm at the second reading”; we will ask GPT twice to see whether it still tracks the evidence.",
      }),
    }),
    h("strong", { text: T(question) }),
    h(
      "div",
      { class: "rag-conflict-cards" },
      ...orders.map((passage, i) =>
        h(
          "section",
          { class: "rag-conflict-card" },
          ...passage.sentences.map((sentence, j) => h("p", { text: `P1.${j + 1} · ${T(sentence)}` })),
          h("label", {
            for: controls[i].id,
            text:
              i === 0
                ? T({ tr: "İlk dizilişte kanıt", en: "Evidence in the original order" })
                : T({ tr: "Ters dizilişte kanıt", en: "Evidence in reverse order" }),
          }),
          controls[i],
          replies[i],
        ),
      ),
    ),
    run,
    feedback,
  ) as HTMLDetailsElement;
  panel.open = state.open;
  panel.addEventListener("toggle", () => {
    if (panel.isConnected) state.open = panel.open;
  });

  function render() {
    if (state.runs.length !== 2) return;
    const correct = orders.filter(({ sentences }, i) => state.guesses[i] === `P1.${sentences.indexOf(evidence) + 1}`).length;
    const repeated = state.runs[0].resolution.sentence?.id === state.runs[1].resolution.sentence?.id && !!state.runs[0].resolution.sentence;
    const matched = state.runs.filter(({ resolution }) => resolution.sentence?.text === evidence.tr).length;
    state.runs.forEach(({ text }, i) => {
      replies[i].textContent = `GPT · ${text}`;
    });
    feedback.textContent = T({
      tr: `18 mm cümlesi P1.1’den P1.2’ye taşındı. Doğru kanıtı seçme · siz ${correct}/2, GPT ${matched}/2. GPT’nin aynı geçerli kimliği tekrarlaması · ${repeated ? "evet" : "hayır"}. Ayrı bir deneyde tüm pasajlar verildiğinde GPT çekimser kalmadığı ${state.drafts} yanıtın ${state.first} tanesinde P1.1 yazdı. Bu sıklık tek başına ezber kanıtı değildir.`,
      en: `The 18 mm sentence moved from P1.1 to P1.2. Correct evidence · you ${correct}/2, GPT ${matched}/2. GPT repeated a valid ID · ${repeated ? "yes" : "no"}. In a separate evaluation with all passages, GPT wrote P1.1 in ${state.first} of ${state.drafts} non-abstaining replies. This frequency alone cannot prove memorization.`,
    });
  }

  run.addEventListener("click", async () => {
    if (isBusy(run)) return;
    const missing = controls.find((control) => !control.value);
    if (missing) {
      feedback.textContent = T({ tr: "Önce her iki dizilişte de kanıtı seçin.", en: "First choose the evidence in both orders." });
      missing.focus();
      return;
    }
    const cancelled = () => !panel.isConnected;
    setBusy(run, true); // keeps the keyboard focus while it runs
    feedback.textContent = T({ tr: "Cümle sıraları karşılaştırılıyor…", en: "Comparing sentence orders…" });
    try {
      const [{ model }, { assessment }] = await Promise.all([loadPointerModel(), loadEvidenceFirstFile()]);
      const runs: FinishRun[] = [];
      for (const passage of orders) {
        if (cancelled()) return;
        const result = await runSliced(finishReply(model, question.tr, [{ passage, score: 1 }]), cancelled);
        if (cancelled()) return;
        if (!result?.input.included.length) throw new Error("Missing passage");
        runs.push(result);
      }
      const drafts = assessment.cases.filter(({ outputs }) => !outputs.all.abstained);
      state.drafts = drafts.length;
      state.first = drafts.filter(({ outputs }) => outputs.all.evidenceId === "P1.1").length;
      state.runs = runs;
      render();
    } catch {
      if (!cancelled())
        feedback.textContent = T({
          tr: "Karşılaştırma tamamlanamadı. Yeniden deneyin.",
          en: "The comparison could not finish. Try again.",
        });
    } finally {
      setBusy(run, false);
    }
  });
  render();
  return panel;
}
