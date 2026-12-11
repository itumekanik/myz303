import type { Text } from "../../shared/chapters.ts";
import { search, TfIdf } from "../../engines/text/tfidf.ts";
import { words, type Lang } from "../../engines/text/text.ts";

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
];

export function goldPassage(example: RagExample): Passage | null {
  return PASSAGES.find((p) => p.id === example.goldEvidence?.passageId) ?? null;
}

export function retrieve(language: Lang, query: string, limit: number) {
  const documents = PASSAGES.map((p) => words(`${p.title[language]} ${p.text[language]}`, language));
  const tfidf = new TfIdf(documents);
  return search(tfidf.matrix(documents), tfidf.vector(words(query, language)), limit)
    .filter((hit) => hit.score > 0)
    .map(({ row, score }) => ({ passage: PASSAGES[row], score }));
}
