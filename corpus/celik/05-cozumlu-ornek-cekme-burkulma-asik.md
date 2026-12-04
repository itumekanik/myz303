---
dal: celik
tur: cozumlu-ornek
baslik: Çözümlü örnekler: net kesit, burkulma yükü ve aşık sehimi
dil: tr
---

# Çözümlü örnekler: net kesit, burkulma yükü ve aşık sehimi

Aşağıdaki üç problemde dayanımlar malzeme katsayılarına bölünerek hesaplanır: kesitte akma için γM0 = 1,00, burkulma için γM1 = 1,00, net kesitte kopma için γM2 = 1,25. Yük katsayıları sabit yük için 1,35, kar için 1,50'dir. Kullandığınız yönetmelikte katsayılar farklı olabilir; yöntem aynı kalır. Çelik her yerde S235'tir: fy = 235 MPa, fu = 360 MPa, E = 210.000 MPa.

## Problem 1: Delikli bir çekme çubuğunun dayanımı

**Verilenler.** Çubuk 140 mm × 10 mm kesitli düz levhadır. Uçta iki adet M20 bulonla bağlanıyor; delik çapı d0 = 22 mm. Bu problemde yalnızca levha denetleniyor; bulonların kesme ve ezilme kontrolü ayrıca yapılır. Önce iki delik kuvvete dik tek bir kesitte yan yana. Tasarım çekme kuvveti NEd = 230 kN.

**İstenen.** (a) Çubuğun çekme dayanımı ve kontrol. (b) Delikler şaşırtmalı dizilirse, kuvvet doğrultusundaki aralık s = 40 mm ve kuvvete dik aralık p = 50 mm olmak üzere, yeni dayanım. (c) Tasarım kuvveti 300 kN olsaydı, kalınlık 10 mm ve delikler yan yana kalmak üzere, gereken en küçük levha genişliği.

**Çözüm.** Brüt kesit alanı Ag = 140 × 10 = 1400 mm². Brüt kesitte akma dayanımı:

Npl,Rd = Ag · fy / γM0 = 1400 × 235 / 1,00 = 329.000 N = 329,0 kN.

Delikler aynı kesitte olduğundan net kesit alanı:

An = (140 − 2 × 22) × 10 = 960 mm².

Net kesitte kopma dayanımı, kopmanın uyarı vermemesi nedeniyle 0,9 katsayısıyla azaltılır:

Nu,Rd = 0,9 · An · fu / γM2 = 0,9 × 960 × 360 / 1,25 = 248.832 N = 248,8 kN.

Çubuğun çekme dayanımı iki değerin küçüğüdür: min(329,0; 248,8) = 248,8 kN. Kontrol: 230 / 248,8 = 0,92 ≤ 1, çubuk yeterlidir.

(b) Delikler şaşırtmalı olunca kopma hattı iki delikten zikzak geçebilir. Bu hattın net genişliği:

b − 2·d0 + s² / (4p) = 140 − 44 + 40² / (4 × 50) = 96 + 8 = 104 mm.

Tek delikten geçen düz hattın genişliği 140 − 22 = 118 mm'dir. Küçük olan zikzak hattır; An = 104 × 10 = 1040 mm². Yeni kopma dayanımı:

Nu,Rd = 0,9 × 1040 × 360 / 1,25 = 269.568 N = 269,6 kN.

(c) 140 mm'lik levha, 300 kN için yetmez. Kopma dayanımının 300 kN'a ulaşması için gereken net alan An ≥ NEd · γM2 / (0,9 · fu) = 300.000 × 1,25 / (0,9 × 360) = 1157 mm²'dir. İki delik yan yana kaldığından (b − 44) × 10 ≥ 1157 mm² ve b ≥ 159,7 mm bulunur; 160 mm'lik levha seçilir. Kontrol: An = (160 − 44) × 10 = 1160 mm², Nu,Rd = 0,9 × 1160 × 360 / 1,25 = 300,7 kN ≥ 300 kN. Brüt kesitte akma dayanımı 160 × 10 × 235 = 376 kN'dur ve kopma dayanımının üstünde kalır.

**Yorum.** Delikli çubukta dayanımı brüt kesit değil net kesit belirliyor: 248,8 kN, brüt kesitin akma dayanımının yüzde 76'sı kadar. Delikleri şaşırtmak net genişliği 96 mm'den 104 mm'ye çıkardı ve dayanımı yaklaşık yüzde 8 artırdı. Çubuk bu durumda akmadan önce kopma sınırına geliyor: net kesit dayanımı aşılırsa çubuk, yük 329 kN'un altında olsa bile, akmadan haber vermeden kopar. (c)'deki 300 kN'u iki M20 bulon taşıyamaz; 10 mm'lik levhada ezilme sınırı bile 2 × 144 = 288 kN'dur, bulon sayısı artırılmalıdır.

## Problem 2: Basınç çubuğunda burkulma yükü

**Verilenler.** HEA 200 profilden bir kolon, S235, boyu L = 4,50 m. İki ucu mafsallı; kuvvetli eksen (y–y) çevresindeki burkulma için Lk,y = 4,50 m. Kolonun orta noktasından geçen bir duvar kuşağı, zayıf eksen (z–z) çevresindeki burkulmaya karşı kolonu yanal olarak tutuyor: Lk,z = 2,25 m. Profil değerleri tablodan: A = 53,8 cm² = 5380 mm², Iy = 3692 cm⁴, Iz = 1336 cm⁴, iy = 8,28 cm, iz = 4,98 cm. Burkulma eğrisi y–y için b (α = 0,34), z–z için c (α = 0,49) alınmıştır.

**İstenen.** (a) Euler burkulma yükleri. (b) Tasarım basınç dayanımı. (c) Duvar kuşağı olmasaydı dayanım. (d) Kolona 800 kN'luk bir tasarım basınç kuvveti gelecekse HEA 160'ın yeterliliği.

**Çözüm.** Euler burkulma yükleri Ncr = π² · E · I / Lk²:

Ncr,y = 9,8696 × 210.000 × 3692 × 10⁴ / 4500² = 3,779 × 10⁶ N = 3779 kN.
Ncr,z = 9,8696 × 210.000 × 1336 × 10⁴ / 2250² = 5,470 × 10⁶ N = 5470 kN.

Akma yükü Npl = A · fy = 5380 × 235 = 1.264.300 N = 1264,3 kN.

Narinlikler λ = Lk / i: λy = 4500 / 82,8 = 54,35; λz = 2250 / 49,8 = 45,18. S235 için λ1 = π · √(E/fy) = 93,9. Göreli narinlikler:

λ̄y = 54,35 / 93,9 = 0,579; λ̄z = 45,18 / 93,9 = 0,481.

Azaltma katsayısı için önce Φ = 0,5 · [1 + α · (λ̄ − 0,2) + λ̄²] hesaplanır, sonra χ = 1 / (Φ + √(Φ² − λ̄²)) bulunur:

y–y: Φ = 0,5 × [1 + 0,34 × 0,379 + 0,335] = 0,732; χy = 1 / (0,732 + √(0,732² − 0,579²)) = 1 / (0,732 + 0,448) = 0,848.
z–z: Φ = 0,5 × [1 + 0,49 × 0,281 + 0,232] = 0,685; χz = 1 / (0,685 + √(0,685² − 0,481²)) = 1 / (0,685 + 0,487) = 0,853.

Tasarım basınç dayanımı Nb,Rd = χ · A · fy / γM1:

Nb,Rd,y = 0,848 × 1264,3 = 1072 kN. Nb,Rd,z = 0,853 × 1264,3 = 1079 kN.

Küçük olan değer kolonun dayanımıdır: 1072 kN, kuvvetli eksen çevresinde burkulma belirleyicidir.

(c) Duvar kuşağı yoksa zayıf eksenin burkulma boyu 4,50 m olur. Ncr,z = 1367 kN; λz = 4500 / 49,8 = 90,36; λ̄z = 0,962. Φ = 0,5 × [1 + 0,49 × 0,762 + 0,926] = 1,150; χz = 1 / (1,150 + √(1,150² − 0,962²)) = 1 / (1,150 + 0,630) = 0,562. Dayanım 0,562 × 1264,3 = 711 kN.

(d) HEA 160 için A = 38,8 cm² = 3880 mm², iy = 6,57 cm, iz = 3,98 cm; boylar ve eğriler aynıdır. λy = 4500 / 65,7 = 68,5; λ̄y = 0,729; Φ = 0,5 × [1 + 0,34 × 0,529 + 0,532] = 0,856; χy = 1 / (0,856 + 0,448) = 0,767. λz = 2250 / 39,8 = 56,5; λ̄z = 0,602; Φ = 0,5 × [1 + 0,49 × 0,402 + 0,362] = 0,780; χz = 1 / (0,780 + 0,496) = 0,784. Akma yükü Npl = 3880 × 235 = 911,8 kN. Nb,Rd,y = 0,767 × 911,8 = 699 kN, Nb,Rd,z = 0,784 × 911,8 = 715 kN; küçüğü 699 kN'dur. 699 kN < 800 kN olduğundan HEA 160 yetmez. HEA 200'ün 1072 kN'luk dayanımı yeterlidir; oran 800 / 1072 = 0,75.

**Yorum.** Kuşak, kolonun taşıma gücünü 711 kN'dan 1072 kN'a, yani yaklaşık yüzde 51 artırdı. Dayanım yine de akma yükünün yüzde 85'inde kaldı (χ = 0,848), oysa Euler yükü akma yükünün üç katına yakındır. Göreli narinlik 0,58 olduğundan kolon, akma ile Euler arasındaki geçiş bölgesinin başındadır; kusurlar dayanımı bu bölgede de akma yükünün altına çeker ve etki göreli narinlik 1'e yaklaştıkça büyür. Kuşakla zayıf eksenin narinliği, kuvvetli eksenin narinliğinin altına indiği için iki eksen birbirine yaklaştı ve kolonun kuvvetli ekseni belirleyici oldu.

## Problem 3: Çatı aşığının eğilmesi ve sehimi

**Verilenler.** Basit mesnetli bir çatı aşığı, açıklık L = 6,00 m, aşık aralığı a = 2,20 m. Aşığın üst başlığı sandviç panel kaplamayla tutulmuş; yanal burulmalı burkulma ve zayıf eksen eğilmesi bu örnekte denetlenmiyor. Çatı eğimi küçük, yükler yatay izdüşüm üzerinde düşey kabul ediliyor. Kaplama ağırlığı 0,20 kN/m², kar yükü 0,75 kN/m². Sehim sınırı L/200 = 30 mm. Önce IPE 140 deneniyor: Iy = 541 cm⁴, Wpl,y = 88,3 cm³, 12,9 kg/m. Kesit birinci sınıf alınmıştır.

**İstenen.** Eğilme ve sehim kontrolleri; yetmiyorsa uygun bir sonraki profil.

**Çözüm.** Aşığın öz ağırlığı 12,9 × 9,81 / 1000 = 0,127 kN/m'dir. Aşığa gelen çizgisel yükler:

gk = 0,20 × 2,20 + 0,127 = 0,567 kN/m (sabit).
qk = 0,75 × 2,20 = 1,650 kN/m (kar).
Tasarım yükü qd = 1,35 × 0,567 + 1,50 × 1,650 = 0,765 + 2,475 = 3,240 kN/m.

Eğilme momenti MEd = qd · L² / 8 = 3,240 × 6² / 8 = 14,58 kN·m. Eğilme dayanımı:

Mc,Rd = Wpl · fy / γM0 = 88,3 × 10³ × 235 / 10⁶ = 20,75 kN·m.

Oran 14,58 / 20,75 = 0,70, eğilme yeterli. Kesme kuvveti VEd = 3,240 × 6 / 2 = 9,72 kN, gövdenin kesme dayanımının çok altındadır.

Sehim, yük katsayısız hesaplanır: qser = 0,567 + 1,650 = 2,217 kN/m = 2,217 N/mm.

δ = 5 · qser · L⁴ / (384 · E · I) = 5 × 2,217 × 6000⁴ / (384 × 210.000 × 541 × 10⁴) = 32,9 mm.

Sınır 30 mm olduğundan 32,9 mm yetmez; aşık L/182'lik bir sehim yapıyor.

IPE 160 deneniyor: Iy = 869 cm⁴, Wpl,y = 124 cm³, 15,8 kg/m. Öz ağırlık 0,155 kN/m; gk = 0,440 + 0,155 = 0,595 kN/m; qd = 1,35 × 0,595 + 2,475 = 3,278 kN/m. MEd = 3,278 × 36 / 8 = 14,75 kN·m; Mc,Rd = 124 × 10³ × 235 / 10⁶ = 29,14 kN·m; oran 0,51. Servis yükü 0,595 + 1,650 = 2,245 kN/m; sehim:

δ = 5 × 2,245 × 6000⁴ / (384 × 210.000 × 869 × 10⁴) = 20,8 mm ≤ 30 mm. Aşık L/289'luk bir sehim yapıyor, yeterli. Sabit yükün tek başına yaptığı sehim 5 × 0,595 × 6000⁴ / (384 × 210.000 × 869 × 10⁴) = 5,5 mm'dir; bu kadar küçük bir değer için aşıkta kamber çoğunlukla gerekmez.

**Yorum.** IPE 140, eğilmede yüzde 70 kullanılıyor ama sehimde sınırı yüzde 10 aşıyor. Kirişlerde sehim çoğu zaman momentten önce belirleyici olur; burada da aşığın kesitini sehim belirledi. Aşığı S355 çeliğinden yapmak burada işe yaramazdı: moment dayanımı 31,3 kN·m'ye çıkardı, ama E aynı kaldığı için sehim 32,9 mm olarak kalırdı. Sehimi düşüren şey atalet momentini artırmaktır: IPE 160'ın Iy değeri, IPE 140'ınkinden yaklaşık yüzde 61 büyüktür; sehim de buna bağlı olarak 1,6'ya bölünür ve 32,9 mm'den 20,8 mm'ye iner.
