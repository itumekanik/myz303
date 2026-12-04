---
dal: ahsap-yigma
tur: cozumlu-ornek
baslik: Yığma duvarda üç çözümlü örnek
dil: tr
---

# Yığma duvarda üç çözümlü örnek

Bu üç problem aynı yığma binanın duvarlarına bakar: duvarın ağırlığı ve altındaki gerilme, duvarın basınç dayanımının kaba tahmini ve duvarın örülmesi için gereken malzeme. Birim hacim ağırlıkları, dayanım oranları ve fire payları verilenler arasında belirtilen kabullerdir; kuvvetler kN, uzunluklar m, gerilmeler MPa cinsinden yazılmıştır.

## Problem 1: Duvarın ağırlığı ve tabanındaki gerilme

**Verilenler.** İki katlı bir binanın zemin katında, dolu tuğladan örülmüş bir taşıyıcı duvar: kalınlık t = 0,19 m, yükseklik h = 3,0 m, uzunluk L = 4,0 m. Harç ve sıva dâhil duvarın birim hacim ağırlığı γ = 18 kN/m³ (kabul). Üst kat duvarından, döşemeden ve çatıdan gelen düşey yük, duvar boyunca düzgün yayılı kabul edilerek 40,0 kN/m olarak verilmiştir.

**İstenen.** Duvarın toplam ağırlığını ve tabandaki ortalama düşey gerilmeyi bulmak.

**Çözüm.**

Duvarın ağırlığı W = γ·t·h·L = 18 × 0,19 × 3,0 × 4,0 = 41,04 kN. Bir metre boyundaki şeridin ağırlığı 18 × 0,19 × 3,0 = 10,26 kN/m'dir.

Tabanda metre başına toplam düşey yük N = 10,26 + 40,0 = 50,26 kN/m. Bu yük 0,19 m kalınlığındaki kesite bindiğine göre ortalama gerilme σ = N / t = 50,26 / 0,19 = 264,5 kN/m² olur. Birimi MPa'ya çevirirsek 264,5 kN/m² = 0,265 MPa.

**Yorum.** Duvar tabanında yalnızca 0,26 MPa'lık bir basınç gerilmesi oluşuyor. Yığma duvarın basınç dayanımı birkaç MPa olduğundan, düşey yükler duvarı zorlamaz. Bu sonuç, yığma yapılarda sorunun neden çoğunlukla yatay yüklerde ve çekme gerilmelerinde çıktığını açıklıyor. Eksantrik yük ve narinlik yine de dayanımı düşürür; ikinci problemde bunlar kaba bir katsayıyla hesaba katılıyor.

**Ek soru: temel genişliği.** Duvarın tabanındaki 264,5 kN/m² gerilme, zeminin izin verilen gerilmesinden (150 kN/m² kabul edilsin) büyüktür; zemin duvar kalınlığınca bir yüzeyi bu yükle taşıyamaz. Yükü zemine yaymak için temel genişletilir. Duvarın taşıdığı 50,26 kN/m için gereken temel genişliği B = 50,26 / 150 = 0,335 m'dir. Temelin kendi ağırlığı da eklenince bu değer biraz büyür; pratikte duvarın her iki yanına 15 cm taşma payı bırakılır ve temel genişliği 0,19 + 2 × 0,15 = 0,49 m'ye, çoğunlukla yuvarlanarak 0,50 m'ye çıkarılır.

**Ek soru: yükün kaçıklığı.** Üstten gelen 40,0 kN/m'lik yükün tamamı (üst kat duvarı, döşeme ve çatı) duvar eksenine göre 2,0 cm kaçıklıkla etkirse ve güvenli tarafta kalmak için bu momentin tabana kadar azalmadığı kabul edilirse, duvarın kendi ağırlığı ortalı kalır ve yalnızca üst yük moment yaratır: M = 40,0 × 0,02 = 0,80 kN·m/m. Bir metrelik şeridin kesit modülü W = 1,0 × 0,19² / 6 = 6,017 × 10⁻³ m³ olduğundan eğilmeden gelen gerilme 0,80 / 6,017 × 10⁻³ = 133 kN/m² bulunur. Taban gerilmeleri 264,5 + 133 = 397,5 kN/m² (0,40 MPa) ve 264,5 − 133 = 131,5 kN/m² (0,13 MPa) olur; kesitin her yeri basınçtadır. Toplam yükün bileşke kaçıklığı 0,80 / 50,26 = 0,016 m, yani 1,6 cm'dir ve kalınlığın altıda biri olan 0,19 / 6 = 0,032 m'den küçüktür, bu yüzden kesitte çekme oluşmaz. Bileşke kaçıklığı 3,2 cm'yi aşsaydı duvarın bir yüzünde çekme başlardı ve yığma duvar çekmeyi taşıyamadığından o yüzde derzler açılırdı.

## Problem 2: Duvar basınç dayanımının kaba tahmini

**Verilenler.** Birinci problemdeki duvar. Dolu tuğlanın basınç dayanımı f_b = 15 MPa, harcın dayanımı f_m = 5 MPa. Harç tuğlanın yaklaşık üçte biri kadar dayanımlı olduğundan, duvar dayanımının tuğla dayanımına oranı 0,4 alınır (kaba tahminde bu oran 0,3–0,5 arasında seçilir). Narinlik ve kaçıklığın etkisi için dayanım 0,75 ile çarpılır (kabul). Güvenlik katsayısı 3'tür.

**İstenen.** Duvarın basınç dayanımını, bir metrelik şeridin taşıyabileceği yükü bulmak ve birinci problemdeki yükle karşılaştırmak.

**Çözüm.**

Duvarın basınç dayanımı f_k = 0,4 × 15 = 6,0 MPa.

Narinlik h / t = 3,0 / 0,19 = 15,8. Narinlik ve kaçıklık etkisiyle azaltılmış dayanım 6,0 × 0,75 = 4,5 MPa.

İzin verilen gerilme 4,5 / 3 = 1,5 MPa. Bir metrelik şeridin kapasitesi 1,5 MPa × 0,19 m × 1,0 m = 1.500 kN/m² × 0,19 m = 285 kN/m'dir.

Birinci problemde taban yükü 50,26 kN/m olduğuna göre kullanım oranı 50,26 / 285 = 0,18, yani kapasitenin %18'i kullanılıyor.

**Yorum.** Dayanım tahmini kaba olsa da yön bellidir. Harç zayıf ve kireçli olsaydı oran 0,3'e düşerdi: 0,3 × 15 = 4,5 MPa, 4,5 × 0,75 = 3,375 MPa, bölü 3 = 1,125 MPa, kapasite 1,125 × 0,19 × 1000 = 214 kN/m. Bu da 50 kN/m'lik yüke yeter. Azaltılmış 4,5 MPa'lık dayanımla duvarın kendi ağırlığıyla ezilebilmesi için yüksekliği 4.500 kN/m² / 18 kN/m³ = 250 m'ye varmalıdır. Yığma binayı sınırlayan düşey yük değildir; kat sayısı deprem ve çekme zayıflığıyla sınırlanır. Basınçta ezilme olursa tuğla gevrek biçimde kırılır ve önceden uyarı vermez; yüksek güvenlik katsayısının bir nedeni de budur.

**Tahminin sınırı.** Duvar dayanımı için 0,3–0,5 oranı yalnızca kaba bir ön değerlendirmede kullanılır. Kesin değer, birimin ve harcın gerçek dayanımlarına, derz kalınlığına, örgü düzenine ve işçiliğe bağlıdır. Bir bina hakkında karar verilecekse birkaç tuğladan basınç deneyi yapılmalı, harcın dayanımı da numuneyle belirlenmelidir. Delikli tuğlada dayanım brüt kesite göre verildiğinden, deliklerin düzeni ve çeper kalınlığı da sonucu değiştirir. Bu belirsizlik güvenlik katsayısında karşılanır.

**Ek soru: gereken en küçük kalınlık.** Yalnızca basınca bakılırsa 50,26 kN/m'lik yükü taşımak için gereken kalınlık 50,26 / 1.500 = 0,034 m, yani 3,4 cm'dir. Duvarın gerçekte 19 cm yapılması, basıncın değil narinliğin ve yanal yüklerin sonucudur.

## Problem 3: Harç karışımı ve malzeme miktarı

**Verilenler.** Uzunluğu 6,0 m, yüksekliği 2,8 m, kalınlığı 0,19 m olan bir duvar; içinde 1,2 m × 1,2 m'lik bir pencere boşluğu var. Dolu tuğla 19 × 9 × 5,5 cm; duvar tuğlanın boyu duvar kalınlığınca gelecek biçimde örülüyor. Yatak ve düşey derz kalınlığı 1 cm. Harç hacimce 1 çimento : 5 kum karışımıdır. Kuru malzeme hacmi harç hacminin 1,3 katı alınır (kum taneleri arasındaki boşluğu çimento ve su doldurur). Çimentonun yığın yoğunluğu 1.400 kg/m³, torba 50 kg. Tuğlada %5 fire, harçta (dökülme ve tuğla yüzeyinde kalan kısım) %20 kayıp payı bırakılacaktır.

**İstenen.** Sipariş edilecek tuğla adedini, hazırlanacak harç hacmini, çimento torbası sayısını ve kum miktarını hesaplamak.

**Çözüm.**

Net duvar alanı 6,0 × 2,8 − 1,2 × 1,2 = 16,80 − 1,44 = 15,36 m². Duvar hacmi 15,36 × 0,19 = 2,918 m³.

Derz payıyla bir tuğlanın kapladığı hacim (modül): 0,19 × 0,10 × 0,065 = 1,235 × 10⁻³ m³. Bir m³ duvarda 1 / 1,235 × 10⁻³ = 809,7 yani yaklaşık 810 tuğla vardır. Tuğla adedi 2,918 × 809,7 = 2.363; %5 fireyle 2.363 × 1,05 = 2.481 olur ve sipariş 2.500 adet olarak yuvarlanır.

Bir tuğlanın kendi hacmi 0,19 × 0,09 × 0,055 = 9,405 × 10⁻⁴ m³'tür. Bir m³ duvarda harç hacmi 1 − 9,405 × 10⁻⁴ / 1,235 × 10⁻³ = 1 − 0,7615 = 0,2385 m³ bulunur. Duvardaki harç 2,918 × 0,2385 = 0,696 m³, %20 kayıp payıyla 0,696 × 1,20 = 0,835 m³ hazırlanır.

Kuru malzeme hacmi 0,835 × 1,3 = 1,086 m³'tür. Karışım 1 + 5 = 6 parçadan oluştuğuna göre çimento hacmi 1,086 / 6 = 0,181 m³, kütlesi 0,181 × 1.400 = 253 kg, yani 253 / 50 = 5,07 torba çıkar; kayıp payı da düşünülerek 6 torba alınır. Kum hacmi 1,086 × 5 / 6 = 0,905 m³ olur.

**Yorum.** Duvarın yüzde yirmi dördü harçtır; tuğla duvarda harç, küçük bir ayrıntı olmaktan çok malzemenin kayda değer bir bölümüdür. 1:5 oranındaki çimento harcı kabaca 5 MPa civarında bir dayanım verir; ikinci problemde kullanılan harç dayanımıyla uyumludur. Derz kalınlığı harç miktarını da hızla büyütür: derz 1 cm yerine 1,5 cm örülürse duvar hacmi başına harç 0,2385 m³'ten yaklaşık 0,3265 m³'e çıkar, yani yüzde 37 kadar artar; bu da hem maliyeti hem duvarın dayanımını etkiler. Harcın yaklaşık %35'i düşey derzlerdedir (1,045 × 10⁻⁴ / 2,945 × 10⁻⁴ = 0,355); sahada düşey derzlerin boş bırakılması harç tüketimini aynı oranda düşürür, ama duvarın kayma dayanımını da azaltır.

**Ek soru: daha zengin harç.** Karışım hacimce 1:4 olsaydı, kuru malzeme hacmi 1,086 m³ aynı kalırken çimento payı 1/5 olurdu: 1,086 / 5 = 0,217 m³, kütlesi 0,217 × 1.400 = 304 kg, yani 6,08 torba. Yedi torba alınırdı; kum hacmi 0,217 × 4 = 0,868 m³ olurdu. Zengin harç daha dayanımlıdır, ama çimento kütlesi 253 kg'dan 304 kg'a, yani yaklaşık %20 artar ve rötre çatlağına daha yatkın olur.

**Ek soru: taşınacak yük.** Tuğlanın kütlesi 0,19 × 0,09 × 0,055 = 9,405 × 10⁻⁴ m³ hacim ve 1.800 kg/m³ yoğunlukla 1,69 kg'dır; 2.500 tuğla 4,2 tondur. Kum yığın yoğunluğu 1.600 kg/m³ alınırsa 0,905 m³ kum 1,45 ton, 6 torba çimento ise 300 kg gelir. Toplam yaklaşık 6 ton malzemenin şantiyeye ulaşması ve duvara yakın bir yerde yerden yüksekte, nemden korunarak istiflenmesi gerekir.
