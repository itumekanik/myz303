---
dal: yol
tur: cozumlu-ornek
baslik: Agrega granülometrisi, Marshall boşluk oranı ve eşdeğer dingil yükü sayısı
dil: tr
---

# Agrega granülometrisi, Marshall boşluk oranı ve eşdeğer dingil yükü sayısı

Üç problem, bir asfalt yolun karışım tasarımından trafik hesabına kadar uzanan adımları izler: önce agrega yığınları bir karışım hâline getirilir, sonra Marshall numunelerinden karışımın boşlukları bulunur, en sonda yolun taşıyacağı trafik standart dingil sayısına çevrilir. Problemlerdeki sınır değerler bu örnek için kabul edilmiştir, herhangi bir şartnameden alınmamıştır.

## Problem 1: Agrega karışımının granülometrisi

**Verilenler.** Plentte dört ayrı yığın bulunmaktadır: iri kırmataş (A), ince kırmataş (B), kırma kum (C) ve filler (F, kireçtaşı tozu). Elekten geçen yüzdeler şöyledir.

- Elek açıklığı 19; 12,5; 9,5; 4,75; 2,0; 0,425; 0,180; 0,075 mm için
- A: 100; 38; 10; 2; 1; 1; 1; 0,8
- B: 100; 100; 82; 8; 2; 1,5; 1,2; 1,0
- C: 100; 100; 100; 97; 68; 28; 16; 9
- F: 100; 100; 100; 100; 100; 100; 98; 85

Karışımın geçmesi gereken bant (bu problem için kabul edilmiştir): 19 mm'de 100; 12,5 mm'de 78–92; 9,5 mm'de 66–82; 4,75 mm'de 42–58; 2,0 mm'de 28–42; 0,425 mm'de 12–24; 0,180 mm'de 8–16; 0,075 mm'de 5–9. Karışım oranı ağırlıkça A %22, B %28, C %44, F %6 olarak düşünülmüştür.

**İstenen.**
(a) Karışımın granülometrisi ve bantla karşılaştırması.
(b) Bandı aşan bir elek varsa, oranları değiştirerek düzeltme.
(c) Günde 600 t karışım üretiliyorsa (bitüm oranı yüzde 5,2) her yığından çekilecek miktar.

**Çözüm.** Karışımın bir elekten geçen yüzdesi, her yığının o elekten geçen yüzdesi ile karışımdaki payının çarpımlarının toplamıdır.

(a) 12,5 mm elek: 0,22·38 + 0,28·100 + 0,44·100 + 0,06·100 = 8,36 + 28 + 44 + 6 = 86,4.
9,5 mm: 0,22·10 + 0,28·82 + 0,44·100 + 0,06·100 = 2,2 + 22,96 + 44 + 6 = 75,2.
4,75 mm: 0,22·2 + 0,28·8 + 0,44·97 + 0,06·100 = 0,44 + 2,24 + 42,68 + 6 = 51,4.
2,0 mm: 0,22·1 + 0,28·2 + 0,44·68 + 0,06·100 = 0,22 + 0,56 + 29,92 + 6 = 36,7.
0,425 mm: 0,22·1 + 0,28·1,5 + 0,44·28 + 0,06·100 = 0,22 + 0,42 + 12,32 + 6 = 19,0.
0,180 mm: 0,22·1 + 0,28·1,2 + 0,44·16 + 0,06·98 = 0,22 + 0,34 + 7,04 + 5,88 = 13,5.
0,075 mm: 0,22·0,8 + 0,28·1,0 + 0,44·9 + 0,06·85 = 0,18 + 0,28 + 3,96 + 5,10 = 9,5.
19 mm elekten her yığın tamamen geçtiğinden karışım 100'dür. Karşılaştırma: 12,5 mm'den 0,180 mm'ye kadar bütün değerler bandın içindedir; yalnızca 0,075 mm elekte 9,5 değeri üst sınır olan 9'u 0,5 puan aşmaktadır.

(b) 0,075 mm'den geçen miktarı en çok filler ve kum belirliyor. Filler yüzde 6'dan 4'e indirilip aradaki 2 puan kuma aktarılarak A %22, B %28, C %46, F %4 oranı denenir. Yeniden hesap:
12,5 mm: 8,36 + 28 + 46 + 4 = 86,4.
9,5 mm: 2,2 + 22,96 + 46 + 4 = 75,2.
4,75 mm: 0,44 + 2,24 + 44,62 + 4 = 51,3.
2,0 mm: 0,22 + 0,56 + 31,28 + 4 = 36,1.
0,425 mm: 0,22 + 0,42 + 12,88 + 4 = 17,5.
0,180 mm: 0,22 + 0,34 + 7,36 + 3,92 = 11,8.
0,075 mm: 0,18 + 0,28 + 4,14 + 3,40 = 8,0.

(c) Günlük üretim 600 t asfalt karışımıdır ve bitüm, karışımın yüzde 5,2'sidir. Bitüm 600·0,052 = 31,2 t, agrega 600 − 31,2 = 568,8 t eder. Agreganın payları yeni oranlara göre bölünür: A yığını 568,8·0,22 = 125,1 t; B yığını 568,8·0,28 = 159,3 t; C yığını 568,8·0,46 = 261,6 t; filler 568,8·0,04 = 22,8 t. Toplam 125,1 + 159,3 + 261,6 + 22,8 = 568,8 t çıktığından hesap tutmaktadır.

**Yorum.** Yeni oranda her elek bandın içindedir. Filler azaltılınca 0,075 mm'de geçen miktar 9,5'ten 8,0'a inmiştir; 0,425 ve 0,180 mm eleklerde de geçen miktar yaklaşık 1,5–1,7 puan düşmüş, 2,0 mm ve daha iri eleklerde ise değişim bir puandan azdır, çünkü bu eleklerden kum da filler gibi hemen hemen tamamen geçer. Çok fazla filler karışımı kurutur ve bitümü fazla emer; çok az filler ise bitümün tanelerin arasında yeterli bir mastik oluşturmasını engeller. Bandın üst ucuna yakın bir değer, plentte yığınların birbirine karışmasıyla kolayca sınırı aşabileceğinden, tasarımda ortaya yaklaştırmak tercih edilir. Üstelik yığınların günlük tüketimi stok planının dayanağıdır: en çok kırma kum, en az filler tükenir ve plentin besleme bunkerleri bu oranlarda doldurulur.

## Problem 2: Marshall numunelerinde boşluk oranı

**Verilenler.** Aynı karışımla, bitüm oranı ağırlıkça yüzde 5,2 (karışıma göre) olacak biçimde üç Marshall numunesi hazırlanmıştır. Karışımın teorik maksimum özgül ağırlığı G_mm = 2,462, agreganın hacim (bulk) özgül ağırlığı G_sb = 2,640'tır. Numunelerin kütleleri (g): havada kuru A, doygun kuru yüzey (DKY) B, suda C:
- 1. numune: A = 1.203,4; B = 1.205,9; C = 696,2
- 2. numune: A = 1.198,7; B = 1.201,0; C = 692,8
- 3. numune: A = 1.206,1; B = 1.208,9; C = 698,5

Stabilite değerleri 11,8; 12,1; 11,5 kN, akma değerleri 3,2; 3,4; 3,0 mm okunmuştur. Bu problem için kabul edilen sınırlar: hava boşluğu %3–5, agrega boşluğu (VMA) en az %14, bitümle dolu boşluk oranı (VFA) %65–78.

**İstenen.** Numunelerin ortalama özgül ağırlığı, hava boşluğu, VMA, VFA ve Marshall oranı.

**Çözüm.** Numunenin hacim özgül ağırlığı G_mb = A / (B − C) ile bulunur.
1. numune: G_mb = 1.203,4 / (1.205,9 − 696,2) = 1.203,4 / 509,7 = 2,361.
2. numune: 1.198,7 / (1.201,0 − 692,8) = 1.198,7 / 508,2 = 2,359.
3. numune: 1.206,1 / (1.208,9 − 698,5) = 1.206,1 / 510,4 = 2,363.
Ortalama G_mb = (2,361 + 2,359 + 2,363) / 3 = 2,361.

Hava boşluğu V_a = (1 − G_mb / G_mm)·100 ile hesaplanır. Numuneler için sırasıyla 4,10; 4,18 ve 4,02 bulunur; ortalama V_a = (1 − 2,361/2,462)·100 = %4,10.

Agrega boşluğu: V_MA = 100 − G_mb·P_s / G_sb. Agrega oranı P_s = 100 − 5,2 = 94,8 olduğundan
V_MA = 100 − 2,361·94,8 / 2,640 = 100 − 223,82 / 2,640 = 100 − 84,78 = %15,22.

Bitümle dolu boşluk oranı:
V_FA = (V_MA − V_a) / V_MA · 100 = (15,22 − 4,10) / 15,22 · 100 = 11,12 / 15,22 · 100 = %73,1.

Marshall oranı, ortalama stabilitenin ortalama akmaya bölünmesidir: ortalama stabilite (11,8 + 12,1 + 11,5)/3 = 11,8 kN, ortalama akma (3,2 + 3,4 + 3,0)/3 = 3,2 mm; oran 11,8 / 3,2 = 3,69 kN/mm.

Ölçümün duyarlılığına da bakılmalıdır. Suda tartımda 1 g'lık bir okuma hatası, G_mb'yi A / (B − C)² = 1.203,4 / 509,7² ≈ 0,0046 kadar değiştirir; bu da hava boşluğunda yaklaşık 0,0046 / 2,462·100 = 0,19 puanlık bir sapmadır. Bu nedenle %4,1 olarak bulunan hava boşluğu, tartım hatalarıyla birlikte yaklaşık 3,9 ile 4,3 arasında düşünülmelidir.

**Yorum.** Hava boşluğu %4,1 ile %3–5 aralığının içindedir; VMA ve VFA da verilen sınırlara uyar. Üç numunenin özgül ağırlıkları 2,359 ile 2,363 arasında, boşlukları 4,0 ile 4,2 arasında kaldığından ölçüm tutarlıdır. Boşluk bu aralığın altına inerse sıcak ve yüklü bir yolda bitüm boşlukları doldurup yüzeye çıkar; üstüne çıkarsa su ve hava karışıma girer. Stabilite ve akmanın birlikte değerlendirilmesi de gereklidir: yüksek stabilite tek başına yeterli değildir, çünkü çok sert ve gevrek bir karışım da yüksek stabilite verir; bunu akma ve oran ayırt eder.

## Problem 3: Eşdeğer dingil yükü sayısı

**Verilenler.** Bir il yolunun tasarım şeridinde günlük taşıt sayıları ve sınıf başına ortalama dingil yükleri (kN) aşağıdaki gibidir.
- Otomobil: 4.200 taşıt/gün, iki dingil, her biri 8 kN
- İki dingilli kamyon: 260 taşıt/gün, dingiller 40 ve 90 kN
- Otobüs: 40 taşıt/gün, dingiller 55 ve 100 kN
- Beş dingilli çekici ve yarı römork, dolu: 108 taşıt/gün, dingiller 70; 85; 85; 85; 85 kN
- Aynı tür taşıt, dönüşte hafif yüklü: 72 taşıt/gün, dingiller 55; 40; 40; 40; 40 kN

Tasarım süresi 15 yıl, trafik artışı yılda %4 (bileşik). Hasar eşdeğerliği için standart 80 kN'luk tek dingile göre, dingil yükünün dördüncü kuvveti kullanılacaktır: EF = (P / 80)⁴. Her dingil tek tek ele alınmıştır; dingil gruplarının gerçek eşdeğerlik katsayıları tablolardan okunur, bu hesabın dışındadır.

**İstenen.** Günlük ve tasarım süresi boyunca toplam eşdeğer dingil yükü sayısı, ağır taşıtların hasardaki payı.

**Çözüm.** Önce her sınıfın eşdeğerlik katsayısı bulunur.
- Otomobil: (8/80)⁴ = 0,0001 her dingil için; iki dingil 0,0002.
- İki dingilli kamyon: (40/80)⁴ = 0,0625; (90/80)⁴ = 1,6018; toplam 1,6643.
- Otobüs: (55/80)⁴ = 0,2234; (100/80)⁴ = 2,4414; toplam 2,6648.
- Dolu çekici: (70/80)⁴ = 0,5862; (85/80)⁴ = 1,2744 olup dört dingil için 5,0977; toplam 5,6839.
- Hafif yüklü çekici: (55/80)⁴ = 0,2234; (40/80)⁴ = 0,0625 olup dört dingil için 0,25; toplam 0,4734.

Günlük eşdeğer dingil sayısı, taşıt sayısı ile katsayının çarpımıdır:
- Otomobil: 4.200·0,0002 = 0,84
- Kamyon: 260·1,6643 = 432,72
- Otobüs: 40·2,6648 = 106,59
- Dolu çekici: 108·5,6839 = 613,86
- Hafif yüklü çekici: 72·0,4734 = 34,08
Toplam günlük eşdeğer dingil sayısı = 1.188,09.

Büyüme çarpanı, 15 yıl ve %4 için: ((1,04)¹⁵ − 1) / 0,04 = (1,8009 − 1) / 0,04 = 20,02.
Tasarım süresi boyunca toplam: 1.188,09·365·20,02 = 433.653·20,02 ≈ 8,68·10⁶ eşdeğer dingil.

Ağır taşıtların (kamyon, otobüs, çekici; toplam 480 taşıt) payı: 432,72 + 106,59 + 613,86 + 34,08 = 1.187,25 eşdeğer dingil, yani toplamın yaklaşık %99,9'u. Otomobillerin payı 0,84'tür. Taşıtların sayıca yalnızca %10,3'ü ağır taşıt olduğu hâlde (480/4.680) hasarın neredeyse tamamı onlardandır.

Aşırı yüklemenin etkisi de aynı yöntemle görülebilir. Dolu çekicilerin dört dingili 85 yerine 95 kN taşısaydı, bu dingillerin her birinin katsayısı (95/80)⁴ = 1,9885, dördü birlikte 7,9542 olurdu; ön dingilin 0,5862'si eklenince dolu çekicinin katsayısı 8,5404'e çıkar, yani 5,6839'un yaklaşık 1,5 katı. Günlük eşdeğer dingil sayısı 108·(8,5404 − 5,6839) = 308,5 artar ve toplam 1.188,09'dan yaklaşık 1.496,6'ya yükselir. Dingil yükündeki yüzde 12'lik artış, günlük hasarı yüzde 26 büyütmüştür.

**Yorum.** Üstyapı tasarımına girecek sayı 4.680 taşıt değil, yaklaşık 8,7 milyon standart dingildir. Dolu bir çekicinin katsayısı (5,6839), bir otomobilinkinin (0,0002) yaklaşık 28.000 katıdır; aynı çekici hafif yüklüyken hasarı on iki kat daha azdır (0,4734). Bu da dingil yükünün küçük bir artışının hasarı çok büyüttüğünü ve dolu ile hafif yüklü ağır taşıt oranının tasarımı belirlediğini gösterir. Sonuç, sayımların yalnızca taşıt sayısıyla değil dingil tartımlarıyla desteklenmesi gerektiğini de söylüyor.
