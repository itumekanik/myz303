/**
 * Chapter 7, Practice tab: questions in the order of the Theory sections, then experiments with the three trained
 * models. tests/unit/practice.test.ts runs every `compute` and `run` (the experiments on the same data the page
 * loads) and fails if a stated answer is not what the engine or the models give.
 */
import { Rand, shuffled } from "../../engines/rand.ts";
import { forward, scores, softmaxInPlace, type Weights } from "../../engines/attention/model.ts";
import { contextVectors, nearestSameGroup, occurrences } from "../../engines/attention/read.ts";
import type { Sentence } from "../../engines/attention/sentences.ts";
import type { PracticeSection } from "../../shared/practice.ts";

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A tiny number as 1,2·10⁻¹⁶ in Turkish and 1.2·10⁻¹⁶ in English (no DOM here: the unit tests build these questions). */
const sci = (v: number, lang: "tr" | "en"): string => {
  if (v === 0) return "0";
  const [m, e] = v.toExponential(1).split("e");
  const exp = String(Number(e))
    .replace(/\d/g, (c) => SUPERSCRIPT[Number(c)])
    .replace("-", "⁻");
  return `${lang === "tr" ? m.replace(".", ",") : m}·10${exp}`;
};

/** What the experiments need, loaded when the first one runs: the three models and the corpus's sentences. */
export interface AttLab {
  vocab: readonly string[];
  index: Map<string, number>;
  models: Record<"attention" | "uniform" | "nopos", Weights>;
  /** the main model's mean weights by distance (−6 … +6, then farther), heads × 14 */
  heads: readonly number[][];
  /** every sentence of the corpus with chapter 6's word numbers */
  rows: readonly Sentence[];
}

const R = String.raw;

/** "buna güçlü kolon [MASK] kiriş denir" as word numbers, and where the blank is. */
function zayif(L: AttLab): { ids: Int32Array; at: number; right: number } {
  const V = L.vocab.length;
  const words = ["buna", "güçlü", "kolon", "zayıf", "kiriş", "denir"];
  const ids = Int32Array.from(words, (w) => L.index.get(w) ?? V);
  const right = ids[3];
  ids[3] = V + 1;
  return { ids, at: 3, right };
}

function probabilities(w: Weights, ids: Int32Array, at: number): Float64Array {
  const z = scores(w, forward(w, ids).H, at * w.d);
  softmaxInPlace(z);
  return z;
}

const rankOf = (p: Float64Array, u: number): number => p.reduce((r, v) => r + (v > p[u] ? 1 : 0), 0);

/** The options with the first one (the right answer, as written) moved to place k, so answers do not all sit first. */
function place<T>(options: T[], k: number): T[] {
  const out = options.slice(1);
  out.splice(k, 0, options[0]);
  return out;
}

export function buildPractice(lab: () => Promise<AttLab>): PracticeSection[] {
  return [
    {
      id: "ax-limit",
      title: { tr: "Tek vektörün sınırı", en: "The limit of one vector" },
      intro: {
        tr: "6. bölümdeki word2vec iki tablo öğrenir. Burada giriş için merkez kelime tablosunu kullanırız. Cümlenin düz ortalaması her kelimeye aynı ağırlığı verir.",
        en: "Chapter 6's word2vec learns two tables. We use its centre word table as input. A plain sentence average gives every word the same weight.",
      },
      read: { tab: "theory", section: "a-limit" },
      questions: [
        {
          id: "a-one",
          kind: "choice",
          q: {
            tr: `6. bölümün word2vec modelindeki yalnızca merkez kelime (giriş) tablosunda "basınç" için kaç vektör var? (Kelime derlemde 448 kez geçiyor, 426 cümlede ve 15 dalın çoğunda.)`,
            en: `How many vectors represent "basınç" in just the input (centre word) table of chapter 6's word2vec? (The word occurs 448 times in the corpus, in 426 sentences and in most of the 15 branches.)`,
          },
          options: [
            { text: { tr: "Bir", en: "One" } },
            {
              text: { tr: "Geçtiği dal sayısı kadar", en: "As many as the branches it occurs in" },
              why: {
                tr: "word2vec dalları bilmez; yalnızca kelimenin kendisini.",
                en: "word2vec does not know about branches; only about the word itself.",
              },
            },
            {
              text: { tr: "Geçtiği cümle sayısı kadar (426)", en: "As many as its sentences (426)" },
              why: {
                tr: "Cümleye göre değişen vektör dikkatin işi; word2vec'in tablosunda her kelimenin tek satırı var.",
                en: "A vector that changes with the sentence is attention's job; word2vec's table has one row per word.",
              },
            },
            {
              text: { tr: "Anlamı kadar (iki)", en: "As many as its meanings (two)" },
              why: {
                tr: "Model anlamları saymaz; iki anlam tek vektörde karışır.",
                en: "The model does not count meanings; the two meanings mix in one vector.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: `Giriş tablosunda her kelimeye bir satır ayrılır. Bağlam tablosu ayrı tutulur. "basınç" betonarmede de hidrolikte de aynı vektör. Komşuları iki anlamı karıştırıyor ("çekme", "dayanımı" ve "durgun").`,
            en: `The input table has one row per word. The context table is separate. "basınç" has the same vector in concrete and in hydraulics. Its neighbours mix the two meanings ("çekme", "dayanımı" and "durgun").`,
          },
        },
        {
          id: "a-avg",
          kind: "number",
          q: {
            tr: R`Bir kelimenin bağlamı, cümlenin öbür kelimelerinin düz ortalamasıyla temsil ediliyor. Cümle 10 kelime. "ve" kelimesinin bu ortalamadaki ağırlığı kaçtır? (3 ondalık)`,
            en: R`A word's context is represented by the plain average of the sentence's other words. The sentence has 10 words. What is the weight of the word "ve" in this average? (3 decimals)`,
          },
          label: { tr: R`ağırlık \(=\)`, en: R`weight \(=\)` },
          answer: 1 / 9,
          tolerance: 0.0006,
          decimals: 3,
          compute: () => 1 / (10 - 1),
          hint: { tr: "Kelimenin kendisi ortalamaya girmez.", en: "The word itself is not in the average." },
          mistakes: [
            {
              value: 0.1,
              why: {
                tr: "Kelimenin kendisini de saydınız: öbür kelimeler 9 tane.",
                en: "You counted the word itself too: the other words are 9.",
              },
            },
          ],
          explain: {
            tr: R`\(1/(n-1) = 1/9 \approx 0{,}111\). "debi" gibi belirleyici bir kelime de aynı ağırlığı alır: düz ortalama hangi kelimenin önemli olduğunu bilmez.`,
            en: R`\(1/(n-1) = 1/9 \approx 0.111\). A telling word such as "debi" gets the same weight: the plain average does not know which word matters.`,
          },
        },
        {
          id: "a-order-lost",
          kind: "choice",
          q: {
            tr: "Kelime vektörlerinin düz ortalaması hangi bilgiyi tamamen kaybeder?",
            en: "Which information does the plain average of the word vectors lose entirely?",
          },
          options: place(
            [
              { text: { tr: "Kelimelerin sırası", en: "The order of the words" } },
              {
                text: { tr: "Cümlenin konusu", en: "The sentence's topic" },
                why: {
                  tr: "Konu kalır: Anlamlar sekmesinde düz ortalama 'basınç'ın dallarını %87 ayırıyor.",
                  en: "The topic stays: on the Meanings tab the plain average tells the branches of 'basınç' apart 87% of the time.",
                },
              },
              {
                text: { tr: "Hangi kelimelerin geçtiği", en: "Which words occur" },
                why: {
                  tr: "Ortalama her kelimenin vektörünü taşır; kelimeler kaybolmaz, yalnızca karışır.",
                  en: "The average carries every word's vector; the words are not lost, only mixed.",
                },
              },
              {
                text: { tr: "Hiçbir şey: toplam tersine çevrilebilir", en: "Nothing: a sum can be undone" },
                why: {
                  tr: "Toplamdan sırayı geri çıkaramazsınız: a + b = b + a.",
                  en: "You cannot get the order back from a sum: a + b = b + a.",
                },
              },
            ],
            2,
          ),
          answer: 2,
          explain: {
            tr: `Toplama sırayı umursamaz: "güçlü kolon zayıf kiriş" ile "zayıf kolon güçlü kiriş"in ortalaması aynıdır. Konu ise ortalamada kalır.`,
            en: `A sum does not care about order: "güçlü kolon zayıf kiriş" and "zayıf kolon güçlü kiriş" have the same average. The topic, though, stays in the average.`,
          },
        },
      ],
    },
    {
      id: "ax-dict",
      title: { tr: "Yumuşak sözlük", en: "A soft dictionary" },
      intro: {
        tr: "Dikkat bir sözlük gibi sorgu ile anahtarları karşılaştırır, ama tek bir değer yerine değerlerin softmax ağırlıklı ortalamasını döndürür.",
        en: "Like a dictionary, attention compares the query with the keys, but instead of one value it returns the softmax-weighted average of the values.",
      },
      read: { tab: "theory", section: "a-dict" },
      questions: [
        {
          id: "a-softmax",
          kind: "number",
          q: {
            tr: R`Üç anahtarın skorları 3, 1 ve 0. Softmax'ın ilk anahtara verdiği ağırlık nedir? (3 ondalık)`,
            en: R`The scores of three keys are 3, 1 and 0. What weight does the softmax give the first key? (3 decimals)`,
          },
          label: { tr: R`\(a_1 =\)`, en: R`\(a_1 =\)` },
          answer: Math.exp(3) / (Math.exp(3) + Math.exp(1) + 1),
          tolerance: 0.0006,
          decimals: 3,
          compute: () => Math.exp(3) / (Math.exp(3) + Math.exp(1) + Math.exp(0)),
          hint: { tr: R`\(a_1 = e^{3} / (e^{3} + e^{1} + e^{0})\)`, en: R`\(a_1 = e^{3} / (e^{3} + e^{1} + e^{0})\)` },
          mistakes: [
            {
              value: 0.75,
              why: {
                tr: "Skorları doğrudan toplama böldünüz (3/4): softmax önce üstel alır.",
                en: "You divided the scores by their sum (3/4): softmax takes the exponential first.",
              },
            },
          ],
          explain: {
            tr: R`\(e^3 = 20{,}09\), \(e^1 = 2{,}72\), \(e^0 = 1\): \(20{,}09 / 23{,}80 = 0{,}844\). Üstel, farkları büyütür: 3'e 1 skor, ağırlıkta 7,4'e 1.`,
            en: R`\(e^3 = 20.09\), \(e^1 = 2.72\), \(e^0 = 1\): \(20.09 / 23.80 = 0.844\). The exponential enlarges the gaps: scores of 3 to 1 become weights of 7.4 to 1.`,
          },
        },
        {
          id: "a-mix",
          kind: "number",
          q: {
            tr: R`Yumuşak sözlükte iki anahtar var: çelik (78,5 kN/m³) ağırlık 0,8 ve betonarme (25 kN/m³) ağırlık 0,2 alıyor. Sonuç kaç kN/m³?`,
            en: R`The soft dictionary has two keys: steel (78.5 kN/m³) gets weight 0.8 and reinforced concrete (25 kN/m³) weight 0.2. What is the result in kN/m³?`,
          },
          label: { tr: R`sonuç \(=\)`, en: R`result \(=\)` },
          answer: 67.8,
          tolerance: 0.05,
          compute: () => 0.8 * 78.5 + 0.2 * 25,
          hint: { tr: R`\(\sum_i a_i v_i\)`, en: R`\(\sum_i a_i v_i\)` },
          mistakes: [
            {
              value: 78.5,
              why: {
                tr: "Bu sert sözlüğün cevabı: en benzer anahtar her şeyi alır.",
                en: "That is the hard dictionary's answer: the most similar key takes everything.",
              },
            },
            {
              value: 51.75,
              why: {
                tr: "Bu düz ortalama (β = 0): ağırlıkları kullanmadınız.",
                en: "That is the plain average (β = 0): you did not use the weights.",
              },
            },
          ],
          explain: {
            tr: R`\(0{,}8 \cdot 78{,}5 + 0{,}2 \cdot 25 = 62{,}8 + 5 = 67{,}8\). Sonuç çeliğe yakın ama onun aynısı değil: yumuşak sözlük değerleri karıştırır.`,
            en: R`\(0.8 \cdot 78.5 + 0.2 \cdot 25 = 62.8 + 5 = 67.8\). The result is near steel but not steel itself: a soft dictionary mixes the values.`,
          },
        },
        {
          id: "a-beta",
          kind: "choice",
          q: {
            tr: "En yüksek benzerlik puanına tek bir anahtar sahipse β çok büyüdüğünde yumuşak sözlüğün çıktısı neye yaklaşır?",
            en: "If one key has the highest similarity score, what does the soft dictionary output approach as β grows very large?",
          },
          options: place(
            [
              {
                text: { tr: "En benzer anahtarın taşıdığı değere", en: "The value paired with the most similar key" },
              },
              {
                text: { tr: "Değerlerin aritmetik ortalamasına", en: "The arithmetic mean of the values" },
                why: { tr: "Bu β = 0'da olur: her anahtar eşit sayılır.", en: "That happens at β = 0: every key counts the same." },
              },
              {
                text: { tr: "Listedeki en büyük sayısal değere", en: "The largest numerical value in the list" },
                why: {
                  tr: "Ağırlık en benzer anahtara gider, en büyük değere değil.",
                  en: "The weight goes to the most similar key, not to the largest value.",
                },
              },
              {
                text: { tr: "Değerlerden bağımsız olarak sıfıra", en: "Zero regardless of the stored values" },
                why: { tr: "Ağırlıkların toplamı her β'da 1.", en: "The weights add up to 1 at every β." },
              },
            ],
            1,
          ),
          answer: 1,
          explain: {
            tr: "β skorları büyütür; softmax en büyük skora yaklaşık 1, öbürlerine yaklaşık 0 verir (argmax). β = 0'da bütün skorlar 0 olur ve ağırlıklar eşittir. Dikkat bu iki ucun arasında bir yerdedir; öğrenen ağ yerini kendisi bulur.",
            en: "β enlarges the scores; softmax gives the largest score about 1 and the others about 0 (argmax). At β = 0 all scores are 0 and the weights are equal. Attention sits between these two ends; a learning network finds its place by itself.",
          },
        },
      ],
    },
    {
      id: "ax-pool",
      title: { tr: "Dikkatle ortalama", en: "Averaging with attention" },
      intro: {
        tr: "Öğrenilen tek bir sorgu, bir cümlenin dalını bulurken hangi kelimenin daha çok sayılacağını seçer.",
        en: "A single learned query chooses which word counts more when the branch of a sentence is sought.",
      },
      read: { tab: "theory", section: "a-pool" },
      questions: [
        {
          id: "a-q0",
          kind: "choice",
          q: {
            tr: "Sorgu q sıfır vektörüyken dikkat kelimelere hangi ağırlıkları verir?",
            en: "While the query q is the zero vector, what weights does attention give the words?",
          },
          options: place(
            [
              { text: { tr: "Hepsine eşit: 1/n", en: "All the same: 1/n" } },
              {
                text: { tr: "Hepsine 0", en: "All 0" },
                why: {
                  tr: "Skorlar 0; softmax(0, …, 0) eşit ağırlıklar verir, sıfır değil.",
                  en: "The scores are 0; softmax(0, …, 0) gives equal weights, not zero.",
                },
              },
              {
                text: { tr: "İlk kelimeye 1", en: "1 to the first word" },
                why: { tr: "Softmax eşit skorlar arasında birini seçmez.", en: "Softmax does not pick one of equal scores." },
              },
              {
                text: { tr: "En uzun vektörlü kelimeye en çok", en: "The most to the word with the longest vector" },
                why: {
                  tr: "q = 0'da \\(q\\cdot x_i = 0\\): vektörün uzunluğu fark etmez.",
                  en: "At q = 0, \\(q\\cdot x_i = 0\\): the vector's length does not matter.",
                },
              },
            ],
            3,
          ),
          answer: 3,
          explain: {
            tr: "Bütün skorlar 0, softmax eşit ağırlık verir: dikkatli sınıflandırıcı düz ortalama olarak başlar ve eğitimde ondan uzaklaşır. İki model aynı yerden başladığı için kazanç doğrudan dikkatin kazancıdır.",
            en: "All scores are 0 and softmax gives equal weights: the attention classifier starts as the plain average and moves away from it in training. Since both models start from the same place, the gain is attention's alone.",
          },
        },
        {
          id: "a-pool-params",
          kind: "number",
          q: {
            tr: R`Dal sınıflandırıcısı: 50 boyutlu kelime vektörleri (sabit), öğrenilen sorgu q, 15 dal için W ve b. Kaç sayı öğrenilir?`,
            en: R`The branch classifier: 50-dimensional word vectors (fixed), a learned query q, W and b for 15 branches. How many numbers are learned?`,
          },
          label: { tr: "parametre sayısı =", en: "number of parameters =" },
          answer: 815,
          compute: () => 50 + 50 * 15 + 15,
          hint: { tr: "q: 50; W: 50 × 15; b: 15.", en: "q: 50; W: 50 × 15; b: 15." },
          mistakes: [
            {
              value: 765,
              why: { tr: "Bu düz ortalamalı sınıflandırıcı: q'yu unuttunuz.", en: "That is the plain-average classifier: you forgot q." },
            },
            { value: 800, why: { tr: "b'yi unuttunuz: her dalın bir sapması var.", en: "You forgot b: every branch has a bias." } },
          ],
          explain: {
            tr: "50 + 750 + 15 = 815. Dikkat düz ortalamaya yalnızca 50 sayı ekledi; doğruluk %60,6'dan %63,1'e çıktı.",
            en: "50 + 750 + 15 = 815. Attention added only 50 numbers to the plain average; accuracy rose from 60.6% to 63.1%.",
          },
        },
        {
          id: "a-pool-low",
          kind: "choice",
          q: {
            tr: "Eğitilen sorgu, aşağıdaki kelimelerden hangisine en az ağırlığı verir?",
            en: "To which of these words does the trained query give the least weight?",
          },
          options: place(
            [
              { text: { tr: "dolayısıyla", en: "dolayısıyla (therefore)" } },
              {
                text: { tr: "balast", en: "balast (ballast)" },
                why: {
                  tr: "Demiryolunu söyleyen bir terim: en çok ağırlık alanlardan.",
                  en: "A term that tells railways: among those that get the most weight.",
                },
              },
              {
                text: { tr: "hatıl", en: "hatıl (bond beam)" },
                why: {
                  tr: "Yığma yapıların terimi: en çok ağırlık alanlardan.",
                  en: "A term of masonry: among those that get the most weight.",
                },
              },
              {
                text: { tr: "muayene", en: "muayene (inspection)" },
                why: {
                  tr: "Çelik yapılarda kaynakların muayenesi: listenin başında.",
                  en: "The inspection of welds in steel structures: at the top of the list.",
                },
              },
            ],
            2,
          ),
          answer: 2,
          explain: {
            tr: "Genel kelimeler, bağlaçlar ve fiiller (dolayısıyla, denir, alır, geçer, ise) dalların çoğunda geçer, dal hakkında bir şey söylemez; sorgu onlara en az ağırlığı vermeyi öğrendi. Teori 3'ün demosu listeyi sayfada eğiterek bulur.",
            en: "General words, conjunctions and verbs (dolayısıyla, denir, alır, geçer, ise) occur in most branches and say nothing about the branch; the query learned to give them the least weight. The demo of Theory 3 finds the list by training on the page.",
          },
        },
      ],
    },
    {
      id: "ax-scale",
      title: { tr: "Ölçekli iç çarpım", en: "The scaled dot product" },
      intro: {
        tr: "Rastgele vektörlerin iç çarpımı boyutla büyür; √d'ye bölmek softmax'ı doymaktan korur.",
        en: "The dot product of random vectors grows with the dimension; dividing by √d keeps the softmax from saturating.",
      },
      read: { tab: "theory", section: "a-scale" },
      questions: [
        {
          id: "a-sd",
          kind: "number",
          q: {
            tr: R`q ve k'nin 64 bileşeni bağımsız, ortalaması 0, varyansı 1 rastgele sayılar. \(q\cdot k\)'nin standart sapması kaçtır?`,
            en: R`The 64 components of q and k are independent random numbers with mean 0 and variance 1. What is the standard deviation of \(q\cdot k\)?`,
          },
          label: { tr: "standart sapma =", en: "standard deviation =" },
          answer: 8,
          compute: () => Math.sqrt(64),
          hint: { tr: R`\(\mathrm{Var}(q\cdot k) = d\)`, en: R`\(\mathrm{Var}(q\cdot k) = d\)` },
          mistakes: [
            {
              value: 64,
              why: {
                tr: "Bu varyans; standart sapma onun karekökü.",
                en: "That is the variance; the standard deviation is its square root.",
              },
            },
            {
              value: 1,
              why: { tr: "Bu √d'ye bölündükten sonraki standart sapma.", en: "That is the standard deviation after dividing by √d." },
            },
          ],
          explain: {
            tr: R`Bağımsız 64 terimin her birinin varyansı 1: toplam 64, standart sapma \(\sqrt{64} = 8\). Skorlar 8 birim yayılınca softmax tek kelimeye kilitlenir; 8'e bölmek yayılmayı 1'e indirir.`,
            en: R`Each of the 64 independent terms has variance 1: 64 in all, a standard deviation of \(\sqrt{64} = 8\). When the scores spread by 8, the softmax locks onto one word; dividing by 8 brings the spread back to 1.`,
          },
        },
        {
          id: "a-root",
          kind: "number",
          q: {
            tr: R`Modelimizde \(d = 50\) ve iki başlık var. Bir başlığın skorları hangi sayıya bölünür?`,
            en: R`Our model has \(d = 50\) and two heads. By what number are one head's scores divided?`,
          },
          label: { tr: "bölen =", en: "divisor =" },
          answer: 5,
          tolerance: 0.01,
          compute: () => Math.sqrt(50 / 2),
          hint: { tr: "Her başlık d/2 sayıyla bakar.", en: "Every head looks with d/2 numbers." },
          mistakes: [
            {
              value: Math.sqrt(50),
              why: {
                tr: "√50: bütün vektörün boyutunu aldınız. Bir başlığın skoru 25 sayının iç çarpımı.",
                en: "√50: you took the whole vector's size. A head's score is a dot product of 25 numbers.",
              },
            },
            {
              value: 25,
              why: {
                tr: "Başlığın boyutu 25; skorlar onun kareköküne bölünür.",
                en: "The head's size is 25; the scores are divided by its square root.",
              },
            },
          ],
          explain: {
            tr: R`Başlık başına \(d_h = 50/2 = 25\) sayı; skorlar \(\sqrt{25} = 5\)'e bölünür.`,
            en: R`\(d_h = 50/2 = 25\) numbers per head; the scores are divided by \(\sqrt{25} = 5\).`,
          },
        },
        {
          id: "a-saturate",
          kind: "choice",
          q: {
            tr: "d büyükken skorlar √d'ye bölünmezse eğitimin başında ne olur?",
            en: "If the scores are not divided by √d at a large d, what happens at the start of training?",
          },
          options: place(
            [
              {
                text: { tr: "Ağırlık tek sözcükte yoğunlaşabilir", en: "Attention may concentrate on a single word" },
              },
              {
                text: { tr: "Ağırlıklar sözcüklere yaklaşık eşit dağılır", en: "Attention spreads nearly evenly across words" },
                why: {
                  tr: "Tersi: büyük skor farkları ağırlıkları keskinleştirir.",
                  en: "The opposite: large gaps between the scores sharpen the weights.",
                },
              },
              {
                text: {
                  tr: "Softmax ölçekten etkilenmediği için dağılım korunur",
                  en: "The distribution stays fixed because softmax ignores scale",
                },
                why: {
                  tr: "Softmax bir sabit eklemeye karşı bağımsız, çarpmaya karşı değil.",
                  en: "Softmax does not depend on adding a constant, but it does on multiplying.",
                },
              },
              {
                text: { tr: "Skorlar taşar ve hesap her adımda NaN verir", en: "The scores overflow and each step produces NaN" },
                why: {
                  tr: "Hesapta en büyük skor çıkarılır, taşma olmaz; sorun doyma.",
                  en: "In practice the largest score is subtracted, so nothing overflows; the problem is saturation.",
                },
              },
            ],
            1,
          ),
          answer: 1,
          explain: {
            tr: R`Softmax'ın türevi \(a_i(\delta_{ij} - a_j)\), bir ağırlık 1'e yaklaşınca her yerde 0'a yaklaşır. Teori 4'ün demosunda d = 512'de bölünmeden en büyük ağırlık ortalamada %97 dolayında.`,
            en: R`The softmax's derivative \(a_i(\delta_{ij} - a_j)\) gets close to 0 everywhere as one weight approaches 1. In the demo of Theory 4, at d = 512 undivided, the largest weight is about 97% on average.`,
          },
        },
      ],
    },
    {
      id: "ax-self",
      title: { tr: "Öz-dikkat", en: "Self-attention" },
      intro: {
        tr: "Her kelime üç rol oynar: sorar (q), cevaplar (k) ve verir (v). Sonuç bir dikkat matrisidir.",
        en: "Every word plays three roles: it asks (q), answers (k) and gives (v). The result is an attention matrix.",
      },
      read: { tab: "theory", section: "a-self" },
      questions: [
        {
          id: "a-cells",
          kind: "number",
          q: {
            tr: "6 kelimelik bir cümlede bir başlığın dikkat matrisinde kaç ağırlık vardır?",
            en: "How many weights does one head's attention matrix have for a sentence of 6 words?",
          },
          label: { tr: "ağırlık sayısı =", en: "number of weights =" },
          answer: 36,
          compute: () => 6 * 6,
          hint: { tr: "Her kelime her kelimeye bakar, kendisine de.", en: "Every word looks at every word, itself too." },
          mistakes: [
            {
              value: 30,
              why: {
                tr: "Kelime kendisine de bakar: köşegen de matriste.",
                en: "A word looks at itself too: the diagonal is in the matrix.",
              },
            },
            {
              value: 15,
              why: {
                tr: "Bu, sırasız çift sayısı; ama \\(a_{ij}\\) ile \\(a_{ji}\\) farklı.",
                en: "That is the number of unordered pairs; but \\(a_{ij}\\) and \\(a_{ji}\\) differ.",
              },
            },
          ],
          explain: {
            tr: "6 × 6 = 36: her satır bir kelimenin 6 kelimeye verdiği ağırlıklar. Matris simetrik değildir, köşegen de dahildir.",
            en: "6 × 6 = 36: every row is the weights one word gives the 6 words. The matrix is not symmetric and the diagonal is included.",
          },
        },
        {
          id: "a-rowsum",
          kind: "choice",
          q: {
            tr: "Dikkat matrisinin bir satırındaki ağırlıkların toplamı nedir?",
            en: "What do the weights in one row of the attention matrix add up to?",
          },
          options: place(
            [
              { text: { tr: "1", en: "1" } },
              {
                text: { tr: "n (kelime sayısı)", en: "n (the number of words)" },
                why: {
                  tr: "Satır bir softmax'ın çıktısı: olasılıklar gibi toplamı 1.",
                  en: "A row is the output of a softmax: like probabilities, it adds up to 1.",
                },
              },
              {
                text: { tr: "Sütunun toplamıyla aynı", en: "The same as the column's sum" },
                why: {
                  tr: "Sütunlar toplanmaz: bir kelimeye çok bakılabilir, hiç bakılmayabilir.",
                  en: "Columns do not add up: a word may be looked at a lot or not at all.",
                },
              },
              {
                text: { tr: "Kelimeye göre değişir", en: "It depends on the word" },
                why: { tr: "Her satırın toplamı softmax'tan dolayı 1.", en: "Because of the softmax, every row adds up to 1." },
              },
            ],
            3,
          ),
          answer: 3,
          explain: {
            tr: "Satır i, kelime i'nin nereye baktığı: softmax'ın ağırlıkları, toplamı 1.",
            en: "Row i is where word i looks: the softmax's weights, adding up to 1.",
          },
        },
        {
          id: "a-params4",
          kind: "number",
          q: {
            tr: R`\(W_Q, W_K, W_V, W_O\) her biri 50 × 50. Toplam kaç sayı?`,
            en: R`\(W_Q, W_K, W_V, W_O\) are 50 × 50 each. How many numbers in all?`,
          },
          label: { tr: "sayı =", en: "numbers =" },
          answer: 10000,
          compute: () => 4 * 50 * 50,
          hint: { tr: "Dört matris, her biri 2.500.", en: "Four matrices of 2,500 each." },
          mistakes: [
            {
              value: 7500,
              why: {
                tr: R`\(W_O\)'yu unuttunuz: başlıkların sonuçlarını karıştıran matris.`,
                en: R`You forgot \(W_O\): the matrix that mixes the heads' results.`,
              },
            },
            {
              value: 5000,
              why: {
                tr: "Başlık başına ayrı saydıysanız: başlıklar 50 sütunu paylaşır, sayı değişmez.",
                en: "If you counted per head: the heads share the 50 columns, the count does not change.",
              },
            },
          ],
          explain: {
            tr: "4 × 2.500 = 10.000. Modelin büyük kısmı kelime vektörleri: 6.777 × 50 = 338.850 sayı; dikkatin kendisi küçük.",
            en: "4 × 2,500 = 10,000. Most of the model is the word vectors: 6,777 × 50 = 338,850 numbers; attention itself is small.",
          },
        },
        {
          id: "a-sym",
          kind: "choice",
          q: { tr: R`Öz-dikkatte \(a_{ij} = a_{ji}\) midir?`, en: R`In self-attention, is \(a_{ij} = a_{ji}\)?` },
          options: place(
            [
              {
                text: { tr: "Genelde hayır, sorgu ve anahtar ayrı hesaplanır", en: "Usually no, queries and keys are computed separately" },
              },
              {
                text: { tr: "İç çarpım simetrik olduğu için evet", en: "Yes, because the dot product is symmetric" },
                why: {
                  tr: R`\(q_i\cdot k_j\) ile \(q_j\cdot k_i\) farklı vektörlerin çarpımı; üstelik softmax satır satır normalleştirir.`,
                  en: R`\(q_i\cdot k_j\) and \(q_j\cdot k_i\) multiply different vectors; and the softmax normalizes row by row.`,
                },
              },
              {
                text: { tr: "Yalnızca konum kodları kullanılırsa", en: "Only when the model uses position codes" },
                why: { tr: "Konum kodları simetriyi getirmez.", en: "Position codes do not bring symmetry." },
              },
              {
                text: { tr: "Yalnızca tek dikkat başlığı varsa", en: "Only when there is one attention head" },
                why: { tr: "Başlık sayısı simetriyi değiştirmez.", en: "The number of heads does not change symmetry." },
              },
            ],
            2,
          ),
          answer: 2,
          explain: {
            tr: `Teori 5'in demosunda "buna" "güçlü"ye %35 bakıyor, "güçlü" "buna"ya %11. İki ayrı soru: "zayıf"ın "kiriş"e bakması, "kiriş"in "zayıf"a bakmasıyla aynı değil.`,
            en: `In the demo of Theory 5 "buna" looks at "güçlü" 35%, "güçlü" at "buna" 11%. Two different questions: "zayıf" looking at "kiriş" is not "kiriş" looking at "zayıf".`,
          },
        },
      ],
    },
    {
      id: "ax-train",
      title: { tr: "Boşluk doldurma", en: "Filling blanks" },
      intro: {
        tr: "Dikkat ağırlıklarını kimse vermez: gizlenen kelimeyi tahmin etmenin kaybı ve geri yayılım öğretir.",
        en: "Nobody gives the attention weights: the loss of guessing the hidden word and backpropagation teach them.",
      },
      read: { tab: "theory", section: "a-train" },
      questions: [
        {
          id: "a-ln",
          kind: "number",
          q: {
            tr: R`Bir model 6.775 kelimenin her birine eşit olasılık veriyor. Bir boşluktaki kaybı \(-\ln p\) kaçtır? (2 ondalık)`,
            en: R`A model gives each of the 6,775 words the same probability. What is its loss \(-\ln p\) at a blank? (2 decimals)`,
          },
          label: { tr: R`\(-\ln p =\)`, en: R`\(-\ln p =\)` },
          answer: Math.log(6775),
          tolerance: 0.006,
          decimals: 2,
          compute: () => -Math.log(1 / 6775),
          hint: { tr: R`\(p = 1/6775\)`, en: R`\(p = 1/6775\)` },
          mistakes: [
            {
              value: Math.log10(6775),
              why: {
                tr: "Bu 10 tabanında logaritma; kayıp doğal logaritmayla.",
                en: "That is the base-10 logarithm; the loss uses the natural logarithm.",
              },
            },
            {
              value: Math.log2(6775),
              why: {
                tr: "Bu 2 tabanında (bit); kayıp doğal logaritmayla.",
                en: "That is base 2 (bits); the loss uses the natural logarithm.",
              },
            },
          ],
          explain: {
            tr: R`\(\ln 6775 = 8{,}82\). Sıklığı bilen model 7,62'ye, dikkat 6,07'ye iniyor: her 1 birimlik düşüş, doğru kelimenin olasılığının yaklaşık 2,7 katına çıkması demek.`,
            en: R`\(\ln 6775 = 8.82\). The model that knows the frequencies gets down to 7.62, attention to 6.07: every drop of 1 means the right word's probability rose about 2.7 times.`,
          },
        },
        {
          id: "a-blanks",
          kind: "number",
          q: {
            tr: "Bir cümlenin sözlükte olan 11 kelimesi var. Bilinen kelimelerin %15'i (en yakın tam sayıya yuvarlanarak, en az 1) gizleniyor. Kaç boşluk?",
            en: "A sentence has 11 words in the vocabulary. 15% of the known words (rounded to the nearest whole number, at least 1) are hidden. How many blanks?",
          },
          label: { tr: "boşluk =", en: "blanks =" },
          answer: 2,
          compute: () => Math.max(1, Math.floor(0.15 * 11 + 0.5)),
          hint: { tr: "0,15 × 11 = 1,65.", en: "0.15 × 11 = 1.65." },
          mistakes: [
            {
              value: 1,
              why: {
                tr: "Aşağı yuvarladınız; 1,65'in en yakın tam sayısı 2.",
                en: "You rounded down; the whole number nearest 1.65 is 2.",
              },
            },
          ],
          explain: {
            tr: "1,65 → 2. Dosya yuvarlamayı floor(x + 0,5) ile açıkça yazar: Python'un round()'u ile JavaScript'in Math.round()'u yarımları farklı yuvarlar, ama sayfa ile Python aynı boşlukları seçmeli.",
            en: "1.65 → 2. The file writes the rounding out as floor(x + 0.5): Python's round() and JavaScript's Math.round() round halves differently, but the page and Python must choose the same blanks.",
          },
        },
        {
          id: "a-learn",
          kind: "choice",
          q: { tr: "Modelimizde dikkat ağırlıkları nasıl öğrenilir?", en: "How are the attention weights learned in our model?" },
          options: place(
            [
              {
                text: {
                  tr: "Boşluk doldurma kaybından W_Q ve W_K’ya gradyan taşıyarak",
                  en: "By propagating gradients from the masked-word loss to W_Q and W_K",
                },
              },
              {
                text: { tr: "Her sözcük için insanın verdiği önem etiketlerinden", en: "From human importance labels for each word" },
                why: {
                  tr: "Kimse ağırlık etiketlemez; görev yalnızca gizlenen kelime.",
                  en: "Nobody labels weights; the only task is the hidden word.",
                },
              },
              {
                text: {
                  tr: "Önceki bölümün word2vec ağırlıklarını kopyalayarak",
                  en: "By copying the word2vec weights from the previous chapter",
                },
                why: {
                  tr: "Kelime vektörleri oradan başlar, dikkat matrisleri değil.",
                  en: "The word vectors start from there, not the attention matrices.",
                },
              },
              {
                text: { tr: "Derlemdeki sözcük sıklıklarını sayarak", en: "By counting word frequencies in the corpus" },
                why: { tr: "Sıklık yalnızca çıktının sapmasının başlangıcı.", en: "Frequency is only where the output's bias starts." },
              },
            ],
            1,
          ),
          answer: 1,
          explain: {
            tr: "Boşluğu doldurmaya yarayan kelimeye bakmak kaybı düşürür; geri yayılım bunu W_Q ve W_K matrislerine taşır. Başlıkların uzaklıkları (biri yakın, biri daha geniş) bu yüzden kendiliğinden ortaya çıkar.",
            en: "Looking at the word that helps fill the blank lowers the loss; backpropagation carries that to W_Q and W_K. That is why the heads' distances (one near, one wider) come about by themselves.",
          },
        },
      ],
    },
    {
      id: "ax-order",
      title: { tr: "Sıra ve konum", en: "Order and position" },
      intro: {
        tr: "Öz-dikkat sırayı görmez; konum kodları ekler.",
        en: "Self-attention does not see the order; position codes add it.",
      },
      read: { tab: "theory", section: "a-order" },
      questions: [
        {
          id: "a-shuffle",
          kind: "choice",
          q: {
            tr: "Konum kodu olmayan modelde “güçlü kolon [MASK] kiriş” ve “kiriş [MASK] kolon güçlü” için [MASK] olasılıklarını karşılaştırın. Yuvarlama hatalarını yok sayarsak dağılımlar nasıldır?",
            en: "Compare the [MASK] probabilities for “güçlü kolon [MASK] kiriş” and “kiriş [MASK] kolon güçlü” in a model without position codes. Ignoring roundoff, how do the distributions compare?",
          },
          options: place(
            [
              { text: { tr: "Birbirine eşit", en: "Exactly equal" } },
              {
                text: { tr: "Biraz farklı", en: "A little different" },
                why: {
                  tr: "Skorlar ve değerler yalnızca vektörlerden gelir; sıra hiçbir yere girmez.",
                  en: "The scores and values come from the vectors alone; the order enters nowhere.",
                },
              },
              {
                text: { tr: "Tamamen farklı", en: "Entirely different" },
                why: { tr: "Bu, konumlu modelde olabilir.", en: "That can happen in the model with positions." },
              },
              {
                text: { tr: "Tersine dönmüş", en: "Reversed" },
                why: { tr: "Softmax ve toplam sıraya bakmaz.", en: "The softmax and the sum do not look at the order." },
              },
            ],
            3,
          ),
          answer: 3,
          explain: {
            tr: R`Matematik sekmesindeki ispat: \(H(\Pi X) = \Pi H(X)\). Teori 7'nin demosunda karıştırınca konumsuz modelin olasılıkları \(10^{-16}\) mertebesinde değişiyor: yalnızca toplamların sırası.`,
            en: R`The proof on the Math tab: \(H(\Pi X) = \Pi H(X)\). In the demo of Theory 7, shuffling changes the probabilities of the model without positions by around \(10^{-16}\): only the order of the sums.`,
          },
        },
        {
          id: "a-freq",
          kind: "number",
          q: {
            tr: "Sinüs konum kodları d = 50 sayıdan oluşuyor. Kaç farklı frekans (dalga) var?",
            en: "The sine position codes have d = 50 numbers. How many different frequencies (waves) are there?",
          },
          label: { tr: "frekans =", en: "frequencies =" },
          answer: 25,
          compute: () => 50 / 2,
          hint: {
            tr: "Her frekans iki sayı verir: bir sinüs ve bir kosinüs.",
            en: "Every frequency gives two numbers: a sine and a cosine.",
          },
          mistakes: [
            {
              value: 50,
              why: {
                tr: "Sinüs ve kosinüs aynı frekansı paylaşır: çiftler halinde.",
                en: "The sine and the cosine share one frequency: they come in pairs.",
              },
            },
          ],
          explain: {
            tr: R`\(\omega_i = 10000^{-2i/d}\), \(i = 0 \dots 24\): 25 frekans, her biri bir (sin, cos) çifti. En hızlısı her 6,3 kelimede bir döner, en yavaşı on binlerce kelimede.`,
            en: R`\(\omega_i = 10000^{-2i/d}\), \(i = 0 \dots 24\): 25 frequencies, each a (sin, cos) pair. The fastest turns once every 6.3 words, the slowest over tens of thousands of words.`,
          },
        },
        {
          id: "a-gain",
          kind: "choice",
          q: {
            tr: "Test boşluklarında konum kodları ilk beş isabeti ne kadar değiştirdi?",
            en: "How much did the position codes change top-5 on the test blanks?",
          },
          options: place(
            [
              { text: { tr: "%15,9'dan %19,8'e", en: "From 15.9% to 19.8%" } },
              {
                text: { tr: "Değiştirmedi", en: "Not at all" },
                why: {
                  tr: "Ölçüldü: konum kodları en büyük farkı yapan şey.",
                  en: "Measured: the position codes are what makes the biggest difference.",
                },
              },
              {
                text: { tr: "%9,4'ten %19,8'e", en: "From 9.4% to 19.8%" },
                why: {
                  tr: "%9,4 yalnızca sıklık; konumsuz dikkat %15,9.",
                  en: "9.4% is frequency alone; attention without positions is 15.9%.",
                },
              },
              {
                text: { tr: "Düşürdü", en: "It lowered it" },
                why: { tr: "Konumsuz model daha kötü.", en: "The model without positions is worse." },
              },
            ],
            2,
          ),
          answer: 2,
          explain: {
            tr: "İki koşuda da dikkat ağırlıkları öğrenilirken konum kodlarını eklemek ilk beş isabeti %15,9'dan %19,8'e çıkarır (konum açıkken eşit ağırlıktan öğrenilen dikkate geçiş ise %15,3'ten %19,8'e taşır). Kayıpta konumsuz model konumluya yakın olsa da (6,13'e 6,07) doğru kelimeyi öne koymak için sıra bilgisi gerekir.",
            en: "With learned attention weights in both runs, adding position codes lifts top-5 from 15.9% to 19.8% (while keeping positions on and switching from equal to learned weights lifts it from 15.3% to 19.8%). Even though loss looks close (6.13 vs 6.07), word order is needed to rank the right word at the top.",
          },
        },
      ],
    },
    {
      id: "ax-heads",
      title: { tr: "Başlıklar, anlam ve maliyet", en: "Heads, meaning and cost" },
      intro: {
        tr: "Başlıklar farklı yerlere bakar; çıktı bağlamdaki anlamdır; her çift bir maliyet getirir.",
        en: "The heads look at different places; the output is the meaning in context; every pair has a cost.",
      },
      read: { tab: "theory", section: "a-heads" },
      questions: [
        {
          id: "a-pairs",
          kind: "number",
          q: {
            tr: "512 kelimelik bir metinde bir başlık kaç ağırlık hesaplar?",
            en: "How many weights does one head compute for a text of 512 words?",
          },
          label: { tr: "ağırlık =", en: "weights =" },
          answer: 262144,
          compute: () => 512 * 512,
          hint: { tr: "Her kelime her kelimeye bakar.", en: "Every word looks at every word." },
          mistakes: [
            {
              value: 512,
              why: {
                tr: "Kelime başına bir ağırlık değil: kelime başına bir satır, satırda 512 ağırlık.",
                en: "Not one weight per word: one row per word, 512 weights per row.",
              },
            },
            {
              value: 131072,
              why: {
                tr: "Yarısını aldınız; ama \\(a_{ij} \\ne a_{ji}\\), ikisi de hesaplanır.",
                en: "You took half; but \\(a_{ij} \\ne a_{ji}\\), both are computed.",
              },
            },
          ],
          explain: {
            tr: "512² = 262.144. Uzunluk iki katına çıkınca iş dört katına çıkar: uzun metinler için daha az çifte bakan dikkat türleri bu yüzden geliştirildi.",
            en: "512² = 262,144. Twice the length, four times the work: that is why kinds of attention that look at fewer pairs were developed for long texts.",
          },
        },
        {
          id: "a-heads-params",
          kind: "choice",
          q: {
            tr: "Başlık sayısını 2'den 5'e çıkarırsanız (d = 50 aynı) parametre sayısı ne olur?",
            en: "If you raise the number of heads from 2 to 5 (d = 50 the same), what happens to the number of parameters?",
          },
          options: place(
            [
              { text: { tr: "Değişmez", en: "It does not change" } },
              {
                text: { tr: "2,5 katına çıkar", en: "It grows 2.5 times" },
                why: { tr: "Başlıklar d sayıyı paylaşır: 2 × 25 ya da 5 × 10.", en: "The heads share the d numbers: 2 × 25 or 5 × 10." },
              },
              { text: { tr: "Azalır", en: "It falls" }, why: { tr: "Matrislerin boyu d × d kalır.", en: "The matrices stay d × d." } },
              {
                text: { tr: "Kelime vektörleri 5 katına çıkar", en: "The word vectors grow 5 times" },
                why: { tr: "Kelime vektörleri başlıklardan bağımsız.", en: "The word vectors do not depend on the heads." },
              },
            ],
            1,
          ),
          answer: 1,
          explain: {
            tr: "Başlıklar 50 sütunu paylaşır: 2 başlıkta 25'er, 5 başlıkta 10'ar. Ön denemede 5 başlık 2 başlıktan iyi değildi (ilk beşte ikisi de %19,9).",
            en: "The heads share the 50 columns: 25 each with 2 heads, 10 each with 5. In the pilot 5 heads were no better than 2 (19.9% top-5 for both).",
          },
        },
        {
          id: "a-explain",
          kind: "choice",
          q: {
            tr: "Bir kelimenin dikkat ağırlığı yüksekse, modelin tahminini o kelime mi belirlemiştir?",
            en: "If a word's attention weight is high, did that word decide the model's guess?",
          },
          options: [
            { text: { tr: "Hayır, tek başına ağırlık bunu göstermez", en: "No, the weight alone cannot establish that" } },
            {
              text: { tr: "Evet, en yüksek ağırlık tahmini belirler", en: "Yes, the largest weight determines the prediction" },
              why: {
                tr: "Ağırlık, değerin ne kadar karıştığını söyler; değerin tahmine katkısını ve öbür yolları (artık bağlantı, öbür başlık) söylemez.",
                en: "A weight says how much of a value is mixed in; not how much the value adds to the guess, nor the other paths (the residual connection, the other head).",
              },
            },
            {
              text: { tr: "Yalnızca ilk başlıktaki ağırlık için geçerlidir", en: "Only the weight in the first head qualifies" },
              why: {
                tr: "Başlık fark etmez: ağırlık her başlıkta aynı şeyi söyler.",
                en: "The head does not matter: the weight says the same thing in every head.",
              },
            },
            {
              text: { tr: "Evet, ağırlık %50’nin üzerindeyse", en: "Yes, if the weight is above 50%" },
              why: {
                tr: "Bir eşik bunu kanıtlamaz; kelimeyi gizleyip tahminin değişimine bakmak daha doğrudan bir sınama.",
                en: "No threshold proves it; hiding the word and watching the guess change is a more direct test.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Jain ve Wallace (2019) farklı ağırlıklarla aynı tahmini veren modeller gösterdi. Bir kelimenin etkisini görmek için onu gizleyip tahminin nasıl değiştiğine bakın: Dikkat haritası sekmesinde deneyebilirsiniz.",
            en: "Jain and Wallace (2019) showed models that give the same guess with different weights. To see a word's effect, hide it and watch how the guess changes: you can try it on the Attention map tab.",
          },
        },
      ],
    },
    {
      id: "ax-lab",
      title: { tr: "Deneyler: eğitilmiş modellerle", en: "Experiments with the trained models" },
      intro: {
        tr: "Önce tahmin edin, sonra sayfadaki modeller çalışsın. İlk deney üç modeli yükler (birkaç saniye).",
        en: "Guess first, then let the page's models run. The first experiment loads the three models (a few seconds).",
      },
      read: { tab: "attend" },
      questions: [
        {
          id: "x-zayif",
          kind: "model",
          q: {
            tr: `Ana model "buna güçlü kolon [MASK] kiriş denir" cümlesinde boşluğa ilk olarak hangi kelimeyi koyar?`,
            en: `Which word does the main model put first in the blank of "buna güçlü kolon [MASK] kiriş denir"?`,
          },
          options: [
            { tr: "zayıf", en: "zayıf (weak)" },
            { tr: "kolon", en: "kolon (column)" },
            { tr: "kiriş", en: "kiriş (beam)" },
            { tr: "ve", en: "ve (and)" },
          ],
          answer: 0,
          run: async () => {
            const L = await lab();
            const { ids, at, right } = zayif(L);
            const p = probabilities(L.models.attention, ids, at);
            let best = 0;
            for (let u = 1; u < p.length; u++) if (p[u] > p[best]) best = u;
            const options = ["zayıf", "kolon", "kiriş", "ve"];
            const k = options.indexOf(L.vocab[best]);
            return { answer: k < 0 ? 3 : k, values: [Math.round(p[best] * 1000), Math.round(p[right] * 1000)] };
          },
          describe: ([best, right]) => ({
            tr: `İlk tahminin olasılığı %${(best / 10).toFixed(1).replace(".", ",")}; "zayıf"ın %${(right / 10).toFixed(1).replace(".", ",")}.`,
            en: `The first guess's probability is ${(best / 10).toFixed(1)}%; that of "zayıf" ${(right / 10).toFixed(1)}%.`,
          }),
          tryIt: { tab: "attend" },
          explain: {
            tr: `"güçlü kolon … kiriş": model karşıtı buluyor. [MASK] iki başlıkta da en çok kiriş ve kolona bakıyor; konum kodları "güçlü"nün kolondan önce geldiğini söylüyor. Olasılık yalnızca %9,6: model emin değil ama doğru kelimeyi öne koyuyor.`,
            en: `"güçlü kolon … kiriş": the model finds the opposite. In both heads [MASK] looks most at kiriş and kolon; the position codes say that "güçlü" comes before kolon. The probability is only 9.6%: the model is not sure, but it puts the right word first.`,
          },
        },
        {
          id: "x-uniform",
          kind: "model",
          q: {
            tr: `Aynı cümlede eşit ağırlıklı model "zayıf"ı kaçıncı sıraya koyar?`,
            en: `In the same sentence, where does the same-weight model rank "zayıf"?`,
          },
          options: [
            { tr: "1.", en: "1st" },
            { tr: "2.–5.", en: "2nd–5th" },
            { tr: "6.–20.", en: "6th–20th" },
            { tr: "20'den sonra", en: "after the 20th" },
          ],
          answer: 1,
          run: async () => {
            const L = await lab();
            const { ids, at, right } = zayif(L);
            const r = rankOf(probabilities(L.models.uniform, ids, at), right) + 1;
            return { answer: r === 1 ? 0 : r <= 5 ? 1 : r <= 20 ? 2 : 3, values: [r] };
          },
          describe: ([r]) => ({ tr: `"zayıf" ${r}. sırada.`, en: `"zayıf" is ranked ${r}.` }),
          tryIt: { tab: "attend" },
          explain: {
            tr: `Eşit ağırlık "kiriş"i ve "kolon"u öne koyuyor: cümlenin konusu doğru ama hangi kelimenin nerede olduğunu bilmiyor. "zayıf" 5. sırada, ilk beşin sonunda.`,
            en: `The same weight puts "kiriş" and "kolon" first: it has the sentence's topic right but does not know which word is where. "zayıf" is 5th, at the end of the first five.`,
          },
        },
        {
          id: "x-perm",
          kind: "model",
          q: {
            tr: `Konumsuz modelde "buna güçlü kolon [MASK] kiriş denir"in kelimeleri karıştırılıyor. [MASK]'ın olasılıkları en çok ne kadar değişir?`,
            en: `In the model without positions, the words of "buna güçlü kolon [MASK] kiriş denir" are shuffled. How much do the probabilities of [MASK] change at most?`,
          },
          options: [
            { tr: "Milyarda birden az: yalnızca yuvarlama", en: "Less than a billionth: rounding only" },
            { tr: "Binde bir dolayında", en: "About a thousandth" },
            { tr: "Yüzde birkaç", en: "A few per cent" },
            { tr: "Tamamen değişir", en: "They change entirely" },
          ],
          answer: 0,
          run: async () => {
            const L = await lab();
            const { ids, at } = zayif(L);
            const order = [...shuffled(ids.length, new Rand(3))];
            const x = Int32Array.from(order, (i) => ids[i]);
            const a = probabilities(L.models.nopos, ids, at);
            const b = probabilities(L.models.nopos, x, order.indexOf(at));
            let m = 0;
            for (let u = 0; u < a.length; u++) m = Math.max(m, Math.abs(a[u] - b[u]));
            return { answer: m < 1e-9 ? 0 : m < 0.005 ? 1 : m < 0.2 ? 2 : 3, values: [m] };
          },
          describe: ([m]) => ({ tr: `En büyük değişim: ${sci(m, "tr")}.`, en: `The largest change: ${sci(m, "en")}.` }),
          tryIt: { tab: "theory", section: "a-order" },
          explain: {
            tr: "Konumsuz model için cümle bir kelime kümesidir. Değişim yalnızca kayan noktalı toplamların sırasından: \\(10^{-16}\\) mertebesinde.",
            en: "To the model without positions, a sentence is a set of words. The change comes only from the order of the floating-point sums: around \\(10^{-16}\\).",
          },
        },
        {
          id: "x-head0",
          kind: "model",
          q: {
            tr: "Ana modelin 0. başlığı test cümlelerinde ortalamada en çok nereye bakar?",
            en: "On the test sentences, where does the main model's head 0 look most on average?",
          },
          options: [
            { tr: "Kelimenin kendisine", en: "At the word itself" },
            { tr: "Bir önceki kelimeye", en: "At the word before" },
            { tr: "Bir sonraki kelimeye", en: "At the word after" },
            { tr: "6 kelimeden uzaklara", en: "At words more than 6 away" },
          ],
          answer: 0,
          run: async () => {
            const L = await lab();
            const row = L.heads[0];
            const reach = (row.length - 2) / 2;
            const cands = [row[reach], row[reach - 1], row[reach + 1], row[row.length - 1]];
            const k = cands.indexOf(Math.max(...cands));
            return { answer: k, values: cands.map((v) => Math.round(v * 1000)) };
          },
          describe: ([self, before, after, far]) => ({
            tr: `Kendisi %${Math.round(self / 10)}, önceki %${Math.round(before / 10)}, sonraki %${Math.round(after / 10)}, 6'dan uzak %${Math.round(far / 10)}.`,
            en: `Itself ${Math.round(self / 10)}%, the one before ${Math.round(before / 10)}%, the one after ${Math.round(after / 10)}%, beyond 6 ${Math.round(far / 10)}%.`,
          }),
          tryIt: { tab: "attend" },
          explain: {
            tr: "0. başlık kelimenin kendisine ve iki komşusuna bakıyor; 1. başlık daha geniş bakıyor. Kimse bu görevleri vermedi: boşluk doldurmak ikisini de ödüllendirdi.",
            en: "Head 0 looks at the word itself and its two neighbours; head 1 looks wider. Nobody gave these jobs: filling blanks rewarded both.",
          },
        },
        {
          id: "x-basinc",
          kind: "model",
          q: {
            tr: `"basınç" en kalabalık üç dalında 236 kez geçiyor. Kelime gizliyken her geçişin h vektörüne başka bir cümleden en yakın geçiş ne sıklıkla aynı daldan? (Hep en kalabalık dalı söylemek %39 verir.)`,
            en: `"basınç" occurs 236 times in its three largest branches. With the word hidden, how often is the occurrence of another sentence nearest each h vector from the same branch? (Always saying the largest branch gives 39%.)`,
          },
          options: [
            { tr: "%50'den az", en: "Less than 50%" },
            { tr: "%50–70", en: "50–70%" },
            { tr: "%70–90", en: "70–90%" },
            { tr: "%90'dan çok", en: "More than 90%" },
          ],
          answer: 2,
          run: async () => {
            const L = await lab();
            const all = occurrences(L.rows, "basınç");
            const by = new Map<string, number>();
            for (const o of all) by.set(o.row.branch, (by.get(o.row.branch) ?? 0) + 1);
            const top = [...by.entries()]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([b]) => b);
            const found = all.filter((o) => top.includes(o.row.branch));
            const w = L.models.attention;
            const share = nearestSameGroup(
              contextVectors(w, found, true),
              found.length,
              w.d,
              found.map((o) => o.row.branch),
              found.map((o) => o.row),
            ).share;
            return {
              answer: share < 0.5 ? 0 : share < 0.7 ? 1 : share < 0.9 ? 2 : 3,
              values: [Math.round(share * 1000), new Set(found.map((o) => o.row)).size],
            };
          },
          describe: ([share, n]) => ({
            tr: `${n} cümlede %${Math.round(share / 10)}.`,
            en: `${Math.round(share / 10)}% in ${n} sentences.`,
          }),
          tryIt: { tab: "senses" },
          explain: {
            tr: "Bağlam anlamı ayırıyor: %80, tahminin çok üstünde. Ama dürüst not: öbür kelimelerin düz ortalaması %87. Konuyu ayırmaya ortalama yetiyor; dikkatin vektörü boşluğa ne gelebileceğini taşıyor.",
            en: "The context tells the meanings apart: 80%, far above the guess. But an honest note: the plain average of the other words gives 87%. The average is enough to tell the topic; attention's vector carries what can stand in the blank.",
          },
        },
      ],
    },
  ];
}
