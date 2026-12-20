/**
 * Dedicated Turkish Poetry GPT page (siir-gpt.html).
 * Loads the user's pre-trained PyTorch weights directly in the browser (via data/poetry-gpt-*.js,
 * working over both http:// and file://) and streams character-by-character Turkish poetry.
 */
import { I18N, L, applyStaticTranslations } from "../shared/i18n.js";
import { wireSwitches } from "../shared/switches.ts";
import { versionLine } from "../shared/version.ts";
import type { Text } from "../shared/chapters.ts";
import {
  PoetrySession,
  encodePrompt,
  loadPoetryModel,
  mulberry32,
  sampleNextToken,
  type CandidateProb,
  type PoetryGptModel,
} from "../engines/poetry-gpt/model.ts";

type ModelId = "poetry-gpt-5000" | "poetry-gpt-small";

const MODEL_META: Record<
  ModelId,
  {
    name: Text;
    shortSpec: Text;
    params: number;
    layers: number;
    heads: number;
    embd: number;
    block: number;
    vocab: number;
    trainingInfo: Text;
    bundleMb: Text;
  }
> = {
  "poetry-gpt-5000": {
    name: { tr: "Büyük Şiir GPT (5000 adım)", en: "Large Poetry GPT (5000 steps)" },
    shortSpec: { tr: "3,22M · 4L · 8H · 256d", en: "3.22M · 4L · 8H · 256d" },
    params: 3_217_495,
    layers: 4,
    heads: 8,
    embd: 256,
    block: 64,
    vocab: 87,
    trainingInfo: { tr: "5.000 adım · Türkçe şiir derlemi", en: "5,000 steps · Turkish poetry corpus" },
    bundleMb: { tr: "4,0 MB", en: "4.0 MB" },
  },
  "poetry-gpt-small": {
    name: { tr: "Mini Şiir GPT (1000 adım)", en: "Mini Poetry GPT (1000 steps)" },
    shortSpec: { tr: "0,43M · 2L · 4H · 128d", en: "0.43M · 2L · 4H · 128d" },
    params: 426_583,
    layers: 2,
    heads: 4,
    embd: 128,
    block: 64,
    vocab: 87,
    trainingInfo: { tr: "1.000 adım · Türkçe şiir derlemi", en: "1,000 steps · Turkish poetry corpus" },
    bundleMb: { tr: "0,6 MB", en: "0.6 MB" },
  },
};

const STARTER_PROMPTS = ["Gönül ", "Güneş doğdu ", "İstanbul ", "Gece yarısı ", "Ey yar ", "Sevda "];

type Child = Node | string | null | false;
function el(tag: string, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  for (const child of children) if (child) node.append(child);
  return node;
}

function showChar(ch: string): string {
  if (ch === "\n") return "↵ (\\n)";
  if (ch === " ") return L({ tr: "␣ (boşluk)", en: "␣ (space)" });
  if (ch === "\t") return "⇥";
  return ch;
}

function fmtNum(n: number): string {
  return new Intl.NumberFormat(I18N.lang === "en" ? "en-US" : "tr-TR").format(n);
}

function fmtDec(n: number, digits = 2): string {
  const s = n.toFixed(digits);
  return I18N.lang === "en" ? s : s.replace(".", ",");
}

// =====================================================================
// Application state
// =====================================================================

const state = {
  modelId: "poetry-gpt-5000" as ModelId,
  prompt: "Güneş doğdu ",
  generated: "",
  temperature: 0.8,
  topK: 30,
  topP: 0.92,
  maxTokens: 240,
  targetTotal: 240,
  randomSeed: true,
  seed: 42,
  showContextWin: false,
  loading: false,
  generating: false,
  loadError: "" as string,
  skippedChars: [] as string[],
  lastCandidates: [] as CandidateProb[],
  lastPickedId: -1,
  charsPerSec: 0,
  copied: false,
  runToken: 0,
};

const loadedModels = new Map<ModelId, PoetryGptModel>();
const sessions = new Map<ModelId, PoetrySession>();

function getSession(model: PoetryGptModel): PoetrySession {
  let s = sessions.get(model.id as ModelId);
  if (!s) {
    s = new PoetrySession(model);
    sessions.set(model.id as ModelId, s);
  }
  return s;
}

// Cached DOM handles updated live during streaming without rebuilding controls
interface LiveRefs {
  paper: HTMLElement;
  status: HTMLElement;
  warn: HTMLElement;
  probGrid: HTMLElement;
  probWrap: HTMLElement;
  btnGen: HTMLButtonElement;
  btnStop: HTMLButtonElement;
  btnCont: HTMLButtonElement;
  btnClear: HTMLButtonElement;
  btnCopy: HTMLButtonElement;
  promptBox: HTMLTextAreaElement;
}

let refs: LiveRefs | null = null;

function updateLiveDisplay(): void {
  if (!refs) return;
  const { paper, status, warn, probGrid, probWrap, btnGen, btnStop, btnCont, btnClear, btnCopy } = refs;

  // Paper text
  if (!state.prompt && !state.generated && !state.generating) {
    paper.replaceChildren(
      el(
        "span",
        { class: "po-paper-empty" },
        L({
          tr: "Başlangıç dizesini yazın ve «Şiir Yaz» düğmesine basın. Önceden eğitilmiş model harf harf şiir üretecek.",
          en: "Enter a starting line and press Generate. The pre-trained model will stream Turkish verse character by character.",
        }),
      ),
    );
  } else {
    const nodes: (Node | string)[] = [];
    const block = MODEL_META[state.modelId].block;
    const totalLen = state.prompt.length + state.generated.length;
    const winStart = Math.max(0, totalLen - block);
    if (state.prompt) {
      if (state.showContextWin && winStart < state.prompt.length) {
        const before = state.prompt.slice(0, winStart);
        const inside = state.prompt.slice(winStart);
        nodes.push(el("span", { class: "po-paper-prompt" }, before || null, inside ? el("mark", { class: "po-ctx-win" }, inside) : null));
      } else {
        nodes.push(el("span", { class: "po-paper-prompt" }, state.prompt));
      }
    }
    if (state.generated) {
      if (state.showContextWin) {
        const genWinStart = Math.max(0, winStart - state.prompt.length);
        const before = state.generated.slice(0, genWinStart);
        const inside = state.generated.slice(genWinStart);
        nodes.push(el("span", { class: "po-paper-gen" }, before || null, inside ? el("mark", { class: "po-ctx-win" }, inside) : null));
      } else {
        nodes.push(el("span", { class: "po-paper-gen" }, state.generated));
      }
    }
    if (state.generating) nodes.push(el("span", { class: "po-cursor", "aria-hidden": "true" }));
    paper.replaceChildren(...nodes);
  }

  // Status line
  if (state.loadError) {
    status.textContent = state.loadError;
  } else if (state.loading) {
    status.textContent = L({
      tr: `Ağırlıklar yükleniyor (${L(MODEL_META[state.modelId].bundleMb)})…`,
      en: `Loading weights (${L(MODEL_META[state.modelId].bundleMb)})…`,
    });
  } else if (state.generating) {
    const speed = state.charsPerSec > 0 ? ` · ${state.charsPerSec.toFixed(0)} ${L({ tr: "kar/sn", en: "ch/s" })}` : "";
    status.textContent = L({
      tr: `Üretiliyor: ${state.generated.length}/${state.targetTotal} karakter${speed}`,
      en: `Generating: ${state.generated.length}/${state.targetTotal} chars${speed}`,
    });
  } else if (state.generated.length > 0) {
    const speed = state.charsPerSec > 0 ? ` · ${state.charsPerSec.toFixed(0)} ${L({ tr: "kar/sn", en: "ch/s" })}` : "";
    status.textContent = L({
      tr: `Hazır · ${state.generated.length} yeni karakter üretildi${speed}`,
      en: `Done · ${state.generated.length} new characters generated${speed}`,
    });
  } else {
    const ready = loadedModels.has(state.modelId);
    status.textContent = ready
      ? L({ tr: "Model bellekte hazır", en: "Model ready in memory" })
      : L({ tr: "İlk üretimde ağırlıklar yüklenir", en: "Weights load on first run" });
  }

  // Unknown-char warning
  if (state.skippedChars.length > 0) {
    warn.hidden = false;
    warn.textContent = L({
      tr: `Sözlükte bulunmayan karakterler atlandı: ${state.skippedChars.map((c) => `«${c}»`).join(", ")}`,
      en: `Characters outside the 87-char vocabulary were skipped: ${state.skippedChars.map((c) => `"${c}"`).join(", ")}`,
    });
  } else {
    warn.hidden = true;
  }

  // Buttons
  const busy = state.loading || state.generating;
  btnGen.disabled = busy;
  btnStop.disabled = !state.generating;
  btnCont.disabled = busy || state.generated.length === 0;
  btnClear.disabled = busy || state.generated.length === 0;
  btnCopy.disabled = state.prompt.length + state.generated.length === 0;
  btnCopy.textContent = state.copied ? L({ tr: "✓ Kopyalandı", en: "✓ Copied" }) : L({ tr: "Şiiri kopyala", en: "Copy poem" });

  // Live candidate probabilities (dim candidates pruned by Top-k / Top-p or non-argmax in greedy mode)
  if (state.lastCandidates.length > 0) {
    probWrap.hidden = false;
    probGrid.replaceChildren(
      ...state.lastCandidates.map((c) => {
        const pruned = c.kept === false && c.id !== state.lastPickedId;
        const pct = fmtDec(c.prob * 100, 1);
        const fill = el("div", { class: "po-cand-fill" });
        fill.style.width = `${Math.max(2, Math.min(100, c.prob * 100))}%`;
        const prunedTitle =
          state.temperature <= 0
            ? L({ tr: "Açgözlü mod (T = 0): yalnız en olası harf seçilir", en: "Greedy mode (T = 0): only the top character is picked" })
            : L({ tr: "Top-k / Top-p süzgeciyle elendi", en: "Pruned by Top-k / Top-p cutoff" });
        return el(
          "div",
          {
            class: `po-cand${c.id === state.lastPickedId ? " is-chosen" : ""}${pruned ? " is-pruned" : ""}`,
            title: pruned ? prunedTitle : "",
          },
          el(
            "div",
            { class: "po-cand-top" },
            el("span", { class: "po-cand-ch" }, showChar(c.char)),
            el("span", { class: "po-cand-pct" }, I18N.lang === "en" ? `${pct}%` : `%${pct}`),
          ),
          el("div", { class: "po-cand-bar" }, fill),
        );
      }),
    );
  } else {
    probWrap.hidden = true;
  }
}

async function ensureModel(id: ModelId): Promise<PoetryGptModel> {
  const existing = loadedModels.get(id);
  if (existing) return existing;
  state.loading = true;
  state.loadError = "";
  updateLiveDisplay();
  try {
    const model = await loadPoetryModel(id);
    loadedModels.set(id, model);
    return model;
  } catch (err) {
    state.loadError = L({
      tr: `Model yüklenemedi: ${(err as Error).message}`,
      en: `Failed to load model: ${(err as Error).message}`,
    });
    throw err;
  } finally {
    state.loading = false;
    updateLiveDisplay();
  }
}

function stopGeneration(): void {
  state.runToken++;
  state.generating = false;
  updateLiveDisplay();
}

async function runGeneration(continueExisting: boolean): Promise<void> {
  const myToken = ++state.runToken;
  state.copied = false;
  state.skippedChars = [];

  if (!continueExisting) {
    state.generated = "";
    state.lastCandidates = [];
    state.lastPickedId = -1;
  }

  let model: PoetryGptModel;
  try {
    model = await ensureModel(state.modelId);
  } catch {
    return;
  }
  if (myToken !== state.runToken) return;

  const baseText = continueExisting ? state.prompt + state.generated : state.prompt;
  const effectiveInput = baseText.length > 0 ? baseText : " ";
  const { ids, skipped } = encodePrompt(model, effectiveInput);
  state.skippedChars = skipped;

  if (ids.length === 0) {
    state.loadError = L({
      tr: "Girilen metinde modelin 87 karakterlik sözlüğünde yer alan hiçbir karakter yok.",
      en: "None of the typed characters exist in the model's 87-character vocabulary.",
    });
    updateLiveDisplay();
    return;
  }

  state.loadError = "";
  state.generating = true;
  state.charsPerSec = 0;
  updateLiveDisplay();

  const session = getSession(model);
  session.reset();
  const rand = state.randomSeed ? Math.random : mulberry32(state.seed + (continueExisting ? state.generated.length : 0));

  const targetNew = state.maxTokens;
  const startLen = state.generated.length;
  state.targetTotal = startLen + targetNew;
  const t0 = performance.now();

  let logits = session.prefill(ids);
  let produced = 0;

  const tick = (): void => {
    if (myToken !== state.runToken) return;
    // Run a tiny batch of up to 2 chars per frame (keeps 60fps UI & instant Stop response)
    const batchBudget = model.config.n_embd >= 256 ? 2 : 6;
    const frameStart = performance.now();
    for (let b = 0; b < batchBudget && produced < targetNew; b++) {
      const step = sampleNextToken(
        model,
        logits,
        {
          temperature: state.temperature,
          topK: state.topK > 0 ? state.topK : null,
          topP: state.topP < 1 ? state.topP : null,
          rand,
        },
        6,
      );
      state.generated += step.nextChar;
      state.lastCandidates = step.candidates;
      state.lastPickedId = step.nextId;
      produced++;
      if (produced < targetNew) {
        logits = session.appendAndForward(step.nextId);
      }
      if (performance.now() - frameStart > 28) break;
    }

    const elapsedSec = (performance.now() - t0) / 1000;
    state.charsPerSec = elapsedSec > 0.05 ? produced / elapsedSec : 0;

    if (produced >= targetNew) {
      state.generating = false;
      // If continued, show total generated cleanly
      if (continueExisting && startLen > 0) {
        // already accumulated in state.generated
      }
      updateLiveDisplay();
      return;
    }

    updateLiveDisplay();
    window.setTimeout(tick, 0);
  };

  window.setTimeout(tick, 0);
}

// =====================================================================
// Full page render (rebuilt on language or model switch)
// =====================================================================

function render(): void {
  const host = document.getElementById("poetry-app");
  if (!host) return;

  const meta = MODEL_META[state.modelId];

  // Hero card
  const hero = el(
    "section",
    { class: "card po-hero" },
    el(
      "span",
      { class: "po-kicker" },
      L({ tr: "Özel Uygulama · Önceden Eğitilmiş Türkçe Şiir GPT", en: "Special Lab · Pre-trained Turkish Poetry GPT" }),
    ),
    el(
      "h2",
      {},
      L({ tr: "Şiirlerle eğitilmiş GPT'yi doğrudan tarayıcıda çalıştırın", en: "Run the poetry-trained GPT directly in your browser" }),
    ),
    el(
      "p",
      {},
      L({
        tr: "Bu sayfa, PyTorch ile Türkçe şiir derlemi üzerinde önceden eğitilmiş GPT ağırlıklarını yeniden eğitim yapmadan doğrudan tarayıcıya taşır. Bir dize başlangıcı yazın; model her adımda 87 karakterlik Türkçe sözlük üzerinden bir sonraki harfi tahmin ederek şiiri sürdürür.",
        en: "This page loads pre-trained PyTorch Turkish poetry GPT weights directly in the browser without retraining. Type a verse starter and watch the model predict the next character step by step across its 87-character Turkish vocabulary.",
      }),
    ),
    el(
      "div",
      { class: "po-stats" },
      el("span", { class: "po-stat" }, L({ tr: "Parametre:", en: "Parameters:" }), el("strong", {}, fmtNum(meta.params))),
      el(
        "span",
        { class: "po-stat" },
        L({ tr: "Mimari:", en: "Architecture:" }),
        el("strong", {}, `${meta.layers}L · ${meta.heads}H · ${meta.embd}d`),
      ),
      el(
        "span",
        { class: "po-stat" },
        L({ tr: "Bağlam:", en: "Context:" }),
        el("strong", {}, `${meta.block} ${L({ tr: "karakter", en: "chars" })}`),
      ),
      el(
        "span",
        { class: "po-stat" },
        L({ tr: "Sözlük:", en: "Vocab:" }),
        el("strong", {}, `${meta.vocab} ${L({ tr: "karakter", en: "chars" })}`),
      ),
      el("span", { class: "po-stat" }, L({ tr: "Eğitim:", en: "Training:" }), el("strong", {}, L(meta.trainingInfo))),
    ),
  );

  // Model switcher
  const modelBtns = (["poetry-gpt-5000", "poetry-gpt-small"] as const).map((id) => {
    const m = MODEL_META[id];
    const btn = el(
      "button",
      { type: "button", class: "po-model-btn", "aria-pressed": String(state.modelId === id), "data-model": id },
      el("strong", {}, L(m.name)),
      el("span", {}, `${L(m.shortSpec)} · ${L(m.bundleMb)}`),
    );
    btn.addEventListener("click", () => {
      if (state.modelId === id) return;
      stopGeneration();
      state.modelId = id;
      state.loadError = "";
      render();
    });
    return btn;
  });

  // Prompt box + starter chips
  const promptBox = el("textarea", {
    class: "po-prompt",
    id: "po-prompt",
    rows: "3",
    placeholder: L({
      tr: "Bir dize başlangıcı yazın… (örn. Gönül, Güneş doğdu)",
      en: "Type a Turkish poem starter… (e.g. Gönül, Güneş doğdu)",
    }),
  }) as HTMLTextAreaElement;
  promptBox.value = state.prompt;
  promptBox.addEventListener("input", () => {
    state.prompt = promptBox.value;
    if (!state.generating) updateLiveDisplay();
  });

  const presetChips = STARTER_PROMPTS.map((txt) => {
    const chip = el("button", { type: "button", class: "po-chip" }, txt.trim());
    chip.addEventListener("click", () => {
      stopGeneration();
      state.prompt = txt;
      state.generated = "";
      state.lastCandidates = [];
      promptBox.value = txt;
      updateLiveDisplay();
    });
    return chip;
  });

  // Action buttons
  const btnGen = el(
    "button",
    { type: "button", class: "btn primary", id: "po-generate" },
    L({ tr: "▶ Şiir Yaz", en: "▶ Generate" }),
  ) as HTMLButtonElement;
  const btnStop = el("button", { type: "button", class: "btn", id: "po-stop" }, L({ tr: "■ Durdur", en: "■ Stop" })) as HTMLButtonElement;
  const btnCont = el(
    "button",
    { type: "button", class: "btn", id: "po-continue" },
    L({ tr: "↺ Devam Et", en: "↺ Continue" }),
  ) as HTMLButtonElement;
  const btnClear = el("button", { type: "button", class: "btn", id: "po-clear" }, L({ tr: "Temizle", en: "Clear" })) as HTMLButtonElement;

  btnGen.addEventListener("click", () => {
    void runGeneration(false);
  });
  btnStop.addEventListener("click", stopGeneration);
  btnCont.addEventListener("click", () => {
    void runGeneration(true);
  });
  btnClear.addEventListener("click", () => {
    stopGeneration();
    state.generated = "";
    state.lastCandidates = [];
    state.lastPickedId = -1;
    state.skippedChars = [];
    updateLiveDisplay();
  });

  // Sliders helper
  function sliderRow(
    id: string,
    label: Text,
    min: number,
    max: number,
    step: number,
    value: number,
    format: (v: number) => string,
    hint: Text,
    onChange: (v: number) => void,
  ): HTMLElement {
    const valSpan = el("span", { class: "po-val" }, format(value));
    const input = el("input", {
      type: "range",
      id,
      min: String(min),
      max: String(max),
      step: String(step),
      value: String(value),
    }) as HTMLInputElement;
    input.addEventListener("input", () => {
      const v = Number(input.value);
      valSpan.textContent = format(v);
      onChange(v);
    });
    return el(
      "div",
      { class: "po-field" },
      el("label", { class: "po-label", for: id }, el("span", {}, L(label)), valSpan),
      input,
      el("span", { class: "po-hint" }, L(hint)),
    );
  }

  const tempSlider = sliderRow(
    "po-temp",
    { tr: "Sıcaklık (temperature)", en: "Temperature" },
    0,
    1.6,
    0.05,
    state.temperature,
    (v) => (v === 0 ? L({ tr: "0,00 (Açgözlü)", en: "0.00 (Greedy)" }) : fmtDec(v, 2)),
    {
      tr: "0 = en olası harf (deterministik), 0,7–1,0 = dengeli şiir, >1,1 = daha deneysel.",
      en: "0 = greedy argmax, 0.7–1.0 = balanced poetry, >1.1 = more experimental.",
    },
    (v) => {
      state.temperature = v;
    },
  );

  const topKSlider = sliderRow(
    "po-topk",
    { tr: "Top-k süzgeci", en: "Top-k cutoff" },
    0,
    87,
    1,
    state.topK,
    (v) => (v === 0 ? L({ tr: "Kapalı (87)", en: "Off (87)" }) : String(v)),
    {
      tr: "Yalnızca en yüksek puanlı k karakter adayını havuzda bırakır.",
      en: "Keeps only the top-k highest-scoring candidate characters.",
    },
    (v) => {
      state.topK = v;
    },
  );

  const topPSlider = sliderRow(
    "po-topp",
    { tr: "Top-p (Çekirdek)", en: "Top-p (Nucleus)" },
    0.5,
    1.0,
    0.02,
    state.topP,
    (v) => (v >= 1 ? L({ tr: "Kapalı (1,00)", en: "Off (1.00)" }) : fmtDec(v, 2)),
    {
      tr: "Birikimli olasılığı p eşiğine ulaşan en güçlü çekirdek harfleri tutar.",
      en: "Keeps the smallest top probability nucleus whose sum reaches p.",
    },
    (v) => {
      state.topP = v;
    },
  );

  const lenSlider = sliderRow(
    "po-len",
    { tr: "Üretilecek karakter sayısı", en: "Characters to generate" },
    60,
    500,
    20,
    state.maxTokens,
    (v) => `${v}`,
    {
      tr: "Model karakter düzeyinde çalıştığı için her token tek bir harf veya satır sonudur.",
      en: "Because this model is character-level, each token is a single character or newline.",
    },
    (v) => {
      state.maxTokens = v;
    },
  );

  // Seed control
  const seedCheck = el("input", { type: "checkbox", id: "po-rand-seed" }) as HTMLInputElement;
  seedCheck.checked = state.randomSeed;
  const seedInput = el("input", {
    type: "number",
    class: "po-seed-input",
    id: "po-seed",
    value: String(state.seed),
    min: "0",
    max: "999999",
  }) as HTMLInputElement;
  seedInput.disabled = state.randomSeed;
  seedCheck.addEventListener("change", () => {
    state.randomSeed = seedCheck.checked;
    seedInput.disabled = state.randomSeed;
  });
  seedInput.addEventListener("input", () => {
    const parsed = Number.parseInt(seedInput.value, 10);
    if (Number.isFinite(parsed)) state.seed = Math.max(0, parsed);
  });

  const controlsCard = el(
    "section",
    { class: "card po-controls" },
    el(
      "div",
      { class: "po-field" },
      el("span", { class: "po-label" }, L({ tr: "Önceden eğitilmiş ağırlık dosyası", en: "Pre-trained checkpoint" })),
      el("div", { class: "po-model-switch" }, ...modelBtns),
    ),
    el(
      "div",
      { class: "po-field" },
      el("label", { class: "po-label", for: "po-prompt" }, L({ tr: "Başlangıç dizesi (istem / prompt)", en: "Prompt (starting line)" })),
      promptBox,
      el("div", { class: "po-presets", "aria-label": L({ tr: "Örnek başlangıçlar", en: "Sample starters" }) }, ...presetChips),
    ),
    el("div", { class: "po-actions" }, btnGen, btnStop, btnCont, btnClear),
    el(
      "div",
      { class: "po-sliders" },
      tempSlider,
      topKSlider,
      topPSlider,
      lenSlider,
      el(
        "div",
        { class: "po-seed-row" },
        el("label", { class: "po-seed-check" }, seedCheck, el("span", {}, L({ tr: "Her seferinde rastgele", en: "Random every run" }))),
        el("span", {}, L({ tr: "Sabit tohum (seed):", en: "Fixed seed:" })),
        seedInput,
      ),
    ),
  );

  // Right stage card
  const statusEl = el("span", { class: "po-status", id: "po-status", role: "status" });
  const warnEl = el("div", { class: "po-warn", id: "po-warn" });
  warnEl.hidden = true;
  const paperEl = el("div", { class: "po-paper", id: "po-paper", "aria-live": "polite" });
  const btnCopy = el("button", { type: "button", class: "btn small", id: "po-copy" }) as HTMLButtonElement;
  btnCopy.addEventListener("click", () => {
    const full = state.prompt + state.generated;
    if (!full) return;
    navigator.clipboard?.writeText(full).then(
      () => {
        state.copied = true;
        updateLiveDisplay();
        window.setTimeout(() => {
          state.copied = false;
          updateLiveDisplay();
        }, 1600);
      },
      () => {
        /* clipboard blocked on file:// — ignore silently */
      },
    );
  });

  const probGrid = el("div", { class: "po-prob-grid", id: "po-prob-grid" });
  const probWrap = el(
    "div",
    { class: "po-probs", id: "po-probs" },
    el(
      "div",
      { class: "po-probs-title" },
      el("span", {}, L({ tr: "Son üretilen karakterin en olası 6 adayı", en: "Top-6 candidate characters for the latest step" })),
      el("span", { class: "po-hint" }, L({ tr: "Vurgulanan kutu seçilen harftir", en: "Highlighted box was sampled" })),
    ),
    probGrid,
  );
  probWrap.hidden = true;

  const ctxToggle = el("input", { type: "checkbox", id: "po-ctx-toggle" }) as HTMLInputElement;
  ctxToggle.checked = state.showContextWin;
  ctxToggle.addEventListener("change", () => {
    state.showContextWin = ctxToggle.checked;
    updateLiveDisplay();
  });

  const quickExps: { label: Text; temp: number; topK: number; topP: number; prompt?: string }[] = [
    { label: { tr: "1) T=0,2 (tekrarlı / güvenli)", en: "1) T=0.2 (safe / repetitive)" }, temp: 0.2, topK: 30, topP: 0.92 },
    { label: { tr: "2) T=1,3 (yaratıcı / cesur)", en: "2) T=1.3 (creative / wild)" }, temp: 1.3, topK: 50, topP: 0.98 },
    { label: { tr: "3) Top-k=3 (dar havuz)", en: "3) Top-k=3 (tight pool)" }, temp: 0.85, topK: 3, topP: 1.0 },
  ];
  const expBar = el(
    "div",
    { class: "po-exp-bar" },
    el("span", { class: "po-hint" }, L({ tr: "3 Hızlı Deney:", en: "3 Quick Experiments:" })),
    ...quickExps.map((ex) => {
      const b = el("button", { type: "button", class: "po-chip" }, L(ex.label));
      b.addEventListener("click", () => {
        stopGeneration();
        state.temperature = ex.temp;
        state.topK = ex.topK;
        state.topP = ex.topP;
        render();
      });
      return b;
    }),
  );

  const stageCard = el(
    "section",
    { class: "card po-stage" },
    el("div", { class: "po-stage-head" }, el("h3", {}, L({ tr: "Üretilen Şiir", en: "Generated Poem" })), statusEl),
    expBar,
    warnEl,
    paperEl,
    el(
      "div",
      { class: "po-stage-foot" },
      el(
        "label",
        { class: "po-hint", style: "display:inline-flex;align-items:center;gap:6px;cursor:pointer" },
        ctxToggle,
        L({
          tr: "Son 64-karakter bağlam penceresini vurgula",
          en: "Highlight active 64-char context window",
        }),
      ),
      btnCopy,
    ),
    probWrap,
  );

  // Collapsible technical note
  const noteCard = el(
    "details",
    { class: "card po-note" },
    el(
      "summary",
      {},
      L({
        tr: "Nasıl çalışıyor? PyTorch ağırlıkları tarayıcıya nasıl taşındı?",
        en: "How does it work? How were the PyTorch weights ported to the browser?",
      }),
    ),
    el(
      "div",
      { class: "po-note-body" },
      el(
        "p",
        {},
        L({
          tr: "PyTorch ile Türkçe şiir derlemi üzerinde eğitilmiş GPT modeli (GPTLanguageModel: Token + Konum Gömmesi → Pre-LN Çok Kafalı Öz-Dikkat + GELU FFN blokları → Katman Normu → Doğrusal Çıkış Matrisi) yeniden eğitilmeden doğrudan tarayıcıya aktarıldı.",
          en: "The PyTorch GPTLanguageModel trained on a Turkish poetry corpus (Token + Position Embeddings → Pre-LN Multi-Head Self-Attention + GELU FFN blocks → LayerNorm → Linear Output Head) was exported directly without retraining.",
        }),
      ),
      el(
        "p",
        {},
        L({
          tr: "2 boyutlu ağırlık matrisleri satır-bazlı 8-bit nicemleme (per-row int8) + gzip ile sıkıştırıldı (3,22M parametreli model 12,8 MB yerine 4,0 MB; PyTorch float32 logitleriyle %100 top-1 eşleşme). 1 boyutlu LayerNorm ve bias vektörleri tam float32 olarak korundu. Sayfa tamamen yerel çalışır (sunucu gerekmez, file:// ile internetsiz de açılır).",
          en: "2D weight matrices are stored with per-row 8-bit quantization + gzip (shrinking the 3.22M model from 12.8 MB to 4.0 MB with 100% top-1 parity against PyTorch float32 logits), while 1D LayerNorm and bias vectors stay full float32. Everything runs locally in your browser (no server needed; works offline over file://).",
        }),
      ),
      el(
        "p",
        {},
        L({
          tr: "GPT mimarisinin adım adım nasıl çalıştığını ve nasıl eğitildiğini görmek için: ",
          en: "To explore how the GPT architecture works and trains step by step: ",
        }),
        el(
          "a",
          { href: "gpt.html" },
          L({ tr: "Bölüm 9 · GPT mimarisi ve canlı eğitim →", en: "Chapter 9 · GPT architecture and live training →" }),
        ),
      ),
    ),
  );

  const foot = el("footer", { class: "po-foot" }, versionLine("po-version", { full: true }));

  host.replaceChildren(hero, el("div", { class: "po-workspace" }, controlsCard, stageCard), noteCard, foot);
  refs = {
    paper: paperEl,
    status: statusEl,
    warn: warnEl,
    probGrid,
    probWrap,
    btnGen,
    btnStop,
    btnCont,
    btnClear,
    btnCopy,
    promptBox,
  };
  document.documentElement.lang = I18N.lang;
  updateLiveDisplay();
}

wireSwitches();
applyStaticTranslations();
render();
document.addEventListener("lang-change", render);
