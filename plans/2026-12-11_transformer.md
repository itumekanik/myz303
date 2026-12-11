# 8. bölüm planı: "Transformer"

- **Tarih:** 2026-12-11
- **Durum:** onaylandı (2026-12-11: "tamam, bitince haber ver"), yapıldı ve 2026-12-11'de 1.10.0 sürümüyle
  yayımlandı ("evet yayına al"; sürüm commit'i 2175eb1, etiket v1.10.0; siteyi d5fb864 yayımladı). 0. aşamanın (ön
  deneme) sonuçları "0. aşamanın sonuçları"nda.
- **Öğretim üyesinin isteği (2026-12-11):** 1.9.0 sürümünden sonra: "8. bölümle (Transformer) devam edelim".
- **Dayanak:**
  - MYZ303E ders planının 12. haftası, "Dikkat ve Transformerlar":
    - konular: öz-dikkat, çok başlı dikkat, konum kodlaması (bunlar 7. bölümde), kodlayıcı ve kod çözücü, BERT,
      GPT, ViT, Hugging Face ile ince ayar;
    - laboratuvar: kaza raporlarında BERT ince ayarı; ViT ile beton çatlağı sınıflandırması ve CNN'le kıyas;
    - Python köşesi: sözlükler ve `**kwargs`.
  - 13. hafta, "LLM ve üretken YZ": ön eğitim, talimat ayarı, halüsinasyon ve doğrulama. Bu bölüm o haftaya köprü
    kurar, konularına girmez.
  - 7. bölümün planı, §7 "8. bölümle sınır": Transformer bloğu (ileri beslemeli ağ, artık bağlantı, katman
    normalizasyonu), katmanları üst üste koymak, kodlayıcı ve kod çözücü, nedensel maske, BERT ve GPT, alt kelime
    (BPE) token'ları, ViT ve Hugging Face'le ince ayar.
  - Sitede 8. bölüm "Transformer: modern dil modellerinin temeli" olarak planlı (`chapter.json`); öğrenme yolunun
    son bölümü.
  - Repo'nun yanındaki `tf-spike` klasöründe (repo dışında) ön deneme, 2026-12-11.

## 1. Bölüm ne öğretecek

Bölümün sonunda öğrenci şunları yapabilmeli:

1. **Blok:** Transformer bloğunun dört parçasını ve işlerini söyleyebilmek. Dikkat token'lar arasında bilgi
   taşır; ileri beslemeli ağ (2. bölümün MLP'si) her token'da ayrı çalışır; artık bağlantı her bloğun katkısını
   öncekinin üstüne ekler; katman normalizasyonu sayıları ölçekte tutar. Bir parça çıkarılınca ne olduğunu
   ölçülmüş sayılardan okuyabilmek.
2. **Bir sonraki token:** GPT'nin görevini ve nedensel maskeyi (üçgen) açıklayabilmek. Tek bir metin parçasının her
   konumu aynı anda bir eğitim örneği verir; bu yüzden eğitim, 5. bölümün RNN'indeki gibi adım adım değil,
   paraleldir.
3. **Ölçmek:** kaybı, şaşkınlığı (perplexity) ve karakter başına biti hesaplayıp yorumlayabilmek; farklı token'larla
   eğitilmiş modelleri karakter başına bitle karşılaştırmak; sayarak kurulan n-gram modelleriyle dürüst bir kıyas.
4. **Token'lar:** 6. bölümün BPE'si bu kez ham metinde çalışır: boşluk kelimenin parçasıdır (GPT-2'nin yolu),
   rakamlar tek tek, noktalama ayrı. Bilinmeyen kelime kalmaz. Karakter, parça ve kelime arasındaki takas: dizi
   uzunluğu ile sözlük büyüklüğü.
5. **Üretim:** açgözlü seçimin neden döngüye girdiğini; sıcaklığın, top-k'nın ve top-p'nin olasılıkları nasıl
   değiştirdiğini; aynı modelin başka ayarlarla başka yazdığını.
6. **Uydurma:** modelin biçimi öğrenip olguyu öğrenmeyebileceğini görmek ("C30 betonda fck =" sorusuna her seferinde
   başka bir sayı); ezber mi, yeni mi sorusunu eğitim metniyle örtüşmeden ölçmek. 13. haftanın doğrulama konusuna
   köprü.
7. **Katmanların içi:** tahminin katman katman oluştuğunu (logit lens); başlıkların ne yaptığını; iki katmanın
   birlikte kopyalamayı öğrenebildiğini (tümevarım başlığı, induction head), tek katmanın öğrenemediğini; bunun bağlam
   içi öğrenmenin ilk adımı olduğunu.
8. **Aileler:** kodlayıcıyı (BERT; 7. bölümün katmanı), kod çözücüyü (GPT; bu bölümün modeli) ve ikisini birden
   (çeviri; 2017'nin asıl Transformer'ı, çapraz dikkat) maskeleriyle ayırt edebilmek; hangi işe hangisi.
9. **Ön eğitim ve ince ayar:** etiketsiz metinle öğrenilen temsilin, az etiketle sınıflandırmada sıfırdan eğitimi
   geçtiğini görmek; Hugging Face'teki hazır modellerin bunu çok daha büyük ölçekte yaptığını.
10. **ViT:** bir görüntünün yamalara bölünüp diziye dönüştüğünü; aynı bloğun rakam tanıdığını; CNN'in yerellik
    varsayımının az veride üstün geldiğini; konum vektörlerinin ızgarayı kendiliğinden ne kadar öğrendiğini.
11. **Ölçek:** parametre sayısını ve eğitimin hesap maliyetini (yaklaşık 6 · parametre · token) hesaplayabilmek;
    bizim modelle GPT-2 ve GPT-3 arasındaki farkın neyi değiştirdiğini söyleyebilmek.

## 2. Örnek ve veri

- **Metin:** 6. bölümün derlemi, bu kez akan metin olarak: 210 Türkçe belge, 1,9 milyon karakter. Belgeler 7.
  bölümdeki gibi ayrılır: 150 eğitim, 15 doğrulama (her daldan bir), 45 test (6. bölümün ayırdığı). Metin olduğu gibi
  kalır: başlıklar (`#`), kalın yazılar (`**Soru:**`), sayılar, birimler, noktalama ve büyük harfler. Yeni metin
  yazılmaz, ajan maliyeti yoktur.
- **Token'lar:** metin önce parçalara bölünür: önünde en çok bir boşlukla bir harf dizisi, tek bir rakam, bir
  noktalama dizisi ya da satır sonları. Sonra 6. bölümün BPE algoritması 2.000 birleştirme öğrenir. Sözlük 2.171
  token: 169 karakter, 2.000 birleşik parça, belge başı `[DOC]` ve eğitimde görülmemiş karakter `[?]`. Eğitim metni
  432 bin token, kelime başına 2,4.
- **Görüntü:** MNIST (3. bölümün verisi, sitede var). 28×28'lik rakam 4×4 piksellik 49 yamaya bölünür, başa bir
  `[CLS]` token'ı eklenir.
- **Kopyalama oyuncağı:** 24 sembollük rastgele diziler. Bir parça arka arkaya iki kez geçer, her dizide başka bir
  yerde. Diziler sayfada üretilir.

## 3. Teori'nin kısımları

Her kısmın yanında bir canlı demo; sayılar bölümün koduyla, sayfada ya da Python'da hesaplanır.

Girişte 7. bölümle bir karşılaştırma tablosu: katman (bir dikkat katmanı / dört blok), görev (boşluk doldurma, iki
yana bakar / sonraki token, yalnızca geçmişe bakar), token (kelime, 6.775 + [?] / BPE parçası, 2.171, bilinmeyen
yok), çıktı (bir kelime / metin), parametre sayısı.

1. **Bir katmandan bir bloğa.** Dikkat, ileri beslemeli ağ, artık bağlantı, katman normalizasyonu. Demo: blok
   şeması; bir parçası çıkarılmış modellerin test sonuçları (0. aşamadaki tablo); artık akışın katman katman
   büyüklüğü.
2. **Bir sonraki token: nedensel maske.** Girdi ile hedef arasında bir token kayma; maske üçgeni; 128 token'lık bir
   parçadan 128 örnek. Demo: bir cümle; bir konuma tıklayınca o konumun gördükleri ve tahmin etmesi gereken token.
3. **Bir dil modelini ölçmek.** Kayıp, şaşkınlık, karakter başına bit; sayarak kurulan tekli, ikili ve üçlü modeller
   (n-gram); dikkatsiz bir GPT'nin ikili modelden farkı olmadığı; bağlam uzadıkça kaybın düşmesi. Demo: yazılan bir
   metnin her token'ı modeli ne kadar şaşırttığına göre boyanır; GPT ve üçlü model yan yana.
4. **Token'lar: boşluk, rakam, noktalama.** GPT-2'nin yolu; bilinmeyen kelime yok; birleştirme sayısına göre kelime
   başına token ve modelin karakter başına biti. Demo: canlı tokenizer.
5. **Metin üretmek.** Açgözlü seçim ve döngüsü ("akımı akımı akımı"); sıcaklık, top-k, top-p. Demo: başlangıç
   cümlesi ve kaydırıcılar; her adımda adayların olasılık çubukları.
6. **Akıcı ama doğru mu?** Biçim ile olgu: "C30 betonda fck =" gibi başlangıçlardan 20 örnek ve yazılan sayılar;
   doğru değerin derlemde kaç kez geçtiği; üretilen metnin eğitim metniyle örtüşmesi. Demo: örnekler, sayıların
   sayımı, derlemde arama.
7. **Katmanlar ve başlıklar.** Logit lens: her bloktan sonra modelin tahmini; başlıkların rolleri (önceki token,
   belge başı); kopyalayan başlık: iki katmanlı oyuncak modelde var, ana modelde yok (az veri). Demo: logit lens
   tablosu; oyuncak modelin iki katmanının dikkati.
8. **Kodlayıcı, kod çözücü ve ikisi birden.** Üç maske: BERT (7. bölüm), GPT (bu bölüm), çeviri modeli (kodlayıcı–kod
   çözücü, çapraz dikkat). Demo: maskelerin matrisleri; 7. bölümün modeli boşluk doldururken bu bölümün modeli
   cümleyi sürdürürken.
9. **Ön eğitim ve ince ayar.** Bir cümlenin dalı: ön eğitimli modelin temsili üstünde doğrusal bir katman, bütün
   modelin ince ayarı ve aynı ağ sıfırdan; dal başına 10, 100 ve bütün etiketli cümlelerle. Demo: grafik ve tablo
   (Python'dan).
10. **Görüntüler de bir dizi: ViT.** Yamalar, [CLS], öğrenilen konumlar (konumsuz ViT'nin yamaları bir kümedir:
    7. bölümün kelime torbası gibi); CNN'le eğitim verisinin büyüklüğüne göre karşılaştırma. Demo: bir rakamın
    yamaları ve [CLS]'nin dikkati; konum vektörlerinin benzerlik haritası.

Özet ve ölçek: bir hesaplayıcı (katman, genişlik, sözlük, bağlam → parametre; token → hesap); bizim model, GPT-2 ve
GPT-3 yan yana. Köprü: 13. hafta, büyük dil modelleri.

## 4. Sekmeler

| Sekme | Adres | İçerik |
| --- | --- | --- |
| Teori | `#teori` | 10 kısım, canlı demolar |
| Üretim | `#uretim` | başlangıç cümlesi ve ayarlar (sıcaklık, top-k, top-p, tohum); token token üretim, her adımda adayların çubukları; bir metni puanlama (her token'ın şaşkınlığı, GPT ve üçlü model); üretilen metnin eğitim metninde geçen parçaları |
| Katmanlar | `#katmanlar` | bir metin için 4 blok × 4 başlığın dikkat haritaları; bir token'ın nereye baktığı; logit lens; başlıkların istatistikleri |
| Eğitim | `#egitim` | kopyalama oyuncağı tarayıcıda (1 ya da 2 katman, başlık sayısı, konum): kayıp eğrisindeki ani düşüş, sonra iki katmanın dikkati; ana modelin eğitiminin kaydı: eğriler ve ara noktalardan örnek metinler (Python'dan) |
| ViT | `#vit` | bir rakam çizin ya da test kümesinden seçin: yamalar, tahmin, her katmanda [CLS]'nin dikkati ve katmanlar boyunca toplamı, konum benzerliği; CNN'le karşılaştırma tablosu |
| İç yapı | `#ic-yapi` | kısa bir metin bir bloktan adım adım, gerçek sayılarla: token ve konum vektörleri, normalizasyon, Q, K, V, maskeli skorlar, softmax, karışım, W_O, artık, ileri beslemeli ağ (GELU), çıktı olasılıkları |
| Matematik | `#matematik` | katman normalizasyonu ve türevi; artık bağlantının türeve etkisi; GELU; nedensel maske ve kayıp; şaşkınlık ve bit; sıcaklık ve entropi; top-k ve top-p; parametre ve hesap sayımı; yama gömmesi = adımlı evrişim |
| Kodlama | `#kodlama` | `Transformer_Corpus.py` ve `ViT_MNIST.py`'nin adımları gerçek çıktılarla; sayfanın modeli indirilebilir (Python'da eğitmeden kullanmak için); ★★ Hugging Face: Türkçe BERT'le (BERTurk) dal sınıflandırması ince ayarı, ViT ince ayarı |
| Alıştırma | `#alistirma` | yaklaşık 30 soru ve sayfada çalışan deneyler; tipik hatalara özel geri bildirim |

## 5. Model, motor ve veri dosyaları

- **GPT:** 4 blok, 128 boyut, 4 başlık, 128 token bağlam; sinüs konum kodlaması (7. bölümdeki gibi), token
  vektörleri √128 ile çarpılarak (2017 makalesinin düzeni); normalizasyon her alt katmandan önce (GPT-2'nin düzeni);
  ileri beslemeli ağ 512 nöron, GELU; çıktı matrisi token vektörleriyle paylaşılır; dropout 0,1; AdamW, ısınma ve
  kosinüs; 1,07 milyon parametre. Doğrulama kaybı en düşük adım saklanır.
- **Eğitim süresi:** ön denemede GPU'da (RTX 2060, yarım duyarlılık) 1,5–4 dakika. CPU'da (6 iş parçacığı) adım
  başına 1 s, 4.000 adım yaklaşık 66 dakika. Python dosyası iki yolu da anlatır; Kodlama sekmesi Colab'ın GPU'sunu
  önerir ve sayfanın modelini indirmeye izin verir.
- **ViT:** 4 blok, 64 boyut, 4 başlık, 49 yama + [CLS], öğrenilen konumlar; 205 bin parametre.
- **Kopyalama oyuncağı:** 2 katman, 32 boyut, 2 başlık, yalnızca dikkat (ileri beslemeli ağ yok); 11 bin
  parametre; tarayıcıda eğitilir.
- **Motor:** `web/src/engines/transformer/`, saf TypeScript:
  - token'lar: 6. bölümün BPE'si, `</w>` yerine öndeki boşlukla;
  - GPT'nin ileri geçişi: önbellekli üretim, dikkat haritaları, ara katmanlar;
  - geri geçiş ve AdamW: oyuncak için; aynı kod ana modelin küçük bir eğitiminde de test edilir;
  - örnekleme (mulberry32), üçlü sayım modeli (Kneser–Ney), ViT'nin ileri geçişi.

  Python'la float64'te adım adım aynı; birim testi `tests/unit/transformer.test.ts`.
- **Veri:** `public/data/transformer-models.js`: GPT (8 bit, yaklaşık 1,1 MB), ViT (yaklaşık 0,2 MB),
  birleştirmeler, eğitim kaydının eğrileri ve örnek metinleri. Metin 6. bölümün `text-corpus.js`'inden gelir (üçlü
  model ve eğitim metninde arama sayfada kurulur); rakamlar 3. bölümün `mnist-test.js`'inden.
- Uzun hesaplar `runSliced` ile dilimli; sıcak döngüler sıradan fonksiyonlarda.

## 6. Python dosyaları

- `Transformer_Corpus.py` (kök klasörde). Derlemi ve kelimeleri için `Embeddings_Corpus.py`'yi içe aktarır.
  Komutlar: `tokens` (BPE'nin parçaları, kelime başına token), `train` (GPT), `generate "Betonarme kirişlerde"`,
  `score` (her token'ın şaşkınlığı), `ngram` (sayım modelleri), `lens`, `heads`, `copy` (oyuncak), `finetune` (dal
  sınıflandırması), `hf` (★★). Ayarlar bir sözlükte, değişiklikler `**kwargs` ile (7. bölümdeki gibi).
- `ViT_MNIST.py` (kök klasörde). MNIST'i torchvision'la indirir; ViT'yi ve 3. bölümün `SimpleCNN.py`'sindeki ağı aynı
  alt kümelerle eğitir; dikkat ve konum resimleri; `hf` (★★ ViT ince ayarı).
- ★★ kısımları `transformers` paketiyle. Kod, Hugging Face'in küçük rastgele test modelleriyle
  (`hf-internal-testing`) çalıştırılarak denenir; paket repo dışında ayrı bir klasöre kurulur, öğretim üyesinin
  Python'una dokunulmaz (7. bölümün `hf`'si denenememişti).

## 7. Sınırlar

Bu bölüm Transformer'ın kendisini anlatır. Talimat ayarı, insan geri bildirimi, istem mühendisliği, RAG ve ajanlar
13. haftanın konusu; burada yalnızca "Akıcı ama doğru mu?" kısmı ve özet o haftaya işaret eder. Kodlayıcı–kod
çözücü (çeviri) anlatılır ama eğitilmez: derlemin 30 çevrilmiş belgesi bir çeviri modeli için çok az. Modern
ayrıntılar (dönen konum kodlaması RoPE, uzmanların karışımı, uzun bağlam) Matematik'te birer notla geçer.

## 8. Aşamalar

0. Ön deneme (yapıldı): token'lar, model boyu ve parçaların etkisi, sayım modelleri, üretim ve uydurma, başlıklar,
   kopyalama oyuncağı, ön eğitimin etkisi, ViT ve CNN, tarayıcı hızı.
1. Motor, iki Python dosyası, dışa aktarma aracı, eşlik testleri.
2. Sayfa: iskelet, Üretim, Katmanlar, Eğitim, ViT.
3. Teori.
4. Matematik ve İç yapı.
5. Kodlama (Hugging Face kısmı küçük modellerle denenmiş).
6. Alıştırma.
7. İnceleme: bölümü yazmamış üç ajan ve axe; bulgular düzeltilir.
8. Sürüm: öğretim üyesi isteyince.

Maliyet: metin yazılmadığı için ajan maliyeti yalnızca incelemede.

## 9. Kararlar (önerilerimle; 2026-12-11'de onaylandı)

1. **Örnek:** derlemde metin yazan küçük bir GPT, yanında MNIST'te bir ViT (önerim). Seçenekler:
   - (a) 7. bölümün katmanını üst üste koyan bir BERT: boşluk doldurma, yeni olan az;
   - (b) derlemin 30 çevrilmiş belgesiyle Türkçe–İngilizce çeviri (kodlayıcı–kod çözücü): veri çok az, yeni çeviri
     yazmak ajan maliyeti;
   - (c) ViT'yi MNIST yerine beton çatlağı görüntülerinde (dersin laboratuvarı): sitede yok, lisans ve boyut sorunu.
2. **Token'lar:** ham metinde BPE, 2.000 birleştirme; büyük harfler korunur, rakamlar tek tek (GPT-2'nin yolu, 6.
   bölümün algoritmasıyla).
3. **Model:** 4 blok, 128 boyut, 4 başlık, 128 token bağlam; sinüs konumları ve √d ölçeği (ön denemenin en iyi
   düzeni, 7. bölümle aynı kodlama), normalizasyon önce (GPT-2); 1,07 milyon parametre. Bölümün modeli GPU'da
   eğitilir; CPU'da aynı özet sayıların çıktığı denetlenir. ViT'de konumlar öğrenilir (ızgarayı kendisinin bulduğunu
   göstermek için).
4. **Sekmeler:** §4'teki dokuz sekme. Yeni sekme türleri: `generate` (`#uretim`), `layers` (`#katmanlar`), `vit`
   (`#vit`).
5. **Tarayıcıda eğitim:** canlı eğitim yalnızca kopyalama oyuncağında. Ana modelin eğitimi kaydedilmiş eğrilerle
   ve ara noktaların örnek metinleriyle gösterilir. Derlemde küçük bir GPT'yi sayfada eğitmek ana iş parçacığında
   çok yavaş (0. aşamada: ilk kelimeler için 8–13 dakika).
6. **Python:** iki dosya, `Transformer_Corpus.py` ve `ViT_MNIST.py`.
7. **Hugging Face:** Kodlama'da ★★ iki alıştırma: BERTurk'le dal sınıflandırması ince ayarı (dersin "kaza
   raporlarında BERT" laboratuvarının derlemimizdeki karşılığı) ve ViT ince ayarı. Modelleri öğrenci indirir;
   sitede gerçek BERT ya da ViT ağırlığı yok.
8. **Hafta:** bölüm 12. haftanın ikinci yarısının etkileşimli sayfası (ilk yarısı 7. bölüm).

## 0. aşamanın sonuçları

Ön deneme 2026-12-11'de `tf-spike` klasöründe (repo dışında), PyTorch ile; modeller GPU'da (RTX 2060) eğitildi:

- `gpt_tok.py`: GPT token'ları;
- `gpt.py`: model, parçaların etkisi, sayım modelleri;
- `gpt_read.py`, `attn_pic.py`, `facts.py`, `quant.py`: başlıklar, logit lens, üretim, uydurma, 8 bit;
- `induction.py`: kopyalama oyuncağı;
- `finetune.py`: ön eğitim ve ince ayar;
- `vit.py`, `vit_read.py`: ViT ve CNN;
- `hf_try.py`: Hugging Face;
- `js_timing.mjs`, `js_gen.mjs`: düz JavaScript'te hız.

Her modelde 4.000 adım, adımda 32 parça × 128 token; doğrulama kaybı en düşük adım saklandı. Sayılar test
belgelerinde: kayıp token başına nat, ayrıca karakter başına bit (farklı token'lı modelleri karşılaştırmak için).

**Token'lar.** Eğitim metni 1,35 milyon karakter, 179 bin kelime. Kelime başına token test belgelerinde:

| Birleştirme | Sözlük | Token/kelime | GPT, bit/karakter | Üçlü sayım modeli, bit/karakter |
| --- | --- | --- | --- | --- |
| 0 (karakterler; bağlam 256) | 171 | 7,55 | 1,864 | 2,872 |
| 1.000 | 1.171 | 2,81 | 1,763 | 1,870 |
| **2.000** | **2.171** | **2,39** | **1,750** | 1,868 |
| 4.000 | 4.171 | 2,08 | 1,779 | 1,886 |
| 8.000 | 8.171 | 1,88 | 1,842 | 1,913 |

İlk birleştirmeler boşlukla harfler (`▁k`, `▁b`) ve Türkçe hece parçaları (`ar`, `ir`, `er`). Bir test cümlesi:
`▁yapı|lar`, `▁duvar|lardan`, `▁taşıy|ıcı`, `▁sistem|i`. 1.000–2.000 birleştirme en iyisi; 8.000'de sözlük bu
derlem için çok büyük, model 1.100. adımda aşırı öğrenmeye başlıyor. Karakter modeli de üçlü sayımı çok geçiyor
(1,86'ya 2,87): karakterde üç harflik bağlam çok kısa.

**Model ve parçaları** (2.000 birleştirme; eksik parça dışında hepsi tam modelle aynı):

| Model | Parametre | Test kaybı | Bit/karakter |
| --- | --- | --- | --- |
| **Tam model: 4 blok, 128 boyut, öğrenilen konumlar** | 1,09 M | 3,82 | **1,750** |
| 6 blok | 1,48 M | 3,82 | 1,746 |
| 2 blok | 0,69 M | 3,87 | 1,770 |
| 1 blok | 0,49 M | 3,94 | 1,804 |
| 64 boyut | 0,35 M | 4,01 | 1,837 |
| 192 boyut (2.600. adımda en iyi) | 2,22 M | 3,92 | 1,794 |
| **sinüs konumları, token vektörleri √d ile çarpılarak** | 1,07 M | 3,78 | **1,728** |
| sinüs konumları, √d olmadan | 1,07 M | 4,29 | 1,964 |
| öğrenilen konumlar, √d ile | 1,09 M | 3,86 | 1,766 |
| konum yok | 1,07 M | 3,96 | 1,812 |
| ileri beslemeli ağ yok | 0,56 M | 4,04 | 1,849 |
| dikkat yok: her token yalnızca kendini görür | 0,82 M | 4,46 | 2,043 |
| katman normalizasyonu yok | 1,09 M | 3,85 | 1,762 |
| artık bağlantı yok | 1,09 M | 6,70 | 3,066 |
| normalizasyon alt katmandan sonra (2017'nin düzeni) | 1,09 M | 6,72 | 3,075 |
| aynısı, 0,001 adım ve 1.000 adımlık ısınmayla | 1,09 M | 3,84 | 1,757 |
| artık bağlantı yok, 0,001 adım ve 1.000 adımlık ısınmayla | 1,09 M | 6,51 | 2,980 |
| dropout yok (1.200. adımda en iyi) | 1,09 M | 4,07 | 1,862 |
| sayarak: üçlü model (Kneser–Ney) | | | 1,868 |
| sayarak: ikili model | | | 2,142 |
| sayarak: tekli model (yalnızca sıklık) | | | 3,074 |

Okuması:

- **Artık bağlantı olmadan dört blok eğitilemiyor:** model tekli sayım modeline iniyor, örnekleri rakam ve virgül
  yığını; yavaş ayarlarla da aynı. Teori 1'in en güçlü sonucu.
- **Dikkatsiz GPT bir ikili modeldir:** her token yalnızca kendini görünce sonuç sayılmış ikili modele yakın (2,04'e
  2,14). Dikkat bağlamı getiriyor.
- **İleri beslemeli ağ gerekli:** onsuz dört blok iki tam bloktan kötü.
- **Konumsuz GPT az kaybediyor** (1,81'e 1,75). Nedensel maske sırayı kendisi veriyor: her konum farklı sayıda token
  görür. 7. bölümde konumsuz dikkat kelime torbasıydı; ViT'de de konumlar gerekli (aşağıda). Üç sonuç yan yana iyi
  bir ders.
- **Normalizasyonun yokluğu bu boyda neredeyse hiç fark etmiyor** (1,76); derin ve büyük modellerde gerekli.
  2017'nin düzeni (normalizasyon alt katmandan sonra) 0,003 adımla ve 100 adımlık ısınmayla hiç eğitilemedi; 0,001
  adım ve 1.000 adımlık ısınmayla eğitiliyor (1,757). GPT-2'nin düzeni (normalizasyon önce) hızlı ayarı da
  kaldırıyor: bilinen bir sonuç, Teori 1 ve Matematik için.
- **Konumlar:** sinüs kodlaması token vektörleri √d ile çarpılınca en iyi düzen (1,728; öğrenilen konumlar 1,750).
  Çarpılmazsa sinüsler (değerleri ±1) küçük token vektörlerini (0,02 ölçeğinde) bastırıyor ve model kötüleşiyor
  (1,964): 2017 makalesindeki √d çarpanının gerekçesi, sayfada gösterilebilir bir deney. Aşağıdaki başlık, logit
  lens ve uydurma ölçümleri öğrenilen konumlu modelde yapıldı; 1. aşamada sinüslü modelle yinelenecek.
- 4'ten 6 bloğa çıkmak bir şey katmıyor; 192 boyut aşırı öğreniyor. 432 bin token'lık derlem için 1 milyon
  parametre yeterli. Eğitim kaybı 2,80, test kaybı 3,82: model eğitim metnini test metninden iyi tanıyor.
- **Bağlam:** test kaybı parçanın ilk token'ında 4,77, ikincisinde 4,19, 8.'de 3,92, 16.'da 3,86; sonra pek
  düşmüyor. Model en çok son 10–16 token'ı kullanıyor.

**Üretim.** Açgözlü seçim (sıcaklık 0) hemen döngüye giriyor: "Boru akımı akımı akımı akımı denir…", "mesnetlerde
eğilme momenti, mesnetlerde eğilme momenti…". Sıcaklık 0,8'de metin Türkçeye ve dala benziyor ama anlamsız; 1,5'te
kelimeler bozuluyor. Üretilen metnin 8 token'lık parçalarının eğitim metninde geçme oranı %0,6 (sıcaklık 0,8) ve
%0,1 (1,0); bir test belgesinin kendi parçalarında bu oran %1,4. Model uzun parçaları ezberden yazmıyor.

**Uydurma.** Her başlangıçtan 20 örnek (sıcaklık 0,8):

| Başlangıç | Yazılan ilk sayılar | Derlemde |
| --- | --- | --- |
| "C30 betonda fck =" | 20 örnekte 20 farklı sayı ("1,8 t", "9516 MPa", "0,1739 mm" …); hiçbiri 30 değil | "fck = 30" 1 kez |
| "Çeliğin elastisite modülü Es =" | "95 GPa", "135 MPa", "1200" …; hiçbiri 200.000 MPa değil | "Es = 200…" 3 kez |
| "B420C donatıda fyk =" | 20 farklı sayı; hiçbiri 420 değil | "fyk = 420" 1 kez |

Model biçimi öğrenmiş ("= sayı birim"), olguyu öğrenmemiş: bir olgu derlemde 1–5 kez geçiyor. 13. haftanın
"halüsinasyon ve doğrulama" konusu için güçlü ve dürüst bir örnek.

**Başlıklar ve katmanlar.**

- Ana modelde kopyalayan başlık yok: rastgele token'lardan bir dizi iki kez verilince ikinci kopyanın kaybı ilkinden
  düşük değil (13,4 ve 13,5 nat). Az veri ve küçük model; büyük modellerde bu başlıklar eğitimin başında oluşur.
- Başlıkların üç türü görünüyor: önceki birkaç token'a bakanlar (öncekine %31–32), sonraki birçok konumdan aynı
  anahtar kelimeye bakanlar ("kirişte") ve ağırlığının %40–46'sını belge başına (`[DOC]`) verenler. Büyük dil
  modellerinde de görülen bu "dikkat havuzu", işi olmayan başlığın baktığı yer.
- Logit lens (her bloktan sonra modelin tahmini) okunuyor: "basınç"tan sonra 1. ve 2. bloklar "dayanımı", 3. ve
  4. bloklar doğru olan "bölg(esinde)"; "çalışır"dan sonra önce "-ken", sonra doğru olan ".".

**Kopyalama oyuncağı** (yalnızca dikkat, 32 boyut, 24 sembol; 3–8 sembollük bir parça her dizide başka bir yerde
iki kez):

- 2 katman, 2 başlık: kayıp uzun süre tahmin düzeyinde kalıp birden düşüyor; tekrarın %90'ını 900–1.000. adımda
  doğru tahmin ediyor (üç tohumda da).
- 1 katman: 2.000 adımda %25–33'te kalıyor.
- Katman başına tek başlık da yetiyor (sıçrama 900–1.100. adımda). Adım boyu önemli: 0,01 adımla iki başlıklı model
  de 2.500 adımda %90'a ulaşmıyor.
- Tekrar her dizide aynı yerdeyse tek katman da çözüyor (konuma bakarak); oyuncakta yerin değişmesi şart.
- 11 bin parametre; PyTorch'ta tek iş parçacığıyla 2.000 adım yaklaşık 20 s. Sayfada bir dakikanın altında.

**Ön eğitim ve ince ayar** (bir cümlenin 15 daldan hangisinden geldiği; eğitim belgelerinden 13.508, test
belgelerinden 4.019 cümle; şans %6,7):

| Dal başına etiketli cümle | Ön eğitimli model sabit, üstünde doğrusal katman | Bütün modelin ince ayarı | Aynı ağ sıfırdan |
| --- | --- | --- | --- |
| 10 | %38,1 | %37,6 | %13,8 |
| 100 | %44,1 | %47,9 | %32,9 |
| hepsi (13.508) | %47,1 | %55,5 | %51,6 |

Az etikette ön eğitim büyük fark yaratıyor (10 cümlede %38'e %14); etiket çoğaldıkça fark kapanıyor. Dürüst not: 7.
bölümün sınıflandırıcısı 6. bölümün vektörlerinin düz ortalamasıyla %60,6 alıyordu (o vektörler test belgelerini de
görmüştü). Küçük GPT'nin temsili konudan çok dilbilgisini taşıyor; büyük ön eğitimli modeller (BERTurk) bu yüzden
Kodlama'da ★★.

**ViT ve CNN** (MNIST; ilk 50.000 görüntüden seçilen alt küme, son 10.000 doğrulama, 10.000 test; 6.000 adım):

| Eğitim görüntüsü | ViT (205 bin parametre) | CNN, 3. bölümün ağı (582 bin) |
| --- | --- | --- |
| 1.000 | %87,3 | %97,8 |
| 5.000 | %94,7 | %99,0 |
| 50.000 | %97,8 | %99,5 |

- CNN her boyda önde, fark veri çoğaldıkça kapanıyor (hata 12,7'ye 2,2 → 2,2'ye 0,5). Yerellik varsayımı az veride
  çok değerli; ViT makalesinde ViT ancak 300 milyon görüntüyle CNN'leri geçmişti.
- **Konumsuz ViT %87,6** (konumlu %97,8): yamalar bir küme olur.
- 7×7 piksellik 16 yamayla %98,3 ve daha hızlı, ama dikkat haritaları kaba ve konum vektörleri ızgarayı öğrenmiyor.
  2 blok ve 48 boyutla (60 bin parametre) %97,7.
- [CLS]'nin dikkati okunuyor: ilk bloklarda rakamın çizgilerine (7'nin çizgisi ve eğik kolu, 1'in gövdesi), katmanlar
  boyunca toplamı rakamın kendisine. Başlıkların hepsi geniş bakıyor (ortalama uzaklık 13–14 piksel, rastgele
  bakışla aynı); büyük ViT'lerdeki yakına bakan ilk başlıklar burada yok.
- Konum vektörleri: komşu yamaların benzerliği 0,30, uzaktakilerin 0,09; kenar yamaları birbirine benziyor (MNIST'te
  kenarlar hep boş). Izgara var ama büyük modellerdeki kadar belirgin değil.

**Hugging Face.** `transformers` 5.27 ayrı bir klasöre kuruldu (`tf-spike/pylib`, öğretim üyesinin Python'una
dokunulmadı). Küçük rastgele test modelleriyle üç yol çalıştı: BERT'le sınıflandırma ince ayarı (derlemimizin
cümleleriyle beş adım), GPT-2 ile üretim, ViT'yle MNIST rakamlarının sınıflandırması (ileri ve geri geçiş). İndirilen
toplam 1,8 MB. Paketin yeni sürümü `kernels` paketini de istiyor; öğrencinin `pip install transformers`'ı bunu
getirmeli, 5. aşamada temiz bir ortamda denenecek.

**Süre ve tarayıcı.**

- Ana modelin eğitimi: GPU'da (yarım duyarlılık) 1,5–4 dakika (makinenin yüküne göre); CPU'da (6 iş parçacığı)
  adım başına 1 s, 4.000 adım yaklaşık 66 dakika. Doğrulama kaybı 1.000. adımda 4,15, 2.000.'de 3,91, 4.000.'de
  3,79.
- 8 bit: matrisler satır başına bir ölçekle 8 bite yuvarlanınca test kaybı 3,8236'dan 3,8238'e çıkıyor (fark yok).
- Sayfada üretim (düz JavaScript, float64): önbellekle token başına 3,5–6,4 ms; 128 token'lık bir geçiş en çok
  0,6 s; bir ViT görüntüsü yaklaşık 32 ms.
- Sayfada GPT eğitimi: 2 blok ve 64 boyutla saniyede 530–870 token (makine yüklüyken). Tek dalda ilk kelimeler
  yaklaşık 410 bin token'dan sonra çıkıyor (Python'da 400 adım): sayfada 8–13 dakika. Karar 5 bundan.

## 1. aşamanın sonuçları

Bölümün modelleri 2026-12-11'de repo'daki `Transformer_Corpus.py` ve `ViT_MNIST.py` ile GPU'da eğitildi. Sayfanın
sayıları `web/tools/export_transformer_assets.py`'nin yazdığı `web/public/data/transformer-models.js`'ten (1,75 MB;
matrisler satır başına bir ölçekle 8 bit). Sayfanın motoru (`web/src/engines/transformer/`) aynı ağırlıklarla
PyTorch'un (float64) sayılarını veriyor: skorlar, dikkat, logit lens, örnekleme, sayım modelleri, küçük GPT'lerin ve
oyuncağın adım adım eğitimi, ViT (`web/tests/unit/transformer.test.ts`, 10 test). Geri yayılım sonlu farklarla
denetlendi (12 düzen, en kötü göreli hata 3,4·10⁻⁶).

**Bölümün GPT'si** (sinüs konumları √d ile, 4 blok, 128 boyut, 1.071.232 parametre): test kaybı 3,765 nat (8 bitle
3,7654), 1,723 bit/karakter, şaşkınlık 43,2; en iyi adım 4.000. Kayıp parçanın ilk token'ında 4,87, 17.'de 3,77,
128.'de 3,76. Doğrulama kaybı 0. adımda 7,70, 200.'de 5,56, 4.000.'de 3,72.

| Model | Bit/karakter |
| --- | --- |
| **bölümün modeli** | **1,723** |
| öğrenilen konumlar | 1,744 |
| sinüs konumları, √d olmadan | 1,956 |
| konum yok | 1,814 |
| ileri beslemeli ağ yok | 1,824 |
| dikkat yok | 2,038 |
| normalizasyon yok | 1,696 |
| artık bağlantı yok | 3,078 |
| normalizasyon alt katmandan sonra | 2,985 |
| aynısı, yavaş ayarla | 1,751 |
| 1 blok | 1,796 |
| 2 blok | 1,745 |
| karakterler (bağlam 256; kelime başına 7,55 token) | 1,908 |
| 1.000 birleştirme | 1,741 |
| 4.000 birleştirme | 1,752 |
| sayarak: üçlü, ikili, tekli model | 1,868; 2,051; 3,074 |

0. aşamadan farklar:

- Normalizasyonsuz model bu sefer bölümün modelinden biraz iyi (1,696'ya 1,723). Teori bunu söylüyor: dört blokta
  normalizasyon gerekmiyor, derin modellerde gerekiyor.
- İkili sayım modeli 2,142 yerine 2,051: sayım modelleri artık enterpolasyonlu Kneser–Ney.
- **Dikkat havuzu yok.** 0. aşamadaki "ağırlığının %40–46'sını belge başına veren başlıklar" gözlemi tek tek kısa
  cümlelerdendi. Sayfanın örnek cümlelerinde (19–23 token) 3. ve 4. blokların bazı başlıkları `[DOC]`'a %20–48
  veriyor, ama ağırlığını eşit dağıtan bir başlık da %12–14 verirdi. 45 test belgesinin ilk 128 token'ında hiçbir
  başlık `[DOC]`'a %5,4'ten fazla vermiyor; eşit dağıtım %3,5 verirdi.
  Katmanlar ve Teori sekmeleri havuz iddiasını bırakıp bunu söylüyor; Katmanlar'ın tablosunda eşit dağıtım satırı
  var. Kalan roller: blok 1 · başlık 4 ağırlığının %60'ını bir önceki token'a veriyor (ortalama 3,1 token geriye
  bakıyor), blok 1 · başlık 1 %33; sonraki blokların başlıkları ortalama 12–24 token geriye bakıyor (eşit dağıtımda
  31,8).
- Kopyalama sınavı: ikinci kopyanın kaybı ilkinden düşük değil (13,67 ve 13,73 nat).

**Oyuncak.** Sıçrama için iki ayar gerekti: çıkış katmanı token vektörlerinden ayrı, token vektörleri 1,0 ve konum
vektörleri 0,1 ölçeğinde başlıyor. GPT-2'nin düzeniyle (bağlı çıkış, 0,02 ölçek) model sıçramadı. Adım boyu sabit
0,005, 1.500 adım. 2 katman tekrarın %90'ını 900–1.200. adımlar arasında doğru tahmin ediyor; 1 katman %30
dolayında kalıyor.

**Ön eğitim ve ince ayar** (1. aşamada bir hata düzeltildi: sınıflandırıcı modelin akışını geri yayılımsız okuyordu,
"sıfırdan" model öğrenemiyordu):

| Dal başına etiketli cümle | Ön eğitimli model sabit | Bütün modelin ince ayarı | Aynı ağ sıfırdan |
| --- | --- | --- | --- |
| 10 | %36,8 | %37,8 | %14,6 |
| 100 | %45,9 | %47,8 | %37,6 |
| hepsi | %49,0 | %57,5 | %54,6 |

**ViT** (öğrenilen konumlar, 4 blok, 64 boyut): test doğruluğu %96,97 (8 bitle %96,98).

| Eğitim görüntüsü | ViT | CNN, 3. bölümün ağı |
| --- | --- | --- |
| 1.000 | %87,72 | %97,67 |
| 5.000 | %94,42 | %98,95 |
| 50.000 | %96,97 | %99,53 |

Konumsuz %84,97; 7×7 piksellik yamalarla %98,23; küçük ViT (72.810 parametre) %95,93. Konum vektörlerinin
benzerliği: komşu yamalarda 0,23, uzaktakilerde 0,04.

## 5. ve 6. aşamaların notları

- **Kodlama** (`web/src/chapters/transformer/codetab.ts`): 13 adım, iki dosya. Terminal çıktıları gerçek çalıştırmalar,
  repo'nun `runs/` klasörüne dokunmadan ayrı klasörlerde. Eğitimler RTX 2060'ta yapıldı. Okuyan komutların hepsi
  sayfanın modeliyle çalıştırıldı, çıktıları sayfadakilerle aynı: `generate --seed 1` sayfanın ilk metnini yazıyor.
- **Sayfanın modeli indirilebilir:** tarayıcı, çalıştırdığı ağırlıklardan `gpt_page.npz` yapar (4,3 MB; her
  ağırlık bir `.npy`). `Transformer_Corpus.py page gpt_page.npz` onu `runs/transformer/gpt.pt` olarak kaydeder.
  Test kaybı 3,765: sayfanınkiyle aynı. GPU'su olmayan öğrenci bir saatlik CPU eğitimini atlayabilir.
- **GPU'da eğitim tekrarlanmıyor:** aynı ayarlarla üç çalıştırma 3,765, 3,774 ve 3,771 test kaybı verdi; CNN de
  binde birkaç farklı. ViT bu çalıştırmalarda aynı çıktı. Kodlama sekmesi bunu söylüyor.
- **Hugging Face:** iki `hf` komutu küçük rastgele test modelleriyle denendi
  (`hf-internal-testing/tiny-random-BertForSequenceClassification`, `…ViTForImageClassification`); ikisi de uçtan
  uca çalışıyor. `--hf-model` başka bir model seçtiriyor; sınıflandırma katmanı her modelde yeniden kuruluyor.
  `transformers` 5.27, `kernels` paketini zorunlu bağımlılık olarak istiyor; `pip install transformers` onu getirir.
  Gerçek BERTurk ve ViT indirilmedi.
- **Bu aşamada düzeltilenler** (Python dosyaları):
  - `generate --seed` modelin tohumunu da değiştiriyor ve yeni bir model eğitmeye başlıyordu; artık yalnızca
    örneklemenin tohumu.
  - Eğitim günlüğünün ilk satırı "train nan" yazıyordu; artık "–".
  - `lens` satır sonu token'larını ham basıp tabloyu bozuyordu; artık ↵.
  - `heads` blokları 0'dan sayıyordu; artık sayfadaki gibi 1'den, eşit dağıtım satırıyla.
  - `ViT_MNIST.py sizes` küçük modelleri eğitirken her adımı basıyordu; artık yalnızca tabloyu.
- **Alıştırma** (`questions.ts`): 34 soru. Teori'nin on kısmından 27 soru ve sayfanın modelleriyle 7 deney. Her
  cevabı ve deneyi `tests/unit/practice.test.ts` motorla yeniden hesaplıyor.

## 7. aşama: inceleme

Bölümü yazmamış üç ajan (motor ve Python dosyaları; sayfanın üç tarayıcıdaki davranışı; metinlerin sayıları, formülleri
ve iddiaları) ve axe. 35 bulgu, ayrıntılar [reviews/11_2026-12-11_transformer-bolumu.md](../reviews/11_2026-12-11_transformer-bolumu.md).
Öne çıkanlar:

- Python: `--corpus .` ana modelin üstüne yazıyordu (6. ve 7. bölümde de); `page` başka token'larla yapılmış bir
  modeli kabul ediyordu; ıraksayan eğitim sayı olmayan ağırlıkları kaydediyordu.
- Sayfa: Alıştırma'nın iki deneyi ve dil değişimi sayfayı donduruyordu; Üretim'in kaydırıcıları sürüklenemiyor, yazılan
  metin yeniden çizimde siliniyordu; ViT'deki çizim kayboluyordu.
- Metin: rakamları tek tek tutmak GPT-2'nin değil, bu bölümün seçimi (GPT-2 rakam dizilerini birleştirir); örnek
  cümleler derlemde yok; Matematik'e planlanan "bugünkü modeller" notu eklendi.

Biri açık: Kodlama sekmesinin ilk açılışı 0,8 s sürüyor (ortak kod, 4., 6. ve 7. bölümlerde de).
