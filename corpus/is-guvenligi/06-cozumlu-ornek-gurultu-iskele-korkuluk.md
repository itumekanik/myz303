---
dal: is-guvenligi
tur: cozumlu-ornek
baslik: Çözümlü örnekler: gürültü maruziyeti, iskele platformu yükü, korkuluk dikmesi
dil: tr
---

# Çözümlü örnekler: gürültü maruziyeti, iskele platformu yükü, korkuluk dikmesi

Üç problemde de önce hesabın dayandığı kabuller yazılmış, sonra adımlar sırayla çözülmüştür. Ara sonuçlar üç anlamlı basamakla taşınmış, son değerler yuvarlanarak verilmiştir. Yük düzeyi her problemde açıkça belirtilir: gürültü ölçülmüş değerlerle, platform yükü hizmet yüküyle, dikmenin dayanımı ise hesap yüküyle kontrol edilir.

## Problem 1: Makinelerin gürültüsünü toplamak ve günlük maruziyeti bulmak

**Verilenler.** Bir şantiyede operatörün kulak hizasında ölçülen gürültü düzeyleri şunlar: kırıcı 94 dB(A), beton kesme makinesi 90 dB(A), kompresör 85 dB(A). Operatörün sekiz saatlik vardiyası: 3 saat kırıcıyla, 2 saat kesme makinesiyle çalışma, kalan 3 saat daha sakin işler (düzey 70 dB(A)). Karşılaştırma için ders notundaki eylem değerleri kullanılıyor: sekiz saatlik günlük maruziyet için 80 dB(A) alt, 85 dB(A) üst eylem değeri. Kulaklığın sahada gerçekten sağladığı azaltma, etikette yazan değerden düşük olacağı için 15 dB alınıyor.

**İstenen.** (a) İki özdeş kompresörün ve üç makinenin aynı noktadaki toplam düzeyi. (b) Operatörün günlük maruziyet düzeyi. (c) Kulaklıksız çalışmada, kırıcıyla üst eylem değerine ulaşmadan geçirilebilecek süre. (d) Kulaklıkla maruziyet. (e) Kırıcı süresi 1 saate indirilirse maruziyet.

**Çözüm.** (a) Desibel logaritmik olduğundan düzeyler doğrudan toplanmaz; enerjiler toplanır: L = 10·log10(Σ 10^(Li/10)).
İki özdeş kompresör, her biri 85 dB(A): L = 10·log10(2 × 10^8,5) = 85 + 10·log10(2) = 85 + 3,01 = 88,0 dB(A). Aynı iki makine ses düzeyini yalnızca 3 dB artırır.
Üç makine aynı noktada çalışsaydı: 10^9,4 = 2,512 × 10^9; 10^9,0 = 1,000 × 10^9; 10^8,5 = 3,162 × 10^8. Toplam = 3,828 × 10^9; L = 10·log10(3,828 × 10^9) = 95,8 dB(A). En yüksek makineden (94) yalnızca 1,8 dB fazla; baskın kaynak kırıcıdır.

(b) Günlük maruziyet düzeyi, süreyle ağırlıklandırılmış enerji ortalamasıdır: LEX,8h = 10·log10[(1/8) · Σ Ti · 10^(Li/10)].
Kırıcı: 3 × 10^9,4 = 3 × 2,512 × 10^9 = 7,536 × 10^9.
Kesme: 2 × 10^9,0 = 2,000 × 10^9.
Sakin işler: 3 × 10^7,0 = 0,030 × 10^9.
Toplam = 9,566 × 10^9; sekize bölünce 1,196 × 10^9; LEX,8h = 10·log10(1,196 × 10^9) = 90,8 dB(A).
Üst eylem değeri 85 dB(A) aşılmıştır.

(c) Günün geri kalanı ihmal edilecek kadar sessiz kabul edilirse, düzey 94 dB(A) iken sekiz saatlik değerin 85'i aşmayacağı süre: T = 8 · 10^((85 − 94)/10) = 8 × 10^(−0,9) = 8 × 0,126 = 1,0 saat. Alt değer 80 için: T = 8 × 10^(−1,4) = 8 × 0,0398 = 0,32 saat, yani yaklaşık 19 dakika. Yalnızca kırıcıyla çalışan biri, yaklaşık bir saat sonra üst eylem değerine ulaşır; bundan sonra kulaklık zorunludur ve gürültüyü azaltma programı gerekir.

(d) Kulaklık takılıyken kırıcıdaki etkin düzey 94 − 15 = 79 dB(A), kesmedeki 90 − 15 = 75 dB(A). Kulaklık iki işte de takılıysa: kırıcı 3 × 10^7,9 = 3 × 7,943 × 10^7 = 2,383 × 10^8; kesme 2 × 10^7,5 = 2 × 3,162 × 10^7 = 0,632 × 10^8; sakin işler 3 × 10^7 = 0,300 × 10^8. Toplam = 3,315 × 10^8; sekize bölünce 4,144 × 10^7; LEX,8h = 76,2 dB(A) ve alt eylem değerinin altındadır. Kulaklık yalnızca kırıcıda takılıp kesme sırasında çıkarılırsa: 79, 90 ve 70 dB(A) düzeyleriyle LEX,8h = 84,5 dB(A) olur; üst değerin hemen altında ama alt değerin üstünde.

(e) Kırıcı 1 saat, kesme 2 saat, kalan 5 saat 70 dB(A) ise: 1 × 2,512 × 10^9 = 2,512 × 10^9; kesme 2,000 × 10^9; sakin işler 5 × 10^7 = 0,050 × 10^9. Toplam = 4,562 × 10^9; sekize bölünce 0,570 × 10^9; LEX,8h = 87,6 dB(A). Kırıcı süresi üçte bire inince düzey 3,2 dB düşer, ama yine üst eylem değerinin üzerindedir; kulaklık kullanımı gerekmeye devam eder.

**Yorum.** Kulaklıksız maruziyet 90,8 dB(A) ile üst eylem değerini 5,8 dB aşıyor; gürültüyü azaltma programı ve zorunlu kulaklık gerekir. Kulaklık kullanımı bu maruziyeti 76,2'ye indiriyor, ama sonuç kulaklığın sürekli takılmasına bağlı: kesme sırasında çıkarılmış bir kulaklık, kazanılan payın çoğunu harcıyor. Bu nedenle öncelik yine kaynaktadır; kırıcıyla çalışma süresini kısaltmak ya da işi başka bir yöntemle yapmak, kulaklığa güvenmekten daha sağlam bir çözümdür.

## Problem 2: İskele platformunda yük kontrolü

**Verilenler.** Bir cephe iskelesinin platform açıklığı 2,5 m, genişliği 0,9 m. İskelenin etiketinde yük sınıfı 3 yazıyor; bu sınıfın hizmet yükü 2,0 kN/m². Bir açıklığa iki çalışan (aletleriyle birlikte kişi başı 85 kg), 8 torba çimento (torba başı 50 kg) ve dolu bir harç teknesi (70 kg) çıkarılmış. Yerçekimi ivmesi 9,81 m/s². Yükler platform alanına yayılı kabul ediliyor ve aynı anda yalnızca bir platform kotu yükleniyor.

**İstenen.** (a) Bir açıklığın izin verilen toplam yükü. (b) Mevcut yük ve kullanım oranı. (c) En çok kaç torba çimento bırakılabilir? (d) Etiketteki sınıf 2 (1,5 kN/m²) olsaydı sonuç ne olurdu? (e) Sınıf 3'te aynı açıklıkta üç çalışan bulunsaydı kaç torba bırakılabilirdi?

**Çözüm.** (a) Platform alanı = 2,5 × 0,9 = 2,25 m². İzin verilen yük = 2,0 × 2,25 = 4,50 kN. Bu yaklaşık 459 kg'a karşılık gelir (4,50 / 9,81 = 0,459 t).

(b) Çalışanlar: 2 × 85 × 9,81 / 1000 = 1,668 kN.
Torbalar: 8 × 50 × 9,81 / 1000 = 3,924 kN.
Harç teknesi: 70 × 9,81 / 1000 = 0,687 kN.
Toplam = 6,279 kN, yani 6,28 kN. Oran = 6,28 / 4,50 = 1,40; platform izin verilenin yüzde 140'ı kadar yüklenmiş. Yayılı değer olarak 6,28 / 2,25 = 2,79 kN/m², sınıf değeri 2,0 kN/m²'nin çok üstünde.

(c) Çalışanlar ve harç teknesi için 1,668 + 0,687 = 2,355 kN gider. Torbalara kalan = 4,50 − 2,355 = 2,145 kN. Bir torba 50 × 9,81 / 1000 = 0,4905 kN; 2,145 / 0,4905 = 4,37. En çok 4 torba bırakılabilir. Bu durumda toplam yük = 2,355 + 4 × 0,4905 = 4,317 kN, kullanım oranı 4,317 / 4,50 = 0,96.

(d) Sınıf 2'de izin verilen yük = 1,5 × 2,25 = 3,375 kN. Torbalara kalan = 3,375 − 2,355 = 1,020 kN; 1,020 / 0,4905 = 2,08, yani en çok 2 torba. Toplam yük = 2,355 + 0,981 = 3,336 kN, oran 0,99.

(e) Üç çalışan: 3 × 85 × 9,81 / 1000 = 2,502 kN; harç teknesi 0,687 kN. Torbalara kalan = 4,50 − 2,502 − 0,687 = 1,311 kN; 1,311 / 0,4905 = 2,67, yani en çok 2 torba. Toplam yük = 2,502 + 0,687 + 0,981 = 4,170 kN, oran 0,93. Platformdaki kişi sayısı arttıkça malzemeye ayrılabilecek pay hızla küçülür.

**Yorum.** Yukarı çıkarılan malzeme iskelenin yük sınıfına göre planlanır, sahada göz kararıyla değil. Sekiz torbayla yüklenen platformda sınıf aşıldığı için, platformun ya da taşıyıcı elemanların çökmesi ve çalışanların düşmesi riski vardır. Sınıf 2'de oran yüzde 99'a çıkıyor; bu, kâğıt üzerinde geçer ama pratikte payı kalmaz, çünkü torbalar bir köşeye yığıldığında yük yayılı değildir ve yerel kalas kontrolü ayrıca gerekir. Torbaları yalnızca o vardiyada kullanılacak miktarda çıkarmak, platformu depo gibi kullanmaktan daha güvenlidir.

## Problem 3: Korkuluk dikmesine gelen yatay kuvvet ve eğilme

**Verilenler.** Bir platformun kenarındaki korkuluğun dikmeleri dış çapı 48,3 mm, et kalınlığı 3,2 mm olan, akma dayanımı 235 MPa olan çelik borudur. Dikme tabanında döşemeye bağlanmıştır ve tabanı ankastre kabul edilir; üst korkuluk, tabandan 1,0 m yüksekte. Üst korkuluğa çizgisel yatay hizmet yükü q = 0,3 kN/m kabul ediliyor; gerçek tasarımda bu değer ilgili standarttan alınır. Üst korkuluk boruları dikmeler arasında basit mesnetli kabul edilecek, yani her dikme, iki yandaki yarım açıklığın yükünü alacak. Hesap yükü için yük katsayısı 1,5, malzeme için güvenlik katsayısı 1,1; E = 210.000 MPa. Dikme aralığı (a) 2,0 m, (b) 2,5 m.

**İstenen.** Dikmeye gelen yatay kuvveti, tabandaki momenti, gerilmeyi bulup kontrol edin. En büyük dikme aralığını hesaplayın. Hizmet yükünde dikme başının yatay yer değiştirmesini bulun. Ayrıca üst korkuluğa dikmenin hemen üstünden tek bir 0,3 kN'luk yatay kuvvet gelirse gerilmeyi hesaplayın.

**Çözüm.** Boru kesiti: iç çap d = 48,3 − 2 × 3,2 = 41,9 mm. Atalet momenti I = π(D⁴ − d⁴)/64 = 1,16 × 10⁵ mm⁴. Eğilme mukavemet momenti W = I / (D/2) = 1,16 × 10⁵ / 24,15 = 4,80 × 10³ mm³. Dayanım sınırı = 235 / 1,1 = 213,6 MPa.

(a) a = 2,0 m. Dikmeye gelen kuvvet F = q · a = 0,3 × 2,0 = 0,60 kN (hizmet yükü). Hesap yükü Fd = 1,5 × 0,60 = 0,90 kN. Tabandaki moment Md = Fd · h = 0,90 × 1,0 = 0,90 kN·m = 0,90 × 10⁶ N·mm. Gerilme σ = Md / W = 0,90 × 10⁶ / 4,80 × 10³ = 187,5 MPa. 187,5 < 213,6; yeterli, kullanım oranı 0,88.

(b) a = 2,5 m. F = 0,3 × 2,5 = 0,75 kN. Fd = 1,5 × 0,75 = 1,125 kN. Md = 1,125 kN·m. σ = 1,125 × 10⁶ / 4,80 × 10³ = 234,4 MPa. 234,4 > 213,6; yetersiz, oran 1,10.

(c) En büyük aralık: 1,5 · q · a · h = W · 213,6. Birimleri N ve mm'ye çevirirsek 1,5 × 0,3 × a × 1000 = 4,80 × 10³ × 213,6; buradan a = 1.025.280 / 450 = 2.278 mm, yaklaşık 2,28 m. Pratikte 2,0 m'de kalmak mantıklıdır.

(d) Hizmet yükü altında dikme başının yer değiştirmesi, ucundan yüklü bir konsol olarak δ = F · h³ / (3 · E · I). a = 2,0 m için: δ = 600 N × (1000 mm)³ / (3 × 210.000 × 1,16 × 10⁵) = 6,0 × 10¹¹ / 7,31 × 10¹⁰ = 8,2 mm.

(e) Tekil kuvvet dikmenin başına gelirse P = 0,3 kN; hesap kuvveti 1,5 × 0,3 = 0,45 kN; Md = 0,45 × 1,0 = 0,45 kN·m. σ = 0,45 × 10⁶ / 4,80 × 10³ = 93,8 MPa < 213,6 MPa, oran 0,44. Aynı borunun çizgisel yük altında 2,0 m aralıkta 187,5 MPa'ya çıkması, tekil kuvvetin ise 93,8 MPa vermesi, yük tanımının sonucu ne kadar değiştirdiğini gösterir: hangisinin esas alınacağı standartta belirtilir, ekibin tahminine bırakılmaz.

**Yorum.** Dayanım hesap yüküyle, yer değiştirme hizmet yüküyle kontrol edildi. 2,0 m aralıkta boru yeterli, ama oran 0,88: aralığı yarım metre açınca dikme yetmiyor. Bu hesap yalnızca borunun kendisi için yapıldı; pratikte zayıf halka çoğu kez dikmenin tabana bağlandığı kelepçe ya da ankrajdır ve onun kapasitesi ayrıca kontrol edilmelidir. 8 mm'lik yer değiştirme, korkuluğa yaslanan kişinin hissedeceği kadar esnemeye karşılık gelir ve güvenlik açısından sorun değildir; yine de korkuluk düşmeye karşı bir engeldir, sağlam bir duvar değildir; iskelede ona hiçbir zaman kayıtsızca yüklenilmez.
