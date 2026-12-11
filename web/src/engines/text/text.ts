/**
 * Text for chapter 6 (tokenization and embeddings), with the rules of Embeddings_Corpus.py: a word, a paragraph,
 * a vocabulary and the test documents are the same on the page and in Python (tests/unit/text.test.ts checks them
 * on the whole corpus).
 */
import { Rand, shuffled } from "../rand.ts";

export type Lang = "tr" | "en";

/** A document of the corpus, without its header. */
export interface Doc {
  /** the folder, e.g. "betonarme" */
  branch: string;
  file: string;
  /** ders-notu, cozumlu-ornek, saha-notu, rapor, terimler, soru-cevap or vaka */
  kind: string;
  title: string;
  lang: Lang;
  text: string;
  /** a translation: the file name of the Turkish original */
  source?: string;
  words: string[];
}

/** The corpus's branches, in the order of the plan (Embeddings_Corpus.BRANCHES). */
export const BRANCHES: { id: string; tr: string; en: string }[] = [
  { id: "mekanik", tr: "Mekanik", en: "Mechanics" },
  { id: "yapi-statigi", tr: "Yapı statiği", en: "Structural analysis" },
  { id: "betonarme", tr: "Betonarme", en: "Reinforced concrete" },
  { id: "celik", tr: "Çelik yapılar", en: "Steel structures" },
  { id: "ahsap-yigma", tr: "Ahşap ve yığma yapılar", en: "Timber and masonry structures" },
  { id: "yapi-malzemesi", tr: "Yapı malzemesi", en: "Building materials" },
  { id: "hidrolik", tr: "Hidrolik", en: "Hydraulics" },
  { id: "ulastirma-trafik", tr: "Ulaştırma ve trafik", en: "Transport and traffic" },
  { id: "yapi-isletmesi", tr: "Yapı işletmesi", en: "Construction management" },
  { id: "zemin", tr: "Zemin mekaniği", en: "Soil mechanics" },
  { id: "deprem", tr: "Deprem mühendisliği", en: "Earthquake engineering" },
  { id: "su-kaynaklari", tr: "Su kaynakları", en: "Water resources" },
  { id: "yol", tr: "Yol ve demiryolu", en: "Highway and railway engineering" },
  { id: "is-guvenligi", tr: "İş sağlığı ve güvenliği", en: "Occupational health and safety" },
  { id: "olcme", tr: "Ölçme bilgisi", en: "Surveying" },
];

/** Turkish lower case: I → ı and İ → i first. toLowerCase() alone gives i for I, and i with a combining dot for İ. */
export const trLower = (s: string): string => s.replace(/I/g, "ı").replace(/İ/g, "i").toLowerCase();

/** Turkish upper case: i → İ and ı → I first. */
export const trUpper = (s: string): string => s.replace(/i/g, "İ").replace(/ı/g, "I").toUpperCase();

/** Runs of letters (Unicode category L), as str.isalpha() in Python. */
const LETTER_RUNS = /\p{L}+/gu;

/**
 * The words of a text: runs of letters, in lower case (Turkish rules for Turkish). Everything else separates
 * words, so TBDY'ye gives "tbdy" and "ye", C30/37 gives "c", and m² gives "m".
 */
export function words(text: string, lang: Lang = "tr"): string[] {
  const t = text.normalize("NFC");
  return (lang === "tr" ? trLower(t) : t.toLowerCase()).match(LETTER_RUNS) ?? [];
}

/** The branches of the documents: the corpus's in the order of the plan, then any others (sorted). */
export function branchesOf(docs: readonly Doc[]): string[] {
  const present = new Set(docs.map((d) => d.branch));
  const known = BRANCHES.map((b) => b.id).filter((b) => present.has(b));
  const rest = [...present].filter((b) => !BRANCHES.some((x) => x.id === b)).sort(byCodePoint);
  return [...known, ...rest];
}

export const branchName = (id: string, lang: Lang = "tr"): string => BRANCHES.find((b) => b.id === id)?.[lang] ?? id;

/** Python's string order (code points; the same as UTF-16 code units for the letters of the corpus). */
/**
 * Code-point order, as Python sorts strings. JavaScript's < compares UTF-16 code units, which puts a character past
 * U+FFFF (two code units, the first in D800–DBFF) before U+E000 … U+FFFF; in code-point order it comes after them.
 */
export function byCodePoint(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a.charCodeAt(i);
    const y = b.charCodeAt(i);
    if (x === y) continue;
    const sx = x >= 0xd800 && x <= 0xdfff;
    const sy = y >= 0xd800 && y <= 0xdfff;
    return sx === sy ? x - y : sx ? 1 : -1;
  }
  return a.length - b.length;
}

/** A paragraph of a document. */
export interface Paragraph {
  /** the document's number in the list */
  doc: number;
  text: string;
  words: string[];
}

const BLANK_LINE = /\n[ \t\r]*\n/;

/** The paragraphs (blocks between blank lines) with at least minWords words: what search returns and what the branch classifier reads. */
export function paragraphs(docs: readonly Doc[], minWords = 10): Paragraph[] {
  const out: Paragraph[] = [];
  docs.forEach((d, i) => {
    for (const block of d.text.split(BLANK_LINE)) {
      const w = words(block, d.lang);
      if (w.length >= minWords) out.push({ doc: i, text: block.trim(), words: w });
    }
  });
  return out;
}

/**
 * `test` documents of every branch, chosen at random, are kept apart (the classifier never reads a paragraph of
 * them); a small branch gives at most a third of its documents: split_documents() in Embeddings_Corpus.py.
 * Returns the numbers of the test documents.
 */
export function splitDocuments(docs: readonly Doc[], test = 3, seed = 0): Set<number> {
  const rand = new Rand(seed);
  const held = new Set<number>();
  for (const b of branchesOf(docs)) {
    const ids: number[] = [];
    docs.forEach((d, i) => {
      if (d.branch === b) ids.push(i);
    });
    const order = shuffled(ids.length, rand);
    for (let j = 0; j < Math.min(test, Math.floor(ids.length / 3)); j++) held.add(ids[order[j]]);
  }
  return held;
}

/** How often each word occurs. */
export function countWords(lists: Iterable<readonly string[]>): Map<string, number> {
  const c = new Map<string, number>();
  for (const ws of lists) for (const w of ws) c.set(w, (c.get(w) ?? 0) + 1);
  return c;
}

/** The Unicode code points of a text and their UTF-8 bytes (the demo of Theory 1). */
export function codePoints(text: string): { char: string; code: number; bytes: number[] }[] {
  const enc = new TextEncoder();
  return [...text].map((char) => ({ char, code: char.codePointAt(0) ?? 0, bytes: [...enc.encode(char)] }));
}
