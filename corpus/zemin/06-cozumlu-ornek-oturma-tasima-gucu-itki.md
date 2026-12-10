---
dal: zemin
tur: cozumlu-ornek
baslik: Konsolidasyon oturması, taşıma gücü ve aktif itki: üç çözümlü problem
dil: tr
---

# Konsolidasyon oturması, taşıma gücü ve aktif itki

Üç problemde de suyun birim hacim ağırlığı γw = 9,81 kN/m³'tür. Boşluk suyu basıncı ve efektif gerilmeler kPa, kuvvetler kN, uzunluklar m cinsinden yazılmıştır.

## Problem 1: Kil tabakasında konsolidasyon oturması ve süresi

**Verilenler.** Geniş bir sanayi platformu yapılacaktır. Platformun yükü, tabakaların kalınlığına göre çok geniş bir alana yayıldığından kil içinde her derinlikte Δσ = 60 kPa kabul edilmiştir. Zemin kesiti: 0 ile 1,0 m arasında üst zemin, γ = 17 kN/m³; 1,0 ile 4,0 m arasında kum, γsat = 19 kN/m³; 4,0 ile 8,0 m arasında normal konsolide kil, γsat = 17,9 kN/m³; kilin altında sıkı kum ve çakıl. Yeraltı suyu seviyesi 1,0 m derindedir. Kil için ödometre deneyinden e0 = 1,05, Cc = 0,36 ve cv = 1,0×10⁻⁷ m²/s bulunmuştur.

**İstenen.** Konsolidasyon oturması, oturmanın %90'ının tamamlanma süresi ve platform yapıldıktan altı ay sonraki oturma. Ayrıca kilin altında geçirimsiz bir kaya olsaydı %90 süresi ne olurdu?

**Çözüm.** Kil tabakasının ortası yüzeyin 6,0 m altındadır; hesap bu noktada yapılır. Toplam gerilme σ = 1,0·17 + 3,0·19 + 2,0·17,9 = 17 + 57 + 35,8 = 109,8 kPa'dır. Boşluk suyu basıncı, su seviyesinin 5,0 m altında olduğu için u = 5,0·9,81 = 49,05 kPa'dır. Efektif gerilme σ'0 = 109,8 − 49,05 = 60,75 kPa bulunur.

Yük sonrası efektif gerilme σ'0 + Δσ = 60,75 + 60 = 120,75 kPa'dır. Oran 120,75/60,75 = 1,988, logaritması 0,2983'tür. Normal konsolide kil için:

Sc = Cc·H/(1 + e0)·log10[(σ'0 + Δσ)/σ'0] = 0,36·4,0/(1 + 1,05)·0,2983 = 0,7024·0,2983 = 0,210 m

olur, yani yaklaşık 210 mm.

Kil, üstteki ve alttaki kumlara birlikte su atabildiği için çift yönlü drenajlıdır; drenaj yolu Hdr = 4,0/2 = 2,0 m'dir. %90 konsolidasyon için Tv = 0,848'dir. Süre: t90 = Tv·Hdr²/cv = 0,848·2,0²/(1,0×10⁻⁷) = 3,39×10⁷ s'dir. Bir gün 86.400 s olduğundan bu, yaklaşık 393 gün, yani 1,1 yıldır.

Altı ay için t = 182,5·86.400 = 1,577×10⁷ s alınır. Tv = cv·t/Hdr² = 1,0×10⁻⁷·1,577×10⁷/2,0² = 0,394 çıkar. Ortalama konsolidasyon derecesi için U = 1 − (8/π²)·exp(−π²·Tv/4) = 1 − 0,811·exp(−0,972) = 1 − 0,811·0,378 = 0,693 bulunur; U = %60'ı aştığı için bu seri yaklaşımı yeterince doğrudur. Altıncı ayda oturma 0,693·210 = 145 mm'dir.

Kilin altında geçirimsiz kaya olsaydı su yalnızca yukarı çıkabilir, Hdr = 4,0 m olurdu: t90 = 0,848·4,0²/(1,0×10⁻⁷) = 1,36×10⁸ s, yani yaklaşık 4,3 yıl. Süre drenaj yolunun karesiyle artar; yol iki katına çıktığı için süre dört katına çıkmıştır.

Kilin aşırı konsolide olduğu durumu da karşılaştıralım: ön konsolidasyon basıncı σ'p = 100 kPa, şişme indisi Cs = 0,06 olsun. Aşırı konsolidasyon oranı 100/60,75 = 1,65'tir. Yük sonrası efektif gerilme (120,75 kPa) σ'p'yi aştığı için hesap iki parçalıdır: σ'p'ye kadar Cs, sonrası için Cc kullanılır.

S1 = Cs·H/(1 + e0)·log10(σ'p/σ'0) = 0,06·4,0/2,05·log10(100/60,75) = 0,1171·0,2165 = 0,025 m
S2 = Cc·H/(1 + e0)·log10[(σ'0 + Δσ)/σ'p] = 0,7024·log10(120,75/100) = 0,7024·0,0819 = 0,058 m

Toplam oturma 0,025 + 0,058 = 0,083 m, yani yaklaşık 83 mm'dir. Aynı yük altında normal konsolide kil 210 mm oturuyordu; ön konsolidasyon basıncını bilmek sonucu 2,5 kat değiştirmiştir.

**Yorum.** 210 mm'lik oturma, platformun üstüne konacak yapıların temelleri için büyük bir değerdir. Kil suyu çok yavaş geçirdiği için oturma yüklemeyle birlikte bitmez: yaklaşık 13 ayda %90'ı tamamlanır, ama ilk altı ayda bile 145 mm gerçekleşir. Yapının temeline ve zemin kat döşemesine gelecek bu hareket ya önceden yaptırılacak bir ön yüklemeyle ya da düşey drenlerle erkene çekilmeli, ya da yapı buna uygun tasarlanmalıdır. Kile, yatay drenaj yolunu 0,5 m'ye indiren düşey drenler çakılsa, çok kaba bir kestirimle süre (0,5/2,0)² = 1/16'sına, yani 393 günden yaklaşık 25 güne iner; gerçek radyal drenaj hesabı daha ayrıntılıdır ve bu sayı yalnızca büyüklük mertebesini gösterir.

## Problem 2: Kum zeminde tekil temelin taşıma gücü

**Verilenler.** Kare bir tekil temelin kenar uzunluğu B = 1,8 m ve gömülme derinliği Df = 1,2 m'dir. Zemin kumdur: c' = 0, φ' = 30°, hem temel seviyesinin üstünde hem altında γ = 18,0 kN/m³. Yeraltı suyu çok derindedir. Güvenlik sayısı 3 alınacak ve net basınçlar esas alınacaktır; temel ile üstündeki dolgunun ağırlığı, kazılan zeminin ağırlığına yaklaşık eşit kabul edilecektir. Derinlik katsayıları hesaba katılmayacaktır; bu, güvenli yöndedir.

**İstenen.** Nihai ve emniyetli taşıma gücü, temelin taşıyabileceği kolon yükü. Ayrıca yeraltı suyu seviyesinin temel tabanına ve zemin yüzeyine çıkması durumunda nihai taşıma gücünün nasıl değiştiği.

**Çözüm.** Taşıma gücü katsayıları φ' = 30° için şu yaygın ifadelerden hesaplanır: Nq = e^(π·tanφ')·tan²(45° + φ'/2) = 18,40 ve Nγ = 2·(Nq + 1)·tanφ' = 22,40. Kare temelde biçim katsayıları sq = 1 + tanφ' = 1,577 ve sγ = 0,6'dır. c' = 0 olduğundan kohezyon terimi sıfırdır.

Temel seviyesindeki yüzey yükü q = γ·Df = 18,0·1,2 = 21,6 kPa'dır. Nihai taşıma gücü:

qult = q·Nq·sq + ½·γ·B·Nγ·sγ = 21,6·18,40·1,577 + 0,5·18,0·1,8·22,40·0,6 = 626,9 + 217,8 = 844,7 kPa

olur. Güvenlik sayısı net değerlere uygulanır: net nihai taşıma gücü qnet = 844,7 − 21,6 = 823,1 kPa, net emniyetli taşıma gücü qa,net = 823,1/3 = 274,4 kPa'dır. Temel ve üstündeki dolgunun ağırlığı kazılan zeminin ağırlığına yaklaşık eşit kabul edildiğinden, taşınabilecek kolon yükü P = qa,net·B² = 274,4·3,24 = 889 kN'dur.

Yeraltı suyu temel tabanına çıkarsa temelin altındaki zeminin birim hacim ağırlığı γ' = 19 − 9,81 = 9,19 kN/m³ olur (doygun birim hacim ağırlık 19 kN/m³ alınmıştır); q aynı kalır. Üçüncü terim 0,5·9,19·1,8·22,40·0,6 = 111,2 kPa'ya düşer ve qult = 626,9 + 111,2 = 738,1 kPa bulunur, yaklaşık %13 azalma. Su zemin yüzeyine çıkarsa q = 9,19·1,2 = 11,03 kPa olur, ikinci terim de küçülür: 11,03·18,40·1,577 + 111,2 = 320,1 + 111,2 = 431,3 kPa. Bu, başlangıçtaki değerin yaklaşık %51'idir.

Kolonun 700 kN taşıdığını varsayalım. Güvenlik sayısı aynı net esasla FS = qnet·B²/P = 823,1·3,24/700 = 3,81'dir; 3'ün üstünde olduğundan taşıma gücü sağlanır. Kolon yükünden doğan ortalama net basınç 700/3,24 = 216 kPa'dır. Kumdaki oturma elastik kuramla kestirilebilir: Si = q·B·(1 − ν²)·I/E. E = 25 MPa, ν = 0,3 ve rijit kare temel için etki katsayısı yaklaşık 0,82 alınırsa, bu net basınçla Si = 216·1,8·(1 − 0,09)·0,82/25.000 = 0,0116 m, yani yaklaşık 12 mm bulunur.

**Yorum.** Bu kumda taşıma gücünü esas olarak sürtünme sağlar: kohezyon yoktur, bütün kapasite q ve γ·B terimlerinden gelir. φ' = 35° olsaydı, aynı temelin nihai taşıma gücü 844,7'den yaklaşık 1.690 kPa'ya, yani iki katına çıkardı; sürtünme açısındaki beş derecelik fark çok şey değiştirir ve φ' çoğu zaman SPT'den dolaylı tahmin edildiği için bu değerin dikkatle seçilmesi gerekir. Su seviyesi yükseldikçe kapasite düşer; yüzeye çıkan su neredeyse yarıya indirir. Son olarak, 889 kN'luk yük taşıma gücü bakımından uygun görünse bile kumda temelin oturması ayrıca hesaplanmalı; bu kadar büyük bir kolon yükünde oturma sınırı çoğu kez taşıma gücünden önce belirleyici olur.

## Problem 3: İstinat duvarına etkiyen aktif itki

**Verilenler.** Yüksekliği H = 5,0 m olan düşey, sürtünmesiz bir istinat duvarının arkasında yatay yüzeyli kum dolgu vardır: c' = 0, φ' = 30°, γ = 18,0 kN/m³. Dolgunun yüzeyinde q = 10 kPa'lık düzgün yayılı yük bulunmaktadır. Duvar, aktif duruma ulaşacak kadar hareket edebilmektedir.

**İstenen.** Birim duvar boyuna etkiyen aktif itki ve duvar tabanına göre etkime yüksekliği. Ayrıca drenaj çalışmayıp dolgu tamamen suyla dolarsa itki.

**Çözüm.** Rankine aktif katsayısı Ka = tan²(45° − 30°/2) = tan²30° = 1/3 = 0,333'tür. Zeminin ağırlığından gelen itki üçgen dağılımlıdır: Pa1 = ½·Ka·γ·H² = 0,5·0,333·18,0·5,0² = 75,0 kN/m. Bu itki tabandan H/3 = 1,667 m yukarıda etkir. Yüzey yükünden gelen yatay basınç derinlikle değişmez: Ka·q = 0,333·10 = 3,33 kPa; itki Pa2 = Ka·q·H = 3,33·5,0 = 16,67 kN/m'dir ve H/2 = 2,5 m yukarıda etkir.

Toplam itki Pa = 75,0 + 16,67 = 91,67 kN/m'dir. Tabana göre moment: M = 75,0·1,667 + 16,67·2,5 = 125,0 + 41,67 = 166,67 kN·m/m'dir. Bileşkenin etkime yüksekliği 166,67/91,67 = 1,82 m'dir.

Dolgu tamamen suyla dolarsa efektif birim hacim ağırlık gerekir. Doygun birim hacim ağırlık 20,0 kN/m³ alınırsa γ' = 20,0 − 9,81 = 10,19 kN/m³ olur. Zeminin efektif itkisi 0,5·0,333·10,19·5,0² = 42,46 kN/m, su itkisi ise 0,5·9,81·5,0² = 122,6 kN/m'dir. Toplam 165,1 kN/m'dir ve ikisi de H/3 = 1,667 m yukarıda etkir; tabana göre moment 275,1 kN·m/m'dir (yüzey yükü eklenmemiştir).

Aynı duvarın arkasında bu kez kohezyonlu bir dolgu olsaydı (c = 10 kPa, φ' = 30°, γ = 18,0 kN/m³, yüzey yükü yok), aktif basınç σa = Ka·γ·z − 2c·√Ka olurdu. Yüzeyde σa = −2·10·0,577 = −11,55 kPa çıkar; zemin çekme taşıyamadığı için bu bölge hesaba katılmaz. Basıncın sıfıra düştüğü derinlik zc = 2c/(γ·√Ka) = 2·10/(18,0·0,577) = 1,92 m'dir. Tabanda σa = 0,333·18,0·5,0 − 11,55 = 30,0 − 11,55 = 18,45 kPa olur. Çatlak derinliğinin altında basınç üçgen dağıldığı için Pa = ½·18,45·(5,0 − 1,92) = 28,4 kN/m bulunur; kum dolgudaki 75 kN/m'nin yarısından azdır.

Duvarın kendi kontrollerini de kuru kum dolgu ve yüzey yükü durumu için deneyelim. Duvarın ve arka taban plağı (arka ampatman) üstündeki zeminin toplam ağırlığı 250 kN/m, bu ağırlığın ön uca (topuğa) göre kolu 1,7 m, taban sürtünme katsayısı 0,5 olsun. Direnen moment 250·1,7 = 425 kN·m/m'dir. Devrilmeye karşı güvenlik sayısı 425/166,67 = 2,55, kaymaya karşı 250·0,5/91,67 = 1,36 bulunur. Dolgu suyla dolduğunda yatay kuvvet 165,1 + 16,67 = 181,8 kN/m, devirici moment 275,1 + 41,67 = 316,8 kN·m/m olur. Devrilme güvenlik sayısı 425/316,8 = 1,34'e, kayma güvenlik sayısı 125/181,8 = 0,69'a iner; ikincisi 1'in altında olduğundan duvar kayar.

**Yorum.** Dolgu kuruyken aktif itki 75 kN/m, su dolunca 165 kN/m'dir; su, duvara gelen itkiyi 2,2 katına çıkarmıştır ve devirici moment 125 kN·m/m'den 275 kN·m/m'ye çıkmıştır. Bu fark duvar arkasının geçirimli bir kum ve çakıl dolguyla, dipte bir drenaj borusuyla ve barbakanlarla donatılmasının gerekçesidir. Kil dolguda kohezyon itkiyi büyük ölçüde azaltır, ama kil geçirimsiz olduğu için su birikir, çatlaklara dolar ve beklenen azalma kaybolur. Bu hesap duvarın devrilme, kayma ve taşıma gücü kontrollerine girdi olur; tek başına duvarın güvenli olduğunu göstermez. Su ayrıca duvar tabanında yukarı yönlü bir kaldırma kuvveti de doğurabilir; burada hesaba katılmamıştır, bu yüzden gerçek durum anlatılandan daha olumsuz olabilir.
