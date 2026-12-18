/**
 * Chapter 6, Practice tab: questions in the order of the Theory sections, then experiments on the page's Turkish
 * BPE and the three trained models. tests/unit/practice.test.ts runs every `compute` and `run` (the experiments on
 * the same data the page loads) and fails if a stated answer is not what the engine or the models give.
 */
import { BPE, END, trainBPE, type Merge } from "../../engines/text/bpe.ts";
import type { AnalogyRow } from "../../engines/text/corpus.ts";
import { analogy, neighbourOverlapSteps, neighbours, pick } from "../../engines/text/space.ts";
import { runSliced } from "../../engines/run.ts";
import { trLower } from "../../engines/text/text.ts";
import type { PracticeSection } from "../../shared/practice.ts";

/** What the experiments need, loaded when the first one runs: the Turkish BPE and the three trained models. */
export interface EmbLab {
  /** the Turkish BPE's 2,000 merges, learned from the 210 documents */
  merges: readonly Merge[];
  words: readonly string[];
  counts: ArrayLike<number>;
  dim: number;
  /** every model's vectors scaled to length 1, words × dim */
  units: Record<ModelName, Float64Array>;
  analogies: readonly AnalogyRow[];
  /** the branch of every word (its index in `names`), or −1 when no branch holds 75% of it */
  label: Int32Array;
  names: readonly string[];
}

type ModelName = "sgns-0" | "sgns-1" | "ppmi";
const MODELS: ModelName[] = ["sgns-0", "sgns-1", "ppmi"];

const R = String.raw;
/** A number with d decimals, with the Turkish decimal comma for tr. */
const f = (v: number, d: number, tr: boolean) => (tr ? v.toFixed(d).replace(".", ",") : v.toFixed(d));

/** The toy corpus of the Theory tab's BPE demo. */
const TOY = new Map([
  ["kolon", 6],
  ["kolonlar", 4],
  ["kolonların", 3],
  ["kiriş", 5],
  ["kirişler", 4],
  ["kirişlerin", 2],
]);
const TOY_FIRST = ["ko", "ol", "ri", "ki"];

/** The merge table of the hand-split question, in the order it was learned. */
const HAND: Merge[] = [
  ["o", "l", 0],
  ["k", "o", 0],
  ["o", "n", 0],
  ["l", "a", 0],
  ["a", `r${END}`, 0],
];
/** The options of that question; the end-of-word mark is left out of them (a screen reader would read it out). */
const HAND_SPLITS = ["ko · l · on · la · r", "k · ol · on · l · ar", "k · ol · on · la · r", "kol · on · lar"];

export function buildPractice(lab: () => Promise<EmbLab>): PracticeSection[] {
  return [
    {
      id: "ex-text",
      title: { tr: "Metin bir sayı dizisidir", en: "Text is a sequence of numbers" },
      intro: {
        tr: "Bilgisayar için metin kod noktalarının, kod noktaları da baytların dizisidir. Türkçe harfler bu yolda üç yerde dikkat ister: bayt sayısı, normalizasyon ve büyük–küçük harf.",
        en: "To a computer, text is a sequence of code points, and code points are sequences of bytes. On the way, Turkish letters need care in three places: the number of bytes, normalization, and upper and lower case.",
      },
      read: { tab: "theory", section: "e-text" },
      questions: [
        {
          id: "t-lower",
          kind: "choice",
          q: {
            tr: `"IŞIK" kelimesini Türkçe kurallarla küçük harfe çevirirseniz ne çıkar?`,
            en: `What do you get if you turn "IŞIK" into lower case by the Turkish rules?`,
          },
          options: [
            {
              text: { tr: "işik", en: "işik" },
              why: {
                tr: "Bu, dilden habersiz dönüşüm (Python'un lower()'ı): I'yı i yapar. Türkçede I'nın küçüğü ı'dır.",
                en: "That is the language-blind conversion (Python's lower()): it turns I into i. In Turkish the lower case of I is ı.",
              },
            },
            {
              text: { tr: "ışik", en: "ışik" },
              why: { tr: "İki I da aynı harftir; ikisi de ı olur.", en: "Both I's are the same letter; both become ı." },
            },
            { text: { tr: "ışık", en: "ışık" } },
            {
              text: { tr: "işık", en: "işık" },
              why: {
                tr: "İlk I da ı olmalı: kural harfe bakar, harfin yerine değil.",
                en: "The first I must become ı too: the rule looks at the letter, not at its place.",
              },
            },
          ],
          answer: 2,
          compute: () => ["işik", "ışik", "ışık", "işık"].indexOf(trLower("IŞIK")),
          explain: {
            tr: `Türkçe küçük harf önce I'yı ı'ya, İ'yi i'ye çevirir, sonra geri kalanı küçültür: "ışık". Dilden habersiz bir dönüşüm "işik" verir ve "ışık" diye aranınca bulunmaz.`,
            en: `Turkish lower case first turns I into ı and İ into i, then lowers the rest: "ışık". A language-blind conversion gives "işik", which a search for "ışık" does not find.`,
          },
        },
        {
          id: "t-bytes",
          kind: "number",
          q: {
            tr: `"şeridin" kelimesi UTF-8'de kaç bayt tutar?`,
            en: `How many bytes does the word "şeridin" take in UTF-8?`,
          },
          label: { tr: "bayt sayısı =", en: "number of bytes =" },
          answer: 8,
          compute: () => new TextEncoder().encode("şeridin").length,
          hint: {
            tr: "ASCII harfleri (a–z) UTF-8'de 1 bayt; ş, ğ, ı, ü, ö, ç 2 bayt.",
            en: "ASCII letters (a–z) take 1 byte in UTF-8; ş, ğ, ı, ü, ö, ç take 2.",
          },
          mistakes: [
            {
              value: 7,
              why: {
                tr: "Bu, kod noktası (harf) sayısı. ş UTF-8'de 2 bayttır.",
                en: "That is the number of code points (letters). ş takes 2 bytes in UTF-8.",
              },
            },
            {
              value: 14,
              why: {
                tr: "Her harfe 2 bayt saymışsınız (UTF-16 gibi). UTF-8'de ASCII harfleri 1 bayttır.",
                en: "You counted 2 bytes for every letter (as UTF-16 does). In UTF-8, ASCII letters take 1 byte.",
              },
            },
          ],
          explain: {
            tr: "7 kod noktası: ş (U+015F) 2 bayt, e, r, i, d, i, n birer bayt; toplam 8. Türkçe metin bu yüzden karakter sayısından biraz fazla bayt tutar: derlemin 1.901.555 karakteri 2.101.617 bayt.",
            en: "7 code points: ş (U+015F) takes 2 bytes, e, r, i, d, i, n one each; 8 in all. That is why Turkish text takes a few more bytes than it has characters: the corpus's 1,901,555 characters take 2,101,617 bytes.",
          },
        },
        {
          id: "t-nfc",
          kind: "choice",
          q: {
            tr: `Bir metinde "şerit", s, birleşen bir çengel (U+0327) ve "erit" olarak yazılmış; ekranda aynı görünür. Metni harf dizilerine bölen words() NFC yapmasaydı bu yazılıştan hangi kelimeler çıkardı?`,
            en: `In a text, "şerit" is written as s, a combining cedilla (U+0327) and "erit"; it looks the same on screen. Which words would come out of it if words(), which splits text into runs of letters, did not apply NFC?`,
          },
          options: [
            {
              text: { tr: "şerit", en: "şerit" },
              why: {
                tr: "NFC olmadan çengel ayrı bir kod noktasıdır ve harf sayılmaz (Unicode'da bir işarettir): harf dizisini böler.",
                en: "Without NFC the cedilla is a code point of its own and does not count as a letter (Unicode calls it a mark): it breaks the run of letters.",
              },
            },
            { text: { tr: "s ve erit", en: "s and erit" } },
            {
              text: { tr: "serit", en: "serit" },
              why: {
                tr: "Çengel atılmaz, ayırıcı olur: önündeki ve arkasındaki harfler ayrı kelimelere düşer.",
                en: "The cedilla is not dropped, it separates: the letters before and after it fall into different words.",
              },
            },
            {
              text: { tr: "ş ve erit", en: "ş and erit" },
              why: {
                tr: "s ile çengeli tek kod noktasına (ş) ancak NFC birleştirir; o olmadan ayrı kalırlar.",
                en: "Only NFC joins s and the cedilla into the one code point ş; without it they stay apart.",
              },
            },
          ],
          answer: 1,
          compute: () => ["şerit", "s erit", "serit", "ş erit"].indexOf((trLower("şerit").match(/\p{L}+/gu) ?? []).join(" ")),
          explain: {
            tr: `Birleşen çengel bir harf değil, bir işarettir: harf dizisi onda kesilir ve kelime "s" ile "erit" diye ikiye bölünür. NFC s ile çengeli tek kod noktasına (ş, U+015F) birleştirir; words() bu yüzden önce NFC yapar.`,
            en: `A combining cedilla is not a letter but a mark: the run of letters breaks there, and the word is cut into "s" and "erit". NFC joins s and the cedilla into one code point (ş, U+015F); that is why words() applies NFC first.`,
          },
        },
      ],
    },
    {
      id: "ex-words",
      title: { tr: "Kelimeler ve sözlük", en: "Words and the vocabulary" },
      intro: {
        tr: "Kelimeye bölmek büyüyen bir sözlük verir: kelimelerin sıklığı Zipf'e, sözlüğün büyümesi Heaps'e uyar ve yeni kelimeler hiç bitmez.",
        en: "Splitting into words gives a growing vocabulary: word frequencies follow Zipf, the vocabulary's growth follows Heaps, and new words never stop coming.",
      },
      read: { tab: "theory", section: "e-words" },
      questions: [
        {
          id: "w-zipf",
          kind: "number",
          q: {
            tr: R`Derlemin en sık kelimesi "ve", 6.916 kez geçiyor. Zipf üssü \(s = 0{,}77\) ise 10. sıradaki kelime yaklaşık kaç kez geçer?`,
            en: R`The corpus's most frequent word is "ve" (and), with 6,916 occurrences. With a Zipf exponent of \(s = 0.77\), about how often does the 10th word occur?`,
          },
          label: { tr: "10. kelimenin sayısı ≈", en: "count of the 10th word ≈" },
          answer: 1174.5,
          tolerance: 10,
          compute: () => 6916 / 10 ** 0.77,
          hint: {
            tr: R`\(f(r) \approx f(1) / r^s\); \(10^{0{,}77} \approx 5{,}9\).`,
            en: R`\(f(r) \approx f(1) / r^s\); \(10^{0.77} \approx 5.9\).`,
          },
          mistakes: [
            {
              value: 691.6,
              why: {
                tr: "s = 1 alınmış (6.916 / 10). Bu derlemde s = 0,77: sıklık daha yavaş düşer.",
                en: "s = 1 was used (6,916 / 10). In this corpus s = 0.77: frequency falls more slowly.",
              },
            },
          ],
          explain: {
            tr: R`\(6.916 / 10^{0{,}77} \approx 6.916 / 5{,}89 \approx 1.175\). Derlemde 10. sırada "de" var, 1.139 kez: Zipf kabaca tutuyor. s = 1 olsaydı 692 olurdu.`,
            en: R`\(6{,}916 / 10^{0.77} \approx 6{,}916 / 5.89 \approx 1{,}175\). In the corpus the 10th word is "de", with 1,139 occurrences: Zipf roughly holds. With s = 1 it would be 692.`,
          },
        },
        {
          id: "w-heaps",
          kind: "number",
          q: {
            tr: R`Bu derlemde sözlük Heaps yasasıyla büyüyor: \(V \approx K N^{0{,}74}\). Derlem 4 katına çıkarsa sözlük (farklı kelime sayısı) kaç katına çıkar?`,
            en: R`In this corpus the vocabulary grows by Heaps' law: \(V \approx K N^{0.74}\). If the corpus grew 4 times, by what factor would the vocabulary (the number of different words) grow?`,
          },
          label: { tr: "kat =", en: "factor =" },
          answer: 2.789,
          tolerance: 0.01,
          decimals: 2,
          compute: () => 4 ** 0.74,
          hint: { tr: R`K sadeleşir: \(V(4N) / V(N) = 4^{0{,}74}\).`, en: R`K cancels: \(V(4N) / V(N) = 4^{0.74}\).` },
          mistakes: [
            {
              value: 4,
              why: {
                tr: "Sözlük kelime sayısıyla doğru orantılı büyümez: β < 1, yeni kelimeler gittikçe seyrekleşir.",
                en: "The vocabulary does not grow in proportion to the words: β < 1, and new words get rarer and rarer.",
              },
            },
            {
              value: 2.96,
              why: { tr: "4 · 0,74 hesaplanmış; üs alınmalı: 4^0,74.", en: "4 · 0.74 was computed; it is a power: 4^0.74." },
            },
          ],
          explain: {
            tr: "4^0,74 ≈ 2,79: dört kat metin, üç kattan az farklı kelime. Ama yeni kelimeler hiç bitmez: derlemin on beşinci dalı bile sözlüğe 1.154 yeni kelime getiriyor.",
            en: "4^0.74 ≈ 2.79: four times the text, fewer than three times the different words. But new words never stop: even the corpus's fifteenth branch brings 1,154 new words to the vocabulary.",
          },
        },
        {
          id: "w-oov",
          kind: "choice",
          q: {
            tr: "Ayırdığımız 45 belgedeki kelimelerin %6,9’u eğitim belgelerinde hiç geçmiyor. Modelimiz her kelimeyi sabit sözlükten tek bir kimliğe çeviriyor. Sözlükte eğitim kelimelerine ek olarak tek bir bilinmeyen kelime simgesi var. Model yeni kelimeleri nasıl temsil eder?",
            en: "Of the words in the 45 held-out documents, 6.9% never occur in training. Our model assigns each word one ID from a fixed vocabulary containing training words and a single symbol for unknown words. How does it represent unseen words?",
          },
          options: [
            {
              text: {
                tr: "Harflerine bakıp en benzer kelimenin vektörünü kullanır",
                en: "It looks at their letters and uses the vector of the most similar word",
              },
              why: {
                tr: "Sözlükte tam kelimeler var. Bu örnekte harf benzerliği hesaplayan bir adım yok.",
                en: "The vocabulary contains whole words. This example has no step for comparing spellings.",
              },
            },
            {
              text: { tr: "Kökünü bulup kökün vektörünü kullanır", en: "It finds the root and uses the root's vector" },
              why: {
                tr: "Kök bulmak bir biçimbilim çözümleyicisi ister; kelime sözlüğünde böyle bir bilgi yoktur.",
                en: "Finding a root takes a morphological analyser; a vocabulary of words holds no such knowledge.",
              },
            },
            {
              text: { tr: "Her biri için sözlüğe yeni bir vektör ekleyip öğrenir", en: "It adds and learns a new vector for each word" },
              why: {
                tr: "Sözlük ve vektör tablosu eğitimden önce sabitlenir: görülmemiş bir kelimenin satırı yoktur.",
                en: "The vocabulary and the table of vectors are fixed before training: a word never seen has no row.",
              },
            },
            {
              text: { tr: "Tümünü aynı bilinmeyen kelime simgesine (UNK) eşler", en: "It maps them all to the same unknown token (UNK)" },
            },
          ],
          answer: 3,
          explain: {
            tr: `Bu model “paslanırsa” ve “kolonlarımızdakiler” için aynı UNK kimliğini kullanır. Harf tabanlı BPE bu kelimeleri tanıdık parçalara ayırabilir. Bunun için kelime sonu işaretli biçimler dahil gerekli harf sembollerinin sözlükte bulunması gerekir.`,
            en: `This model gives “paslanırsa” and “kolonlarımızdakiler” the same UNK ID. Letter-based BPE can encode these words as familiar pieces if its vocabulary includes the required letter symbols, including word-final forms.`,
          },
        },
      ],
    },
    {
      id: "ex-bpe",
      title: { tr: "Harften alt-kelimeye: BPE", en: "From letters to subwords: BPE" },
      intro: {
        tr: "BPE en sık yan yana gelen iki parçayı birleştirir ve bunu tekrarlar. Yeni bir kelimeyi de öğrendiği birleştirmeleri öğrendiği sırayla uygulayarak böler.",
        en: "BPE merges the two pieces seen side by side most often, again and again. It splits a new word by applying its merges in the order it learned them.",
      },
      read: { tab: "theory", section: "e-bpe" },
      questions: [
        {
          id: "b-first",
          kind: "choice",
          q: {
            tr: "Oyuncak derlem: kolon ×6, kolonlar ×4, kolonların ×3, kiriş ×5, kirişler ×4, kirişlerin ×2; her kelime harflerine bölünmüş (eşitlikte alfabede önce gelen çift seçilir). BPE'nin ilk birleştirmesi hangisidir?",
            en: "A toy corpus: kolon ×6, kolonlar ×4, kolonların ×3, kiriş ×5, kirişler ×4, kirişlerin ×2; every word split into its letters (ties break alphabetically). Which is BPE's first merge?",
          },
          options: [
            { text: { tr: "k + o → ko", en: "k + o → ko" } },
            {
              text: { tr: "o + l → ol", en: "o + l → ol" },
              why: {
                tr: "o l de 13 kez geçer (kolon'un biçimlerinde: 6 + 4 + 3). Sayılar eşitse alfabede önce gelen çift seçilir: k, o'dan önce gelir.",
                en: "o l occurs 13 times too (in the forms of kolon: 6 + 4 + 3). When counts are equal, the pair that sorts first wins: k comes before o.",
              },
            },
            {
              text: { tr: "r + i → ri", en: "r + i → ri" },
              why: {
                tr: "r i de 13 kez geçer (kirişlerin'de iki kez: 5 + 4 + 2·2). Eşitlikte k, r'den önce gelir.",
                en: "r i occurs 13 times too (twice in kirişlerin: 5 + 4 + 2·2). In a tie, k comes before r.",
              },
            },
            {
              text: { tr: "k + i → ki", en: "k + i → ki" },
              why: {
                tr: "k i 11 kez geçer (5 + 4 + 2); en sık çiftler 13 kez geçenlerdir.",
                en: "k i occurs 11 times (5 + 4 + 2); the most frequent pairs occur 13 times.",
              },
            },
          ],
          answer: 0,
          compute: () => {
            const [a, b] = trainBPE(TOY, 1)[0];
            return TOY_FIRST.indexOf(a + b);
          },
          explain: {
            tr: "Dört çift 13 kez geçiyor: k o, o l, l o (kolon'un bütün biçimlerinde) ve r i. Eşitlikte alfabede önce gelen çift seçilir: k o. Sonraki birleştirmeler ko l ve kol o: kök önce birleşir, ekler sonra. Python ve sayfa aynı kuralla aynı birleştirmeleri öğrenir.",
            en: "Four pairs occur 13 times: k o, o l, l o (in every form of kolon) and r i. In a tie, the pair that sorts first wins: k o. The next merges are ko l and kol o: the root comes together first, the suffixes later. Python and the page learn the same merges by the same rule.",
          },
        },
        {
          id: "b-apply",
          kind: "choice",
          q: {
            tr: `Öğrenilen birleştirmeler, sırasıyla: 1) o l, 2) k o, 3) o n, 4) l a, 5) a r_ (_ kelime sonu). "kolonlar" hangi parçalara bölünür? (Seçeneklerde kelime sonu işareti yazılmadı.)`,
            en: `The merges learned, in order: 1) o l, 2) k o, 3) o n, 4) l a, 5) a r_ (_ marks the end of a word). Into which pieces is "kolonlar" split? (The options leave out the end-of-word mark.)`,
          },
          options: [
            {
              text: { tr: HAND_SPLITS[0], en: HAND_SPLITS[0] },
              why: {
                tr: "k o 2. sırada, o l 1. sırada: o l önce uygulanır. Birleştirmeler kelimede soldan sağa değil, öğrenildikleri sırayla uygulanır.",
                en: "k o is 2nd, o l is 1st: o l goes first. Merges are applied in the order they were learned, not from left to right in the word.",
              },
            },
            {
              text: { tr: HAND_SPLITS[1], en: HAND_SPLITS[1] },
              why: {
                tr: "l a (4.) a r_'den (5.) önce gelir ve a'yı alır; sonra a r_ çifti kalmaz.",
                en: "l a (4th) comes before a r_ (5th) and takes the a; then there is no a r_ pair left.",
              },
            },
            { text: { tr: HAND_SPLITS[2], en: HAND_SPLITS[2] } },
            {
              text: { tr: HAND_SPLITS[3], en: HAND_SPLITS[3] },
              why: {
                tr: "kol için k ol, lar_ için la r_ birleştirmesi gerekirdi; ikisi de tabloda yok.",
                en: "kol would need the merge k ol, and lar_ the merge la r_; neither is in the table.",
              },
            },
          ],
          answer: 2,
          compute: () =>
            HAND_SPLITS.indexOf(
              new BPE(HAND)
                .split("kolonlar")
                .map((p) => p.replace(END, ""))
                .join(" · "),
            ),
          explain: {
            tr: "Önce o l (1.): k ol o n l a r_. Kalan çiftlerden en erken öğrenilen o n (3.): k ol on l a r_. Sonra l a (4.): k ol on la r_. la r_ tabloda yok: 5 parça. Önce öğrenilen önce uygulanır; böylece bölme, öğrenmedeki sırayı tekrarlar.",
            en: "First o l (1st): k ol o n l a r_. Of the pairs left, the earliest learned is o n (3rd): k ol on l a r_. Then l a (4th): k ol on la r_. la r_ is not in the table: 5 pieces. What was learned first is applied first; so splitting repeats the order of learning.",
          },
        },
        {
          id: "b-count",
          kind: "number",
          q: {
            tr: `Türkçe BPE "kolonlarımızdakiler"i 19 harften 6 parçaya böler: kolon · ları · mı · z · daki · ler_. Bölerken kaç birleştirme uygulandı?`,
            en: `The Turkish BPE splits "kolonlarımızdakiler" from 19 letters into 6 pieces: kolon · ları · mı · z · daki · ler_. How many merges were applied?`,
          },
          label: { tr: "birleştirme sayısı =", en: "number of merges =" },
          answer: 13,
          compute: () => [..."kolonlarımızdakiler"].length - 6,
          hint: {
            tr: "Her birleştirme iki parçayı bire indirir: parça sayısı birer birer azalır.",
            en: "Every merge turns two pieces into one: the number of pieces goes down one at a time.",
          },
          mistakes: [
            {
              value: 6,
              why: {
                tr: "6, parça sayısı; soru uygulanan birleştirmeleri soruyor.",
                en: "6 is the number of pieces; the question asks for the merges applied.",
              },
            },
            {
              value: 19,
              why: {
                tr: "19, harf sayısı. Her birleştirme parça sayısını bir azaltır: 19'dan 6'ya 13 adım.",
                en: "19 is the number of letters. Every merge takes one piece away: 13 steps from 19 to 6.",
              },
            },
            {
              value: 5,
              why: {
                tr: "5, parçaların arasındaki sınır sayısı. Birleştirmeler parçaların içinde kalanlardır.",
                en: "5 is the number of boundaries between the pieces. The merges are the ones inside the pieces.",
              },
            },
          ],
          explain: {
            tr: '19 − 6 = 13. Matematik sekmesi aynı kelimenin 13 birleştirmesini sırasıyla gösterir. "z" tek başına kalmış: BPE eklere göre değil, sıklığa göre birleştirir.',
            en: '19 − 6 = 13. The Math tab shows the 13 merges of this word in order. "z" is left on its own: BPE merges by frequency, not by suffixes.',
          },
        },
      ],
    },
    {
      id: "ex-cost",
      title: { tr: "Tokenizer'ın bedeli", en: "What a tokenizer costs" },
      intro: {
        tr: "Tokenizer'ın dili token sayısını belirler: aynı içerik başka bir dilin BPE'siyle daha çok token tutar, yani daha çok hesap ve daha kısa bir bağlam.",
        en: "A tokenizer's language sets the number of tokens: the same content takes more tokens with another language's BPE, which means more computation and a shorter context.",
      },
      read: { tab: "theory", section: "e-cost" },
      questions: [
        {
          id: "c-ratio",
          kind: "number",
          q: {
            tr: "Aynı 30 belge: İngilizce metin İngilizce BPE'yle 59.345 token tutuyor; Türkçe metin Türkçe BPE'yle 56.991, İngilizce BPE'yle 126.012 token. Türkçe metni İngilizce BPE'yle bölmek, İngilizce metnin kaç katı token verir? (iki ondalıkla)",
            en: "The same 30 documents: the English text takes 59,345 tokens with the English BPE; the Turkish text takes 56,991 with the Turkish BPE and 126,012 with the English BPE. Splitting the Turkish text with the English BPE gives how many times the English text's tokens? (to two decimals)",
          },
          label: { tr: "kat =", en: "factor =" },
          answer: 2.1234,
          tolerance: 0.005,
          decimals: 2,
          compute: () => 126012 / 59345,
          hint: {
            tr: "Kat = Türkçe metnin token'ları / İngilizce metnin token'ları; ikisi de İngilizce BPE'yle.",
            en: "Factor = the Turkish text's tokens / the English text's tokens, both with the English BPE.",
          },
          mistakes: [
            {
              value: 0.9603,
              why: {
                tr: "Bu, Türkçe BPE'yle oran (56.991 / 59.345): kendi BPE'siyle Türkçe, İngilizce kadar token tutuyor.",
                en: "That is the ratio with the Turkish BPE (56,991 / 59,345): with its own BPE, Turkish takes as many tokens as English.",
              },
            },
            {
              value: 2.2111,
              why: {
                tr: "126.012 / 56.991: iki Türkçe sayıyı oranlamışsınız; soru İngilizce metinle karşılaştırıyor.",
                en: "126,012 / 56,991: you compared the two Turkish numbers; the question compares with the English text.",
              },
            },
          ],
          explain: {
            tr: "126.012 / 59.345 ≈ 2,12. Kendi BPE'siyle oran 0,96: Türkçe kendi başına pahalı değil. Pahalı olan, çoğunlukla İngilizceyle eğitilmiş bir tokenizer'ın Türkçeyi bölmesi.",
            en: "126,012 / 59,345 ≈ 2.12. With its own BPE the ratio is 0.96: Turkish is not expensive in itself. What is expensive is a tokenizer trained mostly on English splitting Turkish.",
          },
        },
        {
          id: "c-window",
          kind: "number",
          q: {
            tr: "Bir dil modelinin bağlam penceresi 8.000 token. İngilizce BPE Türkçe metni kelime başına 4,36 token'a bölüyor. Pencereye kaç Türkçe kelime sığar?",
            en: "A language model's context window is 8,000 tokens. The English BPE splits Turkish text into 4.36 tokens per word. How many Turkish words fit in the window?",
          },
          label: { tr: "kelime sayısı ≈", en: "number of words ≈" },
          answer: 1834.9,
          tolerance: 1,
          compute: () => 8000 / 4.36,
          hint: {
            tr: "Kelime sayısı = token sayısı / kelime başına token.",
            en: "Number of words = number of tokens / tokens per word.",
          },
          mistakes: [
            {
              value: 4061,
              why: {
                tr: "Bu, Türkçe BPE'yle (kelime başına 1,97 token) sığan kelime sayısı: 8.000 / 1,97.",
                en: "That is how many words fit with the Turkish BPE (1.97 tokens per word): 8,000 / 1.97.",
              },
            },
            {
              value: 34880,
              why: {
                tr: "Çarpılmış: kelime sayısı, token sayısının kelime başına token'a bölümüdür.",
                en: "Multiplied: the number of words is the number of tokens divided by the tokens per word.",
              },
            },
          ],
          explain: {
            tr: "8.000 / 4,36 ≈ 1.835 kelime. Türkçe BPE'yle (1,97) 4.061 kelime sığar; İngilizce bir metin İngilizce BPE'yle (1,38) 5.797 kelime. Aynı pencereye, İngilizce BPE'yle, İngilizce bir metnin taşıdığı içeriğin yarısından azı sığar.",
            en: "8,000 / 4.36 ≈ 1,835 words. With the Turkish BPE (1.97), 4,061 words fit; an English text with the English BPE (1.38), 5,797 words. With the English BPE, the window holds less than half the content an English text would bring.",
          },
        },
        {
          id: "c-why",
          kind: "choice",
          q: {
            tr: "Türkçe metin İngilizce BPE'yle neden iki katından çok token tutuyor?",
            en: "Why does Turkish text take more than twice the tokens with the English BPE?",
          },
          options: [
            {
              text: {
                tr: "Türkçe metin aynı içeriği daha çok kelimeyle anlatır",
                en: "The Turkish text uses more words to express the same content",
              },
              why: {
                tr: "Tersine: aynı içerik Türkçede 28.934, İngilizcede 43.132 kelime. Türkçe kelimeler uzun ama sayıca az.",
                en: "The other way round: the same content is 28,934 words in Turkish and 43,132 in English. Turkish words are long but fewer.",
              },
            },
            {
              text: {
                tr: "İngilizce BPE’nin öğrendiği parçalar Türkçe eklere iyi uymaz",
                en: "The merges learned by English BPE are a poor fit for Turkish suffixes",
              },
            },
            {
              text: {
                tr: "İngilizce BPE ş, ğ, ı gibi harfleri metinden çıkarır",
                en: "English BPE removes letters such as ş, ğ and ı from the text",
              },
              why: {
                tr: "Tanımadığı harfler atılmaz, tek başına bir parça olur. Maliyetin asıl kaynağı tanımadığı harf dizileridir.",
                en: "Letters it does not know are not dropped; they become pieces of their own. The cost comes mainly from runs of letters it does not know.",
              },
            },
            {
              text: {
                tr: "Türkçe alfabenin daha çok harf içermesi yeterlidir",
                en: "The larger Turkish alphabet accounts for the difference",
              },
              why: {
                tr: "29 harfe karşı 26: bu fark token sayısını iki katına çıkaramaz.",
                en: "29 letters against 26: that cannot double the number of tokens.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: `İngilizce BPE "tion", "ing" gibi parçalar öğrenir; "lar", "ının", "daki" onda yoktur. Türkçe kelimeler kelime başına 4,36 token'a bölünür, Türkçe BPE'yle 1,97'ye.`,
            en: `The English BPE learns pieces like "tion" and "ing"; it has no "lar", "ının" or "daki". Turkish words are split into 4.36 tokens per word, with the Turkish BPE into 1.97.`,
          },
        },
      ],
    },
    {
      id: "ex-tfidf",
      title: { tr: "One-hot, kelime torbası ve TF-IDF", en: "One-hot, bag of words and TF-IDF" },
      intro: {
        tr: "TF-IDF bir metni sözlük boyunda bir vektör yapar: çok metinde geçen kelimeler hafifler, az metinde geçenler ağırlaşır. Benzerlik, iki vektörün kosinüsüdür.",
        en: "TF-IDF turns a text into a vector as long as the vocabulary: words in many texts weigh less, words in few texts more. Similarity is the cosine of two vectors.",
      },
      read: { tab: "theory", section: "e-tfidf" },
      questions: [
        {
          id: "f-idf",
          kind: "number",
          q: {
            tr: `Derlemdeki 4.382 paragrafın 98'inde "debi" geçiyor. idf'i kaçtır (doğal logaritmayla, iki ondalıkla)?`,
            en: `"debi" (discharge) occurs in 98 of the corpus's 4,382 paragraphs. What is its idf (natural logarithm, to two decimals)?`,
          },
          label: { tr: "idf =", en: "idf =" },
          answer: 3.8003,
          tolerance: 0.005,
          decimals: 2,
          compute: () => Math.log(4382 / 98),
          hint: { tr: R`\(\mathrm{idf} = \ln(N / \mathrm{df})\).`, en: R`\(\mathrm{idf} = \ln(N / \mathrm{df})\).` },
          mistakes: [
            {
              value: 1.6505,
              why: {
                tr: "10 tabanında logaritma: idf doğal logaritmayla, ln ile hesaplanır.",
                en: "A base-10 logarithm: idf is computed with the natural logarithm, ln.",
              },
            },
            {
              value: 44.714,
              why: { tr: "N/df'nin logaritması alınmamış.", en: "The logarithm of N/df is missing." },
            },
          ],
          explain: {
            tr: `ln(4.382 / 98) = ln 44,7 ≈ 3,80. "ve" 3.047 paragrafta geçiyor; idf'i ln(4.382 / 3.047) ≈ 0,36. Aramada "debi", "ve"den on kat ağır basar.`,
            en: `ln(4,382 / 98) = ln 44.7 ≈ 3.80. "ve" (and) occurs in 3,047 paragraphs; its idf is ln(4,382 / 3,047) ≈ 0.36. In a search, "debi" weighs ten times as much as "ve".`,
          },
        },
        {
          id: "f-zero",
          kind: "choice",
          q: {
            tr: "Bir kelime 4.382 paragrafın hepsinde geçseydi TF-IDF vektörlerinde ağırlığı ne olurdu?",
            en: "If a word occurred in all 4,382 paragraphs, what would its weight be in the TF-IDF vectors?",
          },
          options: [
            { text: { tr: "0", en: "0" } },
            {
              text: { tr: "Paragraftaki sayısı kadar", en: "Its count in the paragraph" },
              why: {
                tr: "Sayı (tf) idf ile çarpılır ve idf = ln(4.382 / 4.382) = ln 1 = 0.",
                en: "The count (tf) is multiplied by the idf, and idf = ln(4,382 / 4,382) = ln 1 = 0.",
              },
            },
            {
              text: { tr: "1", en: "1" },
              why: {
                tr: "N/df = 1, ama ağırlık onun logaritmasıdır: ln 1 = 0.",
                en: "N/df = 1, but the weight is its logarithm: ln 1 = 0.",
              },
            },
            {
              text: { tr: "Tanımsız", en: "Undefined" },
              why: {
                tr: "Logaritmanın içi N/df = 1'dir, sıfır değil; ln 1 = 0 tanımlıdır.",
                en: "The logarithm's argument is N/df = 1, not zero; ln 1 = 0 is defined.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: `idf = ln(N/df) = ln 1 = 0, ağırlık tf · idf = 0: böyle bir kelime aramada hiçbir paragrafı öne çıkaramaz. Bizim derlemde en yaygın kelime "ve" bile paragrafların %70'inde geçiyor: idf'i 0,36.`,
            en: `idf = ln(N/df) = ln 1 = 0, and the weight tf · idf = 0: such a word cannot lift any paragraph in a search. In our corpus even the most common word, "ve", occurs in 70% of the paragraphs: its idf is 0.36.`,
          },
        },
        {
          id: "f-cos",
          kind: "number",
          q: {
            tr: "İki kısa metnin TF-IDF vektörleri a = (1, 2, 0) ve b = (2, 1, 1). Kosinüs benzerlikleri kaçtır (iki ondalıkla)?",
            en: "The TF-IDF vectors of two short texts are a = (1, 2, 0) and b = (2, 1, 1). What is their cosine similarity (to two decimals)?",
          },
          label: { tr: "cos =", en: "cos =" },
          answer: 0.7303,
          tolerance: 0.005,
          decimals: 2,
          compute: () => 4 / Math.sqrt(5 * 6),
          hint: { tr: R`\(\cos = \dfrac{a \cdot b}{|a|\,|b|}\).`, en: R`\(\cos = \dfrac{a \cdot b}{|a|\,|b|}\).` },
          mistakes: [
            {
              value: 4,
              why: {
                tr: "Bu, iç çarpım a·b; uzunluklara bölünmedi.",
                en: "That is the dot product a·b; it was not divided by the lengths.",
              },
            },
          ],
          explain: {
            tr: "a·b = 2 + 2 + 0 = 4; |a| = √5, |b| = √6; cos = 4 / √30 ≈ 0,73. Vektörler birim uzunlukta tutulursa kosinüs doğrudan iç çarpımdır: arama bu yüzden tek bir matris çarpımıdır.",
            en: "a·b = 2 + 2 + 0 = 4; |a| = √5, |b| = √6; cos = 4 / √30 ≈ 0.73. If the vectors are kept at length 1, the cosine is just the dot product: that is why a search is a single matrix product.",
          },
        },
        {
          id: "f-params",
          kind: "number",
          q: {
            tr: "Dal sınıflandırıcısı, 12.435 kelimelik TF-IDF vektörlerini 15 dala ayıran bir softmax regresyonu: biaslı tek bir doğrusal katman. Kaç parametresi var?",
            en: "The branch classifier is a softmax regression that sorts TF-IDF vectors of 12,435 words into 15 branches: a single linear layer with biases. How many parameters does it have?",
          },
          label: { tr: "parametre sayısı =", en: "number of parameters =" },
          answer: 186540,
          compute: () => 12435 * 15 + 15,
          hint: {
            tr: "Girdi × çıktı ağırlık, artı çıktı kadar bias.",
            en: "Inputs × outputs weights, plus as many biases as outputs.",
          },
          mistakes: [
            {
              value: 186525,
              why: { tr: "Biaslar unutulmuş: her dala bir bias, 15 eksik.", en: "The biases are missing: one per branch, 15 short." },
            },
            {
              value: 12450,
              why: { tr: "Toplanmış: ağırlık matrisi 12.435 × 15'tir.", en: "Added: the weight matrix is 12,435 × 15." },
            },
          ],
          explain: {
            tr: "12.435 · 15 + 15 = 186.540: Bölüm 2'deki bir katmanla aynı hesap. Parametre çok ama girdiler seyrek: bir paragrafta birkaç düzine farklı kelime vardır ve çarpımda yalnızca onlar iş görür.",
            en: "12,435 · 15 + 15 = 186,540: the same count as a layer in chapter 2. Many parameters, but the inputs are sparse: a paragraph has a few dozen different words, and only they take part in the product.",
          },
        },
      ],
    },
    {
      id: "ex-count",
      title: { tr: "Dağılım hipotezi ve sayım", en: "The distributional hypothesis and counting" },
      intro: {
        tr: "Bir kelimeyi komşularından tanırsınız. Sayım yolu birlikte görülmeyi sayar, PMI ile şansa göre ölçer ve SVD ile birkaç düzine boyuta indirir.",
        en: "You know a word by its neighbours. The counting way counts co-occurrences, measures them against chance with PMI, and brings them down to a few dozen dimensions with SVD.",
      },
      read: { tab: "theory", section: "e-count" },
      questions: [
        {
          id: "p-pmi",
          kind: "number",
          q: {
            tr: R`(kolon, kiriş) çifti 60 kez birlikte geçiyor; "kolon" bütün çiftlerde 400, "kiriş" 300 kez; bütün çiftlerin toplamı 2.000.000 (yumuşatmasız, \(\alpha = 1\)). \(\mathrm{PMI} = \ln \frac{P(\text{kolon},\,\text{kiriş})}{P(\text{kolon})\,P(\text{kiriş})}\) kaçtır (iki ondalıkla)?`,
            en: R`The pair (kolon, kiriş) occurs together 60 times; "kolon" occurs 400 times over all pairs, "kiriş" 300 times; all pairs add up to 2,000,000 (unsmoothed, \(\alpha = 1\)). What is \(\mathrm{PMI} = \ln \frac{P(\text{kolon},\,\text{kiriş})}{P(\text{kolon})\,P(\text{kiriş})}\) (to two decimals)?`,
          },
          label: { tr: "PMI =", en: "PMI =" },
          answer: 6.9078,
          tolerance: 0.005,
          decimals: 2,
          compute: () => Math.log(60 / 2e6 / ((400 / 2e6) * (300 / 2e6))),
          hint: {
            tr: "Oran = 60 · 2.000.000 / (400 · 300); sonra doğal logaritma.",
            en: "The ratio = 60 · 2,000,000 / (400 · 300); then the natural logarithm.",
          },
          mistakes: [
            {
              value: 3,
              why: {
                tr: "10 tabanında logaritma (log 1.000 = 3); PMI'da doğal logaritma kullanıyoruz.",
                en: "A base-10 logarithm (log 1,000 = 3); we use the natural logarithm for PMI.",
              },
            },
            {
              value: 9.9658,
              why: {
                tr: "2 tabanında logaritma; bazı kitaplar böyle yazar, biz ln kullanıyoruz.",
                en: "A base-2 logarithm; some books use it, we use ln.",
              },
            },
            { value: 1000, why: { tr: "Oranın logaritması alınmamış.", en: "The logarithm of the ratio is missing." } },
          ],
          explain: {
            tr: "P(kolon, kiriş) = 60 / 2.000.000; P(kolon)·P(kiriş) = (400 / 2.000.000)·(300 / 2.000.000). Oran 1.000: iki kelime, şansın bir araya getireceğinin bin katı sık birlikte geçiyor; ln 1.000 ≈ 6,91.",
            en: "P(kolon, kiriş) = 60 / 2,000,000; P(kolon)·P(kiriş) = (400 / 2,000,000)·(300 / 2,000,000). The ratio is 1,000: the two words occur together a thousand times as often as chance would put them together; ln 1,000 ≈ 6.91.",
          },
        },
        {
          id: "p-ppmi",
          kind: "number",
          q: {
            tr: `(beton, otobüs) çifti 1 kez birlikte geçiyor; "beton" bütün çiftlerde 2.000, "otobüs" 1.500 kez; toplam 2.000.000. PPMI kaçtır?`,
            en: `The pair (beton, otobüs) (concrete, bus) occurs together once; "beton" occurs 2,000 times over all pairs, "otobüs" 1,500 times; 2,000,000 in all. What is its PPMI?`,
          },
          label: { tr: "PPMI =", en: "PPMI =" },
          answer: 0,
          tolerance: 0.005,
          compute: () => Math.max(0, Math.log((1 * 2e6) / (2000 * 1500))),
          hint: { tr: "Önce PMI'ı bulun; PPMI = max(0, PMI).", en: "Find the PMI first; PPMI = max(0, PMI)." },
          mistakes: [
            {
              value: -0.4055,
              why: {
                tr: "Bu, PMI'ın kendisi; PPMI negatif değerleri 0 yapar.",
                en: "That is the PMI itself; PPMI sets negative values to 0.",
              },
            },
          ],
          explain: {
            tr: "Oran 1 · 2.000.000 / (2.000 · 1.500) ≈ 0,67 < 1: PMI = ln 0,67 ≈ −0,41, iki kelime şanstan seyrek birlikte geçiyor. Bu kadar küçük sayılarla negatif bir PMI güvenilmez; PPMI onu 0 yapar.",
            en: "The ratio 1 · 2,000,000 / (2,000 · 1,500) ≈ 0.67 < 1: PMI = ln 0.67 ≈ −0.41, the two words occur together less often than chance. With counts this small a negative PMI is unreliable; PPMI makes it 0.",
          },
        },
        {
          id: "p-svd",
          kind: "choice",
          q: {
            tr: "PPMI matrisi 6.775 × 6.775. SVD ile 50 boyuta inmek ne kazandırır?",
            en: "The PPMI matrix is 6,775 × 6,775. What does going down to 50 dimensions with SVD bring?",
          },
          options: [
            {
              text: {
                tr: "Matrisin bütün bilgisi korunur, yalnızca daha az yer kaplar",
                en: "All of the matrix's information is kept; it just takes less space",
              },
              why: {
                tr: "50 yön bilginin bir kısmını atar; atılan kısım çoğunlukla gürültüdür.",
                en: "50 directions throw part of the information away; what goes is mostly noise.",
              },
            },
            {
              text: { tr: "En sık geçen kelimeler sözlükten çıkarılır", en: "The most frequent words are removed from the vocabulary" },
              why: {
                tr: "Satırlar, yani kelimeler aynı kalır; azalan sütunlardır, yani boyutlar.",
                en: "The rows, that is the words, stay; what shrinks are the columns, that is the dimensions.",
              },
            },
            {
              text: {
                tr: "Benzer bağlamlar, birlikte geçmeyen kelimeleri de yakınlaştırabilir",
                en: "Similar contexts can bring words closer even if they never co-occur",
              },
            },
            {
              text: { tr: "Her boyut tek bir mühendislik dalını temsil eder", en: "Each dimension represents one branch of engineering" },
              why: {
                tr: "SVD dalları bilmez: ilk yön bile kelimelerin sıklığını taşır. Dallar haritada sonradan ayrışır.",
                en: "SVD does not know the branches: even the first direction carries the words' frequency. The branches part later, on the map.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "SVD, PPMI matrisini en güçlü 50 yönüyle yaklaşık yazar. Aynı kelimelerin yanında geçen iki kelime bu yönlerde yakın düşer, kendileri yan yana geçmeseler bile. Her kelime 6.775 yerine 50 sayıdır: hem küçük hem daha az gürültülü.",
            en: "SVD writes the PPMI matrix approximately with its 50 strongest directions. Two words that occur next to the same words fall close in these directions, even if they never occur side by side. Every word is 50 numbers instead of 6,775: smaller and less noisy.",
          },
        },
      ],
    },
    {
      id: "ex-w2v",
      title: { tr: "Tahminle öğrenmek: word2vec", en: "Learning by prediction: word2vec" },
      intro: {
        tr: "word2vec saymaz, tahmin eder: gerçek bir (kelime, bağlam) çiftinin puanı yüksek, gürültü kelimeleriyle kurulan çiftlerinki düşük olsun.",
        en: "word2vec does not count, it predicts: the score of a real (word, context) pair should be high, that of pairs made with noise words low.",
      },
      read: { tab: "theory", section: "e-w2v" },
      questions: [
        {
          id: "s-params",
          kind: "number",
          q: {
            tr: "Sözlük 6.775 kelime, vektörler 50 boyutlu. Negatif örneklemeli skip-gram'ın kaç parametresi var?",
            en: "The vocabulary has 6,775 words, the vectors 50 dimensions. How many parameters does skip-gram with negative sampling have?",
          },
          label: { tr: "parametre sayısı =", en: "number of parameters =" },
          answer: 677500,
          compute: () => 2 * 6775 * 50,
          hint: {
            tr: "İki tablo: kelimeler (v) ve bağlamlar (u), her biri kelime sayısı × boyut.",
            en: "Two tables: words (v) and contexts (u), each words × dimensions.",
          },
          mistakes: [
            {
              value: 338750,
              why: {
                tr: "Yalnızca kelime tablosu (v) sayılmış; bağlam tablosu (u) da aynı boyda.",
                en: "Only the word table (v) is counted; the context table (u) is the same size.",
              },
            },
          ],
          explain: {
            tr: "2 · 6.775 · 50 = 677.500. Eğitimden sonra genellikle yalnızca v saklanır; u, eğitimdeki iç çarpımlar için gereklidir. İç yapı sekmesi ikisini de gösterir.",
            en: "2 · 6,775 · 50 = 677,500. After training usually only v is kept; u is needed for the dot products of training. The Inside tab shows both.",
          },
        },
        {
          id: "s-loss",
          kind: "number",
          q: {
            tr: R`Gerçek bir (kelime, bağlam) çiftinin puanı \(u \cdot v = 2\). Bu çiftin kaybı \(-\ln \sigma(u \cdot v)\) kaçtır (üç ondalıkla)?`,
            en: R`The score of a real (word, context) pair is \(u \cdot v = 2\). What is this pair's loss \(-\ln \sigma(u \cdot v)\) (to three decimals)?`,
          },
          label: { tr: "kayıp =", en: "loss =" },
          answer: 0.12693,
          tolerance: 0.0005,
          decimals: 3,
          compute: () => -Math.log(1 / (1 + Math.exp(-2))),
          hint: {
            tr: R`\(\sigma(x) = 1 / (1 + e^{-x})\); \(\sigma(2) \approx 0{,}881\).`,
            en: R`\(\sigma(x) = 1 / (1 + e^{-x})\); \(\sigma(2) \approx 0.881\).`,
          },
          mistakes: [
            {
              value: 0.8808,
              why: {
                tr: "Bu σ(2), yani olasılık; kayıp onun eksi logaritmasıdır.",
                en: "That is σ(2), the probability; the loss is minus its logarithm.",
              },
            },
            {
              value: 0.0551,
              why: {
                tr: "10 tabanında logaritma: doğal logaritma kullanılır.",
                en: "A base-10 logarithm: the natural logarithm is used.",
              },
            },
          ],
          explain: {
            tr: "σ(2) ≈ 0,881; −ln 0,881 ≈ 0,127. Puan arttıkça kayıp sıfıra yaklaşır ama hiç sıfır olmaz: model gerçek çiftleri hep biraz daha yakınlaştırmak ister.",
            en: "σ(2) ≈ 0.881; −ln 0.881 ≈ 0.127. As the score grows, the loss goes towards zero but never reaches it: the model always wants to bring real pairs a little closer.",
          },
        },
        {
          id: "s-noise-loss",
          kind: "number",
          q: {
            tr: R`Bir gürültü kelimesinin puanı \(u_k \cdot v = 1\). Onun kaybı \(-\ln \sigma(-u_k \cdot v)\) kaçtır (üç ondalıkla)?`,
            en: R`A noise word's score is \(u_k \cdot v = 1\). What is its loss \(-\ln \sigma(-u_k \cdot v)\) (to three decimals)?`,
          },
          label: { tr: "kayıp =", en: "loss =" },
          answer: 1.31326,
          tolerance: 0.0005,
          decimals: 3,
          compute: () => -Math.log(1 / (1 + Math.exp(1))),
          hint: { tr: R`\(\sigma(-1) = 1 / (1 + e) \approx 0{,}269\).`, en: R`\(\sigma(-1) = 1 / (1 + e) \approx 0.269\).` },
          mistakes: [
            {
              value: 0.3133,
              why: {
                tr: "İşaret unutulmuş: −ln σ(+1) gerçek bir çiftin kaybı olurdu. Gürültü kelimesinde puanın eksisi alınır: model onun puanını düşürmek ister.",
                en: "The sign is missing: −ln σ(+1) would be a real pair's loss. For a noise word the score is negated: the model wants to push it down.",
              },
            },
          ],
          explain: {
            tr: "σ(−1) ≈ 0,269; −ln 0,269 ≈ 1,313. Bu büyük bir kayıp: model rastgele çekilmiş bu kelimeye 1 gibi yüksek bir puan vermiş. Gradyan u_k'yi v'den uzaklaştırır.",
            en: "σ(−1) ≈ 0.269; −ln 0.269 ≈ 1.313. A large loss: the model gave this randomly drawn word a score as high as 1. The gradient pushes u_k away from v.",
          },
        },
        {
          id: "s-keep",
          kind: "number",
          q: {
            tr: R`"ve" eğitim metninin %3,18'i (\(f = 0{,}0318\)). \(t = 0{,}001\) ile bir turda kalma olasılığı \(\sqrt{t/f} + t/f\) kaçtır (iki ondalıkla)?`,
            en: R`"ve" (and) is 3.18% of the training text (\(f = 0.0318\)). With \(t = 0.001\), what is its probability \(\sqrt{t/f} + t/f\) of staying in an epoch (to two decimals)?`,
          },
          label: { tr: "kalma olasılığı =", en: "probability of staying =" },
          answer: 0.2088,
          tolerance: 0.002,
          decimals: 2,
          compute: () => Math.sqrt(0.001 / 0.0318) + 0.001 / 0.0318,
          hint: { tr: R`\(t/f = 0{,}001 / 0{,}0318 \approx 0{,}0314\).`, en: R`\(t/f = 0.001 / 0.0318 \approx 0.0314\).` },
          mistakes: [
            {
              value: 0.1773,
              why: { tr: "Yalnızca √(t/f) alınmış; t/f de eklenir.", en: "Only √(t/f) was taken; t/f is added too." },
            },
            {
              value: 0.7912,
              why: { tr: "Bu, atılma olasılığı: 1 − p.", en: "That is the probability of being dropped: 1 − p." },
            },
          ],
          explain: {
            tr: '√0,0314 + 0,0314 ≈ 0,177 + 0,031 ≈ 0,21: "ve" her turda beş geçişinden dördünde atılır. Yalnızca en sık 31 kelime seyreltilir; en fazla 557 kez geçen her kelime hep kalır.',
            en: '√0.0314 + 0.0314 ≈ 0.177 + 0.031 ≈ 0.21: in every epoch "ve" is dropped at four of its five occurrences. Only the 31 most frequent words are thinned out; every word with at most 557 occurrences always stays.',
          },
        },
        {
          id: "s-noise",
          kind: "choice",
          q: {
            tr: `Gürültü kelimeleri, sayılarının 0,75. kuvvetiyle orantılı çekiliyor. "ve" eğitim metninin %3,2'si. Gürültü kelimelerinin ne kadarı "ve" olur?`,
            en: `Noise words are drawn in proportion to their counts raised to the power 0.75. "ve" is 3.2% of the training text. What share of the noise words is "ve"?`,
          },
          options: [
            {
              text: { tr: "Tam %3,2", en: "Exactly 3.2%" },
              why: { tr: "Bu, sayının kendisiyle (kuvvet 1) çekmek olurdu.", en: "That would be drawing by the count itself (power 1)." },
            },
            {
              text: { tr: "%3,2'den çok", en: "More than 3.2%" },
              why: {
                tr: "0,75. kuvvet büyük sayıları küçüklerden çok küçültür: sık kelimelerin payı azalır, nadirlerinki artar.",
                en: "The power 0.75 shrinks large counts more than small ones: frequent words get a smaller share, rare ones a larger one.",
              },
            },
            {
              text: { tr: "Hiç: sık kelimeler gürültü olarak çekilmez", en: "None: frequent words are not drawn as noise" },
              why: {
                tr: "Her kelime çekilebilir; sık kelimelerin payı yalnızca azalır.",
                en: "Every word can be drawn; the share of frequent words only shrinks.",
              },
            },
            { text: { tr: "%3,2'den az, yaklaşık %1", en: "Less than 3.2%, about 1%" } },
          ],
          answer: 3,
          explain: {
            tr: '6.916^0,75, bütün sayıların 0,75. kuvvetlerinin toplamının yaklaşık %1\'i. Model "ve"yi gürültü olarak sık görmekle vakit kaybetmez; nadir kelimeler de gürültü olarak daha sık görünür.',
            en: '6,916^0.75 is about 1% of the sum of all counts raised to 0.75. The model does not waste its time on "ve" as noise, and rare words show up as noise more often.',
          },
        },
      ],
    },
    {
      id: "ex-space",
      title: { tr: "Gömme uzayını okumak", en: "Reading the embedding space" },
      intro: {
        tr: "Gömme uzayında yalnızca komşuluklar ve açılar anlamlıdır; eksenler bir dönme (ya da yansıma) kadar serbesttir. Benzetmeler vektör farklarından okunur ve her kelimeye tek bir vektör düşer.",
        en: "In an embedding space only neighbourhoods and angles mean something; the axes are free up to a rotation (or a reflection). Analogies are read from differences of vectors, and every word gets a single vector.",
      },
      read: { tab: "theory", section: "e-space" },
      questions: [
        {
          id: "r-rotate",
          kind: "choice",
          q: {
            tr: `Bütün kelime vektörlerini aynı dönmeyle (ortogonal bir R ile) döndürürsek "kolon"un en yakın 10 komşusu ne olur?`,
            en: `If we turn all word vectors by the same rotation (an orthogonal R), what happens to the 10 nearest neighbours of "kolon"?`,
          },
          options: [
            {
              text: { tr: "Tamamen değişir", en: "They change completely" },
              why: {
                tr: "Dönme iki vektör arasındaki açıyı korur; komşuluk açılardan gelir.",
                en: "A rotation keeps the angle between two vectors; neighbourhood comes from angles.",
              },
            },
            { text: { tr: "Aynı kalır, kosinüsleri de aynı", en: "They stay the same, and so do their cosines" } },
            {
              text: { tr: "Aynı kalır ama kosinüsleri değişir", en: "They stay the same but their cosines change" },
              why: {
                tr: "Kosinüs, açının kendisidir; dönme açıları koruduğu için kosinüsler de değişmez.",
                en: "The cosine is the angle itself; a rotation keeps angles, so the cosines do not change either.",
              },
            },
            {
              text: { tr: "Sıraları değişir", en: "Their order changes" },
              why: {
                tr: "Sıra kosinüslere göredir; kosinüsler değişmediği için sıra da değişmez.",
                en: "The order follows the cosines; the cosines do not change, so neither does the order.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "R Rᵀ = I olduğu için (aR)·(bR) = a·b: dönme iç çarpımları korur. Kayıp da yalnızca iç çarpımlara baktığından eğitim bir dönmeyi ayırt edemez; iki tohum bu yüzden farklı yönlere düşer.",
            en: "Since R Rᵀ = I, (aR)·(bR) = a·b: a rotation keeps dot products. The loss, too, only looks at dot products, so training cannot tell a rotation apart; that is why two seeds end up facing different ways.",
          },
        },
        {
          id: "r-analogy",
          kind: "choice",
          q: {
            tr: `"beton : basınç = donatı : ?" benzetmesinde hangi vektöre en yakın kelime aranır?`,
            en: `In the analogy "beton : basınç = donatı : ?" (concrete : compression = reinforcement : ?), the word nearest to which vector is sought?`,
          },
          options: [
            { text: { tr: "basınç − beton + donatı", en: "basınç − beton + donatı" } },
            {
              text: { tr: "beton − basınç + donatı", en: "beton − basınç + donatı" },
              why: {
                tr: 'Bu, "basınç : beton = donatı : ?" sorusudur: ilişkinin tersi.',
                en: 'That is the question "basınç : beton = donatı : ?": the relation the other way round.',
              },
            },
            {
              text: { tr: "beton + basınç + donatı", en: "beton + basınç + donatı" },
              why: {
                tr: "Toplam ilişkiyi değil üç kelimenin ortak konusunu verir: en yakınları betonarme kelimeleri olur.",
                en: "The sum gives the three words' common topic, not the relation: its nearest words are reinforced-concrete words.",
              },
            },
            {
              text: { tr: "basınç − donatı + beton", en: "basınç − donatı + beton" },
              why: {
                tr: 'Bu, "donatı : basınç = beton : ?" sorusu olur: donatıdan basınca giden yön betona eklenir.',
                en: 'That would be the question "donatı : basınç = beton : ?": the way from donatı to basınç is added to beton.',
              },
            },
          ],
          answer: 0,
          explain: {
            tr: 'b − a + c: betondan basınca giden yön (basınç − beton) donatıya eklenir. Üç modelde de en yakın kelime "çekme": beton basınçta, donatı çekmede çalışır.',
            en: 'b − a + c: the way from beton to basınç (basınç − beton) is added to donatı. In all three models the nearest word is "çekme" (tension): concrete works in compression, reinforcement in tension.',
          },
        },
        {
          id: "r-seeds",
          kind: "choice",
          q: {
            tr: "İki tohumla eğitilen word2vec'te bir kelimenin iki vektörünün kosinüsü ortalamada −0,07; Procrustes'le hizalandıktan sonra 0,91. −0,07 ne demektir?",
            en: "In word2vec trained with two seeds, the cosine of a word's two vectors is −0.07 on average, and 0.91 after aligning with Procrustes. What does −0.07 mean?",
          },
          options: [
            {
              text: {
                tr: "Eğitimlerden biri kelime ilişkilerini öğrenememiştir",
                en: "One training run failed to learn word relationships",
              },
              why: {
                tr: "Hizalandıktan sonra 0,91 ve komşuların %58'i ortak: ikisi de anlamlı bir uzay kurmuş.",
                en: "After the alignment it is 0.91, and 58% of the neighbours are shared: both built a meaningful space.",
              },
            },
            {
              text: { tr: "Kelimeler iki eğitimde zıt anlamlar almış", en: "The words took opposite meanings in the two trainings" },
              why: {
                tr: "Zıtlık −1'e yakın bir kosinüs olurdu; ortalamada 0 civarı ilişkisizlik demektir.",
                en: "Opposition would be a cosine near −1; about 0 on average means unrelated.",
              },
            },
            {
              text: { tr: "Tohum değişince eğitim derlemi de değişmiştir", en: "Changing the seed also changed the training corpus" },
              why: {
                tr: "Derlem aynı; yalnızca başlangıç vektörleri ve çekilen rastgele sayılar değişti.",
                en: "The corpus is the same; only the starting vectors and the random numbers drawn changed.",
              },
            },
            {
              text: {
                tr: "Vektörler farklı koordinat sistemlerinde ifade edilmiştir",
                en: "The vectors are expressed in different coordinate systems",
              },
            },
          ],
          answer: 3,
          explain: {
            tr: "Her eğitim aynı biçimde bir uzay kurar ama başka bir yöne dönük: eksenlerin kendi başına anlamı yoktur. Procrustes dönüşümü (burada bir dönme ve bir yansıma) bulunca iki vektör neredeyse üst üste gelir (0,91).",
            en: "Each training builds a space of the same shape, but facing another way: the axes mean nothing by themselves. Once Procrustes finds the transformation (here a rotation and a reflection), a word's two vectors almost coincide (0.91).",
          },
        },
        {
          id: "r-polysemy",
          kind: "choice",
          q: {
            tr: `"şerit"in komşuları hem trafikten (taşıt, duraklar) hem ölçmeden (gerginlik, adımla). Neden?`,
            en: `The neighbours of "şerit" come both from traffic (taşıt, duraklar: vehicle, stops) and from surveying (gerginlik, adımla: tension, by pacing). Why?`,
          },
          options: [
            {
              text: {
                tr: "İki anlamın bağlamları aynı kelime vektöründe birleşir",
                en: "The contexts of both senses mix in a single word vector",
              },
            },
            {
              text: {
                tr: "Eğitim hataları iki farklı kelime grubunu karıştırmıştır",
                en: "Training errors have mixed two distinct groups of words",
              },
              why: {
                tr: "Komşular iki anlamın her biri için anlamlı; sorun modelde değil, kelime başına tek vektörde.",
                en: "The neighbours make sense for each of the two meanings; the problem is not the model but one vector per word.",
              },
            },
            {
              text: { tr: "Derlemde “şerit” güvenilir bir vektör için az geçer", en: "“Şerit” occurs too rarely for a reliable vector" },
              why: {
                tr: "127 kez geçiyor: 47'si Ölçme bilgisinde, 41'i Ulaştırma ve trafikte.",
                en: "It occurs 127 times: 47 in surveying, 41 in transport and traffic.",
              },
            },
            {
              text: {
                tr: "Sayım modeli iki anlamı ayırır, word2vec onları birleştirir",
                en: "The count model separates both senses and word2vec merges them",
              },
              why: {
                tr: "Sayım modeli de kelime başına tek vektör verir; onun komşularında da iki anlam karışık (taşıt, gerginlik).",
                en: "The counting model also gives one vector per word; its neighbours mix both meanings too (taşıt, gerginlik).",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Bir gömme, kelimenin bütün bağlamlarının ortalaması gibidir: iki anlam tek vektörde birleşir. Cümleye göre değişen bir vektör için kelimenin çevresine bakmak gerekir: bir sonraki bölümün konusu, dikkat mekanizması.",
            en: "An embedding is like the average of all the word's contexts: the two meanings merge into one vector. A vector that changes with the sentence needs a look at the word's surroundings: the topic of the next chapter, attention.",
          },
        },
      ],
    },
    {
      id: "ex-lab",
      title: { tr: "Eğitilmiş modellerle deneyler", en: "Experiments with the trained models" },
      intro: {
        tr: "Önce tahmininizi seçin; sonra deney, sayfanın derlemden öğrendiği BPE'yle ve Python'da eğitilmiş üç modelle çalışır.",
        en: "Choose your prediction first; then the experiment runs with the BPE the page learns from the corpus and the three models trained in Python.",
      },
      read: { tab: "space" },
      questions: [
        {
          id: "x-lari",
          kind: "model",
          q: {
            tr: `Türkçe BPE 2.000 birleştirme öğreniyor. Kelime sonundaki "-ları" (ları_) kaçıncı birleştirmede doğar?`,
            en: `The Turkish BPE learns 2,000 merges. At which merge is the word-final "-ları" (ları_) born?`,
          },
          options: [
            { tr: "İlk 50 birleştirmede", en: "Within the first 50 merges" },
            { tr: "51. ile 100. arasında", en: "Between the 51st and the 100th" },
            { tr: "101. ile 500. arasında", en: "Between the 101st and the 500th" },
            { tr: "500.'den sonra", en: "After the 500th" },
          ],
          answer: 2,
          run: async () => {
            const L = await lab();
            const at = (piece: string) => L.merges.findIndex(([a, b]) => a + b === piece + END) + 1;
            const k = at("ları");
            return { answer: k <= 50 ? 0 : k <= 100 ? 1 : k <= 500 ? 2 : 3, values: [k, at("lar"), at("ler")] };
          },
          describe: ([k, lar, ler]) => ({
            tr: `"-ları" ${k}. birleştirmede doğdu; "-lar" ${lar}., "-ler" ${ler}. birleştirmede.`,
            en: `"-ları" was born at merge ${k}; "-lar" at merge ${lar}, "-ler" at merge ${ler}.`,
          }),
          tryIt: { tab: "tokenizer" },
          explain: {
            tr: `Alt çizgi kelime sonunu gösterir. 84. adımda la + r_ → lar_ olur. 163. adımda ise kelime içindeki lar ile son harf ı_ birleşir. lar_ zaten bitmiş bir kelimenin sonundadır. Birleştirmeler yan yana gelme sıklığına bağlıdır.`,
            en: `The underscore marks a word ending. At step 84, la + r_ → lar_. At step 163, the internal piece lar combines with the final letter ı_. The piece lar_ already ends a word. Adjacent pair counts determine these merges.`,
          },
        },
        {
          id: "x-pieces",
          kind: "model",
          q: {
            tr: `Türkçe BPE "kolonlarda"yı kaç parçaya böler?`,
            en: `Into how many pieces does the Turkish BPE split "kolonlarda"?`,
          },
          options: [
            { tr: "1: kelimenin tamamı bir parça", en: "1: the whole word is one piece" },
            { tr: "2", en: "2" },
            { tr: "3", en: "3" },
            { tr: "4 ya da daha çok", en: "4 or more" },
          ],
          answer: 1,
          run: async () => {
            const L = await lab();
            const pieces = new BPE(L.merges).split("kolonlarda");
            return { answer: Math.min(pieces.length, 4) - 1, values: pieces.map((p) => [...p.replace(END, "")].length) };
          },
          describe: (lengths) => {
            const letters = [..."kolonlarda"];
            let at = 0;
            const pieces = lengths.map((n) => letters.slice(at, (at += n)).join(""));
            const shown = pieces.map((p, i) => (i === pieces.length - 1 ? `${p}_` : p)).join(" · ");
            return { tr: `${lengths.length} parça: ${shown}`, en: `${lengths.length} pieces: ${shown}` };
          },
          tryIt: { tab: "tokenizer" },
          explain: {
            tr: `BPE, “kolonlarda” kelimesini kolon · larda_ biçiminde iki parçaya ayırır. İkinci parça iki eki bir arada taşır (çoğul -lar ve bulunma hâli -da). “debisinin” örneğinde ise deb · isinin_ ayrımı “debi” kökünü bile böler. Parça sınırları dilbilgisi sınırlarıyla her zaman örtüşmez.`,
            en: `BPE splits “kolonlarda” into kolon · larda_. The second piece combines two suffixes, plural -lar and locative -da. In “debisinin”, the split deb · isinin_ even divides the root “debi”. Token boundaries can differ from grammatical boundaries.`,
          },
        },
        {
          id: "x-kemer",
          kind: "model",
          q: {
            tr: `word2vec'te (tohum 0) "kemer"in en yakın 10 komşusundan bir dala ait olanlar çoğunlukla hangi daldan?`,
            en: `In word2vec (seed 0), the 10 nearest neighbours of "kemer" (arch; belt) that belong to a branch come mostly from which branch?`,
          },
          options: [
            { tr: "Yapı statiğinden: taşıyıcı kemer", en: "Structural analysis: the load-bearing arch" },
            { tr: "İş sağlığı ve güvenliğinden: emniyet kemeri", en: "Occupational safety: the safety harness" },
            { tr: "İki daldan aşağı yukarı eşit", en: "About equally from the two" },
            { tr: "Hiçbiri bir dala ait değil", en: "None belongs to a branch" },
          ],
          answer: 1,
          run: async () => {
            const L = await lab();
            const tally = { safety: 0, statics: 0, other: 0, shared: 0 };
            for (const h of neighbours(L.units["sgns-0"], L.dim, L.words, L.words.indexOf("kemer"), 10)) {
              const b = L.label[h.index];
              if (b < 0) tally.shared++;
              else if (L.names[b] === "is-guvenligi") tally.safety++;
              else if (L.names[b] === "yapi-statigi") tally.statics++;
              else tally.other++;
            }
            const { safety, statics } = tally;
            const answer = safety + statics === 0 ? 3 : safety >= 2 * statics ? 1 : statics >= 2 * safety ? 0 : 2;
            return { answer, values: [safety, statics, tally.other, tally.shared] };
          },
          describe: ([safety, statics, other, shared]) => ({
            tr: `En yakın 10 komşu: İş sağlığı ve güvenliği ${safety}, Yapı statiği ${statics}, öbür dallar ${other}, dallar arasında ortak kelimeler ${shared}.`,
            en: `The 10 nearest neighbours: occupational safety ${safety}, structural analysis ${statics}, other branches ${other}, words shared between branches ${shared}.`,
          }),
          tryIt: { tab: "space" },
          explain: {
            tr: `"kemer" İş sağlığı ve güvenliğinde 32, Yapı statiğinde 29 kez geçiyor; ama komşuları çoğunlukla emniyet kemerinden: düşmeyi, kancayı, yaşam (hattı). Tek vektör iki anlamı karıştırır ve bağlamları daha tutarlı olan anlam öne çıkar.`,
            en: `"kemer" occurs 32 times in occupational safety and 29 in structural analysis, but its neighbours come mostly from the safety harness: düşmeyi (falling), kancayı (the hook), yaşam (the lifeline). A single vector mixes the two meanings, and the meaning with the more consistent contexts comes first.`,
          },
        },
        {
          id: "x-analogies",
          kind: "model",
          q: {
            tr: "Gömme uzayı sekmesindeki 62 benzetmede beklenen kelimeyi en çok hangi model birinci bulur?",
            en: "Which model puts the expected word first in the largest number of the 62 analogies of the Embedding space tab?",
          },
          options: [
            { tr: "word2vec (tohum 0)", en: "word2vec (seed 0)" },
            { tr: "word2vec (tohum 1)", en: "word2vec (seed 1)" },
            { tr: "Sayım (PPMI + SVD)", en: "Counting (PPMI + SVD)" },
            { tr: "Üçü eşit", en: "All three equally" },
          ],
          answer: 2,
          run: async () => {
            const L = await lab();
            const index = new Map(L.words.map((w, i) => [w, i]));
            const firsts = MODELS.map((name) => {
              let n = 0;
              for (const row of L.analogies) {
                const [a, b, c, d] = row.words.map((w) => index.get(w)!);
                if (analogy(L.units[name], L.dim, L.words, [a, b, c], 1, d).rank === 1) n++;
              }
              return n;
            });
            const [s0, s1, p] = firsts;
            const answer = p > s0 && p > s1 ? 2 : s0 > s1 && s0 > p ? 0 : s1 > s0 && s1 > p ? 1 : 3;
            return { answer, values: firsts };
          },
          describe: ([s0, s1, p]) => ({
            tr: `Birinci bulduğu benzetme (62'den): word2vec tohum 0 ${s0}, tohum 1 ${s1}, sayım ${p}.`,
            en: `Analogies it puts first (of 62): word2vec seed 0 ${s0}, seed 1 ${s1}, counting ${p}.`,
          }),
          tryIt: { tab: "space" },
          explain: {
            tr: "Sayım 17, iki word2vec 10'ar. word2vec de örtük olarak kaydırılmış bir PMI matrisini çarpanlarına ayırır (Levy ve Goldberg 2014): iki yol aynı bilgiden beslenir ve hangisinin önde olduğu derleme ve ayarlara bağlıdır. Bu küçük derlemde sayım önde.",
            en: "Counting gets 17, the two word2vec models 10 each. word2vec, too, implicitly factorizes a shifted PMI matrix (Levy and Goldberg 2014): both ways feed on the same information, and which one leads depends on the corpus and the settings. On this small corpus counting leads.",
          },
        },
        {
          id: "x-overlap",
          kind: "model",
          q: {
            tr: "İki tohumla eğitilen word2vec'te, en az 10 kez geçen her kelimenin en yakın 10 komşusunun ortalamada ne kadarı iki uzayda ortak?",
            en: "In word2vec trained with two seeds, what share of the 10 nearest neighbours of every word with at least 10 occurrences is shared by the two spaces, on average?",
          },
          options: [
            { tr: "%90 ya da daha çok", en: "90% or more" },
            { tr: "%50 ile %90 arası", en: "Between 50% and 90%" },
            { tr: "%10 ile %50 arası", en: "Between 10% and 50%" },
            { tr: "%10'dan az", en: "Less than 10%" },
          ],
          answer: 1,
          run: async () => {
            const L = await lab();
            const rows: number[] = [];
            for (let i = 0; i < L.words.length; i++) if (L.counts[i] >= 10) rows.push(i);
            const A = pick(L.units["sgns-0"], L.dim, rows);
            const B = pick(L.units["sgns-1"], L.dim, rows);
            const share = (await runSliced(neighbourOverlapSteps(A, B, rows.length, L.dim, 10)))!; // a few seconds, in slices
            return { answer: share >= 0.9 ? 0 : share >= 0.5 ? 1 : share >= 0.1 ? 2 : 3, values: [share, rows.length] };
          },
          describe: ([share, n]) => ({
            tr: `${n.toLocaleString("tr-TR")} kelimede ortalama %${f(share * 100, 0, true)} ortak.`,
            en: `${n.toLocaleString("en-US")} words: ${f(share * 100, 0, false)}% shared on average.`,
          }),
          tryIt: { tab: "train" },
          explain: {
            tr: "%58: iki uzay aynı biçimde ama komşuluklar tohuma duyarlı, özellikle az geçen kelimelerde. Bir kelimenin komşularına bakarken tek bir eğitime güvenmemeli; iki tohumun ortak komşuları daha sağlamdır.",
            en: "58%: the two spaces have the same shape, but neighbourhoods are sensitive to the seed, especially for rarer words. When reading a word's neighbours, do not rely on a single training; the neighbours two seeds share are sturdier.",
          },
        },
      ],
    },
  ];
}
