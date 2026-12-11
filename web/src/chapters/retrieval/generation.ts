import { h } from "../../shared/core.js";
import { T } from "../../shared/plots.ts";
import { runSliced } from "../../engines/run.ts";
import { loadChat, promptWithRoles, replySteps, type ChatPrompt, type Reply } from "../../engines/transformer/chat.ts";
import { gptOf, loadTransformer, type Gpt } from "../../engines/transformer/data.ts";
import type { Tokenizer } from "../../engines/transformer/tokens.ts";
import type { Text } from "../../shared/chapters.ts";
import type { Passage } from "./cases.ts";

const REPLY_TOKENS = 32;
const STAGES: Text[] = [
  { tr: "Arama sorgusu", en: "Search query" },
  { tr: "Getirilen pasajlar", en: "Retrieved passages" },
  { tr: "Modele verilen bağlam", en: "Context sent to the model" },
  { tr: "Üretilen cevap", en: "Generated answer" },
];
let loaded: Promise<Gpt> | undefined;

function model(): Promise<Gpt> {
  loaded ??= Promise.all([loadTransformer(), loadChat()])
    .then(([base, chat]) => gptOf({ ...base.gpt, weights: chat.weights }))
    .catch((error: unknown) => {
      loaded = undefined;
      throw error;
    });
  return loaded;
}

/** Fill the window in rank order with whole passages, keeping the question and reply budget intact. */
export function retrievalPrompts(tok: Tokenizer, question: string, passages: readonly Passage[], window: number) {
  const plain = promptWithRoles(tok, question);
  const included: Passage[] = [];
  let grounded: ChatPrompt | null = null;
  for (const next of passages) {
    const text = [...included, next].map((p) => `${p.id}: ${p.text.tr}`).join(" ");
    const candidate = promptWithRoles(tok, `${text} ${question}`);
    if (1 + candidate.ids.length + REPLY_TOKENS > window) break;
    included.push(next);
    grounded = candidate;
  }
  return { plain, grounded, included };
}

function panel(title: Text, prompt: ChatPrompt, answer: Reply, m: Gpt): HTMLElement {
  const body = m.tok.decode(answer.ids).trim();
  const end = answer.stopped
    ? T({ tr: "Model bitiş token’ını üretti.", en: "The model produced the end token." })
    : T({ tr: `${REPLY_TOKENS} tokenlık üretim sınırına ulaştı.`, en: `Reached the ${REPLY_TOKENS}-token reply limit.` });
  return h(
    "div",
    { class: "rag-response" },
    h("h3", { text: T(title) }),
    h("p", { class: "rag-answer", text: body || T({ tr: "Görünür cevap üretmedi.", en: "The model produced no visible answer." }) }),
    h("p", { class: "sub", text: end }),
    h(
      "details",
      {},
      h("summary", { text: T({ tr: "Modele verilen tam girdi", en: "Exact input sent to the model" }) }),
      h("pre", { class: "rag-prompt", text: prompt.text }),
      h("p", {
        class: "sub",
        text: T({
          tr: `Başlangıç işareti dahil ${prompt.ids.length + 1} token.`,
          en: `${prompt.ids.length + 1} tokens including the start marker.`,
        }),
      }),
    ),
  );
}

export function generationCard(question: string) {
  const readouts = STAGES.map(() => h("span", { class: "rag-step-value" }));
  const steps = STAGES.map((label, i) => h("li", {}, h("strong", { text: T(label) }), readouts[i]));
  const flow = h(
    "ol",
    { class: "rag-flow", "aria-label": T({ tr: "Getirim destekli üretim akışı", en: "Retrieval-augmented generation flow" }) },
    ...steps,
  );
  const status = h("p", { role: "status", class: "sub" });
  const output = h("div", { class: "rag-responses", id: "rr-model-results" });
  const compare = h("button", {
    id: "rr-generate",
    type: "button",
    class: "btn primary",
    text: T({ tr: "Pasajsız ve pasajla üret", en: "Generate without and with passages" }),
  }) as HTMLButtonElement;
  const element = h(
    "article",
    { class: "card eb-card", id: "rr-generation" },
    h("h2", { text: T({ tr: "Aynı asistan, iki farklı girdi", en: "Same assistant, two different inputs" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Sohbet için ince ayarlanan Türkçe modeli tarayıcıda iki kez çalıştırın. Soru ve ağırlıklar sabit kalır. İkinci koşuda getirilen Türkçe pasajlar girdiye eklenir. Akıcılığı, soruya uygunluğu ve kaynakla desteği ayrı ayrı kontrol edin.",
        en: "Run the Turkish chat-tuned model twice in your browser. The question and weights stay fixed. The second run adds the retrieved Turkish passages to the input. Check fluency, relevance and source support separately.",
      }),
    }),
    flow,
    h("div", { class: "eb-tools" }, compare),
    status,
    output,
  );
  let revision = 0;
  let selected: Passage[] = [];

  const stage = (at: number) => {
    steps.forEach((step, i) => {
      step.toggleAttribute("data-complete", i < at);
      if (i === at) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  };
  const list = (items: readonly Passage[]) => items.map((p) => p.id).join(", ") || T({ tr: "Pasaj yok", en: "No passages" });

  function setRetrieved(query: string, passages: Passage[]): void {
    revision++;
    selected = passages;
    readouts[0].textContent = query || T({ tr: "Boş sorgu", en: "Empty query" });
    readouts[1].textContent = list(passages);
    readouts[2].textContent = T({ tr: "Üretim bekliyor", en: "Waiting to generate" });
    readouts[3].textContent = "—";
    status.textContent = "";
    output.replaceChildren();
    compare.disabled = false;
    stage(1);
  }

  compare.addEventListener("click", async () => {
    const request = ++revision;
    const isOutdated = () => revision !== request || !element.isConnected;
    compare.disabled = true;
    status.textContent = T({ tr: "Model hazırlanıyor…", en: "Preparing the model…" });
    output.replaceChildren();
    try {
      const m = await model();
      if (isOutdated()) return;
      const inputs = retrievalPrompts(m.tok, question, selected, m.w.cfg.context);
      readouts[2].textContent = list(inputs.included);
      readouts[3].textContent = T({ tr: "Üretiliyor…", en: "Generating…" });
      status.textContent = T({ tr: "Cevaplar hesaplanıyor…", en: "Computing the replies…" });
      stage(2);
      const plain = await runSliced(replySteps(m.w, inputs.plain, REPLY_TOKENS), isOutdated);
      if (isOutdated() || !plain) return;
      output.append(panel({ tr: "Yalnız soru", en: "Question only" }, inputs.plain, plain, m));
      if (inputs.grounded) {
        const grounded = await runSliced(replySteps(m.w, inputs.grounded, REPLY_TOKENS), isOutdated);
        if (isOutdated() || !grounded) return;
        output.append(panel({ tr: "Soru ve pasajlar", en: "Question and passages" }, inputs.grounded, grounded, m));
      } else {
        output.append(
          h("p", {
            class: "rag-response",
            text: selected.length
              ? T({
                  tr: "İlk sıradaki pasaj kalan bağlam alanına sığmadı.",
                  en: "The highest-ranked passage did not fit in the remaining context.",
                })
              : T({ tr: "Pasajlı cevap için önce bir kaynak bulun.", en: "Retrieve a source to generate with passages." }),
          }),
        );
      }
      const omitted = selected.slice(inputs.included.length);
      status.textContent = omitted.length
        ? T({
            tr: `Bağlam sınırı nedeniyle dışarıda kalan pasajlar: ${list(omitted)}.`,
            en: `Passages left out because of the context limit: ${list(omitted)}.`,
          })
        : T({
            tr: "Üretim tamamlandı. Cevaptaki ayrıntıları pasajlarla kontrol edin.",
            en: "Generation is complete. Check the answer details against the passages.",
          });
      readouts[3].textContent = T({ tr: "İncelemeye hazır", en: "Ready to check" });
      stage(3);
    } catch {
      if (isOutdated()) return;
      status.textContent = T({
        tr: "Model bu koşuyu tamamlayamadı. Dilerseniz yeniden deneyin.",
        en: "The model could not complete this run. You can try again.",
      });
      readouts[3].textContent = T({ tr: "Yeniden denenebilir", en: "Retry available" });
    } finally {
      if (!isOutdated()) compare.disabled = false;
    }
  });

  return { element, setRetrieved };
}
