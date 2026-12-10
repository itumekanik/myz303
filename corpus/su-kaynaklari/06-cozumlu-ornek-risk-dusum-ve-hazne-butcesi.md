---
dal: su-kaynaklari
tur: cozumlu-ornek
baslik: Çözümlü örnekler – aşılma riski, kuyuda düşüm ve hazne bütçesi
dil: tr
---

# Çözümlü örnekler: aşılma riski, kuyuda düşüm ve hazne bütçesi

## Problem 1: Tekerrür süresi ve hizmet süresi boyunca aşılma riski

### Verilenler

Bir yol menfezi 25 yıl tekerrürlü taşkına göre boyutlandırılmış ve 40 yıl hizmet vermesi bekleniyor. Bir köprü için ise 50 yıllık hizmet süresinde tasarım taşkınının aşılma riskinin yüzde 10'u geçmemesi isteniyor. Ayrıca 100 yıl tekerrürlü bir taşkının, herhangi bir 10 yıllık dönemde en az bir kez görülme olasılığı bilinmek isteniyor. Yıllık maksimum debilerin birbirinden bağımsız olduğu varsayılacak.

### İstenen

(a) Menfezin hizmet süresi boyunca aşılma riski. (b) Köprü için gereken tekerrür süresi. (c) 100 yıl tekerrürlü taşkının 10 yılda görülme olasılığı.

### Çözüm

Tekerrür süresi T olan bir taşkının bir yılda aşılma olasılığı p = 1/T'dir. Bir yılda aşılmama olasılığı 1 − p'dir. Yıllar bağımsız olduğu için n yıl boyunca hiç aşılmama olasılığı (1 − p)ⁿ, en az bir kez aşılma riski R = 1 − (1 − p)ⁿ'dir.

(a) Menfez için T = 25 olduğundan p = 1/25 = 0,04, bir yılda aşılmama 0,96'dır. n = 40 yıl için 0,96⁴⁰ = 0,1954 hesaplanır. Risk R = 1 − 0,1954 = 0,8046, yani yaklaşık yüzde 80'dir.

(b) Köprü için R ≤ 0,10 istenir; hiç aşılmama olasılığı en az 0,90 olmalıdır: (1 − 1/T)⁵⁰ ≥ 0,90. İki tarafın 50. kökü alınırsa 1 − 1/T ≥ 0,90^(1/50) = 0,997895 olur. Buradan 1/T ≤ 0,002105 ve T ≥ 475 yıl bulunur. Bir kontrol: büyük T için T ≈ n/[−ln(1 − R)] yaklaşıklığı kullanılabilir; 50/0,1054 ≈ 474 yıl verir, uyuşuyor. Daha kaba olan T ≈ n/R ise 50/0,10 = 500 yıl verir.

(c) T = 100 için p = 0,01'dir. n = 10 yıl için hiç görülmeme olasılığı 0,99¹⁰ = 0,9044, en az bir kez görülme olasılığı 1 − 0,9044 = 0,0956, yani yaklaşık yüzde 9,6'dır. Aynı 10 yıllık dönemde 25 yıl tekerrürlü bir taşkının görülme olasılığı ise 1 − 0,96¹⁰ = 1 − 0,6648 = 0,335, yani üçte bire yakındır; tekerrür süresi dört katına çıkınca risk yaklaşık 0,29 katına, yani üçte birin biraz altına iner.

### Yorum

Formülün bir kontrolü: n = 1 için R = 1 − (1 − p) = p olur, yani bir yıllık risk aşılma olasılığıyla aynıdır; n büyüdükçe risk 1'e yaklaşır. Menfezin riski yüksek çıktı: 40 yıllık bir yapı için 25 yıllık taşkının en az bir kez aşılması yüzde 80 olasılıkla beklenir. Bu bir yanlışlık değil, 25 yıl seçiminin doğal sonucudur; tasarım ölçütü ucuz bir yapıyı kabul ediyorsa risk de kabul edilmiştir. Köprü örneği başka bir şey gösterir: yüzde 10 gibi mütevazı bir risk için tekerrür süresi hizmet süresinin yaklaşık on katına çıkar. Uygulamada köprüler çoğu zaman 50–100 yıllık taşkına göre boyutlanır; 50 yıllık hizmet süresinde bu, yüzde 40–64 aşılma riski demektir. Tekerrür süresini bir güvence gibi değil, hizmet süresi ve kabul edilen riskle birlikte seçilen bir sayı olarak görmek gerekir.

Aynı bağıntıyla iki ek hesap yapılabilir. Menfezin 40 yıllık riskini yüzde 20'ye indirmek istersek (1 − 1/T)⁴⁰ = 0,80, yani 1 − 1/T = 0,80^(1/40) = 0,99444 ve 1/T = 0,005563 olur; T ≈ 180 yıl gerekir. Hizmet süresi 30 yıl olan bir yapıda 100 yıl tekerrürlü taşkın seçilirse risk 1 − 0,99³⁰ = 1 − 0,7397 = 0,26, yani yaklaşık yüzde 26'dır. "Yüz yıllık taşkına göre tasarlandı" cümlesi, bir yapının otuz yılda dörtte bir olasılıkla bu taşkını göreceğini saklayabilir.

## Problem 2: Basınçlı akiferde bir kuyuda düşüm

### Verilenler

Kalınlığı b = 18 m olan basınçlı bir akifere açılmış bir içme suyu kuyusu 15 L/s sabit debiyle pompalanıyor. Kuyuya 20 m ve 80 m uzaklıktaki iki gözlem kuyusunda, kararlı hâle yakın bir durumda, düşümler sırasıyla 2,10 m ve 1,12 m ölçülmüştür. Pompalanan kuyunun yarıçapı 0,10 m, statik seviye zemin yüzeyinden 22,0 m aşağıda, akifer tavanı yüzeyden 30 m derinlikte, pompanın emiş ağzı yüzeyden 35 m derindedir. Kuyu kayıpları ihmal edilecek.

### İstenen

İletim kapasitesi ve hidrolik iletkenlik; pompalanan kuyudaki düşüm ve dinamik seviye; etki yarıçapı; pompanın emiş ağzının yeterli olup olmadığı.

### Çözüm

Debi Q = 15 L/s = 0,015 m³/s. Thiem bağıntısı, r₁ = 20 m ve r₂ = 80 m için

Q = 2π·T·(s₁ − s₂)/ln(r₂/r₁)

biçimindedir; T çözülürse

T = Q·ln(r₂/r₁)/[2π·(s₁ − s₂)]

olur. ln(80/20) = ln 4 = 1,386 ve s₁ − s₂ = 2,10 − 1,12 = 0,98 m'dir. T = 0,015 × 1,386/(2π × 0,98) = 0,02079/6,158 = 3,38·10⁻³ m²/s (günde yaklaşık 292 m²). Hidrolik iletkenlik K = T/b = 3,38·10⁻³/18 = 1,9·10⁻⁴ m/s'dir; orta kum için makul bir değerdir. Bu kontrol, T'yi bulduğumuz denklemin tersidir; yalnızca aritmetiği sınar: s₂ = 2,10 − 0,707 × 1,386 = 1,12 m.

Kuyu yüzeyindeki düşümü bulmak için aynı bağıntıyı 20 m'deki gözlem noktasından kuyuya genişletiriz. Önce Q/(2π·T) = 0,015/(2π × 0,00338) = 0,707 m'yi hesaplarız. Düşüm farkı s_w − s₁ = 0,707 × ln(r₁/r_w) = 0,707 × ln(20/0,10) = 0,707 × ln 200 = 0,707 × 5,298 = 3,75 m'dir. s_w = 2,10 + 3,75 = 5,85 m bulunur. Dinamik seviye 22,0 + 5,85 = 27,85 m'dir.

Etki yarıçapı düşümün sıfır olduğu uzaklıktır: ln(R/r₁) = s₁/0,707 = 2,10/0,707 = 2,97 ve R = 20 × e^2,97 = 20 × 19,5 ≈ 390 m'dir.

Pompanın emiş ağzı 35 m derinlikte, dinamik seviye 27,85 m'dedir; pompanın üstünde 35 − 27,85 = 7,15 m su vardır. Dinamik seviye akifer tavanının (30 m) üstünde kaldığı için, kuyu çevresindeki akifer pompalama boyunca basınçlı davranmaya devam eder ve Thiem bağıntısının varsayımı bozulmaz.

### Yorum

Thiem bağıntısı kararlı hâli varsayar. Gerçekte düşüm pompalama sürdükçe yavaşça artar: bu akiferde zamanın her on katında yaklaşık 0,8 m büyür. Yakında bir besleme sınırı yoksa, 15 L/s ile bir yıl çalıştırılan kuyuda düşüm bir iki günlük deneydekinden yaklaşık 2 m fazla olabilir ve mevsimsel seviye dalgalanması bunun üstüne biner. Pompanın emiş ağzı bu varsayımlarla yeterli görünüyor, ama kuyu kayıplarını ihmal ettik. Gerçek kuyuda ekran ve çakıl dolgusundan geçerken harcanan yük düşümü bir iki metre artırabilir; bu durumda 7,15 m'lik pay hızla küçülür. Kuyu uzun yıllar çalıştırılacaksa pompa daha derine indirilmeli ya da ekran temizliği düzenli yapılmalıdır. 390 m'lik etki yarıçapı, yakındaki başka bir kuyunun bu kuyudan etkileneceğini hatırlatır: iki kuyu birbirine bu mesafeden yakın açılırsa birbirlerinin düşümünü artırır.

Debinin artırılması da kolay bir çözüm değildir. Basınçlı akiferde Thiem bağıntısı debiyle düşüm arasında doğrusal bir ilişki verir; debi 30 L/s'ye çıkarılırsa düşüm de iki katına çıkar: s_w = 2 × 5,85 = 11,7 m ve dinamik seviye 22,0 + 11,7 = 33,7 m olur. Pompanın emiş ağzı 35 m'de olduğundan üzerinde yalnızca 1,3 m su kalır. Üstelik 33,7 m akifer tavanının (30 m) altındadır: kuyu çevresindeki akiferin üst kısmı boşalır, akifer orada serbest akifer gibi davranır ve basınçlı akifer varsayımına dayanan bağıntı artık geçerli olmaz. Gerçek düşüm hesaplanandan büyük olur.

## Problem 3: Basit hazne su bütçesi ve hidroelektrik güç

### Verilenler

Bir barajın haznesi 1 Haziran'da 42,0 hm³ su içeriyor. Dört aylık dönemde (haziran–eylül, 122 gün) hazneye ortalama giriş 1,8 m³/s, türbinden geçen ve mansaba bırakılan su 3,2 m³/s'dir; türbinden çıkan su mansaptaki sulama kanalına verilmektedir. Dönem boyunca gölün ortalama yüzey alanı 2,4 km², toplam buharlaşma 640 mm, göl yüzeyine doğrudan düşen yağış 40 mm'dir. Sızma ihmal edilecek. Ölü hacim 6,0 hm³'tür. Net düşü 48 m, toplam verim 0,88, ρ = 1000 kg/m³, g = 9,81 m/s².

### İstenen

Dönem sonu hazne hacmi, kalan aktif hacim ve türbinin gücü. Ayrıca düşü 41 m'ye inerse güç.

### Çözüm

Dönem 122 × 86.400 = 10.540.800 s sürer. Terimler:

Giriş: 1,8 × 10.540.800 = 18.973.440 m³ ≈ 18,97 hm³
Çıkış: 3,2 × 10.540.800 = 33.730.560 m³ ≈ 33,73 hm³
Buharlaşma: 0,640 m × 2.400.000 m² = 1.536.000 m³ ≈ 1,54 hm³
Yağış: 0,040 m × 2.400.000 m² = 96.000 m³ ≈ 0,10 hm³

Hacim değişimi giriş artı yağış eksi çıkış eksi buharlaşmadır: ΔS = 18,97 + 0,10 − 33,73 − 1,54 = −16,20 hm³. Dönem sonu hacmi 42,00 − 16,20 = 25,80 hm³ olur. Kalan aktif hacim 25,80 − 6,0 = 19,80 hm³'tür. Kontrol olarak, hazneden net kayıp debisi çıkış eksi giriş artı net buharlaşmadır: 3,2 − 1,8 + (1,536 − 0,096)/10,5408 = 1,40 + 0,14 = 1,54 m³/s. Bu debi 10.540.800 s boyunca sürerse hacim 16,2 hm³ azalır; sonuç bütçeyle uyuşuyor.

Güç P = η·ρ·g·Q·H = 0,88 × 1000 × 9,81 × 3,2 × 48 = 1.326.000 W ≈ 1.326 kW'tır. Dönem boyunca sürekli çalışırsa üretilen enerji 1.326 kW × (122 × 24) saat = 1.326 × 2.928 = 3.882.528 kWh ≈ 3,88 GWh eder.

Düşü 41 m'ye inerse P = 0,88 × 1000 × 9,81 × 3,2 × 41 = 1.133 kW olur. Güç 1.326'dan 1.133 kW'a, yaklaşık yüzde 15 düşer. Düşü 48 m'den 41 m'ye doğrusal inerse ortalama düşü 44,5 m'dir ve güç 1.229 kW, dönem enerjisi yaklaşık 3,60 GWh bulunur.

### Yorum

Haznenin yaz mevsiminde 16,2 hm³ kaybetmesi, girişin çıkışın yarısından biraz fazla olmasından kaynaklanır; buharlaşma yalnızca 1,54 hm³'tür, yani hazneden çıkan toplam suyun yüzde dördü kadar. Yine de aktif hacmin neredeyse yarısı bir yazda tükenmiştir; arada kış girişleri gelmeden ikinci bir kurak yaz geçerse aktif hacimden yalnızca 3,6 hm³ kalır. Hidroelektrik hesabında sabit düşü almak enerjiyi yüzde 8 kadar fazla gösterdi (3,88 yerine 3,60 GWh): hazne boşaldıkça aynı debi aynı gücü vermez.

Hazne normal seviyenin çok altında olduğu için barajın dolusavak kapakları bu dönemde kapalıdır; yazın bu haznenin sorunu taşkın değil, eksik sudur. Bırakılan debiyi azaltmak hem hacmi hem gücü etkiler. Çıkış 3,2 yerine 2,4 m³/s olsaydı çıkış hacmi 2,4 × 10.540.800 = 25,30 hm³, dönem sonu hacmi 42,00 + 18,97 + 0,10 − 1,54 − 25,30 = 34,23 hm³ ve güç 0,88 × 1000 × 9,81 × 2,4 × 48 = 995 kW olurdu. Hazne daha dolu kalır, ama güç ve dolayısıyla enerji düşer; sulama ile enerji arasındaki uzlaşmayı hazne işletmesi yapar.
