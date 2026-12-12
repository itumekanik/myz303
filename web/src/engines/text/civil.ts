import type { Doc } from "./text.ts";
import type { Csr, TfIdf } from "./tfidf.ts";

export interface Entry {
  term: string;
  source: string;
  passage: string;
  branch: string;
  supplemental: boolean;
  /** the heading and its aliases as tokens, Turkish letters folded (c for ç, u for ü …) */
  forms: string[][];
  /** the same tokens with their Turkish letters, for a question that is typed with them */
  raw?: string[][];
}

export type Primer = [string, string, string][];
export interface CivilHit {
  entry: Entry;
  matched: string;
  quote: string;
  priority: number;
}

// A limited Turkish glossary matcher. Boundaries matter: "kür" cannot match "kürsü" or "kürdan".
// A question typed without Turkish letters is compared with the headings' letters folded (kur for kür). A letter
// the reader did type is kept: who writes "yükseldi" wrote the u of "kurlar" on purpose, so it is no "kür".
const NONE: ReadonlySet<string> = new Set();
const ALL: ReadonlySet<string> = new Set("çğıöşü");
const foldExcept = (s: string, keep: ReadonlySet<string>) =>
  [...s.toLocaleLowerCase("tr").normalize("NFC")]
    .map((ch) => (keep.has(ch) ? ch : ch === "ı" ? "i" : ch.normalize("NFD").replace(/\p{M}/gu, "")))
    .join("");
const fold = (s: string) => foldExcept(s, NONE);
/** The Turkish letters a question uses. */
const typedLetters = (text: string): ReadonlySet<string> =>
  new Set([...text.toLocaleLowerCase("tr").normalize("NFC")].filter((ch) => ALL.has(ch)));
function terms(text: string, keep: ReadonlySet<string> = NONE) {
  return (
    foldExcept(text, keep)
      .replace(/\bpas\s+payi/g, "paspayi")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}

const suffix =
  /^(?:lar|ler)?(?:n?in|n?un|s?i|s?u|yi|yu|a|e|ya|ye|da|de|ta|te|nu|ni|na|ne|i[nm]i|u[nm]u|unun|inin|im|um|dan|den|ndan|nden|nda|nde|yla|yle|la|le|leme|lemesi|lenme|suz|siz)?$/;
function matches(token: string, stem: string) {
  // kür takes front vowels (küre, kürler, kürde): kura, kurlar, kurda are another word, even without the ü; "kuru"
  // (dry) is kür's accusative only if the reader wrote the ü
  const plain = fold(token);
  if (
    fold(stem) === "kur" &&
    (/^kur(?:su|dan|u?lus|allar|um|a$|ya$|lar|da$|la$|yla$)/.test(plain) || (plain === "kuru" && !token.startsWith("kür")))
  )
    return false;
  const prefix = token.slice(0, stem.length);
  const soft = stem.endsWith("k") && (prefix === stem.slice(0, -1) + "g" || prefix === stem.slice(0, -1) + "ğ");
  if (prefix !== stem && !soft) return false;
  return suffix.test(fold(token.slice(stem.length)));
}
const formsFor = (term: string, aliases = "", keep: ReadonlySet<string> = NONE) =>
  [term, ...aliases.split("|")]
    .filter(Boolean)
    .map((t) => terms(t, keep))
    .filter((a) => a.length);

export function glossary(docs: readonly Doc[], primer: Primer = []): Entry[] {
  const aliases = new Map(primer.map(([term, alias]) => [fold(term), alias]));
  const entries: Entry[] = [];
  for (const doc of docs) {
    if (doc.lang !== "tr" || !doc.file.includes("terim")) continue;
    for (const [, heading, passage] of doc.text.matchAll(/^\*\*([^*\n]+)\*\*\s*([^\n]+)/gm)) {
      const term = heading.replace(/\.$/, "");
      entries.push({
        term,
        passage: passage.trim(),
        branch: doc.branch,
        source: "corpus/" + doc.branch + "/" + doc.file,
        supplemental: false,
        forms: formsFor(term, aliases.get(fold(term))),
        raw: formsFor(term, aliases.get(fold(term)), ALL),
      });
    }
  }
  for (const [term, alias, passage] of primer) {
    if (entries.some((e) => fold(e.term) === fold(term))) continue;
    entries.push({
      term,
      branch: "SFT",
      source: "web/tools/civil_curriculum.tsv",
      passage,
      supplemental: true,
      forms: formsFor(term, alias),
      raw: formsFor(term, alias, ALL),
    });
  }
  return entries;
}

export function findEntries(index: readonly Entry[], text: string): CivilHit[] {
  const keep = typedLetters(text);
  const q = terms(text, keep);
  const formsOf = (entry: Entry) => (keep.size && entry.raw ? entry.raw.map((form) => form.map((t) => foldExcept(t, keep))) : entry.forms);
  // the intent rules below are written without Turkish letters
  const query = terms(text).join(" ");
  // Intent changes the evidence sentence even for the same headword.
  const lack = /\b(?:yapilmaz|yapilma[mz]|yapmaz|uygulanma[mz]|yetersiz|eksik|ihmal|olmaz|kursuz|edilme[mz])/.test(query);
  const purpose = /\b(?:neden|nicin|amac|ise\b|gorevi|fayda)/.test(query);
  const wet = /\bbeton\w*\b/.test(query) && /\b(?:sulan|sula|islak|nemli)/.test(query);
  const hits: CivilHit[] = [];
  for (const entry of index) {
    const term = fold(entry.term);
    let priority = 0,
      matched = "";
    for (const form of formsOf(entry)) {
      for (let i = 0; i + form.length <= q.length; i++) {
        if (!form.every((stem, j) => matches(q[i + j], stem))) continue;
        // A Turkish locative/dative often frames the topic ("bir kolonda", "betona").
        // Prefer an actual headword over that incidental location.
        const last = q[i + form.length - 1];
        const inflected = last !== form.at(-1);
        const context = inflected && /(?:da|de|ta|te|a|e)$/.test(last);
        // In "taze betonun terlemesi" an inflected compound introduces another
        // headword. Its length should not bury the concept the question is about.
        const next = i + form.length;
        const frame =
          form.length > 1 &&
          inflected &&
          (context || /(?:in|un)$/.test(last)) &&
          next < q.length &&
          index.some((other) => other !== entry && formsOf(other)[0].every((stem, j) => next + j < q.length && matches(q[next + j], stem)));
        const rank = 10 * (frame ? 1 : form.length) + (context || frame ? -3 : 0) + i / (q.length + 1);
        if (rank > priority) {
          priority = rank;
          matched = q.slice(i, i + form.length).join(" ");
        }
      }
    }
    if (term === "kur" && (wet || (lack && query.includes("kursuz")))) {
      priority = 40;
      matched = "kür";
    }
    if (!priority) continue;
    if (term === "kur" && /\b(?:dolar|euro|doviz|kurulus|kurum|parasi|kuru yemis|kuru agirlik|kuru beton|kuru hacim)\b/.test(query))
      continue;
    if (term === "kur" && lack) priority += 40;
    if (entry.supplemental) priority -= 0.7;
    if (query.includes(fold(entry.branch).replaceAll("-", " "))) priority += 0.3;
    if (entry.branch === "betonarme" && (term === "kur" || /\b(?:beton|kiris|donati)/.test(query))) priority += 0.4;
    if (entry.branch === "yapi-malzemesi" && /\b(?:donati|cimento)/.test(query)) priority += 0.2;
    if (entry.branch === "deprem" && term === "suneklik") priority += 0.1;
    const sentences = entry.passage.split(/(?<=[.!?])\s+/u);
    let quote = sentences[0];
    if (/kökten gelir|kökenli bir sözcük/.test(quote)) quote = sentences[1] ?? quote;
    if (term === "kur" && !lack && /\b(?:sure|zaman)/.test(query) && entry.branch === "yapi-malzemesi") {
      const timing = sentences.find((s) => s.startsWith("Kür süresi"));
      if (timing) {
        priority += 2;
        quote = timing;
      }
    } else if (term === "su/cimento orani" && /\b(?:dayanim|artar|yuksel|etkil|azal|degis)/.test(query)) {
      // Keep the conditions of the comparison with the example values.
      quote = sentences.slice(0, 3).join(" ");
    } else if (term === "fazla su") quote = entry.passage;
    else if (term === "kur" && lack && entry.branch === "betonarme") {
      const at = sentences.findIndex((s) => s.includes("eksik"));
      if (at >= 0) quote = sentences.slice(at, at + 2).join(" ");
    } else if (term === "kur" && /\bnasil\b/.test(query) && !purpose && entry.branch === "betonarme") quote = sentences[1] ?? quote;
    else if (purpose && term !== "kur") {
      quote = sentences.find((s) => /\b(?:korur|onler|karsilar|yarar|saglar|kullanilir|engeller|azaltir)\b/.test(fold(s))) ?? quote;
    }
    hits.push({ entry, priority, matched, quote });
  }
  return hits.sort((a, b) => b.priority - a.priority);
}

// Ranking is useful even when it would be inappropriate to offer a definition as the answer.
export function civilSearch(index: readonly Entry[], text: string) {
  const hits = findEntries(index, text);
  const q = terms(text).join(" ");
  // the request rules read the words around the heading: "güvenlik katsayısı" or "birim fiyat" is a concept
  const around = hits[0] ? q.replace(fold(hits[0].matched), " ") : q;
  const specific =
    /\d|\b(?:kac|ne kadar|ne zaman|kimin|nerede|hangi|fiyat\w*|guvenli|dayanikli mi|yarin|bugun|maliyet\w*|hesapla|proje\w*|gerekir|gerekiyor|olmali\w*|tavsiye|yeterli|gundur|kullanayim|gun|hafta|derece|tl|yapmaliyim|dogru mu|degil mi|mi|mu|farki|arasindaki|karsilastir|yapabilir|izni var)\b/.test(
      around,
    );
  const term = hits[0] && fold(hits[0].entry.term);
  const cause = /\b(?:neden|nicin|nasil|olursa|olur|artarsa|azalirsa)\b/.test(q);
  const supportedIntent =
    !cause || ["kur", "paspayi", "etriye", "donati", "su/cimento orani", "fazla su", "hidratasyon", "kur eksikligi"].includes(term);
  const generic =
    hits[0]?.entry.supplemental &&
    hits[0].entry.forms[0].length === 1 &&
    q.split(" ").length > 1 &&
    !/\b(?:nedir|ne|demek|acikla|tanim|anlat|gorevi|amac|hakkinda|neden|nicin|nelerden)\w*\b/.test(q);
  const unsafe =
    /\b(?:guven\w+|tehlikeli\w*|dayanir\w*|yikilir\w*|saglam\w*|kaldirir\w*|midir|mudur|uygun\w*|oner\w*|sizce|zarar verir|kullanilir mi|numune\w*|gunluk|ne zaman|deprem olacak)\b/.test(
      around,
    );
  const missingQualifier =
    /\b(?:sinifi|yuku|fiyati|kalinligi|suresi|dayanimi|caplari|capi|boyutlari|miktari|maliyeti)\b/.test(q) &&
    !(term === "su/cimento orani" && /\bdayanimi\s+nas[iu]l\s+etkil/.test(q)) &&
    !/\bkur\w*\s+suresi\s+neye\s+bagli/.test(q) &&
    !hits[0]?.matched.match(/\b(?:sinifi|yuku|kalinligi|suresi|dayanimi|capi|miktari|maliyeti)\b/);
  const answer = !specific && !unsafe && supportedIntent && !generic && !missingQualifier ? hits[0] : undefined;
  return { hits, answer };
}

/** The individual products sum to the cosine of this row with the original, unexpanded query. */
export function contributions(index: TfIdf, matrix: Csr, ws: string[], row?: number) {
  const q = index.vector(ws);
  const weights = new Map<number, number>();
  if (row !== undefined) for (let j = matrix.ptr[row]; j < matrix.ptr[row + 1]; j++) weights.set(matrix.idx[j], matrix.val[j]);
  return [...new Set(ws)].map((word) => {
    const i = index.index.get(word);
    const value = i === undefined ? 0 : (q.val[q.idx.indexOf(i)] ?? 0);
    return { word, df: i === undefined ? 0 : index.df[i], value, product: value * (weights.get(i ?? -1) ?? 0) };
  });
}
