/**
 * Chapter 9, Theory tab: dedicated deep-dive into GPT — starting from the 2017
 * "Attention Is All You Need" architecture diagram, showing the surgical steps that
 * produced Decoder-only GPT, and animating every phase of next-token training.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { architectureSurgeryDemo } from "./architecture-surgery.ts";
import { gptInferenceVisualizer } from "./inference-visualizer.ts";
import { T } from "./page.ts";
import { kvCacheDemo, lifecycleDemo, modernGptDemo, parallelTargetsDemo, prelnDemo, trainingLoopDemo } from "./theory-demos.ts";

const R = String.raw;
const { html, formula, sectionCard, nextChapterCard } = KIT as {
  html: (tag: string, attrs: object, content: Text) => HTMLElement;
  formula: (tex: string) => HTMLElement;
  sectionCard: (id: string, num: number, title: Text, paragraphs: (Node | null)[], demo: Node, mathSection?: string | null) => HTMLElement;
  nextChapterCard: () => HTMLElement | null;
};

interface Section {
  h: Text;
  p: Text[];
  model: Text;
}

const INTRO = {
  h: { tr: "GPT: Attention Is All You Need'den canlı eğitime", en: "GPT: From Attention Is All You Need to live training" },
  p: [
    {
      tr: R`8. bölümde Transformer bloğunu ve ailesini bir bütün olarak tanıdık. Şimdi merceği bu ailenin en etkili koluna, [[gpt|<b>GPT</b>]]'ye (<i>Generative Pre-trained Transformer</i>) çeviriyoruz. 2017'deki <i>Attention Is All You Need</i> makalesi çeviri için iki kuleli (Kodlayıcı + Kod Çözücü) bir mimari önermişti; 2018'de GPT bu tasarımın yalnızca <b>tek-yönlü Kod Çözücü</b> kolunu alıp tek bir temel hedefle — <b>sonraki token tahmini</b> — devrim yarattı.`,
      en: R`Chapter 8 introduced the Transformer block and its family. Now we zoom in on its most influential branch: [[gpt|<b>GPT</b>]] (<i>Generative Pre-trained Transformer</i>). While the 2017 <i>Attention Is All You Need</i> paper proposed a two-tower Encoder–Decoder for translation, GPT (2018) kept only the <b>causal Decoder</b> tower and trained it on a single objective: <b>next-token prediction</b>.`,
    },
    {
      tr: R`Bu bölümde iki soruya tam görsel yanıt veriyoruz: <b>(1)</b> 2017'nin orijinal mimari çiziminden hangi parçalar çıkarılıp hangileri değiştirilerek GPT elde edildi? <b>(2)</b> Sonraki-token tahmini eğitimi sırasında ağırlıklar, aktivasyonlar, nedensel dikkat kafaları ve gradyanlar <b>ağın tamamında</b> aynı anda nasıl hareket eder?`,
      en: R`This chapter gives two visual answers: <b>(1)</b> which parts of the 2017 blueprint were removed or rewired to create GPT, and <b>(2)</b> how weights, activations, causal attention heads and gradients evolve <b>across the entire network at once</b> during next-token training.`,
    },
    {
      tr: R`<b>8 sekmenin haritası:</b> <i>Teori</i>'de 2017 mimarisinden GPT'ye dönüşümü, 6 fazlı eğitimi, 2B gömme uzayı çıkarımını, KV-Cache'i ve modern LLM evrimini izleyin; <i>Eğitim</i>'de canlı Float64 mini-GPT'yi (ve 1,07M arşiv/SFT deneylerini) çalıştırın; <i>Üretim</i>'de 1,07M GPT ile sıcaklık/top-p ve halüsinasyonu test edin; <i>Sohbet</i>'te Temel GPT ile SFT kopyasını karşılaştırın; <i>Katmanlar</i>'da 16 dikkat kafasını ve logit lens'i inceleyin; <i>Matematik</i>, <i>Kodlama</i> ve <i>Alıştırma</i> ile pekiştirin.`,
      en: R`<b>Map of the 8 tabs:</b> in <i>Theory</i> follow the 2017 → GPT morph, 6-phase training, 2D embedding-space inference, KV-Cache and modern LLM evolution; in <i>Training</i> train a live Float64 mini-GPT (plus 1.07M archive & SFT studies); in <i>Generate</i> test temperature/top-p and hallucination on the 1.07M GPT; in <i>Chat</i> compare Base GPT against its SFT copy; in <i>Layers</i> inspect all 16 heads and the logit lens; deepen with <i>Math</i>, <i>Coding</i> and <i>Practice</i>.`,
    },
  ],
  compare: {
    title: { tr: "2017 Transformer → GPT", en: "2017 Transformer → GPT" },
    head: [
      { tr: "Bileşen", en: "Component" },
      { tr: "2017 Transformer (Vaswani)", en: "2017 Transformer (Vaswani)" },
      { tr: "GPT (Decoder-Only)", en: "GPT (Decoder-Only)" },
    ],
    rows: [
      [
        { tr: "Kodlayıcı (Encoder)", en: "Encoder stack" },
        { tr: "6 katman, çift yönlü öz-dikkat", en: "6 layers, bidirectional self-attention" },
        { tr: "Tamamen çıkarıldı", en: "Completely removed" },
      ],
      [
        { tr: "Çapraz Dikkat", en: "Cross-Attention" },
        { tr: "Kodlayıcıdan K, V alır", en: "Reads K, V from Encoder" },
        { tr: "Tamamen çıkarıldı", en: "Completely removed" },
      ],
      [
        { tr: "Öz-Dikkat", en: "Self-Attention" },
        { tr: "Kod çözücüde nedensel maske", en: "Causal mask inside decoder" },
        { tr: "Tüm modelde yalnız nedensel maske (j ≤ t)", en: "Causal mask everywhere (j ≤ t)" },
      ],
      [
        { tr: "Normalizasyon & Aktivasyon", en: "Norm & Activation" },
        { tr: "Post-LN · ReLU", en: "Post-LN · ReLU" },
        { tr: "Pre-LN (GPT-2+) · GELU · E = Wᵀ", en: "Pre-LN (GPT-2+) · GELU · E = Wᵀ" },
      ],
      [
        { tr: "Eğitim hedefi", en: "Training objective" },
        { tr: "Kaynak → hedef çeviri (Seq2Seq)", en: "Source → target translation (Seq2Seq)" },
        { tr: "Tek akışta sonraki token P(xₜ₊₁ | x≤ₜ)", en: "Single-stream next token P(xₜ₊₁ | x≤ₜ)" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  surgery: {
    h: { tr: "Attention Is All You Need'den GPT'ye mimari dönüşüm", en: "Architectural morph: Attention Is All You Need → GPT" },
    p: [
      {
        tr: R`2017'de Vaswani ve arkadaşlarının çizdiği meşhur mimari iki ayrı kuleden oluşuyordu: sol kule (<b>Kodlayıcı</b>) kaynak cümleyi çift yönlü okuyup bir bellek üretiyor, sağ kule (<b>Kod Çözücü</b>) bu belleğe <b>Çapraz Dikkat</b> köprüsüyle bakarak çeviriyi kelime kelime yazıyordu. Çeviri için harika olan bu yapı, genel amaçlı metin üretimi için gereksiz bir ayrım taşıyordu: neden girdiyle çıktıyı iki farklı kuleye bölelim?`,
        en: R`The iconic 2017 blueprint by Vaswani et al. had two towers: the left <b>Encoder</b> read the source bidirectionally into a memory, and the right <b>Decoder</b> queried that memory through <b>Cross-Attention</b> while generating the target. Great for translation, yet for general language modeling it raised a simple question: why split input and output into two separate towers?`,
      },
      {
        tr: R`2018'de [[gpt|GPT-1]] bu iki kuleli çizimde üç yalın mimari değişiklik yaptı: <b>(1)</b> Sol Kodlayıcı kulesini tamamen çıkardı — artık bağlam da soru da cevap da tek bir token dizisi olarak girer. <b>(2)</b> Kodlayıcı kalkınca Kod Çözücü içindeki Çapraz Dikkat katmanını ve K/V köprüsünü sildi. <b>(3)</b> GPT-2 ile birlikte LayerNorm alt-katmanların önüne taşındı (<b>Pre-LN</b>), ReLU yerine pürüzsüz [[gelu|GELU]] geldi ve giriş gömme matrisi \(E\) ile çıkış tahmin katmanı \(E^\top\) birbirine bağlandı.`,
        en: R`[[gpt|GPT]] applied three clean surgical steps to the 2017 diagram: <b>(1)</b> drop the entire left Encoder tower so prompt, context and continuation share one sequence; <b>(2)</b> remove Cross-Attention and its K/V bridge inside the Decoder; <b>(3)</b> in GPT-2+, move LayerNorm before each sub-layer (<b>Pre-LN</b>), replace ReLU with smooth [[gelu|GELU]], and tie the input embedding matrix \(E\) to the output projection \(E^\top\).`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda <b>▶ Dönüşümü oynat</b> düğmesine basın ve 2017 çiziminin 5 adımda nasıl yalın bir GPT bloğuna dönüştüğünü izleyin. 5. adımda GPT-1'den GPT-3'e kadar aynı bloğun yalnızca N kez yığılarak nasıl büyüdüğünü karşılaştırın.`,
      en: R`<strong>Try it now:</strong> press <b>▶ Play morph</b> on the right and watch the 2017 paper diagram transform step by step into a clean Pre-LN GPT stack. At step 5, compare how GPT-1 through GPT-3 scale the exact same block by stacking N layers.`,
    },
  },
  causal: {
    h: {
      tr: "Tek bir ileri geçişte T paralel tahmin (Teacher Forcing)",
      en: "T parallel predictions in one forward pass (Teacher Forcing)",
    },
    p: [
      {
        tr: R`GPT'nin eğitim hedefi olasılık zincir kuralına dayanır: bir cümlenin olasılığı, her kelimenin kendinden öncekilere bağlı olasılıklarının çarpımıdır. Eğitimde cümleyi bir adım sağa kaydırırız: girdi dizisi \([x_0, x_1, \dots, x_{T-1}]\) iken hedef dizisi \([x_1, x_2, \dots, x_T]\) olur.`,
        en: R`GPT's objective comes straight from the chain rule of probability: the probability of a text is the product of each token's probability given everything before it. For training, we simply shift the sequence by one: inputs \([x_0, \dots, x_{T-1}]\), targets \([x_1, \dots, x_T]\).`,
      },
      {
        tr: R`İlk bakışta her kelimeyi tek tek beklemek gerekir gibi görünür (Bölüm 5'teki RNN'de olduğu gibi). Oysa [[causal-mask|nedensel maske]] (\(j > t\) için \(-\infty\)) her \(t\) konumunun geleceği görmesini matris içinde engellediği için, GPT <b>tüm \(T\) konumun gizli temsillerini, olasılıklarını ve kayıplarını tek bir paralel matris geçişinde</b> hesaplar. Eğitimde modele kendi tahmini yerine gerçek geçmiş token'ların verilmesine <b>teacher forcing</b> denir.`,
        en: R`At first glance this looks sequential (like Chapter 5's RNN). Yet because the [[causal-mask|causal mask]] places \(-\infty\) on every future cell \(j > t\), GPT computes <b>all \(T\) hidden states, probabilities and losses in one parallel forward pass</b>. Feeding ground-truth past tokens instead of the model's own guesses during training is called <b>teacher forcing</b>.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda <b>▶ Konumları tara</b> düğmesine basın veya bir token'a tıklayın. Satır aşağı indikçe açılan üçgene ve tek bir ileri geçişte toplanan 6 paralel kayba dikkat edin.`,
      en: R`<strong>Try it now:</strong> press <b>▶ Sweep positions</b> or click any input token. Watch the lower-triangular mask open row by row while all 6 next-token losses accumulate in one pass.`,
    },
  },
  pipeline: {
    h: { tr: "Sonraki-token eğitiminin 6 animasyonlu aşaması", en: "The 6 animated phases of next-token training" },
    p: [
      {
        tr: R`Bir GPT eğitim adımı rastgele sihir değil, altı net fiziksel aşamadan oluşan tekrarlı bir döngüdür: <b>(1) Gömme (E + P)</b> her token'ı vektöre çevirir; <b>(2) Maskeli Dikkat + FFN</b> önceki bağlamı harmanlar; <b>(3) Logitler & Çapraz Entropi</b> her konumda doğru sonraki kelimeye verilen olasılığı cezalandırır (\(L_t = -\ln p_t(y_t)\)).`,
        en: R`A single GPT training step is not magic — it is a crisp six-phase cycle: <b>(1) Embedding (E + P)</b> turns token IDs into vectors; <b>(2) Masked Attention + FFN</b> mixes past context; <b>(3) Logits & Cross-Entropy</b> scores the probability assigned to the true next token (\(L_t = -\ln p_t(y_t)\)).`,
      },
      {
        tr: R`Ardından geriye doğru üç aşama çalışır: <b>(4) Geri Yayılım</b> çıkış logitinde son derece sezgisel bir çekişme yaratır (\(\partial L/\partial z = p - \text{one\_hot}(y)\): doğru kelimenin puanı yukarı çekilir, yanlış bütün adaylar olasılıkları oranında aşağı itilir); <b>(5) Gradyan Kırpma</b> küresel norm 1,0'ı aşarsa adımı güvenle ölçekler; <b>(6) AdamW</b> her ağırlığı kendi momentumu ve ağırlık sönümüyle günceller.`,
        en: R`Then three backward/update phases run: <b>(4) Backpropagation</b> starts with an intuitive logit tug-of-war (\(\partial L/\partial z = p - \text{one\_hot}(y)\): pulling the true token UP and pushing every wrong candidate DOWN in proportion to its probability); <b>(5) Gradient Clipping</b> caps the global norm at 1.0; <b>(6) AdamW</b> moves every weight using momentum, adaptive scaling and decoupled weight decay.`,
      },
    ],
    model: {
      tr: R`<strong>Canlı ağ üzerinde görün:</strong> Sağdaki 6 fazı oynattıktan sonra <a href="#" data-go="train">Eğitim Stüdyosu</a>'nda <b>🔬 Ağır çekim (6 faz)</b> düğmesiyle aynı döngüyü gerçek Float64 ağırlıklar üzerinde adım adım izleyebilirsiniz.`,
      en: R`<strong>See it on a live network:</strong> after playing the 6 phases on the right, open the <a href="#" data-go="train">Training Studio</a> and click <b>🔬 Slow-motion (6 phases)</b> to watch the exact loop on real Float64 weights.`,
    },
  },
  preln: {
    h: { tr: "Post-LN'den Pre-LN'e: derin GPT'ler neden kararlı eğitilir?", en: "Post-LN vs Pre-LN: why deep GPTs train stably" },
    p: [
      {
        tr: R`2017 Transformer'ı ve GPT-1, katman normalizasyonunu artık toplamanın <i>dışına</i> koymuştu (<b>Post-LN</b>: \(x_{l+1} = \mathrm{LN}(x_l + F(x_l))\)). Bu düzen 6–12 katmanda dikkatli bir ısınma (warmup) takvimiyle çalışır, ama derinlik 24–96 katmana çıktığında geri yayılan gradyan her katmanda bir LayerNorm matrisinden geçmek zorunda kaldığı için ilk bloklarda kararsızlaşır.`,
        en: R`The 2017 Transformer and GPT-1 placed LayerNorm <i>outside</i> the residual addition (<b>Post-LN</b>: \(x_{l+1} = \mathrm{LN}(x_l + F(x_l))\)). This works at 6–12 layers with careful warmup, yet at 24–96 layers gradients must pass through a LayerNorm Jacobian at every single block, destabilizing early layers.`,
      },
      {
        tr: R`GPT-2 ile standart hâle gelen <b>Pre-LN</b> (\(x_{l+1} = x_l + F(\mathrm{LN}(x_l))\)), normalizasyonu alt-katmanın girişine çeker. Böylece ana [[residual-connection|artık akış]] tamamen temiz bir toplama otoyoluna dönüşür: son bloktan ilk bloğa uzanan türevde her zaman doğrudan bir birim matris (\(I\)) yolu vardır. Eğitim Stüdyosu'nda Pre-LN ve Post-LN'i canlı değiştirip katman gradyanlarını doğrudan karşılaştırabilirsiniz.`,
        en: R`Standardized by GPT-2, <b>Pre-LN</b> (\(x_{l+1} = x_l + F(\mathrm{LN}(x_l))\)) moves normalization inside each branch. The main [[residual-connection|residual stream]] becomes a clean additive highway: the derivative from the top layer to layer 1 always contains a direct identity term (\(I\)). In the Training Studio you can toggle Pre-LN vs Post-LN live and compare layer gradients directly.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağdaki derinlik sürgüsünü 4 katmandan 48 katmana sürükleyin ve iki mimaride 1. katmana ulaşan gradyan sinyalini karşılaştırın.`,
      en: R`<strong>Try it now:</strong> drag the depth slider from 4 to 48 layers and compare how cleanly the gradient reaches Layer 1 in Pre-LN versus Post-LN.`,
    },
  },
  lifecycle: {
    h: { tr: "Ham metinden asistana: GPT'nin 3 eğitim evresi", en: "From raw text to assistant: GPT's 3 training stages" },
    p: [
      {
        tr: R`Bugün sohbet ettiğimiz büyük GPT modelleri tek bir eğitim aşamasında ortaya çıkmaz; üç ardışık evreden geçer. <b>1. Ön eğitim (Pretraining):</b> Hesap bütçesinin %95+'ı burada harcanır — model trilyonlarca etiketsiz token üzerinde yalnızca sonraki token'ı tahmin eder ve bir <i>metin tamamlayıcı</i> (Temel GPT) olur.`,
        en: R`Modern conversational GPTs are shaped in three sequential stages. <b>1. Pretraining:</b> >95% of total compute goes here — the model predicts the next token across trillions of unlabelled tokens and becomes a raw <i>text completer</i> (base model).`,
      },
      {
        tr: R`<b>2. Gözetimli ince ayar ([[sft|SFT]]):</b> Aynı mimari, soru–cevap ve talimat örnekleriyle eğitilir; kayıp yalnızca cevap ve bitiş token'larına uygulanır. <b>3. Tercih hizalama (RLHF / DPO):</b> İki aday cevaptan hangisinin daha doğru, dürüst ve güvenli olduğu tercih verisiyle öğretilir. Yine de taze veya özel saha kayıtları için modeli harici kaynağa bağlamak gerekir (Bölüm 11: [[rag|RAG]]).`,
        en: R`<b>2. Supervised Fine-Tuning ([[sft|SFT]]):</b> the same architecture trains on curated Q&A and instruction pairs with loss masked to the reply and stop token. <b>3. Preference Alignment (RLHF / DPO):</b> preference pairs teach calibrated honesty, helpfulness and safety. Even then, private or fresh engineering facts require connecting the model to external sources (Chapter 11: [[rag|RAG]]).`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda 3 evre arasında geçiş yapın; ardından <a href="#" data-go="chat">Sohbet</a> sekmesinde Temel GPT ile SFT uygulanmış sohbet modelini yan yana çalıştırın ve <a href="#egitim/tw-chat-training" data-go="train:tw-chat-training">Eğitim sekmesindeki SFT kayıp maskelemesi</a> deneyini inceleyin.`,
      en: R`<strong>Try it now:</strong> switch between the 3 stages on the right; then compare Base GPT vs its SFT chat copy live in the <a href="#" data-go="chat">Chat</a> tab and inspect <a href="#egitim/tw-chat-training" data-go="train:tw-chat-training">SFT loss masking</a> inside Training.`,
    },
  },
  inference: {
    h: {
      tr: "Çıkarım döngüsü: Çıkış Matrisi (W_U), Sıcaklık ve 2B gömme uzayı",
      en: "Inference loop: Unembedding (W_U), Temperature & 2D embedding space",
    },
    p: [
      {
        tr: R`Eğitimde her token sütunu paralel kayıp üretir. <b>Çıkarımda (inference)</b> ise ağ bütün istem (prompt) token'larını bloklardan yukarı geçirse de <b>yalnızca en SON sütunun son vektörü</b> \(h_{\text{son}}\), <b>çıkış matrisi (Unembedding)</b> \(W_U\) (GPT-2+'ta bağlı gömme matrisi \(E^\top\)) ile çarpılarak sözlükteki her token için ham puan (<b>logit</b>) üretir: \(z_v = h_{\text{son}} \cdot E_v\). Geometrik olarak katmanlar son token'ın vektörünü gömme uzayında adım adım döndürüp bir sonraki kelimenin vektörüne yaklaştırır.`,
        en: R`During training, every column computes a loss in parallel. At <b>inference</b>, all prompt tokens pass upward through the blocks, yet <b>only the LAST column's final vector</b> \(h_{\text{last}}\) multiplies the <b>Unembedding matrix</b> \(W_U\) (tied to \(E^\top\) in GPT-2+) to score every vocabulary token: \(z_v = h_{\text{last}} \cdot E_v\). Geometrically, each layer steers the last token's vector across embedding space toward the next word's landmark.`,
      },
      {
        tr: R`[[temperature|Sıcaklık]] \(T\), Softmax'tan önce ham logitleri ölçekler (\(z_v / T\)): \(T \to 0\) dağılımı tek en yüksek puana kilitler (<b>açgözlü / greedy</b>); \(T > 1\) farkları yumuşatıp daha yaratıcı ama riskli adaylara pay verir. [[top-k-top-p|Top-k ve Top-p]] kuyruktaki zayıf adayları eledikten sonra bir token örneklenir, cümlenin sonuna eklenir ve döngü tekrarlanır; dizi bağlam penceresini aşarsa en eski token pencere dışına düşer.`,
        en: R`[[temperature|Temperature]] \(T\) divides logits before Softmax (\(z_v / T\)): \(T \to 0\) locks onto the single highest score (<b>greedy</b>), while \(T > 1\) flattens differences so surprising candidates gain probability. After [[top-k-top-p|Top-k and Top-p]] prune the tail, one token is sampled, appended to the prompt, and the loop repeats — once length exceeds the context window, the oldest token drops out.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Aşağıda solda GPT ağı alttan üste akarken, sağda aynı ağın 16B → 2B PCA gömme uzayını izleyin. <b>▶ Döngüyü oynat</b> veya <b>Katman +1</b> ile son token vektörünün hedef kelimenin üstüne nasıl oturduğunu görün; <b>Sıcaklık T</b> ve <b>[BAŞLA] (6-yol ayrımı)</b> ile olasılık halelerinin değişimini deneyin.`,
      en: R`<strong>Try it now:</strong> watch the GPT network flow bottom-to-top on the left while its real 16D → 2D PCA embedding space updates on the right. Press <b>▶ Play loop</b> or <b>Layer +1</b> to see the last vector land on the next word, then vary <b>Temperature T</b> and try <b>[START] (6-way fork)</b> to see probability halos expand.`,
    },
  },
  kvcache: {
    h: { tr: "Eğitim paralel, üretim sıralı: KV-Cache", en: "Parallel training, sequential generation: KV-Cache" },
    p: [
      {
        tr: R`Eğitimde cümlenin tamamı elimizde olduğu için \(T\) token'ın tamamı tek seferde paralel işlenir. Üretimde (inference) ise gelecekteki kelimeleri henüz bilmediğimiz için her seferinde tek bir yeni token üretip dizinin sonuna ekleriz — bu <b>özbağlanımlı (autoregressive)</b> döngüdür.`,
        en: R`In training, the whole sentence is known upfront, so all \(T\) tokens run in parallel. At inference time, future tokens do not exist yet — the model must generate one token, append it, and repeat in an <b>autoregressive</b> loop.`,
      },
      {
        tr: R`Saf bir döngüde her yeni adımda bütün geçmişi baştan geçirmek \(1 + 2 + \dots + T = O(T^2)\) işlem gerektirir. Oysa nedensel maske sayesinde geçmiş bir token'ın anahtar (\(K_j\)) ve değer (\(V_j\)) vektörleri sonradan gelen kelimelerden <b>hiç etkilenmez</b>! Onları bellekte saklayıp (<b>KV-Cache</b>) her yeni adımda yalnız son token'ın \(q_t, k_t, v_t\) vektörlerini hesaplamak maliyeti \(O(T)\)'ye indirir.`,
        en: R`A naive loop recomputes the entire prefix at every step, costing \(1 + 2 + \dots + T = O(T^2)\) projections. Yet because the causal mask prevents future tokens from altering past states, previous keys (\(K_j\)) and values (\(V_j\)) <b>never change</b>! Caching them (<b>KV-Cache</b>) means each new token only computes its own \(q_t, k_t, v_t\), slashing work to \(O(T)\).`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda KV-Cache düğmesini açıp kapatın ve üretilen token sayısını \(T = 10\)'a çıkarıp kazanılan hesap oranını görün.`,
      en: R`<strong>Try it now:</strong> toggle KV-Cache on/off and increase \(T\) to 10 to see the exact fraction of recomputation eliminated.`,
    },
  },
  modern: {
    h: {
      tr: "Ölçekleme yasaları, bağlam içi öğrenme ve modern GPT (RoPE · RMSNorm · SwiGLU · GQA)",
      en: "Scaling laws, in-context learning & modern GPT (RoPE · RMSNorm · SwiGLU · GQA)",
    },
    p: [
      {
        tr: R`Büyük dil modellerinin patlaması yalnızca daha büyük ağlar kurmaktan değil, <b>ölçekleme yasalarını</b> keşfetmekten geldi. Kaplan ve ark. (2020) kaybın parametre sayısı \(N\), veri boyutu \(D\) ve hesap bütçesi \(C \approx 6ND\) ile düzgün bir güç yasasına uyduğunu gösterdi. Ardından <b>Chinchilla</b> çalışması (Hoffmann ve ark., 2022) önemli bir düzeltme getirdi: sabit bir eğitim bütçesinde en düşük kayıp için parametre ve token sayısı birlikte büyümeli — pratik hesap-optimal kural \(D \approx 20N\) (ör. 70B model için 1,4 trilyon token). Bugünkü Llama/Gemma tarzı modeller ise çıkarımı ucuz tutmak için küçük ağları bunun çok üzerinde token'la eğitir.`,
        en: R`The modern LLM surge was guided by <b>scaling laws</b>. Kaplan et al. (2020) showed loss follows smooth power laws in parameter count \(N\), dataset tokens \(D\) and compute \(C \approx 6ND\). <b>Chinchilla</b> (Hoffmann et al., 2022) refined the optimal balance: for a fixed training budget, parameters and tokens should scale together at roughly \(D \approx 20N\) (e.g. 70B parameters on 1.4T tokens). Today's serving models (Llama/Gemma) intentionally train smaller networks on far more tokens to keep inference fast and cheap.`,
      },
      {
        tr: R`Yeterli ölçekte şaşırtıcı bir yetenek kendiliğinden doğar: <b>Bağlam İçi Öğrenme (In-Context Learning)</b>. İsteme 2–3 örnek koyduğunuzda (<i>few-shot</i>) modelin tek bir ağırlığı bile güncellenmez; ancak <a href="#" data-go="layers">Katmanlar</a> sekmesinde incelediğimiz <b>tümevarım kafaları</b> örnek desenini bağlamdan okuyup sonraki token dağılımını anında o göreve uyarlar. Günümüz GPT'leri de çekirdek Pre-LN bloğunu korurken dört nokta iyileştirmeyle hızlanır: mutlak konum yerine <b>RoPE</b>, LayerNorm yerine <b>RMSNorm</b>, GELU yerine <b>SwiGLU</b> ve KV-Cache belleğini 4–8× küçülten <b>GQA</b> (gruplanmış sorgu dikkati).`,
        en: R`At scale, an unexpected ability emerges: <b>In-Context Learning</b>. Placing 2–3 examples inside the prompt (<i>few-shot</i>) updates zero weights, yet the <b>induction heads</b> seen in the <a href="#" data-go="layers">Layers</a> tab read the prompt's pattern and steer next-token probabilities on the fly. Meanwhile, modern GPTs keep the exact Pre-LN causal skeleton while upgrading four details: <b>RoPE</b> for relative position, <b>RMSNorm</b> for faster normalization, <b>SwiGLU</b> for gated FFNs, and <b>GQA</b> (Grouped-Query Attention) to slash KV-Cache VRAM by 4–8×.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda üç görünüm arasında geçiş yapın — GQA kafa paylaşım oranını artırıp KV-Cache VRAM düşüşünü ölçün, Chinchilla rejimlerini karşılaştırın ve Zero-shot vs Few-shot farkını görün.`,
      en: R`<strong>Try it now:</strong> switch across the three tabs on the right — adjust the GQA sharing ratio to see KV-Cache VRAM drop, compare Chinchilla regimes, and contrast zero-shot vs few-shot prompting.`,
    },
  },
};

const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["gp-surgery", S.surgery, {}, architectureSurgeryDemo],
  [
    "gp-causal",
    S.causal,
    {
      0: R`P(x_1, \dots, x_T) = \prod_{t=1}^{T} P\big(x_t \mid x_1, \dots, x_{t-1}\big)`,
      1: R`L = -\frac{1}{T}\sum_{t=0}^{T-1} \ln P_\theta\big(y_t \mid x_0, \dots, x_t\big)`,
    },
    parallelTargetsDemo,
  ],
  [
    "gp-pipeline",
    S.pipeline,
    {
      1: R`\frac{\partial L_t}{\partial z_v} = p_v - \mathbf{1}[v = y_t]`,
    },
    trainingLoopDemo,
  ],
  [
    "gp-preln",
    S.preln,
    {
      1: R`\begin{aligned} \tilde x &= x_l + \mathrm{MaskedMHA}\!\big(\mathrm{LN}_1(x_l)\big) \\ x_{l+1} &= \tilde x + \mathrm{FFN}\!\big(\mathrm{LN}_2(\tilde x)\big) \end{aligned}`,
    },
    prelnDemo,
  ],
  [
    "gp-inference",
    S.inference,
    {
      1: {
        tr: R`z_v = h_{\text{son}} \cdot E_v, \qquad p_v = \frac{\exp(z_v / T)}{\sum_u \exp(z_u / T)}`,
        en: R`z_v = h_{\text{last}} \cdot E_v, \qquad p_v = \frac{\exp(z_v / T)}{\sum_u \exp(z_u / T)}`,
      },
    },
    gptInferenceVisualizer,
  ],
  ["gp-kvcache", S.kvcache, {}, kvCacheDemo],
  ["gp-lifecycle", S.lifecycle, {}, lifecycleDemo],
  [
    "gp-modern",
    S.modern,
    {
      0: R`C \approx 6 N D \text{ FLOP}, \qquad D_{\text{Chinchilla}} \approx 20 N`,
    },
    modernGptDemo,
  ],
];

const MATH_LINKS: Record<string, string> = {
  "gp-surgery": "gm2-arch",
  "gp-causal": "gm2-causal",
  "gp-pipeline": "gm2-loss",
  "gp-preln": "gm2-preln",
  "gp-lifecycle": "gm2-opt",
  "gp-inference": "gm2-loss",
  "gp-kvcache": "gm2-scale",
  "gp-modern": "gm2-scaling",
};

const RECAP = {
  h: { tr: "Özet: Tek kule, tek hedef, tam ölçek", en: "Recap: One tower, one objective, full scale" },
  p: {
    tr: R`GPT, 2017'nin iki kuleli Transformer'ından Kodlayıcıyı ve Çapraz Dikkati çıkarıp yalın bir <b>nedensel Kod Çözücü</b> yığını bıraktı; GPT-2 ile Pre-LN artık otoyolu, GELU ve ağırlık bağlamayı ekledi. Eğitimde nedensel maske sayesinde tek geçişte tüm \(T\) sonraki-token kaybını paralel hesaplar; üretimde ise KV-Cache ile adım adım yazar.`,
    en: R`GPT distilled the 2017 two-tower Transformer by removing the Encoder and Cross-Attention, keeping a streamlined <b>causal Decoder</b> stack enhanced with Pre-LN residual highways, GELU and tied embeddings. During training, causal masking computes all \(T\) next-token losses in parallel; at inference, KV-Cache reuses past keys and values step by step.`,
  },
  q: {
    tr: R`Kendinizi deneyin: (1) 2017 Transformer'dan hangi iki büyük bileşen çıkarılınca GPT bloğu kalır? (2) 7 token'lık bir eğitim dizisinden kaç adet sonraki-token hedefi çıkar ve kaç ileri geçiş gerekir? (3) Çıkış logitinde doğru token olasılığı 0,20 ise \(\partial L/\partial z_{\text{doğru}}\) kaçtır? (4) Pre-LN derin ağlarda gradyan akışını nasıl kolaylaştırır?`,
    en: R`Check yourself: (1) Which two major parts are removed from the 2017 Transformer to get GPT? (2) How many next-token targets come from a 7-token sequence, and how many forward passes are needed? (3) If the true token gets probability 0.20, what is \(\partial L/\partial z_{\text{true}}\)? (4) How does Pre-LN stabilize gradient flow in deep stacks?`,
  },
  a: {
    tr: R`(1) Sol Kodlayıcı (Encoder) kulesi ve Kod Çözücü içindeki Çapraz Dikkat (Cross-Attention) alt-katmanı. (2) 6 hedef (\(x_0 \to x_1, \dots, x_5 \to x_6\)) ve nedensel maske sayesinde yalnızca 1 paralel ileri geçiş. (3) \(p - 1 = 0{,}20 - 1 = -0{,}80\) (negatif gradyan, güncellemede o token'ın logitini yukarı iter). (4) LayerNorm'u alt-katmanın içine alarak ana artık toplama hattını kesintisiz bir birim-matris (\(I\)) otoyoluna dönüştürür.`,
    en: R`(1) The left Encoder tower and the Decoder's Cross-Attention sub-layer. (2) 6 targets (\(x_0 \to x_1, \dots, x_5 \to x_6\)) in just 1 parallel forward pass thanks to causal masking. (3) \(p - 1 = 0.20 - 1 = -0.80\) (negative gradient pushes that token's logit UP on update). (4) By moving LayerNorm inside each branch so the main residual sum forms an unobstructed identity (\(I\)) highway.`,
  },
};

let built = false;

function build(): void {
  const panel = $("#panel-theory") as HTMLElement;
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
  const intro = h(
    "div",
    { class: "card t-intro pc-intro", id: "gp-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );

  const sections = ORDER.map(([id, sec, formulas, demo], idx) => {
    const body: (Node | null)[] = [];
    sec.p.forEach((p, i) => {
      body.push(html("p", {}, p));
      const f = formulas[i];
      if (f) body.push(formula(typeof f === "string" ? f : T(f)));
    });
    body.push(html("div", { class: "in-model" }, sec.model));
    const card = sectionCard(id, idx + 1, sec.h, body, demo(), MATH_LINKS[id]);
    if (id === "gp-inference") card.classList.add("gp-inf-section");
    return card;
  });

  const recap = h(
    "div",
    { class: "card t-recap", id: "gp-recap" },
    h("h2", { text: T(RECAP.h) }),
    html("p", {}, RECAP.p),
    html("p", { class: "t-self" }, RECAP.q),
    h("details", { class: "t-answers" }, h("summary", { text: T({ tr: "Kısa cevaplar", en: "Short answers" }) }), html("p", {}, RECAP.a)),
    h(
      "div",
      { class: "chapter-next-actions" },
      h("button", {
        type: "button",
        class: "btn small primary",
        "data-go": "train",
        text: T({ tr: "Canlı GPT Eğitim Stüdyosu →", en: "Live GPT Training Studio →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "generate",
        text: T({ tr: "Üretim (1,07M GPT) →", en: "Generate (1.07M GPT) →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "chat",
        text: T({ tr: "Sohbet (Temel vs SFT) →", en: "Chat (Base vs SFT) →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "layers",
        text: T({ tr: "Katmanlar & Logit Lens →", en: "Layers & Logit Lens →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "code",
        text: T({ tr: "PyTorch & Hugging Face Kodlama →", en: "PyTorch & Hugging Face Coding →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "practice",
        text: T({ tr: "Alıştırmalarla kendini sına →", en: "Test yourself in Practice →" }),
      }),
      h("a", {
        class: "btn small",
        href: "siir-gpt.html",
        text: T({ tr: "Türkçe Şiir GPT (3,22M) →", en: "Turkish Poetry GPT (3.22M) →" }),
      }),
    ),
    nextChapterCard(),
  );

  panel.replaceChildren(intro, ...sections, recap);
  built = true;
}

build();
document.addEventListener("lang-change", () => {
  if (built) build();
});
