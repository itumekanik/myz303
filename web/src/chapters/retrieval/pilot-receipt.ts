import type { PilotTimes } from "../../shared/claim-transfer.ts";
import { h } from "../../shared/core.js";
import { T } from "../../shared/plots.ts";
import type { Text } from "../../shared/chapters.ts";

let note = "";
let checked: { when: number; verdict: Text } | null = null;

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
    if (note.trim()) lines.push(T({ tr: `Gözlem · ${note.trim()}`, en: `Observation · ${note.trim()}` }));
    summary.value = lines.join("\n");
  }

  observation.addEventListener("input", () => {
    note = observation.value;
    draw();
  });
  draw();
  return {
    element: h(
      "section",
      { class: "eb-rows", id: "rr-pilot" },
      h("h3", { text: T({ tr: "Öğrenci pilotu özeti", en: "Learner pilot summary" }) }),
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
