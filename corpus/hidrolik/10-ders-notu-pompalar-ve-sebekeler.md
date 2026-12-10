---
dal: hidrolik
tur: ders-notu
baslik: Pompalar ve boru şebekeleri
dil: tr
---

# Pompalar ve boru şebekeleri

## Pompa suya ne kazandırır

Pompa, motorun mil gücünü suyun enerji yüküne çevirir. Terfi merkezlerinde, bina tesisatında ve arıtma tesislerinde en çok santrifüj pompa görülür. Su, dönen çarkın ortasından girer ve kanatlar tarafından dışarı savrulur; çıkışta, salyangoz gövdenin genişleyen kesitinde yavaşlar ve hız yükünün büyük kısmı basınç yüküne dönüşür. Pervane biçimli eksenel pompalar büyük debileri küçük yüklerle basar. Kuyuya sarkıtılan dalgıç pompalar motoruyla birlikte suyun içinde çalışır. Dişli ve pistonlu pompalar ise her devirde sabit hacmi iter; çamur, yağ ya da dozaj gibi işlerde tercih edilirler. Bu notta santrifüj pompayı esas alıyoruz.

Pompanın verdiği yük Hp, emme ve basma flanşları arasındaki enerji farkıdır:

Hp = (p_d − p_e)/γ + (z_d − z_e) + (V_d² − V_e²)/(2g)

İki manometre okuması ile iki flanşın kotu yeter. Son iki terim çoğu kez birincisinin yanında küçük kalır ve sahadaki kaba kontrollerde yalnızca basınç farkı alınır.

## Karakteristik eğriler

Üretici her pompa için, belli bir devirde, debiye karşı yük, verim ve güç eğrilerini verir. Yük eğrisi debi arttıkça düşer. Vana tamamen kapalıyken pompa en büyük yükü, kapalı vana yükünü verir; debi büyüdükçe çarkın kazandırdığı yük azalır. Verim eğrisi çan biçimindedir: debi sıfırken ve çok büyükken düşük, arada bir yerde, en iyi verim noktasında tepededir. Suya aktarılan güç γ·Q·H, motor milinden çekilen güç ise bunun verime bölünmesidir: P = γ·Q·H/η. Çoğu santrifüj pompada güç debiyle arttığı için bu pompalara kapalı vanaya karşı yol verilir. Kapalı vanayla uzun süre çalışmak ise sakıncalıdır, çünkü motorun çektiği güç suya faydalı iş yapmadan pompanın içinde ısıya döner ve su ısınır.

Pompa en iyi verim noktasının çevresinde çalıştığında hem enerji daha az harcanır hem de çarka ve yataklara gelen kuvvetler dengeli kalır. Pompa küçük debilere doğru kaydığında çarkın girişinde ve çıkışında geri akışlar (resirkülasyon) ve titreşim, büyük debilere doğru kaydığında kavitasyon ve motorun aşırı yüklenmesi görülür. Üreticiler en iyi verim noktasının iki yanında bir çalışma bölgesi önerir.

## Sistem eğrisi ve işletme noktası

Pompanın istenen yükü nasıl karşıladığı, boru akımı konusunda sistem eğrisiyle anlatılmıştı; burada o eğriyi biraz daha ayrıntılı yazıp işletme noktasını kaydırmanın yollarına bakalım. Hattın istediği yük, statik yük Hs ile kayıpların toplamıdır. Boru hattındaki sürtünme kaybı Darcy–Weisbach denklemiyle, yersel kayıplar K katsayılarıyla yazılırsa, A boru kesit alanı olmak üzere:

H_sis = Hs + (f·L/D + ΣK)·Q²/(2g·A²) = Hs + k·Q²

olur. Pompa eğrisi ile sistem eğrisi aynı grafiğe çizilir ve kesişim noktası, pompanın o hatta verdiği debi ve yüktür. Yaşlanan boru hattında f büyür ve k artar.

Debiyi ayarlamanın üç yolu vardır: basma vanasını kısmak, pompanın devrini değiştirmek ve fazla suyu geri döndürmek. Vanayı kısmak sistem eğrisini dikleştirir, işletme noktası pompa eğrisi boyunca sola kayar. Yöntem basit ve ucuzdur, ama enerjinin bir kısmı vanada ısıya döner. Devir değişimi ise pompanın kendi eğrisini oynatır. Aynı çark için devir n değişince, benzer işletme noktaları arasında Q ∝ n, H ∝ n² ve P ∝ n³ bağıntıları geçerlidir. Bu bağıntılar pompa eğrisi üzerindeki benzer noktaları birbirine bağlar; yeni işletme noktası ise sistem eğrisiyle yeniden kesişim noktasıdır ve benzer noktadan genellikle farklı bir yerde olur.

Bir pompanın eğrisi H = 40 − 0,004·Q², hattın eğrisi H = 20 + 0,006·Q² olsun (Q L/s, H m). Tam devirde iki eğri Q = 44,7 L/s ve H = 32,0 m'de kesişir. Devir yüzde 80'e düşürülürse pompa eğrisi H = 25,6 − 0,004·Q² olur (40 × 0,8² = 25,6) ve yeni kesişim Q = 23,7 L/s, H = 23,4 m'dedir. Devir yüzde 20 azalmış, debi yüzde 47 düşmüştür; çünkü hattın 20 m'lik statik yükü devirden bağımsızdır. Devir daha da düşerse, yaklaşık yüzde 71'in altında, pompanın kapalı vana yükü 20 m'nin altına iner ve debi sıfırlanır. Devirle ayarın sınırı, statik yükün büyük olduğu hatlarda bu eşikle çizilir. Tam devirdeki işletme noktasında verim yüzde 75 ise mil gücü 9,81 × 0,0447 × 32,0/0,75 = 18,7 kW'tır. Yıl boyu çalışan bir pompa için bu yaklaşık 164 MWh'lik bir enerjidir. Aynı 23,7 L/s'yi devirle değil vanayla ayarlasaydık pompa tam devirde 37,8 m basar, bunun 14,4 m'si vanada harcanırdı: yüzde 75 verimle yaklaşık 4,5 kW, yılda 39 MWh kadar boşa giden enerji.

Sistem eğrisini H = Hs + k·Q² yazarken f'yi debiden bağımsız saydık. Su boru hatlarında Reynolds sayısı on binleri, yüz binleri bulur; akım türbülanslıdır ve f debiyle yavaş değiştiği için bu kabul, tam pürüzlü bölgede kesin, geçiş bölgesinde yaklaşık olarak doğrudur. Ağır yakıt yağı ya da koyu bir çamur pompalayan bir boru hattında durum başkadır. Kinematik viskozite suyunkinin yüzlerce katı olduğundan Reynolds sayısı birkaç yüze ya da birkaç bine iner ve akım laminer ya da geçiş bölgesinde kalır. Laminer akımda f = 64/Re olduğu için kayıp debiyle doğru orantılı artar, türbülanslı akımda ise yaklaşık debinin karesiyle; bu nedenle böyle bir boru hattında sistem eğrisi karesel olmaktan çıkıp doğrusala yaklaşır. Viskozite pompanın içinde de yükü ve verimi düşürür; su ile çıkarılmış bir karakteristik eğri, bu akışkanlara düzeltme yapılmadan uygulanamaz.

## Seri ve paralel pompalar

Seri bağlı pompalarda aynı debi her birinden geçer ve yükler toplanır. Yüksek bir terfi gerektiğinde pompalar seri bağlanır; çok kademeli bir pompada da her çark, seri bağlı küçük bir pompa gibi davranır. Paralel bağlı pompalarda ise aynı yükte debiler toplanır. Talebin gün içinde değiştiği istasyonlarda pompalar sırayla devreye girer, biri arızalanınca öteki suyu basmaya devam eder. Grafikte paralel bağlantıda eğriler yatay doğrultuda (debiler), seri bağlantıda düşey doğrultuda (yükler) toplanır.

Yukarıdaki pompa ve hatla iki özdeş pompa paralel çalışırsa birleşik eğri H = 40 − 0,001·Q² olur (her yükte debi iki katına çıktığı için). Kesişim Q = 53,5 L/s ve H = 37,1 m'dedir. Debi iki katına değil, yalnızca yüzde 20 artmıştır; her pompa 26,7 L/s, yani tek başına çalışırken verdiğinin yüzde 60'ını verir. İkinci pompa eklenince hattaki kayıplar da büyüdüğü için her ek debi, öncekinden daha yüksek bir yükü yenmek zorundadır. Aynı iki pompa seri bağlansa eğri H = 80 − 0,008·Q² olurdu ve kesişim Q = 65,5 L/s, H = 45,7 m'de bulunurdu. Paralel çalışan iki pompadan biri durunca öteki, kendi eğrisi boyunca sağa, daha büyük bir debiye kayar. Pompa o noktada kavitasyona daha yatkındır, çünkü NPSHr debiyle artar; motorun yüklenmesi de yeni nokta için ayrıca denetlenir.

## Kavitasyon ve emme koşulu

Pompa çarkında basıncın en düşük olduğu yer, kanatların girişinin hemen arkasıdır: su orada hızlanır, girişten gelen basınç yükü hız yüküne ve yerel kayıplara harcanır. Bu noktadaki basınç suyun buhar basıncının altına inerse çarkta kavitasyon başlar. Emme tarafının yeterliliği net pozitif emme yüküyle (NPSH) denetlenir. Hattın sağladığı değer:

NPSHa = (p_atm − p_b)/γ − z_s − h_f,emme

Burada p_atm emme su yüzündeki basınç (açık kuyuda atmosfer basıncı), p_b suyun buhar basıncı, z_s pompa ekseninin emme su yüzünden yüksekliği, h_f,emme emme hattının kaybıdır. Pompa su yüzünün altındaysa z_s negatiftir ve NPSHa büyür. Pompanın istediği değer NPSHr, üreticinin eğrisinde verilir ve debiyle artar. NPSHa, NPSHr'nin bir güvenlik payı kadar üstünde olmalıdır.

Atmosfer basıncı deniz seviyesinde 10,3 m su sütununa, 1000 m yükseklikte yaklaşık 9,2 m'ye karşılık gelir. Suyun buhar basıncı 20 °C'de 2,3 kPa, yani 0,24 m'dir; 60 °C'de yaklaşık 20 kPa, yani 2 m'ye çıkar. Sıcak su pompalayan sistemlerde pompa çoğunlukla su düzeyinin altına yerleştirilir; su sıcaklığı arttıkça buhar basıncı payı büyür ve emme yüksekliğiyle çalışmak hızla olanaksızlaşır. Havası sızan bir emme borusu benzer bir ses çıkarır, ama başka bir arızadır; kavitasyonda suyun kendi buharı vardır.

Kavitasyonlu çalışan pompada gürültü, titreşim ve yük eğrisinin çökmesi görülür; zamanla çarkın kanatlarında süngerimsi oyuklar açılır. Önlemler emme tarafındadır. Emme koşulları boru akımı konusunda sayıldığı gibi düzeltilir, bunun yanında süzgeç temiz tutulur: sahadaki kavitasyonların önemli bir kısmı tıkanmış bir süzgeçten çıkar. Devri azaltmak NPSHr'yi yaklaşık devrin karesiyle düşürür. Kavitasyon başladığında basma vanasını kısıp debiyi azaltmak da NPSHr'yi ve emme hattının kaybını küçültür, ama geçici bir çaredir.

## Su darbesi ve pompanın ani durması

Vananın hızla kapanmasının neden bir basınç dalgası oluşturduğu daha önce anlatıldı. Pompa tarafında ise daha tehlikeli bir durum vardır: elektrik kesilince pompa birkaç saniyede durur, ama hat boyunca akan suyun momentumu devam eder. Önce pompanın çıkışında basınç düşer ve bu düşüş bir dalga olarak depoya doğru ilerler. Hattın yüksek noktalarında basınç buhar basıncına inerse su kolonu ikiye ayrılır ve boşluk buharla dolar; buna kolon ayrılması (buhar kavitasyonu) denir. Geri dönen su kolonları birleşirken, ya da çek valf kapanırken, sert bir basınç tepesi oluşur. Dalga hızı boru malzemesine ve et kalınlığına bağlıdır: çelikte 1000–1300 m/s, plastik borularda birkaç yüz m/s mertebesindedir.

Koruma yöntemleri tepeyi ya da düşüşü sınırlar. Pompa miline volan eklemek devrin yavaş düşmesini sağlar. Hava kazanı ve denge bacası, hattın bir yerinde su depolayıp gerektiğinde geri verir. Çek valfin tipi de geçici akım hesabına göre seçilir: bazı hatlarda geri akış hızlanmadan kapanan çarpmasız çek valfler, bazılarında kontrollü, iki kademeli kapanan vanalar kullanılır. Yüksek noktalara konan hava vanaları boşluğa hava alır. Gerçek bir hat için dalga hızı, vana ve pompa özellikleriyle birlikte bilgisayarda hesaplanır; ani durma için ρ·a·ΔV, kolon ayrılması olmadığı sürece beklenen artışın mertebesini verir; kolonlar ayrılıp yeniden birleşirse tepe bu değeri aşabilir.

## Şebeke hesabının mantığı

İçme suyu şebekeleri ya dallıdır ya halkalıdır. Dallı şebekede akım yönü bellidir ve debiler basitçe toplanır. Halkalı şebekede bir düğüme birden çok yoldan su gelebilir, akım yönü baştan bilinmez ve bir boru çıkarılsa bile öteki yollar suyu taşır. Bu yedekleme halkalı şebekeyi pahalı ama güvenilir kılar.

Hesabın girdileri, düğümlerdeki su talepleri, kaynakların (depo ya da pompa) yükleri ve borulardır. Talep nüfustan ve kişi başına tüketimden bulunur, günün en yoğun saatine, yani puant saate göre alınır; yangın debisi ayrı bir hesap durumu olarak denetlenir. Boru kayıpları Darcy–Weisbach ya da Hazen–Williams ile h = r·Qⁿ biçiminde yazılır. Darcy–Weisbach için n = 2'dir ve r, boru uzunluğu, çap ve f ile bulunan bir sabittir. Hazen–Williams'ta üs yaklaşık 1,85'tir. Kayıp çapın yaklaşık beşinci kuvvetiyle azaldığından, darboğaz hatlarda çapı bir kademe büyütmek ya da yanlarına paralel bir boru döşemek, şebekeyi kuvvetlendirmenin en etkili yollarıdır. Her düğümde süreklilik, her halkada kayıpların işaretli toplamının sıfırlığı hesabı kapatan iki koşuldur; bunlar daha önce anlatıldı.

Hardy Cross yönteminin tek adımı şöyle görünür: iki düğüm arasındaki iki paralel boru 90 L/s taşısın; kayıplar Darcy–Weisbach'a göre h = r·Q² biçiminde yazılsın ve r1 = 0,002, r2 = 0,005 olsun (Q L/s, h m). İlk tahmin 45 + 45 L/s verir ve kayıplar 4,05 m ile 10,1 m çıkar. Halka toplamı 4,05 − 10,1 = −6,1 m, Σ2·r·|Q| = 0,63 olduğundan düzeltme ΔQ = 6,1/0,63 = +9,6 L/s'dir. Yeni debiler 54,6 ve 35,4 L/s olur, kayıplar 5,97 m ve 6,25 m olur. İkinci adımdan sonra debiler 55,1 ve 34,9 L/s, iki boruda da kayıp 6,08 m'dir. Sonuç, paralel borularda kayıpların eşitliği koşuluyla doğrudan Q1/Q2 = √(r2/r1) = 1,58 ile örtüşür.

Basınç da en az debi kadar denetlenir. Durgun suda 10 m'lik yükseklik farkı yaklaşık 98 kPa'ya karşılık geldiğinden, depodan 30 m aşağıdaki bir mahallede statik basınç 294 kPa civarındadır. Basınç yeterince yüksek değilse üst katlara su çıkmaz; çok yüksekse armatürler ve borular zorlanır. Yükseklik farkının büyük olduğu şebekeler basınç bölgelerine ayrılır, bölgeler arasına basınç kırıcı vanalar konur. Bir şebeke modeli kurulunca, sahada ölçülen basınçlarla hesaplananlar karşılaştırılır ve borulardaki pürüzlülükler ayarlanır.
