---
dal: betonarme
tur: ders-notu
baslik: Kolonlar, sargı donatısı ve deprem davranışı
dil: tr
---

# Kolonlar, sargı donatısı ve deprem davranışı

## Kolonun işi

Kolonlar, döşemelerden ve kirişlerden gelen yükleri kat kat toplayarak temele indirir. Zemin kattaki bir kolon, üstündeki bütün katların kendisine düşen payını taşır. Bu yüzden bir kolonun göçmesi, bir kirişin göçmesine benzemez. Kiriş çökerse hasar çoğu zaman o açıklıkla sınırlı kalır; kolon çökerse üstündeki bütün katlar desteksiz kalır. Kolonların tasarımı ve detaylandırılması bu nedenle kirişlerinkinden daha fazla özen ister.

Kolonu yalnızca eksenel basınç taşıyan bir eleman olarak düşünmek yanıltıcıdır. Kirişlerle birlikte çerçeve oluşturan bir kolonun uçlarına, kirişlerin dönmesinden doğan momentler aktarılır. Yükler hiçbir zaman tam ağırlık merkezinden etkimez. Deprem ya da rüzgâr gibi yatay yükler ise kolonlarda büyük momentler ve kesme kuvvetleri doğurur. Gerçek bir kolon, her zaman eksenel kuvvet ile eğilmenin birlikte etkisi altındadır.

## Eksenel yük taşıma gücü

En basit durumla, merkezî eksenel basınçla başlayalım. Kesit düzgün kısalır ve her noktasında aynı birim kısalma oluşur. Beton, yaklaşık 0,002 birim kısalmada en büyük gerilmesine ulaşır. B420C donatı da aşağı yukarı bu birim kısalmada akar. Yani kırılma anında beton ve çelik aynı anda kapasitelerine ulaşır ve taşıma gücü iki katkının toplamıdır: N0 = 0,85·fcd·(Ac − Ast) + fyd·Ast. Burada Ac brüt kesit alanı, Ast boyuna donatının toplam alanıdır.

Bu formül, kolonun yükünün büyük bölümünü betonun taşıdığını gösterir. C30 betonlu ve boyuna donatı oranı yüzde bir olan bir kolonda eksenel taşıma gücünün ancak yüzde on sekizi kadarını donatı sağlar. Yine de boyuna donatı vazgeçilmezdir. Momentlerden doğan çekmeyi karşılar, sünmeyle betondan aktarılan yükü üstlenir ve etriyelerle birlikte betonu saran kafesin iskeletini oluşturur. Türk yönetmelikleri kolonlarda boyuna donatı oranının yüzde birden az olmamasını ister. Bir üst sınır da vardır, çünkü çok sık yerleştirilmiş çubukların arasından beton geçemez ve bindirmeli eklerin bulunduğu kesitlerde donatı yığılır.

## Eksenel kuvvet ve eğilme: etkileşim diyagramı

Kesiti ve donatısı belli bir kolonun taşıyabileceği eksenel kuvvet ile moment birbirinden bağımsız değildir. Aynı anda etkiyen N ve M çiftlerinden kesiti kırılmaya götürenler, bir eğri üzerinde dizilir. Bu eğriye etkileşim diyagramı denir; Türkçe kaynaklarda karşılıklı etki diyagramı adı da kullanılır. Diyagramı çizmek için tarafsız eksenin derinliğini adım adım değiştiririz. Her derinlik için en üst lifte birim kısalmayı 0,003 alır, donatılardaki birim şekil değiştirmeleri ve gerilmeleri bulur, sonra kesitteki kuvvetlerin bileşkesini ve momentini hesaplarız. Her derinlik, eğri üzerinde bir nokta verir.

Eğrinin üzerinde dört nokta öne çıkar. En üstteki nokta saf eksenel basınçtır. En alttaki nokta saf eksenel çekmedir; orada yükü yalnızca donatı taşır. Moment ekseninin kesildiği nokta saf eğilmedir; kolon bu durumda bir kiriş gibi davranır. Dördüncüsü dengeli noktadır: en üst lifteki beton ezilirken çekme donatısı tam akma sınırındadır. Diyagramdaki en büyük moment kapasitesi bu noktanın yakınında elde edilir.

Dengeli noktanın üstündeki bölgede eksenel kuvvet büyüktür, tarafsız eksen derindedir ve kesit, çekme donatısı akmadan betonun ezilmesiyle kırılır. Bu bölgede eksenel kuvvet arttıkça kolonun taşıyabileceği moment azalır. Dengeli noktanın altında ise önce donatı akar. İlginç olan, bu bölgede eksenel basıncın moment kapasitesini artırmasıdır. Basınç kuvveti, donatıdaki çekmenin bir bölümünü dengeler ve kesit bir tür öngerilme almış gibi davranır. Bu, tasarımcı için bir uyarıdır: deprem altında bir kolondaki eksenel kuvvet azaldığında, örneğin bir çerçevenin çekme tarafında kalan kenar kolonda, moment kapasitesi de düşer. Bu nedenle kolonlar yalnızca en büyük eksenel kuvvetle değil, en küçük eksenel kuvveti veren yük birleşimiyle de denetlenir.

Hesap momenti ve hesap eksenel kuvvetinden oluşan nokta eğrinin içinde kalıyorsa kesit yeterlidir. Uygulamada eğriler, n = N/(Ac·fcd) ve m = M/(Ac·h·fcd) gibi boyutsuz büyüklüklerle çizilir. Böylece aynı abak, aynı donatı düzenine sahip farklı boyutlu kesitler için kullanılabilir. Köşe kolonlarında iki doğrultuda moment birlikte etkir; bu eğik eğilme durumunda diyagram bir yüzeye dönüşür ve hesap biraz daha uzar.

Etkileşim diyagramının üst bölgesi, süneklik bakımından da tehlikelidir. Eksenel kuvveti çok yüksek bir kolon, eğildiğinde donatısı akmadan ezilir. Deprem yönetmelikleri bu nedenle kolonun eksenel kuvvetinin, kesit alanı ile beton dayanımının çarpımına oranını sınırlar. Bu sınır, kolon boyutlarını çoğu zaman daha ilk tasarım adımında tek başına belirler.

## Narinlik ve ikinci mertebe etkileri

Kısa ve kalın bir kolon, kesiti kapasitesine ulaştığında kırılır. Uzun ve ince bir kolonda ise başka bir durum ortaya çıkar. Yük altında kolon yanal olarak biraz şekil değiştirir. Eksenel kuvvet, bu yanal yerdeğiştirmeyle çarpılarak ek bir moment doğurur. Ek moment yerdeğiştirmeyi, artan yerdeğiştirme de momenti büyütür. Bu etkilere ikinci mertebe etkileri denir, çünkü denge şekil değiştirmiş geometri üzerinde kurulmaktadır.

Bir kolonun bu etkilere ne kadar açık olduğunu narinlik oranı gösterir: λ = ℓk/i. Burada ℓk burkulma boyu, i ise atalet yarıçapıdır; dikdörtgen kesitlerde i yaklaşık 0,3h alınır. Burkulma boyu, kolonun uçlarının ne kadar tutulduğuna bağlıdır. Rijit kirişlere bağlanan ve katı yanal olarak ötelenemeyen bir kolonun burkulma boyu, kat yüksekliğinden kısadır. Ötelenmesi önlenmemiş bir çerçevede ise kat yüksekliğini aşabilir. Perdeli sistemler bu yüzden kolonların narinlik sorununu büyük ölçüde hafifletir.

Olağan binalardaki kolonların çoğu, ikinci mertebe etkilerinin ihmal edilebileceği kadar kısadır. Narinlik belli bir sınırı aştığında ise hesap momenti bir büyütme katsayısıyla çarpılır. Bu katsayının kuramsal yapısı öğreticidir: β = Cm/(1 − Nd/Nk). Yönetmelikler paydadaki Nd'yi ayrıca bir güvenlik çarpanıyla büyütür. Nk, kolonun kritik burkulma yüküdür; Cm ise momentin kolon boyunca dağılımını yansıtan bir katsayıdır. Nd, Nk'ye yaklaştıkça payda sıfıra yaklaşır ve büyütme sınırsız artar. Kritik yükün hesabında betonun çatlaması ve sünmesi nedeniyle azalan rijitlik hesaba katılır; elastik bir çubuğun rijitliğiyle hesap yapmak, kolonu olduğundan güçlü gösterir.

## Sargı donatısı

Bir beton silindirini eksenel olarak sıkıştırdığımızda yalnızca kısalmaz, yanlara doğru da genişler. Dayanımına yaklaştıkça içinde mikro çatlaklar çoğalır ve yanal genişleme hızlanır. Bu genişlemeyi engellediğimizi düşünelim. Beton artık üç eksenli basınç altındadır. Çatlakların açılması zorlaşır, dayanım artar ve daha önemlisi beton, gerilmesini kaybetmeden çok daha büyük birim kısalmalara ulaşabilir.

Sargı donatısının işi budur. Kolonun çevresine sık aralıklarla yerleştirilen kapalı etriyeler ve çirozlar, çekirdek betonun yanal genişlemesini sınırlar. Bu sargı pasif bir sargıdır: etriyeler, beton genişlemeye başlayana kadar neredeyse hiç gerilme taşımaz. Sargısız beton, yaklaşık 0,003–0,004 birim kısalmada ezilir. İyi sarılmış bir çekirdek bunun birkaç katına dayanabilir. Paspayı betonu ise sargının dışında kaldığı için büyük şekil değiştirmelerde dökülür; deprem sonrası kolonlarda görülen kabuk atması bu yüzden oluşur.

Sargının etkinliği geometriye bağlıdır. Dairesel kesitlerde spiral donatı çekirdeğe her noktada eşit basınç uygular ve en verimli sargıyı sağlar. Dikdörtgen etriyeler ise betona asıl köşelerde ve boyuna çubukların tutulduğu noktalarda etkir. Bu noktalar arasında etriye kolu dışa doğru eğilir; sargı basıncı kemer gibi bir yolla aktarılır ve tutulan iki nokta arasında sargısız kalan bir bölge oluşur. Aynı durum düşey doğrultuda, iki etriye arasında da geçerlidir. Bu yüzden etriye aralığını sıklaştırmak ve uzun kenarlardaki ara çubukları çirozlarla tutmak, sargıyı doğrudan güçlendirir.

Etriyenin uçlarının nasıl bükülüp bitirildiği de aralığı kadar önemlidir. Kancaları 135 derece bükülüp çekirdek betonun içine uzatılan bir etriye, paspayı döküldükten sonra da yerinde kalır. Kancası 90 derece olan bir etriye ise paspayı döküldüğü anda açılır ve kolonu sarmayı bırakır. Sargı ortadan kalkınca boyuna çubuklar burkulur, çekirdek beton dağılır ve kolon hızla taşıma gücünü yitirir. Depremlerden sonra yapılan hasar incelemeleri bu sıralamayı defalarca belgelemiştir.

Etriyeler bir işi daha üstlenir: kesme kuvvetini taşırlar. Kolon uçlarında, deprem sırasında momentlerin en büyük olduğu bölgede betonun kesmeye katkısı da azalır; bu yüzden sargı ve kesme gereksinimi aynı yerde toplanır. Yönetmelikler bu nedenle kolonun alt ve üst uçlarında, kesit boyutuna ve kolonun serbest yüksekliğine bağlı bir uzunluk boyunca etriyelerin sıklaştırılmasını ister. Bu bölgeye sarılma bölgesi denir. Kolon ile kirişin birleştiği düğüm noktasında da etriyeler kesilmeden sürdürülür; birleşim bölgesindeki etriye eksikliği, eski binalarda sık rastlanan bir kusurdur.

## Kolonun plandaki yeri ve yönü

Dikdörtgen bir kolonun iki doğrultudaki rijitliği aynı değildir. 30 × 60 cm boyutlarındaki bir kolonun uzun kenarı doğrultusundaki atalet momenti, kısa kenarı doğrultusundakinin dört katıdır. Bir binadaki kolonların hepsi aynı yöne bakarsa bina bir doğrultuda rijit, öteki doğrultuda yumuşak olur. Bu yüzden tasarımcılar kolonları planda iki doğrultuya dengeli dağıtmaya çalışır, perdeleri de iki doğrultuda düzenler.

Kolonların ve perdelerin plandaki yerleşimi binanın burulma davranışını da belirler. Rijit elemanlar planın bir köşesinde toplanırsa kat kütlesinin merkezi ile rijitlik merkezi birbirinden uzaklaşır ve bina deprem sırasında dönmeye zorlanır. Bu dönme en çok, rijitlik merkezinden en uzakta kalan kenar kolonlarını zorlar. Kolonların yerini ve yönünü mimari planın ilk eskizinde düşünmek, sonradan yapılacak ayrıntılı hesaplardan daha fazla fark yaratır.

## Deprem davranışı ve süneklik

Şiddetli bir depremin yapıya uyguladığı kuvvetler, binayı elastik kalacak biçimde tasarlamayı ekonomik olmaktan çıkarır. Yönetmelikler bu yüzden binaları elastik istemden çok daha küçük kuvvetlere göre tasarlatır ve aradaki farkın sünek davranışla karşılanmasını bekler. Sünek bir eleman, akma sınırını aştıktan sonra taşıma gücünü önemli ölçüde kaybetmeden büyük şekil değiştirmeler yapabilir. Deprem enerjisi, bu plastik şekil değiştirmelerle tüketilir.

Süneklik kendiliğinden ortaya çıkmaz; ayrıntılarla kazanılır. Eğilmede az donatılı kesitler, iyi sarılmış uç bölgeler, yeterli kenetlenme ve bindirme boyları, eklerin plastik mafsal bölgelerinden uzağa alınması bu ayrıntıların başlıcalarıdır. Bunun yanında gevrek kırılma biçimlerinin önlenmesi gerekir: kesme kırılması, aderans çözülmesi ve yüksek eksenel yük altında betonun ezilmesi.

Bu düşünce, kapasite tasarımı adı verilen yaklaşıma götürür. Tasarımcı, plastik mafsalların nerede oluşacağını kendisi seçer ve bu bölgeleri sünek davranacak biçimde düzenler. Diğer bütün elemanlar ve kırılma biçimleri, o mafsalların aktarabileceği kuvvetlerden daha güçlü yapılır. Örneğin bir kolonun kesme tasarımı, analizden çıkan kesme kuvvetine göre değil, kolon uçlarının moment kapasitelerinden hesaplanan kesme kuvvetine göre yapılır. Donatının gerçek akma dayanımı çoğu zaman karakteristik değerden yüksek olduğu ve çelik pekleştiği için bu momentler bir artırma katsayısıyla büyütülür. Böylece eğilmede akma, kesme kırılmasından önce gelir.

## Güçlü kolon–zayıf kiriş

Bir çerçevede plastik mafsallar ya kirişlerde ya da kolonlarda oluşur. Mafsallar kiriş uçlarında oluşursa, mekanizma binanın birçok katına yayılır; enerji çok sayıda mafsalda tüketilir ve kolonlar düşey yükleri taşımayı sürdürür. Mafsallar bir katın kolonlarının alt ve üst uçlarında oluşursa, bütün şekil değiştirme o katta toplanır. Bu kat mekanizması, tek bir katın çökmesiyle sonuçlanabilir.

Güçlü kolon–zayıf kiriş ilkesi ilk durumu güvenceye almayı amaçlar. Her düğüm noktasında, oraya bağlanan kolonların moment kapasitelerinin toplamının, kirişlerin moment kapasitelerinin toplamından belirli bir oranda büyük olması istenir. Bu denetimde döşemenin katkısı da hesaba katılmalıdır. Kirişle birlikte dökülen döşemenin donatısı, mesnette kirişin üst donatısına eklenir ve kirişi tasarımcının düşündüğünden daha güçlü yapar. Derin kirişler ve küçük kesitli kolonlarla kurulmuş bir çerçevede bu sıralama kolayca tersine döner.

## Kısa kolon

İki kolonun arasına, kolonlara bitişik, kısmi yükseklikte bir dolgu duvar örüldüğünü düşünelim. Duvar, kolonların alt bölümünü yanal olarak tutar ve kolonların serbest yüksekliği, örneğin bir bant pencerenin yüksekliğine iner. Kolonun kesme kuvveti, uç momentlerinin toplamının serbest yüksekliğe bölünmesiyle bulunur. Uç momentleri kolonun eğilme kapasitesiyle sınırlıdır ve değişmez; serbest yükseklik yarıya inerse kesme kuvveti iki katına çıkar. Eğilmede sünek davranması beklenen kolon, bu kez kesmede gevrek biçimde, çapraz X çatlaklarıyla kırılır.

Kısa kolon etkisi yalnızca bant pencerelerle oluşmaz. Merdiven sahanlığı kirişleri, asma katlar ve eğimli arazide bodrum katın bir yüzünün toprağa gömülmesi de aynı sonucu doğurur. Çözüm, ya dolgu duvarı kolondan bir derzle ayırarak kolonun tüm yüksekliği boyunca serbestçe şekil değiştirmesine izin vermek ya da kolonu kısa boyuna göre doğan kesme kuvvetine göre tasarlamak ve tüm yüksekliği boyunca sık etriyelerle sarmaktır.

## Yumuşak ve zayıf kat

Yumuşak kat, yanal rijitliği üstündeki katlarınkinden belirgin biçimde düşük olan kattır. Tipik örnek, zemin katı geniş vitrinli dükkânlara ayrılmış, kat yüksekliği büyük tutulmuş ve dolgu duvarları kaldırılmış bir konut binasıdır. Üst katlarda bölme duvarları sistemi rijitleştirirken zemin kat açıkta kalır. Deprem sırasında yerdeğiştirmenin büyük bölümü bu katta toplanır ve zemin kat kolonları hem en büyük eksenel yükü hem en büyük şekil değiştirmeyi aynı anda taşımak zorunda kalır.

Zayıf kat ise yanal dayanımı üstündekilerden düşük olan kattır; iki kusur çoğu zaman birlikte görülür. Zemin kattaki bir dükkânda bir kolonun ya da perdenin izinsiz kaldırılması bu durumu ağırlaştırır. Yumuşak kat sorunu, kolon kesitlerini büyütmek, zemin katta perde duvarlar eklemek ya da katlar arasındaki rijitlik farkını mimari tasarım aşamasında azaltmakla çözülür. Bu tür bir binanın deprem davranışı, kolonların tek tek ne kadar iyi hesaplandığından çok, taşıyıcı sistemin bütününün ne kadar düzenli olduğuyla belirlenir.
