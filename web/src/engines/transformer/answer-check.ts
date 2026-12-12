import { trLower } from "../text/text.ts";
import type { EvidenceSentence, PointerResolution } from "./evidence-pointer.ts";

export interface SourceAnswerCheck {
  verdict: "pass" | "block" | "review" | "abstain";
  reason: "match" | "reference" | "format" | "text" | "number" | "unit" | "model-abstention";
  draft: string;
  sentence: EvidenceSentence | null;
  answerAmount: string | null;
  sourceAmounts: string[];
}

// Consume the whole quantity, including a detached sign or grouped thousands.
const NUMBER = "(?:[+−-][\\p{Zs}\\t]*)?\\d+(?:[\\p{Zs}\\t]\\d{3})*(?:[.,]\\d+)?";
const UNIT_WORD = "[\\p{L}][\\p{L}\\p{M}\\p{N}]*";
const DRAFT_AMOUNT = new RegExp(`^(${NUMBER})(?:\\s*(${UNIT_WORD}))?\\.?$`, "u");
const SOURCE_NUMBER = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}._,:/+±−–—%₺€$-])${NUMBER}(?![\\p{M}\\p{N}]|[.,:]\\d|[_/+±−–—-])`, "gu");
const ADJACENT_WORD = new RegExp(`^(\\s*)(${UNIT_WORD})`, "u");
const RANGE_OPERATOR = "(?:[-–—/×]|\\bila\\b)";
const BEFORE_AMOUNT = new RegExp(`\\d(?:\\s*${UNIT_WORD})?\\s*${RANGE_OPERATOR}\\s*$`, "u");
const AFTER_AMOUNT = new RegExp(`^\\s*${RANGE_OPERATOR}\\s*${NUMBER}`, "u");
const REQUESTED_UNIT = new RegExp(
  `(?<![\\p{L}\\p{M}\\p{N}])(kaç|ne\\s+kadar|how\\s+many)\\s+(${UNIT_WORD})(?![\\p{L}\\p{M}\\p{N}/^])`,
  "giu",
);
// SI prefixes are case-sensitive. In particular, mPa and MPa are not interchangeable.
const SI_SYMBOLS = new Set(["Pa", "kPa", "MPa", "GPa", "mPa", "N", "kN", "MN", "W", "kW", "MW"]);
// Keep unitless counts in the teaching examples. An unfamiliar word after a number
// could be a unit, so defer it rather than treating the number as a bare count.
const COUNT_WORDS = new Set(
  "adet tane tanesi kutu bant kayış stant palet çuval makbuz düdük tava kürek mercek perde alet saplama kelepçe kanat ekran rozet klasör iğne tencere şişe süzgeç kolon kiriş numune kat kapak".split(
    " ",
  ),
);
const UNIT_ALIASES = new Map(
  Object.entries({
    mm: "mm",
    milimetre: "mm",
    cm: "cm",
    santimetre: "cm",
    m: "m",
    metre: "m",
    km: "km",
    kilometre: "km",
    g: "g",
    gram: "g",
    kg: "kg",
    kilogram: "kg",
    mg: "mg",
    miligram: "mg",
    ton: "ton",
    l: "l",
    litre: "l",
    ml: "ml",
    mililitre: "ml",
    "cm²": "cm²",
    "m²": "m²",
    "m³": "m³",
    s: "s",
    sn: "s",
    saniye: "s",
    dk: "dk",
    dakika: "dk",
    saat: "saat",
    gün: "gün",
    hafta: "hafta",
    yıl: "yıl",
  }),
);

function unitOf(word: string | undefined): string | null {
  if (word && SI_SYMBOLS.has(word)) return word;
  return word ? (UNIT_ALIASES.get(trLower(word.normalize("NFC"))) ?? null) : null;
}

interface Amount {
  number: string;
  unit: string | null;
  uncertain: boolean;
  literal: string;
}

function normalizeNumber(number: string): string {
  return number.replace("−", "-").replace(/\s/gu, "");
}

function sourceAmounts(text: string): Amount[] {
  const amounts: Amount[] = [];
  for (const match of text.matchAll(SOURCE_NUMBER)) {
    const [number] = match;
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + number.length);
    const word = ADJACENT_WORD.exec(after);
    const unit = unitOf(word?.[2]);
    const uncertain = !!word && !unit && !COUNT_WORDS.has(trLower(word[2]));
    const unitLiteral = (unit || uncertain) && word ? word[0] : "";
    const suffix = after.slice(unitLiteral.length);
    // Leave numeric ranges or fractions intact, including when both endpoints have units.
    if (BEFORE_AMOUNT.test(before + (number.startsWith("-") ? "-" : "")) || AFTER_AMOUNT.test(suffix)) continue;
    if (/\d[\p{Zs}\t]+$/u.test(before) || /^[\p{Zs}\t]+\d/u.test(after)) continue;
    if ((!unit && word && !word[1]) || /^\s*[/^%°₺€$]/u.test(suffix)) continue;
    amounts.push({ number: normalizeNumber(number), unit, uncertain, literal: number + unitLiteral });
  }
  return amounts;
}

/** Check one literal numeric draft against its cited sentence. Relevance to the question still requires review. */
export function checkSourceAnswer(question: string, resolution: PointerResolution): SourceAnswerCheck {
  const result = { draft: resolution.answer, sentence: resolution.sentence, answerAmount: null, sourceAmounts: [] };
  if (resolution.kind === "abstention") return { ...result, verdict: "abstain", reason: "model-abstention" };
  if (resolution.kind !== "resolved") {
    return { ...result, verdict: "block", reason: resolution.kind === "invalid" && resolution.id ? "reference" : "format" };
  }

  const amounts = sourceAmounts(resolution.sentence.text);
  const source = { ...result, sourceAmounts: amounts.map(({ literal }) => literal) };
  const draft = DRAFT_AMOUNT.exec(resolution.answer.trim());
  if (!draft) return { ...source, verdict: "review", reason: "text" };
  const [, number, word] = draft;
  const unit = unitOf(word);
  if (word && !unit) return { ...source, verdict: "review", reason: "text" };
  const compared = { ...source, answerAmount: resolution.answer.trim().replace(/\.$/u, "") };

  const sameNumber = amounts.filter((amount) => amount.number === normalizeNumber(number));
  if (!sameNumber.length) return { ...compared, verdict: "block", reason: "number" };
  const requested = new Set<string>();
  for (const [, asked, requestedWord] of question.normalize("NFC").matchAll(REQUESTED_UNIT)) {
    const requestedUnit = unitOf(requestedWord);
    if (requestedUnit) requested.add(requestedUnit);
    // "ne kadar" is followed by a verb or a noun that is no unit ("ne kadar yer değiştirdi?"): it asks for an amount.
    // After "kaç", an unknown word may be a unit the rule does not know, so a person reads the draft.
    else if (!/^ne\s+kadar$/iu.test(asked) && !COUNT_WORDS.has(trLower(requestedWord)))
      return { ...compared, verdict: "review", reason: "text" };
  }
  if (requested.size > 1 || sameNumber.some((amount) => amount.uncertain)) return { ...compared, verdict: "review", reason: "text" };
  if ((requested.size && (!unit || !requested.has(unit))) || !sameNumber.some((amount) => amount.unit === unit)) {
    return { ...compared, verdict: "block", reason: "unit" };
  }
  return { ...compared, verdict: "pass", reason: "match" };
}
