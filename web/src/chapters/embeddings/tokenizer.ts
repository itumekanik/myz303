/**
 * Chapter 6, Tokenizer tab: your own text split into words, letters and BPE pieces, by two BPEs learned on this
 * page (a Turkish one from the 210 documents, an English one from the 30 translations); how BPE learns, merge by
 * merge; Turkish capital letters and what a letter is to a computer; and the corpus's numbers (Zipf, Heaps, the
 * vocabulary branch by branch, the words a model has never seen). Everything is computed here, with
 * engines/text, the same code that tests/unit/text.test.ts checks against Embeddings_Corpus.py.
 */
import { h } from "../../shared/core.js";
import { stepPlayer } from "../../shared/step-player.ts";
import { END } from "../../engines/text/bpe.ts";
import type { Corpus } from "../../engines/text/corpus.ts";
import { growth, heaps, ranked, unseenShare, zipf } from "../../engines/text/stats.ts";
import { codePoints, countWords, trLower, trUpper, words, type Lang } from "../../engines/text/text.ts";
import {
  bname,
  busy,
  button,
  chips,
  corpus,
  int,
  MERGES,
  nf,
  pct,
  pieceText,
  seg,
  slider,
  T,
  tokenizers,
  whenLoaded,
  XYPlot,
  type Tok,
  type Tokenizers,
} from "./page.ts";

const EXAMPLES: { text: string; label: { tr: string; en: string }; lang: Lang }[] = [
  {
    text: "Kolonlarımızdaki boyuna donatılar çizimde 4Φ16, beton sınıfı C30/37 olarak gösteriliyor.",
    label: { tr: "Türkçe bir cümle", en: "A Turkish sentence" },
    lang: "tr",
  },
  {
    text: "The drawing shows 4Φ16 for our columns' longitudinal bars and C30/37 for the concrete grade.",
    label: { tr: "Aynı cümle İngilizce", en: "The same in English" },
    lang: "en",
  },
  { text: "kür kürü kürünün", label: { tr: "Kür ve ekleri", en: "Curing and suffixes" }, lang: "tr" },
  { text: "şantiyedeki betonarme kolonlarımızdakilerden", label: { tr: "Uzun kelimeler", en: "Long words" }, lang: "tr" },
  { text: "m² 14,5 αβ 𐐀", label: { tr: "Sayılar ve seyrek harfler", en: "Numbers and rare letters" }, lang: "tr" },
];

/** The corpus and the two BPEs learned from it (page.ts trains them once for the whole page). */
interface Learned extends Tokenizers {
  c: Corpus;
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
    maxlength: 2000, // a longer text would take seconds to split again at every key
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
      const unknown = pieces.reduce((s, p) => s + p.ids.filter((id) => id === -1).length, 0);
      return row(
        name,
        n,
        chips(pieces, { ids: true, markEnd: true, label: name }),
        ws.length
          ? T({
              tr: `${int(n)} parça, kelime başına ${nf(n / ws.length, 2)}. Kimliği olmayan: ${int(unknown)}.`,
              en: `${int(n)} pieces, ${nf(n / ws.length, 2)} per word. Without an ID: ${int(unknown)}.`,
            })
          : undefined,
      );
    };
    out.replaceChildren(
      h("p", {
        class: "sub",
        text: T({
          tr: `Normalleştirilip filtrelenen metin: ${ws.join(" ") || "kelime yok"}`,
          en: `Normalised and filtered text: ${ws.join(" ") || "no words"}`,
        }),
      }),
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
      ws.join(" ") === "kür kürü kürünün"
        ? h("p", {
            class: "sub",
            id: "et-suffix-note",
            text: T({
              tr: `“kür” iki parçaya (kü · r_), “kürü” üç parçaya (k · ür · ü_) ayrıldı. “kürü” ve “kürünün” içinde ür parçasını bulun. İkisinde de kimliği ${L.tr.ids.get("ür")}. Bu sayı Türkçe sözlükteki satırı gösterir. Sözcüğün anlamını veya önemini ölçmez.`,
              en: `“kür” splits into two pieces (kü · r_) and “kürü” into three (k · ür · ü_). Find ür in “kürü” and “kürünün”. It has ID ${L.tr.ids.get("ür")} in both. That number identifies a row in the Turkish vocabulary. It tells you nothing about the word’s meaning or importance.`,
            }),
          })
        : null,
      bpeRow(
        L.en,
        T({ tr: `İngilizce BPE (30 çeviri, ${int(MERGES)} birleştirme)`, en: `English BPE (the 30 translations, ${int(MERGES)} merges)` }),
      ),
    );
  };
  // split again once typing pauses, not at every key
  area.addEventListener("input", () => {
    state.text = area.value;
    clearTimeout(pause);
    pause = window.setTimeout(draw, 120);
  });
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
        tr: "“Kür ve ekleri”ni seçin. İki BPE sözlüğünün aynı kelimeleri nasıl böldüğünü karşılaştırın. Her renkli kutu bir token’dır. Altındaki sayı o sözlükteki kimliğini, ? ise kimliğinin olmadığını gösterir. Alt çizgi (_) token’ın kelimeyi bitirdiğini gösterir.",
        en: "Select “Curing and suffixes”. Compare how the two BPE vocabularies split the same words. Each coloured box is a token. The number below gives its ID in that vocabulary. A ? means it has no ID. An underscore (_) marks the last piece of a word.",
      }),
    ),
    area,
    h("div", { class: "eb-tools" }, langs, examples),
    h("p", {
      class: "sub",
      text: T({
        tr: "Dil seçimi küçük harfe çevirme kuralını belirler. Bu deneyde yalnızca harf dizilerini tutuyoruz. Örneğin C30/37’den geriye c kalır. Bayt düzeyinde çalışan tokenizer’lar rakamları, noktalamayı ve boşlukları da kodlayabilir.",
        en: "The language setting controls lowercasing. This demo keeps only runs of letters, so C30/37 becomes c. Byte-level tokenizers can also encode digits, punctuation and spaces.",
      }),
    }),
    out,
  );
}

// ---------------------------------------------------------------------
// 2. How BPE learns, merge by merge
// ---------------------------------------------------------------------

/** Every application of a learned merge in the corpus replaces two tokens with one. */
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
  let nextChange: number | undefined;
  const jump = button(
    T({ tr: "Kelimelerimi değiştiren sonraki adım", en: "Next merge affecting my words" }),
    () => {
      if (nextChange !== undefined) player.go(nextChange);
    },
    "btn small",
  );
  const note = h("p", { class: "sub", id: "et-merge-note" });
  let traces = words(state.sample).map((w) => L.tr.bpe.steps(w));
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
    nextChange = undefined;
    let drops = 0;
    sample.replaceChildren(
      chips(
        traces.map((steps) => {
          let at = steps[0];
          for (const s of steps.slice(1)) {
            if (s.merge >= k) {
              nextChange = Math.min(nextChange ?? Infinity, s.merge + 1);
              break;
            }
            if (s.merge + 1 === k) drops++;
            at = s;
          }
          return { pieces: at.pieces, ids: at.pieces.map((p) => L.tr.ids.get(p) ?? -1) };
        }),
        { ids: true, markEnd: true, label: T({ tr: "Kelimelerin parçaları", en: "The words' pieces" }) },
      ),
    );
    jump.disabled = nextChange === undefined;
    note.textContent = !traces.length
      ? T({ tr: "Bir kelime yazın.", en: "Enter a word." })
      : k === 0
        ? T({ tr: "Henüz birleştirme yapılmadı. Her harf tek başına bir parçadır.", en: "No merges yet. Each letter is a separate piece." })
        : drops
          ? T({
              tr: `Bu adım kelimelerinizdeki parça sayısını ${drops} azalttı.`,
              en: `This merge reduced the number of pieces in your words by ${drops}.`,
            })
          : T({
              tr: "Bu adımda birleşen çift, yazdığınız kelimelerde yan yana bulunmuyor. Kelimeleriniz aynı kaldı.",
              en: "The merged pair did not occur side by side in your words at this step. Their pieces stayed the same.",
            });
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
    onInput: (v) => player.go(v),
  });
  const player = stepPlayer({
    id: "et-merge-player",
    count: L.tr.merges.length + 1,
    startAt: 0,
    initial: state.k,
    interval: 250,
    liveRegion: readout,
    paint: (v) => {
      state.k = v;
      k.set(v);
      draw();
    },
  });
  sampleInput.addEventListener("input", () => {
    player.stop();
    state.sample = sampleInput.value;
    traces = words(state.sample).map((w) => L.tr.bpe.steps(w));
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
    h("span", { text: T({ tr: "Kelime sonları hangi adımda birleşti?", en: "When did these word endings merge?" }) }),
    ...suffixes.map((s) => button(`-${s} · ${int(born.get(s)!)}`, () => player.go(born.get(s)!), "btn small")),
  );
  return card(
    h("h2", { text: T({ tr: "BPE nasıl öğrenir?", en: "How does BPE learn?" }) }),
    intro(
      T({
        tr: "BPE her kelimeyi harflerine ayırır ve son harfi _ ile işaretler. Her adımda kelimelerin içinde en sık yan yana gelen iki parçayı birleştirir. “-lar” düğmesine basın. Son birleştirmede la ve r_ parçalarını bulun. Sık bir kelime sonu, dilbilgisinde bir veya birkaç eke karşılık gelebilir.",
        en: "BPE starts with individual letters and marks the last one with _. At each step it merges the most frequent neighbouring pair within words. Select “-lar”. Find la and r_ in the last merge. A frequent word ending can correspond to one or several grammatical suffixes.",
      }),
    ),
    k,
    player.element,
    h("p", {
      class: "sub",
      text: T({
        tr: "Kaydırıcıyla istediğiniz adıma gidin. Yalnızca kendi kelimelerinizdeki değişimi izlemek için başa dönün ve kelimelerin altındaki düğmeyle ilgili adımlara atlayın.",
        en: "Use the slider to seek to any step. To focus on your own words, reset and use the button below the words to jump between relevant merges.",
      }),
    }),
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
        note,
        jump,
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
        tr: `Görülmemiş kelimeler: her daldan rastgele 3 belge ayrılınca, bu ${int(45)} belgenin ${int(unseen.tokens)} kelimesinin ${pct(unseen.unseen / unseen.tokens, 1)}'u diğer belgelerde hiç geçmiyor. Kelimelerle çalışan bir model onları tanımaz; örnekler: ${unseen.examples
          .filter((w) => w.length > 9)
          .slice(0, 6)
          .join(", ")}. Harfleri sözlükteyse BPE bu kelimeler için de bilinen alt parçalar üretebilir.`,
        en: `Unseen words: with 3 documents of every branch set aside at random, ${pct(unseen.unseen / unseen.tokens, 1)} of the ${int(unseen.tokens)} words of these ${int(45)} documents never occur in the others. A model that works with words does not know them; examples: ${unseen.examples
          .filter((w) => w.length > 9)
          .slice(0, 6)
          .join(", ")}. BPE can produce known pieces even for these words when their letter symbols are in its vocabulary.`,
      }),
    }),
  );
}

// ---------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------

let pause = 0;

function render(): void {
  if (!learned) return;
  clearTimeout(pause);
  root().replaceChildren(h("div", { class: "eb-tab" }, ownText(learned), mergePlayer(learned), letterCard(), corpusCard(learned)));
}

async function learn(c: Corpus): Promise<void> {
  const status = busy(T({ tr: "BPE derlemle eğitiliyor…", en: "Training BPE on the corpus…" }));
  root().replaceChildren(status);
  const t = await tokenizers((n) =>
    status.set(
      T({
        tr: `Türkçe BPE derlemle eğitiliyor: ${int(n)} / ${int(MERGES)} birleştirme`,
        en: `Training the Turkish BPE on the corpus: ${int(n)} / ${int(MERGES)} merges`,
      }),
    ),
  );
  learned = { c, ...t };
  render();
}

function begin(): void {
  if (started) return;
  started = true;
  whenLoaded(corpus, root(), (c) => void learn(c));
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "tokenizer") begin();
});
document.addEventListener("lang-change", () => {
  if (!learned) return;
  render();
});
