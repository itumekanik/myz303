---
dal: deprem
tur: ders-notu
baslik: Tepki spektrumu ve deprem yükü
dil: tr
---

# Tepki spektrumu ve deprem yükü

Bir ivme kaydı, yapıyı sallayan şeyin ayrıntılı tarifidir ama bir mühendis için fazla ayrıntılıdır: üç bin sayı, hangi kolonun ne kadar zorlanacağını söylemez. Tepki spektrumu bu kaydı, sönüm oranı sabit tutulduğunda yapının tek bir özelliğine, doğal periyoduna göre okunabilen bir eğriye indirger. Bu notta spektrumun nasıl elde edildiğini, tasarımda nasıl kullanıldığını, zeminin onu nasıl değiştirdiğini ve spektrumdan taban kesme kuvvetine ve kat ötelemelerine nasıl geçildiğini görüyoruz.

## Bir kaydın spektrumu

Aynı sönüm oranına sahip, ama farklı doğal periyotlu birçok tek serbestlik dereceli sistem düşünelim; yüzlerce kutu, her biri farklı sertlikte bir yayın ucunda. Hepsini aynı zemin hareketiyle sallıyoruz. Her sistem için kayıt boyunca ulaşılan en büyük bağıl yer değiştirmeyi, hızı ya da ivmeyi not ediyoruz. Bu değerleri sistemin periyoduna göre çizdiğimizde spektrum elde edilir. En büyük mutlak ivmeyi çizersek ivme spektrumu (spektral ivme, Sa), en büyük bağıl ötelemeyi çizersek yer değiştirme spektrumu (Sd) çıkar. Sönüm oranı geleneksel olarak %5 alınır.

Spektrumun uçları fiziksel olarak okunabilir. Periyodu sıfıra giden çok rijit bir sistem zemine yapışık hareket eder; Sa(0) en büyük yer ivmesine eşittir. Periyodu çok uzun bir sistemde ise kütle yerinde kalmaya çalışır ve zemin altından kayıp gider; bu durumda Sd, zeminin kendi en büyük yer değiştirmesine yaklaşır. İkisinin arasında, yapının periyodu zemin hareketindeki güçlü periyotlara denk geldiğinde tepki büyür: spektrumun tepeleri, rezonansın haritasıdır.

İvme ile yer değiştirme spektrumu birbirine bağlanır. Harmonik bir titreşimde ivme, yer değiştirmenin ω² katıdır, yani Sd = Sa/ω² = Sa·T²/(4π²). Örneğin Sa = 0,45 g = 4,41 m/s² olan T = 1,0 s'lik bir sistemde Sd = 4,41/39,5 = 0,112 m, yani yaklaşık 112 mm bulunur; T = 0,5 s'de ve Sa = 0,90 g = 8,83 m/s² iken Sd yalnızca yaklaşık 56 mm'dir. İvme kısa periyotta yüksek, yer değiştirme uzun periyotta yüksektir. Bu karşıtlık, rijit alçak yapıların neden ivmeden, esnek yüksek yapıların neden ötelemeden zorlandığını açıklar.

Spektrum, yapının hangi niceliğe duyarlı olduğunu da gösterir. Çok kısa periyotlu sistemler ivmeye duyarlıdır; bu bölgede kuvvet, kütle ile spektral ivmenin çarpımı olarak okunur. Orta periyotlarda tepkiyi hız yönlendirir. Uzun periyotlarda ise, yukarıda gördüğümüz gibi, tepkiyi zeminin yer değiştirmesi belirler. Bu üç bölge, farklı yapıların neden farklı ölçütlerle tasarlandığını açıklar: alçak bir yapıda belirleyici olan kuvvet, yüksek bir yapıda öteleme olur.

Bir kaydın spektrumu zikzaklıdır. Aynı büyüklük ve enerjiyle oluşan iki depremin spektrumları da, mesafe ve zemin farklıysa birbirine benzemez. Tepe ve çukurlar o kayda özgüdür; gelecekte olacak bir deprem aynı yerde başka bir kayıt üretecek, tepeler başka periyotlara kayacaktır.

## Tasarım spektrumu

Bu yüzden tasarımda tek bir kaydın spektrumu kullanılmaz. Yönetmelikler, bölgenin deprem tehlikesinden ve yerel zeminden türetilen, düzgünleştirilmiş bir tasarım spektrumu tanımlar. Düzgünleştirmenin amacı, gelecekteki depremin hangi periyotta güçlü olacağı bilinmediği için, bir periyot aralığının tamamını yaklaşık aynı güvenle kapsamaktır.

Tasarım spektrumunun biçimi basittir: kısa periyotlarda ivme sıfır periyottaki değerden yükselir, orta periyotlarda bir plato oluşturur, uzun periyotlarda ise periyotla ters orantılı olarak azalır. Bu notta ve ardından gelen çözümlü örnekte yönetmeliklerin iskeletini izleyen sadeleştirilmiş bir spektrum kullanıyoruz. İki parametre vardır: SDS (kısa periyot bölgesindeki tasarım spektral ivmesi) ve SD1 (1 saniyedeki değer), ikisi de g cinsinden. Bunlardan iki köşe periyodu hesaplanır: TB = SD1/SDS ve TA = 0,2·TB. Elastik tasarım spektral ivmesi:

- T ≤ TA için Sae = SDS·(0,4 + 0,6·T/TA)
- TA ≤ T ≤ TB için Sae = SDS
- T ≥ TB için Sae = SD1/T

SDS = 0,90 g ve SD1 = 0,45 g ise TB = 0,5 s, TA = 0,1 s olur. Bu spektrumda T = 0,3 s için Sae = 0,90 g, T = 1,0 s için 0,45 g, T = 2,0 s için 0,225 g bulunur. Gerçek yönetmelik spektrumları çok uzun periyotlar için ayrıca ikinci bir azalma kolu içerir ve SDS ile SD1'in kendisi tehlike haritasından ve zemin sınıfından hesaplanır; burada yalnızca biçimi anlamamız yeterli.

Platoda ivme sabittir, azalan kolda ivme periyotla ters orantılıdır. Azalan kolda Sa·T sabit olduğundan, spektral hız da yaklaşık sabit kalır; yer değiştirme ise periyotla doğru orantılı büyür. Periyodu uzatmak, yani yapıyı esnetmek, kuvveti azaltır ama ötelemeyi artırır. Her tasarımcı bu iki istek arasında bir denge kurmak zorundadır.

Spektrum %5 sönüm için çizilir; yapının sönümü bundan farklıysa ordinatlar bir katsayıyla düzeltilir. Sönüm arttıkça spektral ivme azalır, çünkü sönümleyici her çevrimde enerji tüketir ve en büyük tepki küçülür. Sismik yalıtımlı ya da sönümleyicili yapıların daha az zorlanması bu azalmayla açıklanır: yapıya eklenen sönüm, aynı yer hareketinde spektrumun daha alçak bir eğrisine geçmek demektir.

## Yerel zemin koşullarının etkisi

Yer hareketi, sert kayada ve yumuşak çökelde aynı değildir. Dalgalar kayadan yumuşak tabakaya geçerken yavaşlar; taşınan enerji akısı büyük ölçüde korunduğundan, daha yavaş ve daha az yoğun tabakada genlik artar. Yumuşak tabaka ayrıca kendi doğal periyodunun etrafında yer hareketini seçici biçimde büyütür. Yaklaşık bir tahminle, H kalınlığında ve S dalga hızı Vs olan bir tabakanın doğal periyodu T = 4·H/Vs'tir. Örneğin 20 m kalınlığında ve Vs = 200 m/s olan bir çökel için T = 4×20/200 = 0,4 s bulunur. Periyodu bu değere yakın yapılar o yerde, sert kayadakinden belirgin biçimde fazla zorlanır.

Bu nedenle yönetmelikler zemini, sert kayadan yumuşak çökellere doğru sıralanan sınıflara ayırır ve her sınıf için spektrumu değiştiren katsayılar verir. Yumuşak zemin sınıflarında spektrum yükselir ve plato daha uzun periyotlara kadar uzar. Kaya üzerinde en çok kısa periyotlu yapılar zorlanır; yumuşak çökelde ise uzun periyotlu bir yapı, kısa periyotlu bir yapıdan daha çok etkilenebilir: her şey yapı periyodunun zemin periyoduyla ilişkisine bağlıdır.

Bir örnek bunu somutlaştırır. Periyodu 0,4 s olan bir çökel tabakası üzerine oturmuş, kat sayısı dört olan bir bina düşünelim; kabaca T ≈ 0,1·N kuralıyla periyodu da 0,4 s dolayındadır. Bina ile tabaka birbirine çok yakın periyotta olduğundan yer hareketinin buradaki güçlü bileşenleri bina tarafından seçici biçimde büyütülür. Aynı bina sert kaya üzerinde olsaydı bu bileşenler zayıf kalacaktı. Aynı deprem, kaya üzerindeki bir istasyonda kısa ve sert, yumuşak çökel üzerindeki bir istasyonda daha uzun süren ve uzun periyotları güçlü bir sallanma bırakır. Spektrumda bu fark, platonun genişlemesi ve azalan kolun yükselmesi olarak görünür. Yönetmelikteki zemin katsayıları bu gözlemlerin sade bir özetidir; tabakanın kalınlığı ve hızı iyi biliniyorsa yerel zemin tepkisi ayrıca analiz edilebilir.

Spektrum katsayıları, zeminin titreşimi yalnızca büyüttüğünü, kendi dayanımını yitirmediğini varsayar. Gevşek, suya doygun bir kum tabakasında sıvılaşma beklenen bir yerde bu varsayım geçersizdir. Orada tasarım spektrumu tek başına yeterli değildir; kum tabakasının sıvılaşma potansiyeli ayrıca değerlendirilir ve gerekiyorsa zemin iyileştirilir ya da yapı derin temelle sağlam tabakaya oturtulur. Zemin ayrıntıları ayrı bir dalın konusudur; burada yalnızca spektrumun sınırını belirtiyoruz.

## Deprem yükü ve taban kesme kuvveti

Tasarım spektrumundan yapıya etkiyen yatay kuvvete geçmek için en basit yol eşdeğer deprem yükü yöntemidir. Yöntemin dayanağı, binanın deprem boyunca çoğunlukla birinci modunda titreştiği, yani tek bir TSD sistem gibi davrandığı kabulüdür. Birinci mod periyodu T1 bilindiğinde spektrumdan Sae(T1) okunur. Spektral ivme bir ivmedir; kuvvete dönüştürmek için kütleyle çarpılır. Bina ağırlığı W (ölü yük ile hareketli yükün hesapta alınan bir kısmının toplamı) ve Sae g cinsinden verilmişse, tamamen elastik kalan bir yapının taban kesme kuvveti

Vel = W·Sae(T1)

olur. Bu değer genellikle çok büyüktür ve onu tam karşılayacak bir bina pahalı olurdu. Süneklik burada devreye girer. Sünek bir taşıyıcı sistem akma sonrasında histeretik çevrimlerle enerji tüketebildiği için, elastik kuvvetin tamamını taşımasına gerek kalmaz. Elastik kuvvet, sistemin sünekliğine bağlı bir taşıyıcı sistem davranış katsayısı R ile bölünerek azaltılır; bina önem katsayısı I ise okullar ve hastaneler gibi yapıları daha yüksek kuvvete göre boyutlamak için kullanılır:

Vt = I·W·Sae(T1)/R

R değeri, sistem ne kadar sünek ise o kadar büyüktür; yeterli sünekliği olmayan bir sistemde küçük, iyi sargılanmış sünek bir betonarme sistemde büyük alınır. Bu notta ve çözümlü örnekte R = 6, I = 1,0 kullanıyoruz. Yönetmelikler, Vt için bir alt sınır da getirir; aksi hâlde uzun periyotlu bir binada spektrumdan gelen kuvvet gerçekçi olmayacak kadar küçük kalırdı.

Deprem ağırlığı W'nin hesabı ayrı bir adımdır. Ölü yüklerin tamamı, hareketli yüklerin ise yalnızca bir bölümü alınır; çünkü hareketli yükün tamamının depremle aynı anda binada bulunması beklenmez. Depo gibi yükün sürekli bulunduğu kullanımlarda bu pay, konuta göre daha yüksektir. Deprem kuvveti kütleyle orantılı olduğundan, W'yi hafif tutmak doğrudan kuvveti azaltır; çatı kaplaması ya da dolgu duvar gibi küçük görünen ağırlıklar bile hesabın içindedir.

Taban kesme kuvveti, ilk bakışta bir tek sayı olsa da kat kat dağıtılması gerekir. En yaygın dağılım, kat ağırlığı ile yüksekliğin çarpımıyla orantılıdır:

Fi = Vt·(wi·hi)/Σ(wj·hj)

Burada wi i. katın ağırlığı, hi kat döşemesinin zeminden yüksekliğidir. Kuvvet yukarıya doğru artan üçgen bir dağılım gösterir: birinci mod şekli yukarı katlarda daha büyük ötelemeye, dolayısıyla daha büyük atalet kuvvetine işaret eder. Katlara etkiyen kuvvetler tepeden tabana toplanarak kat kesme kuvvetlerini, yükseklikle çarpılıp toplanarak devrilme momentini verir. Her katın kesme kuvvetinin kolon ve perdelere nasıl paylaştırıldığı, taşıyıcı sistem notunun konusudur; orada perdelerin kesmenin çoğunu neden aldığını anlatıyoruz. Çerçevelerde ise kuvvet, kolon ve kiriş uçlarında eğilme momentine dönüşür ve eleman boyutları bu momentlere göre seçilir.

Eşdeğer yöntemin sınırı, birinci modun yeterince egemen olmadığı yerde başlar. Yüksek, düzensiz ya da burulması belirgin binalarda her mod için ayrı bir tepki hesaplanır ve sonuçlar bir mod birleştirme yöntemiyle toplanır. Mantık aynıdır: her mod bir TSD sistemidir ve spektrum ona bir ivme verir.

## Kat ötelemeleri

Azaltılmış kuvvetlerle yapılan analiz, elastik ötelemeler üretir. Gerçek ötelemeler bunlardan büyüktür, çünkü R ile bölünen kuvvetle birlikte, akmanın getirdiği ek ötelenme de hesaba katılmalıdır. Orta ve uzun periyotlu sistemlerde yaklaşık olarak eşit yer değiştirme kuralı geçerlidir: gerçek öteleme, elastik analizdeki ötelemenin R/I katıdır. Çok kısa periyotlu sistemlerde bu kural ötelemeyi olduğundan küçük gösterir ve yönetmelikler bunu ayrıca düzeltir.

Her kat için göreli kat ötelemesi, o katın döşeme ötelemesinden altındaki döşemenin ötelemesinin çıkarılmasıyla bulunur: Δi = δi − δ(i−1). Bunu kat yüksekliğine bölersek göreli kat ötelemesi oranı çıkar. Sınır, bu orana konur. Çünkü kolonun ve dolgu duvarın asıl zorlandığı şey toplam öteleme değil, iki döşeme arasındaki göreli harekettir. Göreli ötelemesi büyük bir kat, dolgu duvarlarını çatlatır, cepheye zarar verir, kolonda ikinci mertebe etkilerini büyütür. İkinci mertebe etkisi, ötelenmiş kolonun üzerindeki düşey yükün kolona ek bir moment yüklemesidir; ötelemeyle birlikte büyür.

Öteleme sınırının iki amacı vardır: yapısal olmayan elemanları korumak ve ikinci mertebe etkilerini sınırlamak. Dolgu duvarın kolona bağlı olduğu bir binada izin verilen oran, duvarın çerçeveden bağımsız çalışacak biçimde ayrıldığı binadakinden küçüktür; çünkü çerçeveye bitişik duvar katın göreli ötelemesini doğrudan izler ve küçük ötelemelerde çatlar, ayrılmış duvar ise derz sayesinde daha büyük ötelemeye hasarsız uyum sağlar.

Öteleme sınırı çoğu zaman dayanım sınırından önce devreye girer. Esnek bir çerçevede kolonlar kuvvet açısından yeterli olabilir; ama rijitlik düşük olduğu için göreli ötelemeler sınırı aşar. Çözüm kolonların dayanımını artırmak değil, rijitliği artırmaktır; çoğu zaman perde eklenir. Perde sistemi periyodu kısaltır, spektral ivmeyi artırır ve kuvveti büyütür, ama ötelemeyi çok daha fazla küçültür. Kuvvet ile öteleme arasındaki bu ödünleşim, tasarımın bütün kararlarına yansır: yapının periyodu, spektrumda hangi noktaya oturacağını belirlerken kat ötelemesi de tasarımın kabul edilebilir olup olmadığını söyler.

Bütün bu adımlar bir akış olarak okunabilir. Önce zemin sınıfından ve tehlike düzeyinden spektrum parametreleri belirlenir; modelden yapının periyodu bulunur; spektrumdan elastik ivme okunur; sünekliğe bağlı katsayıyla azaltılarak taban kesme kuvveti hesaplanır ve katlara dağıtılır; elemanların kuvvetleri ile kat ötelemeleri bulunur. Sonra kuvvet, öteleme ve düzensizlik koşulları kontrol edilir. Bir koşul sağlanmazsa, örneğin göreli kat ötelemesi sınırı aşılırsa, model değiştirilir: rijitlik artırılır, periyot kısalır, spektrumdaki yer değişir ve hesap yinelenir. Tasarım tek bir hesap değil, birkaç tur dönen bir döngüdür.
