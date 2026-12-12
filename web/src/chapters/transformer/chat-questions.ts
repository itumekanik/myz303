import type { ChoiceQuestion } from "../../shared/practice.ts";

export const chatQuestions: ChoiceQuestion[] = [
  {
    id: "g-sft-scope",
    kind: "choice",
    q: {
      tr: "Sohbet ince ayarında üç hedef var. A sorudaki bir sözcük, B cevabın ilk token’ı, C dolgu. Doğrudan hangi hedeften kayıp alınır?",
      en: "Three targets in chat tuning are A, a question word, B, the first answer token, and C, padding. Which directly contributes to the loss?",
    },
    options: [
      {
        text: { tr: "Yalnız A, sorunun kendisi", en: "Only A, the question itself" },
        why: {
          tr: "Soru bağlam sağlar. Bu örnekte soru token’larını tahmin etmenin kaybı maskelidir.",
          en: "The question supplies context. The loss for predicting question tokens is masked.",
        },
      },
      {
        text: { tr: "Hem A hem B, tüm metin", en: "A and B, the entire text" },
        why: { tr: "Bu tüm metin üzerinde ön eğitim hedefidir.", en: "This is a full-text pretraining objective." },
      },
      { text: { tr: "Yalnız B, ilk yanıt", en: "Only B, the first reply token" } },
      {
        text: { tr: "Hem B hem C, son iki konum", en: "B and C, the last two positions" },
        why: {
          tr: "Dolgu yalnızca dizileri aynı uzunluğa getirir. Cevap sonu işaretiyle karıştırmayın.",
          en: "Padding equalizes lengths. Do not confuse it with the response end marker.",
        },
      },
    ],
    answer: 2,
    explain: {
      tr: "Soru okunur. Kayba cevap token’ları ile bitiş işareti girer. Dolgu ve soru hedefleri ortalamanın dışında kalır.",
      en: "The question remains visible. Reply tokens and the stop marker contribute. Question targets and padding stay outside the mean.",
    },
  },
  {
    id: "g-sft-control",
    kind: "choice",
    q: {
      tr: "İnce ayarın etkisini tek başına ölçmek istiyorsunuz. Aynı token sözlüğü, üretim kuralı ve bütçeyle hangi karşılaştırmayı kurarsınız?",
      en: "To isolate fine-tuning, keep vocabulary, decoding and budget fixed. Which comparison should you run?",
    },
    options: [
      {
        text: { tr: "Aynı ağırlıklar, farklı soru biçimleri", en: "Same weights, two question formats" },
        why: { tr: "Bu deney istem biçiminin etkisini ölçer.", en: "This isolates the prompt format." },
      },
      { text: { tr: "Aynı token’lar, iki ağırlık kümesi", en: "Same tokens, two sets of weights" } },
      {
        text: { tr: "Aynı soru, yalnızca sohbette rol işaretleri", en: "Same question, markers only in chat" },
        why: { tr: "İşaretler girdiyi de değiştirir.", en: "Markers change the input as well." },
      },
      {
        text: { tr: "İki ağırlık kümesi, iki ayrı konu", en: "Two sets of weights, separate topics" },
        why: { tr: "Konuların zorlukları farklı olabilir.", en: "The topics can differ in difficulty." },
      },
    ],
    answer: 1,
    explain: {
      tr: "İki modele aynı Soru ve Cevap işaretlerini verin. Girdi token’ları sabitken tek fark ince ayarın değiştirdiği ağırlıklardır.",
      en: "Give both models the same role markers. With input tokens fixed, the difference is in the tuned weights.",
    },
  },
];
