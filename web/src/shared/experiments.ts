import type { Text } from "./chapters.ts";

const both = (tr: string, en = tr): Text => ({ tr, en });
const web = both("Tarayıcı", "Browser");
const saved = both("Kayıtlı eğitim", "Recorded run");
const train = both("Sıfırdan eğitim", "Fresh training");
const civil = both("İnşaat metinleri", "Civil engineering texts");
const signal = both("Sentetik ivme", "Synthetic acceleration");
const gpt = both("Hazır GPT", "Bundled GPT");
const attention = both("Hazır dikkat katmanı", "Bundled attention layer");
const text = both("Metin", "Text");
const map = both("SpaceNet + OSM");
const mnist = both("MNIST");
const input = both("Girdi", "Input");
const word = both("Kelime", "Word");
const head = both("Kafa", "Head");
const epoch = both("Tur", "Epoch");
const learningRate = both("Öğrenme oranı", "Learning rate");
const manual = both("Elle ayarlı", "Hand-set");
const freshExample = both("Örnek hesap", "Worked example");
const rnn = both("Hazır RNN modelleri", "Bundled RNN models");

export const experimentLabels = [both("Veri", "Data"), both("Model", "Model"), both("Çalışma", "Runtime"), both("Değiştir", "Change")];

type Description = [Text, Text, Text, Text];
type Catalog = Record<string, Record<string, Description>>;
const experiments: Catalog = {
  perceptron: {
    theory: [both("Mantık kapıları", "Logic gates"), manual, web, both("Ağırlık ve bias", "Weights and bias")],
    play: [both("Seçilen noktalar", "Selected points"), train, web, learningRate],
  },
  mlp: {
    theory: [
      both("XOR, eğriler ve görüntüler", "XOR, curves and images"),
      both("MLP örnekleri", "MLP examples"),
      web,
      both("Başlangıç ağırlıkları", "Initial weights"),
    ],
    play: [both("Sentetik noktalar", "Synthetic points"), train, web, both("Gizli katmanlar", "Hidden layers")],
  },
  cnn: {
    theory: [mnist, both("Hazır CNN", "Bundled CNN"), web, both("Filtre", "Filter")],
    infer: [both("MNIST / çizim", "MNIST / drawing"), both("Hazır CNN", "Bundled CNN"), web, input],
    train: [mnist, saved, both("TensorFlow.js"), learningRate],
  },
  yolo: {
    theory: [map, freshExample, web, both("Kutu", "Box")],
    detect: [
      both("SpaceNet / yükleme", "SpaceNet / upload"),
      both("Hazır YOLO", "Bundled YOLO"),
      both("ONNX Runtime Web"),
      both("Güven eşiği", "Confidence threshold"),
    ],
    train: [map, saved, both("Tarayıcıda izleme", "Browser replay"), epoch],
    outputs: [map, both("Eğitim kaydı + örnek hesap", "Recorded run + example"), web, both("Eşik", "Threshold")],
  },
  rnn: {
    theory: [signal, rnn, web, input],
    quake: [signal, rnn, web, both("Kayıt ve bina tipi", "Record and building type")],
    inside: [signal, rnn, web, both("Zaman adımı", "Time step")],
    train: [signal, train, web, learningRate],
  },
  embeddings: {
    theory: [civil, both("Hazır vektörler + BPE", "Bundled vectors + BPE"), web, word],
    tokenizer: [both("TR / EN"), both("Yerel BPE eğitimi", "Local BPE training"), web, text],
    space: [civil, both("Hazır vektörler", "Bundled vectors"), web, word],
    train: [civil, both("Yeni vektörler", "Fresh vectors"), web, both("Yöntem", "Method")],
    inside: [civil, both("Hazır word2vec + BPE", "Bundled word2vec + BPE"), web, word],
  },
  attention: {
    theory: [civil, both("Hazır ve canlı dikkat", "Bundled and live attention"), web, both("Sorgu", "Query")],
    attend: [civil, attention, web, both("Maskeli kelime", "Masked word")],
    senses: [civil, attention, web, word],
    train: [civil, both("Kayıt + yeni eğitim", "Replay + fresh training"), web, both("Kafa sayısı", "Head count")],
    inside: [civil, attention, web, head],
  },
  transformer: {
    theory: [
      both("Metin ve MNIST", "Text and MNIST"),
      both("Hazır GPT ve ViT", "Bundled GPT and ViT"),
      web,
      both("Mimari", "Architecture"),
    ],
    generate: [civil, gpt, web, both("Başlangıç metni", "Prompt")],
    chat: [civil, both("Temel GPT ve ince ayarlı modeller", "Base GPT and fine-tuned models"), web, both("Soru", "Question")],
    layers: [text, gpt, web, head],
    train: [
      both("Semboller / metin", "Symbols / text"),
      both("Canlı kopyalama + GPT kaydı", "Live copying + GPT replay"),
      web,
      both("Katman sayısı", "Layer count"),
    ],
    vit: [both("MNIST / çizim", "MNIST / drawing"), both("Hazır ViT", "Bundled ViT"), web, both("Rakam", "Digit")],
    inside: [text, gpt, web, head],
  },
  gpt: {
    theory: [
      both("2017 şeması ve örnek cümleler", "2017 blueprint & worked sentences"),
      both("Animasyonlu GPT dönüşümü", "Animated GPT morph"),
      web,
      both("Mimari adımı", "Morph step"),
    ],
    train: [
      both("İnşaat / kalıp / özel metin", "Civil / pattern / custom text"),
      both("Canlı Float64 mini-GPT", "Live Float64 mini-GPT"),
      web,
      both("Blok, kafa, Pre/Post-LN", "Blocks, heads, Pre/Post-LN"),
    ],
  },
  bert: {
    theory: [
      both("2017 şeması ve çift yönlü örnekler", "2017 blueprint & bidirectional pairs"),
      both("Animasyonlu BERT dönüşümü", "Animated BERT morph"),
      web,
      both("Mimari ve maske adımı", "Morph & masking step"),
    ],
    train: [
      both("Çift yönlü inşaat / sağ-bağlam / özel metin", "Bidirectional civil / right-ctx / custom text"),
      both("Canlı Float64 mini-BERT (MLM)", "Live Float64 mini-BERT (MLM)"),
      web,
      both("Blok, kafa, 80/10/10, sağ bağlam", "Blocks, heads, 80/10/10, right context"),
    ],
  },
  retrieval: {
    play: [
      both("Kurgu kayıtlar ve ders sözlüğü", "Fictional records and course glossary"),
      both("Arama, seçici ve GPT modelleri", "Search, selector and GPT models"),
      web,
      both("Soru ve kaynak", "Question and source"),
    ],
  },
};

export interface CnnContext {
  server: boolean;
  initial: boolean;
  source: "bundled" | "local" | "new" | "empty";
  running: boolean;
  reference: boolean;
}

/** CNN is the only chapter with a server backend and user checkpoints. */
export function experimentInfo(chapter: string, tab: string, cnn?: CnnContext): Description | null {
  const base = experiments[chapter]?.[tab];
  if (!base) return null;
  if (chapter !== "cnn" || !cnn) return base;
  const training = tab === "train";
  const source = {
    bundled: both("Hazır CNN", "Bundled CNN"),
    local: both("Kayıtlı yerel CNN", "Saved local CNN"),
    new: both("Yeni eğitimin CNN’i", "New run CNN"),
    empty: both("Ağırlık bekleniyor", "Awaiting weights"),
  }[cnn.source];
  const model = training
    ? cnn.running || cnn.source === "empty"
      ? train
      : cnn.reference
        ? both("PyTorch kaydı", "PyTorch replay")
        : source
    : cnn.initial
      ? both("İlk ağırlıklar", "Initial weights")
      : source;
  const runtime = cnn.server
    ? both("Yerel PyTorch", "Local PyTorch")
    : training && cnn.reference
      ? both("İzleme → TF.js ile eğitim", "Replay → TF.js training")
      : training
        ? both("TensorFlow.js")
        : web;
  return [base[0], model, runtime, base[3]];
}
