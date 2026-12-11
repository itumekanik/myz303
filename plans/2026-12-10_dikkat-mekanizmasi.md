# 7. bölüm planı: "Dikkat mekanizması"

- **Tarih:** 2026-12-10
- **Durum:** onaylandı (2026-12-10: "tamam, bitince haber ver"); 1–6. aşamalar yapıldı, sonuçları "1–6.
  aşamaların sonuçları"nda. 0. aşamanın (ön deneme) sonuçları "0. aşamanın sonuçları"nda.
- **Öğretim üyesinin isteği (2026-12-10):** 6. bölümün açık iki bulgusu düzeltildikten sonra: "Sonra da yeni bölümle
  devam edelim. Oldukça öğretici bir yeni bölüm olmalı."
- **Dayanak:**
  - MYZ303E ders planının 12. haftası, "Dikkat ve Transformerlar":
    - konular: öz-dikkat (sorgu–anahtar–değer), çok başlı dikkat, konum kodlaması, kodlayıcı ve kod çözücü, BERT,
      GPT, ViT, Hugging Face ile ince ayar;
    - laboratuvar: kaza raporlarında BERT ince ayarı; ViT ile beton çatlağı sınıflandırması ve CNN'le kıyas;
    - Python köşesi: sözlükler ve `**kwargs`.
  - Sitede 7. bölüm "Dikkat mekanizması (Attention)", 8. bölüm "Transformer" olarak planlı (`chapter.json`).
  - Bölüm 6 şu cümleyle bitiyor: "Her kelimeye tek vektör düştüğü için çok anlamlılık çözülmez: dikkat mekanizmasına
    köprü." 7. bölüm bu sözü tutar.
  - Repo'nun yanındaki `attn-spike` klasöründe (repo dışında) ön deneme, 2026-12-10.

## 1. Bölüm ne öğretecek

Bölümün sonunda öğrenci şunları yapabilmeli:

1. **Neden dikkat:** 6. bölümün tek vektörünün çok anlamlı kelimede ("basınç": betonda gerilme, hidrolikte su
   basıncı), düz ortalamanın da uzun cümlede neden yetmediğini; 5. bölümün RNN'inin bütün geçmişi tek bir duruma
   sıkıştırdığını söyleyebilmek.
2. **Yumuşak sözlük:** Python sözlüğünün anahtarı tam eşleşince tek değer döndürdüğünü, dikkatin ise her anahtarla
   benzerliği ölçüp değerlerin ağırlıklı ortalamasını döndürdüğünü; sorgu, anahtar ve değerin ne olduğunu.
3. **Ölçekli iç çarpım:** \(\mathrm{softmax}(QK^{\mathsf T}/\sqrt{d})\,V\) formülünü adım adım elle hesaplayabilmek;
   \(\sqrt{d}\)'ye neden bölündüğünü ve softmax'ın "sıcaklığını".
4. **Öz-dikkat:** aynı cümleden üç ayrı öğrenilen matrisle (\(W_Q, W_K, W_V\)) sorgu, anahtar ve değer üretildiğini;
   dikkat matrisinin satırlarını okuyabilmek.
5. **Öğrenme:** dikkat ağırlıklarının elle verilmediğini, boşluk doldurma (gizlenen kelimeyi tahmin) göreviyle geri
   yayılımdan öğrenildiğini; aynı modelde ağırlıklar eşit tutulunca (6. bölümün ortalaması) ne kaybedildiğini.
6. **Konum:** dikkatin sırayı görmediğini (kelimeleri karıştırmak sonucu değiştirmez), konum kodlamasının bunu
   nasıl düzelttiğini; Türkçede sıranın ve eklerin taşıdığı bilgiyi.
7. **Çok başlı dikkat:** birkaç başlığın farklı şeylere baktığını (önceki kelime, ilgili terim…) ve sonuçlarının
   birleştirildiğini.
8. **Bağlama göre anlam:** aynı kelimenin farklı cümlelerde farklı vektör aldığını görmek ve ölçmek.
9. **Eleştirel okuma:** dikkat ağırlıklarının bir açıklama olmadığını; maliyetin cümle uzunluğunun karesiyle
   büyüdüğünü.
10. **Köprü:** 8. bölümün Transformer'ının bu katmanı ileri beslemeli ağ, artık bağlantılar ve normalizasyonla
    üst üste koyduğunu.

## 2. Örnek ve veri

- Bölüm 6'nın derlemi, bu kez cümle cümle: 210 Türkçe belge, 21.310 cümle (ortanca 11 kelime; %99'u en çok 32
  kelime). Yeni metin yazılmaz, ajan maliyeti yoktur.
- Kelimeler 6. bölümdeki gibi (`Embeddings_Corpus.words`); sözlük de aynı 6.775 kelime. Öbür kelimeler `[?]`
  (bilinmeyen) olur: metindeki kelimelerin %13,7'si.
- Test cümleleri 6. bölümün ayırdığı 45 belgeden (her daldan üç): model onları hiç görmez.
- Kelime vektörleri 6. bölümün word2vec'iyle (`sgns-0`) başlar: "6. bölümün vektörleri dikkat katmanına giriyor".
- Çok anlamlı kelimeler (derlemde, dal dal): "basınç" (betonarme 92, hidrolik 91), "akım" (ulaştırma 94, hidrolik
  91), "hız" (hidrolik 67, ulaştırma 58), "temel" (zemin 58, ölçme 29, yol 25), "şiddet" (iş güvenliği 50, deprem
  30, su kaynakları 16), "kaplama" (yol 30, çelik 13), "kaynak" (çelik 70, yapı işletmesi 16, su kaynakları 8).
- Yumuşak sözlük demosunun değerleri derlemin kendi sayıları: betonarme 25 kN/m³, çelik 78,5, kereste 4–6, dolu tuğla
  17–19, gazbeton 4–7, su 9,81, kum 17–21.

## 3. Teori'nin kısımları

Her kısmın yanında bir canlı demo; sayılar bölümün koduyla, sayfada ya da Python'da hesaplanır.

Girişte, 6. bölümdeki "Görüntüden metne" tablosu gibi, 5. bölümün RNN'iyle bir karşılaştırma: okuma (kelime kelime /
hepsi birden), hafıza (tek durum vektörü / bütün kelimeler), iki uzak kelime arasındaki yol (n adım / tek adım),
paralel hesap (yok / var), maliyet (n ile / n² ile büyür).

1. **Tek vektörün sınırı.** "basınç"ın iki dalda iki anlamı; 6. bölümün tek vektörü ikisine de aynı. Cümlenin düz
   ortalaması "ve"yi "debi" kadar sayar. Demo: iki dalın "basınç" cümleleri, kelimenin tek vektörü ve iki cümlenin
   ortalamalarının en yakın kelimeleri.
2. **Yumuşak sözlük: sorgu, anahtar, değer.** Python sözlüğü (`{"beton": 25, "çelik": 78.5, …}`) ile dikkatin farkı.
   Demo: anahtarlar malzeme adlarının 6. bölüm vektörleri, değerler derlemdeki birim hacim ağırlıkları; sorgu başka
   bir kelime ("profil", "kalas", "briket"…): ağırlıklar ve karışan değer, bir sıcaklık kaydırıcısıyla.
3. **Dikkatle ortalama: hangi kelime sayılır?** Bir cümlenin dalını bulan sınıflandırıcı: öğrenilen tek bir sorgu
   her kelimeye ağırlık verir. Demo: sayfada saniyeler içinde eğitilir; cümlelerde ağırlık alan kelimeler boyanır;
   doğruluk düz ortalamayla karşılaştırılır.
4. **Ölçekli iç çarpım ve softmax.** \(\sqrt{d}\) neden: rastgele vektörlerde skorların yayılması boyutla büyür,
   softmax tek bir kelimeye kilitlenir. Demo: boyut ve ölçek kaydırıcıları, ağırlıkların dağılımı.
5. **Öz-dikkat: her kelime hem soran hem cevaplayan.** \(Q = XW_Q\), \(K = XW_K\), \(V = XW_V\); dikkat matrisi. Demo:
   eğitilmiş modelin bir cümledeki dikkat matrisi; bir kelimeye tıklayınca nereye baktığı.
6. **Boşluk doldurma: ağırlıklar nasıl öğrenilir.** Gizlenen kelimeyi tahmin; kayıp, geri yayılım; aynı model eşit
   ağırlıkla. Demo: bir kelimeyi gizleyin, modelin ilk beş tahmini; düz ortalamanın tahminleriyle yan yana.
7. **Sıra ve konum.** Kelimeleri karıştırmak dikkatin sonucunu değiştirmez; sinüs dalgalarıyla konum kodlaması.
   Demo: karıştırılmış cümle; konumlu ve konumsuz modelin isabeti.
8. **Çok başlı dikkat ve bağlama göre anlam.** Başlıkların baktığı uzaklıklar (biri yakına, biri bütün cümleye);
   "basınç"ın iki daldaki vektörleri haritada iki ayrı bölgede. Dürüst bir karşılaştırmayla: konuyu ayırmaya cümlenin
   düz ortalaması da yetiyor; dikkatin farkı sırada ve belirleyici kelimede. Demo: harita, her bölgenin en yakın
   kelimeleri ve iki yöntemin ayırma oranı.

Özet: dikkat = öğrenilen, içeriğe bağlı ağırlıklarla ortalama. Köprü: 8. bölümde Transformer.

## 4. Sekmeler

| Sekme | Adres | İçerik |
| --- | --- | --- |
| Teori | `#teori` | 8 kısım, canlı demolar |
| Dikkat haritası | `#dikkat` | bir cümle seçin ya da yazın: her başlığın dikkat matrisi; bir kelime gizlenince tahminler; eşit ağırlıklı modelle karşılaştırma |
| Anlamlar | `#anlamlar` | çok anlamlı kelimeler: geçtiği cümleler dal dal, bağlam vektörlerinin haritası, her bölgenin en yakın kelimeleri, ayrışma ölçüsü |
| Eğitim | `#egitim` | modeli tarayıcıda eğitin (seçilen dallar, başlık sayısı, konum var/yok, dikkat ya da eşit ağırlık); kayıp ve isabet eğrileri; örnek cümlenin dikkat matrisi her turdan sonra |
| İç yapı | `#ic-yapi` | bir cümle katmandan adım adım, gerçek sayılarla: X, Q, K, V, skorlar, ölçek, softmax, ağırlıklı toplam, W_O, tahmin |
| Matematik | `#matematik` | türetmeler: softmax'ın türevi, dikkatin gradyanı, √d'nin varyans gerekçesi, sıradan bağımsızlığın ispatı, sinüs kodlamasının kayma özelliği, parametre sayısı, O(L²d) maliyet |
| Kodlama | `#kodlama` | `Attention_Corpus.py`'nin adımları gerçek çıktılarla; ★★ Hugging Face: Türkçe BERT'le (BERTurk) boşluk doldurma ve dikkat, öğrencinin indirdiği modelle |
| Alıştırma | `#alistirma` | yaklaşık 30 soru ve sayfada çalışan deneyler; tipik hatalara özel geri bildirim |

## 5. Model, motor ve veri dosyaları

- **Model:** tek dikkat katmanı. Girdi: kelime vektörleri (6. bölümün 50 boyutlu word2vec'iyle başlar, eğitimde
  ince ayarlanır) + sinüs konum kodlaması; 2 başlık; artık bağlantı (kelime kendi vektörünü korur, topladığını
  ekler); çıktı: gizlenen kelimenin olasılıkları (6.775 kelime, girdi vektörleriyle paylaşılan matris). Karşılaştırma
  için aynı biçimde eğitilen iki eş: eşit ağırlıklı (6. bölümün ortalaması) ve konumsuz. Vektörleri sabit tutmak
  Eğitim sekmesinde ve Alıştırma'da bir deney.
- **Eğitim:** 0. aşamada test kaybı 12. turda en düşük, isabet 20. tura kadar artıyor; 1. aşamada tur sayısı eğitim
  belgelerinden ayrılan bir doğrulama kümesiyle seçilir (test belgeleri seçime karışmaz).
- **Sınıflandırıcı (Teori 3):** öğrenilen tek sorguyla dikkatli ortalama, 15 dal.
- **Motor:** `web/src/engines/attention/`, saf TypeScript: ileri ve geri geçiş, Adam, boşlukların seçimi
  (mulberry32). 6. bölümdeki gibi Python'la adım adım aynı (float64, aynı rastgele sayılar); birim testi
  `tests/unit/attention.test.ts`.
- **Veri:** eğitilmiş modeller `public/data/attention-models.js` (üç model, her biri kendi vektörleriyle: tahmini
  1 MB, 8 bit); cümleler 6. bölümün `text-corpus.js`'inden.
- **Tarayıcıda eğitim:** 15 dalın hepsiyle bir tur yaklaşık 80 s sürer, sayfa için fazla; Eğitim sekmesi seçilen
  dallarla çalışır (3 dal: tur başına 5–9 s, 6. bölümün tarayıcıdaki word2vec'i kadar). Bütün derlemin modeli
  Python'dan gelir.
- Uzun hesaplar `runSliced` ile dilimli; sıcak döngüler sıradan fonksiyonlarda (6. bölümün T16 dersi).

## 6. Python dosyası

- Tek dosya `Attention_Corpus.py` (kök klasörde). Derlemi okumak ve 6. bölümün vektörleri için
  `Embeddings_Corpus.py`'yi içe aktarır: öğrenci iki dosyayı ve `corpus.zip`'i yan yana koyar (8. haftanın Python
  köşesi "kendi yardımcı fonksiyonlarını modülleştirmek"in bir örneği).
- Komutlar: `sentences`, `train`, `fill` ("kolonlar düşey [MASK] taşır"), `attend` (bir cümlenin dikkat matrisi),
  `senses` (çok anlamlı kelimeler), `compare` (dikkat, eşit ağırlık, konumsuz), `pool` (dal sınıflandırıcısı),
  `hf` (★★ BERTurk, isteğe bağlı).
- Ayarlar bir sözlükte ve `**kwargs` ile (12. haftanın Python köşesi).

## 7. 8. bölümle sınır

Bu bölümde dikkatin kendisi: tek katman, öz-dikkat, başlıklar, konum, maske (boşluk). 8. bölüme kalan: Transformer
bloğu (ileri beslemeli ağ, artık bağlantı, katman normalizasyonu), katmanları üst üste koymak, kodlayıcı ve kod
çözücü, nedensel maske, BERT ve GPT, alt kelime (BPE) token'ları, ViT ve Hugging Face'le ince ayar.

## 8. Aşamalar

0. Ön deneme (yapıldı): veri, modelin isabeti, başlıkların okunabilirliği, anlamların ayrışması, tarayıcı hızı.
1. Motor, Python dosyası, dışa aktarma aracı, eşlik testleri.
2. Sayfa: iskelet, Dikkat haritası, Anlamlar, Eğitim.
3. Teori.
4. Matematik ve İç yapı.
5. Kodlama.
6. Alıştırma.
7. İnceleme: bölümü yazmamış üç ajan ve axe; bulgular düzeltilir.
8. Sürüm: öğretim üyesi isteyince.

Maliyet: metin yazılmadığı için ajan maliyeti yalnızca incelemede (6. bölümde üç inceleyici).

## 9. Kararlar (önerilerimle; onay bekliyor)

1. **Örnek:** 6. bölümün derlemi, cümle cümle (önerim). Seçenekler: 5. bölümün deprem kaydı üzerinde zamanda dikkat;
   ya da çeviri için yeni bir Türkçe–İngilizce paralel derlem yazmak (ajan maliyeti, Bahdanau'nun 2014'teki
   çeviri hizalaması).
2. **Görev:** boşluk doldurma (BERT'in görevi), artı Teori 3 için dal sınıflandırması.
3. **Model:** tek katman, 2 başlık, sinüs konum kodlaması, artık bağlantı; vektörler 6. bölümün word2vec'iyle
   başlar ve ince ayarlanır (0. aşamada en iyi düzen: ilk tahmin %8,4, ilk beş %20,4). Eşit ağırlıklı ve konumsuz
   eşleri karşılaştırma için; vektörleri sabit tutmak bir deney.
4. **Sekmeler:** §4'teki sekiz sekme.
5. **Python:** `Attention_Corpus.py`, `Embeddings_Corpus.py`'yi içe aktarır.
6. **Hafta:** bölüm 12. haftanın ilk yarısının etkileşimli sayfası; ikinci yarısı 8. bölüm.
7. **Hugging Face:** Kodlama'da ★★ alıştırma, öğrencinin indirdiği modelle; sitede gerçek BERT ağırlığı yok.

## 0. aşamanın sonuçları

Ön deneme 2026-12-10'da `attn-spike` klasöründe (repo dışında), PyTorch ile:

- `sentences.py`: cümleler, çok anlamlı kelimelerin dalları;
- `attn_pilot.py`: boşluk doldurma modeli ve eşleri;
- `attn_read.py`: başlıklar, örnekler, anlamlar;
- `w2v_blank.py`: 6. bölümün word2vec'iyle boşluk doldurma;
- `attn_pool.py`: dal sınıflandırıcısı;
- `js_timing.mjs`: düz JavaScript'te eğitim hızı.

**Veri.** 21.310 cümle; ortanca 11 kelime, %90'ı en çok 22 kelime, en uzunu 58. En az 4 kelimelik cümleler
kullanıldı: eğitimde 14.925, testte 4.035 (6. bölümün ayırdığı 45 belge). Metindeki kelimelerin %13,7'si sözlükte
yok. Sonu `.`, `!`, `?` ya da `…` ve boşluk olan yerlerden ve satır sonlarından bölmek, "geriye bakan" bir kalıpla
bölmekle aynı 21.310 cümleyi veriyor; o kalıbı eski Safari okuyamadığı için sayfada bu basit kural kullanılacak.

**Boşluk doldurma.** Her test cümlesinde bilinen kelimelerin %15'i gizlendi (7.193 boşluk, her modelde aynı
boşluklar). Model 6.775 kelimeden birini tahmin ediyor. Aksi yazmadıkça 20 tur, vektörler 6. bölümün word2vec'iyle
başlıyor ve ince ayarlanıyor.

| Düzen | İlk tahmin | İlk beş | Test kaybı |
| --- | --- | --- | --- |
| 6. bölümün word2vec'i, eğitimsiz: skor \(W_w \cdot \sum C_c\), ±5 kelime | %1,8 | %9,2 | 7,43 |
| aynısı, yalnızca bir ölçek ve kelime başına bir sapma öğrenilmiş | %3,4 | %16,4 | 5,87 |
| aynısı, ağırlıkları dikkatle (yalnızca \(W_Q\), \(W_K\) öğrenilmiş) | %3,4 | %17,8 | 5,79 |
| düz ortalama, bütün cümle | %3,9 | %13,7 | 6,69 |
| düz ortalama, ±5 kelime | %4,4 | %15,3 | 6,62 |
| dikkat, konum yok, 1 başlık | %3,5 | %13,0 | 6,66 |
| dikkat, sinüs konum, 1 başlık | %6,9 | %19,1 | 6,41 |
| dikkat, sinüs, 2 başlık | %7,7 | %19,9 | 6,35 |
| dikkat, öğrenilen konum, 2 başlık | %6,9 | %18,7 | 6,40 |
| dikkat, sinüs, 5 başlık | %8,0 | %19,9 | 6,34 |
| dikkat, sinüs, 2 başlık, artık bağlantı | **%8,4** | **%20,4** | 6,32 |
| dikkat, sinüs, 2 başlık, vektörler sıfırdan | %6,2 | %13,9 | 7,27 |
| dikkat, sinüs, 2 başlık, vektörler sabit | %3,7 | %17,0 | 5,87 |
| aynısı, artık bağlantılı, 60 tur | %4,1 | %17,3 | 5,89 |
| düz ortalama, vektörler sabit, artık bağlantılı, 60 tur | %3,9 | %15,6 | 6,07 |

Okuması:

- **Sırayı görmeyen dikkat, düz ortalamadan iyi değil** (%13,0'a %13,7). Sinüs konum kodlamasıyla ilk tahmin
  ikiye katlanıyor. Teori 7'nin ve Alıştırma'nın en güçlü sonucu bu.
- 2 başlık 1 başlıktan biraz iyi; 5 başlık bir şey katmıyor. Öğrenilen konum vektörleri sinüslerden kötü.
- 6. bölümün vektörleriyle başlamak büyük kazanç (ilk beşte %19,9'a sıfırdan %13,9).
- İnce ayarlanan vektörler sıralamada daha iyi ama aşırı öğreniyor: eğitim kaybı 4,95, test kaybı 6,32. Sabit
  vektörlerde ikisi eşit (5,80 ve 5,89); olasılıklar daha dürüst, ilk tahmin daha zayıf.
- Kelimenin ilk beş harfini bilmek, kelimenin kendisinden pek farklı değil (ilk beşte %22,0'a %20,4): yanlış
  tahminler çoğunlukla aynı kelimenin başka biçimi değil, başka kelimeler.
- İsabet mütevazı: 6.775 kelimeden biri, 250 bin kelimelik derlem. Sayfa ilk beş tahmini listeler ve sayıyı
  dürüstçe söyler; asıl ders, aynı modelde ağırlıkları ve konumu açıp kapayınca ne değiştiği.

**Başlıklar** (artık bağlantılı model; bir kelimenin d uzaklıktaki kelimeye verdiği ortalama ağırlık):

| | −3 | −2 | −1 | kendisi | +1 | +2 | +3 | 6'dan uzak |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0. başlık | 0,02 | 0,06 | 0,18 | 0,38 | 0,17 | 0,05 | 0,02 | 0,07 |
| 1. başlık | 0,07 | 0,08 | 0,08 | 0,08 | 0,09 | 0,09 | 0,08 | 0,19 |

0. başlık yakına (kendisine ve iki komşusuna), 1. başlık bütün cümleye bakıyor. Örnekler (iki başlıklı model):

- "şiddet" bir iş güvenliği cümlesinde "zararın"a (1. başlık 0,55), bir yağış cümlesinde "saate" ve "düşerse"ye;
- "temel" bir yol cümlesinde "taneli", "bitümlü", "gelir"e, bir baraj cümlesinde "kaya", "devrilmeye"ye;
- "temel" "trafik akımının temel … akım, hız ve yoğunluk" cümlesinde "akımının"a (0,91); burada "esas" anlamında.

**Anlamlar.** Bir kelimenin her geçişi için, en yakın (kosinüs) öbür geçişin aynı daldan olma oranı:

| Kelime | Geçiş | En kalabalık dal | Dikkat, kelime gizli | Öbür kelimelerin düz ortalaması |
| --- | --- | --- | --- | --- |
| basınç | 220 | %39 | %79–86 | %83–84 |
| akım | 179 | %47 | %85–90 | %85–88 |
| hız | 126 | %48 | %75 | %77–86 |
| temel | 101 | %53 | %79–86 | %84–87 |
| şiddet | 76 | %47 | %89–91 | %87–88 |

(aralıklar iki modelin, ince ayarlı ve sabit vektörlü olanın değerleri). Bağlam anlamı ayırıyor: tahminin çok
üstünde. Ama cümlenin konusu bunun için yetiyor; öbür kelimelerin düz ortalaması da aynı ölçüde ayırıyor. Dikkatin
farkı sıraya ve yakındaki belirleyici kelimeye bağlı işlerde (boşluk doldurma). Teori 8 bunu böyle anlatır: anlamı
bağlam belirler; dikkat bağlamın hangi kelimesine ne kadar bakılacağını öğrenir.

**Dal sınıflandırıcısı** (bir cümlenin 15 daldan hangisinden geldiği, 6. bölümün vektörleri sabit, 30 tur): düz
ortalama %60,6, öğrenilen tek sorguyla dikkat %63,2. Kazanç küçük ama ağırlıklar okunuyor: en çok ağırlığı alanlar
dal terimleri (spt, balast, sönüm, mafsallı, yığma, kaza, yağış, ankastre, tuğla, ray, travers, kanal), en azını
alanlar bağlaçlar ve yardımcı kelimeler (ise, ile, ve, için, yani). Teori 3'ün demosu bu.

**Tarayıcıda hız** (düz JavaScript, ileri ve geri geçiş, tam softmax): 15 dal ve 6.778 kelimeyle cümle başına
5,5 ms, tur başına yaklaşık 83 s; 3 dal ve 2.600 kelimeyle tur başına 8,5 s, 32 boyutla 4,9 s.

## 1–6. aşamaların sonuçları

2026-12-11, yerel commit'ler 66b444d (motor, Python, eşlik), 38a76c3 (sayfa, Dikkat haritası, Anlamlar, Eğitim),
f9a7665 (Teori), b21d040 (Matematik, İç yapı) ve ardından Kodlama ile Alıştırma.

**Ön denemeden ayrılan kararlar:**

- **İki adım boyu.** Tek adımla (0,003) doğrulama kaybı 5. turda en düşüktü, isabet ise 25. tura kadar artıyordu:
  doğrulama kaybıyla erken durdurma zayıf bir model saklıyordu (test ilk beşte %16,7). Kelime vektörlerine ve
  sapmalarına küçük adım (0,001), dikkate 0,003 verilince ikisi aynı yöne gidiyor: 24 tur, 21. tur saklandı.
- **Doğrulama.** Eğitim belgelerinden her dalın bir belgesi (15 belge, 1.363 cümle) turu seçer; test 6. bölümün 45
  belgesi. Eğitim 150 belgenin 13.562 cümlesi.
- **Sapma** kelimenin log sıklığından başlar (yalnızca sıklıkla kayıp 7,62, ilk beş %9,4): "yalnızca sıklık"
  karşılaştırmanın tabanı oldu.
- **Sözlük** 6. bölümünki; [UNK] ve [MASK] sona eklenir, kelime numaraları 6. bölümünkiyle aynı kalır.
- **Modeller CPU'da eğitildi** (6. bölüm gibi; öğrencinin dizüstünde alacağı sonuç). GPU'daki eğitimle aynı özet
  sayıları verdi.

**Sonuçlar** (test, 7.204 boşluk; ilk tahmin / ilk beş / kayıp):

| Model | Python | Sayfa (kelime vektörleri 8 bit) |
| --- | --- | --- |
| Yalnızca sıklık | %3,0 / %9,4 / 7,62 | aynı |
| Eşit ağırlık (17. tur) | %4,4 / %15,4 / 6,34 | %4,4 / %15,3 / 6,34 |
| Dikkat, konumsuz (6. tur) | %4,6 / %15,9 / 6,12 | %4,6 / %15,9 / 6,13 |
| Dikkat, konumlu (21. tur) | %6,1 / %19,8 / 6,07 | %6,2 / %19,8 / 6,07 |

- Başlıklar: 0. başlık kendisine %25, komşularına %14 ve %16; 1. başlık 6 kelimeden uzaklara %19 (öbürü %8).
- Anlamlar (en kalabalık üç dal; bir geçişe başka bir cümleden en yakın geçiş, 7. aşamadaki incelemeden sonra):
  "basınç" en kalabalık üç dalında 236 kez geçiyor (220 cümle); en kalabalık dal %39, dikkat (kelime yerinde / gizli)
  %76 / %80, düz ortalama %87. Yedi kelimenin altısında düz ortalama 6–9 puan önde, "kaplama"da dikkat önde. Bölüm
  bunu dürüstçe söyler.
- Başlangıç vektörleri (6. bölümün word2vec'i ve sözlüğü) bütün belgelerle kurulmuştu, test belgeleri dahil: test
  sayıları biraz iyimser olabilir; üç modelin karşılaştırması etkilenmez. Bölüm bunu da söyler.
- Dal sınıflandırıcısı: Python (tam vektörler) %60,5 / %63,0; sayfa (8 bit) %60,6 / %63,1.
- Sayfanın motoru PyTorch'la adım adım aynı: üç küçük eğitim 1e-9 sınırında; gönderilen modellerin çıktıları,
  tahminleri, test skorları, başlıkları, anlam payları ve sınıflandırıcı Python'la aynı (tests/unit/attention.test.ts).
- Tarayıcıda eğitim: 2 dal, 6 tur yaklaşık 19 s; kareler arası en çok 67 ms (cümleler bir kez bölünüp yeniden
  kullanılıyor).
- Alıştırma: 25 soru ve 5 deney; her cevap birim testinde motorla ve modellerle yeniden hesaplanır.


## 7. aşamanın sonuçları

2026-12-11. Bölümü yazmamış üç ajan (motor ve Python; sayfanın davranışı; metinlerdeki sayılar) ve axe ile
denetim: 33 bulgu, 31'i çözüldü, ikisi gerekçesiyle bırakıldı. Ayrıntılar
[reviews/10_2026-12-11_dikkat-mekanizmasi-bolumu.md](../reviews/10_2026-12-11_dikkat-mekanizmasi-bolumu.md).

- **Python dosyası:** kendi derlemiyle `compare` ana modellerin üstüne yazıyor, word2vec ana derlemden
  yükleniyordu; ikisi de derlemin etiketini taşıyor. Küçük derlemler, sıfır değerler, kesilen cümleler ve
  sözlükte olmayan kelimeler anlaşılır mesajlar veriyor.
- **Anlamlar:** sayılar geçiş sayısı: "basınç" 448 kez geçiyor (426 cümlede), en kalabalık üç dalında 236 kez (220
  cümlede). En yakın komşu başka bir cümleden aranıyor (Python'da ve sayfada): payların yeni değerleri yukarıda.
- **Sayfa:** Anlamlar'ın ve sekmelerin ilk açılışının donması dilimlerle çözüldü; Eğit/Durdur'a çift tıklama tek
  basış; odak yeniden çizimden sonra yerinde; boş, tek kelimelik ve 32 kelimeyi aşan cümleler; Eğitim
  grafikleri tek turda da görünüyor ve durum satırı dil değişince yeni dilde.
- **Metin:** 1. başlık "daha geniş" bakıyor (bütün cümleye değil); konumsuz model kayıpta aradaki farkın %79'unu
  kapatıyor; test sızıntısı uyarısı; 6. bölümün aramasının ağırlıklı ortalama olduğu.

## 8. aşama: sürüm

2026-12-11, öğretim üyesinin "evet yayına al"ıyla: 1.9.0 (ffb2d46, etiket v1.9.0), `myz303` ve `origin`'e gönderildi.
`main`'in çalışması (lint, testler, Python dosyaları, yayın) ve etiketin tarayıcı testleri geçti; site 1.9.0'ı
gösteriyor.
