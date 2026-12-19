import { h } from "../../shared/core.js";
import { isBusy, setBusy } from "../../shared/ui.ts";
import { T } from "../../shared/plots.ts";
import { runSliced } from "../../engines/run.ts";
import {
  literalEvidenceMatch,
  loadChat,
  parseEvidenceReply,
  promptWithRoles,
  replySteps,
  type ChatPrompt,
  type Reply,
} from "../../engines/transformer/chat.ts";
import { gptOf, loadTransformer, type Gpt } from "../../engines/transformer/data.ts";
import { POINTER_REPLY_TOKENS as REPLY_TOKENS } from "../../engines/transformer/evidence-pointer.ts";
import type { Tokenizer } from "../../engines/transformer/tokens.ts";
import type { Text } from "../../shared/chapters.ts";
import { goldPassage, type Passage, type RagExample } from "./cases.ts";
import { citationLab, type CitationRun } from "./citation-lab.ts";

const STAGES: Text[] = [
  { tr: "Arama sorgusu", en: "Search query" },
  { tr: "Getirilen pasajlar", en: "Retrieved passages" },
  { tr: "Modele verilen bağlam", en: "Context sent to the model" },
  { tr: "Üretilen cevap", en: "Generated answer" },
];
const CONDITIONS = {
  plain: { tr: "Yalnız soru", en: "Question only" },
  retrieved: { tr: "Aramanın getirdiği pasajlarla", en: "With retrieved passages" },
  gold: { tr: "Doğrulanmış pasajla", en: "With the verified passage" },
} satisfies Record<string, Text>;
type Condition = keyof typeof CONDITIONS;
const VERDICTS = [
  ["support", { tr: "Cevap kaynakla destekleniyor", en: "The source supports the reply" }],
  ["conflict", { tr: "Cevap kaynakla çelişiyor", en: "The source contradicts the reply" }],
  ["insufficient", { tr: "Verilen kanıt yetersiz", en: "The supplied evidence is insufficient" }],
  ["abstained", { tr: "Asistan kanıt yetersiz dedi", en: "The assistant reported insufficient evidence" }],
] as const;
let loaded: Promise<Gpt> | undefined;
/**
 * What the reader chose and ran, per question and retrieved passages: a language switch draws the card again, which
 * then runs again (the replies come from replySteps' memory) and shows the same results in the other language.
 */
const readerChoices = new Map<string, { prediction: string; ran: boolean }>();
const reviews = new Map<string, { verdict: string; quote: string; open: boolean }>();

function model(): Promise<Gpt> {
  loaded ??= Promise.all([loadTransformer(), loadChat()])
    .then(([base, chat]) => gptOf({ ...base.gpt, weights: chat.weights }))
    .catch((error: unknown) => {
      loaded = undefined;
      throw error;
    });
  return loaded;
}

function fits(prompt: ChatPrompt, window: number): boolean {
  return 1 + prompt.ids.length + REPLY_TOKENS <= window;
}

function withPassages(tok: Tokenizer, question: string, passages: readonly Passage[]): ChatPrompt {
  const context = passages.map((p) => `${p.id}: ${p.text.tr}`).join(" ");
  return promptWithRoles(tok, `${context} ${question}`);
}

/** Fit whole passages in retrieval order, with the same reply budget for the independently chosen source. */
export function retrievalPrompts(
  tok: Tokenizer,
  question: string,
  passages: readonly Passage[],
  window: number,
  gold: Passage | null = null,
) {
  const plain = promptWithRoles(tok, question);
  const included: Passage[] = [];
  let grounded: ChatPrompt | null = null;
  for (const next of passages) {
    const candidate = withPassages(tok, question, [...included, next]);
    if (!fits(candidate, window)) break;
    included.push(next);
    grounded = candidate;
  }
  const oracle = gold ? withPassages(tok, question, [gold]) : null;
  return { plain, grounded, included, oracle: oracle && fits(oracle, window) ? oracle : null };
}

function evidenceReview(question: string, kind: Condition, passages: readonly Passage[]): HTMLElement {
  const key = `${question}|${kind}|${passages.map((p) => p.id).join(",")}`;
  const saved = reviews.get(key) ?? { verdict: "", quote: "", open: false };
  reviews.set(key, saved);
  const verdict = h(
    "select",
    { class: "eb-input" },
    h("option", { value: "", text: T({ tr: "Bir değerlendirme seçin", en: "Choose an assessment" }) }),
    ...VERDICTS.map(([value, label]) =>
      h("option", { value, disabled: !passages.length && (value === "support" || value === "conflict"), text: T(label) }),
    ),
  ) as HTMLSelectElement;
  const quotes = passages.flatMap((p) => p.sentences.map((sentence, i) => ({ id: `${p.id}-${i + 1}`, label: `${p.id} · ${T(sentence)}` })));
  const quote = h(
    "select",
    { class: "eb-input", disabled: true },
    h("option", { value: "", text: T({ tr: "Bir kaynak cümlesi seçin", en: "Choose a source sentence" }) }),
    ...quotes.map(({ id, label }) => h("option", { value: id, text: label })),
  ) as HTMLSelectElement;
  const record = h("p", { role: "status", class: "sub", "data-verdict": kind });
  verdict.value = saved.verdict;
  quote.value = quotes.some(({ id }) => id === saved.quote) ? saved.quote : "";
  function update(): void {
    const picked = VERDICTS.find(([key]) => key === verdict.value);
    const needsQuote = verdict.value === "support" || verdict.value === "conflict";
    quote.disabled = !needsQuote;
    if (!needsQuote) quote.value = "";
    saved.verdict = verdict.value;
    saved.quote = quote.value;
    const selected = quotes.find(({ id }) => id === quote.value);
    record.textContent = !picked
      ? ""
      : needsQuote && !selected
        ? T({ tr: "Kararınızı dayandırdığınız bir kaynak cümlesi seçin.", en: "Choose the source sentence your assessment relies on." })
        : selected
          ? `${T(picked[1])} · ${selected.label}`
          : T(picked[1]);
  }
  verdict.addEventListener("change", update);
  quote.addEventListener("change", update);
  update();
  const review = h(
    "details",
    { class: "rag-evidence-review" },
    h("summary", { text: T({ tr: "Cevabı kaynakla sınayın", en: "Check the reply against its sources" }) }),
    h("label", {}, h("span", { text: T({ tr: "Cevabın kaynakla durumu", en: "How the reply relates to the sources" }) }), verdict),
    quotes.length
      ? h("label", {}, h("span", { text: T({ tr: "Karara dayanak olan cümle", en: "Sentence that supports your assessment" }) }), quote)
      : h("p", {
          class: "sub",
          text: T({ tr: "Bu koşulda modele pasaj verilmedi.", en: "This condition did not give passages to the model." }),
        }),
    record,
  ) as HTMLDetailsElement;
  review.open = saved.open;
  review.addEventListener("toggle", () => {
    if (review.isConnected) saved.open = review.open;
  });
  return review;
}

function panel(question: string, kind: Condition, prompt: ChatPrompt, answer: Reply, m: Gpt, passages: readonly Passage[]): HTMLElement {
  const body = m.tok.decode(answer.ids).trim();
  const { quote } = parseEvidenceReply(body);
  const source = quote ? passages.find((p) => p.sentences.some((sentence) => literalEvidenceMatch(quote, sentence.tr))) : undefined;
  const citationCheck =
    quote === null
      ? null
      : h(
          "p",
          { class: "rag-quote-check", "data-quote-match": source ? "present" : "absent" },
          source
            ? T({
                tr: `${source.id} · Modelin dayanak alıntısı kaynakta birebir var. Cevabı destekleyip desteklemediğini kontrol edin.`,
                en: `${source.id} · The model’s quotation appears verbatim in the source. Check whether it supports the answer.`,
              })
            : T({
                tr: "Modelin dayanak alıntısı, bu koşulda verilen kaynak cümleleriyle eşleşmiyor.",
                en: "The model’s quotation does not match a source sentence supplied in this condition.",
              }),
        );
  const end = answer.stopped
    ? T({ tr: "Model bitiş token’ını üretti.", en: "The model produced the end token." })
    : T({ tr: `${REPLY_TOKENS} token'lık üretim sınırına ulaştı.`, en: `Reached the ${REPLY_TOKENS}-token reply limit.` });
  return h(
    "section",
    { class: "rag-response", "data-condition": kind },
    h("h3", { text: T(CONDITIONS[kind]) }),
    h("p", {
      class: "rag-answer",
      lang: body ? "tr" : null,
      text: body || T({ tr: "Görünür cevap üretmedi.", en: "The model produced no visible answer." }),
    }),
    citationCheck,
    h("p", { class: "sub", text: end }),
    h(
      "details",
      {},
      h("summary", { text: T({ tr: "Modele verilen tam girdi", en: "Exact input sent to the model" }) }),
      h("pre", { class: "rag-prompt", lang: "tr", text: prompt.text }),
      h("p", {
        class: "sub",
        text: T({
          tr: `Başlangıç işareti dahil ${prompt.ids.length + 1} token.`,
          en: `${prompt.ids.length + 1} tokens including the start marker.`,
        }),
      }),
    ),
    evidenceReview(question, kind, passages),
  );
}

function unavailable(kind: Condition, explanation: Text): HTMLElement {
  return h(
    "section",
    { class: "rag-response", "data-condition": kind },
    h("h3", { text: T(CONDITIONS[kind]) }),
    h("p", { class: "sub", text: T(explanation) }),
  );
}

function diagnose(gold: Passage | null, retrieved: readonly Passage[], included: readonly Passage[]): string {
  if (!gold)
    return T({
      tr: "Derlemde bu soruya cevap veren bir kaynak belirlenmedi. Bu durumda bir cevap için kanıt yetersizdir.",
      en: "The collection has no verified passage that answers this question. There is insufficient evidence for an answer.",
    });
  const matches = included.some((p) => p.id === gold.id);
  const fetched = retrieved.some((p) => p.id === gold.id);
  return matches
    ? T({
        tr: `Aramanın gönderdiği girdide ${gold.id} vardı. Cevap kaynakla uyuşmuyorsa modelin metni nasıl kullandığına bakın.`,
        en: `The retrieved input included ${gold.id}. If the reply disagrees with it, inspect how the model used the passage.`,
      })
    : fetched
      ? T({
          tr: `Arama ${gold.id} pasajını buldu, fakat pasaj bağlam bütçesine sığmadı. Cevabı doğrudan kaynakla verilen koşulla karşılaştırın.`,
          en: `Search found passage ${gold.id}, but it did not fit the context budget. Compare the reply with the direct-source condition.`,
        })
      : T({
          tr: `Arama ${gold.id} pasajını getirmedi. Doğrulanmış kaynağı doğrudan vermek, cevabın arama sonucuna ne kadar bağlı olduğunu sınar.`,
          en: `Search did not retrieve passage ${gold.id}. Providing it directly tests how much the reply depends on the retrieval result.`,
        });
}

export function generationCard(example: RagExample) {
  const gold = goldPassage(example);
  const readouts = STAGES.map(() => h("span", { class: "rag-step-value" }));
  const steps = STAGES.map((label, i) => h("li", {}, h("strong", { text: T(label) }), readouts[i]));
  const flow = h(
    "ol",
    { class: "rag-flow", "aria-label": T({ tr: "Getirim destekli üretim akışı", en: "Retrieval-augmented generation flow" }) },
    ...steps,
  );
  const predictions = [
    ...Object.entries(CONDITIONS),
    ["none", { tr: "Hiçbirinde kanıt yeterli olmayacak", en: "None will have enough evidence" }],
    ["undecided", { tr: "Emin değilim", en: "I am not sure" }],
  ] as const;
  const prediction = h(
    "select",
    { class: "eb-input", id: "rr-prediction" },
    h("option", { value: "", text: T({ tr: "Bir tahmin seçin", en: "Choose a prediction" }) }),
    ...predictions.map(([value, label]) => h("option", { value, text: T(label) })),
  ) as HTMLSelectElement;
  const status = h("p", { role: "status", class: "sub" });
  const budget = h("div", { class: "sub", "data-rag-budget": "", hidden: true });
  const diagnosis = h("p", { id: "rr-diagnosis", class: "sub" });
  const sourceKey = h("details", { id: "rr-source-key", class: "rag-evidence-review", hidden: true }) as HTMLDetailsElement;
  const sentence = gold && example.goldEvidence ? gold.sentences[example.goldEvidence.sentenceIndex] : null;
  if (gold && sentence) {
    sourceKey.append(
      h("summary", { text: T({ tr: "Dersin kanıt anahtarını aç", en: "Open the lesson’s evidence key" }) }),
      h("p", { text: `${gold.id} · ${T(sentence)}` }),
    );
    if (example.worked) {
      const value = T(example.worked.answer);
      sourceKey.append(h("p", { class: "sub", text: T({ tr: `Beklenen kısa cevap · ${value}`, en: `Expected short answer · ${value}` }) }));
    }
  }
  const predictionNote = h("p", { id: "rr-prediction-note", class: "sub" });
  const output = h("div", { class: "rag-responses", id: "rr-model-results" });
  const pointer = h("div", { hidden: true });
  const compare = h("button", {
    id: "rr-generate",
    type: "button",
    class: "btn primary",
    text: T({ tr: "Üç koşulu karşılaştır", en: "Compare the three conditions" }),
  }) as HTMLButtonElement;
  const element = h(
    "article",
    { class: "card eb-card", id: "rr-generation" },
    h("h2", { text: T({ tr: "Aynı asistan, üç farklı girdi", en: "Same assistant, three different inputs" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: `Burada 9. bölümün (GPT) Arşiv seçeneğindeki sohbet GPT’si çalışır. Önce yalnız soruyu, sonra aramanın getirdiği pasajlarla soruyu, son olarak ders için doğrulanmış pasajla soruyu görür. Her adımda en olası token’ı seçer ve en çok ${REPLY_TOKENS} token üretir. Son cevabı da kaynakla kontrol edin.`,
        en: `This lab uses the chat-tuned GPT from the Archive option in chapter 9 (GPT). It receives the question alone, with retrieved passages, and with a passage verified for the lesson. It chooses the most likely token at each step, up to ${REPLY_TOKENS} tokens. Check even the last reply against its source.`,
      }),
    }),
    flow,
    budget,
    h(
      "div",
      { class: "eb-tools rag-prediction" },
      h("label", {
        for: "rr-prediction",
        text: T({
          tr: "Hangi koşulda en iyi desteklenen cevabı beklersiniz?",
          en: "Which condition do you expect to give the best-supported reply?",
        }),
      }),
      prediction,
      compare,
    ),
    status,
    predictionNote,
    output,
    diagnosis,
    sourceKey,
    pointer,
  );
  let revision = 0;
  let selected: readonly Passage[] = [];
  let topThree: readonly Passage[] = [];
  let key = "";

  function stage(at: number): void {
    steps.forEach((step, i) => {
      step.toggleAttribute("data-complete", i < at);
      if (i === at) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  }
  function list(items: readonly Passage[]): string {
    return items.map((p) => p.id).join(", ") || T({ tr: "Pasaj yok", en: "No passages" });
  }

  function clearComparison(): void {
    pointer.hidden = true;
    pointer.replaceChildren();
  }

  function setRetrieved(query: string, passages: readonly Passage[], ranking: readonly Passage[]): void {
    revision++;
    const previousReview = reviews.get(`${example.question.tr}|retrieved|${selected.map((p) => p.id).join(",")}`);
    const previous = key;
    selected = passages;
    topThree = ranking;
    key = `${example.question.tr}|${passages.map((p) => p.id).join(",")}`;
    readouts[0].textContent = query || T({ tr: "Boş sorgu", en: "Empty query" });
    readouts[1].textContent = list(passages);
    readouts[2].textContent = T({ tr: "Üretim bekliyor", en: "Waiting to generate" });
    readouts[3].textContent = "—";
    status.textContent =
      previous && previous !== key && previousReview?.verdict
        ? T({
            tr: "Pasajlar veya sıraları değişti. Önceki kaynak kararınız yalnızca önceki bağlam için geçerli. Yeni cevabı yeniden değerlendirin.",
            en: "The passages or their order changed. Your previous judgement applies only to the previous context. Assess the new reply again.",
          })
        : "";
    budget.hidden = true;
    budget.replaceChildren();
    diagnosis.textContent = "";
    sourceKey.hidden = true;
    sourceKey.open = false;
    predictionNote.textContent = "";
    prediction.value = "";
    prediction.disabled = false;
    output.replaceChildren();
    clearComparison();
    setBusy(compare, false);
    stage(1);
    const kept = readerChoices.get(key);
    if (kept) {
      prediction.value = kept.prediction;
      if (kept.ran) queueMicrotask(() => void run());
    }
  }

  prediction.addEventListener("change", () => {
    readerChoices.set(key, { prediction: prediction.value, ran: readerChoices.get(key)?.ran ?? false });
  });
  compare.addEventListener("click", () => void run());

  async function run(): Promise<void> {
    if (isBusy(compare)) return;
    const chosen = predictions.find(([value]) => value === prediction.value);
    if (!chosen) {
      status.textContent = T({ tr: "Cevapları görmeden önce bir tahmin seçin.", en: "Choose a prediction before seeing the replies." });
      prediction.focus();
      return;
    }
    readerChoices.set(key, { prediction: prediction.value, ran: true });
    const request = ++revision;
    const isOutdated = () => revision !== request || !element.isConnected;
    setBusy(compare, true);
    prediction.disabled = true;
    status.textContent = T({ tr: "Model hazırlanıyor…", en: "Preparing the model…" });
    diagnosis.textContent = "";
    sourceKey.hidden = true;
    sourceKey.open = false;
    predictionNote.textContent = "";
    output.replaceChildren();
    clearComparison();
    try {
      const m = await model();
      if (isOutdated()) return;
      const inputs = retrievalPrompts(m.tok, example.question.tr, selected, m.w.cfg.context, gold);
      if (!fits(inputs.plain, m.w.cfg.context)) {
        status.textContent = T({
          tr: "Soru ve ayrılan cevap alanı bağlam penceresine sığmadı.",
          en: "The question and reserved reply space did not fit the context window.",
        });
        return;
      }
      const goldInput = inputs.oracle && gold ? [gold] : [];
      const windowSize = m.w.cfg.context;
      const used = (inputs.grounded ?? inputs.plain).ids.length + 1;
      const rejected = selected[inputs.included.length];
      const total = rejected ? withPassages(m.tok, example.question.tr, [...inputs.included, rejected]).ids.length + 1 + REPLY_TOKENS : 0;
      const fixedRows = [1, 3].map((k) => {
        const ranking = topThree.slice(0, k);
        const trial = retrievalPrompts(m.tok, example.question.tr, ranking, windowSize, gold);
        const remaining = windowSize - REPLY_TOKENS - 1 - (trial.grounded ?? trial.plain).ids.length;
        return h(
          "tr",
          {},
          h("th", { scope: "row", text: "k = " + k }),
          ...[list(ranking), list(trial.included), list(ranking.slice(trial.included.length)), String(remaining)].map((text) =>
            h("td", { text }),
          ),
        );
      });
      budget.hidden = !selected.length;
      budget.replaceChildren(
        h("strong", { text: T({ tr: "Arama sırasından bağlama", en: "From ranking to context" }) }),
        h("p", {
          text: T({
            tr: `Girdi ${used} + cevap için ayrılan ${REPLY_TOKENS} = ${used + REPLY_TOKENS} / ${windowSize} token. Pasajları sırayla, bölmeden ekliyoruz.`,
            en: `Input ${used} + reply allowance ${REPLY_TOKENS} = ${used + REPLY_TOKENS} / ${windowSize} tokens. Passages are added whole, in order.`,
          }),
        }),
        h("meter", {
          min: "0",
          max: String(windowSize),
          value: String(used + REPLY_TOKENS),
          "aria-label": T({ tr: "Kullanılan bağlam", en: "Context used" }),
        }),
        h(
          "details",
          { id: "rr-budget-compare" },
          h("summary", { text: T({ tr: "Aynı sorgu · k = 1 ve k = 3", en: "Same query · k = 1 and k = 3" }) }),
          h("p", {
            text: T({
              tr: "Soru, sıralama ve cevap bütçesi sabit. İki olası giriş hesaplandı. Aşağıdaki üretim yalnız seçtiğiniz k ile çalışır.",
              en: "Question, ranking and reply allowance stay fixed. These are two possible inputs. Only the selected k is used for generation below.",
            }),
          }),
          h(
            "div",
            { class: "yo-table-wrap" },
            h(
              "table",
              { class: "yo-table" },
              h(
                "thead",
                {},
                h(
                  "tr",
                  {},
                  ...[
                    { tr: "Sınır", en: "Limit" },
                    { tr: "Getirilen", en: "Found" },
                    { tr: "GPT’ye giren", en: "Included" },
                    { tr: "Dışarıda", en: "Omitted" },
                    { tr: "Kalan token", en: "Free tokens" },
                  ].map((label) => h("th", { scope: "col", text: T(label) })),
                ),
              ),
              h("tbody", {}, ...fixedRows),
            ),
          ),
        ),
        h(
          "ol",
          { class: "eb-hits" },
          ...selected.map((p, i) =>
            h("li", {
              "data-rag-fit": i < inputs.included.length ? "included" : p === rejected ? "cutoff" : "skipped",
              text: `${p.id} · ${T(p.title)} · ${T(
                i < inputs.included.length
                  ? { tr: "Modele verildi", en: "Sent to GPT" }
                  : p === rejected
                    ? {
                        tr: `Bu pasaj eklenseydi ${total} token gerekirdi. Sınır aşıldığı için burada durduk.`,
                        en: `Adding this passage would require ${total} tokens. The context limit stops us here.`,
                      }
                    : { tr: "Önceki pasaj sığmadığı için sıraya gelmedi.", en: "Skipped because an earlier passage did not fit." },
              )}`,
            }),
          ),
        ),
      );
      readouts[2].textContent = T({
        tr: `Aramadan · ${list(inputs.included)}. Doğrulanmış · ${list(goldInput)}.`,
        en: `Retrieved · ${list(inputs.included)}. Verified · ${list(goldInput)}.`,
      });
      readouts[3].textContent = T({ tr: "Üretiliyor…", en: "Generating…" });
      status.textContent = T({ tr: "Cevaplar hesaplanıyor…", en: "Computing the replies…" });
      stage(2);
      const noRetrieved = selected.length
        ? { tr: "İlk sıradaki pasaj kalan bağlam alanına sığmadı.", en: "The highest-ranked passage did not fit in the remaining context." }
        : { tr: "Bu koşul için arama sonuçlarında pasaj yok.", en: "Search returned no passages for this condition." };
      const noGold = gold
        ? { tr: "Doğrulanmış pasaj kalan bağlam alanına sığmadı.", en: "The verified passage did not fit in the remaining context." }
        : {
            tr: "Bu soruyu cevaplayan doğrulanmış bir pasaj yok. Bu koşulda üretim yapılmadı.",
            en: "There is no verified passage that answers this question. This condition was not run.",
          };
      const conditions = [
        { kind: "plain", prompt: inputs.plain, passages: [] },
        { kind: "retrieved", prompt: inputs.grounded, passages: inputs.included, missing: noRetrieved },
        { kind: "gold", prompt: inputs.oracle, passages: goldInput, missing: noGold },
      ] as const;
      const replies: HTMLElement[] = [];
      const comparisonRuns: CitationRun[] = [];
      for (const condition of conditions) {
        if (!condition.prompt && "missing" in condition) {
          replies.push(unavailable(condition.kind, condition.missing));
          continue;
        }
        if (!condition.prompt) continue;
        const answer = await runSliced(replySteps(m.w, condition.prompt, REPLY_TOKENS), isOutdated);
        if (isOutdated() || !answer) return;
        replies.push(panel(example.question.tr, condition.kind, condition.prompt, answer, m, condition.passages));
        if (condition.kind !== "plain") {
          comparisonRuns.push({
            kind: condition.kind,
            label: CONDITIONS[condition.kind],
            prompt: condition.prompt,
            passages: condition.passages,
            reply: m.tok.decode(answer.ids).trim(),
          });
        }
      }
      output.replaceChildren(...replies);
      if (comparisonRuns.length) {
        pointer.replaceChildren(citationLab(example.question.tr, comparisonRuns));
        pointer.hidden = false;
      }
      predictionNote.textContent = T({
        tr: `Üretimden önceki tahmininiz · ${T(chosen[1])}. Cevapları okuyup her birinin kaynakla durumunu belirleyin.`,
        en: `Your prediction before generation · ${T(chosen[1])}. Read the replies and assess each against its sources.`,
      });
      diagnosis.textContent = diagnose(gold, selected, inputs.included);
      sourceKey.hidden = !sentence;
      const omitted = selected.slice(inputs.included.length);
      status.textContent = omitted.length
        ? T({
            tr: `Bağlam sınırı nedeniyle dışarıda kalan pasajlar: ${list(omitted)}.`,
            en: `Passages left out because of the context limit: ${list(omitted)}.`,
          })
        : T({ tr: "Üretim tamamlandı.", en: "Generation complete." });
      readouts[3].textContent = T({ tr: "İncelemeye hazır", en: "Ready to check" });
      stage(3);
    } catch {
      if (isOutdated()) return;
      status.textContent = T({
        tr: "Model bu çalıştırmayı tamamlayamadı. Dilerseniz yeniden deneyin.",
        en: "The model could not complete this run. You can try again.",
      });
      readouts[3].textContent = T({ tr: "Yeniden denenebilir", en: "Retry available" });
    } finally {
      if (!isOutdated()) {
        setBusy(compare, false);
        prediction.disabled = false;
      }
    }
  }

  return { element, setRetrieved };
}
