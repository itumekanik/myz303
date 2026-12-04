---
dal: yapi-statigi
tur: ders-notu
baslik: Kesit tesirleri ve kafes sistemler
dil: tr
---

# Kesit tesirleri ve kafes sistemler

Mesnet tepkilerini bulmak işin yarısıdır. Elemanın dayanıp dayanmayacağını anlamak için kirişin ya da kolonun her kesitinde ne olduğuna bakmak gerekir: orası hangi kuvveti taşıyor, ne kadar bükülüyor? Bu notta önce o soruya, yani kesit tesirlerine, ardından yalnızca eksenel kuvvetle çalışan kafes sistemlere geçiyoruz.

## Kesit tesiri nedir

Bir çubuğu herhangi bir noktada hayalî olarak kesip iki parçaya ayıralım. Her parça kendi başına dengede olmak zorundadır; ama parçalardan birine bakınca, dış yüklerin ve mesnet tepkilerinin kendi başına dengelenmediğini görürüz. Aradaki fark, kesilen yüzeyde öbür parçanın bu parçaya uyguladığı iç kuvvetlerdir. Bu iç kuvvetlerin kesit merkezine indirgenmiş hâli üç bileşendir ve bunlara **kesit tesirleri** denir:

- **Normal kuvvet (N):** çubuk eksenine paralel kuvvet. Çekmeyi pozitif alırız.
- **Kesme kuvveti (V):** çubuk eksenine dik kuvvet; kesiti birbirine göre kaydırmaya çalışır.
- **Eğilme momenti (M):** kesiti büken moment.

İşaret kabulü kitaptan kitaba değişir; önemli olan seçtiğin kabulü sonuna kadar korumaktır. Bu notta kesitin solundaki kuvvetlerin bileşkesi yukarı doğruysa, yani soldaki parçanın sağ yüzünde kesme kuvveti aşağı doğru etkiyorsa kesme kuvvetini pozitif; alt lifleri geren eğilme momentini de pozitif sayıyoruz. Kirişi yüklenmiş hâliyle aşağı doğru bükülmüş düşünürsen, pozitif momentin kirişi sarkıttığını görürsün.

Basit mesnetli bir kirişte ortaya tek bir P yükü konursa mesnetlerden her biri P/2 taşır. Kesme kuvveti sol yarıda +P/2, sağ yarıda −P/2'dir; eğilme momenti uçlarda sıfırdan başlayıp ortada PL/4'e ulaşır. Aynı kiriş q yayılı yükü taşıyorsa kesme kuvveti q·(L/2 − x) ile doğrusal değişir, moment ise M = q·x·(L − x)/2 parabolünü izler ve ortada q·L²/8'e çıkar. Örneğin açıklığı 6 m, yayılı yükü 10 kN/m olan bir kirişte orta moment 10·36/8 = 45 kN·m'dir. Bu iki sonucu ezberlemek zorunda değilsin, ama ikisi de o kadar sık karşına çıkacak ki ezberlemiş olacaksın.

## Yük, kesme kuvveti ve moment arasındaki bağıntılar

Kesit tesirlerini noktadan noktaya hesaplamak yerine diyagramı bütün olarak çizebilmenin yolu, üç büyüklük arasındaki diferansiyel bağıntılardan geçer. Aşağı doğru etkiyen yayılı yük q ise, kirişin küçük bir parçasının dengesinden şu bulunur:

dV/dx = −q    ve    dM/dx = V

Birincisi kesme kuvveti diyagramının eğiminin yüke eşit ve ters işaretli olduğunu, ikincisi moment diyagramının eğiminin o kesitteki kesme kuvveti olduğunu söyler. Bunlardan pratik kurallar çıkar:

Yük olmayan bölgede kesme kuvveti sabittir, moment doğrusal değişir. Düzgün yayılı yük bölgesinde kesme kuvveti doğrusal, moment ikinci dereceden bir eğridir. Noktasal bir yükün bulunduğu kesitte kesme kuvveti diyagramı yükün büyüklüğü kadar sıçrar, moment diyagramında ise bir kırılma görülür. Noktasal bir moment uygulanmışsa moment diyagramı o kesitte o değer kadar sıçrar, kesme kuvveti değişmez. Moment, kesme kuvvetinin sıfırdan geçtiği kesitte yerel bir uç değere ulaşır. Dolayısıyla en büyük momenti aramak için önce kesme kuvvetinin sıfır olduğu yeri bulursun.

Diyagramı çizerken uyguladığın bir sıra vardır: yükleri çiz, mesnet tepkilerini hesapla, soldan sağa giderek kesme kuvveti diyagramını işle, ardından kesme kuvveti diyagramının altında kalan alanları toplayarak momentleri bul. Bu sıranın iyi yanı, sonda kendiliğinden bir denetim vermesidir: serbest uçta ve kiriş ucundaki mafsallı ya da kayıcı mesnette moment sıfıra dönmelidir, ankastre uçta ise mesnedin tepki momentine eşit çıkmalıdır. Çıkmıyorsa hesapta bir yerde hata vardır.

## Çıkmalı kirişler

Kirişin mesnetlerin dışına taşan bölümüne çıkma denir. Çıkma, mesnedin üzerinde bir konsol gibi çalışır: çıkmadaki yük, mesnet kesitinde üst lifleri geren, yani negatif bir moment doğurur. Bu yüzden çıkmalı bir kirişte moment diyagramı işaret değiştirir: açıklıkta alt lifler, mesnet üzerinde üst lifler gerilir. Momentin sıfırdan geçtiği noktada kirişin elastik eğrisinin eğriliği yön değiştirir; bu noktaya büküm noktası denir ve kirişin nasıl biçim değiştireceğini anlamak için işe yarar. Çıkmadaki yük açıklık momentini azaltır, çünkü mesnetteki negatif moment açıklığı bir miktar destekler; ama aynı yük mesnetteki momenti ve kesme kuvvetini büyütür. Hareketli yük çıkmaya da açıklığa da gelebildiği için en elverişsiz durum, yükü bu bölgelere ayrı ayrı yerleştirerek aranır.

## Çerçevelerde diyagramlar

Çerçevede her çubuk için üç diyagram çizilir: normal kuvvet, kesme kuvveti ve eğilme momenti. Çubuğun kendi eksenini referans alırsın; kolonda eksen düşeydir, kirişte yataydır. Çubuk uçlarında hesapladığın kesit tesirlerini düğüm dengesiyle tutarlı hâle getirmek gerekir.

Momenti çizerken alışılmış bir kural vardır: moment diyagramı çubuğun gerilen yüzüne çizilir ve işaret yazılmaz. Bu sayede diyagramın şeklinden yapının nasıl deforme olacağını da okuyabilirsin. İki çubuğun birleştiği rijit bir köşe düğümünde, düğüme dış moment etkimiyorsa, iki çubuk ucundaki moment birbirine eşittir ve ikisi de aynı tarafı, yani köşenin içini ya da dışını gerer. Üç çubuğun birleştiği düğümde ise düğüme gelen momentlerin toplamı sıfır olmalıdır. Düğüm dengesinde yalnızca moment yoktur; kuvvetler de dengelenir. Bu yüzden kirişteki kesme kuvveti kolona normal kuvvet olarak, kolondaki kesme kuvveti kirişe normal kuvvet olarak geçer. Kolon, kirişin mesnet tepkisini eksenel basınç olarak aşağıya taşır; kirişte ise bu kolon eksenine dik bir kuvvet olarak kesme kuvveti görünür.

Bir ayrıntıya dikkat et: eğilme momenti diyagramı bir çubuğun içinde yerel bir uç değere ulaşabilir, ama düğümde küçük bir değer okunması, çubuğun orta bölgesinde de küçük olduğu anlamına gelmez. Yayılı yük taşıyan bir kirişin düğümdeki momenti küçük olsa da, açıklık ortasındaki moment büyük olabilir. Çerçeveyi bu yüzden çubuk çubuk, uçtan uca takip edersin.

## Diyagramlardan ne okunur

Diyagram yalnızca bir sayı tablosu değildir, yapının nasıl çalıştığının resmidir. Eğilme momenti diyagramı, çubuğun hangi yüzünün gerildiğini ve bu gerilmenin nerede en büyük olduğunu gösterir; betonarme bir kirişte çekme donatısının hangi yüze ve nereye konacağı bu diyagramdan okunur. Kesme kuvveti diyagramı en çok mesnetlere yakın bölgede büyüktür ve kirişin orada ek önlem isteyip istemediğini söyler. Normal kuvvet diyagramı ise çoğunlukla kolonlarla ilgilidir: kolonun eksenel kuvveti, üstündeki katlardan inen yüklerin toplamıdır; bu yüzden alt kata doğru artar ve en büyük değerine temele yakın kolonda ulaşır. Kolonun eksenel kuvveti, yük alanı, birim alan yükü ve kat sayısının çarpımıyla kabaca bulunabilir; bu yüzden programın verdiği değerle karşılaştırması kolaydır. Kiriş ise esas olarak eğilmeyle çalışır; kirişin moment diyagramını aynı açıklıktaki basit kirişin q·L²/8 değeriyle karşılaştırmak, sonucun makul olup olmadığını hızla gösterir.

## Kafes sistemler

Kafes, doğrusal çubukların uçlarda mafsallı düğümlerle birleşip üçgenler oluşturduğu sistemdir. Çatı makasları, köprü kafesleri, vinç kolları ve elektrik hattı direkleri kafes sistemlere örnektir. Hesabı kolaylaştıran kabuller şunlardır: düğümler sürtünmesiz mafsaldır; çubuklar doğrudur; dış yükler yalnızca düğümlere etki eder; çubukların kendi ağırlığı ya düğümlere dağıtılmıştır ya da ihmal edilir. Bu kabullerden şu sonuç çıkar: her çubuğun uç momentleri sıfır olur ve çubuk yalnızca eksenel kuvvet taşır. Yani kafes çubuğu eksenel kuvvetle çalışır; çekiliyorsa uzar, itiliyorsa kısalır. Bu, malzemenin kesitini en verimli kullanma biçimidir, çünkü eğilen kesitte lifler ortadan uca doğru farklı gerilirken eksenel kuvvette bütün kesit aynı gerilmeyi taşır.

Çubukların konumuna göre adları vardır. Kafesin üst çubuk dizisi **üst başlık**, alt çubuk dizisi **alt başlık** adını alır. Düşey çubuklar **dikme**dir, eğik çubuklar **diyagonal**dir. Basit mesnetli bir köprü kafesinde yük altında üst başlık genellikle basınç, alt başlık çekme altında kalır; tıpkı eğilen bir kirişin üst ve alt lifleri gibi. Başlıklar eğilme momentini bir kuvvet çifti olarak, yani biri çeken biri iten iki eşit kuvvet olarak taşır; dikme ve diyagonaller ise kesme kuvvetini iletir.

Kafesin izostatik olması için çubuk sayısı m, mesnet tepkisi sayısı r ve düğüm sayısı j arasında m + r = 2·j bağıntısı bulunmalıdır. Her düğümde iki denge denklemi yazılabilir; m + r bilinmeyen 2·j denklemle çözülebilirse sistem izostatiktir. m + r daha büyükse, çubuklar kararlı bir düzen oluşturuyorsa kafes hiperstatiktir; daha küçükse kafes kesinlikle oynaktır. Üçgen, bu açıdan kafesin en küçük kararlı parçasıdır; bir üçgene her yeni düğümü iki çubukla bağlarsan m ve j'nin ilişkisi bozulmaz.

Kafes izostatik ise mesnet tepkileri ve çubuk kuvvetleri yalnızca denge denklemleriyle bulunur: her düğümde iki denge denklemi yazarsın ve çubuk kesitlerini bilmen gerekmez. Bir çubuğun kesitini değiştirmek öbür çubukların kuvvetini değiştirmez. Kafes hiperstatik ise (m + r > 2·j) denge yetmez; her fazla çubuk için bir uygunluk koşulu gerekir ve çubuk kuvvetleri artık kesit alanlarına, yani EA değerlerine bağlıdır. Fazla çubuk yükü paylaşan ek bir yol olur; ama yapım hatası, sıcaklık farkı ya da boyu kısa kalmış bir çubuk, hiperstatik kafeste yük olmadan da çubuk kuvveti doğurur.

### Kafes türleri

Çubukların düzenine göre kafeslere ad verilir. Warren kafesinde diyagonaller sırayla yukarı ve aşağı gider, üçgenler ikizkenardır; dikmeler seyrektir ya da yoktur. Pratt kafesinde dikmeler vardır ve diyagonaller açıklığın ortasına doğru aşağı eğimlidir. Düşey yük altında Pratt kafesinin diyagonalleri çekme, dikmeleri basınç alır; Howe kafesinde diyagonallerin yönü ters olduğu için çubuklar da tersine çalışır. Seçim, uzun basınç çubuklarının sayısını azaltmak gibi nedenlere dayanır; çünkü basınç çubuğu uzadıkça burkulmaya daha yatkın olur.

### Çubuk kuvvetinden kesite

Çubuk kuvvetini bulmak işin ilk yarısıdır. Çekme çubuğunun kesit alanı, kuvvetin izin verilen gerilmeye bölünmesiyle bulunur; çubuğun boyu sonucu değiştirmez. Basınç çubuğunda ise boy belirleyicidir, çünkü uzun ve ince bir çubuk malzemesinin dayanımına ulaşmadan yana doğru kaçar, yani burkulur. Bu yüzden aynı kuvveti taşıyan iki çubuktan basınç altındakini daha kalın seçersin. Bu hesabın ayrıntıları mekanik ve çelik yapılar konularında ele alınır.

### Düğüm noktası yöntemi

Önce mesnet tepkilerini denge denklemleriyle bulursun. Sonra bilinmeyen çubuk kuvveti en çok iki olan bir düğümden başlarsın; genellikle mesnet düğümüdür. Düğümü çubuklarından ayırıp serbest cisim olarak çizersin ve yatay ile düşey denge denklemlerini yazarsın. Çubuk kuvvetini baştan çekme (düğümden dışarı doğru) varsayarsın; sonuç negatif çıkarsa çubuk basınç altındadır. Çözdüğün çubuğun kuvvetini bir sonraki düğüme taşır ve bilinmeyeni iki olan yeni bir düğüm ararsın. Yöntem düzenli ve her çubuğu verir, ama hata yayılır: erken bir adımdaki yanlış, sonraki bütün çubuklara geçer. Bu nedenle, bütün çubuklara ihtiyacın varsa yöntem uygundur; yalnızca birkaçına ihtiyacın varsa bu uzun yol gereksiz kalır.

### Kesim (Ritter) yöntemi

Kesim yönteminde kafesi, en fazla üç çubuğu kesen hayalÃ® bir çizgiyle iki parçaya ayırırsın. Parçalardan biri kesilen çubukların kuvvetleri ve dış yüklerle dengededir. Üç bilinmeyen için üç denge denklemi yeter. Püf noktası, denklemleri akıllıca seçmektir: iki kesik çubuğun doğrultularının kesiştiği noktaya göre moment alırsan, o iki çubuk denklemden düşer ve üçüncünün kuvveti tek bilinmeyenli bir denklemden çıkar. Kesik çubuklardan ikisi paralelse, bu çubuklara dik doğrultudaki kuvvet dengesi üçüncü çubuğu verir. Orta bölgedeki tek bir diyagonalin kuvvetini bilmek istiyorsan, bütün düğümleri baştan sona çözmek yerine tek bir kesim yeter. Hata da yayılmaz.

İki yöntem birbirini denetler. Örneğin düğüm yöntemiyle bulduğun bir başlık kuvvetini kesimle bir kez daha hesaplarsın; ikisi uyuşuyorsa tepkiler ve geometri doğru girilmiştir.

### Sıfır çubuklar

Kimi çubukların kuvveti yükleme ne olursa olsun, doğrudan görerek söylenebilir: sıfırdır. İki kural yeterlidir.

Dışarıdan yük gelmeyen ve yalnızca iki çubuğun birleştiği bir düğümde, çubuklar aynı doğrultuda değilse ikisi de sıfır çubuktur. Düğümün dengesini iki doğrultuda yazıp bakarsan, ikinin de kuvveti sıfır olmadan denge sağlanmaz. Dışarıdan yük gelmeyen ve üç çubuğun birleştiği bir düğümde, çubuklardan ikisi aynı doğrultudaysa üçüncü çubuk sıfırdır; çünkü o çubuğun doğrultusuna dik bileşeni dengeleyecek başka bir kuvvet yoktur. Yük gelen düğümler için de bir kural vardır: aynı doğrultuda olmayan iki çubuğun birleştiği düğümde dış yük çubuklardan birinin doğrultusunda etkiyorsa, öbür çubuk sıfırdır.

Sıfır çubukları hesaba başlamadan önce işaretlemek, düğüm denklemlerini çok kısaltır. Bunlar ancak o yükleme için sıfırdır: yük başka yere taşınırsa ya da bir düğüme yeni yük gelirse sıfır olmayabilirler. Sıfır çubuğun yapıdan çıkarılıp çıkarılamayacağı ise ayrı bir sorudur.
