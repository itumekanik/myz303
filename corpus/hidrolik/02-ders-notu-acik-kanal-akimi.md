---
dal: hidrolik
tur: ders-notu
baslik: Açık kanal akımı: Manning denklemi, kritik derinlik, hidrolik sıçrama
dil: tr
---

# Açık kanal akımı: Manning denklemi, kritik derinlik, hidrolik sıçrama

## Serbest yüzeyli akım

Bir sulama kanalında, bir derede, yarı dolu akan bir kanalizasyon borusunda ya da bir menfezin içinde suyun üst yüzü atmosfere açıktır. Bu akımlara açık kanal akımı denir. Boru akımından temel farkı şudur: su yüzündeki basınç atmosfer basıncına eşittir ve akımı süren, ağırlığın taban eğimi doğrultusundaki bileşenidir. Derinlik önceden belli değildir; debi değiştikçe su yükselir ya da alçalır ve ıslak kesitin biçimi de onunla birlikte değişir. Hesabın zorluğu da kolaylığı da buradan gelir.

Akım çizgileri birbirine yaklaşık paralel olduğunda kesit içindeki basınç dağılımı hidrostatiktir. Derinliği y olan bir akımda tabandaki basınç γ·y olur ve piyezometrik çizgi su yüzüyle çakışır. Enerji çizgisi ise su yüzünün V²/(2g) kadar üzerinden geçer. Boru akımında ayrı ayrı çizmek zorunda kaldığımız iki çizgiden biri, açık kanalda gözümüzün önündedir.

Akımlar zamana ve konuma göre sınıflanır. Bir noktadaki derinlik ve hız zamanla değişmiyorsa akım permanandır; taşkın dalgasının geçtiği sırada olduğu gibi zamanla değişiyorsa permanan olmayan akımdan söz edilir. Derinlik kanal boyunca sabitse akım düzenli (üniform), değişiyorsa değişken akımdır. Değişken akım da kendi içinde ikiye ayrılır: bir barajın gerisindeki kabarma gibi derinliğin uzun mesafelerde yavaş yavaş değiştiği yavaş değişen akım ve bir kapağın altında ya da bir sıçramada olduğu gibi birkaç metre içinde belirgin biçimde değiştiği ani değişen akım.

## Kesitin geometrisi

Açık kanal hesaplarında birkaç geometrik büyüklük sürekli karşımıza çıkar. Islak kesit alanı A, suyun kapladığı kesit alanıdır. Islak çevre P, kesitte suyun katı sınırla temas ettiği çizginin uzunluğudur; serbest su yüzü bu uzunluğa katılmaz, çünkü hava ile su arasındaki sürtünme ihmal edilecek kadar küçüktür. Hidrolik yarıçap R = A/P, kesitin taşıma gücüyle sürtünen yüzeyi arasındaki oranı tek bir uzunlukla anlatır. Su yüzü genişliği T ve hidrolik derinlik D = A/T de özellikle kritik akım hesaplarında kullanılır.

Tabanı b, derinliği y olan dikdörtgen bir kesitte A = b·y, P = b + 2·y ve T = b olur. Şev eğimi 1 düşeye m yatay olan bir trapez kesitte ise A = (b + m·y)·y, P = b + 2·y·√(1 + m²) ve T = b + 2·m·y yazılır. Genişliği derinliğine göre çok büyük olan kanallarda yan duvarların katkısı ihmal edilebilir ve R yaklaşık olarak y'ye eşit alınır. Örneğin 20 m genişliğinde, 1 m derinliğinde bir akarsuda R = 20/22 ≈ 0,91 m çıkar; derinlikten yalnızca yüzde dokuz kadar küçüktür.

## Düzenli akım ve Manning denklemi

Uzun, prizmatik, eğimi sabit bir kanalda, giriş ve çıkıştaki yapıların etkisinden uzakta akım bir dengeye oturur. Suyun ağırlığının akım doğrultusundaki bileşeni, taban ve şevlerdeki sürtünme kuvvetiyle tam dengelenir; derinlik, hız ve kesit alanı kanal boyunca değişmez. Bu düzenli akımdır. Düzenli akımda taban, su yüzü ve enerji çizgisi birbirine paraleldir. Başka bir deyişle enerji çizgisinin eğimi Sf, taban eğimi S0'a eşittir.

Düzenli akımda hız ile kesit ve eğim arasındaki ilişki için en çok Manning denklemi kullanılır:

V = (1/n)·R^(2/3)·S^(1/2)  ve  Q = (1/n)·A·R^(2/3)·S^(1/2)

Burada n, Manning pürüzlülük katsayısıdır. Denklem deneysel kökenlidir ve boyutsal olarak tutarlı değildir; burada yazılan biçim SI birimleri içindir. n değeri kanal yüzeyinin cinsine, bitki örtüsüne, kesitin düzensizliğine ve yatak malzemesine bağlıdır. Düzgün bir beton kaplamada yaklaşık 0,013–0,015, temiz bir toprak kanalda 0,020–0,025 mertebesindedir; taşlı, kıvrımlı, bitki örtülü doğal akarsularda 0,035'i rahatça aşar. Sık çalılık ve ağaçlarla kaplı taşkın yataklarında daha da büyük değerler kullanılır. Hesapta en büyük belirsizlik genellikle bu katsayıdadır: n'yi yüzde yirmi yanlış seçmek, debiyi de kabaca aynı oranda yanlış bulmak demektir.

Manning denkleminin yanında daha eski olan Chézy denklemi de bilinir: V = C·√(R·S). İkisi arasındaki bağ C = R^(1/6)/n ile kurulur.

## Normal derinlik

Belli bir debi, pürüzlülük ve eğim için düzenli akımın oluşturduğu derinliğe normal derinlik denir. A ve R derinliğe bağlı olduğundan normal derinlik genellikle deneme yoluyla bulunur: bir y seçilir, Manning denkleminden debi hesaplanır, istenen debiyle karşılaştırılarak y düzeltilir. Geniş dikdörtgen kanalda R ≈ y alınınca birim genişlik debisi q = Q/b için kapalı bir çözüm çıkar:

q = (1/n)·y^(5/3)·S^(1/2)  →  y = (q·n/√S)^(3/5)

Küçük bir örnek: q = 2 m²/s, n = 0,030 ve S = 0,001 olan geniş bir akarsuda q·n/√S = 2 × 0,030/0,03162 = 1,897 bulunur ve normal derinlik y = 1,897^0,6 ≈ 1,47 m olur. Ortalama hız 2/1,47 ≈ 1,36 m/s'dir. Aynı debi için kritik derinliği birazdan bulacağız; iki değeri karşılaştırmak akımın karakterini söyleyecek.

## Özgül enerji ve kritik derinlik

Kanal tabanını referans alarak ölçülen enerjiye özgül enerji denir:

E = y + V²/(2g)

Dikdörtgen bir kanalda V = q/y olduğundan E = y + q²/(2g·y²) yazılabilir. q sabit tutulup E'nin y'ye göre değişimi çizildiğinde iki kollu bir eğri elde edilir. Derinlik çok büyükken hız yükü küçüktür ve E neredeyse y'ye eşittir. Derinlik küçüldükçe hız yükü hızla büyür ve E yeniden artar. Arada bir yerde özgül enerji en küçük değerini alır; bu noktadaki derinlik kritik derinliktir.

Minimumun koşulu dE/dy = 1 − q²/(g·y³) = 0'dır. Buradan dikdörtgen kesit için:

yc = (q²/g)^(1/3)  ve  Ec = 1,5·yc

Kritik akımda hız Vc = √(g·yc) olur ve hız yükü derinliğin tam yarısına eşittir. Dikdörtgen olmayan kesitlerde koşul Q²·T/(g·A³) = 1 biçimini alır ve yine denemeyle çözülür.

Önceki örnekteki q = 2 m²/s için yc = (2²/9,81)^(1/3) = 0,4077^(1/3) ≈ 0,74 m ve Ec ≈ 1,11 m bulunur. Normal derinlik 1,47 m olduğuna göre bu akarsuda düzenli akım kritik derinliğin üzerindedir. Böyle bir kanala hafif eğimli kanal denir. Normal derinliğin kritik derinlikten küçük çıktığı kanallar ise dik eğimlidir.

E'nin minimumdan büyük her değeri için eğri üzerinde iki derinlik vardır: biri kritik derinliğin üstünde, diğeri altında. Bunlara alternatif derinlikler denir. Aynı enerjiyle su ya derin ve yavaş ya da sığ ve hızlı akabilir. Hangisinin gerçekleşeceğine kanalın eğimi ve akımı denetleyen yapılar karar verir.

Özgül enerji eğrisi, kanal tabanındaki küçük bir yükselmenin etkisini de açıklar. Derin ve yavaş akan bir kanalda tabana alçak bir eşik konursa eşiğin üzerindeki su yüzü alçalır; sığ ve hızlı akımda ise aynı eşik su yüzünü yükseltir. Eşik, özgül enerjiyi minimumun altına düşürecek kadar yüksekse akım o debiyi geçiremez, eşiğin membasında su kabarır ve eşik üzerinde akım kritik derinliğe ulaşır. Geniş başlıklı savakların debi ölçümünde kullanılması bu davranışa dayanır.

## Froude sayısı, nehir ve sel rejimi

Akımın kritik derinliğe göre nerede olduğunu Froude sayısı söyler:

Fr = V/√(g·D)

Dikdörtgen kesitte D = y'dir. Fr < 1 olan akıma nehir rejimi, Fr > 1 olan akıma sel rejimi denir; Fr = 1 kritik akımdır. Örnek akarsuyumuzda normal derinlikte Fr = 1,36/√(9,81 × 1,47) ≈ 0,36 olur; akım açıkça nehir rejimindedir.

Froude sayısının fiziksel anlamı, sığ suda küçük bir yüzey dalgasının hızıyla ilgilidir. Durgun suda böyle bir dalga c = √(g·y) hızıyla yayılır. Nehir rejiminde akım hızı dalga hızından küçüktür; suya atılan taşın oluşturduğu halkalar akıma karşı da ilerleyebilir. Bu, mansaptaki bir yapının, örneğin bir regülatörün ya da köprü daralmasının etkisinin membaya taşınabileceği anlamına gelir. Sel rejiminde ise akım dalgadan hızlıdır, bozulmalar membaya ulaşamaz ve akımı membadaki koşullar denetler. Taşın oluşturduğu halkalar akımla birlikte mansaba sürüklenir; suya sabit tutulan bir çubuk ise arkasında V biçiminde bir dalga izi bırakır.

Bu fark hesap yöntemini de belirler. Nehir rejiminde su yüzü profili mansaptaki bilinen bir derinlikten başlanarak membaya doğru hesaplanır; sel rejiminde ise hesap membadan mansaba doğru ilerler. Kontrol kesitleri, yani derinlik ile debi arasında tek bir ilişkinin bulunduğu kesitler, bu hesapların başlangıç noktalarıdır. Bir savağın kreti, bir kapağın açıklığı, hafif eğimden dik eğime geçilen bir kırılma noktası ya da serbest bir düşü tipik kontrol kesitleridir.

## Yavaş değişen akım ve su yüzü profilleri

Doğal akarsularda ve uzun kanallarda düzenli akım, ancak yapılardan uzak kesimlerde yaklaşık olarak gerçekleşir. Bir regülatörün, köprünün ya da eğim değişiminin yakınında derinlik normal derinlikten sapar ve kanal boyunca yavaş yavaş değişir. Bu durumda enerji çizgisinin eğimi artık taban eğimine eşit değildir. Derinliğin akım yönündeki değişimi, bu iki eğim arasındaki farka ve Froude sayısına bağlıdır.

Hafif eğimli bir kanalda bir savak ya da kapak suyu kabartırsa, yapının gerisinde derinlik normal derinliğin üzerine çıkar ve membaya gidildikçe azalarak normal derinliğe yaklaşır. Düz arazideki akarsularda bu kabarma eğrisinin uzunluğu kilometreleri bulabilir; köprü yaklaşımlarında ve kıyı yerleşimlerinde taşkın seviyesini belirleyen çoğu zaman odur. Aynı kanal serbest bir düşüyle bitiyorsa tersi olur: su, düşüye yaklaşırken alçalır ve kenara yakın bir yerde kritik derinliğe iner. Dik eğimli kanallarda normal akım sel rejimindedir ve profillerin çoğu bu rejimde gelişir; bir yapının gerisinde sıçramadan sonra oluşan kabarma eğrisi ise nehir rejimindedir.

Profil hesabı, bir önceki bölümde sözü edilen kontrol kesitlerinden birinde başlar ve kısa adımlarla ilerler. Her adımda iki kesit arasında enerji denklemi yazılır, sürtünme kaybı iki kesitteki ortalama enerji eğiminden Manning denklemiyle bulunur ve yeni derinlik ya da adım uzunluğu çözülür. Akarsu modelleme programlarının çekirdeğinde de bu adımlı hesap vardır.

## Hidrolik sıçrama

Bir kapağın altından ya da bir dolusavaktan sel rejiminde çıkan akım, mansapta nehir rejimindeki daha derin bir akımla karşılaştığında geçiş yumuşak olmaz. Su, kısa bir mesafede ani olarak yükselir; yüzeyde köpüklü, kendi üzerine dönen bir girdap bölgesi oluşur. Buna hidrolik sıçrama denir. Sıçramada yoğun türbülans yüzünden enerji kaybedilir; bu kaybın payı, aşağıda görüleceği gibi, sıçramaya giren akımın Froude sayısına bağlıdır. Bu kayıp önceden bilinmediği için sıçramanın iki yanındaki derinlikleri enerji denkleminden değil, momentum denkleminden buluruz.

Yatay, dikdörtgen bir kanalda taban sürtünmesi ihmal edilirse, sıçramadan önceki y1 derinliği ile sonraki y2 derinliği arasındaki ilişki:

y2/y1 = ½·(√(1 + 8·Fr1²) − 1)

Bu iki derinliğe eşlenik derinlikler denir. Fr1 = 3 için y2/y1 = ½·(√73 − 1) ≈ 3,77 bulunur; derinlik yaklaşık dört katına çıkar. Sıçramada kaybedilen enerji dikdörtgen kesitte ΔE = (y2 − y1)³/(4·y1·y2) bağıntısıyla hesaplanır. Fr1 bire yakınken sıçrama, yüzeyde birkaç dalgadan ibaret zayıf bir görünüm alır. Fr1 büyüdükçe sıçrama belirginleşir ve gelen enerjinin daha büyük bir kısmını ısıya çevirir. Sıçramadan sonraki akım her zaman nehir rejimindedir.

Sıçramanın nerede oluşacağını mansaptaki su derinliği belirler. Mansap derinliği, gerekli eşlenik derinlikten küçükse sıçrama mansaba doğru kayar ve hızlı akım korumasız tabanı aşındırır. Mansap derinliği büyükse sıçrama membaya ilerler, kapağa dayanır ve kapak çıkışını boğar (batmış sıçrama). Barajların ve regülatörlerin mansabında yapılan enerji kırıcı havuzların görevi, sıçramayı taban blokları ve eşiklerle kendi beton tabanı içinde tutmaktır. Sıçramadan başka amaçlarla da yararlanılır: arıtma tesislerinde kimyasalları suya hızla karıştırmak, sulama kanallarında su seviyesini yükseltmek ve suya hava katmak bunlardandır.

## Kanal kesitinin boyutlandırılması

Yeni bir kanal tasarlanırken genellikle debi bilinir, eğim de arazinin topografyasıyla büyük ölçüde belirlenmiştir. Mühendis kesitin biçimini, kaplama türünü ve boyutlarını seçer. Toprak kanallarda trapez kesit yaygındır; şev eğimi zeminin duraylılığına göre seçilir. Kaplamalı kanallarda daha dik şevler ve dikdörtgen kesitler de kullanılabilir.

Seçilen kesit için Manning denkleminden normal derinlik bulunur ve birkaç kontrol yapılır. Hız çok büyükse kaplamasız bir kanalın tabanı ve şevleri aşınır. Hız çok küçükse askıdaki malzeme çöker, kanal tabanında bitki büyür ve kesit zamanla daralır. Kanalın bu iki sınır arasında, kendini temizleyecek kadar hızlı ama yatağını oymayacak kadar yavaş akması istenir. Froude sayısına da bakılır: kritik değere yakın akımlarda küçük bir enerji değişimi derinlikte büyük değişimlere yol açtığından su yüzü dalgalı ve kararsız olur. Tasarımda bu bölgeden uzak durulur. Son olarak su yüzünün üzerine, dalgalara, n katsayısındaki belirsizliğe ve zamanla oluşacak birikintilere karşı bir hava payı eklenir.

Belli bir alan için ıslak çevresi en küçük olan kesit, en büyük hidrolik yarıçapı ve dolayısıyla en büyük debiyi verir. Bu kesite en uygun hidrolik kesit denir. Dikdörtgen kanalda en uygun kesit, taban genişliğinin derinliğin iki katı olduğu kesittir; bu durumda R = y/2 olur. Trapez kesitler arasında en uygun olanı ise düzgün altıgenin yarısıdır. Ancak hidrolik bakımdan en uygun kesit her zaman en ekonomik kesit değildir. Kazı derinliği, şevlerin duraylılığı, kamulaştırma maliyeti ve bakım kolaylığı, son kararı çoğu kez daha sığ ve daha geniş bir kesitten yana çevirir.
