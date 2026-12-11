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
import { CopyIndex, K } from "../../engines/transformer/copies.ts";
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
let copyResult: { share: number; copied: Uint8Array; places: { at: number; place: number }[] } | null = null;
let scored: { ids: number[]; gpt: Float64Array; tri: Float64Array; cut: number } | null = null;
/** what is typed into the two text boxes but not applied yet: a redraw must not lose it */
let promptDraft: string | null = null;
let scoreDraft: string | null = null;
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
  if (now - lastPress < 500 && writer === lastPressWriter) return; // a double click is one press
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
  return h("div", { class: "eb-rows" }, h("div", { class: "eb-tools" }, input, use), chips);
}

function outputBlock(): HTMLElement {
  const tok = L!.gpt.tok;
  const pieces = [...promptIds, ...steps.map((s) => s.id)].map((id) => tok.vocab[id]);
  const n = promptIds.length;
  const chips = tokenChips(pieces, {
    label: T({ tr: "Başlangıç ve yazılan token'lar", en: "The beginning and the written tokens" }),
    cls: (i) => (i < n ? "prompt" : copyResult?.copied[i] ? "copied" : ""),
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
          tr: `${steps.length} token yazıldı. Model yazdıklarına ortalama ${pct(steps.reduce((a, s) => a + s.p, 0) / steps.length, 0)} olasılık vermişti.`,
          en: `${steps.length === 1 ? "1 token" : `${steps.length} tokens`} written. The model had given what it wrote ${pct(steps.reduce((a, s) => a + s.p, 0) / steps.length, 0)} probability on average.`,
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
            tr: `Adım ${shown + 1}: model “${showToken(tok.vocab[step.id])}” yazdı. ${step.kept === 1 ? "Bu ayarla tek aday kaldı: en olası token." : `Bu ayarla ${int(step.kept)} aday kaldı; olasılıkları onların arasında yeniden dağıtıldı. ${step.kept > 8 ? "İlk sekizi:" : "Hepsi:"}`}`,
            en: `Step ${shown + 1}: the model wrote “${showToken(tok.vocab[step.id])}”. ${step.kept === 1 ? "This setting kept one candidate: the most likely token." : `This setting kept ${int(step.kept)} candidates; their probabilities were shared out among them again. ${step.kept > 8 ? "The first eight:" : "All of them:"}`}`,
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
  return h("div", { class: "eb-rows" }, chips, status, text, detail);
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
  return card(
    h("h2", { text: T({ tr: "Bir başlangıçtan yazdırın", en: "Let it write on from a beginning" }) }),
    intro(
      T({
        tr: "Model her adımda sözlüğün 2.171 token'ının her birine bir olasılık verir; ayarlar bunlardan hangilerinin aday kalacağını seçer, bir rastgele sayı da adaylardan birini. Sıcaklık 0'da her zaman en olası token yazılır. Aynı başlangıç, ayarlar ve tohumla Transformer_Corpus.py'nin generate komutu da aynı metni yazar. Bir token'a tıklayınca o adımın adayları görünür.",
        en: "At every step the model gives each of the vocabulary's 2,171 tokens a probability; the settings choose which of them stay candidates, and a random number chooses one of the candidates. At temperature 0 the most likely token is always written. With the same beginning, settings and seed, the generate command of Transformer_Corpus.py writes the same text. Click a token to see the candidates of its step.",
      }),
    ),
    promptBlock(),
    settingsBlock(),
    toolsHost,
    outHost,
  );
}

// ---------------------------------------------------------------------
// Copied?
// ---------------------------------------------------------------------
async function findCopies(): Promise<void> {
  if (!steps.length || running || (indexing && !copyIndex)) return; // the button is aria-disabled, not disabled
  if (!copyIndex) {
    indexing ??= runSliced(CopyIndex.build(L!.data.train)).then((x) => (copyIndex = x!));
    render();
    await indexing;
  }
  copyResult = copyIndex!.copies([...promptIds, ...steps.map((s) => s.id)]);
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
  look.setAttribute("aria-disabled", String(!steps.length || running || (!!indexing && !copyIndex)));
  let result: Node | null = null;
  if (indexing && !copyIndex)
    result = busy(T({ tr: "Eğitim metninin 8 token'lık parçaları dizinleniyor…", en: "Indexing the training text's runs of 8 tokens…" }));
  else if (copyResult) {
    const tok = L!.gpt.tok;
    const all = [...promptIds, ...steps.map((s) => s.id)];
    result = h(
      "div",
      { class: "eb-rows" },
      h("p", {
        role: "status",
        text: T({
          tr: `Metnin ${K} token'lık parçalarından eğitim metninde aynen geçenlerin payı: ${pct(copyResult.share, 1)} (bir test belgesinin kendi parçalarında bu pay yaklaşık %1,4). Geçen parçalar altı çizili:`,
          en: `${pct(copyResult.share, 1)} of the text's runs of ${K} tokens stand word for word in the training text (for a test document's own runs the share is about 1.4%). The runs found are underlined:`,
        }),
      }),
      tokenChips(
        all.map((id) => tok.vocab[id]),
        {
          label: T({ tr: "Eğitim metninde geçen parçalar", en: "Runs found in the training text" }),
          cls: (i) => (i < promptIds.length ? "prompt" : "") + (copyResult!.copied[i] ? " copied" : ""),
        },
      ),
      copyResult.places.length
        ? h(
            "ul",
            { class: "tf-sources" },
            ...copyResult.places.slice(0, 6).map(({ at, place }) => {
              const d = docAt(place);
              return h("li", { text: `“${tok.decode(all.slice(at, at + K))}…”: ${d.title} (${bname(d.branch)})` });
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
    h("h2", { text: T({ tr: "Ezberden mi yazıyor?", en: "Is it writing from memory?" }) }),
    intro(
      T({
        tr: "Model eğitim metnini 38 kez okudu. Yazdığı metnin art arda 8 token'ı eğitim belgelerinde aynen geçiyorsa o parça ezberden gelmiş olabilir. Arama, eğitim metninin her 8 token'lık parçasının bir dizinini kurar (ilk aramada bir iki saniye).",
        en: "The model read the training text 38 times. If 8 tokens in a row of what it wrote stand word for word in the training documents, that run may come from memory. The search builds an index of every run of 8 tokens of the training text (a second or two the first time).",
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
  if (scored) {
    const s = scored;
    const pieces = s.ids.map((id) => tok.vocab[id]);
    const total = (ps: Float64Array) => ps.reduce((a, p) => a + bits(p), 0);
    const chars = [...tok.decode(s.ids)].length;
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
              tr: `karakter başına ${nf(total(ps) / Math.max(1, chars), 2)} bit`,
              en: `${nf(total(ps) / Math.max(1, chars), 2)} bits per character`,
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
        }),
      );
    result = h(
      "div",
      { class: "eb-rows" },
      row("GPT", s.gpt, "tg-gpt"),
      row(T({ tr: "Üçlü sayım modeli", en: "Trigram counting model" }), s.tri, "tg-tri"),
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
        tr: "Bir dil modeli yazmadan önce bir metne olasılık verir: her token'a, öncekilerden sonra. Aynı token'larla sayarak kurulan üçlü model yalnızca son iki token'a bakar; GPT bütün başlangıca. Karışık sözcüklü cümle ikisini de şaşırtır, ama hangisini daha çok?",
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
