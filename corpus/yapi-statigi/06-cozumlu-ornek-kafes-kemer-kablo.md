---
dal: yapi-statigi
tur: cozumlu-ornek
baslik: Kafeste çubuk kuvvetleri, üç mafsallı kemer ve kablo
dil: tr
---

# Kafeste çubuk kuvvetleri, üç mafsallı kemer ve kablo

Bu üç problem, yalnızca ya da ağırlıklı olarak eksenel kuvvetle çalışan elemanları ele alıyor. Çubuk kuvvetlerinde çekme pozitif, basınç negatiftir. Uzunluklar m, kuvvetler kN cinsindendir.

## Problem 1: Warren tipi kafeste çubuk kuvvetleri

**Verilenler.** Açıklığı 16 m, yüksekliği 3 m olan kafesin alt başlık düğümleri A(0; 0), C(8; 0), E(16; 0), üst başlık düğümleri B(4; 3) ve D(12; 3) noktalarındadır. Çubuklar: AC ve CE (alt başlık), BD (üst başlık), AB, BC, CD, DE (diyagonaller). A'da sabit mafsallı, E'de kayıcı mesnet vardır. B düğümüne 40 kN, D düğümüne 60 kN düşey yük etkir. Diyagonallerin boyu 5 m, eğimi 3/4'tür; yani yatayla yaptıkları açının sinüsü 0,6, kosinüsü 0,8'dir.

**İstenen.** Bütün çubuk kuvvetleri; BD, CD ve CE çubuklarının ayrıca kesim yöntemiyle kontrolü.

**Çözüm.** Kafes izostatik bir sistemdir ve bütün çubuk kuvvetleri denge denklemleriyle bulunur: m = 7, r = 3, j = 5 için m + r = 2·j = 10. E noktasına göre moment dengesi: R_A·16 = 40·12 + 60·4 = 720 kN·m, yani R_A = 45 kN; düşey denge: R_E = 100 − 45 = 55 kN. Yatay yük yok, A_x = 0.

A düğümü: Bilinmeyenler AB ve AC. Düşey denge: 45 + 0,6·N_AB = 0, N_AB = −75 kN (basınç). Yatay denge: N_AC + 0,8·N_AB = 0, N_AC = +60 kN (çekme).

B düğümü: AB basınç çubuğu olduğu için B düğümünü 75 kN ile iter: bu kuvvetin bileşenleri yatayda 60, düşeyde 45 kN'dur. Düşey denge: 45 − 40 − 0,6·N_BC = 0, N_BC = +8,33 kN (çekme). Yatay denge: 60 + N_BD + 0,8·8,33 = 0, N_BD = −66,67 kN (basınç).

C düğümü: Düşey denge: 0,6·8,33 + 0,6·N_CD = 0, N_CD = −8,33 kN (basınç). Yatay denge: −60 − 0,8·8,33 + 0,8·N_CD + N_CE = 0; −60 − 6,67 − 6,67 + N_CE = 0, N_CE = +73,33 kN (çekme).

E düğümü kontrol için kullanılır: Düşey denge 55 + 0,6·N_DE = 0, N_DE = −91,67 kN (basınç). Yatay denge: −73,33 + 0,8·91,67 = −73,33 + 73,33 = 0. Son düğümde denklemin sağlanması, bütün zincirin tutarlı olduğunu gösterir.

Kesim yöntemiyle kontrol: Kafesi, BD, CD ve CE çubuklarını kesen düşey bir çizgiyle (x = 10 m) ayırıp sağ parçaya bakalım; bu parçada E mesnedinin 55 kN'luk tepkisi ve D'deki 60 kN'luk yük vardır. C noktasına göre moment dengesi (CD ve CE bu noktada kesişir): 55·8 − 60·4 + 3·N_BD = 0, 440 − 240 + 3·N_BD = 0, N_BD = −66,67 kN. D noktasına göre (BD ve CD kesişir): 55·4 − 3·N_CE = 0, N_CE = +73,33 kN. Düşey denge ise CD'yi verir: 55 − 60 − 0,6·N_CD = 0, N_CD = −8,33 kN. Üç sonuç da düğüm yönteminin sonuçlarıyla aynıdır.

**Yorum.** Alt başlık çekiliyor, üst başlık ve mesnete bağlanan diyagonaller itiliyor; tıpkı yük altındaki bir kirişin alt ve üst lifleri gibi. En büyük kuvvet mesnet yakınındaki DE diyagonalindedir (91,67 kN, basınç). Mesnet düğümlerindeki diyagonaller kesme kuvvetini, başlıklar momenti taşıdığı için kuvvet orta bölgede başlıklarda, mesnetlerde diyagonallerde toplanır. Basınç çubukları burkulma bakımından ayrıca kontrol edilir; o hesap bu örneğin dışında kalıyor.

**Ek kontrol.** Mesnet düğümünde diyagonalin düşey bileşeni tepkiyi dengelemelidir: 0,6·75 = 45 kN = R_A. Bu yüklemede sıfır çubuk da yoktur: yüksüz tek düğüm C'dir ve orada dört çubuk birleştiği için sıfır çubuk kuralları uygulanamaz.

## Problem 2: Üç mafsallı parabolik kemer

**Verilenler.** Açıklığı L = 20 m, ok yüksekliği f = 5 m olan üç mafsallı kemerin ekseni paraboldür: y = x·(20 − x)/20. Mesnetler aynı seviyededir. Kemer yatayın birim uzunluğu başına q = 12 kN/m düşey yük taşır.

**İstenen.** (a) Yük açıklığın tamamında etkirse yatay itme ve x = 5 m'deki moment. (b) Yük yalnızca sol yarıda (0 ≤ x ≤ 10 m) etkirse mesnet tepkileri, yatay itme, x = 5 m ve x = 15 m'deki momentler, x = 5 m'deki normal kuvvet.

**Çözüm (a).** Yük simetrik olduğundan düşey tepkiler V_A = V_B = 12·20/2 = 120 kN. Kilit mafsalında moment sıfırdır; sol parçanın dengesinden

H = M0(kilit)/f = (q·L²/8)/f = 12·400/(8·5) = 120 kN.

x = 5 m'de y = 5·15/20 = 3,75 m. Eğilme momenti M = V_A·5 − q·5²/2 − H·y = 600 − 150 − 450 = 0. Kemerin her kesitinde moment sıfırdır. Mesnetteki eğim tanφ = (20 − 0)/20 = 1, yani φ = 45°. Normal kuvvet N = V·sinφ + H·cosφ = 120·0,7071 + 120·0,7071 = 169,7 kN (basınç).

**Çözüm (b).** Yayılı yükün bileşkesi 12·10 = 120 kN'dur ve A'dan 5 m uzaktadır. B'ye göre moment dengesi: V_A·20 = 120·15, V_A = 90 kN; V_B = 120 − 90 = 30 kN. Kilit mafsalında sağ parçanın momenti sıfır olmalıdır: V_B·10 − H·5 = 0, H = 30·10/5 = 60 kN. Aynı sonucu sol parçadan da buluruz: 90·10 − 12·10·5 − H·5 = 900 − 600 − 5·H = 0, H = 60 kN.

Moment: x = 5 m için M = 90·5 − 12·5²/2 − 60·3,75 = 450 − 150 − 225 = +75 kN·m. x = 15 m için sağ parçadan M = 30·5 − 60·3,75 = 150 − 225 = −75 kN·m. x = 5 m'de eğim tanφ = (20 − 2·5)/20 = 0,5, cosφ = 0,894, sinφ = 0,447. Eşdeğer basit kirişte kesme kuvveti V0 = 90 − 12·5 = 30 kN'dur. Normal kuvvet N = −(H·cosφ + V0·sinφ) = −(60·0,894 + 30·0,447) = −(53,67 + 13,42) = −67,1 kN (basınç). Aynı kesitte kemer eksenine dik kuvvet V0·cosφ − H·sinφ = 26,83 − 26,83 = 0 çıkar; kesme kuvveti sıfır olduğu için moment bu kesitte uç değerine ulaşır.

**Yorum.** Yük bütün açıklıkta olunca basınç çizgisi kemer eksenine oturur ve hiç moment doğmaz. Yük yalnızca yarısında olunca basınç çizgisi eksenden ayrılır ve kesitlerde ±75 kN·m moment görülür. Karşılaştırma için, aynı açıklıktaki basit kirişin x = 5 m'deki momenti 90·5 − 150 = 300 kN·m olurdu. Kemer bu yük altında bile kirişten çok daha az moment taşıyor, çünkü yatay itme momentin büyük kısmını eksenel basınca çeviriyor.

**Kontrol.** (b)'de x = 15 m'deki momenti sol parçadan da bulalım: 90·15 − 12·10·10 − 60·3,75 = 1.350 − 1.200 − 225 = −75 kN·m; sağ parçadan bulunan değerle aynıdır. Mesnet tepkisinin bileşkesi R = √(V² + H²) olduğundan, (a)'da √(120² + 120²) = 169,7 kN'dur. Bu bileşke, eğimi 45° olan eksene teğet doğrultudadır; yani kemerin ucunda normal kuvvet bileşkeye eşittir ve basınç çizgisi ekseni izlemektedir. (b)'de A mesnedindeki bileşke √(90² + 60²) = 108,2 kN, B mesnedindeki √(30² + 60²) = 67,1 kN'dur.

## Problem 3: Düzgün yük taşıyan kablo

**Verilenler.** Açıklığı L = 40 m olan, iki ucu aynı seviyedeki iki mesnete bağlı bir kablo, yatay izdüşümü boyunca q = 5 kN/m düzgün yük taşıyor. Orta noktadaki sarkma f = 4 m. Kablo malzemesi için kabul edilen çekme gerilmesi 600 N/mm²'dir.

**İstenen.** Yatay kuvvet H, mesnetlerdeki en büyük çekme kuvveti, gereken kablo kesit alanı, kablo boyu. Sarkma 2 m ve 5 m olursa H ve çekme kuvveti.

**Çözüm.** Mesnetlerin her biri yükün yarısını taşır: V = q·L/2 = 5·40/2 = 100 kN. Orta noktadaki moment için basit kirişin değeri q·L²/8 = 5·1600/8 = 1.000 kN·m'dir. Kablo moment taşımadığından H·f = 1.000:

H = 1.000/4 = 250 kN.

En büyük çekme kuvveti mesnette görülür: T = √(H² + V²) = √(250² + 100²) = √72.500 = 269,26 kN. Kontrol: mesnette kablo eğimi 4·f/L = 0,4'tür ve V = H·0,4 = 100 kN çıkar; tepkiyle uyuşur.

Gereken alan: A = T/σ = 269.260 N / 600 N/mm² = 448,8 mm². Kablo boyu, sarkma açıklığa göre küçük olduğundan yaklaşık formülle bulunur: S ≈ L·(1 + (8/3)·(f/L)²) = 40·(1 + 0,02667) = 41,07 m.

Sarkma f = 2 m olursa: H = 1.000/2 = 500 kN, T = √(500² + 100²) = 509,9 kN. f = 5 m olursa: H = 200 kN, T = √(200² + 100²) = 223,6 kN.

**Yorum.** Sarkmayı yarıya indirmek yatay kuvveti ikiye katlıyor; kablo ne kadar gergin çekilirse mesnetlere ve ankraj bloklarına o kadar büyük çekme iniyor. Mesnet çekmesinin düşey bileşeni her üç durumda 100 kN'da kalır, çünkü yalnızca yüke bağlıdır; değişen yatay bileşendir. Sarkmayı azaltmak hem kablonun kesitini hem de ankrajı büyütür; sarkmayı artırmak ise kuleleri yükseltmeyi gerektirir. Tasarımcı bu iki istek arasında bir denge arar.

**Noktasal yük durumu.** Aynı kablonun tam ortasına, yayılı yük yerine 100 kN'luk tek bir noktasal yük geldiğini düşünelim (kablonun ağırlığı ihmal edilir). Basit kirişin ortadaki momenti M0 = P·L/4 = 100·40/4 = 1.000 kN·m'dir; yani yayılı yükünkiyle aynıdır. Sarkma yine 4 m olduğundan H = 250 kN çıkar, ama mesnet tepkisi V = 50 kN olduğu için T = √(250² + 50²) = 255 kN olur. Kablo bu sefer parabol değil, ortada kırılan iki doğru parçası biçiminde durur: kablo yük altında şeklini yükün dağılışına göre değiştirir.
