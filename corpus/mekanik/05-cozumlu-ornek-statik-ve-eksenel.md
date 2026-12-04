---
dal: mekanik
tur: cozumlu-ornek
baslik: Çözümlü örnekler: mesnet tepkileri, sürtünme, kesit özellikleri ve eksenel çubuk
dil: tr
---

# Çözümlü örnekler: mesnet tepkileri, sürtünme, kesit özellikleri ve eksenel çubuk

Aşağıdaki dört problemde ara sonuçların hepsi yazılmıştır. Birimleri baştan sona taşıyın; kuvvetleri kN, uzunlukları m ya da mm, gerilmeleri MPa cinsinden tutun. Her problemin sonunda sonucun neden mantıklı olduğunu sorgulayan kısa bir yorum var.

## Problem 1: Eğik kuvvet ve yayılı yük taşıyan basit kiriş

**Verilenler.** AB kirişinin açıklığı 6,0 m'dir. A ucunda sabit mafsallı mesnet, B ucunda kayıcı mesnet vardır. Kirişin bütün boyunda düzgün yayılı q = 8 kN/m yük etkir; kirişin kendi ağırlığı bu değere dâhildir. A'dan 2,0 m uzaktaki C noktasında, yatayla 60° açı yapan ve aşağıya, sağa doğru etkiyen F = 30 kN'luk bir kuvvet vardır.

**İstenen.** A ve B mesnetlerindeki tepki kuvvetleri.

**Çözüm.** Serbest cisim diyagramında A'da iki bilinmeyen (Ax yatay, Ay düşey), B'de tek bilinmeyen (By düşey) vardır. Yayılı yükü eşdeğer tekil yüke çeviririz: W = q·L = 8·6,0 = 48 kN; bu kuvvet kirişin ortasından, yani A'dan 3,0 m uzaktan geçer. Eğik kuvveti bileşenlerine ayırırız:

Fx = 30·cos 60° = 15,00 kN (sağa), Fy = 30·sin 60° = 25,98 kN (aşağı).

Yatay denge: Ax + 15,00 = 0 olduğundan Ax = −15,00 kN; yani A'daki yatay tepki sola doğrudur ve 15,00 kN'dur. Bileşenler kiriş eksenindeki bir noktaya etkidiği için yatay kuvvet moment oluşturmaz.

A noktasına göre moment dengesini yazarız (saat ibresinin tersi pozitif): By·6,0 − 25,98·2,0 − 48·3,0 = 0. Buradan By = (51,96 + 144,00)/6,0 = 32,66 kN bulunur.

Düşey denge: Ay + By − 25,98 − 48 = 0 olduğundan Ay = 73,98 − 32,66 = 41,32 kN.

Kontrol için B noktasına göre moment alırız: Ay·6,0 − 25,98·4,0 − 48·3,0 = 247,92 − 103,92 − 144,00 = 0. Denklem sağlanıyor. A'daki bileşke tepki √(15,00² + 41,32²) = 43,96 kN'dur ve yatayla yaklaşık 70° yapar.

**Yorum.** Kayıcı mesnet yatay kuvvet taşıyamadığı için eğik kuvvetin yatay bileşeninin tamamı A'ya gider. Düşey yüklerin payı ise yükün hangi mesnete yakın olduğuna göre paylaşılır; F, A'ya daha yakın olduğundan A'nın tepkisi B'ninkinden büyüktür. İleride kesme kuvveti diyagramını çizerken buradaki Ay = 41,32 kN değeri başlangıç ordinatı olacak.

Bu değeri hemen kullanıp C kesitindeki eğilme momentini de bulalım. A'dan 2,0 m uzaklıkta, C'nin hemen solunda kesme kuvveti V = 41,32 − 8·2,0 = 25,32 kN'dur; C'deki 25,98 kN'luk düşey bileşen bunu 25,32 − 25,98 = −0,66 kN'a düşürür. Kesme kuvvetinin işaret değiştirdiği kesitte eğilme momenti en büyük değerine ulaşır: M(C) = 41,32·2,0 − 8·2,0²/2 = 82,64 − 16,00 = 66,64 kN·m. Kontrol için B'ye bakarsak M(6,0) = 41,32·6,0 − 25,98·4,0 − 8·6,0²/2 = 247,92 − 103,92 − 144,00 = 0 çıkar; basit mesnetli kirişin ucunda moment sıfır olmalıdır. Kuvvet tepkileri kirişin öteleme hareketini tutar; uçlarda momentin sıfır çıkması da mafsallı ve kayıcı mesnetlerin dönmeye karışmadığını, kiriş uçlarının serbestçe döndüğünü gösterir.

## Problem 2: Sürtünmeli eğik düzlem

**Verilenler.** Ağırlığı W = 5 kN olan bir beton blok, yatayla θ = 25° yapan pürüzlü bir rampanın üzerinde duruyor. Statik sürtünme katsayısı μs = 0,40, kinetik sürtünme katsayısı μk = 0,30'dur. Yerçekimi ivmesi g = 9,81 m/s² alınacak.

**İstenen.** (a) Blok kayar mı? (b) Kayıyorsa ivmesi ne olur? (c) Bloğu yerinde tutmak için rampa boyunca yukarı doğru uygulanması gereken en küçük kuvvet nedir? (d) Kaymanın başladığı sınır eğim açısı nedir? (e) Bloğu rampa boyunca sabit hızla yukarı çekmek için gereken kuvvet nedir?

**Çözüm.** Ağırlığı rampaya dik ve paralel bileşenlerine ayırırız. Dik bileşen N = W·cos 25° = 5·0,9063 = 4,532 kN, rampaya paralel ve aşağı doğru bileşen W·sin 25° = 5·0,4226 = 2,113 kN olur.

(a) Statik sürtünmenin sağlayabileceği en büyük kuvvet F_maks = μs·N = 0,40·4,532 = 1,813 kN'dur. Kaydırmaya çalışan kuvvet 2,113 kN olduğundan ve 2,113 > 1,813 olduğundan blok kayar.

(b) Kayan blokta sürtünme kuvveti Fk = μk·N = 0,30·4,532 = 1,359 kN'dur. Rampa boyunca net kuvvet 2,113 − 1,359 = 0,754 kN olur. Bloğun kütlesi m = W/g = 5.000/9,81 = 509,7 kg'dır. İvme a = 754/509,7 = 1,48 m/s² bulunur.

(c) Blok durmak zorunda olduğuna göre rampa boyunca denge yazılır: P + F_s = 2,113 kN. Sürtünme kuvveti en çok 1,813 kN olabilir, o hâlde P_en küçük = 2,113 − 1,813 = 0,300 kN'dur.

(d) Kayma sınırında tan θ = μs olur: θ = arctan 0,40 = 21,8°.

(e) Blok rampa boyunca sabit hızla yukarı doğru çekilirken kayma yukarı yöndedir, sürtünme aşağı yönü gösterir ve kinetik değerdedir. Sabit hızda ivme sıfır olduğundan P = W·sin 25° + μk·N = 2,113 + 1,359 = 3,472 kN gerekir. Bu, bloğun ağırlığının yüzde 69'una karşılık gelir; yani bloğu yerinde tutmaya yetecek 0,3 kN'a göre on bir kattan fazladır.

**Yorum.** Rampa 25° eğimli olduğu için, sınır açı olan 21,8°'nin üstünde kalıyor ve blok kayıyor. Dikkat edilecek nokta, bloğu tutmak için gereken kuvvetin ağırlığın yalnızca yüzde 6'sı olması: 0,3 kN. Ağırlığın rampa boyunca aşağı çeken 2,113 kN'luk bileşeninin 1,813 kN'unu sürtünme zaten karşılıyor. Ayrıca kayma başlayınca μk < μs olduğu için sürtünme azalır ve blok hızlanır.

## Problem 3: T kesitin ağırlık merkezi ve atalet momenti

**Verilenler.** T biçimli bir kesitin üstünde 200 mm genişliğinde, 40 mm kalınlığında bir başlık; altında 40 mm genişliğinde, 160 mm yüksekliğinde bir gövde vardır. Toplam yükseklik 200 mm'dir.

**İstenen.** Ağırlık merkezinin alt kenardan uzaklığı, yatay ağırlık merkezi eksenine göre alan atalet momenti I ve üst ile alt lif için kesit modülleri; ayrıca kesit pozitif yönde 15 kN·m'lik eğilme momenti taşıyorsa liflerdeki gerilmeler.

**Çözüm.** Kesiti iki dikdörtgene ayırır, mesafeleri alt kenardan ölçeriz. Başlık: A₁ = 200·40 = 8.000 mm², merkezi y₁ = 160 + 20 = 180 mm yukarıdadır. Gövde: A₂ = 40·160 = 6.400 mm², y₂ = 80 mm. Toplam alan 14.400 mm²'dir.

ȳ = (8.000·180 + 6.400·80)/14.400 = (1.440.000 + 512.000)/14.400 = 135,56 mm.

Parçaların merkezlerinin ağırlık merkezine uzaklıkları d₁ = 180 − 135,56 = 44,44 mm ve d₂ = 135,56 − 80 = 55,56 mm'dir. Kendi eksenlerine göre atalet momentleri I₁ = 200·40³/12 = 1,067·10⁶ mm⁴ ve I₂ = 40·160³/12 = 13,653·10⁶ mm⁴'tür. Steiner teoremiyle:

A₁·d₁² = 8.000·44,44² = 15,802·10⁶ mm⁴, A₂·d₂² = 6.400·55,56² = 19,753·10⁶ mm⁴.

I = 1,067 + 15,802 + 13,653 + 19,753 = 50,276·10⁶ mm⁴ ≈ 5,03·10⁷ mm⁴.

Üst lif tarafsız eksenden 200 − 135,56 = 64,44 mm, alt lif 135,56 mm uzaktadır. Buna göre W_üst = 50,276·10⁶/64,44 = 7,80·10⁵ mm³ ve W_alt = 50,276·10⁶/135,56 = 3,71·10⁵ mm³ bulunur.

Pozitif eğilme momenti başlığı basınca, gövdenin alt ucunu çekmeye zorlar. M = 15 kN·m = 15·10⁶ N·mm için alt lifteki çekme gerilmesi σ = M/W_alt = 15·10⁶/3,71·10⁵ = 40,4 MPa, üst lifteki basınç gerilmesi σ = M/W_üst = 15·10⁶/7,80·10⁵ = 19,2 MPa olur.

**Yorum.** Ağırlık merkezi başlığa doğru kaymıştır; gövde aşağı uzandığı için alt lif tarafsız eksenden çok uzaktadır. Aynı eğilme momentinde alt lifteki gerilme, üst lifin yaklaşık 2,1 katıdır. Pozitif momentte başlık basınç, gövdenin alt ucu çekme tarafında kalır; çekmeye zayıf bir malzemeden yapılmış T kirişte çatlak bu uçta başlar. Betonarmede donatı da gövdenin altına konur.

Kesit ters çevrilirse, yani başlık altta, gövde üstte kalırsa, aynı 15 kN·m'lik moment için çekme artık başlığın alt lifinde oluşur: σ = 15·10⁶/7,80·10⁵ = 19,2 MPa çekme. Gövdenin üst ucu ise 40,4 MPa basınç taşır. Hangi lifin gerilmesinin büyük çıkacağı, kesit biçimi kadar kesitin kirişte hangi yönde durduğuna da bağlıdır.

## Problem 4: Eksenel çubukta uzama ve sıcaklık etkisi

**Verilenler.** Çapı 20 mm, boyu 2,5 m olan çelik bir çubuk. E = 200 GPa, doğrusal genleşme katsayısı α = 12·10⁻⁶ 1/°C. Çubuk, boyunca sık aralıklarla yanal olarak tutulduğu bir kılavuz borunun içindedir; burkulması önlenmiştir.

**İstenen.** (a) 60 kN çekme kuvveti altında gerilme, birim uzama ve uzama; (b) 40 kN basınç kuvveti altında kısalma; (c) çubuğun iki ucu rijit duvarlar arasında tutulmuşsa ve sıcaklık 40 °C artarsa çubukta doğan gerilme ile duvarlara bindirdiği kuvvet.

**Çözüm.** Kesit alanı A = π·20²/4 = 314,16 mm²'dir.

(a) σ = 60.000/314,16 = 191,0 MPa. Birim uzama ε = σ/E = 191,0/200.000 = 9,55·10⁻⁴. Uzama ΔL = ε·L = 9,55·10⁻⁴·2.500 = 2,39 mm.

(b) Basınçta σ = −40.000/314,16 = −127,3 MPa olur. Kısalma ΔL = N·L/(E·A) = −40.000·2.500/(200.000·314,16) = −1,59 mm bulunur; çubuk 1,59 mm kısalır.

(c) Serbest olsaydı çubuk α·ΔT·L = 12·10⁻⁶·40·2.500 = 1,20 mm uzayacaktı. Duvarlar bu uzamayı engellediği için çubuk, bu 1,20 mm'yi geri verecek kadar sıkışır: σ = E·α·ΔT = 200.000·12·10⁻⁶·40 = 96,0 MPa basınç. Duvarlara uyguladığı kuvvet N = 96,0·314,16 = 30.159 N ≈ 30,2 kN'dur. Kontrol: N·L/(E·A) = 30.159·2.500/(200.000·314,16) = 1,20 mm; sıcaklıkla gelen uzamayı tam dengeliyor.

**Yorum.** Engellenen bir sıcaklık değişimi, dışarıdan yük gelmiş gibi etki eder; çubuk dışarıdan hiçbir yük almadığı hâlde duvarlara 30 kN'luk bir kuvvet iletir. Dikkat çekici olan şu: gerilme formülünde boy yoktur. Burkulma önlendiği sürece çubuk 2,5 m de olsa 25 m de olsa engellenmiş uzamanın gerilmesi 96 MPa'dır; boy yalnızca serbest uzamayı, yani gerekli derz boşluğunu belirler. Kılavuz olmasaydı bu çubuk, iki ucu mafsallıyken yaklaşık 2,5 kN'da, iki ucu duvarlara ankastreyken yaklaşık 9,9 kN'da burkulurdu; ne (b)'deki 40 kN'u ne de (c)'deki 30 kN'u taşıyabilirdi. (a) ve (b) şıklarında gerilmeler akma dayanımının altında kaldığından Hooke yasası geçerlidir.

Çekme çubuğundaki uzama ile basınç çubuğundaki kısalma aynı formülle bulunur; yalnızca N'nin işareti değişir. (a)'daki 2,39 mm'lik uzamayı (b)'deki 1,59 mm'lik kısalmayla karşılaştırmak yararlıdır: kuvvet 60 kN'dan 40 kN'a, yani üçte ikisine inince şekil değiştirme de üçte ikisine inmiştir, çünkü ilişki doğrusaldır. Çubuğun eksenel rijitliği E·A = 200.000·314,16 ≈ 6,28·10⁷ N, yani 62.832 kN'dur. Bu çubuğun boyu 2,5 m olduğundan, 1 kN'luk her çekme kuvveti çubuğu yalnızca 2.500/62.832 = 0,04 mm uzatır. Çelik çubukta şekil değiştirme göze görünmeyecek kadar küçük kalır.

Bir soru daha: (c)'deki çubuk, uçları rijit tutulmuşken ısınmak yerine 40 °C soğusa ne olurdu? Kısalma engelleneceği için bu kez çekme doğar: σ = E·α·ΔT = 96,0 MPa çekme, çubuğun duvarlara uyguladığı kuvvet yine 30,2 kN. Çeliğin akma dayanımı 235 MPa ise güvenlik katsayısı 235/96 = 2,45 olur. Isınma basınç, soğuma çekme demektir; çubuk duvarlara bağlı olduğu sürece iki durumda da gerilme aynı büyüklüktedir ve yalnızca işareti değişir.
