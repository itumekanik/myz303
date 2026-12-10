---
dal: yapi-isletmesi
tur: cozumlu-ornek
baslik: Çözümlü örnekler: kritik yol ve bolluklar, PERT ile bitiş olasılığı, bir ekskavatöre yetecek kamyon sayısı
dil: tr
---

# Çözümlü örnekler: kritik yol ve bolluklar, PERT ile bitiş olasılığı, bir ekskavatöre yetecek kamyon sayısı

Süreler gün, hacimler metreküp, maliyetler TL cinsindendir. Makine değerleri örnek olarak seçilmiştir.

## Problem 1: Dokuz faaliyetli bir ağda kritik yol ve bolluklar

### Verilenler

Küçük bir yapının iş programında dokuz faaliyet vardır ve programın süresi bu faaliyetlerin sıralamasına bağlıdır. Faaliyetin adı, süresi ve öncülleri şöyledir. A, şantiye hazırlığı, 3 gün; öncülü yok. B, kazı, 5 gün; öncülü A. C, temel, 8 gün; öncülü B. D, kaba yapı, 18 gün; öncülü C. E, cephe doğramalarının atölyede imalatı, 14 gün; öncülü A. F, doğramaların montajı, 4 gün; öncülleri D ve E. G, kaba tesisat, 10 gün; öncülü D. H, duvar ve sıva, 12 gün; öncülü D. I, ince işler ve teslim hazırlığı, 9 gün; öncülleri F, G ve H.

### İstenen

Her faaliyetin en erken ve en geç başlama ve bitiş zamanları, bollukları, kritik yol ve işin süresi.

### Çözüm

İleri geçişe A ile başlıyoruz. A için ES = 0 ve EF = 0 + 3 = 3. B, A'yı bekler: ES = 3, EF = 8. C için ES = 8, EF = 16. D için ES = 16, EF = 16 + 18 = 34. E de yalnızca A'yı bekler: ES = 3, EF = 3 + 14 = 17. F'nin iki öncülü var; D 34'te, E 17'de bitiyor, büyük olan alınır: ES = 34, EF = 38. G için ES = 34, EF = 44; H için ES = 34, EF = 46. I'nin üç öncülü F (38), G (44) ve H (46) arasında en büyüğü H'dir; bu nedenle I için ES = 46, EF = 46 + 9 = 55. İş 55 günde biter.

Geri geçişe I'dan başlıyoruz; I'nın bitişi proje süresine eşit olmalı: LF = 55, LS = 55 − 9 = 46. F, G ve H, I'dan önce gelir ve hepsinin LF değeri I'nın LS değerine, yani 46'ya eşittir. F için LS = 46 − 4 = 42; G için LS = 46 − 10 = 36; H için LS = 46 − 12 = 34. D'nin üç ardılı var: F (LS = 42), G (LS = 36) ve H (LS = 34); en küçüğü 34 olduğu için D için LF = 34, LS = 34 − 18 = 16. C için LF = 16, LS = 8. B için LF = 8, LS = 3. E'nin tek ardılı F'dir: LF = 42, LS = 42 − 14 = 28. A'nın ardılları B (LS = 3) ve E (LS = 28); küçük olan 3 alınır, A için LF = 3 ve LS = 0.

Bolluk = LS − ES değeriyle bulunur. A, B, C, D, H ve I için bolluk 0'dır (örneğin H için 34 − 34 = 0). E için 28 − 3 = 25 gün; F için 42 − 34 = 8 gün; G için 36 − 34 = 2 gün bolluk vardır. Kritik yol, bolluğu sıfır olan faaliyetlerden oluşur: A–B–C–D–H–I. Süreleri toplayalım: 3 + 5 + 8 + 18 + 12 + 9 = 55 gün; ileri geçişte bulduğumuz proje süresiyle aynı, böylece hesap doğrulanmış oluyor.

### Yorum

Doğrama imalatı (E) 25 gün bolluk taşıyor; yani atölye, programa göre üç gün yerine yirmi sekizinci günde işe başlasa bile işin bitişi değişmez. Ama bu yirmi beş günün hepsi E'nin değildir: E'nin serbest bolluğu 34 − 17 = 17 gündür. E 17 günden fazla gecikirse F'nin başlaması da ötelenir ve F'nin 8 günlük bolluğu tükenmeye başlar. G'nin yalnızca 2 gün bolluğu vardır; tesisat ekibinin iki günlük gecikmesi işi uzatmaz, üç günlük gecikmesi ise bir gün uzatır. Programı izleyen mühendis, kritik faaliyetlerin yanında bolluğu birkaç günü geçmeyen faaliyetlere de bakar.

## Problem 2: PERT ile işin zamanında bitme olasılığı

### Verilenler

Problem 1'deki sürelerin her biri en olası süre sayılsın; yani m değerleri A için 3, B için 5, C için 8, D için 18, H için 12 ve I için 9 gündür. Kritik yol üzerindeki faaliyetler için iyimser ve kötümser süre tahminleri alınmıştır: A için (2, 3, 4); B için (4, 5, 8); C için (6, 8, 12); D için (15, 18, 27); H için (9, 12, 15); I için (7, 9, 17). Süreler birbirinden bağımsızdır. Karşılaştırma için G faaliyetinin tahminleri (7, 10, 14)'tür.

### İstenen

Kritik yolun beklenen süresi ve standart sapması; işin 55 günde ve 60 günde bitme olasılığı; yüzde 90 olasılıkla yetişilebilecek süre.

### Çözüm

Beklenen süre te = (a + 4m + b) / 6, varyans ((b − a) / 6)² formülleriyle bulunur. A: te = (2 + 12 + 4) / 6 = 3,00; varyans (2 / 6)² = 0,11. B: te = (4 + 20 + 8) / 6 = 5,33; varyans (4 / 6)² = 0,44. C: te = (6 + 32 + 12) / 6 = 8,33; varyans (6 / 6)² = 1,00. D: te = (15 + 72 + 27) / 6 = 19,00; varyans (12 / 6)² = 4,00. H: te = (9 + 48 + 15) / 6 = 12,00; varyans (6 / 6)² = 1,00. I: te = (7 + 36 + 17) / 6 = 10,00; varyans (10 / 6)² = 2,78.

Beklenen süreler toplanır: 3,00 + 5,33 + 8,33 + 19,00 + 12,00 + 10,00 = 57,67 gün. Varyanslar da toplanır: 0,11 + 0,44 + 1,00 + 4,00 + 1,00 + 2,78 = 9,33 gün². Standart sapma karekökle bulunur: 3,06 gün.

55 günde bitme olasılığı için z = (55 − 57,67) / 3,06 = −0,87 hesaplanır. Standart normal dağılım tablosunda bu değerin karşılığı yaklaşık 0,19'dur. 60 günde bitme için z = (60 − 57,67) / 3,06 = 0,76 ve olasılık yaklaşık 0,78'dir. Yüzde 90 olasılık için z = 1,28 gerekir; süre 57,67 + 1,28 × 3,06 = 61,6 gün, yani yaklaşık 62 gündür.

### Yorum

Problem 1'de 55 gün bulmuştuk; PERT'te aynı programın o süreye yetişme olasılığı yalnızca yüzde 19'dur. Fark, kötümser uçların iyimser uçlardan daha uzak olmasından gelir: D için en olası süre 18 gün ama beklenen 19 gündür. Tek bir sayı olarak yazılmış 55 gün, bu belirsizlik altında beş denemenin ancak birinde tutan bir hedeftir. İşi 60 günde bitirmeyi taahhüt eden bir yüklenici yaklaşık dörtte üç olasılıkla başarır; yüzde 90 güven için 62 günlük bir süre gerekir.

Bir uyarı gerekir. Hesap yalnızca A–B–C–D–H–I yolunu kapsadı. G'nin beklenen süresi (7 + 40 + 14) / 6 = 10,17 gündür; A–B–C–D–G–I yolu 3,00 + 5,33 + 8,33 + 19,00 + 10,17 + 10,00 = 55,83 gün tutar, yani kritik yoldan yalnızca 1,8 gün kısadır. Süreleri birbirine yakın iki yol da belirsizlik taşıyorsa, ikisinden herhangi biri uzun çıkabileceği için işin gerçek bitişi hesaplanandan biraz daha geç olur; sonuçlardaki olasılıklar bu yüzden biraz iyimserdir.

## Problem 3: Bir ekskavatöre kaç kamyon yeter

### Verilenler

Bir yol yarmasında ekskavatörle yapılan kazının ürünü kamyonlarla taşınacaktır; taşıma mesafesi dolgu alanına 6 km'dir. Ekskavatörün kova hacmi 1,2 m³, kova doluluk katsayısı 0,9, çevrim süresi 24 saniyedir. Kamyonların kasa hacmi 10,8 m³'tür. Kamyonun yükleme noktasına yerleşmesi 0,5 dakika sürer. Yüklü kamyon ortalama 30 km/sa, boş kamyon 40 km/sa hızla gider; boşaltma 2,0 dakikadır. Ekskavatör ve kamyon için bir çalışma saati 50 dakikadır. Zemin kazılınca yüzde 25 gevşer. Ekskavatörün saatlik maliyeti 3.240 TL, bir kamyonunki 2.000 TL'dir.

### İstenen

Kamyonun çevrim süresi; ekskavatörü bekletmeyecek kamyon sayısı; 6 ve 7 kamyon için saatlik üretim ve yerinde metreküp başına maliyet; mesafe iki katına çıkarsa gereken kamyon sayısı.

### Çözüm

İş makineleri notundaki gibi, kova bir seferde 1,2 × 0,9 = 1,08 m³ gevşek zemin getirir ve 10,8 m³'lük kasa 10 kovada dolar. Yükleme süresi 10 × 24 = 240 s = 4,0 dakikadır. Ekskavatör bir kamyonla yükleme ve yerleşmeyi birlikte alarak 4,0 + 0,5 = 4,5 dakika uğraşır.

Kamyonun çevrim süresi beş parçadan oluşur: yerleşme 0,5 dk, yükleme 4,0 dk, yüklü gidiş 6 / 30 × 60 = 12,0 dk, boşaltma 2,0 dk, boş dönüş 6 / 40 × 60 = 9,0 dk. Toplam Ct = 0,5 + 4,0 + 12,0 + 2,0 + 9,0 = 27,5 dakikadır.

Ekskavatör kamyonları beklemeden doldurabilmek için her 4,5 dakikada bir kamyonun hazır bulunması gerekir. Kamyon sayısı n = 27,5 / 4,5 = 6,11'dir. Tam sayı çıkmadığı için 6 ve 7 seçeneği incelenir.

Altı kamyonla bir çalışma saatinde her kamyon 50 / 27,5 = 1,82 sefer yapar; toplam 6 × 1,82 = 10,91 sefer/sa. Üretim 10,91 × 10,8 = 117,8 m³/sa gevşek zemin, yani 117,8 / 1,25 = 94,3 m³/sa yerinde zemindir. Maliyet 3.240 + 6 × 2.000 = 15.240 TL/sa; yerinde birim maliyet 15.240 / 94,3 = 161,7 TL/m³ olur. Ekskavatörün bu durumdaki kullanım oranı 10,91 / (50 / 4,5) = 10,91 / 11,11 = 0,98'dir.

Yedi kamyonla kamyonların toplam kapasitesi ekskavatörü aşar; üretimi ekskavatör belirler: 50 / 4,5 = 11,11 yükleme/sa ve 11,11 × 10,8 = 120,0 m³/sa gevşek, yani 96,0 m³/sa yerinde. Maliyet 3.240 + 7 × 2.000 = 17.240 TL/sa; birim maliyet 17.240 / 96,0 = 179,6 TL/m³ çıkar.

Mesafe 12 km olursa yüklü gidiş 24 dk, boş dönüş 18 dk olur. Çevrim 0,5 + 4,0 + 24,0 + 2,0 + 18,0 = 48,5 dakikadır ve n = 48,5 / 4,5 = 10,8'dir; yaklaşık 11 kamyon gerekir.

### Yorum

Altı kamyon, yedi kamyondan yaklaşık 18 TL/m³ daha ucuzdur; ekskavatör yalnızca yüzde 2 oranında bekler ama yedinci kamyonun saatlik 2.000 TL'si bu kazancı ödemez. Hesapta ekskavatörün tek başına verimi (108 m³/sa) yerine, kamyonun yerleşme süresini de içeren 96 m³/sa kullanıldı; yükleme noktasında kamyonlar iyi yönlendirilirse bu kayıp azalır. Mesafe ikiye katlandığında ise kamyon sayısı altıdan on bire çıkıyor; yani yüklemeden çok taşıma, işin maliyetini belirler. Taşımanın maliyeti mesafeyle değiştiği için, birim fiyat sözleşmede kazı ve taşıma çoğu zaman ayrı kalem olarak yazılır.
