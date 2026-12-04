---
dal: ulastirma-trafik
tur: cozumlu-ornek
baslik: Çözümlü örnekler: Greenshields kapasitesi, Webster devre süresi, durma görüş mesafesi, çekim modeli
dil: tr
---

# Çözümlü örnekler: Greenshields kapasitesi, Webster devre süresi, durma görüş mesafesi, çekim modeli

## Problem 1: Greenshields modeliyle kapasite ve kuyruk dalgası

### Verilenler

Kesintisiz akımlı bir yolun tek şeridinde hız ile yoğunluk arasındaki ilişki Greenshields modeline uymaktadır. Serbest akım hızı v_f = 80 km/sa, sıkışma yoğunluğu k_j = 120 taşıt/km'dir. Şeridin ilerisinde bir kaza nedeniyle yol tamamen kapanmış, kuyruğun başındaki taşıtlar durmuştur. Kuyruğa yaklaşan akım serbest durumdadır.

### İstenen

(a) Şeridin kapasitesi, kapasitedeki yoğunluk ve hız. (b) Akımın 1.800 taşıt/sa olduğu yoğunluklar ve bu yoğunluklardaki hızlar. (c) Serbest durumdaki akım, (b)'de bulunan seyrek yoğunlukla geliyorsa kuyruğun sonunun hızı ve 10 dakika sonra kuyruğun uzunluğu.

### Çözüm

(a) Kapasite yoğunluğu k_c = k_j / 2 = 120 / 2 = 60 taşıt/km, hız v_c = v_f / 2 = 40 km/sa olur. Kapasite q_max = k_c · v_c = 60 · 40 = 2.400 taşıt/sa bulunur. Aynı değeri v_f · k_j / 4 = 80 · 120 / 4 = 2.400 formülü de verir.

(b) q = v_f · k · (1 − k/k_j) = 80·k − (2/3)·k² = 1.800 yazılır. Her iki taraf 3/2 ile çarpılırsa 120·k − k² = 2.700, yani k² − 120·k + 2.700 = 0 olur. Diskriminant 120² − 4 · 2.700 = 14.400 − 10.800 = 3.600'dür; kökler k = (120 ± 60) / 2 = 30 ve 90 taşıt/km'dir. Hızlar v = 80 · (1 − k/120) ile v(30) = 60 km/sa, v(90) = 20 km/sa bulunur. Kontrol: 30 · 60 = 1.800 ve 90 · 20 = 1.800; ikisi de verilen akımı sağlıyor.

(c) Gelen akımın durumu (q₁, k₁) = (1.800; 30), kuyruğun durumu (q₂, k₂) = (0; 120)'dir. Kuyruk sonunun hızı:

w = (q₂ − q₁) / (k₂ − k₁) = (0 − 1.800) / (120 − 30) = −1.800 / 90 = −20 km/sa

Eksi işaret, sınırın taşıtlara ters yönde, geriye ilerlediğini gösterir. 10 dakika 1/6 saattir; kuyruğun sonu 20 · (1/6) = 3,33 km geriye gelir. Bu uzunlukta yoğunluk 120 taşıt/km olduğundan kuyrukta 3,33 · 120 = 400 taşıt vardır. Korunum buna uyar: kaza yerinin 3,33 km gerisindeki kesitten 10 dakikada 1.800 / 6 = 300 taşıt geçmiştir; bu kesitle kaza yeri arasında başlangıçta 30 taşıt/km yoğunlukla 3,33 · 30 = 100 taşıt vardı; kuyruğa katılan taşıt 300 + 100 = 400'dür.

**Yorum.** Şeridin kapasitesi (2.400 taşıt/sa) gelen akımdan (1.800 taşıt/sa) büyük olduğu hâlde sıkışıklık kaçınılmaz oldu, çünkü darboğazdaki kapasite sıfıra düşmüştü. Kuyruğun sonu saatte 20 km hızla geri yürüdü; 10 dakikada 3,33 km, yani 400 taşıt kuyruğa katıldı. Greenshields modeli kapasitedeki hızı 40 km/sa verir; gerçek ölçümlerde bu hız genellikle daha yüksektir. Bu hesap yalnızca dalganın büyüklük mertebesini göstermek için kullanılır.

## Problem 2: Webster yöntemiyle üç fazlı kavşakta devre süresi

### Verilenler

Üç fazlı sinyalize bir kavşakta her fazın kritik şeridinin akımı sırasıyla saatte 504, 360 ve 252 taşıttır. Her kritik şeridin doygun akımı 1.800 taşıt/sa-yeşildir. Faz başına kayıp süre 4 sn'dir.

### İstenen

(a) Kritik akım oranlarının toplamı Y. (b) Webster formülüyle devre süresi. (c) Etkin yeşil süreler. (d) Her fazın doygunluk derecesi. (e) En kısa yeşili alan fazın taşıt başına düzgün varış gecikmesi. (f) Tüm akımlar yüzde 20 artarsa Webster devre süresi.

### Çözüm

(a) Akım oranları y = q / s: y₁ = 504 / 1.800 = 0,28; y₂ = 360 / 1.800 = 0,20; y₃ = 252 / 1.800 = 0,14. Toplam Y = 0,28 + 0,20 + 0,14 = 0,62.

(b) Toplam kayıp süre L = 3 · 4 = 12 sn. Webster formülü:

C_o = (1,5 · L + 5) / (1 − Y) = (1,5 · 12 + 5) / (1 − 0,62) = 23 / 0,38 = 60,5 sn

Devre 60 sn'ye yuvarlanır. Kontrol için, doygunluk derecesinin 1 olduğu en kısa devre L / (1 − Y) = 12 / 0,38 = 31,6 sn'dir; seçilen devre bunun belirgin biçimde üstündedir.

(c) Etkin yeşil toplamı C − L = 60 − 12 = 48 sn'dir. Fazlara akım oranlarıyla orantılı dağıtılır: g₁ = 48 · 0,28 / 0,62 = 21,7 sn; g₂ = 48 · 0,20 / 0,62 = 15,5 sn; g₃ = 48 · 0,14 / 0,62 = 10,8 sn. Saniyeye yuvarlanırsa 22, 15 ve 11 sn olur; toplam 48 sn'dir. Faz süreleri (etkin yeşil + kayıp süre) 26, 19 ve 15 sn eder ve 26 + 19 + 15 = 60 sn devreyi verir.

(d) Kapasiteler c = s · g / C: c₁ = 1.800 · 22 / 60 = 660; c₂ = 1.800 · 15 / 60 = 450; c₃ = 1.800 · 11 / 60 = 330 taşıt/sa. Doygunluk dereceleri x = q / c: x₁ = 504 / 660 = 0,764; x₂ = 360 / 450 = 0,800; x₃ = 252 / 330 = 0,764.

(e) Üçüncü fazda λ = g / C = 11 / 60 = 0,183 ve x = 0,764'tür; λ · x = 0,140, yani y₃'e eşittir. Düzgün varış gecikmesi:

d₁ = C · (1 − λ)² / (2 · (1 − λ·x)) = 60 · (0,817)² / (2 · 0,86) = 60 · 0,667 / 1,72 = 23,3 sn/taşıt

(f) Akımlar yüzde 20 artarsa y değerleri de 1,2 katına çıkar: Y = 0,62 · 1,2 = 0,744. Devre süresi C_o = 23 / (1 − 0,744) = 23 / 0,256 = 89,8 sn, yani yaklaşık 90 sn olur. Talep yüzde 20 büyüdüğünde devre yüzde 50 uzamıştır. Y = 1 koşulu 1 / 0,62 = 1,61 katında oluşur; yani talep yüzde 61 artarsa hiçbir devre süresi bu fazlandırmayla kavşağın talebini karşılayamaz. Uygulamada Webster devresi yaklaşık yüzde 30 artışta 120 sn'yi aşar; devre 120 sn ile sınırlansa bile kapasite yaklaşık yüzde 45 artışta tükenir, çünkü 120 sn'lik devrede Y en çok 1 − L / C = 1 − 12 / 120 = 0,90 olabilir.

**Yorum.** Yeşil süre akım oranlarına göre dağıtıldığı için üç fazın doygunluğu birbirine yakındır; hiçbir faz öbürlerinden belirgin biçimde sıkışık değildir. En yüklü faz en uzun yeşili, en az yüklü faz en kısa yeşili almıştır. 23 sn'lik gecikme yalnızca düzgün varış terimidir; rastgele gelişten doğan ek gecikme bunun üstüne biner. Talep artarsa Y büyür ve formüldeki payda küçüldüğü için devre hızla uzar; kayıp süre artarsa bu kez pay büyür.

## Problem 3: Durma görüş mesafesi ve yatay kurba yarıçapı

### Verilenler

Tasarım hızı 80 km/sa olan bir yolda sürücünün algılama ve tepki süresi 2,5 sn, lastik ile kaplama arasındaki frenleme sürtünme katsayısı f = 0,35, yer çekimi ivmesi g = 9,81 m/sn²'dir. Yatay kurbada dever e = 0,06 (yüzde 6) ve yan sürtünme katsayısı f_s = 0,12 alınacaktır.

### İstenen

(a) Düz yolda durma görüş mesafesi. (b) Yüzde 4 eğimle inen bir yolda durma görüş mesafesi. (c) Aynı hız için yatay kurbada en küçük yarıçap. (d) Dışbükey bir düşey kurbanın tepesinde sürücü yolu yalnızca 100 m ileriye görebiliyorsa, düz yolda izin verilebilecek en yüksek hız.

### Çözüm

(a) Hız v = 80 / 3,6 = 22,22 m/sn'dir. Tepki süresince alınan yol 22,22 · 2,5 = 55,6 m'dir. Frenleme mesafesi:

v² / (2 · g · f) = 493,8 / (2 · 9,81 · 0,35) = 493,8 / 6,867 = 71,9 m

Durma görüş mesafesi 55,6 + 71,9 = 127,5 m'dir.

(b) İniş yönünde boyuna eğim frenlemeye yardım etmez, taşıtı ileri iter; frenleme mesafesinin paydasında f yerine f − 0,04 = 0,31 yazılır: 493,8 / (2 · 9,81 · 0,31) = 493,8 / 6,082 = 81,2 m. Tepki mesafesi aynı kalır; durma görüş mesafesi 55,6 + 81,2 = 136,8 m olur. Yani eğim, mesafeyi yaklaşık 9 m uzatmıştır.

(c) Kurbada, küçük deverler için yatay denge e + f_s = v² / (g · R) ile yazılır. Buradan:

R = v² / (g · (e + f_s)) = 493,8 / (9,81 · 0,18) = 493,8 / 1,766 = 279,6 m

En küçük yarıçap yaklaşık 280 m'dir. Yarıçap bundan küçükse dever ve yan sürtünme 80 km/sa hızı tutmaya yetmez; sürücü hızını düşürmek zorunda kalır.

(d) Kurbanın tepesinde görüş 100 m ise tepki ve frenleme mesafelerinin toplamı bu değeri aşmamalıdır: 2,5 · v + v² / 6,867 = 100. Her iki taraf 6,867 ile çarpılıp düzenlenirse v² + 17,17 · v − 686,7 = 0 olur. Pozitif kök v = (−17,17 + √(17,17² + 4 · 686,7)) / 2 = (−17,17 + 55,15) / 2 = 19,0 m/sn'dir, yani 19,0 · 3,6 = 68,4 km/sa. Kontrol: 2,5 · 19,0 = 47,5 m; 19,0² / 6,867 = 52,6 m; toplam 100,1 m.

**Yorum.** Görüş mesafesi, hızın karesiyle orantılı olan frenleme payı yüzünden hızla büyür: hız yarıya inerse tepki mesafesi yarıya, frenleme mesafesi dörtte birine düşer. Bu yüzden düşey kurbada ya da kavşak yaklaşımında görüşün kısıtlı olduğu yerde güvenli hız, görüş mesafesinden geriye doğru hesaplanabilir: 100 m görüş, 80 km/sa için gereken 127,5 m'yi karşılamaz ve hızı yaklaşık 68 km/sa değerine çeker. İnişte aynı hız için daha uzun görüş gerekir; kurbada ise hızı görüşün yanında dever ile yan sürtünme de sınırlar.

## Problem 4: Çekim modeliyle yolculuk dağılımı

### Verilenler

Sabah zirvesinde konut ağırlıklı 1 numaralı bölgeden 1.000 işe gidiş yolculuğu çıkmaktadır. Hedef bölgeler 2, 3 ve 4'tür; çekim değerleri (iş yeri sayısıyla ölçülen) 600, 300 ve 900'dür. 1 numaralı bölgeden bu bölgelere seyahat süreleri 10, 20 ve 30 dakikadır. Direnç fonksiyonu F = 1 / t²'dir.

### İstenen

Yolculukların hedef bölgelere dağılımı. Sonra direnç fonksiyonunun üssü 1'e düşürülürse dağılımın nasıl değiştiği.

### Çözüm

Üretimle sınırlı çekim modelinde 1 bölgesinden j bölgesine yolculuk:

T_1j = P_1 · (A_j · F_1j) / Σ_k (A_k · F_1k)

F değerleri: F_12 = 1/10² = 0,0100; F_13 = 1/20² = 0,0025; F_14 = 1/30² = 0,001111. A · F çarpımları: 600 · 0,0100 = 6,00; 300 · 0,0025 = 0,75; 900 · 0,001111 = 1,00. Toplam 7,75'tir. Dağılım:

T_12 = 1.000 · 6,00 / 7,75 = 774,2
T_13 = 1.000 · 0,75 / 7,75 = 96,8
T_14 = 1.000 · 1,00 / 7,75 = 129,0

Yuvarlanmış değerler 774 + 97 + 129 = 1.000 eder; üretimin tamamı dağıtılmıştır. Üs 1 alınırsa F = 1/t olur: A · F = 600/10 = 60; 300/20 = 15; 900/30 = 30; toplam 105. Yolculuklar 571,4; 142,9 ve 285,7 olur, toplamları yine 1.000'dir. En uzak bölgenin payı yüzde 12,9'dan yüzde 28,6'ya çıkar.

**Yorum.** 4 numaralı bölge en çok iş yerini barındırır, ama 30 dakika uzaklıkta olduğu için yolculukların yalnızca yaklaşık sekizde birini çeker; 10 dakika uzaktaki 2 numaralı bölge ise dörtte üçünden fazlasını alır. Çekim modelinde seyahat süresi iş yeri sayısıyla yarışır ve üs, bu yarışta uzaklığın cezasını belirler. Üs, hane anketlerinden elde edilen yolculuk süresi dağılımına uydurularak bulunur; üs büyüdükçe yolculuklar yakın bölgelere yığılır. Bu hesap dört aşamalı modelin ikinci adımıdır: yolculuk üretimi bilindikten sonra dağılım yapılır, ardından türel ayrım ve atama gelir.
