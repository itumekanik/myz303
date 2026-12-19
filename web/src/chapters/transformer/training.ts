/**
 * Chapter 8, Training tab. First the copying toy, trained in this browser with the engine of engines/transformer
 * (the same random numbers and steps as train_toy() in Python): sequences of random symbols whose second half
 * repeats a part of the first at a different place each time. Two attention layers learn to copy all at once after a
 * long plateau; one layer cannot. Then what the trained heads do. Then the GPT's own training, as Python recorded it
 * (the page cannot train it: about 8–13 minutes would give only its first words), and the models trained without
 * one part each. The toy's state lives here; a language switch draws it again.
 */
import { h } from "../../shared/core.js";
import { Rand } from "../../engines/rand.ts";
import { runSliced } from "../../engines/run.ts";
import { initWeights, params, trace } from "../../engines/transformer/gpt.ts";
import { TOY, toyConfig, ToyTrainer, toySequence, type Toy } from "../../engines/transformer/train.ts";
import { chatTrainingCard } from "./chat-training-lesson.ts";
import { button, heatCanvas, int, keepFocus, lineLegend, nf, pct, seg, slider, T, withLab, XYPlot, type Lab } from "./lab.ts";

const state = { layers: 2, heads: 2, seed: 0, replay: 4000 };

interface Run {
  t: Toy;
  trainer: ToyTrainer;
  seconds: number;
}

let L: Lab | null = null;
let started = false;
let current: Run | null = null;
let previous: Run | null = null;
let running = false;
let stopAsked = false;
let lastPress = -Infinity;
const root = (): HTMLElement => document.getElementById("tw-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });
/** Symbols as capital letters: A … X. */
const sym = (s: number): string => String.fromCharCode(65 + s);

const describe = (t: Toy): string =>
  T({
    tr: `${t.layers} katman, ${t.heads} kafa, tohum ${t.seed}`,
    en: `${t.layers} layer${t.layers > 1 ? "s" : ""}, ${t.heads} head${t.heads > 1 ? "s" : ""}, seed ${t.seed}`,
  });

async function train(): Promise<void> {
  previous = current?.trainer.curve.length ? current : previous;
  const t: Toy = { ...TOY, layers: state.layers, heads: state.heads, seed: state.seed };
  current = { t, trainer: new ToyTrainer(t), seconds: 0 };
  running = true;
  stopAsked = false;
  render();
  const started = performance.now();
  const run = current;
  let lastDraw = 0;
  await runSliced(run.trainer.run(), () => {
    run.seconds = (performance.now() - started) / 1000;
    if (performance.now() - lastDraw > 250) {
      lastDraw = performance.now();
      paint();
    }
    return stopAsked;
  });
  run.seconds = (performance.now() - started) / 1000;
  running = false;
  render();
}

function press(): void {
  const now = performance.now();
  if (now - lastPress < 500) return; // a double click is one press: it must not start and stop at once
  lastPress = now;
  if (running) stopAsked = true;
  else void train();
}

// ---------------------------------------------------------------------
// The toy
// ---------------------------------------------------------------------
let paint = (): void => {};

function curves(): HTMLElement {
  const plot = (key: "loss" | "right") => {
    const p = new XYPlot({
      label:
        key === "loss"
          ? T({ tr: "Tekrardaki kayıp, adım adım", en: "The loss on the repeat, step by step" })
          : T({ tr: "Tekrarda doğru tahmin payı, adım adım", en: "The share right on the repeat, step by step" }),
      height: 200,
      xName: T({ tr: "adım", en: "step" }),
      yName: key === "loss" ? T({ tr: "kayıp (nat)", en: "loss (nats)" }) : T({ tr: "doğru", en: "right" }),
      x: [0, TOY.steps],
      y: key === "loss" ? [0, 3.5] : [0, 1],
      yFormat: key === "right" ? (v) => pct(v, 0) : undefined,
      tip: (s, i) => ({
        title: `${s.name}: ${T({ tr: "adım", en: "step" })} ${int(s.x[i])}`,
        rows: [
          {
            value: key === "loss" ? nf(s.y[i], 3) : pct(s.y[i], 0),
            label: key === "loss" ? T({ tr: "kayıp", en: "loss" }) : T({ tr: "doğru", en: "right" }),
          },
        ],
      }),
    });
    return p;
  };
  const loss = plot("loss");
  const right = plot("right");
  paint = () => {
    for (const [p, key] of [
      [loss, "loss"],
      [right, "right"],
    ] as const) {
      const series = [];
      if (previous)
        series.push({
          x: previous.trainer.curve.map((r) => r.step),
          y: previous.trainer.curve.map((r) => r[key]),
          color: "--series-2",
          dash: [5, 4],
          name: describe(previous.t),
        });
      if (current)
        series.push({
          x: current.trainer.curve.map((r) => r.step),
          y: current.trainer.curve.map((r) => r[key]),
          color: "--series-1",
          width: 2,
          name: describe(current.t),
        });
      p.set(series);
    }
    const status = document.getElementById("tw-status");
    if (status) status.textContent = statusText();
  };
  paint();
  return h(
    "div",
    { class: "eb-rows" },
    lineLegend([
      ...(current ? [{ color: "--series-1", text: describe(current.t) }] : []),
      ...(previous
        ? [{ color: "--series-2", text: T({ tr: `önceki: ${describe(previous.t)}`, en: `before: ${describe(previous.t)}` }), dash: [5, 4] }]
        : []),
    ]),
    h("div", { class: "eb-split" }, loss.wrap, right.wrap),
  );
}

function statusText(): string {
  if (!current) return T({ tr: "Henüz eğitilmedi.", en: "Not trained yet." });
  const c = current.trainer.curve;
  const last = c[c.length - 1];
  const jump = c.find((r) => r.right >= 0.9);
  const step = current.trainer.step;
  const base = T({
    tr:
      `${describe(current.t)}: adım ${int(step)} / ${int(current.t.steps)} (${nf(current.seconds, 0)} s)` +
      (last ? `; tekrarda doğru tahmin payı ${pct(last.right, 0)}` : ""),
    en:
      `${describe(current.t)}: step ${int(step)} of ${int(current.t.steps)} (${nf(current.seconds, 0)} s)` +
      (last ? `; ${pct(last.right, 0)} of the repeat right` : ""),
  });
  if (running) return base;
  return (
    base +
    (jump
      ? T({ tr: `. %90'ı ilk kez ${int(jump.step)}. adımda geçti.`, en: `. It first passed 90% at step ${int(jump.step)}.` })
      : T({ tr: ". %90'a hiç ulaşmadı.", en: ". It never reached 90%." }))
  );
}

/** What each trained head does, on 64 fresh sequences: weight on the symbol before, and on the one after the earlier copy. */
function headScores(run: Run): { prev: number; copy: number }[] {
  const { w } = run.trainer;
  const t = run.t;
  const rand = new Rand(777);
  const n = 2 * t.half - 1;
  const out = Array.from({ length: t.layers * t.heads }, () => ({ prev: 0, copy: 0, nPrev: 0, nCopy: 0 }));
  for (let s = 0; s < 64; s++) {
    const { x, h: seg, filler } = toySequence(t, rand);
    const tr = trace(w, x.subarray(0, n));
    tr.blocks.forEach((b, l) => {
      for (let hd = 0; hd < t.heads; hd++) {
        const o = out[l * t.heads + hd];
        for (let i = 1; i < n; i++) {
          o.prev += b.A[(hd * n + i) * n + i - 1];
          o.nPrev++;
        }
        // in the repeat, the symbol at i appeared at i − h; the one to copy stood right after it, at i − h + 1
        for (let i = filler + seg; i < n; i++) {
          o.copy += b.A[(hd * n + i) * n + i - seg + 1];
          o.nCopy++;
        }
      }
    });
  }
  return out.map((o) => ({ prev: o.prev / o.nPrev, copy: o.copy / Math.max(1, o.nCopy) }));
}

function insideCard(): HTMLElement | null {
  const run = current;
  if (!run || running || !run.trainer.curve.length) return null;
  const t = run.t;
  const n = 2 * t.half - 1;
  const { x, h: segLen, filler } = toySequence(t, new Rand(31));
  const tr = trace(run.trainer.w, x.subarray(0, n));
  const guesses: number[] = [];
  for (let i = 0; i < n; i++) {
    let best = 0;
    const z = new Float64Array(t.symbols);
    const d = t.dim;
    const W = run.trainer.w.head!.W;
    for (let v = 0; v < t.symbols; v++) {
      let s = run.trainer.w.head!.b[v];
      for (let k = 0; k < d; k++) s += tr.z[i * d + k] * W[v * d + k];
      z[v] = s;
      if (s > z[best]) best = v;
    }
    guesses.push(best);
  }
  const seqRow = h(
    "div",
    {
      class: "tf-tokens",
      role: "list",
      "aria-label": T({ tr: "Örnek dizi ve modelin tahminleri", en: "An example sequence and the model's guesses" }),
    },
    ...Array.from(x).map((s, i) => {
      const inRepeat = i >= filler + segLen + 1;
      const ok = i > 0 && guesses[i - 1] === s;
      return h(
        "span",
        {
          role: "listitem",
          class: "tf-tok tf-sym" + (i >= filler && i < filler + segLen ? " tf-seg" : "") + (i >= filler + segLen ? " tf-rep" : ""),
        },
        h("span", { class: "tf-tok-text", text: sym(s) }),
        inRepeat ? h("span", { class: ok ? "tf-ok" : "tf-no", text: ok ? "✓" : "✗" }) : null,
      );
    }),
  );
  const scores = headScores(run);
  const maps = h("div", { class: "tf-head-grid" });
  tr.blocks.forEach((b, l) => {
    for (let hd = 0; hd < t.heads; hd++) {
      const s = scores[l * t.heads + hd];
      const name = T({ tr: `Katman ${l + 1} · kafa ${hd + 1}`, en: `Layer ${l + 1} · head ${hd + 1}` });
      maps.append(
        h(
          "figure",
          { class: "tf-head" },
          heatCanvas(b.A.subarray(hd * n * n, (hd + 1) * n * n), n, n, { label: name, cell: 9 }),
          h(
            "figcaption",
            {},
            h("span", { class: "tf-head-name", text: name }),
            h("span", {
              class: "tf-head-tag",
              text: T({
                tr: `önceki sembole ${pct(s.prev, 0)} · kopyanın devamına ${pct(s.copy, 0)}`,
                en: `to the symbol before ${pct(s.prev, 0)} · to the copy's next ${pct(s.copy, 0)}`,
              }),
            }),
          ),
        ),
      );
    }
  });
  return card(
    h("h2", { text: T({ tr: "Eğitilen kafalar ne yapıyor?", en: "What do the trained heads do?" }) }),
    intro(
      T({
        tr: "Bir örnek dizi: koyu çerçeveli semboller tekrarlanan parça, ✓ ve ✗ modelin tekrardaki tahminleri. Altında her kafanın dikkat haritası (satır: bakan konum, sütun: bakılan) ve 64 yeni dizideki ortalaması: bir önceki sembole verdiği ağırlık ve “kopyanın devamına”, yani şimdiki sembolün önceki geçişinin bir sonrasına verdiği ağırlık. İki katmanlı modelde birinci katmanın bir kafası öncekine, ikinci katmanın bir kafası kopyanın devamına bakar: tümevarım kafası (induction head).",
        en: "An example sequence: the symbols with a dark frame are the repeated part, ✓ and ✗ the model's guesses in the repeat. Below, every head's attention map (row: the place that looks, column: the place looked at) and its mean on 64 new sequences: the weight on the symbol before, and on “the copy's next”, the symbol after the current symbol's earlier occurrence. In the two-layer model a head of the first layer looks at the symbol before, a head of the second at the copy's next: an induction head.",
      }),
    ),
    seqRow,
    maps,
  );
}

/** How many numbers the toy learns with the chosen layers and heads. */
const toyParameters = (): number =>
  params(initWeights(toyConfig({ ...TOY, layers: state.layers, heads: state.heads }), new Rand(0))).reduce((n, p) => n + p.data.length, 0);

function toyCard(): HTMLElement {
  const go = button(running ? T({ tr: "Durdur", en: "Stop" }) : T({ tr: "Eğit", en: "Train" }), press, "btn btn-primary");
  go.id = "tw-go";
  const seedSlider = slider(T({ tr: "Tohum", en: "Seed" }), {
    min: 0,
    max: 9,
    step: 1,
    value: state.seed,
    format: (v) => String(v),
    onInput: (v) => (state.seed = v),
  });
  seedSlider.input.id = "tw-seed";
  // the parameter count follows the layers and heads chosen
  const aboutText = (): string =>
    T({
      tr: `Diziler 24 sembolden (A–X) üretilir: önce rastgele bir dolgu, ardından birbirinden farklı 3–8 sembollük bir parça ve aynı parçanın tekrarı gelir. Tekrarın ilk sembolünden sonrası önceden bilinebilir: şimdiki sembolün önceki geçişini bulup bir sonrakini yazmak yeter. Model yalnızca dikkatten oluşan küçük bir GPT (${int(toyParameters())} parametre); her adımda 32 dizi, ${int(TOY.steps)} adım, sayfada bir dakika kadar.`,
      en: `The sequences are made of 24 symbols (A–X): random filler, then a part of 3–8 different symbols and the same part again. After the repeat's first symbol the rest can be known: find the current symbol's earlier occurrence and write the one after it. The model is a small attention-only GPT (${int(toyParameters())} parameters); 32 sequences per step, ${int(TOY.steps)} steps, about a minute on the page.`,
    });
  const about = intro(aboutText());
  return card(
    h("h2", { text: T({ tr: "Kopyalamayı öğrenmek: bir katman mı, iki mi?", en: "Learning to copy: one layer or two?" }) }),
    about,
    h(
      "div",
      { class: "eb-tools" },
      h("span", { class: "eb-count", text: T({ tr: "Katman", en: "Layers" }) }),
      seg(
        [
          [1, "1"],
          [2, "2"],
        ],
        state.layers,
        T({ tr: "Katman sayısı", en: "Number of layers" }),
        (v) => {
          state.layers = v;
          about.textContent = aboutText();
        },
      ),
      h("span", { class: "eb-count", text: T({ tr: "Kafa", en: "Heads" }) }),
      seg(
        [
          [1, "1"],
          [2, "2"],
        ],
        state.heads,
        T({ tr: "Kafa sayısı", en: "Number of heads" }),
        (v) => {
          state.heads = v;
          about.textContent = aboutText();
        },
      ),
      seedSlider,
      go,
    ),
    h("p", { id: "tw-status", class: "eb-count", role: "status", text: statusText() }),
    curves(),
  );
}

// ---------------------------------------------------------------------
// The GPT's training, as Python recorded it
// ---------------------------------------------------------------------
function replayCard(): HTMLElement {
  const g = L!.file.gpt;
  const plot = new XYPlot({
    label: T({ tr: "Ana modelin eğitim ve doğrulama kaybı", en: "The main model's training and validation loss" }),
    height: 220,
    xName: T({ tr: "adım", en: "step" }),
    yName: T({ tr: "kayıp (nat)", en: "loss (nats)" }),
    y: [3, 8],
    tip: (s, i) => ({
      title: `${s.name}: ${T({ tr: "adım", en: "step" })} ${int(s.x[i])}`,
      rows: [{ value: nf(s.y[i], 3), label: T({ tr: "kayıp", en: "loss" }) }],
    }),
  });
  const trainRows = g.history.filter((r) => r.train !== null);
  plot.set([
    { x: trainRows.map((r) => r.step), y: trainRows.map((r) => r.train!), color: "--series-2", name: T({ tr: "eğitim", en: "training" }) },
    {
      x: g.history.map((r) => r.step),
      y: g.history.map((r) => r.valid),
      color: "--series-1",
      width: 2,
      name: T({ tr: "doğrulama", en: "validation" }),
    },
  ]);
  const snap = g.replay.find((r) => r.step === state.replay) ?? g.replay[g.replay.length - 1];
  const picker = seg(
    g.replay.map((r) => [r.step, int(r.step)] as [number, string]),
    snap.step,
    T({ tr: "Eğitimin anı (adım)", en: "The moment of the training (step)" }),
    (v) => {
      state.replay = v;
      keepFocus(root(), render);
    },
  );
  return card(
    h("h2", { text: T({ tr: "Ana model nasıl öğrendi?", en: "How did the main model learn?" }) }),
    intro(
      T({
        tr: `Bölümün GPT'si Transformer_Corpus.py ile bir GPU'da eğitildi: 4.000 adım, her adımda 128 token'lık 32 pencere; ${int(16_384_000)} token, eğitim metninin 38 katı. Sayfada bu eğitim saatler sürerdi; aşağıdaki eğriler ve metinler Python'un kaydı. Bir an seçin: model o adımda üç başlangıçtan ne yazıyordu (sıcaklık 0,8, top-k 40)? Metinleri Python'daki model yazdı, ağırlıkları henüz 8 bite yuvarlanmamışken: sayfanın modeli aynı başlangıç ve tohumla bir süre aynı metni yazar, sonra ayrılabilir.`,
        en: `The chapter's GPT was trained with Transformer_Corpus.py on a GPU: 4,000 steps, 32 windows of 128 tokens per step; ${int(16_384_000)} tokens, 38 times the training text. On the page this would take hours; the curves and texts below are Python's record. Pick a moment: what did the model write from three beginnings at that step (temperature 0.8, top-k 40)? Python's model wrote the texts, before its weights were rounded to 8 bits: the page's model writes the same text from the same beginning and seed for a while, then may part from it.`,
      }),
    ),
    lineLegend([
      { color: "--series-1", text: T({ tr: "doğrulama belgeleri", en: "validation documents" }) },
      {
        color: "--series-2",
        text: T({ tr: "eğitim pencereleri (önceki 100 adımın ortalaması)", en: "training windows (the mean of the 100 steps before)" }),
      },
    ]),
    plot.wrap,
    picker,
    h("p", {
      class: "eb-count",
      text: T({
        tr: `Adım ${int(snap.step)}: doğrulama kaybı ${nf(snap.valid, 2)}`,
        en: `Step ${int(snap.step)}: validation loss ${nf(snap.valid, 2)}`,
      }),
    }),
    h("ul", { class: "tf-samples" }, ...snap.samples.map((s) => h("li", { text: s }))),
    h(
      "details",
      {},
      h("summary", { text: T({ tr: "Ön eğitimin yeniden çalıştırılması", en: "Repeating the pretraining run" }) }),
      h("p", {
        class: "sub",
        text: T({
          tr: "Aynı 4.000 adımlık tarifle RTX 2060 üzerinde yapılan ayrı eğitimde doğrulama kaybı 3.900. adımı seçti. Tam duyarlıklı ağırlıklar 129.381 test hedefinde 3,772 nat/token ve 1,726 bit/karakter verdi. Yukarıdaki eğri ve tarayıcıdaki model bölümün arşiv eğitiminden geliyor.",
          en: "A separate RTX 2060 run with the same 4,000-step recipe selected step 3,900 by validation loss. Full-precision weights achieved 3.772 nats/token and 1.726 bits/character over 129,381 test targets. The chart above and the browser model come from the chapter's archived run.",
        }),
      }),
    ),
  );
}

function variantsCard(): HTMLElement {
  const v = L!.file.variants;
  const NAMES: Record<string, { tr: string; en: string }> = {
    main: { tr: "Bölümün modeli: 4 blok, sinüs konum, √d", en: "The chapter's model: 4 blocks, sine positions, √d" },
    learned: { tr: "Öğrenilen konumlar (GPT-2), √d yok", en: "Learned positions (GPT-2), no √d" },
    sin_unscaled: { tr: "Sinüs konum, √d yok", en: "Sine positions without √d" },
    nopos: { tr: "Konum yok", en: "No positions" },
    noffn: { tr: "İleri beslemeli ağ yok", en: "No feed-forward network" },
    noattn: { tr: "Dikkat yok", en: "No attention" },
    nonorm: { tr: "Normalizasyon yok", en: "No normalisation" },
    noresid: { tr: "Artık bağlantı yok", en: "No residual connection" },
    post: { tr: "Normalizasyon sonra (2017)", en: "Normalisation after (2017)" },
    post_slow: { tr: "Normalizasyon sonra, yavaş ayar", en: "Normalisation after, slow schedule" },
    layers1: { tr: "1 blok", en: "1 block" },
    layers2: { tr: "2 blok", en: "2 blocks" },
    chars: { tr: "Karakter token'ları", en: "Character tokens" },
    merges1000: { tr: "1.000 birleştirme", en: "1,000 merges" },
    merges4000: { tr: "4.000 birleştirme", en: "4,000 merges" },
  };
  const tri = L!.file.ngram.find((g) => g.order === 3)!;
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
          { tr: "Parametre", en: "Parameters" },
          { tr: "Pencere / hedef token", en: "Window / target tokens" },
          { tr: "Bit/karakter (test)", en: "Bits per character (test)" },
          { tr: "Örnek", en: "Sample" },
        ].map((t) => h("th", { scope: "col", text: T(t) })),
      ),
    ),
    h(
      "tbody",
      {},
      ...v.map((r) =>
        h(
          "tr",
          { class: r.name === "main" ? "yo-total" : null },
          h("th", { scope: "row", text: T(NAMES[r.name] ?? { tr: r.name, en: r.name }) }),
          h("td", { text: int(r.parameters) }),
          h("td", { text: r.context !== undefined && r.targets !== undefined ? `${int(r.context)} / ${int(r.targets)}` : "—" }),
          h("td", { text: nf(r.bpc, 3) }),
          h("td", { class: "tf-sample-cell", text: r.sample.slice(0, 90) + (r.sample.length > 90 ? "…" : "") }),
        ),
      ),
      h(
        "tr",
        {},
        h("th", { scope: "row", text: T({ tr: "Sayarak: üçlü model", en: "Counting: trigram model" }) }),
        h("td", { text: "—" }),
        h("td", { text: tri.context !== undefined && tri.targets !== undefined ? `${int(tri.context)} / ${int(tri.targets)}` : "—" }),
        h("td", { text: nf(tri.bpc, 3) }),
        h("td", { text: "" }),
      ),
    ),
  );
  return card(
    h("h2", { text: T({ tr: "Bir parçası eksik modeller", en: "Models with one part missing" }) }),
    intro(
      T({
        tr: "Tek tohumlu Python eğitimlerinde veri ve adım bütçesi ortak. Bazı satırlarda birden fazla ayar değişiyor. Karakter başına bit aynı test belgelerinde ölçülür. Tokenizer değişirse hedef sayısı, bağlam ayarı değişirse pencere de değişir. Tablodaki GPT satırları tam Python ağırlıklarını kullanır. Örnekler sıcaklık 0,8 ile “Betonarme kirişlerde” başlangıcından yazıldı.",
        en: "These single-seed Python runs share the data and training budget. Some rows change multiple settings. Bits per character is measured on the same test documents. The target count varies with the tokenizer, and the window varies with the context setting. The GPT rows here use the full Python checkpoint weights. Samples start with “Betonarme kirişlerde” at temperature 0.8.",
      }),
    ),
    h("div", { class: "yo-table-wrap" }, table),
  );
}

function render(): void {
  const lesson = L;
  if (!lesson) return;
  keepFocus(root(), () =>
    root().replaceChildren(
      h(
        "p",
        { class: "sub try-cue" },
        T({
          tr: "Bu sekmede dört deney var: (1) GPT'nin 4.000 adımlık eğitim kaydının adım adım tekrarı; (2) Sohbet SFT kayıp maskelemesi; (3) Tarayıcıda 2 katmanlı kopyalama oyuncağını (tümevarım kafası) canlı eğitmek; (4) Bir parçası eksik (ablasyon) modellerin karşılaştırması.",
          en: "Four studies on this tab: (1) step-by-step replay of GPT's 4,000-step training; (2) Chat SFT loss masking; (3) live browser training of the 2-layer copying toy (induction head); (4) ablation table of models with one part removed.",
        }),
      ),
      h("div", { class: "eb-tab" }, replayCard(), chatTrainingCard(lesson.gpt), toyCard(), insideCard(), variantsCard()),
    ),
  );
}

function revealTargetedSection(): void {
  const hash = location.hash;
  if (!hash.startsWith("#egitim/")) return;
  const id = hash.slice("#egitim/".length).split("?")[0];
  if (!id || !id.startsWith("tw-")) return;
  const hostDetails = root().closest("details");
  if (hostDetails) hostDetails.open = true;
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
}

function start(): void {
  if (started) {
    revealTargetedSection();
    return;
  }
  started = true;
  withLab(root(), (l) => {
    L = l;
    render();
    revealTargetedSection();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "train") start();
});
window.addEventListener("hashchange", revealTargetedSection);
document.addEventListener("lang-change", () => {
  if (L) render();
});
