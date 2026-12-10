---
dal: olcme
tur: terimler
baslik: Ölçme bilgisi terimleri sözlüğü
dil: tr
---

# Ölçme bilgisi terimleri sözlüğü

**aplikasyon**
Projedeki bir noktanın ya da çizginin araziye işaretlenmesidir; haritaya bakıp araziyi anlamanın tersi, çizimi araziye yerleştirmektir. Bir aplikasyonun ürünü sayı değil, yerde bir kazık, çivi ya da boya izidir. Binada aks, yolda eksen, boru hattında hat aplikasyonla çıkarılır. Yanlış bir aplikasyonun üzerine beton dökülürse hata kalıcı olur; bağımsız bir kontrol bu yüzden aplikasyonun parçasıdır, işin sonradan eklenen bir süsü değil.

**doğruluk**
Bir ölçünün ya da hesabın gerçek değere yakınlığıdır. Gerçek değer çoğu zaman bilinmediği için doğruluk, ölçünün dışından bir ölçütle sınanır: uzunluğu bilinen bir doğrultu, bağımsız ikinci bir yöntem ya da koordinatı kesin bilinen bir kontrol noktası. Raporlarda genellikle karesel ortalama fark ya da en büyük fark olarak verilir. Duyarlı ölçü doğru olmak zorunda değildir; aynı hatayı her seferinde yapan alet çok duyarlı ve yanlıştır.

**duyarlık**
Aynı büyüklüğün tekrar tekrar ölçülmesinde sonuçların birbirine yakınlığıdır ve standart sapmayla ifade edilir. Alet kataloglarındaki "2 mm + 2 ppm" ya da "5 saniye" gibi değerler duyarlıktır; üretici, kontrollü koşullarda ölçmüş ve bu sayıyı yazmıştır. Sahada ulaşılan doğruluk bu sayıdan kötü olabilir. Hata uzunluğa oranlanırsa bağıl duyarlık, örneğin 1/30.000, elde edilir.

**GNSS**
GPS, GLONASS, Galileo ve BeiDou gibi küresel uydu konumlama sistemlerinin ortak adıdır. Alıcı, her uydudan gelen sinyalin ulaşma süresini ölçer ve konumunu bu uzaklıklardan hesaplar; en az dört uydu gerekir. GNSS ölçüsü, uyduların gökyüzüne iyi dağıldığı saatlerde daha güvenilirdir; bu dağılımı DOP değeri özetler. Gökyüzünü görmesi şarttır: tünelde, bina içinde ve dar kanyonlarda çalışmaz. Verdiği yükseklik elipsoide göre olduğundan, kota çevirmek için ayrı bir model gerekir. Yatay konumda iyi, düşeyde daha kötüdür.

**hâlihazır harita**
Bir arazinin ölçü anındaki mevcut durumunu gösteren haritadır; "hâlihazır", "şu anki" demektir. Bina, yol, duvar, direk, ağaç ve zemin kotları ölçekli olarak çizilir; eş yükselti eğrileri arazinin şeklini verir. Proje yapılmadan önce hazırlanır ve tasarımın altlığı olur. Arazi değiştikçe eskir: kazıdan sonra, aynı alanın hâlihazır haritası yeniden alınır.

**kapanma hatası**
Kapanması gereken bir ölçü dizisi bittiğinde ortaya çıkan farktır. Başlangıç noktasına dönen bir nivelman güzergâhının yükseklik farkları toplamı sıfır, kapalı bir poligonun iç açılar toplamı (n − 2)·200 grad olmalıdır. Fark hiçbir zaman tam sıfır çıkmaz. Sınırın içindeyse ölçülere dağıtılır; sınırın dışındaysa kaba hata aranır. Farkın işareti ve büyüklüğü, hatanın nereden geldiği hakkında ipucu verir.

**koordinat**
Bir noktanın seçilmiş bir sistemde yerini belirleyen sayılardır: Y, X ve yükseklik için kot. Sayıların anlamı sistemin başlangıcına ve eksen yönlerine bağlıdır; aynı nokta yerel sistemde (1.241,350; 1.007,882) yazılırken ülke sisteminde bambaşka sayılarla yazılır. Şantiyede koordinat listesi bir poligon hesabının ya da GNSS ölçüsünün sonucudur ve sonraki bütün ölçülerin başlangıcıdır. Şantiyede yayımlanmış bir koordinat listesi sonradan değiştirilirse, eski ve yeni listeye göre çakılmış kazıklar birbirini tutmaz.

**kot**
Bir noktanın referans bir yüzeye göre yükseklik sayısıdır. Referans ortalama deniz seviyesiyse mutlak kot, şantiye için seçilmiş bir seviyeyse (bina projelerinde ±0,00) göreli kot denir. Kot, derinlikle karıştırılmamalıdır: projede kazı tabanı kotu −3,40 m yazıyorsa bu, ±0,00 seviyesinin 3,40 m altı demektir; arazi yüzeyinden ne kadar kazılacağı ise arazinin o noktadaki kotuna bağlıdır. Kotlar nivelmanla bilinen noktalardan yeni noktalara taşınır.

**mira**
Nivonun okuduğu, bölüntülü çubuktur. Boyu 3 ila 5 m'dir; santimetre bölüntüsü E biçimli işaretlerle yapılır. Mirada okunan sayı ne kadar büyükse, mira ayağı nivonun bakış çizgisinden o kadar aşağıdadır; yani o nokta o kadar alçaktır. Mira dik tutulmalıdır; yan yatık mira her zaman fazla okutur. Mirayı tutmak göründüğünden zordur; nivonun yaptığı yükseklik ölçüsünün yarısı mirayı tutan kişinin elindedir. Nivo ve mira birbirinden ayrılmaz bir çifttir: biri bakış çizgisini, öteki o çizginin yerden ne kadar yüksekte olduğunu verir.

**nivelman**
Noktalar arasındaki yükseklik farklarını ölçerek bir noktanın kotunu bilinen bir noktadan taşıma işidir. Geometrik nivelmanda nivo ve mira, trigonometrik nivelmanda açı ve uzunluk kullanılır. Güzergâh, kotu bilinen bir noktadan başlar ve ya kotu bilinen başka bir noktada biter ya da başlangıca döner; ikisinde de kapanma kontrol edilir. Nivelman, şantiyedeki bütün kot işlerinin dayanağıdır.

**nivo**
Yatay bakış çizgisi veren dürbünlü aletin adıdır. İki mira arasına kurulur ve ikisinde okunan sayıların farkı noktaların yükseklik farkıdır. Dijital modeller okumayı ve uzaklığı kendiliğinden kaydeder. Nivo, yükseklik ölçmenin şantiyedeki en duyarlı aracıdır ve her ölçüde bir mira okumasına ihtiyaç duyar. Düzeçli, kompansatörlü ve dijital türleri vardır. Nivonun bakış çizgisi zamanla ayarını kaybedebilir; bu yüzden ölçüden önce basit bir testle kontrol edilir.

**ortofoto**
Havadan çekilen fotoğrafların perspektif bozulmasından arındırılmış biçimidir: her piksel arazideki gerçek yerine oturtulduğu için görüntü harita gibi ölçekli olur ve üzerinden uzunluk ve alan ölçülebilir. Üretimi için üç boyutlu bir yüzey modeli ve yer kontrol noktaları gerekir. Uçaktan, uydudan ya da İHA'dan çekilen görüntülerden üretilir; şantiye ölçeğinde çoğunlukla İHA kullanılır. Ortofotoda yükseklik doğrudan görünmez; bina ve ağaç gibi yüksek nesnelerin kenarları bazen bozulur.

**ölçek**
Haritadaki uzunluğun arazideki karşılığına oranıdır ve kesir olarak yazılır. Kâğıt haritada ölçek, çizilebilen ayrıntının sınırını belirler. Sayısal haritada ise ekran ne kadar yakınlaştırılırsa yakınlaştırılsın, noktaların doğruluğu haritanın üretildiği ölçekten gelir. Haritadan uzunluk okurken ölçek paydasıyla çarpmak gerekir; alanlarda payda karesiyle çarpılır. Ölçek, haritada neyin gösterilip neyin dışarıda bırakılacağını da belirler.

**poligon**
Noktaların bir zincir hâlinde, kenar uzunlukları ve kırılma açılarıyla birbirine bağlanmasıdır. Koordinatı bilinen bir noktadan başlayıp sıra sıra diğerlerinin koordinatı bulunur. Kapalı poligon başlangıca döner, dayalı poligon iki bilinen noktaya dayanır. Poligon noktaları sahada kalıcı olarak işaretlenir; detay alımı da aplikasyon da bu noktalara kurulan aletle yapılır.

**röper**
Şantiyede kotu bilinen, kalıcı ve korunan referans noktasıdır. Genellikle yapının ve kazının dışında bir beton blok, çivi ya da bir bina köşesinde işaret olur. Bütün kot verme işleri röperlerden başlar. En az iki röper tutulur ve aralarındaki kot farkı arada bir kontrol edilir; biri oynarsa diğeri bunu gösterir.

**RTK**
Gerçek zamanlı kinematik anlamına gelen, GNSS ile santimetre doğruluğunda anlık konum bulma yöntemidir. Bilinen bir noktaya kurulan baz alıcı ya da bir sürekli gözlem istasyonları ağı, uydu gözlemlerinden hesapladığı düzeltmeleri gezici alıcıya gönderir. RTK'da GNSS alıcıları uydu sinyalinin taşıyıcı fazını ölçer; faz belirsizliği çözülünce konum santimetre doğruluğuna iner. Gezici alıcı sabit çözüme ulaşınca ölçü kaydedilir; yüzer çözümde hata büyüktür. Aplikasyon ve detay alımı için hızlıdır, ama binanın dibinde ve ağaç altında zayıflar.

**semt açısı**
Bir doğrultunun harita kuzeyinden saat yönünde ölçülen açısıdır; 0 ile 400 grad arasında yazılır. Doğrultunun tersinin semt açısı 200 grad farklıdır. Pusula kuzeyine değil, koordinat sisteminin X eksenine bağlıdır. Poligon hesabında bir kenarın semt açısı, kırılma açıları kullanılarak bir sonraki kenara aktarılır ve bütün koordinat farkları bu açılardan çıkar.

**sistematik hata**
Nedeni belli olan ve genellikle aynı işaretle gelen hatadır; bir kısmı sabittir (yanlış girilmiş prizma sabiti), bir kısmı ölçünün büyüklüğüyle büyür (kalibrasyonu bozulmuş şerit, mira bölüntüsündeki ölçek hatası). Çok ölçüp ortalama almak bu hatayı götürmez. Hata ya hesapla düzeltilir ya da ölçü yöntemiyle, örneğin nivoyu ortaya kurarak, ortadan kaldırılır. Duyarlığı bozmaz, doğruluğu bozar.

**şerit metre**
Çelik ya da fiberglas bantlı, 20, 30 ya da 50 m'lik uzunluk ölçme aletidir; bölüntüsü milimetreye iner. Kısa mesafede en hızlı ve sonucu en kolay görülen kontrol aracıdır. Şerit uzunluğu doğrudan gösterir, elektronik aletler ise ışığın gidiş-dönüş süresinden ya da faz farkından hesaplar; hatayı gözle görmek şeritte bu yüzden daha kolaydır. Çelik şeritle uzunluk ölçerken sıcaklık, eğim ve çekme kuvveti için düzeltme gerekir. Trafikteki taşıt şeridiyle karıştırılmamalıdır; ikisinin ortak yanı yalnızca adıdır.

**temel ödev**
Koordinat hesabının iki temel işlemidir. Birincisinde bir noktanın koordinatı, semt açısı ve uzunluk bilinir; ikinci noktanın koordinatı bulunur. İkincisinde iki noktanın koordinatı bilinir; aradaki uzunluk ve semt açısı bulunur. Poligon hesabı ve aplikasyon bu iki işlemin tekrarıdır. "Temel" sözcüğünün binanın temeliyle ilgisi yoktur; burada "esas" anlamındadır.

**teodolit**
Açı ölçen alettir. Yatay bir daire, düşey bir daire ve bir dürbünden oluşur; yatay açıyı iki doğrultunun okuması arasındaki fark olarak, düşey açıyı zenitten başlayarak verir. Klasik teodolit uzunluk ölçmez; elektronik uzunluk ölçerin eklenmesiyle total station oluşmuştur. Aletin düzeçlenmesi ve noktanın üzerine merkezlenmesi, ölçünün kalitesini belirler. Hedef ne kadar iyi işaretlenir ve ne kadar ince nişan alınırsa açı o kadar iyi çıkar.

**total station**
Teodolit, elektronik uzunluk ölçer ve hesap-kayıt biriminin tek gövdede toplandığı alettir; elektronik takeometre de denir. Tek kurulumda yatay açı, düşey açı ve eğik uzunluk ölçülür; alet koordinatı hesaplayıp kaydeder. Detay alımında ve aplikasyonda ana alettir. Yazılım hesabı kolaylaştırır ama yönlendirme gibi kurulum hatalarını ortadan kaldırmaz.
