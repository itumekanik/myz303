---
dal: yapi-statigi
tur: ders-notu
baslik: Kemerler, kablolar ve etki çizgileri
dil: tr
---

# Kemerler, kablolar ve etki çizgileri

Büyük açıklıkları geçmek için yapı mühendisi iki eski fikre başvurur: yükü basınçla taşıyan eğri bir eksen ve yükü çekmeyle taşıyan sarkan bir kablo. Taş köprülerin kemerleri bir fikri, asma köprülerin kabloları öbürünü kullanır. Bu notun ilk iki bölümü ikisini hesap açısından ele alıyor. Üçüncü bölüm ise başka bir soruyla ilgilidir: yük yerinde durmuyorsa, yani bir köprüden taşıt geçiyorsa, hangi konumda ne olur? Bu soruya etki çizgisiyle cevap veriyoruz.

## Kablo

Kablo, eğilmeye karşı koyamayacak kadar esnek bir çubuk olarak idealleştirilir. Bunun sonucu iki cümleyle özetlenebilir: kablonun her noktasındaki kesit tesiri yalnızca çekme kuvvetidir ve kablo, taşıdığı yüke göre bir şekil alır. Tek bir noktasal yük altında kablo iki doğru parçasına bölünür; birkaç noktasal yük altında kırık bir çizgi oluşur. Yatay izdüşümü boyunca düzgün yayılı yük taşıyan, örneğin düzgün ağırlıklı bir tabliyeye askı çubuklarıyla bağlı bir kablo parabol biçimini alır. Kablo kendi ağırlığını boyu boyunca taşıyorsa eğri parabole çok yakındır ama tam parabol değildir; buna zincir eğrisi denir. Sarkma, açıklığa göre küçükse parabol varsayımı pratikte yeterlidir.

Kabloya yatay dış yük gelmediği sürece yatay kuvvet bütün boyunca aynıdır; buna H diyelim. Düşey yükler kablonun eğimini noktadan noktaya değiştirir ama H değişmez. Kablonun herhangi bir noktasına bakalım ve bu noktanın mesnetleri birleştiren doğrudan düşey uzaklığına y diyelim. Aynı açıklıktaki bir basit kirişte aynı yüklerden doğan moment M0 olsun. Kablo moment taşıyamadığı için, o kesitin solundaki kuvvetlerin momenti sıfır olmak zorundadır; bu da

H·y = M0

demektir. Bu bağıntı üç şey söyler. Birincisi, kablonun şekli, M0 diyagramının 1/H ile ölçeklenmiş hâlidir; yayılı yükte bu parabol çıkar. İkincisi, orta noktada sarkma f ise H = M0(orta)/f olur ve düzgün yük için H = q·L²/(8·f) biçiminde yazılır. Üçüncüsü, H ile sarkma ters orantılıdır: kablo gerildikçe düzleşir ve mesnetlere uyguladığı yatay kuvvet büyür. Kablonun mesnedinde toplam çekme kuvveti T = √(H² + V²) kadardır; burada V mesnedin düşey tepkisi, yani q·L/2'dir. En büyük çekme kuvveti, eğimin en dik olduğu uçlarda görülür.

Asma köprüde kablo kulelerin tepesinden geçer, uçları büyük ankraj bloklarına bağlanır. Blokların işi, kablodaki yatay çekmeyi zemine aktarmaktır. Kablonun hareketli yük altında şekil değiştirmesi de önemlidir: bir taşıt tabliyenin yalnızca bir yerine bastığında kablo orada keskin biçimde sarkar. Bunu önlemek için tabliye bir rijitleştirme kirişiyle donatılır; yükün bir kısmını bu kiriş eğilmeyle yayar. Eğik askılı köprülerde ise tabliye, doğrudan doğruya kulelerden gelen eğik kablolarla tutulur ve her kablo ayrı bir eksenel çekme elemanı gibi çalışır.

Kablonun taşıdığı çekme kuvveti, kesit alanına bölünerek gerilmeye çevrilir. Kablolar bu iş için çok sayıda yüksek dayanımlı ince çelik telin paralel ya da burulmuş demetler hâlinde bir araya getirilmesiyle yapılır: ince tel kolay bükülür, ama toplam çekme dayanımı yüksektir. Basınç taşımadığı için kabloda burkulma sorunu yoktur; kablonun yapacağı tek iş çekmeye dayanmaktır ve bu, çeliğin en verimli kullanıldığı durumdur. Eğik askılı köprülerde kablolar, yük gelmeden önce de bir çekme kuvveti taşıyacak biçimde gerilir; böylece yük değiştiğinde bile gevşemez ve doğrusal kalır.

## Kemer

Kemerin mesnetleri, yük düşey de olsa, yatay bir tepki de verir. Kemeri kirişten ayıran en basit gözlem budur: iki ucu mafsallı bir kemere düşey yük koyduğunda, uçlar dışarı doğru itilir ve mesnetler bu itmeye karşı koyar. Bu yatay tepkiye **yatay itme** (H) denir.

Üç mafsallı kemer, iki ucunda sabit mafsallı mesnete ve kemerin tepesinde, yani kilit noktasında bir mafsala sahiptir. Dört tepkisi vardır; üç denge denklemine kilit mafsalında momentin sıfır olması koşulu dördüncü denklem olarak eklenir ve sistem izostatik olur. Kilit mafsalında momentin sıfır olması, H'yi doğrudan bulmanın yolunu açar: aynı yükler altında basit kirişin kilit noktasındaki momenti M0(kilit) ile, kemerin ok yüksekliği f ise,

H = M0(kilit)/f

olur. Kemerin herhangi bir kesitindeki eğilme momenti de benzer biçimde yazılır:

M(x) = M0(x) − H·y(x)

Burada M0(x) basit kirişin x'teki momenti, y(x) kemer ekseninin mesnet doğrusundan yüksekliğidir. Yani mesnetlerin yatay itmesi, basit kirişin momentinden H·y kadarını düşürür.

Bu denklemden kemerin güzel bir özelliği çıkar. Düzgün yayılı yük taşıyan açıklığı L, ok yüksekliği f olan kemerin ekseni parabol ise, y(x) = 4·f·x·(L − x)/L²; basit kirişin momenti ise M0(x) = q·x·(L − x)/2'dir. H = q·L²/(8·f) alındığında H·y(x) = q·x·(L − x)/2 bulunur; yani M0(x) ile H·y(x) birbirini götürür ve M(x) = 0 olur. Kemerin her kesitinde yalnızca eksenel kuvvet vardır, eğilme yoktur. Eksen yükün çizdiği eğriye oturduğunda kemer basınçla çalışır.

Bu eğriye **basınç çizgisi** denir. Kemerin her kesitinde, o kesitin solundaki bütün kuvvetlerin bileşkesini bulursun; bileşkenin kesiti deldiği noktaları kemer boyunca birleştirirsen basınç çizgisi çıkar. Bileşke kesitin ağırlık merkezinden geçiyorsa moment yoktur ve kesit yalnızca basınç taşır. Basınç çizgisi eksenden ayrıldığı kesitte, normal kuvvetle ayrılma mesafesinin çarpımı kadar bir moment doğar; mesafe ne kadar büyükse moment o kadar büyüktür. Bu yüzden kemerin ekseni, sürekli etkiyen sabit yükün (kendi ağırlığı ve tabliye) basınç çizgisine göre seçilir. Hareketli yük ise bir bölümde bulunur ve öbür bölümde bulunmaz; basınç çizgisi o durumda eksenden saparak kesitlerde moment oluşturur. Açıklığın yalnızca yarısına yük gelmesi bunun tipik örneğidir: basınç çizgisi eksenden ayrılır ve çeyrek noktalarda artı ve eksi momentler doğar.

Taş ve tuğla kemerler için basınç çizgisi daha da kesin bir ölçüt olur. Yığma malzeme çekmeye dayanmaz, bu yüzden bileşkenin kesitin orta üçte birinde kalması gerekir; bileşke bu bölgede kaldıkça kesitin hiçbir yerinde çekme oluşmaz. Yığma kemerlerde görülen çatlaklar çoğunlukla basınç çizgisinin bu bölgenin dışına çıktığını gösterir.

Yatay itmeyi mesnetler karşılamak zorundadır. Zemin yumuşaksa ya da kemeri tutacak bir kaya yoksa, iki mesnet arasına bir çekme çubuğu (gergi) koyulur: kemer yükü basınçla taşır, çubuk yatay itmeyi çekmeyle dengeler ve mesnetlere yalnızca düşey tepki iner. İki mafsallı ve ankastre kemerler hiperstatiktir; üç mafsallı kemer ise izostatiktir.

### İki mafsallı kemer

Kilit mafsalını kaldırırsan iki mafsallı kemeri elde edersin. Bu kemerin yine dört tepkisi vardır, ama kilitte moment koşulu bulunmadığı için üç denge denklemi dört bilinmeyeni çözmeye yetmez; sistem bir kez hiperstatik olur. Fazla bilinmeyen olarak yatay itme H seçilir. Hiperstatik sistemlerin eksik denklemini uygunluk koşulu verir: mesnetler yatayda birbirinden uzaklaşmaz, yani kemer ucunun yatay yer değiştirmesi sıfırdır. Bu koşul virtüel iş ile yazılır ve eksenel şekil değiştirme ihmal edilirse, eğilme rijitliği sabit kemerde

H = ∫ M0·y ds / ∫ y² ds

bulunur; integraller kemer ekseni boyunca alınır, kesitin atalet momenti mesnede doğru 1/cosφ oranında büyüyorsa ya da kemer basıksa yatay x üzerinden de alınabilir. Pay, basit kirişin momenti ile kemer ekseninin yüksekliğinin çarpımının integralidir; payda yalnızca geometriye bağlıdır. Kemerin kilitte mafsalı yoksa bu formül, yükün nerede olduğuna göre H'yi verir. Sıcaklık değişimi de H'yi etkiler: kemer ısınıp uzamak ister, mesnetler buna izin vermez ve ek bir yatay kuvvet doğar. Üç mafsallı kemerde böyle bir şey olmaz, çünkü kilit mafsalı sayesinde iki yarım kemer döner ve kilit biraz yükselerek uzamayı karşılar.

## Etki çizgileri

Sabit yük altında bir kirişin diyagramını çizersin; yük yerini değiştirmiyorsa soru "hangi kesitte ne kadar" biçimindedir. Yük hareket ediyorsa soru değişir: belirli bir kesitte bir kesit tesirinin aldığı değer, yükün yerine göre nasıl değişir? Bu soruya cevap veren grafik **etki çizgisi**dir. Etki çizgisinin yatay ekseni yükün konumudur, düşey ekseni ise ilgilenilen büyüklüğün (tepki, kesme kuvveti, moment, sehim) o konumdaki değeridir; yük birim, yani 1 kN kabul edilir. Etki çizgisi ile moment diyagramı birbirine çok benzer görünür, ama anlamları farklıdır: moment diyagramında yatay eksen kesitin yeridir, etki çizgisinde ise yükün yeri.

Basit kirişte A mesnedinin tepkisi için birim yük A'dayken tepki 1, B'deyken sıfırdır; arası doğrusaldır. Kesit tesiri için de benzer bir tablo oluşur. A'dan a, B'den b = L − a uzaklıktaki bir C kesitinin eğilme momentinin etki çizgisi, uçlarda sıfır olan, C'nin altında a·b/L ordinatına ulaşan bir üçgendir. C kesitinin kesme kuvveti için etki çizgisi, C'de bir birimlik sıçrama yapan iki paralel doğrudur.

Etki çizgisi bir kez çizildikten sonra herhangi bir yük için kullanılır. Noktasal bir P yükünün altındaki ordinat y ise etkisi P·y'dir; birkaç yükün etkisi toplanır. Yayılı q yükü için etki, q ile yükün kapladığı bölgedeki etki çizgisi alanının çarpımıdır. En büyük pozitif değeri bulmak için yayılı yükü yalnızca etki çizgisinin pozitif kısmına yerleştirirsin; noktasal yükleri ise en büyük ordinatın altına getirirsin. Bir taşıt birden çok akstan oluşuyorsa en ağır aksı en büyük ordinatın altına, öbürlerini de ordinatların büyük kaldığı tarafa yerleştirmek çoğu zaman en elverişsiz durumu verir, ama yine de birkaç konum denemek gerekir.

Basit kirişte birkaç noktasal yükün yarattığı en büyük momentin yeri de bir kurala bağlanır: en büyük moment yüklerden birinin altında görülür ve bu yük ile yüklerin bileşkesi açıklık ortasından eşit uzaklıkta olduğunda ortaya çıkar. Örneğin açıklığı 12 m olan bir kirişte aralarında 3 m bulunan iki eşit 100 kN'luk aksı düşün. Bileşke iki aksın tam ortasındadır. Bir aksı orta noktaya koyarsan sol tepki 75 kN olur ve orta kesitte moment 450 kN·m çıkar. Kurala göre ise aksları ortadan 0,75 m uzaklığa yerleştirirsin: birinci aks 5,25 m'de, ikincisi 8,25 m'de. Sol tepki 87,5 kN'dur ve birinci aksın altındaki moment 87,5·5,25 = 459,4 kN·m'ye çıkar. Fark küçüktür, yüzde 2 kadardır; ama bu değer mutlak en büyük momenttir ve açıklık ortasındaki momentten hiçbir zaman küçük olmaz.

### Kafeste etki çizgisi

Kafes köprülerde tabliye yükü boyuna ve enine kirişlerle düğümlere iletilir; bu yüzden kafes çubuğunun etki çizgisi, düğümler arasında doğrusal değişen parçalardan oluşur. Bir çubuğun etki çizgisini çizmek için birim yükü alt başlık düğümlerinde dolaştırır ve çubuğa gelen kuvveti her konum için kesim yöntemiyle hesaplarsın. Birim yük bir bölgeden öbürüne geçerken çubuk kuvveti işaret değiştirebilir; yani aynı çubuk bir yüklemede çekme, başka bir yüklemede basınç taşıyabilir. Bu tür çubuklar hem çekme hem basınç bakımından kontrol edilir.

### Müller-Breslau ilkesi

Etki çizgisini integralle ya da denge denklemiyle hesaplamak yerine ona şekil değiştirmiş yapı olarak bakabilirsin. Müller-Breslau ilkesine göre, bir kesit tesirinin etki çizgisi, o tesire karşılık gelen bağ kaldırılıp bu bağın doğrultusunda birim hareket verildiğinde yapının aldığı şekle eşittir. Tepki için mesnedi kaldırıp yukarı doğru bir birim öteleme verirsin; kesme kuvveti için kesiti kesip iki yüzü birbirine göre bir birim kaydırırsın; eğilme momenti için kesite bir mafsal koyup iki tarafı birbirine göre bir birim açı kadar döndürürsün. İzostatik sistemde elde ettiğin şekil doğru parçalarından oluşur, çünkü bağı kaldırınca sistem bir mekanizmaya dönüşür. Hiperstatik sistemde ise aynı işlem eğrisel bir şekil verir; sürekli kirişte mesnet momentinin etki çizgisi eğri bir çizgidir.

Bu ilke bir tasarım kuralı da verir: sürekli kirişte bir açıklığın orta momentini en büyük yapmak istiyorsan, o açıklığı ve ondan birer atlayarak diğerlerini yüklersin; çünkü etki çizgisinin pozitif ve negatif bölgeleri dönüşümlü olarak yer alır. Etki çizgisi bu yüzden köprü ve vinç yolu kirişi gibi yükün yer değiştirdiği sistemlerin ayrılmaz aracıdır.

Etki çizgisinin dayandığı varsayımı da bilmek gerekir: süperpozisyon. Yapı doğrusal elastik davranıyorsa iki yükün etkisi ayrı ayrı hesaplanıp toplanabilir; birim yük için çizilmiş çizgi bu yüzden her yük için ölçeklenerek kullanılır. Yapı yük altında akıyor, çatlıyor ya da rijitliği değişiyorsa süperpozisyon geçerliliğini yitirir ve etki çizgisi yalnızca yaklaşık bir araç olarak kalır. Doğrusal elastik çözümden çizilen etki çizgileri hesap yükleriyle de kullanılır; yapının göçme anındaki doğrusal olmayan davranışı için ise başka yöntemlere başvurulur.
