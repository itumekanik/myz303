---
dal: olcme
tur: ders-notu
baslik: Ölçmenin temelleri: koordinatlar, ölçek, birimler ve hatalar
dil: tr
---

# Ölçmenin temelleri: koordinatlar, ölçek, birimler ve hatalar

Ölçme bilgisi, yeryüzündeki noktaların birbirine göre yerini sayılarla belirleme işidir. İnşaat mühendisi bu işi iki yönde yürütür. Arazide var olan durum ölçülür ve haritaya dönüştürülür; projede çizilmiş bir nokta ise arazide bir kazığa, bir çiviye dönüşür. Birincisine harita alımı, ikincisine aplikasyon denir ve ikisinde de aynı birkaç alet ve kavram kullanılır.

Bütün ölçüler üç büyüklüğe dayanır: uzunluk, açı ve yükseklik farkı. Şerit metre bir doğrunun uzunluğunu verir; elektronik uzunluk ölçerler aynı işi çok daha uzak mesafelerde görür. Teodolit iki doğrultu arasındaki açıyı okur. Nivo, iki nokta arasındaki yükseklik farkını bulur: miradan okunan iki sayının farkı, o iki noktanın yükseklik farkıdır. Bu üç ölçünün birleşimi bir noktaya adres kazandırır ve adresin adı koordinattır. Yatay koordinatlar çoğu zaman bir poligon ağıyla bulunur; geniş ve açık alanlarda uydu ölçümü araya girer. Noktaların kotları ise nivelmanla elde edilir. Bu notta bütün bu işlerin ortak zeminini topluyoruz: koordinat sistemleri, ölçek, birimler ve ölçünün hatası.

Bir ölçme işi, hangi aletle yapılırsa yapılsın aşağı yukarı aynı sırayı izler. Önce arazi gezilir; noktaların nereye konacağı, birbirini görüp görmeyeceği, hangi aletin işe yarayacağı kararlaştırılır. Buna keşif denir. Sonra noktalar kalıcı biçimde işaretlenir: çivili kazık, beton blok, boya. Ardından ölçü gelir ve değerler aletin hafızasına ya da deftere yazılır. Hesapta kapanmalar ve hata sınırları kontrol edilir. Son adımda sonuç haritaya, çizelgeye ya da arazide aplikasyon noktalarına dönüşür. Aşağıdaki kavramlar bu zincirin her halkasında karşımıza çıkar.

## Noktanın adresi: koordinat sistemleri

Düzlemde bir noktayı iki sayı belirler. Ölçme bilgisinde bu sayılar Y ve X harfleriyle gösterilir ve matematikteki alışkanlığın tersine X ekseni yukarıyı, yani kuzeyi; Y ekseni sağı, yani doğuyu gösterir. Yazarken de önce Y, sonra X gelir: A noktası (Y = 250,000; X = 400,000). Açılar X ekseninden başlayarak saat yönünde sayılır. Yükseklik ise üçüncü bir sayıyla, kotla verilir.

Koordinat sisteminin başlangıcı iki biçimde seçilir. Yerel sistemde başlangıç, işi yapan ekibin kendi koyduğu bir noktadır; bir bina ya da kısa bir yol parçası için bu yeterlidir. Koordinatlar eksi çıkıp işi karıştırmasın diye başlangıç çoğu zaman (1.000,000; 1.000,000) gibi yuvarlak bir değere oturtulur. Ülke koordinat sisteminde ise başlangıç bütün ülke için ortaktır. Kadastro paftaları, imar planları ve komşu projeler bu sistemde hazırlandığından, birden çok işin birbirine bağlanacağı yerde yerel sistem yetmez.

Ülke sistemi iki kavrama dayanır: datum ve projeksiyon. Datum, Dünya'yı en iyi temsil eden elipsoidin ve bu elipsoidin Dünya'ya göre konumunun seçimidir. Ülkemizde güncel koordinatlar, uydu ölçülerine dayanan küresel ITRF96 çerçevesine bağlı ulusal datumda verilir. Elipsoid eğri bir yüzeydir, harita ise düzlemdir. Eğri yüzeyi düzleme aktaran işleme projeksiyon denir ve aktarma sırasında uzunluk, açı ve alanın üçü birden korunamaz. Büyük ölçekli haritalarda enine Mercator türü bir projeksiyon kullanılır ve Dünya 3 derecelik boylam dilimlerine ayrılır; açılar korunur, uzunluklarda ise dilimin orta meridyeninden uzaklaştıkça küçük bir bozulma birikir. Birkaç yüz metrelik bir şantiyede bu bozulma ihmal edilir. Onlarca kilometrelik bir yol ya da boru hattında hesaba katılır.

Yükseklik için de ayrı bir referans gerekir. Düşey datum, uzun yıllara yayılan deniz seviyesi gözlemlerinden elde edilen ortalama deniz seviyesine dayanır; ülkemizde bu gözlemler Antalya'daki mareografa aittir. Bir noktanın bu yüzeye göre yüksekliğine mutlak kot, şantiye için seçilmiş bir referansa göre yüksekliğine göreli kot denir. Bina projelerinde zemin kat döşemesi ±0,00 kabul edilir; planın bir köşesine bu seviyenin mutlak karşılığı (örneğin 126,400 m) yazılır.

GNSS alıcısı konumu uydulardan gelen sinyallerle küresel bir çerçevede hesaplar; sürekli gözlem istasyonlarının düzeltmeleri ve doğru projeksiyon ayarıyla bu konum, alıcının yazılımında doğrudan ülke koordinatlarına çevrilir. Verdiği yükseklik ise elipsoit yüksekliğidir. Yerel sistemde çalışan bir şantiye GNSS ölçüsünden yararlanacaksa, iki sistemde de koordinatı bilinen birkaç ortak noktadan bir dönüşüm hesaplanır: Y ve X yönünde birer öteleme, bir dönüklük ve gerekirse bir ölçek katsayısı.

## Ölçek

Harita, yeryüzünün küçültülmüş çizimidir; küçültme oranına ölçek denir. 1/500 ölçek, haritadaki 1 mm'nin arazide 500 mm'ye, yani 0,5 m'ye karşılık geldiğini söyler. 1/1.000'lik haritada 1 cm arazide 10 m, 1/25.000'lik haritada 250 m eder. Haritada ölçülen uzunluk araziye geçirilirken ölçek paydasıyla çarpılır: 1/2.000 ölçekli haritada 3,4 cm gelen bir mesafe arazide 3,4 × 2.000 = 6.800 cm, yani 68 m'dir. Tersi için bölünür. Alanlarda payda karesiyle işlem yapılır; 1/500'lük haritada 1 cm² arazide 5 m × 5 m = 25 m²'dir.

Kâğıt harita ölçeğe bağlıdır, sayısal harita bağlı değildir: ekranı istediğimiz kadar yakınlaştırabiliriz. Ama noktaların doğruluğu, haritanın üretildiği ölçeğin gerektirdiği düzeyde kalır. 1/25.000'lik bir paftadan sayısallaştırılmış bir yol kenarı, ekranda 1/500 gösterilse de 1/500'lük bir alımın yerini tutmaz.

## Yatay uzunluk, eğik uzunluk ve eğim

Haritaya yatay düzlemdeki uzunluk geçer. Eğimli arazide şeritle ya da total station ile ölçülen mesafe ise eğik uzunluktur ve yataya indirgenmeden koordinat hesabına girmez. İki nokta arasındaki yükseklik farkı h, yatay uzunluk D ise eğim h/D oranıdır; yüzde olarak 100·h/D yazılır. 4,2 m yükseklik farkı olan 100 m'lik bir yatay uzunlukta eğim yüzde 4,2'dir. Eğim açı olarak da verilebilir; küçük eğimlerde yüzde ile açı arasında doğrusal bir ilişki kurmak kolaydır, dik yamaçlarda ise tanjant hesabı gerekir.

## Birimler

Uzunluk metreyle ölçülür; inşaatta milimetre, santimetre ve kilometre türevleri kullanılır. Açının ise üç yaygın birimi vardır. Dairenin tamamı 360 derece, 400 grad ya da 2π radyandır; dik açı 90 derece, 100 grad ya da π/2 radyandır. Ülkemizde ölçmede gelenek gradı kullanmaktır, çünkü bölünmesi ondalıktır: 1 grad = 100 santigrad (c), 1 santigrad = 100 santisantigrad (cc); yani 0,0001 grad 1 cc eder. Derecede dakika ve saniye altmışlık sistemdedir (1° = 60', 1' = 60"). Gradı dereceye çevirmek için 0,9 ile çarparız, dereceyi grada çevirmek için 10/9 ile. Radyan için grad değeri π/200 ile çarpılır. Örnek: 37,5000 grad = 37,5 × 0,9 = 33,75 derece = 33° 45' 00". 1 cc yaklaşık 0,32"dir; okuma basamağı 1" olan bir teodolit grad ile yaklaşık 3 cc okur.

Aletler çoğunlukla iki birim arasında geçiş yapar, hesap makinesi de aynı seçimi ister. Makine derece modundayken grad değeri girmek ölçmede en sık rastlanan kaba hatalardan biridir ve sonuç akla yatkın göründüğü için kolay fark edilmez. n kenarlı kapalı bir çokgenin iç açıları toplamı (n − 2) × 200 gradır: üçgende 200, dörtgende 400 grad. Poligon kapanması bu bilgiye yaslanır.

## Hata türleri

Ölçü ile gerçek değer arasındaki farka hata denir; hiçbir ölçü hatasız değildir. Hatalar üç türdür ve her tür ayrı yoldan ele alınır.

Kaba hatalar insanın yanlışıdır: yanlış okuma, rakamların yer değiştirmesi (48,52 yerine 48,25), yanlış noktaya nişan almak, hesap makinesinin yanlış birim modunda kalması. Büyüklükleri öteki hatalardan çok fazladır ve istatistikle ele alınmaz; ayıklanır. Çare yöntemdedir: her ölçü ikinci kez ya da başka bir yoldan yapılır, deftere yazarken sayı sesli tekrarlanır, hesap bir kez daha gözden geçirilir.

Sistematik hatalar aynı yönde birikir ve nedeni bellidir: kalibrasyonu bozulmuş bir alet, sıcaklık, bakış ekseninin sapması. Nominal uzunluğu 30,000 m olan bir şeridin gerçek uzunluğu 30,004 m ise şeritle ölçülen her "30 m"lik boy aslında 4 mm uzundur; on boyda hata 10 × 4 = 40 mm olur, hep aynı işaretle ve uzunlukla doğru orantılı olarak. Sistematik hata ya hesapla düzeltilir ya da ölçü yöntemiyle yok edilir. Açı ölçmede iki yüzlü okuma, nivelmanda aletin iki mira arasında ortaya kurulması bu amaçla yapılır.

Rastlantısal hatalar ise nedeni tek tek bilinmeyen, işareti ve büyüklüğü rastgele küçük hatalardır: mira bölüntüsünü gözle okurken yapılan ufak tahmin farkları, havadaki titreşim, düzeç kabarcığının tam ortaya getirilememesi. Bir kez artı, bir kez eksi çıktıkları için ölçü sayısı arttıkça birbirini kısmen götürürler. Her ölçüde ±2 mm rastlantısal hata varsa, on boyluk bir ölçüde bu hatalar 2 × √10 ≈ ±6,3 mm kadar birikir. Sistematik hata 40 mm, rastlantısal hata 6,3 mm: biri uzunlukla doğru orantılı, öteki karekökle büyür. Uzun hatlarda baskın çıkan çoğu zaman sistematik hatadır.

## Duyarlık ve doğruluk

Günlük dilde eşanlamlı sayılan bu iki kelime ölçmede ayrı şeyleri anlatır. Duyarlık, ölçünün kendi içindeki tutarlılığıdır: aynı büyüklüğü birkaç kez ölçtüğümüzde sonuçlar birbirine ne kadar yakındır. Doğruluk ise ölçünün gerçek değere yakınlığıdır. Hedefe atış yapan bir nişancıyı düşünün. Atışlar hedefin bir köşesinde küçük bir kümede toplanıyorsa nişancı duyarlıdır ama doğru değildir; sistematik bir hata kümeyi bir yana kaydırmıştır. Atışlar merkezin çevresine geniş ama dengeli dağılıyorsa ortalama doğrudur, duyarlık düşüktür.

Duyarlığı sayıyla anlatmak için standart sapma kullanılır. Aynı kenarı elektronik uzunluk ölçerle beş kez ölçtüğümüzü varsayalım: 48,512; 48,518; 48,509; 48,515 ve 48,511 m. Toplam 242,565 m, ortalama 242,565/5 = 48,513 m olur. Ortalamadan sapmalar (v) −1, +5, −4, +2 ve −2 mm'dir; toplamları sıfır çıkar, hesabın ilk kontrolü budur. Sapmaların kareleri toplamı 1 + 25 + 16 + 4 + 4 = 50 mm²'dir. Tek bir ölçünün standart sapması s = √(50/4) = ±3,5 mm; beş ölçünün ortalamasının standart sapması ise s/√5 = ±1,6 mm'dir. Bağıl olarak 0,0016/48,513, yaklaşık 1/30.000 eder.

Bu hesap yalnızca duyarlığı söyler. Aletin prizma sabiti yanlış girilmişse beş ölçünün hepsi aynı miktarda kayar, standart sapma yine 3,5 mm çıkar ve hata hesapta görünmez. Doğruluğu içeriden değil dışarıdan sınarız: uzunluğu önceden bilinen bir doğrultuyu ölçerek ya da aynı büyüklüğü başka bir yöntemle ölçüp karşılaştırarak. Yazılan sayının basamağı da duyarlığa uymalıdır; ±3,5 mm duyarlıklı bir ölçüyü 48,5132 m diye yazmak, olmayan bir duyarlığı varmış gibi göstermektir.

## Hataların toplanması

Bir sonucu birkaç ölçünün birleşiminden elde ettiğimizde, ölçülerin hataları sonuca da geçer. Rastlantısal hatalar için kural basittir: bağımsız ölçülerin standart sapmalarının kareleri toplanır. Nivelmanda bir yükseklik farkı iki okumanın farkıdır, Δh = G − İ. Her okumanın standart sapması ±1 mm ise Δh'nin standart sapması √(1² + 1²) = ±1,4 mm olur; fark almak hatayı ortadan kaldırmaz, büyütür. Güzergâh 16 kurulumdan oluşuyorsa, her kurulum aynı belirsizlikle katkı yaptığından toplam yükseklik farkının standart sapması √2 × √16 = 1,41 × 4 ≈ ±5,7 mm'dir. Kurulum sayısı dört katına çıkarsa hata yalnızca iki katına çıkar.

Bu kural sistematik hataya uygulanmaz; sistematik hata aynı işaretle geldiği için doğrudan toplanır. Şeridin 4 mm'lik fazlası, on boyda 40 mm eder. Ölçmeci sonucu planlarken ikisini ayrı düşünür: rastlantısal hatayı ölçü sayısını artırarak azaltır, sistematik hatayı yöntemle ve düzeltmeyle ortadan kaldırır. Aletin duyarlığı belliyse, ölçü sayısına bakarak sonucun yaklaşık hatasını önceden tahmin etmek mümkündür; bu da işin hangi sınıf alet ve yöntemle yapılacağını belirler.

## Fazla ölçü ve hata sınırı

Bir üçgenin üç açısından yalnızca ikisi ölçülse üçüncü hesaplanabilir ve ölçülerde hiçbir çelişki ortaya çıkmaz; yani hata da görünmez. Üçüncü açı da ölçülürse toplam 200 gradı vermeli, vermiyorsa bir yerde hata vardır. Gereğinden fazla yapılan bu ölçüye fazla ölçü denir ve kapanma hatası dediğimiz farkın kaynağı odur. Fazla ölçü olmadan hata yakalanamaz; fazla ölçünün olduğu yerde ise hata hem görünür hem de dağıtılabilir.

Kapanma farkı sıfır çıkmayacağına göre, işin amacına uygun bir üst sınır belirlenir. Fark sınırın içindeyse ölçüler kabul edilir ve fark ölçülere dağıtılır; dışındaysa kaba ya da büyük bir sistematik hata aranır ve ölçü yinelenir. Nivelman ağlarında da poligonlarda da aynı mantık işler; sınırın değeri işin sınıfına, alete ve yönteme göre değişir.

## Alet ve yöntem seçimi

Aynı büyüklüğü birden çok aletle ölçmek mümkündür; hangisinin seçileceği işin gerektirdiği duyarlığa, mesafeye ve araziye bağlıdır. Bir bina cephesinin ya da aks aralığının uzunluğu kısa mesafede şerit metreyle hızla ve görünür biçimde bulunur; mesafe yüzlerce metreye çıkınca elektronik uzunluk ölçer devreye girer. Açı gerektiren işlerde, yani poligonda, detay alımında ve aplikasyonda teodolit ya da total station kullanılır. Yükseklik farkı milimetre duyarlığıyla isteniyorsa nivo ve mira vazgeçilmezdir; dere geçişi gibi nivonun işe yaramadığı yerlerde trigonometrik nivelman kullanılır.

Geniş ve açık bir alanda çok sayıda noktanın koordinatı gerekiyorsa GNSS alıcısı iş görür: uydulardan gelen sinyal sayesinde noktaların birbirini görmesine gerek kalmaz. Bina dibinde, ağaç altında ve tünelde ise sinyal bozulur ve total station'a dönülür. Çok geniş bir alanın yüzey modeli gerekiyorsa İHA ile fotogrametri yapılır. Yöntem seçimi bir kural kitabından değil, şu soruların cevabından çıkar: hangi duyarlık, hangi mesafe, hangi koşul? Yanlış seçim ölçüyü ya gereksiz yere pahalı ya da işin gerektirdiğinden kaba yapar; ikisi de işin maliyetine yansır.
