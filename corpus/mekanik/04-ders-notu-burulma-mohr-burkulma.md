---
dal: mekanik
tur: ders-notu
baslik: Burulma, Mohr dairesi ve kolonlarda burkulma
dil: tr
---

# Burulma, Mohr dairesi ve kolonlarda burkulma

Önceki notlarda çubuğu ya eksenel kuvvetle çektik ya da eğilme momentiyle büktük. Bu notta üç yeni durum var. Birincisinde çubuk, ekseni etrafında bir moment altında dönmeye zorlanıyor; buna burulma deniyor. İkincisinde bir noktada hem normal hem kayma gerilmesi birlikte etkiyor ve biz o noktanın en kötü yönünü arıyoruz. Üçüncüsünde ise bir basınç çubuğu, malzemesi henüz ezilmeden yan tarafa kaçıyor.

## Burulma

Ekseni boyunca bir dönme momenti, yani burulma momenti T taşıyan çubukta kesitler birbirine göre döner. Bir ucu sabit, öteki ucu elle çevrilen lastik bir silindiri düşünün; üzerine çizdiğiniz doğru bir helis yayına dönüşür. Dairesel kesitlerde, kesitler burulma sırasında düzlem kalır ve yarıçaplar doğru olarak kalır. Bu sayede formüller basitleşir. Kare ya da dikdörtgen kesitlerde kesitler çarpılır, aşağıdaki formüller geçerli olmaz.

Kayma gerilmesi eksende sıfırdır ve yarıçapla doğrusal artar:

τ = T·r/J

Burada r gerilmesini aradığımız noktanın eksene uzaklığı, J ise kesitin polar atalet momentidir. Dolu daire için J = π·d⁴/32'dir; içi boş, dış çapı D, iç çapı d olan boru için J = π·(D⁴ − d⁴)/32 olur. En büyük gerilme dış yüzeydedir. Burulma açısı ise çubuğun uzunluğuyla büyür:

φ = T·L/(G·J)

Burada φ radyan cinsindendir ve G kayma modülüdür. G·J çarpımı, eğilmedeki E·I'nın ve eksenel yüklemedeki E·A'nın yerini alan burulma rijitliğidir. Üç durumda da kuvvet ya da moment, rijitliğe bölünerek şekil değiştirmeyi verir.

Dairesel milin ortasındaki malzeme çok az gerilir. Gerilme eksende sıfır olduğu için orada malzeme, taşıma gücüne neredeyse katkı yapmaz ama ağırlığa katkı yapar. İçi boş mil bu açıdan verimlidir: malzeme uzağa, gerilmenin büyük olduğu yere gider. Boru kesitin cidarı çok incelirse başka bir sorun çıkar: cidar, malzeme akmadan önce yerel olarak buruşabilir. Sınır, cidar kalınlığının çapa oranından gelir ve mühendis o oranı bilerek kesit seçer.

Milin boyunca birden çok burulma momenti etkiyorsa, kesme kuvveti diyagramına benzer bir burulma momenti diyagramı çizeriz. Momentlerin etkidiği noktalar arasında T sabit kalır; toplam burulma açısı da bölümlerin açılarının cebirsel toplamıdır. Eksenel yükleme, eğilme ve burulma yan yana konunca bir düzen görülür: gerilme, yükün geometrik bir özelliğe bölünmesiyle bulunur (N/A, M·y/I, T·r/J); şekil değiştirme ise yükün uzunlukla çarpılıp rijitliğe bölünmesiyle bulunur (N·L/(E·A), M·L/(E·I), T·L/(G·J)). Yeni bir yükleme biçimiyle karşılaştığınızda aynı iki adımı arayın.

İnşaat mühendisliğinde burulma, mil biçimindeki elemanlardan çok kirişlerde ve köprülerde karşımıza çıkar. Kenarında konsol balkon bulunan bir kiriş, balkonun yüküyle döner; yoldaki ağır bir taşıt kutu kesitli bir köprü kirişinin bir yanını yüklerse kesit eğilmekle kalmaz, burulur da. Kapalı ince cidarlı kutu kesitler açık kesitlere göre burulmaya çok daha dirençlidir; ince bir I profili burulduğunda hemen çarpılır. Burulmaya çalışan bir betonarme kirişte çatlaklar kirişin dört yüzünde, eksene yaklaşık 45° eğik ve helis biçiminde gelişir. Beton gevrek olduğu için çatlak, çekme asal gerilmesinin dik doğrultusunda açılır; burulmayı çatlaktan sonra taşıyan şey donatıdır; hem etriye hem boyuna donatı gerekir.

## Bileşik gerilmeler ve Mohr dairesi

Gerçek elemanlarda bir noktaya normal ve kayma gerilmeleri birlikte etkir. Düzlem durumda bunlar σx, σy ve τxy ile gösterilir. Aynı noktadan farklı açılarda keseceğimiz düzlemlerde gerilme değerleri değişir. Bazı yönlerde normal gerilme en büyük, bazı yönlerde en küçük olur. Bu iki uç değer, asal gerilmeler σ₁ ve σ₂'dir ve etkidikleri düzlemlerde kayma gerilmesi sıfırdır.

Mohr dairesi, bu dönüşümü geometriyle yapmanın yoludur. Yatay eksene normal gerilmeyi, düşey eksene kayma gerilmesini koyarız. Dairenin merkezi (σx + σy)/2 değerindedir; yarıçapı R = √[((σx − σy)/2)² + τxy²]'dir. Asal gerilmeler dairenin yatay eksenle kesiştiği noktalardır: σ₁,₂ = (σx + σy)/2 ± R. Dairenin en yüksek noktası, düzlemdeki en büyük kayma gerilmesini verir: τmax = R. Asal düzlemin açısı tan 2θ = 2τxy/(σx − σy) bağıntısından bulunur; Mohr dairesinde bu açı iki katı olarak görülür.

Küçük bir örnek: σx = 60 MPa, σy = 20 MPa, τxy = 30 MPa olsun. Merkez 40 MPa, yarıçap √(20² + 30²) = 36,06 MPa bulunur. Asal gerilmeler σ₁ = 76,06 MPa ve σ₂ = 3,94 MPa'dır; düzlem içindeki en büyük kayma gerilmesi 36,06 MPa'dır. Üçüncü asal gerilme sıfır olduğundan mutlak en büyük kayma gerilmesi σ₁/2 = 38,03 MPa'dır. 2θ = arctan(60/40) = 56,3° olduğundan σ₁'in doğrultusu σx doğrultusundan yaklaşık 28,2° dönmüştür.

Daireyi çizmek için σx ve τxy ile belirlenen noktayı, σy ve zıt işaretli τxy ile belirlenen ikinci noktayla birleştiririz. Kayma gerilmesinin işaret kabulü kitaptan kitaba değişir, ama hangi kabulü seçerseniz seçin bu iki nokta dairenin bir çapının uçlarında yer alır. Çapın yatay eksenle kesiştiği nokta merkezdir; merkezin bu iki noktaya uzaklığı da yarıçaptır.

Bu hesapların pratik karşılığı malzemenin türüne göre değişir. Sünek malzemeler kayma gerilmesinin büyük olduğu düzlemde akar; çelik bir numunede akma çizgileri çekme eksenine yaklaşık 45° eğik çıkar. Gevrek malzemeler ise en büyük asal çekme gerilmesine dik düzlemde çatlar. Bir kirişin tarafsız ekseninde eğilme gerilmesi sıfırdır, kayma gerilmesi en büyüktür; orada σ₁ = τ ve σ₂ = −τ olur ve asal doğrultu eksene 45° eğiktir. Betonarme kirişlerin mesnetlerine yakın bölgelerinde görülen eğik çatlaklar, çekme asal gerilmesine dik açıyla çatlayan gevrek betonun işaretidir.

Saf burulmanın Mohr dairesi de aynı biçimde basittir: merkez sıfırdadır, yarıçap τ'ya eşittir. Asal gerilmeler σ₁ = τ ve σ₂ = −τ olur ve eksene 45° eğik doğrultularda etkir. Tebeşir gibi gevrek bir çubuğu iki ucundan çevirirseniz, helis biçiminde ve 45° eğimli bir yüzeyle kırılır. Sünek bir çelik mil ise kesit düzleminde, kayma gerilmesinin en büyük olduğu yüzeyde kesilir. Kırılma yüzeyine bakıp yükün hangi biçimde geldiğini ve malzemenin nasıl davrandığını çıkarabilirsiniz.

Mil gibi elemanlarda eğilme ve burulma birlikte etkiyebilir. Önce yüzeydeki bir nokta için σ ve τ'yu ayrı ayrı hesaplar, sonra bu iki değeri Mohr dairesine koyup asal gerilmeleri buluruz.

## Burkulma

Kısa ve kalın bir kolonu basınç altında yüklersek, taşıyabileceği yük malzemenin ezilme gerilmesiyle kesit alanının çarpımına yaklaşır. Uzun ve ince bir kolonda aynı yükü taşıyamayız; kolon, yük bu değere yaklaşmadan, bir yana eğilir. Buna burkulma denir. Cetveli iki ucundan sıkıştırdığınızda olan şey tam olarak şudur: sıkıştırdıkça cetvel bir an için dümdüz kalır, sonra aniden kavislenir.

İdeal, tam düz ve ortasından yüklenmiş bir çubuğun taşıyabileceği en büyük basınç yükü Euler formülüyle verilir:

P_kr = π²·E·I/(K·L)²

P_kr kritik yüktür; yük bu değere ulaştığında çubuğun düz hâli dengesiz hâle gelir ve küçücük bir yan sapma büyür. I kesitin zayıf eksenine göre atalet momentidir, çünkü kolon en kolay hangi doğrultuda esniyorsa o doğrultuya kaçar. K·L çubuğun burkulma boyudur. L gerçek boyu, K ise mesnet koşullarına bağlı bir katsayıdır.

Mesnet koşulları kritik yükü çok değiştirir. İki ucu mafsallı çubukta K = 1'dir. Bir ucu ankastre, öteki ucu serbest olan çubukta K = 2'dir; bu çubuk mafsallıya göre kritik yükün dörtte birini taşır. İki ucu ankastre çubukta K = 0,5 olur ve kritik yük dört katına çıkar. Bir ucu ankastre, öteki ucu mafsallı çubuk için K yaklaşık 0,7'dir. Kolonun ara bir noktasından yanal olarak tutulması burkulma boyunu kısaltır; ortasından tutulmuş bir kolonun burkulma boyu yarıya iner, kritik yük dört kat artar.

Kolonun hangi doğrultuda burkulacağı kesitin biçimine bağlıdır. Dikdörtgen ya da I kesitli bir kolonda iki eksene göre iki farklı atalet momenti vardır ve kolon küçük olanın doğrultusunda kaçar; hesapta I yerine I_min yazarız. Zayıf doğrultuyu bağlarla tutmak ya da kesiti iki doğrultuda yaklaşık eşit ataletli seçmek bu açığı kapatır. Boru ve kare kutu kesitler iki eksende aynı rijitliği verdikleri için basınç elemanlarında sık tercih edilir. Mesnetler hiçbir zaman ideal değildir: bir ucu ankastre sayılan kolonun temeli biraz dönebilir, mafsal sayılan ucun sürtünmesi vardır. Tasarım kitaplarında ideal K değerleri yerine, ankastre–ankastre için 0,65, ankastre–serbest için 2,1 gibi biraz büyütülmüş önerilen değerler de verilir; fark, gerçek mesnetlerin ideal olmayışının payıdır.

Burkulma yalnızca çubuğun bütününde olmaz. İnce cidarlı bir profilin basınç altındaki başlığı ya da gövdesi, çubuk hâlâ düzken cidar boyunca buruşabilir; buna yerel burkulma denir. Yüksek ve ince bir kirişin basınç başlığı yan tarafa kaçarak bütün kirişi döndürebilir; buna yanal burulmalı burkulma denir. Ayrıntıları çelik yapıların konusudur. Burada bilinmesi gereken, basınç gören her ince elemanın burkulabileceğidir.

Euler formülünde malzemenin dayanımı yoktur, yalnızca elastisite modülü vardır. Dolayısıyla akma dayanımı yüksek bir çelik kullanarak narin bir kolonun burkulma yükünü artıramayız; E hemen hemen sabittir. Kritik yükü yükseltmenin yolu I'yı büyütmek ya da burkulma boyunu kısaltmaktır.

Kolonun narinliğini λ = K·L/i ile ölçeriz; i = √(I/A) atalet yarıçapıdır. Kritik yükü kesit alanına bölersek kritik gerilme σ_kr = π²·E/λ² bulunur. Narinlik büyüdükçe σ_kr hızla düşer. Euler formülü, bu gerilme orantılı sınırın altında kaldığı sürece geçerlidir; çelikte orantılı sınırı 200 MPa kabul edersek λ yaklaşık 100'ün üzerinde olmalıdır. Narinlik küçükse formülün verdiği σ_kr akma dayanımını aşar ve çelik kolon burkulmadan önce akar; arada kalan orta narinlikteki kolonlarda ise ikisi birbirine karışır ve yönetmeliklerin deneylere dayanan eğrileri kullanılır.

Gerçek kolonlar ideal değildir. Hiçbir çubuk tam düz değildir, yük hiçbir zaman tam eksende uygulanmaz ve malzeme bir kesitte aynı olmayabilir. Bu küçük kusurlar, kolonun yük altında daha en başından hafifçe eğilmesine neden olur. Eğilme arttıkça yük, eksantriklik kazanır ve kolon Euler yükünden önce göçebilir. Yönetmelikler bu nedenle Euler formülünü olduğu gibi kullanmaz; kusurları hesaba katan, daha düşük yük veren eğriler tanımlar.

Burkulma, yük kritik değere yaklaştıkça hızlanan bir olaydır. Basınç altında kolon, boyunca biraz kısalır; kısalma küçüktür ve yük arttıkça düzenli büyür. Kusurlu bir kolonda yan yer değiştirme baştan vardır ama küçüktür; yük kritik değere yaklaştıkça hızla büyür ve en büyük yük aşılınca göçme çok kısa sürede gelir. Göçme çok az uyarı verdiği için burkulma, malzemesi sünek olsa bile ani bir göçme türü sayılır. Kolonun taşıyacağı yükü bu nedenle Euler yükünün çok altında, güvenlik katsayısına bölerek belirleriz; kusurlardan, eksantriklikten ve hesap yaklaşımlarından kalan her pay bu katsayıdan karşılanır.

Bina kolonlarında burkulma boyunu belirleyen şey, uçların nasıl tutulduğudur. Kolonun üst ve alt ucu döşeme kirişlerine ankastreye yakın biçimde bağlıysa K, 1'in altına iner. Çerçevenin yana doğru ötelenmesi engellenmemişse, yani kolon uçları yatayda hareket edebiliyorsa K, 1'i aşar ve kritik yük, iki ucu mafsallı çubuğunkinden de küçük çıkar. Perdelerle ya da çaprazlarla yanal ötelenmesi önlenmiş bir çerçevenin kolonları daha az narin sayılır. Kolonun burkulması, yalnız kolona değil, bağlı olduğu bütün sistemin rijitliğine bağlıdır. Ayrıntıları betonarme ve çelik yapı derslerinde işlenir; burada bilmeniz gereken, K değerini tabloda bulduktan sonra yapının gerçek mesnet koşullarına bakmanın hesabın parçası olduğudur.
