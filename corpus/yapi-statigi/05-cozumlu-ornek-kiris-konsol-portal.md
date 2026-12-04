---
dal: yapi-statigi
tur: cozumlu-ornek
baslik: Kiriş, konsol ve portal çerçevede tepkiler ve diyagramlar
dil: tr
---

# Kiriş, konsol ve portal çerçevede tepkiler ve diyagramlar

Üç problemin üçü de izostatik sistemdir; yani bütün bilinmeyenler yalnızca denge denklemleriyle bulunur. Kesit tesirlerinde pozitif işaret kabulü: kesitin solundaki kuvvetlerin bileşkesi yukarı doğruysa (soldaki parçanın sağ yüzünde kesme kuvveti aşağı doğruysa) kesme kuvveti pozitiftir, eğilme momenti alt lifleri geriyorsa pozitiftir. Bütün yükler kN, uzunluklar m cinsindendir.

## Problem 1: Kısmi yayılı yük ve noktasal yük taşıyan basit kiriş

**Verilenler.** Açıklığı L = 8 m olan AB kirişinin A ucunda sabit mafsallı, B ucunda kayıcı mesnet vardır. A'dan başlayıp 5 m boyunca q = 12 kN/m yayılı yük etkir. A'dan 6 m uzaklıkta P = 40 kN noktasal yük bulunur. Yükler aşağı doğrudur.

**İstenen.** Mesnet tepkileri, kesme kuvveti ve eğilme momenti diyagramları, en büyük moment.

**Çözüm.** Yayılı yükün bileşkesi 12·5 = 60 kN'dur ve A'dan 2,5 m uzaklıktadır. A noktasına göre moment dengesi:

R_B·8 − 60·2,5 − 40·6 = 0, R_B = (150 + 240)/8 = 48,75 kN.

Düşey denge: R_A + R_B = 60 + 40 = 100 kN, R_A = 100 − 48,75 = 51,25 kN. Yatay yük olmadığı için A_x = 0. Sabit mafsallı mesnet ötelemeyi tuttuğundan A'da iki kuvvet tepkisi vardır; dönmeyi tutmadığı için moment tepkisi yoktur.

Kesme kuvveti A'da +51,25 kN ile başlar ve yayılı yük bölgesinde 12 kN/m eğimle azalır: x = 5 m'de V = 51,25 − 60 = −8,75 kN. Yayılı yük bittikten sonra 6 m'ye kadar sabit kalır. P yükünün bulunduğu kesitte 40 kN aşağı sıçrar: V = −8,75 − 40 = −48,75 kN. Bu değer B'ye kadar sabittir ve B'deki tepkinin (48,75 kN) eksi işaretlisidir, yani diyagram kapanır.

Kesme kuvvetinin sıfırdan geçtiği yer: 51,25 − 12·x = 0, x = 4,271 m. Moment burada en büyüktür. Yayılı yük bölgesinde M(x) = 51,25·x − 6·x² olduğundan

M(4,271) = 51,25·4,271 − 6·4,271² = 218,89 − 109,45 = 109,44 kN·m.

Diğer kesitler: M(5) = 256,25 − 150 = 106,25 kN·m; M(6) = 106,25 − 8,75·1 = 97,50 kN·m; M(8) = 97,50 − 48,75·2 = 0. Son değerin sıfır çıkması hesabın tutarlı olduğunu gösterir.

**Yorum.** En büyük moment, tekil yükün altında değil, kesme kuvvetinin işaret değiştirdiği 4,27 m'dedir. P yükünün altındaki moment 97,5 kN·m, yani en büyük değerden küçüktür. Boyutlandırmaya bu değer girer. Pozitif moment alt lifleri gerdiğinden donatı alt yüze konur.

**Kontrol.** Kesme kuvveti diyagramının altında kalan alan momenti verir: A'dan kesme kuvvetinin sıfır olduğu noktaya kadar alan 0,5·51,25·4,271 = 109,44 kN·m'dir ve en büyük momentle aynıdır. Yayılı yük bölgesinin bitişinden P yüküne kadar kesme kuvveti −8,75 kN sabit kaldığı için moment 1 m'de 8,75 kN·m azalır (106,25'ten 97,50'ye). P'den sonra −48,75 kN ile 2 m boyunca 97,50 kN·m azalır ve sıfıra iner. Tepkiler için B'ye göre moment dengesini de deneyebilirsin: 51,25·8 − 60·5,5 − 40·2 = 410 − 330 − 80 = 0.

**Yükün yeri değişirse.** P yükünü 6 m yerine açıklık ortasına, A'dan 4 m uzağa koyalım; öbür veriler aynı kalsın. A'ya göre moment dengesi R_B = (60·2,5 + 40·4)/8 = 38,75 kN'u, düşey denge R_A = 61,25 kN'u verir. Kesme kuvveti P'nin hemen solunda 61,25 − 12·4 = +13,25 kN, hemen sağında −26,75 kN'dur; işaret tam P'nin altında değiştiği için en büyük moment oradadır: M = 61,25·4 − 6·4² = 245 − 96 = 149 kN·m. Aynı yük 6 m'deyken en büyük moment 109,4 kN·m idi. Yük yer değiştirince sonuç hatırı sayılır ölçüde değişiyor; hareketli yükler için etki çizgisinin neden gerektiği buradan anlaşılır.

## Problem 2: Düzgün yayılı yük ve uç yükü taşıyan konsol

**Verilenler.** Boyu 4 m olan AB konsolunun A ucu ankastre, B ucu serbesttir. Boyunca q = 10 kN/m yayılı yük ve serbest uçta P = 25 kN aşağı doğru noktasal yük vardır.

**İstenen.** Mesnet tepkileri, diyagramlar, en büyük moment.

**Çözüm.** Ankastre mesnet ötelemeyi ve dönmeyi birlikte tuttuğu için üç tepkisi vardır; bunlardan yatay kuvvet sıfırdır. Konsol izostatik olduğundan tepkilerin hepsi denge denklemleriyle bulunur. Düşey denge:

V_A = 10·4 + 25 = 65 kN (yukarı).

A noktasına göre moment dengesi: yayılı yükün bileşkesi 40 kN'dur ve A'dan 2 m uzaktadır; P ise 4 m uzaktadır.

M_A = 40·2 + 25·4 = 80 + 100 = 180 kN·m.

Bu moment tepkisi, konsolun yüklerle dönmesini engelleyen momenttir. Kontrol için B noktasına göre moment dengesine bakalım: 180 − 65·4 + 40·2 = 180 − 260 + 80 = 0.

Kesme kuvveti A'dan B'ye doğru x ile hesaplanırsa V(x) = 65 − 10·x olur: x = 0'da 65 kN, x = 4'te 65 − 40 = 25 kN. Son değer serbest uçtaki P yüküne eşittir. Moment için x yerine serbest uçtan ölçülen s uzaklığını kullanmak daha kolaydır: M(s) = −(25·s + 5·s²). s = 1 için −30, s = 2 için −70, s = 4 için −(100 + 80) = −180 kN·m. En büyük moment ankastre mesnettedir ve eksi işaretlidir, yani üst lifler gerilir.

**Yorum.** Moment, serbest uçta sıfırdan başlayıp ankastre uca doğru parabolik olarak büyür; kesme kuvveti ise en çok mesnette 65 kN'dur. Konsolda gerilen yüz üstte olduğundan, betonarme bir konsolda çekme donatısı üst yüze yerleştirilir.

**Kontrol.** Moment ifadesinin türevi kesme kuvvetini vermelidir. M(s) = −(25·s + 5·s²) ifadesinde x = 4 − s olduğundan dM/dx = −dM/ds = 25 + 10·s olur; s = 2 m'de (yani x = 2 m'de) 45 kN eder ve V(x) = 65 − 10·x ifadesinin x = 2 m'deki değeriyle aynıdır (65 − 20 = 45 kN). Konsolda yük hep aynı yöne etkidiğinden kesme kuvveti işaret değiştirmez; bu yüzden moment diyagramında yerel bir uç değer yoktur ve en büyük moment mesnettedir.

## Problem 3: Yatay ve düşey yük altında portal çerçeve

**Verilenler.** Kolon yüksekliği h = 4 m, kiriş açıklığı L = 6 m olan ABCD portal çerçevesinde A mesnedi sabit mafsallı, D mesnedi yatayda hareket edebilen kayıcı mesnettir. B düğümüne sağa doğru H = 20 kN yatay yük, BC kirişine q = 15 kN/m düşey yayılı yük etkir. Düğümler rijittir.

**İstenen.** Mesnet tepkileri ve moment diyagramı.

**Çözüm.** Yatay denge: A_x + 20 = 0, A_x = −20 kN; yani A mesnedinin yatay tepkisi sola doğru 20 kN'dur. Kayıcı mesnet yatay kuvvet taşımaz. A noktasına göre moment dengesi: D_y·6 − 20·4 − 15·6·3 = 0, D_y = (80 + 270)/6 = 58,33 kN. Düşey denge: A_y = 15·6 − 58,33 = 31,67 kN.

AB kolonu: Normal kuvvet N = −31,67 kN (basınç). Kesme kuvveti 20 kN ve kolon boyunca sabittir. Eğilme momenti A'da sıfır, yukarı doğru doğrusal artar: M = 20·y, B'de 20·4 = 80 kN·m. Moment, kolonun iç yüzünü gerer.

BC kirişi: B düğümü iki çubuklu ve rijit olduğundan, kolon ucundaki moment aynı büyüklükte kirişe geçer: M_B = 80 kN·m, kirişin alt lifini geren işaretle. Kirişteki kesme kuvveti B'de A_y'ye eşittir: V(x) = 31,67 − 15·x. x = 0'da +31,67, x = 6'da 31,67 − 90 = −58,33 kN; bu D_y'ye eşittir. Kesme kuvveti x = 31,67/15 = 2,111 m'de sıfırdır. Moment:

M(x) = 80 + 31,67·x − 7,5·x²

M(2,111) = 80 + 66,85 − 33,43 = 113,42 kN·m. Başka kesitler: M(3) = 80 + 95,0 − 67,5 = 107,5 kN·m; M(6) = 80 + 190 − 270 = 0. Kirişte normal kuvvet yoktur, çünkü sol taraftaki yatay kuvvetler (20 kN sağa, 20 kN sola) birbirini götürür.

CD kolonu: D mesnedi yatayda kuvvet taşımadığı için kolonda kesme kuvveti ve moment yoktur; yalnızca N = −58,33 kN basınç vardır.

**Yorum.** Moment diyagramı A'dan B'ye üçgen biçiminde çıkar, B'den C'ye parabolik bir eğriyle 113,4 kN·m'ye yükselip C'de sıfıra döner, CD kolonunda sıfırdır. Yatay yükün hepsini sol kolon karşıladığı için B köşesinde 80 kN·m'lik moment oluşur; sağ kolon yalnızca yük taşır. D mesnedi de mafsallı olsaydı sistem hiperstatik olurdu ve yatay yükün iki kolon arasındaki paylaşımını uygunluk koşulu, yani rijitlikler belirlerdi.

**Kontrol.** Hiç kullanmadığımız D noktasına göre moment dengesini yazalım: −A_y·6 − H·4 + 15·6·3 = −31,67·6 − 20·4 + 270 = −190 − 80 + 270 = 0. Tepkiler tutarlı. B düğümünde de denge kontrol edilir: kolon ucundaki 80 kN·m ile kiriş ucundaki 80 kN·m aynı yüzü gerdiği için düğüm momenti kolondan kirişe eksiksiz iletir. Kuvvetler de dönüşerek geçer: A'dan gelen 31,67 kN'luk kolon basıncı, kirişin ucunda 31,67 kN'luk kesme kuvvetine dönüşür; kolondaki 20 kN'luk kesme kuvvetini ise düğümdeki yatay yük dengeler.

## Bu problemlerde sık yapılan hatalar

Kısmi yayılı yükte bileşkeyi bütün açıklığın ortasında almak bileşkenin yerini yanlış belirler ve moment denklemini bozar; bileşke yalnızca yükün bulunduğu bölgenin ortasından geçer. Noktasal yükün altında kesme kuvveti diyagramındaki sıçramayı atlamak ya da yanlış yöne çizmek, sonraki bütün momentleri kaydırır. Konsolda moment işaretini unutmak, donatının yanlış yüze konmasına kadar gider. Portal çerçevede kolonun momentini gerilen yüze değil karşı yüze çizmek, köşe düğümünde iki momentin birbirini dengelemediğini görünce anlaşılır. Her problemin sonunda uç koşullarına bakmak yeter: serbest uçta ya da mafsalda moment sıfır çıkmıyorsa hesapta bir yerde hata vardır.
