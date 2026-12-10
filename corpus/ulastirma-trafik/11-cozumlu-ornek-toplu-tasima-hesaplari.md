---
dal: ulastirma-trafik
tur: cozumlu-ornek
baslik: Çözümlü örnekler: otobüs hattında araç sayısı, metro hattının kapasitesi, lojit türel ayrım
dil: tr
---

# Çözümlü örnekler: otobüs hattında araç sayısı, metro hattının kapasitesi, lojit türel ayrım

## Problem 1: Bir otobüs hattında sefer aralığı ve gereken araç sayısı

### Verilenler

Bir otobüs hattı tek yönde 10 km uzunluğundadır. Hat büyük bölümünde otobüs şeridinde çalışır; işletme hızı, duraklardaki bekleme süreleri dâhil, 20 km/sa'tir. Araçlar hattın her iki ucunda bir sonraki sefere başlamadan önce 6 dk dinlenir. Araç 12 m'lik solo otobüstür ve oturan ile ayakta toplam 90 yolcu alır. Sabah zirvesinde en yüklü kesitte, en yüklü yönde saatte 1.080 yolcu geçmektedir. Hizmet düzeyi hedefi olarak bu kesitte yük faktörünün (yolcu sayısının araç kapasitesine oranı) en çok 0,80 olması istenmektedir. Zirve dışında aynı kesitte saatte 250 yolcu vardır; yük faktörü sınırı bu saatlerde de geçerlidir ve hattın sefer aralığı hiçbir saatte 12 dk'yı geçmemelidir. Bakım ve arızalar için filoya yüzde 10 yedek eklenir.

### İstenen

(a) Zirvede gereken sefer sayısı ve sefer aralığı. (b) Çevrim süresi, zirvede çalışacak araç sayısı ve yedekle birlikte filo. (c) Zirve dışında sefer aralığı, sefer sayısı ve araç sayısı. (d) Zirvede bir araç arızalanır ve 17 araçla çalışılırsa aralık ve yük faktörü. (e) Zirvede yolcunun ortalama bekleme süresi: araçlar aralıklarını koruyorsa ve aralığın standart sapması 3 dk ise.

### Çözüm

(a) Yük faktörü 0,80 olacağına göre her sefere 90 · 0,80 = 72 yolcu düşer. Gereken sefer sayısı 1.080 / 72 = 15 sefer/sa; sefer aralığı 60 / 15 = 4,0 dk.

(b) Tek yönde yolculuk süresi 10 / 20 = 0,5 sa = 30 dk'dır. Çevrim süresi gidiş, dönüş ve iki uçtaki dinlenmeyi kapsar: 2 · 30 + 2 · 6 = 72 dk. Gereken araç sayısı çevrim süresinin sefer aralığına oranıdır: 72 / 4 = 18 araç. Yüzde 10 yedekle 18 · 1,10 = 19,8, yani filo 20 araçtır.

(c) Zirve dışında 250 yolcu için 250 / 72 = 3,47, yani en az 4 sefer/sa gerekir; bu 15 dk aralığa karşılık gelir ve 12 dk sınırını aşar. Sınırı karşılamak için aralık 12 dk, sefer sayısı 60 / 12 = 5 sefer/sa olur. Gereken araç sayısı 72 / 12 = 6'dır. Yük faktörü 250 / (5 · 90) = 0,56'dır.

(d) 17 araçla aralık 72 / 17 = 4,24 dk, sefer sayısı 60 / 4,24 = 14,2 sefer/sa olur. Sefer başına yolcu 1.080 / 14,2 = 76,2'dir ve yük faktörü 76,2 / 90 = 0,85'e çıkar.

(e) Aralıklar eşitse ortalama bekleme 4 / 2 = 2,0 dk'dır. Standart sapma 3 dk ise c_v = 3 / 4 = 0,75 ve ortalama bekleme (4 / 2) · (1 + 0,75²) = 2 · 1,5625 = 3,1 dk olur.

**Yorum.** Zirvede hattı 18 araç taşır, yedekle filo 20 araç olur; zirve dışında aynı hat 6 araçla çalışabilir, yani filonun büyük bölümü beklemektedir. Filoyu zirve belirler; bu yüzden zirve ile zirve dışı arasındaki fark, toplu taşımada maliyeti artıran başlıca etkenlerden biridir. Zirve dışında araç sayısını talep değil, en uzun aralık sınırı belirler: talep 4 sefere yeterken 5 sefer çalıştırılır ve ek bir araç gerekir; karşılığında yolcunun ortalama beklemesi 7,5 dk'dan 6,0 dk'ya iner ve yük faktörü 0,69'dan 0,56'ya düşer. Bir aracın arızası yük faktörünü 0,85'e çıkarır: hattın kapasitesi hâlâ yeter, ama hizmet düzeyi hedefin (0,80) altına iner. Yedek araç bu durumun sürmesini önler. Düzensiz aralık bekleme süresini yüzde 56 artırmıştır; araçlar öbekleştikçe c_v 1'e yaklaşır ve bekleme aralığın tamamına doğru uzar.

## Problem 2: Bir metro hattının kapasitesi ve büyüme seçenekleri

### Verilenler

Bir metro hattında trenler 6 vagonludur ve vagon boyu 20 m'dir. Her vagonda 44 oturan yolcu yeri vardır; ayakta yolcuların kullanabileceği alan 36 m² ve tasarım yoğunluğu 4 yolcu/m²'dir. Hattın en yoğun istasyonunda yolcu indirip bindirmek için trenin durma süresi 40 sn'dir; trenin peronu boşaltması ve sinyal sisteminin arkadaki trene izin vermesi için ayrıca 50 sn gerekir. İşletme, gecikmelerin birikmemesi için aralığı bu teorik değerden uzun, 120 sn seçer. Zirvede en yüklü kesitte tek yönde saatte 24.000 yolcu vardır; zirve saat faktörü 0,88'dir.

### İstenen

(a) Vagonun ve trenin kapasitesi. (b) Teorik en kısa aralık ve hattın kapasitesi: 120 sn'lik işletme aralığı için ve teorik aralık için. (c) En yüklü çeyrek saatte yük faktörü (yolcu sayısının hat kapasitesine oranı) ve ayakta yolcu yoğunluğu. (d) Talep yüzde 20 artarsa yük faktörü; kapasiteyi artırmak için iki seçenek: trenleri 8 vagona çıkarmak ya da aralığı 100 sn'ye indirmek.

### Çözüm

(a) Ayakta yolcu sayısı 36 · 4 = 144'tür. Vagonun kapasitesi 44 + 144 = 188 yolcudur. Tren 6 · 188 = 1.128 yolcu alır.

(b) Teorik aralık, en yoğun istasyondaki durma süresi ile boşaltma ve sinyal süresinin toplamıdır: 40 + 50 = 90 sn. Bu, saatte 3.600 / 90 = 40 tren eder ve kapasite 40 · 1.128 = 45.120 yolcu/sa olur. İşletme aralığı 120 sn ise saatte 3.600 / 120 = 30 tren geçer; kapasite 30 · 1.128 = 33.840 yolcu/sa'tir.

(c) En yüklü çeyrek saatin akım oranı 24.000 / 0,88 = 27.273 yolcu/sa'tir. Yük faktörü 27.273 / 33.840 = 0,806'dır; saatlik ortalamayla bakılırsa 24.000 / 33.840 = 0,709'dur. Çeyrek saatte tren başına 27.273 / 30 = 909 yolcu düşer, yani vagon başına 151,5. Bunun 44'ü oturur, 107,5'i ayaktadır; ayakta yolcu yoğunluğu 107,5 / 36 = 3,0 yolcu/m²'dir.

(d) Talep 24.000 · 1,2 = 28.800 yolcu/sa olur; en yüklü çeyrek saatte 28.800 / 0,88 = 32.727 yolcu/sa'tir. Mevcut hatta yük faktörü 32.727 / 33.840 = 0,967'ye çıkar ve vagon başına 181,8 yolcu, ayakta 137,8 yolcu, yani 3,8 yolcu/m² olur; hat sınıra dayanmıştır.

Birinci seçenek, 8 vagonlu tren: kapasite 8 · 188 = 1.504 yolcu/tren, hat kapasitesi 30 · 1.504 = 45.120 yolcu/sa (yüzde 33 artış) ve yük faktörü 32.727 / 45.120 = 0,725 olur. Peron uzunluğu 6 · 20 = 120 m'den 8 · 20 = 160 m'ye çıkarılmalıdır.

İkinci seçenek, 100 sn aralık: saatte 36 tren geçer ve kapasite 36 · 1.128 = 40.608 yolcu/sa (yüzde 20 artış) olur; yük faktörü 32.727 / 40.608 = 0,806'dır. Bu aralık teorik sınır olan 90 sn'ye yaklaşır ve işletme payı 30 sn'den 10 sn'ye düşer.

**Yorum.** 8 vagonlu tren 120 sn ile, 6 vagonlu tren 90 sn ile aynı kapasiteyi verir (45.120 yolcu/sa). Fark, ikincisinde işletme payının tamamen tükenmiş olmasıdır: en küçük bir gecikme arkadaki trenleri bekletir. Tren uzatmak peronların uzatılmasını gerektirdiği için pahalıdır, ama aralığı ve işletme payını korur; aralığı kısaltmak sinyal sisteminin yenilenmesini ve istasyonda durma süresinin kısalmasını gerektirir. En yoğun istasyonda durma süresi 40 sn'den 50 sn'ye çıkarsa teorik aralık 100 sn olur ve hattın teorik kapasitesi yüzde 10 düşer. Yani metro hattının kapasitesini belirleyen şey tren sayısından çok, en yoğun istasyonda yolcunun ne kadar çabuk inip bindiğidir; kapı sayısı, peron genişliği ve merdiven kapasitesi hattın kapasitesini doğrudan etkiler. Kapasite aynı olsa da hizmet aynı değildir: yük faktörü 0,81 iken ayakta yoğunluk 3,0 yolcu/m²'dir; kalabalıktır ama kısa bir yolculuk için kabul edilebilir sayılır. 3,8 yolcu/m²'de ayakta yolcular birbirine değer ve sıkışıklık belirgin biçimde hissedilir.

## Problem 3: Lojit modelle türel ayrım

### Verilenler

Dağılım aşaması, iki bölge arasında sabah zirvesi için 800 yolculuk bulmuştur. Yolculuk üç türle yapılabilir: otomobil, otobüs ve metro. Her türün faydası V = a + b_t · t + b_c · c ile verilir; t kapıdan kapıya yolculuk süresi (dk; erişim, bekleme ve araç içi süre dâhil), c yolculuğun parasal maliyetidir (TL). Anketten kestirilen katsayılar b_t = −0,06 (1/dk) ve b_c = −0,03 (1/TL)'dir. Sabit terimler, ölçülemeyen konfor ve güvenilirlik farklarını taşır: otomobil 0, otobüs −0,3, metro −0,1. Otomobil için t = 25 dk ve c = 60 TL (yakıt ve otopark), otobüs için t = 50 dk ve c = 20 TL, metro için t = 35 dk ve c = 24 TL'dir.

### İstenen

(a) Türlerin payları ve yolculuk sayıları. (b) Zamanın parasal değeri. (c) Otobüs şeridi ve sık sefer sayesinde otobüsün yolculuk süresi 40 dk'ya inerse paylar. (d) Otopark ücreti nedeniyle otomobilin maliyeti 100 TL'ye çıkarsa paylar.

### Çözüm

(a) Faydalar: V_otomobil = 0 − 0,06 · 25 − 0,03 · 60 = −1,5 − 1,8 = −3,3. V_otobüs = −0,3 − 0,06 · 50 − 0,03 · 20 = −0,3 − 3,0 − 0,6 = −3,9. V_metro = −0,1 − 0,06 · 35 − 0,03 · 24 = −0,1 − 2,1 − 0,72 = −2,92. Üsteller: e^−3,3 = 0,03688; e^−3,9 = 0,02024; e^−2,92 = 0,05393; toplam 0,11106. Paylar 0,332; 0,182 ve 0,486'dır. 800 yolculuk için otomobil 265,7, otobüs 145,8, metro 388,5 yolculuk alır; toplam 800,0'dır.

(b) Zamanın değeri katsayıların oranıdır: 0,06 / 0,03 = 2 TL/dk, yani saatte 120 TL.

(c) Otobüsün faydası −0,3 − 0,06 · 40 − 0,6 = −3,3 olur ve otomobille aynı düzeye gelir. Üsteller toplamı 0,03688 + 0,03688 + 0,05393 = 0,12769; paylar otomobil 0,289, otobüs 0,289, metro 0,422'dir. Yolculuklar: otobüs 145,8'den 231,1'e çıkar (+85,3); otomobil 265,7'den 231,1'e (−34,6), metro 388,5'ten 337,9'a (−50,6) iner.

(d) Otomobilin faydası −1,5 − 0,03 · 100 = −4,5 olur ve e^−4,5 = 0,01111'dir. Toplam 0,01111 + 0,02024 + 0,05393 = 0,08528; paylar otomobil 0,130, otobüs 0,237, metro 0,632'dir. Yolculuklar otomobilde 265,7'den 104,2'ye (−161,5), otobüste 145,8'den 189,9'a (+44,1), metroda 388,5'ten 505,9'a (+117,4) değişir.

**Yorum.** (c)'de otobüsün kazandığı 85,3 yolculuk, ötekilerden aynı oranda alınmıştır: otomobil 34,6 / 265,7 ve metro 50,6 / 388,5, ikisi de yüzde 13 azalmıştır. Lojit modelin bu özelliği, bir türün iyileşmesinin payı bütün ötekilerden orantılı çekmesidir; modelin sınırını da gösterir. Otobüse çok benzeyen dördüncü bir tür, örneğin başka renkte aynı hizmeti veren ikinci bir otobüs hattı eklenirse, model yeni türün payını otomobilden ve metrodan da, otobüsten aldığı oranda alır; oysa gerçekte yolcu en çok benzer türden kayar. (d)'de otomobilin 40 TL'lik artışı 20 dakikalık süre artışına denk gelir (40 / 2) ve otomobilin payı 0,332'den 0,130'a düşer; kaybedilen yolculukların çoğu metroya gitmiştir, çünkü metro zaten en yüksek faydaya sahipti. Bu hesap, otopark ücretinin ya da otobüs şeridinin ne kadar yolculuğu hangi türe kaydıracağını kestirmenin yoludur; sonuç katsayılara bağlıdır ve katsayılar anketin kapsadığı koşullar için geçerlidir. Bu yolculuklar daha sonra atama aşamasında otomobil için yol ağına, toplu taşıma için hatlara yüklenir.
