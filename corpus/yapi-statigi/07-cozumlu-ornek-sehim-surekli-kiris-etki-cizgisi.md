---
dal: yapi-statigi
tur: cozumlu-ornek
baslik: Birim yük yöntemiyle sehim, kuvvet yöntemiyle sürekli kiriş, etki çizgisiyle en büyük moment
dil: tr
---

# Birim yük yöntemiyle sehim, kuvvet yöntemiyle sürekli kiriş, etki çizgisiyle en büyük moment

Bu belgedeki üç problem, yer değiştirme hesabının, hiperstatik sistemlerin çözümünün ve hareketli yükün birer örneğidir. Uzunluklar m, kuvvetler kN, eğilme rijitliği (EI) kN·m² cinsindendir.

## Problem 1: Basit kirişte sehim ve mesnet dönmesi

**Verilenler.** Açıklığı L = 6 m olan basit kiriş, boyunca q = 15 kN/m düzgün yük taşıyor. Eğilme rijitliği sabit ve EI = 40.000 kN·m²'dir. Yalnızca eğilme şekil değiştirmesi hesaba katılacak.

**İstenen.** Orta noktanın düşey yer değiştirmesi (sehim) ve A mesnedindeki dönme. Birim yük yöntemi kullanılacak.

**Çözüm.** Tepkiler q·L/2 = 45 kN'dur. Yük altındaki moment: M(x) = 45·x − 7,5·x² (kN·m, x A'dan ölçülür).

Orta noktanın sehimi için kirişin ortasına 1 kN'luk aşağı yönlü birim kuvvet koyarız. Birim yükten tepkiler 0,5 kN'dur; x ≤ 3 m için m(x) = 0,5·x. Diyagram simetrik olduğundan integrali yarım açıklık üzerinde alıp ikiyle çarparız:

δ = (2/EI)·∫ (45·x − 7,5·x²)·(0,5·x) dx, x = 0'dan 3'e
δ = (1/EI)·∫ (45·x² − 7,5·x³) dx = (1/EI)·[15·x³ − 1,875·x⁴], x = 0'dan 3'e
δ = (15·27 − 1,875·81)/EI = (405 − 151,875)/EI = 253,125/EI

δ = 253,125/40.000 = 0,006328 m = 6,33 mm (aşağı doğru). Bu, bilinen q·L⁴·5/(384·EI) sonucuyla aynıdır: 5·15·1.296/(384·40.000) = 0,006328 m.

A'daki dönme için A noktasına 1 kN·m'lik birim moment koyarız. Bu momentten B'de 1/6 kN'luk bir tepki doğar ve m(x) = 1 − x/6 olur. Dönme:

θ_A = (1/EI)·∫ (45·x − 7,5·x²)·(1 − x/6) dx, x = 0'dan 6'ya
θ_A = (1/EI)·∫ (45·x − 15·x² + 1,25·x³) dx = (1/EI)·[22,5·x² − 5·x³ + 0,3125·x⁴], x = 0'dan 6'ya
θ_A = (22,5·36 − 5·216 + 0,3125·1.296)/EI = (810 − 1080 + 405)/EI = 135/EI

θ_A = 135/40.000 = 0,003375 rad ≈ 0,19°. Formülle kontrol: q·L³/(24·EI) = 15·216/(24·40.000) = 0,003375 rad.

**Yorum.** Sehim açıklığın yaklaşık 1/950'sidir (6.000/6,33 ≈ 948). Mesnetteki dönme, kiriş ucunun sabit mafsallı mesnette serbestçe döndüğünü gösterir; ankastre mesnette bu dönme sıfır olurdu ve sehim de çok küçülürdü. Ötelemeyi aradığında birim kuvvet, dönmeyi aradığında birim moment koyduğuna dikkat et.

**Maxwell kontrolü.** Aynı kirişte iki noktayı karşılaştıralım: 1,5 m ve 3 m. Orta noktaya (3 m) 1 kN koyunca 1,5 m'deki sehim ile 1,5 m'deki noktaya 1 kN koyunca 3 m'deki sehim eşit olmalıdır. Basit kirişte A'dan a uzaklığındaki P yükü için x ≤ a bölgesindeki sehim P·b·x·(L² − b² − x²)/(6·L·EI) ile bulunur (b = L − a). İlk durumda 1·3·1,5·(36 − 9 − 2,25)/(6·6·40.000) = 111,375/1.440.000 = 7,73·10⁻⁵ m çıkar. İkinci durumda ölçüm noktası yükün sağında kaldığı için formülü B ucundan ölçerek uygularız: yük B'den 4,5 m, nokta B'den 3 m uzaktadır ve b = 1,5 m olur: 1·1,5·3·(36 − 2,25 − 9)/1.440.000 = 7,73·10⁻⁵ m. İki sehim de 0,077 mm'dir; yani δij = δji.

## Problem 2: İki açıklıklı sürekli kiriş ve mesnet çökmesi

**Verilenler.** Birbirine eşit iki açıklığı (L = 6 m) olan ABC kirişi A'da sabit mafsallı, B ve C'de kayıcı mesnetlere oturur. Bütün boyunca q = 20 kN/m düzgün yük etkir. EI = 30.000 kN·m² sabittir.

**İstenen.** Mesnet tepkileri, B'deki moment, açıklıktaki en büyük moment. Sonra B mesnedi 12 mm çökerse sonuçların nasıl değiştiği.

**Çözüm.** Dört tepki, üç denge denklemi: sistem bir kez hiperstatiktir. Fazla bilinmeyen olarak B'nin düşey tepkisini seçeriz (X1) ve B mesnedini kaldırırız. Ana sistem, 12 m açıklıklı basit kiriştir.

Yük altında ana sistemde B'nin sehimi: δ10 = 5·q·(2·L)⁴/(384·EI) = 5·20·20.736/(384·30.000) = 2.073.600/11.520.000 = 0,18 m (aşağı). B'ye 1 kN yukarı kuvvet konursa B'nin yukarı yer değiştirmesi: δ11 = (2·L)³/(48·EI) = 1.728/(48·30.000) = 0,0012 m/kN. Sistem hiperstatik olduğundan B'de çökme olmadığını söyleyen uygunluk denklemi şudur:

δ10 − X1·δ11 = 0, X1 = 0,18/0,0012 = 150 kN.

Dolayısıyla R_B = 150 kN. Düşey denge ve simetriden R_A = R_C = (240 − 150)/2 = 45 kN. B'deki moment: M_B = 45·6 − 20·6²/2 = 270 − 360 = −90 kN·m (üst lifler gerilir). Açıklıkta kesme kuvvetinin sıfır olduğu yer x = 45/20 = 2,25 m'dir; orada M = 45·2,25 − 10·2,25² = 101,25 − 50,63 = +50,63 kN·m.

Şimdi B mesnedi 12 mm = 0,012 m çöksün. Uygunluk denkleminin sağ tarafına çökme gelir: δ10 − X1·δ11 = 0,012, X1 = (0,18 − 0,012)/0,0012 = 140 kN. R_A = R_C = (240 − 140)/2 = 50 kN, M_B = 50·6 − 360 = −60 kN·m, açıklık ortası için x = 50/20 = 2,5 m ve M = 125 − 62,5 = +62,5 kN·m.

Yalnızca çökmeyi görmek için yükü sıfır alalım: δ10 = 0 ve X1 = −0,012/0,0012 = −10 kN. Kiriş, mesnetle bağlı kaldığı sürece B'den aşağı çekilir; A ve C'de 5 kN'luk yukarı tepki oluşur ve M_B = +30 kN·m çıkar. Yük olmadığı hâlde moment vardır.

**Yorum.** 12 mm'lik çökme, B'deki tepkiyi 10 kN azaltmış, B momentini 90'dan 60 kN·m'ye düşürmüş, açıklık momentini ise 50,6'dan 62,5 kN·m'ye çıkarmıştır. Yani çökme bir yerde yükü azaltır, başka yerde artırır. Dağılımın nasıl değiştiğini kestirmek, hiperstatik sistemde zemin hareketi riskini değerlendirirken işe yarar.

İzostatik bir kirişte aynı çökme tepkileri ve momentleri hiç değiştirmezdi. Moment ile eğrilik arasındaki bağ yüzünden, kiriş ne kadar rijitse aynı çökmeden doğan moment de o kadar büyür: EI iki katına çıksa 10 kN'luk fark 20 kN olurdu.

## Problem 3: Etki çizgisiyle köprü kirişinde en büyük moment

**Verilenler.** Açıklığı 20 m olan basit mesnetli köprü kirişinin A mesnedinden 8 m uzaktaki C kesiti inceleniyor. Üzerinden iki akslı bir taşıt geçiyor: ön aks 60 kN, arka aks 120 kN, aks aralığı 4 m. Bunlara ek olarak boyunca q = 8 kN/m şerit yükü kabul ediliyor. Şerit yükü taşıtla çakışsa da aynı anda etkir; dinamik etki ve yük katsayıları hesaba katılmıyor.

**İstenen.** C kesitindeki en büyük eğilme momenti.

**Çözüm.** A'dan x uzaklıktaki bir birim yükün C kesitinde yarattığı momentin etki çizgisi: x ≤ 8 m için 0,6·x, x ≥ 8 m için 0,4·(20 − x). C'nin altındaki en büyük ordinat 8·12/20 = 4,8 m'dir.

Taşıtın en elverişsiz konumu için en ağır aksı en büyük ordinatın altına koyarız. Arka aks (120 kN) x = 8 m'de, ön aks (60 kN) 4 m ilerisinde, x = 12 m'dedir; ön aksın ordinatı 0,4·(20 − 12) = 3,2 m olur:

M_taşıt = 120·4,8 + 60·3,2 = 576 + 192 = 768 kN·m.

Karşılaştırmak için öbür yerleşimlere bakalım. Ön aks C'nin 4 m gerisinde (x = 4 m) olursa ordinat 0,6·4 = 2,4 m ve M = 576 + 144 = 720 kN·m. Hafif aksı C'nin altına, ağır aksı 4 m ileriye koyarsak 60·4,8 + 120·3,2 = 288 + 384 = 672 kN·m. Taşıtı 0,5 m öteye kaydırmak da (120 kN x = 7,5 m'de) 120·4,5 + 60·3,4 = 744 kN·m verir. En büyük değer 768 kN·m'dir.

Şerit yükü için etki çizgisinin bütün alanı pozitif olduğundan yük bütün açıklığa konur. Alan = 0,5·20·4,8 = 48 m², M_şerit = 8·48 = 384 kN·m.

Toplam: M_max = 768 + 384 = 1.152 kN·m.

**Yorum.** Taşıtın tek başına yarattığı moment, şerit yükününkinin iki katıdır. Etki çizgisi sayesinde taşıtın her konumunu tek tek denemek yerine, ağır aksın nereye gelmesi gerektiğini baştan bildik; öbür konumlar yalnızca doğrulama için denendi. Aynı çizgi, başka bir taşıt ya da başka bir yük düzeni için de kullanılabilir; yalnızca ordinatlarla çarpılan değerler değişir.

**Kesme kuvveti için ek sorgu.** Aynı kirişte C kesitindeki en büyük pozitif kesme kuvvetini bulalım. A'dan x uzaklığındaki birim yükün C'de yarattığı kesme kuvveti, x < 8 m için −x/20, x > 8 m için 1 − x/20'dir; C'nin hemen sağında ordinat 0,6, hemen solunda −0,4'tür ve aradaki sıçrama 1'dir. En büyük pozitif değer için yükler C'nin sağına konur: ağır aks hemen sağda (ordinat 0,6), hafif aks 4 m ilerisinde, x = 12 m'de (ordinat 1 − 12/20 = 0,4). V_taşıt = 120·0,6 + 60·0,4 = 72 + 24 = 96 kN. Hafif aksı öne, ağır aksı arkaya alırsak 60·0,6 + 120·0,4 = 84 kN çıkar; yani daha azdır. Şerit yükü yalnızca etki çizgisinin pozitif kısmına, x = 8 ile 20 m arasına konur. Alan 0,5·12·0,6 = 3,6 m'dir ve V_şerit = 8·3,6 = 28,8 kN olur. Toplam: V_max = 96 + 28,8 = 124,8 kN.
