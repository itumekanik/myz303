---
dal: betonarme
tur: cozumlu-ornek
baslik: Kiriş, kolon ve döşeme hesabından dört çözümlü örnek
dil: tr
---

# Kiriş, kolon ve döşeme hesabından dört çözümlü örnek

Aşağıdaki dört problemde aynı malzemeler kullanılmıştır: C30 beton ve B420C donatı. Tasarım dayanımları fcd = 30/1,5 = 20 MPa ve fyd = 420/1,15 = 365,2 MPa'dır. Donatının elastisite modülü Es = 200.000 MPa, betonun ezilme birim kısalması 0,003 alınmıştır. Hesap yükleri 1,4G + 1,6Q birleşiminden bulunmuştur. Okurun hesabı adım adım izleyebilmesi için ara sonuçlar birkaç basamakla yazılmıştır.

## Problem 1: Dikdörtgen kirişte eğilme donatısı

**Verilenler:** Kiriş kesiti b = 300 mm, h = 600 mm. Çekme donatısının ağırlık merkezi alt yüzden 40 mm yukarıda varsayılmıştır, yani faydalı yükseklik d = 560 mm'dir. Açıklık ortasındaki hesap momenti Md = 260 kN·m'dir. C30 beton için eşdeğer basınç bloğu katsayısı k1 = 0,82 alınmıştır.

**İstenen:** Gerekli çekme donatısı alanı, donatının aktığının ve kesitin az donatılı olduğunun denetimi, çubuk seçimi.

**Çözüm:** Basınç bloğundaki kuvvet Fc = 0,85·fcd·b·a = 0,85 × 20 × 300 × a = 5100·a olur (a mm, Fc N cinsinden). Moment dengesi, bu kuvvetin kolu (d − a/2) ile çarpımının hesap momentine eşit olmasını ister:

260 × 10⁶ = 5100·a·(560 − a/2)

Her iki taraf 5100'e bölünürse a·(560 − a/2) = 50.980 mm² bulunur. Bu, a² − 1120·a + 101.961 = 0 denklemine karşılık gelir. Küçük kök alınır:

a = 560 − √(560² − 101.961) = 560 − √211.639 = 560 − 460,04 = 99,96 mm

Basınç bloğu yaklaşık 100 mm derinliğindedir. Denge gereği donatıdaki çekme kuvveti basınç kuvvetine eşittir: Fc = 5100 × 99,96 = 509.796 N. Gerekli donatı alanı As = 509.796/365,2 = 1396 mm² olur.

Şimdi donatının aktığını denetleyelim. Tarafsız eksen derinliği c = a/k1 = 99,96/0,82 = 121,9 mm'dir. Donatıdaki birim uzama εs = 0,003 × (560 − 121,9)/121,9 = 0,003 × 3,594 = 0,0108 bulunur. Akma birim uzaması εyd = 365,2/200.000 = 0,001826 olduğundan εs yaklaşık 5,9 εyd'dir; donatı akmıştır ve hesaptaki varsayım doğrudur.

Dengeli durumda tarafsız eksen derinliği cb = 560 × 0,003/(0,003 + 0,001826) = 1,68/0,004826 = 348,1 mm, blok derinliği ab = 0,82 × 348,1 = 285,4 mm olur. Dengeli donatı oranı ρb = 0,85 × 20 × 285,4/(365,2 × 560) = 4852/204.512 = 0,0237 bulunur. Kesitin donatı oranı ise ρ = 1396/(300 × 560) = 0,0083'tür. Oran, dengeli oranın yaklaşık 0,35 katıdır; kesit açıkça az donatılıdır.

Çubuk seçimi için 4Φ22 alınırsa As = 4 × 380 = 1520 mm² olur ve gereken 1396 mm² karşılanır. Seçilen donatıyla kapasiteyi de bulalım: a = 1520 × 365,2/5100 = 108,8 mm, Mr = 1520 × 365,2 × (560 − 54,4) = 555.104 × 505,6 ≈ 280,7 × 10⁶ N·mm = 280,7 kN·m. Bu değer 260 kN·m'den büyüktür.

**Yorum:** Kesit, dengeli donatının üçte biri kadar donatıyla çalışıyor. Donatı aktıktan sonra da büyük birim uzamalar yapabilecek, yani kiriş göçmeden önce belirgin sehim ve çatlaklarla uyarı verecektir. Varsayılan faydalı yüksekliği de denetlemek gerekir. Paspayı 25 mm ve etriye Φ10 alınırsa dört çubuk arasında yaklaşık 47 mm net aralık kalır ve çubuklar tek sıraya sığar. Bu düzende donatının ağırlık merkezi alt yüzden 25 + 10 + 11 = 46 mm yukarıdadır ve faydalı yükseklik 560 mm yerine 554 mm olur. Kapasite 555.104 × (554 − 54,4) ≈ 277,3 kN·m'ye iner; yine 260 kN·m'nin üstünde kalır. Yönetmeliğin en az donatı koşulu da ayrıca denetlenmelidir; bu kesitte bulunan oran, o sınırın çok üstündedir.

## Problem 2: Kolonun eksenel yük kontrolü

**Verilenler:** Zemin katta bir iç kolon, kesiti 400 × 400 mm, boyuna donatısı 8Φ16. Üst katlardan kolona gelen karakteristik yükler, kolonların kendi ağırlığı dâhil, G = 1100 kN ve Q = 350 kN'dir. Kolon kısadır; narinlik etkisi ihmal edilebilir. Bu kontrolde kolon uçlarındaki küçük momentler göz ardı edilmiştir.

**İstenen:** Hesap eksenel kuvveti, eksenel taşıma gücü, boyuna donatı oranı ve kolonun eksenel yük düzeyi.

**Çözüm:** Hesap eksenel kuvveti Nd = 1,4 × 1100 + 1,6 × 350 = 1540 + 560 = 2100 kN olur.

Kesit alanı Ac = 400 × 400 = 160.000 mm², boyuna donatı alanı Ast = 8 × 201 = 1608 mm²'dir. Donatı oranı ρt = 1608/160.000 = 0,0101 bulunur; yönetmeliklerin istediği yüzde birlik alt sınır sağlanmıştır.

Eksenel taşıma gücünün beton payı 0,85 × 20 × (160.000 − 1608) = 17 × 158.392 = 2.692.664 N, yani 2692,7 kN'dir. Donatı payı 1608 × 365,2 = 587.242 N, yani 587,2 kN'dir. Toplam taşıma gücü N0 = 2692,7 + 587,2 = 3279,9 kN, yuvarlak olarak 3280 kN olur. Kullanım oranı Nd/N0 = 2100/3280 = 0,64'tür.

Eksenel yük düzeyi, kesit alanı ile karakteristik beton dayanımının çarpımına göre ölçülür: Nd/(Ac·fck) = 2.100.000/(160.000 × 30) = 2.100.000/4.800.000 = 0,44.

**Yorum:** Kolon, merkezî basınç altında yeterlidir ve kapasitesinin üçte ikisine yakın bir bölümünü kullanmaktadır. Gerçekte kolon moment de taşır; bu yüzden asıl kontrol etkileşim diyagramıyla yapılır. Eksenel yük düzeyi ise ayrıca dikkat ister. Deprem yönetmelikleri, deprem yük birleşimlerinden bulunan eksenel kuvvet için bu orana bir üst sınır koyar, çünkü oran yükseldikçe kolonun sünekliği azalır. Burada oranı düşey yük birleşimiyle hesaplayıp 0,44 bulduk. Deprem birleşiminde G ve Q katsayısız alındığı için gerçek oran daha küçüktür (yalnızca G + Q ile 0,30); deprem etkisi eklenince sınıra yaklaşıp yaklaşmadığı ayrıca denetlenmelidir. Oranın yalnızca beton alanına bağlı olduğuna dikkat edelim: donatı eklemek onu değiştirmez. Kesit 450 × 450 mm'ye büyütülürse oran 2.100.000/(202.500 × 30) = 0,35'e iner. Bu durumda 8Φ16 ile donatı oranı %0,79'a düşer; yüzde birlik alt sınır için donatı da artırılmalıdır (örneğin 8Φ18, %1,01).

## Problem 3: Döşeme yükünün kirişlere aktarılması

**Verilenler:** Dört kenarından kirişlere oturan bir döşeme paneli. Kısa kenar lx = 5,0 m, uzun kenar ly = 6,0 m, döşeme kalınlığı 14 cm. Kaplama ve sıva yükü 1,5 kN/m², hareketli yük 2,0 kN/m², betonarmenin birim hacim ağırlığı 25 kN/m³'tür. Yük, köşelerden çizilen 45 derecelik çizgilerle kirişlere paylaştırılacaktır.

**İstenen:** Kısa ve uzun kenar kirişlerine gelen yükler, toplamın denetimi ve açıklık momenti için eşdeğer düzgün yayılı yükler.

**Çözüm:** Kenar oranı ly/lx = 6,0/5,0 = 1,2'dir; ikiden küçük olduğu için panel iki doğrultuda çalışır. Döşemenin kendi ağırlığı 0,14 × 25 = 3,5 kN/m²'dir. Kaplamayla birlikte sabit yük g = 3,5 + 1,5 = 5,0 kN/m² olur. Hesap yükü pd = 1,4 × 5,0 + 1,6 × 2,0 = 7,0 + 3,2 = 10,2 kN/m² bulunur.

Köşelerden çizilen 45 derecelik çizgiler, uzun doğrultudaki orta eksen üzerinde buluşur. Bu çizgiler paneli dört parçaya ayırır: kısa kenarlara tabanı 5,0 m, yüksekliği 2,5 m olan iki üçgen; uzun kenarlara tabanları 6,0 m ve 6,0 − 5,0 = 1,0 m, yüksekliği 2,5 m olan iki yamuk düşer.

Kirişe gelen yükün en büyük değeri pd × lx/2 = 10,2 × 2,5 = 25,5 kN/m'dir. Kısa kenar kirişinin aldığı toplam yük üçgenin alanıyla bulunur: ½ × 5,0 × 25,5 = 63,75 kN. Uzun kenar kirişinin aldığı yük yamuğun alanıdır: 25,5 × (6,0 + 1,0)/2 = 89,25 kN. Denetim: 2 × 63,75 + 2 × 89,25 = 127,5 + 178,5 = 306,0 kN. Panelin toplam yükü 10,2 × 5,0 × 6,0 = 306,0 kN olduğuna göre paylaşım eksiksizdir.

Kirişleri basit mesnetli kabul edip açıklık momentlerini hesaplamak için üçgen ve yamuk yükler, aynı açıklık momentini veren düzgün yayılı yüklere çevrilir. Üçgen yük için eşdeğer yük, tepe değerinin üçte ikisidir: q = 2/3 × 25,5 = 17,0 kN/m. Yamuk yük için m = lx/ly = 0,833 olmak üzere q = 25,5 × (1 − m²/3) = 25,5 × (1 − 0,694/3) = 25,5 × 0,769 = 19,6 kN/m bulunur. Bu yüklerle kısa kenar kirişinin açıklık momenti 17,0 × 5,0²/8 = 53,1 kN·m, uzun kenar kirişininki 19,6 × 6,0²/8 = 88,2 kN·m olur.

**Yorum:** Eşdeğer yükler yalnızca açıklık momenti için geçerlidir. Örneğin kısa kenarda eşdeğer yükün toplamı 17,0 × 5,0 = 85 kN eder, oysa kirişe gelen gerçek yük 63,75 kN'dir. Mesnet tepkileri ve kesme kuvvetleri için gerçek yük dağılımı kullanılmalıdır; kısa kenar kirişinin her mesnedine 31,9 kN, uzun kenar kirişininkine 44,6 kN düşer. Gerçek bir hesapta bu yüklere kirişin kendi ağırlığı, üzerindeki duvarın yükü ve komşu panelden gelen pay da eklenir. Örneğin uzun kenardaki kirişin kesiti 300 × 600 mm ise, döşemenin altında kalan gövdesinin ağırlığı 0,30 × (0,60 − 0,14) × 25 = 3,45 kN/m'dir. Gövdenin döşeme kalınlığı içindeki kısmı döşeme yüküne zaten katıldığı için yalnızca bu bölüm eklenir. Hesap değeri 1,4 × 3,45 = 4,83 kN/m olur ve uzun kenar kirişinin açıklık momenti (19,6 + 4,83) × 6,0²/8 = 24,43 × 4,5 ≈ 109,9 kN·m'ye çıkar. Kenar koşulları farklı panellerde 45 derecelik kabul yerine açılar değiştirilerek daha gerçekçi bir paylaşım yapılabilir.

## Problem 4: Kirişte etriye aralığı

**Verilenler:** Birinci problemdeki kiriş: b = 300 mm, d = 560 mm, C30, B420C. Mesnet yüzünden d kadar uzaktaki kritik kesitte hesap kesme kuvveti Vd = 300 kN'dir. Etriyeler iki kollu Φ10'dur, bir etriyenin alanı Asw = 2 × 78,54 = 157,1 mm². Hesapta TS 500'ün yaklaşımı izlenmiştir: betonun çekme dayanımı fctk = 0,35·√fck, eğik çatlama dayanımı Vcr = 0,65·fctd·b·d, betonun katkısı Vc = 0,8·Vcr.

**İstenen:** Kesit boyutlarının yeterliliği, gerekli etriye aralığı, seçilen aralığın ve en az etriye koşulunun denetimi.

**Çözüm:** Betonun karakteristik çekme dayanımı fctk = 0,35 × √30 = 0,35 × 5,477 = 1,917 MPa, tasarım çekme dayanımı fctd = 1,917/1,5 = 1,278 MPa'dır.

Önce kesit boyutlarını denetleyelim. Kesme kuvveti için üst sınır 0,22 × fcd × b × d = 0,22 × 20 × 300 × 560 = 739.200 N, yani 739,2 kN'dir. Vd = 300 kN bu sınırın çok altındadır; basınç diyagonallerinde ezilme beklenmez ve kesit boyutları yeterlidir.

Eğik çatlama dayanımı Vcr = 0,65 × 1,278 × 300 × 560 ≈ 139.560 N, yani 139,6 kN'dir. Vd bu değeri aştığı için etriyeler hesapla belirlenir. Betonun katkısı Vc = 0,8 × 139,6 = 111,7 kN olur. Etriyelerin taşıması gereken kuvvet Vw = 300 − 111,7 = 188,3 kN bulunur.

Etriye katkısı Vw = Asw·fywd·d/s bağıntısından hesaplanır. Buradan gerekli aralık s = 157,1 × 365,2 × 560/188.300 = 32.128.835/188.300 = 170,6 mm çıkar. Uygulamada yuvarlak bir değer seçilir: Φ10/150 mm.

Seçilen aralığı denetleyelim. Vw = 32.128.835/150 = 214.192 N ≈ 214,2 kN ve kesme dayanımı Vr = 111,7 + 214,2 = 325,9 kN ≥ 300 kN'dir. En az etriye koşulu (Asw/s)min = 0,3 × fctd/fywd × b = 0,3 × 1,278/365,2 × 300 = 0,315 mm²/mm'dir; seçilen düzende 157,1/150 = 1,047 mm²/mm vardır ve koşul rahatça sağlanır. Aralık ayrıca d/2 = 280 mm'den küçüktür.

**Yorum:** Bulunan aralık yalnızca kesme hesabının sonucudur. Kesme kuvveti mesnetten uzaklaştıkça azaldığı için açıklık ortasına doğru etriyeler seyrekleştirilebilir, ama en az etriye koşulu ve en büyük aralık sınırı her yerde sağlanır. Deprem bölgesindeki bir kirişte durum değişir: mesnet bölgelerinde hesap kesme kuvveti, kiriş uçlarının moment kapasitelerinden bulunur ve yönetmelik bu bölgelerde ayrıca sıklaştırılmış bir sarılma bölgesi ister. Orada kullanılacak aralık, bu hesaptan ve yönetmeliğin ayrıntı kurallarından çıkan değerlerin küçüğüdür.
