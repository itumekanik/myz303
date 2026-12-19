/*
 * Glossary: short definitions of the terms worth learning properly.
 *
 * - In explanation texts, [[key|text]] becomes a term link. Clicking it opens a small term
 *   card next to it; terms inside the card can be followed too (with a back button).
 * - The "Glossary" button in the top bar opens a searchable side panel with every term,
 *   grouped by topic, each with a link to the Theory or Coding section that shows it.
 *
 * Every chapter page loads it. A term's places may be on another chapter's page
 * ({ chapter, tab, section }; no chapter means the CNN page); they are listed with this page's first.
 *
 * Uses the helpers from i18n.js and core.js (L, h, $, nav, CHAPTER, TAB_NAMES, goToChapterPlace).
 */
import { hooks } from "../page.ts";
import { I18N, L } from "../i18n.js";
import { CHAPTER, PLACE_TITLES, TAB_NAMES, chapterOf } from "../core.js";


export const GLOSSARY_GROUPS = [
  { key: "neuron", title: { tr: "Yapay nöron ve perceptron", en: "The artificial neuron and the perceptron" } },
  { key: "mlp", title: { tr: "Çok katmanlı ağlar", en: "Multilayer networks" } },
  { key: "train", title: { tr: "Eğitim süreci", en: "The training process" } },
  { key: "data", title: { tr: "Veri ve değerlendirme", en: "Data and evaluation" } },
  { key: "layers", title: { tr: "Model ve katmanlar", en: "The model and its layers" } },
  { key: "run", title: { tr: "Modeli çalıştırmak", en: "Running the model" } },
  { key: "detect", title: { tr: "Nesne tespiti ve segmentasyon", en: "Object detection and segmentation" } },
  { key: "sequence", title: { tr: "Diziler ve tekrarlayan ağlar", en: "Sequences and recurrent networks" } },
  { key: "text", title: { tr: "Metin, token'lar ve gömmeler", en: "Text, tokens and embeddings" } },
  { key: "attention", title: { tr: "Dikkat", en: "Attention" } },
  { key: "transformer", title: { tr: "Transformer ve dil modelleri", en: "Transformers and language models" } },
  { key: "retrieval", title: { tr: "Kaynak bulma ve kanıta dayalı cevap (RAG)", en: "Retrieval and evidence-based answers (RAG)" } },
];

/*
 * name: shown in the current language, the other language is shown next to it.
 * aka:  extra words the search should find.
 * def:  the definition (static markup; [[key|text]] links another term).
 * model: how it looks in SimpleCNN (optional; modelLabel replaces the "In SimpleCNN" label).
 * see:  related terms (optional; ones already linked in the definition are skipped).
 * link: where the pages show it (optional): { chapter?, tab, section? } or a list of them.
 */
export const GLOSSARY = {
  // ------------------------------------------------------------------ the neuron (chapter 1)
  perceptron: {
    group: "neuron",
    name: { tr: "Perceptron", en: "Perceptron" },
    aka: ["algılayıcı", "rosenblatt"],
    def: {
      tr: "Frank Rosenblatt'ın 1958'de tanıttığı, örneklerden öğrenen ilk yapay nöron. Girdileri [[weight|ağırlıklarla]] çarpıp toplar, [[bias|bias]] ekler ve [[step-function|basamak fonksiyonuyla]] 0 ya da 1 der. Ağırlıklarını [[perceptron-rule|perceptron kuralıyla]] öğrenir. Karar sınırı düz olduğu için yalnızca [[linear-separability|doğrusal ayrılabilir]] verileri ayırabilir.",
      en: "The first artificial neuron that learns from examples, introduced by Frank Rosenblatt in 1958. It multiplies its inputs by [[weight|weights]], adds them up, adds a [[bias|bias]] and says 0 or 1 with a [[step-function|step function]]. It learns its weights with the [[perceptron-rule|perceptron rule]]. Its boundary is straight, so it can only separate [[linear-separability|linearly separable]] data.",
    },
    see: ["artificial-neuron", "decision-boundary", "xor-problem"],
    link: [{ chapter: "perceptron", tab: "theory", section: "p-intro" }, { chapter: "perceptron", tab: "code", section: "pc-class" }],
  },
  "artificial-neuron": {
    group: "neuron",
    name: { tr: "Yapay nöron", en: "Artificial neuron" },
    aka: ["nöron", "neuron", "birim", "unit", "node"],
    def: {
      tr: "Sinir ağlarının temel hesap birimi: girdilerin ağırlıklı toplamına [[bias|bias]] ekler ve sonucu bir [[activation|aktivasyon fonksiyonundan]] geçirir: \\(a = f(\\mathbf w\\cdot\\mathbf x + b)\\). [[perceptron|Perceptron]] basamak fonksiyonlu bir yapay nörondur; bugünkü ağlarda genellikle [[relu|ReLU]] kullanılır.",
      en: "The basic unit of computation in neural networks: it adds a [[bias|bias]] to the weighted sum of its inputs and passes the result through an [[activation|activation function]]: \\(a = f(\\mathbf w\\cdot\\mathbf x + b)\\). The [[perceptron|perceptron]] is an artificial neuron with a step function; today's networks mostly use [[relu|ReLU]].",
    },
    model: {
      tr: "FC1 katmanında 512, FC2'de 10 yapay nöron var; her biri yukarıdaki hesabı yapar.",
      en: "The FC1 layer has 512 artificial neurons and FC2 has 10; each does the computation above.",
    },
    link: { chapter: "perceptron", tab: "theory", section: "p-neuron" },
  },
  weight: {
    group: "neuron",
    name: { tr: "Ağırlık", en: "Weight" },
    aka: ["weights", "ağırlıklar", "w"],
    def: {
      tr: "Bir girdinin nörona ne kadar ve hangi yönde etki ettiğini belirleyen sayı. Girdi ağırlığıyla çarpılır: büyük pozitif ağırlık girdiyi \"evet\" tarafına, negatif ağırlık \"hayır\" tarafına iter, sıfıra yakın ağırlık girdiyi önemsiz kılar. Ağırlıklar eğitimde öğrenilen [[parameter|parametrelerdir]].",
      en: "The number that sets how strongly, and in which direction, an input affects a neuron. The input is multiplied by its weight: a large positive weight pushes the input towards \"yes\", a negative weight towards \"no\", a weight near zero makes the input unimportant. Weights are the [[parameter|parameters]] learned in training.",
    },
    modelLabel: { tr: "Geometrisi", en: "Its geometry" },
    model: {
      tr: "Ağırlık vektörü \\(\\mathbf w\\) [[decision-boundary|karar sınırına]] diktir ve 1 sınıfının tarafını gösterir.",
      en: "The weight vector \\(\\mathbf w\\) is perpendicular to the [[decision-boundary|decision boundary]] and points to the side of class 1.",
    },
    see: ["bias"],
    link: [{ chapter: "perceptron", tab: "theory", section: "p-neuron" }, { chapter: "perceptron", tab: "math", section: "pm-notation" }],
  },
  bias: {
    group: "neuron",
    name: { tr: "Bias (yanlılık)", en: "Bias" },
    aka: ["b", "eşik", "threshold", "sapma"],
    def: {
      tr: "Ağırlıklı toplama eklenen sabit sayı: \\(z = \\mathbf w\\cdot\\mathbf x + b\\). Nöronun eşiğini belirler: \\(b = -0{,}7\\) ise ağırlıklı toplamın 0,7'yi aşması gerekir. Geometride [[decision-boundary|karar sınırını]] kendine paralel kaydırır. Değeri hep 1 olan bir girdinin ağırlığı gibi düşünülebilir ve o da eğitimde öğrenilir.",
      en: "The constant added to the weighted sum: \\(z = \\mathbf w\\cdot\\mathbf x + b\\). It sets the neuron's threshold: with \\(b = -0.7\\) the weighted sum has to exceed 0.7. Geometrically it shifts the [[decision-boundary|decision boundary]] parallel to itself. It can be seen as the weight of an input that is always 1, and it is learned in training too.",
    },
    see: ["weight", "parameter"],
    link: [{ chapter: "perceptron", tab: "theory", section: "p-neuron" }, { chapter: "perceptron", tab: "math", section: "pm-notation" }],
  },
  "step-function": {
    group: "neuron",
    name: { tr: "Basamak fonksiyonu", en: "Step function" },
    aka: ["heaviside", "eşik fonksiyonu", "threshold function", "H(z)"],
    def: {
      tr: "Girdisi pozitifse 1, değilse 0 veren [[activation|aktivasyon fonksiyonu]]: \\(H(z) = 1\\) (\\(z > 0\\)), \\(H(z) = 0\\) (\\(z \\le 0\\)). [[perceptron|Perceptronun]] kararını verir. Eğimi \\(z = 0\\) dışında her yerde 0'dır (orada tanımsızdır) ve [[gradient|gradyan]] taşımadığı için çok katmanlı ağlarda sigmoid ya da [[relu|ReLU]] kullanılır.",
      en: "The [[activation|activation function]] that gives 1 if its input is positive and 0 otherwise: \\(H(z) = 1\\) (\\(z > 0\\)), \\(H(z) = 0\\) (\\(z \\le 0\\)). It makes the [[perceptron|perceptron]]'s decision. Its slope is 0 everywhere except at \\(z = 0\\), where it is undefined, so it carries no [[gradient|gradient]]; that is why multilayer networks use the sigmoid or [[relu|ReLU]].",
    },
    link: [{ chapter: "perceptron", tab: "theory", section: "p-neuron" }, { chapter: "perceptron", tab: "math", section: "pm-gd" }],
  },
  "logic-gate": {
    group: "neuron",
    name: { tr: "Mantık kapısı", en: "Logic gate" },
    aka: ["and", "or", "nand", "nor", "kapı", "gate", "truth table", "doğruluk tablosu"],
    def: {
      tr: "0/1 girdilerden 0/1 çıktı üreten basit kural. İki girdili kapının dört olası girdisi vardır: <b>AND</b> ikisi de 1 ise, <b>OR</b> en az biri 1 ise, <b>NAND</b> ikisi birden 1 değilse, <b>XOR</b> yalnızca biri 1 ise 1 verir. Tek bir [[perceptron|perceptron]] AND, OR ve NAND'ı öğrenebilir ama XOR'u öğrenemez ([[xor-problem|XOR problemi]]).",
      en: "A simple rule that turns 0/1 inputs into a 0/1 output. A two-input gate has four possible inputs: <b>AND</b> gives 1 if both are 1, <b>OR</b> if at least one is 1, <b>NAND</b> if not both are 1, <b>XOR</b> if exactly one is 1. A single [[perceptron|perceptron]] can learn AND, OR and NAND, but not XOR (the [[xor-problem|XOR problem]]).",
    },
    link: [{ chapter: "perceptron", tab: "theory", section: "p-neuron" }, { chapter: "perceptron", tab: "code", section: "pc-data" }],
  },
  "decision-boundary": {
    group: "neuron",
    name: { tr: "Karar sınırı", en: "Decision boundary" },
    aka: ["sınır", "boundary", "ayırıcı", "separator", "doğrusal sınıflandırıcı", "linear classifier"],
    def: {
      tr: "Girdi uzayında modelin kararının değiştiği yer. Perceptronda \\(\\mathbf w\\cdot\\mathbf x + b = 0\\) olan noktalardır: iki girdide bir doğru, çok girdide bir [[hyperplane|hiper düzlem]]. Bir yanı 1, diğer yanı 0 sınıfıdır. [[weight|Ağırlık vektörü]] sınıra diktir; [[bias|bias]] onu kaydırır. Sınırı düz olan modellere doğrusal sınıflandırıcı denir.",
      en: "Where the model's decision changes in the input space. For a perceptron it is the set of points with \\(\\mathbf w\\cdot\\mathbf x + b = 0\\): a line with two inputs, a [[hyperplane|hyperplane]] with many. One side is class 1, the other class 0. The [[weight|weight vector]] is perpendicular to it; the [[bias|bias]] shifts it. Models with a straight boundary are called linear classifiers.",
    },
    link: [{ chapter: "perceptron", tab: "theory", section: "p-boundary" }, { chapter: "perceptron", tab: "math", section: "pm-geometry" }],
  },
  hyperplane: {
    group: "neuron",
    name: { tr: "Hiper düzlem", en: "Hyperplane" },
    aka: ["hiperdüzlem", "düzlem", "plane"],
    def: {
      tr: "Doğrunun çok boyutlu karşılığı: \\(n\\) boyutlu uzayda \\(\\mathbf w\\cdot\\mathbf x + b = 0\\) denklemini sağlayan \\(n-1\\) boyutlu düz yüzey. 2 boyutta doğru, 3 boyutta düzlemdir. Bir perceptronun [[decision-boundary|karar sınırı]] her zaman bir hiper düzlemdir; 784 pikselli bir görüntüde 783 boyutludur.",
      en: "The many-dimensional version of a line: the flat \\(n-1\\)-dimensional surface of points satisfying \\(\\mathbf w\\cdot\\mathbf x + b = 0\\) in an \\(n\\)-dimensional space. It is a line in 2 dimensions and a plane in 3. A perceptron's [[decision-boundary|decision boundary]] is always a hyperplane; for an image of 784 pixels it has 783 dimensions.",
    },
    link: { chapter: "perceptron", tab: "math", section: "pm-geometry" },
  },
  "perceptron-rule": {
    group: "neuron",
    name: { tr: "Perceptron öğrenme kuralı", en: "Perceptron learning rule" },
    aka: ["öğrenme kuralı", "learning rule", "perceptron kuralı", "rosenblatt kuralı", "online"],
    def: {
      tr: "Rosenblatt'ın ağırlık güncelleme kuralı. Örnekler tek tek gösterilir; cevap doğruysa hiçbir şey değişmez, yanlışsa \\(\\mathbf w \\leftarrow \\mathbf w + \\eta\\,(y - \\hat y)\\,\\mathbf x\\) ve \\(b \\leftarrow b + \\eta\\,(y - \\hat y)\\). Her düzeltme o örneğin \\(z\\)'sini doğru yöne iter. Aslında \"perceptron ölçütü\" denen bir kaybın [[sgd|stokastik gradyan inişidir]].",
      en: "Rosenblatt's weight update rule. The examples are shown one at a time; if the answer is right nothing changes, if it is wrong \\(\\mathbf w \\leftarrow \\mathbf w + \\eta\\,(y - \\hat y)\\,\\mathbf x\\) and \\(b \\leftarrow b + \\eta\\,(y - \\hat y)\\). Each correction pushes that example's \\(z\\) the right way. It is in fact [[sgd|stochastic gradient descent]] on a loss called the \"perceptron criterion\".",
    },
    see: ["learning-rate", "epoch", "linear-separability"],
    link: [{ chapter: "perceptron", tab: "theory", section: "p-rule" }, { chapter: "perceptron", tab: "math", section: "pm-rule" }, { chapter: "perceptron", tab: "code", section: "pc-fit" }],
  },
  "linear-separability": {
    group: "neuron",
    name: { tr: "Doğrusal ayrılabilirlik", en: "Linear separability" },
    aka: ["doğrusal ayrılabilir", "linearly separable", "yakınsama", "convergence", "novikoff"],
    def: {
      tr: "İki sınıfın tek bir [[hyperplane|hiper düzlemle]] (iki boyutta tek bir doğruyla) ayrılabilmesi. Perceptron yakınsama teoremine göre veri doğrusal ayrılabilirse [[perceptron-rule|perceptron kuralı]] sonlu sayıda düzeltmeden sonra bütün örnekleri doğru sınıflandırır; değilse (örneğin XOR) sonsuza kadar düzeltme yapar.",
      en: "Two classes being separable by one [[hyperplane|hyperplane]] (one line in two dimensions). By the perceptron convergence theorem, if the data is linearly separable, the [[perceptron-rule|perceptron rule]] classifies every example correctly after a finite number of corrections; if not (XOR, for example), it keeps correcting forever.",
    },
    see: ["margin", "xor-problem"],
    link: [{ chapter: "perceptron", tab: "theory", section: "p-converge" }, { chapter: "perceptron", tab: "math", section: "pm-converge" }],
  },
  margin: {
    group: "neuron",
    name: { tr: "Marj", en: "Margin" },
    aka: ["boşluk", "gap", "gamma", "γ", "aralık"],
    def: {
      tr: "Bir [[decision-boundary|karar sınırı]] ile ona en yakın örnek arasındaki uzaklık. Marj büyükse sınıflar birbirinden belirgin biçimde ayrıdır. Perceptronun yaptığı düzeltme sayısı en fazla \\((R/\\gamma)^2\\)'dir (\\(\\gamma\\) marj, \\(R\\) en uzak örneğin, bias için eklenen 1 bileşeniyle, orijine uzaklığı; sınır ağırlıklar sıfırdan başlayınca geçerlidir; kesin tanımlar perceptron bölümünün Matematik sekmesinde): marj küçüldükçe öğrenme uzar.",
      en: "The distance between a [[decision-boundary|decision boundary]] and the example closest to it. A large margin means the classes are clearly apart. The number of corrections the perceptron makes is at most \\((R/\\gamma)^2\\) (\\(\\gamma\\) the margin, \\(R\\) the distance of the farthest example from the origin, with the extra 1 for the bias; the bound holds when the weights start at zero; the perceptron chapter's Math tab defines both exactly): the smaller the margin, the longer learning takes.",
    },
    link: [{ chapter: "perceptron", tab: "theory", section: "p-converge" }, { chapter: "perceptron", tab: "math", section: "pm-converge" }],
  },
  "xor-problem": {
    group: "neuron",
    name: { tr: "XOR problemi", en: "The XOR problem" },
    aka: ["xor", "exclusive or", "ya da", "minsky", "papert", "yapay zekâ kışı", "ai winter"],
    def: {
      tr: "XOR ([[logic-gate|mantık kapısı]]) doğrusal ayrılabilir olmadığı için tek bir [[perceptron|perceptronun]] onu öğrenememesi. Minsky ve Papert 1969'da bu tür sınırları gösterdi ve sinir ağlarına ilgi uzun süre azaldı. Çözüm perceptronları katman katman bağlamaktır (XOR = AND(OR, NAND)); bu [[hidden-layer|gizli katmanların]] eğitilmesi için de geri yayılım gerekir.",
      en: "A single [[perceptron|perceptron]] cannot learn XOR (a [[logic-gate|logic gate]]) because XOR is not linearly separable. Minsky and Papert showed limits like this in 1969, and interest in neural networks fell for a long time. The way out is to connect perceptrons in layers (XOR = AND(OR, NAND)); training those [[hidden-layer|hidden layers]] then needs backpropagation.",
    },
    see: ["linear-separability"],
    link: [{ chapter: "perceptron", tab: "theory", section: "p-xor" }, { chapter: "perceptron", tab: "math", section: "pm-xor" }],
  },
  "hidden-layer": {
    group: "neuron",
    name: { tr: "Gizli katman", en: "Hidden layer" },
    aka: ["hidden", "ara katman", "mlp", "çok katmanlı"],
    def: {
      tr: "Girdi ile çıktı arasında kalan katman; değerleri doğrudan gözlenmez ve onlar için bir \"doğru cevap\" yoktur. Veriyi, sonraki katmanın işini kolaylaştıran yeni bir gösterime çevirir: XOR'un dört noktası gizli katmanda doğrusal ayrılabilir hâle gelir. Ağırlıkları [[backprop|geri yayılımla]] öğrenilir.",
      en: "A layer between the input and the output; its values are not observed directly and there is no \"right answer\" for them. It turns the data into a new representation that makes the next layer's job easier: the four points of XOR become linearly separable in the hidden layer. Its weights are learned with [[backprop|backpropagation]].",
    },
    model: {
      tr: "Evrişim blokları ve FC1 gizli katmanlardır; yalnızca FC2'nin 10 çıktısının doğru cevabı bilinir.",
      en: "The convolution blocks and FC1 are hidden layers; only the 10 outputs of FC2 have a known right answer.",
    },
    link: [{ chapter: "perceptron", tab: "theory", section: "p-xor" }, { chapter: "mlp", tab: "theory", section: "ml-hidden" }],
  },
  // ------------------------------------------------------------------ multilayer networks (chapter 2)
  mlp: {
    group: "mlp",
    name: { tr: "Çok katmanlı ağ (MLP)", en: "Multilayer perceptron (MLP)" },
    aka: ["mlp", "multilayer perceptron", "çok katmanlı perceptron", "çok katmanlı algılayıcı", "çka", "ysa", "yapay sinir ağı", "ann", "artificial neural network", "ileri beslemeli ağ", "feedforward network", "dense network", "yoğun ağ"],
    def: {
      tr: "Nöronların katmanlar hâlinde dizildiği ve her katmanın bir öncekinin bütün çıktılarına bağlandığı ([[fully-connected|tam bağlı]]) ağ: girdi → bir ya da daha fazla [[hidden-layer|gizli katman]] → çıktı. Katmanlar arasında doğrusal olmayan bir [[activation|aktivasyon]] vardır; ağırlıklar [[backprop|geri yayılım]] ve [[gradient-descent|gradyan inişiyle]] öğrenilir. Adındaki \"perceptron\" tarihseldir: nöronları basamak yerine sigmoid, tanh ya da ReLU kullanır. Türkçe kaynaklarda çok katmanlı algılayıcı (ÇKA) da denir; derslerde çoğu zaman kısaca YSA (yapay sinir ağı, ANN) diye anılan klasik ağdır. YSA ise bütün ailenin adıdır: CNN de RNN de birer YSA'dır.",
      en: "A network whose neurons are arranged in layers, each layer connected to all the outputs of the previous one ([[fully-connected|fully connected]]): input → one or more [[hidden-layer|hidden layers]] → output. A nonlinear [[activation|activation]] sits between the layers; the weights are learned with [[backprop|backpropagation]] and [[gradient-descent|gradient descent]]. The \"perceptron\" in its name is historical: its neurons use a sigmoid, tanh or ReLU instead of the step. It is the classic network that courses often simply call an ANN (artificial neural network); ANN is the name of the whole family, though: CNNs and RNNs are ANNs too.",
    },
    model: {
      tr: "SimpleCNN'in sonundaki FC1 ve FC2 katmanları bir MLP'dir: evrişim katmanlarının çıkardığı 1024 özellikten 10 sınıfa karar verir.",
      en: "The FC1 and FC2 layers at the end of SimpleCNN are an MLP: it decides among the 10 classes from the 1024 features the convolution layers extract.",
    },
    link: [{ chapter: "mlp", tab: "theory", section: "ml-intro" }, { chapter: "mlp", tab: "play" }],
  },
  sigmoid: {
    group: "mlp",
    name: { tr: "Sigmoid", en: "Sigmoid" },
    aka: ["sigmoid", "lojistik", "logistic", "σ", "s eğrisi", "s-curve"],
    def: {
      tr: "\\(\\sigma(z) = 1 / (1 + e^{-z})\\): her sayıyı 0 ile 1 arasına sıkıştıran, S biçimli bir [[activation|aktivasyon]]. [[step-function|Basamak fonksiyonunun]] yumuşatılmış hâlidir ve her yerde türevlidir: \\(\\sigma'(z) = \\sigma(z)(1 - \\sigma(z))\\), en fazla 0,25. Çıktısı bir olasılık gibi okunur; bu yüzden iki sınıflı problemlerde çıktı nöronunda kullanılır. Gizli katmanlarda ise iki uçta türevi 0'a indiği için öğrenmeyi yavaşlatır ([[vanishing-gradient|kaybolan gradyan]]).",
      en: "\\(\\sigma(z) = 1 / (1 + e^{-z})\\): an S-shaped [[activation|activation]] that squeezes every number between 0 and 1. It is a smoothed [[step-function|step function]] with a derivative everywhere: \\(\\sigma'(z) = \\sigma(z)(1 - \\sigma(z))\\), at most 0.25. Its output reads like a probability, so it is used at the output neuron for two-class problems. In hidden layers it slows learning, because its derivative falls to 0 at both ends ([[vanishing-gradient|vanishing gradient]]).",
    },
    model: {
      tr: "SimpleCNN sigmoid kullanmaz: gizli katmanlarda ReLU, çıktıda 10 sınıf için softmax.",
      en: "SimpleCNN does not use the sigmoid: ReLU in the hidden layers, softmax over the 10 classes at the output.",
    },
    link: [{ chapter: "mlp", tab: "theory", section: "ml-act" }, { chapter: "mlp", tab: "math", section: "mm-act" }],
  },
  tanh: {
    group: "mlp",
    name: { tr: "tanh (hiperbolik tanjant)", en: "tanh (hyperbolic tangent)" },
    aka: ["tanh", "hiperbolik tanjant", "hyperbolic tangent"],
    def: {
      tr: "\\(\\tanh z = (e^z - e^{-z}) / (e^z + e^{-z})\\): [[sigmoid|sigmoid]]'in −1 ile 1 arasına gerilmiş hâli (\\(\\tanh z = 2\\sigma(2z) - 1\\)). Çıktısı sıfır merkezli olduğu için gizli katmanlarda genelde sigmoid'den iyi çalışır. Türevi \\(1 - \\tanh^2 z\\), en fazla 1; o da iki uçta 0'a iner.",
      en: "\\(\\tanh z = (e^z - e^{-z}) / (e^z + e^{-z})\\): the [[sigmoid|sigmoid]] stretched to lie between −1 and 1 (\\(\\tanh z = 2\\sigma(2z) - 1\\)). Its output is centred on zero, so in hidden layers it usually works better than the sigmoid. Its derivative is \\(1 - \\tanh^2 z\\), at most 1; it too falls to 0 at both ends.",
    },
    link: [{ chapter: "mlp", tab: "theory", section: "ml-act" }, { chapter: "mlp", tab: "code", section: "mc-act" }],
  },
  "chain-rule": {
    group: "mlp",
    name: { tr: "Zincir kuralı", en: "Chain rule" },
    aka: ["chain rule", "zincir", "türev", "derivative", "bileşke fonksiyon", "composite function"],
    def: {
      tr: "Bileşke bir fonksiyonun türevi, iç içe geçmiş fonksiyonların türevlerinin çarpımıdır: \\(y = f(g(x))\\) ise \\(dy/dx = f'(g(x)) \\cdot g'(x)\\). Bir değişken sonuca birden fazla yoldan etki ediyorsa yolların katkıları toplanır. [[backprop|Geri yayılım]], zincir kuralının bir ağın bütün ağırlıklarına düzenli bir sırayla, sondan başa doğru uygulanmasıdır.",
      en: "The derivative of a composite function is the product of the derivatives of the nested functions: if \\(y = f(g(x))\\), then \\(dy/dx = f'(g(x)) \\cdot g'(x)\\). If a variable affects the result along several paths, the contributions of the paths are added. [[backprop|Backpropagation]] is the chain rule applied to all the weights of a network in an orderly way, from the end to the start.",
    },
    link: [{ chapter: "mlp", tab: "theory", section: "ml-backprop" }, { chapter: "mlp", tab: "math", section: "mm-backprop" }],
  },
  "vanishing-gradient": {
    group: "mlp",
    name: { tr: "Kaybolan gradyan", en: "Vanishing gradient" },
    aka: ["vanishing gradient", "sönen gradyan", "doyma", "saturation", "exploding gradient", "patlayan gradyan"],
    def: {
      tr: "Derin bir ağda hata sinyalinin geriye giderken her katmanda bir aktivasyon türevi ve ağırlıklarla çarpılıp giderek küçülmesi; ilk katmanlar neredeyse hiç öğrenmez. [[sigmoid|Sigmoid]]'in türevi en fazla 0,25 olduğu için 10 katmanda türev çarpanlarının çarpımı en fazla milyonda birdir; ağırlıklar büyük değilse sinyal de o kadar küçülür. [[relu|ReLU]], dikkatli seçilmiş başlangıç ağırlıkları ve [[batchnorm|batch normalization]] bu sorunu azaltır. Tersi, sinyalin katman katman büyümesi, patlayan gradyandır.",
      en: "In a deep network, the error signal is multiplied by an activation derivative and weights at every layer on its way back and keeps shrinking; the first layers barely learn. The [[sigmoid|sigmoid]]'s derivative is at most 0.25, so over 10 layers the product of the derivative factors is at most a millionth; unless the weights are large, the signal shrinks as much. [[relu|ReLU]], carefully chosen initial weights and [[batchnorm|batch normalization]] reduce the problem. The opposite, a signal that grows layer by layer, is the exploding gradient.",
    },
    model: {
      tr: "SimpleCNN bu yüzden ReLU ve BatchNorm kullanır. Tekrarlayan ağlarda aynı sorun zamanda çıkar: 5. bölüm.",
      en: "That is why SimpleCNN uses ReLU and BatchNorm. In recurrent networks the same trouble appears in time: chapter 5.",
    },
    see: ["exploding-gradient", "lstm"],
    link: [
      { chapter: "mlp", tab: "math", section: "mm-act" },
      { chapter: "rnn", tab: "theory", section: "r-vanish" },
    ],
  },
  "local-minimum": {
    group: "mlp",
    name: { tr: "Yerel minimum", en: "Local minimum" },
    aka: ["local minimum", "yerel en küçük", "plato", "plateau", "takılmak", "stuck"],
    def: {
      tr: "Yakın çevresinde daha düşük kayıp bulunmayan nokta. Bu nokta tüm uzayın da en iyisi olabilir. Kayıp türevlenebilirse bir iç minimumda gradyan sıfırdır. Tersi her zaman doğru değildir. Örneğin f(x) = x³ için x = 0’da eğim sıfırdır ama solda daha küçük değerler vardır. XOR deneyinde kaybın yavaş değişmesi de tek başına minimuma ulaşıldığını göstermez.",
      en: "A point with no lower loss in some neighbourhood. It may also be a global minimum. At an interior minimum of a differentiable loss the gradient is zero. The converse can fail. For example, f(x) = x³ has zero slope at x = 0 but smaller values to the left. Slow progress on XOR alone does not prove a minimum has been reached.",
    },
    link: { chapter: "mlp", tab: "theory", section: "ml-hidden" },
  },
  "universal-approximation": {
    group: "mlp",
    name: { tr: "Evrensel yaklaşım teoremi", en: "Universal approximation theorem" },
    aka: ["universal approximation", "evrensel yaklaşım", "cybenko", "hornik"],
    def: {
      tr: "Tek gizli katmanlı bir ağın, yeterince nöronla, kapalı bir aralıktaki her sürekli fonksiyona istenen yakınlıkta yaklaşabileceğini söyleyen teorem (Cybenko 1989 sigmoid için; Hornik 1991; Leshno ve arkadaşları 1993 polinom olmayan her aktivasyon için). Kaç nöron gerektiğini, gradyan inişinin o ağırlıkları bulacağını ya da ağın iyi [[generalization|genelleyeceğini]] söylemez.",
      en: "The theorem that a network with one hidden layer can, with enough neurons, approximate any continuous function on a closed interval as closely as we like (Cybenko 1989 for the sigmoid; Hornik 1991; Leshno and colleagues 1993 for every non-polynomial activation). It does not say how many neurons it takes, that gradient descent will find those weights, or that the network will [[generalization|generalize]] well.",
    },
    link: [{ chapter: "mlp", tab: "theory", section: "ml-capacity" }, { chapter: "mlp", tab: "math", section: "mm-universal" }],
  },
  // ------------------------------------------------------------------ training
  hyperparameter: {
    group: "train",
    name: { tr: "Hiperparametre", en: "Hyperparameter" },
    aka: ["hyperparameters", "ayar", "settings"],
    def: {
      tr: "Eğitimden önce elle seçilen, modelin kendisinin öğrenmediği değer: [[epoch|epoch]] sayısı, [[learning-rate|öğrenme oranı]], [[batch|batch]] boyutu, [[dropout|dropout]] oranı, katman ve filtre sayıları… Modelin eğitimle öğrendiği değerlere ise [[parameter|parametre]] denir.",
      en: "A value chosen by hand before training, which the model does not learn: the number of [[epoch|epochs]], the [[learning-rate|learning rate]], the [[batch|batch]] size, the [[dropout|dropout]] rate, the number of layers and filters… The values the model does learn in training are called [[parameter|parameters]].",
    },
    model: {
      tr: "Hiperparametreler [[val-set|doğrulama]] sonucuna bakılarak seçilir, test sonucuna bakılarak değil.",
      en: "Hyperparameters are chosen by the [[val-set|validation]] result, never by the test result.",
    },
    link: { tab: "code", section: "c-config" },
  },
  epoch: {
    group: "train",
    name: { tr: "Epoch", en: "Epoch" },
    aka: ["epok", "devir", "tur", "epochs"],
    def: {
      tr: "Eğitim verisinin tamamının modelden bir kez geçirilmesi. Veri [[batch|batch]]'ler hâlinde verilirse bir epoch, batch sayısı kadar [[step|eğitim adımından]] oluşur (perceptronda her örnek ayrı bir adımdır). Genellikle her epoch sonunda model [[val-set|doğrulama setinde]] ölçülür.",
      en: "One pass of the whole training set through the model. When the data comes in [[batch|batches]], one epoch consists of as many [[step|training steps]] as there are batches (for the perceptron every example is its own step). The model is usually measured on the [[val-set|validation set]] after every epoch.",
    },
    model: {
      tr: "48.000 eğitim görüntüsü / 256 = 188 batch, yani epoch başına 188 adım.",
      en: "48,000 training images / 256 = 188 batches, i.e. 188 steps per epoch.",
    },
    link: [{ tab: "code", section: "c-train-loop" }, { chapter: "perceptron", tab: "theory", section: "p-rule" }],
  },
  batch: {
    group: "train",
    name: { tr: "Batch (mini-batch)", en: "Batch (mini-batch)" },
    aka: ["batch size", "batch boyutu", "yığın", "mini batch", "minibatch", "parti"],
    def: {
      tr: "Modele aynı anda verilen küçük örnek grubu (görüntü, cümle, zaman dizisi…). Gruptaki örneklerin [[loss|kaybının]] ortalaması alınır ve ağırlıklar bu ortalamanın [[gradient|gradyanıyla]] bir kez güncellenir. Tüm veriyle tek adım atmak yavaş, tek tek her örnekle adım atmak gürültülü olurdu; batch ikisi arasında dengedir.",
      en: "A small group of examples (images, sentences, sequences…) given to the model at once. The [[loss|losses]] of the group are averaged and the weights are updated once with the [[gradient|gradient]] of that average. One step over all the data is slow and one step per example is noisy; a batch balances the two.",
    },
    model: {
      tr: "Batch boyutu 256; bir batch [[tensor|tensörünün]] şekli (256, 1, 28, 28).",
      en: "The batch size is 256; a batch [[tensor|tensor]] has the shape (256, 1, 28, 28).",
    },
    see: ["epoch", "step"],
    link: [{ chapter: "mlp", tab: "theory", section: "ml-loss" }, { tab: "code", section: "c-data" }],
  },
  step: {
    group: "train",
    name: { tr: "Eğitim adımı (iterasyon)", en: "Training step (iteration)" },
    aka: ["iteration", "iterasyon", "adım", "step", "update", "güncelleme"],
    def: {
      tr: "Tek bir [[batch|batch]] için yapılan işlerin tamamı: [[forward-pass|ileri yayılım]], [[loss|kaybın]] hesaplanması, [[backprop|geri yayılım]] ve [[optimizer|optimizer]]'ın ağırlıkları bir kez güncellemesi. Eğitim, bu adımın binlerce kez tekrarlanmasıdır.",
      en: "Everything done for one [[batch|batch]]: the [[forward-pass|forward pass]], computing the [[loss|loss]], [[backprop|backpropagation]], and one weight update by the [[optimizer|optimizer]]. Training is this step repeated thousands of times.",
    },
    see: ["epoch"],
    link: { tab: "code", section: "c-train-epoch" },
  },
  "forward-pass": {
    group: "train",
    name: { tr: "İleri yayılım", en: "Forward pass" },
    aka: ["forward", "ileri geçiş", "model(x)"],
    def: {
      tr: "Girişin katmanlardan sırayla geçirilip çıktının hesaplanması. PyTorch'ta <code>model(x)</code> çağrısı, modelin <code>forward</code> metodunu çalıştırır. Eğitimde ileri yayılımı [[backprop|geri yayılım]] izler; [[inference|çıkarımda]] yalnızca ileri yayılım yapılır.",
      en: "Passing the input through the layers in order to compute the output. In PyTorch, calling <code>model(x)</code> runs the model's <code>forward</code> method. In training the forward pass is followed by [[backprop|backpropagation]]; [[inference|inference]] is the forward pass alone.",
    },
    model: {
      tr: "1×28×28 → 32×24×24 → 32×12×12 → 64×8×8 → 64×4×4 → 1024 → 512 → 10 [[logit|logit]].",
      en: "1×28×28 → 32×24×24 → 32×12×12 → 64×8×8 → 64×4×4 → 1024 → 512 → 10 [[logit|logits]].",
    },
    link: [{ tab: "code", section: "c-forward" }, { chapter: "mlp", tab: "math", section: "mm-forward" }],
  },
  loss: {
    group: "train",
    name: { tr: "Kayıp (loss) fonksiyonu", en: "Loss function" },
    aka: ["loss", "kayıp", "maliyet", "cost", "hata", "error", "objective", "amaç fonksiyonu"],
    def: {
      tr: "Bir tahmini hedefle karşılaştırıp eğitimde küçültmek istediğimiz bir sayı üretir. Örneğin [[cross-entropy|çapraz entropi]], doğru sınıfa %90 olasılık veren tahmine %60 verenden daha küçük kayıp verir. İki tahmin de doğru sayılabilir. [[accuracy|Doğruluk]] aynı kalırken ortalama kayıp değişebilir.",
      en: "A loss compares a prediction with its target and produces a number to minimize in training. For example, [[cross-entropy|cross-entropy]] assigns lower loss to 90% probability on the correct class than to 60%. Both predictions can be correct. Average loss can change while [[accuracy|accuracy]] stays the same.",
    },
    model: {
      tr: "Kayıp fonksiyonu [[cross-entropy|cross-entropy]]. Eğitim yaklaşık 2,3'ten başlar: rastgele tahmin yapan bir modelin kaybı (ln 10).",
      en: "The loss function is [[cross-entropy|cross-entropy]]. Training starts at about 2.3: the loss of a model that guesses at random (ln 10).",
    },
    link: [{ tab: "theory", section: "t-softmax" }, { chapter: "perceptron", tab: "math", section: "pm-gd" }, { chapter: "mlp", tab: "theory", section: "ml-loss" }],
  },
  "cross-entropy": {
    group: "train",
    name: { tr: "Çapraz entropi (cross-entropy)", en: "Cross-entropy" },
    aka: ["CrossEntropyLoss", "log loss", "negative log likelihood", "nll", "capraz entropi"],
    def: {
      tr: "Sınıflandırmanın standart kayıp fonksiyonu: doğru sınıfa verilen olasılığın negatif logaritması, <span class=\"g-formula\">\\(L = -\\log p_{\\text{doğru}}\\)</span>. Doğru sınıfa 0,9 olasılık verilirse kayıp 0,11; 0,1 verilirse 2,3'tür. Yanlış bir sınıftan emin olmak en ağır cezayı alır.",
      en: "The standard loss for classification: the negative logarithm of the probability given to the correct class, <span class=\"g-formula\">\\(L = -\\log p_{\\text{correct}}\\)</span>. A probability of 0.9 on the correct class gives a loss of 0.11; 0.1 gives 2.3. Being sure of a wrong class is punished hardest.",
    },
    model: {
      tr: "PyTorch'un <code>nn.CrossEntropyLoss</code>'u [[softmax|softmax]]'i kendi içinde uygular; bu yüzden model ham [[logit|logit]] döndürür.",
      en: "PyTorch's <code>nn.CrossEntropyLoss</code> applies [[softmax|softmax]] itself, so the model returns raw [[logit|logits]].",
    },
    link: [{ tab: "theory", section: "t-softmax" }, { chapter: "mlp", tab: "math", section: "mm-loss" }],
  },
  gradient: {
    group: "train",
    name: { tr: "Gradyan", en: "Gradient" },
    aka: ["türev", "derivative", "grad", "∇", "gradyen"],
    def: {
      tr: "Kaybın her ağırlığa göre türevi: bir ağırlık biraz artarsa kaybın hangi yönde ve ne kadar değişeceğini söyler. Tüm ağırlıkların gradyanları birlikte, kaybın en hızlı arttığı yönü gösterir; [[gradient-descent|gradyan inişi]] bunun tersine gider.",
      en: "The derivative of the loss with respect to each weight: it tells in which direction, and how much, the loss changes when that weight grows a little. Together, the gradients of all weights point to where the loss grows fastest; [[gradient-descent|gradient descent]] goes the opposite way.",
    },
    model: {
      tr: "<code>loss.backward()</code> çağrısından sonra her ağırlığın gradyanı kendi <code>.grad</code> alanındadır.",
      en: "After <code>loss.backward()</code>, each weight's gradient is in its own <code>.grad</code> field.",
    },
    see: ["backprop"],
    link: [{ chapter: "mlp", tab: "theory", section: "ml-loss" }, { chapter: "mlp", tab: "theory", section: "ml-backprop" }, { tab: "theory", section: "t-opt" }],
  },
  backprop: {
    group: "train",
    name: { tr: "Geri yayılım (backpropagation)", en: "Backpropagation" },
    aka: ["backward", "backprop", "zincir kuralı", "chain rule", "loss.backward"],
    def: {
      tr: "Tüm [[gradient|gradyanları]] verimli hesaplayan yöntem. Kayıptan başlayıp katmanlar boyunca geriye doğru ilerler; türev, zincir kuralıyla her katmandan bir öncekine aktarılır. Böylece yüz binlerce ağırlığın gradyanı, bir [[forward-pass|ileri yayılımla]] aynı mertebede bir maliyetle bulunur.",
      en: "The method that computes all [[gradient|gradients]] efficiently. It starts at the loss and moves backward through the layers, passing the derivative from each layer to the one before it with the chain rule. That gives the gradients of hundreds of thousands of weights at a cost of the same order as a [[forward-pass|forward pass]].",
    },
    model: {
      tr: "PyTorch'ta tek satırdır: <code>loss.backward()</code>.",
      en: "In PyTorch it is a single line: <code>loss.backward()</code>.",
    },
    link: [{ tab: "theory", section: "t-opt" }, { chapter: "mlp", tab: "theory", section: "ml-backprop" }, { chapter: "mlp", tab: "math", section: "mm-backprop" }],
  },
  "gradient-descent": {
    group: "train",
    name: { tr: "Gradyan inişi", en: "Gradient descent" },
    aka: ["gradient descent", "iniş", "descent", "eğim inişi"],
    def: {
      tr: "Ağırlıkları [[gradient|gradyanın]] tersi yönünde küçük adımlarla kaydırarak kaybı azaltma yöntemi: <span class=\"g-formula\">\\(\\theta \\leftarrow \\theta - \\eta\\, \\nabla L\\)</span>. Adımın büyüklüğünü [[learning-rate|öğrenme oranı]] η belirler. Bir vadiden aşağı, her an en dik iniş yönünde yürümeye benzer.",
      en: "Lowering the loss by moving the weights in small steps opposite to the [[gradient|gradient]]: <span class=\"g-formula\">\\(\\theta \\leftarrow \\theta - \\eta\\, \\nabla L\\)</span>. The [[learning-rate|learning rate]] η sets the step size. It is like walking down a valley, always in the steepest downhill direction.",
    },
    see: ["sgd", "adam"],
    link: [{ tab: "theory", section: "t-opt" }, { chapter: "perceptron", tab: "math", section: "pm-gd" }, { chapter: "mlp", tab: "theory", section: "ml-loss" }],
  },
  "learning-rate": {
    group: "train",
    name: { tr: "Öğrenme oranı (learning rate)", en: "Learning rate" },
    aka: ["lr", "η", "eta", "adım büyüklüğü", "step size", "ogrenme orani"],
    def: {
      tr: "[[gradient-descent|Gradyan inişinde]] güncellemenin büyüklüğünü ölçekleyen sayı (η). Gradyan 2, η = 0,1 ise ağırlıktan 0,2 çıkarırız. Çok küçük bir değer öğrenmeyi yavaşlatabilir. Çok büyük bir değer minimumun ötesine atlayıp kaybı artırabilir.",
      en: "The number η that scales each [[gradient-descent|gradient descent]] update. With gradient 2 and η = 0.1, subtract 0.2 from the weight. A small rate can slow learning. Too large a rate can overshoot the minimum and increase loss.",
    },
    model: { tr: "[[adam|Adam]] ile η = 0,001.", en: "η = 0.001 with [[adam|Adam]]." },
    link: [{ tab: "theory", section: "t-opt" }, { chapter: "perceptron", tab: "theory", section: "p-rule" }, { chapter: "mlp", tab: "theory", section: "ml-loss" }],
  },
  optimizer: {
    group: "train",
    name: { tr: "Optimizer (eniyileyici)", en: "Optimizer" },
    aka: ["optimizasyon", "optimization", "eniyileme", "torch.optim", "optimiser"],
    def: {
      tr: "[[gradient|Gradyanları]] kullanarak ağırlıkları güncelleyen algoritma. En basiti [[sgd|SGD]]'dir; [[momentum|momentum]] ve [[adam|Adam]] gibi yöntemler geçmiş adımların bilgisini de kullanarak daha hızlı ve kararlı ilerler. <code>optimizer.step()</code> güncellemeyi yapar, <code>optimizer.zero_grad()</code> gradyanları sıfırlar.",
      en: "The algorithm that updates the weights using the [[gradient|gradients]]. The simplest is [[sgd|SGD]]; methods such as [[momentum|momentum]] and [[adam|Adam]] also use information from earlier steps to move faster and more steadily. <code>optimizer.step()</code> makes the update, <code>optimizer.zero_grad()</code> resets the gradients.",
    },
    model: {
      tr: "<code>optim.Adam(model.parameters(), lr=0.001)</code>",
      en: "<code>optim.Adam(model.parameters(), lr=0.001)</code>",
    },
    link: { tab: "code", section: "c-setup-train" },
  },
  sgd: {
    group: "train",
    name: { tr: "SGD (stokastik gradyan inişi)", en: "SGD (stochastic gradient descent)" },
    aka: ["stochastic gradient descent", "stokastik"],
    def: {
      tr: "[[gradient-descent|Gradyan inişinin]], tüm veri yerine her adımda tek bir [[batch|batch]] ile yapılan hâli. Gradyan tek bir batch'ten hesaplandığı için gürültülüdür (\"stokastik\" = rastgele), ama adımlar çok daha ucuzdur; bu gürültü bazen daha iyi çözümler bulmaya bile yardım eder.",
      en: "[[gradient-descent|Gradient descent]] done with one [[batch|batch]] per step instead of all the data. The gradient comes from a single batch, so it is noisy (\"stochastic\" = random), but the steps are much cheaper, and the noise sometimes even helps find better solutions.",
    },
    see: ["momentum", "adam"],
    link: [{ tab: "theory", section: "t-opt" }, { chapter: "perceptron", tab: "math", section: "pm-gd" }, { chapter: "mlp", tab: "math", section: "mm-train" }],
  },
  momentum: {
    group: "train",
    name: { tr: "Momentum", en: "Momentum" },
    aka: ["ivme", "heavy ball"],
    def: {
      tr: "[[optimizer|Optimizer]]'ın, geçmiş adımların yönünü bir hız gibi biriktirip yeni adıma eklemesi. Tutarlı yönlerde hızlanır; ileri geri salınan yönlerde ise salınımlar birbirini sönümler. Yokuş aşağı yuvarlanan ağır bir topa benzer.",
      en: "The [[optimizer|optimizer]] keeps a running velocity of the past steps' directions and adds it to each new step. It speeds up along consistent directions, while back-and-forth oscillations cancel out. Like a heavy ball rolling downhill.",
    },
    see: ["sgd", "adam"],
    link: { tab: "theory", section: "t-opt" },
  },
  adam: {
    group: "train",
    name: { tr: "Adam", en: "Adam" },
    aka: ["adaptive moment estimation"],
    def: {
      tr: "En yaygın kullanılan [[optimizer|optimizer]]. [[momentum|Momentuma]] ek olarak her ağırlığın gradyanının ne kadar büyük olduğunu da izler ve adımı ağırlık başına ölçekler: büyük gradyanlı ağırlıklar temkinli, küçük gradyanlılar daha cesur adımlar atar. Bu yüzden [[learning-rate|öğrenme oranı]] seçimine daha az duyarlıdır.",
      en: "The most widely used [[optimizer|optimizer]]. On top of [[momentum|momentum]], it tracks how large each weight's gradient is and scales the step per weight: weights with large gradients take careful steps, those with small gradients bolder ones. That makes it less sensitive to the choice of [[learning-rate|learning rate]].",
    },
    model: {
      tr: "lr = 0,001; β₁ = 0,9 ve β₂ = 0,999 (PyTorch varsayılanları).",
      en: "lr = 0.001; β₁ = 0.9 and β₂ = 0.999 (PyTorch defaults).",
    },
    see: ["sgd"],
    link: { tab: "theory", section: "t-opt" },
  },
  "moving-average": {
    group: "train",
    name: { tr: "Hareketli ortalama", en: "Moving average" },
    aka: ["EMA", "üstel hareketli ortalama", "exponential moving average", "yumuşatma", "smoothing", "ortalama", "average"],
    def: {
      tr: "Gürültülü bir dizinin genel eğilimini görmek için her noktada son değerlerin ortalamasını almak. Burada kullanılan <b>üstel</b> hareketli ortalamada her yeni değer ortalamaya küçük bir payla katılır, eski değerlerin etkisi giderek azalır: <span class=\"g-formula\">\\(m \\leftarrow 0{,}95\\, m + 0{,}05\\, x\\)</span> BatchNorm'un sakladığı ortalama ve varyans da böyle güncellenir; orada katsayılar 0,9 ve 0,1'dir.",
      en: "Averaging the most recent values at each point to see the overall trend of a noisy series. In the <b>exponential</b> moving average used here, each new value enters with a small share and older values fade away gradually: <span class=\"g-formula\">\\(m \\leftarrow 0.95\\, m + 0.05\\, x\\)</span> BatchNorm's stored mean and variance are updated the same way, with factors 0.9 and 0.1.",
    },
    model: {
      tr: "Eğitim sekmesindeki <b>eğitim kaybı</b> kutusu ve batch kaybı grafiğindeki <b>mavi çizgi</b> bu ortalamadır. İlk değerlerdeki sıfıra çekilme düzeltilir (TensorBoard'daki gibi).",
      en: "The <b>training loss</b> tile and the <b>blue line</b> of the batch loss chart on the Training tab are this average. The pull towards zero at the start is corrected (as in TensorBoard).",
    },
    see: ["log-scale"],
  },
  seed: {
    group: "train",
    name: { tr: "Seed (rastgelelik tohumu)", en: "Random seed" },
    aka: ["tohum", "random seed", "rastgele", "manual_seed", "tekrarlanabilirlik", "reproducibility"],
    def: {
      tr: "Rastgele sayı üretecinin başlangıç değeri. Bilgisayardaki \"rastgele\" sayılar aslında bu değerden başlayan belirli bir dizidir. Aynı seed her seferinde aynı diziyi, dolayısıyla aynı ilk ağırlıkları, aynı veri bölünmesini, aynı karıştırma sırasını ve aynı [[dropout|dropout]] maskelerini verir.",
      en: "The starting value of the random number generator. \"Random\" numbers on a computer are really a fixed sequence that starts from this value. The same seed gives the same sequence every time, and so the same initial weights, the same data split, the same shuffling order and the same [[dropout|dropout]] masks.",
    },
    model: {
      tr: "seed = 42; <code>torch.manual_seed(42)</code> CPU'nun ve tüm GPU'ların üreteçlerini sabitler.<span data-engine=\"browser\"> Tarayıcıdaki eğitim başka bir üreteç kullanır; orada aynı seed sonuçları birbirine çok yakın tutar, ama birebir aynı yapmaz.</span>",
      en: "seed = 42; <code>torch.manual_seed(42)</code> fixes the generators of the CPU and all GPUs.<span data-engine=\"browser\"> Training in the browser uses another generator; there the same seed keeps results very close to each other, but not identical.</span>",
    },
    link: { tab: "code", section: "c-seed" },
  },
  "train-eval": {
    group: "train",
    name: { tr: "Eğitim ve değerlendirme modu", en: "Training and evaluation mode" },
    aka: ["model.train", "model.eval", "train mode", "eval mode", "no_grad", "eğitim modu", "değerlendirme modu"],
    def: {
      tr: "Bazı katmanlar eğitimde ve tahminde farklı davranır. <code>model.train()</code> modunda [[dropout|Dropout]] değerleri rastgele sıfırlar ve [[batchnorm|BatchNorm]] o batch'in istatistiklerini kullanır. <code>model.eval()</code> modunda Dropout kapanır ve BatchNorm eğitimde biriktirdiği ortalamaları kullanır; böylece aynı giriş her zaman aynı çıktıyı verir.",
      en: "Some layers behave differently in training and in prediction. In <code>model.train()</code> mode, [[dropout|Dropout]] zeroes random values and [[batchnorm|BatchNorm]] uses the batch's own statistics. In <code>model.eval()</code> mode Dropout is off and BatchNorm uses the averages it collected during training, so the same input always gives the same output.",
    },
    model: {
      tr: "Doğrulama, test ve [[inference|çıkarım]] <code>model.eval()</code> ve <code>torch.no_grad()</code> ile yapılır; ikincisi gradyan takibini kapatarak zaman ve bellek kazandırır.",
      en: "Validation, test and [[inference|inference]] run with <code>model.eval()</code> and <code>torch.no_grad()</code>; the latter turns off gradient tracking to save time and memory.",
    },
    link: { tab: "code", section: "c-evaluate" },
  },

  // ------------------------------------------------------------------ data and evaluation
  mnist: {
    group: "data",
    name: { tr: "MNIST", en: "MNIST" },
    aka: ["veri seti", "dataset", "rakam", "digits", "el yazısı", "handwritten"],
    def: {
      tr: "El yazısı rakamlardan (0–9) oluşan klasik bir veri seti: 60.000 eğitim ve 10.000 test görüntüsü. Her görüntü 28×28 piksel, gri tonlamalıdır ve rakam ortadadır. Küçük ve temiz olduğu için yeni yöntemleri denemenin ilk durağıdır.",
      en: "A classic dataset of handwritten digits (0–9): 60,000 training and 10,000 test images. Each image is 28×28 pixels in grayscale, with the digit in the middle. Being small and clean, it is the first stop for trying out new methods.",
    },
    model: {
      tr: "60.000 eğitim görüntüsü 48.000 [[train-set|eğitim]] ve 12.000 [[val-set|doğrulama]] görüntüsü olarak bölünür.",
      en: "The 60,000 training images are split into 48,000 [[train-set|training]] and 12,000 [[val-set|validation]] images.",
    },
    link: { tab: "code", section: "c-data" },
  },
  "train-set": {
    group: "data",
    name: { tr: "Eğitim seti", en: "Training set" },
    aka: ["training data", "eğitim verisi", "train", "train set"],
    def: {
      tr: "Modelin ağırlıklarını güncellemek için kullanılan veri. Model bu örnekleri her [[epoch|epoch]]'ta yeniden görür. Eğitim setindeki başarı tek başına pek bir şey söylemez: model bu örnekleri ezberlemiş olabilir ([[overfitting|aşırı uyum]]).",
      en: "The data used to update the model's weights. The model sees these examples again in every [[epoch|epoch]]. Success on the training set alone says little: the model may have memorized them ([[overfitting|overfitting]]).",
    },
    model: { tr: "48.000 görüntü; her epoch'ta karıştırılır.", en: "48,000 images, shuffled every epoch." },
    see: ["val-set", "test-set"],
    link: [{ chapter: "mlp", tab: "theory", section: "ml-general" }, { tab: "code", section: "c-data" }],
  },
  "val-set": {
    group: "data",
    name: { tr: "Doğrulama seti", en: "Validation set" },
    aka: ["validation", "doğrulama", "val", "dev set", "geçerleme", "validation data"],
    def: {
      tr: "Eğitimde kullanılmayan ve modelin eğitim sırasında ne kadar iyi [[generalization|genellediğini]] ölçmeye yarayan veri. Her epoch sonunda bakılır; [[hyperparameter|hiperparametreler]] ve eğitimin ne zaman durdurulacağı buna göre seçilir. Bu seçimler doğrulama setine göre yapıldığı için son ölçüm ayrı bir [[test-set|test setiyle]] yapılır.",
      en: "Data not used for training, which measures how well the model [[generalization|generalizes]] while it trains. It is checked after every epoch, and the [[hyperparameter|hyperparameters]] and when to stop training are chosen by it. Because those choices are tuned to it, the final measurement uses a separate [[test-set|test set]].",
    },
    model: { tr: "Eğitim görüntülerinden ayrılan 12.000 görüntü.", en: "12,000 images split off from the training images." },
    see: ["train-set", "early-stopping"],
    link: [{ chapter: "mlp", tab: "theory", section: "ml-general" }, { tab: "code", section: "c-data" }],
  },
  "test-set": {
    group: "data",
    name: { tr: "Test seti", en: "Test set" },
    aka: ["test", "sınama", "test data", "test verisi"],
    def: {
      tr: "Yalnızca en sonda, bir kez kullanılan veri. Ne eğitimde ne de hiperparametre seçiminde kullanıldığı için, modelin hiç görmediği yeni verideki başarısının en dürüst tahminini verir. Test sonucuna bakıp modeli değiştirmek bu dürüstlüğü bozar.",
      en: "Data used only once, at the very end. Since it plays no part in training or in choosing hyperparameters, it gives the most honest estimate of how the model does on new data it has never seen. Changing the model after looking at the test result spoils that honesty.",
    },
    model: {
      tr: "MNIST'in ayrı 10.000 test görüntüsü; SimpleCNN varsayılan ayarlarla %99,29 [[accuracy|doğruluğa]] ulaşır.",
      en: "MNIST's separate 10,000 test images; with the default settings SimpleCNN reaches 99.29% [[accuracy|accuracy]].",
    },
    see: ["train-set", "val-set"],
    link: [{ chapter: "mlp", tab: "theory", section: "ml-general" }, { tab: "code", section: "c-evaluate" }],
  },
  accuracy: {
    group: "data",
    name: { tr: "Doğruluk (accuracy)", en: "Accuracy" },
    aka: ["başarı", "isabet", "doğruluk oranı", "dogruluk"],
    def: {
      tr: "Doğru sınıflandırılan örneklerin yüzdesi. Yalnızca en yüksek skorun doğru sınıfta olup olmadığına bakar: model %51 de emin olsa %99 da emin olsa aynı sayılır. Bu yüzden eğitimi [[loss|kayıp]] yönlendirir; doğruluk ise sonucu anlamayı kolaylaştırır.",
      en: "The percentage of examples classified correctly. It only checks whether the highest score is on the correct class: the model being 51% or 99% sure counts the same. That is why the [[loss|loss]] drives training, while accuracy makes the result easy to understand.",
    },
    link: { tab: "code", section: "c-evaluate" },
  },
  overfitting: {
    group: "data",
    name: { tr: "Aşırı uyum (overfitting)", en: "Overfitting" },
    aka: ["aşırı öğrenme", "ezberleme", "ezber", "memorization", "overfit"],
    def: {
      tr: "Modelin genel kuralları öğrenmek yerine eğitim verisini ezberlemesi. Belirtisi: [[train-set|eğitim]] kaybı düşmeye devam ederken [[val-set|doğrulama]] kaybının yükselmesi. Daha çok veri, [[dropout|dropout]] gibi düzenlileştirme yöntemleri ya da eğitimi erken durdurmak bunu önlemeye yardım eder.",
      en: "The model memorizes the training data instead of learning general rules. The sign: the [[train-set|training]] loss keeps going down while the [[val-set|validation]] loss goes up. More data, regularization such as [[dropout|dropout]], or stopping training early help prevent it.",
    },
    see: ["underfitting", "generalization", "early-stopping"],
    link: [{ chapter: "mlp", tab: "theory", section: "ml-general" }, { tab: "theory", section: "t-drop" }],
  },
  underfitting: {
    group: "data",
    name: { tr: "Yetersiz öğrenme (underfitting)", en: "Underfitting" },
    aka: ["underfit", "eksik öğrenme"],
    def: {
      tr: "Modelin eğitim verisini bile yeterince öğrenememesi: hem eğitim hem doğrulama kaybı yüksek kalır. Nedeni çok kısa bir eğitim, çok küçük bir model ya da uygun olmayan bir [[learning-rate|öğrenme oranı]] olabilir.",
      en: "The model does not learn even the training data well enough: both the training and the validation loss stay high. Training too briefly, a model that is too small, or an unsuitable [[learning-rate|learning rate]] can cause it.",
    },
    see: ["overfitting"],
    link: { chapter: "mlp", tab: "theory", section: "ml-general" },
  },
  "early-stopping": {
    group: "data",
    name: { tr: "Erken durdurma", en: "Early stopping" },
    aka: ["early stopping", "erken durdurmak", "durdurma", "patience"],
    def: {
      tr: "[[val-set|Doğrulama]] kaybı gibi bir ölçüt belirli bir süre iyileşmediğinde eğitimi bitirme yöntemi. Örneğin sabır değeri 3 ise en iyi kayıptan sonra üç epoch boyunca iyileşme olmazsa dururuz. En iyi epoch’un ağırlıklarını kaydedip geri yükleyebiliriz. Son değerlendirmeyi ayrı bir [[test-set|test kümesinde]] yaparız.",
      en: "End training when a monitored quantity such as [[val-set|validation]] loss stops improving. With patience set to 3, three epochs without improvement after the best loss trigger a stop. We can save and restore the best weights. Final evaluation uses a separate [[test-set|test set]].",
    },
    see: ["overfitting", "val-set"],
    link: { chapter: "mlp", tab: "theory", section: "ml-general" },
  },
  generalization: {
    group: "data",
    name: { tr: "Genelleme", en: "Generalization" },
    aka: ["generalize", "genelleştirme", "generalisation"],
    def: {
      tr: "Modelin eğitimde görmediği yeni verilerde de doğru tahmin yapabilmesi; makine öğrenmesinin asıl amacı budur. [[val-set|Doğrulama]] ve [[test-set|test]] setleri tam olarak bunu ölçmek için ayrılır.",
      en: "The model's ability to predict correctly on new data it did not see in training; this is the real goal of machine learning. The [[val-set|validation]] and [[test-set|test]] sets are set aside exactly to measure it.",
    },
    see: ["overfitting"],
    link: { chapter: "mlp", tab: "theory", section: "ml-general" },
  },
  "log-scale": {
    group: "data",
    name: { tr: "Logaritmik eksen", en: "Logarithmic axis" },
    aka: ["log", "logaritma", "log scale", "logaritmik ölçek"],
    def: {
      tr: "Eşit aralıkların eşit <i>oranları</i> gösterdiği eksen: 1'den 0,1'e inmek, 0,1'den 0,01'e inmekle aynı yeri kaplar. Kayıp birkaç basamak boyunca küçüldüğü için sonlardaki küçük ama önemli iyileşmeler ancak böyle bir eksende görünür.",
      en: "An axis where equal distances mean equal <i>ratios</i>: going from 1 to 0.1 takes the same space as going from 0.1 to 0.01. Because the loss shrinks over several orders of magnitude, the small but important late improvements are visible only on such an axis.",
    },
    model: { tr: "Batch kaybı grafiğinin y ekseni.", en: "The y axis of the batch loss chart." },
  },

  // ------------------------------------------------------------------ the model and its layers
  cnn: {
    group: "layers",
    name: { tr: "Evrişimli sinir ağı (CNN)", en: "Convolutional neural network (CNN)" },
    aka: ["cnn", "convnet", "sinir ağı", "neural network", "derin öğrenme", "deep learning", "model"],
    def: {
      tr: "Görüntüler için tasarlanmış sinir ağı. [[convolution|Evrişim]] katmanları küçük filtreleri tüm görüntüde kaydırarak kenar, köşe gibi yerel desenleri bulur, [[pooling|havuzlama]] haritaları küçültür. Sonraki katmanlar bu desenleri birleştirerek daha karmaşık şekilleri tanır; en sondaki [[fully-connected|tam bağlı]] katmanlar da sınıfa karar verir.",
      en: "A neural network designed for images. [[convolution|Convolution]] layers slide small filters over the whole image to find local patterns such as edges and corners, and [[pooling|pooling]] shrinks the maps. Later layers combine these patterns into more complex shapes, and the [[fully-connected|fully connected]] layers at the end decide the class.",
    },
    model: {
      tr: "2 evrişim bloğu ve 2 tam bağlı katman; toplam 582.218 [[parameter|parametre]].",
      en: "2 convolution blocks and 2 fully connected layers; 582,218 [[parameter|parameters]] in total.",
    },
    link: { tab: "theory", section: "t-schematic" },
  },
  tensor: {
    group: "layers",
    name: { tr: "Tensör", en: "Tensor" },
    aka: ["torch.tensor", "dizi", "array", "shape", "şekil", "boyut", "tensor"],
    def: {
      tr: "Çok boyutlu sayı dizisi; PyTorch'taki her veri ve her ağırlık bir tensördür. Tek bir sayı 0, bir vektör 1, bir matris 2 boyutlu bir tensördür. <b>Şekli</b> (shape) her boyuttaki eleman sayısını verir. Tensörler [[gpu|GPU]]'da çok hızlı işlenebilir.",
      en: "A multi-dimensional array of numbers; every piece of data and every weight in PyTorch is a tensor. A single number is a 0-dimensional tensor, a vector 1-dimensional, a matrix 2-dimensional. Its <b>shape</b> gives the number of elements along each dimension. Tensors can be processed very fast on a [[gpu|GPU]].",
    },
    model: {
      tr: "Bir batch: (256, 1, 28, 28) = (batch, [[channel|kanal]], yükseklik, genişlik).",
      en: "One batch: (256, 1, 28, 28) = (batch, [[channel|channels]], height, width).",
    },
    link: { tab: "code", section: "c-data" },
  },
  parameter: {
    group: "layers",
    name: { tr: "Parametre (ağırlık ve bias)", en: "Parameter (weight and bias)" },
    aka: ["ağırlık", "weight", "weights", "bias", "sapma", "parameters", "öğrenilebilir", "learnable"],
    def: {
      tr: "Modelin eğitimle öğrendiği sayılar. <b>Ağırlıklar</b> her girişin ne kadar önemli olduğunu, <b>bias</b> ise sonuca eklenen sabit kaymayı belirler. Eğitimden önce rastgele başlarlar; [[optimizer|optimizer]] her adımda onları biraz değiştirir.",
      en: "The numbers the model learns through training. <b>Weights</b> set how important each input is, and the <b>bias</b> is a constant offset added to the result. They start out random, and the [[optimizer|optimizer]] changes them a little at every step.",
    },
    model: {
      tr: "582.218 parametre; bunların %90'ı (524.800) FC1 katmanındadır.",
      en: "582,218 parameters; 90% of them (524,800) are in the FC1 layer.",
    },
    see: ["hyperparameter"],
    link: [{ tab: "code", section: "c-model" }, { chapter: "perceptron", tab: "math", section: "pm-notation" }, { chapter: "mlp", tab: "math", section: "mm-forward" }],
  },
  convolution: {
    group: "layers",
    name: { tr: "Evrişim (convolution)", en: "Convolution" },
    aka: ["conv", "conv2d", "konvolüsyon", "evrisim", "nn.Conv2d"],
    def: {
      tr: "Küçük bir ağırlık matrisini ([[kernel|filtre]]) görüntünün üzerinde kaydırıp her konumda, filtre ile altındaki piksellerin çarpımlarını toplama işlemi. Sonuç bir [[feature-map|öznitelik haritasıdır]]: filtrenin aradığı desen görüntünün neresindeyse orada büyük değerler çıkar. Aynı filtre her konumda kullanıldığı için az ağırlıkla çok iş görür.",
      en: "Sliding a small weight matrix (a [[kernel|filter]]) over the image and, at each position, summing the products of the filter and the pixels under it. The result is a [[feature-map|feature map]]: large values appear wherever the filter's pattern is in the image. Because the same filter is used at every position, it does a lot with few weights.",
    },
    model: {
      tr: "conv1: 1 → 32 [[channel|kanal]], conv2: 32 → 64 kanal; ikisi de 5×5, [[stride|stride]] 1, [[padding|dolgu]] yok.",
      en: "conv1: 1 → 32 [[channel|channels]], conv2: 32 → 64 channels; both 5×5, [[stride|stride]] 1, no [[padding|padding]].",
    },
    see: ["receptive-field"],
    link: { tab: "theory", section: "t-conv" },
  },
  kernel: {
    group: "layers",
    name: { tr: "Filtre (çekirdek, kernel)", en: "Filter (kernel)" },
    aka: ["kernel", "çekirdek", "filter", "filtre", "kernel_size", "filters"],
    def: {
      tr: "[[convolution|Evrişimde]] görüntünün üzerinde kaydırılan küçük ağırlık matrisi. Her filtre bir desen arar (örneğin yatay bir kenar); bir katmandaki filtre sayısı, çıktısındaki [[channel|kanal]] sayısını belirler. Filtrelerin değerleri elle verilmez, eğitimle öğrenilir.",
      en: "The small weight matrix slid over the image in a [[convolution|convolution]]. Each filter looks for one pattern (a horizontal edge, say); the number of filters in a layer sets the number of [[channel|channels]] in its output. The filter values are not set by hand but learned in training.",
    },
    model: {
      tr: "conv1'de 32 adet 5×5 filtre (Eğitim sekmesinde görünenler), conv2'de 64 adet 32×5×5 filtre.",
      en: "conv1 has 32 filters of 5×5 (the ones shown on the Training tab), conv2 has 64 filters of 32×5×5.",
    },
    see: ["feature-map"],
    link: { tab: "theory", section: "t-conv" },
  },
  "feature-map": {
    group: "layers",
    name: { tr: "Öznitelik haritası (feature map)", en: "Feature map" },
    aka: ["aktivasyon haritası", "activation map", "harita", "map", "feature", "öznitelik", "özellik haritası"],
    def: {
      tr: "Bir filtrenin, görüntünün her konumundaki tepkisini gösteren 2B dizi; bir katmanın çıktısındaki her [[channel|kanal]] bir öznitelik haritasıdır. İlk katmanlarınki kenar ve çizgileri, sonraki katmanlarınki daha karmaşık parçaları gösterir.",
      en: "A 2D array showing a filter's response at every position of the image; each [[channel|channel]] of a layer's output is a feature map. Those of the first layers show edges and strokes, those of later layers more complex parts.",
    },
    model: {
      tr: "conv1'den sonra 32 harita (24×24), conv2'den sonra 64 harita (8×8). Çıkarım sekmesinde her katmanınkini görebilirsiniz.",
      en: "32 maps (24×24) after conv1, 64 maps (8×8) after conv2. The Inference tab shows those of every layer.",
    },
    link: { tab: "theory", section: "t-conv" },
  },
  channel: {
    group: "layers",
    name: { tr: "Kanal", en: "Channel" },
    aka: ["channels", "in_channels", "out_channels", "derinlik", "depth"],
    def: {
      tr: "Bir görüntünün ya da katman çıktısının üst üste duran \"katmanları\". Gri bir görüntünün 1, renkli bir görüntünün 3 (kırmızı, yeşil, mavi) kanalı vardır. Evrişim katmanının çıktısında her [[kernel|filtre]] bir kanal üretir; sonraki katmanın filtreleri tüm kanallara birlikte bakar.",
      en: "The stacked \"layers\" of an image or of a layer's output. A grayscale image has 1 channel, a color image 3 (red, green, blue). In a convolution layer's output every [[kernel|filter]] produces one channel; the next layer's filters look at all channels together.",
    },
    model: { tr: "1 → 32 → 64 kanal.", en: "1 → 32 → 64 channels." },
    see: ["feature-map"],
    link: { tab: "theory", section: "t-conv" },
  },
  stride: {
    group: "layers",
    name: { tr: "Stride (kaydırma adımı)", en: "Stride" },
    aka: ["kaydırma", "adım"],
    def: {
      tr: "Filtrenin ya da havuzlama penceresinin her seferinde kaç piksel kaydırıldığı. Stride 1 her konuma bakar; stride 2 birer konum atlayarak ilerler ve çıktının enini ve boyunu yarıya indirir.",
      en: "How many pixels the filter or the pooling window moves each time. A stride of 1 visits every position; a stride of 2 skips every other one and halves the width and height of the output.",
    },
    model: { tr: "Evrişimlerde 1, [[pooling|havuzlamada]] 2.", en: "1 in the convolutions, 2 in [[pooling|pooling]]." },
    see: ["padding"],
    link: { tab: "theory", section: "t-conv" },
  },
  padding: {
    group: "layers",
    name: { tr: "Dolgu (padding)", en: "Padding" },
    aka: ["dolgu", "pad", "zero padding", "sıfır dolgu"],
    def: {
      tr: "Evrişimden önce görüntünün kenarlarına sıfırlar eklemek. Dolgu yoksa k×k'lık bir filtre çıktıyı her yönde k − 1 piksel küçültür; uygun bir dolguyla boyut korunur ve kenardaki pikseller de eşit ilgi görür.",
      en: "Adding zeros around the edges of the image before a convolution. Without padding, a k×k filter shrinks the output by k − 1 pixels in each direction; with suitable padding the size is kept and the edge pixels get equal attention.",
    },
    model: {
      tr: "Dolgu kullanılmaz: 5×5 filtreler 28×28'i 24×24'e, 12×12'yi 8×8'e indirir.",
      en: "No padding is used: the 5×5 filters shrink 28×28 to 24×24 and 12×12 to 8×8.",
    },
    see: ["stride"],
    link: { tab: "theory", section: "t-conv" },
  },
  "receptive-field": {
    group: "layers",
    name: { tr: "Algı alanı (receptive field)", en: "Receptive field" },
    aka: ["receptive", "görüş alanı", "alıcı alan"],
    def: {
      tr: "Bir öznitelik haritasındaki tek bir değerin, giriş görüntüsünün ne kadar büyük bir bölgesine bağlı olduğu. Her evrişim ve [[pooling|havuzlama]] bu alanı büyütür; bu yüzden derin katmanlar küçük filtrelerle bile görüntünün geniş parçalarına bakabilir.",
      en: "How large a region of the input image a single value of a feature map depends on. Every convolution and [[pooling|pooling]] makes it larger, which is why deep layers see large parts of the image even with small filters.",
    },
    model: {
      tr: "conv1'den sonra 5×5, conv2'den sonra 14×14, son havuzlamadan sonra 16×16 piksel.",
      en: "5×5 after conv1, 14×14 after conv2 and 16×16 pixels after the last pooling.",
    },
    link: { tab: "theory", section: "t-pool" },
  },
  pooling: {
    group: "layers",
    name: { tr: "Havuzlama (pooling)", en: "Pooling" },
    aka: ["max pooling", "maxpool", "average pooling", "havuz", "alt örnekleme", "downsampling", "MaxPool2d"],
    def: {
      tr: "Öznitelik haritasını küçük bölgelere ayırıp her bölgeden tek bir değer alarak küçültme. <b>Max pooling</b> en büyük değeri seçer, böylece desen bölgenin neresinde olursa olsun korunur. Hesap yükünü azaltır, [[receptive-field|algı alanını]] büyütür ve küçük kaymalara karşı dayanıklılık kazandırır. Öğrenilecek ağırlığı yoktur.",
      en: "Shrinking a feature map by dividing it into small regions and keeping one value from each. <b>Max pooling</b> keeps the largest, so the pattern survives wherever it is in the region. It reduces computation, enlarges the [[receptive-field|receptive field]] and adds robustness to small shifts. It has no weights to learn.",
    },
    model: {
      tr: "2×2 max pooling, [[stride|stride]] 2: 24×24 → 12×12 ve 8×8 → 4×4.",
      en: "2×2 max pooling with [[stride|stride]] 2: 24×24 → 12×12 and 8×8 → 4×4.",
    },
    link: { tab: "theory", section: "t-pool" },
  },
  activation: {
    group: "layers",
    name: { tr: "Aktivasyon fonksiyonu", en: "Activation function" },
    aka: ["activation", "doğrusal olmayan", "nonlinearity", "non-linear", "sigmoid", "tanh", "etkinleştirme"],
    def: {
      tr: "Katmanların çıktısına uygulanan doğrusal olmayan fonksiyon. Onsuz, üst üste kaç katman konursa konsun ağ tek bir doğrusal işleme eşit olurdu ve eğri sınırlar çizemezdi. En yaygını [[relu|ReLU]]'dur; sigmoid ve tanh daha eski örneklerdir.",
      en: "A non-linear function applied to the output of the layers. Without it, any stack of layers would equal a single linear operation and could not draw curved boundaries. The most common one is [[relu|ReLU]]; sigmoid and tanh are older examples.",
    },
    link: [{ tab: "theory", section: "t-act" }, { chapter: "perceptron", tab: "theory", section: "p-neuron" }, { chapter: "mlp", tab: "theory", section: "ml-act" }],
  },
  relu: {
    group: "layers",
    name: { tr: "ReLU", en: "ReLU" },
    aka: ["rectified linear unit", "doğrultulmuş doğrusal birim", "F.relu"],
    def: {
      tr: "En basit ve en yaygın [[activation|aktivasyon fonksiyonu]]: <span class=\"g-formula\">\\(\\mathrm{ReLU}(z) = \\max(0, z)\\)</span>. Negatif değerleri sıfırlar, pozitifleri olduğu gibi bırakır. Hesabı çok ucuzdur ve pozitif bölgede gradyanı 1 olduğu için derin ağlar onunla hızlı öğrenir.",
      en: "The simplest and most common [[activation|activation function]]: <span class=\"g-formula\">\\(\\mathrm{ReLU}(z) = \\max(0, z)\\)</span>. It sets negative values to zero and leaves positive ones unchanged. It is very cheap to compute, and since its gradient is 1 for positive inputs, deep networks learn quickly with it.",
    },
    model: {
      tr: "Her [[batchnorm|BatchNorm]]'dan sonra ve FC1'den sonra.",
      en: "After every [[batchnorm|BatchNorm]] and after FC1.",
    },
    link: [{ tab: "theory", section: "t-act" }, { chapter: "mlp", tab: "math", section: "mm-act" }],
  },
  batchnorm: {
    group: "layers",
    name: { tr: "Batch Normalization (BatchNorm)", en: "Batch normalization (BatchNorm)" },
    aka: ["batch norm", "bn", "normalizasyon", "normalization", "normalleştirme", "BatchNorm2d"],
    def: {
      tr: "Katman çıktılarını ortak bir ölçeğe getirerek eğitimi kararlı kılan ve hızlandıran normalleştirme. Eğitimde her [[channel|kanal]] için [[batch|mini-batch]] ortalamasını çıkarır, \\(\\sqrt{\\sigma^2 + \\varepsilon}\\) ile böler (z-puanı; küçük \\(\\varepsilon\\) sıfıra bölmeyi önler, sabit kanal sıfırlanır), ardından öğrenilen \\(\\gamma\\) ölçeği ve \\(\\beta\\) kaydırmasını uygular. [[train-eval|Değerlendirmede]] eğitimde biriken istatistikleri kullanır.",
      en: "Normalization that keeps layer outputs on a common scale so training stays stable and fast. During training it subtracts each [[channel|channel]]'s [[batch|mini-batch]] mean and divides by \\(\\sqrt{\\sigma^2 + \\varepsilon}\\) (a z-score; small \\(\\varepsilon\\) avoids dividing by zero and a constant channel becomes zero), then applies a learned scale \\(\\gamma\\) and shift \\(\\beta\\). [[train-eval|Evaluation]] uses running statistics saved during training.",
    },
    model: {
      tr: "Her evrişimden sonra, ReLU'dan önce: <code>BatchNorm2d(32)</code> ve <code>BatchNorm2d(64)</code>.",
      en: "After every convolution, before ReLU: <code>BatchNorm2d(32)</code> and <code>BatchNorm2d(64)</code>.",
    },
    link: { tab: "theory", section: "t-bn" },
  },
  dropout: {
    group: "layers",
    name: { tr: "Dropout", en: "Dropout" },
    aka: ["seyreltme", "bırakma", "drop", "regularization", "düzenlileştirme"],
    def: {
      tr: "Eğitim sırasında her adımda değerlerin rastgele bir kısmını (oran <i>p</i>) sıfırlayan, kalanları 1/(1 − p) ile büyüten katman. Hiçbir nöron belirli komşularının orada olacağına güvenemediği için her öznitelik tek başına da işe yarar olmak zorundadır ve [[overfitting|aşırı uyum]] azalır. Değerlendirmede kapalıdır.",
      en: "A layer that, during training, zeroes a random fraction <i>p</i> of the values at every step and scales the rest by 1/(1 − p). No neuron can count on particular neighbours being there, so every feature has to be useful on its own too, and [[overfitting|memorization]] decreases. It is off during evaluation.",
    },
    model: {
      tr: "Birinci havuzlamadan sonra p = 0,45, ikinciden sonra p = 0,35.",
      en: "p = 0.45 after the first pooling, p = 0.35 after the second.",
    },
    see: ["train-eval"],
    link: { tab: "theory", section: "t-drop" },
  },
  flatten: {
    group: "layers",
    name: { tr: "Düzleştirme (flatten)", en: "Flatten" },
    aka: ["düzleştir", "reshape", "view", "torch.flatten"],
    def: {
      tr: "Çok boyutlu bir [[tensor|tensörü]], değerlerini sırayla dizerek tek boyutlu bir vektöre çevirmek. Evrişim bloklarının çıktısını [[fully-connected|tam bağlı]] katmana verebilmek için gerekir; hiçbir değer değişmez, yalnızca şekil değişir.",
      en: "Turning a multi-dimensional [[tensor|tensor]] into a one-dimensional vector by laying its values out in order. It is needed to feed the output of the convolution blocks to a [[fully-connected|fully connected]] layer; no value changes, only the shape.",
    },
    model: {
      tr: "64×4×4 = 1024 değer: <code>torch.flatten(x, start_dim=1)</code>.",
      en: "64×4×4 = 1024 values: <code>torch.flatten(x, start_dim=1)</code>.",
    },
    link: [{ tab: "code", section: "c-forward" }, { chapter: "mlp", tab: "theory", section: "ml-images" }],
  },
  "fully-connected": {
    group: "layers",
    name: { tr: "Tam bağlı katman (fully connected)", en: "Fully connected layer" },
    aka: ["linear", "dense", "fc", "nn.Linear", "yoğun katman", "tam bağlantılı", "doğrusal katman"],
    def: {
      tr: "Her çıkış nöronunun tüm girişlere bağlı olduğu katman: her çıktı, girişlerin ağırlıklı toplamı artı bir biastır, <span class=\"g-formula\">\\(y = Wx + b\\)</span>. CNN'de evrişim bloklarının bulduğu öznitelikleri birleştirir ve sınıfa karar verir.",
      en: "A layer where every output neuron is connected to every input: each output is a weighted sum of the inputs plus a bias, <span class=\"g-formula\">\\(y = Wx + b\\)</span>. In a CNN it combines the features found by the convolution blocks and decides the class.",
    },
    model: {
      tr: "FC1: 1024 → 512 (ardından ReLU), FC2: 512 → 10 [[logit|logit]].",
      en: "FC1: 1024 → 512 (followed by ReLU), FC2: 512 → 10 [[logit|logits]].",
    },
    see: ["flatten"],
    link: { tab: "code", section: "c-model" },
  },
  logit: {
    group: "layers",
    name: { tr: "Logit (ham skor)", en: "Logit (raw score)" },
    aka: ["logits", "skor", "score", "ham çıktı", "raw output"],
    def: {
      tr: "Modelin son katmanının, [[softmax|softmax]]'ten önceki ham çıktısı: her sınıf için sınırsız bir sayı. Büyük olan daha olası demektir ama bu değerler olasılık değildir; toplamları 1 etmez ve negatif olabilirler.",
      en: "The raw output of the model's last layer, before [[softmax|softmax]]: an unbounded number for each class. A larger value means more likely, but these values are not probabilities; they do not add up to 1 and can be negative.",
    },
    model: {
      tr: "Her görüntü için 10 logit; en büyüğü tahmin edilen rakamdır.",
      en: "10 logits per image; the largest one is the predicted digit.",
    },
    see: ["cross-entropy"],
    link: { tab: "theory", section: "t-softmax" },
  },
  softmax: {
    group: "layers",
    name: { tr: "Softmax", en: "Softmax" },
    aka: ["olasılık", "probability", "probabilities", "olasılıklar"],
    def: {
      tr: "[[logit|Logitleri]], toplamı 1 olan olasılıklara çeviren fonksiyon: <span class=\"g-formula\">\\(p_i = e^{z_i} \\big/ \\textstyle\\sum_j e^{z_j}\\)</span>. Üstel fonksiyon büyük logitleri daha da öne çıkarır; sıralama değişmez, bu yüzden tahmin edilen sınıf da değişmez.",
      en: "The function that turns [[logit|logits]] into probabilities that add up to 1: <span class=\"g-formula\">\\(p_i = e^{z_i} \\big/ \\textstyle\\sum_j e^{z_j}\\)</span>. The exponential makes large logits stand out even more; the order does not change, and so neither does the predicted class.",
    },
    model: {
      tr: "Çıkarım sekmesindeki olasılık çubukları softmax çıktısıdır.",
      en: "The probability bars on the Inference tab are the softmax output.",
    },
    see: ["cross-entropy"],
    link: { tab: "theory", section: "t-softmax" },
  },

  // ------------------------------------------------------------------ running the model
  inference: {
    group: "run",
    name: { tr: "Çıkarım (inference)", en: "Inference" },
    aka: ["tahmin", "prediction", "predict", "çıkarsama", "cikarim"],
    def: {
      tr: "Eğitilmiş modeli yeni bir girdiye uygulayıp tahmin almak. Yalnızca [[forward-pass|ileri yayılım]] yapılır, ağırlıklar değişmez. Model [[train-eval|değerlendirme modunda]] çalıştırılır ve gradyan takibi kapatılır.",
      en: "Applying a trained model to a new input to get a prediction. Only the [[forward-pass|forward pass]] runs and the weights do not change. The model runs in [[train-eval|evaluation mode]] with gradient tracking turned off.",
    },
    model: {
      tr: "Çıkarım sekmesinde kendi çizdiğiniz bir rakamla ya da test görüntüleriyle deneyebilirsiniz.",
      en: "Try it on the Inference tab with a digit you draw or with test images.",
    },
    see: ["checkpoint"],
    link: { tab: "infer" },
  },
  checkpoint: {
    group: "run",
    name: { tr: "Checkpoint (state_dict)", en: "Checkpoint (state_dict)" },
    aka: ["state_dict", "kayıt", "save", "load", "torch.save", ".pt", "model dosyası", "kaydetmek"],
    def: {
      tr: "Modelin öğrendiği [[parameter|ağırlıkların]] dosyaya kaydedilmiş hâli. <code>state_dict</code>, katman adlarını ağırlık tensörlerine eşleyen bir sözlüktür; <code>torch.save</code> ile yazılır, <code>model.load_state_dict</code> ile yüklenir. Böylece model her seferinde yeniden eğitilmez.",
      en: "The model's learned [[parameter|weights]] saved to a file. A <code>state_dict</code> is a dictionary mapping layer names to weight tensors; it is written with <code>torch.save</code> and loaded with <code>model.load_state_dict</code>. That way the model does not have to be trained again every time.",
    },
    model: {
      tr: "<code>SimpleCNN.py</code> modeli kaydetmez; Kodlama sekmesinin ek adımı <code>torch.save</code> ile nasıl kaydedileceğini gösterir.<span data-engine=\"browser\"> CNN bölümünün sayfası, tarayıcıda eğitilen modeli karşılaştırma için eğitim öncesi ağırlıklarla birlikte bu tarayıcıda (IndexedDB) saklar; dosya yazmaz.</span><span data-engine=\"server\"> Python paneli (<code>dashboard.py</code>) eğitilen modeli, karşılaştırma için eğitim öncesi ağırlıklarla birlikte <code>checkpoints/simple_cnn.pt</code> dosyasına kaydeder.</span>",
      en: "<code>SimpleCNN.py</code> does not save the model; the Coding tab's extra step shows how to save it with <code>torch.save</code>.<span data-engine=\"browser\"> The CNN chapter's page keeps a model trained in the browser, together with the weights from before training for comparison, in this browser (IndexedDB); it writes no file.</span><span data-engine=\"server\"> The Python dashboard (<code>dashboard.py</code>) saves the trained model, together with the weights from before training for comparison, to <code>checkpoints/simple_cnn.pt</code>.</span>",
    },
    link: { tab: "code", section: "c-predict" },
  },
  gpu: {
    group: "run",
    name: { tr: "GPU ve CUDA", en: "GPU and CUDA" },
    aka: ["ekran kartı", "graphics card", "cuda", "cpu", "device", "cihaz", "işlemci"],
    def: {
      tr: "GPU, ekran kartının işlemcisidir. Binlerce basit işlemi aynı anda yapabildiği için, çoğu paralel çarpma ve toplamadan oluşan sinir ağı hesaplarını CPU'dan kat kat hızlı yapar. CUDA, PyTorch'un NVIDIA kartlarını kullanmasını sağlayan altyapıdır; model ve veri aynı cihazda olmalıdır (<code>.to(device)</code>).",
      en: "A GPU is the processor of a graphics card. It can do thousands of simple operations at once, so it runs neural network computations, which are mostly parallel multiplications and additions, many times faster than a CPU. CUDA is the platform that lets PyTorch use NVIDIA cards; the model and the data must be on the same device (<code>.to(device)</code>).",
    },
    model: {
      tr: "Eğitimin hangi cihazda çalıştığı üst çubukta yazar. <code>SimpleCNN.py</code> ekran kartını CUDA ile kullanır<span data-engine=\"browser\">; CNN bölümünün sayfasında ise TensorFlow.js, tarayıcının WebGPU (yoksa WebGL) arayüzüyle kullanır</span><span data-engine=\"server\">; Python paneli (<code>dashboard.py</code>) de öyle</span>.",
      en: "The top bar shows which device training runs on. <code>SimpleCNN.py</code> uses the graphics card through CUDA<span data-engine=\"browser\">; on the CNN chapter's page TensorFlow.js uses it through the browser's WebGPU (otherwise WebGL)</span><span data-engine=\"server\">, and so does the Python dashboard (<code>dashboard.py</code>)</span>.",
    },
    link: { tab: "code", section: "c-setup-train" },
  },
  // ------------------------------------------------------------------ detection and segmentation (chapter 4)
  "object-detection": {
    group: "detect",
    name: { tr: "Nesne tespiti", en: "Object detection" },
    aka: ["detection", "tespit", "yolo", "algılama"],
    def: {
      tr: "Bir görüntüdeki her nesneyi bir [[bounding-box|kutu]], bir sınıf ve bir [[confidence-score|güven skoruyla]] bulma görevi. Sınıflandırmadan farkı, nesnelerin kaç tane ve nerede olduğunu da söylemesidir. YOLO bunu görüntüye tek bir kez bakarak yapar.",
      en: "The task of finding every object in an image with a [[bounding-box|box]], a class and a [[confidence-score|confidence score]]. Unlike classification, it also says how many objects there are and where. YOLO does it by looking at the image once.",
    },
    model: {
      tr: "YOLO26n-seg binaları ve spor sahalarını bulur; her birine bir kutu ve bir maske verir.",
      en: "YOLO26n-seg finds buildings and sports fields and gives each a box and a mask.",
    },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    see: ["instance-segmentation", "semantic-segmentation"],
    link: { chapter: "yolo", tab: "theory", section: "y-tasks" },
  },
  "bounding-box": {
    group: "detect",
    name: { tr: "Sınırlayıcı kutu", en: "Bounding box" },
    aka: ["kutu", "box", "bbox", "xyxy", "xywh"],
    def: {
      tr: "Bir nesneyi içine alan, kenarları görüntünün kenarlarına paralel dikdörtgen. Dört sayıdır: köşelerle \\((x_1, y_1, x_2, y_2)\\) ya da merkez ve boyutla \\((c_x, c_y, w, h)\\). Tahmin edilen bir kutunun doğruluğu [[iou|IoU]] ile ölçülür.",
      en: "A rectangle with sides parallel to the image's that encloses an object. It is four numbers: by its corners \\((x_1, y_1, x_2, y_2)\\) or by its centre and size \\((c_x, c_y, w, h)\\). How right a predicted box is, is measured with [[iou|IoU]].",
    },
    link: [{ chapter: "yolo", tab: "theory", section: "y-iou" }, { chapter: "yolo", tab: "math", section: "ym-boxes" }],
  },
  iou: {
    group: "detect",
    name: { tr: "IoU (kesişim bölü birleşim)", en: "IoU (intersection over union)" },
    aka: ["jaccard", "kesişim", "örtüşme", "overlap", "maske iou", "mask iou", "ciou", "giou"],
    def: {
      tr: "İki kutunun (ya da iki maskenin) ortak alanının, birlikte kapladıkları alana oranı: \\(|A \\cap B| / |A \\cup B|\\). Tam örtüşmede 1, hiç örtüşmeyince 0'dır (aynı boyda iki kutu yarı yarıya örtüşse bile IoU yalnızca \\(1/3 \\approx 0{,}33\\) olur). Eğitimde kutular örtüşmezken de gradyan vermek için CIoU gibi uzantıları kullanılır; değerlendirmede doğru eşleşmeyi (genellikle IoU ≥ 0,5) ve [[nms|NMS]] elemelerini belirler.",
      en: "The area two boxes (or two masks) share, divided by the area they cover together: \\(|A \\cap B| / |A \\cup B|\\). It is 1 for an exact match and 0 with no overlap (even two equal boxes overlapping by half have IoU = \\(1/3 \\approx 0.33\\)). Training uses extensions such as CIoU that still give a gradient when boxes do not touch; evaluation uses IoU to judge matches (usually ≥ 0.5) and [[nms|NMS]] removes duplicates with it.",
    },
    see: ["precision", "average-precision"],
    link: [{ chapter: "yolo", tab: "theory", section: "y-iou" }, { chapter: "yolo", tab: "math", section: "ym-iou" }],
  },
  "confidence-score": {
    group: "detect",
    name: { tr: "Güven skoru ve eşiği", en: "Confidence score and threshold" },
    aka: ["skor", "score", "conf", "güven eşiği", "confidence threshold"],
    def: {
      tr: "Bir adayın bir sınıftan bir nesne olduğuna modelin verdiği değer (0 ile 1 arası, [[sigmoid|sigmoid]] çıkışı). Güven eşiğinin altındaki adaylar atılır. Eşik düşerse daha çok nesne bulunur ([[recall|duyarlılık]] artar) ama yanlışlar da çoğalır ([[precision|kesinlik]] düşer).",
      en: "The value the model gives a candidate for being an object of a class (between 0 and 1, a [[sigmoid|sigmoid]] output). Candidates below the confidence threshold are dropped. A lower threshold finds more objects ([[recall|recall]] goes up) but more mistakes too ([[precision|precision]] goes down).",
    },
    model: { tr: "Varsayılan eşik 0,25. Şanghay karesinde 8400 adaydan 103'ü bu eşiği geçer.", en: "The default threshold is 0.25. On the Shanghai tile 103 of the 8400 candidates pass it." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: [{ chapter: "yolo", tab: "theory", section: "y-nms" }, { chapter: "yolo", tab: "math", section: "ym-cls" }],
  },
  nms: {
    group: "detect",
    name: { tr: "NMS (en büyük olmayanları bastırma)", en: "NMS (non-maximum suppression)" },
    aka: ["non-maximum suppression", "bastırma", "suppression"],
    def: {
      tr: "Aynı nesneyi bulan birden fazla adaydan yalnızca en iyisini bırakan adım: adaylar skora göre sıralanır, en yüksek skorlu aday tutulur, aynı sınıftan olup onunla [[iou|IoU]]'su eşiği aşan adaylar silinir ve bu, kalanlarla tekrarlanır. YOLOv10 ve YOLO26 bire bir bir baş eğiterek NMS'e gerek bırakmaz.",
      en: "The step that keeps only the best of several candidates that found the same object: candidates are sorted by score, the highest is kept, those of the same class overlapping it by an [[iou|IoU]] above the threshold are removed, and this repeats with the rest. YOLOv10 and YOLO26 train a one-to-one head so that NMS is not needed.",
    },
    link: [{ chapter: "yolo", tab: "theory", section: "y-nms" }, { chapter: "yolo", tab: "math", section: "ym-nms" }],
  },
  "semantic-segmentation": {
    group: "detect",
    name: { tr: "Anlamsal segmentasyon", en: "Semantic segmentation" },
    aka: ["semantic", "piksel sınıflandırma", "arazi örtüsü", "land cover", "miou"],
    def: {
      tr: "Görüntünün her pikseline bir sınıf verme görevi. Yol, su, yeşil alan gibi sayılamayan yüzeyler için uygundur; ama aynı sınıftan bitişik iki nesneyi ayırmaz (bunun için [[instance-segmentation|örnek segmentasyonu]]). Ölçütü sınıf başına IoU ve onların ortalaması mIoU'dur.",
      en: "The task of giving every pixel of an image a class. It suits surfaces you cannot count, like roads, water or grass; but it does not separate two touching objects of the same class (that is [[instance-segmentation|instance segmentation]]). It is measured by the IoU of every class and their mean, mIoU.",
    },
    model: { tr: "YOLO26n-sem altı sınıf boyar; doğrulamada mIoU 0,51.", en: "YOLO26n-sem paints six classes; on the validation set its mIoU is 0.51." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: { chapter: "yolo", tab: "theory", section: "y-tasks" },
  },
  letterbox: {
    group: "detect",
    name: { tr: "Letterbox (orantılı çerçeveleme)", en: "Letterbox resizing" },
    aka: ["letterbox", "çerçeveleme", "en boy oranı", "aspect ratio"],
    def: {
      tr: "Farklı boyuttaki bir görüntüyü binaları ya da nesneleri sündürmeden sabit giriş karesine (örneğin 640×640) sığdırmak: görüntü en-boy oranı korunarak ölçeklenir, boş kalan kenarlara gri şerit (dolgu) eklenir. Çıktı kutuları geri haritalanırken bu şerit ve ölçek faktörü tersine çevrilir.",
      en: "Fitting an image of any size into a fixed network square (such as 640×640) without stretching buildings or objects: the image is scaled while keeping its aspect ratio, and gray padding strips fill the remaining margin. Output boxes undo this scale and padding to return to original pixels.",
    },
    model: { tr: "650×650 SpaceNet kareleri 640×640 girişe ölçeklenir (ölçek 640/650); yüklenen dikdörtgen fotoğraflara gri kenarlık eklenir.", en: "650×650 SpaceNet tiles scale to 640×640 (factor 640/650); uploaded rectangular photos receive gray side bars." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    see: ["bounding-box", "padding"],
    link: [{ chapter: "yolo", tab: "math", section: "ym-boxes" }, { chapter: "yolo", tab: "detect" }],
  },
  "domain-shift": {
    group: "detect",
    name: { tr: "Alan değişimi (domain shift)", en: "Domain shift" },
    aka: ["domain shift", "alan değişimi", "dağılım kayması", "distribution shift"],
    def: {
      tr: "Modelin eğitimde gördüğü verilerle gerçek kullanımda karşılaştığı verilerin dağılımının farklı olması: örneğin dört şehirde eğitilen bir uydu modelini farklı çatı dokulu yeni bir şehirde ya da farklı ışık/çözünürlükte çalıştırmak. Doğrulama puanı yüksek olsa bile yeni alanda performans sert düşebilir.",
      en: "A mismatch between the data distribution a model trained on and the data it faces in deployment: for example, running a satellite model trained on four cities over a new city with different roofs, lighting, or resolution. Even with high validation scores, accuracy can drop sharply on the new domain.",
    },
    see: ["generalization", "overfitting"],
    link: [{ chapter: "yolo", tab: "theory", section: "y-read" }, { chapter: "yolo", tab: "code", section: "yc-exercises" }],
  },
  gsd: {
    group: "detect",
    name: { tr: "Yer örnekleme aralığı (GSD)", en: "Ground sampling distance (GSD)" },
    aka: ["gsd", "piksel boyutu", "metre/piksel", "metres per pixel", "spatial resolution"],
    def: {
      tr: "Bir uydu veya hava görüntüsündeki tek bir pikselin yerde kaç metreye karşılık geldiği (örneğin 0,30 m/piksel). Piksel sayısını gerçek alana (m²) çevirmenin anahtarıdır: 1 piksellik kenar hatasının yarattığı alan hatası doğrudan GSD ile büyür.",
      en: "The physical distance on the ground covered by one pixel in a satellite or aerial image (for example 0.30 m/pixel). It converts pixel counts into real-world area (m²): the area error caused by a 1-pixel outline shift scales directly with GSD.",
    },
    model: { tr: "SpaceNet karelerinde enlem farkı yüzünden pikseller tam kare değildir (Paris'te ≈ 0,20 × 0,30 m).", en: "On SpaceNet tiles, pixels are slightly rectangular because of latitude (about 0.20 × 0.30 m in Paris)." },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: [{ chapter: "yolo", tab: "theory", section: "y-read" }, { chapter: "yolo", tab: "math", section: "ym-area" }],
  },
  "instance-segmentation": {
    group: "detect",
    name: { tr: "Örnek segmentasyonu", en: "Instance segmentation" },
    aka: ["instance", "maske", "mask", "segmentation"],
    def: {
      tr: "Her nesneyi ayrı bir maskeyle bulma görevi: [[object-detection|nesne tespiti]] gibi nesneleri sayar, [[semantic-segmentation|anlamsal segmentasyon]] gibi piksel piksel sınır çizer. Bitişik iki bina ayrı iki maske olur. YOLO'da maskeler [[mask-prototype|prototiplerden]] kurulur.",
      en: "The task of finding every object with its own mask: it counts objects like [[object-detection|object detection]] and draws outlines pixel by pixel like [[semantic-segmentation|semantic segmentation]]. Two buildings that touch become two masks. In YOLO the masks are built from [[mask-prototype|prototypes]].",
    },
    link: { chapter: "yolo", tab: "theory", section: "y-tasks" },
  },
  "mask-prototype": {
    group: "detect",
    name: { tr: "Maske prototipleri ve katsayıları", en: "Mask prototypes and coefficients" },
    aka: ["prototip", "prototype", "katsayı", "coefficient", "yolact", "proto"],
    def: {
      tr: "YOLACT'tan gelen fikir: ağ her görüntü için ortak birkaç maske haritası (prototip) üretir; her nesne bu prototipler için birer katsayı verir. Nesnenin maskesi \\(\\sigma(\\sum_k c_k P_k)\\) ile hesaplanır ve kutusuyla kırpılır. Böylece her nesne için ayrı bir maske ağı gerekmez.",
      en: "An idea from YOLACT: for every image the network makes a few shared mask maps (prototypes); every object gives a coefficient for each of them. The object's mask is \\(\\sigma(\\sum_k c_k P_k)\\), cropped by its box. So no separate mask network is needed per object.",
    },
    model: { tr: "32 prototip, her biri 160 × 160; bir prototip pikseli bu karelerde 0,8–1,2 m.", en: "32 prototypes, each 160 × 160; one prototype pixel is 0.8–1.2 m on these tiles." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: [{ chapter: "yolo", tab: "theory", section: "y-masks" }, { chapter: "yolo", tab: "math", section: "ym-mask" }],
  },
  "label-assignment": {
    group: "detect",
    name: { tr: "Etiket ataması", en: "Label assignment" },
    aka: ["assignment", "atama", "tal", "task aligned", "bire bir", "one-to-one", "one-to-many"],
    def: {
      tr: "Eğitimde hangi adayın hangi gerçek nesneden sorumlu olacağına karar verme. Atanan adayların kutusu, sınıfı ve maskesi o nesneye göre düzeltilir; ötekiler \"nesne yok\" demeyi öğrenir. YOLO26 adayın sınıf skoruna ve kutusunun [[iou|IoU]]'suna birlikte bakar; bire-çok başta bir nesneye birkaç, bire bir başta tek aday atar.",
      en: "Deciding in training which candidate is responsible for which true object. The assigned candidates' box, class and mask are corrected towards that object; the others learn to say \"no object\". YOLO26 looks at a candidate's class score and its box's [[iou|IoU]] together; it assigns several candidates per object in the one-to-many head and a single one in the one-to-one head.",
    },
    link: { chapter: "yolo", tab: "theory", section: "y-train" },
  },
  "transfer-learning": {
    group: "detect",
    name: { tr: "Aktarım öğrenmesi (önceden eğitilmiş ağırlıklar)", en: "Transfer learning (pretrained weights)" },
    aka: ["pretrained", "önceden eğitilmiş", "fine-tuning", "ince ayar", "coco"],
    def: {
      tr: "Başka, genellikle büyük bir veri setinde eğitilmiş ağırlıklardan başlayıp ağı kendi verisiyle eğitmeye devam etmek (ince ayar). İlk katmanların öğrendiği kenar, köşe ve doku bilgisi yeni görevde de işe yarar; az veriyle bile daha hızlı ve daha iyi öğrenilir.",
      en: "Starting from weights trained on another, usually large dataset and going on training the network on your own data (fine-tuning). The edges, corners and textures the first layers learned help in the new task too; even with little data it learns faster and better.",
    },
    model: { tr: "COCO'dan başlayan model maske mAP50 0,49'a ulaştı, sıfırdan başlayan 0,32'de kaldı (aynı veri, 100 epoch).", en: "The model that started from COCO reached a mask mAP50 of 0.49, the one from scratch stayed at 0.32 (same data, 100 epochs)." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: [{ chapter: "yolo", tab: "theory", section: "y-train" }, { chapter: "yolo", tab: "train" }],
  },
  "data-augmentation": {
    group: "detect",
    name: { tr: "Veri artırma", en: "Data augmentation" },
    aka: ["augmentation", "mozaik", "mosaic", "çevirme", "flip", "döndürme", "rotation"],
    def: {
      tr: "Eğitim örneklerinden göreve uygun dönüşümlerle yeni örnekler üretme. Bir rakamı biraz kaydırınca sınıfı genellikle aynı kalır. 6’yı ters çevirmek ise 9’a benzemesine yol açabilir. Nesne tespitinde görüntüyü kaydırırsak kutuların koordinatlarını da kaydırırız. Uygun dönüşümler [[overfitting|aşırı uyumu]] azaltabilir.",
      en: "Create additional training examples using transformations suited to the task. Moving a digit slightly usually preserves its class, but turning a 6 upside down can make it look like a 9. In object detection, translating an image also requires moving the box coordinates. Suitable transformations can reduce [[overfitting|overfitting]].",
    },
    model: { tr: "Kuş bakışında \"yukarı\" yok: kareler ±90° döndürüldü, yatay ve dikey çevrildi, dördü bir mozaikte birleştirildi.", en: "A view from above has no \"up\": tiles were rotated by up to ±90°, flipped both ways and joined four at a time in a mosaic." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: { chapter: "yolo", tab: "theory", section: "y-train" },
  },
  precision: {
    group: "detect",
    name: { tr: "Kesinlik", en: "Precision" },
    aka: ["precision", "isabetlilik"],
    def: {
      tr: "Modelin tespitlerinden ne kadarının doğru olduğu: \\(P = TP / (TP + FP)\\). TP doğru tespit (aynı sınıftan bir gerçek nesneyle yeterli [[iou|IoU]]), FP yanlış tespittir. [[recall|Duyarlılıkla]] birlikte okunur.",
      en: "How many of the model's detections are right: \\(P = TP / (TP + FP)\\). TP is a correct detection (enough [[iou|IoU]] with a true object of its class), FP a wrong one. It is read together with [[recall|recall]].",
    },
    link: [{ chapter: "yolo", tab: "theory", section: "y-metrics" }, { chapter: "yolo", tab: "math", section: "ym-ap" }],
  },
  recall: {
    group: "detect",
    name: { tr: "Duyarlılık", en: "Recall" },
    aka: ["recall", "hassasiyet", "sensitivity"],
    def: {
      tr: "Gerçek nesnelerden ne kadarının bulunduğu: \\(R = TP / (TP + FN)\\). FN, hiçbir tespitin eşleşmediği (kaçırılan) gerçek nesnedir. [[confidence-score|Güven eşiği]] düştükçe artar; [[precision|kesinlik]] ise genellikle düşer.",
      en: "How many of the true objects were found: \\(R = TP / (TP + FN)\\). An FN is a true object no detection matched (missed). It rises as the [[confidence-score|confidence threshold]] falls, while [[precision|precision]] usually falls.",
    },
    link: [{ chapter: "yolo", tab: "theory", section: "y-metrics" }, { chapter: "yolo", tab: "math", section: "ym-ap" }],
  },
  "average-precision": {
    group: "detect",
    name: { tr: "AP ve mAP", en: "AP and mAP" },
    aka: ["map", "map50", "map50-95", "ortalama kesinlik", "average precision", "pr eğrisi", "pr curve"],
    def: {
      tr: "AP, bir sınıfın kesinlik-duyarlılık (PR) eğrisinin altındaki alandır: güven eşiği bütün değerlerden geçerken [[precision|kesinliğin]] ve [[recall|duyarlılığın]] birlikte ne kadar iyi kaldığını tek sayıyla özetler. mAP sınıfların AP ortalamasıdır; mAP50'de [[iou|IoU]] eşiği 0,5'tir, mAP50-95'te 0,50'den 0,95'e on eşiğin ortalamasıdır.",
      en: "AP is the area under a class's precision-recall (PR) curve: it sums up in one number how well [[precision|precision]] and [[recall|recall]] hold together as the confidence threshold sweeps all values. mAP is the mean AP over the classes; mAP50 uses an [[iou|IoU]] threshold of 0.5, mAP50-95 the mean over ten thresholds from 0.50 to 0.95.",
    },
    model: { tr: "Doğrulamada maske AP50: bina 0,68, spor sahası 0,31; mAP50 0,49, mAP50-95 0,25.", en: "Mask AP50 on the validation set: building 0.68, sports field 0.31; mAP50 0.49, mAP50-95 0.25." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: [{ chapter: "yolo", tab: "theory", section: "y-metrics" }, { chapter: "yolo", tab: "outputs", section: "yr-ap" }, { chapter: "yolo", tab: "math", section: "ym-ap" }],
  },
  "confusion-matrix": {
    group: "detect",
    name: { tr: "Karışıklık matrisi", en: "Confusion matrix" },
    aka: ["confusion matrix", "hata matrisi", "karmaşıklık matrisi", "confusion_matrix.png"],
    def: {
      tr: "Tahminleri gerçekle karşılaştıran tablo: her hücre, \"gerçekte şu sınıf, model bu sınıf dedi\" durumlarının sayısıdır. Köşegen doğruları, köşegen dışı karışmaları gösterir. İki sınıfta dört hücresi vardır: [[true-positive|TP]], [[false-positive|FP]], [[false-negative|FN]], [[true-negative|TN]]. Ultralytics satırlara tahmini, sütunlara gerçeği yazar; tespitte bir \"arka plan\" satırı ve sütunu ekler.",
      en: "A table that compares the predictions with the truth: each cell counts the cases \"really this class, the model said that class\". The diagonal shows the correct ones, the rest the confusions. With two classes it has four cells: [[true-positive|TP]], [[false-positive|FP]], [[false-negative|FN]], [[true-negative|TN]]. Ultralytics puts the prediction in the rows and the truth in the columns; in detection it adds a \"background\" row and column.",
    },
    model: { tr: "confusion_matrix.png güven eşiği 0,001 ile çizilir: arka plan sütunundaki binlerce FP bundandır; eşik 0,25'te çok azalır.", en: "confusion_matrix.png is drawn at confidence threshold 0.001: that is where the thousands of FPs in the background column come from; at 0.25 they shrink a lot." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: [{ chapter: "yolo", tab: "outputs", section: "yr-cm-intro" }, { chapter: "yolo", tab: "outputs", section: "yr-cm-multi" }, { chapter: "yolo", tab: "outputs", section: "yr-cm-real" }],
  },
  "true-positive": {
    group: "detect",
    name: { tr: "Doğru pozitif (TP)", en: "True positive (TP)" },
    aka: ["tp", "true positive", "doğru tespit", "isabet"],
    def: {
      tr: "Modelin \"var\" dediği ve gerçekten olan durum. Tespitte: aynı sınıftan bir gerçek nesneyle [[iou|IoU]]'su eşiği (genellikle 0,5) geçen kutu. [[confusion-matrix|Karışıklık matrisinin]] köşegenindedir.",
      en: "A case the model calls \"yes\" that really is. In detection: a box whose [[iou|IoU]] with a true object of its class passes the threshold (usually 0.5). It sits on the diagonal of the [[confusion-matrix|confusion matrix]].",
    },
    link: { chapter: "yolo", tab: "outputs", section: "yr-cm-intro" },
  },
  "false-positive": {
    group: "detect",
    name: { tr: "Yanlış pozitif (FP)", en: "False positive (FP)" },
    aka: ["fp", "false positive", "yanlış alarm", "false alarm", "yanlış tespit", "tip i hata", "type i error"],
    def: {
      tr: "Modelin \"var\" dediği ama olmayan durum: yanlış alarm. Tespitte: hiçbir gerçek nesneyle yeterince örtüşmeyen kutu, aynı nesneye konmuş ikinci kutu ya da yanlış sınıflı kutu. Çoğalırsa [[precision|kesinlik]] düşer.",
      en: "A case the model calls \"yes\" that is not: a false alarm. In detection: a box that overlaps no true object enough, a second box on the same object, or a box with the wrong class. More of them lower [[precision|precision]].",
    },
    link: [{ chapter: "yolo", tab: "outputs", section: "yr-cm-intro" }, { chapter: "yolo", tab: "outputs", section: "yr-cm-toy" }],
  },
  "false-negative": {
    group: "detect",
    name: { tr: "Yanlış negatif (FN)", en: "False negative (FN)" },
    aka: ["fn", "false negative", "kaçan", "kaçırılan", "missed", "tip ii hata", "type ii error"],
    def: {
      tr: "Gerçekte olan ama modelin bulamadığı durum: gözden kaçan nesne. Çoğalırsa [[recall|duyarlılık]] düşer. Hasar taraması gibi işlerde en pahalı hatadır; güven eşiğini düşürmek azaltır.",
      en: "A case that really is but the model misses: an object overlooked. More of them lower [[recall|recall]]. In jobs like damage surveys it is the most expensive mistake; lowering the confidence threshold reduces it.",
    },
    link: [{ chapter: "yolo", tab: "outputs", section: "yr-cm-intro" }, { chapter: "yolo", tab: "outputs", section: "yr-cm-toy" }],
  },
  "true-negative": {
    group: "detect",
    name: { tr: "Doğru negatif (TN)", en: "True negative (TN)" },
    aka: ["tn", "true negative"],
    def: {
      tr: "Modelin \"yok\" dediği ve gerçekten olmayan durum. Sınıflandırmada ve piksel piksel segmentasyonda sayılır; nesne tespitinde sayılamaz (bir görüntüde kaç \"boş yer\" vardır?), bu yüzden tespitte [[accuracy|doğruluk]] ve [[specificity|özgüllük]] kullanılmaz.",
      en: "A case the model calls \"no\" that really is not. It is counted in classification and in pixel-by-pixel segmentation; in object detection it cannot be counted (how many \"empty places\" does an image have?), so detection does not use [[accuracy|accuracy]] or [[specificity|specificity]].",
    },
    link: [{ chapter: "yolo", tab: "outputs", section: "yr-cm-toy" }, { chapter: "yolo", tab: "outputs", section: "yr-cm-sem" }],
  },
  "f1-score": {
    group: "detect",
    name: { tr: "F1 skoru", en: "F1 score" },
    aka: ["f1", "f-score", "f ölçüsü", "harmonik ortalama", "harmonic mean"],
    def: {
      tr: "[[precision|Kesinlik]] ile [[recall|duyarlılığın]] harmonik ortalaması: \\(F_1 = 2PR/(P + R)\\). Biri küçükse F1 de küçük kalır (P = 0,9, R = 0,1 ise F1 = 0,18). Ultralytics, konsolda ve tabloda P ile R'yi ortalama F1'in en yüksek olduğu güven eşiğinde yazar.",
      en: "The harmonic mean of [[precision|precision]] and [[recall|recall]]: \\(F_1 = 2PR/(P + R)\\). If either is small, F1 stays small (P = 0.9, R = 0.1 gives F1 = 0.18). Ultralytics writes P and R in the console and the table at the confidence threshold where the mean F1 is highest.",
    },
    link: [{ chapter: "yolo", tab: "outputs", section: "yr-curves" }, { chapter: "yolo", tab: "outputs", section: "yr-cm-intro" }],
  },
  specificity: {
    group: "detect",
    name: { tr: "Özgüllük", en: "Specificity" },
    aka: ["specificity", "true negative rate", "tnr", "seçicilik"],
    def: {
      tr: "Gerçek negatiflerin ne kadarının \"yok\" olarak tahmin edildiği: \\(TN / (TN + FP)\\). Tıpta ve hasar taramasında [[recall|duyarlılıkla]] birlikte verilir. [[true-negative|TN]] gerektirdiği için nesne tespitinde hesaplanamaz.",
      en: "How many of the true negatives were called \"no\": \\(TN / (TN + FP)\\). In medicine and damage surveys it is given together with [[recall|recall]]. Since it needs [[true-negative|TN]], it cannot be computed in object detection.",
    },
    link: { chapter: "yolo", tab: "outputs", section: "yr-cm-intro" },
  },
  "class-imbalance": {
    group: "detect",
    name: { tr: "Sınıf dengesizliği", en: "Class imbalance" },
    aka: ["imbalance", "dengesiz veri", "imbalanced data", "azınlık sınıfı", "minority class", "cls_pw"],
    def: {
      tr: "Bir sınıfın örneklerinin ötekilerden çok daha az olması. Model az gördüğü sınıfı kötü öğrenir ve [[accuracy|doğruluk]] yanıltıcı olur. Çareler: daha çok örnek toplamak, azınlık sınıfını içeren örnekleri çoğaltmak, kayıpta ona ağırlık vermek.",
      en: "One class having far fewer examples than the others. The model learns the rare class badly and [[accuracy|accuracy]] misleads. Remedies: collect more examples, repeat the examples with the rare class, weight it in the loss.",
    },
    model: { tr: "Eğitimde 10.974 bina, 533 spor sahası (yaklaşık 21'e 1); saha AP50'si 0,31.", en: "Training has 10,974 buildings and 533 sports fields (about 21 to 1); the field's AP50 is 0.31." },
    modelLabel: { tr: "Bu bölümün modelinde", en: "In this chapter's model" },
    link: { chapter: "yolo", tab: "outputs", section: "yr-labels" },
  },
  "macro-average": {
    group: "detect",
    name: { tr: "Makro, mikro ve ağırlıklı ortalama", en: "Macro, micro and weighted average" },
    aka: ["macro average", "micro average", "weighted average", "makro ortalama", "mikro ortalama", "ağırlıklı ortalama", "macro f1"],
    def: {
      tr: "Çok sınıflı bir modelin sınıf başına ölçülerini tek sayıya indirmenin üç yolu. Makro: her sınıfın [[precision|kesinliği]], [[recall|duyarlılığı]] ya da [[f1-score|F1]]'i ayrı hesaplanır, sonra eşit ağırlıkla ortalanır; az örnekli sınıfın kötü sonucu görünür kalır. Ağırlıklı: sınıflar örnek sayılarıyla ağırlıklanır. Mikro: bütün sınıfların TP, FP ve FN'si toplanıp bir kez hesaplanır; her örneğin tek etiketi varsa [[accuracy|doğruluğa]] eşittir. mAP bir makro ortalamadır.",
      en: "Three ways to bring a multi-class model's per-class scores down to one number. Macro: each class's [[precision|precision]], [[recall|recall]] or [[f1-score|F1]] is computed separately, then averaged with equal weight; a rare class's poor result stays visible. Weighted: the classes are weighted by their number of examples. Micro: every class's TP, FP and FN are added up and computed once; when every example has one label it equals the [[accuracy|accuracy]]. mAP is a macro average.",
    },
    link: { chapter: "yolo", tab: "outputs", section: "yr-cm-multi" },
  },
  // ------------------------------------------------------------------ sequences and recurrent networks (chapter 5)
  "sequence-data": {
    group: "sequence",
    name: { tr: "Sıralı veri", en: "Sequential data" },
    aka: ["sequence", "dizi", "zaman serisi", "time series", "sıralı", "kayıt", "record"],
    def: {
      tr: "Örneklerinin sırası anlam taşıyan veri: bir deprem kaydı, bir sensörün zaman serisi, bir kavşağın saatlik trafiği, bir cümle. Sıra karışınca veri başka bir şey söyler; uzunluk kayıttan kayda değişebilir ve şu anki değer geçmişe bağlıdır. [[mlp|MLP]] sırayı görmez; [[rnn|RNN]] geçmişi [[hidden-state|gizli durumunda]] taşır.",
      en: "Data whose order carries meaning: an earthquake record, a sensor's time series, the hourly traffic at a junction, a sentence. Shuffle it and it says something else; the length can change from record to record, and the value now depends on the past. An [[mlp|MLP]] does not see the order; an [[rnn|RNN]] carries the past in its [[hidden-state|hidden state]].",
    },
    model: {
      tr: "Her deprem kaydı 20 s boyunca her 0,02 s'de bir sayı: 1000 adım.",
      en: "Every earthquake record is one number every 0.02 s for 20 s: 1000 steps.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: { chapter: "rnn", tab: "theory", section: "r-seq" },
  },
  rnn: {
    group: "sequence",
    name: { tr: "Tekrarlayan ağ (RNN)", en: "Recurrent neural network (RNN)" },
    aka: ["rnn", "recurrent", "tekrarlayan sinir ağı", "elman", "tanh rnn", "yinelemeli ağ"],
    def: {
      tr: "Her an, o anın girdisini ve bir önceki anın [[hidden-state|gizli durumunu]] alıp yeni gizli durumu hesaplayan ağ: h_t = tanh(W h_{t−1} + U x_t + b). Aynı ağırlıklar her anda kullanılır (zamanda ağırlık paylaşımı); bu yüzden her uzunlukta kayıtla çalışır. Eğitimi [[bptt|zamanda geri yayılımdır]]. Basit RNN uzun belleği zor öğrenir ([[vanishing-gradient|kaybolan gradyan]]); [[lstm|LSTM]] ve [[gru|GRU]] bunun için geliştirildi.",
      en: "A network that, at every instant, takes that instant's input and the previous instant's [[hidden-state|hidden state]] and computes the new hidden state: h_t = tanh(W h_{t−1} + U x_t + b). The same weights are used at every instant (weight sharing in time), so it works on records of any length. It is trained by [[bptt|backpropagation through time]]. A plain RNN learns long memory poorly ([[vanishing-gradient|vanishing gradient]]); [[lstm|LSTM]] and [[gru|GRU]] were made for that.",
    },
    model: {
      tr: "16 gizli nöronlu tanh RNN, doğrusal binada NRMSE 0,058; akan binada (32 nöron) 0,20.",
      en: "A tanh RNN with 16 hidden neurons: NRMSE 0.058 on the linear building; 0.20 on the yielding one (32 neurons).",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["sequence-data", "unrolling"],
    link: [{ chapter: "rnn", tab: "theory", section: "r-cell" }, { chapter: "rnn", tab: "math", section: "rm-notation" }],
  },
  "hidden-state": {
    group: "sequence",
    name: { tr: "Gizli durum", en: "Hidden state" },
    aka: ["hidden state", "h", "bellek", "memory", "state", "durum"],
    def: {
      tr: "Bir [[rnn|RNN]]'in bir andan ötekine taşıdığı sayılar: ağın belleği. Geçmişten şimdiyi tahmin etmek için gerekeni özetler. Doğrusal bir binada bu, yer değiştirme ve hız gibi iki sayıdır; ağ bunların herhangi bir karışımını da öğrenebilir.",
      en: "The numbers an [[rnn|RNN]] carries from one instant to the next: the network's memory. It sums up what is needed from the past to predict the present. For a linear building it is two numbers such as the displacement and the velocity; the network may also learn any mixture of them.",
    },
    link: { chapter: "rnn", tab: "theory", section: "r-cell" },
  },
  unrolling: {
    group: "sequence",
    name: { tr: "Zamanda açma", en: "Unrolling in time" },
    aka: ["unroll", "unrolled", "açılmış ağ", "zamanda açılmış"],
    def: {
      tr: "Bir [[rnn|RNN]]'i her an için bir kopya olacak biçimde yan yana çizmek: T anlık bir kayıt, katmanları aynı ağırlıkları paylaşan T katmanlı bir ağ olur. [[bptt|BPTT]], bu açılmış ağda sıradan [[backprop|geri yayılımdır]].",
      en: "Drawing an [[rnn|RNN]] side by side with one copy per instant: a record of T instants becomes a network of T layers that share the same weights. [[bptt|BPTT]] is ordinary [[backprop|backpropagation]] on this unrolled network.",
    },
    link: { chapter: "rnn", tab: "theory", section: "r-cell" },
  },
  bptt: {
    group: "sequence",
    name: { tr: "Zamanda geri yayılım (BPTT)", en: "Backpropagation through time (BPTT)" },
    aka: ["bptt", "backpropagation through time", "zamanda geri yayılım"],
    def: {
      tr: "[[unrolling|Zamanda açılmış]] RNN'de [[backprop|geri yayılım]]: kayıp her anın hatalarının ortalaması, ağırlıkların gradyanı her andan gelen katkıların toplamıdır. Hata gizli durumdan gizli duruma geriye yayılır ve her adımda o adımın türeviyle çarpılır; bu yüzden uzak geçmişte [[vanishing-gradient|kaybolabilir]] ya da [[exploding-gradient|patlayabilir]]. Uzun kayıtlar için [[truncated-bptt|kesilmiş BPTT]] kullanılır. Adını Werbos (1990) koydu.",
      en: "[[backprop|Backpropagation]] on an RNN [[unrolling|unrolled in time]]: the loss is the mean of every instant's errors, a weight's gradient the sum of the contributions of every instant. The error travels back from hidden state to hidden state and is multiplied by each step's derivative, so over the distant past it can [[vanishing-gradient|vanish]] or [[exploding-gradient|explode]]. Long records use [[truncated-bptt|truncated BPTT]]. Werbos (1990) gave it its name.",
    },
    link: [{ chapter: "rnn", tab: "theory", section: "r-bptt" }, { chapter: "rnn", tab: "math", section: "rm-bptt" }],
  },
  "truncated-bptt": {
    group: "sequence",
    name: { tr: "Kesilmiş BPTT (pencereler)", en: "Truncated BPTT (windows)" },
    aka: ["truncated bptt", "windows", "pencere", "pencereleme", "windowing", "kesilmiş"],
    def: {
      tr: "Uzun bir kaydı pencerelere bölerek eğitmek: gizli durum bir pencereden ötekine taşınır, gradyan pencere sınırında kesilir ve her pencereden sonra ağırlıklar güncellenir. Bellek ve süre azalır, güncelleme sayısı artar; ama ağ pencereden uzun bağımlılıkları gradyanla öğrenemez.",
      en: "Training on a long record cut into windows: the hidden state is carried from one window to the next, the gradient stops at the window's edge, and the weights are updated after every window. Memory and time go down and the number of updates goes up; but the network cannot learn dependencies longer than a window from the gradient.",
    },
    model: {
      tr: "Akan binada 16 nöronlu LSTM bütün kayıtla NRMSE 0,25'te kaldı, 200 adımlık (4 s) pencerelerle 0,12'ye indi.",
      en: "On the yielding building a 16-neuron LSTM stayed at an NRMSE of 0.25 on whole records and reached 0.12 with windows of 200 steps (4 s).",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: { chapter: "rnn", tab: "theory", section: "r-bptt" },
  },
  "exploding-gradient": {
    group: "sequence",
    name: { tr: "Patlayan gradyan", en: "Exploding gradient" },
    aka: ["exploding gradient", "patlama", "nan", "gradient explosion"],
    def: {
      tr: "Hata sinyalinin geriye giderken her adımda büyümesi: bir RNN'de tekrarlayan ağırlık matrisinin özdeğerlerinin büyüklüğü 1'i geçince sinyal k adımda |λ|^k kadar büyür. Ağırlıklar dev adımlar atar, kayıp NaN olur. Çaresi [[gradient-clipping|gradyan kırpma]]. Tersi [[vanishing-gradient|kaybolan gradyan]].",
      en: "The error signal growing at every step on its way back: in an RNN, when the eigenvalues of the recurrent matrix exceed 1 in size, the signal grows by |λ|^k over k steps. The weights take huge steps and the loss becomes NaN. The remedy is [[gradient-clipping|gradient clipping]]. The opposite is the [[vanishing-gradient|vanishing gradient]].",
    },
    link: { chapter: "rnn", tab: "theory", section: "r-vanish" },
  },
  "gradient-clipping": {
    group: "sequence",
    name: { tr: "Gradyan kırpma", en: "Gradient clipping" },
    aka: ["gradient clipping", "clip_grad_norm", "kırpma", "clipping"],
    def: {
      tr: "Gradyanın normu bir eşiği aşınca bütün gradyanı aynı oranla küçültmek: yönü korunur, adımın boyu sınırlanır. [[exploding-gradient|Patlayan gradyana]] karşı basit bir çaredir (Pascanu ve arkadaşları 2013). PyTorch'ta torch.nn.utils.clip_grad_norm_.",
      en: "Scaling the whole gradient down by one factor when its norm passes a threshold: its direction is kept, the size of the step is capped. A simple remedy for the [[exploding-gradient|exploding gradient]] (Pascanu and colleagues 2013). In PyTorch, torch.nn.utils.clip_grad_norm_.",
    },
    model: { tr: "Bu bölümün bütün modelleri en büyük norm 1 ile kırpılarak eğitildi.", en: "All of this chapter's models were trained with the norm clipped at 1." },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: { chapter: "rnn", tab: "theory", section: "r-vanish" },
  },
  lstm: {
    group: "sequence",
    name: { tr: "LSTM", en: "LSTM" },
    aka: ["long short-term memory", "uzun kısa süreli bellek", "lstm"],
    def: {
      tr: "Long Short-Term Memory (Hochreiter ve Schmidhuber 1997): gizli durumun yanında bir [[cell-state|hücre durumu]] taşıyan, onu [[gate|kapılarla]] toplayarak güncelleyen RNN hücresi. Unutma kapısı 1'e yakınken gradyan hücre durumunda yüzlerce adım kaybolmadan geçer; bu yüzden uzun süreli bağımlılıkları öğrenebilir. Aynı boydaki basit RNN'in yaklaşık dört katı parametresi var.",
      en: "Long Short-Term Memory (Hochreiter and Schmidhuber 1997): an RNN cell that carries a [[cell-state|cell state]] next to the hidden state and updates it by adding, through [[gate|gates]]. While the forget gate is near 1 the gradient passes hundreds of steps through the cell state without fading, so it can learn long dependencies. It has about four times the parameters of a plain RNN of the same size.",
    },
    model: {
      tr: "Akan binada LSTM'in NRMSE'si 0,11, basit tanh RNN'inki 0,20.",
      en: "On the yielding building the LSTM's NRMSE is 0.11, the plain tanh RNN's 0.20.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["gru"],
    link: [{ chapter: "rnn", tab: "theory", section: "r-lstm" }, { chapter: "rnn", tab: "math", section: "rm-lstm" }],
  },
  gate: {
    group: "sequence",
    name: { tr: "Kapı", en: "Gate" },
    aka: ["gate", "forget gate", "input gate", "output gate", "unutma kapısı", "girdi kapısı", "çıktı kapısı", "update gate", "reset gate"],
    def: {
      tr: "Bir LSTM ya da GRU'da [[sigmoid|sigmoid]]'den geçmiş, 0 ile 1 arasında bir sayı vektörü: bir bilginin ne kadarının geçeceğini belirleyen bir musluk. LSTM'de unutma, girdi ve çıktı kapısı; GRU'da güncelleme ve sıfırlama kapısı var. Kapıların ağırlıkları da öğrenilir.",
      en: "In an LSTM or a GRU, a vector of numbers between 0 and 1 from a [[sigmoid|sigmoid]]: a tap that decides how much of some information passes. An LSTM has forget, input and output gates; a GRU update and reset gates. The gates' weights are learned too.",
    },
    link: [
      { chapter: "rnn", tab: "theory", section: "r-lstm" },
      { chapter: "rnn", tab: "inside", section: "ri-signals" },
    ],
  },
  "cell-state": {
    group: "sequence",
    name: { tr: "Hücre durumu", en: "Cell state" },
    aka: ["cell state", "c", "hücre", "memory cell"],
    def: {
      tr: "LSTM'in uzun süreli belleği: c_t = f ⊙ c_{t−1} + i ⊙ g. Çarpılarak değil toplanarak güncellendiği için gradyan onun üzerinden geriye kolay akar (∂c_t/∂c_{t−1} = f). Gizli durum h, hücre durumunun çıktı kapısından geçen kısmıdır.",
      en: "The LSTM's long-term memory: c_t = f ⊙ c_{t−1} + i ⊙ g. It is updated by adding, not by multiplying, so the gradient flows back through it easily (∂c_t/∂c_{t−1} = f). The hidden state h is the part of the cell state that passes the output gate.",
    },
    link: [
      { chapter: "rnn", tab: "theory", section: "r-lstm" },
      { chapter: "rnn", tab: "inside", section: "ri-cell" },
    ],
  },
  gru: {
    group: "sequence",
    name: { tr: "GRU", en: "GRU" },
    aka: ["gated recurrent unit", "kapılı tekrarlayan birim", "gru"],
    def: {
      tr: "Gated Recurrent Unit (Cho ve arkadaşları 2014): iki kapılı (güncelleme ve sıfırlama) bir RNN hücresi; LSTM'in hücre durumuyla gizli durumunu birleştirir. Aynı boyda bir LSTM'den dörtte bir az parametresi var; birçok görevde LSTM kadar iyidir.",
      en: "Gated Recurrent Unit (Cho and colleagues 2014): an RNN cell with two gates (update and reset) that merges the LSTM's cell state and hidden state. It has a quarter fewer parameters than an LSTM of the same size and does as well on many tasks.",
    },
    model: {
      tr: "50 test kaydında en düşük ortalama [[nrmse|NRMSE]] akma gösteren binada GRU’ya (0,074), doğrusal binada aktivasyonsuz RNN’e (0,0023) ait. Doğrusal binada LSTM’nin hatası 0,021, GRU’nunki 0,030.",
      en: "Across 50 test records, the GRU had the lowest mean [[nrmse|NRMSE]] on the yielding building (0.074). The linear RNN led on the linear building (0.0023), where the LSTM scored 0.021 and the GRU 0.030.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["lstm"],
    link: [{ chapter: "rnn", tab: "theory", section: "r-lstm" }, { chapter: "rnn", tab: "math", section: "rm-gru" }],
  },
  sdof: {
    group: "sequence",
    name: { tr: "Tek serbestlik dereceli sistem", en: "Single-degree-of-freedom system" },
    aka: ["sdof", "tek katlı bina", "one-storey", "oscillator", "osilatör", "hareket denklemi", "equation of motion"],
    def: {
      tr: "Hareketi tek bir sayıyla (burada tepenin zemine göre yer değiştirmesi u) anlatılan yapı modeli. Hareket denklemi m ü + c u̇ + k u = −m a_g; doğal periyodu T = 2π√(m/k). Tek katlı bir binanın en basit modelidir.",
      en: "A structural model whose motion is described by one number (here the roof's displacement u relative to the ground). Its equation of motion is m ü + c u̇ + k u = −m a_g; its natural period T = 2π√(m/k). The simplest model of a one-storey building.",
    },
    model: { tr: "Bölümün binası: T = 0,6 s, sönüm oranı %5.", en: "The chapter's building: T = 0.6 s, damping ratio 5%." },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: [{ chapter: "rnn", tab: "theory", section: "r-physics" }, { chapter: "rnn", tab: "math", section: "rm-motion" }],
  },
  "state-space": {
    group: "sequence",
    name: { tr: "Durum-uzay gösterimi", en: "State-space form" },
    aka: ["state space", "durum uzayı", "durum vektörü", "state vector"],
    def: {
      tr: "Bir dinamik sistemi birinci mertebeden denklemlerle yazmak: durum vektörü s (burada yer değiştirme ve hız) için ṡ = A s + B a. Adım adım çözülünce s_{k+1} = A_d s_k + B_d a_k çıkar: aktivasyonsuz bir [[rnn|RNN]]'in ta kendisi.",
      en: "Writing a dynamic system as first-order equations: for a state vector s (here the displacement and the velocity), ṡ = A s + B a. Solved step by step it becomes s_{k+1} = A_d s_k + B_d a_k: exactly a linear [[rnn|RNN]].",
    },
    link: [{ chapter: "rnn", tab: "theory", section: "r-physics" }, { chapter: "rnn", tab: "math", section: "rm-motion" }],
  },
  eigenvalue: {
    group: "sequence",
    name: { tr: "Özdeğer", en: "Eigenvalue" },
    aka: ["eigenvalue", "özdeğer", "spektral yarıçap", "spectral radius", "lambda"],
    def: {
      tr: "Kare bir \\(W\\) matrisi için sıfırdan farklı bir \\(v\\) vektörü \\(Wv = \\lambda v\\) eşitliğini sağlıyorsa \\(\\lambda\\) bir özdeğerdir. Dış girdi olmadan \\(h_t = W h_{t-1}\\) biçiminde ilerlerken her adımda genlik \\(|\\lambda|\\) ile çarpılır: birim çemberin içinde (\\(|\\lambda| < 1\\)) salınım sönümlenir, dışında (\\(|\\lambda| > 1\\)) büyür. Karmaşık özdeğerin açısı adım başına dönme hızını, dolayısıyla yapının doğal periyodunu verir.",
      en: "A number \\(\\lambda\\) is an eigenvalue of a square matrix \\(W\\) if \\(Wv = \\lambda v\\) for some nonzero vector \\(v\\). Under \\(h_t = W h_{t-1}\\) with no input, each step multiplies the mode by \\(|\\lambda|\\): inside the unit circle (\\(|\\lambda| < 1\\)) it decays, outside (\\(|\\lambda| > 1\\)) it grows. A complex eigenvalue's angle sets the rotation per step and hence the building's natural period.",
    },
    model: {
      tr: "Aktivasyonsuz RNN'in W'sinin özdeğerleri 0,9680 ± 0,2054i: T = 0,6001 s, ζ = %5,00.",
      en: "The eigenvalues of the linear RNN's W are 0.9680 ± 0.2054i: T = 0.6001 s, ζ = 5.00%.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: [{ chapter: "rnn", tab: "theory", section: "r-eigen" }, { chapter: "rnn", tab: "math", section: "rm-eigen" }],
  },
  "damping-ratio": {
    group: "sequence",
    name: { tr: "Sönüm oranı", en: "Damping ratio" },
    aka: ["damping ratio", "zeta", "ζ", "sönüm", "damping"],
    def: {
      tr: "Bir salınımın ne çabuk söndüğünü anlatan oran: ζ = c / (2√(km)). ζ = 0 sönümsüz, ζ = 1 salınımsız (kritik sönüm). Betonarme binalarda genellikle %5 alınır; her periyotta genlik yaklaşık e^(−2πζ) oranında küçülür.",
      en: "The ratio that says how fast an oscillation fades: ζ = c / (2√(km)). ζ = 0 is undamped, ζ = 1 does not oscillate (critical damping). For reinforced-concrete buildings 5% is usual; in each period the amplitude shrinks by about e^(−2πζ).",
    },
    link: { chapter: "rnn", tab: "theory", section: "r-eigen" },
  },
  "natural-period": {
    group: "sequence",
    name: { tr: "Doğal periyot", en: "Natural period" },
    aka: ["period", "periyot", "doğal frekans", "natural frequency", "T"],
    def: {
      tr: "Serbest bırakılan bir yapının bir tam salınımı için geçen süre: T = 2π/ω = 2π√(m/k). Rijitlik azalınca (hasar) periyot uzar: T' = T/√(1 − kayıp).",
      en: "The time a structure left to itself takes for one full oscillation: T = 2π/ω = 2π√(m/k). When the stiffness drops (damage), the period grows: T' = T/√(1 − loss).",
    },
    link: { chapter: "rnn", tab: "theory", section: "r-eigen" },
  },
  pga: {
    group: "sequence",
    name: { tr: "En büyük yer ivmesi (PGA)", en: "Peak ground acceleration (PGA)" },
    aka: ["pga", "peak ground acceleration", "yer ivmesi", "ground acceleration", "deprem şiddeti"],
    def: {
      tr: "Bir kayıtta yer ivmesinin en büyük mutlak değeri. Bu derste yerçekimi ivmesinin (g) katı olarak gösterilir. Örneğin −0,3 g ve +0,2 g uç değerlerine sahip bir kaydın PGA’sı 0,3 g’dir. PGA tek başına sarsıntının süresini veya binanın tepkisini vermez.",
      en: "The largest absolute ground acceleration in a record. Here it is expressed in multiples of gravitational acceleration (g). A record with extremes of −0.3 g and +0.2 g has a PGA of 0.3 g. PGA alone does not tell us the duration of shaking or the building’s response.",
    },
    model: {
      tr: "Eğitim kayıtları 0,05–0,4 g; güçlü test kayıtları 0,6–0,8 g.",
      en: "The training records are 0.05–0.4 g; the strong test records 0.6–0.8 g.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: { chapter: "rnn", tab: "quake" },
  },
  extrapolation: {
    group: "sequence",
    name: { tr: "Dışkestirim", en: "Extrapolation" },
    aka: ["extrapolation", "dış kestirim", "eğitim aralığı", "out of distribution", "dağılım dışı"],
    def: {
      tr: "Modeli eğitimde gördüğü aralığın dışında kullanmak. Örneğin en çok 0,4 g ile eğitilen bir modeli 0,7 g’de denemek. Hata artarsa nedenini ayrıca araştırmak gerekir. Hücrelerin doyup doymadığını anlamak için aktivasyonları inceleyin. Fiziksel bir modelin de geçerliliği varsayımlarına bağlıdır.",
      en: "Using a model outside the range seen in training. For example, train up to 0.4 g and test at 0.7 g. If the error rises, investigate why. Inspect the activations to check for saturation. A physics model also depends on its assumptions remaining valid.",
    },
    model: {
      tr: "Doğrusal bina simülasyonunda 0,6–0,8 g’lik kayıtlara geçince GRU’nun ortalama NRMSE’si 0,030’dan 0,19’a çıkıyor. Aktivasyonsuz RNN’inki yaklaşık 0,002’de kalıyor.",
      en: "In the linear building simulation, moving to records at 0.6–0.8 g raises the GRU’s mean NRMSE from 0.030 to 0.19. The linear RNN stays near 0.002.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["generalization"],
    link: { chapter: "rnn", tab: "theory", section: "r-read" },
  },
  "damage-detection": {
    group: "sequence",
    name: { tr: "Hasar tespiti", en: "Damage detection" },
    aka: ["damage detection", "yapı sağlığı izleme", "structural health monitoring", "shm", "anomali tespiti", "anomaly detection", "alarm"],
    def: {
      tr: "Bir yapının hasar görüp görmediğini ölçümlerden çıkarmak (yapı sağlığı izleme). Bir yol: sağlam yapının modelini kurup tahmin hatasına bakmak; hata bir eşiği aşınca alarm. Öteki yol: kayıtlardan periyodu yeniden bulmak; rijitlik azalınca periyot uzar. Alarmlar [[true-positive|TP]], [[false-positive|FP]] ve [[false-negative|FN]] ile değerlendirilir; ölçüm gürültüsü algılanabilen en küçük hasarı belirler.",
      en: "Telling from measurements whether a structure is damaged (structural health monitoring). One way: build a model of the undamaged structure and watch its prediction error; an alarm when the error passes a threshold. Another: find the period again from the records; it grows when the stiffness drops. Alarms are judged with [[true-positive|TP]], [[false-positive|FP]] and [[false-negative|FN]]; measurement noise sets the smallest damage that can be found.",
    },
    model: {
      tr: "Gürültüsüz ölçümde %0,5'lik rijitlik kaybı bile 50 depremin hepsinde alarm verdiriyor; %10 gürültüde sınır %2.",
      en: "With noise-free measurements even a 0.5% stiffness loss sets the alarm off on all 50 earthquakes; with 10% noise the limit is 2%.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: { chapter: "rnn", tab: "theory", section: "r-read" },
  },
  nrmse: {
    group: "sequence",
    name: { tr: "NRMSE", en: "NRMSE" },
    aka: ["normalized rmse", "rmse", "kök ortalama kare hata", "root mean square error", "hata"],
    def: {
      tr: "Normalleştirilmiş kök ortalama kare hata. Önce her an için tahmin ile referansın farkını alın. Bu farkların karelerinin ortalamasının karekökü RMSE’dir. Bu derste RMSE’yi referansın karelerinin ortalamasının kareköküne böleriz. Referans tümüyle sıfırsa oran tanımsızdır. Diğer durumlarda kusursuz tahminin hatası 0, sürekli sıfır tahmin etmenin hatası 1’dir. Hata 1’i aşabilir.",
      en: "Normalised root-mean-square error. Subtract the reference from the prediction at each instant. The square root of the mean of the squared differences is the RMSE. Here we divide it by the root mean square of the reference. The ratio is undefined for an all-zero reference. Otherwise a perfect prediction scores 0 and predicting zero throughout scores 1. Values above 1 are possible.",
    },
    model: {
      tr: "Deprem sekmesinde seçtiğiniz kaydın hatasını okuyun. 50 kayıtlık test özetinde önce her kayıt için ayrı NRMSE hesaplanır, sonra bu 50 oran toplanıp 50’ye bölünür.",
      en: "The Earthquake tab shows the error for the selected record. In the 50-record test summary we compute NRMSE separately for each record, then average the 50 ratios.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    link: [{ chapter: "rnn", tab: "theory", section: "r-seq" }, { chapter: "rnn", tab: "math", section: "rm-metrics" }],
  },
  "system-identification": {
    group: "sequence",
    name: { tr: "Sistem tanımlama", en: "System identification" },
    aka: ["system identification", "modal tanımlama", "modal identification", "operasyonel modal analiz", "oma"],
    def: {
      tr: "Bir sistemin modelini girdi ve çıktı kayıtlarından kurmak. Yapılarda deprem ya da çevresel titreşim kayıtlarından periyot, sönüm ve mod biçimleri bulunur (modal tanımlama); yapı sağlığı izlemenin temelidir.",
      en: "Building a model of a system from records of its input and output. For structures, the periods, damping and mode shapes are found from earthquake or ambient vibration records (modal identification); it is the basis of structural health monitoring.",
    },
    link: { chapter: "rnn", tab: "theory", section: "r-eigen" },
  },
  // ------------------------------------------------------------------ text, tokens and embeddings (chapter 6)
  corpus: {
    group: "text",
    name: { tr: "Derlem", en: "Corpus" },
    aka: ["corpus", "korpus", "metin derlemi", "text collection"],
    def: {
      tr: "Bir dil modelinin ya da [[embedding|gömmelerin]] öğrendiği metin topluluğu. Derlemin büyüklüğü, konusu ve kimin yazdığı öğrenilenleri belirler: gömme, derlemde ne yazılıysa onu öğrenir.",
      en: "The body of text a language model or [[embedding|embeddings]] learn from. Its size, its topics and who wrote it decide what is learned: an embedding learns what the corpus says.",
    },
    model: {
      tr: "İnşaat mühendisliğinin 15 dalında 210 Türkçe belge ve 30 İngilizce çeviri; Türkçesi 251.632 kelime. Bu ders için Claude yazdı, ayrı bir model teknik olarak okudu.",
      en: "210 Turkish documents and 30 English translations on 15 branches of civil engineering; 251,632 words of Turkish. Written for this course by Claude and read for technical errors by another model.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["token", "vocabulary"],
    link: { chapter: "embeddings", tab: "theory", section: "e-intro" },
  },
  token: {
    group: "text",
    name: { tr: "Token", en: "Token" },
    aka: ["jeton", "simge", "parça", "piece"],
    def: {
      tr: "Bir metnin bölündüğü en küçük parça; bir dil modeli metni bunların numaralarıyla görür. Token bir kelime, bir harf ya da [[bpe|BPE]] gibi bir yöntemin bulduğu bir alt-kelime parçası olabilir. Dil modellerinin ücreti ve bağlam uzunluğu token'la ölçülür.",
      en: "The smallest piece a text is cut into; a language model sees the text as their numbers. A token can be a word, a letter or a subword piece found by a method such as [[bpe|BPE]]. The cost and the context length of language models are measured in tokens.",
    },
    see: ["tokenization", "vocabulary", "bpe"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-bpe" }, { chapter: "embeddings", tab: "tokenizer" }],
  },
  tokenization: {
    group: "text",
    name: { tr: "Tokenizasyon", en: "Tokenization" },
    aka: ["tokenizer", "tokenleştirme", "bölümleme", "segmentation"],
    def: {
      tr: "Metni [[token|token'lara]] bölme işi ve bunu yapan programın (tokenizer) kuralları: kelimelere, harflere ya da alt-kelimelere ([[bpe|BPE]], [[wordpiece|WordPiece]], [[unigram-lm|Unigram]]). Seçim, [[vocabulary|sözlüğün]] büyüklüğü, [[oov|görülmemiş kelimeler]] ve dizi uzunluğu arasında bir ödünleşimdir.",
      en: "Cutting text into [[token|tokens]], and the rules of the program that does it (the tokenizer): into words, letters or subwords ([[bpe|BPE]], [[wordpiece|WordPiece]], [[unigram-lm|Unigram]]). The choice trades the size of the [[vocabulary|vocabulary]] against [[oov|unseen words]] and the length of the sequences.",
    },
    see: ["token", "bpe"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-words" }, { chapter: "embeddings", tab: "tokenizer" }],
  },
  vocabulary: {
    group: "text",
    name: { tr: "Sözlük", en: "Vocabulary" },
    aka: ["vocabulary", "vocab", "kelime dağarcığı", "lexicon"],
    def: {
      tr: "Bir tokenizer'ın ya da modelin bildiği [[token|token'ların]] listesi; her biri bir numara alır. Kelime düzeyinde sözlük metinle birlikte büyür ([[heaps-law|Heaps yasası]]) ve sözlükte olmayan her biçim [[oov|görülmemiş kelimedir]]. [[bpe|BPE]] sözlüğü sabit tutar: temel semboller ve birleştirmeler.",
      en: "The list of [[token|tokens]] a tokenizer or a model knows; each gets a number. A word-level vocabulary grows with the text ([[heaps-law|Heaps' law]]), and every form outside it is an [[oov|unseen word]]. [[bpe|BPE]] keeps the vocabulary fixed: base symbols plus merges.",
    },
    model: {
      tr: "Derlemde 28.081 farklı kelime var; gömmeler en az 5 kez geçen 6.775'ini öğreniyor. Türkçe BPE'nin sözlüğü 108 temel sembol ve 2.000 birleştirme.",
      en: "The corpus has 28,081 different words; the embeddings learn the 6,775 that occur at least 5 times. The Turkish BPE's vocabulary is 108 base symbols and 2,000 merges.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["zipf-law", "heaps-law"],
    link: { chapter: "embeddings", tab: "theory", section: "e-words" },
  },
  oov: {
    group: "text",
    name: { tr: "Görülmemiş kelime (OOV)", en: "Unseen word (OOV)" },
    aka: ["oov", "out of vocabulary", "sözlük dışı", "bilinmeyen kelime", "unknown word", "unk"],
    def: {
      tr: "Eğitim metninde hiç geçmediği için [[vocabulary|sözlükte]] olmayan bir kelime biçimi; kelimelerle çalışan bir model onu tanımaz. Türkçede eklerle her kök onlarca biçim aldığı için çoktur; alt-kelime tokenizer'ları ([[bpe|BPE]]) ve [[fasttext|fastText]] sorunu küçültür.",
      en: "A word form that is not in the [[vocabulary|vocabulary]] because the training text never had it; a model that works with words does not know it. Turkish has many, since suffixes give every root dozens of forms; subword tokenizers ([[bpe|BPE]]) and [[fasttext|fastText]] shrink the problem.",
    },
    model: {
      tr: "Her daldan 3 belge ayrılınca, bu 45 belgenin kelimelerinin %6,9'u diğer belgelerde hiç geçmiyor.",
      en: "With 3 documents of every branch set aside, 6.9% of the words of these 45 documents never occur in the others.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["vocabulary", "bpe"],
    link: { chapter: "embeddings", tab: "theory", section: "e-words" },
  },
  unicode: {
    group: "text",
    name: { tr: "Unicode ve UTF-8", en: "Unicode and UTF-8" },
    aka: ["unicode", "utf-8", "utf8", "kod noktası", "code point", "nfc", "normalizasyon", "normalization", "karakter kodlaması"],
    def: {
      tr: "Unicode her harfe bir numara (kod noktası) verir: ş U+015F, İ U+0130. UTF-8 bu numaraları baytlara çevirir: İngilizce harfler 1, Türkçe ş, ğ, ı, İ 2 bayt. Aynı harf birden çok biçimde yazılabildiği için (ş ya da s ve ayrı bir çengel) metin önce tek biçime getirilir (normalizasyon, NFC). Büyük–küçük harf dönüşümü de dile bağlıdır: Türkçede I'nın küçüğü ı'dır.",
      en: "Unicode gives every letter a number (a code point): ş is U+015F, İ is U+0130. UTF-8 turns those numbers into bytes: English letters take 1, Turkish ş, ğ, ı, İ take 2. Since one letter can be written in more than one way (ş, or s and a separate cedilla), text is first brought to one form (normalization, NFC). Changing case depends on the language too: in Turkish the lower case of I is ı.",
    },
    see: ["tokenization"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-text" }, { chapter: "embeddings", tab: "tokenizer" }],
  },
  bpe: {
    group: "text",
    name: { tr: "BPE (bayt çifti kodlama)", en: "BPE (byte pair encoding)" },
    aka: ["bpe", "byte pair encoding", "bayt çifti", "alt-kelime", "subword", "birleştirme", "merge"],
    def: {
      tr: "Bir alt-kelime [[tokenization|tokenizer'ı]]: her kelime harflerine ayrılarak başlar, sonra derlemde en sık yan yana gelen iki parça birleştirilir ve bu tekrarlanır. Öğrenilen birleştirmeler sırayla uygulanınca yeni bir kelime de bilinen parçalara bölünür. Gage 1994'te bir sıkıştırma yöntemi olarak, Sennrich, Haddow ve Birch 2016'da çeviride kelime bölmek için önerildi.",
      en: "A subword [[tokenization|tokenizer]]: every word starts split into letters, then the two pieces that stand side by side most often in the corpus are merged, again and again. Applied in order, the learned merges also split a new word into known pieces. Proposed by Gage in 1994 as a compression method, and by Sennrich, Haddow and Birch in 2016 for splitting words in translation.",
    },
    model: {
      tr: "2.000 birleştirmelik Türkçe BPE, ek listesi verilmeden ekleri buluyor: -dır 81., -nın 82., -lar 84. birleştirmede doğuyor; kelime başına 1,78 token.",
      en: "A Turkish BPE of 2,000 merges finds the suffixes without being given a list: -dır is born at merge 81, -nın at 82, -lar at 84; 1.78 tokens per word.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["wordpiece", "unigram-lm", "byte-bpe", "token"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-bpe" }, { chapter: "embeddings", tab: "tokenizer" }, { chapter: "embeddings", tab: "math", section: "em-bpe" }],
  },
  wordpiece: {
    group: "text",
    name: { tr: "WordPiece", en: "WordPiece" },
    aka: ["wordpiece", "bert tokenizer", "##"],
    def: {
      tr: "[[bpe|BPE]]'ye benzeyen bir alt-kelime tokenizer'ı; birleştirilecek çifti yalnızca sıklıkla değil, birleşmenin derlemin olasılığını ne kadar artırdığıyla seçer. BERT bunu kullanır; kelime içindeki parçalar ## ile işaretlenir.",
      en: "A subword tokenizer like [[bpe|BPE]]; it chooses the pair to merge not by frequency alone but by how much the merge raises the likelihood of the corpus. BERT uses it; pieces inside a word are marked with ##.",
    },
    see: ["bpe", "unigram-lm"],
    link: { chapter: "embeddings", tab: "theory", section: "e-bpe" },
  },
  "unigram-lm": {
    group: "text",
    name: { tr: "Unigram tokenizer (SentencePiece)", en: "Unigram tokenizer (SentencePiece)" },
    aka: ["unigram", "sentencepiece", "kudo"],
    def: {
      tr: "Birleştirerek büyüyen [[bpe|BPE]]'nin tersine, büyük bir aday parça listesinden başlar ve derlemin olasılığını en az düşüren parçaları atarak küçülür (Kudo 2018). SentencePiece kütüphanesi bunu ve BPE'yi, boşluğu da bir sembol sayarak, metni önceden kelimelere bölmeden uygular.",
      en: "Unlike [[bpe|BPE]], which grows by merging, it starts from a large list of candidate pieces and shrinks by dropping the pieces whose loss lowers the corpus's likelihood the least (Kudo 2018). The SentencePiece library implements it and BPE, treating the space as a symbol too, without splitting the text into words first.",
    },
    see: ["bpe", "wordpiece"],
    link: { chapter: "embeddings", tab: "theory", section: "e-bpe" },
  },
  "byte-bpe": {
    group: "text",
    name: { tr: "Bayt düzeyi BPE", en: "Byte-level BPE" },
    aka: ["byte-level bpe", "bayt", "gpt-2 tokenizer", "tiktoken"],
    def: {
      tr: "[[bpe|BPE]]'nin harfler yerine UTF-8 baytlarından başlayan biçimi (GPT-2 ve sonrası): 256 baytla her metin yazılabildiği için hiçbir karakter bilinmez kalmaz. Türkçe ş ya da ğ iki bayttır; çoğunlukla İngilizceyle eğitilmiş bir tokenizer'da bunlar ayrı parçalar olarak kalabilir.",
      en: "A form of [[bpe|BPE]] that starts from UTF-8 bytes instead of letters (GPT-2 and later): with 256 bytes any text can be written, so no character is ever unknown. Turkish ş or ğ is two bytes; in a tokenizer trained mostly on English they may stay separate pieces.",
    },
    see: ["bpe", "unicode"],
    link: { chapter: "embeddings", tab: "theory", section: "e-cost" },
  },
  "zipf-law": {
    group: "text",
    name: { tr: "Zipf yasası", en: "Zipf's law" },
    aka: ["zipf", "sıklık", "frequency", "rank", "sıra"],
    def: {
      tr: "Bir metnin kelimeleri sıklığa göre sıralanınca r. kelimenin sıklığı kabaca 1/r^s ile düşer (s ≈ 1). Birkaç kelime çok sık, kelimelerin çoğu çok seyrektir; log–log grafikte kabaca düz bir çizgi.",
      en: "Sort a text's words by frequency and the frequency of the r-th word falls roughly as 1/r^s (s ≈ 1). A few words are very frequent, most are very rare; roughly a straight line on a log–log plot.",
    },
    model: {
      tr: "\"ve\" 6.916 kez geçiyor; 28.081 farklı kelimenin %47'si yalnızca bir kez. İlk 1000 sırada s = 0,77.",
      en: "\"ve\" (and) occurs 6,916 times; 47% of the 28,081 different words occur only once. On the first 1000 ranks, s = 0.77.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["heaps-law", "vocabulary"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-words" }, { chapter: "embeddings", tab: "tokenizer" }, { chapter: "embeddings", tab: "math", section: "em-zipf" }],
  },
  "heaps-law": {
    group: "text",
    name: { tr: "Heaps yasası", en: "Heaps' law" },
    aka: ["heaps", "sözlük büyümesi", "vocabulary growth"],
    def: {
      tr: "N kelimelik bir metindeki farklı kelime sayısı kabaca K·N^β ile büyür (0 < β < 1): metin uzadıkça yeni kelimeler gelmeye devam eder, ama giderek seyrekleşir. Eklemeli dillerde aynı içerik çok daha fazla farklı kelime verir.",
      en: "The number of different words in a text of N words grows roughly as K·N^β (0 < β < 1): as the text gets longer new words keep coming, ever more rarely. In agglutinative languages the same content gives far more different words.",
    },
    model: {
      tr: "Derlemde V ≈ 3,5·N^0,74. Aynı 30 belgede Türkçede 28.934 kelimede 8.428, İngilizcede 43.132 kelimede 3.923 farklı kelime var.",
      en: "In the corpus, V ≈ 3.5·N^0.74. The same 30 documents hold 8,428 different words in 28,934 words of Turkish and 3,923 in 43,132 words of English.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["zipf-law", "oov"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-words" }, { chapter: "embeddings", tab: "tokenizer" }, { chapter: "embeddings", tab: "math", section: "em-zipf" }],
  },
  "one-hot": {
    group: "text",
    name: { tr: "One-hot vektör", en: "One-hot vector" },
    aka: ["one-hot", "tek sıcak", "1-of-n", "indicator"],
    def: {
      tr: "Sözlükteki her kelime için bir eksen; kelimenin vektörü kendi ekseninde 1, diğerlerinde 0. Farklı herhangi iki kelime birbirine eşit uzaklıktadır: anlam yakınlığı görünmez. Bir one-hot vektörü bir matrisle çarpmak, matristen bir satır seçmektir: [[embedding|gömme katmanı]] tam budur.",
      en: "One axis per word of the vocabulary; a word's vector is 1 on its own axis and 0 elsewhere. Every two words are equally far apart: closeness of meaning is invisible. Multiplying a one-hot vector by a matrix picks a row of the matrix: that is exactly what an [[embedding|embedding layer]] does.",
    },
    see: ["bag-of-words", "embedding"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-tfidf" }, { chapter: "embeddings", tab: "math", section: "em-notation" }],
  },
  "bag-of-words": {
    group: "text",
    name: { tr: "Kelime torbası", en: "Bag of words" },
    aka: ["bag of words", "bow", "kelime sayıları", "count vector"],
    def: {
      tr: "Bir metni kelimelerinin sayılarıyla temsil etmek: [[one-hot|one-hot]] vektörlerin toplamı. Kelimelerin sırası kaybolur. [[tf-idf|TF-IDF]] bu sayıları ağırlıklandırır.",
      en: "Standing for a text by the counts of its words: the sum of their [[one-hot|one-hot]] vectors. The order of the words is lost. [[tf-idf|TF-IDF]] weights those counts.",
    },
    see: ["tf-idf", "one-hot"],
    link: { chapter: "embeddings", tab: "theory", section: "e-tfidf" },
  },
  "tf-idf": {
    group: "text",
    name: { tr: "TF-IDF", en: "TF-IDF" },
    aka: ["tfidf", "tf idf", "term frequency", "inverse document frequency", "idf", "df", "belge sıklığı", "document frequency", "bm25", "sözcüksel arama", "lexical search"],
    def: {
      tr: "Bir kelimenin tek bir belgedeki sıklığını (TF), tüm koleksiyondaki nadirliğiyle (IDF) çarpan klasik sözcüksel ağırlıklandırma. N belgenin df tanesinde geçen terimin ağırlığı TF × ln(N / df) olur: üç belgenin yalnız birinde geçen terim her tekrarında ≈ 1,10 puan alırken üçünde de geçen terim 0 alır. Aramada bu vektörlerin [[cosine-similarity|kosinüs benzerliği]] hesaplanır.",
      en: "A classic lexical weighting that multiplies a term's count in one document (TF) by its rarity across the collection (IDF). A term in df out of N documents gets TF × ln(N / df): in three documents, a term unique to one adds ≈ 1.10 per occurrence while a term in all three scores 0. Search compares vectors via [[cosine-similarity|cosine similarity]].",
    },
    model: {
      tr: "4.382 paragrafta arama; TF-IDF üzerinde eğitilen dal sınıflandırıcısı hiç görmediği 45 belgenin paragraflarının %79,4'ünü doğru dala koyuyor.",
      en: "Search over 4,382 paragraphs; a branch classifier trained on TF-IDF puts 79.4% of the paragraphs of 45 documents it never saw in the right branch.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["bag-of-words", "cosine-similarity", "semantic-search"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-tfidf" }, { chapter: "embeddings", tab: "space" }, { chapter: "embeddings", tab: "math", section: "em-tfidf" }, { chapter: "retrieval", tab: "play", section: "rr-score-trace" }],
  },
  "cosine-similarity": {
    group: "text",
    name: { tr: "Kosinüs benzerliği", en: "Cosine similarity" },
    aka: ["cosine", "kosinüs", "açı", "angle", "benzerlik", "similarity", "dot product"],
    def: {
      tr: "Sıfırdan farklı iki vektörün yönlerini karşılaştırır. İç çarpımı iki uzunluğun çarpımına böleriz. Aynı yön için 1, dik yönler için 0, zıt yönler için −1 elde ederiz. Örneğin (1, 2) ile (2, 4) aynı yöndedir. Vektörlerden biri sıfırsa açı tanımsızdır.",
      en: "Compare the directions of two nonzero vectors by dividing their dot product by the product of their lengths. The result is 1 for the same direction, 0 for perpendicular directions and −1 for opposite directions. For example, (1, 2) and (2, 4) point the same way. A zero vector has no defined direction.",
    },
    see: ["embedding", "tf-idf", "word-analogy"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-space" }, { chapter: "embeddings", tab: "space" }, { chapter: "embeddings", tab: "math", section: "em-space" }],
  },
  "distributional-hypothesis": {
    group: "text",
    name: { tr: "Dağılım hipotezi", en: "Distributional hypothesis" },
    aka: ["distributional", "firth", "harris", "bağlam", "context"],
    def: {
      tr: "Benzer bağlamlarda geçen kelimelerin anlamları da benzerdir: \"bir kelimeyi yanındaki kelimelerden tanırsın\" (Firth 1957; Harris 1954). Sayıma dayanan gömmeler ([[pmi|PMI]] ve [[svd|SVD]]) de [[word2vec|word2vec]] de bu fikre dayanır.",
      en: "Words that occur in similar contexts have similar meanings: \"you shall know a word by the company it keeps\" (Firth 1957; Harris 1954). Embeddings from counts ([[pmi|PMI]] and [[svd|SVD]]) and [[word2vec|word2vec]] alike rest on it.",
    },
    see: ["pmi", "word2vec", "embedding"],
    link: { chapter: "embeddings", tab: "theory", section: "e-count" },
  },
  pmi: {
    group: "text",
    name: { tr: "PMI (noktasal karşılıklı bilgi)", en: "PMI (pointwise mutual information)" },
    aka: ["pmi", "ppmi", "pointwise mutual information", "karşılıklı bilgi", "birlikte geçme", "co-occurrence"],
    def: {
      tr: "İki kelimenin birlikte geçme olasılığının, bağımsız olsalar beklenene oranının logaritması: log P(w, c) / (P(w) P(c)). Pozitifse kelimeler beklenenden sık birlikte geçer. Negatif değerleri 0 yapmak PPMI'dır. Bir birlikte geçme matrisini PPMI'a çevirip [[svd|SVD]] ile küçültmek yoğun kelime vektörleri verir.",
      en: "The logarithm of how much more often two words occur together than they would if they were independent: log P(w, c) / (P(w) P(c)). Positive: the words occur together more often than expected. Setting the negative values to 0 gives PPMI. Turning a co-occurrence matrix into PPMI and shrinking it with [[svd|SVD]] gives dense word vectors.",
    },
    model: {
      tr: "6.775 kelimelik sözlükte ±5 kelimelik pencerede 572.486 farklı kelime çifti birlikte geçiyor. Matristeki 1.143.355 dolu hücrede (her çift iki kez: (a, b) ve (b, a)) 1.075.180 hücrenin PPMI'ı 0'dan büyük.",
      en: "In the 6,775-word vocabulary, 572,486 different word pairs occur together within ±5 words. Of the matrix's 1,143,355 filled cells (every pair twice: (a, b) and (b, a)), 1,075,180 have a PPMI above 0.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["svd", "distributional-hypothesis"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-count" }, { chapter: "embeddings", tab: "math", section: "em-ppmi" }],
  },
  svd: {
    group: "text",
    name: { tr: "SVD (tekil değer ayrışımı)", en: "SVD (singular value decomposition)" },
    aka: ["svd", "singular value decomposition", "tekil değer", "lsa", "latent semantic analysis", "matris ayrışımı"],
    def: {
      tr: "Her matrisi M = U Σ Vᵀ biçiminde, dönmeler ve ölçekleme olarak yazmak; Σ'nın büyük tekil değerleri matrisin en güçlü yönlerini verir. Yalnızca en büyük k tanesini tutmak matrisin en iyi k boyutlu yaklaşımıdır. Bir [[pmi|PPMI]] matrisini böyle küçültmek her kelimeye k sayılık yoğun bir vektör verir (LSA, Deerwester ve ark. 1990).",
      en: "Writing any matrix as M = U Σ Vᵀ, rotations and a scaling; the large singular values of Σ give the matrix's strongest directions. Keeping only the k largest gives the best k-dimensional approximation of the matrix. Shrinking a [[pmi|PPMI]] matrix this way gives every word a dense vector of k numbers (LSA, Deerwester et al. 1990).",
    },
    see: ["pmi", "embedding", "procrustes"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-count" }, { chapter: "embeddings", tab: "math", section: "em-ppmi" }],
  },
  embedding: {
    group: "text",
    name: { tr: "Gömme (embedding)", en: "Embedding" },
    aka: ["embedding", "word embedding", "kelime vektörü", "word vector", "gömme katmanı", "nn.embedding", "yoğun vektör"],
    def: {
      tr: "Her [[token|token'a]] yoğun bir vektör vermek (kelime gömmelerinde genellikle 50 ile 300 sayı, bu bölümde 50; Transformer'larda yüzlerce, binlerce); benzer bağlamlarda geçen kelimelerin vektörleri birbirine yakın düşer. Gömme katmanı, [[one-hot|one-hot]] vektörün bir matrisle çarpımıdır, yani matristen bir satır seçer: Bölüm 2'deki doğrusal katmanın özel bir hâli. Vektörler sayımla ([[pmi|PMI]] ve [[svd|SVD]]) ya da tahminle ([[word2vec|word2vec]]) öğrenilir.",
      en: "Giving every [[token|token]] a dense vector (for word embeddings usually 50 to 300 numbers, 50 in this chapter; hundreds or thousands in Transformers); words that occur in similar contexts get vectors close to each other. An embedding layer is a [[one-hot|one-hot]] vector times a matrix, so it picks a row of the matrix: a special case of chapter 2's linear layer. The vectors are learned by counting ([[pmi|PMI]] and [[svd|SVD]]) or by prediction ([[word2vec|word2vec]]).",
    },
    model: {
      tr: "6.775 kelime, her biri 50 sayı; word2vec iki tohumla ve sayım Python'da eğitildi, bu sayfada çalışıyor.",
      en: "6,775 words, 50 numbers each; word2vec with two seeds and counting were trained in Python and run on this page.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["word2vec", "cosine-similarity", "one-hot"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-w2v" }, { chapter: "embeddings", tab: "space" }, { chapter: "embeddings", tab: "math", section: "em-notation" }],
  },
  word2vec: {
    group: "text",
    name: { tr: "word2vec (skip-gram / CBOW)", en: "word2vec (skip-gram / CBOW)" },
    aka: ["word2vec", "skip-gram", "skipgram", "cbow", "mikolov", "sgns"],
    def: {
      tr: "Kelime vektörlerini tahminle öğrenen yöntem (Mikolov ve ark. 2013). İki biçimi vardır: Skip-gram ortadaki kelimeden komşularını tahmin eder, CBOW ise çevredeki bağlam vektörlerinin ortalamasından ortadaki kelimeyi tahmin eder. Girdi tablosundaki ağırlıklar kelimenin gömme vektörü v'dir; çıktı tablosu bağlam vektörü u'yu tutar ve puan u·v olur. Büyük sözlükte tam softmax yerine [[negative-sampling|negatif örnekleme]] kullanılır; sık kelimeler seyreltilir.",
      en: "The method that learns word vectors by prediction (Mikolov et al. 2013). It has two variants: Skip-gram predicts surrounding neighbours from the centre word, whereas CBOW averages the surrounding context vectors to predict the centre word. Input-layer weights form the word vector v and output weights form the context vector u, with score u·v. On large vocabularies it replaces full softmax with [[negative-sampling|negative sampling]] and thins frequent words.",
    },
    model: {
      tr: "50 boyut, ±5 kelimelik pencere, çift başına 5 gürültü kelimesi, 30 tur; bir turda yaklaşık 1,17 milyon çift. PyTorch'la eğitildi; Eğitim sekmesi aynısını tarayıcıda yapar.",
      en: "50 dimensions, a window of ±5 words, 5 noise words per pair, 30 epochs; about 1.17 million pairs per epoch. Trained with PyTorch; the Training tab does the same in the browser.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["negative-sampling", "embedding", "fasttext"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-w2v" }, { chapter: "embeddings", tab: "train" }, { chapter: "embeddings", tab: "math", section: "em-sgns" }],
  },
  "negative-sampling": {
    group: "text",
    name: { tr: "Negatif örnekleme", en: "Negative sampling" },
    aka: ["negative sampling", "gürültü kelimesi", "noise words", "sgns", "örnekleme"],
    def: {
      tr: "Tam softmax'ın sözlüğün bütün kelimeleri üzerinden toplamı yerine her gerçek (kelime, bağlam) çifti için birkaç rastgele \"gürültü\" kelimesi çekmek ve modele \"bu çift gerçek mi, rastgele mi?\" diye sormak: kayıp −log σ(u_o·v) − Σ log σ(−u_k·v). Gürültü kelimeleri sayı^0,75 ile orantılı çekilir.",
      en: "Instead of the full softmax's sum over every word of the vocabulary, drawing a few random \"noise\" words for every real (word, context) pair and asking the model \"is this pair real or random?\": the loss is −log σ(u_o·v) − Σ log σ(−u_k·v). Noise words are drawn in proportion to count^0.75.",
    },
    see: ["word2vec", "sigmoid"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-w2v" }, { chapter: "embeddings", tab: "math", section: "em-sgns" }],
  },
  fasttext: {
    group: "text",
    name: { tr: "fastText", en: "fastText" },
    aka: ["fasttext", "n-gram", "harf parçası", "character n-gram", "bojanowski"],
    def: {
      tr: "[[word2vec|word2vec]]'in, bir kelimenin vektörünü harf parçalarının (3–6 harflik n-gram'lar) vektörlerinin toplamı olarak öğrenen biçimi (Bojanowski ve ark. 2017). Hiç görülmemiş bir Türkçe biçime de parçalarından bir vektör verir.",
      en: "A form of [[word2vec|word2vec]] that learns a word's vector as the sum of the vectors of its letter pieces (n-grams of 3–6 letters) (Bojanowski et al. 2017). It gives even an unseen Turkish form a vector from its pieces.",
    },
    see: ["word2vec", "oov"],
    link: { chapter: "embeddings", tab: "theory", section: "e-w2v" },
  },
  procrustes: {
    group: "text",
    name: { tr: "Procrustes hizalaması", en: "Procrustes alignment" },
    aka: ["procrustes", "döndürme", "rotation", "hizalama", "alignment", "ortogonal"],
    def: {
      tr: "İki nokta kümesini en iyi üst üste getiren ortogonal dönüşümü bulmak: bir dönme, gerekirse bir yansımayla. BᵀA = UΣVᵀ ise R = UVᵀ. Gömme uzayında eksenlerin kendi başına anlamı olmadığı için iki eğitim farklı yönlere düşer; Procrustes onları hizalar. Ortogonal bir dönüşüm açıları ve uzaklıkları korur, komşulukları değiştirmez.",
      en: "Finding the orthogonal transformation that best lays one set of points on another: a rotation, with a reflection if needed. If BᵀA = UΣVᵀ, then R = UVᵀ. In an embedding space the axes mean nothing by themselves, so two trainings fall in different directions; Procrustes aligns them. An orthogonal transformation keeps angles and distances and changes no neighbourhood.",
    },
    model: {
      tr: "İki word2vec tohumunda aynı kelimenin iki vektörünün kosinüsü ortalamada −0,07; Procrustes'le hizalandıktan sonra 0,91. Bulunan R'de bir yansıma da var (det R = −1).",
      en: "In two word2vec seeds, the cosine between a word's two vectors is −0.07 on average; after aligning with Procrustes, 0.91. The R found includes a reflection (det R = −1).",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["svd", "embedding"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-space" }, { chapter: "embeddings", tab: "train" }, { chapter: "embeddings", tab: "math", section: "em-space" }],
  },
  polysemy: {
    group: "text",
    name: { tr: "Çok anlamlılık", en: "Polysemy" },
    aka: ["polysemy", "çok anlamlı", "eş sesli", "homonym", "bağlam", "context"],
    def: {
      tr: "Bir kelimenin birden çok anlamı olması. Statik gömmeler her kelimeye tek vektör verdiği için anlamlar bir vektörde karışır. Cümleye göre değişen gömmeler (ELMo ve BERT, 2018) bu sınırı aşar; BERT, dikkat mekanizmasına dayanan çift yönlü Transformer kodlayıcısıyla çalışır (Bölüm 7, 8 ve 10).",
      en: "A word having more than one meaning. Static embeddings give every word one vector, so its meanings mix in one vector. Contextual embeddings, which change with the sentence (ELMo and BERT, 2018), get past this limit; BERT works with a bidirectional Transformer encoder built on attention (chapters 7, 8, and 10).",
    },
    model: {
      tr: "\"şerit\" hem taşıt şeridi hem şerit metre; \"kemer\" hem emniyet kemeri hem taşıyıcı kemer; \"şiddet\" hem riskin şiddeti hem deprem şiddeti.",
      en: "\"şerit\" is both a traffic lane and a measuring tape; \"kemer\" both a safety harness and an arch; \"şiddet\" both a risk's severity and an earthquake's intensity.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["embedding", "bert"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-space" }, { chapter: "embeddings", tab: "space" }, { chapter: "attention", tab: "senses" }, { chapter: "bert", tab: "theory", section: "bt-bidir" }],
  },
  "word-analogy": {
    group: "text",
    name: { tr: "Analoji (a : b = c : ?)", en: "Analogy (a : b = c : ?)" },
    aka: ["analogy", "analoji", "benzetme", "king queen", "kral kraliçe", "3cosadd", "vektör aritmetiği"],
    def: {
      tr: "\"Kral − erkek + kadın ≈ kraliçe\": a, b ve c dışlanarak b − a + c vektörüne en yakın kelime aranır. İyi bir [[embedding|gömme uzayında]] bazı ilişkiler aynı yöndedir. Analojiler küçük bir derlemde kırılgandır; girişler dışlanmazsa cevap çoğu zaman girişlerden biridir.",
      en: "\"King − man + woman ≈ queen\": the word nearest the vector b − a + c is sought, with a, b and c left out. In a good [[embedding|embedding space]] some relations point the same way. Analogies are fragile in a small corpus; with the inputs kept, the answer is often one of them.",
    },
    model: {
      tr: "62 analojinin 7'si sayımda ve iki word2vec tohumunda birinci: basınç − beton + donatı = çekme, korozyon − çelik + ahşap = çürüme…",
      en: "7 of 62 analogies come first with counting and both word2vec seeds: basınç − beton + donatı = çekme, korozyon − çelik + ahşap = çürüme…",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["cosine-similarity", "embedding"],
    link: [{ chapter: "embeddings", tab: "theory", section: "e-space" }, { chapter: "embeddings", tab: "space" }, { chapter: "embeddings", tab: "math", section: "em-space" }],
  },
  // ------------------------------------------------------------------ attention (chapter 7)
  attention: {
    group: "attention",
    name: { tr: "Dikkat mekanizması", en: "Attention mechanism" },
    aka: ["attention", "dikkat", "bahdanau", "ağırlıklı ortalama"],
    def: {
      tr: "Bir konumda hangi bilgilerin ne kadar kullanılacağını hesaplar. Transformer’da [[query-key-value|sorgu]] her görünür anahtarla karşılaştırılır. [[softmax|Softmax]] bu skorları toplamı 1 olan ağırlıklara çevirir. Her değer vektörünü kendi ağırlığıyla çarpıp toplarız. Aynı modelde bile girdi değişince ağırlıklar değişebilir.",
      en: "Attention computes how much information to take from each visible position. In a Transformer a [[query-key-value|query]] is compared with each visible key. [[softmax|Softmax]] converts the scores to weights that sum to 1. We multiply each value vector by its weight and add the results. The same model can assign different weights to different inputs.",
    },
    model: {
      tr: "Tek bir dikkat katmanı, derlemin cümlelerinde gizlenen kelimeyi tahmin ediyor: test boşluklarında ilk beş isabet %19,8 (yalnızca sıklıkla %9,4).",
      en: "A single attention layer guesses the hidden word in the corpus's sentences: 19.8% top-5 on the test blanks (9.4% with frequency alone).",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["self-attention", "scaled-dot-product"],
    link: [{ chapter: "attention", tab: "theory", section: "a-dict" }, { chapter: "attention", tab: "attend" }],
  },
  "query-key-value": {
    group: "attention",
    name: { tr: "Sorgu, anahtar, değer", en: "Query, key, value" },
    aka: ["query", "key", "value", "qkv", "sorgu", "anahtar", "değer", "q k v"],
    def: {
      tr: "Dikkatin üç rolü, bir sözlüğe benzetilerek: sorgu aranan şey, anahtarlar karşılaştırılan etiketler, değerler geri verilen içerik. Python sözlüğü yalnızca tam eşleşen anahtarın değerini verir; dikkat her anahtarla benzerliği ölçer ve değerlerin ağırlıklı ortalamasını verir (yumuşak sözlük). [[self-attention|Öz-dikkatte]] üçü de aynı kelime vektörlerinden, öğrenilen üç matrisle üretilir: \\(q = xW_Q\\), \\(k = xW_K\\), \\(v = xW_V\\).",
      en: "The three roles of attention, compared to a dictionary: the query is what is sought, the keys are the labels compared with it, the values the content given back. A Python dictionary gives only the value of the key that matches exactly; attention measures the similarity with every key and gives the weighted average of the values (a soft dictionary). In [[self-attention|self-attention]] all three are made from the same word vectors with three learned matrices: \\(q = xW_Q\\), \\(k = xW_K\\), \\(v = xW_V\\).",
    },
    see: ["attention", "scaled-dot-product"],
    link: [{ chapter: "attention", tab: "theory", section: "a-dict" }, { chapter: "attention", tab: "theory", section: "a-self" }],
  },
  "scaled-dot-product": {
    group: "attention",
    name: { tr: "Ölçekli iç çarpım dikkati", en: "Scaled dot-product attention" },
    aka: ["scaled dot product", "√d", "kök d", "sqrt d", "softmax sıcaklığı", "temperature"],
    def: {
      tr: "Bir dikkat kafasında sorgu ile anahtarın iç çarpımını, anahtarın boyutunun kareköküne böleriz. \\(d_k=4\\) ve iç çarpım 6 ise skor 3 olur. Bu ölçekleme büyük boyutlarda [[softmax|softmax]] ağırlıklarının tek bir konumda aşırı yoğunlaşma riskini azaltır. Görünür konumların ağırlıkları ile değerleri çarpıp toplarız.",
      en: "Each head divides a query–key dot product by the square root of the key dimension. With \\(d_k=4\\), a dot product of 6 gives a score of 3. Scaling reduces the risk that [[softmax|softmax]] concentrates almost all the weight on one position at large dimensions. The weights are used to sum the values at visible positions.",
    },
    see: ["attention", "softmax"],
    link: [{ chapter: "attention", tab: "theory", section: "a-scale" }, { chapter: "attention", tab: "math", section: "am-scale" }],
  },
  "self-attention": {
    group: "attention",
    name: { tr: "Öz-dikkat", en: "Self-attention" },
    aka: ["self attention", "öz dikkat", "iç dikkat", "dikkat matrisi", "attention matrix"],
    def: {
      tr: "[[query-key-value|Sorgular, anahtarlar ve değerler]] aynı diziden gelir. Dikkat matrisinin i. satırı, i konumunun her konuma verdiği ağırlığı gösterir. Örneğin 0,2 ve 0,8 ağırlıklarıyla çıktı 0,2 × v₁ + 0,8 × v₂ olur. [[causal-mask|Nedensel maske]] varsa gelecekteki konumların ağırlığı sıfırdır.",
      en: "[[query-key-value|Queries, keys and values]] come from the same sequence. Row i of the attention matrix shows the weights assigned by position i. For example, weights of 0.2 and 0.8 give the output 0.2 × v₁ + 0.8 × v₂. A [[causal-mask|causal mask]] gives future positions zero weight.",
    },
    see: ["query-key-value", "multi-head-attention"],
    link: [{ chapter: "attention", tab: "theory", section: "a-self" }, { chapter: "attention", tab: "attend" }, { chapter: "attention", tab: "inside", section: "ai-motion" }],
  },
  "multi-head-attention": {
    group: "attention",
    name: { tr: "Çok kafalı dikkat", en: "Multi-head attention" },
    aka: ["multi head", "kafa", "dikkat kafası", "başlık", "head", "heads", "çok kafalı", "çok başlı"],
    def: {
      tr: "Her dikkat kafası girdiden kendi öğrendiği dönüşümlerle [[query-key-value|sorgu, anahtar ve değer]] vektörleri üretir. Kafalar paralel çalışır ve farklı ilişkilere ağırlık verebilir. Örneğin iki kafanın 25’er bileşenli çıktıları yan yana gelince 50 bileşen oluşur. Çıkış matrisi \\(W_O\\) bu bileşenleri birleştirir.",
      en: "Each head learns its own projections from the input to [[query-key-value|queries, keys and values]]. Heads work in parallel and can emphasize different relationships. For example, joining two 25-component outputs produces 50 components. The output matrix \\(W_O\\) mixes them.",
    },
    model: {
      tr: "İki dikkat kafası, her biri 25 sayıyla: 0. kafa kendisine (%25) ve komşularına, 1. kafa daha geniş bakıyor.",
      en: "Two heads of 25 numbers each: head 0 looks at itself (25%) and its neighbours, head 1 wider.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["self-attention"],
    link: [{ chapter: "attention", tab: "theory", section: "a-heads" }, { chapter: "attention", tab: "attend" }],
  },
  "positional-encoding": {
    group: "attention",
    name: { tr: "Konum kodlaması", en: "Positional encoding" },
    aka: ["positional encoding", "position", "konum", "sinüs", "sinusoid", "sıra"],
    def: {
      tr: "[[self-attention|Öz-dikkat]] kelimelerin sırasını görmediği için her kelimenin vektörüne konumunu anlatan bir vektör eklenir. Transformer sinüs dalgaları kullanır: \\(P_{p,2i} = \\sin(p/10000^{2i/d})\\), \\(P_{p,2i+1} = \\cos(p/10000^{2i/d})\\); hızlı dalgalar komşuları, yavaş dalgalar uzak konumları ayırır. Öğrenilen konum vektörleri de kullanılır.",
      en: "Since [[self-attention|self-attention]] does not see the order of the words, a vector telling its position is added to every word's vector. The Transformer uses sine waves: \\(P_{p,2i} = \\sin(p/10000^{2i/d})\\), \\(P_{p,2i+1} = \\cos(p/10000^{2i/d})\\); fast waves tell neighbours apart, slow waves far positions. Learned position vectors are used too.",
    },
    model: {
      tr: "Konumsuz modelde test boşluklarında ilk beş isabet %15,9, konum kodlarıyla %19,8.",
      en: "Without positions the model's top-5 on the test blanks is 15.9%, with position codes 19.8%.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["self-attention"],
    link: [{ chapter: "attention", tab: "theory", section: "a-order" }, { chapter: "attention", tab: "math", section: "am-perm" }],
  },
  "masked-language-model": {
    group: "attention",
    name: { tr: "Maskeli dil modeli (boşluk doldurma)", en: "Masked language model (filling blanks)" },
    aka: ["mlm", "masked language model", "mask", "[mask]", "boşluk doldurma", "cloze"],
    def: {
      tr: "[[bert|BERT]] girdi token'larının %15'ini tahmin hedefi olarak seçer. Seçilenlerin %80'ini [MASK] ile, %10'unu rastgele bir token'la değiştirir ve %10'unu olduğu gibi bırakır. Modelin hedefi her seçili konumdaki özgün token'dır. Dikkat bölümündeki küçük model seçilen kelimelerin hepsini [MASK] yapar.",
      en: "[[bert|BERT]] selects 15% of input tokens as prediction targets. It replaces 80% of those with [MASK], replaces 10% with a random token and leaves 10% unchanged. The model predicts the original token at each selected position. The Attention chapter's small model uses [MASK] for every selected word.",
    },
    see: ["attention", "cross-entropy"],
    link: [{ chapter: "attention", tab: "theory", section: "a-train" }, { chapter: "attention", tab: "train" }],
  },
  "contextual-embedding": {
    group: "attention",
    name: { tr: "Bağlama göre gömme", en: "Contextual embedding" },
    aka: ["contextual", "bağlamsal", "elmo", "bert vektörü", "bağlam"],
    def: {
      tr: "Bir kelimenin, geçtiği cümleye göre değişen vektörü. [[embedding|Statik gömme]] (word2vec) her kelimeye tek vektör verir; dikkat katmanının çıktısı ise cümlenin diğer kelimelerinden toplananı da taşır, bu yüzden [[polysemy|çok anlamlı]] bir kelime farklı cümlelerde farklı vektör alır.",
      en: "A word's vector that changes with the sentence it is in. A [[embedding|static embedding]] (word2vec) gives every word one vector; the output of an attention layer also carries what was gathered from the sentence's other words, so a [[polysemy|polysemous]] word gets different vectors in different sentences.",
    },
    see: ["polysemy", "self-attention"],
    link: [{ chapter: "attention", tab: "theory", section: "a-heads" }, { chapter: "attention", tab: "senses" }],
  },
  "residual-connection": {
    group: "attention",
    name: { tr: "Artık bağlantı (artık akış)", en: "Residual connection (residual stream)" },
    aka: ["residual", "skip connection", "atlama bağlantısı", "kalıntı", "resnet", "artık akış", "residual stream"],
    def: {
      tr: "Bir katmanın çıktısına girdisinin doğrudan eklenmesi: \\(h = x + f(x)\\). Katman her şeyi baştan üretmek yerine mevcut vektöre (artık akışa) yalnızca bir düzeltme ekler; bilgi kaybolmaz ve gradyan doğrudan geriye akar. ResNet'te (He ve ark. 2015) derin ağları eğitilebilir kıldı; Transformer'da her alt katmanın etrafındadır.",
      en: "Adding a layer's input straight to its output: \\(h = x + f(x)\\). Instead of rebuilding the vector from scratch, each layer writes an update onto the shared residual stream; information is preserved and gradients flow straight back. In ResNet (He et al. 2015) it made deep networks trainable; in the Transformer it wraps every sub-layer.",
    },
    see: ["self-attention", "logit-lens"],
    link: [{ chapter: "attention", tab: "theory", section: "a-self" }, { chapter: "transformer", tab: "theory", section: "gt-block" }],
  },
  transformer: {
    group: "transformer",
    name: { tr: "Transformer", en: "Transformer" },
    aka: ["transformer", "attention is all you need", "transformer bloğu", "transformer block", "blok"],
    def: {
      tr: "Vaswani ve ark.'nın 2017 makalesindeki mimari: [[self-attention|öz-dikkat]] ve bir [[feed-forward|ileri beslemeli ağdan]] oluşan bloklar, her alt katmanın çevresinde bir [[residual-connection|artık bağlantı]] ve bir [[layer-norm|katman normalizasyonu]], üst üste. Dizileri RNN gibi adım adım değil, bütün konumlarıyla birden işler. BERT, GPT, ViT ve bugünkü büyük dil modelleri bu bloklardan yapılır.",
      en: "The architecture of Vaswani et al.'s 2017 paper: blocks of [[self-attention|self-attention]] and a [[feed-forward|feed-forward network]], with a [[residual-connection|residual connection]] and a [[layer-norm|layer normalisation]] around every sub-layer, stacked. It processes a sequence with all its places at once, not step by step like an RNN. BERT, GPT, ViT and today's large language models are built of these blocks.",
    },
    model: {
      tr: "Dört blok, 128 boyut, 4 dikkat kafası, 128 token bağlam: 1,07 milyon parametre.",
      en: "Four blocks, 128 dimensions, 4 heads, a context of 128 tokens: 1.07 million parameters.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["gpt", "attention"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-intro" }, { chapter: "transformer", tab: "theory", section: "gt-block" }],
  },
  gpt: {
    group: "transformer",
    name: { tr: "GPT", en: "GPT" },
    aka: ["gpt", "generative pre-trained transformer", "gpt-2", "gpt-3", "decoder-only", "yalnızca kod çözücü"],
    def: {
      tr: "Generative Pre-trained Transformer: yalnızca kod çözücüden oluşan, [[causal-mask|nedensel maskeli]] bir Transformer; bir metnin her konumunda bir sonraki token'ı tahmin ederek eğitilir ve bu tahmini art arda yaparak yazar. GPT (2018), GPT-2 (2019, 1,5 milyar parametreye kadar), GPT-3 (2020, 175 milyar).",
      en: "Generative Pre-trained Transformer: a decoder-only Transformer with a [[causal-mask|causal mask]]; it is trained to predict the next token at every place of a text and writes by making that prediction again and again. GPT (2018), GPT-2 (2019, up to 1.5 billion parameters), GPT-3 (2020, 175 billion).",
    },
    see: ["language-model", "encoder-decoder"],
    link: [
      { chapter: "gpt", tab: "theory", section: "gp-surgery" },
      { chapter: "gpt", tab: "train" },
      { chapter: "transformer", tab: "generate" },
    ],
  },
  "feed-forward": {
    group: "transformer",
    name: { tr: "İleri beslemeli ağ", en: "Feed-forward network" },
    aka: ["ffn", "feed-forward", "feed forward", "mlp", "ileri beslemeli", "position-wise"],
    def: {
      tr: "Transformer bloğunun ikinci alt katmanı: her token'ın vektöründe ayrı ayrı çalışan küçük bir MLP, \\(W_2\\,\\mathrm{GELU}(W_1x + b_1) + b_2\\). Genişliği çoğunlukla vektörün dört katıdır. [[self-attention|Dikkat]] token'lar arasında bilgi taşır, bu ağ her token'ın topladığını işler; büyük modellerin parametrelerinin çoğu buradadır.",
      en: "The second sub-layer of a Transformer block: a small MLP working on every token's vector alone, \\(W_2\\,\\mathrm{GELU}(W_1x + b_1) + b_2\\). Its width is mostly four times the vector's. [[self-attention|Attention]] carries information between tokens; this network works on what each token gathered. Most of a large model's parameters are here.",
    },
    see: ["transformer"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-block" }],
  },
  "layer-norm": {
    group: "transformer",
    name: { tr: "Katman normalizasyonu", en: "Layer normalisation" },
    aka: ["layernorm", "layer norm", "layer normalization", "ln", "normalizasyon", "pre-ln", "post-ln"],
    def: {
      tr: "Her vektörün kendi sayılarıyla ölçeklenmesi: ortalaması çıkarılır, standart sapmasına bölünür, sonra öğrenilen bir kazançla çarpılır ve bir kayma eklenir. [[batchnorm|Toplu normalizasyondan]] farkı, istatistiğin yığından değil her token'ın kendisinden hesaplanması. 2017'nin düzeninde alt katmandan sonra, GPT-2'den beri önce yapılır; önce yapılınca derin modeller daha kolay eğitilir.",
      en: "Scaling every vector by its own numbers: its mean is subtracted, it is divided by its standard deviation, then multiplied by a learned gain and shifted. Unlike [[batchnorm|batch normalisation]], the statistics come from each token itself, not from the batch. In the 2017 order it comes after the sub-layer, since GPT-2 before it; before it, deep models train more easily.",
    },
    see: ["transformer", "residual-connection"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-block" }],
  },
  "causal-mask": {
    group: "transformer",
    name: { tr: "Nedensel maske", en: "Causal mask" },
    aka: ["mask", "maske", "causal", "look-ahead mask", "üçgen maske", "triangular mask"],
    def: {
      tr: "Bir konum kendisini ve önceki konumları görebilir. Örneğin A B C dizisinde B konumu A ile B’yi kullanarak C’yi tahmin eder. C’nin dikkat skoru [[softmax|softmax]] öncesinde \\(-\\infty\\) yapılır, böylece ağırlığı sıfır olur. Eğitimde tüm satırlar birlikte hesaplanırken hedef gizli kalır.",
      en: "Each position can see itself and earlier positions. In A B C, position B uses A and B to predict C. The score for C is set to \\(-\\infty\\) before [[softmax|softmax]], giving it zero weight. This keeps the target hidden even when all training rows are computed together.",
    },
    see: ["gpt", "self-attention"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-next-motion" }, { chapter: "transformer", tab: "layers" }],
  },
  "language-model": {
    group: "transformer",
    name: { tr: "Dil modeli", en: "Language model" },
    aka: ["lm", "language model", "dil modeli", "next token", "sonraki token", "bir sonraki token"],
    def: {
      tr: "Bir metne olasılık veren model: her token'a, öncekilerden sonra gelme olasılığını. Sayarak ([[n-gram|n-gram]]) ya da bir sinir ağıyla ([[gpt|GPT]]) kurulur. İyi bir dil modeli az şaşırır: [[perplexity|şaşkınlığı]] düşüktür. Olasılıklarından örnek alınarak metin yazılır.",
      en: "A model that gives a text a probability: to every token, the probability that it comes after the ones before. It is built by counting ([[n-gram|n-gram]]) or with a neural network ([[gpt|GPT]]). A good language model is surprised little: its [[perplexity|perplexity]] is low. Text is written by sampling from its probabilities.",
    },
    see: ["perplexity", "gpt"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-measure" }],
  },
  perplexity: {
    group: "transformer",
    name: { tr: "Şaşkınlık (perplexity)", en: "Perplexity" },
    aka: ["perplexity", "ppl", "şaşkınlık", "bits per character", "bpc", "karakter başına bit", "bit/karakter"],
    def: {
      tr: "Ortalama kaybın üsteli, \\(e^{L}\\): model her adımda sanki bu kadar eşit olasılıklı token arasında kararsızmış gibi. Token'lara bağlıdır; farklı token'lı modeller karakter başına bitle karşılaştırılır: toplam \\(-\\log_2 p\\) bölü karakter sayısı.",
      en: "The exponential of the mean loss, \\(e^{L}\\): as if at every step the model were torn between that many equally likely tokens. It depends on the tokens; models with different tokens are compared by bits per character: the sum of \\(-\\log_2 p\\) divided by the number of characters.",
    },
    see: ["language-model", "cross-entropy"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-measure" }],
  },
  "n-gram": {
    group: "transformer",
    name: { tr: "n-gram modeli", en: "n-gram model" },
    aka: ["n-gram", "ngram", "bigram", "trigram", "ikili model", "üçlü model", "kneser-ney", "sayım modeli"],
    def: {
      tr: "Sonraki token’ın olasılığını en fazla önceki n − 1 token’a göre tahmin eden [[language-model|dil modeli]]. Örneğin üçlü modelde “bugün hava” eğitimde 10 kez görülüp 6 kez “güzel” ile devam etmişse yumuşatma öncesinde bu devamın olasılığı 6 / 10’dur. Yumuşatma, görülmemiş devamların da pay almasını sağlar.",
      en: "A [[language-model|language model]] that predicts the next token from at most n − 1 previous tokens. Suppose “it is” occurred 10 times in training, followed by “sunny” 6 times. A trigram model estimates 6 / 10 for this continuation before smoothing. Smoothing allocates some probability to unseen continuations.",
    },
    see: ["language-model"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-measure" }, { chapter: "transformer", tab: "generate" }],
  },
  "greedy-decoding": {
    group: "transformer",
    name: { tr: "Açgözlü seçim", en: "Greedy decoding" },
    aka: ["greedy", "argmax", "açgözlü", "sıcaklık 0", "temperature 0"],
    def: {
      tr: "Yazarken her adımda en olası token'ı seçmek. Belirlidir ama çoğu zaman bir döngüye girer: metin bir kez kendini tekrarlayınca bağlam da tekrar eder ve aynı token'lar yine en olası olur.",
      en: "Choosing the most likely token at every step of writing. It is deterministic but often falls into a loop: once the text repeats itself the context repeats too, and the same tokens are again the most likely.",
    },
    see: ["temperature", "top-k-top-p"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-write" }],
  },
  temperature: {
    group: "transformer",
    name: { tr: "Sıcaklık", en: "Temperature" },
    aka: ["temperature", "sıcaklık", "softmax sıcaklığı"],
    def: {
      tr: "Örnekleme öncesi skorların bölündüğü sayı: \\(p_i \\propto e^{z_i/T}\\). \\(T < 1\\) dağılımı sivriltir (güvenli, tekrarlı metin), \\(T > 1\\) düzleştirir (çeşitli ama bozuk metin); \\(T \\to 0\\) [[greedy-decoding|açgözlü seçimdir]]. Modeli değiştirmez, yalnızca ondan nasıl örnek alındığını.",
      en: "The number the scores are divided by before sampling: \\(p_i \\propto e^{z_i/T}\\). \\(T < 1\\) sharpens the distribution (safe, repetitive text), \\(T > 1\\) flattens it (varied but broken text); \\(T \\to 0\\) is [[greedy-decoding|greedy decoding]]. It does not change the model, only how it is sampled.",
    },
    see: ["top-k-top-p", "softmax"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-write" }, { chapter: "transformer", tab: "generate" }],
  },
  "top-k-top-p": {
    group: "transformer",
    name: { tr: "Top-k ve top-p", en: "Top-k and top-p" },
    aka: ["top-k", "top-p", "nucleus sampling", "çekirdek örnekleme", "örnekleme", "sampling"],
    def: {
      tr: "Metin üretiminde top-k en olası k token’ı tutar. Top-p, olasılıkları büyükten küçüğe toplarken p’ye ulaştığı ilk yerde durur. Örneğin 0,60, 0,25 ve 0,15 için p = 0,8 ilk ikisini tutar. Kalan olasılıklar toplamları 1 olacak şekilde ayarlanır. [[retrieval-k|Pasaj aramasındaki k]] ayrı bir seçimdir.",
      en: "In generation, top-k keeps the k most likely tokens. Top-p adds probabilities in descending order until the sum first reaches or exceeds p. For 0.60, 0.25 and 0.15, setting p to 0.8 keeps the first two. Their probabilities are renormalized to sum to 1. [[retrieval-k|Retrieval k]] controls a separate choice.",
    },
    see: ["temperature"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-write" }],
  },
  hallucination: {
    group: "transformer",
    name: { tr: "Uydurma (halüsinasyon)", en: "Hallucination" },
    aka: ["hallucination", "halüsinasyon", "uydurma", "confabulation", "yanlış bilgi"],
    def: {
      tr: "Bir dil modelinin yanlış veya dayanağı olmayan bir iddiayı gerçekmiş gibi sunması. Örneğin bir belgede yalnızca ölçümün planlandığı yazarken model bir ölçüm değeri verebilir. [[rag|Kaynak verildiğinde]] de cevabı belgedeki ilgili cümleyle karşılaştırmak gerekir.",
      en: "A language model presents a false or unsupported claim as fact. For example, it may give a measurement when the passage only says that a reading was scheduled. Even with [[rag|retrieved sources]], compare the answer with the relevant sentence.",
    },
    model: {
      tr: "\"C30 betonda fck =\" başlangıcından 20 örnekte neredeyse her seferinde başka bir sayı; derlemde doğrusu (30) bir kez geçiyor.",
      en: "From \"C30 betonda fck =\", almost a different number in each of 20 samples; the corpus gives the right one (30) once.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["language-model"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-facts" }],
  },
  "logit-lens": {
    group: "transformer",
    name: { tr: "Logit lens", en: "Logit lens" },
    aka: ["logit lens", "ara katman", "ara tahmin"],
    def: {
      tr: "Bir Transformer'ın bloklar arasındaki artık akışını, son normalizasyon ve çıktı katmanıyla okumak: model o blokta dursaydı ne yazardı? Tahminin katman katman nasıl oluştuğunu gösterir.",
      en: "Reading a Transformer's residual stream between the blocks with the last normalisation and the output layer: what would the model write if it stopped at that block? It shows how the prediction forms block by block.",
    },
    see: ["residual-connection"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-layers" }, { chapter: "transformer", tab: "layers" }],
  },
  "induction-head": {
    group: "transformer",
    name: { tr: "Tümevarım kafası", en: "Induction head" },
    aka: ["induction head", "tümevarım başlığı", "kopyalayan kafa", "kopyalayan başlık", "copying head", "in-context learning", "bağlam içi öğrenme"],
    def: {
      tr: "Metinde daha önce geçmiş bir dizinin devamını kopyalayan dikkat kafası: şimdiki token'ın önceki geçişini bulur ve ondan sonra geleni yazar. İki katman gerektirir: birincinin bir kafası her konuma önceki token'ı taşır, ikincinin bir kafası bununla eşleşir. Büyük modellerin bağlam içi öğrenmesinin ilk adımı sayılır (Olsson ve ark. 2022).",
      en: "An attention head that copies the continuation of a sequence seen earlier in the text: it finds the current token's earlier occurrence and writes what came after it. It needs two layers: a head of the first carries the token before into every place, a head of the second matches with it. It is counted as the first step of in-context learning in large models (Olsson et al. 2022).",
    },
    see: ["multi-head-attention"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-layers" }, { chapter: "transformer", tab: "train" }],
  },
  gelu: {
    group: "transformer",
    name: { tr: "GELU", en: "GELU" },
    aka: ["gelu", "gaussian error linear unit", "yumuşak relu"],
    def: {
      tr: "[[relu|ReLU]]'nun yumuşatılmış türevi: \\(\\mathrm{GELU}(x) = x\\,\\Phi(x)\\). Büyük pozitif değerleri neredeyse aynen geçirir, büyük negatifleri sıfırlar; sıfır civarında ise keskin bir köşe yerine pürüzsüz bir eğri çizerek küçük negatif girdilere hafif bir geçit bırakır. GPT ve BERT'in [[feed-forward|ileri beslemeli katmanlarında]] standart aktivasyondur.",
      en: "A smooth relative of [[relu|ReLU]]: \\(\\mathrm{GELU}(x) = x\\,\\Phi(x)\\). Large positive values pass almost unchanged and large negatives drop to zero, while near zero a smooth curve replaces ReLU's sharp corner and lets small negative inputs pass lightly. Standard in GPT and BERT [[feed-forward|feed-forward]] layers.",
    },
    see: ["relu", "feed-forward"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-block" }, { chapter: "transformer", tab: "math", section: "gm-gelu" }],
  },
  "encoder-decoder": {
    group: "transformer",
    name: { tr: "Kodlayıcı ve kod çözücü", en: "Encoder and decoder" },
    aka: ["encoder", "decoder", "kodlayıcı", "kod çözücü", "t5", "seq2seq", "encoder-decoder"],
    def: {
      tr: "Transformer bloklarını birleştirmenin üç yolu: [[bert|BERT]] kodlayıcısı her token'ın iki yanını okuyarak anlama/sınıflandırma yapar; [[gpt|GPT]] kod çözücüsü [[causal-mask|nedensel maskeyle]] yalnızca solunu okuyup sıradaki token'ı üretir; 2017'nin çeviri Transformer'ı ise ikisini birleştirir — kodlayıcı kaynak cümleyi okur, kod çözücü hedefi üretirken [[cross-attention|çapraz dikkatle]] kaynağa bakar.",
      en: "Three ways to wire Transformer blocks: a [[bert|BERT]] encoder reads both sides of every token for understanding/classification; a [[gpt|GPT]] decoder uses a [[causal-mask|causal mask]] to read only the left and generate next tokens; the 2017 translation Transformer combines both — the encoder reads the source and the decoder consults it via [[cross-attention|cross-attention]] while writing the target.",
    },
    see: ["causal-mask", "masked-language-model"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-family" }],
  },
  "cross-attention": {
    group: "transformer",
    name: { tr: "Çapraz dikkat", en: "Cross-attention" },
    aka: ["cross attention", "çapraz dikkat", "encoder-decoder attention", "kodlayıcı-kod çözücü dikkati"],
    def: {
      tr: "Sorguların (Q) bir diziden, anahtar ve değerlerin (K, V) başka bir diziden geldiği dikkat. Örneğin “Kolon yükü taşır.” cümlesini İngilizceye çevirirken kod çözücüdeki “The” konumu sorgu sorar ve kodlayıcıdaki “Kolon” konumundan yüksek ağırlıkla bilgi çekerek “column” kelimesini üretir.",
      en: "Attention whose queries (Q) come from one sequence while keys and values (K, V) come from another. When translating “Kolon yükü taşır.” into English, the decoder position after “The” queries the encoder and pulls information strongly from “Kolon” to produce “column”.",
    },
    see: ["encoder-decoder", "query-key-value"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-family" }],
  },
  bert: {
    group: "transformer",
    name: { tr: "BERT", en: "BERT" },
    aka: ["bert", "bidirectional encoder representations from transformers", "çift yönlü transformer kodlayıcı"],
    def: {
      tr: "Çift yönlü Transformer kodlayıcısı: bir cümlede gizlenen kelimenin hem soluna hem sağına aynı anda bakarak [[masked-language-model|boşluk doldurmayı]] öğrenir. Çift yönlü bağlam sayesinde “basınç” gibi çok anlamlı kelimeleri ayırt eder; ön eğitim sonrası sınıflandırma ve pasaj içi cevap bulma işlerine uyarlanır.",
      en: "A bidirectional Transformer encoder that looks to both the left and right of a hidden word at once to [[masked-language-model|fill blanks]]. Bidirectional context distinguishes multi-sense words like “basınç” (pressure vs compression); after pretraining it adapts well to classification and span extraction.",
    },
    see: ["masked-language-model", "encoder-decoder", "gpt"],
    link: [
      { chapter: "bert", tab: "theory", section: "bt-surgery" },
      { chapter: "bert", tab: "train" },
      { chapter: "transformer", tab: "theory", section: "gt-family" },
    ],
  },
  sft: {
    group: "transformer",
    name: { tr: "Gözetimli ince ayar (SFT)", en: "Supervised fine-tuning (SFT)" },
    aka: ["sft", "supervised fine-tuning", "sohbet eğitimi", "assistant-only loss", "chat training"],
    def: {
      tr: "Ön eğitimli bir dil modelini soru-cevap veya talimat örnekleriyle sohbet davranışına alıştırma. Temel GPT bir soruyu yeni bir soru ya da düz metinle devam ettirebilir; SFT'de soru bağlamda tutulur ama kayıp yalnızca örnek cevabın ve bitiş işaretinin ([SON]) üzerinde hesaplanır — böylece model soruyu taklit etmek yerine yanıt vermeyi ve zamanında durmayı öğrenir.",
      en: "Teaching a pretrained language model to answer instructions using question–reply demonstrations. A base GPT often continues a question with prose or another question; in SFT the question stays in context while the loss is masked to score only the reply tokens and end marker ([SON]), teaching the model to answer and stop cleanly.",
    },
    see: ["gpt", "fine-tuning", "rag", "prompt"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-sft" }, { chapter: "transformer", tab: "train", section: "tw-chat-training" }, { chapter: "transformer", tab: "chat" }],
  },
  prompt: {
    group: "transformer",
    name: { tr: "İstem (prompt)", en: "Prompt" },
    aka: ["prompt", "istem", "şablon", "rol işareti", "role marker", "bağlam şablonu"],
    def: {
      tr: "Dil modeline girdi olarak verilen başlangıç metni, rol işaretleri (örneğin <code>Soru:</code> / <code>Cevap:</code>) ve varsa getirilen kaynak pasajların tamamı. Ağırlıklar sabitken bile istemin biçimi, rol sırası ve verilen pasajlar modelin çıktısını güçlü biçimde değiştirir.",
      en: "The input text sent to a language model, including any role markers (such as <code>Soru:</code> / <code>Cevap:</code>), instructions, and retrieved passages. Even with fixed weights, prompt wording, formatting, and passage order strongly shape what the model generates.",
    },
    see: ["context-window", "sft", "rag"],
    link: [{ chapter: "transformer", tab: "chat" }, { chapter: "retrieval", tab: "play", section: "rr-generation" }],
  },
  "context-window": {
    group: "retrieval",
    name: { tr: "Bağlam penceresi", en: "Context window" },
    aka: ["context length", "context window", "bağlam uzunluğu", "token bütçesi", "token budget"],
    def: {
      tr: "Modelin tek geçişte görebildiği en fazla [[token|token]] sayısı. Bu dersteki [[rag|RAG]] deneyinde başlangıç işareti, soru, pasajlar ve cevaba ayrılan yer aynı pencereye sığmalıdır. Örneğin 100 token’lık pencerede giriş 80 token tutuyorsa cevaba en fazla 20 token kalır; sığmayan pasajlar modele ulaşmaz.",
      en: "The maximum number of [[token|tokens]] a model can read in one pass. In this [[rag|RAG]] experiment the start marker, question, passages and reply allowance must fit in one window. An input of 80 tokens in a 100-token window leaves at most 20 for the reply; passages past the limit are dropped.",
    },
    model: {
      tr: "Bu dersin küçük GPT'sinde pencere 128 token'dır; 32 token cevaba ayrılır, giriş ve pasajlar kalan 96 token'a sığdırılır.",
      en: "In this course's small GPT the window is 128 tokens: 32 are reserved for the reply and the prompt plus passages share the remaining 96.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["retrieval-k", "causal-mask", "chunking"],
    link: [{ chapter: "retrieval", tab: "play", section: "rr-generation" }, { chapter: "retrieval", tab: "theory", section: "rr-budget" }],
  },
  "retrieval-k": {
    group: "retrieval",
    name: { tr: "Getirilecek pasaj sayısı (k)", en: "Retrieval depth (k)" },
    aka: ["top-k", "top k", "retrieval k", "getirim", "pasaj sınırı", "retrieved passages"],
    def: {
      tr: "Aramada sıralamadan alınacak en fazla pasaj sayısı. Bu derste k = 3 olsa bile yalnızca iki pasajın puanı pozitifse iki pasaj getirilir. [[context-window|Bağlam penceresine]] sığanlar modele girer. Küçük k doğru pasajı kaçırabilir, büyük k ise gürültü ekleyip bağlamı taşırabilir; yüksek puan tek başına kanıt demek değildir.",
      en: "The maximum number of ranked passages to retrieve. In this course, even if k = 3, only two passages are returned if just two score above zero. The model receives passages that fit the [[context-window|context window]]. Too small a k can miss the answer, while too large a k adds noise or overflows the budget; a high score alone cannot establish support.",
    },
    see: ["tf-idf", "rag", "top-k-top-p"],
    link: [{ chapter: "retrieval", tab: "play", section: "rr-score-trace" }, { chapter: "retrieval", tab: "theory", section: "rr-budget" }],
  },
  rag: {
    group: "retrieval",
    name: { tr: "Getirim destekli üretim (RAG)", en: "Retrieval-augmented generation (RAG)" },
    aka: ["rag", "retrieval augmented generation", "getirim destekli üretim", "kaynağa dayalı cevap", "açık kitap"],
    def: {
      tr: "Dil modelini ezberden (“kapalı kitap”) yanıt vermek yerine önce belge koleksiyonunda arama yapıp bulduğu pasajları bağlama koyarak (“açık kitap”) yanıt üretmeye yönlendiren mimari (Lewis ve ark. 2020). Ağırlıklar sabit kalır; yeni veya projeye özgü kayıtlar (örneğin K-17 ölçüm fişi) yeniden eğitim gerekmeden eklenebilir. Arama başarısı ve cevabın kaynakla desteklenmesi ayrı ayrı sınanır.",
      en: "An architecture that shifts a language model from closed-book recall to open-book answering: relevant passages are retrieved from a document collection and placed in the model's context before generation (Lewis et al. 2020). Weights stay fixed, so new or project-specific records (such as the K-17 slip) work without retraining. Retrieval quality and answer support are checked separately.",
    },
    model: {
      tr: "RAG bölümünde aynı 1,07 M parametreli GPT'yi kaynaksız, aramayla bulunan pasajla ve doğrudan doğru pasajla karşılaştırırız.",
      en: "The RAG chapter compares the same 1.07M-parameter GPT with no source, with retrieved passages, and with the known relevant passage.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["retrieval-k", "context-window", "hallucination", "chunking", "grounding"],
    link: [{ chapter: "retrieval", tab: "theory", section: "rr-why-rag" }, { chapter: "retrieval", tab: "play" }],
  },
  chunking: {
    group: "retrieval",
    name: { tr: "Parçalama (chunking)", en: "Chunking" },
    aka: ["chunk", "chunking", "parçalama", "metin bölme", "pasaj", "passage"],
    def: {
      tr: "Uzun belgeleri aramaya ve [[context-window|bağlam penceresine]] uygun boyutlarda pasajlara bölme adımı. Parçalar çok büyükse pencereye sığmaz ve ilgisiz cümleler puanı sulandırır; çok küçükse ölçüm numune adından, biriminden veya onay durumundan kopabilir.",
      en: "Splitting long documents into searchable passages sized for the [[context-window|context window]]. Chunks that are too large overflow the budget and dilute search scores with unrelated sentences; chunks that are too small can sever a measurement from its sample ID, unit, or approval status.",
    },
    see: ["context-window", "rag"],
    link: [{ chapter: "retrieval", tab: "theory", section: "rr-search" }, { chapter: "retrieval", tab: "play" }],
  },
  "semantic-search": {
    group: "retrieval",
    name: { tr: "Anlamsal arama (vektör araması)", en: "Semantic search (dense retrieval)" },
    aka: ["semantic search", "anlamsal arama", "dense retrieval", "yoğun getirim", "vektör araması"],
    def: {
      tr: "Sorguyu ve pasajları [[embedding|gömme vektörlerine]] çevirip [[cosine-similarity|kosinüs benzerliği]] ile eşleştirme. [[tf-idf|TF-IDF]] birebir kelime eşleşmesine bakarken anlamsal arama eşanlamlı ve yakın konulu ifadeleri yakalayabilir; buna karşılık sözlük dışı kodlarda (örneğin K-17) ve kesin sayılarda sözcüksel arama daha güvenilirdir.",
      en: "Matching queries and passages by comparing their [[embedding|embedding vectors]] with [[cosine-similarity|cosine similarity]]. While [[tf-idf|TF-IDF]] requires exact word overlap, semantic search can bridge related wording; conversely, lexical search is often stronger on exact codes (like K-17) and numbers.",
    },
    see: ["tf-idf", "embedding", "rag"],
    link: [{ chapter: "retrieval", tab: "theory", section: "rr-search" }, { chapter: "retrieval", tab: "practice", section: "rr-course-finish" }],
  },
  grounding: {
    group: "retrieval",
    name: { tr: "Kanıta dayandırma (grounding)", en: "Grounding and citation" },
    aka: ["grounding", "dayanak", "kaynak gösterme", "citation", "alıntı", "cümle kimliği", "sentence id"],
    def: {
      tr: "Modelin ürettiği iddiayı belgedeki belirli bir cümleye bağlayıp doğrulanabilir kılma. Serbest alıntıda model kelimeleri uydurabilir; cümle kimliği (<code>P1.2</code> gibi) gösterildiğinde özgün cümle doğrudan belgeden okunur — yine de kimliğin gerçekten ilgili cümleyi ve doğru nesne/birimi destekleyip desteklemediği kontrol edilmelidir.",
      en: "Tying a model's claim to a specific verifiable sentence in a source document. Free-text quotes can be altered or fabricated; pointing to a sentence ID (such as <code>P1.2</code>) lets software display the verbatim source sentence — though a reader must still verify that the cited sentence actually supports the claim's subject, unit, and status.",
    },
    see: ["rag", "hallucination", "abstention"],
    link: [{ chapter: "retrieval", tab: "theory", section: "rr-grounding" }, { chapter: "retrieval", tab: "play", section: "rr-generation" }],
  },
  abstention: {
    group: "retrieval",
    name: { tr: "Çekimserlik (yetersiz kanıt)", en: "Abstention" },
    aka: ["abstention", "çekimserlik", "yetersiz kanıt", "cevap vermeme", "refusal"],
    def: {
      tr: "Kaynaklarda cevap yoksa, belgeler birbiriyle çelişiyorsa ya da kanıt eşiği aşılmıyorsa modelin tahmin yürütmek yerine açıkça “yeterli kanıt yok” demesi. Cevaplanamaz soruda çekimser kalmak [[hallucination|uydurmayı]] önler; ancak cevap kaynakta açıkça varken çekimser kalmak gereksiz çekimserliktir.",
      en: "Explicitly stating that the available evidence is insufficient instead of guessing when sources are missing, conflicting, or below threshold. Appropriate abstention prevents [[hallucination|hallucination]], whereas abstaining when the source clearly answers the question is an unnecessary refusal.",
    },
    see: ["hallucination", "grounding", "reranking"],
    link: [{ chapter: "retrieval", tab: "theory", section: "rr-grounding" }, { chapter: "transformer", tab: "chat" }],
  },
  reranking: {
    group: "retrieval",
    name: { tr: "Yeniden sıralama (kanıt seçici)", en: "Reranking (evidence selector)" },
    aka: ["rerank", "reranking", "yeniden sıralama", "kanıt seçici", "evidence first", "önce dayanak"],
    def: {
      tr: "İlk aramanın getirdiği pasajlardaki tek tek cümleleri daha ayrıntılı bir puanlayıcıyla sıralayıp en güçlü kanıtı seçme adımı. En yüksek puan belirli bir eşiği ve ikinci en iyi cümleyle arasındaki fark (marj) belirli bir sınırı aşmıyorsa üretim başlamadan [[abstention|çekimser]] kalınır.",
      en: "Scoring individual candidate sentences from retrieved passages with a finer ranker to pick the strongest evidence before generation. If the top score fails a minimum threshold or its margin over the runner-up is too small, the pipeline [[abstention|abstains]] before calling the generator.",
    },
    see: ["rag", "abstention", "grounding"],
    link: [{ chapter: "retrieval", tab: "theory", section: "rr-grounding" }, { chapter: "retrieval", tab: "play", section: "rr-generation" }],
  },
  "position-bias": {
    group: "retrieval",
    name: { tr: "Konum duyarlılığı (ortada kaybolma)", en: "Position bias (lost in the middle)" },
    aka: ["position bias", "konum duyarlılığı", "lost in the middle", "ortada kaybolma", "sıra etkisi"],
    def: {
      tr: "Dil modellerinin aynı kaynak belgeler farklı sırada verildiğinde farklı cevap vermesi ya da baştaki/sondaki cümlelere ortadakilerden fazla ağırlık vermesi. Çelişen kaynaklar deneyinde yalnızca <code>P1</code> ile <code>P2</code>'nin sırasını çevirmek bile küçük GPT'nin yanıtını ve alıntısını değiştirebilir.",
      en: "A language model's tendency to change its answer or citation when the exact same passages are reordered, often favoring the start or end over the middle (“lost in the middle”). In the conflict lab, merely swapping <code>P1</code> and <code>P2</code> can flip the small GPT's reply.",
    },
    see: ["rag", "context-window"],
    link: [{ chapter: "retrieval", tab: "theory", section: "rr-limits" }, { chapter: "retrieval", tab: "play", section: "rr-source-conflict" }],
  },
  pretraining: {
    group: "transformer",
    name: { tr: "Ön eğitim", en: "Pretraining" },
    aka: ["pre-training", "pretraining", "ön eğitim", "ön eğitimli", "pretrained", "foundation model", "temel model"],
    def: {
      tr: "Bir modeli önce çok miktarda etiketsiz metinle (sonraki token'ı ya da gizlenen kelimeyi tahmin ederek) eğitmek. Model dili ve alanı öğrenir; bu bilgi sonra az etiketle başka işlere [[fine-tuning|ince ayarlanır]]. Pahalı kısım bir kez yapılır.",
      en: "Training a model first on a lot of unlabelled text (by predicting the next token or a hidden word). The model learns the language and the field; this knowledge is then [[fine-tuning|fine-tuned]] to other jobs with few labels. The expensive part is done once.",
    },
    see: ["fine-tuning", "transfer-learning"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-pretrain" }],
  },
  "fine-tuning": {
    group: "transformer",
    name: { tr: "İnce ayar", en: "Fine-tuning" },
    aka: ["fine-tune", "fine tuning", "ince ayar", "linear probe", "doğrusal sonda", "hugging face"],
    def: {
      tr: "[[pretraining|Ön eğitimli]] ağırlıkları yeni bir görev ya da üslup için örneklerle güncelleme ([[sft|sohbet ince ayarı]] gibi). Sabit özellik deneyinde taban ağırlıklar dondurulur, yalnız sınıflandırıcı eğitilir. İnce ayar modelin <i>davranışını</i> değiştirirken ağırlıkları günceller; sık değişen ya da projeye özgü <i>olgular</i> için ağırlıkları sabit tutan [[rag|RAG]] tercih edilir.",
      en: "Updating [[pretraining|pretrained]] weights on examples of a new task or style (such as [[sft|chat SFT]]). In a frozen-feature probe, base weights stay fixed and only the added classifier learns. Fine-tuning changes model <i>behavior</i> by updating weights, whereas [[rag|RAG]] keeps weights fixed to supply new or changing <i>facts</i>.",
    },
    see: ["pretraining", "transfer-learning", "sft", "rag"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-pretrain" }],
  },
  vit: {
    group: "transformer",
    name: { tr: "Vision Transformer (ViT)", en: "Vision Transformer (ViT)" },
    aka: ["vit", "vision transformer", "yama", "patch", "patches", "cls", "[cls]", "görüntü transformer"],
    def: {
      tr: "Görüntüyü yamalara bölüp her yamayı bir token yapan Transformer (Dosovitskiy ve ark. 2020). Başa eklenen [CLS] token'ının son vektöründen sınıf okunur. Öğrenilen konum vektörleri yamaların yerini belirtir. Yama oluşturma yerel bir işlemdir. Dikkat bundan sonra uzak yamalar arasında da bilgi taşır.",
      en: "A Transformer that turns image patches into tokens (Dosovitskiy et al. 2020). The class is read from the final vector of a [CLS] token. Learned position vectors identify patch locations. Patch construction is local, and subsequent attention can carry information between distant patches.",
    },
    model: {
      tr: "28 × 28'lik MNIST rakamı 4 × 4 piksellik 49 yama; 4 blok, 64 boyut, 205 bin parametre.",
      en: "A 28 × 28 MNIST digit as 49 patches of 4 × 4 pixels; 4 blocks, 64 dimensions, 205 thousand parameters.",
    },
    modelLabel: { tr: "Bu bölümde", en: "In this chapter" },
    see: ["transformer", "convolution"],
    link: [{ chapter: "transformer", tab: "theory", section: "gt-vit" }, { chapter: "transformer", tab: "vit" }],
  },
};

// =====================================================================
// Shared helpers
// =====================================================================
export const otherLang = () => (I18N.lang === "en" ? "tr" : "en");

/** [[key|text]] → a term button. A term does not link to itself. */
export function termify(html, self = null) {
  return html.replace(/\[\[([\w-]+)\|([^\]]+)\]\]/g, (_, key, text) =>
    GLOSSARY[key] && key !== self ? `<button type="button" class="gl-term" data-term="${key}">${text}</button>` : text);
}

/** The Math tab section that derives each term (mathtab.js). */
export const TERM_MATH = {
  parameter: "m-notation", tensor: "m-notation",
  convolution: "m-conv", kernel: "m-conv", stride: "m-conv", padding: "m-conv", channel: "m-conv", "feature-map": "m-conv",
  batchnorm: "m-bn", "train-eval": "m-bn",
  activation: "m-act", relu: "m-act",
  pooling: "m-pool", "receptive-field": "m-pool",
  dropout: "m-drop",
  flatten: "m-fc", "fully-connected": "m-fc",
  softmax: "m-softmax", "cross-entropy": "m-softmax", logit: "m-softmax", loss: "m-softmax",
  backprop: "m-backprop", gradient: "m-backprop", "forward-pass": "m-backprop", step: "m-backprop",
  "gradient-descent": "m-opt", sgd: "m-opt", momentum: "m-opt", adam: "m-opt", optimizer: "m-opt", "learning-rate": "m-opt",
};

/** Section names for links whose section has no heading of its own. */
export const SECTION_NAMES = { "t-schematic": { tr: "Mimari şeması", en: "Architecture diagram" } };

/** "Theory → Convolution" on this page, "CNN · Theory → …" for a place in another chapter. */
export function placeLabel(link) {
  const chapter = link.chapter || "cnn";
  const here = chapter === CHAPTER;
  const tabName = L(TAB_NAMES[link.tab]);
  const prefix = here ? "" : `${L(chapterOf(chapter).short)} · `;
  let name = link.section && (link.title || PLACE_TITLES[link.section] || SECTION_NAMES[link.section]);   // title: a place on another page
  name = name && L(name);
  if (!name && here && link.section) {
    if (link.tab === "code") name = L(hooks.codeSteps?.find((s) => s.id === link.section)?.title);
    if (!name && link.tab === "math") name = L(window.MATH_SECTIONS?.find((s) => s.id === link.section)?.title);
    if (!name) name = document.querySelector(`#${link.section} h2`)?.textContent.trim();
  }
  return prefix + tabName + (name ? ` → ${name}` : "");
}

/** A term's places: this page's first, then the other chapters'. */
export function termPlaces(key) {
  const entry = GLOSSARY[key];
  const places = [entry.link || []].flat();
  if (TERM_MATH[key]) places.push({ tab: "math", section: TERM_MATH[key] });
  const here = (p) => (p.chapter || "cnn") === CHAPTER;
  return [...places.filter(here), ...places.filter((p) => !here(p))];
}

/** Related terms that the definition does not already link to. */
export function relatedTerms(key) {
  const entry = GLOSSARY[key];
  const linked = L(entry.def);
  return (entry.see || []).filter((k) => GLOSSARY[k] && !linked.includes(`[[${k}|`));
}

