import type { Text } from "../../shared/chapters.ts";
import { search, TfIdf } from "../../engines/text/tfidf.ts";
import { trLower, type Lang } from "../../engines/text/text.ts";

export interface Passage {
  id: string;
  title: Text;
  text: Text;
  sentences: readonly Text[];
}

function passage(id: string, title: Text, sentences: readonly Text[]): Passage {
  return {
    id,
    title,
    text: { tr: sentences.map(({ tr }) => tr).join(" "), en: sentences.map(({ en }) => en).join(" ") },
    sentences,
  };
}

export const PASSAGES = [
  passage("P1", { tr: "Ölçüm fişi", en: "Measurement slip" }, [
    { tr: "K-17 numunesi ikinci okumada 18 mm yer değiştirdi.", en: "The K-17 sample moved 18 mm at the second reading." },
    { tr: "Birinci okumada 12 mm kaydedildi.", en: "The first reading recorded 12 mm." },
  ]),
  passage("P2", { tr: "Saha özeti", en: "Field summary" }, [
    { tr: "K-17 saha özeti.", en: "K-17 field summary." },
    { tr: "Numunenin ikinci okuması planlandı.", en: "The sample's second reading was scheduled." },
    { tr: "Özette yer değiştirme değeri kaydedilmedi.", en: "The summary did not record a displacement value." },
  ]),
  passage("P3", { tr: "Fotoğraf notu", en: "Photo note" }, [
    { tr: "N-42 numunesinin kutusunda mavi etiket görülüyor.", en: "The N-42 sample's box shows a blue label." },
    { tr: "Fotoğraf, ölçüm başlamadan önce çekildi.", en: "The photo was taken before the measurement started." },
  ]),
];

export interface RagExample {
  title: Text;
  question: Text;
  claim: Text;
  /** This is a prepared answer key for the exercise, not an automatic fact checker. */
  evidence: string | null;
  contradiction?: string;
  /** A source and zero-based sentence index chosen for the question before retrieval or generation. */
  goldEvidence: { passageId: string; sentenceIndex: number } | null;
  queries: [Text, Text];
  passages?: readonly Passage[];
  /** Worked example used in training the sentence-ID model. */
  pointerWorked?: true;
  /** Worked examples illustrate a single run and retain the provenance of the question/source pair. */
  worked?: {
    provenance: "training" | "held-out";
    answer: Text;
  };
}

export const CASES: RagExample[] = [
  {
    title: { tr: "İkinci ölçüm", en: "Second measurement" },
    question: { tr: "K-17 ikinci okumada ne kadar yer değiştirdi?", en: "How far did K-17 move at the second reading?" },
    claim: { tr: "K-17 ikinci okumada 18 mm yer değiştirdi.", en: "K-17 moved 18 mm at the second reading." },
    evidence: "P1",
    goldEvidence: { passageId: "P1", sentenceIndex: 0 },
    queries: [
      { tr: "K-17 saha özeti", en: "K-17 field summary" },
      { tr: "ikinci okumada yer değiştirdi", en: "moved at the second reading" },
    ],
  },
  {
    title: { tr: "Etiket rengi", en: "Label colour" },
    question: { tr: "N-42 kutusunun etiketi ne renkti?", en: "What colour was the label on the N-42 box?" },
    claim: { tr: "N-42 kutusunda mavi etiket vardı.", en: "There was a blue label on the N-42 box." },
    evidence: "P3",
    goldEvidence: { passageId: "P3", sentenceIndex: 0 },
    queries: [
      { tr: "numune ölçüm", en: "sample measurement" },
      { tr: "kutu mavi etiket", en: "box blue label" },
    ],
  },
  {
    title: { tr: "Eksik belgelendirme", en: "Missing documentation" },
    question: { tr: "K-17'nin ikinci okuması hangi gün yapıldı?", en: "On which day was K-17's second reading taken?" },
    claim: { tr: "İkinci okuma salı günü yapıldı.", en: "The second reading took place on Tuesday." },
    evidence: null,
    goldEvidence: null,
    queries: [
      { tr: "K-17 saha özeti", en: "K-17 field summary" },
      { tr: "ikinci okumada ölçüm günü", en: "second reading measurement date" },
    ],
  },
  {
    title: { tr: "Çelişen cevap", en: "Contradicted answer" },
    question: { tr: "K-17 ilk okumada ne kadar yer değiştirdi?", en: "How far did K-17 move at the first reading?" },
    claim: { tr: "K-17 ilk okumada 18 mm yer değiştirdi.", en: "K-17 moved 18 mm at the first reading." },
    evidence: null,
    contradiction: "P1",
    goldEvidence: { passageId: "P1", sentenceIndex: 1 },
    queries: [
      { tr: "saha özeti", en: "field summary" },
      { tr: "birinci okumada 12 mm", en: "first reading recorded 12 mm" },
    ],
  },
  {
    title: { tr: "Atölye kaydı", en: "Workshop record" },
    question: { tr: "Atölyede kaç bant kuruldu?", en: "How many belts were installed in the workshop?" },
    claim: { tr: "Atölyede dört bant kuruldu.", en: "Four belts were installed in the workshop." },
    evidence: "P1",
    goldEvidence: { passageId: "P1", sentenceIndex: 0 },
    queries: [
      { tr: "atölye çizelgesi", en: "workshop schedule" },
      { tr: "bant kuruldu", en: "belts installed" },
    ],
    passages: [
      passage("P1", { tr: "Kurulum kaydı", en: "Installation record" }, [
        { tr: "Atölyede 4 bant kuruldu.", en: "Four belts were installed in the workshop." },
      ]),
      passage("P2", { tr: "Çizelge notu", en: "Schedule note" }, [
        { tr: "Atölye çizelgesi hazırlandı.", en: "The workshop schedule was prepared." },
      ]),
    ],
    worked: { provenance: "training", answer: { tr: "4 bant", en: "4 belts" } },
  },
  {
    // The P1 text and question match the frozen fair-stands case exactly.
    title: { tr: "Fuar kaydı", en: "Fair record" },
    question: { tr: "Fuar alanında kaç stant kuruldu?", en: "How many stands were set up at the fairground?" },
    claim: { tr: "Fuar alanında dokuz stant kuruldu.", en: "Nine stands were set up at the fairground." },
    evidence: "P1",
    goldEvidence: { passageId: "P1", sentenceIndex: 0 },
    queries: [
      { tr: "stant kuruldu", en: "stands set up" },
      { tr: "gezi planı", en: "tour plan" },
    ],
    passages: [
      passage("P1", { tr: "Kurulum tutanağı", en: "Setup record" }, [
        { tr: "Fuar alanında 9 stant kuruldu.", en: "Nine stands were set up at the fairground." },
        { tr: "Sabah kapılar açıldı.", en: "The gates opened in the morning." },
      ]),
      passage("P2", { tr: "Gezi planı", en: "Tour plan" }, [
        { tr: "Fuar gezisi için gezi planı hazırlandı.", en: "A tour plan was prepared for the fair." },
      ]),
    ],
    worked: { provenance: "held-out", answer: { tr: "9 stant", en: "9 stands" } },
  },
  {
    title: { tr: "Montaj kaydı", en: "Assembly record" },
    question: { tr: "Montajda kaç kayış takıldı?", en: "How many belts were fitted during assembly?" },
    claim: { tr: "Montajda altı kayış takıldı.", en: "Six belts were fitted during assembly." },
    evidence: "P1",
    goldEvidence: { passageId: "P1", sentenceIndex: 1 },
    queries: [
      { tr: "bakım çizelgesi", en: "maintenance schedule" },
      { tr: "montajda kayış takıldı", en: "belts fitted during assembly" },
    ],
    passages: [
      passage("P1", { tr: "Montaj tutanağı", en: "Assembly report" }, [
        { tr: "Kalite notu hazırlandı.", en: "The quality note was prepared." },
        { tr: "Montajda 6 kayış takıldı.", en: "Six belts were fitted during assembly." },
      ]),
      passage("P2", { tr: "Bakım çizelgesi", en: "Maintenance schedule" }, [
        { tr: "Bakım çizelgesi onay bekliyor.", en: "The maintenance schedule is awaiting approval." },
      ]),
    ],
    pointerWorked: true,
  },
];

export function goldPassage(example: RagExample): Passage | null {
  return (example.passages ?? PASSAGES).find((p) => p.id === example.goldEvidence?.passageId) ?? null;
}

/** Keep sample IDs and measurements intact without changing the word2vec vocabulary in chapter 6. */
export function retrievalTokens(text: string, language: Lang = "tr"): string[] {
  const normalized = text.normalize("NFC").replace(/[‐‑−]/gu, "-");
  const lower = language === "tr" ? trLower(normalized) : normalized.toLowerCase();
  return lower.match(/\p{L}+(?:-?\d+(?:[/-]\d+)*|[²³])?|[+-]?\d+(?:[.,]\d+)?/gu) ?? [];
}

/** The teaching view reads the very same normalized vectors as the search. */
export function scoreSearch(language: Lang, query: string, passages: readonly Passage[] = PASSAGES) {
  const tokens = retrievalTokens(query, language);
  const identifiers = tokens.filter((token) => /\d/u.test(token));
  // Keep the lexical baseline for word-only queries: a passage with more
  // measurements should not lose cosine similarity just because it has more digits.
  const documents = passages.map((p) => {
    const terms = retrievalTokens(`${p.title[language]} ${p.text[language]}`, language);
    return identifiers.length ? terms : terms.filter((term) => /\p{L}/u.test(term));
  });
  const tfidf = new TfIdf(documents);
  const matrix = tfidf.matrix(documents);
  const vector = tfidf.vector(tokens);
  const ranking = search(matrix, vector, passages.length)
    .filter((hit) => hit.score > 0)
    .map(({ row, score }) => {
      const passage = passages[row];
      // Two readings can have identical passage scores. Show which sentence actually mentions each value.
      const mentions = passage.sentences.flatMap((sentence, i) => {
        const terms = retrievalTokens(sentence[language], language);
        const matches = identifiers.filter((token) => terms.includes(token));
        return matches.length ? [{ id: `${passage.id}.${i + 1}`, matches }] : [];
      });
      return { passage, score, mentions };
    });
  // One frame per distinct term. Repeated words have already been counted in vector().
  const terms = [...new Set(tokens)].map((term) => {
    const column = tfidf.index.get(term);
    const weights = passages.map((_, row) => {
      for (let pos = matrix.ptr[row]; pos < matrix.ptr[row + 1]; pos++) {
        if (matrix.idx[pos] === column) return matrix.val[pos];
      }
      return 0;
    });
    const df = column === undefined ? 0 : tfidf.df[column];
    const idf = column === undefined ? null : tfidf.idf[column];
    const weight = column === undefined ? 0 : vector.val[vector.idx.indexOf(column)];
    return { term, df, idf, weight, weights };
  });
  const hasQuery = vector.val.some((v) => v !== 0);
  const comparable = passages.map((_, row) => hasQuery && matrix.val.subarray(matrix.ptr[row], matrix.ptr[row + 1]).some((v) => v !== 0));
  return { ranking, terms, passages, comparable };
}

export function retrieve(language: Lang, query: string, limit: number, passages: readonly Passage[] = PASSAGES) {
  return scoreSearch(language, query, passages).ranking.slice(0, Math.max(0, limit));
}
