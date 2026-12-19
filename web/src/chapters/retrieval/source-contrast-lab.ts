import { runSliced } from "../../engines/run.ts";
import { loadPointerModel, POINTER_REPLY_TOKENS } from "../../engines/transformer/evidence-pointer.ts";
import {
  checkContrast,
  contrastDraft,
  contrastSource,
  replaySourceContrast,
  SOURCE_CONTRASTS,
  type ContrastReplay,
  type ContrastSide,
  type SourceContrast,
} from "../../engines/transformer/source-contrast.ts";
import { h } from "../../shared/core.js";
import { int, T } from "../../shared/plots.ts";

const sides = [0, 1] as const;
const letters = ["A", "B"] as const;
const choices = {
  a: { tr: "Yalnız Kaynak A", en: "Source A only" },
  b: { tr: "Yalnız Kaynak B", en: "Source B only" },
  both: { tr: "İkisi de", en: "Both" },
  neither: { tr: "Hiçbiri", en: "Neither" },
};
type Choice = keyof typeof choices;

// A language switch rebuilds the controls. Keep the student's choices and finished replay.
const progress = {
  example: SOURCE_CONTRASTS[0],
  side: 0 as ContrastSide,
  prediction: "" as Choice | "",
  revealed: false,
  replay: null as readonly [ContrastReplay, ContrastReplay] | null,
};

const outcomes = {
  pass: { tr: "Geçti", en: "Passed" },
  block: { tr: "Durduruldu", en: "Blocked" },
  review: { tr: "Elle inceleme", en: "Manual review" },
  abstain: { tr: "GPT çekimser kaldı", en: "GPT abstained" },
};

function sideLabel(side: ContrastSide): string {
  return T({ tr: `Kaynak ${letters[side]}`, en: `Source ${letters[side]}` });
}

function markedSentence(example: SourceContrast, side: ContrastSide): Array<string | HTMLElement> {
  const { id } = contrastSource(example, side);
  return [h("code", { text: id }), " · ", T(example.before), h("mark", { text: T(example.variants[side].word) }), T(example.after)];
}

function comparisonCard(example: SourceContrast, side: ContrastSide): HTMLElement {
  const { supported, explanation } = example.variants[side];
  const { verdict } = checkContrast(example, side);
  return h(
    "div",
    { class: "rag-contrast-card", "data-contrast-review": letters[side], "data-supported": String(supported) },
    h("h4", { text: sideLabel(side) }),
    h("p", { class: "tf-text" }, ...markedSentence(example, side)),
    h(
      "p",
      { class: "rag-contrast-support" },
      h("strong", {
        text: T(supported ? { tr: "Dayanak var.", en: "Supports the draft." } : { tr: "Dayanak yetersiz.", en: "Insufficient evidence." }),
      }),
      " ",
      T(explanation),
    ),
    h("p", {
      class: "sub",
      "data-contrast-check": verdict,
      text: `${T({ tr: "Miktar kontrolü", en: "Amount check" })} · ${T(outcomes[verdict])}`,
    }),
  );
}

function replayCard(run: ContrastReplay, side: ContrastSide): HTMLElement {
  const { verdict } = run.check;
  return h(
    "div",
    { class: "rag-contrast-card", "data-contrast-replay": letters[side] },
    h("h4", { text: sideLabel(side) }),
    h("p", {
      class: "tf-text",
      "data-contrast-reply": "",
      lang: run.text ? "tr" : null,
      text: run.text || T({ tr: "GPT görünür metin üretmedi.", en: "GPT produced no visible text." }),
    }),
    h("p", {
      class: "sub",
      "data-contrast-replay-check": verdict,
      text: `${T({ tr: "Yeni taslağın miktar kontrolü", en: "Amount check for the new draft" })} · ${T(outcomes[verdict])}`,
    }),
    h(
      "details",
      {},
      h("summary", { text: T({ tr: "GPT’nin aldığı girdi", en: "Exact GPT input" }) }),
      h("pre", { class: "rag-prompt", lang: "tr", "data-contrast-input": "", text: run.prompt.text }),
    ),
  );
}

export function sourceContrastLab(): HTMLElement {
  const picker = h(
    "select",
    { class: "eb-input", id: "rr-source-contrast-case" },
    ...SOURCE_CONTRASTS.map(({ id, title }) => h("option", { value: id, text: T(title) })),
  ) as HTMLSelectElement;
  picker.value = progress.example.id;
  const question = h("p", { class: "tf-text", "data-contrast-question": "" });
  const draft = h("p", { class: "tf-text", lang: "tr", "data-contrast-draft": "" });
  const preview = h("p", {
    class: "tf-text rag-contrast-preview",
    id: "rr-source-contrast-preview",
    "data-contrast-source": "",
    "aria-live": "polite",
  });
  const toggles = sides.map((side) =>
    h("button", {
      type: "button",
      class: "btn small",
      "aria-controls": preview.id,
      "data-contrast-side": letters[side],
      text: sideLabel(side),
    }),
  );
  const forecast = h(
    "select",
    { class: "eb-input", id: "rr-source-contrast-prediction" },
    h("option", { value: "", text: T({ tr: "Tahmininizi seçin", en: "Choose a prediction" }) }),
    ...Object.entries(choices).map(([value, label]) => h("option", { value, text: T(label) })),
  ) as HTMLSelectElement;
  forecast.value = progress.prediction;
  const reveal = h("button", {
    type: "button",
    class: "btn small",
    id: "rr-source-contrast-reveal",
    "aria-controls": "rr-source-contrast-results",
    text: T({ tr: "Tahmini karşılaştır", en: "Compare your prediction" }),
  });
  const feedback = h("p", { class: "rag-contrast-status", role: "status", "data-contrast-feedback": "" });
  const reviews = h("div", { class: "rag-contrast-cards", "data-contrast-results": "" });
  const replayButton = h("button", {
    type: "button",
    id: "rr-source-contrast-replay",
    class: "btn small",
    "aria-controls": "rr-source-contrast-runs",
    text: T({ tr: "Aynı GPT’yi iki kaynakla çalıştır", en: "Run the same GPT with both sources" }),
  });
  const replayStatus = h("p", { class: "sub", role: "status" });
  const replayOutputs = h("div", { class: "rag-contrast-cards", id: "rr-source-contrast-runs" });
  const comparison = h(
    "div",
    { class: "eb-rows", id: "rr-source-contrast-results" },
    reviews,
    h("p", {
      class: "sub",
      text: T({
        tr: "Sayı ve birim eşleşse bile cümlenin sorulan nesneyi, ölçüyü veya kayıt durumunu anlattığına bakın.",
        en: "Even when the amount matches, check whether the sentence describes the requested object, measurement or record status.",
      }),
    }),
    h("div", { class: "eb-tools" }, replayButton),
    h("p", {
      class: "sub",
      text: T({
        tr: `GPT her koşulda tek cümle okur. Soru, ağırlıklar ve ${int(POINTER_REPLY_TOKENS)} token'lık cevap bütçesi aynıdır.`,
        en: `GPT reads one sentence per run. The question, weights and ${int(POINTER_REPLY_TOKENS)}-token reply budget stay fixed.`,
      }),
    }),
    replayStatus,
    replayOutputs,
    h("a", {
      href: "#deneme/rr-source-conflict",
      "data-go": "play:rr-source-conflict",
      text: T({ tr: "İki kaynak farklı değerler verirse ne olur?", en: "What if two sources give different values?" }),
    }),
  );
  const element = h(
    "section",
    { class: "card eb-card eb-rows rag-contrast-lab", id: "rr-source-contrast", "aria-labelledby": "rr-source-contrast-title" },
    h("h3", { id: "rr-source-contrast-title", text: T({ tr: "Kaynakta bir kelimeyi değiştirin", en: "Change one word in the source" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "A ve B arasında geçiş yapıp değişen kelimeye bakın. Soru, taslak ve cümle kimliği sabit. Rozet taslağı kayıtlı bir GPT çalıştırmasından geliyor. Diğer örnekler bu alıştırma için hazırlandı.",
        en: "Switch between A and B and watch the highlighted word. The question, draft and source ID stay fixed. The badge draft comes from a recorded GPT run. The other examples were prepared for this exercise.",
      }),
    }),
    h("div", { class: "eb-tools" }, h("label", { for: picker.id, text: T({ tr: "Alıştırma", en: "Exercise" }) }), picker),
    h(
      "div",
      { class: "rag-contrast-fixed" },
      h("div", {}, h("strong", { text: T({ tr: "Soru", en: "Question" }) }), question),
      h("div", {}, h("strong", { text: T({ tr: "Sabit taslak", en: "Fixed draft" }) }), draft),
    ),
    h("div", { class: "eb-tools", role: "group", "aria-label": T({ tr: "Kaynak sürümü", en: "Source version" }) }, ...toggles),
    preview,
    h(
      "div",
      { class: "eb-tools" },
      h("label", { for: forecast.id, text: T({ tr: "Hangi kaynak taslağı destekliyor?", en: "Which source supports the draft?" }) }),
      forecast,
      reveal,
    ),
    feedback,
    comparison,
  );
  let request = 0;
  let running = false;

  function renderPreview() {
    question.textContent = T(progress.example.question);
    draft.textContent = contrastDraft(progress.example);
    preview.replaceChildren(...markedSentence(progress.example, progress.side));
    toggles.forEach((toggle, side) => toggle.setAttribute("aria-pressed", String(progress.side === side)));
  }

  function renderReplay() {
    const replay = progress.replay;
    replayOutputs.replaceChildren(...(replay ? sides.map((side) => replayCard(replay[side], side)) : []));
    replayStatus.textContent = replay
      ? T(
          replay[0].text === replay[1].text
            ? { tr: "GPT iki kaynakla da aynı taslağı yazdı.", en: "GPT wrote the same draft for both sources." }
            : { tr: "GPT iki farklı taslak yazdı.", en: "GPT wrote two different drafts." },
        )
      : "";
  }

  function renderReview() {
    comparison.hidden = !progress.revealed;
    reveal.setAttribute("aria-expanded", String(progress.revealed));
    reviews.replaceChildren(...(progress.revealed ? sides.map((side) => comparisonCard(progress.example, side)) : []));
    const [a, b] = progress.example.variants;
    const expected: Choice = a.supported ? (b.supported ? "both" : "a") : b.supported ? "b" : "neither";
    feedback.textContent = progress.revealed
      ? T(
          progress.prediction === expected
            ? { tr: "Tahmininiz kaynaklarla uyuşuyor.", en: "Your prediction matches the evidence." }
            : { tr: "Aşağıdaki iki cümleyi soruyla tekrar karşılaştırın.", en: "Compare the two sentences with the question again." },
        )
      : "";
    renderReplay();
  }

  function clearComparison() {
    request++;
    running = false;
    replayButton.removeAttribute("aria-disabled");
    progress.revealed = false;
    progress.replay = null;
    renderReview();
  }

  toggles.forEach((toggle, side) =>
    toggle.addEventListener("click", () => {
      progress.side = sides[side];
      renderPreview();
    }),
  );
  picker.addEventListener("change", () => {
    const example = SOURCE_CONTRASTS.find(({ id }) => id === picker.value);
    if (!example) return;
    progress.example = example;
    progress.side = 0;
    progress.prediction = "";
    forecast.value = "";
    renderPreview();
    clearComparison();
  });
  forecast.addEventListener("change", () => {
    progress.prediction = forecast.value as Choice | "";
    clearComparison();
  });
  reveal.addEventListener("click", () => {
    if (!progress.prediction) {
      feedback.textContent = T({ tr: "Önce bir tahmin seçin.", en: "Choose a prediction first." });
      forecast.focus();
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
    progress.replay = null;
    renderReplay();
    replayButton.setAttribute("aria-disabled", "true");
    replayStatus.textContent = T({ tr: "GPT iki kaynağı ayrı ayrı okuyor…", en: "GPT is reading each source separately…" });
    try {
      const { model } = await loadPointerModel();
      if (cancelled()) return;
      const first = await runSliced(replaySourceContrast(model, example, 0), cancelled);
      if (cancelled()) return;
      const second = first && (await runSliced(replaySourceContrast(model, example, 1), cancelled));
      if (cancelled()) return;
      if (first && second) {
        progress.replay = [first, second];
        renderReplay();
      } else {
        replayStatus.textContent = T({
          tr: "Girdi ve cevap bütçesi bağlam penceresine sığmadı.",
          en: "The input and reply budget did not fit the context window.",
        });
      }
    } catch {
      if (!cancelled()) replayStatus.textContent = T({ tr: "GPT çalıştırılamadı. Yeniden deneyin.", en: "GPT could not run. Try again." });
    } finally {
      if (!cancelled()) {
        running = false;
        replayButton.removeAttribute("aria-disabled");
      }
    }
  });
  renderPreview();
  renderReview();
  return element;
}
