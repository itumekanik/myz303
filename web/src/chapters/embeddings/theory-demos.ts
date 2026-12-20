/**
 * The live demos of the Theory tab of chapter 6, one per section. They compute everything on the page with
 * engines/text: the corpus (data/text-corpus.js, about 1 MB) and the trained word vectors (data/text-models.js,
 * about 1.5 MB) are loaded the first time a demo needs them.
 */
import { h, svg, svgText } from "../../shared/core.js";
import { stepPlayer } from "../../shared/step-player.ts";
import { runSliced } from "../../engines/run.ts";
import { BPE, tokenCostSteps, trainBPE, type CostRun } from "../../engines/text/bpe.ts";
import { times } from "../../engines/text/linalg.ts";
import { SkipGram } from "../../engines/text/sgns.ts";
import { compareSpaces, neighbours, pca2, pick, unitRows, wordBranches } from "../../engines/text/space.ts";
import { confusion, predict, search, softmaxSteps, TfIdf, type Classifier } from "../../engines/text/tfidf.ts";
import { idStreams, power, vocabulary } from "../../engines/text/count.ts";
import { branchesOf, codePoints, countWords, paragraphs, splitDocuments, trLower, words, type Doc } from "../../engines/text/text.ts";
import type { Corpus } from "../../engines/text/corpus.ts";
import {
  bname,
  button,
  chips,
  corpus,
  int,
  legend,
  lineLegend,
  nameable,
  nf,
  pct,
  plain,
  ScatterMap,
  seg,
  spaces,
  T,
  whenLoaded,
  XYPlot,
  type MapPoint,
} from "./page.ts";

const demo = (...children: (Node | null)[]): HTMLElement => h("div", { class: "t-demo eb-demo" }, ...children);
const caption = (): HTMLElement => h("p", { class: "sub rq-caption", "aria-live": "polite" });
const readout = (): HTMLElement => h("div", { class: "rq-readout", "aria-live": "polite" });
const head = (text: string): HTMLElement => h("div", { class: "rq-demo-head", text });
/** A table cell shaded by a share (0–1) in the first series colour; light text on the dark end. */
/** A cell shaded by its share; the darkest cells take --cm-strong (dark ink in the light theme, white in the dark one). */
const shade = (share: number): string =>
  `background: color-mix(in srgb, var(--series-1) ${Math.round(share * 85)}%, transparent);${share > 0.55 ? " color: var(--cm-strong);" : ""}`;

/** The map's three branches in the Theory demos: far apart, and sharing a few words. */
const THREE = ["betonarme", "hidrolik", "ulastirma-trafik"];

/** What the classifier of demo 5 found on the paragraphs it never saw. */
interface Classified {
  right: number;
  paragraphs: number;
  documents: number;
  names: string[];
  cm: number[][];
  /** the most confused pair: true branch, predicted branch, paragraphs */
  worst: [number, number, number];
}

/** One epoch's picture in demo 7: the map, and the neighbours of "beton". */
interface W2vFrame {
  epoch: number;
  loss: number;
  map: { points: MapPoint[]; named: Set<number>; selected: number; neighbours: number[] };
  near: string[];
}

/**
 * The Theory tab is built again in the other language when the language changes (theory.ts). What the demos were
 * given and what they learned is kept here, so that every new demo starts where the old one stood; a computation
 * that is still running goes on and draws into the demo on the page now (onPage).
 */
const kept = {
  text: { value: "İnşaat IŞIĞI", nfd: false },
  root: "kolon",
  merges: 0,
  cost: { run: null as CostRun | null, doc: 0, merges: null as number | null },
  tfidf: { query: "savak üzerinden geçen debi", result: null as Classified | null, epoch: null as { epoch: number; loss: number } | null },
  count: "count" as "count" | "ppmi",
  w2v: { frames: [] as W2vFrame[], selected: 0, running: false },
  space: "s0" as "s0" | "s1" | "before" | "after",
};
const onPage: { cost?: () => void; tfidf?: () => void; w2v?: () => void } = {};

// ---------------------------------------------------------------------
// 1. Text is a sequence of numbers
// ---------------------------------------------------------------------

/** The corpus's size in characters and bytes, counted once. */
let size: { chars: number; bytes: number } | null = null;

export function textDemo(): HTMLElement {
  const k = kept.text;
  const input = h("input", {
    type: "text",
    class: "eb-input",
    value: k.value,
    "aria-label": T({ tr: "Bir kelime", en: "A word" }),
  }) as HTMLInputElement;
  const forms = seg(
    [
      ["nfc", T({ tr: "Bileşik (NFC)", en: "Composed (NFC)" })],
      ["nfd", T({ tr: "Ayrık (NFD)", en: "Decomposed (NFD)" })],
    ],
    k.nfd ? "nfd" : "nfc",
    T({ tr: "Harflerin biçimi", en: "The letters' form" }),
    (v) => {
      k.nfd = v === "nfd";
      draw();
    },
  );
  const boxes = h("div", { class: "eb-cps" });
  const out = readout();
  const corpusLine = caption();
  const draw = () => {
    const t = k.nfd ? input.value.normalize("NFD") : input.value.normalize("NFC");
    const cps = codePoints(t);
    boxes.replaceChildren(
      ...cps.map((c) =>
        h(
          "span",
          { class: "eb-cp" },
          h("strong", { text: /\p{M}/u.test(c.char) ? `◌${c.char}` : c.char === " " ? "␣" : c.char }),
          h("span", { text: `U+${c.code.toString(16).toUpperCase().padStart(4, "0")}` }),
          h("span", { class: "eb-muted", text: c.bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") }),
        ),
      ),
    );
    const bytes = cps.reduce((s, c) => s + c.bytes.length, 0);
    out.replaceChildren(
      h("p", {
        text: T({
          tr: `${int(cps.length)} kod noktası, UTF-8'de ${int(bytes)} bayt.`,
          en: `${int(cps.length)} code points, ${int(bytes)} bytes in UTF-8.`,
        }),
      }),
      h("p", {
        text: T({
          tr: `Dilden habersiz küçük harf: ${t.toLowerCase()} (${[...t.toLowerCase()].length} kod noktası)`,
          en: `Lower case without a language: ${t.toLowerCase()} (${[...t.toLowerCase()].length} code points)`,
        }),
      }),
      h("p", { text: T({ tr: `Türkçe küçük harf: ${trLower(t)}`, en: `Turkish lower case: ${trLower(t)}` }) }),
      h("p", {
        text: T({
          tr: `Bölümün kelimeleri (önce NFC, sonra Türkçe küçük harf): ${words(t).join(" · ") || "—"}`,
          en: `The chapter's words (NFC first, then Turkish lower case): ${words(t).join(" · ") || "—"}`,
        }),
      }),
    );
  };
  input.addEventListener("input", () => {
    k.value = input.value;
    draw();
  });
  draw();
  const host = demo(head(T({ tr: "Bir kelime yazın:", en: "Type a word:" })), input, forms, boxes, out, corpusLine);
  whenLoaded(corpus, host, (c) => {
    if (!size) {
      size = { chars: 0, bytes: 0 };
      const enc = new TextEncoder();
      for (const d of c.docs) {
        size.chars += [...d.text].length;
        size.bytes += enc.encode(d.text).length;
      }
    }
    const { chars, bytes } = size;
    corpusLine.textContent = T({
      tr: `Derlemin 210 Türkçe belgesi: ${int(chars)} karakter, ${int(bytes)} bayt (karakter başına ${nf(bytes / chars, 3)}).`,
      en: `The corpus's 210 Turkish documents: ${int(chars)} characters, ${int(bytes)} bytes (${nf(bytes / chars, 3)} per character).`,
    });
  });
  return host;
}

// ---------------------------------------------------------------------
// 2. Words and the vocabulary: Turkish and English, the forms of a root
// ---------------------------------------------------------------------

/** The translated documents with their Turkish originals. */
function translated(c: Corpus): [Doc, Doc][] {
  const by = new Map(c.docs.map((d) => [`${d.branch}/${d.file}`, d]));
  return c.english.flatMap((e) => {
    const t = by.get(`${e.branch}/${e.source}`);
    return t ? [[t, e] as [Doc, Doc]] : [];
  });
}

function growthCurve(ws: string[], step = 250): { x: number[]; y: number[] } {
  const seen = new Set<string>();
  const x: number[] = [];
  const y: number[] = [];
  ws.forEach((w, i) => {
    seen.add(w);
    if ((i + 1) % step === 0 || i === ws.length - 1) {
      x.push(i + 1);
      y.push(seen.size);
    }
  });
  return { x, y };
}

/** What demo 2 shows, counted once: the 30 translated documents in both languages, and every word's count. */
let wordData: {
  docs: number;
  tr: { x: number[]; y: number[]; words: number; distinct: number };
  en: { x: number[]; y: number[]; words: number; distinct: number };
  counts: Map<string, number>;
} | null = null;

export function wordsDemo(): HTMLElement {
  const plot = new XYPlot({
    label: T({
      tr: "Aynı 30 belgede Türkçe ve İngilizce: okunan kelime ve farklı kelime",
      en: "The same 30 documents in Turkish and English: words read and different words",
    }),
    height: 220,
    xName: T({ tr: "okunan kelime", en: "words read" }),
    yName: T({ tr: "farklı kelime", en: "different words" }),
    tip: (s, i) => ({
      title: s.name ?? "",
      rows: [{ value: int(s.y[i]), label: T({ tr: `farklı kelime, ${int(s.x[i])} kelimede`, en: `different words in ${int(s.x[i])}` }) }],
    }),
  });
  const out = readout();
  const root = h("input", {
    type: "text",
    class: "eb-input eb-short",
    value: kept.root,
    "aria-label": T({ tr: "Bir kök", en: "A root" }),
  }) as HTMLInputElement;
  const forms = h("div");
  const host = demo(
    head(T({ tr: "Aynı içerik iki dilde:", en: "The same content in two languages:" })),
    plot.wrap,
    out,
    head(T({ tr: "Bir kökün derlemdeki biçimleri:", en: "A root's forms in the corpus:" })),
    root,
    forms,
  );
  whenLoaded(corpus, host, (c) => {
    if (!wordData) {
      const pairs = translated(c);
      const side = (ws: string[]) => ({ ...growthCurve(ws), words: ws.length, distinct: new Set(ws).size });
      wordData = {
        docs: pairs.length,
        tr: side(pairs.flatMap(([t]) => t.words)),
        en: side(pairs.flatMap(([, e]) => e.words)),
        counts: countWords(c.docs.map((d) => d.words)),
      };
    }
    const { docs, tr, en, counts } = wordData;
    const sTr = T({ tr: "Türkçe", en: "Turkish" });
    const sEn = T({ tr: "İngilizce", en: "English" });
    plot.set([
      { x: tr.x, y: tr.y, color: "--series-1", width: 2.2, name: sTr },
      { x: en.x, y: en.y, color: "--series-2", width: 2.2, dash: [6, 4], name: sEn },
    ]);
    host.insertBefore(
      lineLegend([
        { color: "--series-1", text: sTr },
        { color: "--series-2", text: sEn, dash: [6, 4] },
      ]),
      plot.wrap,
    );
    out.replaceChildren(
      h("p", {
        text: T({
          tr: `${docs} belge: Türkçesi ${int(tr.words)} kelime ve ${int(tr.distinct)} farklı kelime; İngilizcesi ${int(en.words)} kelime ve ${int(en.distinct)} farklı kelime. İngilizcesi ${nf(en.words / tr.words, 2)} kat daha çok kelime tutuyor; Türkçesi ${nf(tr.distinct / en.distinct, 2)} kat daha çok farklı kelime taşıyor.`,
          en: `${docs} documents: the Turkish has ${int(tr.words)} words and ${int(tr.distinct)} different words; the English ${int(en.words)} words and ${int(en.distinct)} different words. The English takes ${nf(en.words / tr.words, 2)} times as many words; the Turkish carries ${nf(tr.distinct / en.distinct, 2)} times as many different words.`,
        }),
      }),
    );
    const draw = () => {
      const r = trLower(root.value.trim());
      if ([...r].length < 2) {
        // one letter starts far too many words to be a root
        forms.replaceChildren(
          h("p", { class: "sub", text: T({ tr: "En az iki harflik bir kök yazın.", en: "Type a root of at least two letters." }) }),
        );
        return;
      }
      const list = [...counts].filter(([w]) => w.startsWith(r)).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
      forms.replaceChildren(
        h("p", {
          class: "sub",
          text: T({
            tr: `"${r}" ile başlayan ${list.length} farklı kelime, toplam ${int(list.reduce((s, [, n]) => s + n, 0))} geçiş (aynı harflerle başlayan başka kökler de sayılabilir).`,
            en: `${list.length} different words start with "${r}", ${int(list.reduce((s, [, n]) => s + n, 0))} occurrences in all (other roots that begin with the same letters may be counted too).`,
          }),
        }),
        chips(
          list.slice(0, 40).map(([w, n]) => ({ pieces: [`${w} ${n}`] })),
          { label: T({ tr: "Biçimler ve sayıları", en: "The forms and their counts" }) },
        ),
      );
    };
    root.addEventListener("input", () => {
      kept.root = root.value;
      draw();
    });
    draw();
  });
  return host;
}

// ---------------------------------------------------------------------
// 3. BPE step by step on a toy corpus
// ---------------------------------------------------------------------

export const TOY = new Map([
  ["kolon", 6],
  ["kolonlar", 4],
  ["kolonların", 3],
  ["kiriş", 5],
  ["kirişler", 4],
  ["kirişlerin", 2],
]);
const TOY_MERGES = 10;

export function bpeDemo(): HTMLElement {
  const merges = trainBPE(TOY, TOY_MERGES);
  const words = h("div", { class: "yo-table-wrap" });
  const pairsBox = h("div", { class: "yo-table-wrap" });
  const out = readout();
  const show = (p: string) => p.replace("</w>", "_");
  const draw = (index: number) => {
    kept.merges = index;
    const bpe = new BPE(merges.slice(0, index));
    const split = [...TOY].map(([w, n]) => ({ w, n, pieces: bpe.split(w) }));
    const last = merges[index - 1];
    const formed = last ? last[0] + last[1] : "";
    const changed = split.filter((r) => r.pieces.includes(formed));
    words.replaceChildren(
      h(
        "table",
        { class: "yo-table eb-toy" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: T({ tr: "Kelime", en: "Word" }) }),
            h("th", { scope: "col", text: T({ tr: "Sayı", en: "Count" }) }),
            h("th", { scope: "col", text: T({ tr: "Parçalar", en: "Pieces" }) }),
          ),
        ),
        h(
          "tbody",
          {},
          ...split.map((r) =>
            h(
              "tr",
              { class: changed.includes(r) ? "rq-now" : "" },
              h("th", { scope: "row", text: r.w }),
              h("td", { text: String(r.n) }),
              h("td", {}, chips([{ pieces: r.pieces }], { label: r.w, markEnd: true })),
            ),
          ),
        ),
      ),
    );
    // the pairs that stand side by side now, with how often (counted over the corpus)
    const pairs = new Map<string, number>();
    for (const r of split)
      for (let j = 0; j < r.pieces.length - 1; j++) {
        const key = `${r.pieces[j]} + ${r.pieces[j + 1]}`;
        pairs.set(key, (pairs.get(key) ?? 0) + r.n);
      }
    const next = merges[kept.merges];
    const nextKey = next ? `${next[0]} + ${next[1]}` : "";
    const top = [...pairs].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 6);
    pairsBox.replaceChildren(
      h(
        "table",
        { class: "yo-table eb-toy" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col", text: T({ tr: "Yan yana çift", en: "Neighbouring pair" }) }),
            h("th", { scope: "col", text: T({ tr: "Sayı", en: "Count" }) }),
          ),
        ),
        h(
          "tbody",
          {},
          ...top.map(([p, n]) =>
            h(
              "tr",
              { class: p === nextKey ? "rq-now" : "" },
              h("td", { class: "eb-mono", text: p.split(" + ").map(show).join(" + ") }),
              h("td", { text: String(n) }),
            ),
          ),
        ),
      ),
    );
    const tokens = split.reduce((s, r) => s + r.n * r.pieces.length, 0);
    const counts = changed.map((r) => r.n * r.pieces.filter((p) => p === formed).length);
    const drop = counts.reduce((sum, n) => sum + n, 0);
    out.replaceChildren(
      h("p", {
        text: next
          ? T({
              tr: `${index} birleştirme yapıldı. Sıradaki çift ${show(next[0])} + ${show(next[1])} (${next[2]} kez). Hangi satırlar değişecek?`,
              en: `${index} ${index === 1 ? "merge" : "merges"} done. The next pair is ${show(next[0])} + ${show(next[1])} (${next[2]} times). Which rows will change?`,
            })
          : T({
              tr: `${index} birleştirme yapıldı. Deney için belirlediğimiz sınıra ulaştık. Tabloda hâlâ birleştirilebilecek çiftler var.`,
              en: `${index} merges done. We reached this demo’s limit. The table still contains pairs we could merge.`,
            }),
      }),
      h("p", {
        id: "e-bpe-change",
        text: last
          ? T({
              tr: `${show(last[0])} + ${show(last[1])} → ${show(formed)}. Bu çift işaretli satırlarda ${counts.join(" + ")}${counts.length > 1 ? ` = ${drop}` : ""} kez birleşti. Toplam token sayısı ${tokens + drop} − ${drop} = ${tokens}.`,
              en: `${show(last[0])} + ${show(last[1])} → ${show(formed)}. The highlighted rows contributed ${counts.join(" + ")}${counts.length > 1 ? ` = ${drop}` : ""} merges. Total tokens went from ${tokens + drop} to ${tokens} (−${drop}).`,
            })
          : T({
              tr: `Başlangıçta her harf bir token. Kelimelerin tekrarlarını da sayınca toplam ${tokens} token var.`,
              en: `Each letter starts as a token. Counting repeated words gives ${tokens} tokens in all.`,
            }),
      }),
    );
  };
  const player = stepPlayer({
    id: "e-bpe-player",
    count: merges.length + 1,
    startAt: 0,
    initial: kept.merges,
    interval: 2300,
    paint: draw,
  });
  return demo(
    head(T({ tr: "Altı kelimelik bir derlem (sayılarıyla):", en: "A corpus of six words (with their counts):" })),
    player.element,
    out,
    h("div", { class: "rq-pair" }, words, pairsBox),
    h("p", {
      class: "sub",
      text: T({
        tr: "Alt çizgi (_) kelime sonunu gösterir. Bir kelimenin sonundaki n_ ile içindeki n ayrı parçalardır. Kelime 6 kez geçiyorsa içindeki her çift her geçtiği yerde sayaca 6 ekler. Eşitlikte Unicode sıralamasında önce gelen çift seçilir. Bu örnekte önce ko, kol, kolo oluşuyor. Büyük derlemde lar_ 84. adımda oluşuyor.",
        en: "An underscore (_) marks a word ending. A final n_ and an internal n are separate pieces. If a word occurs 6 times, every occurrence of a pair inside it adds 6 to that pair’s count. Ties go to the first pair in Unicode order. This example starts with ko, kol and kolo. In the full corpus, lar_ forms at step 84.",
      }),
    }),
  );
}

// ---------------------------------------------------------------------
// 4. What a tokenizer costs
// ---------------------------------------------------------------------

/** Trains demo 4's five BPEs (a few seconds) and keeps what they cost; the demo on the page shows it. */
async function measureCost(): Promise<void> {
  const k = kept.cost;
  if (k.run || k.merges !== null) return;
  k.merges = 0;
  onPage.cost?.();
  const c = await corpus();
  const run = await runSliced(
    (function* () {
      const gen = tokenCostSteps(c.docs, c.english, 2000);
      let n = 0;
      for (;;) {
        const r = gen.next();
        if (r.done) return r.value;
        if (++n % 4 === 0) {
          k.merges = r.value;
          onPage.cost?.();
        }
        yield;
      }
    })(),
  );
  k.run = run;
  k.merges = null;
  onPage.cost?.();
}

export function costDemo(): HTMLElement {
  const k = kept.cost;
  const out = readout();
  const bars = h("div", { class: "eb-bars" });
  const choose = h("div");
  const view = h("div");
  const go = button(
    T({ tr: "Ölç (beş BPE eğitilir, birkaç saniye)", en: "Measure (five BPEs are trained, a few seconds)" }),
    () => void measureCost(),
  );
  const host = demo(
    head(T({ tr: "30 belge, iki dil, iki tokenizer:", en: "30 documents, two languages, two tokenizers:" })),
    go,
    out,
    bars,
    choose,
    view,
  );
  const showDoc = (i: number) => {
    const run = k.run;
    if (!run) return;
    k.doc = i;
    const [t, e] = run.pairs[i];
    const other = run.learned[1 - run.half[i]]; // the BPEs that did not learn from this document
    // the translations keep the originals' paragraphs: the first one with at least 12 words in both languages
    const blocks = (d: Doc) => d.text.split(/\n[ \t\r]*\n/).filter((b) => b.trim());
    const bt = blocks(t);
    const be = blocks(e);
    let at = 0;
    while (at < Math.min(bt.length, be.length) - 1 && (words(bt[at]).length < 12 || words(be[at], "en").length < 12)) at++;
    const tw = words(bt[at] ?? "");
    const ew = words(be[at] ?? "", "en");
    const row = (label: string, ws: string[], bpe: BPE) => {
      const pieces = ws.map((w) => ({ pieces: bpe.split(w) }));
      const n = pieces.reduce((s, p) => s + p.pieces.length, 0);
      return h(
        "div",
        { class: "eb-row" },
        h(
          "div",
          { class: "eb-row-head" },
          h("strong", { text: label }),
          h("span", { class: "eb-count", text: T({ tr: `${ws.length} kelime, ${n} token`, en: `${ws.length} words, ${n} tokens` }) }),
        ),
        chips(pieces, { label }),
      );
    };
    view.replaceChildren(
      h(
        "div",
        { class: "eb-rows" },
        row(T({ tr: "Türkçe paragraf, Türkçe BPE", en: "Turkish paragraph, Turkish BPE" }), tw, other.tr),
        row(T({ tr: "Aynısı İngilizce, İngilizce BPE", en: "The same in English, English BPE" }), ew, other.en),
        row(T({ tr: "Türkçe paragraf, İngilizce BPE", en: "Turkish paragraph, English BPE" }), tw, other.en),
      ),
    );
  };
  let shown = false;
  const paint = () => {
    const result = k.run;
    if (!result) {
      go.disabled = k.merges !== null;
      if (k.merges !== null)
        out.textContent = T({
          tr: `BPE'ler öğreniyor… (${int(k.merges)} birleştirme)`,
          en: `The BPEs are learning… (${int(k.merges)} merges)`,
        });
      return;
    }
    if (shown) return;
    shown = true;
    const cs = result.cost;
    const most = Math.max(cs["en/en"], cs["tr/tr"], cs["tr/en"]);
    const bar = (label: string, v: number) =>
      h(
        "div",
        { class: "eb-bar-row" },
        h("span", { class: "eb-bar-name", text: label }),
        h("span", { class: "eb-bar" }, h("span", { class: "eb-bar-fill", style: `width:${((100 * v) / most).toFixed(1)}%` })),
        h("span", { class: "eb-bar-value", text: int(v) }),
      );
    bars.replaceChildren(
      bar(T({ tr: "İngilizce metin, İngilizce BPE", en: "English text, English BPE" }), cs["en/en"]),
      bar(T({ tr: "Türkçe metin, Türkçe BPE", en: "Turkish text, Turkish BPE" }), cs["tr/tr"]),
      bar(T({ tr: "Türkçe metin, İngilizce BPE", en: "Turkish text, English BPE" }), cs["tr/en"]),
    );
    out.replaceChildren(
      h("p", {
        text: T({
          tr: `Türkçe ${int(cs["tr words"])}, İngilizce ${int(cs["en words"])} kelime. Kendi BPE'siyle Türkçe, İngilizcenin ${nf(cs["tr/tr"] / cs["en/en"], 2)} katı token; İngilizce BPE'yle ${nf(cs["tr/en"] / cs["en/en"], 2)} katı. Kelime başına: Türkçe ${nf(cs["tr/tr"] / cs["tr words"], 2)}, İngilizce ${nf(cs["en/en"] / cs["en words"], 2)}, İngilizce BPE'yle Türkçe ${nf(cs["tr/en"] / cs["tr words"], 2)}.`,
          en: `${int(cs["tr words"])} words of Turkish, ${int(cs["en words"])} of English. With its own BPE the Turkish is ${nf(cs["tr/tr"] / cs["en/en"], 2)} times the English tokens; with the English BPE, ${nf(cs["tr/en"] / cs["en/en"], 2)} times. Per word: Turkish ${nf(cs["tr/tr"] / cs["tr words"], 2)}, English ${nf(cs["en/en"] / cs["en words"], 2)}, Turkish with the English BPE ${nf(cs["tr/en"] / cs["tr words"], 2)}.`,
        }),
      }),
    );
    const select = h(
      "select",
      { class: "eb-input", "aria-label": T({ tr: "Bir belge", en: "A document" }) },
      ...result.pairs.map(([t], i) => h("option", { value: String(i), text: `${bname(t.branch)} · ${t.title}` })),
    ) as HTMLSelectElement;
    select.value = String(k.doc);
    select.addEventListener("change", () => showDoc(Number(select.value)));
    choose.replaceChildren(
      head(
        T({
          tr: "Bir belgenin iki dilde de en az 12 kelimelik ilk paragrafı (o belgeyi görmemiş BPE'lerle):",
          en: "A document's first paragraph with at least 12 words in both languages (with the BPEs that never saw it):",
        }),
      ),
      select,
    );
    showDoc(k.doc);
    go.remove();
  };
  onPage.cost = paint;
  paint();
  return host;
}

// ---------------------------------------------------------------------
// 5. TF-IDF: search, and which branch a paragraph is from
// ---------------------------------------------------------------------

/** Demo 5's search index over all paragraphs, made once. */
let searchIndex: { units: ReturnType<typeof paragraphs>; tfidf: TfIdf; X: ReturnType<TfIdf["matrix"]>; docs: Doc[] } | null = null;

/** Trains demo 5's classifier (a few seconds) and keeps what it finds on the documents set aside. */
async function classify(): Promise<void> {
  const k = kept.tfidf;
  if (k.result || k.epoch) return;
  k.epoch = { epoch: 0, loss: 0 };
  onPage.tfidf?.();
  const c = await corpus();
  const units = paragraphs(c.docs);
  const names = branchesOf(c.docs);
  const held = splitDocuments(c.docs);
  const tr = units.filter((u) => !held.has(u.doc));
  const te = units.filter((u) => held.has(u.doc));
  const tf = new TfIdf(
    tr.map((u) => u.words),
    2,
  );
  const label = (u: { doc: number }) => names.indexOf(c.docs[u.doc].branch);
  let epoch = 0;
  const model = await runSliced(
    (function* (): Generator<void, Classifier> {
      const gen = softmaxSteps(tf.matrix(tr.map((u) => u.words)), tr.map(label), names.length);
      for (;;) {
        const r = gen.next();
        if (r.done) return r.value;
        if (++epoch % 10 === 0) {
          k.epoch = { epoch, loss: r.value };
          onPage.tfidf?.();
        }
        yield;
      }
    })(),
  );
  k.epoch = null;
  if (model) {
    const truth = te.map(label);
    const pred = predict(tf.matrix(te.map((u) => u.words)), model);
    const cm = confusion(truth, pred, names.length);
    let worst: [number, number, number] = [0, 0, 0];
    cm.forEach((row, i) => row.forEach((v, j) => i !== j && v > worst[2] && (worst = [i, j, v])));
    k.result = { right: truth.filter((t, i) => t === pred[i]).length, paragraphs: te.length, documents: held.size, names, cm, worst };
  }
  onPage.tfidf?.();
}

export function tfidfDemo(): HTMLElement {
  const k = kept.tfidf;
  const input = h("input", {
    type: "text",
    class: "eb-input eb-wide",
    value: k.query,
    "aria-label": T({ tr: "Arama", en: "Search" }),
  }) as HTMLInputElement;
  const hits = h("ol", { class: "eb-hits" });
  const out = readout();
  const matrix = h("div", { class: "yo-table-wrap" });
  const train = button(
    T({ tr: "Sınıflandırıcıyı eğit (birkaç saniye)", en: "Train the classifier (a few seconds)" }),
    () => void classify(),
  );
  const form = h(
    "form",
    { class: "eb-tools" },
    input,
    h("button", { type: "submit", class: "btn small primary", text: T({ tr: "Ara", en: "Search" }) }),
  );
  const examples = h(
    "div",
    { class: "eb-tools" },
    button("savak debi", () => {
      input.value = "savak debi";
      k.query = input.value;
      find();
    }),
    button("paslanırsa", () => {
      input.value = "paslanırsa";
      k.query = input.value;
      find();
    }),
  );
  const host = demo(
    head(T({ tr: "TF-IDF ile arama:", en: "Search with TF-IDF:" })),
    form,
    examples,
    hits,
    head(T({ tr: "Paragrafın dalı:", en: "The paragraph's branch:" })),
    train,
    out,
    matrix,
  );
  const find = () => {
    const idx = searchIndex;
    if (!idx) return;
    const res = search(idx.X, idx.tfidf.vector(words(input.value)), 3).filter((hit) => hit.score > 0);
    if (!res.length) {
      // no word of the query occurs in a paragraph: every score is 0, and the first rows would only be the first
      hits.replaceChildren(
        h("li", {
          class: "eb-muted",
          text: T({
            tr: "Sorgunun hiçbir kelimesi paragraflarda geçmiyor: TF-IDF'in eşleştirecek bir şeyi yok.",
            en: "None of the query's words occurs in a paragraph: TF-IDF has nothing to match.",
          }),
        }),
      );
      return;
    }
    hits.replaceChildren(
      ...res.map(({ row, score }) => {
        const u = idx.units[row];
        const d = idx.docs[u.doc];
        const text = plain(u.text);
        return h(
          "li",
          {},
          h(
            "div",
            { class: "eb-hit-head" },
            h("strong", { text: bname(d.branch) }),
            h("span", { class: "eb-muted", text: ` · ${d.title}` }),
            h("span", { class: "eb-num", text: nf(score, 3) }),
          ),
          h("p", { text: text.length > 200 ? `${text.slice(0, 200)}…` : text }),
        );
      }),
    );
  };
  input.addEventListener("input", () => (k.query = input.value));
  input.addEventListener("change", find);
  form.addEventListener("submit", (e: Event) => {
    e.preventDefault();
    k.query = input.value;
    find();
  });
  whenLoaded(corpus, host, (c) => {
    if (!searchIndex) {
      const units = paragraphs(c.docs);
      const tfidf = new TfIdf(units.map((u) => u.words));
      searchIndex = { units, tfidf, X: tfidf.matrix(units.map((u) => u.words)), docs: c.docs };
    }
    find();
  });
  let shown = false;
  const paint = () => {
    const r = k.result;
    if (!r) {
      train.disabled = k.epoch !== null;
      if (k.epoch?.epoch)
        out.textContent = T({
          tr: `Eğitiliyor: tur ${k.epoch.epoch} / 200, kayıp ${nf(k.epoch.loss, 3)}`,
          en: `Training: epoch ${k.epoch.epoch} / 200, loss ${nf(k.epoch.loss, 3)}`,
        });
      return;
    }
    if (shown) return;
    shown = true;
    const { right, paragraphs: n, documents, names, cm, worst } = r;
    out.replaceChildren(
      h("p", {
        text: T({
          tr: `Hiç görmediği ${documents} belgenin ${n} paragrafından doğru bilinen: ${right} (${pct(right / n, 1)}). En çok karışan: ${bname(names[worst[0]])} paragraflarından ${worst[2]} tanesi ${bname(names[worst[1]])} sanıldı.`,
          en: `Of the ${n} paragraphs of ${documents} documents it never saw, ${right} are right: ${pct(right / n, 1)}. Most confused: ${worst[2]} paragraphs of ${bname(names[worst[0]])} were taken for ${bname(names[worst[1]])}.`,
        }),
      }),
    );
    const short = (b: string) => {
      const words = bname(b).split(" ");
      return words[0] === "Yapı" && words[1] ? `Yapı ${words[1].slice(0, 3)}.` : words[0].slice(0, 6);
    };
    matrix.replaceChildren(
      h(
        "details",
        { class: "eb-cm-details", id: "e-tfidf-cm" },
        h("summary", {
          text: T({
            tr: "15 × 15 dal karışıklık matrisini aç",
            en: "Open the 15 × 15 branch confusion matrix",
          }),
        }),
        h(
          "table",
          {
            class: "yo-table eb-cm",
            "aria-label": T({
              tr: "Karışıklık matrisi: satırlar gerçek dal, sütunlar tahmin",
              en: "Confusion matrix: rows are the true branch, columns the predicted one",
            }),
          },
          h("thead", {}, h("tr", {}, h("td", {}), ...names.map((b) => h("th", { scope: "col", title: bname(b), text: short(b) })))),
          h(
            "tbody",
            {},
            ...cm.map((row, i) => {
              const n = row.reduce((s, v) => s + v, 0) || 1;
              return h(
                "tr",
                {},
                h("th", { scope: "row", title: bname(names[i]), text: short(names[i]) }),
                ...row.map((v, j) => h("td", { class: i === j ? "eb-cm-diag" : "", style: shade(v / n), text: v ? String(v) : "" })),
              );
            }),
          ),
        ),
        h("p", {
          class: "sub",
          text: T({
            tr: "Satırlar gerçek dal, sütunlar modelin tahmini (tam ad için kısaltmanın üzerine gelin).",
            en: "Rows are the true branch, columns the predicted one (hover a short label for the full name).",
          }),
        }),
      ),
    );
    train.remove();
  };
  onPage.tfidf = paint;
  paint();
  return host;
}

// ---------------------------------------------------------------------
// 6. Counting: co-occurrence, PPMI, singular values
// ---------------------------------------------------------------------

const COUNT_WORDS = ["beton", "donatı", "kolon", "kiriş", "su", "debi", "kanal", "boru", "taşıt", "otobüs", "durak"];

/** Demo 6's counts between its eleven words, and every word's row sum, counted once. */
let countData: { n: number[][]; row: Float64Array; total: number; smooth: number; colPow: (w: number) => number; ids: number[] } | null =
  null;

export function countDemo(): HTMLElement {
  const table = h("div", { class: "yo-table-wrap" });
  const note = caption();
  const plot = new XYPlot({
    label: T({ tr: "PPMI matrisinin en büyük 50 tekil değeri", en: "The 50 largest singular values of the PPMI matrix" }),
    height: 170,
    xName: T({ tr: "sıra", en: "rank" }),
    yName: T({ tr: "tekil değer", en: "singular value" }),
    tip: (s, i) => ({
      title: T({ tr: `${i + 1}. tekil değer`, en: `singular value ${i + 1}` }),
      rows: [{ value: nf(s.y[i], 1), label: "" }],
    }),
  });
  const modes = seg(
    [
      ["count", T({ tr: "Ham sayılar", en: "Raw counts" })],
      ["ppmi", T({ tr: "PPMI", en: "PPMI" })],
    ],
    kept.count,
    T({ tr: "Ne gösterilsin", en: "What to show" }),
    (v) => {
      kept.count = v as "count" | "ppmi";
      draw();
    },
  );
  const host = demo(
    head(T({ tr: "±5 kelimelik pencerede birlikte geçme:", en: "Co-occurrence within ±5 words:" })),
    modes,
    table,
    note,
    head(T({ tr: "SVD: tekil değerler", en: "SVD: the singular values" })),
    plot.wrap,
    h("p", {
      class: "sub",
      text: T({
        tr: "Her nokta bir eksenin ağırlığıdır: 1. tekil değer (599,7) en güçlü ortak yönü, sonraki 49 değer ise dalları ayıran giderek daha ince anlam eksenlerini yakalar.",
        en: "Each dot weights one axis: singular value 1 (599.7) captures the strongest shared direction, while the next 49 capture finer semantic axes separating branches.",
      }),
    }),
  );
  const draw = () => {
    const data = countData;
    if (!data) return;
    const mode = kept.count;
    const { n, row, total, ids } = data;
    const val = (i: number, j: number) => {
      if (mode === "count") return n[i][j];
      if (!n[i][j]) return 0;
      const pc = data.colPow(ids[j]) / data.smooth;
      return Math.max(0, Math.log(n[i][j] / total / ((row[ids[i]] / total) * pc)));
    };
    let most = 0;
    for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) if (i !== j) most = Math.max(most, val(i, j));
    table.replaceChildren(
      h(
        "table",
        { class: "yo-table eb-cm eb-cooc" },
        h("thead", {}, h("tr", {}, h("td", {}), ...COUNT_WORDS.map((w) => h("th", { scope: "col", text: w })))),
        h(
          "tbody",
          {},
          ...COUNT_WORDS.map((w, i) =>
            h(
              "tr",
              {},
              h("th", { scope: "row", text: w }),
              ...COUNT_WORDS.map((_, j) => {
                const v = val(i, j);
                return h("td", {
                  style: shade(i === j ? 0 : Math.min(1, v / (most || 1))),
                  text: i === j ? "·" : mode === "count" ? int(v) : v ? nf(v, 1) : "0",
                });
              }),
            ),
          ),
        ),
      ),
    );
    note.textContent =
      mode === "count"
        ? T({
            tr: `Ham sayılarda sık kelimeler öne çıkar: "su" ve "beton" çok geçtiği için birçok kelimenin yanında görünür. Derlemde ±5 kelimelik pencerede toplam ${int(total)} birlikte geçme sayıldı.`,
            en: `In raw counts frequent words stand out: "su" (water) and "beton" (concrete) occur so often that they show up next to many words. In all, ${int(total)} co-occurrences within ±5 words were counted in the corpus.`,
          })
        : T({
            tr: "PPMI sıklığı düzeltir: beklenenden sık birlikte geçen çiftler kalır. Bloklar dalları ayırıyor: beton, donatı, kolon, kiriş bir yanda; su, debi, kanal, boru diğer yanda; taşıt, otobüs, durak başka bir yanda.",
            en: "PPMI corrects for frequency: the pairs that occur together more often than expected remain. The blocks separate the branches: beton, donatı, kolon, kiriş on one side; su, debi, kanal, boru on another; taşıt, otobüs, durak on a third.",
          });
  };
  whenLoaded(corpus, host, (c) => {
    if (countData) return draw();
    const v = vocabulary(c.docs);
    const streams = idStreams(c.docs, v.index);
    const ids = COUNT_WORDS.map((w) => v.index.get(w)!);
    const at = new Map(ids.map((id, k) => [id, k]));
    const n = COUNT_WORDS.map(() => new Array<number>(COUNT_WORDS.length).fill(0));
    // every word's row sum (how many context positions it has), and the counts between the chosen words
    const row = new Float64Array(v.words.length);
    for (const x of streams)
      for (let i = 0; i < x.length; i++) {
        row[x[i]] += Math.min(i, 5) + Math.min(x.length - 1 - i, 5);
        const a = at.get(x[i]);
        if (a === undefined) continue;
        for (let j = Math.max(0, i - 5); j <= Math.min(x.length - 1, i + 5); j++) {
          const b = j === i ? undefined : at.get(x[j]);
          if (b !== undefined) n[a][b]++;
        }
      }
    let total = 0;
    let smooth = 0;
    for (const r of row) {
      total += r;
      smooth += power(r, 0.75);
    }
    countData = { n, row, total, smooth, colPow: (w) => power(row[w], 0.75), ids };
    draw();
  });
  whenLoaded(spaces, host, (S) => {
    const s = S.models.ppmi.singular ?? [];
    plot.set([{ x: s.map((_, i) => i + 1), y: s, color: "--series-1", dots: true, width: 3 }]);
  });
  return host;
}

// ---------------------------------------------------------------------
// 7. word2vec, trained here
// ---------------------------------------------------------------------

/** Trains demo 7's word2vec (3 branches, 5 epochs, a few seconds) and keeps every epoch's picture. */
async function trainW2v(): Promise<void> {
  const k = kept.w2v;
  if (k.running) return;
  k.running = true;
  k.frames = [];
  k.selected = 0;
  onPage.w2v?.();
  const c = await corpus();
  const docs = c.docs.filter((d) => THREE.includes(d.branch));
  const v = vocabulary(docs);
  const sg = new SkipGram(idStreams(docs, v.index), v.counts, { dim: 30, epochs: 5, batch: 512, seed: 0 });
  const { label, names } = wordBranches(docs, v.words);
  const slotOf = (i: number) => (label[i] < 0 ? -1 : THREE.indexOf(names[label[i]]));
  const fit: number[] = [];
  for (let i = 0; i < v.words.length; i++) if (v.counts[i] >= 10 && slotOf(i) >= 0) fit.push(i);
  const probe = v.index.get("beton")!;
  for (let e = 0; e < 5; e++) {
    const loss = (await runSliced(sg.epochSteps()))!; // no stop: a language switch only rebuilds the demo around it
    const U = unitRows(sg.W, v.words.length, 30);
    const P = pca2(pick(U, 30, fit), fit.length, 30);
    const points: MapPoint[] = fit.map((i, r) => ({
      x: P.points[r * 2],
      y: P.points[r * 2 + 1],
      group: slotOf(i),
      word: v.words[i],
      index: i,
    }));
    const named = new Set<number>();
    for (let s = 0; s < 3; s++)
      fit
        .filter((i) => slotOf(i) === s && nameable(v.words[i]))
        .slice(0, 6)
        .forEach((i) => named.add(i));
    const near = neighbours(U, 30, v.words, probe, 5);
    k.frames.push({
      epoch: e + 1,
      loss,
      map: { points, named, selected: probe, neighbours: near.map((n) => n.index) },
      near: near.map((n) => n.word),
    });
    k.selected = e;
    onPage.w2v?.();
  }
  k.running = false;
  onPage.w2v?.();
}

export function w2vDemo(): HTMLElement {
  const k = kept.w2v;
  const map = new ScatterMap(T({ tr: "Eğitilen kelimelerin haritası", en: "A map of the trained words" }), undefined, 320);
  const out = readout();
  const replay = h("div");
  let player: ReturnType<typeof stepPlayer> | undefined;
  const go = button("", () => void trainW2v());
  const host = demo(
    head(
      T({
        tr: "Betonarme, hidrolik ve ulaştırmanın metinleriyle word2vec:",
        en: "word2vec on the texts of reinforced concrete, hydraulics and transport:",
      }),
    ),
    go,
    replay,
    legend(THREE),
    map.wrap,
    out,
    h("p", {
      class: "sub",
      text: T({
        tr: "Eğitim bitince turları yeniden oynatın. “beton” kelimesinin ilk ve son turdaki komşularını karşılaştırın. Komşular 30 boyutta kosinüs benzerliğiyle seçilir. Haritanın iki ekseni her turda yeniden hesaplandığı için noktaların ekranda izlediği yol yanıltıcı olabilir.",
        en: "Replay the epochs after training. Compare the neighbours of “beton” in the first and last epochs. Neighbours are chosen by cosine similarity in 30 dimensions. The map’s two axes are recomputed each epoch, so a point’s path on the screen can be misleading.",
      }),
    }),
    negSamplingWidget(),
  );
  const show = (index: number) => {
    k.selected = index;
    const f = k.frames[index];
    map.set(f.map);
    out.replaceChildren(
      h("p", {
        text: T({
          tr: `Tur ${f.epoch} / 5: çift başına kayıp ${nf(f.loss, 3)}. "beton"un en yakın komşuları: ${f.near.join(", ")}.`,
          en: `Epoch ${f.epoch} / 5: loss per pair ${nf(f.loss, 3)}. The nearest neighbours of "beton": ${f.near.join(", ")}.`,
        }),
      }),
    );
  };
  const paint = () => {
    go.disabled = k.running;
    go.textContent = k.running
      ? T({ tr: "Eğitim sürüyor…", en: "Training…" })
      : k.frames.length
        ? T({ tr: "▶ Yeniden eğit", en: "▶ Train again" })
        : T({ tr: "▶ Eğit (3 dal, 5 tur, birkaç saniye)", en: "▶ Train (3 branches, 5 epochs, a few seconds)" });
    player?.stop();
    replay.hidden = k.running || !k.frames.length;
    map.wrap.hidden = !k.frames.length;
    if (!k.frames.length) {
      out.replaceChildren();
      return;
    }
    if (k.running) return show(k.selected);
    player = stepPlayer({ id: "e-w2v-player", count: k.frames.length, initial: k.selected, paint: show });
    replay.replaceChildren(player.element);
  };
  onPage.w2v = paint;
  paint();
  return host;
}

// ---------------------------------------------------------------------
// 8. Reading the space: two seeds and a rotation
// ---------------------------------------------------------------------

/** Demo 8's comparison of the two seeds (about 0.1 s), made once. */
let seeds: { rows: number; cmp: ReturnType<typeof compareSpaces> } | null = null;

export function spaceDemo(): HTMLElement {
  const map = new ScatterMap(T({ tr: "İki word2vec tohumu", en: "Two word2vec seeds" }), undefined, 340);
  const note = caption();
  const out = readout();
  const views = seg(
    [
      ["s0", T({ tr: "Tohum 0", en: "Seed 0" })],
      ["s1", T({ tr: "Tohum 1", en: "Seed 1" })],
      ["before", T({ tr: "Üst üste", en: "Together" })],
      ["after", T({ tr: "Döndürerek", en: "Rotated" })],
    ],
    kept.space,
    T({ tr: "Harita", en: "Map" }),
    (v) => {
      kept.space = v as typeof kept.space;
      draw();
    },
  );
  const host = demo(
    head(
      T({ tr: "Python'da eğitilen iki tohum, üç dalın kelimeleri:", en: "The two seeds trained in Python, the words of three branches:" }),
    ),
    views,
    legend(THREE),
    map.wrap,
    note,
    out,
    cosineAngleWidget(),
  );
  let draw = () => {};
  whenLoaded(spaces, host, (S) => {
    const a = S.models["sgns-0"];
    const b = S.models["sgns-1"];
    const d = a.dim;
    const slotOf = (i: number) => (S.label[i] < 0 ? -1 : THREE.indexOf(S.names[S.label[i]]));
    const fit: number[] = [];
    for (let i = 0; i < a.words.length; i++) if (S.file.counts[i] >= 10 && slotOf(i) >= 0) fit.push(i);
    if (!seeds) {
      const rows: number[] = [];
      for (let i = 0; i < a.words.length; i++) if (S.file.counts[i] >= 10) rows.push(i);
      const A = unitRows(pick(a.unit, d, rows), rows.length, d);
      const B = unitRows(pick(b.unit, d, rows), rows.length, d);
      seeds = { rows: rows.length, cmp: compareSpaces(A, B, rows.length, d, 0) };
    }
    const { rows, cmp } = seeds;
    out.replaceChildren(
      h("p", {
        text: T({
          tr: `En az 10 kez geçen ${int(rows)} kelimede aynı kelimenin iki vektörü arasındaki kosinüs ortalamada ${nf(cmp.before, 2)}; Procrustes'le hizalandıktan sonra ${nf(cmp.after, 2)} (dönüşüm kelimelerin yarısıyla bulundu, diğer yarısında ölçüldü).`,
          en: `Over the ${int(rows)} words that occur at least 10 times, the cosine between a word's two vectors is ${nf(cmp.before, 2)} on average; after aligning with Procrustes, ${nf(cmp.after, 2)} (the transformation was fitted on half of the words and measured on the other half).`,
        }),
      }),
    );
    const named = new Set<number>();
    for (let s = 0; s < 3; s++)
      fit
        .filter((i) => slotOf(i) === s && nameable(a.words[i]))
        .slice(0, 6)
        .forEach((i) => named.add(i));
    draw = () => {
      const view = kept.space;
      const base = view === "s1" ? b : a;
      const P = pca2(pick(base.unit, d, fit), fit.length, d);
      const points: MapPoint[] = fit.map((i, r) => ({
        x: P.points[r * 2],
        y: P.points[r * 2 + 1],
        group: slotOf(i),
        word: a.words[i],
        index: i,
      }));
      let ghosts: { x: number; y: number; index: number }[] | undefined;
      if (view === "before" || view === "after") {
        const mean = new Float64Array(d);
        for (const i of fit) for (let j = 0; j < d; j++) mean[j] += a.unit[i * d + j] / fit.length;
        let G = pick(b.unit, d, fit);
        if (view === "after") G = times(G, cmp.R, fit.length, d, d);
        ghosts = fit.map((i, r) => {
          let x = 0;
          let y = 0;
          for (let j = 0; j < d; j++) {
            const v = G[r * d + j] - mean[j];
            x += v * P.axes[j * 2];
            y += v * P.axes[j * 2 + 1];
          }
          return { x, y, index: i };
        });
      }
      map.set({ points, named, ghosts });
      note.textContent = {
        s0: T({ tr: "Tohum 0'ın vektörleri, kendi iki ana bileşeninde.", en: "Seed 0's vectors on its own two principal components." }),
        s1: T({
          tr: "Tohum 1 aynı derlemden aynı ayarlarla öğrendi; harita başka yönlere dönük ama dallar aynı, komşuluklar büyük ölçüde aynı.",
          en: "Seed 1 learned from the same corpus with the same settings; the map faces other directions, but the branches are the same and the neighbourhoods largely so.",
        }),
        before: T({
          tr: "Tohum 1'in vektörleri (içi boş halkalar) tohum 0'ın eksenlerinde: çizgiler aynı kelimeyi birleştiriyor. Yerleri bambaşka.",
          en: "Seed 1's vectors (hollow rings) on seed 0's axes: the lines join the same word. They lie somewhere else entirely.",
        }),
        after: T({
          tr: "Procrustes'in bulduğu tek bir dönmeden (burada bir de yansımadan) sonra tohum 1 tohum 0'ın üstüne oturuyor. Eksenlerin anlamı yok; anlam, komşuluklarda ve açılarda.",
          en: "After the single rotation Procrustes finds (here with a reflection too), seed 1 sits on seed 0. The axes mean nothing; the meaning is in the neighbourhoods and the angles.",
        }),
      }[view];
    };
    draw();
  });
  return host;
}

/** Interactive Negative Sampling Pull–Push & Collapse simulator in 2D. */
const NEG_WORDS = [
  { tr: "beton", en: "concrete", g: 0, x0: -0.7, y0: 0.6 },
  { tr: "çimento", en: "cement", g: 0, x0: 0.55, y0: 0.5 },
  { tr: "donatı", en: "rebar", g: 0, x0: -0.25, y0: -0.65 },
  { tr: "su", en: "water", g: 1, x0: 0.7, y0: -0.55 },
  { tr: "boru", en: "pipe", g: 1, x0: -0.6, y0: -0.35 },
];
const negSim = {
  pts: NEG_WORDS.map((w) => [w.x0, w.y0]),
  useNeg: true,
  step: 0,
};

function negSamplingWidget(): HTMLElement {
  // Real positive co-occurrences: strong within-branch pairs + one weak corpus bridge ("beton–su" via su/çimento oranı)
  const posPairs: [number, number, number][] = [
    [0, 1, 1.0],
    [0, 2, 1.0],
    [1, 2, 1.0],
    [3, 4, 1.0],
    [0, 3, 0.25],
  ];
  const negPairs: [number, number][] = [
    [0, 4],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 4],
  ];
  const box = h("div");
  const status = h("p", { class: "sub", role: "status" });

  const reset = () => {
    negSim.pts = NEG_WORDS.map((w) => [w.x0, w.y0]);
    negSim.step = 0;
    paint();
  };
  const advance = () => {
    const lr = 0.22;
    const pts = negSim.pts;
    const dx = new Array(pts.length).fill(0);
    const dy = new Array(pts.length).fill(0);
    // Pull positive pairs closer: when negative sampling is ON, keep a soft legible equilibrium (d_eq = 0.24)
    // so cluster labels stay readable; when OFF, pure positive attraction collapses the whole connected graph!
    const dEq = negSim.useNeg ? 0.24 : 0;
    for (const [a, b, w] of posPairs) {
      const vx = pts[b][0] - pts[a][0];
      const vy = pts[b][1] - pts[a][1];
      const d = Math.hypot(vx, vy) || 1e-4;
      const pull = d > dEq ? (lr * w * (d - dEq)) / d : 0;
      dx[a] += pull * vx;
      dy[a] += pull * vy;
      dx[b] -= pull * vx;
      dy[b] -= pull * vy;
    }
    // Negative sampling: ONLY push unrelated pairs apart when ON (zero force when OFF — collapse comes purely from positive pulls!)
    if (negSim.useNeg) {
      for (const [a, b] of negPairs) {
        const vx = pts[b][0] - pts[a][0];
        const vy = pts[b][1] - pts[a][1];
        const d = Math.hypot(vx, vy) || 0.05;
        const f = lr * Math.max(0, 1.35 - d) * 0.65;
        dx[a] -= (f * vx) / d;
        dy[a] -= (f * vy) / d;
        dx[b] += (f * vx) / d;
        dy[b] += (f * vy) / d;
      }
    }
    for (let i = 0; i < pts.length; i++) {
      pts[i][0] = Math.max(-0.92, Math.min(0.92, pts[i][0] + dx[i]));
      pts[i][1] = Math.max(-0.92, Math.min(0.92, pts[i][1] + dy[i]));
    }
    negSim.step++;
    paint();
  };

  const paint = () => {
    const pts = negSim.pts;
    const W = 420;
    const H = 152;
    const X = (v: number) => W / 2 + v * (W / 2 - 44);
    const Y = (v: number) => H / 2 - v * (H / 2 - 22);
    const root = svg("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "tf-align-svg",
      role: "img",
      "aria-label": T({ tr: "Negatif örnekleme çekme ve itme simülatörü", en: "Negative sampling pull-push and collapse simulator" }),
    });
    for (const [a, b, w] of posPairs) {
      root.append(
        svg("line", {
          x1: X(pts[a][0]),
          y1: Y(pts[a][1]),
          x2: X(pts[b][0]),
          y2: Y(pts[b][1]),
          stroke: "var(--series-3)",
          "stroke-width": w < 0.5 ? 1 : 1.4,
          "stroke-dasharray": w < 0.5 ? "2 2" : "none",
          "stroke-opacity": w < 0.5 ? 0.5 : 0.7,
        }),
      );
    }
    if (negSim.useNeg) {
      for (const [a, b] of negPairs) {
        root.append(
          svg("line", {
            x1: X(pts[a][0]),
            y1: Y(pts[a][1]),
            x2: X(pts[b][0]),
            y2: Y(pts[b][1]),
            stroke: "var(--critical)",
            "stroke-width": 1,
            "stroke-dasharray": "3 3",
            "stroke-opacity": 0.45,
          }),
        );
      }
    }
    NEG_WORDS.forEach((w, i) => {
      const cx = X(pts[i][0]);
      const cy = Y(pts[i][1]);
      const color = w.g === 0 ? "var(--series-1)" : "var(--series-2)";
      root.append(svg("circle", { cx, cy, r: 5.5, fill: color }));
      root.append(svgText(cx + 8, cy + 4, T(w), "tick"));
    });
    box.replaceChildren(root);
    const sep = Math.hypot(pts[0][0] - pts[3][0], pts[0][1] - pts[3][1]);
    status.textContent = negSim.useNeg
      ? T({
          tr: `Adım ${negSim.step} (Negatif örnekleme AÇIK): yeşil bağlar aynı bağlamı çeker, kırmızı kesikli itmeler farklı dalları ayırır (“beton”–“su” mesafesi = ${nf(sep, 2)}).`,
          en: `Step ${negSim.step} (Negative sampling ON): green pulls group co-occurring words while red pushes separate unrelated pairs (“concrete”–“water” distance = ${nf(sep, 2)}).`,
        })
      : T({
          tr: `Adım ${negSim.step} (Negatif örnekleme KAPALI): itme kuvveti yok — zayıf “beton–su” ortak bağlam köprüsü yüzünden bağlı tüm kelimeler tek bir noktaya çöküyor (“beton”–“su” mesafesi = ${nf(sep, 2)})!`,
          en: `Step ${negSim.step} (Negative sampling OFF): with zero repulsion, even one weak co-occurrence bridge (“concrete–water”) collapses the whole connected vocabulary to a single point (“concrete”–“water” distance = ${nf(sep, 2)})!`,
        });
  };
  const toggle = seg(
    [
      ["on", T({ tr: "Negatif örnekleme: AÇIK", en: "Negative sampling: ON" })],
      ["off", T({ tr: "KAPALI (çöküşü gör!)", en: "OFF (watch collapse!)" })],
    ],
    negSim.useNeg ? "on" : "off",
    T({ tr: "Negatif örnekleme modu", en: "Negative sampling mode" }),
    (v) => {
      negSim.useNeg = v === "on";
      reset();
    },
  );
  const stepBtn = button(T({ tr: "Adım +1 (çek & it)", en: "Step +1 (pull & push)" }), advance);
  const resetBtn = button(T({ tr: "Sıfırla", en: "Reset" }), reset);
  paint();
  return h(
    "div",
    { class: "rq-valve" },
    h("div", {
      class: "rq-demo-head",
      text: T({
        tr: "Negatif örnekleme neden zorunlu? (Çekme–İtme & Çöküş)",
        en: "Why is negative sampling mandatory? (Pull–Push & Collapse)",
      }),
    }),
    h("div", { class: "eb-tools" }, toggle, stepBtn, resetBtn),
    box,
    status,
  );
}

/** Interactive 2D Cosine Angle vs Euclidean Length visual comparison. */
const cosState = { angleDeg: 25, lenB: 1.6 };

function cosineAngleWidget(): HTMLElement {
  const box = h("div");
  const status = h("p", { class: "sub", role: "status" });
  const angIn = h("input", { type: "range", min: "0", max: "180", step: "5", value: String(cosState.angleDeg) }) as HTMLInputElement;
  const lenIn = h("input", { type: "range", min: "0.5", max: "2.2", step: "0.1", value: String(cosState.lenB) }) as HTMLInputElement;
  const angOut = h("output");
  const lenOut = h("output");

  const paint = () => {
    const { angleDeg, lenB } = cosState;
    angOut.textContent = `${angleDeg}°`;
    lenOut.textContent = nf(lenB, 1);
    const rad = (angleDeg * Math.PI) / 180;
    const ux = 1.0;
    const uy = 0.0;
    const vx = lenB * Math.cos(rad);
    const vy = lenB * Math.sin(rad);
    const cos = Math.cos(rad);
    const euc = Math.hypot(ux - vx, uy - vy);
    const W = 380;
    const H = 148;
    const ox = 155;
    const oy = 116;
    const sc = 42;
    const root = svg("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "tf-align-svg",
      role: "img",
      "aria-label": T({ tr: "2B kosinüs açısı ve Öklid uzunluk karşılaştırması", en: "2D cosine angle vs Euclidean length comparison" }),
    });
    root.append(svg("line", { x1: 20, y1: oy, x2: W - 20, y2: oy, stroke: "var(--grid)" }));
    root.append(svg("line", { x1: ox, y1: 12, x2: ox, y2: H - 10, stroke: "var(--grid)" }));
    root.append(svg("line", { x1: ox, y1: oy, x2: ox + ux * sc, y2: oy - uy * sc, stroke: "var(--series-1)", "stroke-width": 2.6 }));
    root.append(svg("line", { x1: ox, y1: oy, x2: ox + vx * sc, y2: oy - vy * sc, stroke: "var(--series-2)", "stroke-width": 2.6 }));
    root.append(
      svg("line", {
        x1: ox + ux * sc,
        y1: oy - uy * sc,
        x2: ox + vx * sc,
        y2: oy - vy * sc,
        stroke: "var(--critical)",
        "stroke-dasharray": "4 3",
        "stroke-width": 1.3,
      }),
    );
    root.append(svgText(ox + ux * sc + 6, oy + 15, "u (‖u‖=1)", "tick"));
    root.append(svgText(ox + vx * sc + 6, oy - vy * sc - 5, `v (‖v‖=${nf(lenB, 1)})`, "tick"));
    box.replaceChildren(root);
    status.textContent = T({
      tr: `Açı θ = ${angleDeg}° → cos(θ) = ${nf(cos, 3)} | Öklid mesafesi ‖u−v‖ = ${nf(euc, 2)}. Şimdi ‖v‖ uzunluğunu kaydırın: Öklid mesafesi hızla değişirken kosinüs benzerliği hiç değişmez!`,
      en: `Angle θ = ${angleDeg}° → cos(θ) = ${nf(cos, 3)} | Euclidean distance ‖u−v‖ = ${nf(euc, 2)}. Drag ‖v‖: Euclidean distance shifts wildly while cosine similarity stays 100% invariant!`,
    });
  };
  angIn.addEventListener("input", () => {
    cosState.angleDeg = Number(angIn.value);
    paint();
  });
  lenIn.addEventListener("input", () => {
    cosState.lenB = Number(lenIn.value);
    paint();
  });
  paint();
  return h(
    "div",
    { class: "rq-valve" },
    h("div", { class: "rq-demo-head", text: T({ tr: "Kosinüs açısı vs Öklid mesafesi", en: "Cosine angle vs Euclidean distance" }) }),
    h(
      "div",
      { class: "t-controls" },
      h("label", {}, T({ tr: "Açı θ ", en: "Angle θ " }), angIn, angOut),
      h("label", {}, T({ tr: "Uzunluk ‖v‖ ", en: "Length ‖v‖ " }), lenIn, lenOut),
    ),
    box,
    status,
  );
}
