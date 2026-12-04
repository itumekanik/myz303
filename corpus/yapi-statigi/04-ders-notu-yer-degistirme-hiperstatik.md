---
dal: yapi-statigi
tur: ders-notu
baslik: Yer değiştirmeler ve hiperstatik sistemlerin çözümü
dil: tr
---

# Yer değiştirmeler ve hiperstatik sistemlerin çözümü

Kesit tesirleri bir elemanın dayanıp dayanmayacağını söyler. Sehim ve dönme ise onun kullanılabilir olup olmadığını: kirişin ortası sarkıp tavan sıvasını çatlatıyor mu, çerçevenin üst katı bitişik iki bina arasındaki derzi kapatıyor mu? Üstelik yer değiştirmeler yalnızca bir kontrol değildir. Hiperstatik bir sistemde fazla bilinmeyenleri bulmak için yer değiştirmelerin hesabına ihtiyaç duyarız. Bu not iki işi birlikte ele alıyor: önce yer değiştirmeyi bulmanın bir yolunu, sonra bu yolu kullanarak hiperstatik sistemleri çözen yöntemleri.

## Virtüel iş ilkesi ve birim yük yöntemi

Virtüel iş ilkesi, dengenin iş cinsinden yazılmış bir ifadesidir. Dengedeki bir yapıya, geometrik olarak mümkün olan küçük bir hayalî (virtüel) hareket verirsen, dış kuvvetlerin bu harekette yaptığı iş, iç kuvvetlerin yaptığı işe eşit olur. Birim yük yönteminde ilkenin öbür biçimi kullanılır: hayalî olan kuvvettir (birim yük), hareket ise yapının gerçek şekil değiştirmesidir. İstediğimiz yer değiştirmeyi şöyle buluruz: gerçek yük altında yapının kesit tesirlerini hesaplarsın (M diyagramı). Sonra yapıyı yüksüz bırakıp, yer değiştirmesini aradığın noktaya, aradığın doğrultuda 1 birimlik bir kuvvet koyarsın ve onun kesit tesirlerini hesaplarsın (m diyagramı). Eğilmenin baskın olduğu kiriş ve çerçevelerde aranan yer değiştirme

Δ = ∫ M·m / (EI) dx

olarak bulunur. Çubuk boyunca integral alınır ve bütün çubukların toplamı yazılır. Kafes sistemde ise eşdeğer ifade

Δ = Σ N·n·L / (EA)

biçimindedir; burada N yük altındaki, n birim yük altındaki çubuk kuvveti, L çubuk boyudur.

Hangi hareketi aradığına göre birim büyüklüğü seçersin: noktanın ötelemesini arıyorsan birim kuvvet, dönmesini arıyorsan birim moment koyarsın. İki noktanın birbirine göre yaklaşmasını arıyorsan, noktalara birbirine doğru iki birim kuvvet uygularsın. Yani birim kuvvet ötelemeyi, birim moment dönmeyi ölçmenin aracıdır; yöntemin adı da buradan gelir. Kiriş ve çerçevelerde normal kuvvet ile kesme kuvvetinin şekil değiştirme işi, eğilmenin yanında genellikle küçüktür ve ihmal edilir. M·m çarpımının integrali, iki diyagramın şekline göre hazır tablolardan okunur; üçgen ile parabol, dikdörtgen ile üçgen gibi sık karşılaşılan çarpımların katsayıları tablolara yazılmıştır, sen yalnızca alanı ve ordinatı okursun.

## Maxwell karşıtlık teoremi

Doğrusal elastik bir yapıda, i noktasına konan birim kuvvetin j noktasında yarattığı yer değiştirme, j noktasına konan birim kuvvetin i noktasında yarattığı yer değiştirmeye eşittir: δij = δji. Buna Maxwell karşıtlık teoremi denir. İlk bakışta şaşırtıcıdır: bir basit kirişin çeyrek noktasına birim yük koyunca ortada oluşan sehim, ortaya birim yük koyunca çeyrek noktada oluşan sehimle aynıdır. Teoremin pratik bir yararı, kuvvet yönteminde δij ile δji'den yalnızca birini hesaplamanın yetmesidir. Etki çizgilerinin Müller-Breslau ilkesiyle bulunabilmesi de bu teoreme dayanır. İleride göreceğimiz rijitlik matrisinin simetrik olmasının nedeni de budur.

## Kuvvet yöntemi

Kuvvet yöntemi hiperstatik sistemi izostatik sisteme çevirerek çözer. Adımlar şöyledir.

Önce fazla bağları seçersin: hiperstatiklik derecesi n ise n tane bağı kaldırırsın. Kaldırılan bağın tepkisi ya da kesit tesiri artık bilinmeyendir; bunlara X1, X2, … X_n diyelim. Geriye kalan sistem izostatik olmalıdır; ona ana sistem denir. Seçimin bir doğrusu yoktur; ama kararlı bir ana sistem bırakmak ve hesabı kolay olacak bağları kaldırmak gerekir. İki açıklıklı sürekli kirişte ortadaki mesnedi kaldırıp yerine bir kuvvet yazmak, ya da orta mesnetteki moment sürekliliğini mafsala çevirip bir moment yazmak iki olağan seçimdir.

Sonra ana sistemde iki ayrı yükleme durumunu çözersin: gerçek yükler (0 durumu) ve her X_i yerine 1 birimlik etki (i durumu). Her durumun M diyagramı çizilir, virtüel işle ilgili yer değiştirmeler hesaplanır: δi0, i'nci bilinmeyenin bulunduğu noktada yükten doğan yer değiştirme; δij ise j'nci birim etkiden o noktada doğan yer değiştirmedir.

Son adımda **uygunluk denklemleri** yazılır. Gerçek sistemde kaldırdığımız bağın olduğu noktada yer değiştirme, bağın izin verdiği değere eşit olmak zorundadır; rijit bir mesnette bu değer sıfırdır. Bu şart n tane denklem verir:

δi0 + δi1·X1 + δi2·X2 + … + δin·Xn = Δi

Sağ taraf Δi, bağın izin verdiği yer değiştirmedir; mesnet sabitse sıfırdır. Mesnet çökmüşse çökme miktarı buraya yazılır. Sıcaklığın etkisi ise δi0 terimine girer (aşağıda ayrıca anlatılıyor). Denklemler çözülünce son moment diyagramı M = M0 + X1·m1 + … + Xn·mn olarak bulunur. Kontrol için, gerçek sistemde bağın bulunduğu yerde yer değiştirmeyi bir kez daha hesaplayıp sıfır (ya da izin verilen değer) çıktığını görmek yeterlidir.

Tek bilinmeyenli bir sistemde yöntem çok hızlıdır, iki ya da üçte yine elle yapılabilir. Derece beşi geçince denklem takımı elle çözülemeyecek kadar büyür. O zaman başka bir yol aramak gerekir.

## Sıcaklık ve mesnet çökmesi hesaba nasıl girer

Hiperstatik sistemde yükten başka etkiler de uygunluk denklemlerine girer. Sıcaklık değişimi için δi0 yerine δit yazılır: ortalama sıcaklık değişimi ΔT0 çubuğu uzattığı için birim yük durumunun normal kuvveti n ile α·ΔT0·∫n dx terimi, alt ve üst yüz arasındaki sıcaklık farkı ΔTf çubuğu eğrilttiği için birim yük momenti m ile α·ΔTf/h·∫m dx terimi yazılır (α ısıl genleşme katsayısı, h kesit yüksekliği). Mesnet çökmesi ise, çöken mesnedin birim yük sistemindeki tepkisi R ile çökme miktarı Δ'nın çarpımı olarak, −ΣR·Δ biçiminde girer. Bütün bu etkiler izostatik ana sistemde yalnızca yer değiştirme yaratır; iç kuvvetleri uygunluk denklemleri ortaya çıkarır.

## Açı yöntemi

Açı yöntemi bakışı tersine çevirir. Bilinmeyen olarak kuvvetleri değil, düğümlerin dönme ve ötelenme değerlerini alır. Bir çubuğun iki ucundaki momentler, uç dönmeleri θi, θj ve çubuğun öteleme nedeniyle dönmesi ψ'ye göre şöyle yazılır:

Mij = (2·EI/L)·(2·θi + θj − 3·ψ) + Mij(ankastre)

Sondaki terim, çubuk uçları kenetlenmişken yükten doğan ankastre uç momentidir. Her düğümde düğüme gelen çubuk uç momentlerinin toplamı dış momentlere eşit olmalıdır; bu, denge denklemidir. Düğümlerde bilinmeyen dönme sayısı kadar denklem çıkar, bunlar çözülünce uç momentleri hesaplanır. Çerçevede kat ötelenmesi varsa ötelenme bilinmeyenleri de eklenir ve kat kesme kuvvetinin dengesi ek denklemi sağlar. Burada denge denklemlerinin içinde uygunluk zaten saklıdır: çubukların uç dönmeleri düğümle aynı olduğu için uygunluk, formüle girerken kendiliğinden sağlanmıştır.

## Cross yöntemi

Cross yöntemi, açı yönteminin denklem takımını doğrudan çözmek yerine adım adım yaklaşarak çözen bir yöntemdir. Bilgisayar yokken çok katlı çerçevelerin elle çözülebilmesini sağlamıştır. Mantığı şöyledir: önce bütün düğümlerin dönmesini tuttuğunu düşün; çubuk uçlarında yalnızca ankastre uç momentleri vardır. Sonra düğümlerden birini bırak. O düğümde momentlerin toplamı sıfır olmadığı için düğüm döner ve bu dengesiz moment çubuklara dağıtılır. Her çubuğun payı **dağıtma katsayısı** ile bulunur: çubuğun rijitliğinin, düğüme gelen bütün çubukların rijitlikleri toplamına oranıdır. Rijitlik, uzak ucu ankastre çubuk için 4·EI/L, uzak ucu mafsallı çubuk için 3·EI/L'dir. Dağıtılan momentin bir kısmı çubuğun öbür ucuna geçer: ankastre uzak uca yarısı, yani **taşıma katsayısı** 1/2 oranında. Bu işlemi bir düğümden öbürüne, dengesiz moment ihmal edilecek kadar küçülene kadar sürdürürsün.

Yöntemin güzelliği her adımın fiziksel bir anlamı olmasıdır: kilitle, bırak, dağıt, taşı. Her turda dengesiz momentler küçülür; ihtiyacın olan hassasiyete gelince durursun. Yan öteleme olan çerçevelerde ise bir de kat kesme kuvvetinin dengesi ayrıca sağlanmalıdır ve bu yöntemi uzatır.

### Küçük bir Cross turu

Bir örnekle görelim. A ucu ankastre, B'de sürekli, C'de kayıcı mesnetli, iki eşit açıklıklı (6 m) bir kirişte her açıklık q = 12 kN/m taşısın; EI sabit olsun. Uç momentlerinde saat yönünü pozitif sayalım. Her iki açıklık için ankastre uç momentleri q·L²/12 = 36 kN·m'dir: M_AB = −36, M_BA = +36, M_BC = −36. C kayıcı olduğu için BC açıklığını uzak ucu mafsallı çubuk gibi ele alırız: rijitliği 3·EI/L'ye düşer, ankastre uç momenti q·L²/8 = 54 olur ve C'ye taşıma yapılmaz; yani M_BC = −54. B düğümündeki dengesiz moment +36 − 54 = −18 kN·m'dir. Dağıtma katsayıları AB için 4/(4 + 3) = 0,571, BC için 3/7 = 0,429'dur. Düğümü dengelemek için +18 dağıtılır: BA'ya +10,29, BC'ye +7,71. BA'daki momentin yarısı ankastre A ucuna taşınır: +5,14. Düğümde dengesiz moment kalmadığı için yineleme burada biter. Son momentler: M_AB = −36 + 5,14 = −30,86; M_BA = 36 + 10,29 = 46,29; M_BC = −54 + 7,71 = −46,29 kN·m. B'de iki moment eşit ve zıt işaretli çıktığına göre düğüm dengededir. Mesnet tepkileri R_A = 33,43, R_B = 82,29, R_C = 28,29 kN'dur; toplamları 144 kN, yani yükün 2·12·6 kN'luk toplamıyla aynıdır. Bu denetim tek başına yetmez: iki tepkinin yerleri değişse de toplam aynı çıkar, nitekim AB açıklığının uç kesme kuvvetlerini ters yazmak toplamı bozmazdı. Açıklık momentleri de buradan çıkar: AB'de A'dan 2,79 m uzakta +15,7 kN·m, BC'de C'den 2,36 m uzakta +33,3 kN·m.

## Rijitlik matrisi yöntemi

Bilgisayar programları bu yöntemlerden hiçbirini bu hâliyle kullanmaz; rijitlik matrisi yöntemini kullanır. Yapıyı çubuk elemanlara böler, her düğümde serbestlik derecelerini (yatay öteleme, düşey öteleme, dönme) sayar ve

{F} = [K]·{u}

denklemini kurar. Burada {u} bütün serbestlik derecelerindeki bilinmeyen yer değiştirmeler, {F} düğümlere etkiyen kuvvet ve momentler, [K] ise yapının rijitlik matrisidir. K matrisinin her sütunu, bir serbestlik derecesine 1 birimlik yer değiştirme verildiğinde bütün serbestlik derecelerinde gereken kuvvetleri gösterir: öteleme serbestliğinde birim öteleme için kuvvet, dönme serbestliğinde birim dönme için moment. Öbür ucu tutulmuş bir kirişin ucunu bir birim ötelemek için gereken kuvvet 12·EI/L³, bir birim döndürmek için gereken moment 4·EI/L'dir. Rijitlik, kısacası, bir birim hareketi sağlayan kuvvettir.

Önce her çubuğun kendi rijitlik matrisi yazılır, sonra bu matrisler düğüm numaralarına göre yapı matrisine eklenir. Mesnetlerle tutulan serbestlik derecelerinin satır ve sütunları atılır. Elde kalan denklem takımı çözülünce {u} bulunur ve çubuk uç kuvvetleri çubuk matrislerinden hesaplanır. Matris simetriktir; bu, Maxwell karşıtlık teoreminin sonucudur. Sistem oynaksa matris tekildir ve çözülemez. Program bu yüzden "kararsız sistem" uyarısı verir.

## Hangi yöntem ne zaman

Her yöntem bilinmeyen sayısına göre seçilir. Hiperstatiklik derecesi küçükse kuvvet yöntemi, düğüm serbestlik derecesi küçükse açı ya da Cross yöntemi, büyük sistemlerde rijitlik matrisi kullanılır; sonuncusunun çözümü bilgisayara bırakılır. Ama hiperstatik bir sistem hangi yolla çözülürse çözülsün, sonuç aynı iki koşula, denge ve uygunluk koşullarına bağlıdır. Bilgisayarın verdiği sonuç girdiğin modelin sonucudur; her büyük hesabın en az bir elle kontrolle desteklenmesi gerekir.

Bu hesapların en güçlü denetimi, sonucu başka bir yöntemle bir kez daha bulmaktır: kuvvet yöntemiyle bulduğun mesnet momentini aynı sistem için açı yöntemiyle ya da Cross yöntemiyle bir kez daha hesaplarsan, ikisinin uyuşması hem denge hem uygunluk koşullarının sağlandığını gösterir. Uyuşmuyorsa fark, çoğu zaman bir işaret hatasından ya da yanlış okunmuş bir ankastre uç momentinden çıkar.
