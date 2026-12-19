/**
 * The Coding tab of chapter 6: a walk through Embeddings_Corpus.py, rendered by lesson.js. The excerpts are cut
 * from the file when the page is built (bundled as text), so they never drift from the code. The terminal outputs
 * are real runs of the file on the course's laptop (on the CPU). A button hands out the corpus as corpus.zip,
 * rebuilt in the browser from data/text-corpus.js (zip.ts), so it works offline too.
 */
import PY from "../../../../Embeddings_Corpus.py";
import { createLesson } from "../../shared/lesson.js";
import { h } from "../../shared/core.js";
import { loadCorpusFile } from "../../engines/text/corpus.ts";
import { corpusArchive } from "./zip.ts";
import { T, int, nf } from "./page.ts";

const R = String.raw;
const F = "Embeddings_Corpus.py";
const PACKAGES = "torch numpy matplotlib";

// ---------------------------------------------------------------------- real outputs of the file
const OUT = {
  words: ["$ python words_demo.py", "işik i̇zmir", "ışık izmir", "['izmir', 'deki', 'tbdy', 'ye', 'göre', 'm', 'alanda', 'c', 'beton']"],
  stats: [
    "$ python Embeddings_Corpus.py stats",
    "210 documents, 251632 words, 28081 different words; 13296 of them (47%) occur once",
    "most frequent: ve 6916, bir 5859, m 2711, bu 2646, için 2043, da 1988, iki 1405, mm 1338, ya 1213, de 1139, kn 1103, en 1024, aynı 1002, ile 971, su 925",
    "Zipf: the frequency of the r-th word falls like 1/r^0.77",
    "Heaps: after N words, about 3.5·N^0.74 different words (100000: 16866, 200000: 25064, 251632: 28081)",
    "",
    "the vocabulary, branch by branch:",
    "  Mekanik                     17078 words,  4241 different,  4241 new  ->   4241",
    "  Yapı statiği                16871 words,  3892 different,  2285 new  ->   6526",
    "  Betonarme                   17130 words,  4444 different,  2298 new  ->   8824",
    "  Çelik yapılar               16604 words,  4656 different,  2078 new  ->  10902",
    "  Ahşap ve yığma yapılar      16731 words,  4815 different,  2006 new  ->  12908",
    "  Yapı malzemesi              16327 words,  4711 different,  1994 new  ->  14902",
    "  Hidrolik                    16525 words,  4328 different,  1706 new  ->  16608",
    "  Ulaştırma ve trafik         16687 words,  4192 different,  1797 new  ->  18405",
    "  Yapı işletmesi              16543 words,  4542 different,  1815 new  ->  20220",
    "  Zemin mekaniği              16913 words,  4311 different,  1246 new  ->  21466",
    "  Deprem mühendisliği         16786 words,  4660 different,  1270 new  ->  22736",
    "  Su kaynakları               16701 words,  4711 different,  1434 new  ->  24170",
    "  Yol ve demiryolu            16468 words,  4591 different,  1063 new  ->  25233",
    "  İş sağlığı ve güvenliği     17206 words,  5292 different,  1694 new  ->  26927",
    "  Ölçme bilgisi               17062 words,  4211 different,  1154 new  ->  28081",
    "",
    "45 documents kept apart (3 per branch): 6.9% of their 54048 words never occur in the other documents, e.g. acilliği, adaptörle, adetler, adın, ahşapları, ahşaptır, akabilmesi, akarlar",
  ],
  bpe: [
    "$ python Embeddings_Corpus.py bpe",
    "2000 merges learned from 251632 words in 2.4 s",
    "the first 30: la er ka ir_ nd ya le ar de ma ta me in_ in il lı ir ve_ nı sı yü ek bir_ da ra sa li tı ol on",
    "pieces at the end of words (_ marks the end of a word): ler_ lar_ i_ r_ k_ in_ n_ me_ nın_ li_ lı_ z_ ma_ ları_ la_ nda_ leri_ inin_ sı_ dır_ ine_ le_ dan_ ü_ ini_ ndan_ na_ mak_ inde_ lır_",
    "where common suffixes were born: -lar merge 84, -ler merge 90, -ları merge 163, -dır merge 81, -nın merge 82",
    "tokens per word: 1.78",
    "  kolonlarımızdakiler: kolon ları mı z daki ler_",
    "  betonarme: betonarme_",
    "  debisinin: deb isinin_",
    "  şantiyedeki: şant iy ede ki_",
  ],
  hf: [
    "$ python Embeddings_Corpus.py hf",
    "our BPE: 2000 merges in 2.2 s; Hugging Face: 2000 merges in 0.35 s",
    "the first 188 merges are the same, in the same order; 1977 of 2000 are in both lists",
    "(the two break ties between pairs of equal count differently, so the order drifts apart, not the pieces)",
    "  kolonlarımızdakiler: ours kolon ları mı z daki ler_ | HF kolon ları mı z daki ler_",
    "  debisinin: ours deb isinin_ | HF deb isinin_",
    "  şantiyedeki: ours şant iy ede ki_ | HF şant iy ede ki_",
  ],
  cost: [
    "$ python Embeddings_Corpus.py cost",
    "30 documents in both languages: 28934 Turkish and 43132 English words",
    "  English text, English BPE:   59345 tokens  (1.38 per word)",
    "  Turkish text, Turkish BPE:   56991 tokens  (1.97 per word)  -> 0.96 times the English",
    "  Turkish text, English BPE:  126012 tokens  (4.36 per word)  -> 2.12 times the English",
    "  Turkish text, a Turkish BPE trained on the other 180 documents: 55721 tokens (1.93 per word)",
  ],
  search: [
    '$ python Embeddings_Corpus.py search "kolon donatısı paslanırsa ne olur"',
    "4382 paragraphs; the query's words in the vocabulary: donatısı, kolon, ne, olur",
    "",
    "0.251  Yapı işletmesi / Konut şantiyesi, bir hafta: 5. kat döşeme betonu, vinç planı, yağmur",
    "  6. kat kolon donatısı bitti (3 kolon grubu), kalıp devam. Vinç bugün sorunsuz. 5. kat kenar korkulukları kontrol edildi, 2 yerde bağlantı gevşekti, sıkıldı.",
    "",
    "0.242  Yapı işletmesi / Konut şantiyesi, bir hafta: 5. kat döşeme betonu, vinç planı, yağmur",
    "  Kalıpçı 6 kişi tamam. 6. kat kolon kalıbı yalnızca donatısı biten kolonlarda başlayabildi, cumartesi devam.",
    "",
    "0.241  Betonarme / Kiriş, kolon ve döşeme hesabından dört çözümlü örnek",
    "  **Verilenler:** Zemin katta bir iç kolon, kesiti 400 × 400 mm, boyuna donatısı 8Φ16. Üst katlardan kolona gelen karakteristik yükler, kolonların kendi ağırlığı dâhil, G = 1100 kN ve Q = 350 kN'dir. Kolon kısadır; narinlik etkisi ihmal edilebilir. Bu kontrolde kolon uçlarındaki küçük momentler göz ar",
    "",
    "0.200  Betonarme / Bir konut inşaatından üç haftalık şantiye günlüğü",
    "  Açık. 4. kat kolon filizlerine bulaşan beton temizlendi. S3 ve S9 filizleri dökümde 2–3 cm kaymış. Proje müellifine soruldu; önerisiyle hafif eğimle bükülerek düzeltildi. Kolon donatısı bağlanıyor.",
    "",
    "0.194  Betonarme / Kirişlerde eğilme ve eşdeğer basınç bloğu",
    "  Bazen kiriş yüksekliği mimari nedenlerle sınırlıdır ve tek donatılı kesit, izin verilen en büyük donatı oranıyla bile hesap momentini taşıyamaz. Bu durumda basınç bölgesine de donatı konur. Basınç donatısı As′, basınç kuvvetinin bir bölümünü betondan devralır. Böylece daha fazla çekme donatısı konab",
  ],
  search2: [
    '$ python Embeddings_Corpus.py search "kanalda debi nasıl ölçülür"',
    "4382 paragraphs; the query's words in the vocabulary: debi, kanalda, nasıl, ölçülür",
    "",
    "0.254  Hidrolik / Boru ve kanal hesapları: dört çözümlü problem",
    "  **Verilenler.** Genişliği b = 4,0 m olan yatay, dikdörtgen bir beton kanalda debi Q = 12 m³/s'dir. Kanaldaki bir düşey kapağın hemen mansabında derinlik y1 = 0,50 m ölçülmüştür.",
    "",
    "0.196  Hidrolik / Boru ve kanal hesapları: dört çözümlü problem",
    "  İdeal debi Qi = A2·V2 = 0,01767 × 8,119 = 0,1435 m³/s. Gerçek debi, katsayıyla düzeltilerek:",
    "",
    "0.195  Hidrolik / Boru ve kanal hesapları: dört çözümlü problem",
    "  **İstenen.** (a) Debi ve ortalama hız. (b) Froude sayısı ve akım rejimi. (c) Debi 12 m³/s'ye çıkarılırsa normal derinlik.",
    "",
    "0.192  Su kaynakları / Akış ve taşkın",
    "  Bir derenin debisi doğrudan sürekli ölçülemez; seviyesi ölçülür, debi bir bağıntıdan türetilir. Akım gözlem istasyonunda seviyeyi eşel (mira) dediğimiz cetvelden okuyan bir gözlemci ya da seviyeyi sürekli kaydeden bir limnigraf bulunur. Zaman zaman, farklı seviyelerde, debi doğrudan ölçülür. Klasik ",
    "",
    "0.185  Su kaynakları / Küçük bir dere havzası için taşkın hidrolojisi raporu",
    "  - 25 yıl tekerrürlü debi: Q₂₅ = 0,29 × 54 × 7,8/3,6 = 33,9 m³/s",
    "- 50 yıl tekerrürlü debi: Q₅₀ = 0,29 × 62 × 7,8/3,6 = 39,0 m³/s",
    "- 100 yıl tekerrürlü debi: Q₁₀₀ = 0,29 × 70 × 7,8/3,6 = 44,0 m³/s",
  ],
  classify: [
    "$ python Embeddings_Corpus.py classify",
    "3504 paragraphs to learn from, 878 to test (from 45 documents it never saw); 12435 words; 5.2 s",
    "correct: 79.4%",
    "confusion matrix (rows: the true branch, columns: the predicted one)",
    "  Mekanik             30   5   3   5   2   2   0   0   4   0   0   0   0   3   0",
    "  Yapı statiği         4  62   0   0   1   0   0   0   0   0   1   0   0   1   0",
    "  Betonarme            0   5  44   0   0   1   0   0   7   0   8   0   0   2   1",
    "  Çelik yapılar       18   5   2  21   2   4   0   0   0   0   6   0   0   0   0",
    "  Ahşap ve yığma yap   1   1   1   0  53   5   0   0   0   0   2   0   0   0   0",
    "  Yapı malzemesi       4   0   3   0   3  41   0   0   1   0   0   0   1   0   0",
    "  Hidrolik             1   0   0   0   0   0  52   0   0   0   0   7   0   0   1",
    "  Ulaştırma ve trafi   0   0   0   0   0   1   5  51   0   0   0   0   0   0   0",
    "  Yapı işletmesi       0   1   0   0   0   0   0   0  67   0   0   0   0   3   0",
    "  Zemin mekaniği       0   0   2   0   0   2   2   0   0  39   0   0   0   0   0",
    "  Deprem mühendisliğ   0   0   6   0   1   0   0   0   0   1  48   0   0   0   0",
    "  Su kaynakları        0   0   1   1   0   1   3   0   0   0   0  63   3   0   0",
    "  Yol ve demiryolu     0   0   0   0   0   3   0   1   1  11   1   0  31   0   0",
    "  İş sağlığı ve güve   0   1   1   0   0   0   0   1   0   0   1   0   1  50   0",
    "  Ölçme bilgisi        0   1   0   0   0   0   0   0   0   0   1   1   0   0  45",
    "the words that speak most for each branch (its largest weights):",
    "  Mekanik: kuvvet, gerilme, sürtünme, çelik, ı, kesit",
    "  Yapı statiği: x, moment, yük, mesnet, kn, kablo",
    "  Betonarme: donatı, öğrenci, kesme, paspayı, betonun, etriye",
    "  Çelik yapılar: bulon, burkulma, kaynak, dikiş, profil, levha",
    "  Ahşap ve yığma yapılar: duvar, ahşap, duvarın, nem, kereste, harç",
    "  Yapı malzemesi: çimento, beton, su, betonun, kum, kireç",
    "  Hidrolik: su, boru, akım, pompa, basınç, p",
    "  Ulaştırma ve trafik: otobüs, taşıt, sn, yeşil, yolculuk, yolcu",
    "  Yapı işletmesi: tl, kamyon, ekskavatör, gün, sözleşme, iş",
    "  Zemin mekaniği: kil, kpa, zemin, zeminin, konsolidasyon, kayma",
    "  Deprem mühendisliği: bina, kat, fay, perde, hasar, kolonlar",
    "  Su kaynakları: yağış, yıl, su, yağışın, seviye, hazne",
    "  Yol ve demiryolu: bitüm, dingil, tekerlek, yarma, balast, ray",
    "  İş sağlığı ve güvenliği: iskele, iş, çalışan, düşme, db, korkuluk",
    "  Ölçme bilgisi: uzunluk, hata, grad, koordinat, yükseklik, harita",
  ],
  ppmi: [
    "$ python Embeddings_Corpus.py ppmi",
    "6775 words; 1143355 filled cells of the co-occurrence matrix (window 5; every pair twice, a b and b a), 1075180 of them above chance (PPMI > 0); SVD in 2.1 s",
    "the largest singular values: 599.7, 215.5, 201.4, 180.1, 178.0, 163.0, 155.5, 152.2, 141.0, 132.6 … 88.1",
    "saved runs\\embeddings\\ppmi_w5_d50.npz",
  ],
  train: [
    "$ python Embeddings_Corpus.py train --seed 0 --device cpu",
    "6775 words with at least 5 occurrences; 50 dimensions, window 5, 5 noise words per pair, seed 0, on cpu",
    "epoch   1  1172187 pairs  loss per pair 3.1225  (7 s)",
    "epoch   5  1170429 pairs  loss per pair 2.3493  (31 s)",
    "epoch  10  1174524 pairs  loss per pair 2.1800  (61 s)",
    "epoch  15  1171895 pairs  loss per pair 2.1094  (92 s)",
    "epoch  20  1172039 pairs  loss per pair 2.0699  (125 s)",
    "epoch  25  1171567 pairs  loss per pair 2.0436  (163 s)",
    "epoch  30  1173696 pairs  loss per pair 2.0259  (195 s)",
    "saved runs\\embeddings\\sgns_w5_d50_s0.npz",
  ],
  train1: [
    "$ python Embeddings_Corpus.py train --seed 1 --device cpu",
    "6775 words with at least 5 occurrences; 50 dimensions, window 5, 5 noise words per pair, seed 1, on cpu",
    "epoch   1  1169758 pairs  loss per pair 3.1181  (7 s)",
    "…",
    "epoch  30  1172643 pairs  loss per pair 2.0266  (188 s)",
    "saved runs\\embeddings\\sgns_w5_d50_s1.npz",
  ],
  gensim: [
    "$ python Embeddings_Corpus.py gensim",
    "Word2Vec: 6775 words, 29 s",
    "FastText: 6775 words and their letter pieces, 70 s",
    "  kolon: Word2Vec kiriş, kolonlar, kolonu, kolonun, mafsallar | FastText kolonu, kolonun, kolonlarla, kolona, kolondan",
    "  kolonlarımızdakiler: Word2Vec not in its vocabulary | FastText (from its pieces) kolonları, kolonlar, kolonlara, kolonların, kolonlarında",
    "  paslanırsa: Word2Vec not in its vocabulary | FastText (from its pieces) paslanır, paslanmaz, paslanmaya, çelikten, paslı",
    "  Word2Vec: basınç - beton + donatı = çekme 0.78, negatiftir 0.66, ac 0.65",
    "  FastText: basınç - beton + donatı = çekme 0.74, başlıktaki 0.66, donatıdaki 0.64",
  ],
  neighbors: [
    "$ python Embeddings_Corpus.py neighbors kolon debi kavşak şerit kemer şiddet",
    "kolon: kolonun 0.81, kolonlar 0.77, kolona 0.74, kolonu 0.73, kiriş 0.72, kolonların 0.71, aksları 0.71, donatısı 0.71, perdenin 0.70, sıklaştırılır 0.69",
    "debi: düşümü 0.73, debide 0.73, devirde 0.73, debilerde 0.72, debiyle 0.71, istasyonunun 0.71, kesişim 0.70, süreklilik 0.69, debisi 0.69, qk 0.68",
    "kavşak: yaklaşımında 0.80, mesafenin 0.78, yayalar 0.76, duraklar 0.75, kavşakta 0.74, geçidin 0.74, dönüşler 0.74, taşıtla 0.73, taşıt 0.73, sinyalli 0.73",
    "şerit: şeridin 0.72, şeride 0.69, şeritte 0.67, şeritle 0.65, taşıt 0.63, gerginlik 0.61, çocuk 0.61, duraklar 0.60, adımla 0.60, elektronik 0.59",
    "kemer: kemerin 0.85, kemerde 0.70, kemeri 0.69, kemerler 0.67, yaramaz 0.67, düşmeyi 0.66, binadan 0.65, kancayı 0.64, yaşam 0.63, çaprazlar 0.62",
    "şiddet: olasılık 0.87, zararın 0.72, şiddeti 0.68, ölçeği 0.67, puanı 0.67, tehlikenin 0.64, puanlı 0.63, büyüklük 0.62, tanımın 0.61, numaralı 0.61",
  ],
  neighborsPpmi: [
    "$ python Embeddings_Corpus.py neighbors kolon şerit --model ppmi",
    "kolon: kolonun 0.88, kolonların 0.76, kolonlar 0.74, kiriş 0.73, kolonu 0.71, perde 0.70, kat 0.70, çerçevenin 0.70, uçlarında 0.70, donatısı 0.69",
    "şerit: taşıt 0.66, şeridin 0.66, şeritle 0.65, şeride 0.63, gerginlik 0.60, şeritte 0.60, yolun 0.60, kırmızı 0.59, devrede 0.59, kuyrukta 0.58",
  ],
  analogy: [
    "$ python Embeddings_Corpus.py analogy beton basınç donatı",
    "beton : basınç = donatı : ?   (basınç - beton + donatı)",
    "  çekme 0.68, çubuğunda 0.66, negatiftir 0.66, ac 0.64, fc 0.64",
    "  with beton, basınç and donatı kept, the nearest word would be: basınç",
    "$ python Embeddings_Corpus.py analogy çelik korozyon ahşap --model ppmi",
    "çelik : korozyon = ahşap : ?   (korozyon - çelik + ahşap)",
    "  çürüme 0.78, ılık 0.68, ortamın 0.66, mantar 0.65, çürümez 0.65",
    "  with çelik, korozyon and ahşap kept, the nearest word would be: çürüme",
    "$ python Embeddings_Corpus.py analogy çelik çeliğin beton",
    "çelik : çeliğin = beton : ?   (çeliğin - çelik + beton)",
    "  dayanıma 0.71, betonun 0.71, aderans 0.65, hamurun 0.64, çimentonun 0.63",
    "  with çelik, çeliğin and beton kept, the nearest word would be: çeliğin",
  ],
  align: [
    "$ python Embeddings_Corpus.py align",
    "skip-gram, seed 0 and skip-gram, seed 1: cosine of a word's two vectors -0.07, after Procrustes 0.91; the 10 nearest neighbours overlap 58%",
    "skip-gram, seed 0 and counting (PPMI + SVD): cosine of a word's two vectors -0.03, after Procrustes 0.73; the 10 nearest neighbours overlap 36%",
  ],
  map: ["$ python Embeddings_Corpus.py map --branches betonarme hidrolik ulastirma-trafik", "saved runs\\embeddings\\map.png"],
};

// ---------------------------------------------------------------------- corpus.zip, made in the browser
function save(name: string, bytes: Uint8Array): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/zip" }));
  const link = h("a", { href: url, download: name, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const widgets = {
  zip: (): HTMLElement => {
    const button = h("button", {
      type: "button",
      class: "btn small primary run-download ec-zip-button",
      text: `⬇ ${T({ tr: "corpus.zip dosyasını indir", en: "Download corpus.zip" })}`,
    }) as HTMLButtonElement;
    const status = h("span", { class: "ec-zip-status", role: "status" });
    button.addEventListener("click", async () => {
      button.disabled = true;
      status.textContent = T({ tr: "Hazırlanıyor…", en: "Preparing…" });
      try {
        const file = await loadCorpusFile();
        const zip = corpusArchive(file);
        save("corpus.zip", zip);
        const mb = nf(zip.length / 1e6, 1);
        status.textContent = T({
          tr: `${int(file.docs.length)} belge ve README, ${mb} MB`,
          en: `${int(file.docs.length)} documents and a README, ${mb} MB`,
        });
      } catch {
        status.textContent = T({ tr: "Derlem yüklenemedi.", en: "The corpus could not be loaded." });
      } finally {
        button.disabled = false;
      }
    });
    return h("div", { class: "run-actions ec-zip" }, button, status);
  },
};

// ---------------------------------------------------------------------- the steps
const CODE = [
  {
    id: "ec-plan",
    title: { tr: "Ne yapacağız?", en: "What will we do?" },
    blocks: [
      {
        p: {
          tr: R`Bu bölümün sayılarını tek bir dosyayla, <code>${F}</code> ile yeniden üreteceğiz. Gömme uzayı sekmesindeki üç model (iki word2vec ve bir PPMI) bu dosyayla eğitildi; Eğitim sekmesi de aynı algoritmaları aynı rastgele sayılarla tarayıcıda çalıştırır. Akış:`,
          en: R`We will reproduce this chapter's numbers with one file, <code>${F}</code>. The three models of the Embedding space tab (two word2vec models and a PPMI one) were trained with it, and the Training tab runs the same algorithms with the same random numbers in the browser. The flow:`,
        },
      },
      {
        list: [
          {
            tr: R`<b>Derlem:</b> 15 dalda 210 belge; Türkçe küçük harf ve kelimeler.`,
            en: R`<b>The corpus:</b> 210 documents on 15 branches; Turkish lower case, and words.`,
          },
          {
            tr: R`<b>Kelimeler:</b> Zipf ve Heaps yasaları, hiç görülmemiş kelimeler.`,
            en: R`<b>Words:</b> Zipf's and Heaps' laws, words never seen.`,
          },
          {
            tr: R`<b>Token'lar:</b> BPE'yi sıfırdan yazmak, aynısını Hugging Face ile yapmak, Türkçenin token bedeli.`,
            en: R`<b>Tokens:</b> BPE written from scratch, the same with Hugging Face, what Turkish costs in tokens.`,
          },
          {
            tr: R`<b>Seyrek vektörler:</b> TF-IDF ile arama, bir paragrafın dalını bulmak.`,
            en: R`<b>Sparse vectors:</b> TF-IDF search, and finding a paragraph's branch.`,
          },
          {
            tr: R`<b>Yoğun vektörler:</b> saymak (PPMI ve SVD) ve tahmin etmek (word2vec, PyTorch ile); sonra gensim ve FastText.`,
            en: R`<b>Dense vectors:</b> counting (PPMI and SVD) and predicting (word2vec, with PyTorch); then gensim and FastText.`,
          },
          {
            tr: R`<b>Uzayı okumak:</b> komşular, analojiler, iki eğitimi bir dönmeyle üst üste koymak, bir harita.`,
            en: R`<b>Reading the space:</b> neighbours, analogies, laying two trainings on each other with a rotation, a map.`,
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
              "<code>stats</code>",
              { tr: "kelimeler, Zipf ve Heaps, dal dal sözlük", en: "words, Zipf and Heaps, the vocabulary branch by branch" },
            ],
            [
              "<code>bpe</code>",
              {
                tr: "BPE'yi eğitir: ilk birleştirmeler ve bulduğu ekler; <code>--word</code> bir kelimeyi böler",
                en: "trains BPE: its first merges and the suffixes it finds; <code>--word</code> splits a word",
              },
            ],
            [
              "<code>hf</code>",
              { tr: "aynı BPE, Hugging Face'in tokenizers kütüphanesiyle", en: "the same BPE with Hugging Face's tokenizers library" },
            ],
            [
              "<code>cost</code>",
              { tr: "aynı belgeler Türkçe ve İngilizce: kaç token?", en: "the same documents in Turkish and English: how many tokens?" },
            ],
            ['<code>search "…"</code>', { tr: "paragraflarda TF-IDF araması", en: "a TF-IDF search in the paragraphs" }],
            [
              "<code>classify</code>",
              { tr: "paragraf hangi daldan? (softmax regresyonu)", en: "which branch is a paragraph from? (softmax regression)" },
            ],
            ["<code>ppmi</code>", { tr: "saymak: birlikte görülme, PPMI ve SVD", en: "counting: co-occurrence, PPMI and SVD" }],
            [
              "<code>train</code>",
              {
                tr: "tahmin etmek: word2vec (negatif örneklemeli skip-gram); <code>--seed 1</code> ikinci eğitim",
                en: "predicting: word2vec (skip-gram with negative sampling); <code>--seed 1</code> a second training",
              },
            ],
            [
              "<code>gensim</code>",
              {
                tr: "gensim'in Word2Vec'i ve FastText; hiç görülmemiş kelimeler",
                en: "gensim's Word2Vec and FastText; words never seen",
              },
            ],
            [
              "<code>neighbors kolon</code>",
              {
                tr: "en yakın komşular; <code>--model ppmi</code> sayma modeliyle",
                en: "the nearest neighbours; <code>--model ppmi</code> with the counting model",
              },
            ],
            ["<code>analogy beton basınç donatı</code>", { tr: "beton : basınç = donatı : ?", en: "beton : basınç = donatı : ?" }],
            [
              "<code>align</code>",
              {
                tr: "iki tohum ve iki yöntem, bir dönmeyle üst üste (Procrustes)",
                en: "two seeds and two methods, laid on each other by a rotation (Procrustes)",
              },
            ],
            [
              "<code>map</code>",
              {
                tr: "seçilen dalların kelimelerinin haritası (PCA); <code>--branches</code> dalları seçer",
                en: "a map of the chosen branches' words (PCA); <code>--branches</code> chooses them",
              },
            ],
          ],
        },
      },
      {
        p: {
          tr: R`Derlem dosyanın yanında, <code>corpus/</code> klasöründe olmalı. Proje klasörünüz varsa hazırdır. Yoksa buradan indirip <code>${F}</code> dosyasının yanına koyun: dosya onu ilk çalıştırmada kendisi açar. Arşivde 240 belge (210 Türkçe, 30 İngilizce çeviri) ve metinleri kimin yazdığını anlatan kısa bir README var.`,
          en: R`The corpus must sit next to the file, in the folder <code>corpus/</code>. If you have the project folder, it is ready. If not, download it here and put it next to <code>${F}</code>: the file unpacks it on its first run. The archive holds 240 documents (210 in Turkish, 30 English translations) and a short README that says who wrote the texts.`,
        },
      },
      { widget: "zip" },
      {
        run: {
          file: F,
          text: PY,
          packages: PACKAGES,
          args: "stats",
          writefile: true,
          colabStep: {
            tr: "Yukarıdaki düğmeyle **corpus.zip**'i indirin. Colab'da sol kenardaki **Dosyalar** simgesine (📁) tıklayıp zip'i oraya sürükleyin. Açmanız gerekmez: dosya ilk çalıştırmada açar.",
            en: "Download **corpus.zip** with the button above. In Colab, click the **Files** icon (📁) on the left edge and drag the zip there. No need to unpack it: the file does that on its first run.",
          },
          colab: {
            tr: "Colab'da PyTorch, NumPy ve Matplotlib hazırdır; `hf` ve `gensim` adımları için önce `!pip install tokenizers gensim` çalıştırın. Sonuçlar `runs/embeddings` klasörüne yazılır ve oturum kapanınca silinir. Zip de silinir: yeni bir oturumda yeniden yükleyin.",
            en: "Colab already has PyTorch, NumPy and Matplotlib; for the `hf` and `gensim` steps run `!pip install tokenizers gensim` first. The results are written to the `runs/embeddings` folder and deleted when the session ends. So is the zip: upload it again in a new session.",
          },
          install: {
            tr: "corpus.zip'i de aynı klasöre koyun. `hf` ve `gensim` adımları için: `.venv\\Scripts\\python.exe -m pip install tokenizers gensim`.",
            en: "Put corpus.zip in the same folder too. For the `hf` and `gensim` steps: `.venv\\Scripts\\python.exe -m pip install tokenizers gensim`.",
          },
          extra: {
            tr: "Hangi yolu seçerseniz seçin corpus.zip (ya da açılmış `corpus/` klasörü) dosyanın yanında olmalı. CPU yeter: `stats`, `bpe` ve `ppmi` birkaç saniye, `classify` 5 saniye, `train` 30 turla yaklaşık 3–4 dakika, `gensim` 2 dakika sürer.",
            en: "Whichever way you choose, corpus.zip (or the unpacked `corpus/` folder) must sit next to the file. A CPU is enough: `stats`, `bpe` and `ppmi` take seconds, `classify` 5 seconds, `train` about 3–4 minutes for 30 epochs, `gensim` 2 minutes.",
          },
        },
      },
      { links: [{ tab: "theory", section: "e-intro" }, { tab: "train" }] },
    ],
  },
  {
    id: "ec-settings",
    title: { tr: "Ayarlar ve rastgele sayılar", en: "Settings and random numbers" },
    blocks: [
      {
        p: {
          tr: R`Dosyanın başındaki sayılar sözlüğü ve iki gömme yöntemini belirler. Çoğu word2vec'in kendi varsayılanıdır (pencere 5, 5 gürültü kelimesi, t = 0,001, adım 0,025, en az 5 geçiş). Derlemimiz küçük olduğu için boyut 100 yerine 50, tur sayısı 5 yerine 30.`,
          en: R`The numbers at the top of the file set the vocabulary and both embedding methods. Most are word2vec's own defaults (window 5, 5 noise words, t = 0.001, step 0.025, at least 5 occurrences). Our corpus is small, so the dimension is 50 instead of 100, and there are 30 epochs instead of 5.`,
        },
      },
      {
        file: {
          from: "#--------------- Hyperparameters",
          to: "#-----------------------------------------------#",
          notes: [
            {
              at: "MIN_COUNT = 5",
              text: {
                tr: "28.081 farklı kelimenin 6.775'i en az 5 kez geçer; yalnızca onlar vektör alır. Bir kez görülmüş bir kelimeden anlam öğrenilemez.",
                en: "6,775 of the 28,081 different words occur at least 5 times; only they get a vector. Nothing can be learned from a word seen once.",
              },
            },
            {
              at: "SUBSAMPLE = 1e-3",
              text: {
                tr: 'Çok sık kelimeler her turda rastgele atılır: "ve" ancak %21 olasılıkla kalır. Yalnızca en sık 31 kelime etkilenir; en fazla 557 kez geçen her kelime hep kalır.',
                en: 'Very frequent words are dropped at random in every epoch: "ve" stays with a probability of only 21%. Only the 31 most frequent words are affected; every word with at most 557 occurrences always stays.',
              },
            },
            {
              at: "ALPHA = 0.75",
              text: {
                tr: "Sayıların 0,75. kuvveti nadir kelimeleri biraz yukarı çeker: gürültü kelimelerinin dağılımında da PPMI'ın bağlam olasılıklarında da.",
                en: "Raising counts to the power 0.75 lifts rare words a little: in the distribution of the noise words and in the context probabilities of PPMI alike.",
              },
            },
            {
              at: "LR = 0.025",
              text: {
                tr: "Adım her yığında biraz küçülür ve son turun sonunda 0,025'in on binde birine iner.",
                en: "The step shrinks a little with every batch and ends at a ten-thousandth of 0.025 at the end of the last epoch.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Rastgele sayılar Python'un ya da NumPy'nin kendi üretecinden değil, 32 bitlik küçük bir üreteçten (mulberry32) gelir. Aynı tohumla sayfanın JavaScript'i de aynı sayıları üretir: bu yüzden sayfadaki ve Colab'daki eğitimler aynı kelimeleri atar, aynı pencereleri ve aynı gürültü kelimelerini çeker. Karıştırma da (Fisher–Yates) iki tarafta aynı sırayla yapılır.`,
          en: R`The random numbers come not from Python's or NumPy's own generator but from a small 32-bit one (mulberry32). With the same seed the page's JavaScript makes the same numbers: that is why a training on the page and one in Colab drop the same words and draw the same windows and the same noise words. Shuffling (Fisher–Yates) is done in the same order on both sides too.`,
        },
      },
      {
        file: {
          from: "class Rand:",
          to: "    return np.array(order, dtype=np.int64)",
          notes: [
            {
              at: "a = (self.a + self.STEP * np.arange(1, m + 1, dtype=np.uint64)) & self.MASK",
              text: {
                tr: "Durum her sayıda yalnızca sabit bir miktar artar: m sayının durumları bir kerede a + STEP, a + 2·STEP, … olur. NumPy bir milyon sayıyı böylece tek seferde üretir.",
                en: "The state only goes up by a constant with each number: the states of m numbers are a + STEP, a + 2·STEP, … at once. That way NumPy makes a million numbers in one go.",
              },
            },
            {
              at: "picks = (rand.uniform(n - 1) * np.arange(n, 1, -1)).astype(np.int64).tolist()",
              text: {
                tr: "Fisher–Yates sondan başlar: i. yerle 0 … i arasından seçilen bir yer değiş tokuş edilir.",
                en: "Fisher–Yates starts from the end: place i is swapped with a place chosen among 0 … i.",
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: "ec-corpus",
    title: { tr: "Derlemi okumak", en: "Reading the corpus" },
    blocks: [
      {
        p: {
          tr: R`Bir belge, başında iki <code>---</code> satırı arasında bilgileri (dal, tür, başlık, dil) duran bir Markdown dosyasıdır. Kelimeler harf dizileridir: önce Unicode NFC, sonra Türkçe küçük harf, sonra harf olmayan her şey ayırıcıdır. Python'un <code>lower()</code>'ı Türkçeyi bilmez: I'yı i'ye, İ'yi de i ile bir birleşen noktaya çevirir.`,
          en: R`A document is a Markdown file with its details (branch, kind, title, language) between two <code>---</code> lines at the top. Words are runs of letters: first Unicode NFC, then Turkish lower case, then everything that is not a letter separates words. Python's <code>lower()</code> does not know Turkish: it turns I into i, and İ into i and a combining dot.`,
        },
      },
      {
        file: {
          from: "def tr_lower(text):",
          to: "    return out",
          notes: [
            {
              at: 'text = unicodedata.normalize("NFC", text)',
              text: {
                tr: "Aynı ş iki biçimde yazılabilir: tek bir kod noktası ya da s ile bir birleşen çengel. NFC hepsini tek kod noktasına çevirir; yoksa aynı kelime iki farklı kelime sayılırdı.",
                en: "The same ş can be written in two ways: one code point, or s and a combining cedilla. NFC turns them all into the one code point; otherwise the same word would count as two different words.",
              },
            },
            {
              at: "if run.isalpha():",
              text: {
                tr: "\\w ², ³ ve ₁ gibi işaretleri de alır (sayıdırlar ama rakam değil); onları kesip atarız: m² 'm' kelimesi olur.",
                en: "\\w also takes signs like ², ³ and ₁ (numbers, though not digits); we cut them out: m² becomes the word 'm'.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Dosyanın yanındaki küçük bir betikle deneyelim:`,
          en: R`Let us try it with a small script next to the file:`,
        },
      },
      {
        code: `import Embeddings_Corpus as E
print("IŞIK İzmir".lower())        # Python's own
print(E.tr_lower("IŞIK İzmir"))
print(E.words("İzmir'deki TBDY'ye göre 30 m² alanda C30/37 beton"))`,
        name: "words_demo.py",
      },
      { term: "PowerShell", lines: OUT.words },
      {
        p: {
          tr: R`Ayırıcılar her şeyi böler: "TBDY'ye" iki kelime olur, "C30/37" yalnızca "c", sayılar hiç kelime değildir. Basit ama tutarlı bir kural; sayfadaki motor da aynısını yapar. <code>read_corpus</code> bir dilin belgelerini okur: her alt klasör bir dal, İngilizce çeviriler dalın <code>en/</code> klasöründe.`,
          en: R`The separators split everything: "TBDY'ye" becomes two words, "C30/37" only "c", and numbers are no words at all. A simple rule, but a consistent one; the page's engine does the same. <code>read_corpus</code> reads the documents of one language: every subfolder is a branch, and the English translations are in the branch's <code>en/</code> folder.`,
        },
      },
      {
        file: {
          from: "def read_text(path):",
          to: "    return docs",
          notes: [
            {
              at: 'text = data.decode("cp1254", errors="replace")',
              text: {
                tr: "Eski Windows düzenleyicileri Türkçe metni cp1254 ile kaydeder: dosya UTF-8 değilse onu dener.",
                en: "Older Windows editors save Turkish text in cp1254: if a file is not UTF-8, that is tried.",
              },
            },
            {
              at: 'return [f for f in sorted(folder.glob("*.md")) if read_text(f).startswith("---")] + sorted(folder.glob("*.txt"))',
              text: {
                tr: "Başında --- başlığı olmayan .md dosyaları (README gibi) belge sayılmaz; .txt dosyalarının hepsi belgedir.",
                en: "A .md file without a --- header at the top (a README, say) is not a document; every .txt file is.",
              },
            },
            {
              at: "if not root.exists() and root == CORPUS and archive.exists():",
              text: {
                tr: "corpus.zip dosyanın yanındaysa ilk çalıştırmada açılır.",
                en: "If corpus.zip sits next to the file, it is unpacked on the first run.",
              },
            },
            {
              at: 'if [f.name for f in folders] == ["corpus"] and not texts_in(root):',
              text: {
                tr: "Windows'un \"Tümünü ayıkla\"sı zip'i kendi adında bir klasöre açar ve corpus/corpus/ oluşur: dosya bunu da tanır.",
                en: 'Windows\' "Extract All" unpacks the zip into a folder of its own name, which gives corpus/corpus/: the file recognises that too.',
              },
            },
            {
              at: 'for folder in sorted(p for p in root.iterdir() if p.is_dir() and p.name not in ("dallar", "en")):',
              text: {
                tr: "Klasörler alfabe sırasıyla okunur. dallar/ yazarlara verilen yönergeler, en/ çevirilerdir; ikisi de dal değildir.",
                en: "The folders are read in alphabetical order. dallar/ holds the briefs given to the writers, en/ the translations; neither is a branch.",
              },
            },
            {
              at: "doc.words = words(body, lang)",
              text: {
                tr: "Kelimeler bir kez ayrılır ve belgeyle saklanır: sonraki bütün adımlar bu listeyi kullanır.",
                en: "The words are split once and kept with the document: every later step uses this list.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Arama ve sınıflandırma belgeleri değil paragrafları okur: boş satırlarla ayrılmış, en az 10 kelimelik bloklar. Her daldan rastgele 3 belge bir kenara ayrılır: sınıflandırıcı onların hiçbir paragrafını görmez, <code>stats</code> da onlarla hiç görülmemiş kelimeleri ölçer.`,
          en: R`Search and classification read paragraphs, not documents: blocks between blank lines with at least 10 words. 3 documents of every branch are set aside at random: the classifier never sees a paragraph of them, and <code>stats</code> measures the words never seen with them.`,
        },
      },
      { file: { from: "def paragraphs(docs, min_words=10):", to: "    return held" } },
      { links: [{ tab: "theory", section: "e-text" }, { tab: "tokenizer" }] },
    ],
  },
  {
    id: "ec-zipf",
    title: { tr: "Zipf ve Heaps yasaları", en: "Zipf's and Heaps' laws" },
    blocks: [
      {
        p: {
          tr: R`Zipf: r. en sık kelime, birincinin yaklaşık \(1/r^s\)'i kadar geçer; s, log–log çizimde ilk 1000 sıradan geçen en küçük kareler doğrusunun eğimidir. Heaps: N kelimelik bir metinde yaklaşık \(K N^{\beta}\) farklı kelime vardır. Belgeler rastgele bir sırayla okunur ve farklı kelime sayısı belli N'lerde not edilir.`,
          en: R`Zipf: the r-th most frequent word occurs about \(1/r^s\) times as often as the first; s is the slope of the least-squares line through the top 1000 ranks on a log–log plot. Heaps: a text of N words has about \(K N^{\beta}\) different words. The documents are read in a random order, and the number of different words is noted at certain N.`,
        },
      },
      {
        file: {
          from: "def line_fit(x, y):",
          to: "    return beta, math.exp(log_k), points",
          notes: [
            {
              at: "f = sorted(counts.values(), reverse=True)[:top]",
              text: {
                tr: "Yalnızca ilk 1000 sıra: kuyrukta aynı sayıda geçen binlerce kelime (13.296 kelime bir kez) basamaklar oluşturur ve doğruyu kendine çeker.",
                en: "Only the top 1000 ranks: in the tail thousands of words share a count (13,296 words occur once), make steps and pull the line towards them.",
              },
            },
            {
              at: "for i in shuffled(len(docs), Rand(seed)):",
              text: {
                tr: "Belgeler dal dal okunsaydı her yeni dal eğride bir sıçrama yapardı; rastgele sıra eğriyi düzgünleştirir.",
                en: "Read branch by branch, every new branch would make a jump in the curve; a random order makes it smooth.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.stats },
      {
        p: {
          tr: R`28.081 farklı kelimenin yarısına yakını (%47) yalnızca bir kez geçiyor. Dal dal tabloda yeni kelimeler azalıyor ama bitmiyor: on beşinci dal bile 1.154 yeni kelime getiriyor. Ayrılan 45 belgenin kelimelerinin %6,9'u diğer belgelerin hiçbirinde yok; kelime düzeyindeki bir sözlük bunlara bir numara veremez. Sıradaki adımın, BPE'nin, çözdüğü sorun bu.`,
          en: R`Almost half (47%) of the 28,081 different words occur only once. In the branch-by-branch table new words get fewer but do not stop: even the fifteenth branch brings 1,154 new words. 6.9% of the words of the 45 documents set aside occur in none of the other documents; a vocabulary of words cannot give them a number. That is the problem the next step, BPE, solves.`,
        },
      },
      {
        links: [
          { tab: "theory", section: "e-words" },
          { tab: "math", section: "em-zipf" },
        ],
      },
    ],
  },
  {
    id: "ec-bpe",
    title: { tr: "BPE'yi sıfırdan yazmak", en: "BPE from scratch" },
    blocks: [
      {
        p: {
          tr: R`[[bpe|BPE]] (Sennrich, Haddow ve Birch 2016) her kelimeyi harflerine böler ve son harfi kelime sonu işaretiyle (<code>&lt;/w&gt;</code>) işaretler; sonra en sık yan yana gelen iki parçayı birleştirir ve bunu tekrarlar. Saf hâli (her adımda bütün çiftleri baştan say, en yükseğini seç, birleştir) 2000 birleştirmede çok yavaştır. Bizimki yalnızca birleştirmenin dokunduğu kelimelerin çiftlerini günceller ve sıradaki en sık çifti bir öncelik kuyruğu (<b>heap</b>; eğitimdeki <i>batch</i> ile karışmaması için İngilizce adıyla anıyoruz) ile bulur.`,
          en: R`[[bpe|BPE]] (Sennrich, Haddow and Birch 2016) splits every word into its letters and marks the last one with an end-of-word sign (<code>&lt;/w&gt;</code>); then it merges the two neighbouring pieces seen together most often, and repeats. The naive loop (recount every pair, pick the max, merge) is very slow for 2000 merges. Ours updates only the pairs of the words a merge touches, and finds the next most frequent pair with a priority queue (<b>heap</b>).`,
        },
      },
      {
        file: {
          from: "def train_bpe(word_list, merges=MERGES):",
          to: "    return out",
          notes: [
            {
              at: "syms = [list(w[:-1]) + [w[-1] + END] for w in vocab]",
              text: {
                tr: "Her farklı kelime sayısıyla birlikte bir kez tutulur: 251 bin kelime yerine 28 bin.",
                en: "Every different word is kept once, with its count: 28 thousand words instead of 251 thousand.",
              },
            },
            {
              at: "where = defaultdict(set)",
              text: {
                tr: "Hangi çift hangi kelimelerde: bir birleştirme yalnızca bu kelimelere dokunur.",
                en: "Which pair is in which words: a merge touches only these words.",
              },
            },
            {
              at: "heap = [(-c, p) for p, c in count.items()]",
              text: {
                tr: "Heap (−sayı, çift) sıralar: sayılar eşitse alfabede önce gelen çift önce çıkar. Sayfa da aynı kuralı izler, bu yüzden iki taraf aynı birleştirmeleri öğrenir.",
                en: "The heap sorts (−count, pair): of equal counts, the pair that sorts first comes out first. The page follows the same rule, so both sides learn the same merges.",
              },
            },
            {
              at: "if count.get(p) != -c:",
              text: {
                tr: "Heap'teki eski kayıtlar silinmez, sırası gelince atlanır: sayısı değişen çift heap'e yeni sayısıyla yeniden girer.",
                en: "Old entries are not removed from the heap but skipped when they come up: a pair whose count changed goes into the heap again with its new count.",
              },
            },
            {
              at: "if -c < 2:",
              text: {
                tr: "En sık çift bile bir kez geçiyorsa durulur: ondan bir parça yapmanın anlamı yoktur.",
                en: "If even the most frequent pair occurs only once, it stops: a piece made of it would be no use.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Öğrenilen birleştirmelerle bir kelimeyi bölmek: komşu parçalar arasında en erken öğrenilmiş birleştirme önce uygulanır; uygulanacak birleştirme kalmayınca durulur. Derlemde hiç görülmemiş bir kelime de böylece bölünür.`,
          en: R`Splitting a word with the learned merges: among neighbouring pieces, the merge learned earliest goes first, until no merge applies. A word the corpus never had is split the same way.`,
        },
      },
      { file: { from: "class BPE:", to: "        return sum(len(self.split(w)) for w in word_list)" } },
      { term: "PowerShell", lines: OUT.bpe },
      {
        p: {
          tr: R`İlk birleştirmeler sık harf çiftleridir (la, er, ka); kelime sonu işaretli parçalar (<code>ir_</code>, <code>in_</code>) erkenden gelir. Kelime sonlarında kalan parçalar Türkçenin ekleridir: -ler, -lar, -nın, -ları, -dır. Kimse BPE'ye ek nedir öğretmedi; sıklık yetti. "kolonlarımızdakiler" altı parçaya bölünüyor ve parçalar eklere yakın düşüyor (doğrusu kolon-lar-ımız-da-ki-ler). "debisinin" ise kökü bölünerek deb + isinin oluyor: BPE sıklığa bakar, dilbilgisine değil. <code>--word</code> ile istediğiniz kelimeyi bölebilirsiniz.`,
          en: R`The first merges are frequent pairs of letters (la, er, ka); pieces with the end-of-word mark (<code>ir_</code>, <code>in_</code>) come early. The pieces left at the ends of words are Turkish suffixes: -ler, -lar, -nın, -ları, -dır. Nobody taught BPE what a suffix is; frequency was enough. "kolonlarımızdakiler" is split into six pieces that fall close to the suffixes (properly kolon-lar-ımız-da-ki-ler). "debisinin", though, becomes deb + isinin, its root cut: BPE looks at frequency, not at grammar. With <code>--word</code> you can split any word you like.`,
        },
      },
      { links: [{ tab: "theory", section: "e-bpe" }, { tab: "tokenizer" }, { tab: "math", section: "em-bpe" }] },
    ],
  },
  {
    id: "ec-hf",
    title: { tr: "Aynısı Hugging Face ile", en: "The same with Hugging Face" },
    blocks: [
      {
        p: {
          tr: R`Dil modellerinin çoğu tokenizer'larını Hugging Face'in Rust ile yazılmış <code>tokenizers</code> kütüphanesiyle eğitir. Ona aynı kelimeleri, aynı kelime sonu işaretini ve aynı birleştirme sayısını verelim: birleştirmelerinin kaçı bizimkilerle aynı?`,
          en: R`Most language models train their tokenizers with Hugging Face's <code>tokenizers</code> library, written in Rust. Let us give it the same words, the same end-of-word mark and the same number of merges: how many of its merges are ours?`,
        },
      },
      {
        file: {
          from: "def hf_bpe(docs, merges=MERGES):",
          to: "tok.encode(w).tokens",
          notes: [
            {
              at: "tok.pre_tokenizer = pre_tokenizers.WhitespaceSplit()",
              text: {
                tr: "Kelimeleri biz ayırıyoruz (words()); kütüphane yalnızca boşluklardan böler, kendi kurallarını eklemez.",
                en: "We split the words ourselves (words()); the library only splits at spaces and adds no rules of its own.",
              },
            },
            {
              at: "tok, theirs = train_hf(2 * len(alphabet) + merges)",
              text: {
                tr: "vocab_size kütüphanenin başlangıç alfabesini de sayar. Önce bir kez eğitip o alfabenin boyunu buluyor, sonra tam 2000 birleştirmeyle yeniden eğitiyoruz.",
                en: "vocab_size counts the library's starting alphabet too. We train once to find the size of that alphabet, then again with exactly 2000 merges.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.hf },
      {
        p: {
          tr: R`İlk 188 birleştirme aynı ve aynı sırada; 2000 birleştirmenin 1977'si iki listede de var. Farkın nedeni eşitlikler: aynı sayıda geçen iki çiftten hangisinin önce birleşeceğine iki taraf farklı karar veriyor. Sıra biraz kayıyor ama parçalar aynı kalıyor; üç kelime de aynı bölünüyor. Kütüphane yaklaşık altı kat hızlı (0,35 s'ye karşı 2,2 s). Kendi yazdığımız 50 satır, kütüphanenin ne yaptığını açıkça gösteriyor.`,
          en: R`The first 188 merges are the same and in the same order; 1977 of the 2000 merges are in both lists. The difference comes from ties: of two pairs with the same count, the two sides choose a different one to merge first. The order drifts a little, but the pieces stay the same; all three words are split alike. The library is about six times faster (0.35 s against 2.2 s). Our own 50 lines show plainly what it does.`,
        },
      },
    ],
  },
  {
    id: "ec-cost",
    title: { tr: "Türkçenin token bedeli", en: "What Turkish costs in tokens" },
    blocks: [
      {
        p: {
          tr: R`30 belgenin İngilizce çevirisi var. Aynı içerik iki dilde kaç token tutuyor? Adil olsun diye çevrilen belgeler iki yarıya bölünür: her dilin BPE'si bir yarıdan öğrenir ve diğer yarıda ölçülür, sonra yarılar yer değiştirir. Türkçe metni bir de İngilizce BPE ile böleriz: çoğunlukla İngilizceyle eğitilmiş bir tokenizer'ın Türkçeyi böldüğü gibi.`,
          en: R`30 documents have English translations. How many tokens does the same content take in each language? To be fair, the translated documents are split in two halves: each language's BPE learns from one half and is measured on the other, then the halves swap. We also split the Turkish text with the English BPE, as a tokenizer trained mostly on English would.`,
        },
      },
      {
        file: {
          from: "def token_cost(",
          to: "    return totals",
          notes: [
            {
              at: "half[k % 2].append(p)",
              text: {
                tr: "Her dalın belgeleri sırayla iki yarıya dağıtılır: iki yarıda da her dal vardır.",
                en: "Every branch's documents are dealt to the two halves in turn: both halves have every branch.",
              },
            },
            {
              at: 'totals["tr/en"] += en_bpe.tokens(t.words)',
              text: {
                tr: "Türkçe metin, İngilizce BPE: İngilizcede sık olmayan harf dizileri küçük parçalara bölünür.",
                en: "Turkish text, English BPE: runs of letters that are rare in English are cut into small pieces.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.cost },
      {
        p: {
          tr: R`Kendi BPE'siyle Türkçe, İngilizceyle neredeyse aynı sayıda token tutuyor (0,96 katı): Türkçe kelimeler uzun ama sayıca az (28.934'e karşı 43.132). İngilizce BPE ile ise 2,12 katı: aynı içerik iki kat token, yani bir dil modelinde iki kat hesap ve bağlam penceresinin yarısı. Diğer 180 belgeyle eğitilmiş, daha çok metin görmüş Türkçe BPE kelime başına 1,93 token'a iniyor.`,
          en: R`With its own BPE, Turkish takes almost as many tokens as English (0.96 times): Turkish words are long but fewer (28,934 against 43,132). With the English BPE, 2.12 times: the same content in twice the tokens, which in a language model means twice the computation and half the context window. A Turkish BPE trained on the other 180 documents, which saw more text, gets down to 1.93 tokens per word.`,
        },
      },
      { links: [{ tab: "theory", section: "e-cost" }] },
    ],
  },
  {
    id: "ec-tfidf",
    title: { tr: "TF-IDF ile arama", en: "Search with TF-IDF" },
    blocks: [
      {
        p: {
          tr: R`Bir metin, sözlük boyunda bir vektör olur: her kelimenin sayısı çarpı \(\ln(N/\mathrm{df})\); df, kelimenin geçtiği metin sayısıdır. Her metinde geçen bir kelime sıfır ağırlık alır. Vektörler birim uzunluğa ölçeklenir; sorguyla bir paragrafın iç çarpımı o zaman kosinüs benzerliğidir.`,
          en: R`A text becomes a vector as long as the vocabulary: every word's count times \(\ln(N/\mathrm{df})\), where df is the number of texts the word occurs in. A word that occurs in every text weighs nothing. The vectors are scaled to length 1; then the dot product of the query and a paragraph is their cosine similarity.`,
        },
      },
      {
        file: {
          from: "class TfIdf:",
          to: "        return np.concatenate(rows), np.concatenate(cols), np.concatenate(vals)",
          notes: [
            {
              at: "self.idf = np.array([math.log(len(word_lists) / df[w]) for w in self.vocab])",
              text: {
                tr: "En yalın biçim; kütüphaneler genellikle yumuşatır (scikit-learn: ln((1 + N)/(1 + df)) + 1). Sayfa bu biçimi kullanır.",
                en: "The plainest form; libraries usually smooth it (scikit-learn: ln((1 + N)/(1 + df)) + 1). The page uses this form.",
              },
            },
            {
              at: "norm = math.sqrt(float(np.sum(val * val)))",
              text: {
                tr: "Birim uzunluk: uzun bir paragraf, kısa bir paragrafı yalnızca uzunluğuyla geçemez.",
                en: "Length 1: a long paragraph cannot beat a short one by its length alone.",
              },
            },
          ],
        },
      },
      {
        file: {
          from: "def search(docs, query, k=5):",
          to: "{units[r][1][:300]}",
          notes: [
            {
              at: "score = sparse_times(rows, cols, vals, len(units), q)[:, 0]",
              text: {
                tr: "4.382 paragrafın hepsiyle iç çarpım, tek bir seyrek matris çarpımıyla.",
                en: "The dot product with all 4,382 paragraphs, in one sparse matrix product.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.search },
      {
        p: {
          tr: R`"paslanırsa" sözlükte yok, hiçbir paragrafta geçmiyor; TF-IDF onu görmezden geliyor ve "kolon donatısı" geçen şantiye günlüklerini buluyor. Korozyondan söz eden paragraflar aynı kelimeleri kullanmadıkları için listede yok. "ne" ve "olur" sık kelimeler: idf'leri küçük, ağırlıkları az. TF-IDF kelimeleri tek tek eşler, anlamı değil.`,
          en: R`"paslanırsa" is not in the vocabulary: no paragraph has it. TF-IDF ignores it and finds the site diaries that mention "kolon donatısı" (column reinforcement). The paragraphs about corrosion are not in the list because they do not use the same words. "ne" and "olur" are frequent: their idf is small, their weight low. TF-IDF matches words one by one, not meaning.`,
        },
      },
      { term: "PowerShell", lines: OUT.search2 },
      {
        p: {
          tr: R`Sorgunun kelimeleri paragraflarda geçince sonuç iyi: üç Hidrolik ve iki Su kaynakları paragrafı. Yine de "debisi" ve "debiyi" sorgudaki "debi"den ayrı kelimelerdir; TF-IDF onları eşleyemez. Gömme uzayı sekmesindeki arama aynı sorguyu kelime vektörlerinin ortalamasıyla da yapar: orada sorguyla ortak kelimesi olmayan paragraflar da bulunabilir.`,
          en: R`When the query's words occur in the paragraphs, the result is good: three hydraulics paragraphs and two water-resources ones. Still, "debisi" and "debiyi" are other words than the query's "debi"; TF-IDF cannot match them. The search on the Embedding space tab runs the same query with the mean of word vectors too: there, paragraphs that share no word with the query can be found as well.`,
        },
      },
      { links: [{ tab: "theory", section: "e-tfidf" }, { tab: "space" }] },
    ],
  },
  {
    id: "ec-classify",
    title: { tr: "Bir paragraf hangi daldan?", en: "Which branch is a paragraph from?" },
    blocks: [
      {
        p: {
          tr: R`Bölüm 2'nin doğrusal katmanı ve Bölüm 3'ün softmax'ı, TF-IDF vektörlerinin üzerinde: 15 dal için 15 çıktı. Her daldan ayrılan 3 belgenin paragrafları test içindir; model onları hiç görmez, bu yüzden bir belgeyi tanıyarak doğru bilemez. Ağırlıklar sıfırdan başlar ve bütün veriyle 200 Adam adımı atılır: sayfa da aynı ağırlıkları bulur.`,
          en: R`Chapter 2's linear layer and chapter 3's softmax, on TF-IDF vectors: 15 outputs for 15 branches. The paragraphs of the 3 documents set aside from every branch are for testing; the model never sees them, so it cannot be right by recognising a document. The weights start at zero and take 200 Adam steps on all the data at once: the page finds the same weights.`,
        },
      },
      {
        file: {
          from: "def softmax_regression(",
          to: "    return W, b",
          notes: [
            {
              at: "g = (p - Y) / n",
              text: {
                tr: "Ortalama çapraz entropinin logit'lere göre türevi: olasılık eksi doğru cevap.",
                en: "The derivative of the mean cross-entropy with respect to the logits: the probability minus the right answer.",
              },
            },
            {
              at: "gW = torch.sparse.mm(Xt, torch.from_numpy(g)).numpy()",
              text: {
                tr: "X seyrek: 3.504 × 12.435'lik matrisin çoğu sıfır. PyTorch'un seyrek çarpımı yalnızca sıfır olmayanlarla uğraşır.",
                en: "X is sparse: most of the 3,504 × 12,435 matrix is zero. PyTorch's sparse product deals with the non-zeros only.",
              },
            },
            {
              at: "param -= lr * (mm / (1 - b1t)) / (np.sqrt(vv / (1 - b2t)) + eps)",
              text: {
                tr: "Adam: yönü momentum (m), adımın boyunu gradyan karelerinin ortalaması (v) belirler; 1 − βᵗ'ye bölmek, sıfırdan başlayan ortalamaları düzeltir.",
                en: "Adam: the momentum (m) sets the direction, the mean of the squared gradients (v) the size of the step; dividing by 1 − βᵗ corrects the averages that start at zero.",
              },
            },
          ],
        },
      },
      {
        file: {
          from: "def classify(docs):",
          to: "', '.join(tfidf.vocab[j] for j in top)",
          notes: [
            {
              at: "tfidf = TfIdf([u[2] for u in train], min_df=2)",
              text: {
                tr: "Sözlük yalnızca eğitim paragraflarından, en az iki paragrafta geçen kelimelerle kurulur: test paragrafları modelin bilgisine sızmaz.",
                en: "The vocabulary comes from the training paragraphs only, with the words in at least two of them: the test paragraphs do not leak into what the model knows.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.classify },
      {
        p: {
          tr: R`Paragrafların %79,4'ü doğru dala gidiyor; şansla %7 olurdu. Hataların çoğu komşu dallar arasında: 18 Çelik yapılar paragrafı Mekanik sanılıyor (ikisi de kuvvet, gerilme ve kesit konuşur), 11 Yol ve demiryolu paragrafı Zemin mekaniği. En büyük ağırlıklar çoğunlukla dalın terimleri (bulon, kil, bitüm), ama hepsi değil. Betonarme'de "öğrenci" var: kelime soru–cevap belgelerinde geçiyor ve en çok Betonarme'nin iki soru–cevap belgesinde (18 kez); model konunun yanında belge türünü de öğreniyor. Mekanik'teki "ı" ise atalet momentinin I'sı: Türkçe küçük harfte ı olur.`,
          en: R`79.4% of the paragraphs go to the right branch; chance would give 7%. Most mistakes are between neighbouring branches: 18 steel-structures paragraphs are taken for mechanics (both talk of forces, stresses and sections), 11 highway-and-railway paragraphs for soil mechanics. The largest weights are mostly the branch's terms (bulon, kil, bitüm), but not all. Reinforced concrete has "öğrenci" (student): the word occurs in question-and-answer documents, most often in the two of reinforced concrete (18 times); besides the topic, the model learns the kind of document. The "ı" of mechanics is the I of the moment of inertia: in Turkish lower case it becomes ı.`,
        },
      },
      {
        links: [
          { tab: "theory", section: "e-tfidf" },
          { tab: "math", section: "em-tfidf" },
        ],
      },
    ],
  },
  {
    id: "ec-ppmi",
    title: { tr: "Saymak: PPMI ve SVD", en: "Counting: PPMI and SVD" },
    blocks: [
      {
        p: {
          tr: R`Bir kelimeyi komşularıyla tanımlamanın en doğrudan yolu saymaktır: hangi kelime, hangisinin 5 kelime yakınında kaç kez geçti? Vektör alan 6.775 kelime için bu 6.775 × 6.775'lik bir matristir; ama hücrelerinin yalnızca 1,14 milyonu (%2,5) doludur (her kelime çifti iki kez: (a, b) ve (b, a)), bu yüzden matris seyrek tutulur.`,
          en: R`The most direct way to describe a word by its neighbours is to count: which word occurred how often within 5 words of which? For the 6,775 words that get a vector this is a 6,775 × 6,775 matrix, but only 1.14 million of its cells (2.5%) are filled (every pair of words twice: (a, b) and (b, a)), so the matrix is kept sparse.`,
        },
      },
      {
        file: {
          from: "def cooccurrence(",
          to: "    return keys // V, keys % V, n.astype(float)",
          notes: [
            {
              at: "keys.append(x[:-k] * V + x[k:])",
              text: {
                tr: "Bir (i, j) çifti tek bir sayı olur: i·V + j. np.unique onları sıralar ve sayar; Python döngüsü yerine NumPy.",
                en: "A pair (i, j) becomes one number: i·V + j. np.unique sorts and counts them; NumPy instead of a Python loop.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Ham sayılar sık kelimelere boğulur: "ve" her kelimenin yanında geçer. PMI, iki kelimenin şansın bir araya getireceğinden ne kadar sık birlikte geçtiğini ölçer: \(\log \frac{P(w,c)}{P(w)\,P(c)}\). Beklenenden seyrek çiftlerin negatif değerleri güvenilmezdir ve sıfırlanır: PPMI.`,
          en: R`Raw counts drown in frequent words: "ve" (and) occurs next to every word. PMI measures how much more often two words occur together than chance would put them together: \(\log \frac{P(w,c)}{P(w)\,P(c)}\). The negative values of pairs rarer than expected are unreliable and set to zero: PPMI.`,
        },
      },
      {
        file: {
          from: "def ppmi(",
          to: "    return np.maximum(pmi, 0.0)",
          notes: [
            {
              at: "smooth = power(col, alpha)",
              text: {
                tr: "Bağlam sayılarının 0,75. kuvveti nadir bağlamların olasılığını biraz artırır; PMI'larının aşırı şişmesi azalır (Levy, Goldberg ve Dagan 2015).",
                en: "Raising the context counts to the power 0.75 raises the probability of rare contexts a little, so their PMI swells less (Levy, Goldberg and Dagan 2015).",
              },
            },
            {
              at: "pc = smooth / np.cumsum(smooth)[-1]",
              text: {
                tr: "Toplam, cumsum'ın son elemanı: sırayla toplamak, sayfanın JavaScript'iyle son basamağa kadar aynı sonucu verir (np.sum başka bir sırayla toplar).",
                en: "The total is the last element of cumsum: adding in order gives the same result as the page's JavaScript to the last digit (np.sum adds in another order).",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`PPMI matrisinin satırları zaten birer kelime vektörüdür, ama 6.775 boyutlu ve gürültülü. SVD onu en güçlü 50 yöne indirir: \(M \approx U_k \Sigma_k V_k^{\top}\), kelime vektörleri \(U_k \sqrt{\Sigma_k}\). Tam SVD pahalıdır. Rastgele SVD matrisi 60 rastgele yönle çarpar, sonra \(A A^{\top}\) ile dört kez daha çarparak bu yönleri matrisin en güçlü yönlerine çevirir; geriye kalan küçük problem tam çözülür (Halko, Martinsson ve Tropp 2011).`,
          en: R`The rows of the PPMI matrix are word vectors already, but with 6,775 dimensions and noisy. SVD brings it down to its 50 strongest directions: \(M \approx U_k \Sigma_k V_k^{\top}\), and the word vectors are \(U_k \sqrt{\Sigma_k}\). A full SVD is expensive. A randomized SVD multiplies the matrix with 60 random directions, then four more times with \(A A^{\top}\), which turns them towards the matrix's strongest directions; the small problem left is solved exactly (Halko, Martinsson and Tropp 2011).`,
        },
      },
      {
        file: {
          from: "def randomized_svd(",
          to: "    return fix_signs(U), S",
          notes: [
            {
              at: "omega = torch.tensor(Rand(seed).gauss(V * (k + oversample)).reshape(V, k + oversample))",
              text: {
                tr: "k + 10 = 60 rastgele yön, mulberry32'den: sayfa da aynı yönlerle başlar.",
                en: "k + 10 = 60 random directions from mulberry32: the page starts from the same directions.",
              },
            },
            {
              at: "Q = torch.linalg.qr(torch.sparse.mm(At, Q)).Q",
              text: {
                tr: "Her çarpımdan sonra QR ile yeniden dikleştirme: yoksa bütün yönler en güçlü tek yöne yığılırdı.",
                en: "After every product, QR makes the directions orthogonal again: otherwise they would all pile up on the single strongest one.",
              },
            },
            {
              at: "lam, vec = torch.linalg.eigh(B @ B.T)",
              text: {
                tr: "60 × 60'lık küçük bir matris; özdeğerleri tekil değerlerin kareleridir.",
                en: "A small 60 × 60 matrix; its eigenvalues are the squares of the singular values.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.ppmi },
      {
        p: {
          tr: R`Hepsi 2,1 saniye. Dolu hücrelerin %94'ü şanstan sık birlikte geçmeyi gösteriyor; PPMI'ın sıfırladığı az. İlk tekil değer (600) diğerlerinden çok büyük: o yön kelimelerin sıklığını taşıyor (ilk tekil vektörle kelime sayısının logaritması arasındaki korelasyon 0,95). Sonrakiler yavaşça iniyor (215, 201, … 88); bilgi tek bir yöne değil, 50 yönün hepsine yayılmış.`,
          en: R`All in 2.1 seconds. 94% of the filled cells show pairs that occur together more often than chance; PPMI sets few of them to zero. The first singular value (600) is much larger than the others: that direction carries the words' frequency (the correlation between the first singular vector and the logarithm of the word counts is 0.95). The next ones fall slowly (215, 201, … 88); the information is spread over all 50 directions, not one.`,
        },
      },
      {
        links: [
          { tab: "theory", section: "e-count" },
          { tab: "math", section: "em-ppmi" },
        ],
      },
    ],
  },
  {
    id: "ec-sgns",
    title: { tr: "Tahmin etmek: word2vec", en: "Predicting: word2vec" },
    blocks: [
      {
        p: {
          tr: R`word2vec saymaz, tahmin eder. Her kelimenin iki vektörü vardır: v kelimenin kendisi, u ise bir başka kelimenin yanında bağlam olarak göründüğü hâli. Metindeki gerçek bir (kelime, bağlam) çiftinin puanı \(u \cdot v\) yüksek, rastgele çekilmiş "gürültü" kelimeleriyle kurulan çiftlerinki düşük olsun: kayıp \(-\log\sigma(u_o \cdot v) - \sum_k \log\sigma(-u_k \cdot v)\), 5 gürültü kelimesi üzerinden.`,
          en: R`word2vec does not count, it predicts. Every word has two vectors: v is the word itself, u the word when it appears as the context next to another. The score \(u \cdot v\) of a real (word, context) pair of the text should be high, that of pairs made with random "noise" words low: the loss is \(-\log\sigma(u_o \cdot v) - \sum_k \log\sigma(-u_k \cdot v)\), over 5 noise words.`,
        },
      },
      {
        file: {
          from: "class SkipGram(nn.Module):",
          to: "        return -(F.logsigmoid(pos).sum() + F.logsigmoid(-neg).sum())",
          notes: [
            {
              at: "self.words = nn.Embedding(V, dim, sparse=True, dtype=dtype)",
              text: {
                tr: "sparse=True: bir adımda yalnızca o adımın kelimelerinin satırları güncellenir, 6.775 satırın hepsi değil.",
                en: "sparse=True: a step updates only the rows of that step's words, not all 6,775 rows.",
              },
            },
            {
              at: "self.words.weight.copy_(torch.tensor((rand.uniform(V * dim).reshape(V, dim) - 0.5) / dim))",
              text: {
                tr: "word2vec'in başlangıcı: v küçük rastgele sayılar (±0,5/boyut), u sıfır. İkisi de sıfır olsaydı gradyan hep sıfır kalırdı.",
                en: "word2vec's start: v small random numbers (±0.5/dimension), u zero. If both were zero, the gradient would stay zero.",
              },
            },
            {
              at: "neg = torch.bmm(self.contexts(noise), v.unsqueeze(2)).squeeze(2)",
              text: {
                tr: "bmm: bir batch'teki her çift için 5 iç çarpım, tek seferde.",
                en: "bmm: 5 dot products for every pair of a batch, at once.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`İki küçük parça daha: sık kelimeleri seyreltmek ve gürültü kelimelerini çekmek.`,
          en: R`Two more small pieces: thinning out frequent words, and drawing noise words.`,
        },
      },
      {
        file: {
          from: "def keep_probability(",
          to: "    return s / s[-1]",
          notes: [
            {
              at: "return np.minimum(1.0, np.sqrt(t / f) + t / f)",
              text: {
                tr: '"ve" eğitim metninin %3,2\'si ve %21 olasılıkla kalır; "bir" %23 ile. Nadir kelimeler hep kalır.',
                en: '"ve" is 3.2% of the training text and stays with a probability of 21%; "bir" with 23%. Rare words always stay.',
              },
            },
            {
              at: "s = np.cumsum(power(counts.astype(float), alpha))",
              text: {
                tr: "count^0,75: \"ve\" eğitim metninin %3,2'si ama gürültü kelimelerinin yalnızca %1'i; nadir kelimeler paylarından sık çekilir.",
                en: 'count^0.75: "ve" is 3.2% of the training text but only 1% of the noise words; rare words are drawn more often than their share.',
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Bir turun çiftleri: sık kelimeler rastgele atılır, kalan her kelime pencere genişliğini 1 ile 5 arasında rastgele çeker (yakın kelimeler böylece daha sık bağlam olur), sonra bütün çiftler karıştırılır.`,
          en: R`One epoch's pairs: frequent words are dropped at random, every word that stays draws its window between 1 and 5 words at random (so near words are contexts more often), then all pairs are shuffled.`,
        },
      },
      {
        file: {
          from: "def epoch_pairs(",
          to: "    return c[order], o[order]",
          notes: [
            {
              at: "b = 1 + (rand.uniform(len(x)) * window).astype(np.int64)",
              text: {
                tr: "Dinamik pencere: k kelime uzaktaki bir komşu, b ≥ k çeken kelimeler için sayılır; olasılığı (6 − k)/5.",
                en: "The dynamic window: a neighbour k words away counts for the words that drew b ≥ k; its probability is (6 − k)/5.",
              },
            },
            {
              at: "right = b[:-k] >= k",
              text: {
                tr: "Döngü kelimeler üzerinde değil, k uzaklığı üzerinde: her k için bütün belge tek bir NumPy işlemi.",
                en: "The loop is over the distance k, not over the words: for every k, the whole document is one NumPy operation.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Eğitim döngüsü: her yığında 512 çift ve her çifte 5 gürültü kelimesi; düz SGD, adım işlenen çift sayısıyla doğrusal olarak küçülür.`,
          en: R`The training loop: 512 pairs per batch and 5 noise words per pair; plain SGD, the step shrinking linearly with the number of pairs done.`,
        },
      },
      {
        file: {
          from: "def train_sgns(",
          to: "            history)",
          notes: [
            {
              at: "noise = np.searchsorted(cdf, rand.uniform(len(c) * negative)).reshape(len(c), negative)",
              text: {
                tr: "Gürültü kelimesi: 0 ile 1 arasındaki bir sayının birikimli dağılımda düştüğü yer. Bütün turun gürültüsü bir kerede çekilir.",
                en: "A noise word: where a number between 0 and 1 falls in the cumulative distribution. The noise of the whole epoch is drawn at once.",
              },
            },
            {
              at: 'opt.param_groups[0]["lr"] = lr * max(1e-4, 1 - done / total)',
              text: {
                tr: "Adım işlenen çift sayısıyla doğrusal iner: word2vec'in kendi takvimi.",
                en: "The step falls linearly with the pairs done: word2vec's own schedule.",
              },
            },
            {
              at: "loss_sum += loss.detach()",
              text: {
                tr: "Kayıp cihazın üzerinde toplanır; her yığında float() çağırmak GPU'yu her adımda bekletirdi.",
                en: "The loss is summed on the device; calling float() for every batch would make the GPU wait at every step.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.train },
      {
        p: {
          tr: R`Bir turda yaklaşık 1,17 milyon çift; seyreltme her tur başka kelimeleri attığı için sayı turdan tura biraz değişir. Çift başına kayıp 3,12'den 2,03'e iniyor; eğitimin başında, u = 0 ve bütün puanlar 0 iken, \(6 \ln 2 \approx 4{,}16\)'dır. Ağırlıklar <code>runs/embeddings/</code> klasörüne yazılır; sayfadaki modeller bu dosyalardan gelir. İkinci bir eğitim, yalnızca tohum değişerek:`,
          en: R`About 1.17 million pairs per epoch; subsampling drops other words in every epoch, so the number changes a little from epoch to epoch. The loss per pair falls from 3.12 to 2.03; at the start, with u = 0 and every score 0, it is \(6 \ln 2 \approx 4.16\). The weights are written to the <code>runs/embeddings/</code> folder; the page's models come from these files. A second training, only the seed changed:`,
        },
      },
      { term: "PowerShell", lines: OUT.train1 },
      { links: [{ tab: "theory", section: "e-w2v" }, { tab: "inside" }, { tab: "math", section: "em-sgns" }] },
    ],
  },
  {
    id: "ec-gensim",
    title: { tr: "Aynısı gensim ile; FastText", en: "The same with gensim; FastText" },
    blocks: [
      {
        p: {
          tr: R`gensim, word2vec'in C ile yazılmış hızlı bir uygulamasıdır. Aynı ayarlarla (skip-gram, 5 gürültü kelimesi, t = 0,001, 30 tur) eğitelim; sonra FastText'i. FastText her kelimenin 3–6 harflik parçalarını da öğrenir: bir kelimenin vektörü, kendi vektörüyle parçalarının vektörlerinin ortalamasıdır. Bu yüzden hiç görmediği bir biçime de parçalarından bir vektör kurabilir.`,
          en: R`gensim is a fast implementation of word2vec, written in C. Let us train it with the same settings (skip-gram, 5 noise words, t = 0.001, 30 epochs), and then FastText. FastText also learns the pieces of 3–6 letters of every word: a word's vector is the mean of its own vector and its pieces' vectors. So it can build a vector from the pieces even for a form it never saw.`,
        },
      },
      {
        file: {
          from: "def gensim_models(",
          to: "basınç - beton + donatı = {",
          notes: [
            {
              at: "common = dict(vector_size=dim, window=window, min_count=min_count, sg=1, negative=NEGATIVE, sample=SUBSAMPLE,",
              text: {
                tr: "sg=1 skip-gram demektir (0 olsaydı CBOW). Diğer ayarlar bizim word2vec'imizinkiler.",
                en: "sg=1 means skip-gram (0 would be CBOW). The other settings are those of our word2vec.",
              },
            },
            {
              at: "epochs=epochs, seed=seed, workers=1)",
              text: {
                tr: "workers=1: tek iş parçacığı. Birden çok iş parçacığıyla her çalıştırma biraz farklı sonuç verir.",
                en: "workers=1: one thread. With several threads, every run gives slightly different results.",
              },
            },
            {
              at: "ft = FastText(sentences, min_n=3, max_n=6, **common)",
              text: {
                tr: "3 ile 6 harf arası parçalar; kelimenin başı ve sonu < ve > ile işaretlenir: <kol, kolo, lon>.",
                en: "Pieces of 3 to 6 letters; the start and end of the word are marked with < and >: <kol, kolo, lon>.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.gensim },
      {
        p: {
          tr: R`Word2Vec'in sözlüğü bizimkiyle aynı 6.775 kelime; "kolon"un komşuları da benzer. "kolonlarımızdakiler" ve "paslanırsa" derlemde hiç geçmiyor, Word2Vec'te vektörleri yok. FastText onlara parçalarından birer vektör kuruyor ve komşuları anlamlı: kolonları, kolonlar…; paslanır, paslanmaz, paslı. Analojide ikisi de bizim modelimiz gibi "çekme"yi buluyor. Bedeli: FastText iki kattan yavaş (70 s'ye karşı 29 s) ve parça tabloları bellekte büyük yer tutar.`,
          en: R`Word2Vec's vocabulary is the same 6,775 words as ours, and the neighbours of "kolon" are alike. "kolonlarımızdakiler" and "paslanırsa" never occur in the corpus, so Word2Vec has no vector for them. FastText builds them vectors from their pieces, and their neighbours make sense: kolonları, kolonlar…; paslanır, paslanmaz, paslı. In the analogy both find "çekme", as our model does. The price: FastText is more than twice as slow (70 s against 29 s), and its tables of pieces take much memory.`,
        },
      },
      { links: [{ tab: "theory", section: "e-w2v" }] },
    ],
  },
  {
    id: "ec-read",
    title: { tr: "Uzayı okumak: komşular ve analojiler", en: "Reading the space: neighbours and analogies" },
    blocks: [
      {
        p: {
          tr: R`Vektörler birim uzunluğa ölçeklenince iki kelimenin iç çarpımı aralarındaki açının kosinüsüdür. Bir kelimenin en yakın komşuları, onunla kosinüsü en büyük kelimelerdir. Analoji "a : b = c : ?" için \(b - a + c\)'ye en yakın kelimeye bakılır (3CosAdd, Mikolov ve ark. 2013).`,
          en: R`With the vectors scaled to length 1, the dot product of two words is the cosine of the angle between them. A word's nearest neighbours are the words with the largest cosine with it. For an analogy "a : b = c : ?" we look for the word nearest to \(b - a + c\) (3CosAdd, Mikolov et al. 2013).`,
        },
      },
      {
        file: {
          from: "def unit(E):",
          to: "    return [(vocab[j], float(s[j])) for j in top], kept",
          notes: [
            {
              at: "s[index[word]] = -np.inf",
              text: {
                tr: "Kelimenin kendisi (kosinüs 1) listeden çıkar.",
                en: "The word itself (cosine 1) leaves the list.",
              },
            },
            {
              at: "q = U[index[b]] - U[index[a]] + U[index[c]]",
              text: {
                tr: "beton : basınç = donatı : ? için basınç − beton + donatı.",
                en: "For beton : basınç = donatı : ?, basınç − beton + donatı.",
              },
            },
            {
              at: "s[[index[a], index[b], index[c]]] = -np.inf",
              text: {
                tr: "Üç kelime dışarıda bırakılır; bırakılmasaydı en yakın kelime çoğu zaman onlardan biri olurdu (komut onu da yazar).",
                en: "The three words are left out; otherwise the nearest word would often be one of them (the command prints it too).",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.neighbors },
      {
        p: {
          tr: R`"kolon"un komşuları önce kendi biçimleri (kolonun, kolonlar, kolona), sonra konusu: kiriş, aks, donatı, perde. "şerit" ile "kemer" iki anlamlı ve tek vektörleri iki anlamı karıştırıyor. Şerit hem trafik şeridi (taşıt, duraklar) hem de Ölçme bilgisinin şerit metresi (gerginlik, adımla, elektronik uzunluk ölçme); Ölçme'de 47, Ulaştırma'da 41 kez geçiyor. Kemer hem Yapı statiğinin kemeri (29 kez) hem de İSG'nin emniyet kemeri (32 kez); komşularının çoğu ikinci anlamdan: düşmeyi, kancayı, yaşam (hattı), binadan. "şiddet"in komşuları olasılık, zarar ve puan: İSG'nin risk tablosundaki "olasılık × şiddet"; deprem şiddeti geride kalıyor (İSG'de 50, Deprem'de 30 kez).`,
          en: R`The neighbours of "kolon" (column) are first its own forms (kolonun, kolonlar, kolona), then its topic: kiriş (beam), aks (axis), donatı (reinforcement), perde (shear wall). "şerit" and "kemer" have two meanings each, and their single vectors mix them. Şerit is a traffic lane (taşıt, duraklar) and the surveyor's measuring tape (gerginlik: tension, adımla: by pacing, elektronik: electronic distance measurement); it occurs 47 times in surveying, 41 in transport. Kemer is the arch of structural analysis (29 times) and the safety harness of occupational safety (32 times); most of its neighbours come from the second meaning: düşmeyi (falling), kancayı (the hook), yaşam (the lifeline), binadan (from the building). The neighbours of "şiddet" (severity, intensity) are olasılık, zarar and puan (probability, harm, score): the "probability × severity" of the safety risk table; earthquake intensity stays behind (50 times in occupational safety, 30 in earthquake engineering).`,
        },
      },
      { term: "PowerShell", lines: OUT.neighborsPpmi },
      {
        p: {
          tr: R`Sayma modelinin komşuları benzer ama aynı değil: "şerit" için trafik anlamı öne çıkıyor (taşıt, yolun, kırmızı, kuyrukta). Analojiler:`,
          en: R`The counting model's neighbours are alike but not the same: for "şerit" the traffic meaning comes first (taşıt, yolun, kırmızı, kuyrukta: vehicle, the road's, red, in the queue). Analogies:`,
        },
      },
      { term: "PowerShell", lines: OUT.analogy },
      {
        p: {
          tr: R`Beton basınçta, donatı çekmede çalışır: model bunu kelimelerin geçtiği yerlerden buluyor. Çelik korozyonla, ahşap çürümeyle bozulur: PPMI'da üç kelime dışarıda bırakılmasa bile en yakın kelime "çürüme". Üçüncüde beklenen "betonun", "dayanıma" ile neredeyse berabere ikinci: analojiler her zaman tutmaz ve skorlar birbirine yakındır. Gömme uzayı sekmesindeki tablo 62 analojinin üç modelde hangi sırada çıktığını gösterir.`,
          en: R`Concrete works in compression, reinforcement in tension: the model finds this from where the words occur. Steel decays by corrosion, timber by rot: with PPMI the nearest word is "çürüme" even without leaving the three words out. In the third, the expected "betonun" (concrete's) is second, almost level with "dayanıma" (to strength): analogies do not always hold, and the scores are close. The table on the Embedding space tab shows at which rank 62 analogies come out in the three models.`,
        },
      },
      { links: [{ tab: "space" }, { tab: "theory", section: "e-space" }] },
    ],
  },
  {
    id: "ec-map",
    title: { tr: "İki eğitim, bir dönme ve bir harita", en: "Two trainings, a rotation and a map" },
    blocks: [
      {
        p: {
          tr: R`Aynı ayarlarla, yalnızca tohumu değiştirerek iki kez eğitilen word2vec'in vektörleri birbirine benzemez: kayıp yalnızca iç çarpımlara bakar ve uzayın bütünüyle dönmesi iç çarpımları değiştirmez. Procrustes bir uzayı diğerinin üstüne getiren ortogonal dönüşümü (bir dönme, gerekirse bir yansımayla) bulur: \(B^{\top}A\)'nın SVD'si \(U\Sigma V^{\top}\) ise \(R = UV^{\top}\). Dönüşüm kelimelerin rastgele bir yarısıyla bulunur ve diğer yarısında ölçülür; yoksa kelimeleri ezberleyebilirdi.`,
          en: R`Trained twice with the same settings and only the seed changed, word2vec's vectors look nothing alike: the loss only looks at dot products, and turning the whole space does not change them. Procrustes finds the orthogonal transformation (a rotation, with a reflection if needed) that lays one space on the other: if the SVD of \(B^{\top}A\) is \(U\Sigma V^{\top}\), then \(R = UV^{\top}\). The transformation is fitted on a random half of the words and measured on the other half; otherwise it could learn the words by heart.`,
        },
      },
      {
        file: {
          from: "def procrustes(A, B):",
          to: "    return before, after, overlap",
          notes: [
            {
              at: "U, _, Vt = np.linalg.svd(B.T @ A)",
              text: {
                tr: "50 × 50'lik bir matrisin SVD'si: kelime sayısından bağımsız ve hızlı.",
                en: "The SVD of a 50 × 50 matrix: independent of the number of words, and quick.",
              },
            },
            {
              at: "fit, test = order[: len(ia) // 2], order[len(ia) // 2:]",
              text: { tr: "Yarısıyla uydur, diğer yarısıyla ölç.", en: "Fit on one half, measure on the other." },
            },
            {
              at: "overlap = float(np.mean([len(set(x) & set(y)) / k for x, y in zip(ta, tb)]))",
              text: {
                tr: "Komşu örtüşmesi dönmeden bağımsızdır: iki uzayın neyi yakın bulduğunu doğrudan karşılaştırır.",
                en: "The neighbour overlap does not depend on any rotation: it compares directly what the two spaces find close.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.align },
      {
        p: {
          tr: R`Bir kelimenin iki tohumdaki vektörlerinin kosinüsü ortalamada −0,07: ilişkisiz. Procrustes'le hizalandıktan sonra 0,91: iki uzay neredeyse aynı biçimde, yalnızca farklı yönlere bakıyor (bulunan R'de bir yansıma da var: det R = −1). Yine de en yakın 10 komşunun ancak %58'i ortak; komşuluklar tohuma duyarlı. Sayma ile tahmin arasında hizalamadan sonra 0,73 ve %36: iki yöntem benzer ama aynı olmayan uzaylar kuruyor. Kelimeler en az 10 kez geçenlerdir; daha nadir kelimelerin vektörleri daha gürültülüdür.`,
          en: R`The cosine of a word's two vectors from the two seeds is −0.07 on average: unrelated. After aligning with Procrustes it is 0.91: the two spaces have almost the same shape, only facing other ways (the R found includes a reflection: det R = −1). Still, only 58% of the 10 nearest neighbours are shared; neighbourhoods are sensitive to the seed. Between counting and prediction, after the alignment, 0.73 and 36%: the two methods build alike but different spaces. The words are those with at least 10 occurrences; rarer words have noisier vectors.`,
        },
      },
      {
        p: {
          tr: R`Harita: seçilen dalların kelimelerini (bir dalda göreli sıklığının en az %75'i bulunan ve en az 10 kez geçen kelimeler) PCA ile iki boyuta indirir ve <code>runs/embeddings/map.png</code>'ye çizer. Gömme uzayı sekmesindeki harita aynısını seçtiğiniz dallarla yapar.`,
          en: R`The map: it brings the words of the chosen branches (words with at least 75% of their relative frequency in one branch and at least 10 occurrences) down to two dimensions with PCA and draws them to <code>runs/embeddings/map.png</code>. The map on the Embedding space tab does the same with the branches you choose.`,
        },
      },
      {
        file: {
          from: "def word_branches(",
          to: "    return np.where(p.max(1) >= share, p.argmax(1), -1), names",
          notes: [
            {
              at: "rel = count / size",
              text: {
                tr: "Dalların uzunlukları biraz farklı: sayılar dalın kelime sayısına bölünür.",
                en: "The branches differ a little in length: the counts are divided by the branch's number of words.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.map },
      { links: [{ tab: "space" }, { tab: "train" }, { tab: "math", section: "em-space" }] },
    ],
  },
  {
    id: "ec-exercises",
    title: { tr: "Tam dosya ve alıştırmalar", en: "The whole file and exercises" },
    blocks: [
      { file: { whole: true } },
      {
        list: [
          {
            tr: "★ <code>neighbors</code> ve <code>analogy</code> ile kendi kelimelerinizi deneyin; aynısını <code>--model ppmi</code> ile yapın. Hangi model hangi tür soruda daha iyi: biçimler (kolon, kolonun), konular (kolon, kiriş), ilişkiler (beton, basınç)?",
            en: "★ Try your own words with <code>neighbors</code> and <code>analogy</code>; do the same with <code>--model ppmi</code>. Which model is better at which kind of question: forms (kolon, kolonun), topics (kolon, kiriş), relations (beton, basınç)?",
          },
          {
            tr: "★ <code>bpe --merges 500</code> ve <code>--merges 8000</code>: kelime başına token sayısı ve kelime sonundaki parçalar nasıl değişiyor? <code>cost --merges 8000</code> İngilizce BPE'nin Türkçe bedelini düşürüyor mu?",
            en: "★ <code>bpe --merges 500</code> and <code>--merges 8000</code>: how do the tokens per word and the pieces at the ends of words change? Does <code>cost --merges 8000</code> lower what Turkish costs with the English BPE?",
          },
          {
            tr: "★ <code>ppmi --window 2</code> ve <code>neighbors kolon şerit --model ppmi --window 2</code>: dar bir pencere hangi komşuları getiriyor, aynı türden kelimeleri mi aynı konudan olanları mı? <code>--window 10</code> ile karşılaştırın.",
            en: "★ <code>ppmi --window 2</code> and <code>neighbors kolon şerit --model ppmi --window 2</code>: which neighbours does a narrow window bring, words of the same kind or of the same topic? Compare with <code>--window 10</code>.",
          },
          {
            tr: "★★ <code>SUBSAMPLE = 1</code> (seyreltme yok) ya da <code>ALPHA = 1</code> yapıp yeniden eğitin: komşular ve analojiler nasıl değişiyor? Eğitim ne kadar uzuyor?",
            en: "★★ Set <code>SUBSAMPLE = 1</code> (no subsampling) or <code>ALPHA = 1</code> and train again: how do the neighbours and analogies change? How much longer does training take?",
          },
          {
            tr: "★★ <code>train --min-count 2</code>, sonra <code>neighbors … --min-count 2</code>: sözlük kaç kelimeye çıkıyor? Yalnızca 2–4 kez geçen kelimelerin komşuları ne kadar anlamlı?",
            en: "★★ <code>train --min-count 2</code>, then <code>neighbors … --min-count 2</code>: how many words does the vocabulary grow to? How much sense do the neighbours of words with only 2–4 occurrences make?",
          },
          {
            tr: "★★ <code>--corpus</code> ile kendi metinlerinizi verin (örneğin ders notlarınızı <code>.txt</code> olarak, her konu bir klasörde ve her klasörde birkaç belge): <code>stats</code>, <code>bpe</code>, <code>classify</code> ve <code>train</code> ne gösteriyor?",
            en: "★★ Give your own texts with <code>--corpus</code> (for example your lecture notes as <code>.txt</code>, one folder per topic and a few documents in each): what do <code>stats</code>, <code>bpe</code>, <code>classify</code> and <code>train</code> show?",
          },
          {
            tr: "★★★ CBOW yazın: bağlam kelimelerinin vektörlerinin ortalamasından ortadaki kelimeyi tahmin eden bir sınıf. <code>SkipGram</code> ile aynı derlemde karşılaştırın: hız, kayıp, komşular.",
            en: "★★★ Write CBOW: a class that predicts the middle word from the mean of the context words' vectors. Compare it with <code>SkipGram</code> on the same corpus: speed, loss, neighbours.",
          },
          {
            tr: "★★★ FastText'in fikrini kendi <code>SkipGram</code>'ınıza ekleyin: bir kelimenin vektörü, 3–6 harflik parçalarının vektörlerinin ortalaması olsun. \"paslanırsa\"ya bir vektör verin ve komşularına bakın.",
            en: "★★★ Add FastText's idea to your own <code>SkipGram</code>: let a word's vector be the mean of the vectors of its pieces of 3–6 letters. Give \"paslanırsa\" a vector and look at its neighbours.",
          },
        ],
      },
      {
        callout: "info",
        title: { tr: "Modellerin dosya adları", en: "The models' file names" },
        text: {
          tr: "<code>train</code> ve <code>ppmi</code> modeli ayarlarıyla adlandırır: yöntem, pencere, boyut, tohum ve varsayılandan farklıysa <code>--min-count</code> ile <code>--epochs</code> (örneğin <code>sgns_w5_d50_s0.npz</code>, <code>sgns_w5_d50_s0_m2_e5.npz</code>); kendi derleminiz klasörünün adını ekler. Kısa bir deneme varsayılan modelin üstüne yazmaz. <code>neighbors</code>, <code>analogy</code>, <code>align</code> ve <code>map</code>'e eğitirken verdiğiniz ayarları verin. Dosyadaki sabitleri (<code>SUBSAMPLE</code>, <code>ALPHA</code>…) değiştirirseniz ad değişmez: varsayılan modele dönmek için <code>train</code>'i yeniden çalıştırın.",
          en: "<code>train</code> and <code>ppmi</code> name a model after its settings: method, window, dimension, seed, and <code>--min-count</code> and <code>--epochs</code> when they are not the defaults (for example <code>sgns_w5_d50_s0.npz</code>, <code>sgns_w5_d50_s0_m2_e5.npz</code>); a corpus of your own adds its folder's name. A quick test never overwrites the default model. Give <code>neighbors</code>, <code>analogy</code>, <code>align</code> and <code>map</code> the settings you trained with. If you change the constants in the file (<code>SUBSAMPLE</code>, <code>ALPHA</code>…), the name stays the same: to get the default model back, run <code>train</code> again.",
        },
      },
    ],
  },
];

createLesson({
  tab: "code",
  main: "#ec-main",
  toc: "#ec-toc",
  sections: CODE,
  widgets,
  kicker: { tr: "Adım", en: "Step" },
  source: { text: PY, name: F },
});
