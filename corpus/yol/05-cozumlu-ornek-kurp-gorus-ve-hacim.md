---
dal: yol
tur: cozumlu-ornek
baslik: Kurpta dever, durma görüş mesafesi ve yarma-dolgu hacimleri
dil: tr
---

# Kurpta dever, durma görüş mesafesi ve yarma-dolgu hacimleri

Aşağıdaki üç problem aynı yolun üç ayrı yerine aittir: iki şeritli bir il yolu, proje hızı 90 km/sa. Her problemde önce verilenler ve istenenler yazılmış, sonra hesap adım adım yürütülmüş, en sonda bulunan sayının ne anlama geldiği söylenmiştir.

## Problem 1: Yatay kurpta en küçük yarıçap ve dever

**Verilenler.** Proje hızı V = 90 km/sa. İzin verilen en büyük dever e_maks = 0,07 (yüzde 7). Lastik ile kaplama arasında yanal sürtünme katsayısı, bu hızda rahat sürüş için f = 0,13 alınacaktır (kabul). Kaplama genişliği B = 7,0 m (iki şerit, her biri 3,5 m). Düz kesimde kaplama orta çizgiden iki yana yüzde 2,5 eğimlidir. Dever rampasında dış kenarın boyuna eğimi, orta çizgiye göre en çok yüzde 0,5 olacaktır (kabul).

**İstenen.**
(a) Bu hız için kurp yarıçapının en küçük değeri.
(b) Arazide yarıçapı R = 400 m olan bir kurp çizilebildiğine göre bu kurp için uygun dever.
(c) Bu deverde kaplamanın dış ve iç kenarı arasındaki kot farkı.
(d) Aynı kurptan 70 km/sa ile geçen bir taşıtın ihtiyaç duyduğu sürtünme.
(e) Dever rampasında dış kenarın toplam yükselmesi ve rampanın uzunluğu.

**Çözüm.** Kurpta taşıtın dışa savrulmasını dever ile sürtünme birlikte karşılar. Bağıntı, V km/sa ve R m olmak üzere

e + f = V² / (127·R)

biçimindedir.

(a) En küçük yarıçap, deverin ve sürtünmenin sınır değerlerinde bulunur:
R_min = V² / (127·(e_maks + f)) = 90² / (127·(0,07 + 0,13)) = 8.100 / (127·0,20) = 8.100 / 25,4 = 318,9 m.
Güvenli tarafta kalmak için yarıçap 320 m'ye yuvarlanır. Bu yarıçaptan küçük bir kurptan, verilen dever ve sürtünme sınırları içinde proje hızıyla güvenle geçilemez.

(b) R = 400 m için gerekli toplam:
e + f = 8.100 / (127·400) = 8.100 / 50.800 = 0,1594.
Sürtünmenin tamamı f = 0,13 olarak kullanılırsa gereken en küçük dever e = 0,1594 − 0,13 = 0,0294 olur. Ancak kurp yarıçapı en küçük değerin yalnızca yüzde 25 üstünde olduğundan sürtünmenin bir kısmı yedekte bırakılır ve e = 0,06 (yüzde 6) seçilir; bu değer e_maks = 0,07'nin altındadır. Kontrol: bu deverde proje hızında gereken sürtünme f = 0,1594 − 0,06 = 0,0994 ≤ 0,13 olur.

(c) Dönme ekseni kaplamanın orta çizgisi alınırsa dış kenar orta çizgiden e·B/2 kadar yukarı, iç kenar o kadar aşağı gider. Kenarlar arasındaki kot farkı:
Δh = e·B = 0,06·7,0 = 0,42 m = 42 cm.
Orta çizgiye göre her kenar 21 cm oynar.

(d) V = 70 km/sa için toplam:
e + f = 70² / (127·400) = 4.900 / 50.800 = 0,0965.
Dever 0,06 olduğuna göre gereken sürtünme f = 0,0965 − 0,06 = 0,0365 bulunur.

(e) Düz kesimde dış kenar, orta çizginin 0,025·3,5 = 0,0875 m altındadır. Kurpta aynı kenar orta çizginin 0,06·3,5 = 0,21 m üstüne çıkmalıdır. Dış kenarın toplam yükselmesi 0,0875 + 0,21 = 0,2975 m'dir. Boyuna eğim en çok 0,005 olacağından rampa uzunluğu L = 0,2975 / 0,005 = 59,5 m, yani yaklaşık 60 m bulunur. Bu uzunluk, kurpla doğru arasındaki geçiş eğrisinin içine sığdırılır.

**Yorum.** Proje hızında 400 m yarıçaplı kurp için yüzde 6 dever seçilmiştir. Yarıçap en küçük değer olan 320 m'nin yalnızca yüzde 25 üstünde olduğundan, sürtünmenin hepsini kullanan en küçük dever (yüzde 2,9) yerine daha büyük bir dever verilmiş ve sürtünmede yedek kalmıştır: gereken 0,0994, kullanılabilir 0,13. Aynı kurptan 70 km/sa ile geçen taşıt, 90 km/sa ile geçenin yaklaşık üçte biri kadar sürtünmeye ihtiyaç duyar (0,0365'e karşılık 0,0994). Dever böylece her hızdaki taşıtın sürtünme ihtiyacını azaltır; yağmurda ya da buzda sürtünme düştüğünde deverli kaplamanın farkı bu yüzden belirgindir. Deverin kurbun başında bir anda değil, yaklaşık 60 m'lik bir rampada kazanılması gerekir; kısa bir geçişte dever birden yükselir ve sürücü bunu direksiyonda hisseder. Rampa gereğinden uzun da tutulmaz, çünkü enine eğimin sıfırdan geçtiği düz bölge uzarsa yağmur suyu kaplamada göllenir.

## Problem 2: Durma görüş mesafesi

**Verilenler.** V = 90 km/sa; sürücünün algılama ve tepki süresi t = 2,5 s; ıslak kaplamada fren sürtünme katsayısı f_f = 0,30 (kabul). Üç durum incelenecek: yatay kesim (G = 0), yüzde 4 inişli kesim (G = −0,04) ve yüzde 4 yokuşlu kesim (G = +0,04).

**İstenen.**
(a) Üç durumda da durma görüş mesafesi.
(b) Bir tepe kurbunda görüş 160 m ile sınırlıysa, düz kesimde güvenle kullanılabilecek en büyük hız.

**Çözüm.** Durma görüş mesafesi, tepki sırasında alınan yol ile fren mesafesinin toplamıdır:

S = V·t / 3,6 + V² / (254·(f_f + G))

(a) Tepki mesafesi üç durumda da aynıdır: 90·2,5 / 3,6 = 62,5 m.
Düz kesimde fren mesafesi 8.100 / (254·0,30) = 8.100 / 76,2 = 106,3 m'dir. Toplam S = 62,5 + 106,3 = 168,8 m.
İnişli kesimde f_f + G = 0,30 − 0,04 = 0,26 olur. Fren mesafesi 8.100 / (254·0,26) = 8.100 / 66,04 = 122,7 m, toplam S = 62,5 + 122,7 = 185,2 m.
Yokuşlu kesimde f_f + G = 0,34 olur. Fren mesafesi 8.100 / (254·0,34) = 8.100 / 86,36 = 93,8 m, toplam S = 62,5 + 93,8 = 156,3 m.

(b) Görüş 160 m, yani S = 160 m olacak hızı bulmak için denklem kurulur:
V·2,5 / 3,6 + V² / 76,2 = 160.
Her iki taraf 76,2 ile çarpılıp düzenlenirse V² + 52,9·V − 12.192 = 0 çıkar. İkinci derece denklemin pozitif kökü:
V = (−52,9 + √(52,9² + 4·12.192)) / 2 = (−52,9 + √51.566) / 2 = (−52,9 + 227,1) / 2 = 87,1 km/sa.

**Yorum.** Tepki mesafesi hızla doğru orantılı, fren mesafesi ise hızın karesiyle büyür; bu nedenle yüksek hızlarda toplam mesafenin ağır kısmı frenden gelir. Yüzde 4'lük iniş, durma mesafesini düz kesime göre 16,4 m uzatır; yokuşta ise 12,5 m kısaltır. Karşı yönden gelen sürücü aynı eğimi ters yönde, yokuş yerine iniş olarak kullanacağından iki yön için görüş mesafesi ayrı ayrı denetlenir; iniş yönünün istediği 185,2 m çoğunlukla tasarımı belirler. Görüşü 160 m olan bir tepe kurbunda 90 km/sa'lık proje hızı yetmez: gereken 168,8 m'ye karşılık yalnızca 160 m görülmektedir. Ya kurp uzatılıp yumuşatılacak ya da bu kesimde hız yaklaşık 85 km/sa'e düşürülecektir.

## Problem 3: Bir kesimde yarma ve dolgu hacimleri

**Verilenler.** Km 2+400 ile 2+520 arasındaki 120 m'lik kesimde kesitler 20 m aralıkla alınmıştır. Her kesitte yarma ve dolgu alanları (m²) şöyledir.
- 2+400: yarma 0,0; dolgu 24,0
- 2+420: yarma 0,0; dolgu 38,0
- 2+440: yarma 6,5; dolgu 14,0
- 2+460: yarma 24,0; dolgu 0,0
- 2+480: yarma 41,5; dolgu 0,0
- 2+500: yarma 33,0; dolgu 0,0
- 2+520: yarma 12,0; dolgu 9,0

Yarmadan kazılan zeminin 1 m³'ü, dolguda sıkıştırma sonunda 0,90 m³ yer tutar; yani dolgunun sıkıştırması hacmi küçültür. Yarma kazısında ise zemin yüzde 25 kabarır. Kamyon kapasitesi gevşek zemin cinsinden 10 m³'tür.

**İstenen.**
(a) Yarma ve dolgu hacimleri (ortalama alan yöntemiyle).
(b) Kütle diyagramının ordinatları ve yarma ile dolgunun dengelendiği yer.
(c) Fazla kalan malzemenin taşınması için gereken kamyon seferi sayısı.
(d) Dengelenen kesimde ortalama taşıma mesafesi.

**Çözüm.** Ardışık iki kesit arasındaki hacim, iki kesit alanının ortalaması ile aralığın çarpımıdır: V = (A₁ + A₂)/2 · L, burada L = 20 m.

(a) Yarma hacimleri, kesit aralıklarına göre:
- 2+400–2+420: (0 + 0)/2·20 = 0 m³
- 2+420–2+440: (0 + 6,5)/2·20 = 65 m³
- 2+440–2+460: (6,5 + 24,0)/2·20 = 305 m³
- 2+460–2+480: (24,0 + 41,5)/2·20 = 655 m³
- 2+480–2+500: (41,5 + 33,0)/2·20 = 745 m³
- 2+500–2+520: (33,0 + 12,0)/2·20 = 450 m³
Toplam yarma hacmi 2.220 m³.

Dolgu hacimleri:
- 2+400–2+420: (24,0 + 38,0)/2·20 = 620 m³
- 2+420–2+440: (38,0 + 14,0)/2·20 = 520 m³
- 2+440–2+460: (14,0 + 0)/2·20 = 140 m³
- 2+460–2+480 ve 2+480–2+500: 0 m³
- 2+500–2+520: (0 + 9,0)/2·20 = 90 m³
Toplam dolgu hacmi 1.370 m³.

(b) Yarma hacimleri 0,90 ile çarpılarak dolgudaki karşılıklarına çevrilir; her aralıkta yarma eksi dolgu farkı alınıp birikimli toplanır:
- 2+420: 0 − 620 = −620; ordinat −620 m³
- 2+440: 58,5 − 520 = −461,5; ordinat −1.081,5 m³
- 2+460: 274,5 − 140 = +134,5; ordinat −947,0 m³
- 2+480: 589,5 − 0 = +589,5; ordinat −357,5 m³
- 2+500: 670,5 − 0 = +670,5; ordinat +313,0 m³
- 2+520: 405,0 − 90 = +315,0; ordinat +628,0 m³
Başlangıç ordinatı 0'dır. Eğri 2+440'a kadar düşer, orada −1.081,5 m³ ile en alçak noktaya ulaşır ve sonra yükselir. Sıfır çizgisini 2+480 ile 2+500 arasında keser; doğrusal ara değerle:
x = 2+480 + 20·357,5 / (357,5 + 313,0) = 2+480 + 10,7 = 2+490,7.
Yarma ile dolgu, 2+400'den yaklaşık 2+491'e kadar birbirini dengeler.

(c) Dengeden sonra kalan kısımda, yani 2+491–2+520 arasında, 628 m³ fazlalık vardır (bu, dolgu hacmi cinsinden, sıkışmış hâldeki değerdir). Yerindeki yarma hacmi karşılığı 628 / 0,90 = 697,8 ≈ 698 m³. Kazıda yüzde 25 kabarma ile gevşek hacim 698·1,25 = 872 m³ olur. Sefer sayısı 872 / 10 = 87,2, yani en az 88 sefer.

(d) Sıfır çizgisi ile eğri arasında kalan alan taşıma işini verir; birimi m³·m'dir. Alan, ardışık ordinatlar arasında yamuk kuralıyla bulunur: (0 + 620)/2·20 = 6.200; (620 + 1.081,5)/2·20 = 17.015; (1.081,5 + 947,0)/2·20 = 20.285; (947,0 + 357,5)/2·20 = 13.045; son parça için (2+480 ile 2+490,7 arası) 10,7·357,5/2 = 1.913 m³·m. Toplam alan yaklaşık 58.460 m³·m'dir. Dengelenen malzeme miktarı, eğrinin denge çizgisinden en uzak noktasının ordinatına, yani en derin noktadaki 1.081,5 m³'e eşittir. Ortalama taşıma mesafesi 58.460 / 1.081,5 = 54 m olur.

**Yorum.** Hacimlerin toplamı yarmanın dolgudan fazla olduğunu söylüyor, ama sıkışma payı hesaba katılmadan yapılan karşılaştırma yanıltıcıdır: ham sayılar 2.220 m³ yarmaya karşı 1.370 m³ dolgu göstererek 850 m³ fazlalık verirdi, oysa gerçek fazlalık dolguda 628 m³'tür. Kütle diyagramı malzemenin nereye taşınacağını da gösterir. Eğri bir çukur oluşturduğundan, dolgunun başladığı 2+400–2+440 aralığında eksik olan malzeme, ileride kazılan yarmadan geriye doğru taşınacaktır. Diyagram bu taşımanın nerede biteceğini (2+491) ve geri kalan fazlalığın dışarıya, bir depo sahasına gideceğini söylüyor. Ortalama taşıma mesafesinin yalnızca 54 m çıkması, yarmanın dolguya bitişik olduğunu gösterir; bu kesimin taşıma maliyeti düşüktür ve malzemenin büyük bölümü kamyona yüklenmeden dozerle itilerek taşınabilir.
