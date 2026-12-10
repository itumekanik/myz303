---
dal: olcme
tur: soru-cevap
baslik: Öğrenci soruları: nivo, kapanma hatası, kuzey ve iki yüzlü ölçme
dil: tr
---

# Öğrenci soruları: nivo, kapanma hatası, kuzey ve iki yüzlü ölçme

**Öğrenci:** Hocam, RTK ile iki santimetre doğrulukla koordinat alıyoruz, GNSS uydularla her yerde çalışıyor. GNSS varken nivo ve mira neden hâlâ kullanılıyor?

**Hoca:** Çünkü iki santimetrenin geçerli olduğu yer yatay konum; yükseklikte GNSS yaklaşık iki kat daha kötü çıkıyor, bu tek başına yeterli bir neden. Asıl mesele başka: GNSS alıcısının verdiği yükseklik, Dünya'ya en iyi uyan düzgün bir elipsoide göredir. Bizim kotumuz ise ortalama deniz seviyesine, yani yerçekimi alanının belirlediği geoide göre sayılır. Bu iki yüzey ülkemizde onlarca metre arayla durur ve aradaki fark noktadan noktaya yavaş yavaş değişir. Bir geoit modeliyle farkı hesaplayıp çıkarabilirsin; ama modelin kendi hatası da santimetre mertebesindedir. Bir döşemenin iki köşesi arasındaki yükseklik farkını milimetreyle bilmek istiyorsan, nivo ve miranın iki okumasından çıkan fark hâlâ çok daha iyi. Hem hızlı, hem ucuz, hem de uydunun görünmediği yerde çalışıyor: bina içinde, ağaçların altında, tünelde.

**Öğrenci:** Yani GNSS yüksekliği hiç kullanılmıyor mu?

**Hoca:** Kullanılıyor, ama işe göre. Bir arazinin kabaca eğimini ya da geniş bir sahada eş yükselti eğrilerini santimetre doğrulukla çıkarmak istiyorsan RTK yüksekliği yeter. Kazı tabanı kotunu verirken ya da bir kolon filizinin başını işaretlerken güvenmem; orada nivo.

**Öğrenci:** Nivelman kapanma hatası neden sıfır çıkmıyor? Gayet dikkatli ölçtüm, yine 6 mm fark çıktı.

**Hoca:** Çünkü dikkat hatayı küçültür, yok etmez. Her mira okumasında milimetreyi gözle tahmin ediyorsun, düzeç kabarcığı her seferinde tam ortada durmuyor, hava hafifçe titriyor. Bunların hiçbiri bilerek yapılmıyor ve işaretleri rastgele: bir kurulumda +1 mm, ötekinde −2 mm. Yirmi kurulum sonunda toplam sıfır olmuyor, birkaç mm kalıyor. 6 mm'lik farkı hemen kötü sayma; önce güzergâhın uzunluğuna göre sınırla karşılaştır.

Kapanma hatasına bir de şu gözle bak: büyüklüğü sana nerede arayacağını söyler. Birkaç milimetreyse rastlantısal hatalardır. Birkaç santimetreyse bir okumayı yanlış yazmış olabilirsin. Tam 1,000 m ya da 0,100 m çıktıysa bir okumada metre ya da desimetre atlamışsındır. Tersi de var: tek bir güzergâhın tam sıfır kapanması şans eseri olabilir; ama bütün güzergâhların hep tam sıfır kapandığını görürsen sevinme, ya hatalar birbirini götürüyordur ya da bir yerde sayılar kapanışa uyduruluyordur. Hep tam tutan kapanma bir şüphe nedenidir.

**Öğrenci:** Haritada hangi kuzey kullanılıyor? Pusula başka bir yeri gösteriyor.

**Hoca:** Haritada ve koordinat hesabında harita kuzeyi kullanılıyor, yani koordinat sisteminin X ekseninin gösterdiği yön. Kuzey üç tanedir. Birincisi gerçek kuzey, meridyenin kutba doğru gittiği yön. İkincisi harita kuzeyi: projeksiyonda meridyenler düzlemde birbirine paralel çizgiler olmadığı için, X ekseni yalnızca dilimin orta meridyeninde gerçek kuzeyle çakışır. Dilimin kenarına doğru ikisi arasında yaklaşık bir derecelik fark açılır; bu farka meridyen yakınsaması denir. Üçüncüsü manyetik kuzey, pusulanın gösterdiği yön: ülkemizde gerçek kuzeyden birkaç derece sapar, yıllar içinde yer değiştirir ve yakındaki çelik, kablo ve araba pusulayı oynatır. Bizim semt açılarımız hep harita kuzeyine göredir. Pusulayı kaba yön bulmak için kullan; bir aplikasyonda ya da poligonda güvenme. Şantiyede tek bir kuzey seçilir ve sonradan değiştirilmez: yerel sistemde X ekseni çoğu zaman yapının uzun kenarına ya da yola paralel alınır, ülke sisteminde ise kendiliğinden harita kuzeyidir. Bu seçim planın bir köşesine ok ve yazıyla işlenirse sonradan gelen ekip yönü yanlış anlamaz.

**Öğrenci:** Teodolitte açıyı iki yüzde ölçmek neden gerekiyor? Bir kez okusak olmaz mı?

**Hoca:** Olmaz, çünkü sonuç aletin ayar hatasını taşır. Dürbünün bakış ekseni yatay eksene tam dik olmayabilir. Bu sapmaya kolimasyon hatası diyoruz. Diyelim 0,0020 grad olsun. Birinci yüzde hedefe baktığında bu hata okumayı bir yöne kaydırır; dürbünü çevirip ikinci yüzde baktığında aynı sapma ters yöne kayar. Gerçek doğrultu 52,3160 grad olsun: birinci yüzde 52,3140 okunur, ikinci yüzde 252,3180. İkinciden 200 çıkarırsak 52,3180 kalır; ortalama (52,3140 + 52,3180)/2 = 52,3160, yani gerçek değer. İki yüz arasındaki 0,0040 gradlık fark da hatanın iki katıdır ve sana aletin ne kadar bozulduğunu gösterir. Yatay eksenin eğikliği ve düşey dairenin indeks hatası da aynı mantıkla ortalamada yok olur. Yalnız düşey eksenin eğikliği iki yüzle yok olmaz; onu düzeçle gidermek zorundasın. Yüz değiştirmek, aletin ayar hatasını sana bedavaya söyler.

**Öğrenci:** Poligonda kapanma farkını kenar uzunluğuna göre dağıtıyoruz. Hepsine eşit dağıtsak olmaz mı?

**Hoca:** Olur, hesap bozulmaz; kapanma yine sıfırlanır. Ama kenar uzunluğuyla orantılı dağıtmak daha akla yatkın. Uzun bir kenarda hataya fırsat daha çok: şerit ya da prizma daha fazla yer değiştirir, ışık daha uzun yol alır, atmosfer farkı daha çok birikir. Yani uzun kenarın ölçüsünde daha büyük bir hata beklemek makul. Bu bir kabul; kesin kural değil. Dengeleme yazılımları artık her ölçüye kendi doğruluğuna göre ağırlık verip en küçük kareler yöntemiyle çözüyor. Elle hesapta ise uzunluğa göre dağıtım, basit ve savunulabilir bir yol. Sırayı da unutma: önce açılar, sonra semt açıları, en son koordinatlar. Açıları ve kenarları benzer duyarlıkla ölçmek de bu yüzden anlamlıdır: ikisinden biri çok kötüyse, düzeltmeyi hangi kenara yazarsan yaz hatanın asıl kaynağı yerinde kalır.

**Öğrenci:** Hocam, aplikasyonda koordinatı doğru çıkardım ama kotu yanlış çıktı. Bu nasıl oluyor?

**Hoca:** Çünkü koordinat ve kot aynı ölçüden çıkmaz; hata kaynakları ayrıdır. Total station yatay konumu açıdan ve uzunluktan bulur. Kot ise zenit açısına, alet yüksekliğine ve prizma yüksekliğine bağlıdır: Δh = S·cos z + i − t. Prizma jalonunun boyunu 1,800 m'den 1,500 m'ye çevirip aletin ekranına yeni değeri girmeyi unutursan, koordinatlar doğru kalır ama bütün kotlar 30 cm kayar. Alet yüksekliğini yazarken yanlış girmek de aynı sonucu verir. Kot ayrıca zenit açısına duyarlıdır; bu hata uzaklıkla büyür ve yatay konuma çok daha az yansır. Aletle verilen kotun bir röper noktasına bakarak ya da nivoyla kontrol edilmesi bu yüzden iyi bir alışkanlıktır.

**Öğrenci:** Ölçüyü iki kez yaptım, iki sonuç aynı çıktı. Yine de ayrıca kontrol gerekir mi?

**Hoca:** Gerekir, çünkü aynı yoldan yapılan iki ölçü aynı sistematik hatayı iki kez yapar. İki sonucun tutması duyarlığı gösterir, doğruluğu göstermez. Gerçek kontrol ayrı bir yoldan gelir: başka bir alet noktası, başka bir alet ya da başka bir yöntem. Bir uzunluğu elektronik ölçerle ölçtüysen şeritle de bak; bir kotu nivoyla bulduysan başka bir röperden de ulaş. İkisi uyuşuyorsa gerçekten uyuşuyor demektir.
