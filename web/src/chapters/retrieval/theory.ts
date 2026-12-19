/**
 * Chapter 11, Theory tab: five sections plus an intro and course capstone synthesis (Chapters 1 -> 11),
 * teaching RAG, lexical vs semantic retrieval, chunking, context budgets, grounding & abstention,
 * and engineering verification. Interactive demos compute live with zero extra network calls.
 */
import { h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { nf, T } from "../../shared/plots.ts";

const R = String.raw;
const { html, formula, sectionCard } = KIT as {
  html: (tag: string, attrs: object, content: Text) => HTMLElement;
  formula: (tex: string) => HTMLElement;
  sectionCard: (id: string, num: number, title: Text, paragraphs: (Node | null)[], demo: Node, mathSection?: string | null) => HTMLElement;
};

interface Section {
  h: Text;
  p: Text[];
  model: Text;
}

const INTRO = {
  h: { tr: "Benzer metin ne zaman kanıttır?", en: "When is a similar passage evidence?" },
  lead: {
    tr: R`“K-17 ikinci okumada ne kadar yer değiştirdi?” Saha özetinde ikinci okumanın planlandığını görüyorsunuz. Ölçümün yapıldığını ya da sonucu buradan öğrenebilir misiniz? Bir belge soruyla aynı kelimeleri içerse bile cevabı vermeyebilir.`,
    en: R`“How far did K-17 move at the second reading?” A field summary says a second reading was planned. Can you tell whether it took place or what the result was? A document can share words with the question and still leave it unanswered.`,
  },
  p: [
    {
      tr: R`[[rag|<b>RAG</b> (getirim destekli üretim)]], önce ilgili pasajları dış bir belge dizininde arar, sonra bulunan metinleri soruyla birlikte dil modeline verir (<a href="https://arxiv.org/abs/2005.11401">Özgün çalışma</a>, Lewis ve ark., 2020). Bu deneyde modelin ağırlıkları sabit kalır: değişen şey, modelin cevabı yazarken okuyabildiği [[prompt|istem]] metnidir. Bir belge dizinini sözcük ağırlıklarıyla ([[tf-idf|TF-IDF]]) ya da bir kodlayıcının gömmeleriyle (<a href="transformer.html#teori/gt-family">Kodlayıcı ve kod çözücü</a>) kurabilirsiniz.`,
      en: R`[[rag|<b>RAG</b> (retrieval-augmented generation)]] first searches an external document index for relevant passages and then supplies them alongside the question (<a href="https://arxiv.org/abs/2005.11401">Original paper</a>, Lewis et al., 2020). The model weights stay fixed; what changes is the [[prompt|prompt]] text visible while writing the answer. The index can use word weights ([[tf-idf|TF-IDF]]) or encoder embeddings (<a href="transformer.html#teori/gt-family">Encoders and decoders</a>).`,
    },
    {
      tr: R`Bu bölüm öğrenme yolunun kapanışıdır. Önce aşağıdaki 5 kısımda RAG'nin nasıl çalıştığını ve nerede kırılabileceğini kavrayın; sonra <b>Deneme alanı</b>nda K-17 kayıtları ve inşaat sözlüğü üzerinde bizzat sınayın.`,
      en: R`This chapter closes the learning path. Read the 5 sections below to understand how RAG works and where it can fail, then test every mechanism live on the K-17 records and the civil engineering glossary in the <b>Playground</b>.`,
    },
  ],
  compare: {
    title: { tr: "Üç yaklaşım: ne değişir?", en: "Three ways to teach a model: what changes?" },
    head: [
      { tr: "Yöntem", en: "Method" },
      { tr: "Ne değişir?", en: "What changes?" },
      { tr: "Ne kazandırır?", en: "What it gives you" },
    ],
    rows: [
      [
        { tr: "Ön eğitim (Bölüm 8)", en: "Pretraining (Ch. 8)" },
        { tr: "Tüm ağırlıklar (pahalı)", en: "All weights (expensive)" },
        { tr: "Dil yapısı ve genel alan örüntüleri", en: "Language patterns and broad domain style" },
      ],
      [
        { tr: "SFT (Bölüm 8)", en: "SFT (Ch. 8)" },
        { tr: "Ağırlıklar (küçük ince ayar)", en: "Weights (small update)" },
        { tr: "Soru-cevap biçimi ve durma davranışı", en: "Q&A format and knowing when to stop" },
      ],
      [
        { tr: "RAG (bu bölüm)", en: "RAG (this chapter)" },
        { tr: "Ağırlıklar sabit; yalnızca istem metni", en: "Weights frozen; prompt text only" },
        { tr: "Güncel, kaynak gösterilebilir ve denetlenebilir bilgi", en: "Up-to-date, citable and verifiable facts" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  why: {
    h: { tr: "Açık kitap sınavı ve 4 aşamalı hata merdiveni", en: "An open-book exam and the 4-stage failure ladder" },
    p: [
      {
        tr: R`8. bölümde hem ham GPT'nin hem de [[sft|SFT]] uygulanmış sohbet modelinin akıcı Türkçe yazarken sayıları kolayca uydurabildiğini gördük ([[hallucination|halüsinasyon]]). Bunun nedeni basittir: yalnızca ağırlıklara dayanan bir model <b>kapalı kitap sınava</b> girer; yeni bir yönetmelik maddesi, dün alınan bir saha ölçümü ya da eğitimde seyrek geçen bir değer ağırlıklarda güvenilir biçimde durmaz.`,
        en: R`In chapter 8 both the base GPT and its [[sft|SFT]] chat copy wrote fluent Turkish while inventing numbers ([[hallucination|hallucination]]). A parametric-only model sits a <b>closed-book exam</b>: a revised building code clause, yesterday's field measurement, or a rare number is not reliably stored in its weights.`,
      },
      {
        tr: R`[[rag|RAG]], sınava <b>açık kitap</b> girmektir: modelin ağırlıklarına dokunmadan, her soruda ilgili belgeleri bulup istemin içine koyarız. Bir rapor güncellendiğinde modeli yeniden eğitmek gerekmez; yalnızca belge dizinini güncellemek yeter. Ancak açık kitap da hatasız değildir: yanlış bir RAG cevabı geldiğinde suçu hemen modele atmak yerine sağdaki dört aşamalı merdiveni sırayla denetlemek gerekir.`,
        en: R`[[rag|RAG]] turns the exam <b>open-book</b>: without touching the weights, we fetch relevant documents per question and place them inside the prompt. Updating a report only requires re-indexing documents, not retraining the model. Yet open-book systems still fail — when an answer is wrong, walk down the four-stage diagnostic ladder on the right before blaming the generator.`,
      },
    ],
    model: {
      tr: R`<strong>Deneme alanında:</strong> Aynı asistanı önce kaynaksız, sonra aramanın bulduğu pasajlarla, ardından doğru pasaj doğrudan verilerek çalıştırın. Doğru pasaj verildiğinde cevap düzeliyorsa sorun üretimde değil aramadadır.`,
      en: R`<strong>In the Playground:</strong> run the same assistant with no sources, with retrieved passages, and with the exact relevant passage supplied directly. If the reply recovers once the right passage is in view, the bottleneck was retrieval, not generation.`,
    },
  },
  search: {
    h: {
      tr: "Belge bulma: sözcük araması, anlamsal arama ve parçalama",
      en: "Finding passages: lexical search, semantic search and chunking",
    },
    p: [
      {
        tr: R`Dış belgeleri taramanın iki ana yolu vardır. <b>Sözcük tabanlı arama</b> ([[tf-idf|TF-IDF]] veya BM25) sorgudaki kelimelerin belgede kaç kez geçtiğine ve derlemde ne kadar seyrek olduğuna bakar; <code>K-17</code>, <code>C30/37</code>, <code>TBDY 2018</code> gibi birebir kod ve numaralarda çok keskindir. <b>[[semantic-search|Anlamsal arama]]</b> ise 6. bölümdeki gömme vektörlerini veya bir kodlayıcıyı kullanarak anlamca yakın metinleri (örneğin <i>donatı</i> ile <i>çelik çubuk</i>, ya da <i>kür</i> ile <i>kürünün</i>) yakalar.`,
        en: R`Two main families search an index. <b>Lexical search</b> ([[tf-idf|TF-IDF]] or BM25) scores exact word overlap weighted by rarity; it shines on precise codes like <code>K-17</code>, <code>C30/37</code> or <code>TBDY 2018</code>. <b>[[semantic-search|Semantic search]]</b> compares dense embeddings (chapter 6 or a neural encoder) so synonyms or Turkish suffixes (<i>kür</i> vs <i>kürünün</i>) still match even without identical spelling.`,
      },
      {
        tr: R`İkisinin de kör noktası vardır: TF-IDF ek farkında ya da eşanlamlılarda kaçırabilir; saf anlamsal arama ise farklı numune kodlarını (<code>K-17</code> ile <code>K-18</code>) birbirine çok yakın görebilir. Gerçek sistemler bu yüzden çoğu zaman ikisini birleştiren <b>hibrit arama</b> kullanır.`,
        en: R`Each has a blind spot: TF-IDF misses inflections and synonyms, while pure vector search can treat distinct codes like <code>K-17</code> and <code>K-18</code> as nearly identical. Production systems therefore often combine both in <b>hybrid search</b>.`,
      },
      {
        tr: R`Aramadan önce uzun raporlar küçük parçalara bölünür: [[chunking|<b>parçalama (chunking)</b>]]. Parça çok küçükse numune adı ile ölçüm değeri farklı parçalara düşer; çok büyükse ilgisiz cümleler hem arama skorunu sulandırır hem de bağlam bütçesini tüketir. Komşu parçalar arasında küçük bir örtüşme (overlap) bırakmak sınırda bölünen cümleleri korur.`,
        en: R`Before indexing, long reports are split into pieces: [[chunking|<b>chunking</b>]]. Chunks that are too small sever a specimen ID from its measured value; chunks that are too large dilute relevance scores and waste context budget. Adding a small overlap between adjacent chunks protects facts near boundaries.`,
      },
    ],
    model: {
      tr: R`<strong>Bu bölümde:</strong> Deneme alanındaki görevler şeffaf olduğu için TF-IDF ile puanlama yapar ve her kelimenin katkısını <b>Puan hesabını izle</b> adımında tek tek gösterir; <b>Bitirme deneyinde</b> ise TF-IDF ile 6. bölümün kelime gömmelerini aynı soruda yan yana yarıştırabilirsiniz.`,
      en: R`<strong>In this chapter:</strong> the Playground scores with transparent TF-IDF so you can inspect every term's weight in <b>Trace passage scores</b>; in the <b>Final experiment</b> you race TF-IDF against chapter 6's embeddings on the same question.`,
    },
  },
  budget: {
    h: { tr: "Bağlam bütçesi ve k seçimi", en: "Context budget and choosing k" },
    p: [
      {
        tr: R`Her dil modelinin tek seferde okuyabileceği sabit bir [[context-window|<b>bağlam penceresi</b>]] vardır (bölümümüzün küçük GPT'sinde 128 token; modern büyük modellerde yüz binlerce token, ama fiziksel takas aynıdır). Pencerenin içine özel işaretler, kullanıcı sorusu, getirilen pasajlar ve üretilecek cevap payı hep birlikte sığmalıdır.`,
        en: R`Every language model has a fixed [[context-window|<b>context window</b>]] (128 tokens in our small GPT; hundreds of thousands in modern frontier models, yet the trade-off is the same). Special markers, the user question, retrieved passages, and room for the generated reply must all fit inside that cap.`,
      },
      {
        tr: R`[[retrieval-k|<b>Getirme sayısı k</b>]], aramanın modele vereceği en fazla pasaj sayısıdır (8. bölümde üretim sırasında aday token sayısını sınırlayan <code>top-k</code> ile karıştırmayın). Küçük \(k\) doğru belgeyi dışarıda bırakma riskini büyütür; büyük \(k\) ise pencereyi gürültülü veya alakasız metinle doldurup bütçeyi taşırabilir. Sağdaki kaydırıcıyla 128 token'lık bütçenin nasıl dolduğunu görün.`,
        en: R`[[retrieval-k|<b>Retrieval k</b>]] caps how many passages search hands to the model (distinct from chapter 8's decoding <code>top-k</code>, which caps next-token candidates). Small \(k\) risks missing the true passage; large \(k\) packs in distracting noise and can overflow the window. Use the slider on the right to see how a 128-token budget fills up.`,
      },
    ],
    model: {
      tr: R`<strong>Deneme alanında:</strong> “İkinci ölçüm” görevinde <code>k = 1</code> iken “K-17 saha özeti” sorgusu planlama notunu getirip ölçümü kaçırır; <code>k</code>'yi büyütmek veya sorguyu iyileştirmek doğru pasajı pencereye taşır.`,
      en: R`<strong>In the Playground:</strong> in “Second measurement” with <code>k = 1</code>, querying “K-17 field summary” returns the planning note and misses the measurement; raising <code>k</code> or sharpening the query brings the true passage into view.`,
    },
  },
  grounding: {
    h: {
      tr: "Üretimden kanıta: alıntı, işaretçi ve önce-dayanak",
      en: "From generation to grounding: quotes, pointers and evidence-first",
    },
    p: [
      {
        tr: R`Doğru pasaj bağlam penceresine girse bile dil modeli yine hata yapabilir: bir sayıyı başka bir cümleden karıştırabilir ya da kaynakta hiç olmayan bir cümleyi tırnak içine alıp "alıntı" diye sunabilir. Bu bölümdeki ve 8. bölüm Sohbet sekmesindeki deneyler [[grounding|<b>dayanağa bağlama</b>]] disiplinini üç basamakta kurar:`,
        en: R`Even with the right passage in the prompt, a generator can still err: blending numbers across sentences or wrapping a fabricated sentence in quotation marks. The experiments across chapters 8, 9, and 11 build [[grounding|<b>grounding</b>]] in three steps:`,
      },
      {
        tr: R`<b>1) Serbest alıntı</b> modelin kaynağın metnini kendisinin kopyalamasını ister (uydurma alıntı riski yüksek). <b>2) Cümle kimliği işaretçisi</b> (<code>P1.2</code>) modelden yalnızca kısa bir kimlik yazmasını ister; gerçek cümle kaynak tablosundan deterministik kodla çekilir. <b>3) Önce dayanak</b> ([[reranking|yeniden sıralama]] + [[abstention|çekimserlik]]) ise üretimi bekletir: küçük bir seçici her cümleyi puanlar ve iki kapı uygular — en yüksek puan <b>eşiği</b> geçmeli ve ikinci adaydan en az <b>fark (margin)</b> kadar önde olmalıdır. İki kapıdan biri geçilmezse sistem tahminde bulunmak yerine çekimser kalır; üretimden sonra deterministik kontrol de sayı ile birimi seçilen cümlede ayrıca doğrular.`,
        en: R`<b>1) Free quotation</b> asks the model to copy text verbatim (high fabricated-quote risk). <b>2) Sentence-ID pointer</b> (<code>P1.2</code>) asks only for a short ID and looks up the exact sentence with deterministic code. <b>3) Evidence-first</b> ([[reranking|reranking]] + [[abstention|abstention]]) runs a ranker before generation with two gates: the top score must clear a <b>threshold</b> and lead the runner-up by a minimum <b>margin</b>. Failing either gate triggers abstention; after generation, a deterministic check verifies the cited number and unit against the selected sentence.`,
      },
    ],
    model: {
      tr: R`<strong>Sayılarla:</strong> 8. bölüm Sohbet sekmesindeki kontrollü deneylerde serbest alıntıdan önce-dayanak mimarisine geçmek, kaynakla doğrulanmış cevap oranını belirgin biçimde yükseltir. Sağda eşik ve fark kapılarının nasıl çalıştığını kendiniz deneyin.`,
      en: R`<strong>In numbers:</strong> across the controlled benchmarks in chapter 8's Chat tab, moving from free quotation to evidence-first selection sharply increases verified grounded answers. Test the threshold and margin gates yourself on the right.`,
    },
  },
  limits: {
    h: {
      tr: "Kanıtın sınırları: yüzeysel eşleşme, çelişki ve konum önyargısı",
      en: "Limits of evidence: surface matches, conflict and position bias",
    },
    p: [
      {
        tr: R`Otomatik bir kontrol bile anlamı garanti etmez. Bir kural taslaktaki sayı ile birimin (örneğin <code>18 mm</code>) kaynak cümlede geçip geçmediğini denetleyebilir; ama kaynakta tek bir kelimenin değişmesi (<code>rozet</code> yerine <code>klasör</code>, <code>Onaylı</code> yerine <code>Taslak</code>, <code>K-17</code> yerine <code>K-18</code>) sayıyı koruyup anlamı tamamen bozabilir. Gerçek doğrulama <b>numune, ölçüm sırası, sayı, birim ve koşulu birlikte</b> okumayı gerektirir.`,
        en: R`Even deterministic checks do not prove semantic entailment. A rule can verify that <code>18 mm</code> appears in the source sentence, yet changing a single word (<code>badge</code> vs <code>folder</code>, <code>Approved</code> vs <code>Draft</code>, <code>K-17</code> vs <code>K-18</code>) preserves the number while invalidating the claim. Real verification checks <b>sample, reading, number, unit and condition together</b>.`,
      },
      {
        tr: R`İkinci sınır <b>çelişen kaynaklardır</b>: aynı büyüklük için iki farklı belge farklı sayı veriyorsa akıllı bir RAG sistemi ikisinden birini sessizce seçmez — üç olasılığı ayırır: (a) çözümlenmemiş çelişki (iki kaynağı da gösterip çekimser kal), (b) yetki sırası (onaylı laboratuvar raporu > gayriresmî not), (c) zaman/revizyon sırası (güncel revizyon eskiyi geçersiz kılar).`,
        en: R`A second limit is <b>conflicting records</b>: when two retrieved passages disagree, a sound RAG system never silently picks one — it distinguishes three cases: (a) unresolved conflict (report both and abstain), (b) authority precedence (signed lab report > informal note), and (c) revision chronology (newer revision supersedes older).`,
      },
      {
        tr: R`Üçüncü sınır [[position-bias|<b>konum duyarlılığıdır</b>]]: büyük modeller uzun bağlamın ortasındaki bilgiyi kaçırma eğilimi gösterir ("ortada kaybolma"); küçük işaretçi modeller ise kanıt cümlesi <code>P1.1</code>'den <code>P1.2</code>'ye taşındığında bile alışkanlıkla ilk konuma sapabilir. Bu yüzden değerlendirme testlerinde kaynakların sırasını karıştırıp kararlılığı ölçmek şarttır.`,
        en: R`A third limit is [[position-bias|<b>position bias</b>]]: large models tend to miss facts buried in the middle of long prompts ("lost in the middle"), while small pointer models can drift toward <code>P1.1</code> even after the evidence moves to <code>P1.2</code>. Always test grounding under shuffled source order.`,
      },
    ],
    model: {
      tr: R`<strong>Deneme alanında:</strong> Bu üç sınırın her biri için canlı bir laboratuvar var: tek kelime değişimi, çelişen kayıtlar ve cümle sırası testi (sağdaki kısayollardan doğrudan atlayabilirsiniz).`,
      en: R`<strong>In the Playground:</strong> each of these three limits has its own interactive lab — one-word contrast, conflicting records, and sentence-order tracking (jump straight to them on the right).`,
    },
  },
};

const CAPSTONE: { n: string; id: string; title: Text; idea: Text }[] = [
  {
    n: "1",
    id: "perceptron",
    title: { tr: "Perceptron", en: "Perceptron" },
    idea: { tr: "Tek nöron, doğrusal sınır (w·x + b)", en: "One neuron, linear boundary (w·x + b)" },
  },
  {
    n: "2",
    id: "mlp",
    title: { tr: "MLP", en: "MLP" },
    idea: { tr: "Gizli katmanlar + geri yayılım", en: "Hidden layers + backpropagation" },
  },
  {
    n: "3",
    id: "cnn",
    title: { tr: "CNN", en: "CNN" },
    idea: { tr: "Görüntüde yerel paylaşımlı filtreler", en: "Local shared filters on images" },
  },
  {
    n: "4",
    id: "yolo",
    title: { tr: "YOLO", en: "YOLO" },
    idea: { tr: "Çok ölçekli tespit, maskeler ve mAP", en: "Multi-scale boxes, masks & mAP" },
  },
  {
    n: "5",
    id: "rnn",
    title: { tr: "RNN & LSTM", en: "RNN & LSTM" },
    idea: { tr: "Zaman dizisinde kapılı bellek", en: "Gated memory over time series" },
  },
  {
    n: "6",
    id: "embeddings",
    title: { tr: "Gömmeler", en: "Embeddings" },
    idea: { tr: "BPE token'ları ve anlam geometrisi", en: "BPE tokens & vector geometry" },
  },
  {
    n: "7",
    id: "attention",
    title: { tr: "Dikkat", en: "Attention" },
    idea: { tr: "İçeriğe bağlı Q/K/V bağlam aktarımı", en: "Content-based Q/K/V context mixing" },
  },
  {
    n: "8",
    id: "transformer",
    title: { tr: "Transformer", en: "Transformer" },
    idea: { tr: "Üst üste bloklar, nedensel maske ve SFT", en: "Stacked blocks, causal mask & SFT" },
  },
  {
    n: "9",
    id: "gpt",
    title: { tr: "GPT", en: "GPT" },
    idea: { tr: "2017 → Decoder-only dönüşüm & canlı eğitim", en: "2017 → Decoder-only morph & live training" },
  },
  {
    n: "10",
    id: "bert",
    title: { tr: "BERT", en: "BERT" },
    idea: { tr: "2017 → Çift yönlü Encoder & canlı MLM", en: "2017 → Bidirectional Encoder & live MLM" },
  },
  {
    n: "11",
    id: "retrieval",
    title: { tr: "RAG", en: "RAG" },
    idea: { tr: "Açık kitap arama, dayanak ve doğrulama", en: "Open-book search, grounding & verification" },
  },
];

function ladderDemo(): HTMLElement {
  const stages = [
    {
      label: { tr: "1. Korpusta yok", en: "1. Missing from corpus" },
      symptom: {
        tr: "Aranan ölçüm ya da kural hiçbir kaynak belgede kayıtlı değil.",
        en: "The measurement or rule does not exist in any indexed document.",
      },
      example: {
        tr: "Örnek: Yalnızca 'ikinci okuma planlandı' notu var, ölçüm fişi hiç yüklenmemiş.",
        en: "Example: only 'second reading planned' exists; the measurement slip was never uploaded.",
      },
      fix: {
        tr: "Çözüm: Modeli zorlamak yerine doğru belgeyi korpusa ekleyin; sistem kanıt yokken çekimser kalabilmeli.",
        en: "Fix: add the missing document to the corpus; the system should abstain when no evidence exists.",
      },
    },
    {
      label: { tr: "2. Arama kaçırdı", en: "2. Missed by search" },
      symptom: {
        tr: "Doğru belge korpusta var ama ilk k sonuç arasına giremedi.",
        en: "The right document exists, but did not rank inside the top k results.",
      },
      example: {
        tr: "Örnek: k = 1 iken 'K-17 saha özeti' sorgusu planlama notunu getirip ölçüm fişini 2. sırada bıraktı.",
        en: "Example: at k = 1, 'K-17 field summary' pulled the planning note and left the measurement slip at rank 2.",
      },
      fix: {
        tr: "Çözüm: Sorguyu netleştirin, k'yi artırın, parçalama boyutunu gözden geçirin veya hibrit (TF-IDF + vektör) arama kullanın.",
        en: "Fix: refine the query, raise k, check chunking, or use hybrid (lexical + semantic) search.",
      },
    },
    {
      label: { tr: "3. Bütçe kesti", en: "3. Cut by context budget" },
      symptom: {
        tr: "Arama belgeyi buldu ama bağlam penceresi dolduğu için isteme sığmadı veya kırpıldı.",
        en: "Search found the passage, but the context window overflowed and truncated it.",
      },
      example: {
        tr: "Örnek: 128 token'lık pencerede 3 uzun pasajdan sonuncusunun ölçüm cümlesi dışarıda kaldı.",
        en: "Example: in a 128-token window, the measurement sentence in the 3rd passage got clipped.",
      },
      fix: {
        tr: "Çözüm: Parçaları kısaltın, yeniden sıralama (reranking) ile en ilgili 1–2 cümleyi öne alın.",
        en: "Fix: use tighter chunks and rerank so the top 1–2 sentences fit comfortably.",
      },
    },
    {
      label: { tr: "4. Model yanlış okudu", en: "4. Misread by generator" },
      symptom: {
        tr: "Doğru cümle istemde tam olarak vardı, ama GPT başka bir sayıyı aldı ya da yanlış kimlik yazdı.",
        en: "The exact sentence sat in the prompt, yet GPT copied the wrong number or cited the wrong ID.",
      },
      example: {
        tr: "Örnek: Aynı fişteki 'ilk okuma 12 mm' ile 'ikinci okuma 18 mm' birbirine karıştı.",
        en: "Example: 'first reading 12 mm' and 'second reading 18 mm' on the same slip were mixed up.",
      },
      fix: {
        tr: "Çözüm: Önce-dayanak seçici ile tek cümle verin ve üretim sonrası sayı/birim kontrolü ekleyin.",
        en: "Fix: pass only the reranked sentence via evidence-first selection and verify numbers/units afterward.",
      },
    },
  ];
  let active = 0;
  const out = h("div", { class: "eb-rows", role: "status" });
  const buttons = stages.map((st, idx) => {
    const b = h("button", { type: "button", text: T(st.label) });
    b.addEventListener("click", () => {
      active = idx;
      paint();
    });
    return b;
  });
  const paint = () => {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === active)));
    const st = stages[active];
    out.replaceChildren(
      h("p", { text: T(st.symptom) }),
      h("p", { class: "sub", text: T(st.example) }),
      h("div", { class: "in-model", text: T(st.fix) }),
    );
  };
  paint();
  return h(
    "div",
    { class: "t-demo eb-demo" },
    h("div", { class: "eb-head", text: T({ tr: "4 aşamalı hata teşhis merdiveni", en: "4-stage failure diagnostic ladder" }) }),
    h("div", { class: "seg", role: "group", "aria-label": T({ tr: "Hata aşaması", en: "Failure stage" }) }, ...buttons),
    out,
  );
}

function searchChunkDemo(): HTMLElement {
  const modes = [
    {
      label: { tr: "Çok küçük (1 cümle)", en: "Too small (1 sentence)" },
      preview: {
        tr: "[Parça 1] Numune K-17 incelemesi yapıldı.  |  [Parça 2] İkinci okumada 18 mm ölçüldü.",
        en: "[Chunk 1] Specimen K-17 was inspected.  |  [Chunk 2] The second reading measured 18 mm.",
      },
      verdict: {
        tr: "Risk: 'K-17' ve '18 mm' ayrı parçalara bölündü; arama birini getirip öbürünü kaybeder.",
        en: "Risk: 'K-17' and '18 mm' land in different chunks; search retrieves one without the other.",
      },
    },
    {
      label: { tr: "Dengeli (2–3 cümle + örtüşme)", en: "Balanced (2–3 sentences + overlap)" },
      preview: {
        tr: "[Parça 1] K-17 ikinci okumada 18 mm yer değiştirdi. İlk okuma 12 mm idi.",
        en: "[Chunk 1] K-17 moved 18 mm at the second reading. The first reading was 12 mm.",
      },
      verdict: {
        tr: "İyi denge: Numune kimliği, okuma sırası, değer ve birim tek parçada; bağlam bütçesi de verimli.",
        en: "Good balance: specimen ID, reading number, value and unit stay together while fitting the budget.",
      },
    },
    {
      label: { tr: "Çok büyük (tüm rapor)", en: "Too large (whole report)" },
      preview: {
        tr: "[Parça 1] Proje özeti… 12 farklı numune… hava durumu… K-17 18 mm… ekip listesi… (420 token)",
        en: "[Chunk 1] Project summary… 12 specimens… weather… K-17 18 mm… crew list… (420 tokens)",
      },
      verdict: {
        tr: "Risk: İlgisiz metin TF-IDF ve vektör puanını sulandırır; parça 128 token'lık pencereye hiç sığmaz.",
        en: "Risk: irrelevant text dilutes search scores and overflows a 128-token context window.",
      },
    },
  ];
  let pick = 1;
  const out = h("div", { class: "eb-rows", role: "status" });
  const btns = modes.map((m, idx) => {
    const b = h("button", { type: "button", text: T(m.label) });
    b.addEventListener("click", () => {
      pick = idx;
      paint();
    });
    return b;
  });
  const paint = () => {
    btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === pick)));
    out.replaceChildren(h("p", { class: "tf-text", text: T(modes[pick].preview) }), h("p", { class: "sub", text: T(modes[pick].verdict) }));
  };
  paint();
  const table = h(
    "table",
    { class: "yo-table" },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        h("th", { scope: "col", text: T({ tr: "Sorgu türü", en: "Query type" }) }),
        h("th", { scope: "col", text: "TF-IDF" }),
        h("th", { scope: "col", text: T({ tr: "Anlamsal", en: "Semantic" }) }),
      ),
    ),
    h(
      "tbody",
      {},
      h(
        "tr",
        {},
        h("th", { scope: "row", text: T({ tr: "Tam kod (K-17, C30/37)", en: "Exact code (K-17, C30/37)" }) }),
        h("td", { text: T({ tr: "Güçlü", en: "Strong" }) }),
        h("td", { text: T({ tr: "Karıştırabilir", en: "Can blur codes" }) }),
      ),
      h(
        "tr",
        {},
        h("th", { scope: "row", text: T({ tr: "Ek / eşanlam (kür / kürünün)", en: "Suffix / synonym" }) }),
        h("td", { text: T({ tr: "Kaçırabilir", en: "Can miss" }) }),
        h("td", { text: T({ tr: "Güçlü", en: "Strong" }) }),
      ),
      h(
        "tr",
        {},
        h("th", { scope: "row", text: T({ tr: "Çözüm", en: "Best practice" }) }),
        h("td", { colspan: "2", text: T({ tr: "Hibrit arama (ikisinin puanını birleştir)", en: "Hybrid search (combine both scores)" }) }),
      ),
    ),
  );
  return h(
    "div",
    { class: "t-demo eb-demo" },
    h("div", { class: "eb-head", text: T({ tr: "Sözcük vs anlamsal arama", en: "Lexical vs semantic search" }) }),
    h("div", { class: "yo-table-wrap" }, table),
    h("div", { class: "eb-head", text: T({ tr: "Parçalama (chunking) boyutu neyi değiştirir?", en: "How chunk size changes retrieval" }) }),
    h("div", { class: "seg", role: "group", "aria-label": T({ tr: "Parça boyutu", en: "Chunk size" }) }, ...btns),
    out,
  );
}

function budgetDemo(): HTMLElement {
  const MAX = 128;
  const DOC_AND_PROMPT = 25; // 1 [DOC] + 24 question/role tokens
  const PASSAGE_SIZE = 25;
  const REPLY_RESERVE = 32;
  let k = 2;
  const bar = h("div", { class: "rag-budget-bar", role: "img" });
  const readout = h("p", { class: "sub", role: "status" });
  const input = h("input", { type: "range", min: "1", max: "4", step: "1", value: String(k) }) as HTMLInputElement;
  const outVal = h("output", { text: String(k) });
  const paint = () => {
    outVal.textContent = String(k);
    const passTokens = k * PASSAGE_SIZE;
    const total = DOC_AND_PROMPT + passTokens + REPLY_RESERVE;
    const overflow = Math.max(0, total - MAX);
    const scale = Math.max(MAX, total);
    const seg = (tokens: number, color: string, label: string) =>
      h("span", {
        class: "rag-budget-seg",
        style: `width:${(tokens / scale) * 100}%;background:${color}`,
        title: `${label}: ${tokens} token`,
        text: tokens >= 18 ? `${tokens}` : "",
      });
    bar.replaceChildren(
      seg(DOC_AND_PROMPT, "var(--series-1)", T({ tr: "Soru + rol", en: "Prompt + roles" })),
      seg(
        Math.min(passTokens, MAX - DOC_AND_PROMPT - REPLY_RESERVE),
        "var(--series-3)",
        T({ tr: "Sığan pasajlar", en: "Fitting passages" }),
      ),
      overflow ? seg(overflow, "var(--critical)", T({ tr: "Taşan kısım", en: "Overflow" })) : null,
      seg(REPLY_RESERVE, "var(--series-2)", T({ tr: "Cevap payı", en: "Reply reserve" })),
    );
    bar.setAttribute(
      "aria-label",
      T({
        tr: `128 token bütçesi: soru ${DOC_AND_PROMPT}, ${k} pasaj ${passTokens}, cevap payı ${REPLY_RESERVE}, toplam ${total} token`,
        en: `128-token budget: prompt ${DOC_AND_PROMPT}, ${k} passages ${passTokens}, reply reserve ${REPLY_RESERVE}, total ${total} tokens`,
      }),
    );
    readout.textContent = overflow
      ? T({
          tr: `Toplam ${total} / 128 token: bütçe ${overflow} token taştı! Son pasaj kesilir veya dışarıda bırakılır (mavi: soru+rol ${DOC_AND_PROMPT}, yeşil: pasaj, kırmızı: taşma, turuncu: cevap payı ${REPLY_RESERVE}).`,
          en: `Total ${total} / 128 tokens: overflows by ${overflow} tokens! The last passage is clipped or dropped (blue: prompt ${DOC_AND_PROMPT}, green: passages, red: overflow, orange: reply ${REPLY_RESERVE}).`,
        })
      : T({
          tr: `Toplam ${total} / 128 token (${MAX - total} token boş kaldı). Mavi: soru+rol (${DOC_AND_PROMPT}), yeşil: ${k} pasaj (${passTokens}), turuncu: cevap payı (${REPLY_RESERVE}).`,
          en: `Total ${total} / 128 tokens (${MAX - total} tokens spare). Blue: prompt (${DOC_AND_PROMPT}), green: ${k} passages (${passTokens}), orange: reply reserve (${REPLY_RESERVE}).`,
        });
  };
  input.addEventListener("input", () => {
    k = Number(input.value);
    paint();
  });
  paint();
  return h(
    "div",
    { class: "t-demo eb-demo" },
    h("div", { class: "eb-head", text: T({ tr: "128 token'lık pencere nasıl dolar?", en: "How a 128-token window fills up" }) }),
    h("div", { class: "t-controls" }, h("label", {}, T({ tr: "Getirilen pasaj sayısı k ", en: "Retrieved passages k " }), input, outVal)),
    bar,
    readout,
  );
}

function groundingDemo(): HTMLElement {
  const candidates = [
    { id: "P1.1", score: 0.78, text: { tr: "K-17 ikinci okumada 18 mm yer değiştirdi.", en: "K-17 moved 18 mm at the second reading." } },
    { id: "P1.2", score: 0.61, text: { tr: "İlk okumada 12 mm kaydedildi.", en: "12 mm was recorded at the first reading." } },
    {
      id: "P2.1",
      score: 0.34,
      text: { tr: "İkinci okuma gelecek hafta için planlandı.", en: "The second reading was planned for next week." },
    },
  ];
  let threshold = 0.55;
  let margin = 0.12;
  const thInput = h("input", { type: "range", min: "0.30", max: "0.90", step: "0.05", value: String(threshold) }) as HTMLInputElement;
  const mgInput = h("input", { type: "range", min: "0.00", max: "0.30", step: "0.02", value: String(margin) }) as HTMLInputElement;
  const thOut = h("output");
  const mgOut = h("output");
  const status = h("div", { class: "in-model", role: "status" });
  const paint = () => {
    thOut.textContent = nf(threshold, 2);
    mgOut.textContent = nf(margin, 2);
    const best = candidates[0];
    const gap = best.score - candidates[1].score;
    if (best.score < threshold) {
      status.textContent = T({
        tr: `ÇEKİMSER (eşik geçilemedi): En iyi aday ${best.id} (${nf(best.score, 2)}) < eşik ${nf(threshold, 2)}. Sistem tahmin üretmez.`,
        en: `ABSTAIN (below threshold): top candidate ${best.id} (${nf(best.score, 2)}) < threshold ${nf(threshold, 2)}. No reply generated.`,
      });
    } else if (gap < margin) {
      status.textContent = T({
        tr: `ÇEKİMSER (belirsiz yarış): İlk iki aday arasındaki fark ${nf(gap, 2)} < margin ${nf(margin, 2)}. Sistem kararsız kaldığı için durur.`,
        en: `ABSTAIN (too close): top-2 gap ${nf(gap, 2)} < margin ${nf(margin, 2)}. The selector refuses to guess between tied sentences.`,
      });
    } else {
      status.textContent = T({
        tr: `SEÇİLDİ → ${best.id}: Puan (${nf(best.score, 2)} ≥ ${nf(threshold, 2)}) ve fark (${nf(gap, 2)} ≥ ${nf(margin, 2)}) iki kapıyı da geçti. GPT yalnızca ${best.id} cümlesini okuyup cevap yazar.`,
        en: `SELECTED → ${best.id}: score (${nf(best.score, 2)} ≥ ${nf(threshold, 2)}) and gap (${nf(gap, 2)} ≥ ${nf(margin, 2)}) cleared both gates. GPT reads only ${best.id} to answer.`,
      });
    }
  };
  thInput.addEventListener("input", () => {
    threshold = Number(thInput.value);
    paint();
  });
  mgInput.addEventListener("input", () => {
    margin = Number(mgInput.value);
    paint();
  });
  paint();
  return h(
    "div",
    { class: "t-demo eb-demo" },
    h("div", { class: "eb-head", text: T({ tr: "Eşik ve fark (margin) kapılarını deneyin", en: "Try the threshold and margin gates" }) }),
    h(
      "ol",
      { class: "tf-notes" },
      ...candidates.map((c) => h("li", {}, h("strong", { text: `${c.id} · ${nf(c.score, 2)}` }), " — ", T(c.text))),
    ),
    h(
      "div",
      { class: "t-controls" },
      h("label", {}, T({ tr: "Puan eşiği ", en: "Threshold " }), thInput, thOut),
      h("label", {}, T({ tr: "En küçük fark (margin) ", en: "Min margin " }), mgInput, mgOut),
    ),
    status,
  );
}

function limitsDemo(): HTMLElement {
  const rows: [Text, Text, string, Text][] = [
    [
      { tr: "Tek kelime değişimi", en: "One-word shift" },
      {
        tr: "Sayı ve birim aynı kalır ama nesne veya onay durumu değişir ('Onaylı' → 'Taslak').",
        en: "Number and unit match, yet object or status changes ('Approved' → 'Draft').",
      },
      "play:rr-source-contrast",
      { tr: "Laboratuvara git →", en: "Open lab →" },
    ],
    [
      { tr: "Çelişen kayıtlar", en: "Conflicting records" },
      {
        tr: "İki kaynak farklı değer veriyorsa yetki ve tarih sırasını kontrol edin; çözülmezse çekimser kalın.",
        en: "Check authority and revision date when sources disagree; abstain if unresolved.",
      },
      "play:rr-source-conflict",
      { tr: "Laboratuvara git →", en: "Open lab →" },
    ],
    [
      { tr: "Konum duyarlılığı", en: "Position bias" },
      {
        tr: "Kanıt cümlesi P1.1'den P1.2'ye taşındığında modelin seçimi değişiyor mu?",
        en: "Does the model still track the evidence when it moves from P1.1 to P1.2?",
      },
      "play:rr-position-lab",
      { tr: "Konum laboratuvarında sına →", en: "Test in Position lab →" },
    ],
  ];
  return h(
    "div",
    { class: "t-demo eb-demo" },
    h("div", { class: "eb-head", text: T({ tr: "Üç sınır · canlı laboratuvarlar", en: "Three limits · live labs" }) }),
    ...rows.map(([title, desc, go, cta]) =>
      h(
        "div",
        { class: "in-model" },
        h("strong", { text: T(title) }),
        " — ",
        T(desc),
        " ",
        h("a", { href: `#${go.split(":")[0] === "play" ? "deneme" : "alistirma"}/${go.split(":")[1]}`, "data-go": go, text: T(cta) }),
      ),
    ),
  );
}

export function buildRetrievalTheory(panel: HTMLElement): void {
  const c = INTRO.compare;
  const table = h(
    "table",
    { class: "yo-table yo-compare" },
    h("thead", {}, h("tr", {}, ...c.head.map((t) => h("th", { scope: "col", text: T(t) })))),
    h(
      "tbody",
      {},
      ...c.rows.map(([k, a, b]) => h("tr", {}, h("th", { scope: "row", text: T(k) }), h("td", { text: T(a) }), h("td", { text: T(b) }))),
    ),
  );
  const flow = h(
    "div",
    { class: "rag-theory-flow", "aria-label": T({ tr: "RAG boru hattı", en: "RAG pipeline" }) },
    h(
      "span",
      { class: "rag-flow-step" },
      h("strong", { text: T({ tr: "1. Dizinle", en: "1. Index" }) }),
      h("small", { text: T({ tr: "parçala + vektörle", en: "chunk + vectorize" }) }),
    ),
    h("span", { class: "rag-flow-arrow", "aria-hidden": "true", text: "→" }),
    h(
      "span",
      { class: "rag-flow-step" },
      h("strong", { text: T({ tr: "2. Getir", en: "2. Retrieve" }) }),
      h("small", { text: T({ tr: "en ilgili k pasaj", en: "top k passages" }) }),
    ),
    h("span", { class: "rag-flow-arrow", "aria-hidden": "true", text: "→" }),
    h(
      "span",
      { class: "rag-flow-step" },
      h("strong", { text: T({ tr: "3. İsteme koy", en: "3. Pack" }) }),
      h("small", { text: T({ tr: "bağlam bütçesi", en: "context budget" }) }),
    ),
    h("span", { class: "rag-flow-arrow", "aria-hidden": "true", text: "→" }),
    h(
      "span",
      { class: "rag-flow-step" },
      h("strong", { text: T({ tr: "4. Üret", en: "4. Generate" }) }),
      h("small", { text: T({ tr: "GPT cevap yazar", en: "GPT writes reply" }) }),
    ),
    h("span", { class: "rag-flow-arrow", "aria-hidden": "true", text: "→" }),
    h(
      "span",
      { class: "rag-flow-step" },
      h("strong", { text: T({ tr: "5. Doğrula", en: "5. Verify" }) }),
      h("small", { text: T({ tr: "dayanak + birim", en: "evidence + units" }) }),
    ),
  );

  const intro = h(
    "div",
    { class: "card t-intro pc-intro", id: "rr-intro" },
    h(
      "div",
      { class: "t-intro-text" },
      h("h2", { text: T(INTRO.h) }),
      html("p", { class: "eb-intro" }, INTRO.lead),
      ...INTRO.p.map((p) => html("p", {}, p)),
      flow,
      h(
        "div",
        { class: "eb-tools" },
        h("a", {
          href: "#deneme",
          class: "btn primary",
          "data-go": "play",
          text: T({ tr: "Kaynağı deneyin", en: "Try the evidence lab" }),
        }),
        h("a", {
          href: "#deneme/rr-source-contrast",
          "data-go": "play:rr-source-contrast",
          text: T({ tr: "Kaynakta bir kelimeyi değiştirin", en: "Change one word in the source" }),
        }),
        h("a", {
          href: "#deneme/rr-source-conflict",
          "data-go": "play:rr-source-conflict",
          text: T({ tr: "Çelişen kayıtları karşılaştırın", en: "Compare conflicting records" }),
        }),
      ),
    ),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );

  const specs: [string, Section, Record<number, string>, () => HTMLElement][] = [
    ["rr-why-rag", S.why, {}, ladderDemo],
    [
      "rr-search",
      S.search,
      {
        0: R`\mathrm{tfidf}(w,d) = \mathrm{tf}(w,d)\cdot\log\frac{N}{\mathrm{df}(w)}, \qquad \cos(q, d) = \frac{q\cdot d}{\lVert q\rVert\,\lVert d\rVert}`,
      },
      searchChunkDemo,
    ],
    ["rr-budget", S.budget, {}, budgetDemo],
    ["rr-grounding", S.grounding, {}, groundingDemo],
    ["rr-limits", S.limits, {}, limitsDemo],
  ];

  const sections = specs.map(([id, s, formulas, demo], idx) => {
    const paragraphs: (Node | null)[] = [];
    s.p.forEach((p, i) => {
      paragraphs.push(html("p", {}, p));
      if (formulas[i]) paragraphs.push(formula(formulas[i]));
    });
    paragraphs.push(html("div", { class: "in-model" }, s.model));
    return sectionCard(id, idx + 1, s.h, paragraphs, demo(), null);
  });

  const capstoneGrid = h(
    "div",
    { class: "rag-capstone-grid" },
    ...CAPSTONE.map((ch) =>
      h(
        "a",
        { class: "rag-capstone-item", href: ch.id === "retrieval" ? "#teori/rr-intro" : `${ch.id}.html` },
        h("span", { class: "rag-capstone-num", text: T({ tr: `Bölüm ${ch.n}`, en: `Chapter ${ch.n}` }) }),
        h("strong", { text: T(ch.title) }),
        h("span", { text: T(ch.idea) }),
      ),
    ),
  );

  const recap = h(
    "div",
    { class: "card t-intro", id: "rr-recap" },
    h(
      "div",
      { class: "t-intro-text" },
      h("h2", { text: T({ tr: "Tüm öğrenme yolunun özeti ve kendinizi sınayın", en: "Full learning-path synthesis and self-check" }) }),
      html(
        "p",
        {},
        {
          tr: R`<b>Büyük resim:</b> 1. bölümde tek bir ağırlıklı toplamla (perceptron) başladık; 2. bölümde gizli katmanlar ve geri yayılımla doğrusal olmayan sınırları öğrendik; 3–4. bölümlerde görüntülere evrişim, maskeler ve ölçüm disiplinini getirdik; 5. bölümde zaman serilerine bellek ekledik; 6–8. bölümlerde metni token'lara, vektörlere, dikkate ve Transformer bloklarına dönüştürdük; 9–10. bölümlerde 2017 mimarisinden GPT (üretici) ve BERT'e (çift yönlü anlayıcı) geçişi canlı eğitimle gördük; 11. bölümde ise dil modelini dış kaynaklara ve mühendislik doğrulamasına bağladık.`,
          en: R`<b>The big picture:</b> we started in chapter 1 with one weighted sum (the perceptron); unlocked nonlinear learning with hidden layers and backprop in chapter 2; brought convolutions, masks and evaluation rigour to images in chapters 3–4; added temporal memory in chapter 5; turned language into tokens, embeddings, attention and Transformer blocks in chapters 6–8; mastered both GPT (causal Decoder) and BERT (bidirectional Encoder) via live training in chapters 9–10; and grounded the model in external sources and engineering checks in chapter 11.`,
        },
      ),
      capstoneGrid,
      html(
        "p",
        {},
        {
          tr: R`<b>Kendinizi sınayın:</b> (1) Model yanlış cevap verdiğinde önce modeli mi suçlamalıyız, yoksa hangi dört aşamayı sırayla denetlemeliyiz? (2) <code>C30/37</code> ve <code>K-17</code> gibi kodları ararken TF-IDF neden çoğu zaman saf kelime gömmesinden keskindir? (3) Getirme sayısı <code>k</code> ile 8. bölümdeki <code>top-k</code> arasındaki fark nedir? (4) Önce-dayanak seçicide tek başına puan eşiği yetmezken neden bir de "ilk iki aday farkı (margin)" kapısı koyarız?`,
          en: R`<b>Check yourself:</b> (1) When a RAG answer is wrong, which four stages should we inspect in order before blaming the generator? (2) Why does TF-IDF often beat pure word embeddings on exact codes like <code>C30/37</code> or <code>K-17</code>? (3) What is the difference between retrieval <code>k</code> and chapter 8's decoding <code>top-k</code>? (4) Why does evidence-first selection enforce both a score threshold and a top-2 margin gate?`,
        },
      ),
      h(
        "details",
        { class: "t-answers" },
        h("summary", { text: T({ tr: "Cevaplar", en: "Answers" }) }),
        html(
          "p",
          {},
          {
            tr: R`(1) Korpusta varlık → arama/getirme (ilk k) → bağlam penceresi bütçesi → üretim/okuma hatası. (2) TF-IDF tam terim eşleşmesini nadirlikle ağırlıklandırır; gömmeler ise benzer bağlamlı farklı kodları (ör. K-17 ve K-18) birbirine yaklaştırabilir. (3) Getirme <code>k</code>'si isteme konacak pasaj sayısını, üretimdeki <code>top-k</code> ise sonraki token'ı örneklerken tutulacak en olası token sayısını belirler. (4) İki farklı cümle yüksek ama neredeyse eşit puan alıyorsa hangisinin gerçek kanıt olduğu belirsizdir; margin kapısı bu kararsızlıkta tahmine atlamak yerine çekimser kalmayı sağlar.`,
            en: R`(1) Presence in corpus → search/retrieval (top k) → context window budget → generator reading error. (2) TF-IDF rewards exact rare tokens, whereas embeddings can pull distinct codes in similar contexts (like K-17 and K-18) close together. (3) Retrieval <code>k</code> sets how many passages enter the prompt; decoding <code>top-k</code> caps candidate next tokens during sampling. (4) If two different sentences both clear the threshold with almost identical scores, choosing between them is ambiguous; the margin gate triggers abstention instead of guessing.`,
          },
        ),
      ),
      h(
        "div",
        { class: "chapter-next-actions" },
        h("a", {
          href: "#deneme",
          class: "btn small primary",
          "data-go": "play",
          text: T({ tr: "Deneme alanında kaynakları sına →", en: "Test retrieval in Playground →" }),
        }),
        h("a", {
          href: "#alistirma/rr-course-finish",
          class: "btn small",
          "data-go": "practice:rr-course-finish",
          text: T({ tr: "Bitirme deneyine geç →", en: "Open the Final experiment →" }),
        }),
      ),
    ),
  );

  panel.replaceChildren(intro, ...sections, recap);
}
