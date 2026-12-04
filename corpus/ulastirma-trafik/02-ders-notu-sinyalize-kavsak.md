---
dal: ulastirma-trafik
tur: ders-notu
baslik: Sinyalize kavşaklar: devre süresi, faz, doygun akım, gecikme ve kuyruk
dil: tr
---

# Sinyalize kavşaklar: devre süresi, faz, doygun akım, gecikme ve kuyruk

İki yol kesiştiğinde, her iki yoldaki taşıtlar aynı alanı kullanmak ister. Kavşağın içinde taşıtların yolları kesişir, birleşir ya da ayrılır; her kesişme noktası olası bir çarpışma noktasıdır. Öncelik kuralları, dönel kavşaklar ve sinyaller bu çakışmayı yönetmenin üç ayrı yoludur. Sinyal bunu zamana yayarak yapar: akımlar aynı anda değil sırayla geçer. Bunun bedeli, her akımın zamanın yalnızca bir bölümünde yeşil görmesi, kalan sürede beklemesidir. Sinyalli bir kavşağın tasarımı, bu sınırlı zamanı akımlar arasında en az toplam beklemeyle paylaştırmaktır.

## Devre, faz ve yeşil süre

Sinyal programı kendini tekrar eden bir döngüdür. Devre süresi (C), bütün sinyal gruplarının sırayla yeşil görüp başladıkları duruma dönmesi için geçen süredir; birimi saniyedir. Devrenin içinde, aynı anda yeşil alan hareketlerin oluşturduğu gruplara faz denir. İki fazlı bir kavşakta önce kuzey–güney yönündeki taşıtlar geçer, sonra doğu–batı yönündekiler. Üç ya da dört fazlı kavşakta sola dönüşler ya da tek tek kollar kendi fazlarını alır.

Bir faz yeşille başlar, ardından sarı ve çoğu kez kısa bir tüm kırmızı süre gelir. Sarı, kavşağa yaklaşmakta olan sürücüye durması ya da kavşağı boşaltması için ayrılan süredir; yaklaşım hızı yükseldikçe uzar. Tüm kırmızı, bütün yönlerin kırmızı olduğu kısa süredir; kavşağın içinde kalan son taşıtların kavşağı boşaltması için bırakılır ve bir iki saniye sürer. Bir fazın toplam süresi, yeşil + sarı + tüm kırmızıdır; devre süresi fazların toplamıdır.

## Kayıp süre ve etkin yeşil

Yeşil sürenin tamamı taşıtları geçirmek için kullanılmaz. Yeşil yandığında öndeki sürücü tepki verir, taşıt yerinden kalkar, ilk taşıtlar sonrakilere göre yavaş hızlanır; bu başlangıç kaybı birkaç saniyedir. Faz sonunda ise sarı sürenin ancak bir bölümü taşıt geçirmeye yarar; kalanı ve tüm kırmızı boşa gider. Bu iki kaybı birleştiren büyüklüğe faz başına kayıp süre (l) denir ve çoğu hesapta üç ile dört saniye arasında alınır.

Fazın toplam süresinden kayıp süre çıkarılırsa etkin yeşil süre (g_e) kalır: taşıtların sanki sürekli olarak doygun akımla geçtiği varsayılan eşdeğer süre. Devredeki bütün fazların kayıp süreleri toplanınca L bulunur ve C = Σ g_e + L yazılır. Faz sayısı arttıkça L büyür, çünkü her yeni faz yeni bir başlangıç ve boşaltma kaybı demektir. Sinyalde faz eklemek güvenlik ve düzen kazandırır, ama devrenin taşıt geçirmeye ayırabildiği payı azaltır.

## Doygun akım

Yeşil yandığında kuyruktaki taşıtlar durma çizgisinden belli bir hızla geçmeye başlar. Yeşil süre boyunca kuyruk kesintisiz sürüyorsa, bir şeritten geçebilen en büyük akıma doygun akım denir (s); birimi taşıt/sa-yeşildir. Doygun akım yolun ve taşıtların özelliğidir; sinyalin ayarına bağlı değildir. Kuyruktan çıkan taşıtlar arasındaki zaman aralığı, birinci ve ikinci taşıtta uzundur, dördüncü taşıttan sonra yaklaşık sabit bir değere oturur; bu değere doygun aralık denir. Doygun aralık yaklaşık iki saniyeyse doygun akım 3.600 / 2 = 1.800 taşıt/sa-yeşildir. İdeal koşullarda şerit başına 1.800 ile 1.900 arasında değerler kullanılır.

Gerçek koşullar idealden uzaktır, bu yüzden doygun akım düzeltilir. Dar şeritler, ağır taşıtlar, yokuş yukarı eğim, sağa ve sola dönen taşıtlar, yayalar, park eden araçlar ve duraktan çıkan otobüsler değeri aşağı çeker. Aynı yaklaşımda iki şerit varsa ve biri sola dönenlere, öbürü düz gidenlere ayrılmışsa, şeritlerin doygun akımı birbirinden farklı olur. Doygun akım, planlama aşamasında kılavuzlardaki katsayılarla tahmin edilir; mevcut bir kavşakta ise doğrudan sahada ölçmek daha güvenilirdir.

## Kapasite ve doygunluk derecesi

Bir yaklaşımın kapasitesi, yeşil süredeki en büyük boşalma hızının devrenin tamamına yayılmış hâlidir:

c = s · g_e / C

Doygun akım 1.800 taşıt/sa-yeşil, etkin yeşil 30 sn ve devre 90 sn ise c = 1.800 · 30 / 90 = 600 taşıt/sa olur. Yani doygun akımın üçte biri kadar bir kapasite kalmıştır, çünkü yaklaşım zamanın üçte birinde yeşildir. Sinyalde kapasite, yolun kapasitesinden çok yeşil sürenin devreye oranına bağlıdır.

Gerçek akımın kapasiteye bölümü doygunluk derecesidir: x = q / c. Bu örnekte yaklaşıma saatte 480 taşıt geliyorsa x = 480 / 600 = 0,8'dir. x < 1 olduğu sürece kuyruk ortalamada yeşil içinde boşalır; taşıtlar rastgele geldiği için tek tük devrelerde yine de geride taşıt kalabilir. x > 1 olursa her devrede kuyruğun bir parçası artakalır ve kuyruk devreden devreye büyür; bu durum, talep düşene kadar sürer. Doygunluk derecesi 1'e yaklaşırken gecikme de hızla artar; bu yüzden işletme pratiğinde 0,85–0,9 civarındaki değerler tasarım için üst sınır sayılır.

## Kritik akım oranları ve devre süresi

Her yaklaşım için akım oranı y = q / s hesaplanır: gelen akımın, yeşil süre boyunca boşaltılabilecek en büyük akıma oranı. Bir fazda birden çok yaklaşım yeşil görüyorsa, hangisinin y'si en büyükse fazın süresini o belirler; bu yaklaşıma o fazın kritik hareketi denir. Fazdaki öteki yaklaşımlar, aynı yeşil süreden daha kolay geçer. Kritik oranların toplamı Y = Σ y_kritik, kavşağın ne kadar yüklü olduğunu gösterir.

Y ne kadar büyükse, kayıp süreyi karşılamak için devrenin o kadar uzun olması gerekir. Y ≥ 1 ise hiçbir devre süresi kavşağın talebini karşılayamaz; şerit eklemek ya da faz kaldırmak gerekir. Y < 1 olduğunda gecikmeyi en aza indiren devre süresi için en yaygın ifade Webster formülüdür:

C_o = (1,5 · L + 5) / (1 − Y)

Formülün yapısı sezgiyle uyumludur. Pay, kayıp süre arttıkça devrenin uzaması gerektiğini söyler; payda, Y 1'e yaklaşırken devrenin hızla büyüdüğünü. Uzun devrede kırmızıda bekleyenlerin süresi de uzadığı için devre süresi uygulamada çoğu kez iki dakika civarında bir üst değerle sınırlanır.

## Yeşil sürelerin paylaştırılması

Devre süresi bulununca, etkin yeşil toplamı C − L kadardır. Bu süreyi fazlar arasında dağıtmanın doğal yolu, kritik akım oranlarıyla orantılı bölmektir:

g_e(i) = (C − L) · y_i / Y

Oran yüksek olan faz daha uzun yeşil alır. Böylece her fazda doygunluk derecesi aşağı yukarı eşitlenir: her kritik hareket, kapasitesinin aynı payını kullanır. Hesaplanan değerler saniyeye yuvarlanır ve yeşil süreler faz süresine çevrilir. Ardından en kısa faz için de bir asgari yeşil kontrol edilir, çünkü çok kısa bir yeşil ne yayanın karşıya geçmesine ne de kuyruğun boşalmasına yeter.

## Gecikme ve kuyruk

Gecikme, bir taşıtın kavşakta, engelsiz geçseydi harcayacağı süreye göre fazladan harcadığı süredir; sn/taşıt ile ölçülür. Kavşağın hizmet düzeyi bu ölçüye göre verilir. Gecikmenin kaynağı kuyruktur; kuyruğun en basit anlatımı şöyledir: kırmızı süresince q hızıyla taşıt gelir, kuyruk büyür; yeşil başlayınca kuyruk (s − q) hızıyla erir.

Örnek olarak yaklaşıma saniyede 0,15 taşıt, yani saatte 540 taşıt gelsin; doygun akım saniyede 0,5 taşıt (1.800 taşıt/sa-yeşil), devre 90 sn, etkin yeşil 40 sn, dolayısıyla etkin kırmızı 50 sn olsun. Kapasite 1.800 · 40 / 90 = 800 taşıt/sa, doygunluk derecesi 540 / 800 = 0,675'tir; kuyruk her devrede boşalacaktır. Kırmızı bittiğinde kuyrukta 0,15 · 50 = 7,5 taşıt vardır. Yeşil başladığında kuyruk saniyede 0,5 − 0,15 = 0,35 taşıt hızıyla erir ve 7,5 / 0,35 ≈ 21,43 sn sonra tükenir; bu süre 40 sn'lik yeşilin içine sığar. Devre başına toplam gecikme, kuyruk grafiğindeki üçgenin alanıdır: 0,5 · (50 + 21,43) · 7,5 ≈ 267,9 taşıt·sn. Devrede 0,15 · 90 = 13,5 taşıt geldiğine göre taşıt başına ortalama gecikme 267,9 / 13,5 ≈ 19,8 sn'dir.

Bu hesabı genellemek mümkündür. Etkin yeşil/devre oranı λ = g_e/C ile gösterilirse düzgün varış gecikmesi:

d₁ = C · (1 − λ)² / (2 · (1 − λ · x))

olur; yukarıdaki örnekte C = 90, λ = 40/90 ve λ·x = q/s = 0,3 yazılırsa aynı 19,8 sn bulunur. Toplam gecikme ifadeleri buna ikinci bir terim ekler: taşıtların düzgün değil rastgele gelmesinden ve doygunluk 1'e yaklaşırken ya da onu aşarken biriken taşan kuyruktan doğan ek gecikme. Doygunluk küçükken gecikmenin büyük kısmını düzgün varış terimi verir; doygunluk arttıkça ikinci terim baskın çıkar.

Kuyruk uzunluğu gecikmeden ayrı bir sorudur: gecikme ortalama beklemeyi, kuyruk uzunluğu ise taşıtların yolda kapladığı yeri anlatır. Kırmızı sonunda kuyruktaki taşıt sayısı, şerit başına her taşıta yaklaşık 6,5 ile 8,5 metre ayrılarak uzunluğa çevrilir. Kuyruk, yan sokağın ağzını ya da önceki kavşağı kapatacak kadar uzarsa, kendi sinyalinden bağımsız bir sıkışıklığa yol açar. Sola dönüş cebinin uzunluğu da bu ölçüyle belirlenir: cep, kırmızıda biriken sola dönenleri düz giden şeride taşırmadan almalıdır.

Hizmet düzeyi sinyalli kavşakta taşıt başına kontrol gecikmesiyle sınıflanır. Yaygın kılavuzlarda yaklaşık 10 saniyenin altı A, 80 saniyenin üstü F sayılır; arada B, C, D ve E kademeli dizilir. Aynı kavşak sabah zirvesinde D, gece yarısına doğru A düzeyinde olabilir; düzey, kavşağın sabit bir özelliği değil, o andaki talebin kapasiteyle buluşmasının sonucudur.

## Sola dönüşler, yayalar ve faz sayısı

Trafik sağdan aktığı için, sola dönen sürücü karşıdan gelen düz akımı keser. Korumasız sola dönüşte sürücü karşı akımda bir boşluk arar; bulamazsa kavşağın içine ilerleyip orada durur ve bu bir iki taşıt dönüşü çoğu zaman sarıda tamamlar. Karşı akım yüksekse bu bekleme pahalıya gelir. Korumalı sola dönüş fazı bu çakışmayı kaldırır, ama devreye yeni bir faz ve onunla bir kayıp süre ekler. Bir sola dönüş fazının değip değmediğine, sola dönenlerin sayısı ve karşı akımın büyüklüğüyle karar verilir.

Yayalar da bir fazın sürdüğü süreye sınır koyar. Yaya yeşil süresi, karşıya geçmeye başlayanın yolun öbür tarafına ulaşması için gereken süreyi içermelidir: ilk bekleme payı ile geçit uzunluğunun yürüme hızına bölümü. Yürüme hızı olarak çoğunlukla saniyede 1,0 ile 1,2 metre arasında bir değer alınır; yaşlıların ve küçük çocukların çok olduğu geçitlerde 0,9 m/s gibi daha düşük bir değer seçilir. Geniş bir yolda yaya süresi, taşıt fazını belirleyen sınırlayıcı unsur hâline gelebilir; bu durumda orta refüj bir bekleme alanı sağlayarak süreyi bölebilir.

## Koordinasyon ve trafiğe uyum

Ardışık kavşaklar birbirinden birkaç yüz metre uzaktaysa, sinyalleri birbirinden bağımsız ayarlamak, taşıt kafilelerinin (platoon) her kavşakta yeniden durmasına neden olur. Koordinasyonda kavşaklar ortak bir devre süresi kullanır; en yoğun kavşağın devresi bütün hat için ortak alınır. Ofset adı verilen kayma süresi, bir gruptaki taşıtların ilk kavşaktan çıkıp ikinci kavşağa vardıkları anda yeşilin yanmasını sağlayacak biçimde seçilir. Ofset, kavşaklar arası mesafenin hıza bölümüyle yaklaşık olarak bulunur. Bu düzene yeşil dalga denir; sürücü, uygun hızla giderek birden çok kavşağı durmadan geçer.

Sabit zamanlı sinyal gün içindeki programlara göre çalışır: sabah zirvesi, öğle, akşam zirvesi ve gece için ayrı süreler. Dedektörlü sinyal ise yaklaşımlardaki gerçek talebe göre yeşili uzatır ya da erken keser. Otobüs yaklaştığında yeşili birkaç saniye uzatmak ya da kırmızıyı kısaltmak mümkündür; bu işlev, otobüs şeridi ve duraklarla birlikte düşünülür.

Her kavşağa sinyal koymak da çözüm değildir. Talep düşük olan bir kavşakta sinyal, boş yola yeşil verip yan yolu kırmızıda bekleterek gecikmeyi artırır. Doğru ayar, devre süresinin tek başına değil, fazlandırmanın, doygun akımın ve yaya ihtiyacının birlikte düşünülmesiyle bulunur.

## Sinyalin yerine geçen düzenler

Öncelik kontrollü kavşakta ana yoldaki akım durmaz; yan yoldaki sürücü "dur" ya da "yol ver" levhasının önünde ana yoldaki akımda kabul edilebilir bir boşluk bekler. Bu düzende kapasiteyi yeşil süre değil, ana yol akımındaki boşlukların sıklığı belirler. Ana yoldaki akım arttıkça boşluklar seyrekleşir, yan yoldaki bekleme süresi hızla büyür. Modern dönel kavşakta ise girişte yol verme esastır: dönel yolda dolaşan taşıtın önceliği vardır, girişe yaklaşan sürücü hızını düşürür. Çakışma noktaları kesişmeden birleşmeye ve ayrılmaya dönüşür, hızlar düşük kalır. Üç düzenden hangisinin seçileceği akımın büyüklüğüne, kollar arasındaki dengeye, yayaların sayısına ve arazinin elverdiği alana bağlıdır.

## Sahada ölçüm

Sinyal ayarı sahada doğrulanır. Devre ve faz süreleri kronometreyle, birkaç devre üst üste ölçülür; plandaki süreler ile sahadakiler her zaman aynı değildir. Doygun aralık da sahada, kuyruktan çıkan taşıtların durma çizgisini geçiş anları işaretlenerek ölçülür. Kuyruk, kırmızının sonunda ve yeşilin bitiminde taşıt sayarak izlenir; birkaç devre üst üste yeşil sonunda geride taşıt kalıyorsa, o dönemde doygunluk derecesi 1'e ulaşmış ya da onu aşmış demektir; tek tük kalan taşıtlar rastgele gelişlerden de doğabilir. Bu üç veri birlikte, bir kavşağın neden beklenen kapasiteden az taşıt geçirdiğini açıklayabilir: kısa yeşil, uzun kayıp süre, düşük doygun akım ya da yetersiz kuyruk depolama uzunluğu.
