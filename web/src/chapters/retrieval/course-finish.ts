import { runSliced } from "../../engines/run.ts";
import { loadPointerModel, POINTER_REPLY_TOKENS } from "../../engines/transformer/evidence-pointer.ts";
import { h } from "../../shared/core.js";
import { isBusy, setBusy } from "../../shared/ui.ts";
import { nf, T } from "../../shared/plots.ts";
import { CASES, PASSAGES, type RagExample } from "./cases.ts";
import { compareRetrievers, finishReply, loadWordVectors, type FinishRun, type SearchHit } from "./compare-retrievers.ts";

const names = {
  plain: { tr: "Kaynaksız GPT", en: "GPT without sources" },
  lexical: { tr: "Sözcük araması · TF-IDF", en: "Word search · TF-IDF" },
  semantic: { tr: "Gömme araması · word2vec", en: "Embedding search · word2vec" },
};
const methods = ["lexical", "semantic"] as const;
const conditions = ["plain", ...methods] as const;
type Condition = (typeof conditions)[number];
const firstExample = 1; // The label question's first query retrieves different passages in the two methods.

const progress = {
  example: firstExample,
  query: CASES[firstExample].queries[0].tr,
  k: 1,
  ranks: null as ReturnType<typeof compareRetrievers> | null,
  runs: null as Record<Condition, FinishRun> | null,
  observation: "",
};

function ranking(example: RagExample, hits: readonly SearchHit[], method: (typeof methods)[number]): HTMLElement {
  const expected = example.goldEvidence?.passageId;
  const found = expected ? hits.some(({ passage }) => passage.id === expected) : null;
  return h(
    "section",
    { class: "rag-response", "data-finish-ranking": method },
    h("h4", { text: T(names[method]) }),
    h("p", {
      class: "sub",
      "data-finish-recalled": found === null ? "no-key" : String(found),
      text: T(
        !expected
          ? { tr: "Bu pasaj kümesinde soruya cevap veren bir kayıt yok.", en: "No record in this passage set answers the question." }
          : found
            ? { tr: `Beklenen ${expected} pasajı bulundu.`, en: `The expected passage ${expected} was retrieved.` }
            : { tr: `Beklenen ${expected} pasajı bulunamadı.`, en: `The expected passage ${expected} was not retrieved.` },
      ),
    }),
    hits.length
      ? h(
          "ol",
          { class: "eb-hits" },
          ...hits.map(({ passage, score }) =>
            h(
              "li",
              {},
              h("strong", { text: `${passage.id} · ${T(passage.title)} · ${nf(score, 3)}` }),
              h("p", { class: "sub", text: T(passage.text) }),
            ),
          ),
        )
      : h("p", { class: "sub", text: T({ tr: "Pozitif benzerlikte sonuç yok.", en: "No result has positive similarity." }) }),
  );
}

function replyCard(run: FinishRun, condition: Condition): HTMLElement {
  const sentence = run.resolution.sentence;
  return h(
    "section",
    { class: "rag-response", "data-finish-reply": condition },
    h("h4", { text: T(names[condition]) }),
    h("p", { class: "tf-text", lang: "tr", text: run.text }),
    h("p", {
      class: "sub",
      text: T({
        tr: `GPT’nin okuduğu pasajlar · ${run.input.included.map(({ id }) => id).join(", ") || "yok"}`,
        en: `Passages read by GPT · ${run.input.included.map(({ id }) => id).join(", ") || "none"}`,
      }),
    }),
    run.input.omitted.length
      ? h("p", {
          class: "sub",
          "data-finish-omitted": "",
          text: T({
            tr: `Bağlam bütçesi nedeniyle gönderilmeyen pasajlar · ${run.input.omitted.map(({ id }) => id).join(", ")}`,
            en: `Passages left out by the context budget · ${run.input.omitted.map(({ id }) => id).join(", ")}`,
          }),
        })
      : null,
    sentence ? h("blockquote", { class: "tf-text", lang: "tr", text: `${sentence.id} · ${sentence.text}` }) : null,
    h(
      "details",
      {},
      h("summary", { text: T({ tr: "GPT’nin aldığı girdi", en: "Exact GPT input" }) }),
      h("pre", { class: "rag-prompt", lang: "tr", text: run.input.prompt.text }),
    ),
  );
}

export function courseFinish(): HTMLElement {
  const picker = h(
    "select",
    { class: "eb-input", id: "rr-finish-case" },
    ...CASES.map((item, index) => h("option", { value: String(index), text: T(item.title) })),
  ) as HTMLSelectElement;
  picker.value = String(progress.example);
  const query = h("input", {
    class: "eb-input eb-wide",
    id: "rr-finish-query",
    value: progress.query,
    maxlength: 180,
    required: true,
    lang: "tr",
  }) as HTMLInputElement;
  const limit = h(
    "select",
    { class: "eb-input", id: "rr-finish-k" },
    ...[1, 2, 3].map((k) => h("option", { value: String(k), text: String(k) })),
  ) as HTMLSelectElement;
  limit.value = String(progress.k);
  const submit = h("button", {
    class: "btn primary",
    type: "submit",
    text: T({ tr: "İki aramayı karşılaştır", en: "Compare both searches" }),
  }) as HTMLButtonElement;
  const generate = h("button", {
    class: "btn small",
    type: "button",
    text: T({ tr: "Aynı GPT’yi üç koşulda çalıştır", en: "Run the same GPT in all three conditions" }),
  }) as HTMLButtonElement;
  const question = h("p", { class: "eb-intro" });
  const status = h("p", { class: "sub", role: "status" });
  const covered = h("p", { class: "sub" });
  const rankings = h("div", { class: "rag-responses" });
  const replies = h("div", { class: "rag-responses" });
  const note = h("textarea", { class: "eb-text", id: "rr-finish-observation", rows: 3, maxlength: 650 }) as HTMLTextAreaElement;
  note.value = progress.observation;
  const save = h("button", {
    type: "button",
    class: "btn small",
    text: T({ tr: "Deney özetimi hazırla", en: "Prepare my experiment summary" }),
  });
  const summary = h("textarea", {
    class: "eb-text",
    readonly: true,
    rows: 8,
    "aria-label": T({ tr: "Deney özeti", en: "Experiment summary" }),
  }) as HTMLTextAreaElement;
  const report = h(
    "div",
    { class: "eb-rows", hidden: true },
    h("label", {
      for: note.id,
      text: T({
        tr: "Bir gözlem yazın. İlgili kaydı hangi arama getirdi? GPT onu okudu mu ve nasıl kullandı? Kaynak yetersiz kaldıysa nedenini belirtin.",
        en: "Write one observation. Which search found a relevant passage? Did GPT read it, and how did it use it? Explain if the sources were insufficient.",
      }),
    }),
    note,
    h("div", { class: "eb-tools" }, save),
    summary,
  );
  const element = h(
    "section",
    { class: "card eb-card rag-pointer", id: "rr-course-finish" },
    h("h2", { text: T({ tr: "Bitirme deneyi", en: "Final experiment" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Önce hangi aramanın ilgili pasajı bulacağını tahmin edin. İki yöntem aynı Türkçe pasajları sıralar. TF-IDF ortak kelimeleri, word2vec mevcut kelime vektörlerinin ortalamasını kullanır.",
        en: "Predict which search will find the relevant passage. Both methods rank the same Turkish passages. TF-IDF uses shared words and word2vec averages the available word vectors.",
      }),
    }),
    h("div", { class: "eb-tools" }, h("label", { for: picker.id, text: T({ tr: "Soru", en: "Question" }) }), picker),
    question,
    h(
      "form",
      { class: "eb-tools" },
      h("label", { for: query.id, text: T({ tr: "Türkçe arama sorgusu", en: "Turkish search query" }) }),
      query,
      h("label", { for: limit.id, text: T({ tr: "En çok pasaj (k)", en: "Maximum passages (k)" }) }),
      limit,
      submit,
    ),
    status,
    covered,
    rankings,
    h("div", { class: "eb-tools" }, generate),
    replies,
    report,
  );
  let revision = 0;
  const example = () => CASES[progress.example];

  function draw() {
    question.textContent = T(example().question);
    const ranks = progress.ranks;
    const runs = progress.runs;
    covered.textContent = ranks
      ? T({
          tr: `Gömme hesabına giren kelimeler · ${ranks.covered.join(", ") || "yok"}`,
          en: `Words used by the embedding · ${ranks.covered.join(", ") || "none"}`,
        })
      : "";
    rankings.replaceChildren(...(ranks ? methods.map((method) => ranking(example(), ranks[method], method)) : []));
    generate.hidden = !ranks;
    replies.replaceChildren(...(runs ? conditions.map((condition) => replyCard(runs[condition], condition)) : []));
    report.hidden = !runs;
    save.toggleAttribute("disabled", !progress.observation.trim());
    summary.hidden = true;
  }

  function reset() {
    revision++;
    progress.ranks = progress.runs = null;
    progress.observation = "";
    note.value = "";
    status.textContent = "";
    setBusy(submit, false);
    setBusy(generate, false);
    draw();
  }

  picker.addEventListener("change", () => {
    progress.example = Number(picker.value);
    query.value = progress.query = example().queries[0].tr;
    reset();
  });
  query.addEventListener("input", () => {
    progress.query = query.value;
    reset();
  });
  limit.addEventListener("change", () => {
    progress.k = Number(limit.value);
    reset();
  });
  element.querySelector("form")!.addEventListener("submit", async (event: Event) => {
    event.preventDefault();
    if (isBusy(submit)) return;
    const request = ++revision;
    const cancelled = () => request !== revision || !element.isConnected;
    setBusy(submit, true);
    status.textContent = T({ tr: "Aramalar hazırlanıyor…", en: "Preparing both searches…" });
    try {
      const model = await loadWordVectors();
      if (cancelled()) return;
      progress.ranks = compareRetrievers(example().passages ?? PASSAGES, progress.query, progress.k, model);
      draw();
      status.textContent = T({ tr: "İki aramanın sonuçları hazır.", en: "Both search results are ready." });
    } catch {
      if (!cancelled()) status.textContent = T({ tr: "Arama hazırlanamadı. Tekrar deneyin.", en: "Search could not start. Try again." });
    } finally {
      if (!cancelled()) setBusy(submit, false);
    }
  });
  generate.addEventListener("click", async () => {
    const ranks = progress.ranks;
    if (!ranks || isBusy(generate)) return;
    const request = ++revision;
    const cancelled = () => request !== revision || !element.isConnected;
    setBusy(submit, true);
    setBusy(generate, true);
    status.textContent = T({ tr: "GPT üç koşulda çalışıyor…", en: "GPT is running in three conditions…" });
    try {
      const { model } = await loadPointerModel();
      if (cancelled()) return;
      const question = example().question.tr;
      const plain = await runSliced(finishReply(model, question, []), cancelled);
      if (cancelled()) return;
      const lexical = await runSliced(finishReply(model, question, ranks.lexical), cancelled);
      if (cancelled()) return;
      const semantic = await runSliced(finishReply(model, question, ranks.semantic), cancelled);
      if (cancelled()) return;
      if (!plain || !lexical || !semantic) throw new Error("Reply unavailable");
      progress.runs = { plain, lexical, semantic };
      draw();
      status.textContent = T({
        tr: `Üç koşulda da aynı GPT ve ${POINTER_REPLY_TOKENS} token bütçesi kullanıldı.`,
        en: `All three conditions used the same GPT and a ${POINTER_REPLY_TOKENS}-token budget.`,
      });
    } catch {
      if (!cancelled()) status.textContent = T({ tr: "GPT çalıştırılamadı. Tekrar deneyin.", en: "GPT could not run. Try again." });
    } finally {
      if (!cancelled()) {
        setBusy(submit, false);
        setBusy(generate, false);
      }
    }
  });
  note.addEventListener("input", () => {
    progress.observation = note.value;
    save.toggleAttribute("disabled", !note.value.trim());
    summary.hidden = true;
  });
  save.addEventListener("click", () => {
    const runs = progress.runs;
    if (!runs || !note.value.trim()) return;
    summary.value = [
      T(example().question),
      `${progress.query} · k=${progress.k}`,
      ...conditions.map((id) => `${T(names[id])} · ${runs[id].input.included.map(({ id }) => id).join(", ") || "—"}\n${runs[id].text}`),
      note.value.trim(),
    ].join("\n\n");
    summary.hidden = false;
    summary.focus();
    summary.select();
  });
  draw();
  return element;
}
