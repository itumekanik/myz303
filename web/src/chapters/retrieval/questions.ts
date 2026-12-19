/**
 * Chapter 11, Practice tab: 10 scored interactive questions covering the 4-stage RAG failure ladder,
 * BM25 saturation, Hybrid RRF math, retrieval k vs decoding top-k, context budgets, evidence-first
 * threshold/margin gates, two-stage Bi-Encoder + Cross-Encoder pipelines, and limits of verification.
 */
import type { PracticeSection } from "../../shared/practice.ts";

const R = String.raw;

export function buildRetrievalPractice(): PracticeSection[] {
  return [
    {
      id: "rrq-why",
      title: { tr: "Açık kitap sınavı ve 4 aşamalı hata merdiveni", en: "Open-book exam & the 4-stage failure ladder" },
      intro: {
        tr: "RAG ne zaman ağırlık güncellemeye tercih edilir ve yanlış bir cevapta sorun hangi aşamada aranır?",
        en: "When should RAG replace fine-tuning, and how do we localize a wrong RAG reply?",
      },
      read: { tab: "theory", section: "rr-why-rag" },
      questions: [
        {
          id: "rag-ladder",
          kind: "choice",
          q: {
            tr: "Bir RAG sistemi “K-17 ikinci ölçümü kaç mm?” sorusuna yanlış cevap verdi. Aynı modele doğru ölçüm fişini (P1) doğrudan verdiğinizde cevap anında “18 mm” olarak düzeldi. 4 aşamalı hata merdivenine göre sorun kesinlikle hangi aşamadadır?",
            en: "A RAG pipeline answered “What was K-17’s second reading?” incorrectly. When you paste the measurement slip (P1) directly into the prompt, the exact same model immediately answers “18 mm”. On the 4-stage failure ladder, where is the bottleneck?",
          },
          options: [
            {
              text: {
                tr: "Modelin ön eğitim ağırlıkları yetersizdir; yeniden eğitilmelidir",
                en: "Pretraining weights are inadequate; retrain the model",
              },
              why: {
                tr: "Doğru pasaj verildiğinde aynı sabit ağırlıklar doğru cevabı ürettiğine göre sorun ağırlıklarda değildir.",
                en: "The same frozen weights answered correctly once P1 was shown, so weights are not the culprit.",
              },
            },
            {
              text: {
                tr: "Arama veya bağlam bütçesi aşamasındadır (P1 korpusta var, ama isteme ulaşmadı)",
                en: "Retrieval or context budget (P1 exists in the corpus, yet never reached the prompt)",
              },
            },
            {
              text: { tr: "Ölçüm fişi korpusta hiç kayıtlı değildir", en: "The measurement slip is missing from the corpus" },
              why: {
                tr: "P1'i korpustan alıp verebildiğimize göre belge korpusta mevcuttur.",
                en: "P1 already exists — the problem was getting it into the top-k prompt window.",
              },
            },
            {
              text: { tr: "Sıcaklık (temperature) ayarı çok düşüktür", en: "Temperature is set too low" },
              why: {
                tr: "Düşük sıcaklık olgusal sorularda yararlıdır; burada eksik olan doğru kanıt pasajıydı.",
                en: "Low temperature helps factual extraction; the missing piece was the right source passage.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Doğru kaynak doğrudan verildiğinde cevabın düzelmesi, GPT'nin metni okuyabildiğini ama arama (ilk k) veya bağlam bütçesinin P1'i dışarıda bıraktığını kanıtlar.",
            en: "Immediate recovery under gold context proves the generator can read P1, localizing the fault to retrieval or context-budget truncation.",
          },
        },
        {
          id: "rag-vs-sft",
          kind: "choice",
          q: {
            tr: "Her gün yeni saha ölçüm fişlerinin eklendiği ve yönetmelik maddelerinin kaynak gösterilerek yanıtlanması gereken bir mühendislik asistanında neden SFT yerine RAG seçilir?",
            en: "Why choose RAG over SFT for an engineering assistant that receives daily field measurements and must cite exact clauses?",
          },
          options: [
            {
              text: { tr: "RAG modelin parametre sayısını 10 kat büyütür", en: "RAG multiplies the model's parameter count by 10×" },
              why: {
                tr: "RAG model ağırlıklarına ve boyutuna hiç dokunmaz.",
                en: "RAG leaves model weights and parameter count completely untouched.",
              },
            },
            {
              text: {
                tr: "RAG nedensel maskeyi kaldırıp GPT'yi BERT'e çevirir",
                en: "RAG removes the causal mask and turns GPT into BERT",
              },
              why: {
                tr: "Üretici GPT mimarisi aynı kalır; yalnızca dış belgeler isteme eklenir.",
                en: "The generator architecture stays identical; external passages are placed in the prompt.",
              },
            },
            {
              text: {
                tr: "Ağırlıkları yeniden eğitmeden belge dizini anında güncellenebilir ve her cevap gerçek bir kaynağa dayandırılabilir",
                en: "The document index updates immediately without retraining weights, and every answer can cite a verifiable source",
              },
            },
            {
              text: { tr: "SFT yalnızca İngilizce metinlerde çalışır", en: "SFT only works on English text" },
              why: {
                tr: "Bölüm 9'da Türkçe SFT sohbet modelini doğrudan çalıştırdık; fark taze ve denetlenebilir bilgi gereksinimidir.",
                en: "Chapter 9 trained a Turkish SFT model; the real difference is fresh, auditable knowledge.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "SFT üslup ve soru–cevap biçimini öğretir; her gün değişen kayıtlar ve kanıt zorunluluğu için ağırlıkları sabit tutup dizini güncelleyen RAG gerekir.",
            en: "SFT shapes tone and Q&A format; fast-changing records and mandatory citations call for RAG with frozen weights and a live index.",
          },
        },
      ],
    },
    {
      id: "rrq-search",
      title: { tr: "BM25 doygunluğu ve Hibrit RRF hesabı", en: "BM25 saturation & Hybrid RRF math" },
      intro: {
        tr: "BM25 tekrar eden terimleri nasıl sınırlar ve RRF iki sıralamayı nasıl birleştirir?",
        en: "How does BM25 cap repeated words, and how does RRF merge two ranked lists?",
      },
      read: { tab: "theory", section: "rr-search" },
      questions: [
        {
          id: "rag-bm25-sat",
          kind: "number",
          q: {
            tr: "Ortalama uzunlukta bir belgede (|d| = avgdl) BM25 doygunluk parametresi k₁ = 1 olsun. Bir sorgu terimi belgede f = 3 kez geçtiğinde BM25 terim sıklığı çarpanı f(k₁ + 1) / (f + k₁) kaç olur? (1 ondalık)",
            en: "In an average-length document (|d| = avgdl) with BM25 parameter k₁ = 1, a query term occurs f = 3 times. What is the BM25 TF factor f(k₁ + 1) / (f + k₁)? (1 decimal)",
          },
          label: { tr: "BM25 TF çarpanı =", en: "BM25 TF factor =" },
          answer: 1.5,
          tolerance: 0.01,
          decimals: 1,
          hint: { tr: "3 × (1 + 1) / (3 + 1) = 6 / 4.", en: "3 × (1 + 1) / (3 + 1) = 6 / 4." },
          mistakes: [
            {
              value: 3,
              why: {
                tr: "3 ham terim sıklığıdır (doygunluksuz TF-IDF); BM25'te 3×(1+1)/(3+1) = 1,5 olur.",
                en: "3 is raw unsaturated TF; BM25 gives 3×(1+1)/(3+1) = 1.5.",
              },
            },
            {
              value: 2,
              why: {
                tr: "k₁ + 1 = 2, f → ∞ iken ulaşılan üst sınırdır; f = 3 için 6 / 4 = 1,5 elde edilir.",
                en: "k₁ + 1 = 2 is the asymptote as f → ∞; at f = 3 you get 6 / 4 = 1.5.",
              },
            },
          ],
          compute: () => (3 * (1 + 1)) / (3 + 1),
          explain: {
            tr: R`\(\frac{3(1+1)}{3+1} = \frac{6}{4} = 1{,}5\). Terim 3 kat fazla geçse bile BM25 katkısı yalnızca 1,5 katına çıkar ve hiçbir zaman \(k_1 + 1 = 2\) tavanını aşamaz.`,
            en: R`\(\frac{3(1+1)}{3+1} = \frac{6}{4} = 1.5\). Repeating a term 3× yields only 1.5× weight in BM25 and can never surpass the \(k_1 + 1 = 2\) ceiling.`,
          },
        },
        {
          id: "rag-rrf-calc",
          kind: "number",
          q: {
            tr: "k₀ = 60 sabitiyle RRF kullanılıyor. Bir belge BM25'te 20. sırada, BERT Bi-Encoder'da 40. sırada çıktı. Bu belgenin RRF puanı 1/(60+20) + 1/(60+40) kaçtır? (4 ondalık)",
            en: "Using RRF with k₀ = 60, a passage ranks #20 in BM25 and #40 in BERT Bi-Encoder. What is its fused RRF score 1/(60+20) + 1/(60+40)? (4 decimals)",
          },
          label: { tr: "RRF =", en: "RRF =" },
          answer: 0.0225,
          tolerance: 0.0002,
          decimals: 4,
          hint: { tr: "1/80 = 0,0125 ve 1/100 = 0,0100.", en: "1/80 = 0.0125 and 1/100 = 0.0100." },
          mistakes: [
            {
              value: 0.075,
              why: {
                tr: "Paydada k₀ = 60 eklemeyi unuttunuz (1/20 + 1/40 = 0,075); doğru hesap 1/80 + 1/100 = 0,0225.",
                en: "You forgot to add k₀ = 60 in the denominators (1/20 + 1/40 = 0.075); with k₀ = 60 it is 1/80 + 1/100 = 0.0225.",
              },
            },
            {
              value: 0.0125,
              why: {
                tr: "Bu yalnızca BM25 katkısı (1/80); BERT'in 1/100 = 0,0100 katkısını da ekleyin.",
                en: "That is only the BM25 term (1/80); add BERT's 1/100 = 0.0100 term too.",
              },
            },
          ],
          compute: () => 1 / 80 + 1 / 100,
          explain: {
            tr: R`\(\frac{1}{60+20} + \frac{1}{60+40} = 0{,}0125 + 0{,}0100 = 0{,}0225\). RRF ham BM25 ve kosinüs ölçeklerini hiç karıştırmadan yalnız sıralamaları birleştirir.`,
            en: R`\(\frac{1}{60+20} + \frac{1}{60+40} = 0.0125 + 0.0100 = 0.0225\). RRF fuses rank positions cleanly without calibrating incompatible score scales.`,
          },
        },
      ],
    },
    {
      id: "rrq-budget",
      title: { tr: "Getirme sayısı k ve bağlam bütçesi", en: "Retrieval k & context budget" },
      intro: {
        tr: "Aramadaki k ile üretimdeki top-k arasındaki ayrım ve bağlam penceresi aritmetiği.",
        en: "Distinguishing retrieval k from decoding top-k, and exact context-window token arithmetic.",
      },
      read: { tab: "theory", section: "rr-budget" },
      questions: [
        {
          id: "rag-k-vs-topk",
          kind: "choice",
          q: {
            tr: "Bölüm 11'deki getirme sayısı (retrieval k) ile Bölüm 9'daki (GPT) top-k örneklemesi arasındaki doğru fark hangisidir?",
            en: "What is the exact difference between Chapter 11's retrieval k and Chapter 9's (GPT) top-k sampling?",
          },
          options: [
            {
              text: {
                tr: "Retrieval k aramanın isteme koyacağı en çok pasaj sayısını; GPT top-k ise her üretim adımında örneklemeye girecek en olası token sayısını sınırlar",
                en: "Retrieval k caps how many passages enter the prompt; GPT top-k caps how many candidate next tokens enter sampling",
              },
            },
            {
              text: {
                tr: "İkisi aynı hiperparametredir; yalnızca farklı bölümlerde farklı adlandırılır",
                en: "They are the exact same hyperparameter under two names",
              },
              why: {
                tr: "Biri belge arama katmanında (pasaj sayısı), diğeri softmax çıkışında (aday token sayısı) çalışır.",
                en: "One operates on retrieved documents, the other on vocabulary logits during token sampling.",
              },
            },
            {
              text: { tr: "Retrieval k yalnızca BERT eğitiminde kullanılır", en: "Retrieval k is only used during BERT pretraining" },
              why: {
                tr: "Retrieval k, RAG çıkarım boru hattında sorgu zamanı getirilen pasaj sayısını belirler.",
                en: "Retrieval k controls how many passages are fetched at query time in RAG.",
              },
            },
            {
              text: { tr: "GPT top-k büyüdükçe bağlam penceresi taşar", en: "Increasing GPT top-k overflows the context window" },
              why: {
                tr: "Bağlam penceresini dolduran şey getirilen pasaj sayısı (retrieval k) ve uzunluğudur.",
                en: "Context-window usage depends on retrieved passages (retrieval k), not sampling top-k.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Retrieval k = isteme eklenecek pasaj sayısı (arama derinliği); GPT top-k = sonraki kelimeyi seçerken elde tutulan en yüksek olasılıklı token sayısı.",
            en: "Retrieval k = number of passages inserted into the prompt; GPT top-k = number of candidate vocabulary tokens kept while sampling.",
          },
        },
        {
          id: "rag-budget-fit",
          kind: "number",
          q: {
            tr: "Bağlam penceresi W = 128 token. Başlangıç işareti + soru 28 token, cevap payı 32 token tutuyor. Her pasaj 24 token olduğuna göre, cevap payını kesmeden en çok kaç tam pasaj pencereye sığar?",
            en: "A context window is W = 128 tokens. The start marker + question take 28 tokens, and the reply reserve is 32 tokens. If each passage is 24 tokens, how many complete passages fit?",
          },
          label: { tr: "Sığan tam pasaj =", en: "Fitting passages =" },
          answer: 2,
          tolerance: 0.5,
          decimals: 0,
          hint: {
            tr: "Pasajlara kalan yer: 128 − 28 − 32 = 68 token. 68 / 24'ü aşağı yuvarlayın.",
            en: "Room left: 128 − 28 − 32 = 68 tokens. Floor 68 / 24.",
          },
          mistakes: [
            {
              value: 4,
              why: {
                tr: "32 token'lık cevap payını düşmeyi unuttunuz (100 / 24 → 4). Cevap payı ayrılınca yalnız 68 token kalır → 2 pasaj.",
                en: "You forgot to subtract the 32-token reply reserve (100 / 24 → 4). Only 68 tokens remain → 2 passages.",
              },
            },
            {
              value: 3,
              why: {
                tr: "3 × 24 = 72 token > 68 kalan yer: 3. pasaj bütçeyi 4 token aşar ve dışarıda kalır (2 tam pasaj sığar).",
                en: "3 × 24 = 72 > 68 remaining tokens: the 3rd passage overflows by 4 tokens, so only 2 complete passages fit.",
              },
            },
          ],
          compute: () => Math.floor((128 - 28 - 32) / 24),
          explain: {
            tr: "Pasajlara kalan boşluk 128 − 28 − 32 = 68 token. 2 pasaj 48 token tutar ve sığar; 3. pasaj 72 token gerektirip taşacağından döngü 2 pasajda durur.",
            en: "Remaining room is 128 − 28 − 32 = 68 tokens. Two passages take 48 tokens; a third requires 72 and overflows, so packing stops at 2.",
          },
        },
      ],
    },
    {
      id: "rrq-grounding",
      title: { tr: "Önce-dayanak kapıları ve iki aşamalı sıralama", en: "Evidence-first gates & two-stage reranking" },
      intro: {
        tr: "Eşik + marj çekimserlik kuralı ve Bi-Encoder / Cross-Encoder iş bölümü.",
        en: "Threshold + margin abstention and the division of labour between Bi-Encoder and Cross-Encoder.",
      },
      read: { tab: "theory", section: "rr-grounding" },
      questions: [
        {
          id: "rag-gates",
          kind: "choice",
          q: {
            tr: "Önce-dayanak seçicide puan eşiği τ = 0,60 ve en küçük fark (marj) Δ = 0,10 olarak ayarlandı. En yüksek iki cümle s₁ = 0,74 ve s₂ = 0,69 puan aldı. Sistem ne yapmalıdır?",
            en: "An evidence-first selector uses threshold τ = 0.60 and minimum margin Δ = 0.10. The top two sentences score s₁ = 0.74 and s₂ = 0.69. What must the system do?",
          },
          options: [
            {
              text: { tr: "s₁ ≥ 0,60 olduğu için hemen 1. cümleyi seçip cevap yazar", en: "Select sentence 1 immediately since s₁ ≥ 0.60" },
              why: {
                tr: "Tek başına eşik yetmez; ikinci kapı olan marj (s₁ − s₂ ≥ Δ) da sağlanmalıdır.",
                en: "Clearing the threshold alone is not enough; the margin gate (s₁ − s₂ ≥ Δ) must pass too.",
              },
            },
            {
              text: { tr: "İki cümlenin ortalamasını alıp yeni bir sayı üretir", en: "Average the numbers from both sentences" },
              why: {
                tr: "İki farklı kaydın sayılarını karıştırmak ciddi bir mühendislik hatasıdır.",
                en: "Blending values from two distinct records fabricates an unverified figure.",
              },
            },
            {
              text: { tr: "Eşiği otomatik olarak 0,80'e yükseltir", en: "Raise the threshold automatically to 0.80" },
              why: {
                tr: "Kapılar sabit karar kurallarıdır; başarısız olan kapı eşik değil marjdır.",
                en: "Thresholds stay fixed during inference; here the margin gate triggered abstention.",
              },
            },
            {
              text: {
                tr: "Çekimser kalır: s₁ eşiği geçse de iki aday arasındaki fark 0,05 < 0,10 olduğundan yarış belirsizdir",
                en: "Abstain: although s₁ clears τ, the gap 0.05 < 0.10 fails the margin gate",
              },
            },
          ],
          answer: 3,
          explain: {
            tr: "s₁ = 0,74 ≥ 0,60 ilk kapıyı geçer; ancak s₁ − s₂ = 0,05 < 0,10 ikinci kapıda kalır. İki farklı cümle neredeyse eşit puan aldığında sistem tahminde bulunmak yerine çekimser kalır.",
            en: "s₁ = 0.74 ≥ 0.60 passes the threshold, yet s₁ − s₂ = 0.05 < 0.10 fails the margin gate — preventing a guess between two nearly tied candidates.",
          },
        },
        {
          id: "rag-two-stage",
          kind: "choice",
          q: {
            tr: "1 milyon pasajlık bir mühendislik arşivinde neden doğrudan her pasajda BERT Cross-Encoder çalıştırmak yerine önce Bi-Encoder (+ BM25) ile 50 aday çekip sonra Cross-Encoder ile yeniden sıralarız?",
            en: "Over a 1-million-passage archive, why retrieve 50 candidates with a Bi-Encoder (+ BM25) first and rerank only those 50 with a Cross-Encoder?",
          },
          options: [
            {
              text: { tr: "Cross-Encoder Türkçe metin okuyamaz", en: "Cross-Encoders cannot process Turkish text" },
              why: {
                tr: "Çok dilli veya Türkçe BERT modelleri Cross-Encoder olarak gayet iyi çalışır; kısıt hız/maliyettir.",
                en: "Turkish/multilingual BERT Cross-Encoders work great; the constraint is latency.",
              },
            },
            {
              text: {
                tr: "Bi-Encoder belge vektörlerini önceden bir kez indeksleyip milisaniyede aday bulur; Cross-Encoder ise soru+pasajı birlikte okuduğu için yalnız ilk 50 adayda çalıştırılabilir",
                en: "Bi-Encoders pre-index document vectors once for millisecond search, while Cross-Encoders must jointly encode every (query, passage) pair so they are only affordable on top-50 hits",
              },
            },
            {
              text: {
                tr: "Bi-Encoder her zaman Cross-Encoder'dan daha yüksek doğruluk verir",
                en: "Bi-Encoders always achieve higher accuracy than Cross-Encoders",
              },
              why: {
                tr: "Tam tersi: soru ve pasaj arasında tam çift yönlü dikkat kuran Cross-Encoder daha doğrudur, ama yavaştır.",
                en: "The opposite is true: Cross-Encoders are more accurate via full cross-attention, but far slower.",
              },
            },
            {
              text: {
                tr: "Cross-Encoder yalnızca sayı içermeyen pasajlarda çalışır",
                en: "Cross-Encoders only work on text without numbers",
              },
              why: {
                tr: "Cross-Encoder tüm token'ları işler; iki aşamalı tasarımın sebebi hesaplama karmaşıklığıdır.",
                en: "Cross-Encoders process any tokens; the two-stage split is purely about compute vs accuracy.",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "1 milyon pasaj için her sorguda 1 milyon BERT ileri geçişi saniyeler/dakikalar sürer. İki aşamalı mimari hızı (Bi-Encoder + ANN) ve kesinliği (Cross-Encoder) birleştirir.",
            en: "Running 1M full Cross-Encoder passes per query is far too slow. Two-stage retrieval combines Bi-Encoder + ANN speed with Cross-Encoder precision.",
          },
        },
      ],
    },
    {
      id: "rrq-limits",
      title: {
        tr: "Kanıtın sınırları: tek kelime değişimi ve çelişen kayıtlar",
        en: "Limits of evidence: one-word shifts & conflicting records",
      },
      intro: {
        tr: "Otomatik sayı doğrulamasının yetmediği durumlar ve çelişen kaynak protokolü.",
        en: "Where automated number checks stop and how to handle conflicting sources.",
      },
      read: { tab: "theory", section: "rr-limits" },
      questions: [
        {
          id: "rag-one-word",
          kind: "choice",
          q: {
            tr: "Aday cevap: “Onaylı raporda K-17 ikinci okumada 18 mm yer değiştirdi.” Otomatik kural, kaynak cümlede “18 mm” değerini bulup ONAY verdi. Buna rağmen iddia neden hâlâ yanlış olabilir?",
            en: "Candidate claim: “The approved report shows K-17 moved 18 mm at the second reading.” An automated check finds “18 mm” in the source and passes. Why can the claim still be wrong?",
          },
          options: [
            {
              text: { tr: "Düzenli ifadeler milimetre birimini okuyamaz", en: "Regular expressions cannot parse millimetre units" },
              why: {
                tr: "Regex '18 mm' dizisini tam olarak eşleştirir; eksik olan anlamsal/koşul bağlamıdır.",
                en: "Regex matches '18 mm' accurately; what it misses is surrounding context and status.",
              },
            },
            {
              text: { tr: "BM25 yalnızca 10 mm altındaki sayıları puanlar", en: "BM25 only scores numbers below 10 mm" },
              why: {
                tr: "BM25 sayısal büyüklüğe değil terim eşleşmesine bakar.",
                en: "BM25 scores token overlap, not numeric magnitude.",
              },
            },
            {
              text: {
                tr: "Kaynakta tek bir kelime farklı olabilir (ör. “Onaylı” yerine “Taslak”, “K-17” yerine “K-18” veya “ikinci” yerine “ilk okuma”)",
                en: "A single word in the source may differ (e.g. “Draft” vs “Approved”, “K-18” vs “K-17”, or “first” vs “second reading”)",
              },
            },
            {
              text: { tr: "18 mm tam sayı olduğu için float64 ile temsil edilemez", en: "18 mm cannot be represented in float64" },
              why: {
                tr: "18 tam sayısı kesin biçimde temsil edilir; risk anlamsal koşul uyumsuzluğudur.",
                en: "18 is exact in float64; the failure mode is semantic mismatch of entity/status.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "Sayı+birim eşleşmesi uydurma değerleri eler ama anlamı garanti etmez. Mühendislik doğrulaması numune, okuma sırası, onay durumu, sayı ve birimi birlikte denetler.",
            en: "Matching a number and unit blocks fabricated values but never proves entailment — verify specimen, reading number, status, value and unit together.",
          },
        },
        {
          id: "rag-position-conflict",
          kind: "choice",
          q: {
            tr: "Aynı numune için eşit yetkiye sahip ve tarihsiz iki kaynak getirildi: P1 “18 mm”, P2 “22 mm” diyor. Güvenilir bir RAG sistemi ne yapmalıdır?",
            en: "Two undated sources of equal authority are retrieved for the same specimen: P1 says “18 mm”, P2 says “22 mm”. What should a sound RAG system do?",
          },
          options: [
            {
              text: {
                tr: "İki kaynağı da çelişkili olarak raporlayıp tek bir sayı seçmeden çekimser kalmalıdır",
                en: "Report both conflicting sources explicitly and abstain from picking one number",
              },
            },
            {
              text: {
                tr: "İlk sırada gelen P1'i sessizce kesin doğru kabul etmelidir",
                en: "Silently accept P1 simply because it came first",
              },
              why: {
                tr: "Sıralama konumu (konum önyargısı) belgenin doğruluğunu kanıtlamaz; çelişki gizlenmemelidir.",
                en: "Rank order (position bias) does not resolve a factual contradiction; hiding the conflict is unsafe.",
              },
            },
            {
              text: {
                tr: "İki sayının ortalaması olan 20 mm değerini kaynak göstermeden yazmalıdır",
                en: "Report the average (20 mm) without mentioning the conflict",
              },
              why: {
                tr: "20 mm hiçbir kaynakta geçmeyen uydurma bir sayıdır.",
                en: "20 mm appears in neither record — averaging fabricates a new measurement.",
              },
            },
            {
              text: {
                tr: "Sıcaklığı 2,0'a çıkarıp rastgele birini örneklemelidir",
                en: "Raise temperature to 2.0 and sample one randomly",
              },
              why: {
                tr: "Rastgelelik çelişkiyi çözmez, yalnızca belirsizliği gizler.",
                en: "Randomness hides contradiction rather than resolving it.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Yetki (onaylı rapor > taslak not) veya revizyon tarihi farkı yoksa sistem birini sessizce seçmez; çelişkiyi her iki kaynak kimliğiyle görünür kılar ve çekimser kalır.",
            en: "Without authority precedence or a newer revision timestamp, a trustworthy RAG system surfaces both citations as a conflict and abstains.",
          },
        },
      ],
    },
  ];
}
