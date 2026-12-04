---
dal: hidrolik
tur: cozumlu-ornek
baslik: Boru ve kanal hesapları: dört çözümlü problem
dil: tr
---

# Boru ve kanal hesapları: dört çözümlü problem

Aşağıdaki problemlerde g = 9,81 m/s² ve suyun özgül ağırlığı γ = 9,81 kN/m³ alınmıştır. Ara sonuçlar dört anlamlı basamakla taşınmış, son sonuçlar yuvarlatılmıştır.

## Problem 1: Ventürimetreyle debi ölçümü

**Verilenler.** Yatay bir su borusuna ventürimetre yerleştirilmiştir. Boru çapı D1 = 300 mm, boğaz çapı D2 = 150 mm. Giriş kesiti ile boğaz arasına bağlanan cıvalı diferansiyel manometrede okunan seviye farkı h = 250 mm'dir. Cıvanın bağıl yoğunluğu 13,6, ventürimetrenin debi katsayısı Cd = 0,98'dir.

**İstenen.** Borudan geçen debi, borudaki ve boğazdaki ortalama hızlar.

**Çözüm.** Önce iki kesitin alanları:

A1 = π·0,30²/4 = 0,07069 m²
A2 = π·0,15²/4 = 0,01767 m²

Alan oranı A2/A1 = (150/300)² = 0,25'tir.

Manometre iki kesiti doğrudan bağladığı için okuma, piyezometrik yük farkını verir. Manometre borularının su dolu olduğunu düşünürsek:

Δh = h·(13,6 − 1) = 0,250 × 12,6 = 3,15 m su sütunu

Süreklilik denkleminden V1 = V2·(A2/A1) = 0,25·V2. Kayıpsız Bernoulli denklemi iki kesit arasında yazılırsa piyezometrik yük farkı, hız yüklerinin farkına eşit olur:

Δh = (V2² − V1²)/(2g) = V2²·(1 − 0,25²)/(2g) = 0,9375·V2²/(2g)

Buradan boğazdaki ideal hız:

V2 = √(2·g·Δh/0,9375) = √(2 × 9,81 × 3,15/0,9375) = √(61,80/0,9375) = √65,92 = 8,119 m/s

İdeal debi Qi = A2·V2 = 0,01767 × 8,119 = 0,1435 m³/s. Gerçek debi, katsayıyla düzeltilerek:

Q = Cd·Qi = 0,98 × 0,1435 = 0,1406 m³/s ≈ 141 L/s

Ortalama hızlar ise V1 = 0,1406/0,07069 = 1,99 m/s ve V2 = 0,1406/0,01767 = 7,96 m/s'dir.

**Yorum.** Cıva kullanmanın nedeni burada açıkça görülüyor: 3,15 m'lik su sütunu farkı, manometrede yalnızca 25 cm'lik bir okumaya sığmıştır. Boğazdaki basınç, girişe göre yaklaşık 9,81 × 3,15 ≈ 30,9 kPa düşüktür. Giriş basıncı zaten düşük olan bir hatta bu düşüş, boğazda basıncı buhar basıncına yaklaştırabilir; ventürimetre seçilirken bu yüzden giriş basıncına da bakılır. Akım, boğazdan sonraki uzun ve yavaş genişleyen bölümde basıncının büyük kısmını geri kazanır. Ventürimetrenin orifis levhasına göre üstünlüğü, kalıcı yük kaybının küçük olmasıdır. Bir de şuna dikkat: okuma, debinin karesiyle büyür. Aynı ventürimetrede debi iki katına çıksa manometre farkı 25 cm'den 100 cm'ye çıkar. Debi yarıya inerse okuma 6,25 cm'ye düşer ve aynı okuma hatası bağıl olarak dört kat büyür; ventürimetrenin küçük debilerde duyarlılığını kaybetmesi bundandır.

## Problem 2: Darcy–Weisbach ile boru yük kaybı

**Verilenler.** Dökme demirden, iç çapı D = 200 mm, uzunluğu L = 800 m olan bir iletim borusu Q = 40 L/s su taşımaktadır. Borunun mutlak pürüzlülüğü ε = 0,26 mm, suyun kinematik viskozitesi ν = 1,0 × 10⁻⁶ m²/s'dir. Hat üzerinde tam açık bir sürgülü vana (K = 0,2) ve dört adet 90° dirsek (her biri K = 0,3) vardır.

**İstenen.** Sürtünme kaybı, yersel kayıplar, toplam yük kaybı ve bunun basınç karşılığı.

**Çözüm.** Kesit alanı ve ortalama hız:

A = π·0,20²/4 = 0,03142 m²
V = 0,040/0,03142 = 1,273 m/s

Reynolds sayısı:

Re = V·D/ν = 1,273 × 0,20/(1,0 × 10⁻⁶) = 254.600 ≈ 2,55 × 10⁵

Akım türbülanslıdır. Bağıl pürüzlülük ε/D = 0,26/200 = 0,0013.

Sürtünme katsayısını Swamee–Jain bağıntısıyla bulalım. Köşeli parantezin içindeki iki terim:

ε/(3,7·D) = 0,0013/3,7 = 0,0003514
Re^0,9 = (254.600)^0,9 ≈ 73.300, buradan 5,74/73.300 = 0,0000783

Toplam 0,0004297, logaritması log10(0,0004297) = −3,367. Böylece:

f = 0,25/(−3,367)² = 0,25/11,34 = 0,0221

Aynı değerden başlayıp Colebrook–White denklemiyle iki yineleme yapıldığında f ≈ 0,0219 bulunur. Fark yüzde birin altındadır; hesapta f = 0,022 kullanalım. Moody diyagramında Re = 2,55 × 10⁵ ve ε/D = 0,0013 noktasından da aynı mertebe okunur.

Hız yükü:

V²/(2g) = 1,273²/19,62 = 1,621/19,62 = 0,0826 m

Sürtünme kaybı:

hf = f·(L/D)·V²/(2g) = 0,022 × (800/0,20) × 0,0826 = 0,022 × 4000 × 0,0826 = 7,27 m

Yersel kayıp katsayılarının toplamı ΣK = 0,2 + 4 × 0,3 = 1,4, yersel kayıp:

hL = ΣK·V²/(2g) = 1,4 × 0,0826 = 0,116 m

Toplam yük kaybı 7,27 + 0,116 = 7,39 m. Basınç karşılığı:

Δp = γ·h = 9,81 kN/m³ × 7,39 m = 72,5 kPa

**Yorum.** Enerji çizgisinin eğimi 7,27/800 = 0,0091, yani kilometrede yaklaşık 9,1 m'dir. Yersel kayıplar toplamın yalnızca yüzde 1,6'sı kadardır; 800 m'lik bir hatta onları kabaca tahmin etmek yeterlidir. Aynı debi 250 mm çaplı bir borudan geçseydi, kayıp yaklaşık (200/250)⁵ = 0,33 oranında, yani kabaca üçte bire düşerdi. Bu kaybı bir pompa karşılasaydı, verimi %75 olan bir pompanın yalnızca bu kayıp için harcayacağı güç N = γ·Q·h/η = 9,81 × 0,040 × 7,39/0,75 ≈ 3,87 kW olurdu; yıl boyu çalışan bir hatta bu, elektrik faturasında hissedilir bir kalemdir. Hattın besleyeceği noktada basınç yetmiyorsa çapı bir kademe büyütmek, pompa gücünü artırmaktan çoğu zaman daha kalıcı bir çözümdür.

## Problem 3: Manning denklemiyle trapez kanal debisi

**Verilenler.** Beton kaplı trapez bir sulama kanalının taban genişliği b = 3,0 m, şevleri 1 düşey : 2 yatay (m = 2) eğimlidir. Taban eğimi S0 = 0,0008, Manning katsayısı n = 0,015'tir. Kanalda düzenli akım derinliği y = 1,20 m olarak ölçülmüştür.

**İstenen.** (a) Debi ve ortalama hız. (b) Froude sayısı ve akım rejimi. (c) Debi 12 m³/s'ye çıkarılırsa normal derinlik.

**Çözüm.** (a) Islak kesit alanı, ıslak çevre ve hidrolik yarıçap:

A = (b + m·y)·y = (3,0 + 2 × 1,20) × 1,20 = 5,40 × 1,20 = 6,48 m²
P = b + 2·y·√(1 + m²) = 3,0 + 2 × 1,20 × 2,236 = 3,0 + 5,367 = 8,367 m
R = A/P = 6,48/8,367 = 0,7745 m

Manning denklemine girecek çarpanlar R^(2/3) = 0,7745^(2/3) = 0,8434 ve S^(1/2) = √0,0008 = 0,02828'dir. Debi:

Q = (1/n)·A·R^(2/3)·S^(1/2) = (1/0,015) × 6,48 × 0,8434 × 0,02828 = 10,30 m³/s

Ortalama hız V = 10,30/6,48 = 1,59 m/s.

(b) Su yüzü genişliği T = b + 2·m·y = 3,0 + 2 × 2 × 1,20 = 7,80 m, hidrolik derinlik D = A/T = 6,48/7,80 = 0,831 m. Froude sayısı:

Fr = V/√(g·D) = 1,59/√(9,81 × 0,831) = 1,59/2,855 = 0,56

Fr < 1 olduğundan akım nehir rejimindedir.

(c) Normal derinlik denemeyle bulunur. y = 1,25 m için A = 6,875 m², P = 8,590 m, R = 0,8003 m, R^(2/3) = 0,8620 ve Q = 11,17 m³/s çıkar; bu, 12 m³/s'den azdır. y = 1,30 m için A = 7,28 m², P = 8,814 m, R = 0,8260 m, R^(2/3) = 0,8803 ve Q = 12,08 m³/s bulunur; bu da biraz fazladır. İki deneme arasında doğrusal ara değerle y ≈ 1,25 + 0,05 × (12 − 11,17)/(12,08 − 11,17) = 1,296 m, yani yaklaşık 1,30 m.

**Yorum.** Beton kaplama 1,6 m/s'lik hızı rahatça taşır; kaplamasız bir toprak kanalda ise bu hız birçok zeminde şev ve taban aşınmasına yol açabilir. Froude sayısının 0,56 çıkması, akımın nehir rejiminde ve kritik değerden yeterince uzak olduğunu gösterir. (c) şıkkı da öğreticidir: debi yüzde 16,5 artarken derinlik yalnızca yüzde 8 kadar artmıştır. Bunun nedeni, derinlik büyüdükçe trapez kesitte hem alanın hem de hidrolik yarıçapın birlikte büyümesidir. Hava payını belirlerken bu davranış göz önüne alınır.

## Problem 4: Kritik derinlik, Froude sayısı ve hidrolik sıçrama

**Verilenler.** Genişliği b = 4,0 m olan yatay, dikdörtgen bir beton kanalda debi Q = 12 m³/s'dir. Kanaldaki bir düşey kapağın hemen mansabında derinlik y1 = 0,50 m ölçülmüştür.

**İstenen.** (a) Kritik derinlik ve kritik özgül enerji. (b) Kapak mansabındaki Froude sayısı ve akım rejimi. (c) Kanalda hidrolik sıçrama oluşursa eşlenik derinlik, sıçramadaki enerji kaybı ve bu kaybın güç karşılığı. (d) Kapaktaki kayıplar ihmal edilirse kapağın membasındaki derinlik.

**Çözüm.** (a) Birim genişlik debisi q = Q/b = 12/4,0 = 3,0 m²/s. Kritik derinlik:

yc = (q²/g)^(1/3) = (3,0²/9,81)^(1/3) = (0,9174)^(1/3) = 0,972 m

Kritik özgül enerji Ec = 1,5·yc = 1,5 × 0,972 = 1,458 m. Kontrol için kritik hız Vc = q/yc = 3,0/0,972 = 3,09 m/s ve √(g·yc) = √(9,81 × 0,972) = 3,09 m/s; ikisi eşittir.

(b) Kapak mansabında hız V1 = q/y1 = 3,0/0,50 = 6,0 m/s. Froude sayısı:

Fr1 = V1/√(g·y1) = 6,0/√(9,81 × 0,50) = 6,0/2,215 = 2,71

Fr1 > 1 olduğundan akım sel rejimindedir. Derinliğin kritik derinlikten küçük olması da bunu doğrular. Bu kesitte özgül enerji E1 = 0,50 + 6,0²/19,62 = 0,50 + 1,835 = 2,335 m'dir.

(c) Eşlenik derinlik:

y2 = (y1/2)·(√(1 + 8·Fr1²) − 1) = 0,25 × (√(1 + 8 × 7,339) − 1) = 0,25 × (√59,72 − 1) = 0,25 × (7,728 − 1) = 1,682 m

Sıçramadan sonra hız V2 = 3,0/1,682 = 1,784 m/s ve Fr2 = 1,784/√(9,81 × 1,682) = 1,784/4,062 = 0,44; akım nehir rejimine geçmiştir. Sıçramadan sonraki özgül enerji E2 = 1,682 + 1,784²/19,62 = 1,682 + 0,162 = 1,844 m. Enerji kaybı:

ΔE = E1 − E2 = 2,335 − 1,844 = 0,491 m

Aynı sonucu dikdörtgen kesit bağıntısı da verir: ΔE = (y2 − y1)³/(4·y1·y2) = 1,182³/(4 × 0,50 × 1,682) = 1,651/3,364 = 0,491 m. Sönümlenen güç:

N = γ·Q·ΔE = 9,81 × 12 × 0,491 = 57,8 kW

(d) Kayıpsız bir kapakta özgül enerji kapağın iki yanında aynıdır. Membadaki y0 derinliği, y0 + q²/(2g·y0²) = 2,335 m denkleminin büyük köküdür; burada q²/(2g) = 9,0/19,62 = 0,4587 m³. Deneme ile: y0 = 2,20 m için E = 2,20 + 0,4587/4,840 = 2,295 m, küçük kalıyor. y0 = 2,25 m için E = 2,25 + 0,4587/5,0625 = 2,341 m, biraz büyük. y0 = 2,244 m için E = 2,244 + 0,4587/5,0355 = 2,335 m. Kapağın membasındaki derinlik yaklaşık 2,24 m'dir ve burada Fr = (3,0/2,244)/√(9,81 × 2,244) ≈ 0,28 olur. Bu derinlik, 0,50 m'nin alternatif derinliğidir: aynı özgül enerjiyle su, kapağın bir yanında derin ve yavaş, öbür yanında sığ ve hızlı akar.

**Yorum.** Sıçrama, kapaktan çıkan akımın enerjisinin yaklaşık yüzde 21'ini (0,491/2,335) on metre kadarlık bir boyda ısıya çevirir; bu, yaklaşık 58 kW'lık bir gücün sürekli olarak sönümlenmesi demektir. Sıçramanın kapağın hemen mansabında oluşması için orada yaklaşık 1,68 m'lik bir su derinliği gerekir. Mansaptaki su derinliği bundan küçükse sıçrama mansaba kayar ve hızlı akım beton kanalın bittiği yerde korumasız tabana ulaşıp onu aşındırır; böyle bir durumda tabanı kaplanmış, sonunda bir eşik bulunan kısa bir enerji kırıcı havuz düşünülür. Froude sayısının bu mertebede olduğu sıçramalar salınım yapmaya eğilimlidir ve mansaba dalgalar yayabilir; havuz boyutlandırılırken bu da hesaba katılır.
