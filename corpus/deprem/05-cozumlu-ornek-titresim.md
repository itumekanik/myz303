---
dal: deprem
tur: cozumlu-ornek
baslik: Çözümlü örnekler: periyot, sönüm oranı ve harmonik zorlama
dil: tr
---

# Çözümlü örnekler: periyot, sönüm oranı ve harmonik zorlama

Üç problemde aynı tek katlı çerçeve kullanılır. Birimler kN, m ve s'dir; kütle bu takımda kN·s²/m, yani ton cinsindendir. Yer çekimi ivmesi g = 9,81 m/s² alınmıştır.

## Problem 1: Çerçevenin doğal periyodu

**Verilenler**

- Tek katlı, yatay yüke karşı bir doğrultuda dört kolonu çalışan bir çerçeve.
- Kolon kesiti 35 cm × 35 cm, kolon boyu h = 3,50 m.
- Beton elastisite modülü E = 32.000 MPa = 32·10⁶ kN/m².
- Kirişler ve döşeme kolonlara göre çok rijittir; kolonların iki ucunda dönme tutulmuştur.
- Deprem hesabında alınan kat ağırlığı W = 600 kN (çatı döşemesi, kirişler ve kolonların yarısı dâhil).

**İstenen**

a) Çerçevenin yatay rijitliği, doğal periyodu ve frekansı.
b) Çatıya makine yerleştirilip ağırlık 750 kN olursa periyot.
c) Kolonların çatlamış kesit rijitliği, çatlamamış değerin yarısı alınırsa periyot.
d) Kolon kesiti 40 cm × 40 cm'ye çıkarılırsa periyot.

**Çözüm**

a) Bir kolonun atalet momenti:
I = 0,35⁴/12 = 0,015006/12 = 0,0012505 m⁴
Eğilme rijitliği:
E·I = 32·10⁶ × 0,0012505 = 40.017 kN·m²
İki ucu tutulu bir kolonun yatay rijitliği:
k₁ = 12·E·I/h³ = 12 × 40.017 / 3,50³ = 480.200 / 42,875 = 11.200 kN/m
Dört kolon paralel çalıştığından:
k = 4 × 11.200 = 44.800 kN/m
Kütle:
m = W/g = 600/9,81 = 61,16 kN·s²/m (yaklaşık 61 ton)
Açısal frekans ve periyot:
ω = √(k/m) = √(44.800/61,16) = √732,5 = 27,06 rad/s
T = 2π/ω = 6,2832/27,06 = 0,232 s
f = 1/T = 4,31 Hz

b) Ağırlık 750 kN ise m = 750/9,81 = 76,45 kN·s²/m olur. Rijitlik değişmez:
ω = √(44.800/76,45) = 24,21 rad/s
T = 6,2832/24,21 = 0,260 s
Kontrol: periyot kütlenin kareköküyle orantılı olduğundan T = 0,232 × √(750/600) = 0,232 × 1,118 = 0,260 s.

c) Rijitlik yarıya inerse k = 22.400 kN/m olur:
ω = √(22.400/61,16) = 19,14 rad/s
T = 6,2832/19,14 = 0,328 s
Kontrol: T = 0,232 × √2 = 0,328 s.

d) Kolon 40 cm × 40 cm olursa:
I = 0,40⁴/12 = 0,0021333 m⁴ ; E·I = 32·10⁶ × 0,0021333 = 68.267 kN·m²
k₁ = 12 × 68.267 / 42,875 = 19.107 kN/m ; k = 4 × 19.107 = 76.427 kN/m
ω = √(76.427/61,16) = 35,35 rad/s ; T = 6,2832/35,35 = 0,178 s
Kontrol: rijitlik (40/35)⁴ = 1,706 katına çıktı; T = 0,232/√1,706 = 0,178 s.

**Yorum.** Kütlenin %25 artması periyodu yalnızca %12 uzatırken, rijitliğin yarıya inmesi %41 uzatır. Çatlama, gerçek binada periyodu hesaplanandan uzun yapar; bu yüzden yönetmelikler hesapta etkin (çatlamış) rijitlik kullanılmasını ister. Dört durumda da periyot, tepki spektrumu notundaki spektrumun (SDS = 0,90 g, SD1 = 0,45 g; plato 0,1-0,5 s arası) platosunda kaldığından spektral ivme aynıdır, 0,90 g; farklı olan, ivmeyi ötelemeye çeviren rijitliktir. Çerçeve bu rijitliği, kolon uçlarında momentin aktarılabilmesinden alır: ucu mafsallı bir kolonda rijitlik 3·E·I/h³ olur ve aynı çerçevenin rijitliği dörtte bire, yani 11.200 kN/m'ye düşerdi. Kolon kenarı yalnızca %14 büyüdüğü hâlde rijitlik %71 arttı ve periyot %23 kısaldı: kesit kenarı, atalet momenti üzerinden rijitliğe dördüncü kuvvetle girer. Bir tasarımcı periyodu kısaltmak istiyorsa kolon boyutunu birkaç santimetre büyütmek bile etkili bir araçtır; ancak rijitlik arttıkça spektral ivmenin ve dolayısıyla kuvvetin de büyüyebileceğini hesaba katmak gerekir.

## Problem 2: Serbest titreşim genliklerinden sönüm oranı

**Verilenler**

- Problem 1'in çatlamamış çerçevesi: k = 44.800 kN/m, m = 61,16 kN·s²/m, ω = 27,06 rad/s, T = 0,232 s.
- Çatıdan yatay bir halatla çekilip bırakılan çerçevenin çatı ötelemesi ölçülmüştür. Başlangıç tepe genliği u₀ = 2,40 mm; altı çevrim sonra u₆ = 1,08 mm.

**İstenen**

a) Logaritmik azalım ve sönüm oranı.
b) Sönüm katsayısı c.
c) Genliğin yarıya inmesi için gereken çevrim sayısı ve süre.
d) İlk çevrimde en büyük sönüm kuvvetinin yay kuvvetine oranı.
e) On çevrim sonraki genlik ve her çevrimde kaybedilen enerji oranı.

**Çözüm**

a) Altı çevrimlik azalımdan:
δ = (1/6)·ln(u₀/u₆) = (1/6)·ln(2,40/1,08) = (1/6) × 0,7985 = 0,1331
Sönüm oranı:
ξ = δ/√(4π² + δ²) = 0,1331/√(39,478 + 0,0177) = 0,1331/6,285 = 0,0212
Yani ξ = %2,1. Küçük sönümde ξ ≈ δ/(2π) = 0,1331/6,283 = 0,0212 sonucu da aynıdır.

b) Kritik sönüm katsayısı:
c_cr = 2·m·ω = 2 × 61,16 × 27,06 = 3.310 kN·s/m
Sönüm katsayısı:
c = ξ·c_cr = 0,0212 × 3.310 = 70,1 kN·s/m

c) Genlik yarıya inerse ln 2 = n·δ:
n = 0,6931/0,1331 = 5,2 çevrim
Süre: 5,2 × 0,232 = 1,21 s.

d) İlk çevrimde en büyük hız yaklaşık ω·u₀ kadardır:
v = 27,06 × 0,0024 = 0,0650 m/s
Hıza bağlı sönüm kuvveti:
c·v = 70,1 × 0,0650 = 4,55 kN
En büyük yay kuvveti:
k·u₀ = 44.800 × 0,0024 = 107,5 kN
Oran: 4,55/107,5 = 0,042

e) Bir çevrimde genlik e^(−δ) = e^(−0,1331) = 0,875 katına iner. On çevrim sonra:
u₁₀ = 2,40 × 0,875¹⁰ = 2,40 × 0,264 = 0,63 mm
Enerji genliğin karesiyle orantılıdır; bir çevrimde kalan enerji oranı 0,875² = 0,766, yani kayıp %23,4'tür.

**Yorum.** Oranın 2·ξ = 0,042 çıkması tesadüf değildir: c·ω·u / (k·u) = c·ω/k = 2·ξ. Yani sönüm kuvveti, yay kuvvetinin yalnızca yüzde dördü kadardır ve her çevrimde genliği yüzde 12,5 kadar azaltır (e^(−0,1331) = 0,875). Ölçülen %2,1 tasarımda kullanılan %5'ten küçüktür; deneyde çatlak ve dolgu duvar yoktur, sönümün bu iki kaynağı eksiktir. Gerçek bir binada, özellikle büyük genliklerde, sönüm oranı bundan büyük olur. Her çevrimde enerjinin yaklaşık dörtte birinin ısıya dönüşmesi, ξ küçük görünse de titreşimin birkaç çevrimde belirgin biçimde sönmesinin nedenidir: altı çevrimde genlik yarıdan aza, on çevrimde, yani bırakıldıktan yaklaşık 2,3 saniye sonra, dörtte birine iner.

## Problem 3: Harmonik zorlamada büyütme

**Verilenler**

- Aynı çerçeve: k = 44.800 kN/m, m = 61,16 kN·s²/m, doğal frekans f = 4,31 Hz, ξ = 0,0212 (Problem 2).
- Çatıdaki bir makinenin, devirden bağımsız olarak F₀ = 12 kN genlikli yatay bir kuvvet uyguladığı kabul edilir (dengesiz kütleli bir makinede kuvvet genliği devrin karesiyle artar; bu örnekte bu etki ihmal edilmiştir).
- Makine devri üç durumda: (a) 240 d/dk, (b) 180 d/dk, (c) 360 d/dk.

**İstenen**

a) Her devirde dinamik büyütme katsayısı ve en büyük kararlı hâl ötelemesi.
b) Rezonans devri ve rezonanstaki ötelemesi.
c) ξ = 0,05 olsaydı 240 d/dk'daki ötelemesi.
d) 240 d/dk'da kuvvet dengesinin kontrolü.
e) Büyütmenin 2'yi aşmayacağı devir aralığı.

**Çözüm**

Statik öteleme (kuvvetin yavaşça uygulanması hâli):
u_st = F₀/k = 12/44.800 = 0,268 mm

a) 240 d/dk = 4,0 Hz. Frekans oranı β = 4,0/4,307 = 0,929:
1 − β² = 0,1377 ; 2·ξ·β = 2 × 0,0212 × 0,929 = 0,0394
D = 1/√(0,1377² + 0,0394²) = 1/√(0,01896 + 0,00155) = 1/0,1432 = 6,98
u = D·u_st = 6,98 × 0,268 = 1,87 mm

180 d/dk = 3,0 Hz. β = 0,696: 1 − β² = 0,515 ; 2·ξ·β = 0,0295
D = 1/√(0,2652 + 0,00087) = 1/0,5160 = 1,94 ; u = 1,94 × 0,268 = 0,52 mm

360 d/dk = 6,0 Hz. β = 1,393: 1 − β² = −0,940 ; 2·ξ·β = 0,0591
D = 1/√(0,8836 + 0,0035) = 1/0,9419 = 1,06 ; u = 1,06 × 0,268 = 0,28 mm

b) Rezonans β = 1 olduğunda, yani f = 4,31 Hz = 258 d/dk'dır:
D = 1/(2·ξ) = 1/0,0424 = 23,6 ; u = 23,6 × 0,268 = 6,32 mm

c) ξ = 0,05, β = 0,929:
2·ξ·β = 0,0929 ; D = 1/√(0,01894 + 0,00863) = 1/0,1660 = 6,02
u = 6,02 × 0,268 = 1,61 mm

d) 240 d/dk'da u = 1,87 mm ve ω_f = 2π × 4,0 = 25,13 rad/s. Yay kuvveti:
k·u = 44.800 × 0,00187 = 83,8 kN
Kat kütlesinin ivme genliği ω_f²·u = 631,7 × 0,00187 = 1,18 m/s²; atalet kuvveti:
m·a = 61,16 × 1,18 = 72,3 kN
Hız genliği ω_f·u = 25,13 × 0,00187 = 0,0470 m/s; sönüm kuvveti:
c·v = 70,1 × 0,0470 = 3,3 kN
Yay ve atalet kuvvetleri zıt fazdadır; farkları 83,8 − 72,3 = 11,5 kN, sönüm kuvveti buna diktir. Bileşke √(11,5² + 3,3²) = 12,0 kN, yani uygulanan F₀ = 12 kN'a eşittir. Denge sağlanmıştır.

e) Sönüm terimi küçük olduğundan D ≤ 2 koşulu, yaklaşık olarak |1 − β²| ≥ 0,5 demektir.
Alttan: β² ≤ 0,5, yani β ≤ 0,707 ; f ≤ 0,707 × 4,307 = 3,05 Hz = 183 d/dk.
Üstten: β² ≥ 1,5, yani β ≥ 1,225 ; f ≥ 1,225 × 4,307 = 5,28 Hz = 317 d/dk.

**Yorum.** 240 d/dk'daki makine rezonansa %7 yakındır ve çerçeve, 12 kN'luk kuvveti kolonlarda yaklaşık yedi katı büyüklükte bir yay kuvvetine çevirir. Devri 180'e indirmek büyütmeyi 7'den 2'ye düşürür, 360'a çıkarmak ise neredeyse ortadan kaldırır (D = 1,06); bu sonuç, kuvvetin devirden bağımsız kabul edilmesine bağlıdır. Rezonansa girilirse ötelemenin 6,3 mm'ye ulaşması beklenir. Sönümün etkisi rezonansa yakınlıkla artar: ξ = %2,1'den %5'e çıkınca 240 d/dk'da ötelemenin yalnızca %14, rezonansta ise D = 23,6'dan 10'a, yani %58 azaldığını görürüz. Kuvvet dengesi, 12 kN'luk bir uyarımın kolonlarda 80 kN'a yakın bir yay kuvvetine yol açabildiğini, bu kuvvetin ise büyük ölçüde atalet kuvvetiyle dengelendiğini gösterir. Makine 183 d/dk'nın altında ya da 317 d/dk'nın üstünde çalışırsa büyütme 2'yi aşmaz; aradaki bantta ise ya devir değiştirilir ya da çerçeveye rijitlik eklenerek doğal frekans bandın dışına taşınır. Makine seçiminde çalışma devrinin taşıyıcı sistemin doğal frekansıyla karşılaştırılması bu yüzden bir tasarım kontrolüdür.

## Hesapta dikkat edilecek noktalar

Bu tür hesaplarda hatalar çoğunlukla birimlerden gelir. Ağırlık ile kütle karıştırılmamalıdır: kN cinsinden ağırlık g'ye bölünerek kN·s²/m cinsinden kütleye çevrilir. ω = √(k/m) ifadesine ağırlık girerse periyot yaklaşık üç kat (√9,81) büyük çıkar. Açısal frekans ω (rad/s) ile frekans f (Hz) arasında 2π çarpanı vardır; periyot ise frekansın tersidir. Ötelemeyi milimetre olarak ölçüp rijitlikle çarparken metreye çevirmeyi unutmak, kuvveti bin kat yanlış verir. Sönüm oranı yüzde ya da ondalık yazılabilir (%2,1 = 0,021); formüllere ondalık değer girer. Son olarak, Problem 1(c) dışında kolonlar çatlamamış kesit olarak alınmıştır. Gerçek bir binada çatlak rijitliği ve dolgu duvarlar sonuçları belirgin biçimde kaydırır; buradaki sayılar yöntemi göstermek içindir.
