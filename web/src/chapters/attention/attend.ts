/**
 * Chapter 7, Attention map tab: a sentence through the three trained models (data/attention-models.js). Click a
 * word: where it looks, head by head, and the whole matrix of weights. Hide it: the models' five best guesses for
 * the blank, and where the blank looks. At the end, how far each head of the main model looks on average.
 */
import { h } from "../../shared/core.js";
import { Rand } from "../../engines/rand.ts";
import { showAttentionRow } from "./inside.ts";
import {
  bname,
  button,
  encode,
  EXAMPLES,
  guesses,
  guessList,
  hide,
  int,
  keepFocus,
  lineLegend,
  MODEL_NAMES,
  MODEL_NOTES,
  MODEL_ORDER,
  nf,
  pc,
  pcs,
  pct,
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

const state = {
  example: "0" as string | null,
  text: EXAMPLES[0].text,
  model: "attention" as ModelName,
  selected: EXAMPLES[0].hide as number | null,
  hidden: true,
};

const MISSED = { text: "yığma yapı taşıyıcı sistemi duvarlardan oluşan yapıdır", hide: 3, branch: "ahsap-yigma" };

function sampledExample(lab: Lab): (typeof EXAMPLES)[number] {
  const rand = new Rand(7);
  const rows = lab.data.test.filter(
    (row) => row.words.length >= 5 && row.words.length <= 13 && row.ids.some((id) => id < lab.vocab.length),
  );
  const row = rows[Math.floor(rand.uniform() * rows.length)];
  const known = Array.from(row.ids.keys()).filter((i) => row.ids[i] < lab.vocab.length);
  return { text: row.words.join(" "), hide: known[Math.floor(rand.uniform() * known.length)], branch: row.branch };
}

let L: Lab | null = null;
let started = false;
const root = (): HTMLElement => document.getElementById("aa-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });

function sentence(): { words: string[]; ids: Int32Array; cut: number } {
  return encode(state.text, L!.vocab, L!.data.index, L!.models.attention.s.maxLen);
}

/** A blank typed as [MASK] or _ (encodeText reads both). */
const BLANK_TYPED = /\[mask\]|_+/i;

/** The sentence chips: a click chooses the word that looks (and, with "hide", the word to guess). */
function pickerView(ws: string[], ids: Int32Array, redraw: () => void): HTMLElement {
  const V = L!.vocab.length;
  const i = state.selected;
  return sentenceView(ws, {
    selected: i,
    hidden: state.hidden && i !== null && ids[i] < V ? i : null, // a word the vocabulary does not have is not hidden
    unknown: (k) => ids[k] === V,
    label: T({ tr: "Cümlenin kelimeleri: birini seçin", en: "The sentence's words: choose one" }),
    focus: "aa-word",
    onPick: (i) => {
      state.selected = i;
      redraw();
    },
  });
}

function lookCard(): HTMLElement {
  const box = h("div", { class: "eb-rows", "aria-live": "polite" });
  const draw = () => {
    const { words: ws, ids, cut } = sentence();
    const V = L!.vocab.length;
    const w = L!.models[state.model];
    if (!ws.length) {
      state.selected = null;
      box.replaceChildren(
        h("p", {
          class: "banner",
          role: "status",
          text: T({ tr: "Cümlede kelime yok: bir cümle yazıp Göster'e basın.", en: "The sentence has no words: type one and press Show." }),
        }),
      );
      drawGuesses();
      drawMatrices();
      return;
    }
    if (state.selected !== null && state.selected >= ws.length) state.selected = ws.length - 1;
    const i = state.selected;
    const x = state.hidden && i !== null && ids[i] < V ? hide(ids, i, V) : ids;
    const hiddenNow = state.hidden && i !== null && ids[i] < V;
    const pass = run(w, x);
    const n = ws.length;
    const blanks = Array.from(ids.keys()).filter((k) => ids[k] === V + 1);
    const parts: (Node | null)[] = [
      h("h3", { class: "eb-h3", text: T({ tr: "Cümle (bir kelimeye tıklayın)", en: "The sentence (click a word)" }) }),
      pickerView(ws, ids, draw),
    ];
    if (blanks.length || hiddenNow) {
      const typedPositions = blanks.map((k) => int(k + 1)).join(", ");
      const extra = hiddenNow && i !== null ? int(i + 1) : null;
      parts.push(
        h("p", {
          class: "sub",
          text: T({
            tr: `Metinde yazılan boşluklar: ${typedPositions || "yok"}. Seçimle gizlenen konum: ${extra ?? "yok"}. Tahmin edilen konum: ${extra ?? (i !== null && blanks.includes(i) ? int(i + 1) : "yok")}.`,
            en: `Typed blank positions: ${typedPositions || "none"}. Position hidden by the selection: ${extra ?? "none"}. Position being guessed: ${extra ?? (i !== null && blanks.includes(i) ? int(i + 1) : "none")}.`,
          }),
        }),
      );
    }
    if (cut) {
      const lost = !ws.includes("[MASK]") && BLANK_TYPED.test(state.text);
      parts.push(
        h("p", {
          class: "sub",
          text:
            T({
              tr: `Cümlenin ilk ${ws.length} kelimesi kullanıldı, son ${cut} kelime dışarıda kaldı: model en çok ${ws.length} kelimelik parçalarla eğitildi.`,
              en: `The sentence's first ${ws.length} words were used and the last ${cut} left out: the model was trained on pieces of at most ${ws.length} words.`,
            }) +
            (lost
              ? T({
                  tr: " Yazdığınız boşluk da dışarıda kalanlarda: boşluğu öne alın ya da bir kelimeye tıklayıp gizleyin.",
                  en: " The blank you typed is among the words left out: move it forward, or click a word and hide it.",
                })
              : ""),
        }),
      );
    }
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
    if (i === null)
      parts.push(
        h("p", {
          class: "sub",
          text: T({
            tr: "Bir kelimeye tıklayın: o kelimenin cümleye nasıl baktığı burada görünür.",
            en: "Click a word: how it looks at the sentence shows here.",
          }),
        }),
      );
    else {
      const who = hiddenNow ? "[MASK]" : ws[i];
      const peaks: string[] = [];
      for (let head = 0; head < w.heads; head++) {
        const row = pass.A.subarray((head * n + i) * n, (head * n + i + 1) * n);
        const peak = Math.max(...row);
        const at = row.indexOf(peak);
        const source = x[at] === V ? "[UNK]" : x[at] === V + 1 ? "[MASK]" : ws[at];
        const value = pct(peak, 1);
        peaks.push(
          row.lastIndexOf(peak) === at
            ? T({ tr: `${head}. başlık → “${source}” (${value})`, en: `Head ${head} → “${source}” (${value})` })
            : T({ tr: `${head}. başlık → birden çok konum (${value})`, en: `Head ${head} → tied positions (${value} each)` }),
        );
        const inside = h("a", {
          href: "#ic-yapi/ai-row",
          "data-go": "inside:ai-row",
          class: "btn small",
          text: T({ tr: `${head}. başlığı İç yapı’da hesapla`, en: `Calculate head ${head} in Inside` }),
        });
        inside.addEventListener("click", () =>
          showAttentionRow({ text: state.text, model: state.model, looker: i, hidden: hiddenNow ? i : null, head }),
        );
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
          h("div", { class: "eb-tools" }, inside),
        );
      }
      if (x[i] === V + 1) {
        const best = guesses(w, pass, i, 1)[0];
        const word = L!.vocab[best.word];
        const weight = pct(best.p, 2);
        parts.push(
          h(
            "div",
            { class: "at-step", id: "aa-reading" },
            state.model === "uniform"
              ? null
              : h("p", { text: T({ tr: "En yüksek dikkat ağırlıkları", en: "Highest attention weights" }) + " · " + peaks.join(" · ") }),
            h("p", {
              text: T({
                tr: `Seçili modelin ilk tahmini “${word}” (${weight}). Her başlık, girdideki konumlara ağırlık verir. Model iki başlığın sonucunu birleştirip sözlükteki her kelimeye bir olasılık verir.`,
                en: `The selected model’s top guess is “${word}” (${weight}). Each head assigns weights to input positions. The model combines both heads’ outputs and assigns a probability to every word in the vocabulary.`,
              }),
            }),
          ),
        );
      }
      if (state.model === "uniform")
        parts.push(
          h("p", {
            class: "sub",
            text:
              n === 1
                ? T({
                    tr: "Bu modelde ağırlıklar öğrenilmez: her kelime öbür kelimelere eşit bakar, kendisine bakmaz. Tek kelimelik cümlede bakılacak başka kelime yok; bütün ağırlıklar 0, kelimenin vektörü olduğu gibi kalır.",
                    en: "In this model the weights are not learned: every word looks at the other words equally and not at itself. A sentence of one word has no other word to look at; all weights are 0 and the word's vector stays as it is.",
                  })
                : T({
                    tr: `Bu modelde her öbür kelime 1/${n - 1} = %${nf(100 / (n - 1), 1)} alır, seçili kelime 0 alır. İki başlıkta karışım katsayıları aynı. Girdi konum kodları ve öğrenilen değer ile çıktı dönüşümleri de kullanılır.`,
                    en: `Every other word gets 1/${n - 1} = ${nf(100 / (n - 1), 1)}%, and the selected word gets 0. Both heads use the same mixing weights. The model still uses input position codes and learned value and output projections.`,
                  }),
          }),
        );
      if (state.model === "nopos")
        parts.push(
          h("p", {
            class: "sub",
            text: T({
              tr: "Konumsuz modelde aynı başlığın aynı satırına bakın. Bir kelime iki yerde geçiyorsa iki konumun anahtarları aynıdır ve aynı ağırlığı alırlar.",
              en: "Look within one row of one head in the model without positions. Two occurrences of the same word have identical keys and receive equal weights.",
            }),
          }),
        );
    }
    keepFocus(box, () => box.replaceChildren(...parts));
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
  const hideBox = h("input", { type: "checkbox", id: "aa-hide" }) as HTMLInputElement;
  hideBox.checked = state.hidden;
  hideBox.addEventListener("change", () => {
    state.hidden = hideBox.checked;
    draw();
  });
  const examples = h(
    "select",
    { class: "eb-input", id: "aa-example", "aria-label": T({ tr: "Örnek cümle", en: "Example sentence" }) },
    h(
      "optgroup",
      { label: T({ tr: "Ana modelin bildiği seçilmiş örnekler", en: "Selected successes of the main model" }) },
      ...EXAMPLES.map((e, k) =>
        h("option", { value: String(k), text: `${bname(e.branch)}: ${e.text.length > 60 ? `${e.text.slice(0, 58)}…` : e.text}` }),
      ),
    ),
    h("option", {
      value: "sample",
      text: T({ tr: "Test havuzundan sabit tohumlu örnek (tohum 7)", en: "Seeded example from the test pool (seed 7)" }),
    }),
    h("option", {
      value: "missed",
      text: T({ tr: "Üç modelin de ilk beşte yanıldığı örnek", en: "Example all three models missed in their top five" }),
    }),
    h("option", { value: "own", text: T({ tr: "Kendi cümleniz (aşağıya yazın)", en: "Your own sentence (type it below)" }) }),
  ) as HTMLSelectElement;
  examples.value = state.example ?? "own";
  const input = h("input", {
    type: "text",
    id: "aa-text",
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
    const e = examples.value === "sample" ? sampledExample(L!) : examples.value === "missed" ? MISSED : EXAMPLES[Number(examples.value)];
    state.example = examples.value;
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
    // a blank typed after the last word the model reads: nothing is chosen (the cut note says why)
    state.selected = blank >= 0 ? blank : !ws.length || BLANK_TYPED.test(state.text) ? null : Math.min(state.selected ?? 0, ws.length - 1);
    draw();
  };
  input.addEventListener("change", take);
  draw();
  return card(
    h("h2", { text: T({ tr: "Dikkat haritası", en: "The attention map" }) }),
    intro(
      T({
        tr: "Model, [MASK] yerindeki kelimeyi tahmin ediyor. İki dikkat başlığını ayrı ayrı okuyun. Her satırda sayılar yüzdeyi gösterir. En büyük payı hangi kelime alıyor? Sonra modelin ilk tahminine bakın.",
        en: "The model predicts the word at [MASK]. Read the two attention heads separately. Each row shows percentages. Which word gets the largest share in each row? Then check the model’s top guess.",
      }),
    ),
    h("div", { class: "eb-tools" }, examples),
    h("div", { class: "eb-tools" }, input, button(T({ tr: "Göster", en: "Show" }), take)),
    h("p", {
      class: "sub",
      text: T({
        tr: "Bir kelime seçerek geçici bir boşluk açabilirsiniz. Kendiniz [MASK] veya _ yazarsanız gizleme ayarını kapatsanız da o boşluk kalır.",
        en: "Select a word to hide it temporarily. A blank you type as [MASK] or _ stays in place even if you turn hiding off.",
      }),
    }),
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
        text: !ws.length
          ? T({ tr: "Cümlede kelime yok.", en: "The sentence has no words." })
          : i === null
            ? T({
                tr: 'Bir kelimeye tıklayın; "Seçilen kelimeyi gizle" açıkken modeller onu tahmin eder.',
                en: 'Click a word; with "Hide the chosen word" on, the models guess it.',
              })
            : ids[i] === V
              ? T({
                  tr: `"${ws[i]}" sözlükte yok. Model [UNK] girdisini görür. Bu sözcüğü üretemeyeceği için bu denemeyi puanlamıyoruz.`,
                  en: `"${ws[i]}" is outside the vocabulary. The model sees [UNK]. It cannot output this word, so this trial is unscored.`,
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
        tr: "İlk örnekler ana modelin doğru bildiği cümlelerden seçildi. Tüm testte 7.204 boşluğun %6,2’sinde ilk tahmin doğruydu. Listeden üç modelin de ilk beşte yanıldığı örneği deneyin. Bu belgeler dikkat katmanının eğitiminden ayrıldı. Başlangıç gömmeleri ve sözlük ise bu belgeleri de kullandı.",
        en: "The first examples were chosen from the main model’s successes. Its top guess was correct on 6.2% of all 7,204 test blanks. Try the example all three models missed in their top five. These documents were held out of attention-layer training but used for the initial embeddings and vocabulary.",
      }),
    ),
    guessBox,
    h("p", {
      class: "sub",
      text: T({
        tr: "Aynı boşluğu koruyup ilk başlıkta en çok ağırlık alan komşu kelimeyi değiştirin. İlk beş tahmin nasıl değişti? Ağırlık tek başına bu değişimin büyüklüğünü söylemez.",
        en: "Keep the same blank and replace the other word with the highest weight in the first head. How did the top five guesses change? The weight alone cannot tell you the size of this change.",
      }),
    }),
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
  if (!ws.length) {
    matrixBox.replaceChildren();
    return;
  }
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
        tr: "Satır bilgiyi alan, sütun bilgiyi veren konumu gösterir. Sayılar yüzdedir. Yuvarlamadan önce her satırın toplamı %100’dür. Eşit ağırlıklı modelde tek kelime varsa toplam %0’dır. Seçili kelimenin satırı ve sütunu işaretli.",
        en: "Each row receives information from the positions in the columns. Values are percentages. Before rounding, each row sums to 100%, except in the equal-weight model with only one word, where it sums to 0%. The selected word’s row and column are marked.",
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
      rows: [{ value: pcs(Number(s.y[k])), label: s.name ?? "" }],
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
        tr: `Ana modelin test cümlelerindeki bütün kelimeleri üzerinden: bir kelimenin d kelime ötesindekine verdiği ortalama ağırlık. Kimse başlıklara görev vermedi; ikisi de yalnızca boşluk doldurarak öğrendi. 0. başlık kendisine (%${pc(heads[0][reach])}) ve iki komşusuna, 1. başlık daha geniş bakıyor: 6 kelimeden uzaktakilere verdiği pay %${pc(far[1])}, 0. başlığınki %${pc(far[0])}.`,
        en: `Over all the words of the main model's test sentences: the mean weight a word gives to the word d places away. Nobody gave the heads a task; both learned only by filling blanks. Head 0 looks at itself (${pc(heads[0][reach])}%) and its two neighbours, head 1 wider: its share for words more than 6 away is ${pc(far[1])}%, head 0's ${pc(far[0])}%.`,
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
  keepFocus(root(), () => {
    root().replaceChildren(h("div", { class: "eb-tab" }, lookCard(), guessCard(), matrixCard(), distanceCard()));
    look?.(); // again, now that the guess and matrix boxes are on the page
  });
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
