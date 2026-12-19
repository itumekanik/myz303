/**
 * Chapter 5, Practice tab: questions in the order of the Theory sections, then experiments on the chapter's
 * trained models. tests/unit/practice.test.ts runs every `compute` and `run` (the experiments too, on the same
 * weights the page loads) and fails if a stated answer is not what the engine or the models give.
 */
import { gradientThroughTime, paramCount, predict, type Kind, type Model } from "../../engines/rnn/cells.ts";
import { eigenvalueOf, nrmse, percentile, periodDamping, residual } from "../../engines/rnn/metrics.ts";
import { ELASTIC, sample, YIELDING } from "../../engines/rnn/quake.ts";
import { saturation, signalsOf } from "../../engines/rnn/signals.ts";
import type { PracticeSection } from "../../shared/practice.ts";
import { alarmErrors, discreteBuilding, MAIN_RECORD, scalarBptt } from "./lessons.ts";

/** What the experiments need: the eight trained models (loaded when the first experiment runs, about 0.3 MB). */
export interface RnnLab {
  models: Record<"elastic" | "yielding", Record<Kind, Model>>;
}

const R = String.raw;
const KINDS: Kind[] = ["linear", "rnn", "gru", "lstm"];
const NAMES = [
  { tr: "Aktivasyonsuz RNN", en: "Linear RNN" },
  { tr: "tanh RNN", en: "tanh RNN" },
  { tr: "GRU", en: "GRU" },
  { tr: "LSTM", en: "LSTM" },
];
const argmin = (v: number[]) => v.reduce((best, x, i) => (x < v[best] ? i : best), 0);
const f = (v: number, d = 3, tr = true) => (tr ? v.toFixed(d).replace(".", ",") : v.toFixed(d));

/** One step of the one-neuron RNN of the cell question: h = tanh(w h_prev + u x + b). */
const cell = (w: number, u: number, b: number, hPrev: number, x: number) => Math.tanh(w * hPrev + u * x + b);

export function buildPractice(lab: () => Promise<RnnLab>): PracticeSection[] {
  return [
    {
      id: "rx-seq",
      title: { tr: "Sıralı veri", en: "Sequential data" },
      intro: {
        tr: "Sıra anlam taşıyınca şu anki değer geçmişe bağlıdır; bir pencere bunu ancak bir yere kadar taşır.",
        en: "When order carries meaning, the value now depends on the past; a window carries that only so far.",
      },
      read: { tab: "theory", section: "r-seq" },
      questions: [
        {
          id: "s-which",
          kind: "choice",
          q: {
            tr: "Aşağıdaki görevlerden hangisi için bir tekrarlayan ağ en doğal seçimdir?",
            en: "For which of these tasks is a recurrent network the most natural choice?",
          },
          options: [
            {
              text: {
                tr: "Karışım oranlarından betonun 28 günlük dayanımını tahmin etmek",
                en: "Predicting concrete's 28-day strength from the mix proportions",
              },
              why: {
                tr: "Bir tablo satırı: girdilerin sırası anlam taşımaz; Bölüm 2'deki gibi bir MLP yeter.",
                en: "A table row: the order of the inputs carries no meaning; an MLP as in chapter 2 is enough.",
              },
            },
            {
              text: {
                tr: "Bir köprünün ivme kaydından hasar olup olmadığını anlamak",
                en: "Telling from a bridge's acceleration record whether it is damaged",
              },
            },
            {
              text: { tr: "Bir uydu karesinde binaları bulmak", en: "Finding buildings in a satellite tile" },
              why: {
                tr: "Görüntüde yan yana olmak önemlidir ama zaman yoktur: bu CNN'in ve YOLO'nun işi.",
                en: "In an image being side by side matters, but there is no time: a job for a CNN and YOLO.",
              },
            },
            {
              text: { tr: "El yazısı bir rakamı tanımak", en: "Recognising a handwritten digit" },
              why: { tr: "Tek bir görüntü, tek bir cevap: Bölüm 3'teki CNN.", en: "One image, one answer: the CNN of chapter 3." },
            },
          ],
          answer: 1,
          explain: {
            tr: "Bir ivme kaydı zamanla gelen bir dizidir; köprünün şu anki tepkisi önceki sarsıntılara bağlıdır. Hasar sorusu bütün kayda bakıp tek bir cevap verir: çoktan bire bir görev.",
            en: "An acceleration record is a sequence that comes in time; the bridge's response now depends on the shaking before. The damage question looks at the whole record and gives one answer: a many-to-one task.",
          },
        },
        {
          id: "s-window-params",
          kind: "number",
          q: {
            tr: R`Bir MLP son 50 örneği görüyor: 50 girdi, 32 ve 32 nöronlu iki gizli katman, tek çıktı; her katmanın biası var. Kaç parametresi vardır?`,
            en: R`An MLP sees the last 50 samples: 50 inputs, two hidden layers of 32 and 32 neurons, one output; every layer has biases. How many parameters does it have?`,
          },
          label: { tr: "parametre sayısı =", en: "number of parameters =" },
          answer: 2721,
          compute: () => 50 * 32 + 32 + 32 * 32 + 32 + 32 * 1 + 1,
          hint: {
            tr: "Her katman: girdi × çıktı ağırlık + çıktı kadar bias.",
            en: "Every layer: inputs × outputs weights + as many biases as outputs.",
          },
          mistakes: [
            {
              value: 2656,
              why: { tr: "Biaslar unutulmuş: 32 + 32 + 1 = 65 eksik.", en: "The biases are missing: 32 + 32 + 1 = 65 short." },
            },
            { value: 1600, why: { tr: "Yalnızca ilk katmanın ağırlıkları sayılmış.", en: "Only the first layer's weights are counted." } },
          ],
          explain: {
            tr: "50·32 + 32 + 32·32 + 32 + 32 + 1 = 2721. Bu bölümde ölçtük: bu MLP 50 test kaydında NRMSE 0,61'de kaldı; 9 parametreli aktivasyonsuz RNN çok daha iyidir, çünkü belleği bir pencereyle değil bir durumla kurar.",
            en: "50·32 + 32 + 32·32 + 32 + 32 + 1 = 2721. We measured it in this chapter: this MLP stayed at an NRMSE of 0.61 on 50 test records; the linear RNN with 9 parameters does far better, because it builds memory with a state, not a window.",
          },
        },
        {
          id: "s-same-input",
          kind: "choice",
          q: {
            tr: "A ve B anlarında zemin ivmeleri 0,106 ve 0,104 g, tepe yer değiştirmeleri +2,95 ve −3,83 cm. İvmeleri tek ondalığa yuvarlayıp yalnızca o anki değeri deterministik bir ağa verirsek ne olur?",
            en: "At A and B, ground accelerations are 0.106 and 0.104 g and roof displacements are +2.95 and −3.83 cm. What if a deterministic network sees only the current acceleration rounded to one decimal place?",
          },
          options: [
            {
              text: { tr: "Daha çok nöronla ikisini de doğru bulur", en: "With more neurons it gets both right" },
              why: {
                tr: "Aynı girdiye her zaman aynı çıktıyı verir; nöron sayısı bunu değiştirmez.",
                en: "It always gives the same output for the same input; the number of neurons does not change that.",
              },
            },
            {
              text: { tr: "Daha uzun eğitimle ikisini de doğru bulur", en: "With longer training it gets both right" },
              why: {
                tr: "Eğitim bir fonksiyon öğretir; aynı girdiden iki farklı değer çıkaran bir fonksiyon yoktur.",
                en: "Training teaches a function; no function gives two different values for the same input.",
              },
            },
            {
              text: { tr: "En az bir anda tahmin hatası yapar", en: "It gets at least one prediction wrong" },
            },
            {
              text: { tr: "İki anda da sıfır yer değiştirme öngörür", en: "It predicts zero displacement at both times" },
              why: {
                tr: "Sıfır demek zorunda değildir; ama ne derse desin ikisine aynı şeyi der.",
                en: "It need not say zero; but whatever it says, it says the same for both.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "Aynı girdi, farklı çıktı: aradaki fark binanın o anki durumundadır (yer değiştirme ve hız), o da geçmişin sonucudur. Bellek gerekir.",
            en: "The same input, different outputs: the difference lies in the building's state at that moment (displacement and velocity), which is the result of the past. Memory is needed.",
          },
        },
      ],
    },
    {
      id: "rx-cell",
      title: { tr: "Tekrarlayan hücre", en: "The recurrent cell" },
      intro: {
        tr: "Her an aynı ağırlıklar, önceki gizli durum ve o anın girdisi.",
        en: "At every instant the same weights, the previous hidden state and the input of that instant.",
      },
      read: { tab: "theory", section: "r-cell" },
      questions: [
        {
          id: "c-step",
          kind: "number",
          q: {
            tr: R`Tek nöronlu bir RNN: \(h_t = \tanh(w\,h_{t-1} + u\,x_t + b)\), \(w = 0{,}5\), \(u = 1\), \(b = 0\), \(h_0 = 0\). Girdi \(x_1 = 1\), \(x_2 = 0\). \(h_2\) kaçtır?`,
            en: R`A one-neuron RNN: \(h_t = \tanh(w\,h_{t-1} + u\,x_t + b)\), \(w = 0.5\), \(u = 1\), \(b = 0\), \(h_0 = 0\). The input is \(x_1 = 1\), \(x_2 = 0\). What is \(h_2\)?`,
          },
          label: { tr: R`\(h_2 =\)`, en: R`\(h_2 =\)` },
          answer: 0.3634,
          tolerance: 0.001,
          compute: () => cell(0.5, 1, 0, cell(0.5, 1, 0, 0, 1), 0),
          hint: {
            tr: R`Önce \(h_1 = \tanh(1)\), sonra onu bir sonraki adımda kullanın.`,
            en: R`First \(h_1 = \tanh(1)\), then use it in the next step.`,
          },
          mistakes: [
            {
              value: 0,
              why: {
                tr: R`\(h_1\) unutulmuş: ikinci adımda girdi 0 ama bellek 0 değil.`,
                en: R`\(h_1\) is forgotten: the input is 0 at the second step, but the memory is not.`,
              },
            },
            {
              value: 0.3808,
              why: {
                tr: "tanh unutulmuş: 0,5 · tanh(1) = 0,3808, sonra bir tanh daha.",
                en: "The tanh is missing: 0.5 · tanh(1) = 0.3808, then one more tanh.",
              },
            },
          ],
          explain: {
            tr: R`\(h_1 = \tanh(1) = 0{,}7616\); \(h_2 = \tanh(0{,}5 \cdot 0{,}7616) = \tanh(0{,}3808) = 0{,}3634\). Girdi sıfıra inse de ağ sarsıntıyı bir süre hatırlar.`,
            en: R`\(h_1 = \tanh(1) = 0.7616\); \(h_2 = \tanh(0.5 \cdot 0.7616) = \tanh(0.3808) = 0.3634\). Even after the input drops to zero, the network remembers the jolt for a while.`,
          },
        },
        {
          id: "c-params",
          kind: "number",
          q: {
            tr: "Tek girdili, 16 gizli nöronlu bir tanh RNN (PyTorch'taki gibi iki bias) ve üstünde tek çıktılı bir doğrusal katman. Toplam kaç parametre?",
            en: "A tanh RNN with one input and 16 hidden neurons (two biases, as in PyTorch) and a linear layer with one output on top. How many parameters in all?",
          },
          label: { tr: "parametre sayısı =", en: "number of parameters =" },
          answer: 321,
          compute: () => paramCount("rnn", 16),
          hint: {
            tr: R`Hücre: \(H(n + H + 2)\); çıkış katmanı: \(H + 1\).`,
            en: R`The cell: \(H(n + H + 2)\); the output layer: \(H + 1\).`,
          },
          mistakes: [
            {
              value: 304,
              why: { tr: "Çıkış katmanı (16 ağırlık + 1 bias) unutulmuş.", en: "The output layer (16 weights + 1 bias) is missing." },
            },
            {
              value: 305,
              why: {
                tr: "Tek bias sayılmış; PyTorch girdi ve tekrarlayan bağlantı için iki ayrı bias tutar.",
                en: "One bias counted; PyTorch keeps separate input and recurrent biases.",
              },
            },
          ],
          explain: {
            tr: "16·(1 + 16 + 2) = 304 hücrede, 16 + 1 = 17 çıkışta: 321. Kaydın uzunluğu bu sayıyı değiştirmez.",
            en: "16·(1 + 16 + 2) = 304 in the cell, 16 + 1 = 17 at the output: 321. The length of the record does not change this number.",
          },
        },
        {
          id: "c-sharing",
          kind: "choice",
          q: {
            tr: "Aynı eğitilmiş RNN neden hem 20 hem 60 saniyelik bir kayıtla çalışır?",
            en: "Why does the same trained RNN work on both a 20-second and a 60-second record?",
          },
          options: [
            { text: { tr: "Her anda aynı ağırlıkları kullanır", en: "It uses the same weights at every instant" } },
            {
              text: { tr: "Kaydı 20 saniyelik parçalara böler", en: "It cuts the record into 20-second pieces" },
              why: {
                tr: "Pencereler eğitimde kullanılabilir, ama tahminde gizli durum baştan sona taşınır.",
                en: "Windows may be used in training, but in prediction the hidden state is carried from start to end.",
              },
            },
            {
              text: { tr: "Her uzunluk için ayrı ağırlıkları vardır", en: "It has separate weights for every length" },
              why: {
                tr: "Tam tersi: ağırlık sayısı kaydın uzunluğuna bağlı değildir.",
                en: "Just the opposite: the number of weights does not depend on the record's length.",
              },
            },
            {
              text: { tr: "Yalnızca son 20 saniyeye bakar", en: "It only looks at the last 20 seconds" },
              why: {
                tr: "Bir RNN'in belleğinin sabit bir sınırı yoktur; ne kadar hatırladığını öğrenilmiş ağırlıklar belirler.",
                en: "An RNN's memory has no fixed limit; the learned weights decide how much it remembers.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: "Zamanda ağırlık paylaşımı: aynı hücre her adımda yeniden uygulanır. CNN'in aynı filtreyi görüntünün her yerinde kullanmasına benzer.",
            en: "Weight sharing in time: the same cell is applied again at every step. Like a CNN using the same filter everywhere in an image.",
          },
        },
      ],
    },
    {
      id: "rx-physics",
      title: { tr: "Bina bir RNN'dir", en: "The building is an RNN" },
      intro: {
        tr: "Doğrusal bir binanın bir adımlık hareketi, aktivasyonsuz ve 2 nöronlu bir RNN'dir.",
        en: "A linear building's motion over one step is a linear RNN with 2 neurons.",
      },
      read: { tab: "theory", section: "r-physics" },
      questions: [
        {
          id: "p-state",
          kind: "choice",
          q: {
            tr: "Binanın hareket denklemini RNN biçiminde yazınca 2 gizli nöron neye karşılık gelir?",
            en: "When the building's equation of motion is written as an RNN, what do its 2 hidden neurons stand for?",
          },
          options: [
            {
              text: { tr: "Zemindeki ve binanın tepesindeki ivmeler", en: "Accelerations of the ground and the roof" },
              why: { tr: "Zemin ivmesi girdidir; durum değildir.", en: "The ground acceleration is the input; it is not the state." },
            },
            {
              text: { tr: "Yapının kütlesi ve yatay rijitliği", en: "Mass and lateral stiffness of the building" },
              why: {
                tr: "Bunlar sabittir; ağırlıklara (W) girerler, gizli duruma değil.",
                en: "These are constant; they go into the weights (W), not into the hidden state.",
              },
            },
            { text: { tr: "Tepenin yer değiştirmesi ve hızı", en: "Roof displacement and velocity" } },
            {
              text: { tr: "Binanın periyodu ve sönüm oranı", en: "Building period and damping ratio" },
              why: {
                tr: "Bunlar W'nin özdeğerlerinde saklıdır; gizli durum ise zamanla değişen sayılardır.",
                en: "These hide in W's eigenvalues; the hidden state is numbers that change in time.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: R`Durum vektörü \(s = [u, \dot u]\): ikinci mertebeden bir denklemin geçmişten taşıması gereken her şey. Ağın öğrendiği gizli nöronlar bu ikisinin herhangi bir karışımı olabilir.`,
            en: R`The state vector \(s = [u, \dot u]\): all that a second-order equation needs to carry over from the past. The hidden neurons a network learns can be any mixture of the two.`,
          },
        },
        {
          id: "p-ad",
          kind: "number",
          q: {
            tr: R`Sönümsüz bir bina (\(\zeta = 0\)), \(T = 0{,}6\) s, \(\Delta t = 0{,}02\) s. \(A_d\)'nin sol üst elemanı \(\cos(\omega\Delta t)\)'dir. Kaçtır?`,
            en: R`An undamped building (\(\zeta = 0\)), \(T = 0.6\) s, \(\Delta t = 0.02\) s. The top-left entry of \(A_d\) is \(\cos(\omega\Delta t)\). What is it?`,
          },
          label: { tr: R`\(\cos(\omega\Delta t) =\)`, en: R`\(\cos(\omega\Delta t) =\)` },
          answer: 0.9781,
          tolerance: 0.0005,
          compute: () => discreteBuilding(0.6, 0).Ad[0][0],
          hint: {
            tr: R`\(\omega = 2\pi/T\); açı radyan cinsinden.`,
            en: R`\(\omega = 2\pi/T\); the angle is in radians.`,
          },
          mistakes: [
            { value: 1, why: { tr: "Açı derece sanılmış: cos(0,209°) ≈ 1.", en: "The angle was taken in degrees: cos(0.209°) ≈ 1." } },
          ],
          explain: {
            tr: R`\(\omega = 2\pi/0{,}6 = 10{,}47\) rad/s, \(\omega\Delta t = 0{,}2094\) rad, \(\cos = 0{,}9781\). Bir adımda salınım 0,21 radyan döner: bir periyot 30 adımdır.`,
            en: R`\(\omega = 2\pi/0.6 = 10.47\) rad/s, \(\omega\Delta t = 0.2094\) rad, \(\cos = 0.9781\). In one step the oscillation turns by 0.21 radians: one period is 30 steps.`,
          },
        },
        {
          id: "p-neurons",
          kind: "choice",
          q: {
            tr: "Doğrusal binada eğitilen aktivasyonsuz RNN'in iki gizli nöronu ne taşır?",
            en: "What do the two hidden neurons of the linear RNN trained on the linear building carry?",
          },
          options: [
            {
              text: { tr: "Zemin ivmesinin ardışık son iki değerini", en: "The two latest readings of ground acceleration" },
              why: {
                tr: "Girdiyi saklayan, pencereli MLP'dir. RNN girdiyi değil, onun binada bıraktığı durumu taşır.",
                en: "Keeping the input is what the MLP with a window does. The RNN carries not the input but the state it leaves in the building.",
              },
            },
            {
              text: { tr: "Fiziksel karşılığı olmayan rastgele değerleri", en: "Random values with no physical interpretation" },
              why: {
                tr: "İç yapı sekmesinde sabit bir matris onları yüzde birin altında hatayla yer değiştirmeye çevirir.",
                en: "On the Inside tab one fixed matrix turns them into the displacement with an error below one percent.",
              },
            },
            {
              text: { tr: "Yer değiştirme ve hızın doğrusal karışımlarını", en: "Linear combinations of displacement and velocity" },
            },
            {
              text: { tr: "Binanın titreşim periyodunu ve sönüm oranını", en: "The vibration period and damping ratio of the building" },
              why: {
                tr: "Periyot ve sönüm W'nin özdeğerlerindedir, nöronların değerlerinde değil: nöronlar her an değişir.",
                en: "The period and the damping are in the eigenvalues of W, not in the neurons' values: the neurons change every moment.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "Binanın durumu [u, u̇] iki sayıdır; ağ aynı iki sayıyı kendi koordinatlarında taşır (h = P s). İç yapı sekmesinde 5 eğitim kaydında bulunan sabit bir matris, test kaydı 17'de iki nöronu yer değiştirmeye (NRMSE 0,004) ve hıza (0,010) çevirir.",
            en: "The building's state [u, u̇] is two numbers; the network carries the same two numbers in coordinates of its own (h = P s). On the Inside tab a fixed matrix found on 5 training records turns the two neurons of test record 17 into the displacement (NRMSE 0.004) and the velocity (0.010).",
          },
        },
      ],
    },
    {
      id: "rx-eigen",
      title: { tr: "Özdeğerler", en: "Eigenvalues" },
      intro: {
        tr: "Tekrarlayan matrisin özdeğerinin açısı periyodu, büyüklüğü sönümü verir.",
        en: "The angle of the recurrent matrix's eigenvalue gives the period, its size the damping.",
      },
      read: { tab: "theory", section: "r-eigen" },
      questions: [
        {
          id: "e-period",
          kind: "number",
          q: {
            tr: R`Eğitilmiş bir aktivasyonsuz RNN'in W'sinin özdeğerleri \(0{,}9680 \pm 0{,}2054\,i\), adım \(\Delta t = 0{,}02\) s. Binanın periyodu kaç saniyedir?`,
            en: R`The eigenvalues of a trained linear RNN's W are \(0.9680 \pm 0.2054\,i\), the step \(\Delta t = 0.02\) s. What is the building's period in seconds?`,
          },
          label: { tr: R`\(T =\)`, en: R`\(T =\)` },
          answer: 0.6002,
          tolerance: 0.002,
          compute: () => periodDamping({ re: 0.968, im: 0.2054 })!.T,
          hint: {
            tr: R`\(\theta = \arctan(0{,}2054/0{,}9680)\), \(\ln|\lambda|\); \(\omega = \sqrt{\ln^2|\lambda| + \theta^2}/\Delta t\), \(T = 2\pi/\omega\).`,
            en: R`\(\theta = \arctan(0.2054/0.9680)\), \(\ln|\lambda|\); \(\omega = \sqrt{\ln^2|\lambda| + \theta^2}/\Delta t\), \(T = 2\pi/\omega\).`,
          },
          mistakes: [
            {
              value: 0.0956,
              why: {
                tr: R`\(2\pi\) unutulmuş: \(\Delta t/\theta\) bir periyodun \(1/2\pi\)'sidir.`,
                en: R`The \(2\pi\) is missing: \(\Delta t/\theta\) is \(1/2\pi\) of a period.`,
              },
            },
          ],
          explain: {
            tr: R`\(\theta \approx 0{,}2091\) rad, \(\ln|\lambda| \approx -0{,}0105\), \(\omega \approx 10{,}47\) rad/s, \(T \approx 0{,}6002\) s. Bölümün binasının periyodu 0,6 s'dir: ağ onu yalnızca kayıtlardan buldu.`,
            en: R`\(\theta \approx 0.2091\) rad, \(\ln|\lambda| \approx -0.0105\), \(\omega \approx 10.47\) rad/s, \(T \approx 0.6002\) s. The chapter's building has a period of 0.6 s: the network found it from the records alone.`,
          },
        },
        {
          id: "e-basis",
          kind: "choice",
          q: {
            tr: "Aynı bina üzerinde iki kez eğitilen aktivasyonsuz RNN'lerin W matrisleri çok farklı ama özdeğerleri aynı. Bu ne demektir?",
            en: "Two linear RNNs trained on the same building have very different W matrices but the same eigenvalues. What does that mean?",
          },
          options: [
            {
              text: { tr: "Ağlardan biri bina dinamiğini yanlış öğrenmiştir", en: "One model failed to learn the building dynamics" },
              why: {
                tr: "Farklı W'ler aynı sistemi anlatabilir; ölçü özdeğerlerdir.",
                en: "Different Ws can describe the same system; the measure is the eigenvalues.",
              },
            },
            {
              text: { tr: "Özdeğerlerin eşleşmesi rastlantısal bir sonuçtur", en: "Matching eigenvalues are a random coincidence" },
              why: {
                tr: "Özdeğerler binanın periyodunu ve sönümünü verir; tesadüf değildir.",
                en: "The eigenvalues give the building's period and damping; it is no chance.",
              },
            },
            {
              text: { tr: "İki ağ da gizli durumda zemin ivmesini tutar", en: "Both store ground acceleration in the hidden state" },
              why: {
                tr: "Gizli nöronlar binanın durumunu tutar; zemin ivmesi girdidir.",
                en: "The hidden neurons hold the building's state; the ground acceleration is the input.",
              },
            },
            {
              text: {
                tr: "Aynı dinamiği farklı koordinatlarda temsil ederler",
                en: "They express the same dynamics in different coordinates",
              },
            },
          ],
          answer: 3,
          explain: {
            tr: R`\(W' = P W P^{-1}\) aynı özdeğerlere sahiptir. Gizli nöronlar u ve u̇'nın farklı karışımları olabilir; periyot ve sönüm aynı kalır.`,
            en: R`\(W' = P W P^{-1}\) has the same eigenvalues. The hidden neurons can be different mixtures of u and u̇; the period and damping stay the same.`,
          },
        },
        {
          id: "e-damage",
          kind: "number",
          q: {
            tr: "Bir bina rijitliğinin %19'unu yitirdi (kütle aynı). Periyodu yüzde kaç uzar?",
            en: "A building lost 19% of its stiffness (the mass is the same). By what percentage does its period grow?",
          },
          label: { tr: "uzama (%) =", en: "growth (%) =" },
          answer: 11.11,
          tolerance: 0.05,
          compute: () => (1 / Math.sqrt(1 - 0.19) - 1) * 100,
          hint: { tr: R`\(T = 2\pi\sqrt{m/k}\).`, en: R`\(T = 2\pi\sqrt{m/k}\).` },
          mistakes: [
            {
              value: 19,
              why: {
                tr: "Periyot rijitlikle aynı oranda değişmez: karekökün altındadır.",
                en: "The period does not change by the same fraction as the stiffness: it sits under a square root.",
              },
            },
            {
              value: 9.5,
              why: {
                tr: "Küçük hasar yaklaşımı (yarısı) %19 için fazla kaba: tam formülü kullanın.",
                en: "The small-damage approximation (half) is too rough for 19%: use the exact formula.",
              },
            },
          ],
          explain: {
            tr: R`\(T'/T = 1/\sqrt{1 - 0{,}19} = 1/0{,}9 = 1{,}111\): %11,1 uzar. Aktivasyonsuz RNN hasarlı binanın kayıtlarıyla yeniden eğitilince bu uzamayı özdeğerinden bulur.`,
            en: R`\(T'/T = 1/\sqrt{1 - 0.19} = 1/0.9 = 1.111\): 11.1% longer. Trained again on the damaged building's records, the linear RNN finds this growth from its eigenvalue.`,
          },
        },
      ],
    },
    {
      id: "rx-bptt",
      title: { tr: "Zamanda geri yayılım", en: "Backpropagation through time" },
      intro: {
        tr: "Ağ zamanda açılınca eğitim sıradan geri yayılımdır; W'nin gradyanı her adımın katkılarının toplamıdır.",
        en: "Unrolled in time, training is ordinary backpropagation; W's gradient is the sum of every step's contributions.",
      },
      read: { tab: "theory", section: "r-bptt" },
      questions: [
        {
          id: "b-grad",
          kind: "number",
          q: {
            tr: R`Matematik sekmesindeki örnek: \(h_0 = 0\), \(h_t = \tanh(w\,h_{t-1} + x_t)\), \(\hat y_t = h_t\), \(x = (1, 0, 0)\), \(y = (0{,}5;\ 0{,}3;\ 0{,}1)\), \(L = \tfrac13\sum(\hat y_t - y_t)^2\), \(w = 0{,}5\). \(\partial L/\partial w\) kaçtır?`,
            en: R`The Math tab's example: \(h_0 = 0\), \(h_t = \tanh(w\,h_{t-1} + x_t)\), \(\hat y_t = h_t\), \(x = (1, 0, 0)\), \(y = (0.5, 0.3, 0.1)\), \(L = \tfrac13\sum(\hat y_t - y_t)^2\), \(w = 0.5\). What is \(\partial L/\partial w\)?`,
          },
          label: { tr: R`\(\partial L/\partial w =\)`, en: R`\(\partial L/\partial w =\)` },
          answer: 0.0636,
          tolerance: 0.0006,
          compute: () => scalarBptt(0.5).grad,
          hint: {
            tr: R`Sondan başlayın: \(\delta_3 = e_3\), \(\delta_2 = e_2 + w(1 - h_3^2)\delta_3\), …; sonra \(\sum_t (1 - h_t^2)\,\delta_t\,h_{t-1}\).`,
            en: R`Start from the end: \(\delta_3 = e_3\), \(\delta_2 = e_2 + w(1 - h_3^2)\delta_3\), …; then \(\sum_t (1 - h_t^2)\,\delta_t\,h_{t-1}\).`,
          },
          mistakes: [
            {
              value: 0.0449,
              why: {
                tr: "Yalnızca 2. adımın katkısı: 3. adımınki (0,0187) de eklenir.",
                en: "Only the second step's share: the third step's (0.0187) adds up too.",
              },
            },
          ],
          explain: {
            tr: R`İleri: \(h = (0{,}7616;\ 0{,}3634;\ 0{,}1797)\). Geri: \(\delta = (0{,}2039;\ 0{,}0680;\ 0{,}0532)\). Katkılar 0, 0,0449 ve 0,0187; toplam 0,0636. Sonlu fark da aynı sayıyı verir.`,
            en: R`Forward: \(h = (0.7616, 0.3634, 0.1797)\). Back: \(\delta = (0.2039, 0.0680, 0.0532)\). The shares are 0, 0.0449 and 0.0187; the sum is 0.0636. A finite difference gives the same number.`,
          },
        },
        {
          id: "b-truncated",
          kind: "choice",
          q: {
            tr: "Kayıtlar 200 adımlık pencerelerle eğitiliyor; gizli durum pencereden pencereye taşınıyor. Hangisi doğrudur?",
            en: "Records are trained in windows of 200 steps; the hidden state is carried from window to window. Which is true?",
          },
          options: [
            {
              text: {
                tr: "İleri geçişte her pencere başında geçmişin etkisi tamamen silinir",
                en: "The forward pass loses all earlier information at each window boundary",
              },
              why: {
                tr: "Gizli durum taşındığı için ileri yayılım bütün geçmişi görür; kesilen yalnızca gradyandır.",
                en: "The hidden state is carried, so the forward pass sees the whole past; only the gradient is cut.",
              },
            },
            {
              text: {
                tr: "Her pencere sonunda gradyan kesilir ve ağırlıklar güncellenir",
                en: "Each window ends with a gradient cutoff and a weight update",
              },
            },
            {
              text: {
                tr: "Gradyan pencere sınırlarını aşarak kaydın başına kadar ulaşır",
                en: "The gradient crosses each window boundary to reach the start of the record",
              },
              why: {
                tr: "Kesilmiş BPTT'nin anlamı budur: gradyan pencerenin başında sıfırlanır.",
                en: "That is what truncated BPTT means: the gradient is reset at the start of the window.",
              },
            },
            {
              text: {
                tr: "Pencereleme bellek ihtiyacını artırır, güncelleme sayısı sabit kalır",
                en: "Windowing increases memory use and keeps the update count fixed",
              },
              why: {
                tr: "Tersine: belleği azaltır ve güncelleme sayısını artırır (1000 adımlık kayıtta beş kat).",
                en: "The opposite: they cut memory and multiply the updates (five times for a 1000-step record).",
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "Pencereler eğitimi hızlandırır (epoch başına beş kat güncelleme) ve belleği küçültür. Bedeli: 200 adımdan uzun bağımlılıklar gradyanla öğrenilemez.",
            en: "Windows speed training up (five times the updates per epoch) and shrink memory. The price: dependencies longer than 200 steps cannot be learned from the gradient.",
          },
        },
      ],
    },
    {
      id: "rx-vanish",
      title: { tr: "Kaybolan ve patlayan gradyan", en: "Vanishing and exploding gradients" },
      intro: {
        tr: "Hata her adımda yaklaşık |λ| ile çarpılır: sönüm unutmaktır.",
        en: "At every step the error is multiplied by about |λ|: damping is forgetting.",
      },
      read: { tab: "theory", section: "r-vanish" },
      questions: [
        {
          id: "v-power",
          kind: "number",
          q: {
            tr: "W'nin en büyük özdeğerinin büyüklüğü 0,99. Kabaca, 100 adım önceki bir hatanın etkisinin ne kadarı kalır?",
            en: "The largest eigenvalue of W has size 0.99. Roughly, how much of the effect of an error 100 steps back is left?",
          },
          label: { tr: "kalan oran =", en: "fraction left =" },
          answer: 0.366,
          tolerance: 0.005,
          compute: () => 0.99 ** 100,
          hint: { tr: R`\(|\lambda|^{k}\).`, en: R`\(|\lambda|^{k}\).` },
          mistakes: [
            {
              value: 0,
              why: {
                tr: "1 − 100 · 0,01 = 0 doğrusal bir azalma olurdu; azalma üsteldir.",
                en: "1 − 100 · 0.01 = 0 would be a linear drop; the drop is exponential.",
              },
            },
            {
              value: 99,
              why: {
                tr: "Çarpım değil üs: 0,99 · 100 değil, 0,99 üzeri 100.",
                en: "A power, not a product: not 0.99 · 100 but 0.99 to the 100th.",
              },
            },
          ],
          explain: {
            tr: R`\(0{,}99^{100} \approx 0{,}37\). 1000 adımda \(\approx 4\cdot 10^{-5}\): uzun bir kaydın başı neredeyse unutulur.`,
            en: R`\(0.99^{100} \approx 0.37\). Over 1000 steps \(\approx 4\cdot 10^{-5}\): the start of a long record is nearly forgotten.`,
          },
        },
        {
          id: "v-building",
          kind: "number",
          q: {
            tr: R`Bölümün binası: \(T = 0{,}6\) s, \(\zeta = 0{,}05\), \(\Delta t = 0{,}02\) s. Bir adımdaki sönüm çarpanı \(|\lambda| = e^{-\zeta\omega\Delta t}\) kaçtır?`,
            en: R`The chapter's building: \(T = 0.6\) s, \(\zeta = 0.05\), \(\Delta t = 0.02\) s. What is the damping factor of one step, \(|\lambda| = e^{-\zeta\omega\Delta t}\)?`,
          },
          label: { tr: R`\(|\lambda| =\)`, en: R`\(|\lambda| =\)` },
          answer: 0.98958,
          tolerance: 0.0001,
          compute: () => Math.hypot(eigenvalueOf(0.6, 0.05).re, eigenvalueOf(0.6, 0.05).im),
          hint: { tr: R`\(\omega = 2\pi/T = 10{,}47\) rad/s.`, en: R`\(\omega = 2\pi/T = 10.47\) rad/s.` },
          mistakes: [
            {
              value: 0.95,
              why: {
                tr: R`Bu \(1 - \zeta\); üstel ve \(\omega\Delta t\) unutulmuş.`,
                en: R`That is \(1 - \zeta\); the exponential and \(\omega\Delta t\) are missing.`,
              },
            },
          ],
          explain: {
            tr: R`\(e^{-0{,}05 \cdot 10{,}47 \cdot 0{,}02} = e^{-0{,}0105} \approx 0{,}9896\). 500 adımda (10 s) \(0{,}9896^{500} \approx 0{,}005\): bina 10 s önceki sarsıntıyı unutur.`,
            en: R`\(e^{-0.05 \cdot 10.47 \cdot 0.02} = e^{-0.0105} \approx 0.9896\). Over 500 steps (10 s) \(0.9896^{500} \approx 0.005\): the building forgets the shaking of 10 s ago.`,
          },
        },
        {
          id: "v-clip",
          kind: "choice",
          q: {
            tr: "Bu derste uygulanan norm kırpma, eşik aşıldığında hangi etkiyi yaratır?",
            en: "When the threshold is exceeded, what effect does the norm clipping used here have?",
          },
          options: [
            {
              text: { tr: "Gradyanın yönünü değiştirir", en: "It changes the gradient’s direction" },
              why: {
                tr: "Bütün gradyan aynı oranla küçültülür; yön aynı kalır.",
                en: "The whole gradient is scaled by one factor; the direction stays.",
              },
            },
            {
              text: { tr: "Kaybolan gradyanları büyütür", en: "It amplifies vanishing gradients" },
              why: {
                tr: "Kırpma yalnızca küçültür; kaybolan gradyanın çaresi LSTM ve GRU.",
                en: "Clipping only shrinks; the remedy for vanishing is LSTM and GRU.",
              },
            },
            { text: { tr: "O adımın büyüklüğünü sınırlar", en: "It limits the size of that step" } },
            {
              text: { tr: "Öğrenme oranını kalıcı olarak düşürür", en: "It permanently lowers the learning rate" },
              why: {
                tr: "Yalnızca o adımın gradyanı küçülür; öğrenme oranı değişmez.",
                en: "Only that step's gradient shrinks; the learning rate does not change.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: R`\(g \leftarrow g\cdot\min(1, \tau/\|g\|)\): patlayan bir gradyan ağırlıkları uzağa fırlatamaz. Bu bölümde \(\tau = 1\).`,
            en: R`\(g \leftarrow g\cdot\min(1, \tau/\|g\|)\): an exploding gradient cannot throw the weights far away. In this chapter \(\tau = 1\).`,
          },
        },
      ],
    },
    {
      id: "rx-lstm",
      title: { tr: "LSTM ve GRU", en: "LSTM and GRU" },
      intro: {
        tr: "Toplamayla güncellenen bir bellek ve onu yöneten kapılar.",
        en: "A memory updated by adding, and the gates that run it.",
      },
      read: { tab: "theory", section: "r-lstm" },
      questions: [
        {
          id: "l-params",
          kind: "number",
          q: {
            tr: "Tek girdili, 16 gizli nöronlu bir LSTM hücresi (PyTorch'taki gibi iki bias; çıkış katmanı hariç) kaç parametrelidir?",
            en: "How many parameters does an LSTM cell with one input and 16 hidden neurons have (two biases, as in PyTorch; without the output layer)?",
          },
          label: { tr: "parametre sayısı =", en: "number of parameters =" },
          answer: 1216,
          compute: () => paramCount("lstm", 16) - 17,
          hint: {
            tr: R`Üç kapı ve bir aday güncellemesi, \(4H(n + H + 2)\).`,
            en: R`Three gates and a candidate update, \(4H(n + H + 2)\).`,
          },
          mistakes: [
            {
              value: 304,
              why: {
                tr: "Bu bir bloğun sayısı. LSTM üç kapı ve bir aday güncellemesi için dört blok kullanır.",
                en: "That counts one block. An LSTM uses four blocks for three gates and a candidate update.",
              },
            },
            {
              value: 1152,
              why: {
                tr: "Tek bias sayılmış: PyTorch her kapı için iki bias tutar.",
                en: "One bias counted: PyTorch keeps two biases for every gate.",
              },
            },
          ],
          explain: {
            tr: "4·16·(1 + 16 + 2) = 1216; çıkış katmanıyla 1233. Aynı boydaki tanh RNN'in dört katı.",
            en: "4·16·(1 + 16 + 2) = 1216; with the output layer 1233. Four times a tanh RNN of the same size.",
          },
        },
        {
          id: "l-forget",
          kind: "choice",
          q: {
            tr: "Bir LSTM hücresinin bir şeyi yüzlerce adım hatırlaması için hangisi gerekir?",
            en: "What does an LSTM cell need in order to remember something for hundreds of steps?",
          },
          options: [
            { text: { tr: "Unutma kapısının 1'e yakın kalması", en: "Its forget gate to stay near 1" } },
            {
              text: { tr: "Girdi kapısının hep açık olması", en: "Its input gate to be always open" },
              why: {
                tr: "Girdi kapısı hep açıksa hücreye sürekli yeni bilgi eklenir; eski bilgi korunmaz.",
                en: "With the input gate always open, new information keeps flowing in; old information is not protected.",
              },
            },
            {
              text: { tr: "Çıktı kapısının kapalı olması", en: "Its output gate to be closed" },
              why: {
                tr: "Çıktı kapısı yalnızca hücrenin ne kadarının dışarı gösterileceğini belirler.",
                en: "The output gate only decides how much of the cell is shown outside.",
              },
            },
            {
              text: { tr: "Gizli nöron sayısının çok olması", en: "Many hidden neurons" },
              why: {
                tr: "Nöron sayısı kapasiteyi artırır, ama bir hücrenin belleğini unutma kapısı korur.",
                en: "More neurons add capacity, but a cell's memory is kept by its forget gate.",
              },
            },
          ],
          answer: 0,
          explain: {
            tr: R`\(\partial c_t/\partial c_{t-1} = f_t\): f 1'e yakınken hücre durumu ve gradyanı adım adım neredeyse kaybolmadan taşınır. Bölümün akan bina LSTM'inde bir hücrenin unutma kapısı 0,997'nin üstünde (Matematik sekmesi).`,
            en: R`\(\partial c_t/\partial c_{t-1} = f_t\): while f is near 1, the cell state and its gradient are carried from step to step almost without fading. In the chapter's yielding-building LSTM one cell's forget gate is above 0.997 (Math tab).`,
          },
        },
        {
          id: "l-cell-step",
          kind: "number",
          q: {
            tr: "Bir LSTM nöronunda bu adımda unutma kapısı f = 0,9, girdi kapısı i = 0,2 ve aday g = −0,4; önceki hücre durumu c = 0,5. Yeni hücre durumu kaçtır?",
            en: "In one LSTM neuron at this step the forget gate is f = 0.9, the input gate i = 0.2 and the candidate g = −0.4; the previous cell state is c = 0.5. What is the new cell state?",
          },
          label: { tr: R`\(c_t =\)`, en: R`\(c_t =\)` },
          answer: 0.37,
          tolerance: 0.005,
          compute: () => 0.9 * 0.5 + 0.2 * -0.4,
          hint: { tr: R`\(c_t = f\,c_{t-1} + i\,g\)`, en: R`\(c_t = f\,c_{t-1} + i\,g\)` },
          mistakes: [
            { value: 0.53, why: { tr: "g'nin işareti kaybolmuş: aday −0,4.", en: "The sign of g is lost: the candidate is −0.4." } },
            { value: 0.45, why: { tr: "Yalnızca f c alınmış; i g eklenmemiş.", en: "Only f c is taken; i g is not added." } },
            {
              value: -0.03,
              why: {
                tr: "Eski bellek (1 − f) ile çarpılmış, GRU'daki z gibi: LSTM'de f'nin kendisiyle çarpılır.",
                en: "The old memory was multiplied by (1 − f), like the GRU's z: in an LSTM it is multiplied by f itself.",
              },
            },
          ],
          explain: {
            tr: "0,9 · 0,5 + 0,2 · (−0,4) = 0,45 − 0,08 = 0,37: belleğin %90'ı kalır, adaydan biraz eklenir. İç yapı sekmesi bu hesabı her nöron için, eğitilmiş ağın gerçek sayılarıyla yazar.",
            en: "0.9 · 0.5 + 0.2 · (−0.4) = 0.45 − 0.08 = 0.37: 90% of the memory stays, a little of the candidate is added. The Inside tab writes out this sum for every neuron, with the trained network's real numbers.",
          },
        },
        {
          id: "l-gate-meaning",
          kind: "choice",
          q: {
            tr: "Bir LSTM nöronunda bu adımda unutma kapısı f ≈ 0,1, girdi kapısı i ≈ 0,9. Hücre ne yapıyor?",
            en: "In one LSTM neuron at this step the forget gate is f ≈ 0.1 and the input gate i ≈ 0.9. What is the cell doing?",
          },
          options: [
            {
              text: {
                tr: "Eski belleği tutar, adayı büyük ölçüde dışarıda bırakır",
                en: "It keeps most of the old memory and rejects the candidate",
              },
              why: { tr: "Bu f ≈ 1, i ≈ 0 olurdu.", en: "That would be f ≈ 1, i ≈ 0." },
            },
            {
              text: {
                tr: "Eski belleği azaltır, adayın çoğunu yazar",
                en: "It retains little old memory and writes most of the candidate",
              },
            },
            {
              text: {
                tr: "Çıktı kapısını kapatır, hücre belleğini dışarı göstermez",
                en: "It closes the output gate and hides its memory",
              },
              why: { tr: "Bunu çıktı kapısı o belirler.", en: "That is decided by the output gate o." },
            },
            {
              text: { tr: "Gradyanı geçmişe neredeyse kayıpsız taşır", en: "It carries the gradient back almost without loss" },
              why: {
                tr: R`\(\partial c_t/\partial c_{t-1} = f \approx 0{,}1\): gradyan bu adımda onda birine iner.`,
                en: R`\(\partial c_t/\partial c_{t-1} = f \approx 0.1\): at this step the gradient drops to a tenth.`,
              },
            },
          ],
          answer: 1,
          explain: {
            tr: "c = f c + i g: f küçükken eski bellek silinir, i büyükken aday yazılır. Hücre belleğini yeniliyor. İç yapı sekmesindeki ısı haritalarında kapıların deprem boyunca nasıl açılıp kapandığı görünür.",
            en: "c = f c + i g: with f small the old memory is wiped, with i large the candidate is written. The cell is renewing its memory. The heat maps of the Inside tab show how the gates open and close during the earthquake.",
          },
        },
        {
          id: "l-gru-params",
          kind: "number",
          q: {
            tr: "Tek girdili, 32 gizli nöronlu bir GRU ve üstünde tek çıktılı bir doğrusal katman (akan binanın GRU'su). Toplam kaç parametre?",
            en: "A GRU with one input and 32 hidden neurons and a linear layer with one output on top (the yielding building's GRU). How many parameters in all?",
          },
          label: { tr: "parametre sayısı =", en: "number of parameters =" },
          answer: 3393,
          compute: () => paramCount("gru", 32),
          hint: {
            tr: R`İki kapı ve bir aday güncellemesi: \(3H(n + H + 2)\), çıkış \(H + 1\).`,
            en: R`Two gates and a candidate update: \(3H(n + H + 2)\), with \(H + 1\) for the output.`,
          },
          mistakes: [
            {
              value: 4513,
              why: {
                tr: "Bu LSTM'in sayısı. GRU'nun üç parametre bloğu var.",
                en: "That counts the LSTM. The GRU has three parameter blocks.",
              },
            },
            { value: 3360, why: { tr: "Çıkış katmanı (32 + 1) unutulmuş.", en: "The output layer (32 + 1) is missing." } },
          ],
          explain: {
            tr: "3·32·(1 + 32 + 2) = 3360, çıkışla 3393. Aynı boyda LSTM 4513: GRU dörtte bir daha az.",
            en: "3·32·(1 + 32 + 2) = 3360, with the output 3393. An LSTM of the same size has 4513: the GRU a quarter fewer.",
          },
        },
      ],
    },
    {
      id: "rx-read",
      title: { tr: "Mühendisçe okuma", en: "Reading it as an engineer" },
      intro: {
        tr: "Ölçüler, eğitim aralığının sınırı ve hasar alarmı.",
        en: "Measures, the limit of the training range and a damage alarm.",
      },
      read: { tab: "theory", section: "r-read" },
      questions: [
        {
          id: "r-extrapolate",
          kind: "choice",
          q: {
            tr: "Eğitimde en çok 0,4 g görmüş bir GRU, 0,8 g'lik bir depremde doğrusal bir binanın tepkisini tahmin ediyor. Ne beklenir?",
            en: "A GRU that saw at most 0.4 g in training predicts a linear building's response to a 0.8 g earthquake. What is to be expected?",
          },
          options: [
            {
              text: { tr: "Tahmin iki kat büyür, yani doğru olur", en: "The prediction doubles, so it is right" },
              why: {
                tr: "Fiziksel tepki ölçekle birlikte değişir. GRU'nun öğrendiği işlev de aynı biçimde ölçeklenmeyebilir.",
                en: "The physical response scales with the input. The function learned by the GRU may scale differently.",
              },
            },
            {
              text: { tr: "Ağ hata verir ve tahmin yapmaz", en: "The network raises an error and predicts nothing" },
              why: {
                tr: "Ağ her girdiye bir sayı verir; yanlış olduğunu söylemez. Tehlike de budur.",
                en: "The network gives a number for every input; it does not say it is wrong. That is the danger.",
              },
            },
            {
              text: { tr: "Eğitim aralığı dışında hata büyüyebilir", en: "The error can grow outside the training range" },
            },
            {
              text: { tr: "Sonuç eğitimdeki kadar iyidir", en: "The result is as good as in training" },
              why: {
                tr: "Ölçtük: GRU'nun hatası güçlü depremlerde birkaç kat büyüyor.",
                en: "We measured it: the GRU's error grows several times on strong earthquakes.",
              },
            },
          ],
          answer: 2,
          explain: {
            tr: "Bu bir dışkestirim. Doğrusal olmayan GRU güçlü kayıtlarda daha çok hata yapıyor. Doymanın payını öğrenmek için aktivasyon girişlerini ayrıca ölçün.",
            en: "This is extrapolation. The nonlinear GRU makes larger errors on stronger records. To measure saturation, inspect the activation inputs separately.",
          },
        },
        {
          id: "r-percentile",
          kind: "number",
          q: {
            tr: R`Sağlam bir binanın beş kayıttaki hataları: 0,010; 0,012; 0,011; 0,015; 0,013. Alarm eşiği bu hataların %80'lik dilimi (numpy'ın yöntemiyle). Eşik kaçtır (dört ondalıkla)?`,
            en: R`An undamaged building's errors on five records: 0.010, 0.012, 0.011, 0.015, 0.013. The alarm threshold is their 80th percentile (numpy's way). What is the threshold (to four decimals)?`,
          },
          label: { tr: "eşik =", en: "threshold =" },
          answer: 0.0134,
          tolerance: 0.00005,
          decimals: 4,
          compute: () => percentile([0.01, 0.012, 0.011, 0.015, 0.013], 80),
          hint: {
            tr: R`Sıralayın; yer \(p = 0{,}8\cdot(5 - 1) = 3{,}2\): 3. ve 4. sıra (0'dan sayarak) arasında doğrusal.`,
            en: R`Sort them; the place \(p = 0.8\cdot(5 - 1) = 3.2\): linear between ranks 3 and 4 (counting from 0).`,
          },
          mistakes: [
            {
              value: 0.013,
              why: {
                tr: "Sıralı listenin 3. elemanı alınmış; aradaki 0,2'lik pay unutulmuş.",
                en: "The sorted list's element 3 is taken; the 0.2 share in between is missing.",
              },
            },
            {
              value: 0.015,
              why: { tr: "En büyük hata alınmış: o %100'lük dilimdir.", en: "The largest error is taken: that is the 100th percentile." },
            },
          ],
          explain: {
            tr: R`Sıralı: 0,010; 0,011; 0,012; 0,013; 0,015. \(0{,}013 + 0{,}2\cdot(0{,}015 - 0{,}013) = 0{,}0134\). Bölümün alarmı aynı yolla 50 kaydın %99'luk dilimini alır.`,
            en: R`Sorted: 0.010, 0.011, 0.012, 0.013, 0.015. \(0.013 + 0.2\cdot(0.015 - 0.013) = 0.0134\). The chapter's alarm takes the 99th percentile of 50 records the same way.`,
          },
        },
        {
          id: "r-precision",
          kind: "number",
          q: {
            tr: "Hasar alarmı 50 hasarlı kaydın 45'inde çaldı (TP 45, FN 5) ve 50 sağlam kaydın 3'ünde yanlış çaldı (FP 3). Kesinlik kaçtır?",
            en: "The damage alarm went off on 45 of 50 damaged records (TP 45, FN 5) and wrongly on 3 of 50 undamaged ones (FP 3). What is the precision?",
          },
          label: { tr: "kesinlik =", en: "precision =" },
          answer: 0.9375,
          // 0.94, the answer to two decimals, counts too
          tolerance: 0.003,
          compute: () => 45 / (45 + 3),
          hint: { tr: "TP / (TP + FP), 4. bölümdeki gibi.", en: "TP / (TP + FP), as in chapter 4." },
          mistakes: [
            { value: 0.9, why: { tr: "Bu duyarlılık: TP / (TP + FN).", en: "That is the recall: TP / (TP + FN)." } },
            {
              value: 0.92,
              why: {
                tr: "Bu doğruluk: (TP + TN) / 100 = (45 + 47) / 100. Kesinlik yalnızca çalan alarmlara bakar.",
                en: "That is the accuracy: (TP + TN) / 100 = (45 + 47) / 100. Precision looks only at the alarms that went off.",
              },
            },
          ],
          explain: {
            tr: "45 / 48 = 0,9375: çalan alarmların %94'ü gerçekten hasarlı binadaydı. Duyarlılık 45 / 50 = 0,9.",
            en: "45 / 48 = 0.9375: 94% of the alarms that went off were on the damaged building. The recall is 45 / 50 = 0.9.",
          },
        },
        {
          id: "r-noise",
          kind: "choice",
          q: {
            tr: "Ölçüm gürültüsü %2'den %10'a çıkarsa, alarmın güvenle yakalayabildiği en küçük hasar ne olur?",
            en: "If the measurement noise goes from 2% to 10%, what happens to the smallest damage the alarm catches reliably?",
          },
          options: [
            {
              text: { tr: "Gürültü hasarı belirginleştirir, sınır düşer", en: "Noise highlights damage and the limit drops" },
              why: {
                tr: "Gürültü sağlam binanın hatalarını da büyütür; eşik yükselir.",
                en: "Noise also grows the undamaged building's errors; the threshold rises.",
              },
            },
            {
              text: {
                tr: "Gürültü eşiği etkilemediğinden sınır değişmez",
                en: "The limit stays fixed because noise leaves the threshold unchanged",
              },
              why: {
                tr: "Eşik, gürültülü sağlam kayıtlardan hesaplanır; gürültüyle birlikte yükselir.",
                en: "The threshold is computed from noisy undamaged records; it rises with the noise.",
              },
            },
            {
              text: { tr: "Sınır ancak model yeniden eğitildiğinde değişir", en: "The limit changes only after retraining" },
              why: {
                tr: "Model aynı kalsa da gürültü eşiği ve hataları değiştirir.",
                en: "Even with the same model, the noise changes the threshold and the errors.",
              },
            },
            {
              text: { tr: "Gürültü alarm eşiğini yükseltir, sınır artar", en: "Noise raises the alarm threshold and the limit rises" },
            },
          ],
          answer: 3,
          explain: {
            tr: "Ölçtük: gürültüsüz ölçümde %0,5'lik rijitlik kaybı her kayıtta yakalanıyor; %10 gürültüde ancak %2'lik kayıp. Ölçerin kalitesi algılanabilen hasarı belirler.",
            en: "We measured it: with noise-free measurements a 0.5% stiffness loss is caught on every record; with 10% noise only a 2% loss. The sensor's quality sets the damage that can be found.",
          },
        },
      ],
    },
    {
      id: "rx-experiments",
      title: { tr: "Eğitilmiş modellerle deneyler", en: "Experiments with the trained models" },
      intro: {
        tr: "Önce tahmin edin, sonra bölümün eğitilmiş modelleri bu sayfada çalışsın.",
        en: "Predict first, then let the chapter's trained models run on this page.",
      },
      read: { tab: "quake" },
      questions: [
        {
          id: "x-strong",
          kind: "model",
          q: {
            tr: "Doğrusal binanın dört modeli, eğitimdekinden güçlü 10 depremde (0,6–0,8 g) çalışıyor. Hangisinin hatası (NRMSE) en küçük olur?",
            en: "The linear building's four models run on 10 earthquakes stronger than any in training (0.6–0.8 g). Whose error (NRMSE) is the smallest?",
          },
          options: NAMES,
          answer: 0,
          run: async () => {
            const L = await lab();
            const set = Array.from({ length: 10 }, (_, i) => sample("strong", i, ELASTIC));
            const errs = KINDS.map((k) => set.reduce((s, r) => s + nrmse(predict(L.models.elastic[k], r.x), r.y), 0) / set.length);
            return { answer: argmin(errs), values: errs };
          },
          describe: (v) => ({
            tr: `NRMSE: aktivasyonsuz RNN ${f(v[0])}, tanh RNN ${f(v[1])}, GRU ${f(v[2])}, LSTM ${f(v[3])}.`,
            en: `NRMSE: linear RNN ${f(v[0], 3, false)}, tanh RNN ${f(v[1], 3, false)}, GRU ${f(v[2], 3, false)}, LSTM ${f(v[3], 3, false)}.`,
          }),
          tryIt: { tab: "quake" },
          explain: {
            tr: "Doğrusal RNN, doğrusal binanın ölçekleme davranışını yakalıyor. Tanh'lı ağlar eğitim aralığı dışına çıkınca daha büyük hata yapıyor. Elimizdeki hata ölçümü, bu artışın nedenini tek başına belirleyemez.",
            en: "The linear RNN captures the linear building's scaling behaviour. The networks with tanh make larger errors outside the training range. This error measurement alone cannot establish the cause.",
          },
        },
        {
          id: "x-residual",
          kind: "model",
          q: {
            tr: "Akan binada 17 numaralı depremden sonra bina kalıcı olarak ötelenir. Bu kalıcı ötelenmeyi hangi model en iyi bulur?",
            en: "On the yielding building, after earthquake 17 the building is left with a permanent drift. Which model finds this drift best?",
          },
          options: NAMES,
          answer: 2,
          run: async () => {
            const L = await lab();
            const s = sample("test", MAIN_RECORD, YIELDING);
            const truth = residual(s.y);
            const errs = KINDS.map((k) => Math.abs(residual(predict(L.models.yielding[k], s.x)) - truth));
            return { answer: argmin(errs), values: [truth, ...KINDS.map((k) => residual(predict(L.models.yielding[k], s.x)))] };
          },
          describe: (v) => ({
            tr: `Gerçek kalıcı ötelenme ${f(v[0], 2)} cm; aktivasyonsuz RNN ${f(v[1], 2)}, tanh RNN ${f(v[2], 2)}, GRU ${f(v[3], 2)}, LSTM ${f(v[4], 2)} cm.`,
            en: `True permanent drift ${f(v[0], 2, false)} cm; linear RNN ${f(v[1], 2, false)}, tanh RNN ${f(v[2], 2, false)}, GRU ${f(v[3], 2, false)}, LSTM ${f(v[4], 2, false)} cm.`,
          }),
          tryIt: { tab: "theory", section: "r-lstm" },
          explain: {
            tr: "Kalıcı ötelenme akma anında kazanılır ve kaydın sonuna kadar taşınmalıdır: uzun bir bellek. Kapılı hücreler bunu öğrenir; aktivasyonsuz RNN akmayı hiç gösteremez.",
            en: "The permanent drift is acquired at the moment of yielding and must be carried to the end of the record: a long memory. Gated cells learn it; the linear RNN cannot show yielding at all.",
          },
        },
        {
          id: "x-alarm",
          kind: "model",
          q: {
            tr: "Bina rijitliğinin %1'ini yitirdi; ölçümlerde %5 gürültü var. Aktivasyonsuz RNN'in alarmı 50 test depreminin kaçında çalar?",
            en: "The building lost 1% of its stiffness; the measurements carry 5% noise. On how many of 50 test earthquakes does the linear RNN's alarm go off?",
          },
          options: [
            { tr: "Hiçbirinde", en: "None" },
            { tr: "Birkaçında, en çok yarısında", en: "A few, at most half" },
            { tr: "Yarısından çoğunda", en: "More than half" },
            { tr: "Hepsinde", en: "All of them" },
          ],
          answer: 3,
          run: async () => {
            const L = await lab();
            const m = L.models.elastic.linear;
            const thr = percentile(alarmErrors(m, "val", 50, ELASTIC, 0.05), 99);
            const hits = alarmErrors(m, "test", 50, { ...ELASTIC, damage: 0.01 }, 0.05).filter((e) => e > thr).length;
            return { answer: hits === 0 ? 0 : hits <= 25 ? 1 : hits < 50 ? 2 : 3, values: [hits, thr] };
          },
          describe: ([hits, thr]) => ({
            tr: `Eşik ${f(thr, 3)}; alarm 50 kaydın ${hits} tanesinde çaldı.`,
            en: `Threshold ${f(thr, 3, false)}; the alarm went off on ${hits} of 50 records.`,
          }),
          tryIt: { tab: "theory", section: "r-read" },
          explain: {
            tr: "%1'lik rijitlik kaybı periyodu yalnızca %0,5 uzatır, ama 20 saniyelik kayıtta faz kayması birikir; model sağlam binayı o kadar iyi bilir ki bu küçük fark eşiği aşar.",
            en: "A 1% stiffness loss lengthens the period by only 0.5%, but over a 20-second record the phase shift piles up; the model knows the undamaged building so well that this small difference passes the threshold.",
          },
        },
        {
          id: "x-memory",
          kind: "model",
          q: {
            tr: "Doğrusal binanın dört modelinde, 17 numaralı kayıtta 10. saniyedeki çıktının 5 saniye önceki gizli duruma duyarlılığına bakıyoruz. Hangisinde en küçüktür?",
            en: "In the linear building's four models, look at how sensitive the output at second 10 of record 17 is to the hidden state 5 seconds earlier. In which is it the smallest?",
          },
          options: NAMES,
          answer: 3,
          run: async () => {
            const L = await lab();
            const s = sample("test", MAIN_RECORD, ELASTIC);
            const back = KINDS.map((k) => {
              const g = gradientThroughTime(L.models.elastic[k], s.x, 500).h;
              return Math.log10(g[250] / g[500]);
            });
            return { answer: argmin(back), values: back };
          },
          describe: (v) => ({
            tr: `log₁₀ oranı: aktivasyonsuz RNN ${f(v[0], 2)}, tanh RNN ${f(v[1], 2)}, GRU ${f(v[2], 2)}, LSTM ${f(v[3], 2)}.`,
            en: `log₁₀ ratio: linear RNN ${f(v[0], 2, false)}, tanh RNN ${f(v[1], 2, false)}, GRU ${f(v[2], 2, false)}, LSTM ${f(v[3], 2, false)}.`,
          }),
          tryIt: { tab: "theory", section: "r-bptt" },
          explain: {
            tr: "LSTM'in uzun belleği gizli durumda değil hücre durumundadır: h'ye bakınca geçmiş daha hızlı söner. Dördü de binanın kendi sönümüne yakın bir hızla unutur; bina gerçekten unutur.",
            en: "The LSTM's long memory lives in its cell state, not in its hidden state: looking at h, the past fades faster. All four forget at a rate close to the building's own damping; the building really forgets.",
          },
        },
        {
          id: "x-saturation",
          kind: "model",
          q: {
            tr: "Akan binanın LSTM'inde test kaydı 17 (0,32 g) aynı depremin 0,8 g'ye büyütülmüş hâliyle değiştirilirse, tanh girişlerinin doyma bölgesindeki (|a| > 2) payı ne olur?",
            en: "In the yielding building's LSTM, if test record 17 (0.32 g) is replaced by the same earthquake scaled up to 0.8 g, what happens to the share of tanh inputs in the flat zone (|a| > 2)?",
          },
          options: [
            { tr: "Azalır", en: "It falls" },
            { tr: "Aynı kalır", en: "It stays the same" },
            { tr: "Artar", en: "It grows" },
            { tr: "Sıfıra iner", en: "It drops to zero" },
          ],
          answer: 2,
          run: async () => {
            const L = await lab();
            const s = sample("test", MAIN_RECORD, YIELDING);
            const m = L.models.yielding.lstm;
            const share = (k: number) =>
              saturation(
                signalsOf(
                  m,
                  s.x.map((v) => v * k),
                ),
              ).tanhFlat;
            const now = share(1);
            const strong = share(0.8 / s.motion.pga);
            // half a percentage point either way counts as a change; less is "the same"
            const answer = strong === 0 && now > 0 ? 3 : strong > now + 0.005 ? 2 : strong < now - 0.005 ? 0 : 1;
            return { answer, values: [now, strong] };
          },
          describe: ([now, strong]) => ({
            tr: `|a| > 2 olan tanh girişlerinin payı: 0,32 g'de %${f(now * 100, 1)}, 0,8 g'de %${f(strong * 100, 1)}.`,
            en: `The share of tanh inputs beyond |a| > 2: ${f(now * 100, 1, false)}% at 0.32 g, ${f(strong * 100, 1, false)}% at 0.8 g.`,
          }),
          tryIt: { tab: "inside", section: "ri-sat" },
          explain: {
            tr: "Girdi büyüdükçe tanh'ın girişleri de büyür; düz bölgede çıkış artık büyümez. Akan binanın LSTM'inde pay 50 test kaydının 49'unda artar. Doğrusal binanın ağlarında ise girişler çoğunlukla 2'nin altında kalır; onların güçlü depremde tepeleri kaçırması, eğitim aralığının dışında hiç sınanmamış bir eğriden gelir. Aktivasyonsuz RNN'de tanh yoktur.",
            en: "As the input grows, so do the inputs of tanh; in the flat zone the output stops growing. In the yielding building's LSTM the share grows on 49 of the 50 test records. In the linear building's networks the inputs mostly stay below 2; their missing the peaks of strong earthquakes comes from a curve never tried outside the training range. The linear RNN has no tanh.",
          },
        },
      ],
    },
  ];
}
