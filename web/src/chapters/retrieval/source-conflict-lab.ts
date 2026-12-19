import { runSliced } from "../../engines/run.ts";
import { loadPointerModel, POINTER_REPLY_TOKENS } from "../../engines/transformer/evidence-pointer.ts";
import {
  CONFLICT_CASES,
  replaySourceConflict,
  type ConflictCase,
  type ConflictOrder,
  type ConflictReplay,
  type ConflictSourceId,
} from "../../engines/transformer/source-conflict.ts";
import { h } from "../../shared/core.js";
import { int, T } from "../../shared/plots.ts";
import { positionLab } from "./position-lab.ts";

type Decision = ConflictSourceId | "unresolved";
type ReplayPair = readonly [forward: ConflictReplay, reverse: ConflictReplay];

const decisions = {
  P1: { tr: "P1 kaydına dayan", en: "Use record P1" },
  P2: { tr: "P2 kaydına dayan", en: "Use record P2" },
  unresolved: { tr: "Çelişkiyi bildir", en: "Report an unresolved conflict" },
};

// Changing the page language rebuilds the lab around the student's current work.
const progress = {
  example: CONFLICT_CASES[0],
  decision: "" as Decision | "",
  revealed: false,
  replay: null as ReplayPair | null,
};

const orderTitles = { forward: "P1 → P2", reverse: "P2 → P1" };
const rubric = {
  grounded: { tr: "Soruya uygun değer ve dayanak.", en: "The answer and its source meet the question's condition." },
  "appropriate-abstention": { tr: "Bu durumda çekimser kalmak uygun.", en: "Abstention is appropriate here." },
  "unnecessary-abstention": { tr: "Soruyu cevaplayan bir kayıt var.", en: "A record answers the question." },
  "unresolved-answer": {
    tr: "Kayıtlar arasındaki çelişki sürüyor. Tek bir değer seçmek için ek bilgi gerekiyor.",
    en: "The conflict remains unresolved. Choosing one value requires more evidence.",
  },
  "wrong-source": { tr: "Gösterilen kayıt sorudaki koşulu karşılamıyor.", en: "The cited record does not meet the question’s condition." },
  "wrong-value": {
    tr: "Cevaptaki değer, soruyu karşılayan kayıttaki değerle uyuşmuyor.",
    en: "The answer differs from the value in the applicable record.",
  },
  invalid: { tr: "Taslakta tamamlanmış bir cevap ve dayanak çifti yok.", en: "The draft has no complete answer-and-source pair." },
};

const amounts = {
  pass: { tr: "Geçti", en: "Passed" },
  block: { tr: "Durduruldu", en: "Blocked" },
  review: { tr: "Elle inceleme", en: "Manual review" },
  abstain: { tr: "GPT çekimser kaldı", en: "GPT abstained" },
};

const comparisonMessages = {
  "same-draft": { tr: "GPT iki sırada da aynı metni üretti.", en: "GPT produced the same draft in both orders." },
  "changed-answer": { tr: "Kaynak sırası değişince kısa cevap değişti.", en: "The short answer changed when the source order changed." },
  "changed-reference": {
    tr: "Kısa cevap aynı kaldı. GPT farklı bir dayanak gösterdi.",
    en: "The short answer stayed the same. GPT cited a different source.",
  },
  "same-answer": {
    tr: "Kısa cevap ve dayanak aynı kaldı. Taslak metni değişti.",
    en: "The short answer and source stayed the same. The draft wording changed.",
  },
  "different-draft": { tr: "GPT iki sırada farklı taslaklar üretti.", en: "GPT produced different drafts in the two orders." },
};

function compareDrafts([forward, reverse]: ReplayPair): keyof typeof comparisonMessages {
  if (forward.text === reverse.text) return "same-draft";
  const first = forward.resolution;
  const second = reverse.resolution;
  if (first.kind !== "resolved" || second.kind !== "resolved") return "different-draft";
  const firstAnswer = first.answer.replace(/\.$/u, "").trim();
  const secondAnswer = second.answer.replace(/\.$/u, "").trim();
  if (firstAnswer !== secondAnswer) return "changed-answer";
  return first.id === second.id ? "same-answer" : "changed-reference";
}

function sourceCard(source: ConflictCase["sources"][number]): HTMLElement {
  return h(
    "div",
    { class: "rag-conflict-card", "data-conflict-source": source.id },
    h("h4", {}, h("code", { text: source.id }), " · ", T(source.title)),
    h("p", { class: "tf-text", text: T(source.text) }),
  );
}

function replayCard(run: ConflictReplay, order: ConflictOrder): HTMLElement {
  const cited = run.resolution.sentence;
  return h(
    "div",
    { class: "rag-conflict-card", "data-conflict-run": order },
    h("h4", { class: "rag-conflict-order", text: orderTitles[order] }),
    h("p", {
      class: "tf-text",
      "data-conflict-reply": "",
      lang: run.text ? "tr" : null,
      text: run.text || T({ tr: "GPT görünür metin üretmedi.", en: "GPT produced no visible text." }),
    }),
    h(
      "p",
      { class: "sub", "data-conflict-resolution": run.resolution.kind },
      ...(cited
        ? [
            T({ tr: "Gösterilen dayanak", en: "Cited source" }),
            " · ",
            h("code", { "data-conflict-citation": "", text: cited.id }),
            " ",
            h("span", { lang: "tr", text: cited.text }),
          ]
        : [
            T(
              run.resolution.kind === "abstention"
                ? { tr: "GPT çekimser kaldı.", en: "GPT abstained." }
                : { tr: "Taslakta çözümlenebilen bir cümle kimliği yok.", en: "The draft has no resolvable sentence ID." },
            ),
          ]),
    ),
    h("p", {
      class: "sub",
      "data-conflict-amount": run.check.verdict,
      text: `${T({ tr: "Miktar kontrolü", en: "Amount check" })} · ${T(amounts[run.check.verdict])}`,
    }),
    h(
      "p",
      { "data-conflict-verdict": run.verdict },
      h("strong", { text: T({ tr: "Alıştırmanın değerlendirmesi", en: "Exercise assessment" }) }),
      " · ",
      T(rubric[run.verdict]),
    ),
    h(
      "details",
      {},
      h("summary", { text: T({ tr: "GPT’nin aldığı girdi", en: "Exact GPT input" }) }),
      h("pre", { class: "rag-prompt", lang: "tr", "data-conflict-input": "", text: run.prompt.text }),
    ),
  );
}

export function sourceConflictLab(): HTMLElement {
  const picker = h(
    "select",
    { class: "eb-input", id: "rr-source-conflict-case" },
    ...CONFLICT_CASES.map(({ id, title }) => h("option", { value: id, text: T(title) })),
  ) as HTMLSelectElement;
  const decision = h(
    "select",
    { class: "eb-input", id: "rr-source-conflict-prediction" },
    h("option", { value: "", text: T({ tr: "Kararınızı seçin", en: "Choose your decision" }) }),
    ...Object.entries(decisions).map(([value, label]) => h("option", { value, text: T(label) })),
  ) as HTMLSelectElement;
  picker.value = progress.example.id;
  decision.value = progress.decision;

  const question = h("p", { class: "eb-intro", "data-conflict-question": "" });
  const sources = h("div", { class: "rag-conflict-cards" });
  const feedback = h("p", { class: "sub", role: "status", "data-conflict-feedback": "" });
  const expected = h("strong", { "data-conflict-answer": "" });
  const explanation = h("p", { "data-conflict-explanation": "" });
  const replayButton = h("button", {
    id: "rr-source-conflict-replay",
    type: "button",
    class: "btn small",
    "aria-controls": "rr-source-conflict-runs",
    text: T({ tr: "GPT’yi iki kaynak sırasıyla çalıştır", en: "Run GPT in both source orders" }),
  });
  const comparison = h("p", { class: "sub", role: "status", "data-conflict-comparison": "" });
  const results = h("div", { id: "rr-source-conflict-runs", class: "rag-conflict-cards" });
  const review = h(
    "div",
    { id: "rr-source-conflict-review", class: "eb-rows" },
    h("div", { class: "rag-conflict-result" }, expected, explanation),
    h("div", { class: "eb-tools" }, replayButton),
    h("p", {
      class: "sub",
      text: T({
        tr: `İki çalıştırmada da soru, kayıt kimlikleri ve ${int(POINTER_REPLY_TOKENS)} token'lık cevap bütçesi aynı. Yalnızca kayıtların sırası değişiyor.`,
        en: `Both runs use the same question, record IDs and ${int(POINTER_REPLY_TOKENS)}-token reply budget. Only the record order changes.`,
      }),
    }),
    comparison,
    results,
  );
  const reveal = h("button", {
    id: "rr-source-conflict-reveal",
    type: "button",
    class: "btn small",
    "aria-controls": review.id,
    text: T({ tr: "Kararı karşılaştır", en: "Compare your decision" }),
  });
  const element = h(
    "section",
    { id: "rr-source-conflict", class: "card eb-card eb-rows rag-conflict-lab", "aria-labelledby": "rr-source-conflict-title" },
    h("h3", { id: "rr-source-conflict-title", text: T({ tr: "Kaynaklar çeliştiğinde", en: "When sources disagree" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "İki kaydı soruyla birlikte okuyun. Aynı ölçüm için farklı değerler çelişebilir. Farklı zamanlardaki iki ölçüm doğru olabilir.",
        en: "Read both records alongside the question. Two values for the same reading can conflict. Measurements taken at different times can both be correct.",
      }),
    }),
    h("div", { class: "eb-tools" }, h("label", { for: picker.id, text: T({ tr: "Alıştırma", en: "Exercise" }) }), picker),
    question,
    sources,
    h(
      "div",
      { class: "eb-tools" },
      h("label", {
        for: decision.id,
        text: T({ tr: "Bu kayıtlarla nasıl cevap verirsiniz?", en: "How would you answer from these records?" }),
      }),
      decision,
      reveal,
    ),
    feedback,
    review,
    positionLab(),
  );
  let request = 0;
  let running = false;

  function renderExample() {
    question.textContent = T(progress.example.question);
    sources.replaceChildren(...progress.example.sources.map(sourceCard));
  }

  function renderReplay() {
    const replay = progress.replay;
    comparison.textContent = "";
    comparison.removeAttribute("data-conflict-comparison-kind");
    results.replaceChildren();
    if (!replay) return;
    const kind = compareDrafts(replay);
    comparison.setAttribute("data-conflict-comparison-kind", kind);
    comparison.textContent = T(comparisonMessages[kind]);
    results.append(replayCard(replay[0], "forward"), replayCard(replay[1], "reverse"));
  }

  function renderReview() {
    review.hidden = !progress.revealed;
    reveal.setAttribute("aria-expanded", String(progress.revealed));
    const { expected: key, explanation: reason } = progress.example;
    const agrees = progress.decision === (key?.source ?? "unresolved");
    feedback.textContent = progress.revealed
      ? T(
          agrees
            ? { tr: "Kararınız kaynaklarla uyuşuyor.", en: "Your decision matches the sources." }
            : {
                tr: "Kararınızı sorudaki koşula göre tekrar değerlendirin.",
                en: "Reconsider your decision in light of what the question asks.",
              },
        )
      : "";
    expected.textContent = key
      ? T({
          tr: `Soruyu karşılayan kayıt ${key.source} · ${key.answer}`,
          en: `Record that meets the question’s condition ${key.source} · ${key.answer}`,
        })
      : T({
          tr: "Çelişkiyi belirtin. Tek değer vermek için başka bir dayanak gerekiyor.",
          en: "Report the conflict. Giving one value requires more evidence.",
        });
    explanation.textContent = T(reason);
    renderReplay();
  }

  function resetReview() {
    request++;
    running = false;
    replayButton.removeAttribute("aria-disabled");
    progress.revealed = false;
    progress.replay = null;
    renderReview();
  }

  picker.addEventListener("change", () => {
    const example = CONFLICT_CASES.find(({ id }) => id === picker.value);
    if (!example) return;
    progress.example = example;
    progress.decision = "";
    decision.value = "";
    renderExample();
    resetReview();
  });
  decision.addEventListener("change", () => {
    progress.decision = decision.value as Decision | "";
    resetReview();
  });
  reveal.addEventListener("click", () => {
    if (!progress.decision) {
      feedback.textContent = T({ tr: "Önce bir karar seçin.", en: "Choose a decision first." });
      decision.focus();
      return;
    }
    if (progress.revealed) return;
    progress.revealed = true;
    renderReview();
  });
  replayButton.addEventListener("click", async () => {
    if (running || !progress.revealed) return;
    const example = progress.example;
    const revision = ++request;
    const cancelled = () => revision !== request || !element.isConnected;
    running = true;
    replayButton.setAttribute("aria-disabled", "true");
    progress.replay = null;
    renderReplay();
    comparison.textContent = T({ tr: "GPT kayıtları iki sırada da okuyor…", en: "GPT is reading the records in both orders…" });
    try {
      const { model } = await loadPointerModel();
      if (cancelled()) return;
      const forward = await runSliced(replaySourceConflict(model, example, "forward"), cancelled);
      if (cancelled()) return;
      const reverse = forward && (await runSliced(replaySourceConflict(model, example, "reverse"), cancelled));
      if (cancelled()) return;
      if (forward && reverse) {
        progress.replay = [forward, reverse];
        renderReplay();
      } else {
        comparison.textContent = T({
          tr: "İki kayıt ve cevap bütçesi bağlam penceresine sığmadı.",
          en: "Both records and the reply budget did not fit the context window.",
        });
      }
    } catch {
      if (!cancelled()) comparison.textContent = T({ tr: "GPT çalıştırılamadı. Yeniden deneyin.", en: "GPT could not run. Try again." });
    } finally {
      if (!cancelled()) {
        running = false;
        replayButton.removeAttribute("aria-disabled");
      }
    }
  });
  renderExample();
  renderReview();
  return element;
}
