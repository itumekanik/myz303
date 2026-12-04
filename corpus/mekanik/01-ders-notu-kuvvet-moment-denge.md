---
dal: mekanik
tur: ders-notu
baslik: Kuvvet, moment ve denge
dil: tr
---

# Kuvvet, moment ve denge

Statik, yük taşıyan bir cismin neden yerinde durduğunu ve durabilmesi için çevresinden hangi kuvvetleri alması gerektiğini sorar. Bir kirişin mesnetlerine ne kadar yük bıraktığı, bir kolonun temelden ne kadar tepki aldığı, bir istinat duvarının devrilip devrilmeyeceği bu sorunun cevaplarıdır. Bu notta kuvvet ile momentin ne olduğunu, denge denklemlerinin nasıl yazıldığını, serbest cisim diyagramının nasıl çizildiğini ve sürtünmenin hesaba nasıl girdiğini anlatıyoruz. Cisimleri şimdilik rijit kabul ediyoruz; şekil değiştirmeler sonraki notların işi.

## Kuvvet

Kuvvet bir vektördür. Şiddeti, doğrultusu ve yönü vardır; bir de etki çizgisi, yani üzerinde etkidiği doğru. Şiddeti kilonewton (kN) ile ölçeriz. Bir kilonewton, yaklaşık yüz kilogramlık bir kütlenin yerçekimiyle yere uyguladığı kuvvete eşittir. Bir insanın ağırlığı yaklaşık 0,7 kN, bir otomobilin ağırlığı ise 12 ile 15 kN arasındadır.

Eğik bir kuvveti hesapta rahat kullanabilmek için eksenlere paralel iki bileşene ayırırız. Yatayla α açısı yapan F kuvvetinin yatay bileşeni F·cosα, düşey bileşeni F·sinα olur. Aynı noktaya etkiyen birkaç kuvvetin bileşkesini bulmak için bileşenleri ayrı ayrı toplarız: Rx = ΣFx, Ry = ΣFy. Bileşke sıfırsa cisim kuvvetler yüzünden yerinden oynamaz.

Kuvvetin cisme yaptırmak istediği hareket öteleme hareketidir. Öteleme sırasında cismin bütün noktaları aynı doğrultuda ve aynı miktarda yer değiştirir. Bir kasayı yerde iterken uyguladığınız kuvvet, kasaya öteleme kazandırır. Kasa dönmeye de başlıyorsa bunun nedeni kuvvetin kendisi değil, kuvvetin cisme göre konumudur. Onu moment kavramıyla açıklarız.

## Moment

Bir kuvvetin bir noktaya göre momenti, kuvvetin şiddeti ile o noktanın kuvvetin etki çizgisine olan dik uzaklığının çarpımıdır: M = F·d. Dik uzaklığa moment kolu denir. Birimi kN·m'dir. Moment cismi döndürmeye çalışır; kuvvet öteleme isterken moment dönme ister. Bir cıvatayı sıkarken anahtarın sapını uzatmanız boşuna değildir: kuvvet aynı kalır, kol uzar, moment büyür, dönme kolaylaşır. Kapıyı menteşeye yakın bir yerden itmek zordur, çünkü kol kısadır.

Moment işaretli bir büyüklüktür. Biz saat ibresinin tersi yönünü pozitif alacağız; hangi yönü seçtiğiniz fark etmez, yeter ki bütün denklemlerde aynısını kullanın. Kuvvetin etki çizgisi momenti aldığımız noktadan geçiyorsa kol sıfırdır, moment de sıfırdır. Hesabı kolaylaştıran numara buradan çıkar: bilinmeyen bir kuvvetin etki çizgisinin geçtiği noktayı moment noktası seçersek o kuvvet denklemden düşer.

Bir kuvvetin momentini bulmanın başka bir yolu da kuvveti bileşenlerine ayırmaktır. Her bileşenin momentini kendi koluyla hesaplayıp toplarız. Sonuç, kuvvetin tamamının momentine eşittir. Eğik kuvvetlerde kolu geometriden bulmak zahmetli olduğunda bu yöntem işi hemen kolaylaştırır.

## Kuvvet çifti

Şiddetleri eşit, yönleri zıt ve etki çizgileri paralel ama farklı olan iki kuvvete kuvvet çifti denir. Bileşkeleri sıfırdır, yani cisme öteleme yaptırmazlar. Geriye yalnızca saf bir moment kalır: iki kuvvetin şiddeti çarpı aralarındaki dik uzaklık. Direksiyonu iki elle çevirmek, musluğu iki parmakla döndürmek, artı biçimli bijon anahtarını iki elle çevirmek birer kuvvet çifti örneğidir. Çiftin momenti, momenti hangi noktaya göre aldığımıza bağlı olmaz; dolayısıyla çifti, cismin herhangi bir yerine konmuş bir döndürme etkisi olarak düşünebiliriz.

## Kuvvetin kaydırılması

Bir kuvveti etki çizgisi boyunca istediğimiz yere taşıyabiliriz; rijit cisim için hiçbir şey değişmez. Etki çizgisinden uzağa taşırsak ise kuvvetin yanına, taşıma uzaklığı kadar kolu olan bir moment eklememiz gerekir. Örneğin bir kolonun üst ucuna eksenden 0,3 m uzakta 50 kN'luk düşey bir kuvvet etkiyorsa bu kuvveti kolon eksenine alır, yanına 50·0,3 = 15 kN·m'lik bir moment yazarız. Eksendeki kuvvet kolonu sıkıştırır, moment ise eğmeye çalışır. Karmaşık bir yük düzeni de böylece seçtiğimiz bir noktada tek bir kuvvete ve tek bir momente indirgenir. Bu indirgeme, denge denklemlerini yazarken ve bir yapının temele ne yüklediğini bulurken her gün kullandığımız bir yoldur.

## Denge

Bir cismin dengede olması, ne ötelenmesi ne de dönmesi demektir. Kuvvetler öteleme, momentler dönme doğurduğuna göre dengenin koşulu iki parçalıdır: kuvvetlerin bileşkesi sıfır olacak, momentlerin toplamı da sıfır olacak. Düzlemdeki bir cisim için bu üç denkleme dönüşür:

ΣFx = 0, ΣFy = 0, ΣM = 0.

Üçüncü denklemdeki moment, düzlemdeki herhangi bir noktaya göre alınabilir. Bu üç denklemle en çok üç bilinmeyeni çözeriz. Bilinmeyen tepki sayısı tam üçse ve bu tepkilerin hepsi birbirine paralel değilse, hepsi tek bir noktadan da geçmiyorsa sistem statikçe belirlidir; üçten azsa sistem bir mekanizmadır, üçü geçiyorsa fazladan denklem gerekir ve konu yapı statiğine, hiperstatik sistemlere uzanır.

Küçük bir örnek verelim. İki ucundan mesnetlenmiş, açıklığı 6 m olan bir kirişin tam ortasında 40 kN'luk bir kuvvet var. Sol mesnete göre moment alırsak sağ mesnetteki tepki B için B·6 − 40·3 = 0 yazılır ve B = 20 kN çıkar. Düşey denge de sol tepkiyi verir: A + B = 40, yani A = 20 kN. Simetri zaten bunu söylerdi; denklemler onu doğruladı.

Dengeyle ilgili bir kural, çözümü çok kolaylaştırır: bir sistem bütün olarak dengedeyse, onu oluşturan her parça da dengededir. Bilmediğimiz bir kuvveti bulmak için sistemi bir yerinden hayalen ikiye ayırabilir, parçalardan birinin dengesini yazabiliriz. Uçlarından mafsalla bağlı, ortasında yük taşımayan bir çubuk iki kuvvet elemanıdır; iki ucundaki kuvvetler, dengede kalabilmek için eşit, zıt ve çubuğun eksenine paralel olmak zorundadır. Kafes sistemlerin çubukları böyle düşünülür.

Denge koşullarından biri sağlanmazsa cisim hareket eder. Kuvvetlerin bileşkesi sıfırdan farklıysa cisim, bileşkenin yönünde öteleme ivmesi kazanır; momentlerin toplamı sıfırdan farklıysa dönme ivmesi kazanır. İkisi birbirinden bağımsızdır. Düz yolda sabit hızla giden bir otomobilde yolun tekerleklere uyguladığı çekiş kuvveti, yuvarlanma direnci ile hava direncinin toplamına eşittir; kuvvet toplamı sıfırdır, öteleme ivmesi yoktur. Bir kuvvet çifti etkiyen cisimde ise kuvvet toplamı sıfır olduğu hâlde moment toplamı sıfır değildir: cisim yerinden oynamaz ama dönmeye başlar. Statikte çözdüğümüz her problem, bu iki hareketin de sıfır olması koşulunu yazmaktan ibarettir.

## Serbest cisim diyagramı

Denge denklemlerini yazmadan önce, incelediğimiz cismi çevresinden ayırıp üzerine etkiyen her şeyi çizeriz. Bu çizime serbest cisim diyagramı denir. Adımlar sırayla şunlardır. Önce hangi cismi ya da cisim parçasını inceleyeceğimize karar veririz; sınırını kapalı bir çizgiyle çeviririz. Sonra çizgiyi kesen her yere, orada cisme etki eden kuvveti çizeriz: mesnetlerin tepkileri, ipin çekmesi, zeminin itmesi. Cismin kendi ağırlığını ağırlık merkezinden aşağı doğru ekleriz. Son olarak eksenleri ve ölçüleri yazarız.

Serbest cisim diyagramında en sık yapılan hata, kuvvet unutmaktır; ikincisi, cismin içindeki kuvvetleri de çizmeye kalkmaktır. İç kuvvetler yalnızca cismi bir yerinden kestiğimizde, kesilen parçanın diyagramında görünür. Bir tepkinin yönünü bilmiyorsanız tahmin edin. Yanlış tahmin, hesabın sonunda eksi işaretle kendini ele verir ve düzeltmek için diyagramı yeniden çizmek gerekmez.

Bir örnek: duvara dayalı, 5 m uzunluğundaki bir merdiven yatayla 60° yapıyor ve 0,3 kN ağırlığında. Duvarı pürüzsüz sayalım; yani duvar merdivene yalnızca yatay bir N_d kuvveti uygulasın. Merdivenin serbest cisim diyagramında dört kuvvet vardır: ortada aşağı doğru W = 0,3 kN, duvarda yatay N_d, zeminde düşey N_z ve yatay F_s. Düşey denge N_z = 0,3 kN verir; yatay denge F_s = N_d olmasını ister. Zemindeki temas noktasına göre moment alırsak N_d·(5·sin60°) = 0,3·(2,5·cos60°) yazılır ve N_d = 0,0866 kN çıkar. Zeminin bu kadar sürtünme kuvveti verebilmesi için μ ≥ 0,0866/0,3 ≈ 0,29 olması gerekir. Merdiven yatırıldıkça gereken katsayı büyür; 45°'de 0,5 olur. Merdivenin yatık dayandığında kayması böyle açıklanır.

## Mesnetler ve tepkiler

Mesnet, yapıyı zemine ya da başka bir elemana bağlayan ve hareketini kısıtlayan düzenektir. Kısıtladığı her hareket için bir tepki kuvveti ya da momenti doğar. Kayıcı mesnet, yüzeye dik doğrultudaki hareketi engeller; yüzey boyunca serbest kaydığı için tek bir tepkisi vardır ve doğrultusu bellidir. Köprü kirişlerinin bir ucu çoğunlukla bu tür bir mesnetle oturur; sıcaklıkla uzayıp kısalan kiriş serbestçe hareket edebilir. Sabit mafsallı mesnet iki yöndeki ötelemeyi engeller, dönmeye izin verir; dolayısıyla biri yatay biri düşey iki tepki bileşeni çıkar. Ankastre mesnet ise ötelemeyi de dönmeyi de önler: iki kuvvet bileşeni ve bir moment taşır. Duvara gömülmüş bir konsolun ucundaki yük, duvarda kuvvetle birlikte bir moment de doğurur.

Yayılı yükleri denge denklemlerine sokmadan önce eşdeğer tekil yüke çeviririz. Tekil yük, yük diyagramının alanına eşittir ve diyagramın ağırlık merkezinden geçer. Düzgün yayılı q yükü L uzunluğunda etkiyorsa eşdeğeri q·L'dir ve ortadadır. Tepe değeri q olan üçgen biçimli bir yükte eşdeğer kuvvet üçgenin alanına, yani q·L/2'ye eşittir; büyük ordinatlı uçtan uzaklığı uzunluğun üçte biridir.

## Kesit tesirleri

Bir kirişi herhangi bir yerinden hayalen kesip kesilen parçanın dengesini yazarsak, kesitte üç iç kuvvetin ortaya çıktığını görürüz: eksenel doğrultudaki normal kuvvet, kesite paralel olan kesme kuvveti ve kesiti döndürmeye çalışan eğilme momenti. Mesnet tepkileri bulunduktan sonra bu üçünü kirişin boyunca çizeriz; sonraki notta onları gerilmeye çevireceğiz. Şimdilik bilmeniz gereken, kesme kuvvetinin kesiti kaydırmaya, eğilme momentinin kesiti bükmeye çalıştığıdır.

## Ağırlık merkezi

Ağırlık merkezi, cismin bütün ağırlığının tek bir noktada toplanmış gibi davrandığı noktadır. Yerçekimi alanını düzgün saydığımız sürece kütle merkeziyle aynı yerdedir. Birleşik şekillerde parçaların alanlarını ve kendi merkezlerinin koordinatlarını kullanırız: x̄ = Σ(Aᵢ·xᵢ)/ΣAᵢ. Deliği olan bir levhada delik, eksi işaretli bir alan olarak hesaba girer. Simetri ekseni olan şekillerde merkez o eksenin üzerindedir. Üçgenin ağırlık merkezi tabandan yüksekliğin üçte biri kadar yukarıdadır; yarım dairenin merkezi, çap kenarından 4r/(3π) ≈ 0,42r uzaklıktadır.

Ağırlık merkezi yalnızca hesap kolaylığı sağlamaz. Bir cismi tek noktadan kaldırırken kanca ağırlık merkezinin tam üstünde değilse cisim, merkez kancanın altına gelene kadar döner. Vinçle kaldırma işlerinde bağlama noktaları da ağırlık merkezine göre seçilir.

## Sürtünme

İki yüzey birbirine bastırılıp kaydırılmaya çalışıldığında temas düzleminde, kaymaya karşı koyan bir kuvvet doğar. Buna sürtünme kuvveti diyoruz. Yüzeyler henüz kaymıyorsa sürtünme kuvveti, kaydırmaya çalışan kuvveti tam dengeleyecek kadardır ve belli bir üst sınırı vardır: F ≤ μs·N. Burada N yüzeyler arasındaki dik kuvvet, μs statik sürtünme katsayısıdır. Cisim kaymaya başladıktan sonra sürtünme kuvveti F = μk·N olur; μk kinetik sürtünme katsayısıdır ve genellikle μs'den biraz küçüktür. Ağır bir dolabı yerinden oynatmak, bir kez oynadıktan sonra itmekten zordur.

Katsayı, yaklaşık olarak yalnızca yüzeylerin cinsine ve durumuna bağlıdır. Kuru yüzeylerde kabaca 0,3 ile 0,8 arasında değişir; yağlı ya da ıslak yüzeylerde çok daha düşüktür. Katsayı aynı kaldıkça ağır kasada da hafif kasada da sürtünme kuvveti dik kuvvetle, yani ağırlıkla orantılıdır.

Sürtünme, kuvvet ile momentin birlikte çalıştığı bir yerde de karşımıza çıkar: bir cisme yatay kuvvet uygulandığında önce kaymanın mı, devrilmenin mi başlayacağını denetleriz. Ağırlığı 1,2 kN, tabanı 0,6 m genişliğinde bir dolap düşünün; yerden 1,2 m yükseklikten itiliyor ve μs = 0,5. Kayma, itme kuvveti P = μs·W = 0,5·1,2 = 0,6 kN'a ulaşınca başlar. Devrilme ise ön alt kenara göre momentlerin eşitlendiği P·1,2 = 1,2·0,3 koşuluyla, P = 0,3 kN'da başlar. Küçük olan değer belirleyicidir; dolap kaymadan önce devrilir. Dar ve yüksek cisimler itilince yatar; geniş ve alçak cisimler sürünür. İstinat duvarlarının ve barajların kayma ve devrilme kontrolleri aynı mantıkla yapılır.

Eğim açısı θ olan bir düzlemin üzerindeki blokta ağırlığın düzleme paralel bileşeni W·sinθ, dik bileşeni W·cosθ'dir. Blok, W·sinθ değeri μs·W·cosθ'yı aştığında kaymaya başlar. Yani kaymanın sınırı tanθ = μs koşuluyla verilir; bu açıya sürtünme açısı denir ve φ ile gösterilir. μs = 0,5 olan yüzeyde blok, yaklaşık 26,6°'lik eğimde kaymaya başlar. Kuru kum ve çakıl yığınlarının kendiliğinden aldığı şev açısı da tanelerin birbiri üzerindeki sürtünmesinden doğan benzer bir açıdır; zemin şevlerinin ayrıntısı zemin mekaniğinin konusudur.

Kama, kendisi hareket eden bir eğik düzlemdir. Küçük açılı bir kamanın ucuna uygulanan küçük bir yatay kuvvet, kamanın yan yüzlerinde çok daha büyük kuvvetler doğurur. Kamanın iki yüzünde de sürtünme varsa, kama açısı sürtünme açısının iki katından küçük olduğu sürece sürtünme kamanın geri çıkmasını önler ve kama yerinde kendi kendine kilitlenir. Ahşap birleşimlerdeki takozlar, kalıp altındaki kamalar ve ağır elemanların hizalanması bu ilkeye dayanır.
