---
dal: zemin
tur: cozumlu-ornek
baslik: Faz ilişkileri, zemin sınıflandırma ve efektif gerilme: üç çözümlü problem
dil: tr
---

# Faz ilişkileri, zemin sınıflandırma ve efektif gerilme

Aşağıdaki üç problemde suyun birim hacim ağırlığı γw = 9,81 kN/m³ alınmıştır. Ara sonuçlar yuvarlanarak yazılmış, hesap yuvarlanmamış değerlerle yürütülmüştür.

## Problem 1: Bir kum numunesinin faz ilişkileri

**Verilenler.** Bir sondaj çukurundan, hacmi 500 cm³ olan kesici halkayla bir kum numunesi alınmıştır. Numunenin doğal kütlesi 975 g, 105 °C'de etüvde kurutulduktan sonraki kütlesi 820 g'dır. Dane özgül ağırlığı Gs = 2,68'dir. Aynı kumun laboratuvarda belirlenen en gevşek ve en sıkı hâlleri için boşluk oranları emax = 0,82 ve emin = 0,46'dır.

**İstenen.** Numunenin su muhtevası, boşluk oranı, porozitesi, doygunluk derecesi, doğal ve kuru birim hacim ağırlığı ile rölatif sıkılığı. Ayrıca numune tam doygun olsaydı su muhtevası ve doygun birim hacim ağırlığı ne olurdu?

**Çözüm.** Suyun kütlesi, aradaki farktır: Ww = 975 − 820 = 155 g; bu, 155 cm³ su demektir. Su muhtevası kuru kütleye oranlanır: w = 155/820 = 0,189, yani %18,9.

Katı hacmi, kuru kütlenin Gs ile suyun yoğunluğunun çarpımına bölünmesiyle bulunur: Vs = 820/2,68 = 306,0 cm³. Boşluk hacmi toplamdan çıkarılır: Vv = 500 − 306,0 = 194,0 cm³. Buradan e = Vv/Vs = 194,0/306,0 = 0,634 ve n = Vv/V = 194,0/500 = 0,388 bulunur. Doygunluk derecesi S = Vw/Vv = 155/194,0 = 0,799, yani %79,9'dur. Kontrol: S·e = 0,799·0,634 = 0,507 ve w·Gs = 0,189·2,68 = 0,507; iki değer birbirini tutuyor.

Birim hacim ağırlıklar: γ = (975/500)·9,81 = 1,95·9,81 = 19,13 kN/m³ ve γd = (820/500)·9,81 = 1,64·9,81 = 16,09 kN/m³. İkinci değeri formülle de doğrulayalım: γd = Gs·γw/(1 + e) = 2,68·9,81/1,634 = 16,09 kN/m³. İki yol aynı sonucu veriyor.

Rölatif sıkılık: Dr = (emax − e)/(emax − emin) = (0,82 − 0,634)/(0,82 − 0,46) = 0,186/0,36 = 0,517, yani yaklaşık %52'dir.

Tam doygun hâl için S = 1 alınır. w = e/Gs = 0,634/2,68 = 0,237, yani %23,7 olur. γsat = (Gs + e)·γw/(1 + e) = (2,68 + 0,634)·9,81/1,634 = 19,90 kN/m³'tür. Efektif birim hacim ağırlık γ' = 19,90 − 9,81 = 10,09 kN/m³'tür.

Bir de şunu soralım: bu kumdan yapılmış 1 m³'lük bir dolgunun kuru birim hacim ağırlığı sabit kalacak, su muhtevası ise %22'ye çıkarılacaktır; ne kadar su eklenmelidir? 1 m³ zeminin kuru kütlesi 16,09/9,81 = 1,64 t'tur. Su muhtevasındaki artış 0,22 − 0,189 = 0,031'dir; eklenecek su 0,031·1.640 = 50,8 kg, yani yaklaşık 51 litredir. Yeni doygunluk derecesi S = w·Gs/e = 0,22·2,68/0,634 = 0,93 olur. Hedef %25 olsaydı hesap anlamsız kalırdı, çünkü e = 0,634 olan bir zemine en çok %23,7 su sığar; fazlası ancak zeminin hacmini şişirmekle mümkündür ve kum için gerçekçi değildir.

**Yorum.** Doygunluk derecesi %80 olduğundan numune büyük olasılıkla yeraltı suyunun üstündeki nemli bölgeden alınmıştır. Rölatif sıkılık %35 ile %65 arasında kaldığı için kum orta sıkıdır. Doygunlaşmak doğal birim hacim ağırlığı yalnızca yaklaşık %4 artırır (19,13'ten 19,90'a); asıl fark, suyun altında efektif birim hacim ağırlığın 10 kN/m³ civarına inmesidir. Aynı kumun sürtünme açısı su muhtevasından hemen hiç etkilenmez; ama yeraltı suyu yükselince efektif gerilmeler azalacağı için direnç düşer.

## Problem 2: Beş zeminin sınıflandırılması

**Verilenler.** Beş numunenin sonuçları şöyledir.

Numune A: 0,075 mm'lik elekten geçen %68; LL = 48, PL = 24.
Numune B: 0,075 mm'lik elekten geçen %8; 4,75 mm'lik elekte kalan, toplamın %30'u; D10 = 0,12 mm, D30 = 0,45 mm, D60 = 1,3 mm; ince kısmın plastisite indisi 3.
Numune C: 0,075 mm'lik elekten geçen %91; LL = 72, PL = 28.
Numune D: 0,075 mm'lik elekten geçen %3; 4,75 mm'lik elekte kalan, toplamın %72'si; D10 = 2,5 mm, D30 = 6 mm, D60 = 14 mm.
Numune E: 0,075 mm'lik elekten geçen %74; LL = 35, PL = 27.

**İstenen.** Beş numune için de grup sembolü.

**Çözüm.** A numunesinde geçen oran %50'den fazla olduğu için ince daneli bir zemindir. LL = 48 < 50 olduğundan plastisite düşüktür (L). PI = 48 − 24 = 24'tür. A çizgisinin LL = 48'deki değeri 0,73·(48 − 20) = 20,4'tür; PI = 24 bu değerin üstünde kaldığı için zemin kildir. Sembol: CL.

B numunesinde geçen oran %8'dir, kaba daneli bir zemindir. Kaba kısım toplamın %92'sidir ve bunun 30/92 = %32,6'sı 4,75 mm'lik elekte kalmıştır; yarıdan az olduğu için zemin kumdur (S). İnce dane oranı %5 ile %12 arasında kaldığından çift sembol gerekir. Derecelenme için Cu = D60/D10 = 1,3/0,12 = 10,8 ve Cc = D30²/(D10·D60) = 0,45²/(0,12·1,3) = 0,2025/0,156 = 1,30 hesaplanır. Cu ≥ 6 ve 1 ≤ Cc ≤ 3 koşulları sağlandığından kum iyi derecelenmiştir (W). İnce kısım PI = 3 (< 4) olduğundan siltlidir (M). Sembol: SW-SM.

C numunesinde geçen oran %91'dir; zemin ince danelidir. LL = 72 > 50 olduğundan plastisite yüksektir (H). PI = 72 − 28 = 44'tür. A çizgisinin LL = 72'deki değeri 0,73·(72 − 20) = 38,0'dir; PI = 44 bunun üstündedir, zemin kildir. Sembol: CH.

D numunesinde geçen oran %3'tür; zemin kaba daneli ve kaba kısım toplamın %97'sidir. Bunun 72/97 = %74'ü 4,75 mm'lik elekte kaldığı için yarıdan fazlası çakıldır (G). İnce dane oranı %5'in altında olduğundan çift sembol gerekmez, derecelenmeye bakılır: Cu = 14/2,5 = 5,6 ve Cc = 6²/(2,5·14) = 36/35 = 1,03. Çakılda Cu ≥ 4 ve 1 ≤ Cc ≤ 3 aranır, ikisi de sağlanmıştır. Sembol: GW. Aynı Cu değeri bir kumda bulunsaydı eşik 6 olduğundan sembol SP çıkardı; çakıl için eşiğin 4 olması burada belirleyicidir.

E numunesinde geçen oran %74 olduğundan zemin ince danelidir. LL = 35 < 50 olduğu için plastisite düşüktür (L). PI = 35 − 27 = 8'dir. A çizgisinin LL = 35'teki değeri 0,73·(35 − 20) = 10,95'tir; PI = 8 bunun altında kaldığından zemin siltir. PI = 8 olduğundan zemin, PI'nin 4 ile 7 arasında kaldığı CL-ML bandının dışındadır; nokta A çizgisinin altında kaldığı için silttir. Sembol: ML.

**Yorum.** A ve C killeri aynı kartın iki ayrı yerinde durur. CL sınıfındaki A numunesi düşük plastisiteli, kohezyonlu bir kildir ve uygun su muhtevasında yeterince sıkıştırıldığında dolgu için kullanılabilir. CH ise yüksek plastisitesiyle şişme ve büzülme tehlikesi taşır; taşıma gücü ve oturma hesaplarında dikkatle ele alınır. B numunesi iyi derecelenmiş siltli kumdur: iri ve ince daneleri dengeli karışmıştır, sıkıştırıldığında yüksek yoğunluğa ulaşır ve kohezyon taşımaz; dayanımı efektif gerilmeyle artan sürtünmeye dayanır. D numunesi iyi derecelenmiş çakıldır; geçirimli olduğu için drenaj tabakalarında kullanılabilir, filtre olarak uygunluğu ise koruyacağı zeminin dane dağılımına bağlıdır. E numunesi ise siltir: kil kadar plastik değildir ama suya duyarlıdır, ıslandığında dayanımını kolayca yitirir ve yeterince drenajı olmayan bir dolguda sorun çıkarır.

## Problem 3: Katmanlı bir zeminde efektif gerilme

**Verilenler.** Bir sahada zemin kesiti şöyledir: 0 ile 2,0 m arasında kum, yeraltı suyunun üstünde, γ = 17,5 kN/m³; 2,0 ile 6,0 m arasında aynı kum, suyun altında, γsat = 19,5 kN/m³; 6,0 ile 11,0 m arasında kil, γsat = 18,2 kN/m³. Yeraltı suyu seviyesi yüzeyin 2,0 m altındadır. Kil normal konsolidedir; e0 = 0,90 ve Cc = 0,30'dur (bu iki değer yalnızca sondaki ek soruda kullanılacaktır).

**İstenen.** z = 2,0 m, 6,0 m ve 11,0 m derinliklerde toplam gerilme, boşluk suyu basıncı ve efektif gerilme. Ardından yeraltı suyunun yüzeye kadar yükselmesi hâlinde (bütün kum γsat = 19,5 kN/m³ alınacak) efektif gerilmelerin değişimi.

**Çözüm.** Toplam gerilme, üstteki tabakaların kalınlıkla birim hacim ağırlık çarpımlarının toplamıdır.

z = 2,0 m: σ = 2,0·17,5 = 35,0 kPa. Su seviyesindedir, u = 0, σ' = 35,0 kPa.

z = 6,0 m: σ = 35,0 + 4,0·19,5 = 113,0 kPa. u = 4,0·9,81 = 39,24 kPa. σ' = 113,0 − 39,24 = 73,76 kPa.

z = 11,0 m: σ = 113,0 + 5,0·18,2 = 204,0 kPa. u = 9,0·9,81 = 88,29 kPa. σ' = 204,0 − 88,29 = 115,71 kPa.

Yeraltı suyu yüzeye çıkarsa bütün kum doygun olur.

z = 2,0 m: σ = 2,0·19,5 = 39,0 kPa; u = 2,0·9,81 = 19,62 kPa; σ' = 19,38 kPa.

z = 6,0 m: σ = 6,0·19,5 = 117,0 kPa; u = 6,0·9,81 = 58,86 kPa; σ' = 58,14 kPa.

z = 11,0 m: σ = 117,0 + 5,0·18,2 = 208,0 kPa; u = 11,0·9,81 = 107,91 kPa; σ' = 100,09 kPa.

Değişim: 2,0 m'de 19,38 − 35,0 = −15,62 kPa; 6,0 m'de 58,14 − 73,76 = −15,62 kPa; 11,0 m'de 100,09 − 115,71 = −15,62 kPa.

Ters yöndeki durumu da inceleyelim: pompajla yeraltı suyu 1,0 m düşürülsün, seviye 3,0 m derinliğe insin; 0 ile 3,0 m arasındaki kum γ = 17,5 kN/m³ ile hesaplanacaktır. z = 6,0 m'de σ = 3,0·17,5 + 3,0·19,5 = 111,0 kPa, u = 3,0·9,81 = 29,43 kPa, σ' = 81,57 kPa olur. z = 11,0 m'de σ = 111,0 + 5,0·18,2 = 202,0 kPa, u = 8,0·9,81 = 78,48 kPa, σ' = 123,52 kPa bulunur. Efektif gerilme her derinlikte 7,81 kPa artmıştır: boşluk suyu basıncı 9,81 kPa azalmış, toplam gerilme ise kumun bir metresi suyun üstüne çıktığı için 2,0 kPa azalmıştır. Kil tabakasının ortasında (z = 8,5 m) efektif gerilme 94,74 kPa'dan 102,55 kPa'ya çıkar. Verilen e0 ve Cc ile Sc = 0,30·5,0/(1 + 0,90)·log10(102,55/94,74) = 0,789·0,0344 = 0,027 m, yani yaklaşık 27 mm oturma gelişir.

**Yorum.** Su 2 m yükseldiğinde her derinlikte efektif gerilme aynı miktarda, 15,62 kPa azalmıştır; bunu şöyle okumak mümkündür: boşluk suyu basıncı 2·9,81 = 19,62 kPa artmış, toplam gerilme ise kumun doygun hâle geçmesiyle 2·(19,5 − 17,5) = 4,0 kPa artmıştır. Toplam gerilme yalnızca 4 kPa artarken 6 m derinlikte efektif gerilmenin yaklaşık beşte biri (%21) kaybolmuştur. Bu, bir temelin taşıma gücünü düşürür, kayma direncini azaltır ve şev gibi yapıların güvenlik sayısını küçültür. Kil tabakasının tabanında (11 m) efektif gerilme 115,71 kPa'dan 100,09 kPa'ya inmiştir; bu kil bir konsolidasyon ya da kayma direnci hesabında kullanılsaydı, su seviyesinin yeri sonucu belirgin biçimde değiştirirdi. Tersine, yeraltı suyunu yalnızca bir metre düşürmek bile efektif gerilmeyi artırır ve beş metrelik bir kil tabakasında yaklaşık 27 mm oturma doğurur; geniş bir alanda uzun süre sürdürülen pompaj, çevredeki yapıların temellerinde oturmaya yol açabilir.
