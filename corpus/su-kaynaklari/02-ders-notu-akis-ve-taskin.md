---
dal: su-kaynaklari
tur: ders-notu
baslik: Akış ve taşkın
dil: tr
---

# Akış ve taşkın

Yağış havzaya düştükten sonra derenin debisine dönüşür. Bu dönüşümü öngörebilmek, bir köprünün, bir menfezin ya da bir dolusavağın boyutunu belirlemenin yarısıdır. Bu notta önce akışın zaman içindeki biçimini (hidrograf), sonra onu hesaplayan iki yöntemi (birim hidrograf ve rasyonel yöntem), ardından debinin nasıl ölçüldüğünü ve taşkın olasılığının nasıl değerlendirildiğini göreceğiz.

## Hidrograf

Debi, bir kesitten birim zamanda geçen su hacmidir ve m³/s ile ölçülür. Hidrograf, debinin zamana göre değişimini gösteren grafiktir. Yağıştan önce dere taban akışıyla beslenir: yeraltı suyunun yavaş yavaş yatağa verdiği, o anki yağıştan doğrudan etkilenmeyen, sakin bir debi. Yağış başladıktan bir süre sonra, yüzeysel akış dereye ulaşmaya başlayınca, hidrografın yükselme kolu başlar. Debi tepe değerine çıkar, sonra alçalma koluyla yavaşça taban akışına doğru çekilir. Yükselme kolu çoğunlukla diktir, alçalma kolu daha yatıktır, çünkü yamaçlarda ve yatakta depolanmış su yavaş boşalır.

Hidrografın iki zaman büyüklüğü hesaplarda sık kullanılır. Toplanma süresi, havzanın hidrolik olarak en uzak noktasına düşen bir damlanın çıkışa ulaşma süresidir. Gecikme zamanı, etkili yağışın ağırlık merkezi ile tepe debisinin görüldüğü an arasındaki süredir. Dar ve uzun bir havzada yağış boyunca farklı yerlerden gelen sular çıkışa ayrı ayrı zamanlarda ulaşır, tepe düşük ve geniş olur. Yuvarlak, dik ve geçirimsiz bir havzada bütün sular aşağı yukarı aynı anda gelir; tepe dar ve yüksektir. Kentleşme de hidrografı değiştirir: geçirimsiz yüzeyler ve yağmur suyu kanalları suyu hızla toplar, tepe yükselir, gecikme kısalır.

Hidrografı ikiye ayırmak çoğu analizin ilk adımıdır: taban akışı ve doğrudan akış. Doğrudan akış, yağışın doğurduğu yüzeysel ve ara akıştır. Ayırma için basit bir doğrusal çizgi çizilebilir ya da alçalma kolundaki eğimin değiştiği noktayı bulmak için yarı logaritmik kâğıt kullanılır. Doğrudan akış hidrografının altında kalan hacmin havza alanına bölünmesi, etkili yağışın yüksekliğini verir. Yağış ile akış arasındaki bağı kütle korunumu kurar: yağıştan sızma ve tutma kayıpları çıkarıldığında kalan yükseklik, tam olarak derede görülen doğrudan akıştır.

Taban akışının kendisi de zamanla azalır. Yağış yokken alçalma kolunun sonundaki debi yaklaşık olarak üstel bir yasaya uyar: Q_t = Q₀·e^(−t/k). Yarı logaritmik kâğıtta bu düz bir çizgi verir ve çizginin eğiminden k çekilme sabiti bulunur. Yeraltı suyu bol, akiferi geniş bir havzada k büyüktür, yani çekilme yavaştır; küçük ve kayalık bir havzada dere hızla kurur.

Bir hidrografın iki özelliği tasarımda farklı iş görür. Tepe debisi köprü ve menfez gibi geçiş yapılarının açıklığını belirler; hidrografın hacmi ve biçimi ise haznenin taşkın hacmini ve ötelemenin sonucunu belirler. Aynı tepe debisini veren iki hidrograftan hacmi büyük olan, bir haznenin dolmasına daha çok katkı yapar. Hangi yapı için hangi büyüklüğe baktığımızı bilmeliyiz: bir köprünün açıklığı tepe debisine dayanır; bir barajın dolusavak kapasitesi ise giriş hidrografının hazneden ötelenmesiyle, yani tepe debisiyle birlikte hacme de bakılarak belirlenir.

Kar erimesiyle beslenen havzalarda hidrograf yağıştan çok sıcaklıkla biçimlenir: günlük debi her öğleden sonra yükselir, geceleri düşer; yıllık hidrograf ilkbaharda tek bir uzun tepe gösterir. Bu tür akarsularda en büyük taşkınların nedeni çoğu zaman yağmurun kar üzerine yağmasıdır: yağışla birlikte erime hızlanır ve akış, yağışın tek başına doğuracağından çok daha büyük olur.

## Etkili yağışın bulunması

Birim hidrografa girecek olan toplam yağış değil, etkili yağıştır; bu yüzden kayıpların nasıl çıkarılacağına karar vermemiz gerekir. En basit yol φ indeksidir: yağıştan sabit bir kayıp hızı (mm/sa) çıkarılır, kayıp hızının altında kalan saatlerde akış oluşmaz. Yöntem kolay uygulanır, ama sızmanın zamanla azaldığını yansıtmaz. Daha sık kullanılan ikinci yol eğri numarası (CN) yöntemidir. Havzanın toprak grubuna, bitki örtüsüne ve önceki nem durumuna göre 0 ile 100 arasında bir CN seçilir. Buradan potansiyel tutma S = 25.400/CN − 254 (mm) hesaplanır, yağışın ilk 0,2·S kadarı başlangıç kaybı sayılır ve etkili yağış

Pe = (P − 0,2·S)² / (P + 0,8·S)

bağıntısıyla bulunur (P, 0,2·S'den büyükse). CN = 75 ve P = 75 mm için S = 84,7 mm, başlangıç kaybı 16,9 mm, etkili yağış yaklaşık 23,6 mm'dir; yağışın üçte biri kadarı akışa geçer. CN yükseldikçe, örneğin geçirimsiz yüzeylerde 98'e yaklaşırsa, akışa geçen pay hızla artar.

## Birim hidrograf

Her taşkın için yeni bir model kurmak yerine, bir havzanın davranışını bir kez ölçüp tekrar kullanmak isteriz. Birim hidrograf bunu sağlar. Belirli bir sürede (örneğin 1 saatte) havza üzerine düzgün dağılan 1 cm yüksekliğinde etkili yağışın doğurduğu doğrudan akış hidrografıdır. İki varsayıma dayanır. Zamanda değişmezlik: aynı havzada aynı süreli etkili yağış her zaman aynı biçimli hidrografı üretir. Doğrusallık: etkili yağış iki katına çıkarsa her ordinat iki katına çıkar ve ayrı yağış bloklarının cevapları toplanabilir.

Birim hidrografı gözlemden çıkarmak için bir taşkın hidrografı ve ona karşılık gelen yağış hiyetografı gerekir. Taban akışı çıkarılır, doğrudan akış hacmi bulunur, hacim alana bölünerek etkili yağış yüksekliği hesaplanır, her ordinat bu yüksekliğe (cm) bölünür. Sonuçta ordinatlar m³/s/cm cinsindendir ve eğrinin altındaki hacim 1 cm × havza alanına eşit olur; bu, bir yanlışlık olup olmadığını denetlemek için kolay bir sınamadır. Gözlem yoksa havzanın alanı, ana kolun uzunluğu ve eğimi gibi ölçülebilir özelliklerinden sentetik birim hidrograf kurulur; Snyder ve SCS yöntemleri bunun yaygın örnekleridir.

Bir yağış tek bir birim süreden uzunsa onu birim süreli bloklara böleriz. Her bloğun etkili yağışı birim hidrograf ordinatlarıyla çarpılır, bloklar bir birim süre kaydırılarak yerleştirilir ve zamanın her anı için toplanır. Buna evrişim denir; sonuç doğrudan akış hidrografıdır. Üzerine taban akışı eklenince tahmin edilen taşkın hidrografına ulaşılır. Yöntemin gücü, yağışın zaman içindeki dağılımını, yani hiyetografın biçimini dikkate almasıdır.

## Rasyonel yöntem

Küçük havzalarda hidrografın tamamına her zaman gerek olmaz; yapıyı boyutlandırmak için tepe debisi yetebilir. Rasyonel yöntem bunu tek satırda verir:

Q = C·i·A / 3,6

Burada Q tepe debisi (m³/s), C akış katsayısı (boyutsuz), i yağış şiddeti (mm/sa), A havza alanı (km²) ve 3,6 birim dönüşümüdür. Dönüşüm kolayca doğrulanır: 1 mm/sa şiddetle 1 km² alana düşen su 0,278 m³/s'dir.

Yöntem şu varsayımla çalışır: yağış havzaya düzgün dağılır ve süresi toplanma süresine eşittir; çünkü ancak o zaman havzanın bütün noktaları aynı anda çıkışa katkı verir. Dolayısıyla i, ŞST eğrisinden, süresi toplanma süresine eşit olan ve istenen tekerrür süresine ait şiddet olarak okunur. Toplanma süresi su yolunun uzunluğunun akış hızına bölünmesiyle ya da bölgesel deneysel bağıntılarla bulunur. C katsayısı arazinin yüzey cinsini ve eğimini yansıtır; asfalt ve çatı gibi geçirimsiz yüzeylerde yaklaşık 0,70–0,95, orman ve çayırlarda 0,05–0,30 arasında seçilir. Karışık arazi kullanımında alan ağırlıklı ortalama alınır.

Yöntem yalnızca tepe debisini verir; hacmi, zamanı ve biçimi bilmez. Havza büyüdükçe yağışın düzgün dağıldığı varsayımı da zorlaşır. Büyük havzalar ve hazneyle ilgili işler için birim hidrograf gibi yöntemler tercih edilir.

## Akım ölçümü ve anahtar eğrisi

Bir derenin debisi doğrudan sürekli ölçülemez; seviyesi ölçülür, debi bir bağıntıdan türetilir. Akım gözlem istasyonunda seviyeyi eşel (mira) dediğimiz cetvelden okuyan bir gözlemci ya da seviyeyi sürekli kaydeden bir limnigraf bulunur. Zaman zaman, farklı seviyelerde, debi doğrudan ölçülür. Klasik alet muline, yani pervaneli akım ölçerdir: pervanenin dönme sayısı bir kalibrasyon bağıntısıyla suyun hızına çevrilir. Kesit, suyun yüzeyinden tabana uzanan düşey çizgilerle bölünür; her düşeyde derinlik ve hız ölçülür; hız, sığ suda derinliğin 0,6'sında, derin suda 0,2 ve 0,8'inde ölçülüp ortalaması alınır. Debi, bölmelerin alanı ile hızının çarpımlarının toplamıdır. Akustik Doppler cihazları aynı işi kesit boyunca bir tekneden ya da bir şamandıradan, çok daha kısa sürede yapar.

Seviye ve debi çiftleri bir grafiğe işlenir. Bunlara oturtulan eğri anahtar eğrisidir ve çoğu zaman Q = a·(h − h₀)^b biçimindedir; h₀ debinin sıfır olduğu seviyeyi, a ve b yatağın biçimine bağlı katsayıları gösterir. Bu eğri bir kez kurulunca yalnızca seviye kaydıyla günlük debiler üretilebilir. En belirsiz yer eğrinin üst ucudur, çünkü taşkın sırasında ölçüm yapmak hem tehlikelidir hem zordur; yüksek debiler genellikle ölçülmemiş bölgeden ekstrapolasyonla bulunur. Yatak taşkında oyulur ya da çökelirse aynı seviyenin taşıdığı debi değişir, eğri kayar; her büyük olaydan sonra yeni ölçüm yapılır.

## Akım süreklilik eğrisi

Bir akım istasyonunun günlük debileri büyükten küçüğe sıralanırsa akım süreklilik eğrisi elde edilir. Yatay eksen, debinin aşıldığı günlerin yüzdesidir. Eğrinin sol ucu taşkınları, sağ ucu kurak dönemi gösterir. Yüzde 95'te aşılan debi (Q95) yılın yalnızca yirmide birinde bu değerin altına düşüldüğünü söyler ve düşük akım göstergesi olarak kullanılır. Bir hidroelektrik tesisin türbin debisini ya da bir sulama projesinin emniyetle alabileceği suyu seçerken bu eğriden yararlanılır. Eğri zamanın sırasını göstermez; yalnızca hangi debinin ne kadar süreyle bulunduğunu söyler.

## Taşkın frekans analizi

Gözlemlerden gelecekteki taşkını tahmin etmenin standart yolu, yıllık maksimum debi serisini bir olasılık dağılımına oturtmaktır. Her su yılının en büyük anlık debisi alınır; mümkünse yirmi otuz yıllık bir seri gerekir. Seri büyükten küçüğe sıralanıp sıra numarasından (örneğin Weibull bağıntısı m/(n+1) ile) deneysel olasılıklar bulunur. Sonra Gumbel ya da log-Pearson tip III gibi bir dağılım seçilir, parametreleri tahmin edilir, uyumu bir testle denetlenir. Elde edilen eğriden her tekerrür süresi için taşkın debisi okunur.

Tekerrür süresi T, belirli bir büyüklüğün bir yılda aşılma olasılığının tersidir: p = 1/T. Elimizdeki kayıt çoğu zaman tekerrür süresinden kısadır; otuz yıllık bir seriyle 100 yıllık taşkın tahmin edildiğinde sonuç, eğrinin kayıt ötesine uzatılmasından gelir. Yapının hizmet süresi n yıl ise, bu süre içinde tasarım taşkınının en az bir kez aşılma riski

R = 1 − (1 − 1/T)^n

olur. Hizmet süresi tekerrür süresine eşitse risk yaklaşık yüzde 63'tür; şaşırtıcı ama doğrudur.

Tasarım taşkınının tekerrür süresi, yapının önemine ve yıkılmasının sonuçlarına göre seçilir. Küçük yol menfezlerinde birkaç on yıl, köprülerde elli ile yüz yıl arası, yerleşim yerlerini koruyan seddelerde yüz yıl mertebesi kullanılır. Barajlarda sonuç ağırlaştığı için ölçüt kat kat yükselir: büyük bir barajın dolusavağı binlerce yıllık taşkını, hatta fiziksel olarak mümkün en büyük yağıştan türetilen taşkını geçirecek biçimde tasarlanır.

Frekans analizinde seri homojen olmalıdır. İstasyonun yukarısında bir baraj yapıldıysa ya da havza kentleştiyse, öncesinin ve sonrasının taşkınları aynı dağılımdan gelmez; seri bölünüp ayrı ayrı ele alınır. Hiç ölçüm yoksa komşu havzaların analizinden, havzanın özelliklerinden ya da yağıştan türetme yapılır; bu sonuçlar ne kadar dikkatli hazırlanırsa hazırlansın, ölçülmüş bir seriden daha belirsizdir.

Hidrolojik analiz debiyi verir; o debinin yatakta hangi derinlikte ve hangi genişlikte akacağını hesaplamak hidrolik dalının konusudur. Bir köprünün açıklığında ikisi art arda kullanılır: önce tasarım debisi, sonra o debiye karşılık gelen su seviyesi bulunur. Debideki yüzde 10'luk bir hata, derinlikte yaklaşık yarısı kadar bir hataya dönüşür, ama iki hesabın varsayımlarının birbiriyle uyumlu olması gerekir.

## Taşkın koruma

Taşkını tamamen yok etmek yerine zararını azaltmaya çalışırız. Yapısal önlemler suyu bir yerde tutar ya da yönlendirir. Taşkın kontrol amaçlı bir barajın haznesinde, taşkın mevsiminde bir hacim boş tutulur; gelen tepe hazneye girip orada yutulur, mansaba daha düşük ve daha uzun bir debi bırakılır. Hazne yine de dolabilir; dolduğunda fazla su dolusavaktan aşağıya verilir. Yatağın iki yanına taşkın duvarları ve seddeler yapılır, dere kesiti genişletilir ya da suyun bir bölümünü yerleşimin dışından geçiren bir kanal açılır.

Yapısal olmayan önlemler en az o kadar etkilidir ve çoğu zaman daha ucuzdur: taşkın yayılım alanı haritaları çıkarılır, bu alanlarda imar kısıtlanır, yağış ve debi ölçümleriyle bir erken uyarı sistemi kurulur. Hiçbir önlem sıfır risk getirmez. Mühendislik işi, kalan riski bilmek ve bunu yapının sahibine açıkça söylemektir.
