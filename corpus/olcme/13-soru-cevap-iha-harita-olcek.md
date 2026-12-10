---
dal: olcme
tur: soru-cevap
baslik: Öğrenci soruları: İHA haritası, ölçmecinin işi, ölçek ve CBS
dil: tr
---

# Öğrenci soruları: İHA haritası, ölçmecinin işi, ölçek ve CBS

**Öğrenci:** Hocam, İHA ile çıkarılan harita ne kadar doğru? Reklamlarda santimetre diyorlar.

**Hoca:** Duruma göre değişir; üç şeye bakarsın. Birincisi görüntünün çözünürlüğü, yani bir pikselin arazide kapladığı kenar uzunluğu. Yaklaşık 100 m yükseklikten uçan sıradan bir kamerayla bu 2–3 cm olur. Yer kontrol noktaları iyi dağıtılmış bir blokta yatay doğruluk bunun bir iki katı, yükseklik doğruluğu iki üç katı kadardır; yani santimetre değil birkaç santimetre.

İkincisi, modelin ülke koordinat sistemine nasıl oturduğu. Alana yerleştirdiğimiz işaretli noktaların koordinatı GNSS alıcısıyla ölçülür ve model bunlara bağlanır. Noktalar RTK ile 2 cm'lik bir doğrulukla ölçüldüyse harita da en fazla o kadar doğrudur, o noktalardan daha doğru olamaz. Noktalar alanın yalnızca bir köşesine toplanmışsa model öbür uçlarda kıvrılır. Dürüst bir doğruluk iddiası için, modeli kurarken kullanmadığın bağımsız kontrol noktalarıyla sınamak gerekir.

Üçüncüsü yüzey: İHA yerin kendisini değil, görünen en üst yüzeyi, yani ağaç tepesini, çatıyı, otun üstünü görür. Su, cam, tertemiz kum ya da kar gibi birörnek yüzeylerde yazılım ortak noktaları bulamaz. Sonuç: İHA haritası kazı hacmi, vaziyet ve geniş saha için çok iyidir; yükseklik doğruluğunun milimetre olması gereken kot işlerinde nivo yerini korur.

**Öğrenci:** Ölçmeci şantiyede tam olarak ne yapar?

**Hoca:** Çoğunu iki şeye indirebilirsin: yeri belirler ve kontrol eder. Sabahın ilk işi poligon noktalarının yerinde olup olmadığına bakmaktır; sonraki bütün ölçüler bu noktalara dayanır. Sonra aplikasyon: kazı sınırı, aks, kolon, perde, ardından kot verme. Beton dökülmeden önce kalıbın aksına ve kotuna bakar, şeritle ölçtüğü bir uzunluğu projedekiyle karşılaştırır. Yapı bittiğinde ise ne yapıldığını ölçer: yapının gerçek koordinatlarını belgeler. Bunların yanında kazı hacmini, dolgu miktarını ölçerek hakedişe temel olacak bir sayı çıkarır. Yüksek yapılarda ve derin kazılarda oturma ve yer değiştirmeyi izler. Günün sonunda defteri, tutanağı ve koordinat listesini düzenler. Zamanının önemli bir kısmı bu kayıt işine gider ve hata çoğu zaman orada saklanır.

**Öğrenci:** "Büyük ölçekli harita" ne demek? 1/500 mü büyük ölçeklidir, 1/25.000 mi?

**Hoca:** 1/500 büyük ölçeklidir. Ölçek bir kesir; 1/500 = 0,002, 1/25.000 = 0,00004. Büyük olan kesir 1/500. Bu, arazinin daha az küçültüldüğü anlamına gelir: 1/500'lük haritada 1 cm arazide 5 m, 1/25.000'lik haritada 250 m. Sık yapılan yanlış, "büyük ölçekli"yi "geniş alanlı" sanmaktır; ters çıkar, büyük ölçekli harita küçük bir alanı ayrıntılı gösterir.

Ayrıntı bu kadar farklı çünkü çizimin doğruluğu sınırlıdır. Kâğıda çizilen bir noktanın doğruluğu yaklaşık 0,2 mm kabul edilir. Bu, 1/500'de arazide 10 cm, 1/25.000'de 5 m eder. 1/500'lük bir haritada bina köşesi, kaldırım ve kapak ayrı ayrı çizilir; 1/25.000'de aynı bina bir nokta kadar yer tutar ve çoğu zaman hiç gösterilmez. İnşaat işleri 1/500 ile 1/1.000 arasında harita ister; 1/25.000'lik topografik harita ise bir yol güzergâhını ya da bir barajın yerini seçmek gibi ön çalışmada işe yarar.

**Öğrenci:** CBS bir harita mıdır?

**Hoca:** Hayır, bir bilgi sistemidir. Harita yalnızca görüntüdür. CBS ise her nesneyi koordinatına bağlı bir kayıt olarak saklar: parsel, boru, kablo, sondaj. Her kaydın yanında bir özellik tablosu vardır ve bu kayıtlar katman hâlinde üst üste bindirilir. "Bu parselin içinden geçen doğal gaz boruları hangileri?" diye sorabilirsin; harita bu soruya cevap veremez. Ölçme CBS'nin veri kaynağıdır; koordinat sistemleri farklıysa katmanlar birbirine oturmaz, bu yüzden hepsi aynı sistemde tutulur.

**Öğrenci:** Lazer tarama İHA'dan nasıl ayrılıyor? Nokta bulutu neyi ölçüyor?

**Hoca:** İHA bir taşıyıcıdır; üzerine kamera da lazer tarayıcı da takılabilir. Asıl fark, fotoğraftan hesapla ölçmek ile lazerle doğrudan ölçmek arasındadır. Lazer tarayıcı mesafeyi doğrudan ölçer. Her lazer atışı için bir uzunluk ve bir yön kaydeder; bunlardan o noktanın koordinatı hesaplanır. Nokta bulutu bu noktaların milyonlarcasından oluşur. İHA'nın fotoğraf yoluyla ürettiği bulut ise bir hesap sonucudur. Lazer ışını ağaç yaprakları arasından yere inebilir; fotoğraf bunu yapamaz. Yersel tarayıcı tünel, mekanik oda ve köprü altı gibi İHA'nın giremediği yerlerde işe yarar. Bulut kendi başına bir yüzey ya da model değildir; yüzey ya da hacim elde etmek için işlenmesi gerekir.

**Öğrenci:** Kazı hacmi nasıl bulunur? İHA ile mi, yoksa eski yöntemle mi?

**Hoca:** İkisiyle de bulunur ve ikisini karşılaştırmak en iyisidir. Eski yöntemde kazı alanı boyunca belli aralıklarla enkesitler alınır. Her kesitin kazı alanı hesaplanır, iki ardışık kesitin alanlarının ortalaması aralıkla çarpılır ve toplanınca hacim çıkar. Kesit aralığı küçüldükçe sonuç iyileşir. İHA ile ise kazıdan önce ve sonra ayrı uçuşlarla iki yüzey modeli üretilir; ikisinin farkı hacmi verir. İkinci yöntem bütün yüzeyi kapsadığı için kesitler arasında kalan çukurları da yakalar. İki sonuç birbirinden birkaç yüzde ayrılıyorsa şaşırma; ayrılık büyükse yüzey modellerinden birinde ya da kesitlerde bir hata aranır. Hakedişe esas olacak bir hacimde yüklenici ve idare aynı yöntem ve aynı başlangıç yüzeyi üzerinde anlaşır, çünkü hacim hangi yüzeye göre hesaplandığına bağlıdır.
