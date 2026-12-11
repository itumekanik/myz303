import { h } from "../../shared/core.js";
import { runSliced } from "../../engines/run.ts";
import {
  loadChat,
  MAX_REPLY_TOKENS,
  promptWithRoles,
  questionText,
  replySteps,
  type ChatExample,
  type ChatFile,
  type ChatPrompt,
  type Reply,
} from "../../engines/transformer/chat.ts";
import { gptOf, type Gpt } from "../../engines/transformer/data.ts";
import { gptLab, int, keepFocus, nf, pct, showToken, T } from "./page.ts";

interface Study {
  file: ChatFile;
  base: Gpt;
  chat: Gpt;
}

interface Result {
  base: { prompt: ChatPrompt; reply: Reply };
  chat: { prompt: ChatPrompt; reply: Reply };
  rolesOnBase: boolean;
  example?: ChatExample;
}

const root = () => document.getElementById("tc-root")!;
let study: Study | null = null;
let loading = false;
let loadingFailed = false;
let question = "";
let rolesOnBase = false;
let lastResult: Result | null = null;
let phase: "idle" | "running" | "stopped" | "done" | "error" = "idle";
let runNumber = 0;
let detailsOpen = false;
let referenceOpen = false;
let tokenStep = 0;
let animation = 0;

const splitLabels = {
  train: { tr: "Eğitimden", en: "From training" },
  paraphrase: { tr: "Başka ifadeyle", en: "Rephrased" },
  test: { tr: "Ayrı test konusu", en: "Held-out test topic" },
};

const baseName = () => T({ tr: "Temel GPT", en: "Base GPT" });
const chatName = () => T({ tr: "Sohbet için eğitilen GPT", en: "Chat-tuned GPT" });
const tokenLimit = () => study!.base.w.cfg.context - MAX_REPLY_TOKENS;
const inputSize = (text: string) => 1 + promptWithRoles(study!.base.tok, text).ids.length;

function inputMessage(tokens: number): string {
  const count = int(tokens);
  const limit = int(tokenLimit());
  return T({
    tr: `Sohbet girdisi işaretlerle ${count} / ${limit} token. Çıktıya ${MAX_REPLY_TOKENS} token ayrıldı.`,
    en: `Chat input with markers ${count} / ${limit} tokens. ${MAX_REPLY_TOKENS} tokens reserved for the output.`,
  });
}

const statusText = () =>
  T(
    {
      idle: { tr: "Bir başlangıç yazıp iki modeli çalıştırın.", en: "Enter a prompt and run both models." },
      running: { tr: "İki model bu tarayıcıda token üretiyor…", en: "Both models are generating tokens in this browser…" },
      stopped: { tr: "Çalıştırma durduruldu.", en: "Generation stopped." },
      done: { tr: "İki çıktı hazır.", en: "Both outputs are ready." },
      error: { tr: "Üretim durdu. Aynı başlangıçla tekrar deneyin.", en: "Generation stopped. Retry with the same prompt." },
    }[phase],
  );

function form(): HTMLElement {
  const running = phase === "running";
  const examples = study!.file.examples;
  const selected = (text: string) => examples.find((ex) => ex.question === text)?.id ?? "";
  const sample = h(
    "select",
    { id: "tc-example", class: "eb-input", disabled: running },
    h("option", { value: "", selected: !selected(question), text: T({ tr: "Kendi metnim", en: "My own text" }) }),
    ...examples.map((ex) =>
      h("option", { value: ex.id, selected: ex.id === selected(question), text: `${T(splitLabels[ex.split])} · ${ex.question}` }),
    ),
  ) as HTMLSelectElement;
  const field = h("textarea", {
    id: "tc-question",
    class: "eb-text",
    rows: 2,
    maxlength: 420,
    required: true,
    readonly: running,
    "aria-describedby": "tc-token-budget",
  }) as HTMLTextAreaElement;
  field.value = question;
  const template = h("input", { id: "tc-same-prompt", type: "checkbox", checked: rolesOnBase, disabled: running }) as HTMLInputElement;
  const count = h("p", { id: "tc-token-budget", class: "sub" });
  const submit = h("button", {
    id: "tc-run",
    type: "submit",
    class: "btn primary",
    "aria-controls": "tc-results",
    text: running ? T({ tr: "Durdur", en: "Stop" }) : T({ tr: "İki modeli çalıştır", en: "Run both models" }),
  }) as HTMLButtonElement;

  function updateDraft(): void {
    const size = inputSize(question);
    count.textContent = inputMessage(size);
    const over = size > tokenLimit();
    field.setCustomValidity(
      over ? T({ tr: "İşaretli girdi çok uzun. Metni kısaltın.", en: "The formatted prompt is too long. Shorten it." }) : "",
    );
    submit.disabled = !running && (over || !questionText(question).trim());
  }

  field.addEventListener("input", () => {
    question = field.value;
    sample.value = selected(question);
    updateDraft();
  });
  sample.addEventListener("change", () => {
    const entry = examples.find((ex) => ex.id === sample.value);
    if (!entry) {
      field.focus();
      return;
    }
    question = entry.question;
    field.value = question;
    updateDraft();
  });
  template.addEventListener("change", () => (rolesOnBase = template.checked));
  updateDraft();

  const tools = h(
    "form",
    { class: "eb-rows" },
    h("label", { class: "tc-field", for: "tc-example" }, T({ tr: "Örnek başlangıçlar", en: "Example prompts" }), sample),
    h("label", { class: "tc-field", for: "tc-question" }, T({ tr: "Başlangıç veya soru", en: "Prompt or question" }), field),
    count,
    h(
      "label",
      { class: "eb-check" },
      template,
      T({ tr: "Temel GPT’ye de aynı Soru ve Cevap işaretlerini ver", en: "Give the base GPT the same Question and Answer markers" }),
    ),
    h("div", { class: "eb-tools" }, submit, h("p", { class: "eb-busy", role: "status", text: statusText() })),
  );
  tools.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();
    if (phase === "running") {
      runNumber++;
      phase = "stopped";
      render();
    } else void compare();
  });
  return tools;
}

function output(title: string, prompt: ChatPrompt, reply: Reply): HTMLElement {
  const text = study!.base.tok.decode(reply.ids);
  const reason = reply.stopped
    ? T({ tr: "Bitiş işareti seçildi.", en: "The stop marker was selected." })
    : T({ tr: "Token sınırına ulaştı.", en: "The token limit was reached." });
  return h(
    "section",
    { class: "tc-output card eb-card" },
    h("h3", { text: title }),
    h("p", { class: "sub", text: T({ tr: "Modele verilen metin", en: "Text passed to the model" }) }),
    h("pre", { class: "tc-prompt tf-text", text: prompt.text, lang: "tr" }),
    h("p", { class: "sub", text: T({ tr: "Modelin ürettiği metin", en: "Text generated by the model" }) }),
    h("p", {
      class: text ? "tc-generated tf-text" : "tc-generated sub",
      lang: text ? "tr" : null,
      text: text || T({ tr: "Model ilk adımda bitişi seçti.", en: "The model selected the stop marker on its first step." }),
    }),
    h("p", {
      class: "sub",
      text: T({ tr: `${int(reply.ids.length)} token yazıldı. ${reason}`, en: `${int(reply.ids.length)} tokens written. ${reason}` }),
    }),
  );
}

function stopAnimation(): void {
  window.clearInterval(animation);
  animation = 0;
}

function tokenWalk({ base, chat }: Result): HTMLElement {
  const steps = Math.max(base.reply.ids.length + Number(base.reply.stopped), chat.reply.ids.length + Number(chat.reply.stopped));
  const meter = h("input", { type: "range", min: 0, max: steps, value: tokenStep, step: 1, id: "tc-step" }) as HTMLInputElement;
  const text = h("p", { class: "sub" });
  const lane = (name: string) => {
    const row = h("div", { class: "tc-token-lane", "aria-label": name });
    return { name, row, box: h("div", { class: "tc-token-track" }, h("span", { class: "tc-token-model", text: name }), row) };
  };
  const left = lane(baseName());
  const right = lane(chatName());
  const play = h("button", { class: "btn", type: "button", id: "tc-play" }) as HTMLButtonElement;
  const stepLabel = T({ tr: "Üretim adımı", en: "Generation step" });
  const stages = [
    h("li", { text: T({ tr: "Girdiyi token’lara böl", en: "Tokenize the input" }) }),
    h("li", { text: T({ tr: "En olası token’ı ekle", en: "Append the most likely token" }) }),
    h("li", { text: T({ tr: "Yanıtı tamamla", en: "Finish the answer" }) }),
  ];

  const appendTokens = (view: ReturnType<typeof lane>, item: typeof base) => {
    const { ids, stopped } = item.reply;
    const tok = study!.base.tok;
    const end = Math.min(tokenStep, ids.length);
    const start = Math.max(0, end - 6);
    const visible = ids.slice(start, end).map((id, k) => {
      const current = start + k + 1 === tokenStep;
      return h("span", { class: current ? "tf-tok tc-current" : "tf-tok", text: showToken(tok.vocab[id]), lang: "tr" });
    });
    const recent =
      tokenStep === 0
        ? item.prompt.ids.slice(-6).map((id) => h("span", { class: "tf-tok prompt", text: showToken(tok.vocab[id]), lang: "tr" }))
        : visible;
    if (stopped && tokenStep > ids.length) recent.push(h("span", { class: "tf-tok tc-ended", text: T({ tr: "Bitiş", en: "Stop" }) }));
    if (!stopped && tokenStep >= ids.length) recent.push(h("span", { class: "tf-tok", text: T({ tr: "Sınır", en: "Limit" }) }));
    view.row.replaceChildren(...recent);
    if (tokenStep === 0) return T({ tr: "girdi hazır", en: "input ready" });
    if (tokenStep > ids.length) return T({ tr: "bitiş", en: "stop" });
    return showToken(tok.vocab[ids[tokenStep - 1]]);
  };

  function draw(): void {
    meter.value = String(tokenStep);
    const active = tokenStep === 0 ? 0 : tokenStep === steps ? 2 : 1;
    stages.forEach((stage, index) => {
      if (index === active) stage.setAttribute("aria-current", "step");
      else stage.removeAttribute("aria-current");
    });
    const leftToken = appendTokens(left, base);
    const rightToken = appendTokens(right, chat);
    const summary = `${int(tokenStep)} / ${int(steps)} · ${left.name} ${leftToken} · ${right.name} ${rightToken}`;
    meter.setAttribute("aria-valuetext", summary);
    text.textContent = summary;
    play.textContent = animation ? T({ tr: "Duraklat", en: "Pause" }) : T({ tr: "Adımları oynat", en: "Play the steps" });
  }

  meter.addEventListener("input", () => {
    stopAnimation();
    tokenStep = Number(meter.value);
    draw();
  });
  play.addEventListener("click", () => {
    if (animation) stopAnimation();
    else {
      if (tokenStep >= steps) tokenStep = 0;
      animation = window.setInterval(() => {
        tokenStep++;
        if (tokenStep === steps) stopAnimation();
        draw();
      }, 320);
    }
    draw();
  });
  draw();
  return h(
    "section",
    { class: "tc-walk card eb-card", id: "tc-token-walk" },
    h("h3", { text: T({ tr: "Bir sonraki token nasıl cevaba dönüşür?", en: "How do next tokens become an answer?" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Her satırda son altı token görünür. Bitiş işareti gelince o model yazmayı bırakır.",
        en: "Each row shows its six most recent tokens. A model stops writing when it emits the stop marker.",
      }),
    }),
    h("ol", { class: "tc-flow" }, ...stages),
    h("div", { class: "tc-token-tracks" }, left.box, right.box),
    h("div", { class: "eb-tools" }, h("label", { class: "tc-field", for: "tc-step" }, stepLabel, meter), play),
    text,
  );
}

function results(): HTMLElement {
  const result = lastResult;
  if (!result) return h("div", { id: "tc-results" });
  const { base, chat, example } = result;
  const reference = example
    ? (h(
        "details",
        { class: "tc-reference", id: "tc-reference", open: referenceOpen },
        h("summary", { text: T({ tr: "Örneğin beklenen cevabını aç", en: "Reveal the reference answer" }) }),
        h("p", { class: "tf-text", lang: "tr", text: example.reference }),
      ) as HTMLDetailsElement)
    : null;
  reference?.addEventListener("toggle", () => (referenceOpen = reference.open));
  return h(
    "div",
    { class: "eb-rows", id: "tc-results" },
    h("h2", { text: T({ tr: "Son çalıştırma", en: "Last run" }) }),
    h("div", { class: "tc-outputs" }, output(baseName(), base.prompt, base.reply), output(chatName(), chat.prompt, chat.reply)),
    h("p", {
      class: "sub",
      text: result.rolesOnBase
        ? T({
            tr: "Bu çalıştırmada iki model aynı token dizisini gördü. Ağırlıklar sohbet eğitimiyle değişti.",
            en: "Both models saw the same token sequence in this run. Chat training changed the weights.",
          })
        : T({
            tr: "Bu çalıştırmada temel GPT düz metni, sohbet modeli işaretli girdiyi gördü. Yalnızca ağırlık farkını görmek için iki modele aynı işaretleri verin.",
            en: "The base GPT received plain text and the chat model received markers. To isolate the effect of the weights, give both models the same markers.",
          }),
    }),
    reference,
    tokenWalk(result),
    h(
      "div",
      { class: "eb-tools" },
      h("a", {
        class: "btn small",
        href: "retrieval.html#deneme",
        text: T({ tr: "Bir sonraki deneyde yanıta kaynak ekleyin", en: "Add sources in the next experiment" }),
      }),
    ),
  );
}

function comparisonTable(caption: string, scores: ChatFile["evaluation"]): HTMLElement {
  const row = (name: string, score: typeof scores.base) =>
    h(
      "tr",
      {},
      h("th", { scope: "row", text: name }),
      h("td", { text: nf(score.loss, 2) }),
      h("td", { text: pct(score.stop_rate, 1) }),
      h("td", { text: [int(score.exact_matches), int(score.examples)].join(" / ") }),
    );
  const headings = [
    { tr: "Model", en: "Model" },
    { tr: "Cevap kaybı (nat/token)", en: "Answer loss (nats/token)" },
    { tr: "Kendi bitirdi", en: "Stopped on its own" },
    { tr: "Metin birebir eşleşti", en: "Exact text matches" },
  ];
  return h(
    "div",
    { class: "yo-table-wrap", tabindex: 0, role: "region", "aria-label": caption },
    h(
      "table",
      { class: "yo-table" },
      h("caption", { text: caption }),
      h("thead", {}, h("tr", {}, ...headings.map((label) => h("th", { scope: "col", text: T(label) })))),
      h("tbody", {}, row(baseName(), scores.base), row(chatName(), scores.chat)),
    ),
  );
}

function evidence(study: Study): HTMLElement {
  const { evaluation, paraphrases, training } = study.file;
  const caption = (score: typeof evaluation.base, scope: { tr: string; en: string }) =>
    T({
      tr: `${scope.tr} · ${int(score.examples)} soru ve ${int(score.targets)} ortak cevap hedefi`,
      en: `${scope.en} · ${int(score.examples)} questions and ${int(score.targets)} shared answer targets`,
    });
  const evidence = h(
    "details",
    { class: "card tc-evidence", id: "tc-evidence", open: detailsOpen },
    h("summary", { text: T({ tr: "Eğitim ve ayrı test ölçümü", en: "Training and held-out evaluation" }) }),
    h(
      "div",
      { class: "tc-evidence-body" },
      h("p", {
        class: "sub",
        text: T({
          tr: `İnce ayar ${int(training.train_questions)} soruyla yapıldı. Eğitim konularını başka sözcüklerle soran ${int(training.validation_questions)} doğrulama örneğiyle ${int(training.selected_step)}. adım seçildi. Aşağıda her iki modele aynı Soru ve Cevap işaretleri verildi.`,
          en: `Fine-tuning used ${int(training.train_questions)} questions. ${int(training.validation_questions)} validation examples rephrased the taught topics and selected step ${int(training.selected_step)}. Both tables give the same Question and Answer markers to both models.`,
        }),
      }),
      comparisonTable(caption(paraphrases.base, { tr: "Bilinen konu, yeni soru biçimi", en: "Taught topics, new wording" }), paraphrases),
      comparisonTable(caption(evaluation.base, { tr: "Ayrı test konuları", en: "Held-out topics" }), evaluation),
      h("p", {
        class: "sub",
        text: T({
          tr: "Cevap kaybı referans cevabın token’larına verilen olasılığı ölçer. Bitiş ve birebir eşleşme serbest üretimde ölçülür. Anlamca doğru ama farklı yazılan cevapların da olabileceğini görmek için örnekleri inceleyin.",
          en: "Answer loss measures the probability assigned to reference answer tokens. We measure stopping and exact matches in free generation. Read the examples to spot correct answers that use different wording.",
        }),
      }),
    ),
  ) as HTMLDetailsElement;
  evidence.addEventListener("toggle", () => (detailsOpen = evidence.open));
  return evidence;
}

async function compare(): Promise<void> {
  if (!study) return;
  const text = questionText(question);
  if (!text.trim() || inputSize(text) > tokenLimit()) return;
  const { base, chat, file } = study;
  const formatted = promptWithRoles(base.tok, text);
  const matched = rolesOnBase;
  const plain = matched ? formatted : { text, ids: base.tok.encode(text) };
  const current = ++runNumber;
  const cancelled = () => current !== runNumber;
  phase = "running";
  render();
  try {
    const first = await runSliced(replySteps(base.w, plain), cancelled);
    if (!first || cancelled()) return;
    const second = await runSliced(replySteps(chat.w, formatted), cancelled);
    if (!second || cancelled()) return;
    lastResult = {
      base: { prompt: plain, reply: first },
      chat: { prompt: formatted, reply: second },
      rolesOnBase: matched,
      example: file.examples.find((example) => example.question === text),
    };
    phase = "done";
    tokenStep = 0;
    referenceOpen = false;
  } catch {
    if (cancelled()) return;
    phase = "error";
  }
  render();
}

function render(): void {
  stopAnimation();
  keepFocus(root(), () => {
    if (!study) {
      const status = h("p", {
        class: "sub",
        role: "status",
        text: loadingFailed
          ? T({ tr: "Model dosyaları okunamadı.", en: "The model files could not be read." })
          : T({ tr: "Temel ve sohbet ağırlıkları yükleniyor…", en: "Loading the base and chat weights…" }),
      });
      const retry = h("button", { class: "btn", type: "button", text: T({ tr: "Yeniden dene", en: "Try again" }) });
      retry.addEventListener("click", () => void start());
      root().replaceChildren(h("div", { class: "card eb-card" }, status, loadingFailed ? retry : null));
      return;
    }
    const experiment = h(
      "section",
      { class: "card eb-card" },
      h("h2", { text: T({ tr: "Bir metni sürdürmekten soru cevaplamaya", en: "From continuing text to answering questions" }) }),
      h("p", {
        class: "eb-intro",
        text: T({
          tr: "Aynı başlangıç iki modelde nasıl değişiyor? İlk denemeden sonra Soru ve Cevap işaretlerini iki modele de verin. İkisinde de en olası token seçilir. Ağırlıklar tarayıcıda çalışır ve küçük modeller Türkçe üretir.",
          en: "How does one prompt change across two models? After the first run, give both models the Question and Answer markers. Both pick the most likely token. The weights run in your browser and the small models write in Turkish.",
        }),
      }),
      form(),
      results(),
    );
    root().replaceChildren(h("div", { class: "eb-tab" }, experiment, evidence(study)));
  });
}

async function start(): Promise<void> {
  if (study || loading) return;
  loading = true;
  loadingFailed = false;
  render();
  try {
    const [{ file: main, gpt: base }, file] = await Promise.all([gptLab(), loadChat()]);
    if (file.version !== 1 || file.end_token !== 0 || file.answer_limit !== MAX_REPLY_TOKENS || !file.examples.length)
      throw new Error("Unsupported chat export");
    const chat = await gptOf({ ...main.gpt, weights: file.weights });
    study = { file, base, chat };
    question = file.examples[0].question;
  } catch {
    loadingFailed = true;
  } finally {
    loading = false;
    render();
  }
}

document.addEventListener("tab-shown", (event) => {
  if ((event as CustomEvent).detail === "chat") {
    if (study) render();
    else void start();
  } else stopAnimation();
});
document.addEventListener("lang-change", () => {
  if (study || loading || loadingFailed) render();
});
