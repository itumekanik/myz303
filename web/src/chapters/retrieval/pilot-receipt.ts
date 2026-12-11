import type { PilotTimes } from "../../shared/claim-transfer.ts";
import { h } from "../../shared/core.js";
import { T } from "../../shared/plots.ts";
import type { Text } from "../../shared/chapters.ts";
import { PASSAGES } from "./cases.ts";

let note = "";
let checked: { when: number; verdict: Text } | null = null;
type SourceCheck = "supports" | "other-reading" | "unsure";
let firstSourceCheck: SourceCheck | null = null;
let lastSourceCheck: SourceCheck | null = null;
const SOURCE_CHOICES = [
  ["supports", { tr: "P1.1 cevabı destekliyor", en: "P1.1 supports the answer" }],
  ["other-reading", { tr: "P1.1 başka okumayı anlatıyor", en: "P1.1 describes a different reading" }],
  ["unsure", { tr: "Emin değilim", en: "I am not sure" }],
] as const;

function elapsed(from: number, to: number): string {
  const seconds = Math.floor(Math.max(0, to - from) / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export function pilotReceipt(times: PilotTimes) {
  const observation = h("textarea", { class: "eb-text", id: "rr-pilot-note", rows: 2, maxlength: 600 }) as HTMLTextAreaElement;
  observation.value = note;
  const summary = h("textarea", { class: "eb-text", id: "rr-pilot-summary", rows: 6, readonly: true }) as HTMLTextAreaElement;
  const status = h("p", { class: "sub", role: "status" });
  const sourceFeedback = h("p", { class: "sub", role: "status" });
  const from = elapsed(times.startedAt, times.chatAt);
  const chat = elapsed(times.chatAt, times.evidenceAt);

  function draw() {
    const rag = checked ? elapsed(times.evidenceAt, checked.when) : T({ tr: "Henüz tamamlanmadı", en: "In progress" });
    const lines = [
      T({ tr: `Üretimden Sohbet’e · ${from}`, en: `Generate to Chat · ${from}` }),
      T({ tr: `Sohbetten RAG’ye · ${chat}`, en: `Chat to RAG · ${chat}` }),
      T({ tr: `RAG’de ilk kanıt değerlendirmesine dek · ${rag}`, en: `RAG to the first evidence assessment · ${rag}` }),
    ];
    if (checked) {
      lines.push(T({ tr: `Son karar · ${T(checked.verdict)}`, en: `Final judgment · ${T(checked.verdict)}` }));
      lines.push(
        T({
          tr: `Toplam · ${elapsed(times.startedAt, checked.when)}`,
          en: `Total · ${elapsed(times.startedAt, checked.when)}`,
        }),
      );
    }
    const first = SOURCE_CHOICES.find(([value]) => value === firstSourceCheck);
    if (first) {
      lines.push(
        T({
          tr: `Cümle kontrolünde ilk seçim · ${T(first[1])}`,
          en: `First choice in the sentence check · ${T(first[1])}`,
        }),
      );
    }
    if (note.trim()) lines.push(T({ tr: `Gözlem · ${note.trim()}`, en: `Observation · ${note.trim()}` }));
    summary.value = lines.join("\n");
  }

  observation.addEventListener("input", () => {
    note = observation.value;
    draw();
  });
  const sourceCheck = h(
    "form",
    { class: "eb-rows", id: "rr-pilot-source-check" },
    h("h4", {
      text: T({
        tr: "Son kontrol · Gösterilen cümle cevabı destekliyor mu?",
        en: "Final check · Does the cited sentence support the answer?",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Hazırlanmış bir örneği inceleyin. Soru, K-17'nin ilk okumasını soruyor. Örnek cevap 12 mm ve dayanak olarak P1.1 gösteriliyor.",
        en: "Inspect this prepared example. The question asks for the first K-17 reading. The example reply gives 12 mm and cites P1.1.",
      }),
    }),
    h("ul", { class: "tf-notes" }, ...PASSAGES[0].sentences.map((sentence, i) => h("li", { text: `P1.${i + 1} · ${T(sentence)}` }))),
    h(
      "fieldset",
      { class: "eb-rows" },
      h("legend", { text: T({ tr: "Dayanak kararınız", en: "Your evidence judgment" }) }),
      ...SOURCE_CHOICES.map(([value, label]) =>
        h(
          "label",
          { class: "eb-check" },
          h("input", { type: "radio", name: "rr-pilot-source", value, required: true, checked: value === lastSourceCheck }),
          T(label),
        ),
      ),
    ),
    h(
      "div",
      { class: "eb-tools" },
      h("button", { type: "submit", class: "btn small", text: T({ tr: "Dayanağı değerlendir", en: "Assess the citation" }) }),
    ),
    sourceFeedback,
  ) as HTMLFormElement;
  function showSourceFeedback() {
    if (!lastSourceCheck) return;
    sourceFeedback.textContent = T(
      lastSourceCheck === "other-reading"
        ? {
            tr: "Doğru. P1.1 ikinci okumayı anlatır. 12 mm cevabının dayanağı birinci okumayı bildiren P1.2 cümlesidir.",
            en: "Correct. P1.1 describes the second reading. The evidence for 12 mm is P1.2, which reports the first reading.",
          }
        : {
            tr: "P1.1 belgede var ve ikinci okumayı anlatıyor. 12 mm cevabı için birinci okumayı bildiren P1.2 cümlesine bakın.",
            en: "P1.1 is present in the document and describes the second reading. For the 12 mm answer, look at P1.2, which reports the first reading.",
          },
    );
  }
  sourceCheck.addEventListener("submit", (event) => {
    event.preventDefault();
    const chosen = new FormData(sourceCheck).get("rr-pilot-source");
    const selected = SOURCE_CHOICES.find(([value]) => value === chosen)?.[0];
    if (!selected) return;
    firstSourceCheck ??= selected;
    lastSourceCheck = selected;
    showSourceFeedback();
    draw();
  });
  showSourceFeedback();
  draw();
  return {
    element: h(
      "section",
      { class: "eb-rows", id: "rr-pilot" },
      h("h3", { text: T({ tr: "Öğrenci pilotu özeti", en: "Learner pilot summary" }) }),
      sourceCheck,
      h("label", { for: observation.id, text: T({ tr: "En çok nerede duraksadınız?", en: "Where did you pause the longest?" }) }),
      observation,
      h("label", { for: summary.id, text: T({ tr: "Kopyalanabilir pilot özeti", en: "Copyable pilot summary" }) }),
      summary,
      status,
    ),
    markChecked(verdict: Text) {
      const when = checked?.when ?? Math.max(times.evidenceAt, Date.now());
      checked = { when, verdict };
      draw();
      status.textContent = T({ tr: "Kanıt değerlendirmesi özete işlendi.", en: "The evidence assessment is in the summary." });
    },
  };
}
