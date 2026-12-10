---
dal: deprem
tur: ders-notu
baslik: Yapı dinamiği: tek serbestlik dereceli sistem, periyot, sönüm ve rezonans
dil: tr
---

# Yapı dinamiği: tek serbestlik dereceli sistem, periyot, sönüm ve rezonans

Bir binayı ağırlığı altında hesaplarken yükler yavaş yavaş artar ve yapı her an dengededir. Deprem öyle değildir. Zemin saniyede birkaç kez yön değiştirerek hareket eder ve yapı bu harekete anında uyum sağlayamaz. Bu notta, yapının zorlanan bir yay–kütle sistemi gibi ele alınmasını ve bu basit modelin deprem davranışı hakkında neler söylediğini inceliyoruz.

## Atalet: yapı neden geride kalır?

Zemin bir yana ivmelendiğinde temel onunla birlikte gider. Üstteki kat döşemeleri ve içindeki her şey ise bulundukları yerde kalmak ister; hareket durumlarını değiştirmeye direnirler. Kolonlar esner ve kütleyi zeminle birlikte sürüklemeye çalışır. Direnmenin ölçüsü kütledir: aynı ivmeye karşı büyük kütle büyük kuvvet ister. Atalet kuvveti, kütle ile ivmenin çarpımıdır (m·a) ve ivmenin tersi yönünde etkir. Gerçek bir dış yük değildir, ama yapı sanki üzerine o kadar yatay yük uygulanmış gibi zorlanır. Hafif bir yapıda aynı yer ivmesi daha küçük bir atalet kuvveti doğurur; çatıya ağır bir su deposu konması gibi kütle artırıcı her ekleme, aynı ivmede kolonlara binen kuvveti büyütür.

## Tek serbestlik dereceli sistem

Davranışı anlamanın en kısa yolu, yapıyı tek bir kütle, bir yay ve bir sönümleyiciden oluşan modelle temsil etmektir. Buna tek serbestlik dereceli (TSD) sistem denir: sistemin konumunu tek bir sayı, kütlenin ötelemesi (u) belirler. Tek katlı bir yapıda kütle, çatı döşemesinin, kirişlerin ve kolonların yaklaşık yarısının kütlesidir; çok katlı bir binayı tek kütleyle temsil ettiğimizde bu kütle, toplam kütlenin birinci moda katılan bölümüdür. Yay, taşıyıcı elemanların yatay rijitliğini, sönümleyici ise enerji kaybını temsil eder.

Tek katlı bir çerçeve en doğal örnektir. Kirişin kolonlardan çok daha rijit olduğunu varsayarsak kolonlar iki ucunda dönmesi tutulu çalışır ve her birinin yatay rijitliği 12·E·I/h³ olur (E elastisite modülü, I kesitin atalet momenti, h kolon boyu). Çerçevenin toplam rijitliği (k) kolonların rijitliklerinin toplamıdır. Rijitlik, bir kütleyi birim miktar ötelemek için gereken yatay kuvvettir ve kN/m ile ölçülür. Rijitlik büyüdükçe aynı kuvvet altında öteleme küçülür; kolonları kalınlaştırmak ya da perde eklemek rijitliği artırır.

Çerçevenin bu rijitliği, kolonların uçlarında moment aktarabilmesinden gelir. Kolonlar kirişe mafsallı bağlanmış olsaydı her kolon tabandan ankastre bir konsol gibi çalışır, rijitlik 3·E·I/h³'e, yani dörtte bire düşerdi; kolonların iki ucu da mafsallı olsaydı çerçeve yanal yük altında bir mekanizma gibi yatardı. Birleşimler rijit olduğu için kolon ucundaki dönme tutulur ve eğilme kolon boyunca oluşur. Kiriş rijit değilse düğümler döner ve gerçek rijitlik 12·E·I/h³'ten küçük kalır; çok katlı çerçevelerde rijitlik bu yüzden bilgisayarla hesaplanır.

Sisteme etkiyen üç kuvvet vardır ve her biri bir hareket niceliğine bağlıdır. Yay kuvveti rijitlik ile ötelemenin çarpımıdır (k·u). Sönüm kuvveti sönüm katsayısı ile hızın çarpımıdır (c·v) ve kütle hareket ettikçe enerji harcar. Atalet kuvveti m·a'dır; kütle büyüdükçe ve ivme yükseldikçe artar. Bu üçünün toplamı dış kuvvete eşit olur:

m·a + c·v + k·u = F(t)

Deprem sırasında kütleye doğrudan bir kuvvet uygulanmaz; hareket eden şey zemindir. Denklem, kütlenin zemine göre bağıl hareketi için yazıldığında sağ tarafta −m·a_g görülür (a_g zemin ivmesidir). Yani zemin hareketi, kütleye etkiyen eşdeğer bir kuvvetle aynı sonucu verir ve bu kuvvet kütleyle orantılıdır. Burada u, v ve a zemine göre bağıl niceliklerdir; kolonlara etkiyen atalet kuvveti ise mutlak ivmeyle, yani a + a_g ile hesaplanır, yay kuvveti bağıl ötelemeyle. Birimler için bir uyarı: kN, m, s birim takımında kütle kN·s²/m cinsinden, yani ton olarak yazılır; 600 kN ağırlıklı bir kat için kütle yaklaşık 61 tondur.

Bu denklem ikinci mertebeden bir diferansiyel denklemdir; çözümünü ezberlemek gerekmez, ama davranışını bilmek gerekir. Sönümsüz ve dış kuvvetsiz durumda çözüm bir kosinüs dalgasıdır: kütle denge konumunun etrafında sabit genlikle salınır. Sönüm eklendiğinde çözüm, genliği üstel olarak azalan bir salınıma dönüşür; durağan konumdan bırakılan bir sistem için, küçük sönümde yaklaşık olarak u(t) = u₀·e^(−ξ·ω·t)·cos(ω_d·t). Burada ω_d = ω·√(1−ξ²) sönümlü frekanstır ve ξ aşağıda tanımlanacak sönüm oranıdır. Sönüm kuvveti hızla orantılı olduğundan, kütle ne kadar hızlı hareket ederse sönüm o kadar çok enerji tüketir. Genliği u₀ olan bir salınımda sönümleyicinin bir çevrimde harcadığı enerji π·c·ω·u₀² kadardır; bu değer, sistemin o anda taşıyabileceği en büyük elastik enerjiye (½·k·u₀²) oranlandığında 4π·ξ'ye eşit olur. Yani sönüm oranı %2 olan bir sistem, her çevrimde elastik enerjisinin yaklaşık dörtte birini ısıya çevirir.

## Doğal periyot ve frekans

Sönümü ihmal edip sistemi çekip bırakırsak kütle belirli bir ritimle ileri geri salınır. Bu salınımın açısal frekansı

ω = √(k/m)

rad/s birimindedir. Bir tam salınım süresi doğal periyottur, T = 2π/ω = 2π·√(m/k), saniye cinsinden. Frekans f = 1/T, Hz ile ölçülür. Periyot sistemin kendi özelliğidir; yalnızca kütleye ve rijitliğe bağlıdır, başlangıçta ne kadar çekildiğine bağlı değildir. Bir salıncağın periyodunun, onu kimin ne kadar ittiğine değil ipinin uzunluğuna bağlı olması gibi.

Formülden iki kural çıkar. Kütle dört katına çıkarsa periyot iki katına çıkar. Rijitlik dört katına çıkarsa periyot yarıya iner. Rijit ve hafif yapılar kısa periyotlu, esnek ve ağır yapılar uzun periyotludur. Betonarme çerçeveli binalar için kaba bir ön tahmin T ≈ 0,1·N'dir (N kat sayısı): beş katlı bir bina için yaklaşık 0,5 s, yirmi katlı için yaklaşık 2 s. Bu kural ancak ön tasarımda dayanak olur; perdeli yapılarda periyot bundan kısa çıkar, gerçek değeri analiz verir.

Periyodu değiştirmenin yolları da formülden okunur. Perde eklemek, kolon kesitlerini büyütmek ya da çaprazlar yerleştirmek rijitliği artırır ve periyodu kısaltır. Döşemeleri hafifletmek ya da çatıdaki yükleri azaltmak kütleyi küçültür; periyot kısalırken atalet kuvveti de düşer. Dolgu duvarlar hesapta taşıyıcı sayılmaz, ama ilk anlarda binaya rijitlik katar; çatlayınca bu katkı kaybolur ve periyot uzar. Betonarme elemanların çatlaması da aynı etkiyi yapar; bir deprem sırasında hasar biriktikçe binanın periyodu, yani yapının spektrumdaki yeri kayar.

## Serbest titreşim ve sönüm

Yapıyı çekip bıraktığımızda salınım sonsuza dek sürmez; genlik çevrim çevrim azalır. Bunun nedeni sönümdür. Mühendislikte en sık kullanılan model viskoz sönümdür: sönüm kuvveti kütlenin hızı ile orantılıdır (F = c·v). Hız en büyük olduğunda, yani kütle denge konumundan geçerken, sönüm kuvveti de en büyüktür. Yay kuvveti ise en büyük ötelemede en büyüktür. Bu iki kuvvet birbirine göre çeyrek çevrim kaymıştır.

Sönüm katsayısı doğrudan yorumlanması zor bir sayıdır, bu yüzden kritik sönüme göre ölçülür. Kritik sönüm c_cr = 2·√(k·m) = 2·m·ω değeridir: bundan büyük sönümde sistem salınım yapmadan denge konumuna döner. Sönüm oranı ξ = c/c_cr boyutsuzdur. Gerçek binalarda ξ çok küçüktür, yüzde bir ile on arasındadır; tasarım spektrumları geleneksel olarak yüzde 5 değeriyle çizilir. Bu kadar küçük bir ξ periyodu pratik olarak değiştirmez: sönümlü periyot T/√(1−ξ²)'dir ve ξ = 0,05 için fark yalnızca binde bir dolayındadır (yaklaşık %0,13).

Sönümü bir kayıttan ölçmek için ardışık tepe genliklerine bakılır. Sönüm oranı ξ olan bir sistemde bir çevrimde genlik, e^(2π·ξ/√(1−ξ²)) kat küçülür. Logaritmik azalım δ = (1/n)·ln(u₀/uₙ) olarak tanımlanırsa ξ küçük olduğunda ξ ≈ δ/(2π) olur. n çevrimde genliğin yarıya inmesi, ξ'nin büyüklüğü hakkında doğrudan fikir verir. Gerçek binada sönüm tek bir mekanizmadan değil, çatlaklardan, bağlantılardan, dolgu duvarlardan ve zeminden birlikte gelir; ξ hepsinin toplam etkisini tek bir sayıya sıkıştırır.

## Zorlanmış titreşim ve rezonans

Şimdi sisteme sabit genlikli ve harmonik bir kuvvet uygulayalım: F(t) = F₀·sin(ω_f·t). Bir süre sonra geçici titreşim söner ve kütle zorlama frekansında, sabit genlikle titreşmeye başlar. Bu genliği zorlama frekansının doğal frekansa oranı belirler: β = ω_f/ω. Kararlı hâl genliği, kuvvetin statik etkisinin (F₀/k) bir dinamik büyütme katsayısıyla çarpımıdır:

D = 1 / √((1 − β²)² + (2·ξ·β)²)

β küçükse (kuvvet yavaş değişiyorsa) D yaklaşık 1'dir ve sistem statikmiş gibi davranır. β büyükse (kuvvet çok hızlı değişiyorsa) D birden küçüktür; kütle kuvvetin ritmine yetişemez ve neredeyse yerinde kalır. Sismik yalıtımın dayandığı fikir de bu ilkedir ve ilerleyen notlarda karşımıza çıkar. Zorlama frekansı doğal frekansa eşit olduğunda β = 1 olur ve payda yalnızca sönüm terimine kalır:

D = 1/(2·ξ)

Sönüm oranı %5 ise büyütme 10, %2 ise 25'tir. Rezonansta her itiş sistemin salınımıyla uyum içinde gelir ve genlik adım adım birikir. Sönüm olmasaydı genlik sonsuza giderdi; sönüm, her çevrimde kaybedilen enerjiyi itişle kazanılana eşitleyerek genliği sınırlar. Rezonansa girmek için yeterli süre de gerekir. Çok kısa süren bir zorlama, genliğin birikmesine zaman bırakmaz.

Rezonans eğrisinin dar ya da geniş olması da sönüme bağlıdır. Sönüm oranı küçükse tepe keskindir: frekans oranı 1'den biraz uzaklaşınca büyütme hızla düşer. Büyütmenin tepe değerinin 1/√2'sine indiği iki frekans arasındaki aralık, doğal frekansın yaklaşık 2·ξ katıdır; sönüm oranı %2 olan bir sistemde bu aralık doğal frekansın yaklaşık %4'ü kadardır. Makine titreşimlerinde bunun pratik anlamı açıktır: zorlama frekansını doğal frekanstan yalnızca %20 uzaklaştırmak büyütmeyi 25'ten 2,5 dolayına indirir. Depremde ise yer hareketi zaten bu kadar dar bir banda toplanmadığı için, yapı periyodunun yer hareketinin baskın periyoduna yakınlığı gevşek bir ilişkidir ve büyütmenin tepesi bu denli keskin görülmez.

Deprem harmonik bir zorlama değildir. Yer hareketi geniş bir frekans bandına yayılır, yani birçok periyodu aynı anda içerir. Yapı bu karışımdan kendi doğal periyoduna yakın bileşenleri seçerek büyütür. Zemin kaydının baskın periyodu ile yapının periyodu birbirine yakınsa tepki beklenenden çok büyür. Yumuşak çökellerde yer hareketinin uzun periyotlu bileşenleri güçlenir. Aynı depremde orta yükseklikteki bir bina yumuşak zeminde, sert kayadakine göre çok daha fazla zorlanabilir.

## Çok katlı yapılar ve modlar

Gerçek bir bina tek bir kütle değildir; her katın kendi kütlesi ve rijitliği vardır. Her katı tek bir yatay ötelemeyle temsil eden düzlemsel bir modelde N katlı binanın N serbestlik derecesi, dolayısıyla mod olarak anılan N ayrı titreşim şekli ve periyodu vardır. Modda bütün kütleler aynı frekansla hareket eder, ama her biri farklı genlikle.

Birinci modda bütün katlar aynı yöne gider ve ötelenme yükseklikle artar; periyot en uzundur. İkinci modda binanın bir bölümü bir yöne giderken öteki bölümü ters yöne gider; bir düğüm noktası belirir ve periyot kısalır. Mod sırası yükseldikçe mod şekli karmaşıklaşır ve periyot kısalır. Kayma tipi davranan düzgün bir çerçevede ikinci modun periyodu kabaca birincinin üçte biri, üçüncüsü beşte biridir.

Modların en önemli özelliği bağımsız çalışmalarıdır: her mod, kendi modal kütlesi ve rijitliğiyle bir TSD sistemi gibi davranır. Çok katlı yapının analizi böylece her mod için ayrı bir TSD hesabına, ardından sonuçların birleştirilmesine indirgenir. Genellikle ilk mod kütlenin dörtte üçünden fazlasını hareket ettirir ve hesabın büyük bölümünü o taşır. Yönetmelikler, hesaba katılan modların toplam kütle katılımı için bir alt sınır ister ve yüksek yapılarda, düzensiz yapılarda üst modların katkısı artar. Burulma da kendi modunu oluşturur; kütle merkezi ile rijitlik merkezi uzak olan binalarda bu mod, düz öteleme modlarıyla iç içe geçer.

Modların katkısı, yer hareketinin frekans içeriğine de bağlıdır. Yüksek bir binada ikinci ve üçüncü modların periyotları kısadır ve yer hareketinin güçlü olduğu kısa periyot bölgesine denk gelebilir. Bu modlar birinci modun ötelemelerine az, ama kat kesme kuvvetlerine ve üst katların ivmelerine belirgin katkı yapar. Alçak ve düzgün bir binada ise hesabın neredeyse tamamı birinci modundur. Mod şekilleri kütle ve rijitlik matrislerine göre birbirine diktir (ortogonaldir): doğrusal bir sistemde bir modun hareketi başka bir modu uyarmaz.

Bir kaydın TSD modeli aracılığıyla nasıl deprem yüküne dönüştüğünü, yani tepki spektrumunu sıradaki notta ele alıyoruz.
