---
dal: hidrolik
tur: ders-notu
baslik: Borularda akım ve enerji kayıpları
dil: tr
---

# Borularda akım ve enerji kayıpları

## Boru akımını ayrı incelemenin nedeni

Şehir şebekesindeki içme suyu, bir pompa istasyonunun basma hattı, bir binanın tesisatı ya da barajdan santrale inen cebri boru: hepsinde su, kapalı bir hatta kesiti tamamen doldurarak akar. Böyle akımlarda serbest su yüzü yoktur; suyu iten, hattın iki ucu arasındaki piyezometrik yük farkıdır, yani kot farkı ile basınç farkının toplam etkisi. Açık kanalda ise su yüzü atmosfere açıktır, yüzey boyunca basınç değişmez ve akımı yalnızca yerçekimi sürdürür. Bu ayrım hesap yöntemini de değiştirir. Boruda derinlik diye bir bilinmeyen yoktur, kesit bellidir; asıl soru, belli bir debiyi taşırken ne kadar enerji harcandığıdır.

Harcanan enerji mühendis için doğrudan maliyettir. Yük kaybı büyükse ya daha güçlü bir pompa ve daha yüksek bir elektrik faturası gerekir ya da hattın ucundaki musluklarda basınç yetmez. Kaybı küçültmenin en kestirme yolu çapı büyütmektir, ama büyük çaplı boru pahalıdır. Boru hidroliğinin günlük işi, bu iki maliyet arasında makul bir denge kurmaktır.

## Laminer ve türbülanslı akım

Osborne Reynolds'un 19. yüzyılın sonlarında yaptığı deney, boru akımının iki farklı karakterini gözle görülür hâle getirdi. Cam bir borudan akan suya ince bir boya ipliği bırakıldığında, düşük hızlarda iplik bozulmadan düz bir çizgi hâlinde ilerler. Hız artırıldıkça iplik önce dalgalanır, sonra birden dağılır ve boya bütün kesite yayılır. İlk durumda akışkan, birbirinin üzerinden kayan ince tabakalar hâlinde hareket eder; buna laminer akım denir. İkinci durumda her noktadaki hız düzensiz biçimde dalgalanır, girdaplar su kütlesini sürekli karıştırır. Bu da türbülanslı akımdır.

Hangi durumun oluşacağını tek bir boyutsuz sayı belirler:

Re = V·D/ν

Burada V ortalama hız, D boru çapı, ν ise akışkanın kinematik viskozitesidir. Reynolds sayısını atalet kuvvetlerinin viskoz kuvvetlere oranı gibi düşünebiliriz. Viskozite küçük, hız ve çap büyükse akımdaki küçük bozulmalar sönümlenmez, büyür ve akım türbülanslı hâle gelir. Boru akımında Re yaklaşık 2000–2300'ün altındaysa akım laminerdir, 4000'in üzerinde türbülanslı kabul edilir. Arada kalan geçiş bölgesinde akım kararsızdır; girişin biçimine, titreşimlere ve cidarın durumuna göre bir o yana bir bu yana geçebilir.

Suyun kinematik viskozitesi 20 °C'de yaklaşık 1,0 × 10⁻⁶ m²/s'dir; soğuk suda biraz daha büyüktür, 10 °C'de yaklaşık 1,3 × 10⁻⁶ m²/s. Bu küçük değer yüzünden şebekelerdeki su akımlarının Reynolds sayısı kolayca on binleri, yüz binleri bulur. İnşaat mühendisinin karşılaştığı boru akımlarının neredeyse tamamı bu yüzden türbülanslıdır. Laminer akıma daha çok viskoz akışkanlarda, çok ince borularda ya da yeraltı suyunun zemin boşluklarındaki yavaş hareketinde rastlanır.

İki akım türü kesitteki hız dağılımında da ayrışır. Laminer akımda hız, cidarda sıfırdan başlayıp eksende en büyük değerine ulaşan bir parabol çizer; eksendeki hız ortalama hızın tam iki katıdır. Türbülanslı akımda girdapların karıştırması hızları kesit boyunca eşitler, profil basıklaşır ve en büyük hız ortalamayı ancak yüzde yirmi kadar aşar. Bu farkın enerji hesabına da bir yansıması var: hız yükünü ortalama hızla yazdığımızda, laminer akımda yaklaşık 2 olan bir düzeltme katsayısıyla çarpmamız gerekir. Türbülanslı akımda bu katsayı 1'e çok yakındır ve hesaplarda genellikle 1 alınır.

## Enerji denklemi ve kayıplar

Bir boru hattında iki kesit arasındaki enerji dengesini, Bernoulli denkleminin kayıpları da içeren biçimiyle yazarız:

z1 + p1/γ + V1²/(2g) + hp = z2 + p2/γ + V2²/(2g) + hL

Her terim birim ağırlık başına enerjidir ve metre cinsinden bir yük olarak ifade edilir: z konum yükü, p/γ basınç yükü, V²/(2g) hız yüküdür. hp araya giren bir pompanın suya kazandırdığı yük, hL ise iki kesit arasında sürtünme ve yersel dirençlerle kaybedilen yüktür. Kaybedilen enerji aslında yok olmaz, ısıya dönüşür; ancak suyun sıcaklığındaki artış çok küçüktür (10 m'lik bir kayıp suyu yalnızca yaklaşık 0,02 °C ısıtır) ve bu enerji mekanik olarak geri kazanılamaz.

Bu terimleri hattın boy kesiti üzerinde çizmek, davranışı bir bakışta okumayı sağlar. Her noktada z + p/γ + V²/(2g) toplamını birleştiren çizgiye enerji çizgisi denir. Onun V²/(2g) kadar altında, z + p/γ toplamını gösteren piyezometrik çizgi (hidrolik eğim çizgisi) uzanır. Boru boyunca açılmış ince düşey tüplerdeki su, piyezometrik çizginin kotuna kadar yükselirdi; adı da buradan gelir. Pompa bulunmayan bir hatta enerji çizgisi akım yönünde hep alçalır ve eğimi, birim uzunluktaki yük kaybını verir. Çap sabitse hız da sabittir, iki çizgi birbirine paralel ilerler.

Piyezometrik çizgi bir yerde boru ekseninin altına inerse orada basınç atmosfer basıncının altındadır. Bu durum bir tepeyi aşan hatlarda ve sifonlarda ortaya çıkar. Basınç düştükçe önce suda çözünmüş hava ayrışır ve tepe noktasında hava cebi birikir; basınç suyun buhar basıncına kadar inerse su buharlaşır ve akım kesilebilir. Bu yüzden boy kesitte iki çizgi de çizilir ve borunun tepe noktaları onlarla karşılaştırılır.

## Sürtünme kaybı: Darcy–Weisbach denklemi

Düz bir boruda sürtünmeyle kaybedilen yük için en genel bağıntı Darcy–Weisbach denklemidir:

hf = f·(L/D)·V²/(2g)

L boru uzunluğu, D çap, f ise boyutsuz sürtünme katsayısıdır. Denklem kaybı hız yükü cinsinden yazar: L/D oranı büyüdükçe, yani boru uzayıp inceldikçe, kayıp hız yükünün o kadar çok katına çıkar.

Laminer akımda sürtünme katsayısı teoriyle bulunur: f = 64/Re. Bu durumda kayıp hızla doğru orantılıdır. Türbülanslı akımda ise f hem Reynolds sayısına hem de bağıl pürüzlülüğe, yani iç yüzeydeki eşdeğer pürüz yüksekliğinin çapa oranına (ε/D) bağlıdır. Bu ilişki için en yaygın bağıntı Colebrook–White denklemidir:

1/√f = −2·log10[ε/(3,7·D) + 2,51/(Re·√f)]

f denklemin iki tarafında da geçtiği için çözüm denemeyle yapılır; pratikte birkaç yineleme yeter. El hesabında çoğu kez açık bir yaklaşık bağıntı tercih edilir. Swamee–Jain bağıntısı bunlardan biridir:

f = 0,25/[log10(ε/(3,7·D) + 5,74/Re^0,9)]²

Moody diyagramı aynı ilişkinin grafik hâlidir. Yatay eksende Reynolds sayısı, düşey eksende f bulunur ve her eğri bir bağıl pürüzlülük değerine karşılık gelir. Diyagramın solunda laminer akımın tek doğrusu yer alır. Sağa gidildikçe eğriler yataylaşır: burası tam pürüzlü bölgedir ve f artık yalnızca ε/D'ye bağlıdır. Nedeni, cidara yapışık ince viskoz alt tabakanın Reynolds sayısı arttıkça incelmesidir. Alt tabaka pürüzleri örttüğü sürece boru hidrolik bakımdan pürüzsüz davranır. Tabaka incelip pürüzler açığa çıkınca direnç, pürüzlerin arkasında kopan girdaplardan gelmeye başlar ve viskozitenin payı küçülür.

Pürüz yüksekliği borunun malzemesine ve yaşına göre değişir. Plastik ve cam borular pürüzsüze yakındır; çelik, dökme demir ve beton borularda ε daha büyüktür. Eski borularda korozyon ve kireç birikintisi hem pürüzlülüğü artırır hem de iç çapı daraltır. Yeni bir boru için hesaplanan kayıp, yirmi yıl sonra aynı hattın davranışını tam yansıtmaz; tasarımda bu yaşlanmaya pay bırakılır.

İçme suyu şebekelerinde Darcy–Weisbach denkleminin yanında Hazen–Williams formülüne de sık rastlanır. Bu deneysel formül, borunun cinsini tek bir C katsayısıyla temsil eder ve el hesabında pratiktir. Ancak yalnızca su için, olağan sıcaklıklarda ve türbülanslı akımda geçerlidir. Darcy–Weisbach denklemi ise boyutsal olarak tutarlıdır, her akışkana ve her akım türüne uygulanabilir; kuramsal temeli daha sağlam olan da odur.

## Küçük bir örnek: çapın etkisi

Bir müstakil eve su getiren 50 m uzunluğunda bir polietilen (PE) boru düşünelim. Debi 0,5 L/s, su 20 °C'de. PE boruyu hidrolik bakımdan pürüzsüz sayabiliriz. Pürüzsüz borularda, Reynolds sayısı 100.000'in altındayken basit Blasius bağıntısı yeterlidir: f = 0,316/Re^0,25.

İç çap 25 mm ise kesit alanı A = π·0,025²/4 = 4,91 × 10⁻⁴ m², ortalama hız V = 0,0005/0,000491 ≈ 1,02 m/s olur. Re = 1,02 × 0,025/(1,0 × 10⁻⁶) ≈ 25.500; akım türbülanslıdır. f = 0,316/25.500^0,25 = 0,316/12,64 ≈ 0,025. Hız yükü V²/(2g) = 1,02²/19,62 ≈ 0,053 m, L/D = 50/0,025 = 2000. Buradan hf = 0,025 × 2000 × 0,053 ≈ 2,65 m bulunur. Musluğa varan suyun basıncı, yalnızca bu kısa boru yüzünden yaklaşık 26 kPa düşer.

Aynı debi 32 mm çaplı bir borudan geçseydi hız 0,62 m/s'ye, Reynolds sayısı yaklaşık 19.900'e iner, f ≈ 0,0266 olurdu. L/D = 1562,5 ve V²/(2g) ≈ 0,0197 m ile kayıp ancak 0,82 m kadar çıkar. Çapı yüzde 28 büyütmek, kaybı üçte birin altına indirmiştir.

Bu sonuç genel bir kurala işaret eder. Debi sabitken hız, çapın karesiyle ters orantılıdır. Darcy–Weisbach denkleminde hızın karesi ve paydada bir kez daha çap bulunduğu için, f'deki değişim bir yana bırakılırsa kayıp çapın beşinci kuvvetiyle ters orantılıdır. Çapı yarıya indirmek kaybı kabaca 32 katına çıkarır. Debiyi iki katına çıkarmak ise türbülanslı akımda kaybı yaklaşık dört katına çıkarır.

## Yersel kayıplar

Bir hat yalnızca düz borulardan oluşmaz. Girişler, çıkışlar, dirsekler, vanalar, ani genişleme ve daralmalar akımın düzenini bozar; akım cidardan ayrılır, ayrılma bölgelerinde girdaplar oluşur ve enerji harcanır. Bu kayıplara yersel kayıplar denir ve hız yükünün bir katı olarak yazılır:

hL = K·V²/(2g)

K kayıp katsayısıdır ve parçanın biçimine bağlıdır. Bir hazneden keskin kenarlı bir girişle boruya giren akım için K yaklaşık 0,5'tir; girişi yuvarlatmak bu değeri çok küçültür. Borudan bir hazneye boşalan akımda hız yükünün tamamı kaybolur, yani çıkış için K = 1'dir. Ani genişlemede kayıp iki hızın farkıyla yazılır: hL = (V1 − V2)²/(2g). Vanalarda K açıklığa göre büyük ölçüde değişir. Tam açık bir sürgülü vanada küçüktür, iyice kısılmış bir vanada ise hattın bütün sürtünme kaybını geçebilir. Vananın debiyi ayarlayabilmesi de zaten bu ek kayıp sayesindedir.

Yersel kayıpların ağırlığı hattın uzunluğuna bağlıdır. Kilometrelerce uzanan bir iletim hattında sürtünme kaybının yanında birkaç yüzde kalırlar ve çoğu kez toplu bir pay olarak eklenirler. Bir pompa istasyonunun içindeki kısa ve parçalarla dolu borularda ise belirleyici olan onlardır. İki kayıp türünü aynı ölçüyle ifade etmek için eşdeğer uzunluk kavramı kullanılır: K katsayılı bir parça, Le = K·D/f uzunluğundaki düz boru kadar kayıp yaratır.

## Seri ve paralel borular, şebekeler

Farklı çaplardaki boruların uç uca eklenmesiyle oluşan seri bir hatta her borudan aynı debi geçer. Toplam kayıp, borulardaki sürtünme kayıpları ile yersel kayıpların toplamıdır. Hesap basittir ama dikkat ister: her boru için hız, Reynolds sayısı ve f ayrı ayrı bulunur.

Paralel borularda durum tersine döner. İki düğüm noktası arasındaki farklı kollardan geçen akımlar, aynı iki nokta arasında aktıkları için aynı yük kaybına uğrar; toplam debi ise kolların debilerinin toplamıdır. Kayıp her kolda aynı olunca debi, direnci küçük olan kola daha çok yönelir. Yetersiz kalan bir hattı kuvvetlendirmek için mevcut boruya paralel ikinci bir boru döşemek bu yüzden etkili bir çözümdür.

Şehir şebekeleri kapalı halkalardan oluşur. Her düğümde giren ve çıkan debiler eşittir; her halkada da yük kayıplarının akım yönüne göre işaretli toplamı sıfır olmalıdır. Bu iki koşul, doğrusal olmayan bir denklem takımı verir. Hardy Cross yöntemi, debiler için bir tahminle başlar ve halka halka düzeltmeler yaparak takımı çözer. Şebeke hesapları artık bilgisayar programlarıyla yapılıyor, ama programın içinde de aynı iki koşul çalışır.

## Pompa ve sistem eğrisi

Yük kayıpları en çok pompa seçiminde hissedilir. Bir pompanın suyu alt hazneden üst hazneye basabilmesi için iki şeyi karşılaması gerekir: iki su yüzü arasındaki kot farkı, yani statik yük, ve hattaki bütün kayıplar. Kayıplar debinin karesiyle kabaca orantılı olduğundan, sistemin istediği yük H = Hs + k·Q² biçiminde bir eğri çizer; buna sistem eğrisi denir. Pompanın ise debi arttıkça basabildiği yükü azaltan bir karakteristik eğrisi vardır. İki eğrinin kesiştiği nokta işletme noktasıdır: pompa bu hatta ancak o debiyi o yükle basar. Hat yaşlanıp pürüzlülüğü arttığında sistem eğrisi dikleşir ve işletme noktası daha küçük bir debiye kayar.

İyi bir seçimde işletme noktası, pompanın verimli çalıştığı bölgeye düşer. Emme tarafına da bakmak gerekir. Pompa girişinde basınç buhar basıncına yaklaşırsa kavitasyon başlar: oluşan buhar kabarcıkları çarkın yüksek basınçlı bölgelerinde çöker, metal yüzeyleri oyar, gürültü ve titreşim yapar. Emme borusunu kısa ve geniş tutmak, gereksiz dirsek ve vanalardan kaçınmak ve pompayı emme haznesindeki su yüzüne göre yeterince alçağa yerleştirmek bu riski azaltır.

## Hız aralığı ve tasarımda pratik

Boru çapı seçilirken çoğu kez ortalama hız için makul bir aralık hedeflenir. Çok düşük hızlarda boru gereğinden büyük ve pahalıdır, su hatta uzun süre bekler, askıdaki maddeler çöker. Çok yüksek hızlarda kayıplar hızla büyür, aşınma artar ve bir vananın ani kapanmasında oluşan su darbesi şiddetlenir; çünkü bu basınç artışı, kesilen hızla orantılıdır. Şebeke ve iletim hatlarında hızın genellikle saniyede bir iki metre mertebesinde tutulması bu dengelerden doğar. Kesin aralıklar idarelerin tasarım ilkelerinde verilir ve projeden projeye değişir.
