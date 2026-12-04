---
dal: yapi-malzemesi
tur: cozumlu-ornek
baslik: Beton karışım hesabı ve agrega nem düzeltmesi
dil: tr
---

# Beton karışım hesabı ve agrega nem düzeltmesi

Üç problem birbirine bağlıdır: ilkinde bir beton için 1 m³'lük karışım hesaplanır, ikincisinde bu karışım nemli agregaya göre ayarlanır, üçüncüsünde ilk deneme dökümünün sonucuna bakılarak miktarlar düzeltilir. Hesap, mutlak hacim yöntemiyle yapılır: bileşenlerin hacimleri toplandığında 1 m³ elde edilmelidir. Agrega kütleleri yüzey kuru doygun (YKD) hâl için verilir; yani tanelerin gözenekleri suyla doludur, yüzeyleri kurudur.

## Problem 1: C30/37 beton için 1 m³ karışım

**Verilenler**

- Dayanım sınıfı C30/37; karakteristik küp basınç dayanımı 37 MPa.
- Üretimdeki dayanım standart sapması 4 MPa kabul edilir.
- İstenen çökme 100–150 mm (S3); katkı kullanılmayacak. Bu kum ve çakılla, bu çökme için deneyle bulunan su ihtiyacı 190 kg/m³.
- Çimento: CEM I 42,5 R, özgül kütlesi 3,10 g/cm³ (3.100 kg/m³).
- Aynı çimento ve agregalarla yapılan önceki denemelerde 28 günlük küp basınç dayanımı su/çimento oranı 0,45'te 50 MPa, 0,55'te 40 MPa, 0,65'te 31 MPa bulunmuştur. Ara değerler için doğrusal enterpolasyon yapılacaktır.
- Kum (ince agrega) için YKD özgül kütle 2,62 g/cm³; nehir çakılı (iri agrega) için 2,68 g/cm³. Kum, toplam agrega hacminin %42'sidir.
- Beton içinde kalan hava hacmi %2 alınacaktır.

**İstenen**

1 m³ taze beton için çimento, su, kum ve çakıl miktarları.

**Çözüm**

Adım 1, hedef ortalama dayanım. Üretilen betonun dayanımı karakteristik değerin altında da kalabilir; sonuçların yalnızca %5'inin bu değerin altında kalması kabul edilir. Bunun için ortalama dayanım, karakteristik dayanımın standart sapmanın 1,64 katı kadar üzerinde alınır:

f(hedef) = 37 + 1,64 × 4 = 37 + 6,56 = 43,56 MPa ≈ 43,6 MPa

Adım 2, su/çimento oranı. Deneme verilerine göre 43,6 MPa, 0,45 ile 0,55 arasındaki bir orana karşılık gelir; çünkü 0,45'te 50, 0,55'te 40 MPa elde edilir. Oran 0,10 arttığında dayanım 10 MPa azalmaktadır. Buna göre:

su/çimento = 0,45 + (50 − 43,6) / (50 − 40) × 0,10 = 0,45 + 0,064 = 0,514

Hesaplanan değerin biraz altında, 0,51 seçilir. Kontrol: 0,51 için dayanım 50 − (0,06 / 0,10) × 10 = 44,0 MPa; bu değer 43,6 MPa'dan büyüktür, uygundur.

Adım 3, çimento miktarı. Su 190 kg/m³ olduğuna göre:

çimento = 190 / 0,51 = 372,5 kg/m³

Miktar güvenli tarafa doğru yuvarlanarak 373 kg/m³ alınır. Bu durumda gerçek oran 190 / 373 = 0,509 olur; seçilen 0,51'den biraz küçüktür.

Adım 4, hacimler. Her bileşenin hacmi, kütlesinin özgül kütlesine bölünmesiyle bulunur:

- su: 190 / 1.000 = 0,1900 m³
- çimento: 373 / 3.100 = 0,1203 m³
- hava: 0,0200 m³
- toplam: 0,3303 m³

Geri kalan hacim agregaya aittir: 1 − 0,3303 = 0,6697 m³.

Adım 5, agrega hacimlerinin paylaşımı. Kum %42 olduğuna göre kum hacmi 0,42 × 0,6697 = 0,2813 m³, çakıl hacmi 0,58 × 0,6697 = 0,3884 m³ bulunur.

Adım 6, agrega kütleleri.

- kum: 0,2813 × 2.620 = 737 kg
- çakıl: 0,3884 × 2.680 = 1.041 kg

Kontrol: 0,1900 + 0,1203 + 0,0200 + 0,2813 + 0,3884 = 1,0000 m³. Karışımın hesaplanan birim hacim ağırlığı 190 + 373 + 737 + 1.041 = 2.341 kg/m³ olur.

**Yorum.** 1 m³ betonda 373 kg çimento, 190 kg su, 737 kg kum ve 1.041 kg çakıl bulunur. Su/çimento oranı 0,51 olduğu için çimentonun hidratasyonuna gereken suyun üzerinde bir miktar su vardır; fazla su, karışımı işlenebilir yapmak için bırakılmıştır. Karışımın kum oranı hacimce %42, kütlece ise 737 / (737 + 1.041) = %41,5'tir; iki oran birbirine yakın, ama özdeş değildir.

**Ek soru.** Aynı betonda, kıvamı bozmadan suyu %12 azaltan bir akışkanlaştırıcı kullanılsaydı karışım nasıl değişirdi? Katkının hava içeriğini değiştirmediği ve su/çimento oranının 0,51 kaldığı kabul edilir.

Su 190 × 0,88 = 167,2 kg olur. Çimento 167,2 / 0,51 = 327,8 kg, yuvarlanarak 328 kg; oran 167,2 / 328 = 0,510. Hacimler: su 0,1672 m³, çimento 328 / 3.100 = 0,1058 m³, hava 0,0200 m³; toplam 0,2930 m³ ve agrega hacmi 1 − 0,2930 = 0,7070 m³. Kum 0,42 × 0,7070 = 0,2969 m³, yani 0,2969 × 2.620 = 778 kg; çakıl 0,58 × 0,7070 = 0,4101 m³, yani 0,4101 × 2.680 = 1.099 kg. Karışımın toplamı 167 + 328 + 778 + 1.099 = 2.372 kg/m³'tür.

Çimento 373 kg'dan 328 kg'a, yani 45 kg düşmüştür. Aynı su/çimento oranında dayanım değişmeyeceği için aynı sınıf daha az çimentoyla elde edilir; bu hem maliyeti hem hidratasyon ısısını azaltır. Agrega miktarı ise kum için 41 kg, çakıl için 58 kg artmıştır. Katkının fiyatı, çimento tasarrufuyla karşılaştırılarak karar verilir.

## Problem 2: Nemli agregaya göre düzeltme

**Verilenler**

Problem 1'deki karışım santralde yapılacaktır. Silolarda bekleyen agregalardan alınan numunelerin ölçüm sonuçları şöyledir: kumun toplam nemi, kuru kütleye oranla %6,0 ve su emmesi %1,5. Çakılın toplam nemi %1,2 ve su emmesi %0,8.

**İstenen**

Tartılacak nemli kum ve çakıl kütleleri, karışıma eklenecek su ve nem düzeltmesi yapılmazsa betonun su/çimento oranı ile dayanımı.

**Çözüm**

Agregadaki toplam su, iki kısımdan oluşur: gözeneklerin içindeki su, yani su emme kadarı, ve yüzeyde bulunan serbest su. Karışım için ayarlanması gereken, yalnızca serbest sudur. Serbest su oranı nem eksi su emmeye eşittir.

Kum için: YKD kütlesi 737 kg olduğuna göre kuru kütlesi 737 / 1,015 = 726,1 kg'dır. Nemli kütle 726,1 × 1,060 = 769,7 kg. Serbest su 769,7 − 737 = 32,7 kg'dır. Doğrudan hesap da aynı sonucu verir: (6,0 − 1,5)% × 726,1 = 0,045 × 726,1 = 32,7 kg.

Çakıl için: kuru kütle 1.041 / 1,008 = 1.032,7 kg; nemli kütle 1.032,7 × 1,012 = 1.045,1 kg; serbest su 1.045,1 − 1.041 = 4,1 kg.

Toplam serbest su 32,7 + 4,1 = 36,8 kg'dır. Karışım suyundan bu miktar çıkarılır:

eklenecek su = 190 − 36,8 = 153,2 kg ≈ 153 kg

Santralde tartılacak miktarlar: çimento 373 kg, nemli kum 770 kg, nemli çakıl 1.045 kg, su 153 kg. Kontrol: 153,2 + 373 + 769,7 + 1.045,1 = 2.341,0 kg; problem 1'deki toplamla aynıdır. Santralin karıştırıcısı 3 m³'lük partiler yapıyorsa tartım listesi bu değerlerin üç katıdır: çimento 1.119 kg, nemli kum 2.309 kg, nemli çakıl 3.135 kg, su 460 kg. Ertesi gün kum nemi değişmişse liste yeniden hesaplanır; santrallerin nem probunu sürekli okuyup su miktarını kendiliğinden ayarlaması bundandır.

Düzeltme yapılmasaydı ne olurdu? Kum ve çakıl nemli kütleleriyle doğru tartılır, ama su 190 kg'da bırakılırsa, karışımdaki etkin su 190 + 36,8 = 226,8 kg olur. O zaman su/çimento oranı 226,8 / 373 = 0,608'e çıkar. Bu değer 0,55 ile 0,65 arasında olduğundan dayanım 0,55–0,65 verisinden enterpole edilir: 40 − (0,608 − 0,55) × 90 = 34,8 MPa. Hedef 43,6 MPa'nın 8,8 MPa altında bir beton elde edilir ve ortalama dayanımı sınıfın karakteristik değerinin (37 MPa) bile altında kalır.

**Yorum.** Nem düzeltmesindeki küçük hata betonun sınıfını değiştirir. Kum nemindeki 1 puanlık bir değişim, bu karışımda yaklaşık 7,3 kg/m³ suya eşittir (726,1 × 0,01). Bir çökme deneyinde kıvamın birden yumuşaması, çoğu zaman kumun nemlenmesine işaret eder. Suyu tek başına artırmak ise kıvamı düzeltirken dayanımı ve dayanıklılığı düşürür.

## Problem 3: Deneme dökümünün verim kontrolü

**Verilenler**

Problem 2'deki karışım, santralde 1 m³ olarak hazırlanmış ve kütlece tartılmıştır (toplam 2.341 kg). Taze betondan 10 litrelik bir kaba, tabakalar hâlinde sıkıştırılarak, numune konmuştur. Boş kabın kütlesi 4,80 kg, dolu kabın kütlesi 28,45 kg'dır. Basınç yöntemiyle ölçülen hava içeriği %1,0'dır (hesapta %2 kabul edilmişti).

**İstenen**

Betonun birim hacim ağırlığı, karışımın verimi (gerçekte elde edilen hacim) ve miktarların düzeltilmiş değerleri.

**Çözüm**

Kaptaki beton kütlesi 28,45 − 4,80 = 23,65 kg'dır. Birim hacim ağırlık:

γ = 23,65 kg / 0,010 m³ = 2.365 kg/m³

Tartılan karışımın kütlesi 2.341 kg olduğuna göre, bu karışımın gerçekte kapladığı hacim:

verim = 2.341 / 2.365 = 0,990 m³

Yani "1 m³" hesaplanan karışım gerçekte 0,990 m³ beton vermiştir, %1,0 eksik. Neden belli: hesapta hava hacmi 0,020 m³ alınmıştı; ölçülen %1,0 hava ise 0,010 m³'tür. Çimento, su ve agrega hacimlerinin toplamı 0,980 m³'tür ve 0,010 m³ havayla birlikte 0,990 m³ eder; ölçülen verimle uyumludur.

Düzeltme için bütün bileşenler 2.365 / 2.341 = 1,0103 ile çarpılır:

- çimento: 373 × 1,0103 = 376,8 kg ≈ 377 kg
- su: 190 × 1,0103 = 192,0 kg ≈ 192 kg
- kum (YKD): 737 × 1,0103 = 744,6 kg ≈ 745 kg
- çakıl (YKD): 1.041 × 1,0103 = 1.051,7 kg ≈ 1.052 kg

Toplam 377 + 192 + 745 + 1.052 = 2.366 kg/m³; yuvarlama farkıyla ölçülen 2.365 kg/m³'e eşittir. Su/çimento oranı 192 / 377 = 0,509 ile değişmemiştir. Santralde tartılacak nemli agrega miktarları bu yeni YKD değerlerinden, problem 2'deki yöntemle yeniden bulunur.

**Yorum.** Hava içeriği tahmin edilenden 1 puan düşük çıkınca 1 m³ beton için çimento yaklaşık 4 kg arttı. Günde 200 m³ döken bir santralde bu, her gün 800 kg çimento demektir. Verim kontrolünün her yeni reçetede ve agrega kaynağı değiştiğinde yapılmasının nedeni, hem maliyeti hem de dayanımı doğrudan etkilemesidir. Dayanım açısından bakıldığında, daha az hava, aynı su/çimento oranında küçük bir dayanım artışı demektir; bu artış deney ile doğrulanmalıdır.

## Hesabın kabulleri

Bu hesapta bazı değerler hazır alınmıştır ve kendi malzemeleriyle yeniden belirlenmeden başka işe taşınamaz. Su/çimento oranı ile dayanım arasındaki üç nokta, yalnızca bu çimento ve bu agregalarla yapılan denemelere aittir; başka bir çimento ya da başka bir kum ve çakıl çiftiyle eğri yukarı ya da aşağı kayar. 190 kg/m³'lük su ihtiyacı da bu agregaların tane şekline ve granülometrisine bağlı bir ölçümdür. Standart sapma olarak alınan 4 MPa, üretimin değişkenliğine göre seçilmiştir; değişkenliği büyük bir santralde bu sayı büyür ve hedef dayanım, dolayısıyla çimento miktarı artar. Agrega özgül kütleleri ve tüm kütleler yüzey kuru doygun hâl içindir; hava içeriği ise hesapta %2 varsayılmıştır ve ancak taze beton deneyleriyle doğrulanır. Hesaplanan karışım bir başlangıçtır; gerçek ölçüm, deneme dökümünün sonucudur.
