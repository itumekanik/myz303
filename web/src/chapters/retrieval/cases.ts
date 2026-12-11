import type { Text } from "../../shared/chapters.ts";
import { search, TfIdf } from "../../engines/text/tfidf.ts";
import { words, type Lang } from "../../engines/text/text.ts";

export const PASSAGES = [
  {
    id: "P1",
    title: { tr: "Ölçüm fişi", en: "Measurement slip" },
    text: {
      tr: "K-17 numunesi ikinci okumada 18 mm yer değiştirdi. Birinci okumada 12 mm kaydedildi.",
      en: "The K-17 sample moved 18 mm at the second reading. The first reading recorded 12 mm.",
    },
  },
  {
    id: "P2",
    title: { tr: "Saha özeti", en: "Field summary" },
    text: {
      tr: "K-17 saha özeti. Numunenin ikinci okuması planlandı. Özette yer değiştirme değeri kaydedilmedi.",
      en: "K-17 field summary. The sample's second reading was scheduled. The summary did not record a displacement value.",
    },
  },
  {
    id: "P3",
    title: { tr: "Fotoğraf notu", en: "Photo note" },
    text: {
      tr: "N-42 numunesinin kutusunda mavi etiket görülüyor. Fotoğraf, ölçüm başlamadan önce çekildi.",
      en: "The N-42 sample's box shows a blue label. The photo was taken before the measurement started.",
    },
  },
];

export type Passage = (typeof PASSAGES)[number];

interface Example {
  title: Text;
  question: Text;
  claim: Text;
  /** This is a prepared answer key for the exercise, not an automatic fact checker. */
  evidence: string | null;
  contradiction?: string;
  queries: [Text, Text];
}

export const CASES: Example[] = [
  {
    title: { tr: "İkinci ölçüm", en: "Second measurement" },
    question: { tr: "K-17 ikinci okumada ne kadar yer değiştirdi?", en: "How far did K-17 move at the second reading?" },
    claim: { tr: "K-17 ikinci okumada 18 mm yer değiştirdi.", en: "K-17 moved 18 mm at the second reading." },
    evidence: "P1",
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
    queries: [
      { tr: "saha özeti", en: "field summary" },
      { tr: "birinci okumada 12 mm", en: "first reading recorded 12 mm" },
    ],
  },
];

export function retrieve(language: Lang, query: string, limit: number) {
  const documents = PASSAGES.map((p) => words(`${p.title[language]} ${p.text[language]}`, language));
  const tfidf = new TfIdf(documents);
  return search(tfidf.matrix(documents), tfidf.vector(words(query, language)), limit)
    .filter((hit) => hit.score > 0)
    .map(({ row, score }) => ({ passage: PASSAGES[row], score }));
}
