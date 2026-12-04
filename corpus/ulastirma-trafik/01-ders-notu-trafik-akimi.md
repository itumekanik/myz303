---
dal: ulastirma-trafik
tur: ders-notu
baslik: Trafik akımının temel büyüklükleri: akım, hız ve yoğunluk
dil: tr
---

# Trafik akımının temel büyüklükleri: akım, hız ve yoğunluk

Bir yolun kenarında durup geçen taşıtlara baktığınızda üç şeyi aynı anda görürsünüz: kaç taşıt geçiyor, hangi hızla gidiyorlar, birbirlerine ne kadar yakınlar. Trafik mühendisliği bu üç gözlemi sayıya çevirir. Akım, hız ve yoğunluk taşıt akımını anlatan üç temel büyüklüktür ve birbirinden bağımsız değildir; biri değişince ötekiler de değişir. Bu notta ilişkinin nasıl kurulduğunu, basit bir modelle nasıl yazıldığını ve nerede yetersiz kaldığını görüyoruz.

## Akım

Akım (q), bir yol kesitinden birim zamanda geçen taşıt sayısıdır ve taşıt/sa ile ölçülür. Sayım kesiti yolun üzerinde hayalî bir çizgidir; sayımcı ya da dedektör bu çizgiyi geçen her taşıtı bir kez sayar. Gözlem süresi çoğu zaman bir saatten kısadır. Dakikada 20 taşıt geçen bir kesitte akım saatte 1.200 taşıttır, ama bu değer yalnızca o dakikaları anlatır; öğle saatinde aynı kesitte akım yarıya düşebilir.

Bir saat içinde gerçekten sayılan taşıt sayısına hacim, kısa bir sayım süresinin saate genişletilmiş değerine akım oranı denir. Zirve saatin içindeki en yüklü 15 dakikanın akım oranı, saatin ortalamasından yüksektir. Bir saatte 1.540 taşıt geçmiş, en yüklü çeyrek saatte 440 taşıt sayılmışsa, o çeyrek saatin akım oranı 440 × 4 = 1.760 taşıt/sa olur. Saatlik hacmin bu orana bölünmesiyle zirve saat faktörü bulunur: 1.540 / 1.760 = 0,875. Faktör 1'e yaklaştıkça yük saat boyunca düzgün dağılmış demektir; küçüldükçe zirve kısa ve sivridir ve tasarımı saatlik ortalamaya göre yapmak yanıltır.

Akımı sayarken taşıtlar eşit sayılmaz. Ağır bir kamyon otomobilden daha fazla yol uzunluğu kaplar, daha yavaş hızlanır ve arkasındakileri yavaşlatır. Bu yüzden kamyon, otobüs ve motosiklet için ayrı katsayılar kullanılır ve akım otomobil eşdeğeri/sa olarak da verilir. Katsayılar eğime, yol tipine ve ağır taşıt oranına göre değişir; sayımın en baştan taşıt türüne göre ayrılması, sonradan bu çevirmeyi yapabilmenin tek yoludur.

## Hız: iki ortalama

Tek bir taşıtın hızı belli bir sayıdır, ama bir akımın hızı bir ortalamadır ve ortalamanın nasıl alındığı sonucu değiştirir. Zaman ortalama hızı, yol üzerindeki bir noktadan belirli bir süre içinde geçen taşıtların anlık hızlarının aritmetik ortalamasıdır. Radar ve çift döngülü dedektör bunu ölçer. Mekân ortalama hızı ise belirli bir yol parçasında bulunan taşıtların ortalama hızıdır ve parça uzunluğunun, taşıtların ortalama seyahat süresine bölünmesiyle hesaplanır.

Küçük bir örnek farkı gösterir. Bir kilometrelik bir parçayı dört taşıt sırasıyla 60, 60, 90 ve 120 saniyede geçsin; hızları saatte 60, 60, 40 ve 30 kilometredir. Zaman ortalama hızı (60 + 60 + 40 + 30) / 4 = 47,5 km/sa çıkar. Mekân ortalama hızı için ortalama seyahat süresine bakılır: (60 + 60 + 90 + 120) / 4 = 82,5 sn; 1 km / 82,5 sn = 3.600 / 82,5 = 43,6 km/sa. Aynı dört taşıt iki farklı "ortalama hız" verdi. Bunun nedeni, hızlı taşıtların bir noktadan birim zamanda daha çok geçmesi ve nokta gözleminde ortalamada fazla temsil edilmesidir. Nokta ölçümlerinden hesaplandığında mekân ortalama hızı, hızların harmonik ortalamasına eşittir ve zaman ortalama hızından büyük olamaz; hızlar birbirine ne kadar yakınsa iki değer o kadar yaklaşır.

Hangi ortalamanın kullanılacağı, sorulan sorudan gelir. Bir noktadaki hız sınırı ihlallerini ölçen radar doğal olarak zaman ortalama hızını verir. Akım, yoğunluk ve hız arasındaki ilişkide ise mekân ortalama hızı geçerlidir; aşağıda göreceğimiz q = k·v bağıntısındaki v, mekân ortalama hızıdır. Saha ölçümü zaman ortalama hızını verdiğinde bunu doğrudan modele koymak yoğunluğu olduğundan düşük tahmin ettirir.

## Yoğunluk

Yoğunluk (k), birim yol uzunluğundaki taşıt sayısıdır; birimi taşıt/km, çok şeritli yollarda taşıt/km/şerittir. Yolun üstünden bir fotoğraf çekseniz, fotoğraftaki taşıt sayısını yol uzunluğuna bölerek yoğunluğu bulurdunuz. Sahada böyle bir görüntü nadiren vardır. Yola gömülü döngü dedektörü, üstünde taşıt bulunduğu zamanın gözlem süresine oranını, yani doluluğu ölçer. Yoğunluk bundan, ortalama taşıt boyu ve dedektör boyu kabulüyle tahmin edilir. Hız da biliniyorsa k = q / v ile dolaylı olarak hesaplanabilir.

Yoğunluğun üst sınırı vardır: taşıtlar arka arkaya, kıpırdamadan durduğunda ulaşılan sıkışma yoğunluğu (k_j). Bir otomobile, boyu ve duruşta bıraktığı boşlukla birlikte yaklaşık 6,5 ile 8,5 metre yer düşer; bu da şerit başına yaklaşık 120 ile 155 taşıt/km demektir. Öbür uçta yoğunluk sıfıra yaklaşır: yolda neredeyse hiç taşıt yoktur ve tek başına kalan sürücü serbest akım hızıyla gider.

## Aralık ve ara mesafe

Akımı ve yoğunluğu taşıtların gözünden de ifade edebiliriz. Ardışık iki taşıtın aynı noktadan geçişi arasındaki süre zaman aralığıdır; ortalaması 3.600 / q saniyedir. Aynı iki taşıtın ön uçları arasındaki mesafe ara mesafedir; ortalaması 1.000 / k metredir. Akım 1.800 taşıt/sa ise ortalama zaman aralığı 2 sn'dir; yoğunluk 25 taşıt/km ise ortalama ara mesafe 40 m'dir. İkisini hız bağlar: 40 m'yi 2 sn'de alan taşıt saniyede 20 m, yani 72 km/sa hızla gidiyordur. Gerçekten de 25 taşıt/km × 72 km/sa = 1.800 taşıt/sa.

Zaman aralığı, şerit başına akımın neden bir tavana dayandığını da gösterir. Sürücüler öndeki taşıtla arasında genellikle 1,5 ile 2 saniyenin altına inmeyen bir aralık bırakır; 3.600 / 2 = 1.800 ve 3.600 / 1,5 = 2.400 olduğuna göre, şerit başına akımın saatte 2.400 taşıt civarını aşması beklenmez. Yolun geometrisi ve taşıt bileşimi bu sınırın hangi yüksekliğe oturacağını belirler.

## q = k·v

Bu eşitlik bir varsayım değil, sayma işleminin kendisidir. Düzgün akan bir akımda, bir kesitin gerisindeki yolun uzunluğu v kilometre olsun ve taşıtlar v km/sa hızla ilerlesin. Bir saat sonunda o parçadaki bütün taşıtlar kesiti geçmiş olur. Parçada k·v taşıt bulunduğuna göre, bir saatte geçen taşıt sayısı, yani akım, q = k·v'dir. Bağıntıdaki hız mekân ortalama hızıdır, çünkü yoğunluk da anlık bir yol parçası için tanımlıdır.

Akışkanlar mekaniğinden gelen biri bu eşitliği hemen tanır. Bir açık kanalda debi, kesit alanı ile ortalama hızın çarpımıdır (Q = A·V). Kesit alanı, kanalın birim uzunluğundaki su hacmidir; trafikte onun karşılığı birim uzunluktaki taşıt sayısı, yani yoğunluktur. Taşıt akımı debiye, yoğunluk kanalın birim uzunluğundaki su miktarına benzer. İki sistemde de bir büyüklük korunur: giriş ve çıkış yoksa suyun hacmi de taşıtların sayısı da yoldan kaybolmaz. Bu korunum, aşağıda şok dalgasının hızını çıkarırken bize yetecek.

## Greenshields modeli

Üç büyüklük q = k·v ile bağlıdır, ama bu tek eşitlik üç bilinmeyeni belirlemez; hız ile yoğunluk arasında ikinci bir bağıntı gerekir. Bu bağıntıyı kuran modellerin en yalınlarından biri Greenshields modelidir ve doğrusaldır: yoğunluk arttıkça hız doğrusal azalır.

v = v_f · (1 − k/k_j)

Burada v_f serbest akım hızıdır, yani yolda tek başına giden bir sürücünün tuttuğu hız. k = 0'da v = v_f; k = k_j'de v = 0. İfadeyi q = k·v içine yazarsak akımın yoğunlukla değişimini buluruz:

q = v_f · k · (1 − k/k_j)

Bu bir paraboldür. Yoğunluk sıfırken akım sıfırdır, çünkü yolda taşıt yoktur; yoğunluk k_j olunca da sıfırdır, çünkü kimse hareket etmez. İkisinin arasında bir en büyük değer vardır. Parabolün tepesi k = k_j/2'dedir ve orada hız v_f/2, akım v_f·k_j/4 olur. Bu en büyük akım kapasitedir. Yani modele göre kapasite, serbest akım hızıyla sıkışma yoğunluğunun çarpımının dörtte biridir.

Parabolün iki kolu vardır. Yoğunluğu kapasite yoğunluğundan küçük olan kolda taşıtlar rahattır; yoğunluk artarsa akım da artar. Kapasite yoğunluğunun ötesinde yoğunluk artmaya devam ettikçe akım düşer, çünkü hızdaki oransal azalma yoğunluktaki oransal artıştan büyüktür. Aynı akım değeri iki ayrı durumda görülebilir: seyrek ve hızlı akım ile yoğun ve yavaş akım. Yalnızca akımı veren bir sayım dedektörü bu iki durumu ayıramaz; hız ya da doluluk bilgisi gerekir.

Model, yalınlığı nedeniyle öğretimde ve ilk hesaplarda işe yarar, ama gerçekliği tam anlatmaz. Ölçümlerde kapasiteye ulaşıldığında yoğunluk, modelin verdiği k_j/2'den genellikle daha düşüktür ve kapasitedeki hız serbest akım hızının yarısından belirgin biçimde yüksektir. Taşıtlar yoğunluk arttığı hâlde bir süre hızlarını korur; hız düşüşü kapasite noktasından sonra keskinleşir.

## Kapasite ve hizmet düzeyi

Kapasite yalnızca bir model sonucu değildir; yolun geometrisine, şerit genişliğine, taşıt bileşimine ve denetim biçimine bağlı bir özelliktir. Aynı yolun kapasitesi ağır taşıt oranı arttıkça ya da şerit daraldıkça düşer. Kapasiteyi ölçmek kolay değildir; yalnızca sıkışıklığın başladığı anın hemen öncesinde ölçülen en büyük akım, kapasiteye yakın bir değerdir.

Akım kapasiteye yaklaştıkça sürücü çevresindeki taşıtlardan daha çok etkilenir: şerit değiştirmek, hızlanmak, istenen hızı tutmak güçleşir. Sürücünün bu deneyimini derecelendirmek için hizmet düzeyi kavramı kullanılır. A'dan F'ye altı düzey vardır; A serbest akımı, F zorlanmış, kuyruklu akımı anlatır. Kesintisiz akım yollarında düzey çoğunlukla yoğunluğa göre, kavşak yaklaşımlarında gecikmeye göre belirlenir. Bir yolun hizmet düzeyi yalnızca akımın büyüklüğüne bakılarak söylenemez; akımın kapasiteye oranı da gerekir.

Sıkışıklığın başlaması ile bitmesi aynı akımda olmaz. Darboğaza gelen akım kapasiteyi aşınca kuyruk oluşur; kuyruktan çıkan akım ise çoğu zaman, sıkışıklığa girmeden önce ölçülen en büyük akımdan bir miktar düşüktür. Nedenleri arasında, kuyruktan çıkan sürücülerin daha geniş boşluk bırakması ve hızlanmanın gecikmesi sayılır.

Bu ilişkilerin hangi akım türü için yazıldığını da belirtelim. Otoyolda ya da kavşaksız bir ana yolda taşıtlar dışarıdan bir engelle durdurulmaz; yukarıdaki ilişkiler esas olarak bu kesintisiz akım için geçerlidir. Sinyalize bir kavşak yaklaşımında ise akım sinyalle düzenli olarak kesilir ve kapasite, yolun kendisinden çok yeşil sürenin devre süresine oranına bağlıdır.

Aynı büyüklüklerin toplu taşımadaki karşılıkları da vardır. Bir otobüs hattında akım saatteki sefer sayısıdır, hız ise duraklarda geçen süreyi de içeren işletme hızıdır. Metro hattında sefer sıklığını istasyondaki durma süresi sınırlar.

## Şok dalgaları

Yol boyunca farklı iki akım durumu birbirine komşu olabilir: gerideki yol seyrek ve hızlı akıyor, öndeki yol yoğun ve yavaş. İki durumu ayıran sınır çoğu zaman sabit durmaz, hareket eder; iki durumun akımı eşitse, örneğin bir darboğazın önündeki kuyruğun başında, yerinde kalır. Bu sınırın yayılmasına şok dalgası denir. Hızı, taşıtların korunumundan çıkar. Gerideki durumun akım ve yoğunluğu (q₁, k₁), öndekinin (q₂, k₂) ise sınırın yol boyunca hızı:

w = (q₂ − q₁) / (k₂ − k₁)

olur. Pozitif w, sınırın taşıtlarla aynı yönde ilerlediğini; negatif w ise geriye, akıma ters yönde yürüdüğünü gösterir. Bir kuyruğun sonu çoğu zaman geriye doğru yürür: kuyruğa yeni gelen taşıtlar durur, arkalarına yenileri eklenir, sınır geri kayar.

Bu dalganın su akımındaki karşılığı hidrolik sıçramadır. Hızlı ve sığ akan su, yavaş ve derin suya çarptığında bir süreksizlik oluşur; trafikte de seyrek ve hızlı akım yoğun ve yavaş akıma çarptığında yoğunluk bir sınırda sıçrar. Benzerlik bununla sınırlıdır; dalganın yönünü ve hızını benzetme değil, yukarıdaki korunum bağıntısı verir.

Sinyalli bir kavşakta yeşil yanınca öndeki sürücü kısa bir tepki süresinden sonra kalkar, beşinci sıradaki birkaç saniye sonra; bu kalkış dalgası da kuyruk boyunca geriye ilerler ve kuyruğun tamamen çözülmesi, kuyruk uzunluğuyla orantılı bir süre alır. Bir kaza sonrası yolun açılması sıkışıklığı hemen bitirmez: dalga geriye hareket ettiği sürece daha geride kalan taşıtlar yavaşlamaya devam eder. Aynı şey tek şeridin kapandığı bir köprü girişinde de görülür; darboğazdan çıkan akım kapasiteyle sınırlıdır, gelen akımın kapasiteyi aşan kısmı kuyruğu uzatır.

## Veriye bakış

Üç büyüklükten akım ve hız doğrudan ölçülür, yoğunluk ise çoğu zaman dolaylı bulunur. Yola gömülü bir döngü dedektörü her taşıtı sayar (akım) ve üzerinde taşıt bulunduğu süreyi toplar (doluluk). Aralarında bilinen bir mesafe olan iki döngü, bir taşıtın iki döngü arasındaki geçiş süresinden hızı verir. Radar ve kamera da sayım ve hız üretir. Veri 30 saniyelik, 1 dakikalık ya da 5 dakikalık aralıklarla toplanır. Aralık kısaldıkça sıkışıklığın başlangıcı daha net yakalanır, ama değerler daha çok oynar. Hangi aralığın seçileceği verinin ne için kullanılacağına bağlıdır: planlama için saatlik değerler yeter, kavşak sinyalinin ayarında ise daha ince çözünürlük aranır.

Sayım kesitinin yeri de sonucu etkiler. Durak, giriş çıkış ve kavşak yaklaşımları akımı bozar; sayım için mümkünse bu etkilerden uzak, taşıtların düzgün aktığı bir yol parçası seçilir. Kesit bir kavşağın durma çizgisine çok yakınsa, sayılan şey yolun akımı değil sinyalin ritmidir.
