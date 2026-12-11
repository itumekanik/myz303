/**
 * Chapter 7, Attention map tab: a sentence through the three trained models (data/attention-models.js). Click a
 * word: where it looks, head by head, and the whole matrix of weights. Hide it: the models' five best guesses for
 * the blank, and where the blank looks. At the end, how far each head of the main model looks on average.
 */
import { h } from "../../shared/core.js";
import type { Text } from "../../shared/chapters.ts";
import {
  bname,
  button,
  encode,
  guesses,
  guessList,
  hide,
  int,
  lineLegend,
  MODEL_NAMES,
  MODEL_NOTES,
  MODEL_ORDER,
  nf,
  pc,
  rankOf,
  run,
  seg,
  sentenceView,
  T,
  weightMatrix,
  withLab,
  XYPlot,
  type Lab,
  type ModelName,
} from "./page.ts";

/**
 * Sentences of the 45 test documents (the models never read them), and the word worth hiding: the main model's
 * first guess is right and both companions rank it third or lower (found on all test sentences of 5–13 words).
 */
export const EXAMPLES: { text: string; hide: number; branch: string }[] = [
  { text: "buna güçlü kolon zayıf kiriş denir", hide: 3, branch: "celik" },
  { text: "bir kirişte eğilme momenti m kesitin üst yarısında basınç alt yarısında çekme doğurur", hide: 2, branch: "celik" },
  { text: "gövde kesme kuvvetini taşır başlıklar eğilmeyi", hide: 1, branch: "celik" },
  { text: "problem kritik derinlik froude sayısı ve hidrolik sıçrama", hide: 4, branch: "hidrolik" },
  { text: "sönüm oranı ξ c c cr boyutsuzdur", hide: 0, branch: "deprem" },
  { text: "iki ucu ankastre kirişin sehimi ise basit mesnetli kirişin yalnızca beşte biridir", hide: 6, branch: "celik" },
  { text: "gidiş dönüş fark sınırı bu iş için mm", hide: 1, branch: "olcme" },
  { text: "yürüme yolunda dağınık atık takılma tehlikesi olasılık şiddet", hide: 7, branch: "is-guvenligi" },
  { text: "üç büyüklükten akım ve hız doğrudan ölçülür yoğunluk ise çoğu zaman dolaylı bulunur", hide: 10, branch: "ulastirma-trafik" },
  { text: "narinlik basınç çubuğunun burkulma boyunun atalet yarıçapına oranıdır boyutsuzdur", hide: 4, branch: "mekanik" },
  { text: "yeraltı suyu zeminden geçerken çevresindeki mineralleri çözer", hide: 0, branch: "su-kaynaklari" },
];

const state = {
  example: 0 as number | null,
  text: EXAMPLES[0].text,
  model: "attention" as ModelName,
  selected: EXAMPLES[0].hide as number | null,
  hidden: true,
};

let L: Lab | null = null;
let started = false;
const root = (): HTMLElement => document.getElementById("aa-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });

const HEAD_NOTES: Text[] = [
  {
    tr: "Ortalamada 0. başlık kendisine ve iki yanındaki kelimelere bakar (aşağıdaki eğri). [MASK] ise kendine pek bakmaz: vektörü bilgi taşımaz.",
    en: "On average head 0 looks at itself and the words on either side (the curve below). [MASK], though, hardly looks at itself: its vector carries no information.",
  },
  { tr: "Ortalamada 1. başlık ağırlığını bütün cümleye yayar.", en: "On average head 1 spreads its weight over the whole sentence." },
];

function sentence(): { words: string[]; ids: Int32Array } {
  return encode(state.text, L!.vocab, L!.data.index, L!.models.attention.s.maxLen);
}

/** The sentence chips: a click chooses the word that looks (and, with "hide", the word to guess). */
function pickerView(ws: string[], ids: Int32Array, redraw: () => void): HTMLElement {
  const V = L!.vocab.length;
  return sentenceView(ws, {
    selected: state.selected,
    hidden: state.hidden ? state.selected : null,
    unknown: (i) => ids[i] === V,
    label: T({ tr: "Cümlenin kelimeleri: birini seçin", en: "The sentence's words: choose one" }),
    onPick: (i) => {
      state.selected = i;
      redraw();
    },
  });
}

function lookCard(): HTMLElement {
  const box = h("div", { class: "eb-rows", "aria-live": "polite" });
  const draw = () => {
    const { words: ws, ids } = sentence();
    const V = L!.vocab.length;
    const w = L!.models[state.model];
    if (state.selected !== null && state.selected >= ws.length) state.selected = ws.length - 1;
    const i = state.selected;
    const x = state.hidden && i !== null && ids[i] < V ? hide(ids, i, V) : ids;
    const hiddenNow = state.hidden && i !== null && ids[i] < V;
    const pass = run(w, x);
    const n = ws.length;
    const parts: (Node | null)[] = [
      h("h3", { class: "eb-h3", text: T({ tr: "Cümle (bir kelimeye tıklayın)", en: "The sentence (click a word)" }) }),
      pickerView(ws, ids, draw),
    ];
    if (ids.some((id) => id === V))
      parts.push(
        h("p", {
          class: "sub",
          text: T({
            tr: "Soluk kelimeler sözlükte yok ([UNK]): model onları tek bir ortak vektörle görür.",
            en: "Faded words are not in the vocabulary ([UNK]): the model sees them with one shared vector.",
          }),
        }),
      );
    if (i !== null) {
      const who = hiddenNow ? "[MASK]" : ws[i];
      for (let head = 0; head < w.heads; head++) {
        const row = pass.A.subarray((head * n + i) * n, (head * n + i + 1) * n);
        parts.push(
          h("h3", {
            class: "eb-h3",
            text: T({
              tr: `${head}. başlık: "${who}" nereye bakıyor?`,
              en: `Head ${head}: where does "${who}" look?`,
            }),
          }),
          sentenceView(ws, {
            weights: row,
            selected: i,
            hidden: hiddenNow ? i : null,
            label: T({ tr: `${head}. başlığın ağırlıkları`, en: `The weights of head ${head}` }),
          }),
        );
        if (state.model === "attention") parts.push(h("p", { class: "sub", text: T(HEAD_NOTES[head] ?? HEAD_NOTES[1]) }));
      }
      if (state.model === "uniform")
        parts.push(
          h("p", {
            class: "sub",
            text: T({
              tr: `Bu modelde ağırlıklar öğrenilmez: her öbür kelime 1/${n - 1} = %${nf(100 / (n - 1), 1)} alır, kendisi 0. İki başlık aynıdır. 6. bölümün düz ortalaması budur.`,
              en: `In this model the weights are not learned: every other word gets 1/${n - 1} = ${nf(100 / (n - 1), 1)}%, the word itself 0. Both heads are the same. This is chapter 6's plain average.`,
            }),
          }),
        );
      if (state.model === "nopos")
        parts.push(
          h("p", {
            class: "sub",
            text: T({
              tr: "Konumsuz model aynı kelimeye cümlenin neresinde olursa olsun aynı ağırlığı verir: ağırlık yalnızca kelimelerin vektörlerinden gelir.",
              en: "The model without positions gives a word the same weight wherever it stands in the sentence: the weight comes from the words' vectors alone.",
            }),
          }),
        );
    }
    box.replaceChildren(...parts);
    drawGuesses();
    drawMatrices();
  };
  look = draw;
  const models = seg(
    MODEL_ORDER.map((m) => [m, T(MODEL_NAMES[m])] as [ModelName, string]),
    state.model,
    T({ tr: "Model", en: "Model" }),
    (v) => {
      state.model = v;
      note.textContent = T(MODEL_NOTES[v]);
      draw();
    },
  );
  const note = h("p", { class: "sub", text: T(MODEL_NOTES[state.model]) });
  const hideBox = h("input", { type: "checkbox" }) as HTMLInputElement;
  hideBox.checked = state.hidden;
  hideBox.addEventListener("change", () => {
    state.hidden = hideBox.checked;
    draw();
  });
  const examples = h(
    "select",
    { class: "eb-input", "aria-label": T({ tr: "Örnek cümle", en: "Example sentence" }) },
    ...EXAMPLES.map((e, k) =>
      h("option", { value: String(k), text: `${bname(e.branch)}: ${e.text.length > 60 ? `${e.text.slice(0, 58)}…` : e.text}` }),
    ),
    h("option", { value: "own", text: T({ tr: "Kendi cümleniz (aşağıya yazın)", en: "Your own sentence (type it below)" }) }),
  ) as HTMLSelectElement;
  examples.value = state.example === null ? "own" : String(state.example);
  const input = h("input", {
    type: "text",
    class: "eb-input eb-wide",
    value: state.text,
    "aria-label": T({ tr: "Cümle", en: "Sentence" }),
  }) as HTMLInputElement;
  examples.addEventListener("change", () => {
    if (examples.value === "own") {
      state.example = null;
      input.focus();
      return;
    }
    const e = EXAMPLES[Number(examples.value)];
    state.example = Number(examples.value);
    state.text = e.text;
    state.selected = e.hide;
    state.hidden = true;
    hideBox.checked = true;
    input.value = e.text;
    draw();
  });
  const take = () => {
    state.text = input.value;
    state.example = null;
    examples.value = "own";
    const { words: ws } = sentence();
    const blank = ws.indexOf("[MASK]");
    state.selected = blank >= 0 ? blank : Math.min(state.selected ?? 0, Math.max(0, ws.length - 1));
    draw();
  };
  input.addEventListener("change", take);
  draw();
  return card(
    h("h2", { text: T({ tr: "Dikkat haritası", en: "The attention map" }) }),
    intro(
      T({
        tr: `Örnek cümleler bölümün test belgelerinden: modeller onları eğitimde hiç görmedi. Bir kelimeye tıklayın: dikkat katmanı o kelimenin yeni vektörünü hesaplarken cümlenin her kelimesine ne kadar ağırlık veriyor, iki başlıkta ayrı ayrı (ağırlıklar her başlıkta %100 eder). "Seçilen kelimeyi gizle" açıkken kelime [MASK] olur ve modeller onu tahmin eder: eğitimde yaptıkları iş budur. Kendi cümlenizi de yazabilirsiniz; boşluk için [MASK] ya da _ yazın.`,
        en: `The example sentences come from the chapter's test documents: the models never saw them while training. Click a word: while the attention layer computes that word's new vector, how much weight it gives each word of the sentence, in each of the two heads (each head's weights add up to 100%). With "Hide the chosen word" on, the word becomes [MASK] and the models guess it: the job they were trained for. You can type your own sentence too; write [MASK] or _ for a blank.`,
      }),
    ),
    h("div", { class: "eb-tools" }, examples),
    h("div", { class: "eb-tools" }, input, button(T({ tr: "Göster", en: "Show" }), take)),
    h(
      "div",
      { class: "eb-tools" },
      models,
      h("label", { class: "eb-check" }, hideBox, h("span", { text: T({ tr: "Seçilen kelimeyi gizle", en: "Hide the chosen word" }) })),
    ),
    note,
    box,
  );
}

let look: (() => void) | null = null;
let guessBox: HTMLElement | null = null;
let matrixBox: HTMLElement | null = null;

function drawGuesses(): void {
  if (!guessBox || !L) return;
  const { words: ws, ids } = sentence();
  const V = L.vocab.length;
  const i = state.selected;
  const typed = i !== null && ids[i] === V + 1; // a blank written as [MASK]: nothing to compare with
  if (i === null || (!typed && (!state.hidden || ids[i] >= V))) {
    guessBox.replaceChildren(
      h("p", {
        class: "sub",
        text:
          i !== null && ids[i] === V
            ? T({
                tr: `"${ws[i]}" sözlükte yok: tahmin edilecek bir kelime değil.`,
                en: `"${ws[i]}" is not in the vocabulary: there is nothing to guess.`,
              })
            : T({
                tr: '"Seçilen kelimeyi gizle"yi açın: modeller gizlenen kelimeyi tahmin eder.',
                en: 'Turn on "Hide the chosen word": the models guess the hidden word.',
              }),
      }),
    );
    return;
  }
  const x = typed ? ids : hide(ids, i, V);
  const right = typed ? null : ids[i];
  const cols = MODEL_ORDER.map((m) => {
    const w = L!.models[m];
    const pass = run(w, x);
    const top = guesses(w, pass, i, 5);
    const r = right === null ? null : rankOf(w, pass, i, right);
    return h(
      "div",
      { class: "at-model" },
      h("h3", { class: "eb-h3", text: T(MODEL_NAMES[m]) }),
      guessList(top, L!.vocab, right),
      r
        ? h("p", {
            class: "sub",
            text: T({
              tr: `"${ws[i]}": ${int(r.rank + 1)}. sırada, olasılığı %${nf(r.p * 100, 2)} (${int(V)} kelime arasından).`,
              en: `"${ws[i]}": ranked ${int(r.rank + 1)}, probability ${nf(r.p * 100, 2)}% (among ${int(V)} words).`,
            }),
          })
        : null,
    );
  });
  guessBox.replaceChildren(h("div", { class: "at-models" }, ...cols));
}

function guessCard(): HTMLElement {
  guessBox = h("div", { "aria-live": "polite" });
  drawGuesses();
  return card(
    h("h2", { text: T({ tr: "Boşluğu doldurmak: üç modelin tahminleri", en: "Filling the blank: the three models' guesses" }) }),
    intro(
      T({
        tr: "Üç model aynı veriyle, aynı adımlarla eğitildi; yalnızca bir şeyde ayrılırlar (yukarıdaki notlar). Bir boşluğun kelimesini 6.775 kelime arasından ilk tahminde bulmak zordur; doğru kelimenin kaçıncı sırada olduğu da modelin ne kadar yaklaştığını söyler. Test belgelerinin 7.204 boşluğunda isabetleri Eğitim sekmesinde.",
        en: "The three models were trained on the same data with the same steps; they differ in one thing only (the notes above). Finding a blank's word among 6,775 words at the first guess is hard; the rank of the right word also tells how close a model came. Their scores on the 7,204 blanks of the test documents are in the Training tab.",
      }),
    ),
    guessBox,
  );
}

function drawMatrices(): void {
  if (!matrixBox || !L) return;
  const { words: ws, ids } = sentence();
  const V = L.vocab.length;
  const w = L.models[state.model];
  const i = state.selected;
  const hiddenNow = state.hidden && i !== null && ids[i] < V;
  const x = hiddenNow ? hide(ids, i!, V) : ids;
  const shown = ws.map((word, k) => (hiddenNow && k === i ? "[MASK]" : word));
  const pass = run(w, x);
  const blocks: Node[] = [];
  for (let head = 0; head < w.heads; head++)
    blocks.push(
      h(
        "div",
        { class: "at-matrix-block" },
        h("h3", { class: "eb-h3", text: T({ tr: `${head}. başlık`, en: `Head ${head}` }) }),
        weightMatrix(
          shown,
          pass.A,
          head,
          ws.length,
          T({ tr: `${head}. başlığın dikkat matrisi`, en: `The attention matrix of head ${head}` }),
          i,
        ),
      ),
    );
  matrixBox.replaceChildren(...blocks);
}

function matrixCard(): HTMLElement {
  matrixBox = h("div", { class: "at-matrices" });
  drawMatrices();
  return card(
    h("h2", { text: T({ tr: "Bütün matris", en: "The whole matrix" }) }),
    intro(
      T({
        tr: "Her satır bir kelimenin nereye baktığıdır: satırın sayıları %100 eder (softmax). Sütunlar toplanmaz; bir sütunun koyu olması o kelimeye çok bakıldığını gösterir. Seçili kelimenin satırı ve sütunu işaretli.",
        en: "Every row is where one word looks: a row's numbers add up to 100% (softmax). Columns do not add up; a dark column means many words look at that word. The chosen word's row and column are marked.",
      }),
    ),
    matrixBox,
  );
}

function distanceCard(): HTMLElement {
  const heads = L!.file.heads;
  const reach = (heads[0].length - 2) / 2;
  const xs = Array.from({ length: 2 * reach + 1 }, (_, k) => k - reach);
  const plot = new XYPlot({
    label: T({
      tr: "Ana modelin iki başlığının, bir kelimenin d uzaklıktaki kelimeye verdiği ortalama ağırlık",
      en: "The mean weight a word gives to the word d places away, in the main model's two heads",
    }),
    height: 220,
    xName: T({ tr: "uzaklık d (eksi: önceki kelimeler)", en: "distance d (minus: words before)" }),
    yName: T({ tr: "ortalama ağırlık", en: "mean weight" }),
    y: [0, Math.max(...heads.flat()) * 1.1],
    tip: (s, k) => ({
      title: `d = ${xs[k] > 0 ? "+" : ""}${xs[k]}`,
      rows: [{ value: pc(Number(s.y[k])) + "%", label: s.name ?? "" }],
    }),
  });
  const line = (row: number[], k: number, dots: boolean) => ({
    x: xs,
    y: row.slice(0, 2 * reach + 1),
    color: k === 0 ? "--series-1" : "--series-2",
    width: dots ? 3.5 : 2,
    dots,
    name: T({ tr: `${k}. başlık`, en: `head ${k}` }),
  });
  plot.set([...heads.map((row, k) => line(row, k, false)), ...heads.map((row, k) => line(row, k, true))]);
  const far = heads.map((row) => row[row.length - 1]);
  return card(
    h("h2", { text: T({ tr: "Başlıklar nereye bakıyor?", en: "Where do the heads look?" }) }),
    intro(
      T({
        tr: `Ana modelin test cümlelerindeki bütün kelimeleri üzerinden: bir kelimenin d kelime ötesindekine verdiği ortalama ağırlık. Kimse başlıklara görev vermedi; ikisi de yalnızca boşluk doldurarak öğrendi. 0. başlık kendisine (%${pc(heads[0][reach])}) ve iki komşusuna, 1. başlık bütün cümleye bakıyor: 6 kelimeden uzaktakilere verdiği pay %${pc(far[1])}, 0. başlığınki %${pc(far[0])}.`,
        en: `Over all the words of the main model's test sentences: the mean weight a word gives to the word d places away. Nobody gave the heads a task; both learned only by filling blanks. Head 0 looks at itself (${pc(heads[0][reach])}%) and its two neighbours, head 1 at the whole sentence: its share for words more than 6 away is ${pc(far[1])}%, head 0's ${pc(far[0])}%.`,
      }),
    ),
    plot.wrap,
    lineLegend([
      { color: "--series-1", text: T({ tr: "0. başlık", en: "head 0" }) },
      { color: "--series-2", text: T({ tr: "1. başlık", en: "head 1" }) },
    ]),
  );
}

function render(): void {
  if (!L) return;
  root().replaceChildren(h("div", { class: "eb-tab" }, lookCard(), guessCard(), matrixCard(), distanceCard()));
  look?.();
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
  if ((e as CustomEvent).detail === "attend") begin();
});
document.addEventListener("lang-change", () => {
  if (L) render();
});
