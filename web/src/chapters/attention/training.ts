/**
 * Chapter 7, Training tab: first the three models Attention_Corpus.py trained on the whole corpus (their test
 * scores and validation curves, data/attention-models.js); then a layer of attention trained in this browser on
 * up to three branches, with the engine of engines/attention (the same random numbers and steps as PyTorch).
 * Switch one thing (positions, the weights, heads, frozen vectors), train again, and the curves of the previous
 * training stay for comparison. The training survives a language switch: its state lives here, the page draws it.
 */
import { h } from "../../shared/core.js";
import { runSliced } from "../../engines/run.ts";
import { BRANCHES } from "../../engines/text/text.ts";
import { evaluateSteps, SETTINGS, Trainer, type EpochRow, type Score, type Settings } from "../../engines/attention/model.ts";
import { frequencyScore } from "../../engines/attention/read.ts";
import { corpusData, type Data } from "../../engines/attention/sentences.ts";
import {
  bname,
  button,
  guesses,
  guessList,
  hide,
  int,
  keepFocus,
  lineLegend,
  MODEL_NAMES,
  MODEL_ORDER,
  nf,
  pct,
  run as forwardPass,
  seg,
  sentenceView,
  slider,
  T,
  withLab,
  XYPlot,
  type Lab,
} from "./page.ts";

const state = {
  branches: ["betonarme", "hidrolik"],
  mix: "attention" as Settings["mix"],
  positions: "sin" as Settings["positions"],
  heads: 2,
  freeze: false,
  epochs: 6,
};

interface Run {
  s: Settings;
  branches: string[];
  data: Data;
  trainer: Trainer;
  /** a validation sentence and its blank, shown after every epoch */
  example: { words: string[]; ids: Int32Array; at: number };
  seconds: number;
  test: Score | null;
  frequency: Score | null;
}

let L: Lab | null = null;
let started = false;
let current: Run | null = null;
let previous: Run | null = null;
let running = false;
let stopAsked = false;
/** the status line, written in the language of the moment it is drawn (a language switch redraws it) */
let statusOf: (() => string) | null = null;
/** when the train/stop button was last pressed: a double click is one press, it must not start and stop at once */
let lastPress = -Infinity;
/** draws the training's state into whatever the page shows now (render() sets it) */
let paint: (() => void) | null = null;
const root = (): HTMLElement => document.getElementById("aw-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });

const describe = (s: Settings): string =>
  [
    s.mix === "attention" ? T({ tr: "dikkat", en: "attention" }) : T({ tr: "eşit ağırlık", en: "same weight" }),
    s.positions === "sin" ? T({ tr: "sinüs konum", en: "sine positions" }) : T({ tr: "konumsuz", en: "no positions" }),
    s.mix === "attention" ? T({ tr: `${s.heads} başlık`, en: `${s.heads} head${s.heads > 1 ? "s" : ""}` }) : null,
    s.freeze ? T({ tr: "vektörler sabit", en: "vectors fixed" }) : null,
  ]
    .filter(Boolean)
    .join(", ");

// ---------------------------------------------------------------------
// The three models of Attention_Corpus.py
// ---------------------------------------------------------------------
function pythonCard(): HTMLElement {
  const f = L!.file;
  const rows = [
    { name: T({ tr: "Yalnızca kelime sıklığı", en: "Word frequency alone" }), test: f.frequency.test, epoch: "—" },
    ...(["uniform", "nopos", "attention"] as const).map((m) => ({
      name: T(MODEL_NAMES[m]),
      test: f.models[m].test,
      epoch: String(f.models[m].epoch),
    })),
  ];
  const table = h(
    "table",
    { class: "yo-table" },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        ...[
          { tr: "Model", en: "Model" },
          { tr: "İlk tahmin", en: "Top-1" },
          { tr: "İlk beş", en: "Top-5" },
          { tr: "Kayıp", en: "Loss" },
          { tr: "Saklanan tur", en: "Epoch kept" },
        ].map((t) => h("th", { scope: "col", text: T(t) })),
      ),
    ),
    h(
      "tbody",
      {},
      ...rows.map((r) =>
        h(
          "tr",
          {},
          h("th", { scope: "row", text: r.name }),
          h("td", { text: pct(r.test.top1, 1) }),
          h("td", { text: pct(r.test.top5, 1) }),
          h("td", { text: nf(r.test.loss, 2) }),
          h("td", { text: r.epoch }),
        ),
      ),
    ),
  );
  const colors = ["--series-1", "--series-2", "--series-3"];
  const curve = (key: "top5" | "loss") => {
    const plot = new XYPlot({
      label:
        key === "top5"
          ? T({
              tr: "Üç modelin doğrulama cümlelerinde ilk beş isabeti, tur tur",
              en: "The three models' top-5 on the validation sentences, epoch by epoch",
            })
          : T({ tr: "Üç modelin doğrulama kaybı, tur tur", en: "The three models' validation loss, epoch by epoch" }),
      height: 210,
      xName: T({ tr: "tur", en: "epoch" }),
      yName: key === "top5" ? T({ tr: "ilk beş isabet", en: "top-5" }) : T({ tr: "doğrulama kaybı", en: "validation loss" }),
      tip: (s, i) => ({
        title: `${s.name}`,
        rows: [
          {
            value: key === "top5" ? pct(Number(s.y[i]), 1) : nf(Number(s.y[i]), 3),
            label: T({ tr: `tur ${int(Number(s.x[i]))}`, en: `epoch ${int(Number(s.x[i]))}` }),
          },
        ],
      }),
    });
    plot.set(
      MODEL_ORDER.map((m, k) => ({
        x: f.models[m].history.map((r) => r.epoch),
        y: f.models[m].history.map((r) => (key === "top5" ? r.valid.top5 : r.valid.loss)),
        color: colors[k],
        name: T(MODEL_NAMES[m]),
      })),
    );
    return plot.wrap;
  };
  return card(
    h("h2", { text: T({ tr: "Bütün derlemle eğitilmiş üç model", en: "Three models trained on the whole corpus" }) }),
    intro(
      T({
        tr: `Attention_Corpus.py üç modeli aynı verilerle eğitti: 150 belgenin 13.562 cümlesiyle; her daldan bir belgenin 1.363 cümlesi turu seçmek için (doğrulama), 6. bölümün ayırdığı 45 belgenin 4.035 cümlesi test için. Her turda her cümlenin bilinen kelimelerinin %15'i gizlenir. Doğrulama kaybının en düşük olduğu tur saklandı. Tablo test cümlelerindeki ${int(f.frequency.test.blanks)} boşluğun sonucu: ilk tahminin ve ilk beşin isabeti, ortalama kayıp (−log p); sayfaya gelen modellerle ölçüldü (kelime vektörleri 8 bit; Python'un kendi çıktısı binde bir iki farklı). Bir uyarı: dikkat katmanı test cümleleriyle hiç eğitilmedi, ama başladığı vektörler (6. bölümün word2vec'i ve sözlüğü) bütün belgelerle, test belgeleri dahil, kuruldu. Test sayıları bu yüzden biraz iyimser olabilir; üç modelin karşılaştırması etkilenmez, üçü de aynı vektörlerden başlar.`,
        en: `Attention_Corpus.py trained three models on the same data: the 13,562 sentences of 150 documents; the 1,363 sentences of one document per branch to choose the epoch (validation), the 4,035 sentences of the 45 documents chapter 6 keeps apart to test. Every epoch hides 15% of every sentence's known words. The epoch with the lowest validation loss was kept. The table is the result on the test sentences' ${int(f.frequency.test.blanks)} blanks: the share right at the first guess and among the first five, and the mean loss (−log p); measured with the models sent to the page (word vectors in 8 bits; Python's own output differs by a thousandth or two). A warning: the attention layer was never trained on the test sentences, but the vectors it starts from (chapter 6's word2vec and its vocabulary) were built from all the documents, the test documents included. So the test scores may be a little optimistic; the comparison of the three models is not affected, since all three start from the same vectors.`,
      }),
    ),
    h("div", { class: "yo-table-wrap" }, table),
    h(
      "p",
      { class: "sub" },
      T({
        tr: `Okuması: bağlam yardım ediyor. İlk beş isabet yalnızca sıklıkla %${nf(f.frequency.test.top5 * 100, 1)}, eşit ağırlıkla %${nf(f.models.uniform.test.top5 * 100, 1)}. Sırayı görmeyen dikkat ilk beşte eşit ağırlıktan pek iyi değil (kayıpta ise konumlu modele yakın: olasılıkları daha iyi dağıtıyor ama doğru kelimeyi öne koyamıyor). Konum eklenince ilk beş %${nf(f.models.attention.test.top5 * 100, 1)}, ilk tahmin %${nf(f.models.attention.test.top1 * 100, 1)} oluyor. İsabet mütevazı: 6.775 kelimeden biri, yaklaşık 250 bin kelimelik bir derlemle.`,
        en: `Reading it: context helps. Top-5 is ${nf(f.frequency.test.top5 * 100, 1)}% with frequency alone, ${nf(f.models.uniform.test.top5 * 100, 1)}% with the same weight. Attention that does not see the order is hardly better than the same weight at top-5 (in loss, though, it is close to the model with positions: it spreads its probabilities better but cannot put the right word first). With positions, top-5 becomes ${nf(f.models.attention.test.top5 * 100, 1)}% and the first guess ${nf(f.models.attention.test.top1 * 100, 1)}%. The scores are modest: one word of 6,775, with a corpus of about 250 thousand words.`,
      }),
    ),
    h("div", { class: "rq-pair" }, curve("top5"), curve("loss")),
    lineLegend(MODEL_ORDER.map((m, k) => ({ color: colors[k], text: T(MODEL_NAMES[m]) }))),
  );
}

// ---------------------------------------------------------------------
// Training in the browser
// ---------------------------------------------------------------------
/** The sets of the chosen branches, as a training would cut them (kept per choice: a few tens of ms each). */
const sizeCache = new Map<string, { train: number; valid: number; test: number; vocab: number }>();
function sizesOf(branches: string[]): { train: number; valid: number; test: number; vocab: number } {
  const ids = BRANCHES.map((b) => b.id).filter((b) => branches.includes(b));
  const key = ids.join("+");
  let s = sizeCache.get(key);
  if (!s) {
    const d = corpusData(L!.docs, L!.vocab, ids, undefined, L!.rows);
    s = { train: d.train.length, valid: d.valid.length, test: d.test.length, vocab: d.vocab.length };
    sizeCache.set(key, s);
  }
  return s;
}
const settingsOf = (): Settings => ({
  ...SETTINGS,
  mix: state.mix,
  positions: state.positions,
  heads: state.mix === "attention" ? state.heads : 2,
  freeze: state.freeze,
  epochs: state.epochs,
});

/** A validation sentence with a content word to hide: 8–14 words, the longest known word inside it. */
function exampleOf(data: Data): Run["example"] {
  const V = data.vocab.length;
  const rows = data.valid.length ? data.valid : data.test;
  const row = rows.find((r) => r.words.length >= 8 && r.words.length <= 14) ?? rows[0];
  let at = 1;
  for (let i = 1; i < row.words.length - 1; i++) if (row.ids[i] < V && row.words[i].length > row.words[at].length) at = i;
  return { words: row.words, ids: row.ids, at };
}

function press(): void {
  const now = performance.now();
  if (now - lastPress < 500) return;
  lastPress = now;
  void train();
}

async function train(): Promise<void> {
  if (running) {
    stopAsked = true;
    return;
  }
  const l = L!;
  running = true;
  stopAsked = false;
  const branches = BRANCHES.map((b) => b.id).filter((b) => state.branches.includes(b));
  const s = settingsOf();
  statusOf = () => T({ tr: "Cümleler hazırlanıyor…", en: "Preparing the sentences…" });
  paint?.();
  await runSliced(
    (function* () {
      yield;
    })(),
  );
  const data = corpusData(l.docs, l.vocab, branches, undefined, l.rows);
  const V = data.vocab.length;
  const vectors = new Float64Array(V * s.dim);
  data.vocab.forEach((w, i) => {
    const j = l.data.index.get(w)!;
    vectors.set(l.sgns.subarray(j * s.dim, (j + 1) * s.dim), i * s.dim);
  });
  if (current && current.trainer.history.length) previous = current;
  current = {
    s,
    branches,
    data,
    trainer: new Trainer(V, s, data.train, data.valid, data.counts, vectors),
    example: exampleOf(data),
    seconds: 0,
    test: null,
    frequency: null,
  };
  const run = current;
  const t0 = performance.now();
  render();
  for (let e = 0; e < s.epochs; e++) {
    const te = performance.now();
    const row = await runSliced(
      (function* (): Generator<unknown, EpochRow> {
        const gen = run.trainer.epochSteps();
        let last = -1;
        for (;;) {
          const r = gen.next();
          if (r.done) return r.value;
          const done = Math.round(Number(r.value) * 100);
          if (done !== last) {
            last = done;
            statusOf = () => T({ tr: `Tur ${e + 1} / ${s.epochs}: %${done}`, en: `Epoch ${e + 1} / ${s.epochs}: ${done}%` });
            paint?.();
          }
          yield;
        }
      })(),
      () => stopAsked,
    );
    if (!row) {
      const done = run.trainer.history.length;
      statusOf = () =>
        T({
          tr: `Durduruldu; ${done} / ${s.epochs} tur bitti.`,
          en: `Stopped; ${done} / ${s.epochs} epochs done.`,
        });
      break;
    }
    run.seconds = (performance.now() - t0) / 1000;
    const took = (performance.now() - te) / 1000;
    statusOf = () =>
      T({
        tr: `Tur ${e + 1} / ${s.epochs} bitti (${nf(took, 1)} s): eğitim kaybı ${nf(row.train, 3)}, doğrulama kaybı ${nf(row.valid!.loss, 3)}, doğrulamada ilk beş ${pct(row.valid!.top5, 1)}.`,
        en: `Epoch ${e + 1} / ${s.epochs} done (${nf(took, 1)} s): training loss ${nf(row.train, 3)}, validation loss ${nf(row.valid!.loss, 3)}, top-5 on validation ${pct(row.valid!.top5, 1)}.`,
      });
    paint?.();
  }
  const best = run.trainer.best;
  if (best && !stopAsked) {
    statusOf = () => T({ tr: "Test cümleleri deneniyor…", en: "Trying the test sentences…" });
    paint?.();
    run.test = await runSliced(evaluateSteps(best.w, data.test));
    run.frequency = frequencyScore(data.counts, data.test);
    statusOf = () =>
      T({
        tr: `Bitti, ${nf(run.seconds, 0)} s. ${best.epoch}. turun ağırlıkları saklandı (doğrulama kaybı en düşük).`,
        en: `Done, ${nf(run.seconds, 0)} s. The weights of epoch ${best.epoch} were kept (the lowest validation loss).`,
      });
  }
  running = false;
  stopAsked = false;
  render();
}

function lossPlot(): XYPlot {
  return new XYPlot({
    label: T({ tr: "Eğitim ve doğrulama kaybı, tur tur", en: "Training and validation loss, epoch by epoch" }),
    height: 220,
    xStep: 1,
    xName: T({ tr: "tur", en: "epoch" }),
    yName: T({ tr: "kayıp (−log p)", en: "loss (−log p)" }),
    tip: (s, i) => ({
      title: s.name ?? "",
      rows: [{ value: nf(Number(s.y[i]), 3), label: T({ tr: `tur ${int(Number(s.x[i]))}`, en: `epoch ${int(Number(s.x[i]))}` }) }],
    }),
  });
}

function accPlot(): XYPlot {
  return new XYPlot({
    label: T({ tr: "Doğrulama cümlelerinde ilk beş isabet, tur tur", en: "Top-5 on the validation sentences, epoch by epoch" }),
    height: 220,
    xStep: 1,
    yFormat: (v) => pct(v, 0),
    xName: T({ tr: "tur", en: "epoch" }),
    yName: T({ tr: "doğrulamada ilk beş", en: "top-5 on validation" }),
    tip: (s, i) => ({
      title: s.name ?? "",
      rows: [{ value: pct(Number(s.y[i]), 1), label: T({ tr: `tur ${int(Number(s.x[i]))}`, en: `epoch ${int(Number(s.x[i]))}` }) }],
    }),
  });
}

/** A run's curve, and a dot on every epoch (a curve of one epoch is a dot alone). */
function seriesOf(r: Run, dashed: boolean, key: "train" | "valid" | "top5") {
  const hist = r.trainer.history;
  const name = (t: { tr: string; en: string }) => `${T(t)}${dashed ? T({ tr: " (önceki)", en: " (previous)" }) : ""}`;
  const line = {
    x: hist.map((x) => x.epoch),
    y: hist.map((x) => (key === "train" ? x.train : key === "valid" ? x.valid!.loss : x.valid!.top5)),
    color: key === "valid" ? "--series-2" : "--series-1",
    width: dashed ? 1.5 : 2.2,
    dash: dashed ? [5, 4] : undefined,
    name: name(
      key === "train"
        ? { tr: "eğitim", en: "training" }
        : key === "valid"
          ? { tr: "doğrulama", en: "validation" }
          : { tr: "ilk beş", en: "top-5" },
    ),
  };
  return [line, { ...line, dots: true, width: dashed ? 2.2 : 3, dash: undefined }];
}

function exampleView(r: Run): HTMLElement {
  const w = r.trainer.w;
  const { words: ws, ids, at } = r.example;
  const V = w.V;
  const x = hide(ids, at, V);
  const pass = forwardPass(w, x);
  const n = ws.length;
  const rows: Node[] = [];
  for (let head = 0; head < w.heads; head++)
    rows.push(
      h(
        "div",
        { class: "eb-row" },
        h("div", { class: "eb-row-head" }, h("strong", { text: T({ tr: `${head}. başlık`, en: `Head ${head}` }) })),
        sentenceView(ws, {
          weights: pass.A.subarray((head * n + at) * n, (head * n + at + 1) * n),
          selected: at,
          hidden: at,
          label: T({ tr: `${head}. başlığın ağırlıkları`, en: `The weights of head ${head}` }),
        }),
      ),
    );
  return h(
    "div",
    { class: "eb-rows" },
    h("p", {
      class: "sub",
      text: T({
        tr: `Bir doğrulama cümlesi (${bname(r.data.valid.find((s) => s.ids === ids)?.branch ?? r.branches[0])}): "${ws[at]}" gizli. Modelin şimdiki ağırlıklarıyla boşluk nereye bakıyor ve ne tahmin ediliyor? Her tur bitince yenilenir.`,
        en: `A validation sentence (${bname(r.data.valid.find((s) => s.ids === ids)?.branch ?? r.branches[0])}): "${ws[at]}" is hidden. With the model's weights as they are now, where does the blank look and what is guessed? Redrawn after every epoch.`,
      }),
    }),
    ...rows,
    guessList(guesses(w, pass, at, 5), r.data.vocab, ids[at]),
  );
}

function trainCard(): HTMLElement {
  const lock = running;
  const picker = h(
    "div",
    {
      class: "eb-branches",
      role: "group",
      "aria-label": T({ tr: "Eğitimin dalları (en çok üç)", en: "The training's branches (at most three)" }),
    },
    ...BRANCHES.map((b) => {
      const on = state.branches.includes(b.id);
      const chip = h("button", {
        type: "button",
        class: "eb-chip",
        "aria-pressed": String(on),
        text: T(b),
        "data-branch": b.id,
      }) as HTMLButtonElement;
      chip.disabled = lock;
      chip.addEventListener("click", () => {
        if (on) {
          if (state.branches.length > 1) state.branches = state.branches.filter((x) => x !== b.id);
        } else {
          state.branches = [...state.branches, b.id];
          if (state.branches.length > 3) state.branches.shift();
        }
        render();
      });
      return chip;
    }),
  );
  const mix = seg(
    [
      ["attention", T({ tr: "Dikkat", en: "Attention" })],
      ["uniform", T({ tr: "Eşit ağırlık", en: "Same weight" })],
    ],
    state.mix,
    T({ tr: "Ağırlıklar", en: "Weights" }),
    (v) => {
      state.mix = v as Settings["mix"];
      render();
    },
  );
  const positions = seg(
    [
      ["sin", T({ tr: "Sinüs konum kodları", en: "Sine position codes" })],
      ["none", T({ tr: "Konum yok", en: "No positions" })],
    ],
    state.positions,
    T({ tr: "Konum", en: "Positions" }),
    (v) => (state.positions = v as Settings["positions"]),
  );
  const heads = seg(
    [1, 2, 5].map((k) => [k, T({ tr: `${k} başlık`, en: `${k} head${k > 1 ? "s" : ""}` })] as [number, string]),
    state.heads,
    T({ tr: "Başlık sayısı", en: "Heads" }),
    (v) => (state.heads = v),
  );
  const freeze = h("input", { type: "checkbox" }) as HTMLInputElement;
  freeze.checked = state.freeze;
  freeze.addEventListener("change", () => (state.freeze = freeze.checked));
  const epochs = slider(T({ tr: "Tur", en: "Epochs" }), {
    min: 1,
    max: 15,
    step: 1,
    value: state.epochs,
    format: (v) => String(v),
    onInput: (v) => (state.epochs = v),
  });
  for (const el of [mix, positions, heads]) for (const b of el.querySelectorAll("button")) (b as HTMLButtonElement).disabled = lock;
  freeze.disabled = lock;
  epochs.input.disabled = lock;
  freeze.id = "aw-freeze";
  epochs.input.id = "aw-epochs";
  const go = button(
    running ? T({ tr: "■ Durdur", en: "■ Stop" }) : T({ tr: "▶ Eğit", en: "▶ Train" }),
    press,
    running ? "btn" : "btn primary",
  );
  go.id = "aw-go";
  const status = h("p", {
    class: "eb-busy",
    role: "status",
    text: statusOf?.() ?? T({ tr: "Ayarları seçip Eğit'e basın.", en: "Choose the settings and press Train." }),
  });
  const lp = lossPlot();
  const ap = accPlot();
  const exampleBox = h("div", {});
  const resultBox = h("div", { "aria-live": "polite" });
  const draw = () => {
    status.textContent = statusOf?.() ?? T({ tr: "Ayarları seçip Eğit'e basın.", en: "Choose the settings and press Train." });
    const runs = [current, previous].filter((r): r is Run => !!r && r.trainer.history.length > 0);
    const loss = runs.flatMap((r) => [...seriesOf(r, r === previous, "train"), ...seriesOf(r, r === previous, "valid")]);
    const acc = runs.flatMap((r) => seriesOf(r, r === previous, "top5"));
    // the whole planned training from the start (whole epochs; a little room for the first and last dots), top-5 from 0
    const x: [number, number] = [0.75, Math.max(2, ...runs.map((r) => r.s.epochs)) + 0.25];
    const top = Math.max(0, ...runs.flatMap((r) => r.trainer.history.map((e) => e.valid!.top5)));
    lp.set(loss, { x });
    ap.set(acc, { x, y: [0, Math.min(1, Math.ceil((top + 0.02) * 10) / 10)] });
    exampleBox.replaceChildren(current && current.trainer.history.length ? exampleView(current) : h("span"));
    const r = current;
    resultBox.replaceChildren(
      r && r.test && r.frequency
        ? h(
            "p",
            { class: "ei-big" },
            T({
              tr: `Test (${r.branches.map(bname).join(", ")}; ${int(r.test.blanks)} boşluk): ilk tahmin ${pct(r.test.top1, 1)}, ilk beş ${pct(r.test.top5, 1)}, kayıp ${nf(r.test.loss, 2)}. Yalnızca sıklıkla: ${pct(r.frequency.top1, 1)}, ${pct(r.frequency.top5, 1)}, ${nf(r.frequency.loss, 2)}.`,
              en: `Test (${r.branches.map(bname).join(", ")}; ${int(r.test.blanks)} blanks): top-1 ${pct(r.test.top1, 1)}, top-5 ${pct(r.test.top5, 1)}, loss ${nf(r.test.loss, 2)}. With frequency alone: ${pct(r.frequency.top1, 1)}, ${pct(r.frequency.top5, 1)}, ${nf(r.frequency.loss, 2)}.`,
            }),
          )
        : h("span"),
    );
  };
  paint = draw;
  const sizes = sizesOf(state.branches);
  const legendItems = [
    { color: "--series-1", text: T({ tr: "eğitim (bu eğitim)", en: "training (this run)" }) },
    { color: "--series-2", text: T({ tr: "doğrulama (bu eğitim)", en: "validation (this run)" }) },
    ...(previous
      ? [
          {
            color: "--series-1",
            text: T({ tr: `önceki eğitim: ${describe(previous.s)}`, en: `previous run: ${describe(previous.s)}` }),
            dash: [5, 4],
          },
        ]
      : []),
  ];
  draw();
  return card(
    h("h2", { text: T({ tr: "Tarayıcıda eğitin", en: "Train in the browser" }) }),
    intro(
      T({
        tr: `Aynı model bu sayfada, Python'daki adımlarla eğitilir (bölümün motoru PyTorch'la adım adım aynı sayıları verir). Bütün derlem bir tur için 1 dakikadan uzun sürer; burada en çok üç dalla çalışılır. Kelime vektörleri 6. bölümün word2vec'iyle başlar; sözlük seçilen dalların eğitim cümlelerinde en az iki kez geçen kelimelerdir. Bir şeyi değiştirip yeniden eğitin: önceki eğitimin eğrileri kesik çizgiyle kalır.`,
        en: `The same model is trained on this page, with the steps of Python (the chapter's engine gives the same numbers as PyTorch, step for step). The whole corpus takes more than a minute per epoch; here it works with up to three branches. The word vectors start from chapter 6's word2vec; the vocabulary is the words that occur at least twice in the chosen branches' training sentences. Change one thing and train again: the previous run's curves stay as dashed lines.`,
      }),
    ),
    picker,
    h("p", {
      class: "sub",
      text: T({
        tr: `${int(sizes.train)} eğitim, ${int(sizes.valid)} doğrulama, ${int(sizes.test)} test cümlesi; ${int(sizes.vocab)} kelimelik sözlük.`,
        en: `${int(sizes.train)} training, ${int(sizes.valid)} validation, ${int(sizes.test)} test sentences; a vocabulary of ${int(sizes.vocab)} words.`,
      }),
    }),
    h("div", { class: "eb-tools" }, mix, state.mix === "attention" ? heads : null),
    h(
      "div",
      { class: "eb-tools" },
      positions,
      h("label", { class: "eb-check" }, freeze, h("span", { text: T({ tr: "Kelime vektörleri sabit", en: "Word vectors fixed" }) })),
    ),
    h("div", { class: "eb-tools" }, epochs, go),
    status,
    h("div", { class: "rq-pair" }, lp.wrap, ap.wrap),
    lineLegend(legendItems),
    resultBox,
    exampleBox,
  );
}

function render(): void {
  if (!L) return;
  keepFocus(root(), () => root().replaceChildren(h("div", { class: "eb-tab" }, pythonCard(), trainCard())));
}

function begin(): void {
  if (started) return;
  started = true;
  withLab(root(), (l) => {
    L = l;
    render();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "train") begin();
});
document.addEventListener("lang-change", () => {
  if (L) render();
});
