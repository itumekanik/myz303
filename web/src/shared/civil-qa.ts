import { withEvidence, type CivilAnswer } from "../engines/transformer/civil.ts";
import { h } from "./core.js";
import { T } from "./plots.ts";
import { doublePress } from "./ui.ts";

const secondPress = doublePress();

export const CURE = "Beton kürünün amacı nedir?";
export const civilNotice = () =>
  T({
    tr: "Küçük GPT yanlış veya konu dışı cevap verebilir. Kaynakta aynı ifadenin bulunması da mühendislik doğruluğunu kanıtlamaz. Bu deney proje veya güvenlik kararı için kullanılamaz.",
    en: "The small GPT can be wrong or off-topic. Even a verbatim match cannot establish engineering correctness. Do not use this exercise for design or safety decisions.",
  });

export function evidenceCard(result: CivilAnswer) {
  const { answer, hits, draft, exact, input } = result;
  const title = T({ tr: "Ders kaynağından yanıt", en: "Answer from course material" });
  return h(
    "section",
    { class: "card eb-card civil-answer" },
    h("h3", { text: title }),
    h("p", { class: "sub", lang: "tr", text: result.question }),
    answer
      ? h(
          "div",
          { class: "eb-rows" },
          h("strong", { text: answer.entry.term, lang: "tr" }),
          h("blockquote", { class: "rq-readout", text: answer.quote, lang: "tr" }),
          h("p", { class: "sub", text: answer.entry.source + " · " + answer.entry.term }),
          h("p", {
            class: "sub",
            text: answer.entry.supplemental
              ? T({
                  tr: "Ek ders kartı · Modelin eğitim metninden alıntı. Bağımsız doğrulama sağlamaz.",
                  en: "Supplementary card quoted from the training data. This is not independent evidence.",
                })
              : T({
                  tr: "Türkçe derlem · Sözlükten birebir alıntı. Cümlenin soruyu karşılayıp karşılamadığını denetleyin.",
                  en: "Turkish corpus · Direct quotation from the glossary. Check whether it answers the question.",
                }),
          }),
          h(
            "details",
            {},
            h("summary", { text: T({ tr: "Kaynak paragrafını oku", en: "Read the source paragraph" }) }),
            h("p", { text: answer.entry.passage, lang: "tr" }),
          ),
          h("p", {
            role: "status",
            text: result.unavailable
              ? T({
                  tr: "Alıntı modeli yüklenemedi. Kaynağın aslı gösteriliyor.",
                  en: "The quotation model did not load. Showing the original source.",
                })
              : exact
                ? T({
                    tr: "GPT’ye pasaj verildi ve ürettiği metin alıntıyla birebir eşleşti. Model bu cümleyi eğitimde görmüş olabilir; ayrıntısı aşağıda.",
                    en: "GPT received the passage and its text matched the quotation verbatim. The model may have seen this sentence in training; see below.",
                  })
                : input
                  ? T({
                      tr: "GPT taslağı alıntıyla tam eşleşmedi. Yukarıda doğrudan belgeden alınan cümle var.",
                      en: "The GPT draft did not match exactly. The sentence above comes directly from the document.",
                    })
                  : T({
                      tr: "Alıntı ve yanıt bütçeye veya sözlüğe sığmadı. GPT çağrılmadan kaynak gösterildi.",
                      en: "The quotation and reply exceed the token or vocabulary limits. Showing the source without calling GPT.",
                    }),
          }),
          input && !result.unavailable
            ? h(
                "details",
                {},
                h("summary", {
                  text: T({ tr: "RAG · GPT girdisi ve ham taslağı incele", en: "RAG · Inspect the GPT input and raw draft" }),
                }),
                h("p", {
                  class: "sub",
                  text: T({
                    tr: "Arama kuralı kaynak cümlesini seçer. İnşaat GPT’sinden ayrıca eğitilen alıntı modeli bu cümleyi yeniden yazmayı dener. Bu model sözlük cümlelerinin çoğunu eğitimde hedef olarak gördü: değerlendirmede, eğitimde görmediği sekiz cümlenin yalnızca ikisini birebir yazdı; pasajdaki kelimeleri değiştirdiğimiz bir denemede de eğitimdeki kelimeleri yazdı. Birebir eşleşme, cümleyi pasajdan okuduğunu göstermez. Kopyalamayı ve doğru kaynağı bulmayı ayrı değerlendirin.",
                    en: "Search rules select the sentence. A copy of the civil GPT, further tuned for quotations, tries to reproduce it. This model saw most glossary sentences as training targets: in the evaluations it copied only two of eight sentences it had not seen, and in a test where we changed words in the passage it wrote the trained words. A verbatim match does not show that it read the sentence from the passage. Assess copying and retrieval separately.",
                  }),
                }),
                h("p", {
                  class: "sub",
                  text: T({ tr: "Girdi", en: "Input" }) + " · " + (input.prompt.ids.length + 1) + " + " + input.limit + " ≤ 128",
                }),
                h("p", { class: "tf-text", text: input.prompt.text, lang: "tr" }),
                h("strong", { text: T({ tr: "Doğrulanmamış taslak", en: "Unverified draft" }) }),
                h("p", { class: "tf-text", lang: "tr", text: draft || "∅" }),
              )
            : null,
        )
      : h("p", {
          class: "rq-readout",
          text: T({
            tr: "Yanıt için yeterli dayanak bulamadım. Türkçe bir kavram veya tanım sorun. Belirli bir binanın ölçümünü, güvenliğini veya güncel fiyatları bu kaynaklardan çıkaramam.",
            en: "I could not establish enough evidence. Ask for a concept or definition in Turkish. These sources cannot establish site measurements, building safety or current prices.",
          }),
        }),
    hits.length
      ? h(
          "details",
          {},
          h("summary", { text: T({ tr: "Hangi terimler bulundu?", en: "Which terms matched?" }) }),
          h("p", {
            class: "sub",
            text: T({
              tr: "Başlıklar, ekler ve eş anlamlı ifadeler karşılaştırıldı. Uzun eşleşmeler önce gelir. Bunlar olasılık değildir.",
              en: "The search compares headings, endings and alternative terms. Longer matches take priority. These are not probabilities.",
            }),
          }),
          ...hits.slice(0, 3).map((x) => h("p", { lang: "tr", text: x.matched + " → " + x.entry.term + " · " + x.entry.branch })),
        )
      : null,
  );
}

let query = CURE;
let current = 0;
let saved: CivilAnswer | null = null;
let busy = false,
  failed = false;
let paint: (() => void) | undefined;
export function civilPanel() {
  const field = h("input", {
    id: "rr-civil-question",
    class: "eb-input eb-wide",
    maxlength: 420,
    required: true,
    lang: "tr",
  }) as HTMLInputElement;
  field.value = query;
  const output = h("div", { class: "eb-rows", "aria-live": "polite" });
  const submit = h("button", { class: "btn primary", type: "submit" }) as HTMLButtonElement;
  const form = h(
    "form",
    { class: "eb-rows" },
    h("label", { for: field.id, text: T({ tr: "İnşaat sorusu · Türkçe", en: "Civil engineering question · Turkish" }) }),
    field,
    h(
      "div",
      { class: "eb-tools" },
      submit,
      h("a", {
        class: "btn small",
        href: "transformer.html#sohbet/tc-question",
        text: T({ tr: "İki GPT’yi karşılaştır", en: "Compare the two GPTs" }),
      }),
    ),
  );
  paint = () => {
    submit.textContent = busy ? T({ tr: "Durdur", en: "Stop search" }) : T({ tr: "Kaynaklı cevap al", en: "Answer with sources" });
    const status = busy
      ? T({ tr: "Ders kaynağı aranıyor ve GPT çalıştırılıyor…", en: "Finding evidence and running GPT…" })
      : failed
        ? T({ tr: "Ders verileri açılamadı. Yeniden deneyin.", en: "Could not load course data. Try again." })
        : "";
    output.replaceChildren(...(status ? [h("p", { text: status })] : []), ...(saved ? [evidenceCard(saved)] : []));
  };
  field.addEventListener("input", () => {
    query = field.value;
    if (busy) {
      current++;
      busy = false;
      paint?.();
    }
  });
  form.addEventListener("submit", async (event: SubmitEvent) => {
    event.preventDefault();
    if (secondPress()) return; // a double click is one press, not a start and a stop
    const id = ++current;
    if (busy || !query.trim()) {
      busy = false;
      paint?.();
      return;
    }
    busy = true;
    failed = false;
    paint?.();
    try {
      const answer = await withEvidence(query.trim(), () => id !== current);
      if (id === current) saved = answer;
    } catch {
      if (id === current) failed = true;
    } finally {
      if (id === current) {
        busy = false;
        paint?.();
      }
    }
  });
  paint();
  return h(
    "article",
    { id: "rr-civil", class: "card eb-card" },
    h("h2", { text: T({ tr: "İnşaat sözlüğüne sor", en: "Ask the civil engineering glossary" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Soru → terim → kaynak cümlesi → GPT taslağı. Aşağıdaki çalışma kâğıdında aynı sorguyu ham TF-IDF ile de sınayın.",
        en: "Question → term → source sentence → GPT draft. Try the same query with raw TF-IDF in the worksheet below.",
      }),
    }),
    form,
    output,
    h("p", { class: "sub", text: civilNotice() }),
  );
}
