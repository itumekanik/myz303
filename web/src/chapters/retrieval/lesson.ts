import { h } from "../../shared/core.js";
import { TABS } from "../../shared/page.ts";
import { button, nf, T } from "../../shared/plots.ts";
import type { Lang } from "../../engines/text/text.ts";
import { keepFocus } from "../../shared/ui.ts";
import type { Text } from "../../shared/chapters.ts";
import { CASES, PASSAGES, retrievalTokens, retrieve } from "./cases.ts";
import { courseFinish } from "./course-finish.ts";
import { evidenceTask } from "./evidence-task.ts";
import { civilPanel } from "../../shared/civil-qa.ts";
import { generationCard } from "./generation.ts";
import { sourceConflictLab } from "./source-conflict-lab.ts";
import { sourceContrastLab } from "./source-contrast-lab.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  play: { tab: "#tab-play", panel: "#panel-play", hash: "#deneme" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

const state = {
  example: 0,
  limit: 1,
  query: CASES[0].queries[0] as Text | string,
  source: "tr" as Lang,
  draft: null as string | null,
  checked: null as string | null,
};

function theory(panel: HTMLElement): void {
  panel.replaceChildren(
    h(
      "article",
      { class: "card eb-card" },
      h("h2", { text: T({ tr: "Benzer metin ne zaman kanıttır?", en: "When is a similar passage evidence?" }) }),
      h("p", {
        class: "eb-intro",
        text: T({
          tr: "“K-17 ikinci okumada ne kadar yer değiştirdi?” Saha özetinde ikinci okumanın planlandığını görüyorsunuz. Ölçümün yapıldığını ya da sonucu buradan öğrenebilir misiniz? Bir belge soruyla aynı kelimeleri içerse bile cevabı vermeyebilir.",
          en: "“How far did K-17 move at the second reading?” A field summary says a second reading was planned. Can you tell whether it took place or what the result was? A document can share words with the question and still leave it unanswered.",
        }),
      }),
      h("p", {
        class: "sub",
        text: T({
          tr: "RAG (getirim destekli üretim) önce ilgili metinleri arar, sonra bulunan metinleri soruyla birlikte modele verir. Bu deneyde modelin ağırlıkları sabit kalır. Değişen şey, modelin cevabı yazarken okuyabildiği metindir.",
          en: "Retrieval-augmented generation (RAG) searches for relevant passages, then gives them to the model alongside the question. In this experiment the model weights stay fixed. What changes is the text available to the model when it writes its reply.",
        }),
      }),
      h(
        "ol",
        { class: "eb-hits" },
        h("li", {
          text: T({
            tr: "Önce “K-17 saha özeti” sorgusunun getirdiği pasajı okuyun. Ardından “ikinci okumada yer değiştirdi” sorgusunu seçin. Soru aynı kaldı. Hangi pasaj değişti?",
            en: "Read the passage found for “K-17 field summary”. Then select “moved at the second reading”. The question stayed the same. Which passage changed?",
          }),
        }),
        h("li", {
          text: T({
            tr: "Cevap için aynı numuneyi, okuma sırasını, sayıyı ve birimi birlikte arayın. k, aramanın getirebileceği en fazla pasaj sayısıdır. Modelin okuyabileceği alan dolarsa bazı pasajlar dışarıda kalır.",
            en: "Look for the sample ID, reading number, value and unit together. The search retrieves at most k passages. Some may be left out if the model’s context window fills up.",
          }),
        }),
        h("li", {
          text: T({
            tr: "Aynı asistanı önce kaynaksız, sonra bulunan pasajlarla, ardından doğru pasaj doğrudan verilerek çalıştırın. Doğru pasajı okuduğunda cevabı düzeltebiliyor mu?",
            en: "Run the same assistant without sources, with retrieved passages, and with the known relevant passage supplied directly. Can it correct the answer when it reads the right source?",
          }),
        }),
      ),
      h("p", {
        class: "eb-intro",
        text: T({
          tr: "Yanıt hatalıysa önce ölçümün belgelerde olup olmadığını kontrol edin. Varsa aramanın o belgeyi bulup bulmadığına, ardından modelin gördüğü tam girdiye bakın. Doğru satır girdide olduğu hâlde model sayıyı yanlış aktarabilir.",
          en: "If an answer is wrong, first check whether the measurement exists in the documents. If so, see whether search found it, then check the exact model input. Even with the right sentence in view, the model can misreport the value.",
        }),
      }),
      h(
        "p",
        { class: "sub" },
        T({
          tr: "Bir kodlayıcının ürettiği gömmeler de belge dizininde kullanılabilir. Bu deney, sözcük ağırlıklarına dayanan TF-IDF ile arama yapıyor.",
          en: "A document index can also use embeddings from an encoder. This lab searches with TF-IDF word weights.",
        }),
        " ",
        h("a", {
          href: "transformer.html#teori/gt-family",
          text: T({ tr: "Kodlayıcı ve kod çözücü", en: "Encoders and decoders" }),
        }),
      ),
      h(
        "p",
        { class: "sub" },
        T({
          tr: "Lewis ve çalışma arkadaşlarının 2020 çalışması, bir belge dizinini sinir ağıyla metin üretimine bağlayan bir RAG örneğidir.",
          en: "Lewis and colleagues’ 2020 paper describes a RAG system linking a document index to a neural text generator.",
        }),
        " ",
        h("a", {
          href: "https://arxiv.org/abs/2005.11401",
          text: T({ tr: "Özgün çalışma", en: "Original paper" }),
        }),
      ),
      h(
        "div",
        { class: "eb-tools" },
        h("a", {
          href: "#deneme",
          class: "btn primary",
          "data-go": "play",
          text: T({ tr: "Kaynağı deneyin", en: "Try the evidence lab" }),
        }),
        h("a", {
          href: "#deneme/rr-source-contrast",
          "data-go": "play:rr-source-contrast",
          text: T({ tr: "Kaynakta bir kelimeyi değiştirin", en: "Change one word in the source" }),
        }),
        h("a", {
          href: "#deneme/rr-source-conflict",
          "data-go": "play:rr-source-conflict",
          text: T({ tr: "Çelişen kayıtları karşılaştırın", en: "Compare conflicting records" }),
        }),
      ),
    ),
  );
}

function play(panel: HTMLElement): void {
  const example = CASES[state.example];
  const chooseExample = (index: number) => {
    state.example = index;
    state.query = CASES[index].queries[0];
    state.source = "tr";
    state.draft = null;
    state.checked = null;
    play(panel);
  };
  const scenarios = h(
    "select",
    { class: "eb-input", id: "rr-case" },
    ...CASES.map((c, i) => h("option", { value: String(i), text: T(c.title) })),
  ) as HTMLSelectElement;
  scenarios.value = String(state.example);
  scenarios.addEventListener("change", () => chooseExample(Number(scenarios.value)));
  const workedExamples = CASES.flatMap((item, index) => {
    if (!item.worked) return [];
    const action = button(T(item.title), () => chooseExample(index), "btn small");
    action.setAttribute("aria-pressed", String(index === state.example));
    return [action];
  });
  const pointerExample = CASES.findIndex(({ pointerWorked }) => pointerWorked);
  const pointerExampleLink = button(
    T({ tr: "Cümle kimliği örneği · Montaj kaydı", en: "Sentence-ID example · Assembly record" }),
    () => chooseExample(pointerExample),
    "btn small",
  );
  pointerExampleLink.setAttribute("aria-pressed", String(pointerExample === state.example));
  pointerExampleLink.id = "rr-pointer-example";

  const query = h("input", { type: "search", class: "eb-input eb-wide", id: "rr-query" }) as HTMLInputElement;
  const limit = h(
    "select",
    { class: "eb-input", id: "rr-limit" },
    ...[1, 2, 3].map((n) => h("option", { value: String(n), text: String(n) })),
  ) as HTMLSelectElement;
  limit.value = String(state.limit);
  const source = h(
    "select",
    { class: "eb-input", id: "rr-source-lang" },
    h("option", { value: "tr", text: "Türkçe" }),
    h("option", { value: "en", text: "English" }),
  ) as HTMLSelectElement;
  source.value = state.source;
  // Show the exact words being scored, even when the interface uses the other language.
  const issued = () => (typeof state.query === "string" ? state.query : state.query[state.source]);
  query.value = state.draft ?? issued();
  query.addEventListener("input", () => (state.draft = query.value));
  const results = h("div", { class: "card eb-card", id: "rr-results" });
  const generation = generationCard(example);

  const draw = () => {
    const actualQuery = issued();
    const ranking = retrieve(state.source, actualQuery, 3, example.passages);
    const found = ranking.slice(0, state.limit);
    const collection = example.passages ?? PASSAGES;
    const terms = retrievalTokens(actualQuery, state.source);
    const counts = [...new Set(terms)].map((term) => {
      const df = collection.filter((p) =>
        retrievalTokens(`${p.title[state.source]} ${p.text[state.source]}`, state.source).includes(term),
      ).length;
      return { term, df };
    });
    const evidence = found.find(({ passage }) => passage.id === example.evidence)?.passage;
    const contradiction = found.find(({ passage }) => passage.id === example.contradiction)?.passage;
    const expectation = evidence?.id ?? (contradiction ? `against-${contradiction.id}` : "none");
    generation.setRetrieved(
      actualQuery,
      found.map(({ passage }) => passage),
      ranking.map(({ passage }) => passage),
    );
    const form = h("form", { class: "eb-rows" }) as HTMLFormElement;
    const feedback = h("p", { role: "status", "data-focus": "rr-feedback" });
    const choices = h("div", { class: "px-options" });
    for (const { passage, score, mentions } of found) {
      const input = h("input", { type: "radio", name: "evidence", value: passage.id });
      input.checked = state.checked === passage.id;
      choices.append(
        h(
          "label",
          { class: "px-opt" },
          input,
          h(
            "span",
            { class: "px-opt-text" },
            h("strong", { text: `${passage.id} · ${T(passage.title)}` }),
            h("span", { class: "sub", text: ` · ${T({ tr: "benzerlik", en: "similarity" })} ${nf(score, 3)}` }),
            h("br"),
            T(passage.text),
            ...mentions.map(({ id, matches }) =>
              h("span", {
                class: "sub",
                "data-rag-mention": id,
                text: ` · ${T({ tr: "Sayı veya kimlik eşleşmesi", en: "Number or ID match" })} ${id} → ${matches.join(", ")}`,
              }),
            ),
          ),
        ),
      );
    }
    if (example.contradiction) {
      for (const { passage } of found) {
        const input = h("input", { type: "radio", name: "evidence", value: `against-${passage.id}` });
        input.checked = state.checked === `against-${passage.id}`;
        choices.append(
          h(
            "label",
            { class: "px-opt" },
            input,
            h("span", {
              text: T({
                tr: `${passage.id} · ${passage.title.tr} iddiayla çelişiyor`,
                en: `${passage.id} · ${passage.title.en} contradicts the claim`,
              }),
            }),
          ),
        );
      }
    }
    const abstain = h("input", { type: "radio", name: "evidence", value: "none" });
    abstain.checked = state.checked === "none";
    choices.append(
      h(
        "label",
        { class: "px-opt" },
        abstain,
        h("span", { text: T({ tr: "Eldeki pasajlar yetersiz", en: "The available passages are insufficient" }) }),
      ),
    );

    const check = (pick: string | null) => {
      if (pick === null) {
        feedback.textContent = "";
        return;
      }
      const agreed = pick === expectation;
      feedback.className = agreed ? "pc-msg good" : "pc-msg";
      let message: Text;
      if (pick === "") {
        message = { tr: "Bir pasajı veya yetersiz kanıt seçeneğini seçin.", en: "Choose a passage or select insufficient evidence." };
      } else if (!agreed) {
        message =
          !evidence && !contradiction
            ? {
                tr: "Bu pasajlar iddiayı doğrulamaya veya çürütmeye yetmiyor. Benzer sözcükleri bulmak ilk adım. İddiadaki ayrıntıyı açıkça veren bir cümle arayın.",
                en: "These passages are insufficient to support or contradict the claim. Matching words are a starting point. Look for a sentence that explicitly gives the detail in the claim.",
              }
            : {
                tr: "Pasajdaki bilgiyi aday cevapla karşılaştırın. Aynı olaydan mı söz ediyorlar? Ayrıntılar uyuşuyor mu, yoksa çelişiyor mu?",
                en: "Compare the passage with the candidate answer. Do they describe the same event? Do the details agree or conflict?",
              };
      } else if (evidence) {
        message = {
          tr: `Cevap kaynakla destekleniyor. Alıntı · ${evidence.id} (${evidence.title.tr}) “${evidence.text.tr}”`,
          en: `The source supports the answer. Quote · ${evidence.id} (${evidence.title.en}) “${evidence.text.en}”`,
        };
      } else if (contradiction) {
        message = {
          tr: `Kaynak aday cevapla çelişiyor. Alıntı · ${contradiction.id} “${contradiction.text.tr}”`,
          en: `The source contradicts the candidate answer. Quote · ${contradiction.id} “${contradiction.text.en}”`,
        };
      } else if (example.evidence || example.contradiction) {
        message = {
          tr: "Bu sonuç için başka bir pasaj gerekir. Sorguyu veya k değerini değiştirip iddiayı sınayacak kaynağı arayın.",
          en: "This answer needs a different passage. Change the query or k to look for a source that tests the claim.",
        };
      } else {
        message = {
          tr: "Bu örnekte çalışma derleminde de iddiayı destekleyen bir pasaj yok. Cevap olarak yetersiz kanıt bildirin.",
          en: "In this example the exercise collection has no passage that supports the claim. Report insufficient evidence.",
        };
      }
      feedback.textContent = T(message);
    };
    form.append(
      h(
        "fieldset",
        { class: "px-q" },
        h("legend", {
          text: T({ tr: "Pasaj aday cevap hakkında ne gösteriyor?", en: "What does the passage show about the candidate answer?" }),
        }),
        choices,
      ),
      h(
        "div",
        {},
        h("button", {
          type: "submit",
          class: "btn primary",
          id: "rr-check",
          text: T({ tr: "Kanıtı kontrol et", en: "Check the evidence" }),
        }),
      ),
      feedback,
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const pick = new FormData(form).get("evidence");
      state.checked = typeof pick === "string" ? pick : "";
      check(state.checked);
    });
    check(state.checked);
    results.replaceChildren(
      h("h2", { text: T({ tr: "Bulunan pasajlar", en: "Retrieved passages" }) }),
      h("p", {
        class: "in-model",
        text: `${T({ tr: "Alıştırma için hazırlanmış aday cevap", en: "Prepared candidate answer" })} · ${T(example.claim)}`,
      }),
      h("p", {
        role: "status",
        class: "sub",
        text: T({
          tr: `${state.source.toUpperCase()} · “${actualQuery}” sorgusunda ${found.length} / ${state.limit} pasaj bulundu. Benzerlik puanı pasajın tamamına aittir. Sayının geçtiği cümleyi ayrıca kontrol edin.`,
          en: `${state.source.toUpperCase()} · “${actualQuery}” retrieved ${found.length} of ${state.limit} passages. Similarity is scored for the whole passage. Check the sentence containing the value separately.`,
        }),
      }),
      h(
        "details",
        { class: "rag-evidence-review" },
        h("summary", {
          text: T({ tr: "Matematik · Bu sorgunun sözcükleri ne kadar ayırt edici?", en: "Math · How distinctive are these query terms?" }),
        }),
        h("p", {
          class: "sub",
          text: T({
            tr: "Her pasajın başlığı ve metni birlikte sayılır. Sorguda rakam yoksa tek başına duran sayıları dışarıda bırakırız. N toplam pasaj sayısı, df terimin geçtiği pasaj sayısıdır. Bir terimin tekrar sayısını ln(N / df) ile çarparız. Sıfırdan farklı vektörleri birim uzunluğa getiririz. Sorgu ve pasaj vektörlerinin iç çarpımı benzerlik puanıdır.",
            en: "Each passage includes its title and body. If the query has no digits, standalone numbers are omitted. N counts all passages and df counts those containing a term. Multiply each term count by ln(N / df) and normalize nonzero vectors to unit length. The dot product of query and passage vectors gives the similarity score.",
          }),
        }),
        h(
          "ul",
          { class: "eb-hits" },
          ...counts.map(({ term, df }) =>
            h("li", {
              text: `${term} · ${df ? `ln(${collection.length} / ${df}) = ${nf(Math.log(collection.length / df), 3)}` : T({ tr: "Dizinde yok, puana katılmaz", en: "Outside the index, skipped" })}`,
            }),
          ),
        ),
        h("p", {
          class: "sub",
          text: T({
            tr: "Her pasajda geçen terimlerin ağırlığı sıfırdır. Hiç ağırlık kalmadığında arama sonuç döndürmez.",
            en: "Terms found in every passage have zero weight. If no weight remains, search returns no results.",
          }),
        }),
      ),
      h(
        "details",
        { class: "rag-evidence-review" },
        h("summary", { text: T({ tr: "Kod · Bulunan pasajlardan hangileri GPT’ye ulaşıyor?", en: "Code · Which hits reach GPT?" }) }),
        h("p", {
          class: "sub",
          text: T({
            tr: "Arama en çok k pasaj getirir. Aşağıdaki sadeleştirilmiş döngü, yeni pasajı içeren tam girdiyi yeniden sayar. Başlangıç işareti ve cevap bütçesi de pencereye sığmalıdır.",
            en: "Search returns at most k passages. This simplified loop recounts the complete input after adding each passage. The start marker and the reply allowance must fit too.",
          }),
        }),
        h("pre", {
          class: "rag-prompt",
          text: `const included = [];
for (const next of passages) {
  const input = withPassages(
    tok, question, [...included, next]
  );
  const used = 1 + input.ids.length;
  if (used + REPLY_TOKENS > context) break;
  included.push(next);
}`,
        }),
        h("p", {
          class: "sub",
          text: T({
            tr: "k değerini artırın. İlk sığmayan pasajdan sonra döngü durduğunda hangi kanıtlar dışarıda kalıyor?",
            en: "Increase k. Which evidence stays outside when the loop stops at the first passage that does not fit?",
          }),
        }),
      ),
      form,
    );
  };
  const run = (value: Text | string, language: Lang = state.source) => {
    if (value !== state.query || language !== state.source) state.checked = null;
    state.query = value;
    state.source = language;
    source.value = language;
    state.draft = null;
    query.value = issued();
    draw();
  };
  const submitQuery = () => {
    const language = source.value === "en" ? "en" : "tr";
    run(query.value === issued() ? state.query : query.value, language);
  };
  source.addEventListener("change", submitQuery);
  limit.addEventListener("change", () => {
    state.limit = Number(limit.value);
    state.checked = null;
    draw();
  });
  const searchForm = h(
    "form",
    { class: "eb-tools" },
    h("label", { for: "rr-query", text: T({ tr: "Sorgu", en: "Query" }) }),
    query,
    h("label", { for: "rr-source-lang", text: T({ tr: "Arama dili", en: "Search language" }) }),
    source,
    h("button", { type: "submit", class: "btn primary", text: T({ tr: "Pasaj bul", en: "Retrieve passages" }) }),
    h("label", { for: "rr-limit", text: T({ tr: "En çok pasaj (k)", en: "Maximum passages (k)" }) }),
    limit,
  ) as HTMLFormElement;
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitQuery();
  });

  draw();
  keepFocus(panel, () =>
    panel.replaceChildren(
      h(
        "article",
        { class: "card eb-card" },
        h("h2", { text: T({ tr: "Bir cevabı doğrulayın", en: "Verify an answer" }) }),
        h("p", {
          class: "sub",
          text: T({
            tr: "Önce iki hazır sorguyu sırayla deneyin. Sorgu, kurgu belgelerde hangi kelimelerin aranacağını belirler. Görevdeki soru aynı kalır. Bulduğunuz pasajla aday cevabı kontrol edin. Sonra GPT’nin aynı soruya verdiği cevapları karşılaştırın.",
            en: "Try the two preset queries in turn. A query controls which terms to look for in the fictional records. The task question stays fixed. Check the prepared answer against the retrieved passage, then compare GPT’s replies to the same question.",
          }),
        }),
        h(
          "div",
          { class: "eb-tools", role: "group", "aria-label": T({ tr: "İncelemek için iki örnek", en: "Two examples to inspect" }) },
          ...workedExamples,
        ),
        h("div", { class: "eb-tools" }, pointerExampleLink),
        h("div", { class: "eb-tools" }, h("label", { for: "rr-case", text: T({ tr: "Görev", en: "Task" }) }), scenarios),
        example.worked
          ? h("p", {
              class: "sub",
              "data-rag-provenance": example.worked.provenance,
              text: T(
                example.worked.provenance === "training"
                  ? {
                      tr: "Eğitimden örnek · Model bu soru ve kaynak biçimini eğitimde gördü. Üç koşuldaki farkı inceleyin.",
                      en: "Training example · The model saw this question and source format during training. Inspect the differences across the three conditions.",
                    }
                  : {
                      tr: "Ayrılmış değerlendirmeden örnek · Model bu soruyu ve pasajı eğitim sırasında görmedi. Üç koşuldaki farkı inceleyin.",
                      en: "Held-out assessment example · The model did not see this question and passage during training. Inspect the differences across the three conditions.",
                    },
              ),
            })
          : null,
        example.pointerWorked
          ? h("p", {
              class: "sub",
              "data-rag-provenance": "pointer-training",
              text: T({
                tr: "Cümle kimliği eğitiminden örnek. Montaj kaydındaki iki cümlenin hangi soruya yanıt verdiğini karşılaştırın.",
                en: "Sentence-ID training example. Compare which of the two sentences in the assembly record answers the question.",
              }),
            })
          : null,
        h("p", { class: "eb-intro", text: T(example.question) }),
        searchForm,
        h("p", {
          class: "sub",
          text: T({
            tr: "Her görev Türkçe aramayla başlar. Arama dilini değiştirirseniz hazır sorgu çevrilir. Kendi sorgunuzu seçili dilde yazın. GPT her durumda soruyu ve getirilen kayıtları Türkçe okur.",
            en: "Each task starts with Turkish search. Choose English under Search language to search in English. Presets are translated automatically. Write your own query in the selected language. GPT always reads the question and records in Turkish.",
          }),
        }),
        h("div", { class: "eb-tools" }, ...example.queries.map((q) => button(T(q), () => run(q), "btn small"))),
      ),
      results,
      generation.element,
      sourceContrastLab(),
      sourceConflictLab(),
      civilPanel(),
      evidenceTask(),
      h("a", {
        class: "btn primary",
        href: "#alistirma/rr-course-finish",
        "data-go": "practice:rr-course-finish",
        text: T({ tr: "Bitirme deneyine geç", en: "Open the final experiment" }),
      }),
    ),
  );
}

function render(): void {
  theory(document.getElementById("panel-theory")!);
  play(document.getElementById("panel-play")!);
  const finish = document.getElementById("panel-practice")!;
  keepFocus(finish, () => finish.replaceChildren(courseFinish()));
}

document.addEventListener("DOMContentLoaded", render);
document.addEventListener("lang-change", render);
