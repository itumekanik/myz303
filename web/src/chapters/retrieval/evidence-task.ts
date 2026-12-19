import { loadCorpus } from "../../engines/text/corpus.ts";
import { paragraphs, words, type Lang } from "../../engines/text/text.ts";
import { search, TfIdf } from "../../engines/text/tfidf.ts";
import { takeClaimTransfer } from "../../shared/claim-transfer.ts";
import { h } from "../../shared/core.js";
import { nf, T } from "../../shared/plots.ts";
import { contributions, findEntries, glossary } from "../../engines/text/civil.ts";
import { pilotReceipt } from "./pilot-receipt.ts";

interface PassageHit {
  source: string;
  text: string;
  score?: number;
}

const transfer = takeClaimTransfer();
const state = {
  claim: transfer?.claim ?? "",
  query: transfer?.claim || transfer?.question || "",
  language: "tr" as Lang,
  enhanced: true,
  terms: [] as ReturnType<typeof contributions>,
  issued: "",
  source: "",
  quote: "",
  verdict: "",
  saved: "",
  hits: [] as PassageHit[],
  searching: false,
  failed: false,
};
const verdicts = {
  supports: { tr: "Kaynak iddiayı destekliyor", en: "The source supports the claim" },
  contradicts: { tr: "Kaynak iddiayla çelişiyor", en: "The source contradicts the claim" },
  insufficient: { tr: "Eldeki kaynaklar yetersiz", en: "The available sources are insufficient" },
};
let corpusPromise: ReturnType<typeof loadCorpus> | undefined;
const indexes = new Map<Lang, Promise<Awaited<ReturnType<typeof indexFor>>>>();
let refreshResults: (() => void) | undefined;

async function indexFor(language: Lang) {
  corpusPromise ??= loadCorpus().catch((error: unknown) => {
    corpusPromise = undefined;
    throw error;
  });
  const corpus = await corpusPromise;
  const docs = language === "tr" ? corpus.docs : corpus.english;
  const parts = paragraphs(docs);
  const vocab = parts.map(({ words }) => words);
  const tfidf = new TfIdf(vocab);
  return { tfidf, matrix: tfidf.matrix(vocab), docs, parts, index: glossary(docs) };
}

async function lookUp() {
  const query = state.query.trim();
  if (!query || state.searching) return;
  const language = state.language;
  const enhanced = state.enhanced;
  state.terms = [];
  state.issued = query;
  state.searching = true;
  state.failed = false;
  state.hits = [];
  refreshResults?.();
  try {
    let pending = indexes.get(language);
    if (!pending) {
      pending = indexFor(language).catch((error: unknown) => {
        indexes.delete(language);
        throw error;
      });
      indexes.set(language, pending);
    }
    const { tfidf, matrix, docs, parts, index } = await pending;
    const tokens = words(query, language);
    const hits = search(matrix, tfidf.vector(tokens), 3).filter((hit) => hit.score > 0);
    state.terms = contributions(tfidf, matrix, tokens, hits[0]?.row);
    const headings = enhanced
      ? findEntries(index, query)
          .slice(0, 2)
          .map(({ entry }) => ({ source: entry.term + " · " + entry.source, text: entry.passage }))
      : [];
    state.hits = [
      ...headings,
      ...hits.map(({ row, score }) => {
        const { doc, text } = parts[row];
        return { source: docs[doc].title + " · " + docs[doc].file, text, score };
      }),
    ].slice(0, 3);
  } catch {
    state.failed = true;
  } finally {
    state.searching = false;
    refreshResults?.();
  }
}

export function evidenceTask(): HTMLElement {
  const showPilot = Boolean(transfer?.pilot) || new URLSearchParams(location.search).get("pilot") === "1";
  const pilot = showPilot ? pilotReceipt(transfer?.pilot ?? { startedAt: Date.now(), chatAt: Date.now(), evidenceAt: Date.now() }) : null;
  const field = (key: "claim" | "query" | "source" | "quote", label: string, max: number, rows?: number) => {
    const id = "rr-claim-" + key;
    const input = h(rows ? "textarea" : "input", { class: rows ? "eb-text" : "eb-input eb-wide", id, maxlength: max, rows }) as
      HTMLInputElement | HTMLTextAreaElement;
    input.value = state[key];
    input.addEventListener("input", () => {
      state[key] = input.value;
      input.setCustomValidity("");
      if (key !== "query") {
        state.saved = "";
        showVerdict();
      }
    });
    return { input, label: h("label", { class: "eb-rows", for: id }, h("span", { text: label }), input) };
  };
  const claim = field("claim", T({ tr: "Denetlenecek iddia", en: "Claim to check" }), 420, 2);
  const query = field("query", T({ tr: "Ders derlemi sorgusu", en: "Course corpus query" }), 420);
  const source = field("source", T({ tr: "Kaynak adı veya belge adresi", en: "Source name or document address" }), 220);
  const quote = field("quote", T({ tr: "Kanıt cümlesi veya kısa alıntı", en: "Evidence sentence or short quotation" }), 1400, 3);
  const results = h("div", { id: "rr-claim-results", class: "eb-rows" });
  const status = h("p", { role: "status", class: "sub" });
  const feedback = h("p", { id: "rr-claim-feedback", role: "status", class: "rq-readout" });
  const submit = h("button", {
    type: "submit",
    class: "btn small",
    text: T({ tr: "Derlemde ara", en: "Search the corpus" }),
  }) as HTMLButtonElement;

  function showVerdict() {
    feedback.hidden = !state.saved;
    feedback.textContent = state.saved
      ? T({
          tr: `Değerlendirmeniz · ${T(verdicts[state.saved as keyof typeof verdicts])}${state.source ? " · " + state.source : ""}`,
          en: `Your assessment · ${T(verdicts[state.saved as keyof typeof verdicts])}${state.source ? " · " + state.source : ""}`,
        })
      : "";
  }

  function selectHit(hit: PassageHit) {
    state.source = hit.source.slice(0, 220);
    state.quote = hit.text.length <= 1400 ? hit.text : "";
    state.saved = "";
    source.input.value = state.source;
    quote.input.value = state.quote;
    source.input.setCustomValidity("");
    quote.input.setCustomValidity("");
    showVerdict();
    quote.input.focus();
  }

  function showResults() {
    submit.setAttribute("aria-disabled", String(state.searching));
    sourceLang.disabled = state.searching;
    mode.disabled = state.searching || state.language === "en";
    status.textContent = state.searching
      ? T({ tr: "Ders derlemi aranıyor…", en: "Searching the course corpus…" })
      : state.failed
        ? T({
            tr: "Derlem okunamadı. Yeniden arayabilir veya kendi kaynağınızı ekleyebilirsiniz.",
            en: "The corpus could not be read. Retry or add a source of your own.",
          })
        : state.issued
          ? T({
              tr: `“${state.issued}” sorgusunda ${state.hits.length} sonuç. Sayısal puan ham TF-IDF benzerliğidir.`,
              en: `${state.hits.length} results for “${state.issued}”. Numeric scores are raw TF-IDF similarities.`,
            })
          : "";
    const previews = state.hits.map((hit) => {
      const select = h("button", {
        type: "button",
        class: "btn small",
        text: T({ tr: "Bu kaynağı kanıt alanına al", en: "Use this source in the evidence field" }),
      });
      select.addEventListener("click", () => selectHit(hit));
      return h(
        "details",
        {},
        h("summary", { text: hit.source + " · " + (hit.score === undefined ? T({ tr: "Terim", en: "Term" }) : nf(hit.score, 3)) }),
        h("p", { class: "tf-text", text: hit.text }),
        h("p", {
          class: "sub",
          text: T({
            tr: "İddiayla doğrudan ilgili cümleyi seçin. Belgenin başlığı veya benzerlik puanı tek başına kanıt sağlamaz.",
            en: "Identify the sentence that addresses the claim directly. A document title or similarity score alone does not provide evidence.",
          }),
        }),
        select,
      );
    });
    results.replaceChildren(...previews);
    if (state.terms.length)
      results.append(
        h(
          "details",
          { id: "rr-contributions" },
          h("summary", {
            text: T({ tr: "Ham TF-IDF · İlk paragrafın puanı nasıl oluştu?", en: "Raw TF-IDF · What made up the top paragraph’s score?" }),
          }),
          h("p", {
            class: "sub",
            text: T({
              tr: "df, kelimeyi içeren paragraf sayısıdır. df = 0 olan kelime aramada yoktur. Her katkı, birim uzunluğa indirgenmiş sorgu ve paragraf ağırlıklarının çarpımıdır. Katkılar toplanınca benzerlik çıkar.",
              en: "df counts paragraphs containing a word. df = 0 means out of vocabulary. Multiply each normalized query weight by the paragraph weight. Summing the products gives cosine similarity.",
            }),
          }),
          ...state.terms.map(({ word, df, value, product }) =>
            h("p", {
              text:
                word + " · df = " + df + " · q = " + nf(value, 3) + " · " + T({ tr: "katkı", en: "contribution" }) + " = " + nf(product, 4),
            }),
          ),
        ),
      );
  }

  const sourceLang = h(
    "select",
    { class: "eb-input", id: "rr-claim-language" },
    ...["tr", "en"].map((value) => h("option", { value, selected: value === state.language, text: value === "tr" ? "Türkçe" : "English" })),
  ) as HTMLSelectElement;
  const mode = h("input", { type: "checkbox", checked: state.enhanced && state.language === "tr", id: "rr-enhanced" }) as HTMLInputElement;
  const reset = () => {
    state.issued = "";
    state.failed = false;
    state.hits = [];
    state.terms = [];
    showResults();
  };
  sourceLang.addEventListener("change", () => {
    state.language = sourceLang.value === "en" ? "en" : "tr";
    mode.checked = state.language === "tr" && state.enhanced;
    reset();
  });
  mode.addEventListener("change", () => {
    state.enhanced = mode.checked;
    reset();
  });
  const lookup = h(
    "form",
    { class: "eb-rows" },
    query.label,
    h(
      "div",
      { class: "eb-tools" },
      h("label", { for: sourceLang.id }, T({ tr: "Derlem dili", en: "Corpus language" }), sourceLang),
      h(
        "label",
        { class: "eb-check" },
        mode,
        T({ tr: "Türkçe terimleri TF-IDF önüne al", en: "Put Turkish glossary matches ahead of TF-IDF" }),
      ),
      submit,
    ),
  ) as HTMLFormElement;
  query.input.required = true;
  lookup.addEventListener("submit", (event) => {
    event.preventDefault();
    void lookUp();
  });

  const assessment = h(
    "form",
    { class: "eb-rows" },
    source.label,
    quote.label,
    h(
      "fieldset",
      { class: "eb-rows" },
      h("legend", { text: T({ tr: "Alıntı, iddia hakkında ne gösteriyor?", en: "What does the quotation show about the claim?" }) }),
      ...Object.entries(verdicts).map(([value, label]) => {
        const input = h("input", { type: "radio", name: "rr-claim-verdict", value, required: true, checked: state.verdict === value });
        return h("label", { class: "eb-check" }, input, T(label));
      }),
    ),
    h(
      "div",
      { class: "eb-tools" },
      h("button", { type: "submit", class: "btn", text: T({ tr: "Değerlendirmemi göster", en: "Show my assessment" }) }),
    ),
    feedback,
  ) as HTMLFormElement;
  assessment.addEventListener("change", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.name !== "rr-claim-verdict") return;
    state.verdict = input.value;
    state.saved = "";
    source.input.setCustomValidity("");
    quote.input.setCustomValidity("");
    showVerdict();
  });
  assessment.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!state.claim.trim()) {
      claim.input.setCustomValidity(
        T({ tr: "Önce incelemek istediğiniz iddiayı yazın.", en: "Enter the claim you want to examine first." }),
      );
      claim.input.reportValidity();
      return;
    }
    if (state.verdict !== "insufficient" && (!state.source.trim() || !state.quote.trim())) {
      const missing = !state.source.trim() ? source.input : quote.input;
      missing.setCustomValidity(
        T({ tr: "Bu değerlendirme için kaynak ve alıntı ekleyin.", en: "Add both a source and a quotation for this assessment." }),
      );
      missing.reportValidity();
      return;
    }
    state.saved = state.verdict;
    showVerdict();
    pilot?.markChecked(verdicts[state.verdict as keyof typeof verdicts]);
  });

  refreshResults = showResults;
  showVerdict();
  showResults();
  return h(
    "article",
    { class: "card eb-card", id: "rr-claim" },
    h("h2", { text: T({ tr: "Kapanış görevi · Kendi iddianızı sınayın", en: "Exit task · Check your own claim" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Sohbet cevabından tek bir iddia seçin. Ders derleminde bir pasaj bulun veya kendi kaynağınızı ekleyin. Alıntıyla iddia arasındaki ilişkiyi siz değerlendirirsiniz.",
        en: "Choose one claim from a chat answer. Find a passage in the course corpus or add your own source. You decide how the quotation relates to the claim.",
      }),
    }),
    transfer?.question
      ? h("p", { class: "in-model", text: `${T({ tr: "Sohbetteki soru", en: "Question from Chat" })} · ${transfer.question}` })
      : null,
    transfer?.reason
      ? h("p", {
          class: "rq-readout",
          text: T({
            tr: "Henüz bir iddia yazmadan bu alana geçtiniz. İlk soruyu araştırın; belgeden yeni bir iddia çıkarabiliyorsanız aşağıda sınayın.",
            en: "You completed the handoff without a claim. Search the original question and optionally check a new claim from a source.",
          }),
        })
      : null,
    claim.label,
    lookup,
    status,
    results,
    assessment,
    pilot?.element ?? null,
  );
}
