# Dal: Ulaştırma ve trafik (`ulastirma-trafik`)

Klasör: `corpus/ulastirma-trafik/`. Toplam hedef yaklaşık 10.800 kelime (Türkçe) ve bir İngilizce çeviri.

## Konu yelpazesi

Hepsini işlemek zorunda değilsin; belgelere dağıt ve derinlemesine yaz. Yol ve demiryolu üstyapısı (kaplama,
balast, ray) ayrı bir dal; burada yalnızca kısa değinme.

- Ulaştırma planlaması: yolculuk talebi, dört aşamalı model (yolculuk üretimi, dağılımı, türel ayrım, atama),
  hane anketleri, çekim modeli.
- Trafik akımı: akım (taşıt/sa), hız (zaman ortalaması ve mekân ortalaması), yoğunluk (taşıt/km), temel ilişki
  q = k·v, Greenshields modeli, kapasite, sıkışıklık, şok dalgaları.
- Kapasite ve hizmet düzeyi, doygun akım.
- Kavşaklar: sinyalize kavşak, devre süresi, yeşil süre, faz, Webster yöntemi, gecikme ve kuyruk; dönel kavşak;
  öncelik kontrollü kavşak.
- Yol geometrisi: yatay kurba, dever, düşey kurba, durma görüş mesafesi, boyuna eğim, şerit genişliği, yol en
  kesiti.
- Toplu taşıma: hat planlama, sefer aralığı, raylı sistem kapasitesi, aktarma, otobüs şeridi.
- Trafik güvenliği: kaza analizi, kara nokta, hız yönetimi, yaya geçitleri.
- Veri ve teknoloji: trafik sayımları, döngü dedektörleri, akıllı ulaşım sistemleri.
- Otopark ve talep yönetimi.

Ortak kelimeler bu dalda doğal anlamlarıyla: akım (taşıt akımı), yoğunluk (trafik yoğunluğu), kapasite (yol ve
kavşak kapasitesi), hız (serbest akım hızı), kesit (yol en kesiti, sayım kesiti), dalga (şok dalgası), eğim
(boyuna eğim), yük (trafik yükü).

İlişkiler: trafik akımı kuramı akışkanlar mekaniğinden yararlanır. Taşıt akımı su debisine, trafik yoğunluğu birim
uzunluktaki su miktarına, şok dalgası hidrolik sıçramaya benzetilir. Bu benzetme bir iki belgede doğal biçimde
anılabilir, uzun uzun anlatılmaz. Dalın kendi ilişkileri de farklı bağlamlarda tekrar geçsin: otobüs ve durak,
metro ve istasyon; sinyal ve kavşak; kapasite ve hizmet düzeyi; akım, hız ve yoğunluk.

## Belgeler

| Dosya | Tür | Konu | Hedef |
| --- | --- | --- | --- |
| 01 | ders-notu | Trafik akımının temel büyüklükleri: akım, hız, yoğunluk ve aralarındaki ilişki | 2.000 |
| 02 | ders-notu | Sinyalize kavşaklar: devre süresi, faz, doygun akım, gecikme ve kuyruk | 2.000 |
| 03 | cozumlu-ornek | 3–4 problem: Greenshields modeliyle kapasite, Webster ile devre süresi, durma görüş mesafesi, çekim modeliyle yolculuk dağılımı | 1.800 |
| 04 | saha-notu | Bir kavşakta sabah zirvesi trafik sayımı ve kuyruk gözlemi notları | 1.000 |
| 05 | rapor | Bir okulun önündeki yol için trafik etüdü raporu: sayımlar, hız ölçümü, yaya geçişleri, öneriler | 1.200 |
| 06 | terimler | 12–16 terim: akım, yoğunluk, doygun akım, devre süresi, hizmet düzeyi, kapasite, şok dalgası, dever, durma görüş mesafesi, sefer aralığı, kara nokta, türel ayrım… | 1.000 |
| 07 | soru-cevap | Öğrenci soruları: yol genişletmek neden sıkışıklığı kalıcı çözmez, dönel kavşak ne zaman sinyalden iyidir, yoğunluk artınca akım neden düşer… | 800 |
| 08 | vaka | Bir koridorda otobüs şeridi uygulaması ya da sıkışan bir dönel kavşağın yeniden düzenlenmesi | 1.000 |

İngilizce: `en/` altında 08'in çevirisi.

## 1. aşama: büyütme (2026-12-10)

Dal, 01–08'e altı yeni belgeyle (09–14) yaklaşık 19.300 kelimeye büyüyor. Mevcut sekiz belgeyi oku ama değiştirme;
orada anlatılanı (akım, hız ve yoğunluk; sinyalize kavşak; sabah zirvesi sayımı; okul önü trafik etüdü; otobüs
şeridi) yeniden anlatma, gerekirse bir cümleyle an. Yeni belgeler özellikle ulaştırma planlamasını, toplu taşımayı ve
trafik güvenliğini işlesin. Yol ve demiryolu üstyapısı ayrı bir dal.

Benzetme ilişkileri (kuralların 9. bölümü; çiftler dalın bütün belgelerinde, 01–14, sayılır):

- **otobüs – durak** ve **metro – istasyon:** yolcu otobüse durakta, metroya istasyonda biner.
- **yaya – geçit** ve **taşıt – şerit:** yaya geçitten, taşıt şeritten geçer.
- **sinyal – kavşak** ve **kapasite – hizmet:** sinyal kavşağı denetler; kapasite ve hizmet düzeyi birlikte
  değerlendirilir.
- **akım – yoğunluk** ve **trafik – şok:** akım ile yoğunluk arasındaki ilişki; trafikte şok dalgası.

| Dosya | Tür | Konu | Hedef |
| --- | --- | --- | --- |
| 09 | ders-notu | Ulaştırma planlaması: yolculuk talebi, dört aşamalı model, hane anketi, türel ayrım, atama, talep yönetimi ve otopark | 2.000 |
| 10 | ders-notu | Toplu taşıma: hat planlama, sefer aralığı, otobüs ve raylı sistem kapasitesi, durak ve istasyon aralığı, aktarma, erişilebilirlik | 2.000 |
| 11 | cozumlu-ornek | 3 problem: bir otobüs hattında sefer aralığı ve gereken araç sayısı, bir raylı sistem hattının kapasitesi, basit bir türel ayrım (lojit) hesabı | 1.800 |
| 12 | saha-notu | Bir metro istasyonunda ve iki otobüs durağında yolcu sayımı: binen ve inen yolcular, bekleme süreleri, aktarma, bir arıza | 900 |
| 13 | rapor | Bir kavşağın trafik güvenliği raporu: kaza kayıtları, kaza türleri, hız ölçümleri, yaya geçidi, önlemler | 1.200 |
| 14 | soru-cevap | Öğrenci soruları: metro pahalıyken neden yapılır, otobüsler neden peş peşe gelir, yaya geçidi nereye konmalı, trafikte şok dalgası nedir… | 1.000 |

İngilizce: `en/` altında 14'ün çevirisi de.
