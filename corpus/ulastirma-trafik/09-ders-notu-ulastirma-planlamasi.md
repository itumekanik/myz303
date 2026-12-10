---
dal: ulastirma-trafik
tur: ders-notu
baslik: Ulaştırma planlaması: yolculuk talebi, dört aşamalı model, otopark ve talep yönetimi
dil: tr
---

# Ulaştırma planlaması: yolculuk talebi, dört aşamalı model, otopark ve talep yönetimi

Bir yolun genişletilip genişletilmeyeceğine ya da bir metro hattının yapılıp yapılmayacağına karar vermeden önce sorulması gereken soru basit görünür: kaç kişi, nereden nereye, hangi araçla gitmek istiyor? Trafik akımı kuramı yoldaki taşıtları anlatır; planlama ise taşıtlardan önce gelen yolculukları. Bu notta yolculuk talebinin nasıl tanımlandığını, bir kentte yolculukların dört aşamalı bir modelle nasıl kestirildiğini ve talebi yönetmenin yeni altyapının yerini ne ölçüde tutabileceğini görüyoruz.

## Yolculuk talebi

Hiç kimse yol kullanmak için yola çıkmaz. İnsanlar işe, okula, alışverişe ya da bir akrabaya gitmek için çıkar ve yolu bunun aracı olarak kullanır. Ulaştırma talebi bu nedenle türetilmiş taleptir: faaliyetlerin nerede yapıldığından doğar. Konutların, iş yerlerinin ve okulların kentte nasıl dağıldığı, yolculuğun nerede ve ne kadar çıkacağını büyük ölçüde belirler; arazi kullanımına dokunmadan yalnızca ulaşım sistemini değiştirmek bu yüzden sınırlı sonuç verir.

Planlamada yolculuk, bir amaçla bir çıkış noktasından bir varış noktasına yapılan tek yönlü harekettir. Amaçlar eve dayalı ve eve dayalı olmayan diye ayrılır. İşe gidiş, okula gidiş ve alışveriş bir ucu konut olan yolculuklardır; iş yerinden öğle yemeğine çıkmak ise eve dayalı olmayan yolculuktur. Amaç önemlidir, çünkü her amacın zamanı ve esnekliği farklıdır: işe ve okula gidiş sabah zirvesinde yığılır ve ertelenemez, alışveriş gün boyunca yayılır ve süre, ücret ya da konfor değişince saatini, türünü ya da hedefini daha kolay değiştirir. Sabah yolculukların çoğu çevreden merkeze, akşam merkezden çevreye doğrudur; aynı yolun iki yönü aynı saatte farklı yüklenir ve planlamada çoğu kez en yüklü yön ve en yüklü saat esas alınır.

Eve dayalı yolculuklarda yolculuğun ev ucuna üretim, öbür ucuna çekim denir. Konut ağırlıklı bir bölge bu yüzden sabah da akşam da yolculuk üretir, iş merkezi yolculuk çeker; değişen yöndür: sabah yolculuklar üretim bölgesinden çıkar, akşam oraya döner. Yalnızca sabah zirvesi için kurulan bir modelde çıkış ve varış sayıları doğrudan kullanılabilir.

## Veri: bölgeler, hane anketi ve sayımlar

Çalışma alanı trafik analiz bölgelerine ayrılır. Bölge, arazi kullanımı bakımından yaklaşık benzer, birkaç bin kişilik bir parçadır; sınırlar mümkün olduğunca ana yol, dere ya da demiryolu gibi doğal kesintilerden geçirilir. Her bölgenin yolculukları, bölgenin ortasında varsayılan bir merkez noktasından başlayıp o noktada biter ve bölge yol ağına bu noktadan bağlanır. Bölgenin içinde kalan kısa yolculuklar ağa yüklenmez.

Yolculukları kimin, ne amaçla ve hangi türle yaptığı hane anketiyle öğrenilir. Seçilen hanelere gidilir; her hane üyesinin belirli bir günde yaptığı her yolculuk için çıkış ve varış yeri, saat, amaç, ulaşım türü ve süre sorulur. Hane büyüklüğü, gelir düzeyi, ehliyetli kişi sayısı ve taşıt sayısı da kaydedilir. Örnek olarak 240.000 haneli bir kentte 4.800 hanenin, yani yüzde 2'sinin ankete katıldığını düşünelim. Genişletme katsayısı 240.000 / 4.800 = 50'dir; anketteki her hane kentte 50 haneyi temsil eder. Ortalama hane büyüklüğü 3,2 kişiyse ankete 4.800 · 3,2 = 15.360 kişi girmiştir; kişi başına günde 2,6 yolculuk bildirilmişse anket 15.360 · 2,6 = 39.936 yolculuk içerir ve katsayıyla genişletilince kentin günlük yolculuk sayısı 39.936 · 50 = 1.996.800, yani yaklaşık 2 milyon çıkar.

Bu sayı kâğıt üzerinde kesin görünür, ama anketin kendi sınırları vardır. Kısa ve yürüyerek yapılan yolculuklar, öğle arasındaki küçük işler unutulur; bazı haneler yanıt vermez ve yanıt vermeyenlerin alışkanlıkları ötekilerden farklı olabilir. Anket sonuçları sayımlarla karşılaştırılır: çalışma alanının çevresindeki giriş ve çıkışlarda yapılan kordon sayımı ile bir nehir ya da demiryolu gibi kesintiyi geçen yolculukları sayan sayımlar. İkisi birbirini tutmuyorsa farkın nedeni bulunmadan modele geçilmez.

## Dört aşamalı model

Kentin gelecekteki yolculuklarını ve bunların yol ağına bindireceği yükü kestirmek için yaygın olarak dört aşamalı model kullanılır. Aşamalar sırasıyla yolculuk üretimi ve çekimi, yolculuk dağılımı, türel ayrım ve atamadır. Girdi, bölgelerin nüfusu, hane sayısı, istihdamı ve taşıt sahipliğidir; çıktı, ağdaki her yol kesiminde taşıt akımı ve her toplu taşıma hattında yolcu sayısıdır. Her aşamanın çıktısı bir sonrakinin girdisidir: üretimi bilmeden dağıtamaz, dağıtmadan türlere ayıramaz, türlere ayırmadan ağa yükleyemezsiniz. Ters yönde de bir bağ vardır. Atamadan çıkan yolculuk süreleri dağılımın ve tür seçiminin girdisi olduğundan, eksiksiz bir model bu döngüyü sonuçlar değişmeyene kadar yineler.

### Üretim ve çekim

Üretim aşaması, her bölgeden belirli bir dönemde, örneğin sabah zirvesinde, kaç yolculuğun çıkacağını kestirir. En yalın yöntem çapraz sınıflandırmadır: haneler taşıt sayısına ve hane büyüklüğüne ya da gelire göre sınıflara ayrılır, her sınıfın hane başına yolculuk sayısı anketten alınır. Bir bölgede 1.200 hane olsun; 480'i taşıtsız, 540'ı tek taşıtlı, 180'i iki ya da daha çok taşıtlı olsun. Anket, sabah zirve döneminde (07.00–09.00) hane başına sırasıyla 0,9; 1,5 ve 2,1 yolculuk çıktığını göstermişse bölgenin üretimi 480 · 0,9 + 540 · 1,5 + 180 · 2,1 = 432 + 810 + 378 = 1.620 yolculuktur. Aynı iş regresyonla da yapılabilir; hane büyüklüğü, taşıt ve gelir gibi değişkenlerin doğrusal bir bileşimi yolculuk sayısına uydurulur. Çekim ise iş yeri sayısı, okul ve ticaret alanı gibi, bölgenin yolculuğu çeken özelliklerinden kestirilir.

İki kestirim kendi hatalarını taşır ve toplamları genellikle birbirini tutmaz; oysa kapalı bir çalışma alanında çıkan her yolculuğun bir yere varması gerekir. Bölgelerin toplam üretimi ile toplam çekimi eşitlenir. Üretim haneye dayandığı için daha güvenilir sayılır ve çekimler üretime göre ölçeklenir: toplam üretim 48.000, toplam çekim 51.200 çıkmışsa bütün çekimler 48.000 / 51.200 = 0,9375 ile çarpılır.

### Dağılım

Dağılım aşaması, her bölgenin ürettiği yolculukları hedef bölgelere paylaştırır; sonuçta bölgeden bölgeye bir yolculuk matrisi çıkar. İki etki birlikte çalışır: hedefin çekimi büyükse yolculuk çoğalır, hedef uzaksa azalır. Uzaklığın etkisi yolculuk süresine ya da maliyetine bağlı bir direnç fonksiyonuyla anlatılır; en yaygın dağılım modeli olan çekim modeli bu fikirle kurulur. Matrisin satır toplamları üretimi, sütun toplamları çekimi tutmalıdır; tutmuyorsa satırlar ve sütunlar sırayla ölçeklenerek matris dengelenir. Direnç fonksiyonundaki üs, hane anketinden elde edilen yolculuk süresi dağılımına uydurularak bulunur.

### Türel ayrım

Bölge çiftleri arasındaki yolculuklar bilindikten sonra her yolculuğun hangi türle yapılacağı kestirilir: otomobil, otobüs, metro, bisiklet, yürüme. Seçim, yolcunun her türe bir fayda biçtiği ve faydası yüksek olanı seçmeye eğilimli olduğu varsayımıyla modellenir. Faydayı yolculuk süresi, ücret ya da işletme maliyeti, bekleme, aktarma ve konfor belirler; süre ve maliyet arttıkça fayda düşer. En yaygın model olan lojit modelde bir türün seçilme olasılığı, kendi faydasının üstel değerinin (e^V) bütün türlerin üstel değerleri toplamına oranıdır: P_i = e^V_i / Σ e^V_j. Fayda arttıkça olasılık artar, ama hiçbir türün olasılığı tam 1 ya da 0 olmaz; model tek tek yolcuların ne seçeceğini değil, türlerin paylarını verir. Fayda fonksiyonundaki süre ve maliyet katsayılarının oranı zamanın parasal değerini verir: biri dakikayı, öbürü lirayı ölçtüğü için oran, bir dakikanın kaç liraya eşdeğer sayıldığını gösterir.

Toplu taşımada süre tek parça değildir: erişim yürüyüşü, bekleme, araç içi süre ve aktarmadan oluşur ve bunlar türel ayrımda ayrı ağırlıklarla girer. Otobüs için durağa, metro için istasyona uzaklık ile sefer aralığı ve aktarma sayısı bu yüzden türel ayrımın en duyarlı girdileridir. Bir türün hizmet düzeyini iyileştirmek, yani sıklığı, güvenilirliği ya da konforu artırmak faydayı yükseltir ve payı büyütür; payın ne kadar değişeceğini katsayılar söyler. Tersi de olur: kapasitesine dayanmış bir hatta yolcu ayakta ve sıkışık gider, hizmet düzeyi düşer ve bir kısım yolcu başka türe kayar.

### Atama

Son aşama, otomobil ve toplu taşıma yolculuklarını yol ve hat ağına yükler. Ağ düğümlerden ve bağlardan oluşur: düğüm bir kavşak ya da bölge merkez noktasıdır, bağ iki düğümü birleştiren yol kesimidir. Her bağın bir süre fonksiyonu vardır; bağdaki akım arttıkça yolculuk süresi uzar. Çok kullanılan biçim, BPR fonksiyonu diye anılan şu bağıntıdır:

t = t₀ · [1 + 0,15 · (q/c)⁴]

Burada t₀ boş yoldaki süre, q bağdaki akım, c bağın kapasitesidir. Örnek bir bağda t₀ = 10 dk ve c = 3.600 taşıt/sa (iki şerit) olsun. Akım 1.800 taşıt/sa iken süre 10,1 dk, 3.600'de 11,5 dk, 4.500'de 13,7 dk, 5.400'de 17,6 dk bulunur. Kapasitenin altında süre neredeyse değişmez, kapasitenin ötesinde hızla büyür. Kapasitesinin yarısıyla çalışan bağda süre boş yoldakinden yalnızca yüzde 1 uzundur; bağın hizmeti, kapasiteye yaklaşılana kadar akımdan neredeyse etkilenmez. Gerçekte bir bağdan kapasiteden fazla taşıt geçemez; q/c > 1 değerleri, geçemeyen talebin kuyrukta bekleyerek uzattığı süreyi temsil eder. Sinyalli bir kavşağın gecikmesi de düğümde ayrıca hesaplanıp kavşağa gelen bağların süresine eklenir. BPR eğrisi her akıma tek bir süre verir; akım–yoğunluk ilişkisinin sıkışık kolunu, yani aynı akımın yavaş ve yoğun bir trafikten de gelebileceğini göstermez. Böyle atamalar, zirve saatin ortalama akımını kullanan durağan atamalardır; kuyruğun bir bağ boyunca geriye yürümesini ve şok dalgasının önceki kavşağı tıkamasını göstermek için trafiği dakika dakika izleyen dinamik atama ve benzetim modelleri gerekir.

Atamanın iki yaygın ilkesi vardır. Ya hep ya hiç atamasında her bölge çifti arasındaki bütün yolculuk o anda en kısa olan güzergâha yüklenir; bu, yükün süreyi uzatacağı gerçeğini yok saydığı için çoğu zaman gerçekçi değildir. Kullanıcı dengesinde ise sürücüler, güzergâhlarını değiştirerek sürelerini kısaltamayacakları duruma gelene kadar güzergâh değiştirir; denge koşulu, kullanılan bütün güzergâhların süresinin eşit, kullanılmayanların süresinin daha uzun olmasıdır. İki güzergâhlı bir örnek: birincinin süresi t₁ = 10 + 0,005·q₁, ikincinin süresi t₂ = 15 + 0,002·q₂ dakika olsun (q, taşıt/sa). Toplam talep 3.000 taşıt/sa'tir. Hepsi birinci güzergâha yüklenirse süre 10 + 0,005 · 3.000 = 25 dk olur; ikincinin boş süresi 15 dk olduğundan sürücüler hemen ona kayar. Denge için t₁ = t₂ yazılır: 10 + 0,005·q₁ = 15 + 0,002·(3.000 − q₁), yani 0,007·q₁ = 11 ve q₁ ≈ 1.571 taşıt/sa, q₂ ≈ 1.429 taşıt/sa bulunur. Süre her iki güzergâhta aynıdır: 10 + 0,005 · 1.571 ≈ 17,9 dk ve 15 + 0,002 · 1.429 ≈ 17,9 dk. Toplu taşıma yolcuları da hatlara aynı mantıkla, yürüme, bekleme, araçta geçen süre ve aktarma toplamı en kısa olan zincire göre yüklenir.

## Kalibrasyon, tahmin ve belirsizlik

Model önce taban yıl için kurulur ve bu yıl için yapılmış sayımlarla karşılaştırılır. Ağa yüklenen akımlar sayım kesitlerindeki akımlara yeterince yakın değilse katsayılar ayarlanır; buna kalibrasyon denir. Ayarda kullanılmamış ayrı bir sayım kümesiyle sınama, modelin yalnızca ezberlemediğini gösterir. Sonra hedef yıl için nüfus, istihdam, konut alanı ve taşıt sahipliği kestirimleri girilir; her senaryo, yani yeni bir hat, bir ücret değişikliği ya da yeni bir yerleşim alanı, modelde ayrı çalıştırılır ve sonuçlar karşılaştırılır. Modelin sonucu girdi tahminlerinin gücünü aşamaz; yirmi yıl sonraki nüfus ve istihdam kestirimi, dört aşamanın hepsinden daha belirsizdir. Sonuçlar tek bir sayı olarak değil, bir aralık ve duyarlılık çalışmalarıyla birlikte okunur.

## Talep yönetimi

Yol kapasitesi eklemek talebin kaynağına dokunmaz ve çoğu zaman yeni talep doğurur. Talep yönetimi, kapasiteyi artırmak yerine talebi zamana, türe ve yere yaymaya, fiyatla da yönlendirmeye çalışır. Zamanda: esnek mesai ve kademeli işe başlama saatleri zirvenin yüksekliğini düşürür. Türde: toplu taşımanın hizmet düzeyini yükseltmek, otobüse öncelik vermek, yürüme ve bisiklet yollarını bağlamak yolcuyu otomobilden uzaklaştırır. Fiyatta: otopark ve yol ücreti, otomobilin maliyetini yolcuya görünür kılar. Yerde: konutu iş ve alışverişe yakın kuran karma arazi kullanımı yolculukların boyunu kısaltır.

Kapasiteye yakın çalışan bir yolda talebin küçük bir bölümünü zirveden çekmek, akımı kapasitenin altına indirmeye yetebilir. Gecikme, doygunluk derecesi 1'e yaklaşırken hızla arttığı için kazanç, talepteki azalmadan orantısız büyük olur. Aynı mantık tersine de işler: talebin birkaç yüzde artması, sınıra dayanmış bir yolda gecikmeyi birkaç katına çıkarabilir. Yol çalışmaları bunun görünür bir örneğidir: iki şeritten biri kapandığında kapasite yarıya iner ve gelen akım kalan kapasiteyi aşarsa kuyruk büyür; trafikte kuyruğun sonu bir şok dalgası olarak geriye yürür ve önceki kavşağa kadar uzanabilir. Çalışmanın saatini, yan güzergâhları ve duyuruyu birlikte planlamak talep yönetiminin de işidir.

## Otopark

Otopark, her otomobil yolculuğunun ucunda bulunan ve çoğu zaman gözden kaçan bir kısıttır. Yolculuğun varış ucunda durabilecek yer yoksa ya da pahalıysa kişi türünü değiştirir. Park yeri sokak üstünde, yani yol kenarında bir şeritten ayrılmış olarak, ya da sokak dışında, açık, kapalı veya katlı otoparkta bulunur. Sokak üstü park yeri yol alanından alınır; park eden ya da yer arayan taşıt şeridin geçirdiği akımı azaltır. Planlamada üç büyüklük izlenir: yer sayısı, doluluk (dolu yerin toplam yere oranı) ve devir (bir yerin günde kaç taşıt tarafından kullanıldığı).

Gereken yer sayısı basit bir çarpımla kestirilir: ortalama dolu yer sayısı, taşıtların geliş hızı ile ortalama park süresinin çarpımıdır. Bir çarşı bölgesine saatte ortalama 180 taşıt geliyor ve park süresi ortalama 1,5 saat ise 180 · 1,5 = 270 yer ortalamada doludur. 270 yerlik bir otopark bu talebe ortalamada yeter, ama bütün yerler dolu olur ve yer arayan sürücü dolaşmaya başlar. Doluluk yüzde 85–90'ı aştığında boş yer bulmak güçleşir; hedef doluluk yüzde 85 alınırsa gereken yer 270 / 0,85 ≈ 318'dir.

Ücret, otopark yönetiminin ve genel talep yönetiminin en güçlü araçlarından biridir. Kısa süreli parkın ücreti uzun süreli parka göre yüksek tutulursa yerin devri artar ve aynı yer daha çok kişiye hizmet eder. Kent merkezinde bol ve ucuz park ise otomobille gelmeyi cazip kılar, toplu taşımanın rekabet şansını azaltır. Yer arayan taşıtlar da trafiğin bir parçasıdır: boş yer bulamayan sürücü aynı sokakları defalarca dolaşır ve bu dolaşım, yerin kendisi gibi, yol kapasitesinden pay alır.
