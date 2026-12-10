---
dal: su-kaynaklari
tur: cozumlu-ornek
baslik: Çözümlü örnekler – havza yağışı, rasyonel yöntem ve birim hidrograf
dil: tr
---

# Çözümlü örnekler: havza yağışı, rasyonel yöntem ve birim hidrograf

## Problem 1: Thiessen yöntemiyle havza ortalama yağışı

### Verilenler

Alanı 126 km² olan bir havzada dört yağış istasyonu bulunuyor. Thiessen çokgenlerinin havza içinde kalan alanları: A istasyonu 38,5 km², B istasyonu 27,3 km², C istasyonu 41,2 km², D istasyonu 19,0 km² (toplam 126,0 km²). Bir sağanağın günlük yağışları A'da 48,0 mm, B'de 62,5 mm, D'de 71,0 mm ölçüldü. C istasyonunun yağış ölçeri o gün arızalıydı. Yıllık ortalama yağışlar: A için 650 mm, B için 820 mm, C için 780 mm, D için 900 mm.

### İstenen

C istasyonunun eksik değerinin tahmini ve havzanın Thiessen yöntemiyle ortalama yağışı. Sonuç aritmetik ortalamayla karşılaştırılacak.

### Çözüm

İstasyonların yıllık ortalamaları birbirinden belirgin biçimde ayrıldığı için eksik değeri normal oran yöntemiyle buluruz:

P_C = (1/3)·[(N_C/N_A)·P_A + (N_C/N_B)·P_B + (N_C/N_D)·P_D]

Üç oran: N_C/N_A = 780/650 = 1,200; N_C/N_B = 780/820 = 0,951; N_C/N_D = 780/900 = 0,867. Bunlarla komşuların değerleri ölçeklenir: 1,200 × 48,0 = 57,6 mm; 0,951 × 62,5 = 59,5 mm; 0,867 × 71,0 = 61,5 mm. Ortalama (57,6 + 59,5 + 61,5)/3 = 59,5 mm. C için eksik değeri 59,5 mm alıyoruz.

Thiessen yönteminde her istasyonun yağışı, çokgeninin alanıyla çarpılır:

A: 38,5 × 48,0 = 1.848,0 km²·mm
B: 27,3 × 62,5 = 1.706,3 km²·mm
C: 41,2 × 59,5 = 2.451,4 km²·mm
D: 19,0 × 71,0 = 1.349,0 km²·mm

Toplam 7.354,7 km²·mm eder. Toplam alana (126,0 km²) bölünürse havza ortalama yağışı 7.354,7/126,0 = 58,4 mm bulunur. Aynı sonuç ağırlıklarla da çıkar: alan oranları A için 0,306, B için 0,217, C için 0,327, D için 0,151 olur ve ağırlıklı toplam yine 58,4 mm eder.

Aritmetik ortalama (48,0 + 62,5 + 59,5 + 71,0)/4 = 241,0/4 = 60,25 mm'dir. Fark 60,25 − 58,4 ≈ 1,9 mm, yani yaklaşık yüzde 3'tür. Havzaya düşen su hacmi Thiessen ile 0,0584 m × 126.000.000 m² ≈ 7,35 hm³, aritmetik ortalamayla 7,59 hm³ olur; fark 0,24 hm³'tür.

### Yorum

Alanların toplamının 126,0 km² etmesi, çokgenlerin havzayı eksiksiz ve çakışmasız kapladığının ilk kontrolüdür. Eksik kaydı sıfır saymak yaygın bir hatadır: C için 0 alınırsa havza ortalaması (1.848,0 + 1.706,3 + 0 + 1.349,0)/126,0 = 38,9 mm'ye düşer, doğru değerden yaklaşık yüzde 33 eksik kalır.

Aritmetik ortalama yağışı fazla verdi. Sebebi, en çok yağış alan D istasyonunun havzanın yalnızca yedide birini temsil etmesine rağmen ortalamada dörtte bir ağırlık taşıması, en az yağış alan A'nın ise payından az ağırlık almasıdır. İstasyonlar havzaya eşit dağılmadığında alan ağırlığı gerekir.

## Problem 2: Rasyonel yöntemle tepe debisi

### Verilenler

Bir derenin 3,6 km²'lik havzasında arazi kullanımı ve seçilen akış katsayıları şöyle: orman 1,40 km² (C = 0,20), tarım 1,60 km² (C = 0,35), yerleşim 0,45 km² (C = 0,50), çıplak kayalık yamaç 0,15 km² (C = 0,70). Ana su yolunun uzunluğu 3.900 m; yamaç ve dere boyunca ortalama akış hızı 1,3 m/s alınacak. Havzanın yakınındaki istasyonun ŞST eğrisinden, toplanma süresine karşılık gelen yağış şiddeti 25 yıl tekerrürlü olay için 58 mm/sa, 100 yıl tekerrürlü olay için 71 mm/sa okunmuştur.

### İstenen

Bileşik akış katsayısı, toplanma süresi, 25 yıl ve 100 yıl tekerrürlü tepe debileri.

### Çözüm

Bileşik C, alan ağırlıklı ortalamadır. Parçaların alan × katsayı çarpımları: 1,40 × 0,20 = 0,280; 1,60 × 0,35 = 0,560; 0,45 × 0,50 = 0,225; 0,15 × 0,70 = 0,105. Toplamları 1,170'tir. Bileşik katsayı C = 1,170/3,60 = 0,325 olur. Katsayı, yağışın akışa geçen payını temsil eder; ormanlı alan değeri aşağı çeker, çıplak yamaç ve yerleşim yukarı iter.

Toplanma süresi: t_c = L/V = 3.900/1,3 = 3.000 s = 50 dakika. Şiddet değerleri bu süreye göre okunduğu için doğrudan kullanılabilir.

Rasyonel yöntem Q = C·i·A/3,6 ile, 25 yıl için Q₂₅ = 0,325 × 58 × 3,6/3,6 = 18,85 m³/s ≈ 18,9 m³/s; 100 yıl için Q₁₀₀ = 0,325 × 71 × 3,6/3,6 = 23,08 m³/s ≈ 23,1 m³/s. Alanın değeri 3,6 olduğu için birim dönüşümüyle sadeleşir; bu bir rastlantıdır.

Havzada tarım alanının 0,45 km²'si yerleşime dönüşürse tarım 1,15 km², yerleşim 0,90 km² olur. Alan × katsayı toplamı 0,280 + 0,4025 + 0,450 + 0,105 = 1,2375, yeni C = 1,2375/3,60 = 0,344 çıkar. Aynı şiddetle Q₂₅ = 0,344 × 58 = 19,9 m³/s'dir; artış yaklaşık yüzde 6'dır.

### Yorum

Tekerrür süresi dört kat arttığı hâlde (25'ten 100 yıla) debi yalnızca yüzde 22 yükseldi; şiddetin tekerrürle yavaş artması bunun nedenidir. Arazi kullanımındaki değişimin etkisi küçük göründü, çünkü yalnızca C'yi değiştirdik. Gerçekte yerleşim suyu çıkışa daha hızlı ulaştıracağı için toplanma süresi kısalır, yüksek şiddet kullanılır; artış bu kadar küçük kalmaz.

İki yaygın hata da hesabın duyarlılığını gösterir. Bileşik katsayı yerine dört katsayının aritmetik ortalaması (0,4375) alınsaydı Q₂₅ = 0,4375 × 58 = 25,4 m³/s çıkardı; doğru değerden yaklaşık yüzde 35 fazla. Alan ağırlığı burada belirleyicidir, çünkü katsayısı yüksek olan yerleşim ve kayalık alanlar havzanın yalnızca altıda birini kaplar. Hız 1,3 m/s yerine 1,0 m/s alınsaydı toplanma süresi 3.900/1,0 = 3.900 s = 65 dakikaya çıkardı; ŞST eğrisi bu süre için daha düşük bir şiddet verir (örneğin 25 yıl için 49 mm/sa varsayılırsa Q₂₅ = 0,325 × 49 = 15,9 m³/s). Hızın yüzde 23'lük bir değişimi, debiyi yüzde 15'ten fazla değiştirebilir.

## Problem 3: Birim hidrografla taşkın hidrografı

### Verilenler

Alanı 54 km² olan bir havzanın 1 saatlik birim hidrografı verilmiş. Ordinatlar (m³/s/cm), t = 0, 1, 2, ... 9 saat için: 0; 12; 40; 36; 28; 18; 10; 4; 2; 0. Havzaya art arda dört saatte 8, 22, 31 ve 14 mm yağış düşmüştür. Sızma kayıpları için sabit φ indeksi 10 mm/sa alınacak; taban akışı 3 m³/s sabit kabul edilecek.

### İstenen

Etkili yağış, taşkın hidrografı, tepe debisi ve hacim kontrolü.

### Çözüm

Önce birim hidrografı denetleriz. Ordinatların toplamı 150 m³/s/cm'dir; birim süre 3.600 s olduğundan hacim 150 × 3.600 = 540.000 m³ eder. Bu, 1 cm × 54 km² = 0,01 × 54.000.000 = 540.000 m³ ile aynıdır. Birim hidrograf tutarlı.

Etkili yağış: her saatin yağışından φ = 10 mm çıkarılır, negatif sonuç sıfır alınır. Birinci saat 8 − 10 < 0 olduğundan 0; ikinci saat 22 − 10 = 12 mm; üçüncü 31 − 10 = 21 mm; dördüncü 14 − 10 = 4 mm. Etkili yağış toplamı 37 mm = 3,7 cm; toplam yağış 75 mm olduğundan kayıp 38 mm'dir. Saatlik etkili yağışlar cm cinsinden: 0; 1,2; 2,1; 0,4.

Doğrudan akış, her saatlik yağışın birim hidrograf ordinatlarıyla çarpılıp bir saat kaydırılarak toplanmasıyla bulunur. Birinci saat sıfır olduğu için üç terim kalır:

Q_d(t) = 1,2·U(t−1) + 2,1·U(t−2) + 0,4·U(t−3)

t = 2 sa: 1,2 × 12 = 14,4 m³/s
t = 3 sa: 1,2 × 40 + 2,1 × 12 = 48,0 + 25,2 = 73,2 m³/s
t = 4 sa: 1,2 × 36 + 2,1 × 40 + 0,4 × 12 = 43,2 + 84,0 + 4,8 = 132,0 m³/s
t = 5 sa: 1,2 × 28 + 2,1 × 36 + 0,4 × 40 = 33,6 + 75,6 + 16,0 = 125,2 m³/s
t = 6 sa: 1,2 × 18 + 2,1 × 28 + 0,4 × 36 = 21,6 + 58,8 + 14,4 = 94,8 m³/s
t = 7 sa: 1,2 × 10 + 2,1 × 18 + 0,4 × 28 = 12,0 + 37,8 + 11,2 = 61,0 m³/s
t = 8 sa: 1,2 × 4 + 2,1 × 10 + 0,4 × 18 = 4,8 + 21,0 + 7,2 = 33,0 m³/s
t = 9 sa: 1,2 × 2 + 2,1 × 4 + 0,4 × 10 = 2,4 + 8,4 + 4,0 = 14,8 m³/s
t = 10 sa: 2,1 × 2 + 0,4 × 4 = 4,2 + 1,6 = 5,8 m³/s
t = 11 sa: 0,4 × 2 = 0,8 m³/s
t = 12 sa: 0

t = 0 ve 1 saatte doğrudan akış yoktur. Taban akışı olan 3 m³/s her ordinata eklenince taşkın hidrografı: t = 2 sa 17,4; 3 sa 76,2; 4 sa 135,0; 5 sa 128,2; 6 sa 97,8; 7 sa 64,0; 8 sa 36,0; 9 sa 17,8; 10 sa 8,8; 11 sa 3,8; 12 sa 3,0 m³/s olur. Tepe debisi 4. saatte 135,0 m³/s'dir.

Hacim kontrolü: doğrudan akış ordinatlarının toplamı 14,4 + 73,2 + 132,0 + 125,2 + 94,8 + 61,0 + 33,0 + 14,8 + 5,8 + 0,8 = 555,0 m³/s'dir. Saatlik adımla çarpılınca 555,0 × 3.600 = 1.998.000 m³ çıkar. Etkili yağıştan beklenen hacim 3,7 cm × 54 km² = 0,037 × 54.000.000 = 1.998.000 m³'tür. İki sonuç aynı; hesap tutarlı.

### Yorum

Tepe, en şiddetli saatin başladığı andan iki saat sonra, birim hidrografın kendi tepe zamanıyla uyumlu olarak ortaya çıktı. İlk saatteki 8 mm'lik yağış tamamen sızmaya gitti; toplam 75 mm'nin 38 mm'si kayıp oldu, yani yağışın yaklaşık yarısı akışa hiç dönüşmedi.

Hiyetografın şekli sonucu belirler. Aynı yağış, en şiddetli saat başa gelecek biçimde azalan sırayla düşseydi (31, 22, 14 ve 8 mm), etkili yağışlar 2,1; 1,2; 0,4 ve 0 cm olurdu; toplam yine 3,7 cm kalır, hacim değişmezdi. Ama en şiddetli saat ilk sırada geldiği için doğrudan akış Q_d(t) = 2,1·U(t) + 1,2·U(t−1) + 0,4·U(t−2) ile bulunur ve t = 3 sa için 2,1 × 36 + 1,2 × 40 + 0,4 × 12 = 75,6 + 48,0 + 4,8 = 128,4 m³/s eder. Taban akışıyla tepe 131,4 m³/s'dir ve bir saat önce, 3. saatte görülür: yağışın toplamı aynı, tepe yaklaşık yüzde 3 düşük, zamanı daha erken. Bu hesap, sızma kayıplarının sabit alındığı bir yaklaşıklıktır; φ indeksi gerçek sızmanın yağış boyunca azalmasını göstermez.

Üç problemde ortak olan şudur: her yöntem bir varsayım getirir ve sonucu o varsayım kadar güvenilirdir. Thiessen yöntemi her istasyonu kendi çokgeninin alanıyla temsil eder; rasyonel yöntem şiddetin toplanma süresine eşit süreli ve havzada düzgün olduğunu varsayar; birim hidrograf, etkili yağışla akış arasında doğrusal bir ilişki kabul eder. Hesabı yapan kişi, sonucun ardındaki bu üç cümleyi sayının yanına yazmalıdır.
