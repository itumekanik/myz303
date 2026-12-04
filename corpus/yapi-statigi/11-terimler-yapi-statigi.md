---
dal: yapi-statigi
tur: terimler
baslik: Yapı statiği terimleri
dil: tr
---

# Yapı statiği terimleri

**Ankastre mesnet**

Ötelemeyi de dönmeyi de tutan mesnettir; ötelemeyi tuttuğu için iki kuvvet, dönmeyi tuttuğu için bir moment tepkisi verir. Hesaplarda en kolay uç koşulu gibi görünür, ama bir bağlantının ankastre sayılabilmesi için dönmesinin ihmal edilebilecek kadar küçük olması gerekir. Bir kolon tabanını ankastre kabul etmek, tabanda moment oluşturmak demektir ve temelin bu momenti taşıması gerekir. Ankastre varsayımı yapan kişi, varsayımın sonucu ne kadar değiştirdiğine de bakmalıdır.

**Basınç çizgisi**

Kemerin her kesitinde, o kesitin bir tarafındaki kuvvetlerin bileşkesinin kesiti deldiği noktaların birleşimidir. Çizgi kemer eksenine ne kadar yakınsa kesitlerdeki eğilme o kadar azdır; ikisi örtüştüğünde kemer yalnızca basınç taşır. Taş kemerde çizginin kesitin orta üçte birinde kalıp kalmadığına bakılır; dışına çıktığında çekme gerilmesi doğar ve çatlak beklenir. Yük düzeni değişince çizgi eksenden sapar.

**Birim yük yöntemi**

Yer değiştirmeyi bulmak için iki ayrı hesap yaparsın: gerçek yükle moment diyagramı, aranan noktada ve doğrultuda uygulanan 1 birimlik kuvvetle (dönme aranıyorsa 1 birimlik momentle) ikinci bir diyagram. Sonra iki diyagramın çarpımı çubuk boyunca integrallenir ve rijitliğe bölünür. Yöntemin adı birim yükten gelir; bu yük gerçekte yoktur, yalnızca aranan büyüklüğü ölçmek için uygulanan bir araçtır. Kafeste aynı fikir, çubuk kuvvetleri üzerinden toplama dönüşür.

**Dağıtma katsayısı**

Cross yönteminde bir düğümdeki dengesiz momentin her çubuğa hangi oranda dağıtılacağını söyler. Rijit çubuk, yani kısa ve kalın çubuk, daha büyük pay alır. Bir düğüme gelen çubukların dağıtma katsayıları toplamı 1'e eşit olmalıdır; olmuyorsa hesapta bir yerde hata vardır. Uzak ucu mafsallı çubuğun rijitliği 3·EI/L alındığı için payı, ankastre uzak uçlu çubuğa göre daha küçüktür.

**Etki çizgisi**

Birim bir yük açıklık boyunca ilerlerken bir mesnet tepkisinin ya da kesit tesirinin (kesme kuvveti, moment) aldığı değerleri gösteren çizgidir. Köprü mühendisinin en çok kullandığı çizimdir, çünkü taşıt hangi konumdayken kesitin en çok zorlandığını doğrudan gösterir. Öğrenciler onu sık sık moment diyagramıyla karıştırır; oysa çizgi kesitin değil, yükün hareketini izler. Etki çizgisinin alanı yayılı yükün şiddetiyle çarpılınca o yükün etkisi bulunur.

**Hiperstatik sistem**

Bilinmeyen sayısı denge denklemi sayısından fazla olan sistemdir. Betonarme çerçeveler ve sürekli kirişler tipik örneklerdir. Fazla bağlar yükün birkaç yoldan taşınmasını sağlar; bunun bedeli, yük olmayan etkilerin de sistemi zorlamasıdır. Hiperstatik sistemi çözmek için denge yetmez; uygunluk denklemleri ve elemanların rijitlikleri gerekir.

**Hiperstatiklik derecesi**

Hiperstatik sistemdeki fazla bilinmeyenlerin sayısıdır; kuvvet yönteminde kaç tane uygunluk denklemi yazacağını söyler. Derece 1 ise tek denklem, derece 5 ise beş bilinmeyenli bir denklem takımı çıkar; yani derece, elle çözümün ne kadar uzun süreceğinin ilk ölçüsüdür. Sayarken mafsalları unutmak en sık yapılan hatadır: her mafsal, birleştirdiği çubuk sayısının bir eksiği kadar koşul olarak düşülür. Derece sıfırsa ve bağlar doğru düzenlenmişse sistem izostatiktir; negatif çıkarsa sistem kesinlikle oynaktır.

**İzostatik sistem**

İzostatik sistemde mesnet tepkileri ve iç kuvvetler yalnızca denge denklemleriyle bulunabilir. Elle çözmesi kolaydır ve bir elemanın kesitini değiştirmek öbür elemanların kuvvetini değiştirmez. Sıcaklık değişimi ya da mesnet çökmesi sistemi zorlamaz, yalnızca yer değiştirtir. Bedeli şudur: tek bir bağ ya da eleman devre dışı kalırsa sistem tamamen çöker, çünkü yükü başka bir yoldan taşıyacak fazlalık yoktur.

**Kablo**

Kablo, yalnızca çekme taşıyan, eğilme rijitliği ihmal edilebilecek kadar küçük bir elemandır. Çelik halat, asma köprü kablosu ve eğik askılı köprülerin kabloları örnektir. Basınç taşımadığı için burkulmaz; bu yüzden ince ve hafif yapılabilir. Karşılığında şekli yüke bağlıdır: yük değişince kablo da yeni bir şekle oturur. Kablonun çekme kuvveti mesnetlerde en büyüktür, çünkü orada eğim en diktir ve düşey bileşen de yatay bileşene eklenir.

**Kafes**

Üçgenlerden kurulu, düğümleri mafsallı çubuk sistemidir. Çelik köprüler ve geniş açıklıklı çatılar çoğu zaman kafes olarak yapılır. Hafiftir, çünkü yük yalnızca düğümlere gelirse her çubuk eksenel kuvvetle çalışır ve kesit tam verimle kullanılır. Yük çubuğun ortasına gelirse çubuk eğilir ve bu varsayım bozulur. Çubukların bir kısmı çeker, bir kısmı iter; hangisinin hangisi olduğu, hesap sonucunun işaretinden anlaşılır.

**Kesit tesiri**

Bir çubuğun herhangi bir kesitinde iç kuvvetlerin oluşturduğu normal kuvvet, kesme kuvveti ve eğilme momentidir. "Tesir" eski bir sözcük olsa da bu alanda yerleşmiştir. Mühendis her kesitte üçünü birlikte düşünür; yalnızca momente bakıp kesme kuvvetini atlamak, özellikle mesnet yakınında, hatalı sonuç verir. Kesit tesirlerinin çubuk boyunca değişimi, diyagramlarla gösterilir.

**Konsol**

Bir ucu ankastre, öbür ucu serbest çubuk. En büyük moment ankastre uçta, en büyük sehim serbest uçtadır. Balkon, saçak ve köprü ayağından iki yana çıkan başlık kirişi konsol gibi çalışır. Denge denklemleriyle çözülür, izostatiktir; çekme tarafı üsttedir, betonarmede donatı bu yüzden üstte olur. Konsolun boyu iki katına çıkarsa, aynı düzgün yayılı yükte ankastre moment dört katına çıkar.

**Mafsal**

Dönmeye izin veren, bu yüzden moment iletmeyen bağlantıdır. Yalnızca kuvvet geçirir. Moment diyagramında mafsalın bulunduğu noktada ordinat sıfırdır; bu özellik hesapta ek bir denklem verir. Üç mafsallı kemerin tepesindeki kilit mafsalı bu sayede yatay itmenin doğrudan bulunmasını sağlar. Gerçek bir mafsal sürtünmesiz değildir ama sürtünmenin getirdiği moment genellikle ihmal edilir.

**Mesnet**

Yapıyı zemine ya da başka bir yapıya bağlayan, yapının hareketini engelleyen elemandır. Kayıcı, sabit mafsallı ve ankastre olmak üzere üç temel tür vardır; engellenen hareket sayısı kadar tepki doğar. Köprülerde bu iş çelik ya da elastomer mesnet cihazlarıyla yapılır. "Mesnet çökmesi" ve "mesnet tepkisi" gibi tamlamalarda sık geçer. Mesnet türünün yanlış seçilmesi diyagramları değiştirir; bu yüzden bir modelde ilk bakılan yer mesnetlerdir.

**Oynak sistem**

Bağları sayıca yetmediği ya da yanlış düzenlendiği için yük altında hareket edebilen sistemdir. Bilgisayar programları bunu çoğu zaman "tekil matris" ya da "kararsız sistem" uyarısıyla bildirir. Çözüm, bir bağın yerini ya da doğrultusunu değiştirmektir. Uyarıyı yok sayıp bağ sayısı artırmak çözüm değildir, çünkü sorun bağın sayısında değil düzenindedir. Elle hesapta ise denge denklemleri çelişir ya da çözümsüz kalır.

**Rijitlik**

Bir noktada birim yer değiştirme oluşturmak için gereken kuvvettir; dönme için gereken moment de rijitliktir. Kirişte EI/L, kolonda yanal yer değiştirme için EI/h³ ile orantılıdır. Hiperstatik sistemde yük, rijit elemana doğru akar; rijitliği büyütülen eleman daha çok kuvvet çeker. Rijitlik malzemeye, kesite, boya ve uç koşullarına bağlıdır; doğrusal elastik davranış sürdükçe yükün büyüklüğüyle değişmez.

**Rijitlik matrisi**

Bir yapının bütün serbestlik derecelerindeki rijitlikleri tek tabloda toplayan matristir. Bilgisayar programlarının temelidir. Simetriktir ve kararlı bir sistemde köşegen elemanları pozitiftir. Köşegende sıfır görülmesi ya da matrisin tekil olması, sistemin oynak olduğunu gösterir. Matris yük vektörüyle birlikte kullanılır: yer değiştirmeleri bulmak için rijitlik matrisinin tersi yük vektörüyle çarpılır.

**Sıfır çubuk**

Belirli bir yükleme altında kuvveti sıfır olan kafes çubuğudur. Yük başka bir düğüme taşınırsa sıfır olmayabilir. Hesabı kısaltır, ama çubuğu yapıdan çıkarmak ayrı bir karardır: çubuk başlığın burkulma boyunu kısaltıyor ya da yapıyı montaj sırasında kararlı tutuyor olabilir. Sıfır çubuk kuralları yalnızca yüksüz ve en çok üç çubuklu düğümlerde, ya da yükün bir çubuk doğrultusunda olduğu iki çubuklu düğümlerde geçerlidir.

**Taşıma katsayısı**

Cross yönteminde bir çubuğun ucuna uygulanan momentin öbür uca geçen oranıdır. Öbür uç ankastreyse 1/2, mafsallıysa 0'dır. Yarısının nedeni rijitliklerdedir: uç ankastreyken bir ucu döndürmek için gereken moment 4·EI/L, öbür uçta doğan moment 2·EI/L'dir. Taşınan moment işareti korur; yani ucu saat yönünde döndüren moment öbür uçta da aynı yönde bir moment doğurur.

**Uygunluk denklemi**

Hiperstatik sistemde denge denklemlerine eklenen, şekil değiştirmiş yapının parçalarının birbirine uyduğunu söyleyen denklemdir. Fazla bağın bulunduğu noktada yer değiştirme, bağın izin verdiği değere eşit olmalıdır. Rijit mesnette bu değer sıfırdır; mesnet çökmüşse çökme miktarıdır. Bu yüzden uygunluk denklemini yazmak için yer değiştirme hesabı gerekir. Hiperstatik sistemde her fazla bilinmeyen için bir uygunluk denklemi yazılır.

**Virtüel iş**

Gerçekte olmayan, hayalî bir yer değiştirme verilerek kurulan iş eşitliğidir. Hayalî hareketin yalnızca bağlarla uyumlu olması gerekir; yükle ya da gerçek şekil değiştirmeyle ilgisi olmak zorunda değildir. Birim yük yöntemi ilkenin öbür biçimini kullanır: hayalî olan kuvvettir, hareket ise yapının gerçek şekil değiştirmesidir. Dengedeki yapıda dış ve iç virtüel işin eşitliği, denge denklemlerinin başka bir ifadesidir.

**Yük yolu**

Yükün uygulandığı noktadan zemine kadar geçtiği elemanlar zinciridir. Hesapta yük yukarıdan aşağı izlenir: üstteki elemanın tepkisi, alttakinin yükü olur. Yol dolaylı da olabilir: örneğin bir kolon kirişin ortasına oturuyorsa o kiriş kolonun bütün yükünü nokta yük olarak taşır. Yatay yükün yolu da aynı biçimde izlenir; yatay yük çoğu zaman döşemeler üzerinden perdelere ve çerçevelere geçer.
