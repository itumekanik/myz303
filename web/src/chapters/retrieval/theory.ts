/**
 * Chapter 11, Theory tab: five sections plus an intro and course capstone synthesis (Chapters 1 -> 11),
 * teaching RAG, lexical vs semantic retrieval, chunking, context budgets, grounding & abstention,
 * and engineering verification. Interactive demos compute live with zero extra network calls.
 */
import { h, svg, svgText } from "../../shared/core.js";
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
      tr: R`[[rag|<b>RAG</b> (getirim destekli üretim)]], önce ilgili pasajları dış bir belge dizininde arar, sonra bulunan metinleri soruyla birlikte dil modeline verir (<a href="https://arxiv.org/abs/2005.11401">Özgün çalışma</a>, Lewis ve ark., 2020). Bu yaklaşımda üretici dil modelinin (Bölüm 9: [[gpt|GPT]]) ağırlıkları sabit kalır: değişen şey, cevabı yazarken okuyabildiği [[prompt|istem]] metnidir. Modern RAG sistemlerinde belge dizini kelime ağırlıklarıyla ([[tf-idf|TF-IDF]] / BM25) ve <a href="bert.html">Bölüm 10: BERT</a>'in çift yönlü kodlayıcı gömmeleriyle birlikte kurulur.`,
      en: R`[[rag|<b>RAG</b> (retrieval-augmented generation)]] first searches an external document index for relevant passages and then supplies them alongside the question (<a href="https://arxiv.org/abs/2005.11401">Original paper</a>, Lewis et al., 2020). The generator's weights (Chapter 9: [[gpt|GPT]]) stay fixed; what changes is the [[prompt|prompt]] text visible while writing the answer. Modern RAG combines lexical scoring ([[tf-idf|TF-IDF]] / BM25) with bidirectional encoder embeddings from <a href="bert.html">Chapter 10: BERT</a>.`,
    },
    {
      tr: R`Bu bölüm öğrenme yolunun kapanışıdır: Bölüm 9'un üretici <b>GPT</b>'si ile Bölüm 10'un çift yönlü anlayıcı <b>BERT</b>'i burada tek bir doğrulanabilir mühendislik boru hattında buluşur. Önce aşağıdaki 5 kısımda RAG'nin mimarisini ve kırılma noktalarını kavrayın; sonra <b>Deneme alanı</b>nda K-17 kayıtlarını sınayın; <b>Matematik</b> (BM25, RRF, Recall@k/MRR/NDCG), <b>Kodlama</b> (Python boru hattı) ve <b>Alıştırma</b> (10 soru + bitirme deneyi) sekmeleriyle tamamlayın.`,
      en: R`This chapter closes the learning path by uniting Chapter 9's generative <b>GPT</b> with Chapter 10's bidirectional <b>BERT</b> inside one verifiable engineering pipeline. Read the 5 sections below to understand modern RAG and its failure modes, test every mechanism live in the <b>Playground</b>, and finish with <b>Math</b> (BM25, RRF, Recall@k/MRR/NDCG), <b>Coding</b> (Python pipeline) and <b>Practice</b> (10 scored questions + final experiment).`,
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
        { tr: "Ön eğitim (Bölüm 8–10)", en: "Pretraining (Ch. 8–10)" },
        { tr: "Tüm ağırlıklar (pahalı)", en: "All weights (expensive)" },
        { tr: "Dil yapısı, bağlam anlayışı ve alan üslubu", en: "Language patterns, context & domain style" },
      ],
      [
        { tr: "SFT (Bölüm 9: GPT)", en: "SFT (Ch. 9: GPT)" },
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
        tr: R`9. bölümde (GPT) hem Temel GPT'nin hem de [[sft|SFT]] uygulanmış sohbet modelinin akıcı Türkçe yazarken sayıları kolayca uydurabildiğini gördük ([[hallucination|halüsinasyon]]). Bunun nedeni basittir: yalnızca ağırlıklara dayanan bir model <b>kapalı kitap sınava</b> girer; yeni bir yönetmelik maddesi, dün alınan bir saha ölçümü ya da eğitimde seyrek geçen bir değer ağırlıklarda güvenilir biçimde durmaz.`,
        en: R`In Chapter 9 (GPT) both the base GPT and its [[sft|SFT]] chat copy wrote fluent Turkish while inventing numbers ([[hallucination|hallucination]]). A parametric-only model sits a <b>closed-book exam</b>: a revised building code clause, yesterday's field measurement, or a rare number is not reliably stored in its weights.`,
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
      tr: "Belge bulma: BM25, BERT Bi-Encoder, Hibrit RRF, Vektör İndeksi ve Parçalama",
      en: "Finding passages: BM25, BERT Bi-Encoder, Hybrid RRF, Vector Index & Chunking",
    },
    p: [
      {
        tr: R`Dış belgeleri taramanın iki ana yolu vardır. <b>Kelime tabanlı arama</b> ([[tf-idf|TF-IDF]] ve onun modern sürümü <b>BM25</b>) sorgu kelimelerinin sıklığına ve derlemdeki nadirliğine bakar; BM25 terim tekrarına <i>doygunluk</i> (aynı kelimenin 20 kez geçmesi 2 kez geçmesinden 10 kat iyi değildir) ve <i>belge uzunluğu normalizasyonu</i> ekleyerek <code>K-17</code>, <code>C30/37</code>, <code>TBDY 2018</code> gibi birebir kodlarda keskin sonuç verir. <b>[[semantic-search|Anlamsal (yoğun) arama]]</b> ise <a href="bert.html">Bölüm 10'daki BERT-tabanlı</a> bir <b>Bi-Encoder</b> ile soruyu ve her parçayı bağımsız olarak yoğun vektörlere çevirir; böylece <i>donatı</i> ile <i>çelik çubuk</i> ya da <i>kür</i> ile <i>kürünün</i> aynı anlam uzayında buluşur.`,
        en: R`Two main retrieval families search an index. <b>Lexical search</b> ([[tf-idf|TF-IDF]] and its modern successor <b>BM25</b>) scores exact overlap weighted by rarity; BM25 adds <i>term-frequency saturation</i> and <i>length normalization</i>, excelling on exact codes like <code>K-17</code>, <code>C30/37</code> or <code>TBDY 2018</code>. <b>[[semantic-search|Semantic (dense) search]]</b> uses a <a href="bert.html">Chapter 10 BERT-style</a> <b>Bi-Encoder</b> to embed questions and passages into dense vectors so synonyms and Turkish inflections (<i>kür</i> vs <i>kürünün</i>) match in meaning space.`,
      },
      {
        tr: R`Milyonlarca parça olduğunda her vektörle tek tek kosinüs hesaplamak yavaş kalır; bu yüzden <b>vektör veritabanları</b> <b>ANN</b> (Yaklaşık En Yakın Komşu: <code>HNSW</code> grafikleri veya <code>IVF</code> kümeleri) indeksleriyle milisaniyede aday bulur. Kelime aramasıyla yoğun aramayı birleştiren <b>hibrit arama</b> ise çoğunlukla <b>RRF (Reciprocal Rank Fusion)</b> kullanır: iki listedeki ham puan ölçekleri farklı olduğundan her belgenin yalnızca sıralama pozisyonlarını birleştirir (\(k_0 \approx 60\)). Ardından ilk 20–50 aday, soruyla pasajı tek dizide çift yönlü okuyan bir <b>BERT Cross-Encoder</b> yeniden sıralayıcısıyla kesin biçimde süzülür.`,
        en: R`Across millions of passages, brute-force cosine scans are too slow, so <b>vector databases</b> use <b>ANN</b> (Approximate Nearest Neighbor: <code>HNSW</code> graphs or <code>IVF</code> clusters) to fetch candidates in milliseconds. <b>Hybrid search</b> merges lexical and dense lists via <b>RRF (Reciprocal Rank Fusion)</b> — fusing rank positions rather than incompatible raw score scales (\(k_0 \approx 60\)). Finally, the top 20–50 hits can be re-scored by a <b>BERT Cross-Encoder</b> that attends jointly across question and passage tokens.`,
      },
      {
        tr: R`Aramadan önce uzun raporlar küçük parçalara bölünür: [[chunking|<b>parçalama (chunking)</b>]]. Parça çok küçükse numune adı ile ölçüm değeri farklı parçalara düşer; çok büyükse ilgisiz cümleler hem arama skorunu sulandırır hem de bağlam bütçesini tüketir. Komşu parçalar arasında %10–20'lik bir <b>örtüşme (overlap)</b> bırakmak sınırda bölünen cümleleri korur.`,
        en: R`Before indexing, long reports are split into pieces: [[chunking|<b>chunking</b>]]. Chunks that are too small sever a specimen ID from its measured value; chunks that are too large dilute relevance scores and waste context budget. Keeping a 10–20% <b>overlap</b> between adjacent chunks protects facts near boundaries.`,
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
        tr: R`[[retrieval-k|<b>Getirme sayısı k</b>]], aramanın modele vereceği en fazla pasaj sayısıdır (9. bölümde GPT üretimi sırasında aday token sayısını sınırlayan <code>top-k</code> ile karıştırmayın). Küçük \(k\) doğru belgeyi dışarıda bırakma riskini büyütür; büyük \(k\) ise pencereyi gürültülü veya alakasız metinle doldurup bütçeyi taşırabilir. Sağdaki kaydırıcıyla 128 token'lık bütçenin nasıl dolduğunu görün.`,
        en: R`[[retrieval-k|<b>Retrieval k</b>]] caps how many passages search hands to the model (distinct from Chapter 9's GPT decoding <code>top-k</code>, which caps next-token candidates). Small \(k\) risks missing the true passage; large \(k\) packs in distracting noise and can overflow the window. Use the slider on the right to see how a 128-token budget fills up.`,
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
        tr: R`Doğru pasaj bağlam penceresine girse bile dil modeli yine hata yapabilir: bir sayıyı başka bir cümleden karıştırabilir ya da kaynakta hiç olmayan bir cümleyi tırnak içine alıp "alıntı" diye sunabilir. Bu bölümdeki kontrollü deneyler [[grounding|<b>kanıta dayandırma (grounding)</b>]] disiplinini üç basamakta kurar:`,
        en: R`Even with the right passage in the prompt, a generator can still err: blending numbers across sentences or wrapping a fabricated sentence in quotation marks. The controlled experiments in this chapter build [[grounding|<b>grounding</b>]] in three steps:`,
      },
      {
        tr: R`<b>1) Serbest alıntıda</b> modelin kaynak metni kendi başına kopyalaması beklenir (uydurma alıntı riski yüksektir). <b>2) Cümle kimliği işaretçisinde</b> (<code>P1.2</code>) model yalnızca kısa bir kimlik yazar; gerçek cümle kaynak tablosundan deterministik kodla çekilir. <b>3) Önce dayanak</b> ([[reranking|yeniden sıralama]] + [[abstention|çekimserlik]]) ise üretimi bekletir: küçük bir seçici (üretim ortamında BERT Cross-Encoder) her cümleyi puanlar ve iki kapı uygular — en yüksek puan <b>eşiği</b> geçmeli ve ikinci adaydan en az <b>en küçük fark (marj)</b> kadar önde olmalıdır. İki kapıdan biri geçilmezse sistem tahminde bulunmak yerine çekimser kalır; üretimden sonra deterministik kontrol de sayı ile birimi seçilen cümlede ayrıca doğrular.`,
        en: R`<b>1) Free quotation</b> asks the model to copy text verbatim (high fabricated-quote risk). <b>2) Sentence-ID pointer</b> (<code>P1.2</code>) asks only for a short ID and looks up the exact sentence with deterministic code. <b>3) Evidence-first</b> ([[reranking|reranking]] + [[abstention|abstention]]) runs a ranker (in production, a BERT Cross-Encoder) before generation with two gates: the top score must clear a <b>threshold</b> and lead the runner-up by a minimum <b>margin</b>. Failing either gate triggers abstention; after generation, a deterministic check verifies the cited number and unit against the selected sentence.`,
      },
    ],
    model: {
      tr: R`<strong>Sayılarla:</strong> <a href="#deneme/rr-benchmarks" data-go="play:rr-benchmarks">Deneme alanındaki kontrollü kanıt kayıtlarında</a> serbest alıntıdan önce-dayanak mimarisine geçmek, kaynakla doğrulanmış cevap oranını belirgin biçimde yükseltir. Sağda eşik ve fark kapılarının nasıl çalıştığını kendiniz deneyin.`,
      en: R`<strong>In numbers:</strong> in the <a href="#deneme/rr-benchmarks" data-go="play:rr-benchmarks">controlled evidence records in the Playground</a>, moving from free quotation to evidence-first selection sharply increases verified grounded answers. Test the threshold and margin gates yourself on the right.`,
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
    idea: { tr: "2017 Kodlayıcı–Kod Çözücü, evrensel blok ve ViT", en: "2017 Encoder–Decoder, universal block & ViT" },
  },
  {
    n: "9",
    id: "gpt",
    title: { tr: "GPT", en: "GPT" },
    idea: { tr: "Decoder-only dönüşüm, canlı eğitim, SFT ve logit lens", en: "Decoder-only morph, live training, SFT & logit lens" },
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
      label: { tr: "Temiz akış", en: "Clean run" },
      failIdx: -1,
      symptom: {
        tr: "Her halka sağlam: K-17 ölçüm fişi dizinde var, hibrit RRF #1 sıraya çıkarıyor, 128 token bütçesine sığıyor, GPT doğru 18 mm değerini yazıp doğrulayıcıdan geçiriyor.",
        en: "Every stage succeeds: K-17's slip is indexed, hybrid RRF ranks it #1, it fits the 128-token budget, and GPT answers 18 mm cleanly past the verifier.",
      },
      example: {
        tr: "Çıktı: “K-17 ikinci okumada 18 mm yer değiştirdi (P1.1).” — doğrulama GEÇTİ.",
        en: "Output: “K-17 moved 18 mm at the second reading (P1.1).” — verification PASSED.",
      },
      fix: {
        tr: "Şimdi soldaki 4 hata aşamasından birini enjekte ederek boru hattının tam nerede kırıldığını görün!",
        en: "Now inject any of the 4 faults to see exactly where the pipeline breaks!",
      },
    },
    {
      label: { tr: "1. Korpusta yok", en: "1. Missing from corpus" },
      failIdx: 0,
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
      failIdx: 1,
      symptom: {
        tr: "Doğru belge korpusta var ama ilk k sonuç arasına giremedi.",
        en: "The right document exists, but did not rank inside the top k results.",
      },
      example: {
        tr: "Örnek: k = 1 iken 'K-17 saha özeti' sorgusu planlama notunu getirip ölçüm fişini 2. sırada bıraktı.",
        en: "Example: at k = 1, 'K-17 field summary' pulled the planning note and left the measurement slip at rank 2.",
      },
      fix: {
        tr: "Çözüm: Sorguyu netleştirin, k'yi artırın, parçalama boyutunu gözden geçirin veya hibrit (BM25 + BERT RRF) arama kullanın.",
        en: "Fix: refine the query, raise k, check chunking, or use hybrid (BM25 + BERT RRF) search.",
      },
    },
    {
      label: { tr: "3. Bütçe kesti", en: "3. Cut by context budget" },
      failIdx: 3,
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
      failIdx: 4,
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
  const nodes: Text[] = [
    { tr: "Dizin", en: "Index" },
    { tr: "BM25+BERT", en: "BM25+BERT" },
    { tr: "RRF+Kapı", en: "RRF+Gate" },
    { tr: "Bütçe", en: "Budget" },
    { tr: "GPT", en: "GPT" },
    { tr: "Doğrula", en: "Verify" },
  ];
  let active = 1;
  const pipeBox = h("div");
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
    const W = 520;
    const H = 74;
    const root = svg("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "tf-align-svg",
      role: "img",
      "aria-label": T({ tr: "Uçtan uca RAG boru hattı hata enjeksiyonu", en: "End-to-end RAG pipeline fault injection" }),
    });
    const bw = 72;
    const gap = 14;
    nodes.forEach((lbl, i) => {
      const x = 6 + i * (bw + gap);
      const broken = st.failIdx === i;
      const downstream = st.failIdx >= 0 && i > st.failIdx;
      const fill = broken ? "var(--critical)" : downstream ? "var(--surface-2)" : "var(--series-3)";
      root.append(
        svg("rect", {
          x,
          y: 16,
          width: bw,
          height: 36,
          rx: 8,
          fill,
          "fill-opacity": broken ? 0.24 : downstream ? 0.6 : 0.18,
          stroke: broken ? "var(--critical)" : downstream ? "var(--border)" : "var(--series-3)",
          "stroke-width": broken ? 2.2 : 1.4,
          "stroke-dasharray": downstream ? "4 3" : null,
        }),
      );
      root.append(svgText(x + bw / 2, 38, T(lbl), "tick", "middle"));
      if (broken) root.append(svgText(x + bw / 2, 65, T({ tr: "✕ HATA", en: "✕ FAULT" }), "tick", "middle"));
      else if (st.failIdx === -1 && i === nodes.length - 1)
        root.append(svgText(x + bw / 2, 65, T({ tr: "✓ TAMAM", en: "✓ OK" }), "tick", "middle"));
      if (i < nodes.length - 1) {
        root.append(
          svg("line", {
            x1: x + bw + 2,
            y1: 34,
            x2: x + bw + gap - 2,
            y2: 34,
            stroke: st.failIdx >= 0 && i >= st.failIdx ? "var(--critical)" : "var(--series-3)",
            "stroke-width": 1.8,
            "stroke-dasharray": st.failIdx >= 0 && i >= st.failIdx ? "3 2" : null,
          }),
        );
      }
    });
    pipeBox.replaceChildren(root);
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
    h("div", {
      class: "eb-head",
      text: T({ tr: "Uçtan uca RAG boru hattı · Hata enjekte et", en: "End-to-end RAG pipeline · Inject a fault" }),
    }),
    h("div", { class: "seg", role: "group", "aria-label": T({ tr: "Hata aşaması", en: "Failure stage" }) }, ...buttons),
    pipeBox,
    out,
  );
}

function searchChunkDemo(): HTMLElement {
  // 1) Interactive Hybrid Search mode comparator (BM25 vs Dense BERT vs Hybrid RRF)
  type SearchMode = "bm25" | "dense" | "rrf";
  let mode: SearchMode = "rrf";
  const docs = [
    {
      id: "P1",
      text: { tr: "K-17 numunesi ikinci okumada 18 mm yer değiştirdi.", en: "Specimen K-17 moved 18 mm at the second reading." },
      rLex: 1,
      rDense: 2,
    },
    {
      id: "P2",
      text: { tr: "Çelik çubuk çekme gerilmesini güvenle karşılar.", en: "Steel rebar safely carries tensile stress." },
      rLex: 3,
      rDense: 1,
    },
    {
      id: "P3",
      text: { tr: "Saha özeti: K-17 ikinci okuma planlandı.", en: "Field summary: K-17 second reading planned." },
      rLex: 2,
      rDense: 3,
    },
  ];
  const hybridOut = h("div", { class: "eb-rows", role: "status" });
  const modeBtns = (
    [
      ["bm25", { tr: "Yalnız BM25", en: "BM25 only" }],
      ["dense", { tr: "Yalnız BERT Yoğun", en: "BERT Dense only" }],
      ["rrf", { tr: "Hibrit RRF", en: "Hybrid RRF" }],
    ] as [SearchMode, Text][]
  ).map(([key, lbl]) => {
    const b = h("button", { type: "button", text: T(lbl) });
    b.addEventListener("click", () => {
      mode = key;
      paintHybrid();
    });
    return { key, b };
  });
  const paintHybrid = () => {
    modeBtns.forEach(({ key, b }) => b.setAttribute("aria-pressed", String(key === mode)));
    const ranked = [...docs].sort((a, b) => {
      if (mode === "bm25") return a.rLex - b.rLex;
      if (mode === "dense") return a.rDense - b.rDense;
      const rrfA = 1 / (60 + a.rLex) + 1 / (60 + a.rDense);
      const rrfB = 1 / (60 + b.rLex) + 1 / (60 + b.rDense);
      return rrfB - rrfA;
    });
    hybridOut.replaceChildren(
      h(
        "ol",
        { class: "tf-notes" },
        ...ranked.map((d) => {
          const rrfVal = 1 / (60 + d.rLex) + 1 / (60 + d.rDense);
          const tag =
            mode === "bm25"
              ? `BM25 #${d.rLex}`
              : mode === "dense"
                ? `BERT #${d.rDense}`
                : `RRF ${nf(rrfVal, 4)} (BM25 #${d.rLex} + BERT #${d.rDense})`;
          return h("li", {}, h("strong", { text: `${d.id} · ${tag}` }), " — ", T(d.text));
        }),
      ),
    );
  };
  paintHybrid();

  // 2) Live Overlapping Chunking Simulator with size & overlap sliders
  const sampleWords = T({
    tr: "Saha notu: ekip sabah sahaya girdi. Numune K-17 ikinci okumada 18 mm yer değiştirdi. İlk okuma 12 mm idi. C30/37 beton silindir numunesi 28 gün kür sonunda 34 MPa verdi.",
    en: "Field note: crew arrived on site. Specimen K-17 moved 18 mm at the second reading. First reading was 12 mm. C30/37 concrete cylinder reached 34 MPa after 28 days curing.",
  }).split(" ");
  let chunkSize = 10;
  let overlap = 3;
  const sizeInput = h("input", { type: "range", min: "6", max: "20", step: "1", value: String(chunkSize) }) as HTMLInputElement;
  const ovInput = h("input", { type: "range", min: "0", max: "5", step: "1", value: String(overlap) }) as HTMLInputElement;
  const sizeOut = h("output");
  const ovOut = h("output");
  const chunkOut = h("div", { class: "eb-rows", role: "status" });

  const paintChunks = () => {
    const safeOv = Math.min(overlap, chunkSize - 2);
    sizeOut.textContent = String(chunkSize);
    ovOut.textContent = String(safeOv);
    const step = chunkSize - safeOv;
    const chunks: string[] = [];
    for (let i = 0; i < sampleWords.length; i += step) {
      chunks.push(sampleWords.slice(i, i + chunkSize).join(" "));
      if (i + chunkSize >= sampleWords.length) break;
    }
    const intact = chunks.some((c) => c.includes("K-17") && c.includes("18 mm"));
    chunkOut.replaceChildren(
      h(
        "div",
        { class: "rag-chunk-list" },
        ...chunks.map((c, idx) =>
          h(
            "div",
            { class: `rag-chunk-chip${c.includes("K-17") && c.includes("18 mm") ? " intact" : ""}` },
            h("strong", { text: `#${idx + 1} ` }),
            c,
          ),
        ),
      ),
      h("p", {
        class: "sub",
        text: intact
          ? T({
              tr: `✓ ${chunks.length} parça üretildi (örtüşme: ${safeOv} kelime). “K-17” ile “18 mm” aynı parçada korundu!`,
              en: `✓ ${chunks.length} chunks produced (overlap: ${safeOv} words). “K-17” and “18 mm” stayed together in one chunk!`,
            })
          : T({
              tr: `⚠ ${chunks.length} parça üretildi — “K-17” ile “18 mm” ayrı parçalara bölündü! Örtüşmeyi (overlap) veya parça boyutunu artırın.`,
              en: `⚠ ${chunks.length} chunks produced — “K-17” and “18 mm” split across boundaries! Raise overlap or chunk size.`,
            }),
      }),
    );
  };
  sizeInput.addEventListener("input", () => {
    chunkSize = Number(sizeInput.value);
    paintChunks();
  });
  ovInput.addEventListener("input", () => {
    overlap = Number(ovInput.value);
    paintChunks();
  });
  paintChunks();

  return h(
    "div",
    { class: "t-demo eb-demo" },
    h("div", { class: "eb-head", text: T({ tr: "Hibrit arama: BM25 ↔ BERT Yoğun ↔ RRF", en: "Hybrid search: BM25 ↔ BERT Dense ↔ RRF" }) }),
    h("div", { class: "seg", role: "group", "aria-label": T({ tr: "Arama yöntemi", en: "Search mode" }) }, ...modeBtns.map((x) => x.b)),
    hybridOut,
    h("div", {
      class: "eb-head",
      text: T({ tr: "Canlı parçalama & örtüşme (Chunking + Overlap) simülatörü", en: "Live Chunking & Overlap simulator" }),
    }),
    h(
      "div",
      { class: "t-controls" },
      h("label", {}, T({ tr: "Parça boyutu (kelime) ", en: "Chunk size (words) " }), sizeInput, sizeOut),
      h("label", {}, T({ tr: "Örtüşme (overlap) ", en: "Overlap " }), ovInput, ovOut),
    ),
    chunkOut,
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
        0: R`\mathrm{tfidf}(w,d) = \mathrm{tf}(w,d)\cdot\ln\frac{N}{\mathrm{df}(w)}, \qquad \cos(q, d) = \frac{q\cdot d}{\lVert q\rVert\,\lVert d\rVert}`,
        1: R`\mathrm{RRF}(d) = \sum_{r \in \{\text{BM25},\,\text{BERT}\}} \frac{1}{k_0 + \mathrm{rank}_r(d)} \qquad (k_0 = 60)`,
      },
      searchChunkDemo,
    ],
    ["rr-budget", S.budget, {}, budgetDemo],
    ["rr-grounding", S.grounding, {}, groundingDemo],
    ["rr-limits", S.limits, {}, limitsDemo],
  ];

  const mathLinks: Record<string, string> = {
    "rr-why-rag": "rrm-metrics",
    "rr-search": "rrm-bm25",
    "rr-budget": "rrm-gates",
    "rr-grounding": "rrm-gates",
    "rr-limits": "rrm-rerank",
  };

  const sections = specs.map(([id, s, formulas, demo], idx) => {
    const paragraphs: (Node | null)[] = [];
    s.p.forEach((p, i) => {
      paragraphs.push(html("p", {}, p));
      if (formulas[i]) paragraphs.push(formula(formulas[i]));
    });
    paragraphs.push(html("div", { class: "in-model" }, s.model));
    return sectionCard(id, idx + 1, s.h, paragraphs, demo(), mathLinks[id] ?? null);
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
          tr: R`<b>Kendinizi sınayın:</b> (1) Model yanlış cevap verdiğinde önce modeli mi suçlamalıyız, yoksa hangi dört aşamayı sırayla denetlemeliyiz? (2) <code>C30/37</code> ve <code>K-17</code> gibi kodları ararken TF-IDF/BM25 neden çoğu zaman saf vektör aramasından keskindir? (3) Getirme sayısı <code>k</code> ile 9. bölümdeki (GPT) <code>top-k</code> arasındaki fark nedir? (4) Önce-dayanak seçicide tek başına puan eşiği yetmezken neden bir de "en küçük fark (marj)" kapısı koyarız?`,
          en: R`<b>Check yourself:</b> (1) When a RAG answer is wrong, which four stages should we inspect in order before blaming the generator? (2) Why does TF-IDF/BM25 often beat pure vector search on exact codes like <code>C30/37</code> or <code>K-17</code>? (3) What is the difference between retrieval <code>k</code> and Chapter 9's (GPT) decoding <code>top-k</code>? (4) Why does evidence-first selection enforce both a score threshold and a top-2 margin gate?`,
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
          href: "#matematik",
          class: "btn small",
          "data-go": "math",
          text: T({ tr: "BM25, RRF & Metrikler (Matematik) →", en: "BM25, RRF & Metrics (Math) →" }),
        }),
        h("a", {
          href: "#kodlama",
          class: "btn small",
          "data-go": "code",
          text: T({ tr: "Python RAG Kodlama →", en: "Python RAG Coding →" }),
        }),
        h("a", {
          href: "#alistirma",
          class: "btn small",
          "data-go": "practice",
          text: T({ tr: "10 Soru & Bitirme deneyi →", en: "10 Questions & Final experiment →" }),
        }),
      ),
    ),
  );

  panel.replaceChildren(intro, ...sections, recap);
}
