import { runSliced } from "../../engines/run.ts";
import { loadPointerModel, POINTER_REPLY_TOKENS } from "../../engines/transformer/evidence-pointer.ts";
import { h } from "../../shared/core.js";
import { isBusy, setBusy } from "../../shared/ui.ts";
import { nf, T } from "../../shared/plots.ts";
import { CASES, goldPassage, PASSAGES, type RagExample } from "./cases.ts";
import { compareRetrievers, finishReply, loadWordVectors, type FinishRun, type SearchHit } from "./compare-retrievers.ts";

const names = {
  plain: { tr: "Kaynaksız GPT", en: "GPT without sources" },
  lexical: { tr: "Kelime araması · TF-IDF", en: "Word search · TF-IDF" },
  semantic: { tr: "Gömme araması · word2vec", en: "Embedding search · word2vec" },
};
const methods = ["lexical", "semantic"] as const;
const conditions = ["plain", ...methods] as const;
type Condition = (typeof conditions)[number];
const firstExample = 1; // The label question's first query retrieves different passages in the two methods.

interface Settings {
  example: number;
  query: string;
  k: number;
}
interface Experiment extends Settings {
  ranks: ReturnType<typeof compareRetrievers>;
  runs: Record<Condition, FinishRun>;
  observation: string;
  summarized: boolean;
}
const progress = {
  example: firstExample,
  query: CASES[firstExample].queries[0].tr,
  k: 1,
  ranks: null as ReturnType<typeof compareRetrievers> | null,
  last: null as Experiment | null,
};

// Keep each completed experiment separate from the editable search form. Only the
// completion flag goes to localStorage. Student queries and notes stay in this tab.
const experiments = new Map<string, Experiment>();
const key = ({ example, k, query }: Settings) => JSON.stringify([example, k, query]);

function experimentSummary(experiment: Experiment): string {
  const { query, k, ranks, runs, observation } = experiment;
  const item = CASES[experiment.example];
  const gold = item.goldEvidence;
  const none = T({ tr: "yok", en: "none" });
  const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id).join(", ") || none;
  return [
    T(item.question),
    `GPT · ${item.question.tr}\n${query} · k=${k}`,
    T({ tr: "Dersin kanıtı", en: "Reference evidence" }) +
      " · " +
      (gold ? `${gold.passageId}.${gold.sentenceIndex + 1} “${goldPassage(item)!.sentences[gold.sentenceIndex].tr}”` : none),
    ...conditions.map((condition) => {
      const { input, resolution, text } = runs[condition];
      const hits = condition === "plain" ? [] : ranks[condition];
      const ordered = hits.map(({ passage, score }) => `${passage.id} (${nf(score, 3)})`).join(" → ");
      const cited = resolution.sentence;
      const unavailable =
        resolution.kind === "abstention"
          ? T({ tr: "GPT çekimser kaldı", en: "GPT abstained" })
          : T({ tr: "Geçerli cümle seçilmedi", en: "No valid sentence selected" });
      return [
        `${T(names[condition])} · ${ids(input.included)}`,
        `${T({ tr: "Sıralı sonuçlar", en: "Ranked hits" })} · ${ordered || none}`,
        `${T({ tr: "GPT’nin okudukları", en: "Read by GPT" })} · ${ids(input.included)}`,
        `${T({ tr: "Bağlama sığmayanlar", en: "Outside the context window" })} · ${ids(input.omitted)}`,
        `${T({ tr: "Çıktı", en: "Output" })} · ${text || none}`,
        `${T({ tr: "Seçilen cümle", en: "Selected sentence" })} · ${cited ? `${cited.id} “${cited.text}”` : unavailable}`,
      ].join("\n");
    }),
    `${T({ tr: "Gözlem ve gerekçe", en: "Observation and rationale" })} · ${observation.trim()}`,
  ].join("\n\n");
}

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
  const previous = h("p", { class: "sub", "data-finish-previous": "", role: "status" });
  const restore = h("button", {
    type: "button",
    class: "btn small",
    text: T({ tr: "Son deneyin ayarlarına dön", en: "Restore last experiment settings" }),
  });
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
        tr: "Önce hangi aramanın ilgili pasajı bulacağını tahmin edin. İki yöntem aynı Türkçe pasajları sıralar. TF-IDF ortak kelimeleri, sayıları ve kimlikleri, word2vec ise bilinen kelime vektörlerinin ortalamasını kullanır.",
        en: "Predict which search will find the relevant passage. Both methods rank the same Turkish passages. TF-IDF uses shared terms, numbers and IDs. Word2vec averages the available word vectors.",
      }),
    }),
    h("strong", { text: T({ tr: "Dört değerlendirme ölçütü · her biri 1 puan", en: "Four assessment criteria · 1 point each" }) }),
    h(
      "ol",
      { class: "eb-hits" },
      ...[
        { tr: "Kanıtı gösterin veya neden yetersiz kaldığını açıklayın.", en: "Identify the evidence or explain why it is missing." },
        {
          tr: "Hangi pasajın bulunup hangisinin GPT’ye ulaştığını ayırın.",
          en: "Distinguish the passages retrieved from those GPT actually read.",
        },
        {
          tr: "Yanıtı kaynak cümlesiyle karşılaştırın. Sayı doğruysa bile nesne ve zaman uyuşuyor mu?",
          en: "Compare the answer with its cited sentence. Even if the number matches, do the object and time match?",
        },
        {
          tr: "Teşhisinizi sınamak için bir ayarı değiştirip ikinci bir deney önerin.",
          en: "Propose a second run that changes one setting to test your diagnosis.",
        },
      ].map((item) => h("li", { text: T(item) })),
    ),
    h("p", {
      class: "sub",
      text: T({
        tr: "Özeti hazırladığınızda yalnızca bu adımı tamamladığınız kaydedilir. Gerekçenizi bu ölçütlerle kendiniz veya eğitmeniniz değerlendirebilir.",
        en: "Preparing a summary records completion only. You or your instructor can evaluate your reasoning against these criteria.",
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
    h("div", { class: "eb-tools" }, previous, restore),
    replies,
    report,
    h("p", {
      class: "sub",
      text: T({
        tr: "İkinci turda yalnızca k değerini değiştirin. Etiket rengi örneğinde k=1 ile k=3 sonuçlarını karşılaştırın. Doğru pasajın sıralamaya girmesi GPT’nin onu okumasını garanti ediyor mu?",
        en: "Change only k for the second run. Compare k=1 with k=3 for Label colour. Does retrieving the relevant passage guarantee that GPT reads it?",
      }),
    }),
  );
  let revision = 0;
  const example = () => CASES[progress.example];

  function draw() {
    question.textContent = T(example().question);
    const ranks = progress.ranks;
    const last = progress.last;
    const runs = last?.runs;
    const stale = !!last && key(last) !== key(progress);
    previous.hidden = restore.hidden = !stale;
    previous.textContent = stale
      ? T({
          tr: `Aşağıdaki yanıtlar ve notunuz önceki deneye ait · ${T(CASES[last.example].question)} · “${last.query}” · k=${last.k}. Yeni üçlü üretim tamamlanana kadar korunurlar.`,
          en: `The replies and note below belong to the previous run · ${T(CASES[last.example].question)} · “${last.query}” · k=${last.k}. They remain until all three new replies are ready.`,
        })
      : "";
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
    note.value = last?.observation ?? "";
    save.toggleAttribute("disabled", !note.value.trim());
    summary.hidden = !last?.summarized;
    summary.value = last?.summarized ? experimentSummary(last) : "";
  }

  function reset() {
    revision++;
    const completed = experiments.get(key(progress));
    if (completed) progress.last = completed;
    progress.ranks = completed?.ranks ?? null;
    status.textContent = "";
    setBusy(submit, false);
    setBusy(generate, false);
    draw();
  }

  restore.addEventListener("click", () => {
    const last = progress.last;
    if (!last) return;
    picker.value = String((progress.example = last.example));
    query.value = progress.query = last.query;
    limit.value = String((progress.k = last.k));
    reset();
    query.focus();
  });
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
    if (isBusy(submit) || !progress.query.trim()) return;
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
    if (!ranks || isBusy(generate) || isBusy(submit)) return;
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
      const former = experiments.get(key(progress));
      progress.last = {
        example: progress.example,
        k: progress.k,
        query: progress.query,
        ranks,
        runs: { plain, lexical, semantic },
        observation: former?.observation ?? "",
        summarized: former?.summarized ?? false,
      };
      experiments.set(key(progress), progress.last);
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
    if (!progress.last) return;
    progress.last.observation = note.value;
    progress.last.summarized = false;
    save.toggleAttribute("disabled", !note.value.trim());
    summary.hidden = true;
    summary.value = "";
  });
  save.addEventListener("click", () => {
    if (!progress.last || !note.value.trim()) return;
    summary.value = experimentSummary(progress.last);
    progress.last.summarized = true;
    summary.hidden = false;
    try {
      localStorage.setItem("rag-finish-v1", "1");
    } catch {
      // Storage may be disabled for local files. The summary remains usable.
    }
    summary.focus();
    summary.select();
  });
  draw();
  return element;
}
