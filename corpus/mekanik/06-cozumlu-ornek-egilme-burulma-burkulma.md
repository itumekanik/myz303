---
dal: mekanik
tur: cozumlu-ornek
baslik: Çözümlü örnekler: kirişte gerilme, konsolda sehim, milde burulma ve kolonda burkulma
dil: tr
---

# Çözümlü örnekler: kirişte gerilme, konsolda sehim, milde burulma ve kolonda burkulma

Bu dört problemde elemanın mesnet tepkileri ya da iç kuvvetleri bulunmuş sayılır; asıl iş, eğilme momenti, kesme kuvveti, burulma momenti ve eksenel yükü gerilmeye, sehime, dönmeye ve kritik yüke çevirmektir. Hesaplar N ve mm birimleriyle yapılır, sonuçlar kN ve MPa olarak verilir. Her ara sonuç yazıldı; bir sayı gözünüze garip gelirse, bir önceki satıra dönüp birimini sınayın.

## Problem 1: Çelik I kirişte eğilme ve kayma gerilmesi

**Verilenler.** Açıklığı L = 5,0 m olan basit mesnetli bir çelik kiriş, kendi ağırlığı dâhil q = 20 kN/m düzgün yayılı yük taşıyor. Kesit kaynaklı bir I profildir: iki başlığın her biri 150 mm × 12 mm, gövde 8 mm kalınlığında ve 276 mm yüksekliğinde; toplam kesit yüksekliği h = 300 mm. Akma dayanımı 235 MPa olan sünek bir çelik kullanılmıştır.

**İstenen.** En büyük eğilme gerilmesi, gövdenin üst ucundaki eğilme gerilmesi ve gövdedeki en büyük kayma gerilmesi.

**Çözüm.** Önce kesit tesirlerini buluruz. Orta kesitteki eğilme momenti M = q·L²/8 = 20·5,0²/8 = 62,5 kN·m'dir. Mesnetteki kesme kuvveti V = q·L/2 = 20·5,0/2 = 50 kN olur.

Atalet momentini, dış dikdörtgenden boşlukları çıkararak buluruz: I = [150·300³ − (150 − 8)·276³]/12 = (4,050·10⁹ − 2,985·10⁹)/12 = 8,871·10⁷ mm⁴. Kesit modülü W = I/c = 8,871·10⁷/150 = 5,914·10⁵ mm³'tür.

En büyük eğilme gerilmesi alt ve üst liflerde oluşur: σ = M/W = 62,5·10⁶/5,914·10⁵ = 105,7 MPa. Gövdenin üst ucu tarafsız eksenden 138 mm uzakta olduğundan σ = M·y/I = 62,5·10⁶·138/8,871·10⁷ = 97,2 MPa bulunur. Dikkat edin: gövdenin ucu başlıkla neredeyse aynı gerilmeyi taşıyor, çünkü gerilme tarafsız eksenden uzaklıkla doğrusal artıyor.

Kayma gerilmesi için tarafsız eksenin bir tarafındaki alanın statik momentini hesaplarız. Başlığın katkısı 150·12·144 = 259.200 mm³, gövdenin yarısının katkısı 8·138·69 = 76.176 mm³'tür. Toplam Q = 335.376 mm³ olur. τ = V·Q/(I·b) formülüyle (b burada gövde kalınlığı, 8 mm) tarafsız eksende τ = 50.000·335.376/(8,871·10⁷·8) = 23,6 MPa bulunur. Gövdenin başlıkla birleştiği yerde Q yalnızca başlık alanından gelir (259.200 mm³) ve τ = 18,3 MPa'ya iner. Kıyas için gövdenin ortalama kayma gerilmesi V/(276·8) = 22,6 MPa'dır.

**Yorum.** Eğilme gerilmesi 105,7 MPa, çeliğin akma dayanımı olan 235 MPa'nın yarısından az; güvenlik katsayısı yaklaşık 2,2'dir. Kayma gerilmesi ise çok daha düşüktür ve gövde alanına bölünen ortalama değerden yalnızca yüzde 4 fazladır. I profillerde kesme kuvvetinin gövde alanına bölünmesi çoğu zaman yeterli bir tahmindir. Eğilme gerilmesi başlıklarda, kayma gerilmesi gövdede toplanmıştır.

Kirişin orta noktasındaki sehimini de hesaplayalım: δ = 5·q·L⁴/(384·E·I) = 5·20·5.000⁴/(384·200.000·8,871·10⁷) = 9,2 mm. Bu sehim açıklığın yaklaşık 545'te biridir. Bu kirişte sehim açıklığın 545'te biridir ve yaygın sınırların içindedir; ama açıklık büyüdükçe sehim, gerilmeden önce sınırlayıcı olur. Gerilme kontrolü kirişin kırılmayacağını, sehim kontrolü ise sarkmanın kabul edilebilir kalacağını söyler; iki kontrol ayrı ayrı yapılır.

Bu kirişin başlıkları gövdeye kaynakla bağlıysa kayma, kaynak dikişlerinde de iletilmelidir. Birleşme kesitinin başlık tarafındaki statik moment Q = 259.200 mm³ olduğundan, kirişin boyunca her milimetrede iletilen kuvvet V·Q/I = 50.000·259.200/8,871·10⁷ = 146 N/mm'dir. Başlığın iki yanında birer dikiş varsa her dikişe 73 N/mm düşer. Mesnete yakın bölgede kesme kuvveti en büyük olduğu için dikişin ihtiyacı da orada en büyüktür; açıklık ortasına doğru kesme kuvveti sıfıra indiğinde dikişteki kuvvet de sıfıra iner.

## Problem 2: Konsol kirişin ucundaki sehim ve dönme

**Verilenler.** Boyu L = 2,5 m olan, bir ucu ankastre çelik bir konsol kirişin serbest ucuna P = 12 kN'luk düşey kuvvet etkiyor. Kesitin atalet momenti I = 8,0·10⁷ mm⁴ (8.000 cm⁴), elastisite modülü E = 200 GPa'dır.

**İstenen.** Ucun sehimi ve dönme açısı; yükün iki katına çıkması ve boyun iki katına çıkması durumunda sehimin ne olacağı; ayrıca ucun sehimini 2 mm'ye indirmek için gereken atalet momenti.

**Çözüm.** Birimleri N ve mm'ye çeviririz: P = 12.000 N, L = 2.500 mm, E = 200.000 MPa. Konsolun uç sehimi δ = P·L³/(3·E·I) olduğundan:

δ = 12.000·2.500³/(3·200.000·8,0·10⁷) = 1,875·10¹⁴/4,8·10¹³ = 3,91 mm.

Uçtaki dönme açısı θ = P·L²/(2·E·I) = 12.000·2.500²/(2·200.000·8,0·10⁷) = 7,5·10¹⁰/3,2·10¹³ = 2,34·10⁻³ rad ≈ 0,134°'dir. Ankastre uçtaki eğilme momenti P·L = 12·2,5 = 30 kN·m'dir.

Sehim, boyun yaklaşık 640'ta biri kadardır: 2.500/3,91 = 640. Yük iki katına çıkarsa sehim de iki katı, yani 7,81 mm olur. Boy iki katına çıkıp 5,0 m olursa sehim üçüncü kuvvetle büyür: 3,91·2³ = 31,25 mm, yani sekiz katı.

Ucun sehimini 2 mm'ye indirmek için gereken atalet momentini aynı formülden çıkarırız: I = P·L³/(3·E·δ) = 12.000·2.500³/(3·200.000·2) = 1,56·10⁸ mm⁴ (15.600 cm⁴). Bu değer mevcut kesitin atalet momentinin yaklaşık 1,95 katıdır; yani sehimi yarıya indirmek için kesit ataletini kabaca iki katına çıkarmak gerekir.

**Yorum.** Konsol kirişte sehim, boyla çok hızlı büyür. Aynı yükü taşıyan 5 m'lik konsolun ucu, yarısı uzunluğundaki konsolun ucundan sekiz kat daha fazla aşağı iner. Bir kirişte sehim sorunu varsa, boyu kısaltmak ya da kesit yüksekliğini artırmak en etkili çaredir. Dönme açısı küçüktür; 0,13°'lik bir dönmeyi gözle görmek mümkün değildir, ama konsola bağlanan bir cam ya da cephe elemanı için fark yaratabilir. Hesap, ankastre ucun hiç dönmediğini varsayar. Gerçekte konsolun bağlandığı kolon ya da duvar da biraz döner ve bu dönme, konsol boyuyla çarpılarak uç sehimine eklenir. Örneğin ankastre uç yalnızca 0,05° dönse, 2,5 m'lik konsolun ucuna ek olarak yaklaşık 2,2 mm sehim katar.

## Problem 3: Dolu ve içi boş milde burulma

**Verilenler.** Çapı d = 60 mm olan dolu çelik bir mil, L = 1,2 m boyunda ve T = 2,4 kN·m burulma momenti taşıyor. Kayma modülü G = 80 GPa'dır. Aynı dış çaplı, 40 mm iç çaplı içi boş bir mil de karşılaştırılacaktır.

**İstenen.** Dolu milde en büyük kayma gerilmesi ve burulma açısı; içi boş mil için aynı değerler; malzeme tasarrufunun ne kadar olduğu; ayrıca izin verilen kayma gerilmesi 100 MPa ise dolu mil için gereken en küçük çap.

**Çözüm.** Dolu milin polar atalet momenti J = π·60⁴/32 = 1,272·10⁶ mm⁴'tür. T = 2,4·10⁶ N·mm olduğundan dış yüzeyde τ = T·r/J = 2,4·10⁶·30/1,272·10⁶ = 56,6 MPa bulunur. Burulma açısı φ = T·L/(G·J) = 2,4·10⁶·1.200/(80.000·1,272·10⁶) = 0,0283 rad ≈ 1,62°'dir.

İçi boş milde J = π·(60⁴ − 40⁴)/32 = π·(12.960.000 − 2.560.000)/32 = 1,021·10⁶ mm⁴ olur. Buradan τ = 2,4·10⁶·30/1,021·10⁶ = 70,5 MPa ve φ = 2,4·10⁶·1.200/(80.000·1,021·10⁶) = 0,0353 rad ≈ 2,02°'dir.

Kesit alanları: dolu mil π·60²/4 = 2.827 mm², boru π·(60² − 40²)/4 = 1.571 mm². Boru, dolu milin alanının yüzde 55,6'sı kadardır; J ise yüzde 80,2'si kadardır.

Dolu milde izin verilen kayma gerilmesi 100 MPa olsaydı gereken çap, τ = 16·T/(π·d³) bağıntısından d³ = 16·2,4·10⁶/(π·100) = 1,222·10⁵ mm³ ve d = 49,6 mm ≈ 50 mm bulunurdu. Verilen 60 mm'lik mil bu sınırın epeyce altında gerilir; çap küçüldükçe gerilmenin çapın küpüyle ters orantılı arttığına dikkat edin.

Milin burulma açısının 1°'yi aşmaması da isteniyorsa durum değişir. φ = 32·T·L/(π·G·d⁴) ifadesinden φ = 1° = 0,01745 rad için d⁴ = 32·2,4·10⁶·1.200/(π·80.000·0,01745) = 2,10·10⁷ mm⁴ ve d = 67,7 mm ≈ 68 mm bulunur. Gerilme koşulu 50 mm'lik bir mile yetiyordu; açı koşulu 68 mm istiyor. İki koşuldan büyük çıkanı, yani 68 mm'yi seçmek gerekir. Bu, dayanım değil, rijitliğin tasarımı belirlediği tipik bir örnektir.

**Yorum.** Malzemenin yüzde 44'ünü çıkarmamıza rağmen burulma rijitliği yalnızca yüzde 20 düştü. Çıkardığımız çekirdek, zaten az gerilen kısımdı. Gerilme yüzde 25 arttı (56,6 yerine 70,5 MPa), bu fark kabul edilebilir; mil daha az çelikle aynı momenti taşıyor. Burulma açısını sınırlamak gereken yerlerde ise burulma açısındaki yüzde 25'lik artışa (1,62° yerine 2,02°) bakmak gerekir. Milin ucundaki dönme, makinenin ya da bağlı elemanın çalışmasını bozacak kadar büyükse boru çapı büyütülmelidir.

## Problem 4: Narin bir çelik kolonun Euler yükü

**Verilenler.** Çapı 40 mm olan dolu dairesel kesitli çelik bir kolon, L = 2,0 m boyundadır. İki ucu mafsallıdır. E = 200 GPa, akma dayanımı 235 MPa'dır. Güvenlik katsayısı olarak 2,5 kabul edilecektir.

**İstenen.** Kritik yük, narinlik, kritik gerilme ve izin verilen yük; ayrıca mesnet koşulları değişirse kritik yükün ne olacağı.

**Çözüm.** Kesit alanı A = π·40²/4 = 1.257 mm², atalet momenti I = π·40⁴/64 = 1,257·10⁵ mm⁴'tür. Atalet yarıçapı i = √(I/A) = 10,0 mm bulunur. İki ucu mafsallı çubukta K = 1 olduğundan narinlik λ = K·L/i = 2.000/10 = 200 olur.

Kritik yük P_kr = π²·E·I/(K·L)² = 9,870·200.000·1,257·10⁵/2.000² = 62,0 kN'dur. Kritik gerilme σ_kr = 62.000/1.257 = 49,3 MPa'dır; bu, π²·E/λ² = 9,870·200.000/200² = 49,3 MPa değerini doğrular. 49,3 MPa, orantılı sınırın çok altında kaldığı için Euler formülü geçerlidir.

İzin verilen yük P_izin = 62,0/2,5 = 24,8 kN olur. Karşılaştırma için kolonun ezilme yükü 235·1.257 = 295 kN'dur: yani kolon, malzemesinin taşıyabileceği yükün yaklaşık beşte biriyle burkulur.

Mesnet koşulları değişirse: bir ucu ankastre, öteki ucu serbest olduğunda K = 2 ve P_kr = 62,0/4 = 15,5 kN; bir ucu ankastre, öteki ucu mafsallı olduğunda K = 0,7 ve P_kr = 126,6 kN; iki ucu ankastre olduğunda K = 0,5 ve P_kr = 248,1 kN bulunur; ancak bu durumda narinlik 100'e iner ve Euler formülü geçerlilik sınırına dayanır (son paragrafa bakın).

**Yorum.** Kolon çok narin olduğu için yük malzemenin dayanımına yaklaşmadan burkulma belirleyicidir. Uç koşullarının etkisi büyüktür: iki ucu ankastre kolon, aynı kolonun serbest uçlusundan on altı kat daha fazla yük taşır. Burkulma hesabında önce mesnet koşulunu doğru tanımlamak gerekir; formül sonrasında yalnızca sayı verir.

Kolonu yarı yükseklikte yanal olarak tutarsak burkulma boyu 1,0 m olur ve P_kr = 248 kN'a, yani dört katına çıkar. Bu durumda σ_kr = 248.000/1.257 = 197 MPa, λ = 100 bulunur; orantılı sınırın hemen yanındayız ve Euler formülünün geçerlilik sınırına dayanmışız demektir. Bundan sonra kolonun burkulması malzemenin ezilmesiyle iç içe girer ve formüle tam güvenmek doğru olmaz. Yalnızca bir bağ eklemek yetmez; kolonun hangi narinlik bölgesinde çalıştığını da bilmek gerekir.
