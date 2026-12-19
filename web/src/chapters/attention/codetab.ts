/**
 * The Coding tab of chapter 7: a walk through Attention_Corpus.py, rendered by lesson.js. The excerpts are cut
 * from the file when the page is built (bundled as text), so they never drift from the code. The terminal outputs
 * are real runs of the file on the course's laptop (on the CPU). The file needs chapter 6's Embeddings_Corpus.py and
 * the corpus next to it: both can be downloaded here, the corpus rebuilt in the browser (offline too).
 */
import PY from "../../../../Attention_Corpus.py";
import PY6 from "../../../../Embeddings_Corpus.py";
import { createLesson } from "../../shared/lesson.js";
import { h } from "../../shared/core.js";
import { loadCorpusFile } from "../../engines/text/corpus.ts";
import { corpusArchive } from "../embeddings/zip.ts";
import { int, nf, T } from "./page.ts";

const R = String.raw;
const F = "Attention_Corpus.py";
const F6 = "Embeddings_Corpus.py";
const PACKAGES = "torch numpy";

// ---------------------------------------------------------------------- real outputs of the file
// (written by the run of 2026-12-11 on the CPU; see the chapter's plan)
// OUT-BEGIN
const OUT: Record<string, string[]> = {
  sentences: [
    "$ python Attention_Corpus.py sentences",
    "210 documents, 21310 sentences; words per sentence: median 11, 90% at most 22, the longest 58",
    "with at least 4 words (longer ones cut at 32): 13562 to learn from, 1363 to validate, 4035 to test",
    "vocabulary: chapter 6's 6775 words; 13.8% of the words in these sentences are not in it ([UNK])",
    "a test sentence: kolon ve kiriş çerçevesi yoktur",
    "  as numbers: 47 0 92 6775 408",
    "words with several meanings: how often they occur, branch by branch",
    "  basınç    448  Betonarme 92, Hidrolik 89, Yapı statiği 55, Mekanik 49",
    "  akım      199  Ulaştırma ve trafik 90, Hidrolik 88, Su kaynakları 12, Zemin mekaniği 5",
    "  hız       172  Hidrolik 66, Ulaştırma ve trafik 57, Yol ve demiryolu 17, Deprem mühendisliği 10",
    "  temel     197  Zemin mekaniği 57, Ölçme bilgisi 27, Yol ve demiryolu 25, Betonarme 19",
    "  şiddet     84  İş sağlığı ve güvenliği 40, Deprem mühendisliği 28, Su kaynakları 16",
    "  kaplama    69  Yol ve demiryolu 30, Çelik yapılar 13, Ahşap ve yığma yapılar 8, Betonarme 3",
    "  kaynak    102  Çelik yapılar 69, Yapı işletmesi 13, Su kaynakları 8, Mekanik 4",
  ],
  train: [
    "$ python Attention_Corpus.py train",
    "13562 sentences to learn from, 1363 to validate, 4035 to test; 6775 words; 355625 numbers to learn",
    "epoch  1  training loss 7.271; validation loss 6.865, top-1 4.4%, top-5 12.6%  (3 s)",
    "epoch  2  training loss 6.540; validation loss 6.486, top-1 4.4%, top-5 13.3%  (6 s)",
    "epoch  3  training loss 6.291; validation loss 6.372, top-1 4.0%, top-5 14.3%  (10 s)",
    "epoch  4  training loss 6.137; validation loss 6.274, top-1 4.0%, top-5 15.6%  (13 s)",
    "epoch  5  training loss 6.042; validation loss 6.184, top-1 4.3%, top-5 16.7%  (17 s)",
    "epoch  6  training loss 5.933; validation loss 6.181, top-1 4.3%, top-5 16.8%  (20 s)",
    "epoch  7  training loss 5.869; validation loss 6.139, top-1 4.7%, top-5 17.5%  (24 s)",
    "epoch  8  training loss 5.806; validation loss 6.112, top-1 4.9%, top-5 17.8%  (27 s)",
    "epoch  9  training loss 5.772; validation loss 6.106, top-1 4.9%, top-5 17.5%  (30 s)",
    "epoch 10  training loss 5.716; validation loss 6.098, top-1 5.0%, top-5 17.9%  (33 s)",
    "epoch 11  training loss 5.670; validation loss 6.136, top-1 4.9%, top-5 17.7%  (36 s)",
    "epoch 12  training loss 5.615; validation loss 6.059, top-1 5.0%, top-5 18.2%  (40 s)",
    "epoch 13  training loss 5.586; validation loss 6.084, top-1 4.9%, top-5 17.9%  (43 s)",
    "epoch 14  training loss 5.539; validation loss 6.091, top-1 5.0%, top-5 18.7%  (46 s)",
    "epoch 15  training loss 5.494; validation loss 6.103, top-1 5.6%, top-5 18.9%  (49 s)",
    "epoch 16  training loss 5.452; validation loss 6.101, top-1 5.3%, top-5 18.3%  (52 s)",
    "epoch 17  training loss 5.451; validation loss 6.045, top-1 5.5%, top-5 19.2%  (55 s)",
    "epoch 18  training loss 5.389; validation loss 6.087, top-1 5.3%, top-5 19.1%  (59 s)",
    "epoch 19  training loss 5.349; validation loss 6.076, top-1 6.2%, top-5 20.0%  (65 s)",
    "epoch 20  training loss 5.306; validation loss 6.071, top-1 6.0%, top-5 19.6%  (69 s)",
    "epoch 21  training loss 5.314; validation loss 6.037, top-1 5.7%, top-5 19.8%  (73 s)",
    "epoch 22  training loss 5.269; validation loss 6.096, top-1 5.9%, top-5 19.2%  (80 s)",
    "epoch 23  training loss 5.231; validation loss 6.101, top-1 6.6%, top-5 19.6%  (84 s)",
    "epoch 24  training loss 5.212; validation loss 6.086, top-1 6.1%, top-5 20.1%  (89 s)",
    "saved runs\\attention\\attention.pt",
    "kept epoch 21; test (7204 blanks): top-1 6.1%, top-5 19.8%, loss 6.07",
  ],
  compare: [
    "$ python Attention_Corpus.py compare",
    "7204 blanks in 4035 test sentences (15% of each sentence's known words)",
    "                               top-1   top-5   loss",
    "  word frequency alone          3.0%    9.4%  7.62   (always: ve, bir, m, bu, için)",
    "  attention, positions          6.1%   19.8%  6.07   (epoch 21)",
    "  same weight for every word    4.4%   15.4%  6.34   (epoch 17)",
    "  attention, no positions       4.6%   15.9%  6.12   (epoch 6)",
  ],
  fill: [
    '$ python Attention_Corpus.py fill "buna güçlü kolon [MASK] kiriş denir"',
    "buna güçlü kolon [MASK] kiriş denir",
    "  blank 4: zayıf 9.5%, kolon 8.5%, uçlarında 6.9%, ve 5.5%, kiriş 4.2%",
    "",
    '$ python Attention_Corpus.py fill --positions none "buna güçlü kolon [MASK] kiriş denir"',
    "buna güçlü kolon [MASK] kiriş denir",
    "  blank 4: kolon 6.6%, kiriş 5.3%, bir 4.5%, ve 3.2%, bu 2.0%",
    "",
    '$ python Attention_Corpus.py fill "kolonlar düşey [MASK] taşır"',
    "kolonlar düşey [MASK] taşır",
    "  blank 3: yükü 11.9%, yük 4.7%, yatay 4.4%, rijit 4.2%, kolonlar 2.7%",
    "",
    '$ python Attention_Corpus.py fill "boru içindeki [MASK] laminer ya da türbülanslı olabilir"',
    "boru içindeki [MASK] laminer ya da türbülanslı olabilir",
    "  blank 3: akım 6.3%, borularda 5.6%, laminer 5.0%, türbülanslı 4.0%, bir 3.8%",
  ],
  attend: [
    '$ python Attention_Corpus.py attend "buna güçlü kolon zayıf kiriş denir"',
    "head 0: row = the word that looks, columns = the words it looks at (weights in %)",
    "                  buna   güçlü   kolon   zayıf   kiriş   denir",
    "  buna              34      35       6       7       5      13",
    "  güçlü             11      51       8      12       4      13",
    "  kolon             10      19      12      29      11      19",
    "  zayıf              9      11       8      26      19      27",
    "  kiriş              9       6       4      11      28      43",
    "  denir             13      13       4       8      20      43",
    "head 1: row = the word that looks, columns = the words it looks at (weights in %)",
    "                  buna   güçlü   kolon   zayıf   kiriş   denir",
    "  buna              42      21      10       7       6      13",
    "  güçlü              8      26      21      21      11      13",
    "  kolon              2      11      26      34      18       9",
    "  zayıf              1       8      27      42      17       6",
    "  kiriş              1       6      19      41      25       9",
    "  denir              3      12      18      32      21      14",
  ],
  heads: [
    "$ python Attention_Corpus.py heads",
    "the mean weight a word gives to the word d places away (d < 0: before it)",
    "  d:         -6    -5    -4    -3    -2    -1    +0    +1    +2    +3    +4    +5    +6   far",
    "  head 0:  0.02  0.02  0.03  0.04  0.07  0.14  0.25  0.16  0.08  0.04  0.02  0.02  0.01  0.08",
    "  head 1:  0.03  0.04  0.05  0.06  0.09  0.11  0.14  0.10  0.07  0.05  0.03  0.02  0.01  0.19",
  ],
  senses: [
    "$ python Attention_Corpus.py senses",
    "basınç: 236 times in 220 sentences of its three largest branches, Betonarme 92, Hidrolik 89, Yapı statiği 55",
    "  is the nearest vector of another sentence from the same branch? the largest branch alone 39%; attention, the word visible 77%, hidden 80%; plain average of the other words 87%",
    "akım: 190 times in 179 sentences of its three largest branches, Ulaştırma ve trafik 90, Hidrolik 88, Su kaynakları 12",
    "  is the nearest vector of another sentence from the same branch? the largest branch alone 47%; attention, the word visible 79%, hidden 86%; plain average of the other words 94%",
    "hız: 140 times in 126 sentences of its three largest branches, Hidrolik 66, Ulaştırma ve trafik 57, Yol ve demiryolu 17",
    "  is the nearest vector of another sentence from the same branch? the largest branch alone 47%; attention, the word visible 77%, hidden 79%; plain average of the other words 89%",
    "temel: 109 times in 101 sentences of its three largest branches, Zemin mekaniği 57, Ölçme bilgisi 27, Yol ve demiryolu 25",
    "  is the nearest vector of another sentence from the same branch? the largest branch alone 52%; attention, the word visible 75%, hidden 79%; plain average of the other words 88%",
    "şiddet: 84 times in 76 sentences of its three largest branches, İş sağlığı ve güvenliği 40, Deprem mühendisliği 28, Su kaynakları 16",
    "  is the nearest vector of another sentence from the same branch? the largest branch alone 48%; attention, the word visible 85%, hidden 88%; plain average of the other words 94%",
  ],
  pool: [
    "$ python Attention_Corpus.py pool",
    "13562 training and 4035 test sentences, 15 branches; chapter 6's word vectors fixed; 25 s",
    "  average  : 60.5% of the test sentences in the right branch",
    "  attention: 63.0% of the test sentences in the right branch",
    "the words the query weighs most (q·x, among words with at least 20 occurrences): muayene, binder, teklif, balast, dikiş, hatıl, hm, ezilme, efektif, otobüs, aşınma, δx, havza, dever, mafsallı, hazne, bulonun, kuyu, kpa, barajın, sözleşme, δy, bulon, konsolidasyon, taneler",
    "... and least: denir, dolayısıyla, alır, geçer, dörtte, ise, toplamı, demektir, arasındaki, birbirinden, yani, vardır, dir, sonra, yapar",
    "  [ahsap-yigma] yığma(26) yapılar(5) tuğla(29) taş(18) ve(1) harç(20)",
    "  [ahsap-yigma] bu(2) yöntemle(9) yapılmış(5) yapılar(8) binlerce(10) yıldır(17) ayakta(7) bugün(4) de(3) kırsalda(–) ve(2) düşük(4) katlı(25) konutlarda(–) yaygın(3)",
    "  [ahsap-yigma] kesme(14) taş(23) duvarda(19) düzgün(6) yüzlü(11) bloklar(5) sıra(4) sıra(4) örülür(13)",
  ],
};
// OUT-END

// ---------------------------------------------------------------------- the two files the code needs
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

const widgets = {
  files: (): HTMLElement => {
    const zip = h("button", {
      type: "button",
      class: "btn small primary run-download ac-zip-button",
      text: `⬇ ${T({ tr: "corpus.zip dosyasını indir", en: "Download corpus.zip" })}`,
    }) as HTMLButtonElement;
    const six = h("button", {
      type: "button",
      class: "btn small run-download ac-six-button",
      text: `⬇ ${F6}`,
    }) as HTMLButtonElement;
    const status = h("span", { class: "ec-zip-status", role: "status" });
    six.addEventListener("click", () => {
      save(F6, PY6, "text/x-python");
      status.textContent = T({ tr: `${F6} indirildi.`, en: `${F6} downloaded.` });
    });
    zip.addEventListener("click", async () => {
      zip.disabled = true;
      status.textContent = T({ tr: "Hazırlanıyor…", en: "Preparing…" });
      try {
        const file = await loadCorpusFile();
        const bytes = corpusArchive(file);
        save("corpus.zip", bytes as BlobPart, "application/zip");
        status.textContent = T({
          tr: `${int(file.docs.length)} belge ve README, ${nf(bytes.length / 1e6, 1)} MB`,
          en: `${int(file.docs.length)} documents and a README, ${nf(bytes.length / 1e6, 1)} MB`,
        });
      } catch {
        status.textContent = T({ tr: "Derlem yüklenemedi.", en: "The corpus could not be loaded." });
      } finally {
        zip.disabled = false;
      }
    });
    return h("div", { class: "run-actions ec-zip" }, six, zip, status);
  },
};

// ---------------------------------------------------------------------- the steps
const CODE = [
  {
    id: "ac-plan",
    title: { tr: "Ne yazacağız?", en: "What will we write?" },
    blocks: [
      {
        p: {
          tr: R`<code>${F}</code> 6. bölümün derlemini cümle cümle okur ve boşluk dolduran tek bir dikkat katmanı eğitir. Derlemi okumak, kelimeleri bölmek, rastgele sayılar ve 6. bölümün kelime vektörleri için <code>${F6}</code>'yi içe aktarır: 8. haftanın "kendi yardımcı fonksiyonlarını modülleştirmek" fikri. Dosyanın kısımları:`,
          en: R`<code>${F}</code> reads chapter 6's corpus sentence by sentence and trains a single layer of attention that fills blanks. For reading the corpus, splitting words, the random numbers and chapter 6's word vectors it imports <code>${F6}</code>: week 8's idea of turning your own helper functions into a module. The parts of the file:`,
        },
      },
      {
        list: [
          {
            tr: R`<b>Ayarlar:</b> bir sözlük ve <code>**kwargs</code> (12. haftanın Python köşesi).`,
            en: R`<b>Settings:</b> a dictionary and <code>**kwargs</code> (week 12's Python corner).`,
          },
          {
            tr: R`<b>Cümleler:</b> belgeleri cümlelere bölmek; eğitim, doğrulama ve test kümeleri; boşluklar.`,
            en: R`<b>Sentences:</b> cutting documents into sentences; training, validation and test sets; blanks.`,
          },
          {
            tr: R`<b>Model:</b> <code>FillBlank</code>, PyTorch'la bir öz-dikkat katmanı: sorgu, anahtar, değer, kafalar, konum kodları.`,
            en: R`<b>The model:</b> <code>FillBlank</code>, a self-attention layer in PyTorch: query, key, value, heads, position codes.`,
          },
          {
            tr: R`<b>Eğitim:</b> Adam iki öğrenme oranıyla, doğrulamayla erken durdurma, test.`,
            en: R`<b>Training:</b> Adam with two step sizes, early stopping on validation, the test.`,
          },
          {
            tr: R`<b>Okumak:</b> boşluk doldurmak, dikkat matrisi, kafaların uzaklıkları, çok anlamlı kelimeler.`,
            en: R`<b>Reading:</b> filling blanks, the attention matrix, the heads' distances, words with several meanings.`,
          },
          {
            tr: R`<b>Dikkatle ortalama:</b> bir cümlenin dalını bulan sınıflandırıcı. Son olarak ★★ aynısı Hugging Face'in Türkçe BERT'iyle.`,
            en: R`<b>Averaging with attention:</b> the classifier that finds a sentence's branch. Last, ★★ the same with Hugging Face's Turkish BERT.`,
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
            [
              "<code>sentences</code>",
              {
                tr: "derlem cümle cümle; çok anlamlı kelimeler dal dal",
                en: "the corpus sentence by sentence; words with several meanings, branch by branch",
              },
            ],
            [
              "<code>train</code>",
              {
                tr: "ana modeli eğitir (CPU'da bir buçuk dakika dolayında)",
                en: "trains the main model (about a minute and a half on a CPU)",
              },
            ],
            ["<code>train --mix uniform</code>", { tr: "diğer her kelimeye aynı ağırlık", en: "every other word the same weight" }],
            ["<code>train --positions none</code>", { tr: "konumsuz dikkat", en: "attention without positions" }],
            [
              "<code>compare</code>",
              { tr: "üç model ve yalnızca sıklık, test boşluklarında", en: "the three models and frequency alone, on the test blanks" },
            ],
            ['<code>fill "… [MASK] …"</code>', { tr: "boşluk için en iyi beş kelime", en: "the five best words for the blank" }],
            [
              '<code>attend "…"</code>',
              { tr: "bir cümlenin dikkat matrisi, kafa kafa", en: "a sentence's attention matrix, head by head" },
            ],
            ["<code>heads</code>", { tr: "kafaların ortalama uzaklıkları", en: "the heads' mean distances" }],
            [
              "<code>senses basınç akım</code>",
              {
                tr: "kelimenin cümlelerdeki vektörleri: dallar ayrılıyor mu?",
                en: "the word's vectors in its sentences: do the branches separate?",
              },
            ],
            ["<code>pool</code>", { tr: "cümlenin dalı: düz ortalama ve dikkat", en: "a sentence's branch: plain average and attention" }],
            ['<code>hf "… [MASK] …"</code>', { tr: "★★ aynı boşluk, bir Türkçe BERT'le", en: "★★ the same blank with a Turkish BERT" }],
          ],
        },
      },
      {
        p: {
          tr: R`Üç dosya yan yana olmalı: <code>${F}</code>, <code>${F6}</code> ve derlem (<code>corpus/</code> klasörü ya da <code>corpus.zip</code>; dosya onu ilk çalıştırmada açar). Proje klasörünüz varsa hazırdır; yoksa buradan indirin. 6. bölümün word2vec'i <code>runs/embeddings/</code>'da yoksa <code>train</code> önce onu eğitir (yaklaşık dört dakika).`,
          en: R`Three files must sit side by side: <code>${F}</code>, <code>${F6}</code> and the corpus (the folder <code>corpus/</code> or <code>corpus.zip</code>; the file unpacks it on its first run). If you have the project folder, it is ready; if not, download them here. If chapter 6's word2vec is not in <code>runs/embeddings/</code>, <code>train</code> trains it first (about four minutes).`,
        },
      },
      { widget: "files" },
      {
        run: {
          file: F,
          text: PY,
          packages: PACKAGES,
          args: "sentences",
          writefile: true,
          colabStep: {
            tr: `Yukarıdaki düğmelerle **${F6}** ve **corpus.zip**'i indirin. Colab'da sol kenardaki **Dosyalar** simgesine (📁) tıklayıp ikisini oraya sürükleyin.`,
            en: `Download **${F6}** and **corpus.zip** with the buttons above. In Colab, click the **Files** icon (📁) on the left edge and drag both there.`,
          },
          colab: {
            tr: "Colab'da PyTorch ve NumPy hazırdır; `hf` adımı için önce `!pip install transformers` çalıştırın. Sonuçlar `runs/` klasörüne yazılır ve oturum kapanınca silinir; yüklediğiniz dosyalar da.",
            en: "Colab already has PyTorch and NumPy; for the `hf` step run `!pip install transformers` first. The results are written to the `runs/` folder and deleted when the session ends; so are the files you uploaded.",
          },
          install: {
            tr: `${F6} ve corpus.zip'i de aynı klasöre koyun. \`hf\` adımı için: \`.venv\\Scripts\\python.exe -m pip install transformers\`.`,
            en: `Put ${F6} and corpus.zip in the same folder too. For the \`hf\` step: \`.venv\\Scripts\\python.exe -m pip install transformers\`.`,
          },
          extra: {
            tr: "Hangi yolu seçerseniz seçin üç dosya yan yana olmalı. CPU yeter: `sentences` birkaç saniye, `train` yaklaşık bir buçuk dakika (24 tur), `pool` yarım dakika sürer.",
            en: "Whichever way you choose, the three files must sit side by side. A CPU is enough: `sentences` takes seconds, `train` about a minute and a half (24 epochs), `pool` half a minute.",
          },
        },
      },
      { links: [{ tab: "theory", section: "a-intro" }, { tab: "train" }] },
    ],
  },
  {
    id: "ac-settings",
    title: { tr: "Ayarlar: bir sözlük ve **kwargs", en: "Settings: a dictionary and **kwargs" },
    blocks: [
      {
        p: {
          tr: R`Ayarlar tek tek sabitler değil, bir sözlük: <code>SETTINGS</code>. Her fonksiyon onu <code>**kwargs</code> ile alır ve yalnızca değişenleri verir. 12. haftanın Python köşesi bu iki fikir.`,
          en: R`The settings are not separate constants but one dictionary: <code>SETTINGS</code>. Every function takes it with <code>**kwargs</code> and is given only what changes. Week 12's Python corner is these two ideas.`,
        },
      },
      {
        file: {
          from: "#--------------- Settings",
          to: "#----------------------------------------#",
          notes: [
            {
              at: '"lr_words": 1e-3,',
              text: {
                tr: "Kelime vektörleri hazır geliyor: küçük adımla ince ayarlanır. Tek adımla (0,003) doğrulama kaybı 5. turda en düşüktü, isabet ise 25. tura kadar artıyordu.",
                en: "The word vectors come ready: they are fine-tuned with a small step. With one step (0.003) the validation loss was lowest at epoch 5 while the hit rate kept rising until epoch 25.",
              },
            },
            {
              at: '"blanks": 0.15,',
              text: { tr: "BERT'in oranı. Her turda başka kelimeler gizlenir.", en: "BERT's share. Every epoch hides other words." },
            },
            {
              at: '"branches": (),',
              text: {
                tr: "Boş demet: on beş dalın hepsi. Sayfanın Eğitim sekmesi gibi birkaç dalla eğitmek için: `--branches betonarme hidrolik`.",
                en: "An empty tuple: all fifteen branches. To train on a few branches as the page's Training tab does: `--branches betonarme hidrolik`.",
              },
            },
          ],
        },
      },
      {
        file: {
          from: "def settings(**changes):",
          to: "    return s",
          notes: [
            {
              at: "def settings(**changes):",
              text: {
                tr: '`**changes` verilen bütün isimli argümanları bir sözlükte toplar: `settings(heads=1)` → `changes == {"heads": 1}`.',
                en: '`**changes` gathers all named arguments into a dictionary: `settings(heads=1)` → `changes == {"heads": 1}`.',
              },
            },
            {
              at: "unknown = set(changes) - set(SETTINGS)",
              text: {
                tr: "Yazım hatası sessizce geçmesin: `settings(head=1)` bir TypeError verir.",
                en: "No silent typos: `settings(head=1)` raises a TypeError.",
              },
            },
            {
              at: "s = {**SETTINGS, **changes}",
              text: {
                tr: "İki sözlüğü açıp birleştirir; aynı anahtar varsa sağdaki kazanır. SETTINGS'in kendisi değişmez.",
                en: "Unpacks two dictionaries into one; for the same key the right one wins. SETTINGS itself does not change.",
              },
            },
          ],
        },
      },
      {
        code: R`s = settings(mix="uniform", epochs=5)        # a dictionary: the defaults, two of them changed
model, data, history = train(docs, **s)         # ** unpacks it back into named arguments
run_path(s)                                     # runs/attention/attention_mix-uniform_epochs-5.pt`,
        name: "python",
        caption: {
          tr: "Sözlükten argümana ve geri: aynı ayarlar dosya adına da yazılır, böylece kısa bir deneme ana modelin üstüne yazmaz.",
          en: "From a dictionary to arguments and back: the same settings also go into the file name, so a quick test never overwrites the main model.",
        },
      },
      { links: [{ tab: "train" }] },
    ],
  },
  {
    id: "ac-sentences",
    title: { tr: "Cümleler, üç küme ve boşluklar", en: "Sentences, three sets and blanks" },
    blocks: [
      {
        p: {
          tr: R`Bir belge, ardından boşluk gelen . ! ? … işaretlerinden ve satır sonlarından bölünür. Basit bir kural: "vb." gibi kısaltmalarda da böler. 32 kelimeden uzun cümle parçalara ayrılır, 4 kelimeden kısa parçalar (başlıklar, tablo satırları) atılır.`,
          en: R`A document is cut after . ! ? … followed by white space, and at line breaks. A simple rule: it also cuts after abbreviations such as "vb.". A sentence longer than 32 words is cut into pieces; pieces shorter than 4 words (headings, table rows) are left out.`,
        },
      },
      {
        file: {
          from: R`SENTENCE_END = re.compile(r"[.!?…]\s+|\n+")`,
          to: "    return out",
          notes: [
            {
              at: R`SENTENCE_END = re.compile(r"[.!?…]\s+|\n+")`,
              text: {
                tr: "Sayfa da aynı kuralı kullanır (geriye bakan bir kalıp eski Safari'de çalışmaz); ikisi aynı 21.310 cümleyi verir.",
                en: "The page uses the same rule (a look-behind pattern does not work in old Safari); both give the same 21,310 sentences.",
              },
            },
          ],
        },
      },
      {
        file: {
          from: "def document_split(docs, selected=()):",
          to: '                [r for r in rows if membership[r.doc] == "test"], counts, split, fingerprint)',
          notes: [
            {
              at: "    held = E.split_documents(docs)",
              text: {
                tr: "Test için 45 belge ayrılır. Arşiv eğitimi 6. bölümün bütün derlemden öğrendiği sözlüğü ve vektörleri kullanır. Yeni eğitim-belgesi deneyinde sözlük ve vektörler de yalnızca eğitim belgelerinden kurulur.",
                en: "The test split holds 45 documents. The archived runs reuse the vocabulary and vectors learned from the full corpus. The train-only runs fit both the vocabulary and vectors on the training documents.",
              },
            },
            {
              at: "    valid = {learn[j] for j in E.split_documents([docs[i] for i in learn], test=1, seed=VALID_SEED)}",
              text: {
                tr: "Doğrulama: kalan belgelerden her dalın bir belgesi. Turu bu seçer, test değil.",
                en: "Validation: one document per branch from the rest. It, not the test, chooses the epoch.",
              },
            },
          ],
        },
      },
      {
        file: {
          from: "def choose_blanks(ids, V, rand, share):",
          to: "    return np.sort(known[E.shuffled(len(known), rand)[:k]])",
          notes: [
            {
              at: "    k = max(1, math.floor(share * len(known) + 0.5))",
              text: {
                tr: "Python'un round()'u yarımları çift sayıya yuvarlar; JavaScript'in Math.round()'u yukarı. İkisi aynı olsun diye açıkça floor(x + 0,5).",
                en: "Python's round() rounds halves to even, JavaScript's Math.round() up. So that both agree: floor(x + 0.5), written out.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "sentences" },
      {
        p: {
          tr: R`Sözlük 6. bölümünkiyle aynı 6.775 kelime; cümlelerdeki kelimelerin %13,8'i sözlükte yok ve hepsi tek bir [UNK] vektörü paylaşır. "basınç" 448 kez geçiyor (426 cümlede): Betonarme ve Hidrolik neredeyse eşit.`,
          en: R`The vocabulary is chapter 6's 6,775 words; 13.8% of the words in the sentences are not in it, and they all share one [UNK] vector. "basınç" occurs 448 times (in 426 sentences): Reinforced concrete and Hydraulics almost equally.`,
        },
      },
      { links: [{ tab: "senses" }] },
    ],
  },
  {
    id: "ac-model",
    title: { tr: "Model: FillBlank", en: "The model: FillBlank" },
    blocks: [
      {
        p: {
          tr: R`Sınıf PyTorch'un <code>nn.Module</code>'ü. Bütün sayılar mulberry32'den gelir: sayfa aynı tohumla aynı ilk ağırlıkları kurar ve eğitimi adım adım aynı sayılarla yapar.`,
          en: R`The class is a PyTorch <code>nn.Module</code>. All numbers come from mulberry32: with the same seed the page builds the same first weights and trains with the same numbers, step for step.`,
        },
      },
      {
        file: {
          from: "    def __init__(self, V, s, vectors, counts, rand, dtype=torch.float32):",
          to: "        return H @ self.words.T + self.bias",
          notes: [
            {
              at: "        special = rand.gauss(2 * d).reshape(2, d) * 0.1                 # [UNK] and [MASK]",
              text: {
                tr: "Sözlüğün sonuna iki satır: [UNK] (sözlükte olmayan) V numarası, [MASK] (boşluk) V + 1.",
                en: "Two rows after the vocabulary: [UNK] (not in the vocabulary) is number V, [MASK] (a blank) V + 1.",
              },
            },
            {
              at: "        self.bias = nn.Parameter(t(np.log((counts + 1) / (counts.sum() + V))))",
              text: {
                tr: "Model sıklığı bilerek başlar: hiç bağlam okumadan kaybı 7,62 (eşit tahminin 8,82'si yerine).",
                en: "The model starts by knowing the frequencies: without reading any context its loss is 7.62 (instead of the 8.82 of an equal guess).",
              },
            },
            {
              at: "        X = torch.cat([self.words, self.special])[x] + self.P[:L]",
              text: { tr: "x = e + P: kelime vektörü artı konum kodu.", en: "x = e + P: word vector plus position code." },
            },
            {
              at: "            S = split(X @ self.Wq) @ split(X @ self.Wk).transpose(-1, -2) / math.sqrt(d // h)",
              text: {
                tr: "Bütün cümle bir matris çarpımıyla: QKᵀ/√d_h, kafa kafa.",
                en: "The whole sentence in one matrix product: QKᵀ/√d_h, head by head.",
              },
            },
            {
              at: "        A = torch.softmax(S.masked_fill(~real[:, None, None, :], -math.inf), -1).nan_to_num()",
              text: {
                tr: "Dolgu (padding) anahtarları −∞: softmax onlara 0 verir. Bir partideki cümleler farklı uzunlukta.",
                en: "The padding keys get −∞: softmax gives them 0. The sentences of a batch differ in length.",
              },
            },
            {
              at: '        return (X + O if self.s["residual"] else O), A',
              text: { tr: "Artık bağlantı: h = x + c W_O.", en: "The residual connection: h = x + c W_O." },
            },
            {
              at: "        return H @ self.words.T + self.bias",
              text: {
                tr: "Bağlı ağırlıklar: çıktı, girdideki kelime vektörleriyle çarpılır.",
                en: "Tied weights: the output is multiplied by the input's word vectors.",
              },
            },
          ],
        },
      },
      { links: [{ tab: "theory", section: "a-self" }, { tab: "inside" }, { tab: "math", section: "am-notation" }] },
    ],
  },
  {
    id: "ac-train",
    title: { tr: "Eğitim: iki öğrenme oranı ve erken durdurma", en: "Training: two step sizes and early stopping" },
    blocks: [
      {
        file: {
          from: 'def train(docs, log=print, device="cpu", dtype=torch.float32, tag=None, run_dir=None, **kwargs):',
          to: "    return model, data, history",
          notes: [
            {
              at: "    mine = [model.words, model.bias]                # the words' own numbers: fine-tuned with a smaller step",
              text: {
                tr: "Adam'ın parametre grupları: her grubun kendi adımı.",
                en: "Adam's parameter groups: each group has its own step.",
              },
            },
            {
              at: "            loss = F.cross_entropy(model.logits(model(x, lengths)[0][r, c]), y)",
              text: {
                tr: "Yalnızca boşlukların satırları: [r, c] her boşluğun cümlesi ve yeri.",
                en: "Only the blanks' rows: [r, c] are each blank's sentence and place.",
              },
            },
            {
              at: "        model.load_state_dict(best_state)           # keep the epoch with the lowest validation loss",
              text: {
                tr: "Erken durdurma, 5. bölümdeki gibi: doğrulama kaybının en düşük olduğu turun ağırlıkları.",
                en: "Early stopping, as in chapter 5: the weights of the epoch with the lowest validation loss.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "train" },
      {
        p: {
          tr: R`Eğitim kaybı neredeyse her turda düşüyor. Doğrulama kaybı 10. tur dolayından sonra 6,04 ile 6,14 arasında kıpırdıyor, en düşük 21. turda: model eğitim cümlelerini ezberlemeye başladı. Saklanan tur, test sonucu satırın sonunda.`,
          en: R`The training loss falls with nearly every epoch. From around epoch 10 the validation loss wobbles between 6.04 and 6.14, lowest at epoch 21: the model has started to learn the training sentences by heart. The epoch kept and the test result are at the end.`,
        },
      },
      { links: [{ tab: "train" }, { tab: "math", section: "am-grad" }] },
    ],
  },
  {
    id: "ac-compare",
    title: { tr: "Üç model, bir şey farklı", en: "Three models, one thing different" },
    blocks: [
      {
        p: {
          tr: R`<code>train --mix uniform</code> ve <code>train --positions none</code> diğer iki modeli eğitir (birer, iki dakika). <code>compare</code> üçünü ve yalnızca sıklığı aynı test boşluklarında ölçer.`,
          en: R`<code>train --mix uniform</code> and <code>train --positions none</code> train the other two models (a couple of minutes each). <code>compare</code> measures the three and frequency alone on the same test blanks.`,
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "compare" },
      {
        p: {
          tr: R`Tek tek bir ayarı değiştirerek karşılaştırın: konumu açık tutup ağırlıkları eşit yerine öğrenilen yapınca ilk beş %15,3'ten %19,8'e; ağırlıkları öğrenilen tutup konumu ekleyince %15,9'dan %19,8'e çıkar (eşit ağırlıklı konumlu ile öğrenilen ağırlıklı konumsuz arasında iki ayar birden değişir). Konumsuz modelin kaybı iyi ama erken saklandı: 6. turdan sonra doğrulama kaybı yükseldi. Sayfadaki sayılar binde bir iki farklı olabilir (ana modelin ilk tahmini %6,1 yerine %6,2): sayfaya gelen modellerin kelime vektörleri 8 bitle saklandı.`,
          en: R`Compare one setting at a time: keeping positions on and switching from equal to learned weights raises top-5 from 15.3% to 19.8%; keeping learned weights and adding positions raises it from 15.9% to 19.8% (comparing uniform-with-positions to learned-without-positions changes two settings at once). The model without positions has low loss but stopped early: validation loss rose after epoch 6. Numbers on the page may differ by 0.1–0.2 points (top-1 6.2% vs 6.1%) because browser weights are 8-bit quantized.`,
        },
      },
      { links: [{ tab: "theory", section: "a-order" }, { tab: "train" }] },
    ],
  },
  {
    id: "ac-read",
    title: { tr: "Modeli okumak: fill, attend, heads", en: "Reading the model: fill, attend, heads" },
    blocks: [
      {
        file: {
          from: "def fill(model, data, text, k=5):",
          to: "    return words, out",
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "fill" },
      {
        p: {
          tr: R`"zayıf" konumlu modelin ilk tahmini; konumsuz model aynı cümlede onu ilk beşe koyamıyor. "kolonlar düşey [MASK] taşır"da "yükü" birinci. Bazen model yanılır: kendi cümlelerinizle deneyin.`,
          en: R`"zayıf" is the first guess of the model with positions; the model without positions does not put it in its first five in the same sentence. In "kolonlar düşey [MASK] taşır" "yükü" (the load) comes first. Sometimes the model is wrong: try your own sentences.`,
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "attend" },
      { term: "PowerShell", lines: [] as string[], out: "heads" },
      { links: [{ tab: "attend" }] },
    ],
  },
  {
    id: "ac-senses",
    title: { tr: "Çok anlamlı kelimeler", en: "Words with several meanings" },
    blocks: [
      {
        file: {
          from: "def senses(docs, model, data, word, top=3, vectors=None, tag=None, run_dir=None):",
          to: '            "average of the other words": nearest_same_branch(np.array(average), branches, where)}',
          notes: [
            {
              at: "        ids[i] = model.V + 1",
              text: {
                tr: "Kelime gizli: h yalnızca bağlamın söylediğini taşır.",
                en: "The word hidden: h carries only what the context says.",
              },
            },
            {
              at: "    where = [id(r) for r, _ in found]            # which sentence: a neighbour from the same sentence does not count",
              text: {
                tr: "Bir cümlede iki kez geçen kelimenin iki vektörü aynı bağlamdan gelir, kolayca eşleşir: komşu başka bir cümleden aranır.",
                en: "A word that occurs twice in a sentence has two vectors from the same context, which match easily: the neighbour is looked for in another sentence.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "senses" },
      {
        p: {
          tr: R`Üç vektör de dalları "en kalabalık dal" tahmininin çok üstünde ayırıyor; ama cümlenin diğer kelimelerinin düz ortalaması bu beş kelimede dikkatten de iyi (sayfadaki tabloda yalnızca "kaplama"da dikkat önde). Konuyu ayırmaya ortalama yetiyor; dikkatin vektörü boşluğa ne gelebileceğini taşıyor.`,
          en: R`All three vectors separate the branches far above the "largest branch" guess; but for these five words the plain average of the sentence's other words does even better than attention (in the page's table, attention is ahead only for "kaplama"). The average is enough to tell the topic; attention's vector carries what can stand in the blank.`,
        },
      },
      { links: [{ tab: "senses" }, { tab: "theory", section: "a-heads" }] },
    ],
  },
  {
    id: "ac-pool",
    title: { tr: "Dikkatle ortalama: cümlenin dalı", en: "Averaging with attention: a sentence's branch" },
    blocks: [
      {
        file: {
          from: "class Pool(nn.Module):",
          to: "        return (a[..., None] * X).sum(1) @ self.W + self.b, a",
          notes: [
            {
              at: "        self.q = nn.Parameter(torch.zeros(dim, dtype=dtype))",
              text: {
                tr: "q sıfırdan başlar: ilk adımda dikkat düz ortalamadır.",
                en: "q starts at zero: at the first step attention is the plain average.",
              },
            },
            {
              at: "            s = X @ self.q / math.sqrt(X.shape[-1])",
              text: {
                tr: "Sorgu sabit (öğrenilen tek vektör), anahtarlar kelimelerin vektörleri.",
                en: "The query is fixed (one learned vector), the keys are the words' vectors.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: [] as string[], out: "pool" },
      {
        p: {
          tr: R`Dikkat düz ortalamayı 2,5 puan geçiyor; en çok ağırlığı alanlar dal terimleri, en az alanlar her dalda geçebilen genel kelimeler: bağlaçlar ve fiiller. Teori 3'ün demosu aynı eğitimi sayfada yapar ve %60,6 ile %63,1 bulur: sayfaya gelen 6. bölüm vektörleri 8 bitle saklandı.`,
          en: R`Attention beats the plain average by 2.5 points; the branches' terms get the most weight, general words that any branch may use the least: conjunctions and verbs. The demo of Theory 3 does the same training on the page and finds 60.6% and 63.1%: chapter 6's vectors sent to the page are stored in 8 bits.`,
        },
      },
      { links: [{ tab: "theory", section: "a-pool" }] },
    ],
  },
  {
    id: "ac-hf",
    title: { tr: "★★ Aynısı gerçek bir BERT'le", en: "★★ The same with a real BERT" },
    blocks: [
      {
        p: {
          tr: R`Hugging Face'in <code>transformers</code> kütüphanesi eğitilmiş modelleri birkaç satırla indirir. <code>dbmdz/bert-base-turkish-cased</code> (BERTurk) 12 katmanlı, katmanında 12 kafalı bir Transformer; 35 GB Türkçe metinle eğitildi; boşluk doldurmak da ön eğitim görevlerinden biriydi. Bizim modelimizin aşağı yukarı 300 katı parametre.`,
          en: R`Hugging Face's <code>transformers</code> library downloads trained models in a few lines. <code>dbmdz/bert-base-turkish-cased</code> (BERTurk) is a Transformer of 12 layers with 12 heads per layer, trained on 35 GB of Turkish text; filling blanks was one of its pre-training tasks. About 300 times our model's parameters.`,
        },
      },
      {
        file: {
          from: 'def hf(text, name="dbmdz/bert-base-turkish-cased"):',
          to: "                                                              for w, j in zip(best.values, best.indices)))",
          notes: [
            {
              at: '    bert = AutoModelForMaskedLM.from_pretrained(name, attn_implementation="eager")',
              text: {
                tr: 'İlk çalıştırmada yaklaşık 450 MB indirir. "eager": dikkat ağırlıklarını geri verebilen hesap yolu.',
                en: 'Downloads about 450 MB on the first run. "eager": the path of computation that can hand back the attention weights.',
              },
            },
            {
              at: "        last = out.attentions[-1][0, :, i]                      # the last layer: heads x pieces",
              text: {
                tr: "Son katmanın kafaları; her biri bizim modelimizdeki gibi bir satır ağırlık.",
                en: "The last layer's heads; each one a row of weights, as in our model.",
              },
            },
          ],
        },
      },
      {
        callout: "info",
        title: { tr: "Çıktıyı siz görün", en: "See the output yourself" },
        text: {
          tr: 'Bu adımın çıktısını burada göstermiyoruz: model büyük ve indirilmesi gerekiyor. <code>pip install transformers</code> ile kurup <code>hf "Kolonlar düşey [MASK] taşır."</code> çalıştırın. BERT kelime parçalarıyla (WordPiece) çalışır: bir boşluk bir parçadır, bütün bir kelime değil. Bizim modelimizle aynı cümlelerde karşılaştırın; büyük derlemin ve 12 katmanın farkını ölçün.',
          en: 'We do not show this step\'s output here: the model is big and has to be downloaded. Install it with <code>pip install transformers</code> and run <code>hf "Kolonlar düşey [MASK] taşır."</code>. BERT works with word pieces (WordPiece): a blank is one piece, not a whole word. Compare it with our model on the same sentences; measure what a large corpus and 12 layers make.',
        },
      },
      { links: [{ tab: "theory", section: "a-train" }] },
    ],
  },
  {
    id: "ac-exercises",
    title: { tr: "Bütün dosya ve alıştırmalar", en: "The whole file and exercises" },
    blocks: [
      { file: { whole: true } },
      {
        list: [
          {
            tr: '★ <code>fill</code> ile kendi cümlelerinizi deneyin: modelin iyi olduğu ("en [MASK] değer", "kesme [MASK]") ve kötü olduğu boşluklar hangileri? Aynı cümleyi <code>--positions none</code> ile de sorun.',
            en: '★ Try your own sentences with <code>fill</code>: which blanks is the model good at ("en [MASK] değer", "kesme [MASK]") and which bad? Ask the same sentence with <code>--positions none</code> too.',
          },
          {
            tr: "★ <code>train --heads 1</code> ve <code>--heads 5</code>: ilk beş isabet nasıl değişiyor? <code>heads</code> beş kafanın uzaklıklarını gösterir: biri yine yakına mı bakıyor?",
            en: "★ <code>train --heads 1</code> and <code>--heads 5</code>: how does top-5 change? <code>heads</code> shows the distances of five heads: does one still look near?",
          },
          {
            tr: "★ <code>train --freeze</code>: kelime vektörleri sabitken (yalnızca dikkat öğrenirken) kayıp ve isabet ne oluyor? Neden?",
            en: "★ <code>train --freeze</code>: with the word vectors fixed (only the attention learning) what happens to the loss and the hit rate? Why?",
          },
          {
            tr: "★★ <code>train --init random</code>: 6. bölümün vektörleri olmadan başlamak ne kadar kaybettiriyor? Tur sayısını artırınca fark kapanıyor mu?",
            en: "★★ <code>train --init random</code>: how much does starting without chapter 6's vectors cost? Does the gap close with more epochs?",
          },
          {
            tr: "★★ <code>--lr-words 0.003</code> (tek adım): doğrulama kaybının ve isabetin en iyi olduğu turlar ne zaman ayrılıyor? Saklanan modelin olasılıkları neden fazla emin?",
            en: "★★ <code>--lr-words 0.003</code> (one step): when do the best epochs of the validation loss and the hit rate part? Why are the kept model's probabilities overconfident?",
          },
          {
            tr: '★★ <code>train --branches betonarme hidrolik</code> ve <code>senses basınç --branches betonarme hidrolik</code>: yalnızca iki dalla eğitilen model "basınç"ın iki anlamını ne kadar ayırıyor?',
            en: '★★ <code>train --branches betonarme hidrolik</code> and <code>senses basınç --branches betonarme hidrolik</code>: how well does a model trained on two branches only tell the two meanings of "basınç" apart?',
          },
          {
            tr: '★★★ Öğrenilen konum vektörleri yazın (<code>positions = "learned"</code>: <code>nn.Parameter</code> ile 32 × 50) ve sinüslerle karşılaştırın. Eğitimde görülmeyen bir konumda (33. kelime) ne olur?',
            en: '★★★ Write learned position vectors (<code>positions = "learned"</code>: 32 × 50 with <code>nn.Parameter</code>) and compare them with the sines. What happens at a position never seen in training (the 33rd word)?',
          },
          {
            tr: "★★★ İkinci bir katman ekleyin: ilk katmanın çıktısı ikincinin girdisi olsun (aradaki ileri beslemeli ağ ve normalizasyonla birlikte bu, 8. bölümün Transformer bloğudur). Test isabeti nasıl değişiyor?",
            en: "★★★ Add a second layer: let the first layer's output be the second's input (with a feed-forward network and normalization between them, this is chapter 8's Transformer block). How does the test hit rate change?",
          },
        ],
      },
      {
        callout: "info",
        title: { tr: "Eğitim belgelerinden bağımsız değerlendirme", en: "An independent evaluation on held-out documents" },
        text: {
          tr: "Dört ağırlık ve konum birleşimini aynı eğitim sözlüğüyle karşılaştırın. <code>python Attention_Corpus.py compare --init train-word2vec</code> önce yalnız eğitim belgelerinden word2vec öğrenir. Sonra dört model aynı test boşluklarında ölçülür. Dosyalar <code>runs/attention-train-only/</code> altında tutulur.",
          en: "Compare the four weight and position combinations with the same training vocabulary. <code>python Attention_Corpus.py compare --init train-word2vec</code> first learns word2vec from the training documents alone. Then it scores four models on the same test blanks. It saves them in <code>runs/attention-train-only/</code>.",
        },
      },
      {
        callout: "info",
        title: { tr: "Modellerin dosya adları", en: "The models' file names" },
        text: {
          tr: "<code>train</code> modeli varsayılandan farklı ayarlarıyla adlandırır: <code>attention.pt</code>, <code>attention_mix-uniform.pt</code>, <code>attention_heads-5_epochs-10.pt</code>… Kısa bir deneme ana modelin üstüne yazmaz. <code>fill</code>, <code>attend</code>, <code>heads</code> ve <code>senses</code>'e eğitirken verdiğiniz ayarları verin; model yoksa önce eğitilir.",
          en: "<code>train</code> names a model after the settings that differ from the defaults: <code>attention.pt</code>, <code>attention_mix-uniform.pt</code>, <code>attention_heads-5_epochs-10.pt</code>… A quick test never overwrites the main model. Give <code>fill</code>, <code>attend</code>, <code>heads</code> and <code>senses</code> the settings you trained with; a missing model is trained first.",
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
  main: "#ac-main",
  toc: "#ac-toc",
  sections: CODE,
  widgets,
  kicker: { tr: "Adım", en: "Step" },
  source: { text: PY, name: F },
});
