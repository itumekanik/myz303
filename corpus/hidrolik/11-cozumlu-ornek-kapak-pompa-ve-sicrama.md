---
dal: hidrolik
tur: cozumlu-ornek
baslik: Kapak, pompa ve hidrolik sıçrama: üç çözümlü problem
dil: tr
---

# Kapak, pompa ve hidrolik sıçrama: üç çözümlü problem

Bu problemlerde g = 9,81 m/s² ve suyun özgül ağırlığı γ = 9,81 kN/m³ alınmıştır. Su 20 °C'dedir; kinematik viskozitesi 1,0 × 10⁻⁶ m²/s'dir. Basınçlar, aksi söylenmedikçe gösterge basıncıdır.

## Problem 1: Dikdörtgen kapağa etkiyen hidrostatik kuvvet

**Verilenler.** Bir su deposunun yan duvarındaki düşey, dikdörtgen kapağın genişliği b = 3,0 m, yüksekliği h = 2,0 m'dir. Kapağın üst kenarı serbest su yüzünün 1,5 m altındadır. Kapak alt kenarındaki menteşeye bağlıdır ve üst kenarına uygulanan yatay bir P kuvvetiyle kapalı tutulur. Kapağın dışı atmosfere açıktır.

**İstenen.** (a) Suyun kapağa uyguladığı bileşke kuvvet. (b) Bileşkenin etki noktası. (c) Kapağı kapalı tutmak için gereken P.

**Çözüm.** (a) Ağırlık merkezinin derinliği y_c = 1,5 + 2,0/2 = 2,5 m, alan A = 3,0 × 2,0 = 6,0 m²'dir. Dışarısı atmosfer olduğundan kuvveti gösterge basıncı belirler:

F = γ·y_c·A = 9,81 × 2,5 × 6,0 = 147,2 kN

(b) Alanın ağırlık merkezinden geçen yatay eksene göre atalet momenti I_c = b·h³/12 = 3,0 × 2,0³/12 = 2,0 m⁴'tür. Etki noktasının su yüzünden derinliği:

y_p = y_c + I_c/(y_c·A) = 2,5 + 2,0/(2,5 × 6,0) = 2,5 + 0,133 = 2,633 m

Kapağın alt kenarı 3,5 m derinliktedir; bileşke menteşenin 3,5 − 2,633 = 0,867 m üstünden geçer.

Kontrol için basınç dağılımını iki parçaya ayıralım. Üst kenarda basınç 9,81 × 1,5 = 14,7 kPa, alt kenarda 9,81 × 3,5 = 34,3 kPa'dır. Basıncın 14,7 kPa'lık düzgün kısmı 14,715 × 6,0 = 88,3 kN verir ve menteşenin 1,0 m üstünden etkir. Üçgen kısmın kuvveti 0,5 × (34,335 − 14,715) × 6,0 = 58,9 kN'dur ve yüksekliğin üçte birinden, menteşenin 0,667 m üstünden geçer. Toplam 88,3 + 58,9 = 147,2 kN'dur. Menteşe etrafındaki momentlerin toplamı 88,29 × 1,0 + 58,86 × 0,667 = 127,5 kN·m; bunu bileşkeye bölersek 127,5/147,2 = 0,867 m kolu buluruz. İki yol aynı sonucu verdi.

(c) Menteşe etrafında moment dengesi: P × 2,0 = 127,5, buradan P = 63,8 kN.

**Yorum.** Bileşke, ağırlık merkezinin yalnızca 13 cm altından geçiyor. Kapağın üst kenarı su yüzünde olsaydı bu fark h/6 = 33 cm olurdu; derine indikçe basınç dağılımı düzgünleşir ve etki noktası ağırlık merkezine yaklaşır. Destek kuvveti, kapağa etkiyen toplam kuvvetin yalnızca yüzde 43'ü kadardır; kalan 83,4 kN menteşeye gider. Kapağı 1,5 m yerine 4,5 m derine yerleştirseydik y_c = 5,5 m olur ve kuvvet 9,81 × 5,5 × 6,0 = 323,7 kN'a, yani yaklaşık 2,2 katına çıkardı. Basınç derinlikle doğrusal arttığı için kuvvet de ağırlık merkezinin derinliğiyle doğrusal artar.

## Problem 2: Pompanın işletme noktası, gücü ve emme koşulu

**Verilenler.** Bir terfi hattında iki su yüzü arasındaki statik yük Hs = 24 m'dir. Hat tek çaplıdır: iç çap D = 250 mm, emme hattı dâhil toplam uzunluk L = 700 m, eşdeğer pürüzlülük ε = 0,10 mm. Yersel kayıp katsayılarının toplamı ΣK = 6,9'dur; bunun 2,8'i emme hattındaki süzgeç ve dirsekten gelir. Emme hattının uzunluğu 15 m, pompa ekseni emme kuyusundaki su yüzünün z_s = 2,5 m üstündedir. Üreticinin pompa eğrisi H = 45 − 0,0030·Q² ile temsil edilir (Q L/s, H m). Verim 65, 70 ve 75 L/s'de yüzde 76, 79 ve 80'dir (en iyi verim noktası 75 L/s'dedir); pompanın istediği NPSHr aynı debilerde 3,4, 3,7 ve 4,1 m'dir. İstasyon denizden yaklaşık 1000 m yüksekte, atmosfer basıncı 90 kPa'dır; 20 °C'de suyun buhar basıncı 2,34 kPa'dır.

**İstenen.** (a) İşletme noktası. (b) Mil gücü. (c) NPSHa ve kavitasyon denetimi; kuyuda su düzeyi 2,0 m düşerse durum.

**Çözüm.** (a) Boru kesit alanı A = π·0,25²/4 = 0,04909 m²'dir. Boru hattının istediği yük, Darcy–Weisbach denklemiyle:

H_sis = Hs + (f·L/D + ΣK)·V²/(2g)

Debi değiştikçe V² ile birlikte, Reynolds sayısı üzerinden f de değiştiği için denemeyle ilerleriz. Q = 70 L/s için V = 0,070/0,04909 = 1,426 m/s ve V²/(2g) = 0,1037 m'dir; Reynolds sayısı Re = 1,426 × 0,25/(1,0 × 10⁻⁶) = 3,57 × 10⁵, bağıl pürüzlülük ε/D = 0,0004'tür. Swamee–Jain bağıntısından f = 0,0175 çıkar. Borudaki f·L/D = 0,0175 × 2800 = 49,0 olur ve H_sis = 24 + (49,0 + 6,9) × 0,1037 = 29,8 m bulunur; pompa eğrisi aynı debide 45 − 0,0030 × 4900 = 30,3 m verir. Pompa, hattın istediğinden 0,5 m fazla yük sağlıyor; debi biraz artabilir. Q = 72 L/s için aynı yolla H_sis = 30,1 m, pompa 29,4 m bulunur; artık hat daha fazlasını istiyor. İki değer arasında doğrusal ara değerle Q = 70 + 2 × 0,5/1,2 ≈ 70,8 L/s, yani yaklaşık 71 L/s elde edilir. Kontrol: Q = 71 L/s için V = 1,446 m/s, V²/(2g) = 0,1066 m, Re = 3,6 × 10⁵, f = 0,01748. Sürtünme kaybı 0,01748 × 2800 × 0,1066 = 5,22 m, yersel kayıp 6,9 × 0,1066 = 0,74 m'dir; hat 24 + 5,22 + 0,74 = 29,96 m ister, pompa 45 − 0,0030 × 71² = 29,88 m verir. İşletme noktası Q ≈ 71 L/s, H ≈ 29,9 m'dir.

Re = 3,6 × 10⁵ ve ε/D = 0,0004 ile akım Moody diyagramının geçiş bölgesindedir: f hem Reynolds sayısına hem de pürüzlülüğe bağlıdır ve bu yüzden her denemede yeniden hesaplanır.

(b) Verim, 70 ve 75 L/s arasında ara değerle 71 L/s'de yüzde 79'dur. Suya aktarılan güç γ·Q·H = 9,81 × 0,071 × 29,9 = 20,8 kW'tır. Mil gücü P = 20,8/0,79 = 26,4 kW olur. Motor, bu değerin üzerinde bir güçle seçilir.

(c) Emme hattında V = 1,446 m/s'dir. Süzgeç ve dirsek dâhil kayıp:

h_f,emme = (f·L_e/D + ΣK_e)·V²/(2g) = (0,01748 × 15/0,25 + 2,8) × 0,1066 = (1,05 + 2,8) × 0,1066 = 0,41 m

NPSHa = (p_atm − p_b)/γ − z_s − h_f,emme = (90 − 2,34)/9,81 − 2,5 − 0,41 = 8,94 − 2,5 − 0,41 = 6,03 m

NPSHr, 70 ve 75 L/s değerleri arasında ara değerle 71 L/s'de 3,8 m olur; 2,2 m'lik bir pay kalır ve pompa kavitasyona girmez. Kuyuda su düzeyi 2,0 m düşerse z_s = 4,5 m olur ve NPSHa = 8,94 − 4,5 − 0,41 = 4,03 m'ye iner. Pay 0,2 m'ye düşer; böyle bir payla pompa kavitasyon sınırında çalışır.

**Yorum.** İşletme noktası en iyi verim noktasının yüzde 95'indedir (71/75), yani pompa tercih edilen bölgededir. Yersel kayıplar toplam kaybın yaklaşık yüzde 12'sini oluşturuyor; 700 m'lik bir hatta küçük olsalar da atılacak kadar değiller. Boru hattı yaşlanıp eşdeğer pürüzlülük 0,10 mm'den 0,40 mm'ye çıkarsa Reynolds sayısı değişmese de f yaklaşık yüzde 30 artar; sistem eğrisi dikleşir ve işletme noktası sola kayar. Asıl ders (c) şıkkından çıkıyor: pompa, seçildiği günkü işletme noktasında kavitasyona girmiyor, ama kuyu seviyesi 2 m düştüğünde sınırda kalıyor. Böyle bir pompa için kuyu seviyesine bir alt sınır konur ve seviye bu sınıra inince pompa durdurulur. Emme borusunu kısaltmak ya da süzgecin K değerini küçültmek de payı biraz artırır.

## Problem 3: Dolusavak ayağında hidrolik sıçrama

**Verilenler.** Bir dolusavağın ayağında, yatay ve dikdörtgen bir beton havuz bulunmaktadır. Havuz genişliği b = 10 m, debi Q = 80 m³/s, yani birim genişlik debisi q = 8,0 m²/s'dir. Havuz tabanına göre hazne su yüzü 12,0 m yüksekliktedir ve savak yüzeyindeki kayıplar ihmal edilecektir. Havuzun mansabında aynı genişlikte dikdörtgen bir kanal uzanır: taban eğimi S0 = 0,0016, Manning katsayısı n = 0,030. Kanalın tabanı havuz tabanıyla aynı kottadır.

**İstenen.** (a) Havuzun başındaki derinlik, hız ve Froude sayısı. (b) Eşlenik derinlik, sıçramadaki enerji kaybı ve gücü. (c) Mansap kanalındaki normal derinlik ve sıçramanın yeri. (d) Sıçramayı havuzda tutmak için havuz tabanının ne kadar alçaltılması gerektiği.

**Çözüm.** (a) q²/(2g) = 64/19,62 = 3,262 m³'tür. Havuz tabanına göre özgül enerji E = y1 + 3,262/y1² = 12,0 m denklemini denemeyle çözeriz. y1 = 0,50 için E = 13,55 m (fazla), y1 = 0,55 için 11,33 m (az), y1 = 0,533 için 0,533 + 11,48 = 12,01 m. Derinlik y1 = 0,533 m ve hız V1 = 8,0/0,533 = 15,0 m/s olur; havuza giren akımın Froude sayısı:

Fr1 = 15,0/√(9,81 × 0,533) = 15,0/2,287 = 6,56

(b) Eşlenik derinlik: y2 = (y1/2)·(√(1 + 8·Fr1²) − 1) = 0,2665 × (√(1 + 8 × 43,1) − 1) = 0,2665 × (18,60 − 1) = 4,69 m. Sıçramadan sonra hız 8,0/4,69 = 1,71 m/s, Froude sayısı Fr2 = 1,71/√(9,81 × 4,69) = 0,25'tir; sel rejimi yerini nehir rejimine bırakmıştır. Enerji kaybı:

ΔE = (y2 − y1)³/(4·y1·y2) = (4,157)³/(4 × 0,533 × 4,69) = 71,8/10,0 = 7,18 m

Kaybın payı 7,18/12,0 = yüzde 60'tır. Sönümlenen güç N = γ·Q·ΔE = 9,81 × 80 × 7,18 = 5.635 kW, yani yaklaşık 5,6 MW'tır.

(c) Mansap kanalında akım düzenli kabul edilirse Manning denklemi Q·n/√S0 = A·R^(2/3) biçiminde yazılır ve sağ taraf 80 × 0,030/0,04 = 60 olur. Dikdörtgen kesitte A·R^(2/3), y = 3,5 m için A = 35 m², P = 17,0 m, R = 2,059 m, R^(2/3) = 1,619 ve A·R^(2/3) = 56,7; y = 3,7 m için A = 37 m², P = 17,4 m, R = 2,126 m, R^(2/3) = 1,654 ve A·R^(2/3) = 61,2'dir. Doğrusal ara değerle normal derinlik y_n ≈ 3,65 m bulunur. Hız 8,0/3,65 = 2,19 m/s ve Froude sayısı 2,19/√(9,81 × 3,65) = 0,37'dir; Froude sayısı birden küçük olduğundan mansaptaki normal akım nehir rejimindedir. n = 0,035 alınsaydı normal derinlik 4,08 m çıkardı; n'deki belirsizlik mansap derinliğini yarım metre kadar oynatır.

Sıçramanın havuzda kalması için mansap derinliğinin eşlenik derinlik y2 = 4,69 m'ye yetmesi gerekir. Mansap kanalındaki normal derinlik 3,65 m'dir, yani eksiktir. Sel rejimindeki akım havuzu terk eder, kanal boyunca ilerler ve nehir rejimindeki mansap akımına, kendi eşlenik derinliğinin mansap derinliğine eşit olduğu yerde sıçrayarak kavuşur; kanal tabanı bu hıza dayanacak biçimde korunmamışsa taban oyulur.

(d) Havuz tabanını Δz kadar alçaltırsak toplam özgül enerji 12,0 + Δz olur ve mansap derinliği 3,65 + Δz olarak havuza iner. Δz = 1,0 m deneyelim: y1 + 3,262/y1² = 13,0 denkleminin çözümü y1 = 0,511 m, V1 = 15,7 m/s, Fr1 = 6,99 ve y2 = 0,2555 × (√(1 + 8 × 48,9) − 1) = 4,80 m'dir. Eldeki derinlik 4,65 m, yani gereken değerin yüzde 97'si; yetmiyor. Δz = 1,5 m için E = 13,5 m, y1 = 0,501 m, Fr1 = 7,20 ve y2 = 4,86 m çıkar; eldeki derinlik 5,15 m ve oran 1,06'dır. Sıçrama havuzda kalır, hafifçe batık olur. Kayıp ΔE = 4,36³/(4 × 0,501 × 4,86) = 8,5 m, yani giriş enerjisinin yüzde 63'ü; sönümlenen güç 9,81 × 80 × 8,5 ≈ 6,7 MW'tır. Sıçramanın boyu yaklaşık 6·y2 ≈ 29 m alınırsa havuz da bu uzunlukta yapılır.

**Yorum.** Alçaltılmış havuzda tabana yaklaşık 16 m/s hızla inen suyun enerjisinin yüzde 63'ü, yaklaşık 29 m'lik bir beton havuzda ısıya dönüyor; bu, birkaç megavatlık bir güçtür. Sıçrama bir kusur değil, aracın kendisidir; tasarımın işi, onu doğru yerde ve doğru derinlikte tutmaktır. Mansap derinliği sıçramanın istediğinden az olunca sel rejimindeki akım, nehir rejimindeki mansap akımıyla havuzun dışında buluşuyor ve sıçrama orada oluyor. Mansap kanalının Manning katsayısı normal derinliği doğrudan belirlediğinden, havuz tabanının ne kadar alçaltılacağı da n'ye duyarlıdır. Sıçramanın şiddetini giriş Froude sayısı belirler: alçaltılmış havuzda Fr1 = 7,20'dir ve sıçrama kararlı sınıfta kalır; sıçramadan çıkan akımın Froude sayısı yaklaşık 0,25'tir. Hesapta savak yüzeyindeki sürtünme ve hava katılması ihmal edildi; gerçekte hız biraz küçük, y1 biraz büyük, y2 biraz küçük olur, yani bu hesap güvenli tarafta kalır. Froude sayısı 4,5'in üstünde olduğu için sıçrama kararlıdır; zayıf ve salınımlı sıçramalarda bu kadar rahat olunamaz.
