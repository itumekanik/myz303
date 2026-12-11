# 10 · Dikkat mekanizması bölümünün incelemesi

- **Tarih:** 2026-12-11
- **Sürüm:** 1.8.0 yayında. 7. bölüm yalnızca yerelde commit edildi; sürüm numarası değişmedi, push yapılmadı.
- **Plan:** [plans/2026-12-10_dikkat-mekanizmasi.md](../plans/2026-12-10_dikkat-mekanizmasi.md), 7. aşama.

## Kapsam

1. **Otomatik denetim:** sekiz sekme (Teori, Dikkat haritası, Anlamlar, Eğitim, İç yapı, Matematik, Kodlama,
   Alıştırma) iki dilde ve üç genişlikte (1280, 375, 320 px): sayfa hataları, KaTeX hataları, yatay taşma,
   İngilizce sayfada kalan Türkçe metin. axe ile erişilebilirlik, açık ve koyu temada, her sekmede.
2. **Kod taraması:** bölümü yazmamış üç ayrı Claude ajanı.
   - Motor, Python dosyası ve dışa aktarma aracı: hesaplar PyTorch'la karşılaştırıldı, Python dosyası küçük
     ayarlarla ve küçük öğrenci derlemleriyle, deponun kopyasında denendi.
   - Sayfaların davranışı: sayfa Playwright ile `file://` üzerinden sürüldü (Chromium, Firefox, WebKit); yarışlar,
     klavye, donmalar.
   - Metinlerdeki sayılar, formüller ve iddialar: motorla ve veri dosyalarıyla yeniden hesaplandı.

   Her bulgu kod okunarak ya da çalıştırılarak doğrulandı, sonra düzeltildi.
3. **İçerik:** Türkçe ve İngilizce metinlerin aynı şeyi söylemesi; değişen sayılara yapıştırılmış Türkçe ekler.
4. **Testler:** lint, tip denetimi, birim testleri ve sekiz tarayıcı profilinde uçtan uca testler.

## Bulgular

| No | Bulgu | Durum |
| --- | --- | --- |
| T1 | Kod taraması, Python: `compare` `--corpus`'u yok sayıyordu. Kendi derlemiyle çalışınca üç ana modelin (`runs/attention/*.pt`) üstüne yazıyordu; sonra `fill`, `attend`, `heads` ve dışa aktarma aracı ana modelleri uyarısız yeniden eğitiyordu. Doğrulama belgesi olmayan bir derlemde önce üstüne yazıp sonra `KeyError` veriyordu | Çözüldü: `train`, `compare`, `load_model`, `senses` ve `pool` derlemin etiketini taşıyor; kendi derleminin modelleri kendi adlarıyla kaydediliyor. Deponun kopyasında denendi: ana modellerin md5'i değişmiyor |
| T2 | Kod taraması, Python: `word2vec_vectors` hep ana derlemin word2vec'ini yüklüyordu. Kendi derlemiyle `train`, `pool` ve `senses` `KeyError` veriyordu. word2vec dosyası yoksa kendi derleminde eğitilen vektörler ana derlemin adıyla kaydediliyor, sonraki ana derlem çalışmaları bozuluyordu | Çözüldü: vektörler derlemin etiketiyle aranıp kaydediliyor; sözlüğün her kelimesinin dosyada olduğu denetleniyor. Çok küçük bir derlemde mesaj `--init random`'ı öneriyor |
| T3 | Kod taraması, Python: küçük öğrenci derlemleri çöküyordu. Test belgesi olmayan bir derlemde `train` modeli kaydettikten sonra `ZeroDivisionError` veriyordu; `sentences` ve `pool` `IndexError` veriyor, `heads` nan'larla dolu bir tablo basıyordu | Çözüldü: test ya da doğrulama belgesi yoksa komutlar bunu söyleyip sürüyor ya da anlaşılır bir mesajla duruyor. Altı küçük derlemle bütün komutlar denendi |
| T4 | Kod taraması, Python: komut satırı değerleri denetlenmiyordu; `--heads 0`, `--epochs 0` ve `--batch 0` hata dökümüyle çöküyordu | Çözüldü: `settings()` değerleri denetliyor, ne gerektiğini söyleyen bir mesajla duruyor |
| T5 | Kod taraması, Python, küçük: `fill` 32 kelimeden sonrasını sessizce kesiyordu; 32. kelimeden sonra yazılan boşluk "boşluk yok" dedirtiyordu. Sözlükte olmayan bir kelimede `senses` uyarısız paylar yazıyordu; kelimesiz `attend` boş tablolar basıyordu; `hf` yalnızca büyük harfli `[MASK]`'ı değiştiriyordu | Çözüldü: kesilen kelimeler ve kesilen boşluk söyleniyor; [UNK] uyarısı ve boş cümle mesajı var; `hf` `[mask]`'ı ve `_`'yi de tanıyor (`hf` denenemedi, aşağıda) |
| T6 | Kod taraması, tasarım: dikkat katmanı test belgelerini hiç okumuyor, ama başladığı vektörler (6. bölümün word2vec'i ve sözlüğü) test belgeleri dahil bütün belgelerle kurulmuştu. "Model onları hiç görmedi" tam doğru değildi; test sayıları biraz iyimser | Çözüldü, açıklanarak: Eğitim, Kodlama, Python dosyası ve plan bunu söylüyor. Üç modelin karşılaştırması etkilenmiyor, üçü de aynı vektörlerden başlıyor. Örnek cümleler için "eğitimde hiç görmedi" deniyor |
| T7 | Kod taraması, dışa aktarma aracı çalışma klasörüne bağlıydı: web/'den çalıştırılınca modelleri bulamayıp hepsini yeniden eğitecekti. attention-models.js'in başlığı yanlış aracın adını taşıyordu | Çözüldü: araç deponun köküne geçiyor, başlık doğru. web/'den yeniden çalıştırıldı: veri dosyasında yalnızca başlık değişti |
| T8 | Kod taraması: birim testi göründüğünden az şey denetliyordu. Sonlu farklar cümlede olmayan kelimeleri oynatıyordu; sınıflandırıcının W'sinin 750 sayısından 40'ı karşılaştırılıyordu; sayfanın `encode`'u Python'unkiyle karşılaştırılmıyordu; artık bağlantısız, konumsuz ve kısa parçalı eğitim yoktu | Çözüldü: sonlu farklar cümlenin kelimelerinde ve özel satırlarda; W'nin tamamı karşılaştırılıyor; sekiz zor metinde `encode` Python'la aynı. İki küçük eğitim eklendi, ikisi de PyTorch'la adım adım aynı: biri artık bağlantısız; öbürü 5 başlıklı, konumsuz, 6 kelimelik parçalı ve %50 boşluklu |
| T9 | Kod taraması: cümle kuralındaki `\s` Python'da U+001C–U+001F ve U+0085'i, JavaScript'te U+FEFF'i de kapsıyor | Bırakıldı: derlemde bu karakterler nokta sonrasında hiç geçmiyor; cümlelerin özeti testte, bir değişikliği test yakalar |
| T10 | Kod taraması, sayfa, Anlamlar: sekme sayfayı 0,5–1,3 s donduruyordu. Bir kelimenin vektörleri ve tablonun yedi kelimesi tek parça hesaplanıyordu; kelime yazınca ya da dal değişince 0,2–0,8 s | Çözüldü: hesap dilimler hâlinde (her 8 geçişte bir; en yakın komşu araması her 64 satırda bir). Yeni bir istek eskisini iptal ediyor; hesap sürerken kartlar "hesaplanıyor" diyor |
| T11 | Kod taraması, sayfa: herhangi bir sekmeyi ilk açış 0,5–0,8 s donduruyordu. Nedenleri Teori 4'ün √d eğrileri (5.400 çekiliş) ve verinin cümlelere bölünmesiydi | Çözüldü: ikisi de dilimler hâlinde; eğriler demo ilk çizildiğinde hesaplanıyor |
| T12 | Kod taraması, sayfa, Eğitim: Eğit/Durdur'a çift tıklama yeni eğitimi başlatıp hemen durduruyor ya da durdurulanı yeniden başlatıyordu; biten eğitimin sonucu kayboluyordu | Çözüldü: 500 ms içindeki ikinci tıklama sayılmıyor. Uçtan uca test çift tıklamayı deniyor |
| T13 | Kod taraması, sayfa, Dikkat haritası: boş ya da kelimesiz bir cümle "undefined" ve NaN gösteriyordu. Tek kelimelik cümlede eşit ağırlık notu "1/0 = %∞" diyordu. Sözlükte olmayan seçili kelime gizlenmediği hâlde [MASK] görünüyordu. 32. kelimeden sonra yazılan boşluk sessizce düşüyor, önceki kelime tahmin ediliyordu | Çözüldü: "cümlede kelime yok" notu ve tek kelimeye özel not var; [MASK] yalnızca bilinen kelimede görünüyor. Kesilen boşlukta hiçbir kelime seçilmiyor, not bunu söylüyor. Uçtan uca testi eklendi |
| T14 | Kod taraması, klavye: yeniden çizimden sonra odak sayfanın başına düşüyordu. Yerler: Dikkat haritası ve Teori 6'da kelime düğmeleri; İç yapı'da her denetim; Eğitim'de ağırlık düğmeleri; Anlamlar'da dal ve kelime düğmeleri. Anlamlar'ın haritasında nokta yalnızca fareyle seçilebiliyordu | Çözüldü: odak aynı denetimde kalıyor. Haritanın noktaları "Önceki nokta" ve "Sonraki nokta" düğmeleriyle de seçiliyor. Uçtan uca testi eklendi |
| T15 | Kod taraması, sayfa, Eğitim: dil değişince durum satırı ve açıklama eski dilde kalıyordu | Çözüldü: ikisi de çizilirken o anki dilde yazılıyor. Uçtan uca testi eklendi |
| T16 | Kod taraması, sayfa, Eğitim: bir turluk eğitimde grafikler boş kalıyordu, çünkü tek nokta sıfır uzunlukta bir çizgiydi. Eksenler 0–2 tur ve %−50…%100 gösteriyor, "1,5. tur" gibi işaretler çıkıyordu | Çözüldü: her tur bir nokta olarak da çiziliyor. Tur ekseni planlanan bütün eğitimi tam sayılarla gösteriyor; ilk beş ekseni %0'dan başlıyor |
| T17 | Kod taraması, sayfa, Anlamlar: kelimenin hiç geçmediği bir dal derlemin en sık kelimelerini listeliyordu; boş kelime kutusu kabul ediliyordu | Çözüldü: "kelime bu dalda geçmiyor"; boş kutu bir şey istemiyor |
| T18 | Kod taraması ve denetim, taşma: Matematik'teki sayısal türev tablosu ve 320 px'te Dikkat haritasının matrisleri sayfayı yana kaydırıyordu. 320 px'te kod başlığındaki "Kopyala" kesiliyordu | Çözüldü: tablo kendi kutusunda kayıyor, matrisler dar ekranda tek sütun. Dar ekranda kod başlığının pencere noktaları gizleniyor (bütün bölümlerde) |
| T19 | Kod taraması, kontrast: kelime çiplerinin altındaki küçük ağırlık sayısı koyu gölgede 4,5:1'in altına iniyordu (koyu temada 3,0:1) | Çözüldü: sayı kelimenin kendi mürekkebiyle yazılıyor; en koyu gölgede en az 4,67:1 |
| T20 | axe, boş tablo başlığı: dikkat matrisinin köşe hücresi | Çözüldü: köşe hücresi başlık değil |
| T21 | Kod taraması, sayfa, küçük: Türkçe yüzde işaretleri karışıktı ("9,6%" ile "%9,58" yan yana, İç yapı'da "31,2%"). "1.1e-16" noktalıydı; Anlamlar'da çift nokta vardı. corpus.zip çift tıklamada iki kez iniyordu. Her dil değişiminde ve eğitimde tema dinleyicileri birikiyordu, bir sonraki tema değişimine kadar | Çözüldü: yüzde işareti her yerde dilin istediği yerde; sayı 1,1·10⁻¹⁶ biçiminde; tek nokta; dosya bir kez iniyor. Sayfada tek bir tema dinleyicisi var (bütün bölümlerde) |
| T22 | Kod taraması, sayfa: bütün sekmeler yüklüyken dil değişimi 170–300 ms sürüyor | Bırakıldı: sekmeler yeni dilde baştan kuruluyor; tek seferlik bir iş, hesap yok |
| T23 | İçerik taraması: "cümle" diye verilen sayılar aslında geçiş sayısıydı; kelimeyi iki kez taşıyan bir cümle iki kez sayılıyordu. Doğrusu: "basınç" 448 kez geçiyor, 426 cümlede; üç büyük dalında 236 geçiş, 220 cümle. Kelimenin aynı cümledeki öbür geçişi en yakın komşusu olabiliyordu (236'nın 17'si, 11'i ve 31'i) | Çözüldü: Teori, Anlamlar, Kodlama, Alıştırma ve Python "X kez (Y cümlede)" diyor. Komşu başka bir cümleden aranıyor, Python'da ve sayfada. Yeni paylar: %76, %80, %87 (en kalabalık dal %39); sonuç değişmedi |
| T24 | İçerik taraması: Anlamlar "düz ortalama biraz daha iyi" diyordu. Tablonun yedi kelimesinden altısında ortalama 6–9 puan önde; "kaplama"da dikkat önde | Çözüldü: metin bunu söylüyor (Anlamlar, Kodlama) |
| T25 | İçerik taraması, metin ve çeviri: Teori 1'deki "durgun basınç (stagnation pressure)" derlemde yok, kelime "durgun suda basınç"tan geliyor. İngilizcedeki "the pipe drops below its axis" yanlış çeviriydi; özne hidrolik eğim çizgisi. Alıştırma'da "muayene" iş güvenliğinin değil çelik yapıların terimi (kaynak muayenesi); "her dalda geçer" değil "dalların çoğunda". "0. başlık [MASK]'tan kiriş ve kolona bakıyor" yanlış başlığı adlandırıyordu. Kodlama'da "eğitim kaybı her turda düşüyor" yerine "neredeyse her turda" olmalıydı. Eğitim sekmesinde dört yanlış ek vardı | Çözüldü, iki dilde |
| T26 | İçerik taraması: Teori 3'ün kelime listeleri seçmeydi, demonun listesinden farklıydı; "en az alanlar bağlaçlar" abartıydı, çoğu fiil | Çözüldü: listeler demonun listesi; "genel kelimeler, bağlaçlar ve fiiller" |
| T27 | İçerik taraması: "1. başlık bütün cümleye bakıyor" abartıydı. 1. başlık kendisine %14, komşularına %11 ve %10, 6 kelimeden uzaklara %19 veriyor | Çözüldü: "daha geniş bakıyor" (Teori, Dikkat haritası, Alıştırma, sözlük) |
| T28 | İçerik taraması: "konumsuz model eşit ağırlıktan pek iyi değil" yalnızca ilk beş isabete bakıyordu. Kayıpta konumsuz model aradaki farkın %79'unu kapatıyor (6,34 → 6,13 → 6,07) | Çözüldü: Teori 7, Eğitim ve Alıştırma bunu bir cümleyle söylüyor |
| T29 | İçerik taraması: 6. bölüm yanlış anlatılıyordu. 6. bölümün araması nadir kelimelere daha çok ağırlık veren (idf) bir ortalama kullanıyordu, sınıflandırıcısı TF-IDF'ti | Çözüldü: Teori 1 ve 3 ile eşit ağırlık modelinin notu "düz ortalama" diyor; 6. bölümün aramasının ağırlıklı olduğu söyleniyor |
| T30 | İçerik taraması, sayılar: Teori 1'de anılan komşular demonun ilk altısında yoktu. Konum kodlarının en yavaşı "binlerce" değil on binlerce kelimede dönüyor (yaklaşık 43.500). Matematik'te P_p·P_{p+k} düzgün düşmüyor, dalgalanarak düşüyor. İç yapı "ilk 5 sayı" deyip 4 sayı gösteriyordu, numaraları da 1'den başlatıyordu | Çözüldü: demo en yakın on kelimeyi gösteriyor; sayılar ve ifadeler düzeltildi; numaralar Teori 7'deki gibi 0'dan |
| T31 | İçerik taraması, küçük: (a) Matematik'te h hem başlık sayısıydı hem çıktı vektörü; çarpma sayısına "FLOP" deniyordu. (b) BERT'in ön eğitimi eksik anlatılıyordu: maskeli kelimeler ve sonraki cümle; seçilen %15'in 80/10/10'u. (c) √d Teori 3'te, Teori 4 açıklamadan önce görünüyordu. (d) Asimetri yalnızca ayrı W_Q ve W_K'ya bağlanıyordu; satır satır softmax da simetriyi bozar. (e) Eğitim tablosu Python'unki gibi sunuluyordu, oysa sayfanın 8 bitlik sonuçlarıydı (15,3 / 6,2; Python 15,4 / 6,1). (f) Kodlama'da hem "birkaç dakika" hem "bir buçuk dakika" yazıyordu. (g) "Her sayı bölümün kodundan" deniyordu, ön denemeden gelenler var | Çözüldü: başlık sayısı n_h ve "çarpma"; BERT ve BERTurk doğru anlatılıyor, sözlükte 80/10/10 var; ileri gönderme eklendi; iki neden de söyleniyor; tablonun 8 bitlik olduğu ve Python farkı yazıyor; tek süre kaldı; "ön denemeden aktarılan birkaç sayı dışında" |
| T32 | Kendi taramam, Kodlama: Python'daki imzalar değişince iki kod parçası (`train`, `senses`) sekmede bulunamıyordu | Çözüldü: bütün kod çapaları Python dosyasına karşı denetlendi; uçtan uca test bunu yakalıyor |
| T33 | Kendi taramam, testler: MLP'nin Matematik sekmesinden CNN'in Matematik sekmesine giden bağlantının testi, paralel testlerin yükü altında 5 s sınırına takılıyordu. CNN sayfası tek başına 1,1 s'de, altı sayfa birlikte yüklenirken 3–5 s'de açılıyor; son commit'in kodunda da aynı süreler ölçüldü | Çözüldü: test 15 s bekliyor. 12 tekrarda 12'si geçti |

## İçerik

Doğru bulunanlar (içerik taraması, motorla ve veri dosyalarıyla yeniden hesaplayarak):

- **Derlem:** 210 belge; 21.310 cümle (ortanca 11 kelime, %90'ı en çok 22, en uzunu 58); 150, 15 ve 45 belgeden
  13.562, 1.363 ve 4.035 cümle; 7.204 boşluk; 6.775 kelime; %13,8 [UNK].
- **Skorlar:** yalnızca sıklık %3,0 / %9,4 / 7,62 (her boşluğa "ve, bir, m, bu, için"); ln 6775 = 8,82. Dikkat
  %6,2 / %19,8 / 6,07 (21. tur); eşit ağırlık %4,4 / %15,3 / 6,34 (17. tur); konumsuz %4,6 / %15,9 / 6,13 (6. tur).
  Başlıklar %25, %14 ve %16; 6 kelimeden uzaklara %8 ve %19.
- **Teori 1–4:** "basınç" ve alıntılanan cümleler; "profil"in kosinüsü 0,65 (öbürleri en çok 0,34) ve 23 kN/m³;
  birim hacim ağırlıklarının hepsi derlemde; √d demosu (d = 512'de bölünmeden %96,6, bölünce %32–38).
- **Sayımlar:** 815 / 765; 355.625 (%95); 10.000; 338.750 / 338.850.
- **Alıştırma ve demolar:** her cevap ve her "yanlış" seçeneğin değeri; "zayıf" %9,6 ile ilk tahmin, eşit
  ağırlıkta 5., konumsuzda 7. sırada; karıştırmada değişim 1,3·10⁻¹⁶; Teori 5 demosu %35 / %11; on bir örnek
  cümlenin hepsi ana modelin ilk tahminde bildiği test cümleleri; [MASK]'ın kendine ağırlığı %3,4.
- **Python çıktıları:** Kodlama'daki çıktılar yeni çalıştırmalarla aynı.
- **Matematik:** Jacobian, varyans ispatı, gradyan zinciri, permütasyon ispatı, dönme matrisi, Σcos(ω_i k),
  4nd² + 2n²d ve n = 2d.
- **Atıflar:** Bahdanau, Cho ve Bengio 2014; Vaswani ve ark. 2017 (√d dipnotu, sinüs kodları); Devlin ve ark. 2018
  (%15); Jain ve Wallace 2019; He ve ark. 2015. BERTurk: yaklaşık 110,7 milyon parametre (bizimkinin 311 katı),
  35 GB metin, WordPiece, 12 katman × 12 başlık, yaklaşık 450 MB.

Motor taraması matematikte hata bulmadı. Fikstürdeki üç eğitimin yanında dokuz eğitim daha PyTorch'la (float64)
karşılaştırıldı; kayıplar, doğrulama skorları, saklanan tur ve yedi ağırlık dizisi 2·10⁻¹⁴ içinde aynı:

- d = 10 ile 5 başlık; tek sayılı d = 9 ile 3 başlık;
- 4 başlıklı, vektörleri sabit eşit ağırlık;
- 1–5 kelimelik parçalar (konumsuz, artık bağlantısız);
- artık bağlantısız ve konumsuz dikkat;
- %50 boşluk.

Adam torch'un formülüyle aynı. Gönderilen üç model ve sayfanın `encode`'u, 15 zor metinde Python'un çıktısıyla
2·10⁻¹⁵ içinde aynı; dal sınıflandırıcısı da 3·10⁻¹⁴ içinde. Sayfanın Eğitim sekmesi ile
`train --branches betonarme hidrolik --epochs 1` gösterilen üç basamakta aynı (7,455 / 6,877 / %9,9).

## Doğrulanamayanlar

- **`hf` komutu (Hugging Face, BERTurk):** `transformers` kurulu değil; kullanıcının Python'una paket kurulmadığı
  için komut çalıştırılmadı. Kod okundu: API kullanımı doğru görünüyor (`attn_implementation="eager"` ile
  `output_attentions`, son katmanın dikkati).
- **Ön denemenin sayıları ve tek adımlı eğitim** (0,003 ile 5. ve 25. turlar) yeniden hesaplanmadı; eğitim
  gerektiriyor. Planla tutarlı.
- **Google Colab:** Kodlama sekmesinin Colab yolu denenmedi.
- **Gerçek telefonlar:** yalnızca öykünülmüş Android ve iPhone'da denendi.

## Testler

Bu incelemenin commit'inden önce, bütün düzeltmelerle:

- Lint ve tip denetimi temiz; 384 birim testi geçti. Parite fikstürü yeniden üretildi: iki yeni küçük eğitim,
  elle yazılmış sekiz cümle ve sınıflandırıcının bütün W'si. Veri dosyasında yalnızca başlık değişti.
- Uçtan uca testler, Chrome'da http ve `file://` ile bütün takım: 213 test geçti (7'si önceden de atlanan, profile
  bağlı testler). Yeni testler: boş, tek kelimelik ve 32 kelimeyi aşan cümleler; klavye odağı (cümlenin
  kelimeleri, haritanın noktaları, Anlamlar'ın kelime düğmeleri, Eğit/Durdur); çift tıklama; dil değişince durum
  satırı; boş kelime kutusu.
- Firefox, WebKit, Android ve iPhone'da bölümün, sitenin, 6. ve 5. bölümün testleri (paylaşılan kodları değişti):
  474 testten 461'i geçti. 13 testin:
  - 6'sı benim yeni odak denetimlerimdi. Safari'de tıklama düğmeye odak vermiyor; testler artık klavyeyle
    sınıyor ve sekiz profilin hepsinde geçiyor.
  - 7'si yükten: Firefox'un çizim katmanı üç testte çöktü ("RenderCompositorSWGL failed mapping default
    framebuffer"). Üç testte kareler arası süre 500 ms sınırını az aştı: 7. bölümün eğitiminde 508 ms, 6. bölümün
    sayımında 592 ve 692 ms. WebKit'te bir indirme testi 30 s'yi aştı. Hepsi tek başına çalıştırınca geçti. Tek
    başına ölçülünce sayfadaki eğitimde en uzun kare arası WebKit'te 126 ms, Firefox'ta 120 ms'nin altında.
- Denetim, düzeltmelerden sonra: 8 sekme × 2 dil × 3 genişlikte sayfa hatası, KaTeX hatası ve taşma yok; axe açık
  ve koyu temada temiz. İngilizce sayfada görünen Türkçe yalnızca derlemin kendi kelimeleri ve cümleleri.
- Python dosyası altı küçük öğrenci derlemiyle bütün komutlarıyla, deponun kopyasında denendi; yanlış değerler,
  uzun cümleler, sözlükte olmayan kelimeler ve boş cümleler de. `compare` ana modellere dokunmuyor (md5 aynı).

## Takip

- Bölüm 2026-12-11'de 1.9.0 sürümüyle yayımlandı (ffb2d46, etiket v1.9.0). `main`'in çalışması ilk denemede geçti
  ve siteyi yayımladı; etiketin Firefox, WebKit ve telefon testleri de CI'da geçti. İş akışı artık
  `Attention_Corpus.py` değişince de siteyi yeniden kuruyor (Kodlama sekmesi ondan kesiliyor); Python işi dosyayı
  rastgele başlangıç vektörleriyle bir dalda bir tur çalıştırıyor.
- 6. bölümün corpus.zip düğmesinde de aynı çift indirme olabilir (T21); bu inceleme 7. bölümle sınırlı, orada
  denenmedi.
- Ders: bir hesabın tablosu sayfa açılınca arka planda doldurulurken bile tek parça kalırsa sayfa donar.
  Generator'ın bir kez yield etmesi yetmiyor; işin kendisi dilimlenmeli (T10, T11).
