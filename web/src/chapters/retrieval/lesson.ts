import { h } from "../../shared/core.js";
import { TABS } from "../../shared/page.ts";
import { button, lang, nf, T } from "../../shared/plots.ts";
import { keepFocus } from "../../shared/ui.ts";
import type { Text } from "../../shared/chapters.ts";
import { CASES, retrieve } from "./cases.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  play: { tab: "#tab-play", panel: "#panel-play", hash: "#deneme" },
});

const state = {
  example: 0,
  limit: 1,
  query: CASES[0].queries[0] as Text | string,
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
          tr: "6. bölümde bir sorguya yakın paragrafları bulduk. Transformer bölümünde bir modelin akıcı bir cümle üretebildiğini gördük. Kaynağa dayalı bir cevap için bulunan paragrafın iddiayı gerçekten desteklemesi gerekir.",
          en: "In chapter 6 we found passages similar to a query. In the Transformer chapter we saw a model write a fluent sentence. An evidence-based answer needs a retrieved passage that actually supports the claim.",
        }),
      }),
      h(
        "ol",
        { class: "eb-hits" },
        h("li", {
          text: T({
            tr: "Sorguyu yazın. Arama, benzerlik puanına göre ilk k pasajı getirir.",
            en: "Enter a query. Search returns the top k passages by similarity score.",
          }),
        }),
        h("li", {
          text: T({
            tr: "Pasajın iddiayı destekleyip desteklemediğine bakın. Aynı sözcükleri bulmak yalnızca bir başlangıçtır.",
            en: "Check whether the passage supports the claim. Matching words are a starting point.",
          }),
        }),
        h("li", {
          text: T({
            tr: "Dayanağı alıntılayın veya eldeki pasajların yetersiz olduğunu söyleyin.",
            en: "Quote the evidence or say the available passages are insufficient.",
          }),
        }),
      ),
      h("p", {
        class: "eb-intro",
        text: T({
          tr: "RAG (getirim destekli üretim) getirilen metni üretici modele de verir. Bu deney arama ve kanıt seçimini görünür kılar. Öğrencinin seçimini hazırlanmış cevap anahtarıyla kontrol eder.",
          en: "RAG (retrieval-augmented generation) also gives retrieved text to a generator. This lab lets you inspect retrieval and choose evidence. It checks your selection against a prepared answer key.",
        }),
      }),
      h("a", { href: "#deneme", class: "btn primary", "data-go": "play", text: T({ tr: "Kaynağı deneyin", en: "Try the evidence lab" }) }),
    ),
  );
}

function play(panel: HTMLElement): void {
  const example = CASES[state.example];
  const scenarios = h(
    "select",
    { class: "eb-input", id: "rr-case" },
    ...CASES.map((c, i) => h("option", { value: String(i), text: T(c.title) })),
  ) as HTMLSelectElement;
  scenarios.value = String(state.example);
  scenarios.addEventListener("change", () => {
    state.example = Number(scenarios.value);
    state.query = CASES[state.example].queries[0];
    state.draft = null;
    state.checked = null;
    play(panel);
  });

  const query = h("input", { type: "search", class: "eb-input eb-wide", id: "rr-query" }) as HTMLInputElement;
  const limit = h(
    "select",
    { class: "eb-input", id: "rr-limit" },
    ...[1, 2, 3].map((n) => h("option", { value: String(n), text: String(n) })),
  ) as HTMLSelectElement;
  limit.value = String(state.limit);
  const issued = () => (typeof state.query === "string" ? state.query : T(state.query));
  query.value = state.draft ?? issued();
  query.addEventListener("input", () => (state.draft = query.value));
  const results = h("div", { class: "card eb-card", id: "rr-results" });

  const draw = () => {
    const found = retrieve(lang(), issued(), state.limit);
    const evidence = found.find(({ passage }) => passage.id === example.evidence)?.passage;
    const form = h("form", { class: "eb-rows" }) as HTMLFormElement;
    const feedback = h("p", { role: "status", "data-focus": "rr-feedback" });
    const choices = h("div", { class: "px-options" });
    for (const { passage, score } of found) {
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
          ),
        ),
      );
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
      const agreed = pick === (evidence?.id ?? "none");
      feedback.className = agreed ? "pc-msg good" : "pc-msg";
      let message: Text;
      if (pick === "") {
        message = { tr: "Bir pasajı veya yetersiz kanıt seçeneğini seçin.", en: "Choose a passage or select insufficient evidence." };
      } else if (!agreed) {
        message = {
          tr: "Seçtiğiniz pasaja tekrar bakın. İddia edilen ayrıntıyı açıkça ifade eden bir kaynak arayın.",
          en: "Recheck your choice. Look for a source that states the claimed detail explicitly.",
        };
      } else if (evidence) {
        message = {
          tr: `Cevap kaynakla destekleniyor. Alıntı · ${evidence.id} (${evidence.title.tr}) “${evidence.text.tr}”`,
          en: `The source supports the answer. Quote · ${evidence.id} (${evidence.title.en}) “${evidence.text.en}”`,
        };
      } else if (example.evidence) {
        message = {
          tr: "Bu sonuç için başka bir pasaj gerekir. Sorguyu veya k değerini değiştirip cevabı destekleyen kaynağı arayın.",
          en: "This answer needs a different passage. Change the query or k to look for a supporting source.",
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
        h("legend", { text: T({ tr: "İddiayı hangi pasaj destekliyor?", en: "Which passage supports the claim?" }) }),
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
        role: "status",
        class: "sub",
        text: T({
          tr: `“${issued()}” sorgusunda ${found.length} / ${state.limit} pasaj bulundu. Puan sözcük benzerliğini ölçer.`,
          en: `The query “${issued()}” retrieved ${found.length} of ${state.limit} passages. The score measures word similarity.`,
        }),
      }),
      form,
    );
  };
  const run = (value: Text | string) => {
    state.query = value;
    state.draft = null;
    state.checked = null;
    query.value = issued();
    draw();
  };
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
    h("button", { type: "submit", class: "btn primary", text: T({ tr: "Pasaj bul", en: "Retrieve passages" }) }),
    h("label", { for: "rr-limit", text: T({ tr: "En çok pasaj (k)", en: "Maximum passages (k)" }) }),
    limit,
  ) as HTMLFormElement;
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    run(query.value);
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
          text: T({ tr: "Bu deney üç kurgu belgeyi TF-IDF ile sıralar.", en: "This lab ranks three fictional documents with TF-IDF." }),
        }),
        h("div", { class: "eb-tools" }, h("label", { for: "rr-case", text: T({ tr: "Görev", en: "Task" }) }), scenarios),
        h("p", { class: "eb-intro", text: T(example.question) }),
        h("p", { class: "in-model", text: `${T({ tr: "Aday cevap", en: "Candidate answer" })} · ${T(example.claim)}` }),
        searchForm,
        h("div", { class: "eb-tools" }, ...example.queries.map((q) => button(T(q), () => run(q), "btn small"))),
      ),
      results,
    ),
  );
}

function render(): void {
  theory(document.getElementById("panel-theory")!);
  play(document.getElementById("panel-play")!);
}

document.addEventListener("DOMContentLoaded", render);
document.addEventListener("lang-change", render);
