---
dal: mekanik
tur: ders-notu
baslik: Gerilme ve şekil değiştirme
dil: tr
---

# Gerilme ve şekil değiştirme

Bir çubuğu çektiğimizde iki şey olur. Çubuğun içinde dış kuvvete karşı koyan bir iç direnç doğar; biz buna gerilme diyoruz. Aynı anda çubuk uzar ya da kısalır; bu hareketi de birim şekil değiştirme ile ölçüyoruz. Dış kuvvet yalnızca çubuğun toplam taşıdığı yükü verir ve çubuğun kalın ya da ince olduğunu bilmeden kopup kopmayacağına karar veremeyiz. Gerilme, kuvveti kesit alanına bölerek karşılaştırmayı çubuğun boyutundan bağımsız kılar. Bu notta gerilme ve şekil değiştirmenin tanımlarını, bu ikisini birbirine bağlayan Hooke yasasını, çekme deneyinin anlattığı hikâyeyi ve eksenel yüklü çubukların davranışını işliyoruz.

## Normal ve kayma gerilmesi

Kesite dik etkiyen kuvvetin kesit alanına bölünmesiyle normal gerilmeyi buluruz: σ = N/A. Kuvveti newton, alanı mm² olarak kullanırsak gerilme N/mm² çıkar ve bu birime megapaskal (MPa) denir. Hesaplarda kuvvet kN ile verildiği için dönüşümü akılda tutmak gerekir: 1 kN = 1.000 N. Örneğin 100 mm² kesitli bir çubuğu 20 kN ile çektiğimizde σ = 20.000/100 = 200 MPa olur. Çekme gerilmesini pozitif, basınç gerilmesini negatif yazmak yaygın bir kabuldür.

Kesite paralel etkiyen kuvvetin alana bölünmesiyle de kayma gerilmesi elde edilir: τ = V/A. İki levhayı birleştiren bir bulon, levhalar birbirinin üzerinden kaymaya çalışınca kesilmeye zorlanır; bulonun kesilme yüzeyindeki ortalama τ, kesme kuvvetinin bu yüzeyin alanına oranıdır. Normal gerilme malzemeyi uzatıp kısaltır, kayma gerilmesi ise kesitin bir katmanını yan katmana göre kaydırır.

Örnek olarak, çapı 20 mm olan bir bulon iki kesilme yüzeyi olacak biçimde üç levhayı birleştirsin ve toplam 100 kN'luk bir kuvvet taşısın. Her yüzeye 50 kN düşer; bulonun kesit alanı yaklaşık 314 mm² olduğundan τ = 50.000/314 ≈ 159 MPa bulunur. Kayma gerilmesi bu mertebeye ulaştığı için bulon çeliğinin kayma dayanımı ayrıca denetlenir.

## Birim şekil değiştirme

L boyundaki bir çubuk ΔL kadar uzarsa birim uzama ε = ΔL/L'dir. Boyutsuzdur; 1 m'lik çubukta 1 mm uzama, ε = 0,001 demektir. Mühendislikte bu küçük sayıları bazen mikro birim şekil değiştirme (µε) cinsinden yazarız: 0,001 = 1.000 µε. Çubuk uzuyorsa ε pozitif, kısalıyorsa negatiftir: çekme uzama doğurur, basınç kısalma doğurur. Kayma gerilmesinin karşılığında ise kayma şekil değiştirmesi γ vardır; dik açının ne kadar bozulduğunu radyan olarak ölçer.

Çekme deneyinde uzama ölçer, numunenin ölçü boyundaki uzamayı okur; cihaz bunu ölçü boyuna bölerek birim uzamayı verir. Basınç deneyinde aynı iş kısalma için yapılır. Silindir biçimli bir beton numune, basınç altında binde iki ile binde üç buçuk arasında bir kısalma yaptığında ezilmeye yaklaşır. Yapı çeliği ise çekme altında, binde bir ile iki arasında bir uzamayla akmaya başlar. Akmadan sonra çelik yüzde on, yirmi uzayabilirken beton binde üç buçuk civarında ezildiğinden, birlikte çalıştıkları bir elemanda hangisinin sınırına önce ulaşılacağı tasarımda her zaman sorulan sorulardan biridir.

## Çekme deneyi

Bir malzemeyi tanımanın en doğrudan yolu, standart bir numuneyi çekip kopana kadar kuvvet ile uzamayı kaydetmektir. Kuvveti ilk kesit alanına, uzamayı ilk ölçü boyuna bölersek gerilme–şekil değiştirme eğrisi çıkar. Yumuşak yapı çeliğinde bu eğri belli bölgelere ayrılır.

Başlangıçta eğri bir doğrudur; gerilme şekil değiştirmeyle orantılı artar. Bu doğrunun bittiği noktaya orantılı sınır deriz. Yük kaldırılırsa numune eski boyuna döner; bölge elastiktir. Biraz ileride çelik akmaya başlar: gerilme hemen hemen sabit kalırken şekil değiştirme, akmanın başladığı değerin on, yirmi katına, yani yüzde bir iki mertebesine çıkar. Akmanın başladığı gerilmeye akma dayanımı denir; kalıcı şekil değiştirme artık geri dönmez. Akma platosundan sonra malzeme yeniden direnç kazanır ve eğri yükselir. Bu bölgeye pekleşme denir; çelik bükülüp çekildikçe sertleşir. Eğri bir tepe noktasına ulaşır. Oradaki gerilme çekme dayanımıdır. Bundan sonra numunenin en zayıf yerinde kesit hızla daralmaya başlar; buna boyun verme denir. Kesit küçüldüğü için kuvvet düşer ve numune bir süre sonra boyunda kopar.

Alüminyum gibi bazı metallerde belirgin bir akma platosu yoktur. Eğri yumuşakça bükülür. Akma dayanımı olarak, yükü kaldırdığımızda yüzde 0,2'lik kalıcı şekil değiştirme bırakan gerilme alınır. Deneyin sonunda iki sayı daha ölçeriz: kopma uzaması, yani kopan parçaların birleştirildiğinde ölçü boyunda kalan kalıcı uzamanın yüzdesi, ve kesit daralması.

Eğriyi okurken iki ayrıntıya dikkat etmek gerekir. Birincisi, boyun vermeden sonra kuvvet düşse de boyundaki gerçek gerilme artmaya devam eder, çünkü kesit alanı küçülmüştür. Bizim çizdiğimiz eğri ilk alanı kullandığı için tepe noktasından sonra aşağı iner; gerçek gerilmeyle çizilen eğri ise kopmaya kadar yükselir. Mühendislik hesaplarında ilk alanla çalışırız. İkincisi, yükü akmadan sonra bir noktada kaldırırsak gerilme, ilk doğrusal bölgeye paralel bir doğru boyunca sıfıra iner ve numunede kalıcı bir uzama kalır. Aynı numuneyi yeniden yüklersek akma bu kez daha yüksek bir gerilmede başlar; pekleşmenin sonucudur. Eğrinin altında kalan alan ise birim hacmin kopana kadar yuttuğu enerjidir ve malzemenin tokluğunu ölçer. Sünek çeliğin eğrisi geniş, gevrek betonunki çok dardır.

## Hooke yasası ve elastisite modülü

Eğrinin doğrusal bölgesinde gerilme ile birim uzama arasındaki oran sabittir: σ = E·ε. Bu Hooke yasasıdır ve E elastisite modülüdür. Birimi gerilmeyle aynı olduğundan GPa ya da MPa yazılır. Yapı çeliğinin E değeri yaklaşık 200 GPa, yani 200.000 MPa'dır. Alüminyum için 70 GPa civarında bir değer kullanılır. Betonun elastisite modülü dayanımıyla birlikte artar ve yaklaşık 25 ile 40 GPa arasında kalır. Ahşap lif doğrultusunda 10 GPa mertebesindedir. Aynı gerilme altında beton çelikten kabaca altı yedi kat fazla şekil değiştirir.

Çeliğin çeşidi değiştiğinde akma dayanımı çok değişir ama E hemen hemen aynı kalır. Dayanımı yüksek bir çelik, sıradan çelikten daha geç akar; fakat aynı gerilmede aynı şekil değiştirmeyi yapar. 

Büyüklük sezgisi için bazı tipik değerleri bilmek işe yarar. Yapı çeliklerinin akma dayanımı kabaca 235 ile 355 MPa arasında değişir; betonarme donatı çeliğinde 420 ile 500 MPa civarındadır. Betonun basınç dayanımı yapı betonlarında çoğunlukla 20 ile 50 MPa arasında kalır; çekme dayanımı ise yalnızca birkaç MPa'dır. Alüminyum alaşımlarında akma dayanımı alaşıma ve ısıl işleme göre yüz MPa'dan birkaç yüz MPa'ya kadar geniş bir aralığa yayılır. Hesabınız bu aralıkların çok dışında bir gerilme veriyorsa, ilk bakılacak yer birimlerdir.

## Poisson oranı

Çekilen bir çubuk boyca uzarken enine daralır. Enine birim şekil değiştirmenin boyuna olana oranının eksilisi Poisson oranıdır: ν = −ε_enine/ε_boyuna. Çelik için yaklaşık 0,3, alüminyum için 0,33, beton için 0,15 ile 0,25 arasında bir değer alınır. Kauçuk gibi hacmini hemen hemen koruyan malzemelerde 0,5'e yaklaşır. Örnek: boyuna birim uzaması 0,001 olan çelik bir çubuğun enine birim şekil değiştirmesi −0,0003'tür. Elastisite modülü, Poisson oranı ve kayma modülü G birbirine bağlıdır: G = E/[2(1+ν)]. Çelik için bu bağıntı yaklaşık 77–80 GPa verir.

## Sünek ve gevrek malzemeler

Çekme eğrisinin ne kadar uzadığına bakarak malzemeleri ikiye ayırırız. Çelik ve alüminyum sünektir: kopmadan önce büyük bir şekil değiştirme yapar, boyun verir, yük altında uzar ve çevresine uyarı verir. Çekme deneyinde çelik numune önce akar, sonra pekleşir, sonra incelir. Betonda böyle bir uyarı yoktur. Beton, dökme demir, cam ve taş gevrektir; çok küçük bir şekil değiştirmeden sonra aniden kırılırlar. Eğrileri doğrusala çok yakındır, akma platosu ve boyun vermeleri hemen hemen yoktur. Betonun çekme dayanımı basınç dayanımının onda biri mertebesindedir; dökme demir de benzer biçimde çekmede zayıf, basınçta güçlüdür.

Süneklik bir yapıyı güvenli kılan en değerli özelliklerden biridir. Sünek bir eleman aşırı yüklendiğinde önce şekil değiştirerek yükü başka elemanlara aktarır ve enerji yutar. Gevrek bir eleman ise hesaba yakın bir yükte önceden haber vermeden göçer. Betonarme, çeliğin çekmeyi sünek biçimde, betonun da basıncı taşımasına dayanır; tasarımda amaç, elemanın göçmesi gerekiyorsa çelik akarak göçmesini sağlamaktır.

## Güvenlik katsayısı

Bir elemanı malzemenin dayanımına kadar yüklemeyiz. Dayanımı, bir güvenlik katsayısına böleriz: σ_izin = σ_dayanım/n. Sünek malzemelerde dayanım olarak akma dayanımı, gevrek malzemelerde kopma ya da ezilme dayanımı alınır. Katsayının var olma nedeni, yüklerin tam bilinememesi, malzemenin her partide aynı çıkmaması, hesap modelinin gerçeği basitleştirmesi ve imalatta küçük hataların olabilmesidir. Gevrek malzemede katsayı genellikle büyük seçilir, çünkü göçme uyarısızdır. Yeni yönetmelikler tek bir katsayı yerine yükleri büyüten ve dayanımı küçülten ayrı katsayılar kullanır; fakat fikir aynıdır.

## Gerilme yığılması

Gerilmenin kesit boyunca düzgün dağıldığını varsayarız; bu varsayım delikler, çentikler, ani kesit değişimleri ve köşeler yakınında bozulur. Delik civarında kuvvet çizgileri deliğin kenarından geçmek zorunda kalır ve orada sıkışır. Geniş bir levhada küçük bir dairesel delik, delik kenarında gerilmeyi ortalamanın yaklaşık üç katına çıkarır. Buna gerilme yığılması denir. Yığılmanın şiddeti geçişin ne kadar keskin olduğuna bağlıdır: çentik ucunun ya da köşe yuvarlatmasının yarıçapı küçüldükçe artar. Geniş levhadaki küçük dairesel delikte ise delik büyüklüğünden bağımsız olarak üç civarında kalır.

Sünek malzemede, statik yük altında bu tepe değer önemli bir sakınca doğurmaz; yığılma bölgesi akar, gerilmeler komşu bölgelere dağılır. Gevrek malzemede ve tekrarlı yüklerde ise çatlak, yığılmanın olduğu yerde başlar. Çaresi basittir: köşeleri yuvarlamak, kesit geçişlerini yumuşatmak, mümkünse yüklü kesitlere delik açmamak.

Tekrarlı yükler yığılmayı daha da tehlikeli kılar. Gerilmesi akma dayanımının çok altında kalan bir eleman bile milyonlarca kez yüklenip boşaltılırsa yığılma noktasında küçük bir çatlak başlatabilir. Çatlak her yük tekrarında biraz ilerler ve eleman sonunda ani biçimde kırılır; buna yorulma denir. Köprü kirişlerinin bağlantıları, vinç yolları ve makine temelleri bu nedenle kaynak, delik ve kesit değişimlerinde ayrıca denetlenir.

## Eksenel yüklü çubuklar

Boyunca sabit bir N kuvveti taşıyan, kesit alanı A olan L boyundaki çubuğun uzaması Hooke yasasından çıkar: ε = σ/E = N/(E·A) ve ΔL = ε·L olduğundan

ΔL = N·L/(E·A).

Çarpım E·A, çubuğun eksenel rijitliğidir; büyüdükçe aynı yükte uzama küçülür. Çekme kuvveti çubuğu uzatır, basınç kuvveti ise kısaltır; aynı formülde yalnızca N'nin işareti değişir. Kısa ve kalın bir basınç çubuğunda kısalma, milimetrenin küçük bir kesri kadardır. Narin bir basınç çubuğunun asıl sorunu ise malzemesi ezilmeden önce eğilip yana kaçmasıdır; onu burkulma notunda göreceğiz.

Sıcaklık değişimi de kuvvet olmadan şekil değiştirme doğurur: ΔL = α·ΔT·L. Burada α doğrusal genleşme katsayısıdır. Yapı çeliği için yaklaşık 12·10⁻⁶ 1/°C, beton için 10·10⁻⁶ 1/°C, alüminyum için 23·10⁻⁶ 1/°C alınır. Boyu 10 m olan çelik bir çubuk 20 °C ısındığında 2,4 mm uzar. Çubuk serbestse gerilme doğmaz. İki ucu rijit biçimde tutulmuşsa uzama engellenir ve çubukta σ = E·α·ΔT gerilmesi oluşur; aynı örnekte 200.000·12·10⁻⁶·20 = 48 MPa basınç gerilmesi demektir. Köprülerde ve uzun yapılarda derz bırakılır; engellenmeyen uzama gerilme doğurmaz. Çelik ile betonun genleşme katsayılarının birbirine yakın olması da betonarmenin yıllarca birlikte çalışabilmesinin bir nedenidir; sıcaklık değiştiğinde ikisi kabaca aynı miktarda uzar ve birbirinden ayrılmaz.

Eksenel yük birden çok malzemeye aynı anda bindiğinde ortak şekil değiştirme kuralını kullanırız: birbirine bağlı malzemeler aynı birim kısalmayı yapar ve yükü E·A çarpımlarıyla orantılı paylaşır. 300 mm × 300 mm kesitli bir betonarme kolon düşünelim. Donatının toplam alanı 1.600 mm², betonun alanı 90.000 − 1.600 = 88.400 mm² olsun; E_beton = 30 GPa, E_çelik = 200 GPa alalım ve kolona 900 kN eksenel basınç gelsin. Ortak birim kısalma ε = N/(E_c·A_c + E_s·A_s) = 900.000/(30.000·88.400 + 200.000·1.600) ≈ 3,03·10⁻⁴ çıkar. Beton σ_c ≈ 9,1 MPa, çelik σ_s ≈ 60,6 MPa gerilme taşır; bunlar sırasıyla 803 kN ve 97 kN eder ve toplam 900 kN'u verir. Kolon 3 m boyundaysa 0,9 mm kısalır. Çelik, kesit alanının yalnızca yüzde 1,8'ini oluşturduğu hâlde yükün yaklaşık yüzde 11'ini taşır, çünkü betondan altı yedi kat rijittir. Uzun süreli yükte beton sünme yapar ve yükün bir kısmı yavaş yavaş çeliğe geçer.
