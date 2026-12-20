/**
 * The Coding tab of chapter 8: a walk through Transformer_Corpus.py and ViT_MNIST.py, rendered by lesson.js. The
 * excerpts are cut from the files when the page is built (bundled as text), so they never drift from the code. The
 * terminal outputs are real runs of the files on the course's laptop (the training on its GPU, an RTX 2060; the
 * reading commands with the page's own model, loaded from gpt_page.npz). The files need chapter 6's
 * Embeddings_Corpus.py and the corpus next to them, the ViT also chapter 3's SimpleCNN.py: all can be downloaded here,
 * and so can the page's model (made in the browser from the weights it runs).
 */
import PY from "../../../../Transformer_Corpus.py";
import PYV from "../../../../ViT_MNIST.py";
import PY6 from "../../../../Embeddings_Corpus.py";
import PY3 from "../../../../SimpleCNN.py";
import PYCHAT from "../../../tools/train_transformer_chat.py";
import { createLesson } from "../../shared/lesson.js";
import { h } from "../../shared/core.js";
import { loadCorpusFile } from "../../engines/text/corpus.ts";
import { corpusArchive } from "../embeddings/zip.ts";
import { npzOf } from "./npz.ts";
import { gptLab, int, nf, T } from "./lab.ts";

const R = String.raw;
const F = "Transformer_Corpus.py";
const FV = "ViT_MNIST.py";
const F6 = "Embeddings_Corpus.py";
const F3 = "SimpleCNN.py";
const FC = "web/tools/train_transformer_chat.py";
const NPZ = "gpt_page.npz";

const GPU_STEP = {
  tr: "Menüden **Çalışma zamanı → Çalışma zamanı türünü değiştir** ile **T4 GPU**'yu seçin: `train` GPU'da birkaç dakika, CPU'da yaklaşık bir saat sürer.",
  en: "From the menu, **Runtime → Change runtime type**, choose **T4 GPU**: `train` takes a few minutes on a GPU, about an hour on a CPU.",
};

// ---------------------------------------------------------------------- real outputs of the files
// (written by the runs of 2026-12-11; see the chapter's plan)
// OUT-BEGIN
const OUT: Record<string, string[]> = {
  tokens: [
    "$ python Transformer_Corpus.py tokens",
    "169 characters + 2000 merges + [DOC] and [?] = 2171 tokens",
    "first merges: ▁+k, ▁+b, a+r, i+r, e+r, ▁+d, i+n, a+n, ▁+y, e+n, ı+n, ▁+s, a+l, a+k, ı+r, i+l, m+e, ▁+g, a+y, e+k",
    "training text: 1,353,073 characters, 179,347 words, 432,506 tokens (2.41 per word)",
    "  'Kolonlar düşey yükleri temele aktarır.': K | ol | on | lar | ▁düşey | ▁yük | leri | ▁teme | le | ▁aktar | ır | .",
    "  \"C30 betonda fck = 30 MPa'dır.\": C | 3 | 0 | ▁beton | da | ▁f | c | k | ▁= | ▁3 | 0 | ▁MPa | ' | dır | .",
    "  'kolonlarımızdakiler': k | ol | on | lar | ım | ız | d | ak | iler",
  ],
  train: [
    "$ python Transformer_Corpus.py train",
    "432,506 training tokens, vocabulary 2,171, 1,071,232 parameters, 4000 steps on cuda",
    "  step     0  train     –  valid 7.696  (0 s)",
    "  step   100  train 6.913  valid 6.406  (3 s)",
    "  step   200  train 6.249  valid 5.830  (6 s)",
    "  step   300  train 5.583  valid 5.238  (9 s)",
    "  step   400  train 5.062  valid 4.788  (11 s)",
    "  step   500  train 4.642  valid 4.537  (13 s)",
    "  step   600  train 4.401  valid 4.396  (14 s)",
    "  step   700  train 4.248  valid 4.294  (16 s)",
    "  step   800  train 4.139  valid 4.234  (18 s)",
    "  step   900  train 4.037  valid 4.151  (20 s)",
    "  step  1000  train 3.959  valid 4.115  (23 s)",
    "  step  1100  train 3.867  valid 4.055  (25 s)",
    "  step  1200  train 3.807  valid 4.028  (27 s)",
    "  step  1300  train 3.754  valid 3.987  (30 s)",
    "  step  1400  train 3.697  valid 3.957  (32 s)",
    "  step  1500  train 3.653  valid 3.935  (34 s)",
    "  step  1600  train 3.614  valid 3.899  (36 s)",
    "  step  1700  train 3.576  valid 3.899  (38 s)",
    "  step  1800  train 3.533  valid 3.881  (40 s)",
    "  step  1900  train 3.500  valid 3.874  (42 s)",
    "  step  2000  train 3.473  valid 3.842  (44 s)",
    "  step  2100  train 3.448  valid 3.823  (46 s)",
    "  step  2200  train 3.426  valid 3.814  (48 s)",
    "  step  2300  train 3.386  valid 3.807  (50 s)",
    "  step  2400  train 3.365  valid 3.805  (53 s)",
    "  step  2500  train 3.347  valid 3.790  (55 s)",
    "  step  2600  train 3.321  valid 3.774  (57 s)",
    "  step  2700  train 3.283  valid 3.779  (59 s)",
    "  step  2800  train 3.273  valid 3.763  (62 s)",
    "  step  2900  train 3.270  valid 3.763  (64 s)",
    "  step  3000  train 3.238  valid 3.756  (66 s)",
    "  step  3100  train 3.219  valid 3.747  (68 s)",
    "  step  3200  train 3.210  valid 3.746  (71 s)",
    "  step  3300  train 3.185  valid 3.735  (74 s)",
    "  step  3400  train 3.180  valid 3.728  (77 s)",
    "  step  3500  train 3.157  valid 3.732  (79 s)",
    "  step  3600  train 3.146  valid 3.728  (82 s)",
    "  step  3700  train 3.142  valid 3.724  (84 s)",
    "  step  3800  train 3.144  valid 3.726  (86 s)",
    "  step  3900  train 3.122  valid 3.721  (88 s)",
    "  step  4000  train 3.119  valid 3.724  (90 s)",
    "kept step 3900; 16,384,000 tokens seen (38 times the training text)",
    "saved runs\\transformer\\gpt.pt",
    "test: loss 3.771, 1.726 bits per character",
  ],
  page: [
    "$ python Transformer_Corpus.py page gpt_page.npz",
    "saved runs\\transformer\\gpt.pt",
    "the page's model: test loss 3.765, 1.723 bits per character",
  ],
  generate: [
    '$ python Transformer_Corpus.py generate "Betonarme kirişlerde" --seed 1 --tokens 40',
    "Betonarme kirişlerde⟨ sehim, sehim sınırı sınırı, kesit rijitliğinden doğan sehimleriyle sehim, sehimlerine ulaşır. Elastiklastik sehim, kirişin sehimi azaldıkça gereken kuvvet de yeterince sehim⟩",
  ],
  generate0: [
    '$ python Transformer_Corpus.py generate "Kanalda akım" --temperature 0 --tokens 30',
    "Kanalda akım⟨, akımın akımın akımın akımın ne kadar kadar kadar kadar büyükse akım akım akımda akımda akımda akımda akım akım akımda⟩",
  ],
  generate_fck: [
    '$ python Transformer_Corpus.py generate "C30 betonda fck =" --seed 3 --tokens 7',
    "C30 betonda fck =⟨ 0,1088.⟩",
    "",
    '$ python Transformer_Corpus.py generate "C30 betonda fck =" --seed 4 --tokens 7',
    "C30 betonda fck =⟨ fyd = 0,0⟩",
    "",
    '$ python Transformer_Corpus.py generate "C30 betonda fck =" --seed 5 --tokens 7',
    "C30 betonda fck =⟨ 0,560,2⟩",
    "",
    '$ python Transformer_Corpus.py generate "C30 betonda fck =" --seed 6 --tokens 7',
    "C30 betonda fck =⟨ 3,8 MPa, beton için⟩",
  ],
  score: [
    '$ python Transformer_Corpus.py score "Kolonlar düşey yükleri temele aktarır."',
    "         token  GPT p   bits   trigram p   bits",
    "             K    0.0%  14.6       0.0%   20.3",
    "            ol    1.8%   5.8       1.7%    5.8",
    "            on   59.5%   0.7      57.9%    0.8",
    "           lar    2.6%   5.3       2.5%    5.3",
    "        ▁düşey    0.0%  11.5       0.0%   11.4",
    "          ▁yük    1.9%   5.7      30.7%    1.7",
    "          leri    5.7%   4.1       3.5%    4.8",
    "         ▁teme    0.0%  11.8       0.0%   14.2",
    "            le   89.5%   0.2      63.6%    0.7",
    "        ▁aktar    4.7%   4.4       1.5%    6.1",
    "            ır   45.8%   1.1      37.7%    1.4",
    "             .   24.5%   2.0      41.2%    1.3",
  ],
  ngram: [
    "$ python Transformer_Corpus.py ngram",
    "test: 129,382 tokens, 407,887 characters",
    "  unigram (frequency)    loss 6.717  3.074 bits per character",
    "  bigram                 loss 4.482  2.051 bits per character",
    "  trigram                loss 4.085  1.869 bits per character",
    "  GPT                    loss 3.765  1.723 bits per character",
  ],
  lens: [
    "$ python Transformer_Corpus.py lens",
    "token → the right next token | what the model would write after the token vectors, block 1, …",
    "         [DOC] → B            | [DOC]  #  #  #  #",
    "             B → eton         | B  B  eton  eton  eton",
    "          eton → arme         | eton  eton  arme  un  arme",
    "          arme → ▁bir         | arme  arme  arme  arme  arme",
    "          ▁bir → ▁kirişte     | ▁bir  ▁bir  ▁bir  ▁temel  ▁kolon",
    "      ▁kirişte → ▁çekme       | ▁kirişte  ▁kirişte  ▁kirişte  ▁eğilme  ▁eğilme",
    "        ▁çekme → ▁kuvvet      | ▁çekme  ▁çekme  ▁dayanımı  ▁donatı  ▁donatı",
    "       ▁kuvvet → ini          | ▁kuvvet  ▁kuvvet  ▁kuvvet  ini  ini",
    "           ini → ▁donatı      | ini  ini  ini  ▁taşıyan  ▁taşıyan",
    "       ▁donatı → ▁taşır       | ▁donatı  ▁donatı  ▁donatı  sı  sı",
    "        ▁taşır → .            | ▁taşır  ▁taşır  .  .  .",
    "             . →              | .  .  ↵↵  ↵↵  ▁B",
  ],
  heads: [
    "$ python Transformer_Corpus.py heads",
    "the mean weight a token gives to the token before it, to itself, to [DOC] at the start of the document; how far it looks on average (tokens)",
    "  block 1 head 1  before it 0.33  itself 0.08  [DOC] 0.02  distance 7.3",
    "  block 1 head 2  before it 0.14  itself 0.05  [DOC] 0.03  distance 14.3",
    "  block 1 head 3  before it 0.21  itself 0.10  [DOC] 0.02  distance 6.4",
    "  block 1 head 4  before it 0.60  itself 0.11  [DOC] 0.01  distance 3.1",
    "  block 2 head 1  before it 0.07  itself 0.04  [DOC] 0.02  distance 20.3",
    "  block 2 head 2  before it 0.09  itself 0.08  [DOC] 0.03  distance 12.0",
    "  block 2 head 3  before it 0.08  itself 0.06  [DOC] 0.05  distance 14.6",
    "  block 2 head 4  before it 0.07  itself 0.06  [DOC] 0.02  distance 19.2",
    "  block 3 head 1  before it 0.07  itself 0.08  [DOC] 0.04  distance 13.4",
    "  block 3 head 2  before it 0.06  itself 0.04  [DOC] 0.01  distance 21.0",
    "  block 3 head 3  before it 0.04  itself 0.05  [DOC] 0.05  distance 19.9",
    "  block 3 head 4  before it 0.06  itself 0.04  [DOC] 0.02  distance 20.4",
    "  block 4 head 1  before it 0.06  itself 0.04  [DOC] 0.05  distance 16.7",
    "  block 4 head 2  before it 0.08  itself 0.05  [DOC] 0.02  distance 13.3",
    "  block 4 head 3  before it 0.06  itself 0.04  [DOC] 0.02  distance 15.3",
    "  block 4 head 4  before it 0.04  itself 0.05  [DOC] 0.03  distance 23.9",
    "  spread evenly   before it 0.03  itself 0.04  [DOC] 0.03  distance 31.8",
    "random tokens written twice: loss on the first copy 13.67, on the second 13.73 (the model does not copy)",
  ],
  copy2: [
    "$ python Transformer_Corpus.py copy",
    "the copying toy: 24 symbols, a segment of 3–8 symbols written twice, 2 layer(s), 2 head(s)",
    "  step     0  loss on the repeat 3.186  right 4%",
    "  step    50  loss on the repeat 3.164  right 3%",
    "  step   100  loss on the repeat 3.125  right 9%",
    "  step   150  loss on the repeat 3.130  right 5%",
    "  step   200  loss on the repeat 3.112  right 8%",
    "  step   250  loss on the repeat 3.027  right 18%",
    "  step   300  loss on the repeat 3.044  right 10%",
    "  step   350  loss on the repeat 3.038  right 10%",
    "  step   400  loss on the repeat 2.932  right 16%",
    "  step   450  loss on the repeat 2.947  right 8%",
    "  step   500  loss on the repeat 2.810  right 17%",
    "  step   550  loss on the repeat 2.783  right 16%",
    "  step   600  loss on the repeat 2.824  right 11%",
    "  step   650  loss on the repeat 2.730  right 15%",
    "  step   700  loss on the repeat 2.558  right 15%",
    "  step   750  loss on the repeat 2.620  right 21%",
    "  step   800  loss on the repeat 2.598  right 18%",
    "  step   850  loss on the repeat 2.328  right 24%",
    "  step   900  loss on the repeat 2.370  right 25%",
    "  step   950  loss on the repeat 2.227  right 32%",
    "  step  1000  loss on the repeat 1.873  right 45%",
    "  step  1050  loss on the repeat 1.545  right 55%",
    "  step  1100  loss on the repeat 1.114  right 77%",
    "  step  1150  loss on the repeat 0.828  right 85%",
    "  step  1200  loss on the repeat 0.594  right 91%",
    "  step  1250  loss on the repeat 0.549  right 89%",
    "  step  1300  loss on the repeat 0.432  right 95%",
    "  step  1350  loss on the repeat 0.270  right 97%",
    "  step  1400  loss on the repeat 0.416  right 97%",
    "  step  1450  loss on the repeat 0.375  right 95%",
    "  step  1499  loss on the repeat 0.217  right 98%",
    "right on 90 % of the repeat from step 1200",
  ],
  copy1: [
    "$ python Transformer_Corpus.py copy --layers 1",
    "the copying toy: 24 symbols, a segment of 3–8 symbols written twice, 1 layer(s), 2 head(s)",
    "  step     0  loss on the repeat 3.173  right 7%",
    "  step    50  loss on the repeat 3.189  right 4%",
    "  step   100  loss on the repeat 3.159  right 10%",
    "  step   150  loss on the repeat 3.128  right 6%",
    "  step   200  loss on the repeat 3.146  right 11%",
    "  step   250  loss on the repeat 3.124  right 9%",
    "  step   300  loss on the repeat 3.105  right 11%",
    "  step   350  loss on the repeat 3.103  right 10%",
    "  step   400  loss on the repeat 3.099  right 8%",
    "  step   450  loss on the repeat 3.006  right 15%",
    "  step   500  loss on the repeat 2.996  right 17%",
    "  step   550  loss on the repeat 3.017  right 15%",
    "  step   600  loss on the repeat 2.935  right 15%",
    "  step   650  loss on the repeat 2.973  right 13%",
    "  step   700  loss on the repeat 2.863  right 13%",
    "  step   750  loss on the repeat 2.755  right 20%",
    "  step   800  loss on the repeat 2.755  right 22%",
    "  step   850  loss on the repeat 2.643  right 22%",
    "  step   900  loss on the repeat 2.516  right 27%",
    "  step   950  loss on the repeat 2.570  right 22%",
    "  step  1000  loss on the repeat 2.452  right 28%",
    "  step  1050  loss on the repeat 2.442  right 28%",
    "  step  1100  loss on the repeat 2.368  right 23%",
    "  step  1150  loss on the repeat 2.298  right 29%",
    "  step  1200  loss on the repeat 2.229  right 25%",
    "  step  1250  loss on the repeat 2.225  right 29%",
    "  step  1300  loss on the repeat 2.273  right 27%",
    "  step  1350  loss on the repeat 2.270  right 30%",
    "  step  1400  loss on the repeat 2.173  right 32%",
    "  step  1450  loss on the repeat 2.079  right 30%",
    "  step  1499  loss on the repeat 2.128  right 27%",
    "not right on 90 % of the repeat within 1500 steps: one layer cannot find the earlier copy and take the symbol after it",
  ],
  finetune: [
    "$ python Transformer_Corpus.py finetune",
    "     150 labelled sentences, probe   : test accuracy 36.8%",
    "     150 labelled sentences, finetune: test accuracy 37.7%",
    "     150 labelled sentences, scratch : test accuracy 14.6%",
    "    1500 labelled sentences, probe   : test accuracy 46.0%",
    "    1500 labelled sentences, finetune: test accuracy 47.8%",
    "    1500 labelled sentences, scratch : test accuracy 37.6%",
    "   13508 labelled sentences, probe   : test accuracy 49.0%",
    "   13508 labelled sentences, finetune: test accuracy 57.5%",
    "   13508 labelled sentences, scratch : test accuracy 54.6%",
  ],
  vit: [
    "$ python ViT_MNIST.py train",
    "training vit.pt …",
    "  step   500  validation 85.61%  (8 s)",
    "  step  1000  validation 90.48%  (17 s)",
    "  step  1500  validation 92.59%  (26 s)",
    "  step  2000  validation 93.48%  (34 s)",
    "  step  2500  validation 94.67%  (41 s)",
    "  step  3000  validation 95.55%  (50 s)",
    "  step  3500  validation 96.09%  (58 s)",
    "  step  4000  validation 96.50%  (66 s)",
    "  step  4500  validation 96.98%  (73 s)",
    "  step  5000  validation 97.15%  (84 s)",
    "  step  5500  validation 97.13%  (91 s)",
    "  step  6000  validation 97.31%  (98 s)",
    "vit: 205,066 parameters, 50,000 images; kept step 6000; validation 97.31%, test 96.97%",
  ],
  cnn: [
    "$ python ViT_MNIST.py train --model cnn",
    "training cnn.pt …",
    "  step   500  validation 98.18%  (3 s)",
    "  step  1000  validation 98.82%  (5 s)",
    "  step  1500  validation 98.96%  (7 s)",
    "  step  2000  validation 99.00%  (11 s)",
    "  step  2500  validation 99.26%  (14 s)",
    "  step  3000  validation 99.26%  (16 s)",
    "  step  3500  validation 99.38%  (19 s)",
    "  step  4000  validation 99.32%  (21 s)",
    "  step  4500  validation 99.38%  (24 s)",
    "  step  5000  validation 99.40%  (27 s)",
    "  step  5500  validation 99.38%  (29 s)",
    "  step  6000  validation 99.41%  (31 s)",
    "cnn: 582,218 parameters, 50,000 images; kept step 6000; validation 99.41%, test 99.50%",
  ],
  sizes: [
    "$ python ViT_MNIST.py sizes",
    "  images      ViT      CNN   (test accuracy)",
    "training vit_n-1000.pt …",
    "training cnn_n-1000.pt …",
    "   1,000   87.72%   97.62%",
    "training vit_n-5000.pt …",
    "training cnn_n-5000.pt …",
    "   5,000   94.42%   98.93%",
    "  50,000   96.97%   99.50%",
  ],
  look: ["$ python ViT_MNIST.py look", "saved runs\\vit\\look.png and runs\\vit\\positions.png"],
};
// OUT-END

// ---------------------------------------------------------------------- the files the code needs
/** when each file was last saved: a double click downloads it once */
const lastSaved = new Map<string, number>();

function save(name: string, data: BlobPart, type: string): void {
  const now = performance.now();
  if (now - (lastSaved.get(name) ?? -Infinity) < 1000) return;
  lastSaved.set(name, now);
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = h("a", { href: url, download: name, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A button that downloads a file the page has as text (a Python file). */
function textButton(name: string, text: string, status: HTMLElement): HTMLButtonElement {
  const b = h("button", {
    type: "button",
    class: "btn small run-download gc-file",
    "data-file": name,
    text: `⬇ ${name}`,
  }) as HTMLButtonElement;
  b.addEventListener("click", () => {
    save(name, text, "text/x-python");
    status.textContent = T({ tr: `${name} indirildi.`, en: `${name} downloaded.` });
  });
  return b;
}

/** A button that makes a file first (the corpus, the model), then downloads it. */
function madeButton(
  label: string,
  make: () => Promise<{ name: string; bytes: Uint8Array; done: string }>,
  status: HTMLElement,
  cls: string,
): HTMLButtonElement {
  const b = h("button", { type: "button", class: `btn small primary run-download ${cls}`, text: `⬇ ${label}` }) as HTMLButtonElement;
  b.addEventListener("click", async () => {
    b.disabled = true;
    status.textContent = T({ tr: "Hazırlanıyor…", en: "Preparing…" });
    try {
      const { name, bytes, done } = await make();
      save(name, bytes as BlobPart, "application/zip");
      status.textContent = done;
    } catch {
      status.textContent = T({ tr: "Dosya hazırlanamadı.", en: "The file could not be made." });
    } finally {
      b.disabled = false;
    }
  });
  return b;
}

const corpusZip = async () => {
  const file = await loadCorpusFile();
  const bytes = corpusArchive(file);
  return {
    name: "corpus.zip",
    bytes,
    done: T({
      tr: `corpus.zip: ${int(file.docs.length)} belge ve README, ${nf(bytes.length / 1e6, 1)} MB`,
      en: `corpus.zip: ${int(file.docs.length)} documents and a README, ${nf(bytes.length / 1e6, 1)} MB`,
    }),
  };
};

const pageModel = async () => {
  const { gpt } = await gptLab();
  const bytes = npzOf(gpt.w, gpt.tok);
  return {
    name: NPZ,
    bytes,
    done: T({
      tr: `${NPZ}: sayfanın modeli, ${nf(bytes.length / 1e6, 1)} MB`,
      en: `${NPZ}: the page's model, ${nf(bytes.length / 1e6, 1)} MB`,
    }),
  };
};

const widgets = {
  files: (): HTMLElement => {
    const status = h("span", { class: "ec-zip-status gc-status", role: "status" });
    return h(
      "div",
      { class: "run-actions ec-zip" },
      textButton(F6, PY6, status),
      madeButton(T({ tr: "corpus.zip dosyasını indir", en: "Download corpus.zip" }), corpusZip, status, "gc-zip-button"),
      status,
    );
  },
  model: (): HTMLElement => {
    const status = h("span", { class: "ec-zip-status gc-status", role: "status" });
    return h(
      "div",
      { class: "run-actions ec-zip" },
      madeButton(T({ tr: `${NPZ} dosyasını indir`, en: `Download ${NPZ}` }), pageModel, status, "gc-npz-button"),
      status,
    );
  },
  vitFiles: (): HTMLElement => {
    const status = h("span", { class: "ec-zip-status gc-status", role: "status" });
    return h(
      "div",
      { class: "run-actions ec-zip" },
      textButton(F, PY, status),
      textButton(F6, PY6, status),
      textButton(F3, PY3, status),
      status,
    );
  },
};

// ---------------------------------------------------------------------- the steps
const CODE = [
  {
    id: "gc-plan",
    title: { tr: "Ne yazacağız?", en: "What will we write?" },
    blocks: [
      {
        p: {
          tr: R`<code>${F}</code> 6. bölümün derlemini bu kez akan metin olarak okur ve küçük bir GPT eğitir: dört Transformer bloğu üst üste, her biri 7. bölümün dikkatini nedensel maskeyle kullanır. Sonra model yazar, ölçülür ve içi okunur. Derlemi okumak, rastgele sayılar ve BPE algoritması için <code>${F6}</code>'yi içe aktarır. <code>${FV}</code> aynı bloğu maskesiz kullanarak rakam tanıyan bir ViT kurar. <code>${F}</code>'nin kısımları:`,
          en: R`<code>${F}</code> reads chapter 6's corpus, this time as running text, and trains a small GPT: four Transformer blocks on top of each other, each using chapter 7's attention with a causal mask. Then the model writes, is measured and read from the inside. For reading the corpus, the random numbers and the BPE algorithm it imports <code>${F6}</code>. <code>${FV}</code> uses the same block without the mask to build a ViT that reads digits. The parts of <code>${F}</code>:`,
        },
      },
      {
        list: [
          {
            tr: R`<b>Token'lar:</b> 6. bölümün BPE'si ham metinde, GPT-2'ninkine benzer bir yolla.`,
            en: R`<b>Tokens:</b> chapter 6's BPE on the raw text, much as GPT-2 does it.`,
          },
          {
            tr: R`<b>Model:</b> <code>Block</code> ve <code>GPT</code>: dikkat, ileri beslemeli ağ, artık bağlantılar, katman normalizasyonu.`,
            en: R`<b>The model:</b> <code>Block</code> and <code>GPT</code>: attention, the feed-forward network, residual connections, layer normalisation.`,
          },
          {
            tr: R`<b>Eğitim:</b> AdamW, ısınma ve kosinüs; en iyi adım saklanır.`,
            en: R`<b>Training:</b> AdamW, warm-up and a cosine; the best step is kept.`,
          },
          {
            tr: R`<b>Yazmak:</b> sıcaklık, top-k, top-p; bir metnin her token'ının olasılığı.`,
            en: R`<b>Writing:</b> temperature, top-k, top-p; the probability of every token of a text.`,
          },
          { tr: R`<b>Saymak:</b> aynı token'larda n-gram modelleri.`, en: R`<b>Counting:</b> n-gram models on the same tokens.` },
          {
            tr: R`<b>Okumak:</b> logit lens, kafaların ortalamaları, kopyalama sınavı ve iki katmanın neden gerektiğini gösteren oyuncak.`,
            en: R`<b>Reading:</b> the logit lens, the heads' averages, the copy test and the toy that shows why two layers are needed.`,
          },
          {
            tr: R`<b>Ön eğitim ve ince ayar:</b> bir cümlenin dalı. Son olarak ★★ aynısı Hugging Face'in Türkçe BERT'iyle.`,
            en: R`<b>Pretraining and fine-tuning:</b> a sentence's branch. Last, ★★ the same with Hugging Face's Turkish BERT.`,
          },
        ],
        ordered: true,
      },
      {
        table: {
          head: [
            { tr: "Komut", en: "Command" },
            { tr: "Ne yapar", en: "What it does" },
          ],
          rows: [
            ["<code>tokens</code>", { tr: "BPE'nin parçaları, kelime başına token", en: "the pieces of BPE, tokens per word" }],
            [
              "<code>train</code>",
              {
                tr: "GPT'yi eğitir (GPU'da dakikalar, CPU'da yaklaşık bir saat)",
                en: "trains the GPT (minutes on a GPU, about an hour on a CPU)",
              },
            ],
            [`<code>page ${NPZ}</code>`, { tr: "eğitmeden: sayfanın modeli", en: "without training: the page's model" }],
            [
              '<code>generate "…"</code>',
              {
                tr: "bir metni sürdürür (<code>--temperature</code>, <code>--top-k</code>, <code>--top-p</code>, <code>--seed</code>)",
                en: "continues a text (<code>--temperature</code>, <code>--top-k</code>, <code>--top-p</code>, <code>--seed</code>)",
              },
            ],
            [
              '<code>score "…"</code>',
              { tr: "her token'ın olasılığı: GPT ve üçlü sayım modeli", en: "every token's probability: the GPT and the trigram model" },
            ],
            [
              "<code>ngram</code>",
              { tr: "sayım modelleri ve GPT, test belgelerinde", en: "the counting models and the GPT, on the test documents" },
            ],
            ['<code>lens "…"</code>', { tr: "her bloktan sonra modelin tahmini", en: "the model's guess after every block" }],
            ["<code>heads</code>", { tr: "kafaların ortalamaları; model kopyalıyor mu?", en: "the heads' averages; does the model copy?" }],
            [
              "<code>copy</code>, <code>copy --layers 1</code>",
              { tr: "kopyalama oyuncağı: iki katman ve bir katman", en: "the copying toy: two layers and one" },
            ],
            [
              "<code>finetune</code>",
              { tr: "cümlenin dalı: ön eğitimli ve sıfırdan", en: "a sentence's branch: pretrained and from scratch" },
            ],
            ["<code>hf</code>", { tr: "★★ aynı soru, bir Türkçe BERT'le", en: "★★ the same question, with a Turkish BERT" }],
          ],
        },
      },
      {
        p: {
          tr: R`Üç dosya yan yana olmalı: <code>${F}</code>, <code>${F6}</code> ve derlem (<code>corpus/</code> klasörü ya da <code>corpus.zip</code>; dosya onu ilk çalıştırmada açar). Proje klasörünüz varsa hazırdır; yoksa buradan indirin.`,
          en: R`Three files must sit side by side: <code>${F}</code>, <code>${F6}</code> and the corpus (the folder <code>corpus/</code> or <code>corpus.zip</code>; the file unpacks it on its first run). If you have the project folder, it is ready; if not, download them here.`,
        },
      },
      { widget: "files" },
      {
        run: {
          file: F,
          text: PY,
          packages: "torch numpy",
          args: "tokens",
          writefile: true,
          colabStep: {
            tr: `${GPU_STEP.tr} Yukarıdaki düğmelerle **${F6}** ve **corpus.zip**'i indirip Colab'da sol kenardaki **Dosyalar** simgesine (📁) sürükleyin.`,
            en: `${GPU_STEP.en} Download **${F6}** and **corpus.zip** with the buttons above and drag them onto the **Files** icon (📁) on Colab's left edge.`,
          },
          colab: {
            tr: "Colab'da PyTorch ve NumPy hazırdır; `hf` adımı için önce `!pip install transformers` çalıştırın. Sonuçlar `runs/` klasörüne yazılır ve oturum kapanınca silinir; yüklediğiniz dosyalar da.",
            en: "Colab already has PyTorch and NumPy; for the `hf` step run `!pip install transformers` first. The results are written to the `runs/` folder and deleted when the session ends; so are the files you uploaded.",
          },
          install: {
            tr: `${F6} ve corpus.zip'i de aynı klasöre koyun. NVIDIA ekran kartınız varsa PyTorch'un CUDA'lı sürümünü pytorch.org'daki komutla kurun; yoksa \`train\` yerine aşağıdaki \`page\` adımını kullanın. \`hf\` için: \`.venv\\Scripts\\python.exe -m pip install transformers\`.`,
            en: `Put ${F6} and corpus.zip in the same folder too. If you have an NVIDIA graphics card, install PyTorch's CUDA build with the command on pytorch.org; if not, use the \`page\` step below instead of \`train\`. For \`hf\`: \`.venv\\Scripts\\python.exe -m pip install transformers\`.`,
          },
          extra: {
            tr: "Hangi yolu seçerseniz seçin üç dosya yan yana olmalı. `tokens` birkaç saniye sürer; `train` GPU'da birkaç dakika, CPU'da yaklaşık bir saat.",
            en: "Whichever way you choose, the three files must sit side by side. `tokens` takes seconds; `train` a few minutes on a GPU, about an hour on a CPU.",
          },
        },
      },
      { links: [{ tab: "theory", section: "gt-intro" }, { tab: "inside" }] },
    ],
  },
  {
    id: "gc-settings",
    title: { tr: "Ayarlar: bir sözlük", en: "Settings: a dictionary" },
    blocks: [
      {
        p: {
          tr: R`Ayarlar 7. bölümdeki gibi tek bir sözlükte; <code>settings(**changes)</code> yalnızca değişenleri alır, bilinmeyen bir adı ya da çalışamayacak bir değeri bir mesajla durdurur. Komut satırındaki her seçenek bu sözlüğün bir anahtarıdır: <code>train --layers 2 --positions learned</code>.`,
          en: R`As in chapter 7 the settings are one dictionary; <code>settings(**changes)</code> takes only what changes and stops with a message on an unknown name or a value that cannot work. Every command-line option is a key of this dictionary: <code>train --layers 2 --positions learned</code>.`,
        },
      },
      {
        file: {
          source: F,
          from: "#--------------- Settings",
          to: "#----------------------------------------#",
          notes: [
            {
              at: '"scale": True,',
              text: {
                tr: "Sinüsler −1 ile 1 arasında, token vektörleri 0,02 ölçeğinde başlar: √128 ≈ 11,3 ile çarpılmasa konumlar token'ları bastırır. √d olmadan model 1,96 bit/karakterde kalıyor (Bölüm 9 GPT Eğitim sekmesindeki tablo).",
                en: "The sines lie between −1 and 1, the token vectors start at a scale of 0.02: without the factor √128 ≈ 11.3 the positions drown the tokens. Without √d the model stays at 1.96 bits per character (the table in Chapter 9 GPT's Training tab).",
              },
            },
            {
              at: '"causal": True,',
              text: {
                tr: `${FV} aynı bloğu \`causal=False\` ile kullanır: her yama bütün yamaları görür.`,
                en: `${FV} uses the same block with \`causal=False\`: every patch sees every patch.`,
              },
            },
            {
              at: '"tied": True,',
              text: {
                tr: "Çıkış katmanı token vektörlerini yeniden kullanır (GPT-2): 2.171 × 128 = 277.888 parametre daha az. Kopyalama oyuncağı kendi matrisini ister (aşağıda).",
                en: "The output layer reuses the token vectors (GPT-2): 2,171 × 128 = 277,888 parameters fewer. The copying toy needs a matrix of its own (below).",
              },
            },
            {
              at: '"dropout": 0.1,',
              text: {
                tr: "Yalnızca eğitimde; ölçerken ve yazarken `evaluating` onu kapatır.",
                en: "Only in training; `evaluating` switches it off for measuring and writing.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`12. haftanın Python köşesi sözlükler: bu dosyada başka iki kullanımı da var. Modelin ileri geçişi bir <code>keep</code> sözlüğü alabilir ve dikkat haritalarını içine koyar (<code>keep.setdefault("maps", []).append(A)</code>): fonksiyonun dönüşünü değiştirmeden ara sonuçları toplamanın yolu. İnce ayarda öğrenme oranı bir sözlükten seçilir: <code>{"probe": 3e-3, "finetune": 3e-4, "scratch": 1e-3}[mode]</code>.`,
          en: R`Week 12's Python corner is dictionaries: this file uses them in two more ways. The model's forward pass can take a <code>keep</code> dictionary and puts the attention maps into it (<code>keep.setdefault("maps", []).append(A)</code>): a way to collect what happens inside without changing what the function returns. In fine-tuning the step size is chosen from a dictionary: <code>{"probe": 3e-3, "finetune": 3e-4, "scratch": 1e-3}[mode]</code>.`,
        },
      },
      { links: [{ tab: "inside" }] },
    ],
  },
  {
    id: "gc-tokens",
    title: { tr: "Token'lar: ham metinde BPE", en: "Tokens: BPE on the raw text" },
    blocks: [
      {
        p: {
          tr: R`6. bölüm BPE'yi küçük harfli kelimelerde, kelime sonuna <code>&lt;/w&gt;</code> koyarak çalıştırmıştı. Yazan bir model metni olduğu gibi görmeli: büyük harfler, noktalama, sayılar, satır sonları. GPT-2'nin yolu: önce metin kaba parçalara (ön-token'lara) bölünür, BPE bu parçaların içinde birleştirir. Bir kelimenin önündeki boşluk ona yapışır ve ▁ ile gösterilir.`,
          en: R`Chapter 6 ran BPE on lower-case words with <code>&lt;/w&gt;</code> at their ends. A model that writes must see the text as it is: capitals, punctuation, numbers, line breaks. GPT-2's way: first the text is cut into rough pieces (pre-tokens), and BPE merges inside them. The space in front of a word sticks to it, shown as ▁.`,
        },
      },
      {
        file: {
          source: F,
          from: "def pretokens(text):",
          to: "    return out",
          notes: [
            {
              at: "lead, i = SPACE, i + 1",
              text: {
                tr: 'Tek bir boşluk sonraki parçaya katılır: " kiriş" → `▁kiriş`. 6. bölümde kelimenin sonuna `</w>` konuyordu; burada başı işaretli.',
                en: 'A single space joins the next piece: " kiriş" → `▁kiriş`. In chapter 6 a word got `</w>` at its end; here its start is marked.',
              },
            },
            {
              at: 'if k in "LOB":',
              text: {
                tr: 'Harfler, diğer işaretler ve satır sonları dizi olarak kalır; rakamlar (N) tek tek: "30" iki token. Birleştirmeler bu sınırları hiç aşmaz.',
                en: 'Letters, other characters and line breaks stay together as runs; digits (N) one by one: "30" is two tokens. Merges never cross these borders.',
              },
            },
          ],
        },
      },
      {
        file: {
          source: F,
          from: "    def split(self, pre):",
          to: "        return hit",
          notes: [
            {
              at: "ranks = [self.rank.get(p, math.inf) for p in zip(s, s[1:])]",
              text: {
                tr: "Komşu çiftlerden eğitimde önce öğrenilmiş olan önce birleşir: yeni bir metin, eğitimdeki sırayla parçalanır.",
                en: "Of the neighbouring pairs, the one learned first in training is merged first: a new text is cut in the order of training.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "tokens" },
      {
        p: {
          tr: R`Sözlük 169 karakter, 2.000 birleşik parça ve iki özel token: 2.171. İlk birleştirmeler boşlukla sık harfler (▁k, ▁b) ve Türkçenin hece parçaları (ar, ir, er). Eğitim metni 432.506 token, kelime başına 2,41. Büyük harf korunur: cümle başındaki “Kolonlar” parçalara bölünür (K | ol | on | lar), cümle içindeki “▁düşey” tek token. Rakamlar tek tek: “30” iki token. Sözlükte olmayan kelime yoktur: “kolonlarımızdakiler” dokuz parçaya bölünür.`,
          en: R`The vocabulary is 169 characters, 2,000 merged pieces and two special tokens: 2,171. The first merges are frequent letters with a space (▁k, ▁b) and Turkish syllable pieces (ar, ir, er). The training text is 432,506 tokens, 2.41 per word. Capitals are kept: “Kolonlar” at the start of a sentence is cut into pieces (K | ol | on | lar), “▁düşey” inside it is one token. Digits one by one: “30” is two tokens. No word is unknown: “kolonlarımızdakiler” is cut into nine pieces.`,
        },
      },
      { links: [{ tab: "theory", section: "gt-tokens" }] },
    ],
  },
  {
    id: "gc-model",
    title: { tr: "Model: Block ve GPT", en: "The model: Block and GPT" },
    blocks: [
      {
        p: {
          tr: R`Bir blok iki alt katman: dikkat ve ileri beslemeli ağ. Her biri akışa (residual stream) hesapladığını ekler; normalizasyon alt katmandan önce uygulanır (GPT-2). Akışın kendisi hiç normalize edilmez.`,
          en: R`A block is two sub-layers: attention and the feed-forward network. Each adds what it computes to the stream (the residual stream); normalisation is applied before the sub-layer (GPT-2). The stream itself is never normalised.`,
        },
      },
      {
        file: {
          source: F,
          from: "class Block(nn.Module):",
          to: "        return r * x + sub(norm(x) if norm is not None else x)",
          notes: [
            {
              at: 'self.qkv = nn.Linear(d, 3 * d, dtype=dtype) if s["attention"] else None',
              text: {
                tr: "Q, K ve V tek bir matrisle: 128 sayıdan 384 sayı, sonra üçe bölünür.",
                en: "Q, K and V with one matrix: 384 numbers from 128, then cut in three.",
              },
            },
            {
              at: 'y = F.scaled_dot_product_attention(q, k, v, is_causal=self.s["causal"],',
              text: {
                tr: "PyTorch'un birleşik dikkat hesabı: softmax(QKᵀ/√d_h + M)V tek adımda; aynı sayılar, daha hızlı. Ağırlıkları görmek gerekince (`keep`) aşağıdaki açık yol çalışır.",
                en: "PyTorch's fused attention: softmax(QKᵀ/√d_h + M)V in one step; the same numbers, faster. When the weights are wanted (`keep`), the open path below runs.",
              },
            },
            {
              at: "future = torch.ones(L, L, dtype=torch.bool, device=x.device).triu(1)",
              text: {
                tr: "Nedensel maske: köşegenin üstü, yani gelecek, −∞; softmax onlara 0 verir.",
                en: "The causal mask: above the diagonal, the future, is −∞; softmax gives it 0.",
              },
            },
            {
              at: 'return self.drop(self.down(F.gelu(self.up(x), approximate="tanh")))',
              text: {
                tr: "İleri beslemeli ağ her token'da ayrı çalışır: 128 → 512 → 128, arada GELU (GPT-2'nin tanh yaklaşımı).",
                en: "The feed-forward network works on every token alone: 128 → 512 → 128, with GELU between (GPT-2's tanh approximation).",
              },
            },
            {
              at: 'if self.s["norm"] == "post":',
              text: {
                tr: "2017'nin düzeni: önce topla, sonra normalize et. Bu ayarla model aynı öğrenme oranıyla öğrenemedi (2,99 bit/karakter).",
                en: "The 2017 layout: add first, then normalise. With it the model did not learn at the same step size (2.99 bits per character).",
              },
            },
          ],
        },
      },
      {
        file: {
          source: F,
          from: "class GPT(nn.Module):",
          to: "        return z @ self.tokens.T if self.head is None else self.head(z)",
          notes: [
            {
              at: 'self.register_buffer("positions", torch.tensor(P, dtype=dtype))',
              text: {
                tr: "Sinüsler öğrenilmez: bir tampon (buffer) olarak modelle birlikte saklanır.",
                en: "The sines are not learned: they are kept with the model as a buffer.",
              },
            },
            {
              at: 'z = self.tokens[x] * (math.sqrt(self.s["dim"]) if self.s["scale"] else 1.0) + self.positions[:L]',
              text: {
                tr: "Akışın başı: token vektörü × √128, artı konum kodu.",
                en: "The start of the stream: the token vector × √128, plus the position code.",
              },
            },
            {
              at: "        return z @ self.tokens.T if self.head is None else self.head(z)",
              text: {
                tr: "Bağlı çıkış: her token'ın skoru, akışın onun vektörüyle iç çarpımı.",
                en: "The tied output: every token's score is the stream's dot product with its vector.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`İlk ağırlıklar mulberry32'den çekilir (<code>init_weights</code>): sayfa aynı tohumla aynı sayıları kurar. Bu yüzden Bölüm 9 (GPT) Eğitim sekmesindeki oyuncak ve sayfanın birim testlerindeki küçük GPT'ler PyTorch'la adım adım aynı eğitilir. Bölümün modelinin parametreleri: token vektörleri 2.171 × 128 = 277.888, her blok 198.272, son normalizasyon 256; toplam 1.071.232.`,
          en: R`The first weights are drawn from mulberry32 (<code>init_weights</code>): the page builds the same numbers from the same seed. This is why the toy in Chapter 9 (GPT)'s Training tab and the small GPTs of the page's unit tests train step for step as in PyTorch. The chapter model's parameters: token vectors 2,171 × 128 = 277,888, each block 198,272, the last normalisation 256; 1,071,232 in all.`,
        },
      },
      { links: [{ tab: "theory", section: "gt-block" }, { tab: "inside" }, { tab: "math", section: "gm-ln" }] },
    ],
  },
  {
    id: "gc-train",
    title: { tr: "Eğitim: AdamW, ısınma ve kosinüs", en: "Training: AdamW, warm-up and a cosine" },
    blocks: [
      {
        file: {
          source: F,
          from: "def lr_at(step, s):",
          to: "    return torch.tensor(x), torch.tensor(y)",
          notes: [
            {
              at: "starts = np.floor(rand.uniform(n) * (len(src) - context)).astype(np.int64)",
              text: {
                tr: "Eğitim metninin rastgele yerlerinden 128 token'lık pencereler; hedef bir token sonrası.",
                en: "Windows of 128 tokens from random places of the training text; the target is one token later.",
              },
            },
          ],
        },
      },
      {
        file: {
          source: F,
          from: "def optimizer(model, s):",
          to: '    return torch.optim.AdamW(groups, lr=s["lr"], betas=BETAS)',
          notes: [
            {
              at: "decay = [p for p in model.parameters() if p.requires_grad and p.dim() >= 2]",
              text: {
                tr: "Ağırlık sönümü yalnızca matrislere; biaslar ve normalizasyonun sayıları serbest (GPT-2'nin yolu).",
                en: "Weight decay only on the matrices; biases and the normalisations' numbers stay free (GPT-2's way).",
              },
            },
          ],
        },
      },
      {
        file: {
          source: F,
          from: '    for step in range(s["steps"] + 1):',
          to: "        seen += x.numel()",
          notes: [
            {
              at: "best = (score, step, copy.deepcopy(model.state_dict()))",
              text: {
                tr: "Doğrulama kaybı en düşük adımın ağırlıkları saklanır.",
                en: "The weights of the step with the lowest validation loss are kept.",
              },
            },
            {
              at: "loss = F.cross_entropy(z.reshape(-1, V), y.reshape(-1).to(device))",
              text: {
                tr: "Pencerenin her konumu bir örnek: nedensel maske sayesinde 32 × 128 = 4.096 tahmin tek geçişte.",
                en: "Every place of a window is an example: thanks to the causal mask, 32 × 128 = 4,096 predictions in one pass.",
              },
            },
            {
              at: "torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)",
              text: {
                tr: "Türevlerin toplam boyu 1'i geçerse küçültülür: tek bir kötü pencere modeli savuramaz.",
                en: "If the gradients' total length is above 1 it is scaled down: one bad window cannot throw the model off.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "train" },
      {
        p: {
          tr: R`RTX 2060'ta bir buçuk dakika: 4.000 adımda 16,4 milyon token, eğitim metninin 38 katı. Doğrulama kaybı 7,70'ten başlıyor (2.171 token arasında eşit tahminin kaybı ln 2.171 ≈ 7,68) ve 3,72'ye iniyor; eğitim kaybı (3,12) onun altında: model eğitim metnini daha iyi tanıyor. Sayfanın modeli aynı ayarlarla daha önceki bir çalıştırmadan; onun test kaybı 3,765, bu çalıştırmanınki 3,771. GPU'da iki eğitim birebir aynı sonucu vermez: paralel toplamaların sırası her seferinde biraz değişir ve küçük farklar 4.000 adımda büyür. CPU'da adım başına yaklaşık bir saniye: 4.000 adım bir saat dolayında.`,
          en: R`A minute and a half on an RTX 2060: 16.4 million tokens in 4,000 steps, 38 times the training text. The validation loss starts at 7.70 (the loss of an equal guess among 2,171 tokens is ln 2,171 ≈ 7.68) and falls to 3.72; the training loss (3.12) is below it: the model knows the training text better. The page's model comes from an earlier run with the same settings; its test loss is 3.765, this run's 3.771. Two trainings on a GPU do not give exactly the same result: the order of the parallel sums changes a little every time, and small differences grow over 4,000 steps. On a CPU a step takes about a second: 4,000 steps about an hour.`,
        },
      },
      { h: { tr: "Eğitmeden: sayfanın modeli", en: "Without training: the page's model" } },
      {
        p: {
          tr: R`GPU'nuz yoksa sayfanın çalıştırdığı modeli indirin. Dosyayı tarayıcı, sayfadaki ağırlıklardan yapar: her ağırlık bir NumPy dizisi (<code>.npz</code>), yanında modelin token'ları. <code>page</code> komutu onu <code>runs/transformer/gpt.pt</code> olarak kaydeder; sonraki bütün komutlar onu kullanır.`,
          en: R`If you have no GPU, download the model the page runs. The browser makes the file from the page's weights: each weight a NumPy array (<code>.npz</code>), with the model's tokens next to them. The <code>page</code> command saves it as <code>runs/transformer/gpt.pt</code>; every later command uses it.`,
        },
      },
      { widget: "model" },
      {
        file: {
          source: F,
          from: 'def from_page(docs, path, device="cpu"):',
          to: "    print(f\"the page's model: test loss",
          notes: [
            {
              at: "with np.load(path) as page:",
              text: {
                tr: "Her ağırlığın adı ve biçimi PyTorch'un `state_dict`'indeki gibi; token'lar da derlemden yeniden öğrenilenlerle karşılaştırılır. Uymayan ya da bozuk bir dosya bir mesajla durur.",
                en: "Every weight's name and shape are those of PyTorch's `state_dict`; the tokens are compared with the ones learned again from the corpus. A file that does not fit, or a broken one, stops with a message.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "page" },
      {
        p: {
          tr: R`Sayfanın modelinin sayıları 8 bitle saklandı; test kaybı yine de 3,765. Aşağıdaki çıktıların hepsi bu modelle alındı: sayfadakilerle aynı.`,
          en: R`The page's model keeps its numbers in 8 bits; its test loss is still 3.765. All the outputs below were made with this model: the same as on the page.`,
        },
      },
      {
        links: [
          { tab: "math", section: "gm-train" },
          { tab: "theory", section: "gt-pretrain" },
        ],
      },
    ],
  },
  {
    id: "gc-generate",
    title: { tr: "Yazmak: sıcaklık, top-k, top-p", en: "Writing: temperature, top-k, top-p" },
    blocks: [
      {
        file: {
          source: F,
          from: "def next_token(scores, rand, temperature=1.0, top_k=0, top_p=1.0):",
          to: '    return int(order[min(int(np.searchsorted(c, u, side="right")), len(order) - 1)])',
          notes: [
            {
              at: "return int(np.argmax(z))",
              text: { tr: "Sıcaklık 0: hep en olası token (açgözlü seçim).", en: "Temperature 0: always the most likely token (greedy)." },
            },
            {
              at: 'order = np.argsort(-z, kind="stable")',
              text: {
                tr: "Skorlar büyükten küçüğe; eşitlikte küçük numara önce. Sayfa da böyle sıralar.",
                en: "The scores from high to low; on a tie the smaller number first. The page sorts the same way.",
              },
            },
            {
              at: "c = np.cumsum(w)",
              text: {
                tr: "Olasılıklar normalize edilmeden, birikimli toplamla: sayfa da tek tek toplar, böylece aynı rastgele sayı aynı token'ı seçer.",
                en: "The probabilities are not normalised; a running sum is enough: the page adds them one by one too, so the same random number picks the same token.",
              },
            },
            {
              at: 'm = int(np.searchsorted(c, top_p * c[-1], side="left")) + 1',
              text: {
                tr: "Top-p: olasılıkları toplamı p'ye ulaşan ilk token'lar kalır.",
                en: "Top-p: the first tokens whose probabilities add up to p stay.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "generate" },
      {
        p: {
          tr: R`Bölüm 9 (GPT) Üretim sekmesinin ilk ayarları (başlangıç “Betonarme kirişlerde”, sıcaklık 0,8, top-k 40, tohum 1) aynı 40 token'ı yazar: sayfa ve Python aynı modeli, aynı rastgele sayıları ve aynı toplama sırasını kullanır. Metin Türkçeye ve dala benziyor ama anlamsız: “sehim” üst üste dönüyor.`,
          en: R`Chapter 9 (GPT)'s Generate tab uses the same initial settings (the beginning “Betonarme kirişlerde”, temperature 0.8, top-k 40, seed 1) and writes the same 40 tokens: the page and Python use the same model, the same random numbers and the same order of sums. The text looks like Turkish and like the branch, but makes no sense: “sehim” (deflection) comes round again and again.`,
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "generate0" },
      { term: "PowerShell", lines: [] as string[], out: "generate_fck" },
      {
        p: {
          tr: R`Sıcaklık 0'da model hep en olası token'ı seçer ve hemen döngüye girer: “akımın akımın akımın”. Örnekleme döngüyü kırar ama doğruluk getirmez. C30 betonun karakteristik dayanımı fck = 30 MPa; derlemde bu eşitlik bir kez geçer. Model “=”den sonra her tohumda başka bir şey yazıyor, hiçbiri 30 değil. Biçimi (eşittir, sayı, birim) öğrenmiş, olguyu öğrenmemiş: dil modelinin uydurması (halüsinasyon) budur.`,
          en: R`At temperature 0 the model always takes the most likely token and falls into a loop at once: “akımın akımın akımın”. Sampling breaks the loop but brings no truth. The characteristic strength of C30 concrete is fck = 30 MPa; the corpus has this equation once. After “=” the model writes something else for every seed, never 30. It has learned the form (equals, number, unit), not the fact: this is a language model's hallucination.`,
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "score" },
      {
        p: {
          tr: R`Her token'ın olasılığı ve bit cinsinden şaşkınlığı (−log₂ p), GPT'de ve üçlü sayım modelinde. En pahalısı metnin ilk token'ı “K” (14,6 bit): belgenin başında her şey gelebilir. “▁düşey” ve “▁teme” de pahalı, ama “▁teme”den sonra “le” %89,5. Çoğu token'da iki model yakın; “▁yük”te üçlü model daha emin (%30,7'ye %1,9): eğitim metninde “lar ▁düşey”den sonra sık “▁yük” saymış. GPT'nin üstünlüğü bütün test metninde görünür (aşağıda).`,
          en: R`Every token's probability and its surprise in bits (−log₂ p), under the GPT and under the trigram counting model. The most expensive is the text's first token “K” (14.6 bits): anything can start a document. “▁düşey” and “▁teme” are expensive too, but after “▁teme” the “le” gets 89.5%. On most tokens the two models are close; on “▁yük” the trigram model is surer (30.7% against 1.9%): in the training text it counted “▁yük” often after “lar ▁düşey”. The GPT's lead shows on the whole test text (below).`,
        },
      },
      { links: [{ tab: "math", section: "gm-sample" }, { tab: "inside" }] },
    ],
  },
  {
    id: "gc-ngram",
    title: { tr: "Saymak: n-gram modelleri", en: "Counting: n-gram models" },
    blocks: [
      {
        p: {
          tr: R`Bir GPT'nin ne kazandırdığını görmek için aynı token'larda sayarak çalışan modeller: tekli (yalnızca sıklık), ikili ve üçlü. Görülmemiş bir üçlünün olasılığı sıfır olmasın diye Kneser–Ney yumuşatması: üçlü sayımlardan biraz (D = 0,75) alınır ve ikili modele verilir, o da tekli modele.`,
          en: R`To see what a GPT gains, models that count on the same tokens: unigram (frequency alone), bigram and trigram. So that an unseen trigram does not get zero, Kneser–Ney smoothing: a little (D = 0.75) is taken from the trigram counts and given to the bigram model, and from that to the unigram.`,
        },
      },
      {
        file: {
          source: F,
          from: "    def p(self, context, c):",
          to: "        return (max(self.c3[(a, b, c)] - self.D, 0) + self.D * self.types2[(a, b)] * self.p_middle(b, c)) / n",
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "ngram" },
      {
        p: {
          tr: R`Sıklık modeli 3,074, ikili model 2,051, üçlü model 1,869 ve GPT 1,723 bit/karakter aldı. Hepsi aynı test hedeflerini puanlar ve geçmiş girdiyi aynı pencere sınırlarında yeniler. Sayım modelleri en çok iki, GPT en çok 128 girdi token'ı kullanır. Farklı tokenizer seçeneklerini karşılaştırırken toplam kaybı test metninin karakter sayısına bölün.`,
          en: R`Frequency alone gives 3.074, the bigram 2.051, the trigram 1.869 and GPT 1.723 bits per character. They all score the same test targets and reset their input context at the same window boundaries. Counting uses at most two input tokens and GPT at most 128. When comparing tokenizers, divide the total loss by the number of test characters.`,
        },
      },
      {
        links: [
          { tab: "theory", section: "gt-measure" },
          { tab: "math", section: "gm-loss" },
        ],
      },
    ],
  },
  {
    id: "gc-read",
    title: { tr: "Modeli okumak: logit lens ve kafalar", en: "Reading the model: the logit lens and the heads" },
    blocks: [
      {
        file: {
          source: F,
          from: 'def lens(model, tok, text, device="cpu"):',
          to: "    return out",
          notes: [
            {
              at: 'rows = [model.read(z)[0].softmax(-1) for z in keep["stream"]]',
              text: {
                tr: "Her bloktan sonraki akış, son normalizasyon ve token vektörleriyle okunur: model orada dursaydı ne yazardı?",
                en: "The stream after every block is read with the last normalisation and the token vectors: what would the model write if it stopped there?",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "lens" },
      {
        p: {
          tr: R`Her satırda bir token, doğru sonraki token ve modelin beş tahmini: token vektörlerinden sonra, 1., 2., 3. ve 4. bloktan sonra. İlk iki sütunda tahmin hemen her satırda token'ın kendisi: akış hâlâ token'ı taşıyor. Tahmin 2.–4. bloklarda oluşuyor: “▁kuvvet”ten sonra 3. ve 4. blok doğru olan “ini”yi, “▁taşır”dan sonra 2. bloktan itibaren “.”yı söylüyor. Yanlışlar da anlamlı: “▁kirişte”den sonra “▁eğilme”, “▁çekme”den sonra “▁donatı”.`,
          en: R`Each row is a token, the right next token and the model's five guesses: after the token vectors, after blocks 1, 2, 3 and 4. In the first two columns the guess is nearly always the token itself: the stream still carries the token. The guess forms in blocks 2 to 4: after “▁kuvvet” blocks 3 and 4 say the right “ini”, after “▁taşır” every block from the second says “.”. The wrong guesses make sense too: “▁eğilme” after “▁kirişte”, “▁donatı” after “▁çekme”.`,
        },
      },
      {
        file: {
          source: F,
          from: 'def head_roles(model, src, device="cpu", n=64):',
          to: "    return rows",
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "heads" },
      {
        p: {
          tr: R`Bölüm 9 (GPT) Katmanlar sekmesindeki tablonun aynısı. Blok 1 · kafa 4 ağırlığının %60'ını bir önceki token'a veriyor; sonraki blokların kafaları ortalama 12–24 token geriye bakıyor. “spread evenly” satırı ağırlığını eşit dağıtan bir kafa: hiçbir kafa [DOC]'a ondan belirgin biçimde fazla vermiyor. Son satır kopyalama sınavı: rastgele token'lardan bir dizi iki kez yazılınca ikinci kopyanın kaybı düşmüyor; bu model kopyalamayı öğrenmedi.`,
          en: R`The same table as in Chapter 9 (GPT)'s Layers tab. Block 1 · head 4 gives 60% of its weight to the token before; the heads of the later blocks look 12 to 24 tokens back on average. The “spread evenly” row is a head that shares its weight evenly: no head gives [DOC] clearly more. The last line is the copy test: when a run of random tokens is written twice, the loss on the second copy does not fall; this model did not learn to copy.`,
        },
      },
      { links: [{ tab: "inside" }, { tab: "theory", section: "gt-block" }] },
    ],
  },
  {
    id: "gc-toy",
    title: { tr: "Oyuncak: kopyalamak için iki katman", en: "The toy: two layers to copy" },
    blocks: [
      {
        p: {
          tr: R`Bir dizide rastgele simgelerden bir parça iki kez geçer; ikinci kopyanın simgeleri, ilk kopyaya bakılarak tahmin edilebilir. Modelin önceki geçişi bulup onun bir sonrasını alması gerekir. Parçanın yeri her dizide değişir: tek katman yalnızca konuma bakarak kopyalayamasın.`,
          en: R`In a sequence a run of random symbols occurs twice; the symbols of the second copy can be predicted by looking at the first. The model has to find the earlier occurrence and take what came after it. The run's place changes from sequence to sequence, so that one layer cannot copy by looking at positions alone.`,
        },
      },
      {
        file: {
          source: F,
          from: "def toy_settings(**changes):",
          to: "    return t, s",
          notes: [
            {
              at: 'positions="learned", scale=False, tied=False, init_tokens=1.0, init_positions=0.1, dropout=0.0,',
              text: {
                tr: "Deneyerek bulunan iki ayar: kendine ait bir çıkış matrisi ve büyük başlayan simge vektörleri. GPT-2'nin düzeniyle oyuncak birkaç bin adımda kopyalamayı öğrenmedi.",
                en: "Two settings found by trying: an output matrix of its own and symbol vectors that start large. With GPT-2's layout the toy did not learn to copy within a few thousand steps.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "copy2" },
      { term: "PowerShell", lines: [] as string[], out: "copy1" },
      {
        p: {
          tr: R`İki katmanlı oyuncak 900. adıma kadar %25'in pek üstüne çıkmıyor (şans %4), sonra 300 adımda %91'e sıçrıyor. Tek katmanlı model 1.500 adımda %30 dolayında kalıyor. Birinci katmanın bir kafası her konuma önceki simgeyi yazar; ikinci katmanın kafası bu bilgiyle şimdiki simgenin önceki geçişini bulur ve ondan sonrakini alır: iki adım, iki katman. Bölüm 9 (GPT) Eğitim sekmesi aynı oyuncağı sayfada eğitir.`,
          en: R`The two-layer toy hardly rises above 25% until step 900 (chance is 4%), then jumps to 91% within 300 steps. The one-layer model stays around 30% for 1,500 steps. A head of the first layer writes the symbol before into every place; with it, a head of the second layer finds the current symbol's earlier occurrence and takes what came after it: two steps, two layers. Chapter 9 (GPT)'s Training tab trains the same toy on the page.`,
        },
      },
      { links: [{ tab: "theory", section: "gt-block" }, { tab: "inside" }] },
    ],
  },
  {
    id: "gc-finetune",
    title: { tr: "Ön eğitim, sınıflandırma ve sohbet", en: "Pretraining, classification and chat" },
    blocks: [
      {
        p: {
          tr: R`GPT'nin metinden öğrendikleri başka bir işe yarar mı? Bir cümlenin 15 daldan hangisinden geldiğini bulan bir sınıflandırıcı: GPT'nin son akışı cümlenin token'ları üzerinden ortalanır, üstüne tek bir doğrusal katman. Üç yol: GPT sabit (yalnızca son katman öğrenir), bütün model ince ayarlanır, ya da aynı ağ sıfırdan eğitilir.`,
          en: R`Is what the GPT learned from text good for another task? A classifier that finds which of the 15 branches a sentence comes from: the GPT's last stream averaged over the sentence's tokens, one linear layer on top. Three ways: the GPT fixed (only the last layer learns), the whole model fine-tuned, or the same network trained from scratch.`,
        },
      },
      {
        file: {
          source: F,
          from: "class Classifier(nn.Module):",
          to: "        return self.head((z * mask[..., None]).sum(1) / mask.sum(1, keepdim=True))",
          notes: [
            {
              at: "z = self.gpt.stream(x)",
              text: {
                tr: "Akış türevleriyle: ince ayarda hata GPT'nin içine kadar geri yayılır.",
                en: "The stream with its gradients: in fine-tuning the error flows back into the GPT.",
              },
            },
          ],
        },
      },
      {
        file: {
          source: F,
          from: 'def finetune(docs, base, data, per_branch=None, mode="finetune", device="cpu", seed=0):',
          to: '    return best[0], classifier_accuracy(model, rows["test"], device), len(train_rows)',
          notes: [
            {
              at: 'gpt = copy.deepcopy(base) if mode != "scratch" else GPT(base.V, base.s, E.Rand(seed + 1))',
              text: {
                tr: "Ön eğitimli modelin bir kopyası, ya da aynı biçimde rastgele bir ağ.",
                en: "A copy of the pretrained model, or a random network of the same shape.",
              },
            },
            {
              at: 'lr = {"probe": 3e-3, "finetune": 3e-4, "scratch": 1e-3}[mode]',
              text: {
                tr: "İnce ayarda küçük adım: ön eğitimin öğrettiği silinmesin.",
                en: "A small step in fine-tuning: what pretraining taught should not be wiped out.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "finetune" },
      {
        p: {
          tr: R`Dal başına 10 cümleyle (150 etiket) ön eğitimli model %37 dolayında, sıfırdan eğitilen aynı ağ %14,6 (şans %6,7). Etiket çoğaldıkça fark kapanıyor: bütün cümlelerle ince ayar %57,5, sıfırdan %54,6. Ön eğitim en çok etiket azken işe yarar; büyük ön eğitimli modellerin değeri buradan gelir. Teori'deki tablo aynı deneyin Python'daki tam duyarlıklı modelle yapılmış hâli; sayılar ondalıkta farklı (örneğin %37,8 ve %37,7).`,
          en: R`With 10 sentences per branch (150 labels) the pretrained model reaches about 37%, the same network trained from scratch 14.6% (chance is 6.7%). With more labels the gap closes: fine-tuning on all sentences 57.5%, from scratch 54.6%. Pretraining helps most when labels are few; that is where the value of large pretrained models comes from. The table in the Theory tab is the same experiment with the unrounded model in Python; the numbers differ in the decimals (for example 37.8% and 37.7%).`,
        },
      },
      {
        p: {
          tr: R`Sohbet için aynı GPT'nin paketli ağırlıklarıyla başlayın. Sayfadaki sohbet modeli repo kökünde <code>python web/tools/train_transformer_chat.py --evidence --steps 2100 --eval-every 140 --batch 32</code> komutuyla eğitildi; komut sayfanın <code>web/public/data/transformer-chat.js</code> dosyasını yeniden yazar ve ekran kartında aynı ağırlıkları bit bit vermez. Her örnek <code>Soru</code> ve <code>Cevap</code> ile biçimlenir. Bir konumdaki çıktı, akışın sağındaki ilk token'ı puanlar. Hedefleri kaydırdıktan sonra <code>IGNORE</code> işaretli soru ve dolgu konumları kayıptan çıkar. Cevabın son işareti de öğrenilen hedeflerden biridir.`,
          en: R`For chat, start from the same GPT's packaged weights. The page's chat model was trained from the repository root with <code>python web/tools/train_transformer_chat.py --evidence --steps 2100 --eval-every 140 --batch 32</code>; the command rewrites the page's <code>web/public/data/transformer-chat.js</code>, and on a graphics card it does not give the same weights bit for bit. Every example is formatted with <code>Soru</code> and <code>Cevap</code>. The output at one position scores the first token to its right. After shifting the targets, the loss excludes question and padding positions marked <code>IGNORE</code>. The end-of-answer marker is also a training target.`,
        },
      },
      {
        file: {
          source: FC,
          from: "def batch_of(turns, device):",
          to: "    return F.cross_entropy(logits, targets[selected], reduction=reduction)",
        },
      },
      {
        p: {
          tr: R`<code>web/tools/chat_curriculum.json</code> örnek soru-cevap çiftlerini ve ayrımlarını içerir. Derlenmiş model iki ayrı sınavla ölçülür. Öğrenilen bir konunun farklı soruluşunu cevaplamak ile hiç çalışılmamış bir konuyu cevaplamak iki ayrı beceridir. Bölüm 9 (GPT) Sohbet sekmesinde arşiv modelini seçerek iki testi tekrarlayın. İnşaat modeli için <code>web/tools/train_civil.py</code> aynı temel ağırlıklardan başlar. <code>civil_curriculum.tsv</code> tanımlarıyla ders sorularını birlikte öğretir. <code>civil_eval.json</code> geliştirme soruları eğitim ve doğrulama dışında kalır.`,
          en: R`<code>web/tools/chat_curriculum.json</code> contains the question-answer pairs and their splits. The packaged model is evaluated in two tests. Answering a reworded question about a taught concept and answering a question about an unseen concept are separate skills. Try both in Chapter 9 (GPT)'s Chat tab with the archive model. <code>web/tools/train_civil.py</code> starts from the same base weights for civil engineering. It combines definitions from <code>civil_curriculum.tsv</code> and course questions. Prompts in <code>civil_eval.json</code> are development probes excluded from training and validation.`,
        },
      },
      {
        links: [
          { tab: "theory", section: "gt-pretrain" },
          { tab: "theory", section: "gt-family" },
        ],
      },
    ],
  },
  {
    id: "gc-vit",
    title: { tr: "ViT: görüntü de bir dizi", en: "ViT: an image is a sequence too" },
    blocks: [
      {
        p: {
          tr: R`<code>${FV}</code> bir rakamı 4 × 4 piksellik 49 yamaya böler; her yama bir token olur. Bloklar <code>${F}</code>'nin blokları, nedensel maske olmadan. Yanında 3. bölümün CNN'i aynı görüntülerle ve aynı adım sayısıyla eğitilir. Dosyanın yanında <code>${F}</code>, <code>${F6}</code> ve 3. bölümün <code>${F3}</code>'si olmalı; derlem gerekmez. MNIST ilk çalıştırmada <code>data/</code>'ya indirilir.`,
          en: R`<code>${FV}</code> cuts a digit into 49 patches of 4 × 4 pixels; every patch becomes a token. The blocks are <code>${F}</code>'s blocks, without the causal mask. Next to it chapter 3's CNN is trained on the same images with the same number of steps. Next to the file there must be <code>${F}</code>, <code>${F6}</code> and chapter 3's <code>${F3}</code>; the corpus is not needed. MNIST is downloaded into <code>data/</code> on the first run.`,
        },
      },
      { widget: "vitFiles" },
      {
        run: {
          file: FV,
          text: PYV,
          packages: "torch torchvision numpy matplotlib",
          args: "train",
          writefile: true,
          colabStep: {
            tr: "Menüden **Çalışma zamanı → Çalışma zamanı türünü değiştir** ile **T4 GPU**'yu seçin. Yukarıdaki üç dosyayı indirip Colab'da sol kenardaki **Dosyalar** simgesine (📁) sürükleyin.",
            en: "From the menu, **Runtime → Change runtime type**, choose **T4 GPU**. Download the three files above and drag them onto the **Files** icon (📁) on Colab's left edge.",
          },
          extra: {
            tr: `${FV}, ${F}, ${F6} ve ${F3} yan yana olmalı.`,
            en: `${FV}, ${F}, ${F6} and ${F3} must sit side by side.`,
          },
        },
      },
      {
        file: {
          source: FV,
          from: "def patches(x, P):",
          to: "    return x.unfold(2, P, P).unfold(3, P, P).reshape(B, -1, P * P)",
        },
      },
      {
        file: {
          source: FV,
          from: "class ViT(nn.Module):",
          to: "        return self.head(self.norm(z[:, 0]))",
          notes: [
            {
              at: "self.cls = nn.Parameter(torch.zeros(1, d, dtype=dtype))",
              text: {
                tr: "[CLS]: öğrenilen tek bir vektör, yamaların önüne konur; rakamın ne olduğu onun son vektöründen okunur.",
                en: "[CLS]: one learned vector put in front of the patches; the digit is read from its last vector.",
              },
            },
            {
              at: 'self.blocks = nn.ModuleList(T.Block(bs, dtype) for _ in range(s["layers"]))',
              text: {
                tr: "GPT'nin bloğu, `causal=False` ile (`block_settings`).",
                en: "The GPT's block, with `causal=False` (`block_settings`).",
              },
            },
            {
              at: "z = torch.cat([self.cls.expand(len(z), 1, -1), z], 1)",
              text: { tr: "50 token: [CLS] ve 49 yama.", en: "50 tokens: [CLS] and 49 patches." },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "vit" },
      { term: "PowerShell", lines: [] as string[], out: "cnn" },
      { term: "PowerShell", lines: [] as string[], out: "sizes" },
      {
        p: {
          tr: R`ViT 205.066, CNN 582.218 parametre. RTX 2060'ta ViT'nin eğitimi yaklaşık 100 saniye, CNN'inki 30 saniye. 50.000 görüntüyle ViT %96,97, CNN %99,50; az veride fark büyük: 1.000 görüntüde %87,72'ye %97,6 dolayında. CNN'in evrişimi yakın piksellerin birlikte önemli olduğunu hazır bilir, ViT bunu veriden öğrenmek zorunda. CNN'in sayıları sayfadakilerden binde birkaç farklı olabilir: GPU'daki evrişim hesabı her çalıştırmada aynı sırayla toplamaz; ViT'ninkiler burada sayfadakilerle aynı. <code>look</code> iki resim kaydeder: altı test rakamında [CLS]'nin her blokta nereye baktığı ve konum vektörlerinin benzerliği (ViT sekmesinde etkileşimli).`,
          en: R`The ViT has 205,066 parameters, the CNN 582,218. On an RTX 2060 the ViT trains in about 100 seconds, the CNN in 30. With 50,000 images the ViT gets 96.97%, the CNN 99.50%; with little data the gap is large: on 1,000 images 87.72% against about 97.6%. The CNN's convolution knows from the start that nearby pixels matter together; the ViT has to learn it from the data. The CNN's numbers may differ from the page's by a few thousandths: a convolution on a GPU does not add in the same order every run; the ViT's are the same as the page's here. <code>look</code> saves two pictures: where [CLS] looks in every block for six test digits, and how alike the position vectors are (interactive in the ViT tab).`,
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "look" },
      { links: [{ tab: "vit" }, { tab: "theory", section: "gt-vit" }, { tab: "math", section: "gm-vit" }] },
    ],
  },
  {
    id: "gc-hf",
    title: { tr: "★★ Büyük ön eğitimli modellerle", en: "★★ With large pretrained models" },
    blocks: [
      {
        p: {
          tr: R`Hugging Face'in <code>transformers</code> kütüphanesi eğitilmiş modelleri birkaç satırla indirir. <code>hf</code> aynı dal sorusunu BERTurk'e (<code>dbmdz/bert-base-turkish-cased</code>: 12 katman, 110 milyon parametre, 35 GB Türkçe metinle eğitildi) sorar: her daldan 100 etiketli cümleyle ince ayar, iki tur. Bizim GPT'mizin yaklaşık 100 katı.`,
          en: R`Hugging Face's <code>transformers</code> library downloads trained models in a few lines. <code>hf</code> asks BERTurk (<code>dbmdz/bert-base-turkish-cased</code>: 12 layers, 110 million parameters, trained on 35 GB of Turkish text) the same branch question: fine-tuning on 100 labelled sentences per branch, two epochs. About 100 times our GPT.`,
        },
      },
      {
        file: {
          source: F,
          from: 'def hf(docs, name="dbmdz/bert-base-turkish-cased", per_branch=100, epochs=2, device="cpu"):',
          to: '        print(f"  epoch {epoch + 1}: test accuracy {right / len(test_rows):.1%} on {len(test_rows)} sentences")',
          notes: [
            {
              at: "model = AutoModelForSequenceClassification.from_pretrained(name, num_labels=len(names),",
              text: {
                tr: "Önceden eğitilmiş BERT ve üstünde yeni, rastgele başlayan bir sınıflandırma katmanı (15 dal). İlk çalıştırmada yaklaşık 450 MB indirir.",
                en: "The pretrained BERT with a new classification layer on top that starts random (15 branches). Downloads about 450 MB on the first run.",
              },
            },
            {
              at: 'enc = tok([t for t, _ in part], padding=True, truncation=True, max_length=96, return_tensors="pt")',
              text: {
                tr: "BERT'in kendi token'ları (WordPiece): bizim BPE'mizden başka bir sözlük.",
                en: "BERT's own tokens (WordPiece): another vocabulary than our BPE.",
              },
            },
          ],
        },
      },
      {
        file: {
          source: FV,
          from: 'def hf(data, name="google/vit-base-patch16-224-in21k", n=1000, epochs=1, device="cpu"):',
          to: '        print(f"  epoch {epoch + 1}: {right / 1000:.1%} right on 1,000 test digits")',
          notes: [
            {
              at: 'rgb = [Image.fromarray((im[0].cpu().numpy() * 255).astype(np.uint8)).convert("RGB") for im in images]',
              text: {
                tr: "Model 224 × 224 renkli görüntülerle eğitildi: rakamlar renkli yapılır ve modelin görüntü işleyicisi onları büyütür.",
                en: "The model was trained on 224 × 224 colour images: the digits are made colour images and the model's image processor enlarges them.",
              },
            },
          ],
        },
      },
      {
        callout: "info",
        title: { tr: "Çıktıyı siz görün", en: "See the output yourself" },
        text: {
          tr: "Bu iki adımın çıktısını burada göstermiyoruz: modeller büyük ve indirilmeleri gerekiyor. Kod, Hugging Face'in küçük rastgele test modelleriyle denendi (<code>--hf-model hf-internal-testing/tiny-random-BertForSequenceClassification</code>; doğruluk şans düzeyinde, beklendiği gibi). <code>pip install transformers</code> ile kurup <code>python Transformer_Corpus.py hf</code> ve <code>python ViT_MNIST.py hf</code> çalıştırın; GPU'yla birkaç dakika sürer. BERTurk bizim küçük GPT'mizi ne kadar geçiyor? Az etiketle mi, çok etiketle mi fark daha büyük?",
          en: "We do not show these two steps' output here: the models are big and have to be downloaded. The code was tried with Hugging Face's small random test models (<code>--hf-model hf-internal-testing/tiny-random-BertForSequenceClassification</code>; the accuracy at chance level, as expected). Install with <code>pip install transformers</code> and run <code>python Transformer_Corpus.py hf</code> and <code>python ViT_MNIST.py hf</code>; with a GPU it takes a few minutes. How far does BERTurk beat our small GPT? Is the difference larger with few labels or with many?",
        },
      },
      {
        links: [
          { tab: "theory", section: "gt-pretrain" },
          { tab: "theory", section: "gt-family" },
        ],
      },
    ],
  },
  {
    id: "gc-exercises",
    title: { tr: "Bütün dosyalar ve alıştırmalar", en: "The whole files and exercises" },
    blocks: [
      { file: { source: F, whole: true } },
      { file: { source: FV, whole: true } },
      {
        list: [
          {
            tr: "★ <code>generate</code> ile kendi başlangıçlarınızı sıcaklık 0,3, 0,8 ve 1,5'le deneyin. Kelimeler hangi sıcaklıkta bozuluyor? <code>--top-k 1</code> neden sıcaklık 0 ile aynı?",
            en: "★ Try your own beginnings with <code>generate</code> at temperatures 0.3, 0.8 and 1.5. At which temperature do the words break? Why is <code>--top-k 1</code> the same as temperature 0?",
          },
          {
            tr: "★ <code>score</code> ile bir cümleyi ve kelimeleri karıştırılmış hâlini puanlayın. En çok bit hangi token'larda artıyor?",
            en: "★ Score a sentence and its shuffled version with <code>score</code>. On which tokens do the bits rise most?",
          },
          {
            tr: "★ <code>train --layers 2</code> ve <code>train --dim 64</code>: parametre sayısı ve test kaybı nasıl değişiyor? Bölüm 9 (GPT) Eğitim sekmesindeki tabloyla karşılaştırın.",
            en: "★ <code>train --layers 2</code> and <code>train --dim 64</code>: how do the parameter count and the test loss change? Compare with the table in Chapter 9 (GPT)'s Training tab.",
          },
          {
            tr: "★★ <code>train --positions none</code>, sonra <code>heads --positions none</code>: konumsuz modelde de bir kafa bir önceki token'ı buluyor mu? Nedensel maske sıra hakkında ne söyler?",
            en: "★★ <code>train --positions none</code>, then <code>heads --positions none</code>: does a head still find the token before without positions? What does the causal mask say about order?",
          },
          {
            tr: "★★ <code>copy --heads 1</code> ve <code>copy --lr 0.01</code>: sıçrama geliyor mu, hangi adımda?",
            en: "★★ <code>copy --heads 1</code> and <code>copy --lr 0.01</code>: does the jump come, and at which step?",
          },
          {
            tr: '★★ <code>train --branches hidrolik</code>, sonra <code>generate "Kanalda akım" --branches hidrolik</code>: tek dalın metniyle eğitilen model ne yazıyor? Doğrulama kaybı ne zaman yükselmeye başlıyor?',
            en: '★★ <code>train --branches hidrolik</code>, then <code>generate "Kanalda akım" --branches hidrolik</code>: what does a model trained on one branch\'s text write? When does its validation loss start to rise?',
          },
          {
            tr: `★★ <code>${FV} train --positions none</code> ve <code>--patch 7</code>: doğruluk ne oluyor? <code>look</code> resimlerinde [CLS] nereye bakıyor?`,
            en: `★★ <code>${FV} train --positions none</code> and <code>--patch 7</code>: what happens to the accuracy? Where does [CLS] look in the <code>look</code> pictures?`,
          },
          {
            tr: "★★★ <code>generate</code> her token için bütün metni yeniden hesaplar. Sayfanın motoru her blokta önceki token'ların anahtarlarını ve değerlerini saklar (KV önbelleği). Python'da yazın ve 128 token'lık bir metinde hızı ölçün.",
            en: "★★★ <code>generate</code> computes the whole text again for every token. The page's engine keeps the earlier tokens' keys and values in every block (a KV cache). Write it in Python and measure the speed on a text of 128 tokens.",
          },
          {
            tr: "★★★ Sinüs konumları yerine dönen konum kodlaması (RoPE) yazın: q ve k'yi konuma göre döndürün. Kayıp ve kafaların uzaklıkları nasıl değişiyor?",
            en: "★★★ Write rotary position embeddings (RoPE) instead of the sines: rotate q and k by position. How do the loss and the heads' distances change?",
          },
        ],
      },
      {
        callout: "info",
        title: { tr: "Modellerin dosya adları", en: "The models' file names" },
        text: {
          tr: "<code>train</code> modeli varsayılandan farklı ayarlarıyla adlandırır: <code>gpt.pt</code>, <code>gpt_layers-2.pt</code>, <code>gpt_positions-none.pt</code>… Okuyan komutlara (<code>generate</code>, <code>score</code>, <code>lens</code>, <code>heads</code>, <code>finetune</code>) eğitirken verdiğiniz ayarları verin; model yoksa önce eğitilir. <code>generate</code>'te <code>--seed</code> modelin değil, örneklemenin tohumudur.",
          en: "<code>train</code> names a model after the settings that differ from the defaults: <code>gpt.pt</code>, <code>gpt_layers-2.pt</code>, <code>gpt_positions-none.pt</code>… Give the reading commands (<code>generate</code>, <code>score</code>, <code>lens</code>, <code>heads</code>, <code>finetune</code>) the settings you trained with; a missing model is trained first. In <code>generate</code>, <code>--seed</code> is the seed of the sampling, not of the model.",
        },
      },
    ],
  },
];

/** The terminal blocks name their run in `out`; the lines come from OUT. */
for (const section of CODE)
  for (const block of section.blocks as { term?: string; lines?: string[]; out?: string }[])
    if (block.out) {
      block.lines = OUT[block.out] ?? [];
      delete block.out;
    }

createLesson({
  tab: "code",
  main: "#gc-main",
  toc: "#gc-toc",
  sections: CODE,
  widgets,
  kicker: { tr: "Adım", en: "Step" },
  sources: [
    { text: PY, name: F },
    { text: PYV, name: FV },
    { text: PYCHAT, name: FC },
  ],
});
