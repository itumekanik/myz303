/**
 * Chapter 8, Generate tab. The GPT writes on from a beginning, token by token, with the sampling of
 * engines/transformer/sample.ts: with the same beginning, settings and seed it writes what generate() of
 * Transformer_Corpus.py writes. Every step keeps the candidates it chose from. Then: which runs of the written text
 * stand word for word in the training documents (is it copied?); and a text scored token by token, by the GPT and
 * by the trigram model counted on the same tokens.
 */
import { h } from "../../shared/core.js";
import { Rand } from "../../engines/rand.ts";
import { runSliced } from "../../engines/run.ts";
import { CopyIndex, K, type CopyMatches } from "../../engines/transformer/copies.ts";
import { softmaxInPlace } from "../../engines/transformer/gpt.ts";
import { surprise } from "../../engines/transformer/read.ts";
import { candidates, nextToken, Writer, type Sampling } from "../../engines/transformer/sample.ts";
import {
  bname,
  busy,
  button,
  candidateList,
  int,
  keepFocus,
  nf,
  pct,
  PROMPTS,
  seg,
  showToken,
  slider,
  T,
  tokenChips,
  topK,
  withLab,
  type Lab,
} from "./page.ts";
import { routePilot, writingDraftLink } from "./route-task.ts";

/** A written token: its number, its probability under the model (temperature 1), and the candidates it was drawn from. */
interface Step {
  id: number;
  p: number;
  /** the candidates of the sampling setting (the first eight) and how many the setting kept */
  cands: { id: number; p: number }[];
  kept: number;
  /** the written token's place among the setting's candidates (0: the first) and its probability there */
  rank: number;
  pick: number;
  /** the model's own eight most likely tokens, and the written token's place among all tokens */
  model: { id: number; p: number }[];
  modelRank: number;
}

const SCORE_EXAMPLES = [
  "Betonarme bir kirişte çekme kuvvetini donatı taşır, beton ise basınç bölgesinde çalışır.",
  "Kirişte bir betonarme taşır donatı kuvvetini çekme, basınç beton ise çalışır bölgesinde.",
  "Kanalda akım nehir rejimindeyse Froude sayısı birden küçüktür.",
];

const state = {
  prompt: PROMPTS[0],
  temperature: 0.8,
  topK: 40,
  topP: 1,
  length: 40,
  seed: 1,
  selected: null as number | null,
  score: SCORE_EXAMPLES[0],
  scoreSelected: null as number | null,
};

let L: Lab | null = null;
let started = false;
let promptIds: number[] = [];
let steps: Step[] = [];
let writer: Writer | null = null;
let rand: Rand | null = null;
let running = false;
let stopAsked = false;
let lastPress = -Infinity;
/** the writer the last press was for: a press for another beginning or setting is never a double click */
let lastPressWriter: Writer | null = null;
let copyIndex: CopyIndex | null = null;
let indexing: Promise<CopyIndex> | null = null;
let copyResult: CopyMatches | null = null;
let scored: { ids: number[]; gpt: Float64Array; tri: Float64Array; cut: number } | null = null;
/** what is typed into the two text boxes but not applied yet: a redraw must not lose it */
let promptDraft: string | null = null;
let scoreDraft: string | null = null;
let samplingOpen = false;
/** the parts that change while the model writes; the boxes and sliders around them are left alone */
let toolsHost: HTMLElement | null = null;
let outHost: HTMLElement | null = null;
let copiesHost: HTMLElement | null = null;

const root = (): HTMLElement => document.getElementById("tg-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });
const sampling = (): Sampling => ({ temperature: state.temperature, topK: state.topK, topP: state.topP });

/** Starts again from the beginning: the prompt's tokens, no written token, a new random sequence of the seed. */
function restart(): void {
  stopAsked = true;
  promptIds = L!.gpt.tok.encode(state.prompt);
  steps = [];
  writer = new Writer(L!.gpt.w, promptIds);
  rand = new Rand(state.seed);
  state.selected = null;
  copyResult = null;
}

/** One token: the scores after the text so far (given, or computed now), the candidates of the setting, a draw. */
function writeOne(scores?: Float64Array): void {
  const z = scores ?? writer!.scores();
  copyResult = null; // a search made before is about a shorter text
  const { order, p } = candidates(z, sampling());
  const id = nextToken(z, rand!, sampling());
  const probs = Float64Array.from(z);
  softmaxInPlace(probs);
  const rank = order.indexOf(id);
  let modelRank = 0;
  for (let u = 0; u < probs.length; u++) if (probs[u] > probs[id] || (probs[u] === probs[id] && u < id)) modelRank++;
  steps.push({
    id,
    p: probs[id],
    cands: Array.from(order.subarray(0, 8), (t, i) => ({ id: t, p: p[i] })),
    kept: order.length,
    rank,
    pick: p[rank],
    model: topK(probs, 8),
    modelRank,
  });
  writer!.add(id);
}

function* writeSteps(): Generator<number, void> {
  while (steps.length < state.length) {
    const z = yield* writer!.scoreSteps(); // past 128 tokens a whole pass: it yields after every block
    writeOne(z);
    yield steps.length;
  }
}

async function writeAll(): Promise<void> {
  running = true;
  stopAsked = false;
  renderLive();
  const startedWith = writer;
  await runSliced(writeSteps(), () => {
    if (writer === startedWith) renderLive();
    return stopAsked || writer !== startedWith;
  });
  running = false;
  renderLive();
}

function press(): void {
  const now = performance.now();
  if (now - lastPress < 500 && writer === lastPressWriter) return; // a double click is one press (Stop works after it)
  lastPress = now;
  lastPressWriter = writer;
  if (running) stopAsked = true;
  else if (steps.length < state.length) void writeAll();
}

// ---------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------
function settingsBlock(): HTMLElement {
  // a slider applies its value when it is let go: a redraw under the pointer would end the drag
  const changed = () => {
    restart();
    render();
  };
  const temp = slider(T({ tr: "Sıcaklık", en: "Temperature" }), {
    min: 0,
    max: 2,
    step: 0.1,
    value: state.temperature,
    format: (v) => (v === 0 ? T({ tr: "0 (açgözlü)", en: "0 (greedy)" }) : nf(v, 1)),
    onChange: (v) => {
      state.temperature = v;
      changed();
    },
  });
  temp.input.id = "tg-temp";
  const topP = slider("top-p", {
    min: 0.1,
    max: 1,
    step: 0.05,
    value: state.topP,
    format: (v) => (v >= 1 ? T({ tr: "1 (hepsi)", en: "1 (all)" }) : nf(v, 2)),
    onChange: (v) => {
      state.topP = v;
      changed();
    },
  });
  topP.input.id = "tg-topp";
  const length = slider(T({ tr: "Yazılacak token", en: "Tokens to write" }), {
    min: 10,
    max: 120,
    step: 10,
    value: state.length,
    format: (v) => String(v),
    onChange: (v) => {
      state.length = v;
      if (steps.length > v) changed();
      else render();
    },
  });
  length.input.id = "tg-length";
  const seed = slider(T({ tr: "Tohum", en: "Seed" }), {
    min: 0,
    max: 30,
    step: 1,
    value: state.seed,
    format: (v) => String(v),
    onChange: (v) => {
      state.seed = v;
      changed();
    },
  });
  seed.input.id = "tg-seed";
  return h(
    "div",
    { class: "eb-rows" },
    h("div", { class: "eb-tools" }, temp, topP),
    h(
      "div",
      { class: "eb-tools" },
      h("span", { class: "eb-count", text: "top-k" }),
      seg(
        [
          [0, T({ tr: "Hepsi", en: "All" })],
          [40, "40"],
          [10, "10"],
          [5, "5"],
          [1, "1"],
        ],
        state.topK,
        "top-k",
        (v) => {
          state.topK = v;
          changed();
          keepFocus(root(), render);
        },
      ),
    ),
    h("div", { class: "eb-tools" }, length, seed),
  );
}

function promptBlock(): HTMLElement {
  const input = h("input", {
    type: "text",
    id: "tg-prompt",
    class: "eb-input eb-wide",
    value: promptDraft ?? state.prompt,
    "aria-label": T({ tr: "Başlangıç metni", en: "The beginning" }),
    "aria-describedby": "tg-prompt-help",
    spellcheck: "false",
  }) as HTMLInputElement;
  input.addEventListener("input", () => (promptDraft = input.value));
  const go = () => {
    state.prompt = input.value;
    promptDraft = null;
    restart();
    keepFocus(root(), render);
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") go();
  });
  const chips = h("div", { class: "eb-tools", role: "group", "aria-label": T({ tr: "Örnek başlangıçlar", en: "Example beginnings" }) });
  for (const p of PROMPTS)
    chips.append(
      button(
        p,
        () => {
          state.prompt = p;
          promptDraft = null;
          restart();
          keepFocus(root(), render);
        },
        "btn btn-small",
      ),
    );
  const use = button(T({ tr: "Bu başlangıçla", en: "Use this beginning" }), go);
  use.id = "tg-use";
  return h(
    "div",
    { class: "eb-rows" },
    h("div", { class: "eb-tools" }, input, use),
    h("p", {
      id: "tg-prompt-help",
      class: "eb-muted",
      text: T({
        tr: "Yeni başlangıcı uygulamak için Enter'a veya Bu başlangıçla düğmesine basın.",
        en: "Apply an edited beginning with Enter or Use this beginning.",
      }),
    }),
    chips,
  );
}

function outputBlock(): HTMLElement {
  const tok = L!.gpt.tok;
  const pieces = [...promptIds, ...steps.map((s) => s.id)].map((id) => tok.vocab[id]);
  const n = promptIds.length;
  const context = L!.gpt.w.cfg.context;
  const chips = tokenChips(pieces, {
    label: T({ tr: "Başlangıç ve yazılan token'lar", en: "The beginning and the written tokens" }),
    cls: (i) => (i < n ? "prompt" : copyResult?.copied[i - n] ? "copied" : ""),
    shade: (i) => (i < n ? null : steps[i - n].p),
    note: (i) =>
      i < n
        ? T({ tr: `${showToken(pieces[i])} (başlangıç)`, en: `${showToken(pieces[i])} (beginning)` })
        : T({
            tr: `${showToken(pieces[i])}: modelin olasılığı ${pct(steps[i - n].p, 1)}`,
            en: `${showToken(pieces[i])}: the model's probability ${pct(steps[i - n].p, 1)}`,
          }),
    selected: state.selected === null ? null : n + state.selected,
    onPick: (i) => {
      if (i < n) return;
      state.selected = i - n;
      keepFocus(root(), render);
    },
    focus: "tg-tok",
  });
  const written = tok.decode(steps.map((s) => s.id));
  const text = h("p", { class: "tf-text" }, h("span", { class: "eb-muted", text: tok.decode(promptIds) }), h("strong", { text: written }));
  const status = h("p", {
    class: "eb-count",
    role: "status",
    text: steps.length
      ? T({
          tr: `${steps.length} token yazıldı. Bir token seçerek o adımdaki adayları inceleyin.`,
          en: `${steps.length === 1 ? "1 token" : `${steps.length} tokens`} written. Pick a token to inspect the candidates at that step.`,
        })
      : T({ tr: "Henüz token yazılmadı.", en: "No token written yet." }),
  });
  const shown = state.selected ?? steps.length - 1;
  const step = steps[shown];
  const detail = step
    ? h(
        "div",
        { class: "at-step" },
        h("p", {
          text: T({
            tr: `Adım ${shown + 1}: model “${showToken(tok.vocab[step.id])}” token’ına ${pct(step.p, 2)} olasılık verdi. Örnekleme ayarlarıyla bu token’ın seçilme olasılığı ${pct(step.pick, 2)} oldu. Bu yüzdeler yazılan bilginin doğruluğunu ölçmez.`,
            en: `Step ${shown + 1}: the model assigned “${showToken(tok.vocab[step.id])}” a probability of ${pct(step.p, 2)}. With these sampling settings, its chance of being selected was ${pct(step.pick, 2)}. Neither percentage measures factual accuracy.`,
          }),
        }),
        h("p", {
          class: "eb-muted",
          text:
            step.kept === 1
              ? T({
                  tr: "Tek aday kaldı, en olası token seçildi.",
                  en: "Only one candidate remained, so the most likely token was selected.",
                })
              : T({
                  tr: `Örneklemede ${int(step.kept)} aday kaldı. ${step.kept > 8 ? "İlk sekiz aday ve seçilen token gösteriliyor." : "Tüm adaylar aşağıda."}`,
                  en: `Sampling kept ${int(step.kept)} candidates. ${step.kept > 8 ? "The top eight and the chosen token are shown." : "All candidates are shown below."}`,
                }),
        }),
        candidateList(step.cands, tok.vocab, step.id, { id: step.id, p: step.pick, rank: step.rank }),
        h("p", {
          class: "eb-muted",
          text: T({
            tr: "Modelin kendi olasılıkları (sıcaklık 1, kesme yok):",
            en: "The model's own probabilities (temperature 1, nothing cut):",
          }),
        }),
        candidateList(step.model, tok.vocab, step.id, { id: step.id, p: step.p, rank: step.modelRank }),
      )
    : null;
  const contextUsed = Math.min(writer!.ids.length, context);
  const cut = Math.max(0, pieces.length - context);
  return h(
    "div",
    { class: "eb-rows" },
    chips,
    h("p", {
      class: "eb-muted",
      text: cut
        ? T({
            tr: `Sonraki tahminde son ${context} token kullanılır. Baştaki ${cut} token yalnızca görüntülenir.`,
            en: `The next prediction uses the last ${context} tokens. The first ${cut} are shown for reading.`,
          })
        : T({
            tr: `Sonraki tahmin için ${contextUsed}/${context} token. ${pieces.length < context ? "Belge başlangıcı [DOC] da sayılır." : "Pencere doldu, [DOC] artık dışarıda."}`,
            en: `${contextUsed}/${context} tokens for the next prediction. ${pieces.length < context ? "This includes the document marker [DOC]." : "The full window now excludes [DOC]."}`,
          }),
    }),
    status,
    text,
    !running && written.trim() ? writingDraftLink(tok.decode(promptIds), written) : null,
    detail,
  );
}

/** Write one, write them all (or stop), start again. */
function writeButtons(): HTMLElement[] {
  const go = button(running ? T({ tr: "Durdur", en: "Stop" }) : T({ tr: "Hepsini yaz", en: "Write them all" }), press, "btn btn-primary");
  go.id = "tg-go";
  const one = button(T({ tr: "Bir token yaz", en: "Write one token" }), () => {
    if (running || steps.length >= state.length) return;
    writeOne();
    state.selected = null;
    keepFocus(root(), render);
  });
  one.id = "tg-one";
  one.setAttribute("aria-disabled", String(running || steps.length >= state.length)); // `disabled` would lose the focus
  const again = button(T({ tr: "Baştan", en: "Start again" }), () => {
    restart();
    keepFocus(root(), render);
  });
  again.id = "tg-again";
  return [one, go, again];
}

/** While the model writes: only the buttons, the text and the copies change; the boxes and sliders stay put. */
function renderLive(): void {
  if (!L) return;
  if (!toolsHost?.isConnected || !outHost?.isConnected || !copiesHost?.isConnected) return render();
  keepFocus(root(), () => {
    toolsHost!.replaceChildren(...writeButtons());
    outHost!.replaceChildren(outputBlock());
    copiesHost!.replaceChildren(...copiesBody().filter((n): n is Node => n !== null));
  });
}

function writeCard(): HTMLElement {
  toolsHost = h("div", { class: "eb-tools" }, ...writeButtons());
  outHost = h("div", {}, outputBlock());
  const settings = h(
    "details",
    { id: "tg-settings", open: samplingOpen },
    h("summary", { text: T({ tr: "Örnekleme ayarları", en: "Sampling settings" }) }),
    settingsBlock(),
  ) as HTMLDetailsElement;
  settings.addEventListener("toggle", () => {
    if (settings.isConnected) samplingOpen = settings.open;
  });
  return card(
    h("h2", { text: T({ tr: "Bir başlangıçtan yazdırın", en: "Let it write on from a beginning" }) }),
    intro(
      T({
        tr: "İlk olarak Bir token yaz'a basın ve çıkan token'ı seçin. Modelin kendi olasılıklarıyla örneklemede kalan adayları karşılaştırın. Sonra sıcaklığı 0'a çekip aynı başlangıcı deneyin: her adımda en olası token yazılır.",
        en: "Start by writing one token and selecting it. Compare the model's original probabilities with the candidates kept for sampling. Then set the temperature to 0 and try the same prompt: each step writes the most probable token.",
      }),
    ),
    routePilot(),
    promptBlock(),
    toolsHost,
    settings,
    outHost,
  );
}

// ---------------------------------------------------------------------
// Copied?
// ---------------------------------------------------------------------
async function findCopies(): Promise<void> {
  if (steps.length < K || running || indexing) return;
  const currentSteps = steps;
  const ids = steps.map((step) => step.id);
  if (!copyIndex) {
    indexing = runSliced(CopyIndex.build(L!.data.train)).then((x) => x!);
    render();
    try {
      copyIndex = await indexing;
    } finally {
      indexing = null;
    }
  }
  if (steps === currentSteps && steps.length === ids.length && !running) copyResult = copyIndex.copies(ids);
  render();
}

/** The training document a place of the training stream belongs to. */
function docAt(place: number): { title: string; branch: string } {
  const s = L!.data.train;
  let k = -1;
  for (let i = 0; i <= place; i++) if (s[i] === 0) k++;
  const doc = L!.docs[L!.data.parts.train[Math.max(0, k)]];
  return { title: doc.title, branch: doc.branch };
}

/** The search button and its result. */
function copiesBody(): (Node | null)[] {
  const look = button(T({ tr: "Eğitim metninde ara", en: "Look it up in the training text" }), () => void findCopies());
  look.id = "tg-copies";
  look.setAttribute("aria-disabled", String(steps.length < K || running || !!indexing));
  let result: Node | null = null;
  if (indexing && !copyIndex)
    result = busy(T({ tr: "Eğitim metninin 8 token'lık parçaları dizinleniyor…", en: "Indexing the training text's runs of 8 tokens…" }));
  else if (steps.length < K || (copyResult && !copyResult.total))
    result = h("p", {
      role: "status",
      text: T({
        tr: `Bu ölçüm için bir belge sınırı içermeyen en az ${K} ardışık üretilen token gerekiyor.`,
        en: `This measure needs at least ${K} consecutive generated tokens without a document boundary.`,
      }),
    });
  else if (copyResult) {
    const tok = L!.gpt.tok;
    const ids = steps.map((s) => s.id);
    const { copied, found, places, total } = copyResult;
    result = h(
      "div",
      { class: "eb-rows" },
      h("p", {
        role: "status",
        text: T({
          tr: `Üretilen ${K} token'lık parçalardan eğitim metninde aynen geçenlerin payı: ${pct(found / total, 1)} (${found}/${total}). Bulunan parçaların altı çizili.`,
          en: `Training-text matches among generated runs of ${K} tokens: ${pct(found / total, 1)} (${found}/${total}). Matching runs are underlined.`,
        }),
      }),
      tokenChips(
        ids.map((id) => tok.vocab[id]),
        {
          label: T({ tr: "Eğitim metninde geçen parçalar", en: "Runs found in the training text" }),
          cls: (i) => (copied[i] ? "copied" : ""),
        },
      ),
      places.length
        ? h(
            "ul",
            { class: "tf-sources" },
            ...places.slice(0, 6).map(({ at, place }) => {
              const d = docAt(place);
              return h("li", { text: `“${tok.decode(ids.slice(at, at + K))}” — ${d.title} (${bname(d.branch)})` });
            }),
          )
        : null,
    );
  }
  return [h("div", { class: "eb-tools" }, look), result];
}

function copiesCard(): HTMLElement {
  copiesHost = h("div", { class: "eb-rows" }, ...copiesBody());
  return card(
    h("h2", { text: T({ tr: "Eğitim metniyle birebir eşleşme", en: "Exact matches in the training text" }) }),
    intro(
      T({
        tr: "Yalnızca modelin ürettiği sekizli token grupları bir eğitim belgesinde aranır. Eşleşme metnin örtüştüğünü gösterir. Modelin onu nasıl ürettiğini anlamak için başka bir deney gerekir.",
        en: "The search looks for groups of eight generated tokens within individual training documents. A match shows text overlap. Finding how the model produced it takes a separate experiment.",
      }),
    ),
    copiesHost,
  );
}

// ---------------------------------------------------------------------
// Scoring a text
// ---------------------------------------------------------------------
function scoreText(): void {
  const tok = L!.gpt.tok;
  const all = tok.encode(state.score);
  const C = L!.gpt.w.cfg.context;
  const ids = all.slice(0, C);
  const gpt = surprise(L!.gpt.w, [0, ...ids]);
  const full = [0, ...ids];
  const tri = new Float64Array(ids.length);
  for (let i = 1; i < full.length; i++) tri[i - 1] = L!.trigram.p(full.slice(Math.max(0, i - 2), i), full[i]);
  scored = { ids, gpt, tri, cut: all.length - ids.length };
  state.scoreSelected = null;
}

const bits = (p: number): number => -Math.log2(p);

function scoreCard(): HTMLElement {
  const tok = L!.gpt.tok;
  const area = h("textarea", {
    id: "tg-score-text",
    class: "eb-text",
    rows: "3",
    "aria-label": T({ tr: "Puanlanacak metin", en: "The text to score" }),
  }) as HTMLTextAreaElement;
  area.value = scoreDraft ?? state.score;
  area.addEventListener("input", () => (scoreDraft = area.value));
  const go = button(
    T({ tr: "Puanla", en: "Score it" }),
    () => {
      state.score = area.value;
      scoreDraft = null;
      scoreText();
      keepFocus(root(), render);
    },
    "btn btn-primary",
  );
  go.id = "tg-score";
  const examples = h("div", { class: "eb-tools", role: "group", "aria-label": T({ tr: "Örnek metinler", en: "Example texts" }) });
  SCORE_EXAMPLES.forEach((text, k) =>
    examples.append(
      button(
        [
          T({ tr: "Örnek cümle", en: "An example sentence" }),
          T({ tr: "Aynı kelimeler, karışık", en: "The same words, shuffled" }),
          T({ tr: "Başka bir dal", en: "Another branch" }),
        ][k],
        () => {
          state.score = text;
          scoreDraft = null;
          scoreText();
          keepFocus(root(), render);
        },
        "btn btn-small",
      ),
    ),
  );
  let result: Node | null = null;
  if (scored && !scored.ids.length) {
    result = h("p", {
      role: "status",
      text: T({ tr: "Puanlamak için bir metin girin.", en: "Enter some text to score." }),
    });
  } else if (scored) {
    const s = scored;
    const pieces = s.ids.map((id) => tok.vocab[id]);
    const total = (ps: Float64Array) => ps.reduce((a, p) => a + bits(p), 0);
    const chars = [...tok.decode(s.ids)].length;
    const unknown = s.ids.filter((id) => id === 1).length;
    const selected = state.scoreSelected;
    const row = (name: string, ps: Float64Array, key: string) =>
      h(
        "div",
        { class: "eb-row" },
        h(
          "div",
          { class: "eb-row-head" },
          h("strong", { text: name }),
          h("span", {
            class: "eb-count",
            text: T({
              tr: `karakter başına ${nf(total(ps) / chars, 2)} bit`,
              en: `${nf(total(ps) / chars, 2)} bits per character`,
            }),
          }),
        ),
        tokenChips(pieces, {
          label: name,
          shade: (i) => Math.min(1, bits(ps[i]) / 16),
          note: (i) =>
            T({
              tr: `${showToken(pieces[i])}: olasılık ${pct(ps[i], 2)}, ${nf(bits(ps[i]), 1)} bit`,
              en: `${showToken(pieces[i])}: probability ${pct(ps[i], 2)}, ${nf(bits(ps[i]), 1)} bits`,
            }),
          focus: key,
          selected,
          onPick: (i) => {
            state.scoreSelected = i;
            render();
          },
        }),
      );
    result = h(
      "div",
      { class: "eb-rows" },
      row("GPT", s.gpt, "tg-gpt"),
      row(T({ tr: "Üçlü sayım modeli", en: "Trigram counting model" }), s.tri, "tg-tri"),
      h("p", {
        role: "status",
        text:
          selected === null
            ? T({
                tr: "İki modelin olasılığını yan yana okumak için bir token seçin.",
                en: "Select a token to read both models' probabilities side by side.",
              })
            : T({
                tr: `${showToken(pieces[selected])} — GPT: ${pct(s.gpt[selected], 2)}, ${nf(bits(s.gpt[selected]), 1)} bit. Üçlü: ${pct(s.tri[selected], 2)}, ${nf(bits(s.tri[selected]), 1)} bit.`,
                en: `${showToken(pieces[selected])} — GPT: ${pct(s.gpt[selected], 2)}, ${nf(bits(s.gpt[selected]), 1)} bits. Trigram: ${pct(s.tri[selected], 2)}, ${nf(bits(s.tri[selected]), 1)} bits.`,
              }),
      }),
      h("p", {
        class: "eb-muted",
        text: T({
          tr: `İki model aynı ${s.ids.length} hedef token'ı puanladı (${chars} normalize karakter, ${unknown} bilinmeyen karakter). [DOC] başlangıç bağlamıdır.`,
          en: `Both models scored the same ${s.ids.length} target tokens (${chars} normalised characters, ${unknown} unknown characters). [DOC] supplies the starting context.`,
        }),
      }),
      h("p", {
        class: "eb-muted",
        text: T({
          tr:
            `Koyu token, modeli çok şaşırtan token'dır (−log₂ p bit; 16 bit ve üstü en koyu). Toplam bit sayısı ${nf(total(s.gpt), 0)} (GPT) ve ${nf(total(s.tri), 0)} (üçlü model).` +
            (s.cut ? ` Model en çok 128 token gördüğü için son ${s.cut} token puanlanmadı.` : ""),
          en:
            `A dark token surprised the model a lot (−log₂ p bits; 16 bits and more is the darkest). ${nf(total(s.gpt), 0)} bits in all (GPT) and ${nf(total(s.tri), 0)} (trigram model).` +
            (s.cut ? ` The model sees at most 128 tokens, so the last ${s.cut} were not scored.` : ""),
        }),
      }),
    );
  }
  return card(
    h("h2", { text: T({ tr: "Bir metni puanlayın", en: "Score a text" }) }),
    intro(
      T({
        tr: "Bir dil modeli metin yazmadan önce her token'a, kendisinden önceki bağlama göre bir olasılık atar. Aynı token'larla sayarak kurulan üçlü model yalnızca son iki token'a bakar; GPT ise bütün başlangıca. Kelimeleri karıştırılmış cümle ikisini de şaşırtır, ama hangisini daha çok?",
        en: "Before it writes, a language model gives a text a probability: to every token, after the ones before it. The trigram model counted on the same tokens looks at the last two tokens only; the GPT at the whole beginning. The sentence with its words shuffled surprises both, but which one more?",
      }),
    ),
    area,
    h("div", { class: "eb-tools" }, go, examples),
    result,
  );
}

// ---------------------------------------------------------------------
function render(): void {
  if (!L) return;
  keepFocus(root(), () => root().replaceChildren(h("div", { class: "eb-tab" }, writeCard(), copiesCard(), scoreCard())));
}

function start(): void {
  if (started) return;
  started = true;
  withLab(root(), (l) => {
    L = l;
    restart();
    scoreText();
    render();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "generate") start();
});
document.addEventListener("lang-change", () => {
  if (L) render();
});
