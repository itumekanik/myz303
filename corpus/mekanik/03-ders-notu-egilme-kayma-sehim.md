---
dal: mekanik
tur: ders-notu
baslik: Kirişlerde eğilme ve kayma gerilmeleri, sehim
dil: tr
---

# Kirişlerde eğilme ve kayma gerilmeleri, sehim

Kiriş, yükü eksenine dik doğrultuda taşıyan çubuktur. Üzerine yük binince mesnetlerine doğru iletir; bu sırada her kesitinde bir eğilme momenti ve bir kesme kuvveti doğar, kiriş de aşağı doğru eğilir. Kesme kuvveti kN, eğilme momenti kN·m ile verilir. Mühendisin sorusu üç parçalıdır: bu moment kesitte ne kadar gerilme yaratır, kesme kuvveti ne kadar kayma gerilmesi yaratır ve kiriş ne kadar sarkar? Cevaplar kesitin geometrisine bağlıdır; o hâlde önce kesit tesirlerinin birbirine nasıl bağlandığına, sonra alan atalet momentine bakıyoruz.

## Moment ve kesme kuvveti

Kirişin bir kesitindeki kesme kuvveti, o kesitin bir yanında kalan düşey kuvvetlerin toplamıdır; eğilme momenti ise aynı kuvvetlerin kesite göre momentlerinin toplamıdır. İkisi arasında basit bir ilişki vardır: kesme kuvveti, eğilme momenti diyagramının eğimine eşittir. Bunun sonucu şudur: eğilme momenti, kesme kuvvetinin sıfırdan geçtiği kesitte en büyük değerini alır. Düzgün yayılı q yükü taşıyan, L açıklıklı basit kirişte kesme kuvveti mesnetlerde ±q·L/2'dir ve ortada sıfıra iner; eğilme momenti de orada M = q·L²/8 ile zirve yapar. Ortasında P tekil yükü olan basit kirişte kesme kuvveti açıklığın her yarısında P/2'dir, moment ortada P·L/4 olur. Ucunda P yükü taşıyan konsolda kesme kuvveti boyunca P'dir; moment ise ankastre uçta P·L değerine ulaşır. Mesnette kesme kuvveti en büyük, eğilme momenti çoğu kez sıfırdır; açıklığın ortasında durum tersine döner. İki gerilmenin belirleyici kesitleri genellikle farklı yerlerdedir.

## Alan atalet momenti

Bir kesitin alan atalet momenti, kesit alanının bir eksene olan uzaklığının karesiyle ağırlıklandırılmış toplamıdır: I = ∫y²·dA. Birimi mm⁴ ya da cm⁴'tür. Eksenden uzaktaki parçalar I'ya, uzaklıklarının karesiyle katkı yapar. Dolayısıyla I, kesitin eğilmeye karşı gösterdiği direncin geometrik ölçüsüdür. Eğilme ekseni, kesitin ağırlık merkezinden geçer.

Dikdörtgen kesitte b genişlik, h yükseklik olmak üzere I = b·h³/12'dir. Yükseklik küpü ile girdiği için etkisi çok büyüktür. Kesit boyutları 100 mm × 200 mm olan bir kiriş ayakta durursa I = 100·200³/12 ≈ 6,67·10⁷ mm⁴ olur. Aynı kesiti yan yatırırsak I = 200·100³/12 ≈ 1,67·10⁷ mm⁴ bulunur, yani dörtte birine iner. Tahta kirişler bu nedenle hep ayakta kullanılır; döşeme tahtaları ise yürüme yüzeyi oluşturmak için yatık döşenir ve sık aralıklı kirişlere oturur. Dairesel kesitte I = π·d⁴/64'tür.

Kesit birkaç parçadan oluşuyorsa her parçanın kendi merkezinden geçen atalet momentini hesaplar, sonra Steiner teoremiyle ortak eksene taşırız. Teorem şunu söyler: bir parçanın, kendi ağırlık merkezinden geçen eksene paralel başka bir eksene göre atalet momenti I = I₀ + A·d²'dir. Burada I₀ parçanın kendi ağırlık merkezi eksenine göre atalet momenti, A alanı, d iki eksen arasındaki uzaklıktır. Örneğin geniş bir başlık ile ince bir gövdeden oluşan kesitte başlığın I₀'ı küçüktür; asıl katkı A·d² terimiyle, başlığın tarafsız eksene uzaklığından gelir.

## Tarafsız eksen ve eğilme gerilmesi

Kiriş aşağı doğru eğildiğinde alt lifleri uzar, üst lifleri kısalır. Uzamayla kısalma arasında boyu hiç değişmeyen bir lif katmanı bulunur. Bu katmanın kesitle kesiştiği doğruya tarafsız eksen denir. Elastik davranışta, kesit tek malzemeden oluşuyorsa ve eksenel kuvvet yoksa tarafsız eksen kesitin ağırlık merkezinden geçer. Kesitlerin eğilmeden sonra da düzlem kaldığını kabul edersek, birim uzamanın tarafsız eksenden uzaklıkla doğrusal arttığını görürüz. Hooke yasası gereği gerilme de doğrusal artar:

σ = M·y/I

Burada M o kesitteki eğilme momenti, y gerilmesini aradığımız noktanın tarafsız eksene uzaklığı, I de atalet momentidir. Tarafsız eksende gerilme sıfırdır; en büyük değere kesitin en uzak lifinde, y = c olduğunda ulaşır: σmax = M·c/I. I/c oranına kesit modülü denir ve W ile gösterilir; böylece σmax = M/W olur. Dikdörtgen kesitte W = b·h²/6'dır. Yukarıdaki 100 × 200 mm'lik kesit için W ≈ 6,67·10⁵ mm³ bulunur; M = 10 kN·m moment taşıyan bu kirişte lifin gerilmesi 10·10⁶/6,67·10⁵ = 15 MPa olur.

Bu formülün arkasında birkaç kabul yatar: malzeme Hooke yasasına uyar, kesit düzlemi eğilmeden sonra da düzlem kalır, kiriş boyuna göre yeterince incedir; yani açıklığı yüksekliğinin birkaç katından fazladır. Açıklığı yüksekliğine yakın kısa ve derin kirişlerde gerilme dağılışı doğrusal olmaz ve formül kaba bir sonuç verir. Malzeme akmaya ya da çatlamaya başladığında Hooke yasasının geçerliliği de biter; betonarme kirişin çatlamış kesiti ayrıca ele alınır.

Aynı formül tasarımda ters yönde çalışır. Taşınacak en büyük moment M ile malzemenin izin verilen gerilmesi biliniyorsa gereken kesit modülü W ≥ M/σ_izin bağıntısından çıkar. Örneğin M = 36 kN·m ve σ_izin = 160 MPa ise W ≥ 36·10⁶/160 = 225.000 mm³ = 225 cm³ gerekir; bu değeri sağlayan en hafif profili tablodan seçeriz. Kesit tarafsız eksene göre simetrik değilse, örneğin T biçimindeyse, üst ve alt lifin uzaklıkları farklıdır ve iki ayrı kesit modülü bulunur; gerilme uzaklığın büyük olduğu lifte daha yüksektir.

Pozitif momentte kirişin altı çekme, üstü basınç gerilmesi altındadır. Bu bilgi malzeme seçimini belirler. Betonun çekme dayanımı çok düşük ve davranışı gevrek olduğu için betonarme kirişte çekme bölgesine, yani çoğu kez kirişin altına çelik donatı konur; çatlak oluşunca çelik çekmeyi sünek bir biçimde taşımaya devam eder. Ahşap ve çelik kirişlerde ise iki yüzün de dayanımı kullanılabilir.

## Kesit şekli ve I kesitin verimi

Eğilme gerilmesi tarafsız eksende sıfırdır; kesitin ortasındaki malzeme eğilmeye pek katkı yapmaz. Daha verimli bir kesit için malzemeyi uçlara, tarafsız eksenden uzağa taşırız. I kesit tam olarak bunu yapar: alanının büyük kısmı üstteki ve alttaki başlıklardadır, aralarında ince bir gövde bulunur. Aynı alan ve aynı yükseklikte bir dikdörtgenle karşılaştırıldığında I kesit, oranlarına göre yaklaşık iki katı bir atalet momentine ulaşır; malzemenin tamamı uçlarda toplanabilseydi bu oran en çok üç olurdu. Yani aynı moment, çok daha az malzemeyle taşınır.

Başlıklar eğilme gerilmesini, gövde ise büyük ölçüde kayma gerilmesini taşır. Çelik profillerin I biçiminde üretilmesinin sebebi bu iş bölümüdür. Kutu kesit ya da içi boş dikdörtgen de aynı fikre dayanır; ayrıca burulmaya karşı da dirençlidir.

## Liflerin uzaması ve kısalması

Eğilmeyi liflerin şekil değiştirmesi olarak da okuyabiliriz. Pozitif momentte çekme tarafındaki alt lifler uzama, basınç tarafındaki üst lifler kısalma yapar. Birim şekil değiştirme tarafsız eksenden uzaklıkla doğrusal değiştiği için en çok uzama alt liftedir, en çok kısalma üst liftedir. Eğriliği, uç liflerin birim şekil değiştirmesinin kesit yarı yüksekliğine bölünmesiyle buluruz: κ = ε/c. Kirişi daha çok büktüğümüzde uç liflerin uzaması ve kısalması büyür ve malzeme sonunda akma ya da çatlama sınırına ulaşır. Beton, çekme tarafında on binde bir mertebesinde (yaklaşık 0,0001) bir uzamayla çatlar; çelik ise binde bir ile iki arasında bir uzamaya kadar elastik kalır. Aynı eğriliğe iki malzemenin verdiği tepki bu kadar farklıdır.

## Kayma gerilmesinin dağılışı

Kirişte kesme kuvveti V olan bir kesitte kayma gerilmesi

τ = V·Q/(I·b)

formülüyle bulunur. Burada Q, gerilmesini aradığımız seviyenin bir yanında kalan alanın tarafsız eksene göre statik momentidir; b ise o seviyedeki kesit genişliğidir. Q, alt ve üst liflerde sıfırdır ve tarafsız eksende en büyük değerine ulaşır. Dikdörtgen kesitte dağılış paraboliktir; en dış liflerde τ sıfırdır, tarafsız eksende en büyüktür ve ortalama V/A değerinin bir buçuk katıdır: τmax = 1,5·V/A.

Eğilme gerilmesi ile kayma gerilmesi kesitte ters biçimde dağılır: eğilme tarafsız eksende sıfırdır, kayma orada en büyüktür. Dikdörtgen kesitte iki gerilmenin birlikte en büyük olduğu bir nokta yoktur. Çoğu kirişte eğilme gerilmesi belirleyicidir. Kayma gerilmesi, açıklığı kısa ve yükü büyük kirişlerde, ahşapta ve ince gövdeli profillerde de denetlenir; ahşap lif doğrultusunda kaymaya karşı zayıftır. I kesitte gövdenin ortalama kayma gerilmesi V/(gövde alanı) biçiminde hesaplanır ve en büyük değerden çok fazla farklı olmaz.

Kayma gerilmesi formülü yalnızca kirişin kendi malzemesinde değil, birleşik kesitlerde birleştirme elemanlarında da kullanılır. Çivi, bulon ya da kaynakla birbirine bağlanmış iki ahşap parçayı ya da çelik levhaları düşünün: parçalar arasında kiriş boyunun her metresinde V·Q/I kadar bir kuvvet iletilmesi gerekir ve birleştirme elemanlarının aralığı bu değerden çıkar. Bağlantı yetersizse parçalar birbirinin üzerinden kayar; kiriş tek bir bütün gibi değil, üst üste konmuş ince parçalar gibi eğilir. Atalet momenti böylece birkaç kat küçülür ve sehim belirgin biçimde artar.

## Sehim

Yük altında kirişin ekseni düz bir doğru olarak kalmaz, bir eğriye dönüşür. Bu eğriye elastik eğri denir. Eğrinin herhangi bir noktasında düşey yer değiştirme sehimdir; eğrinin eğimi ise kesitin dönme açısını verir. Elastik eğrinin eğriliği, eğilme momenti ile doğru orantılı, eğilme rijitliği EI ile ters orantılıdır: EI·y″ = M. Momentin x boyunca değişimini bilirsek denklemi iki kez integre ederek eğimi ve sehimi buluruz. Sabitleri mesnet koşullarından çıkarırız: mesnette sehim sıfırdır, ankastre uçta hem sehim hem dönme sıfırdır.

Sık gerekli olan dört durumun sonuçları ezberlenmeyi hak eder. Açıklığı L olan basit kirişte düzgün yayılı q yükü altında orta noktadaki sehim 5·q·L⁴/(384·E·I), açıklık ortasındaki P tekil yükü altında P·L³/(48·E·I)'dir. Ankastre mesnetli konsol kirişin ucunda P yükü varsa uç sehimi P·L³/(3·E·I), konsol boyunca düzgün yayılı q yükü varsa q·L⁴/(8·E·I) olur. Konsolun uçta P yükünden doğan dönmesi P·L²/(2·E·I)'dır. Birden fazla yük varsa, malzeme elastik kaldığı sürece sehimler toplanır.

Bu formüller kirişi tasarlayan kişiye üç şey öğretir. Birincisi, yük iki katına çıkarsa sehim de iki katına çıkar; ilişki doğrusaldır. İkincisi, açıklık iki katına çıktığında sehim, tekil yükte sekiz, yayılı yükte on altı kat artar: açıklık sehimi, yükten çok daha hızlı büyütür. Üçüncüsü, kesit yüksekliğini iki katına çıkarmak I'yı sekiz katına çıkarır ve sehimi sekizde bire düşürür. Sehimi azaltmanın en kolay yolu kirişi derinleştirmektir.

Bir örnek: açıklığı 6 m olan çelik bir basit kirişte hizmet yükü q = 10 kN/m, atalet momenti I = 1,0·10⁸ mm⁴ (10.000 cm⁴) ve E = 200 GPa olsun. Birimleri uyumlu tutmak için q = 10 N/mm, L = 6.000 mm yazarız: δ = 5·10·6.000⁴/(384·200.000·1,0·10⁸) ≈ 8,4 mm bulunur. Bu, açıklığın yaklaşık 711'de biri kadar bir sehimdir. Aynı kirişteki en büyük eğilme momenti q·L²/8 = 45 kN·m'dir. Sehim hesabında en sık yapılan hata, kuvveti kN, uzunluğu mm, E'yi MPa ile karıştırmaktır; hesabın başında hepsini N ve mm'ye çevirmek bu hatayı önler.

Sehim, kirişin kırılmasından önce sorun çıkarır. Aşırı sarkan bir kiriş tavan sıvasını çatlatır, taşıdığı duvara hasar verir, döşemenin titreşimini artırır ve kullanıcıda güvensizlik duygusu yaratır. Yönetmelikler ve şartnameler sehimi, kullanım türüne bağlı olarak açıklığın belli bir kesriyle sınırlar. Betonarme kirişlerde sürekli yük altında sehim, betonun sünmesi nedeniyle zamanla artar; hesapta bunun için ayrı bir payın bırakılması gerekir. Konsollarda ucun sarkması ayrıca denetlenir; ankastre bağlantı beklenenden fazla dönerse konsolun ucu hesaplanandan daha çok aşağı iner.

Sehim kadar kirişin uçlarındaki dönme de bağlantıyı etkiler. Basit mesnetli kirişin ucu serbestçe döner ve mesnette moment taşınmaz. Kiriş bir kolona ankastre bağlanırsa uçtaki dönme engellenir, engelleyen şey ise bağlantıda doğan momenttir. Yani mesnetteki moment ile ucun dönmesi birbirinin karşılığıdır: biri arttıkça öteki azalır.

Kirişin mesnetlenme biçimi sehimi büyük ölçüde değiştirir. Aynı açıklık ve aynı düzgün yük altında, basit kirişin orta noktasındaki sehim 5·q·L⁴/(384·E·I) iken iki ucu ankastre bir kirişte q·L⁴/(384·E·I) olur; yani beşte birine iner. Birden çok açıklığı kapsayan sürekli kirişlerde de sehim, basit kirişe göre belirgin biçimde küçüktür, çünkü iç mesnetlerde doğan momentler açıklık ortasındaki momenti azaltır. Bu üstünlüğün bedeli, mesnet tepkilerinin ve momentlerin yalnızca denge denklemleriyle bulunamamasıdır; hesap için kirişin şekil değiştirmesine de bakmak gerekir.

Sehim denetimi sırasında bir noktayı daha aklınızda tutun. Eğilme momenti ile kesme kuvveti kirişte aynı anda bulunduğu için kayma da kirişi biraz daha eğer. Ancak açıklığı yüksekliğinin on katından fazla olan kirişlerde kayma gerilmesinin sehime katkısı yüzde birkaçı geçmez; elastik eğri hesabında yalnızca eğilmeyi hesaba katmak çoğu kirişte yeterlidir.
