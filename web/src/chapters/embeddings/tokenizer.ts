/**
 * Chapter 6, Tokenizer tab: your own text split into words, letters and BPE pieces, by two BPEs learned on this
 * page (a Turkish one from the 210 documents, an English one from the 30 translations); how BPE learns, merge by
 * merge; Turkish capital letters and what a letter is to a computer; and the corpus's numbers (Zipf, Heaps, the
 * vocabulary branch by branch, the words a model has never seen). Everything is computed here, with
 * engines/text, the same code that tests/unit/text.test.ts checks against Embeddings_Corpus.py.
 */
import { h } from "../../shared/core.js";
import { runSliced } from "../../engines/run.ts";
import { BPE, bpeSteps, END, letters, type Merge } from "../../engines/text/bpe.ts";
import type { Corpus } from "../../engines/text/corpus.ts";
import { growth, heaps, ranked, unseenShare, zipf } from "../../engines/text/stats.ts";
import { codePoints, countWords, trLower, trUpper, words, type Lang } from "../../engines/text/text.ts";
import { bname, busy, button, chips, corpus, int, nf, pct, pieceText, seg, slider, T, whenLoaded, XYPlot } from "./page.ts";

const MERGES = 2000;
const EXAMPLES: { text: string; label: { tr: string; en: string }; lang: Lang }[] = [
  {
    text: "Kolonlarımızdaki boyuna donatılar, TBDY'ye göre C30/37 betonda en az 4Φ16 olmalıdır.",
    label: { tr: "Türkçe bir cümle", en: "A Turkish sentence" },
    lang: "tr",
  },
  {
    text: "The longitudinal bars of our columns must be at least 4Φ16 in C30/37 concrete.",
    label: { tr: "Aynı cümle İngilizce", en: "The same in English" },
    lang: "en",
  },
  { text: "şantiyedeki betonarme kolonlarımızdakilerden", label: { tr: "Uzun kelimeler", en: "Long words" }, lang: "tr" },
];

/** A tokenizer learned on the page, with its token numbers: the base symbols first (sorted), then one per merge. */
interface Tok {
  bpe: BPE;
  merges: Merge[];
  ids: Map<string, number>;
  base: number;
}

function tokOf(merges: Merge[], trainingWords: Iterable<string>): Tok {
  const base = new Set<string>();
  for (const w of trainingWords) for (const s of letters(w)) base.add(s);
  const sorted = [...base].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const ids = new Map(sorted.map((s, i) => [s, i]));
  merges.forEach(([a, b], i) => ids.set(a + b, sorted.length + i));
  return { bpe: new BPE(merges), merges, ids, base: sorted.length };
}

interface Learned {
  c: Corpus;
  tr: Tok;
  en: Tok;
  /** the Turkish corpus: every word and its count, the number of words and of letters */
  counts: Map<string, number>;
  words: number;
  letters: number;
}

const state = {
  text: EXAMPLES[0].text,
  lang: "tr" as Lang,
  k: MERGES,
  caseText: "IŞIK, İZMİR, ISIL İŞLEM, ılık su",
  sample: "kolonlarımızdaki betonun debisinin",
};
let learned: Learned | null = null;
let started = false;
let playing = 0;

const root = (): HTMLElement => document.getElementById("et-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });

// ---------------------------------------------------------------------
// 1. Your own text
// ---------------------------------------------------------------------

function ownText(L: Learned): HTMLElement {
  const out = h("div", { class: "eb-rows", "aria-live": "polite" });
  const area = h("textarea", {
    class: "eb-text",
    rows: 3,
    "aria-label": T({ tr: "Bölünecek metin", en: "Text to split" }),
  }) as HTMLTextAreaElement;
  area.value = state.text;
  const langs = seg(
    [
      ["tr", T({ tr: "Türkçe", en: "Turkish" })],
      ["en", T({ tr: "İngilizce", en: "English" })],
    ],
    state.lang,
    T({ tr: "Metnin dili", en: "The text's language" }),
    (v) => {
      state.lang = v as Lang;
      draw();
    },
  );
  const draw = () => {
    state.text = area.value;
    const ws = words(state.text, state.lang);
    const letterCount = ws.reduce((s, w) => s + [...w].length, 0);
    const row = (name: string, count: number, body: HTMLElement, note?: string) =>
      h(
        "div",
        { class: "eb-row" },
        h(
          "div",
          { class: "eb-row-head" },
          h("strong", { text: name }),
          h("span", { class: "eb-count", text: note ?? T({ tr: `${int(count)} token`, en: `${int(count)} tokens` }) }),
        ),
        body,
      );
    const bpeRow = (tok: Tok, name: string) => {
      const pieces = ws.map((w) => {
        const p = tok.bpe.split(w);
        return { pieces: p, ids: p.map((x) => tok.ids.get(x) ?? -1) };
      });
      const n = pieces.reduce((s, p) => s + p.pieces.length, 0);
      return row(
        name,
        n,
        chips(pieces, { ids: true, label: name }),
        ws.length
          ? T({ tr: `${int(n)} token, kelime başına ${nf(n / ws.length, 2)}`, en: `${int(n)} tokens, ${nf(n / ws.length, 2)} per word` })
          : undefined,
      );
    };
    out.replaceChildren(
      row(
        T({ tr: "Kelimeler", en: "Words" }),
        ws.length,
        chips(
          ws.map((w) => ({ pieces: [w] })),
          { label: T({ tr: "Kelimeler", en: "Words" }) },
        ),
      ),
      row(
        T({ tr: "Harfler", en: "Letters" }),
        letterCount,
        chips(
          ws.map((w) => ({ pieces: [...w] })),
          { label: T({ tr: "Harfler", en: "Letters" }) },
        ),
      ),
      bpeRow(
        L.tr,
        T({
          tr: `Türkçe BPE (derlemin 210 belgesi, ${int(MERGES)} birleştirme)`,
          en: `Turkish BPE (the corpus's 210 documents, ${int(MERGES)} merges)`,
        }),
      ),
      bpeRow(
        L.en,
        T({ tr: `İngilizce BPE (30 çeviri, ${int(MERGES)} birleştirme)`, en: `English BPE (the 30 translations, ${int(MERGES)} merges)` }),
      ),
    );
  };
  area.addEventListener("input", draw);
  const examples = h(
    "div",
    { class: "rq-buttons" },
    ...EXAMPLES.map((ex) =>
      button(
        T(ex.label),
        () => {
          area.value = ex.text;
          state.lang = ex.lang;
          langs.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String((i === 0) === (ex.lang === "tr"))));
          draw();
        },
        "btn",
      ),
    ),
  );
  draw();
  return card(
    h("h2", { text: T({ tr: "Kendi metniniz", en: "Your own text" }) }),
    intro(
      T({
        tr: "Yazdığınız metin dört biçimde bölünür. İki BPE de bu sayfada, derlemin kendisiyle eğitildi: Türkçesi 210 belgeden, İngilizcesi 30 çeviriden. Her parçanın altındaki sayı, tokenizer'ın sözlüğündeki numarasıdır; bir dil modeli metni bu sayılarla görür. Rakamlar, noktalama ve boşluklar burada yalnızca kelimeleri ayırır; gerçek tokenizer'lar onları da token yapar.",
        en: "Your text is split four ways. Both BPEs were trained on this page, on the corpus itself: the Turkish one on the 210 documents, the English one on the 30 translations. The number under each piece is its number in the tokenizer's vocabulary; a language model sees the text as these numbers. Here digits, punctuation and spaces only separate words; real tokenizers make tokens of them too.",
      }),
    ),
    area,
    h("div", { class: "eb-tools" }, langs, examples),
    out,
  );
}

// ---------------------------------------------------------------------
// 2. How BPE learns, merge by merge
// ---------------------------------------------------------------------

/** Tokens per word of the Turkish corpus after k merges: every merge that splits a word takes a token away. */
function tokensAfter(L: Learned): Float64Array {
  const drop = new Float64Array(L.tr.merges.length);
  for (const [w, n] of L.counts) for (const step of L.tr.bpe.steps(w).slice(1)) drop[step.merge] += n;
  const out = new Float64Array(L.tr.merges.length + 1);
  let tokens = L.letters;
  out[0] = tokens / L.words;
  drop.forEach((d, i) => (out[i + 1] = (tokens -= d) / L.words));
  return out;
}

function mergePlayer(L: Learned): HTMLElement {
  const curve = tokensAfter(L);
  const readout = h("div", { class: "rq-readout", "aria-live": "polite" });
  const sample = h("div", { class: "eb-rows" });
  const list = h("ol", { class: "eb-merges" });
  const sampleInput = h("input", {
    type: "text",
    class: "eb-input",
    value: state.sample,
    "aria-label": T({ tr: "Bölünecek kelimeler", en: "Words to split" }),
  }) as HTMLInputElement;
  const plot = new XYPlot({
    label: T({ tr: "Birleştirme sayısına göre kelime başına token", en: "Tokens per word against the number of merges" }),
    height: 170,
    xName: T({ tr: "birleştirme", en: "merges" }),
    yName: T({ tr: "kelime başına token", en: "tokens per word" }),
    tip: (s, i) => ({
      title: T({ tr: `${int(s.x[i])} birleştirme`, en: `${int(s.x[i])} merges` }),
      rows: [{ value: nf(s.y[i], 2), label: T({ tr: "kelime başına token", en: "tokens per word" }) }],
    }),
  });
  const xs = Float64Array.from(curve, (_, i) => i);
  const draw = () => {
    const k = state.k;
    readout.replaceChildren(
      h("p", {
        text: T({
          tr: `${int(k)} birleştirme: sözlükte ${int(L.tr.base)} temel sembol ve ${int(k)} birleşik parça, ${int(L.tr.base + k)} token. Derlemin kelimesi ortalama ${nf(curve[k], 2)} token (birleştirme yokken ${nf(curve[0], 2)}, yani harf sayısı).`,
          en: `${int(k)} merges: the vocabulary has ${int(L.tr.base)} base symbols and ${int(k)} merged pieces, ${int(L.tr.base + k)} tokens. A word of the corpus is ${nf(curve[k], 2)} tokens on average (${nf(curve[0], 2)} without merges: its letters).`,
        }),
      }),
    );
    plot.set([
      { x: xs, y: curve, color: "--series-1", width: 2 },
      { x: [k], y: [curve[k]], color: "--accent", dots: true, width: 5 },
    ]);
    const ws = words(sampleInput.value);
    sample.replaceChildren(
      chips(
        ws.map((w) => {
          const steps = L.tr.bpe.steps(w);
          let at = steps[0];
          for (const s of steps) if (s.merge < k) at = s;
          return { pieces: at.pieces, ids: at.pieces.map((p) => L.tr.ids.get(p) ?? -1) };
        }),
        { ids: true, label: T({ tr: "Kelimelerin parçaları", en: "The words' pieces" }) },
      ),
    );
    const from = Math.max(0, k - 6);
    list.replaceChildren(
      ...L.tr.merges
        .slice(from, k)
        .map(([a, b, c], j) =>
          h(
            "li",
            { value: String(from + j + 1) },
            h("code", { text: `${pieceText(a)}${a.endsWith(END) ? "_" : ""} + ${pieceText(b)}${b.endsWith(END) ? "_" : ""}` }),
            h("span", { text: " → " }),
            h("code", { class: "eb-new", text: `${pieceText(a + b)}${b.endsWith(END) ? "_" : ""}` }),
            h("span", { class: "eb-muted", text: T({ tr: ` (${int(c)} kez)`, en: ` (${int(c)} times)` }) }),
          ),
        ),
    );
  };
  const k = slider(T({ tr: "Birleştirme sayısı", en: "Number of merges" }), {
    min: 0,
    max: L.tr.merges.length,
    step: 1,
    value: state.k,
    format: (v) => int(v),
    onInput: (v) => {
      state.k = v;
      draw();
    },
  });
  const go = (v: number) => {
    state.k = Math.max(0, Math.min(L.tr.merges.length, v));
    k.set(state.k);
    draw();
  };
  const play = button(T({ tr: "▶ Oynat", en: "▶ Play" }), () => {
    if (playing) {
      cancelAnimationFrame(playing);
      playing = 0;
      play.textContent = T({ tr: "▶ Oynat", en: "▶ Play" });
      return;
    }
    if (state.k >= L.tr.merges.length) go(0);
    play.textContent = T({ tr: "■ Durdur", en: "■ Stop" });
    const step = () => {
      go(state.k + Math.max(1, Math.round(state.k / 40)));
      playing = state.k < L.tr.merges.length ? requestAnimationFrame(step) : 0;
      if (!playing) play.textContent = T({ tr: "▶ Oynat", en: "▶ Play" });
    };
    playing = requestAnimationFrame(step);
  });
  sampleInput.addEventListener("input", () => {
    state.sample = sampleInput.value;
    draw();
  });
  // where common suffixes were born: the first merge that made them a word end
  const born = new Map<string, number>();
  L.tr.merges.forEach(([a, b], i) => {
    const p = pieceText(a + b);
    if (b.endsWith(END) && !born.has(p)) born.set(p, i + 1);
  });
  const suffixes = ["lar", "ler", "ları", "leri", "dır", "dir", "nın", "nin", "dan", "den"].filter((s) => born.has(s));
  const births = h(
    "div",
    { class: "eb-births" },
    h("span", { text: T({ tr: "Ekler ne zaman doğdu?", en: "When were the suffixes born?" }) }),
    ...suffixes.map((s) => button(`-${s} · ${int(born.get(s)!)}`, () => go(born.get(s)!), "btn small")),
  );
  draw();
  return card(
    h("h2", { text: T({ tr: "BPE nasıl öğrenir?", en: "How does BPE learn?" }) }),
    intro(
      T({
        tr: "BPE her kelimeyi harflerine ayırarak başlar; son harf kelime sonu işaretini taşır (burada _). Sonra derlemde en sık yan yana gelen iki parçayı birleştirir ve bunu tekrarlar. Hiç ek listesi verilmedi: aşağıdaki düğmeler, Türkçe eklerin yalnızca sıklıktan kaçıncı birleştirmede doğduğunu gösteriyor.",
        en: "BPE starts with every word split into letters; the last letter carries the end-of-word mark (here _). Then it merges the two pieces that stand side by side most often in the corpus, again and again. Nobody gave it a list of suffixes: the buttons below show at which merge the Turkish suffixes were born, from frequency alone.",
      }),
    ),
    h(
      "div",
      { class: "rq-play" },
      k,
      button("−1", () => go(state.k - 1), "btn small"),
      button("+1", () => go(state.k + 1), "btn small"),
      play,
    ),
    births,
    readout,
    plot.wrap,
    h(
      "div",
      { class: "eb-split" },
      h("div", {}, h("h3", { class: "eb-h3", text: T({ tr: "Son birleştirmeler", en: "The last merges" }) }), list),
      h(
        "div",
        {},
        h("h3", { class: "eb-h3", text: T({ tr: "Kelimeleriniz bu adımda", en: "Your words at this step" }) }),
        sampleInput,
        sample,
      ),
    ),
  );
}

// ---------------------------------------------------------------------
// 3. Turkish letters
// ---------------------------------------------------------------------

function letterCard(): HTMLElement {
  const input = h("input", {
    type: "text",
    class: "eb-input",
    value: state.caseText,
    "aria-label": T({ tr: "Harf denemesi", en: "Letters to try" }),
  }) as HTMLInputElement;
  const table = h("div", { class: "yo-table-wrap" });
  const points = h("div", { class: "eb-points" });
  const mark = (got: string, want: string) => {
    const a = [...got];
    const b = [...want];
    const out: HTMLElement[] = [];
    for (let i = 0, j = 0; i < a.length; i++) {
      const extra = /\p{M}/u.test(a[i]) && !/\p{M}/u.test(b[j] ?? "");
      out.push(h("span", { class: !extra && a[i] === b[j] ? "" : "eb-diff", text: extra ? `◌${a[i]}` : a[i] }));
      if (!extra) j++;
    }
    return h("span", {}, ...out);
  };
  const draw = () => {
    state.caseText = input.value;
    const t = input.value;
    const rows: [string, string, string][] = [
      [T({ tr: "Türkçe kurallarla küçük harf", en: "Lower case, Turkish rules" }), trLower(t), trLower(t)],
      [T({ tr: "Dilden habersiz küçük harf (toLowerCase)", en: "Lower case, no language (toLowerCase)" }), t.toLowerCase(), trLower(t)],
      [T({ tr: "Türkçe kurallarla büyük harf", en: "Upper case, Turkish rules" }), trUpper(t), trUpper(t)],
      [T({ tr: "Dilden habersiz büyük harf (toUpperCase)", en: "Upper case, no language (toUpperCase)" }), t.toUpperCase(), trUpper(t)],
    ];
    table.replaceChildren(
      h(
        "table",
        { class: "yo-table" },
        h(
          "tbody",
          {},
          ...rows.map(([name, got, want]) =>
            h("tr", {}, h("th", { scope: "row", text: name }), h("td", { class: "eb-mono" }, mark(got, want))),
          ),
        ),
      ),
    );
    const all = t.match(/\p{L}+/gu) ?? [];
    const first = all.find((w) => /İ/.test(w)) ?? all.find((w) => /I/.test(w)) ?? all[0] ?? "";
    const line = (name: string, text: string) =>
      h(
        "div",
        { class: "eb-cp-line" },
        h("span", { class: "eb-cp-name", text: `${name}: ${text}` }),
        h(
          "div",
          { class: "eb-cps" },
          ...codePoints(text).map((c) =>
            h(
              "span",
              { class: "eb-cp" },
              h("strong", { text: /\p{M}/u.test(c.char) ? `◌${c.char}` : c.char }),
              h("span", { text: `U+${c.code.toString(16).toUpperCase().padStart(4, "0")}` }),
              h("span", { class: "eb-muted", text: c.bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") }),
            ),
          ),
        ),
      );
    points.replaceChildren(
      h("div", {
        class: "eb-h3",
        text: T({
          tr: `"${first}" bilgisayarda: kod noktaları ve UTF-8 baytları`,
          en: `"${first}" in the computer: code points and UTF-8 bytes`,
        }),
      }),
      line(T({ tr: "yazıldığı gibi", en: "as typed" }), first),
      line("toLowerCase", first.toLowerCase()),
      line(T({ tr: "Türkçe küçük harf", en: "Turkish lower case" }), trLower(first)),
    );
  };
  input.addEventListener("input", draw);
  draw();
  return card(
    h("h2", { text: T({ tr: "Bir harf bilgisayar için nedir?", en: "What is a letter to a computer?" }) }),
    intro(
      T({
        tr: "Her harf bir sayıdır (Unicode kod noktası); dosyada UTF-8 baytlarıyla durur: İngilizce harfler 1, ş, ğ, ı gibi harfler 2 bayt. Büyük–küçük harf dönüşümü de dile bağlıdır: Türkçede I'nın küçüğü ı, i'nin büyüğü İ'dir. Dilden habersiz bir dönüşüm (çoğu programlama dilinin varsayılanı) IŞIK'ı \"işik\" yapar ve İ'yi bir i ile ayrı bir noktaya böler; arama ve sayım bundan bozulur. Kırmızı harfler Türkçe kurallardan sapanlar.",
        en: 'Every letter is a number (a Unicode code point); in a file it is stored as UTF-8 bytes: English letters take 1, letters such as ş, ğ, ı take 2. Changing case also depends on the language: in Turkish the lower case of I is ı and the upper case of i is İ. A conversion that knows no language (most programming languages\' default) turns IŞIK into "işik" and splits İ into an i and a separate dot; searching and counting break. Red letters are the ones that differ from the Turkish rules.',
      }),
    ),
    input,
    table,
    points,
  );
}

// ---------------------------------------------------------------------
// 4. The corpus's numbers
// ---------------------------------------------------------------------

function corpusCard(L: Learned): HTMLElement {
  const docs = L.c.docs;
  const counts = countWords(docs.map((d) => d.words));
  const list = ranked(counts);
  const once = list.filter(([, c]) => c === 1).length;
  const s = zipf(counts);
  const hp = heaps(docs);
  const grow = growth(docs);
  const unseen = unseenShare(docs);
  const zipfPlot = new XYPlot({
    label: T({
      tr: "Zipf: kelimelerin sırası ve sıklığı, iki eksen de logaritmik",
      en: "Zipf: the words' rank and frequency, both axes logarithmic",
    }),
    height: 230,
    xLog: true,
    yLog: true,
    xName: T({ tr: "sıra", en: "rank" }),
    yName: T({ tr: "geçiş sayısı", en: "occurrences" }),
    tip: (series, i) =>
      series.name
        ? {
            title: list[i][0],
            rows: [{ value: int(list[i][1]), label: T({ tr: `kez · ${int(i + 1)}. sıra`, en: `times · rank ${int(i + 1)}` }) }],
          }
        : null,
  });
  const ranks = Float64Array.from(list, (_, i) => i + 1);
  const c1 = list[0][1];
  zipfPlot.set([
    { x: ranks, y: Float64Array.from(list, ([, c]) => c), color: "--series-1", width: 2, name: "zipf" },
    { x: [1, list.length], y: [c1, c1 * list.length ** -s], color: "--series-2", width: 1.5, dash: [6, 4] },
  ]);
  const heapsPlot = new XYPlot({
    label: T({ tr: "Heaps: metin büyüdükçe farklı kelime sayısı", en: "Heaps: different words as the text grows" }),
    height: 230,
    xLog: true,
    yLog: true,
    xName: T({ tr: "kelime (N)", en: "words (N)" }),
    yName: T({ tr: "farklı kelime (V)", en: "different words (V)" }),
    tip: (series, i) => ({
      title: T({ tr: `${int(series.x[i])} kelimeden sonra`, en: `after ${int(series.x[i])} words` }),
      rows: [{ value: int(series.y[i]), label: T({ tr: "farklı kelime", en: "different words" }) }],
    }),
  });
  const hx = hp.points.map((p) => p[0]);
  heapsPlot.set([
    { x: hx, y: hp.points.map((p) => p[1]), color: "--series-1", dots: true, width: 4 },
    {
      x: [hx[0], hx[hx.length - 1]],
      y: [hp.K * hx[0] ** hp.beta, hp.K * hx[hx.length - 1] ** hp.beta],
      color: "--series-2",
      width: 1.5,
      dash: [6, 4],
    },
  ]);
  const most = Math.max(...grow.map((g) => g.added));
  const bars = h(
    "div",
    {
      class: "eb-bars",
      role: "list",
      "aria-label": T({ tr: "Her dalın sözlüğe kattığı yeni kelimeler", en: "New words each branch adds to the vocabulary" }),
    },
    ...grow.map((g) =>
      h(
        "div",
        { class: "eb-bar-row", role: "listitem" },
        h("span", { class: "eb-bar-name", text: bname(g.branch) }),
        h("span", { class: "eb-bar" }, h("span", { class: "eb-bar-fill", style: `width:${((100 * g.added) / most).toFixed(1)}%` })),
        h("span", {
          class: "eb-bar-value",
          text: T({ tr: `+${int(g.added)} → ${int(g.total)}`, en: `+${int(g.added)} → ${int(g.total)}` }),
        }),
      ),
    ),
  );
  const total = list.reduce((a, [, c]) => a + c, 0);
  return card(
    h("h2", { text: T({ tr: "Derlemin sayıları", en: "The corpus's numbers" }) }),
    intro(
      T({
        tr: `${int(docs.length)} belgede ${int(total)} kelime, ${int(counts.size)} farklı kelime var; ${int(once)} tanesi (${pct(once / counts.size)}) yalnızca bir kez geçiyor. En sık kelimeler: ${list
          .slice(0, 12)
          .map(([w]) => w)
          .join(", ")}.`,
        en: `The ${int(docs.length)} documents hold ${int(total)} words, ${int(counts.size)} different ones; ${int(once)} of them (${pct(once / counts.size)}) occur only once. The most frequent: ${list
          .slice(0, 12)
          .map(([w]) => w)
          .join(", ")}.`,
      }),
    ),
    h(
      "div",
      { class: "rq-pair" },
      h(
        "div",
        {},
        h("h3", { class: "eb-h3", text: T({ tr: "Zipf yasası", en: "Zipf's law" }) }),
        zipfPlot.wrap,
        h("p", {
          class: "sub",
          text: T({
            tr: `r. sıradaki kelime, birincinin yaklaşık 1/r^${nf(s, 2)} katı sıklıkta (kesikli çizgi, ilk 1000 sıradan). Birkaç kelime çok sık, kelimelerin çoğu çok seyrek.`,
            en: `The word at rank r is about 1/r^${nf(s, 2)} times as frequent as the first (dashed line, fitted on the first 1000 ranks). A few words are very frequent, most are very rare.`,
          }),
        }),
      ),
      h(
        "div",
        {},
        h("h3", { class: "eb-h3", text: T({ tr: "Heaps yasası", en: "Heaps' law" }) }),
        heapsPlot.wrap,
        h("p", {
          class: "sub",
          text: T({
            tr: `Belgeler karışık sırayla okununca N kelimeden sonra yaklaşık ${nf(hp.K, 1)}·N^${nf(hp.beta, 2)} farklı kelime. Sözlük büyümeyi hiç bırakmıyor.`,
            en: `Read in a shuffled order, the documents give about ${nf(hp.K, 1)}·N^${nf(hp.beta, 2)} different words after N words. The vocabulary never stops growing.`,
          }),
        }),
      ),
    ),
    h("h3", { class: "eb-h3", text: T({ tr: "Dallar eklendikçe sözlük", en: "The vocabulary as the branches are added" }) }),
    bars,
    h("p", {
      class: "sub",
      text: T({
        tr: `Görülmemiş kelimeler: her daldan rastgele 3 belge ayrılınca, bu ${int(45)} belgenin ${int(unseen.tokens)} kelimesinin ${pct(unseen.unseen / unseen.tokens, 1)}'u öbür belgelerde hiç geçmiyor. Kelimelerle çalışan bir model onları tanımaz; örnekler: ${unseen.examples
          .filter((w) => w.length > 9)
          .slice(0, 6)
          .join(", ")}. BPE ise her kelimeyi bilinen parçalara böler.`,
        en: `Unseen words: with 3 documents of every branch set aside at random, ${pct(unseen.unseen / unseen.tokens, 1)} of the ${int(unseen.tokens)} words of these ${int(45)} documents never occur in the others. A model that works with words does not know them; examples: ${unseen.examples
          .filter((w) => w.length > 9)
          .slice(0, 6)
          .join(", ")}. BPE splits every word into known pieces.`,
      }),
    }),
  );
}

// ---------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------

function render(): void {
  if (!learned) return;
  root().replaceChildren(h("div", { class: "eb-tab" }, ownText(learned), mergePlayer(learned), letterCard(), corpusCard(learned)));
}

async function learn(c: Corpus): Promise<void> {
  const status = busy(T({ tr: "BPE derlemle eğitiliyor…", en: "Training BPE on the corpus…" }));
  root().replaceChildren(status);
  const trWords = countWords(c.docs.map((d) => d.words));
  const enWords = countWords(c.english.map((d) => d.words));
  const trMerges = await runSliced(
    (function* () {
      const gen = bpeSteps(trWords, MERGES, 50);
      for (;;) {
        const r = gen.next();
        if (r.done) return r.value;
        status.set(
          T({
            tr: `Türkçe BPE derlemle eğitiliyor: ${int(r.value)} / ${int(MERGES)} birleştirme`,
            en: `Training the Turkish BPE on the corpus: ${int(r.value)} / ${int(MERGES)} merges`,
          }),
        );
        yield;
      }
    })(),
  );
  const enMerges = await runSliced(bpeSteps(enWords, MERGES, 50));
  if (!trMerges || !enMerges) return;
  let lettersTotal = 0;
  let wordsTotal = 0;
  for (const [w, n] of trWords) {
    lettersTotal += [...w].length * n;
    wordsTotal += n;
  }
  learned = {
    c,
    tr: tokOf(trMerges, trWords.keys()),
    en: tokOf(enMerges, enWords.keys()),
    counts: trWords,
    words: wordsTotal,
    letters: lettersTotal,
  };
  render();
}

function begin(): void {
  if (started) return;
  started = true;
  whenLoaded(corpus, root(), (c) => void learn(c));
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "tokenizer") begin();
  else if (playing) {
    cancelAnimationFrame(playing);
    playing = 0;
  }
});
document.addEventListener("lang-change", () => {
  if (learned) render();
});
