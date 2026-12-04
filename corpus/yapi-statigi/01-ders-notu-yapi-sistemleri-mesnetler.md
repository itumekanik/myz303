---
dal: yapi-statigi
tur: ders-notu
baslik: Yapı sistemleri, mesnetler ve yük yolu
dil: tr
---

# Yapı sistemleri, mesnetler ve yük yolu

Bir yapı, kendi ağırlığını ve üzerine gelen yükleri güvenle zemine aktarmak için vardır. Yapı statiği bu aktarmanın nasıl olduğunu hesaplar: yük nereden girer, hangi elemandan geçer, her kesitte nasıl bir kuvvet ya da moment doğurur, en sonunda mesnetlere ne kadar iner. Gerçek bir bina ya da köprü bu hesap için fazla karmaşıktır. Bu yüzden önce modelini kurarız. Model, gerçek yapının hesaba yarayan özelliklerini tutan, gerisini bırakan bir çizimdir: çubukların eksenleri, bunların birbirine bağlandığı düğümler, zemine bağlandığı mesnetler ve üzerlerindeki yükler. Bu notta modelin parçalarını tek tek ele alıyoruz ve sonunda hesabın en temel ayrımına, izostatik ve hiperstatik sistemler arasındaki farka geliyoruz.

## Çubuk sistemlerin türleri

Çubuk, boyu kesit boyutlarına göre çok büyük olan elemandır; hesapta bir doğru ya da eğri çizgi olarak, yani yalnızca ekseniyle gösterilir. Çubukları nasıl bir araya getirdiğimize göre sistemin adı değişir.

**Kiriş**, yükü eksenine dik doğrultuda taşıyan, iki ya da daha fazla mesnetli çubuktur. Kirişin asıl işi eğilmedir: yük kirişi bükmeye çalışır, kesitin bir yarısı uzamaya, öbür yarısı kısalmaya zorlanır. Yüklü kirişte eğilme ile birlikte kesme de vardır, ama çoğu kirişte boyutu belirleyen eğilmedir. **Konsol**, tek ucundan tutulmuş, öbür ucu serbest kirişe verilen addır; balkon plakası ya da köprü ayağından çıkan başlık kirişi buna örnektir. **Kolon** ise yükü çoğunlukla ekseni doğrultusunda, yani eksenel basınçla taşır. Bir yapıda kiriş eğilmeyle, kolon eksenel kuvvetle çalışıyor gibi görünse de bu bir eğilimdir, kural değildir: çerçevenin kolonları yatay yük altında eğilir, kirişlerde de küçük bir eksenel kuvvet oluşabilir.

**Çerçeve**, kirişlerin ve kolonların düğümlerde birbirine bağlandığı sistemdir. Düğümler rijitse çerçeve yükü hem eğilmeyle hem eksenel kuvvetle paylaşır ve aynı açıklıktaki bir kirişe göre daha rijit davranır. **Kafes** ise uçlarından mafsallı çubukların üçgenler oluşturacak biçimde birleştirildiği sistemdir ve yükler yalnızca düğümlere gelirse bütün çubukları yalnızca eksenel kuvvet, yani çekme ya da basınç taşır. **Kemer**, ekseni eğri bir çubuktur; ekseni iyi seçilmişse yükü çoğunlukla basınçla taşır ve mesnetlerine yalnızca düşey değil yatay tepki de iletir. **Kablo** ise eğilme rijitliği ihmal edilebilecek kadar küçük, esnek bir çubuk gibi düşünülür; yalnızca çekme taşır, şekli yüke göre kendiliğinden oluşur.

## Mesnetler

Mesnet, yapıyı zemine ya da başka bir yapıya bağlayan elemandır. Modelde bir mesnet, hangi hareketi engellediğiyle tanımlanır. Düzlem bir sistemde bir nokta üç hareket yapabilir: yatayda öteleme, düşeyde öteleme ve dönme. Mesnet bunlardan hangisini tutuyorsa, o hareketin karşısında bir tepki doğar. Ötelemeyi tutan mesnette tepki bir kuvvettir, dönmeyi tutan mesnette tepki bir momenttir. Kuvvet ötelemeyi, moment dönmeyi engeller.

**Kayıcı mesnet** (rulolu mesnet) yalnızca bir yönde ötelemeyi tutar: genellikle düşey öteleme engellenir, yatay öteleme ve dönme serbesttir. Dolayısıyla tek bir tepkisi vardır, mesnet düzlemine dik bir kuvvet. Bir köprü kirişinin bir ucunun rulo üzerinde durması bu yüzdendir: sıcaklık değişince kiriş boyunu serbestçe değiştirebilir.

**Sabit mafsallı mesnet** iki yönde ötelemeyi tutar, dönmeyi serbest bırakır. İki tepkisi vardır: yatay ve düşey kuvvet. Kirişin ucu mesnedin etrafında dönebilir, ama yerinden kayamaz.

**Ankastre mesnet** hem ötelemeleri hem dönmeyi tutar; üç tepkisi vardır: yatay kuvvet, düşey kuvvet ve moment. Beton bir temele gömülmüş kolon, duvara saplanmış balkon konsolu ankastre davranışa yaklaşır. "Yaklaşır" diyoruz, çünkü gerçekte tam ankastre mesnet yoktur: temel biraz döner, duvar biraz esner. Model, bunu ihmal edilebilir sayıp saymayacağımıza karar verdiğimiz yerdir ve bu karar sonuçları büyük ölçüde değiştirebilir.

## Düğümler

İki çubuğun birleştiği noktada çubuk uçları aynı ötelemeyi yapar. Dönme konusunda ise iki seçenek vardır. **Rijit düğümde** çubuk uçları birlikte döner; aralarındaki açı yük altında da korunur ve bir çubuktan öbürüne moment geçer. **Mafsallı düğümde** çubuklar serbestçe dönebilir; düğümden moment iletilmez, yalnızca kuvvet geçer. Betonarme çerçevelerin kolon–kiriş düğümleri rijit kabul edilir. Kafes sistemin düğümleri ise hesapta mafsallıdır, gerçekte kaynaklı ya da cıvatalı levhalarla yapılmış olsa bile. Gerçek bir birleşimin çoğu zaman bu iki uç arasında bir yerde durduğunu bilmek gerekir; modelde hangisini seçtiğimiz, bağlantının ne kadar moment aktarabildiğine ve bu moment ihmal edilirse sonucun ne kadar değişeceğine bağlıdır.

## Yükler

Yapıya gelen etkilere yük diyoruz. Sınıflandırmanın ilk ayrımı zamana göre yapılır. **Sabit yük**, yapının ömrü boyunca aynı kalan yüktür: elemanların öz ağırlığı, döşeme kaplaması, duvarlar. **Hareketli yük**, yerini ve büyüklüğünü değiştiren yüktür: insanlar, mobilya, depolanan malzeme, köprüdeki taşıtlar. **Kar yükü** çatıya birikir ve bölgeye göre değişir. **Rüzgâr yükü**, yüzeye dik doğrultuda etki eder; rüzgâra bakan yüzeyde basınç, arka yüzeyde ve çatıda çoğunlukla emme yaratır. Yatay yönde ayrıca deprem etkisi vardır; bunun hesabı bu notun konusu değil.

Yükler modelde noktasal ya da yayılı olarak gösterilir. Bir döşemenin üzerindeki kN/m² cinsinden yayılı yük, kirişe gelirken kN/m cinsinden çizgisel yüke dönüşür: kirişin yük genişliği kadar bir şerit, yükünü o kirişe verir. Örneğin 5 kN/m² yük taşıyan bir döşemenin kirişe 3 m'lik bir şeritten yüklendiğini düşünürsek kirişe gelen çizgisel yük 15 kN/m olur. Hangi yüklerin aynı anda etkidiğine de karar vermek gerekir; en elverişsiz durumu bulmak, hareketli yükü her açıklığa ayrı ayrı yerleştirip bakmayı gerektirebilir.

## Yük yolu

Yük, uygulandığı yerden zemine kadar kesintisiz bir yoldan geçer. Buna yük yolu denir. Bir bina için tipik yol şöyledir: döşemeye gelen yük kirişlere iner, kirişler yükü kolonlara verir, kolonlar temele, temel de zemine aktarır. Yatay yük de aynı mantıkla izlenir: rüzgâr cepheye çarpar, cephe döşemelere iletir, döşemeler perdelere ve çerçevelere dağıtır, bunlar temele indirir.

Yük yolunu izlemek yalnızca hesabın bir parçası değil, bir kontrol yöntemidir. Yolun bir yerinde kesinti varsa, yani bir yük hiçbir elemanda karşılanmıyorsa ya da bir eleman kendisine verilmemiş bir yükü taşıyorsa, model bir şeyi atlamıştır. Üst kattaki bir kolonun alt katta bir kirişin ortasına oturması ise yolu kesmez ama dolaylı hâle getirir: kolonun yükü kirişe nokta yük olarak biner ve kiriş çok büyük bir moment taşımak zorunda kalır. Hiperstatik sistemlerde yükün tek bir yolu yoktur; yük, rijitliğe göre birkaç yola bölünür, bu da çözümü zorlaştırır ama sistemi güçlü kılar.

## Tepkilerin hesabı

Tepkileri bulmak için sistemi mesnetlerinden ayırıp serbest cisim olarak çizersin ve mesnetlerin yerine bilinmeyen tepkileri koyarsın. Yönleri baştan seçersin; hesap sonunda negatif çıkan tepki, varsaydığın yönün tersindedir. Sonra denge denklemlerini sırayla yazarsın. Burada işini kolaylaştıran bir alışkanlık var: moment denklemini iki bilinmeyen tepkinin kesiştiği noktaya göre yazarsan o iki tepki denklemden düşer ve geriye tek bilinmeyen kalır. Basit kirişte sabit mesnet noktasına göre yazılan moment denklemi, doğrudan kayıcı mesnedin tepkisini verir.

Yayılı yükü denklemlere sokmak için yerine bileşkesini koyarsın. Düzgün yayılı yükün bileşkesi yük şiddeti çarpı boydur ve yükün orta noktasından geçer. Üçgen biçimli yükte bileşke üçgenin alanına eşittir; yükün büyük olduğu uçtan, taban uzunluğunun üçte biri kadar uzakta etkir. Bu iki bilgi, mesnet tepkilerinin neredeyse hepsini hesaplamaya yeter.

Tepkileri bulduktan sonra bir denetim yaparsın: hesapta hiç kullanmadığın bir noktaya göre moment dengesine bakarsın. Sıfır çıkıyorsa tepkiler doğrudur. Beklemediğin bir işaret görmek de bilgi verir. Örneğin kayıcı mesnette yukarı doğru bir tepki beklerken aşağı doğru bir değer çıkıyorsa, o mesnet yük taşımıyor, yerinden kalkmaya çalışıyor demektir. Gerçek bir köprü mesnedinde bu, mesnedin kirişi bırakması riskidir ve ayrıca bir çözüm gerektirir.

## İzostatik ve hiperstatik sistemler

Düzlemdeki serbest bir cisim üç denge denklemini sağlar: yatay kuvvetlerin toplamı sıfır, düşey kuvvetlerin toplamı sıfır, herhangi bir noktaya göre momentlerin toplamı sıfır. Kısaca ΣFx = 0, ΣFy = 0, ΣM = 0. Bir yapının mesnet tepkilerini bulurken bu üç denklemi kullanırız. Tepki sayısı üçse, üç bilinmeyen üç denklemden çıkar. Basit mesnetli bir kiriş (bir ucu sabit mafsallı, öbür ucu kayıcı) üç tepkiye sahiptir: sabit mesnette iki, kayıcı mesnette bir. Bütün tepkileri yalnızca denge denklemleriyle bulabildiğimiz sistemlere **izostatik** sistem diyoruz.

Mesnetlere bir tepki daha eklersek durum değişir. İki açıklıklı sürekli bir kiriş için, bir sabit ve iki kayıcı mesnetle toplam dört tepki vardır, denge denklemi yine üç. Dört bilinmeyeni üç denklemden çıkaramayız; fazla bir bilinmeyen kalır. Buna **hiperstatik** sistem denir. Eksik denklemi yapının davranışı verir: orta mesnette kirişin sehiminin sıfır olması gerektiğini söyleyen şekil değiştirme koşulu, uygunluk koşuludur. Hiperstatik bir sistemde denge denklemleri yetmez, bunlara şekil değiştirmeyle ilgili uygunluk denklemleri eklenir. Uygunluk denklemi yazabilmek için eleman rijitliklerini, yani malzemeyi ve kesiti bilmek gerekir. İzostatik sistemde iç kuvvetler elemanın kesitinden bağımsızdır; hiperstatik sistemde ise rijitlik oranları iç kuvvetlerin dağılımını belirler. Bir kolonu daha rijit yapınca ona daha çok yük gelir.

Fazla bilinmeyen sayısına **hiperstatiklik derecesi** denir. Düzlemde, çubukları rijit düğümlerle birleşen bir sistem için pratik bir sayım şöyledir:

n = 3·m + r − 3·j − h

Burada m çubuk sayısı, r mesnet tepkisi sayısı, j düğüm sayısı, h ise sistemdeki mafsal koşullarıdır; k çubuğu birleştiren bir mafsal (k − 1) koşul sayılır. Mafsal yoksa h = 0 alınır. Birkaç örnek: Basit kiriş için m = 1, r = 3, j = 2, h = 0 ve n = 3 + 3 − 6 = 0; izostatik. İki açıklıklı sürekli kirişte m = 2, r = 4, j = 3, n = 6 + 4 − 9 = 1; birinci derece hiperstatik. İki ayağı da ankastre bir portal çerçevede m = 3, r = 6, j = 4, n = 9 + 6 − 12 = 3; üçüncü derece hiperstatik. Kirişin ortasına bir mafsal koyup mesnetleri sabit mafsallı yaparsak üç mafsallı çerçeve elde ederiz: r = 4, j = 4, m = 3, bir mafsal koşulu var, n = 9 + 4 − 12 − 1 = 0; izostatik. Çubukları mafsallı bağlanmış kafeslerde ise çubukların uç momentleri zaten sıfırdır ve sayım n = m + r − 2·j biçimine iner.

Sayımda n'nin sıfır ya da pozitif çıkması, sistemin yerinde durduğu anlamına gelmez. Şunu ayrıca denetlemek gerekir: mesnetler yapıyı gerçekten tutuyor mu? Üç tepkisi olan bir kirişte üç tepki birbirine paralelse, yatay yük gelince yapının tutacağı bir şey yoktur. Üç tepkinin doğrultuları tek bir noktada kesişiyorsa da, o nokta etrafında dönmeye karşı hiçbir şey yoktur. Bu durumlarda sistem **oynak**tır: paralel tepkilerde yapı serbestçe kayar, kesişen tepkilerde ise o nokta çevresinde dönmeye başlar. Oynak sistemin denge denklemleri çözülmez ya da çözümü anlamsız çıkar; bilgisayar çözümünde matrisin tekil olduğu uyarısıyla karşılaşılır. Yani sistemin kararlı olması için hem sayı koşulu hem de doğrultu koşulu sağlanmalıdır.

Bir kirişi izostatik yapmanın pratik bir yolu, içine mafsal koymaktır. Üç mesnetli sürekli bir kirişte, açıklıklardan birinin içine mafsal eklediğini düşün. Sistemin dört tepkisi vardır; mafsal ise o noktada momentin sıfır olduğunu söyleyen ek bir denklem verir. Böylece dört bilinmeyen için üç denge denklemi ile bir mafsal koşulu elde edilir ve sistem izostatik olur. Bu düzene Gerber kirişi denir; çoğu zaman köprülerde, uzun açıklıkları mesnetlerden birbirine asılan parçalarla geçmek için kullanılır. Hesap sırası şöyledir: önce mafsalla uç mesnet arasında kalan "asılı" parçayı basit kiriş gibi çözersin; bu parçanın mafsaldaki tepkisi, ana kirişin ucuna noktasal yük olarak biner; sonra ana kirişi çözersin. Her adım yalnızca denge denklemleriyle bitiyor, uygunluk koşuluna gerek kalmıyor. Mafsal yerine bir mesnet ekleseydin hiperstatik bir sistem elde ederdin ve her fazla bağ için bir uygunluk denklemi yazman gerekirdi.

Mühendis çoğu zaman bu iki yaklaşım arasında seçim yapar. İzostatik sistemin hesabı kısadır, denge denklemleri yeter ve zemin hareketi ya da sıcaklık değişimi sistemi zorlamaz. Hiperstatik sistem ise genellikle daha az malzemeyle aynı yükü taşır ve daha rijit davranır; bunun karşılığında çözüm için uygunluk denklemleri ve rijitlik bilgisi gerekir. Kimi köprü kirişlerinde zeminin oturacağından çekinildiği için tasarımcı bilerek izostatik sistemi seçer; kimi binalarda depremde yük aktarma yollarının fazla olması istendiği için hiperstatik sistem tercih edilir.

Hiperstatik sistemin ek bağları ilk bakışta lüzumsuz görünebilir ama iki işe yarar. Yük bir yoldan karşılanamazsa başka bir yola yönelir; bir eleman çok yüklenince rijitliği düşer ve yük komşu elemanlara geçer. Ayrıca aynı yük altında hiperstatik kirişin en büyük momenti çoğu zaman izostatik karşılığınınkinden küçüktür. Bunun bedeli, yük olmayan etkilerin de iç kuvvet doğurmasıdır.
