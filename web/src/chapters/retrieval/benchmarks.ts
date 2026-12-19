/**
 * Controlled RAG Grounding & Evidence Evaluation Benchmarks (Chapter 11, Playground):
 * Consolidates the four controlled grounding evaluation records — Evidence-First (+ Answer Check),
 * Sentence-ID Pointers, Verbatim Evidence Grounding, and Source-Abstention Assessment — together
 * with an inline live Base-vs-Chat replay runner so every case can be re-executed on this page.
 */
import { runSliced } from "../../engines/run.ts";
import {
  loadChat,
  MAX_REPLY_TOKENS,
  promptWithRoles,
  questionText,
  replySteps,
  type ChatFile,
  type ChatPrompt,
  type Reply,
} from "../../engines/transformer/chat.ts";
import { gptOf, type Gpt } from "../../engines/transformer/data.ts";
import { h } from "../../shared/core.js";
import { int, keepFocus, T } from "../transformer/lab.ts";
import { assessmentCard, type AssessmentView } from "../transformer/assessment.ts";
import { evidenceFirstAssessmentCard, type EvidenceFirstView } from "../transformer/evidence-first-assessment.ts";
import { groundedAssessmentCard, type EvidenceView } from "../transformer/grounded-assessment.ts";
import { gptLab } from "../transformer/lab.ts";
import { pointerAssessmentCard, type PointerView } from "../transformer/pointer-assessment.ts";

interface Study {
  file: ChatFile;
  base: Gpt;
  chat: Gpt;
}

interface ReplayOutput {
  base: { prompt: ChatPrompt; reply: Reply };
  chat: { prompt: ChatPrompt; reply: Reply };
}

let study: Study | null = null;
let loading = false;
let loadingFailed = false;
let hostEl: HTMLElement | null = null;

const assessmentView: AssessmentView = { open: false, caseId: null, rubricOpen: false };
const evidenceView: EvidenceView = { open: false, caseId: null };
const pointerView: PointerView = { open: false, caseId: null, inputsOpen: false, keyOpen: false, revision: 0 };
const evidenceFirstView: EvidenceFirstView = { open: false, caseId: null, inputsOpen: false, keyOpen: false, revision: 0 };

const replayState = {
  visible: false,
  input: "",
  rolesOnBase: true,
  limit: MAX_REPLY_TOKENS as number,
  running: false,
  revision: 0,
  result: null as ReplayOutput | null,
};

const INPUT_CHAR_LIMIT = 420;
const tokenLimit = (limit = replayState.limit) => (study ? study.base.w.cfg.context - limit : 96);
const inputSize = (text: string) => (study ? 1 + promptWithRoles(study.base.tok, text).ids.length : 0);
const fitsInput = (text: string, limit = replayState.limit) =>
  !!study &&
  text.length <= INPUT_CHAR_LIMIT &&
  Number.isInteger(limit) &&
  limit > 0 &&
  limit <= MAX_REPLY_TOKENS &&
  inputSize(text) <= tokenLimit(limit);

function useAssessmentInput(input: string, limit = MAX_REPLY_TOKENS): void {
  if (!fitsInput(input, limit)) return;
  replayState.revision++;
  replayState.running = false;
  replayState.visible = true;
  replayState.input = input;
  replayState.limit = limit;
  replayState.rolesOnBase = true;
  replayState.result = null;
  renderHost();
  document.getElementById("tc-question")?.focus();
}

async function runReplay(): Promise<void> {
  if (!study) return;
  const text = questionText(replayState.input);
  if (!text.trim() || !fitsInput(text, replayState.limit)) return;
  const current = ++replayState.revision;
  const cancelled = () => current !== replayState.revision;
  const formatted = promptWithRoles(study.base.tok, text);
  const basePrompt = replayState.rolesOnBase ? formatted : { text, ids: study.base.tok.encode(text) };
  replayState.running = true;
  renderHost();
  try {
    const baseReply = await runSliced(replySteps(study.base.w, basePrompt, replayState.limit), cancelled);
    if (!baseReply || cancelled()) return;
    const chatReply = await runSliced(replySteps(study.chat.w, formatted, replayState.limit), cancelled);
    if (!chatReply || cancelled()) return;
    replayState.result = {
      base: { prompt: basePrompt, reply: baseReply },
      chat: { prompt: formatted, reply: chatReply },
    };
  } finally {
    if (!cancelled()) {
      replayState.running = false;
      renderHost();
    }
  }
}

function replayBox(): HTMLElement | null {
  if (!study || !replayState.visible) return null;
  const field = h("textarea", {
    id: "tc-question",
    class: "eb-text",
    rows: 2,
    maxlength: INPUT_CHAR_LIMIT,
    readonly: replayState.running,
  }) as HTMLTextAreaElement;
  field.value = replayState.input;
  field.addEventListener("input", () => {
    replayState.input = field.value;
    budget.textContent = T({
      tr: `Sohbet girdisi işaretlerle ${int(inputSize(replayState.input))} / ${int(tokenLimit())} token. Çıktıya ${int(replayState.limit)} token ayrıldı.`,
      en: `Chat input with markers ${int(inputSize(replayState.input))} / ${int(tokenLimit())} tokens. ${int(replayState.limit)} tokens reserved for the output.`,
    });
  });
  const same = h("input", {
    id: "tc-same-prompt",
    type: "checkbox",
    checked: replayState.rolesOnBase,
    disabled: replayState.running,
  }) as HTMLInputElement;
  same.addEventListener("change", () => (replayState.rolesOnBase = same.checked));
  const budget = h("p", {
    id: "tc-token-budget",
    class: "sub",
    text: T({
      tr: `Sohbet girdisi işaretlerle ${int(inputSize(replayState.input))} / ${int(tokenLimit())} token. Çıktıya ${int(replayState.limit)} token ayrıldı.`,
      en: `Chat input with markers ${int(inputSize(replayState.input))} / ${int(tokenLimit())} tokens. ${int(replayState.limit)} tokens reserved for the output.`,
    }),
  });
  const submit = h("button", {
    id: "tc-run",
    type: "submit",
    class: "btn primary small",
    disabled: replayState.running,
    text: replayState.running ? T({ tr: "Çalışıyor…", en: "Running…" }) : T({ tr: "İki modeli çalıştır", en: "Run both models" }),
  });
  const form = h(
    "form",
    { class: "eb-rows" },
    h("label", { class: "tc-field", for: "tc-question" }, T({ tr: "Başlangıç veya soru", en: "Prompt or question" }), field),
    h(
      "label",
      { class: "eb-check" },
      same,
      T({ tr: "Temel GPT’ye de aynı Soru ve Cevap işaretlerini ver", en: "Give the base GPT the same Question and Answer markers" }),
    ),
    budget,
    h("div", { class: "eb-tools" }, submit),
  );
  form.addEventListener("submit", (e: SubmitEvent) => {
    e.preventDefault();
    void runReplay();
  });

  const res = replayState.result;
  const tok = study.base.tok;
  const resultsEl = res
    ? h(
        "div",
        { class: "tc-outputs", id: "tc-results" },
        h(
          "section",
          { class: "tc-output card eb-card" },
          h("h4", { text: T({ tr: "Temel GPT", en: "Base GPT" }) }),
          h("p", { class: "tc-generated tf-text", lang: "tr", text: tok.decode(res.base.reply.ids) }),
        ),
        h(
          "section",
          { class: "tc-output card eb-card" },
          h("h4", { text: T({ tr: "Sohbet için eğitilen GPT", en: "Chat-tuned GPT" }) }),
          h("p", { class: "tc-generated tf-text", lang: "tr", text: tok.decode(res.chat.reply.ids) }),
        ),
      )
    : h("div", { id: "tc-results" });

  return h(
    "section",
    { class: "card eb-card eb-rows", id: "rr-benchmark-replay" },
    h("h4", { text: T({ tr: "Seçili kaydı iki GPT ile canlı çalıştır", en: "Replay selected case live on both GPTs" }) }),
    form,
    resultsEl,
  );
}

function renderHost(): void {
  const host = hostEl;
  if (!host) return;
  const paint = () => {
    const header = [
      h("h3", {
        text: T({
          tr: "Kontrollü RAG kanıt değerlendirme kayıtları (4 deney)",
          en: "Controlled RAG evidence evaluation records (4 studies)",
        }),
      }),
      h("p", {
        class: "sub",
        text: T({
          tr: "İsteğe bağlı derinleştirme kayıtları: serbest alıntıdan cümle kimliği işaretçilerine, önce-dayanak (evidence-first) sıralayıcıya ve üretim sonrası sayı/birim kontrolüne geçildikçe doğrulanmış yanıt oranının nasıl değiştiğini gösteren dört kontrollü deney.",
          en: "Optional evaluation records: four controlled benchmarks showing how verified grounded accuracy improves from free quotation to sentence-ID pointers, evidence-first ranking, and post-generation unit checks.",
        }),
      }),
    ];
    if (!study) {
      const status = h("p", {
        class: "sub",
        role: "status",
        text: loadingFailed
          ? T({ tr: "Değerlendirme ağırlıkları okunamadı.", en: "Evaluation weights could not be read." })
          : T({ tr: "Kontrollü kanıt kayıtları yükleniyor…", en: "Loading controlled evidence records…" }),
      });
      const retry = h("button", { class: "btn small", type: "button", text: T({ tr: "Yeniden dene", en: "Try again" }) });
      retry.addEventListener("click", () => void ensureLoaded());
      const items = [...header, status, loadingFailed ? retry : null].filter((x): x is HTMLElement => x !== null);
      host.replaceChildren(...items);
      return;
    }
    const cards = [
      ...header,
      replayBox(),
      evidenceFirstAssessmentCard(study.base, evidenceFirstView, renderHost),
      pointerAssessmentCard(study.chat, pointerView, renderHost),
      study.file.evidenceAssessment
        ? groundedAssessmentCard(study.file.evidenceAssessment, evidenceView, fitsInput, useAssessmentInput)
        : null,
      study.file.assessment
        ? assessmentCard(study.file.assessment, assessmentView, (input) => fitsInput(input, MAX_REPLY_TOKENS), useAssessmentInput)
        : null,
    ].filter((x): x is HTMLElement => x !== null);
    host.replaceChildren(...cards);
  };
  if (host.isConnected) keepFocus(host, paint);
  else paint();
}

async function ensureLoaded(): Promise<void> {
  if (study || loading) return;
  loading = true;
  loadingFailed = false;
  renderHost();
  try {
    const [{ file: main, gpt: base }, file] = await Promise.all([gptLab(), loadChat()]);
    const chat = await gptOf({ ...main.gpt, weights: file.weights });
    study = { file, base, chat };
  } catch {
    loadingFailed = true;
  } finally {
    loading = false;
    renderHost();
    // Scroll to deep-linked benchmark card once rendered (e.g. #deneme/tc-answer-check)
    const hash = location.hash;
    if (hash.startsWith("#deneme/tc-")) {
      const id = hash.slice("#deneme/".length).split("?")[0];
      const target = document.getElementById(id === "tc-answer-check" ? "tc-evidence-first" : id);
      if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }
}

function handleBenchmarkHash(): void {
  const hash = location.hash;
  if (!hash.startsWith("#deneme/tc-")) return;
  renderHost();
  const id = hash.slice("#deneme/".length).split("?")[0];
  const target = document.getElementById(id === "tc-answer-check" ? "tc-evidence-first" : id);
  if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
}

window.addEventListener("hashchange", handleBenchmarkHash);
document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "play") handleBenchmarkHash();
});

export function benchmarksPanel(): HTMLElement {
  const section = h("section", { class: "card eb-card eb-rows", id: "rr-benchmarks" });
  hostEl = section;
  if (study) renderHost();
  else void ensureLoaded();
  return section;
}
