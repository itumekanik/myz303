---
dal: olcme
tur: cozumlu-ornek
baslik: Çözümlü örnekler: temel ödevler ve kapalı poligon
dil: tr
---

# Çözümlü örnekler: temel ödevler ve kapalı poligon

Üç problemde de koordinatlar yerel sistemdedir; Y doğuya, X kuzeye doğrudur ve semt açıları grad cinsindendir. Hesap makinesi grad modunda kullanılmıştır. Aksi belirtilmedikçe uzunluklar yatay uzunluktur.

Her problem aynı düzeni izler: önce verilenler ve istenen yazılır, çözüm ara sonuçlarıyla ilerler, sonda sonucun ne anlama geldiği tartışılır. Sinüs ve kosinüsler altı basamakla, koordinat farkları milimetreyle yazılmıştır; yazılan sayılarla yapılan toplamlar tutsun diye her ara sonuç bir sonraki adıma yuvarlanmış hâliyle girer. Hesabı okurken en yararlı alışkanlık, her adımda işaretin ve büyüklüğün kabaca akla yatkın olup olmadığına bakmaktır.

## Problem 1: Birinci temel ödev

**Verilenler.** K noktasının koordinatları Y = 512,340 m ve X = 875,215 m'dir. K'dan L noktasına olan yatay uzunluk 86,425 m, K→L doğrultusunun semt açısı 63,8420 graddır.

**İstenen.** L noktasının koordinatları.

**Çözüm.** Önce semt açısının sinüs ve kosinüsü bulunur: sin 63,8420 = 0,842995 ve cos 63,8420 = 0,537921. Koordinat farkları:

ΔY = D·sin α = 86,425 × 0,842995 = 72,856 m
ΔX = D·cos α = 86,425 × 0,537921 = 46,490 m

L noktasının koordinatları K'ya bu farklar eklenerek bulunur: Y_L = 512,340 + 72,856 = 585,196 m ve X_L = 875,215 + 46,490 = 921,705 m.

Kontrol için farklardan uzunluğa geri dönülür: √(72,856² + 46,490²) = √(5.308,00 + 2.161,32) = √7.469,32 = 86,425 m. Uzunluk yeniden elde edildi.

**Yorum.** Semt açısı 100 gradın altında olduğu için hem ΔY hem ΔX pozitif çıktı; L, K'nın kuzeydoğusundadır. Açı 100'e yaklaşsaydı ΔX sıfıra, ΔY uzunluğa yaklaşırdı. İşaretlerin böyle akla yatkın çıkması, açının doğru birimde hesaplandığına dair ilk kontroldür: hesap makinesi derece modunda olsaydı sin 63,8420 = 0,8976 çıkardı ve sonuç yine makul görünürdü ama yanlış olurdu.

**Ek soru.** Semt açısındaki 0,0010 gradlık (10 cc) bir hata, L'nin konumunu ne kadar kaydırır? Doğrultu hatası radyana çevrilip uzunlukla çarpılır: 0,0010 × π/200 × 86,425 = 0,0014 m, yani 1,4 mm. Uzunluktaki 1 cm'lik hata ise L'yi doğrultusu boyunca 1 cm kaydırır. İki hata farklı yönde etkiler: uzunluk hatası noktayı doğrultusunun üzerinde, açı hatası ona dik yönde oynatır. Açının etkisi kenar uzadıkça büyür; 860 m'lik bir kenarda aynı 10 cc'lik hata 1,4 cm eder. Uzunluk hatasının etkisi ise kenar uzunluğundan bağımsızdır.

## Problem 2: İkinci temel ödev

**Verilenler.** M noktası: Y = 1.204,560 m, X = 873,205 m. N noktası: Y = 1.162,242 m, X = 815,941 m.

**İstenen.** M'den N'ye yatay uzunluk ve M→N doğrultusunun semt açısı.

**Çözüm.** Koordinat farkları: ΔY = 1.162,242 − 1.204,560 = −42,318 m; ΔX = 815,941 − 873,205 = −57,264 m.

Uzunluk: D = √(42,318² + 57,264²) = √(1.790,81 + 3.279,17) = √5.069,98 = 71,204 m.

Semt açısı için önce yardımcı açı bulunur: ΔY/ΔX = (−42,318)/(−57,264) = 0,73900 ve arctan 0,73900 = 40,5159 grad. Bu değer, doğrultunun hangi bölgede olduğunu söylemez. ΔY ve ΔX'in ikisi de eksidir; yani doğrultu güneybatı bölgesindedir, 200 ile 300 grad arasında. ΔX negatif olduğundan yardımcı açıya 200 eklenir: α = 200 + 40,5159 = 240,5159 grad.

Kontrol: sin 240,5159 = −0,594322 ve cos 240,5159 = −0,804227 olur. 71,204 × (−0,594322) = −42,318 m ve 71,204 × (−0,804227) = −57,264 m çıkar; ikisi de verilen farklarla uyuşur.

**Yorum.** Hesap makinesi arctan için 40,5159 grad verecek; eksi eksi bölünce artı çıkar ve işaret bilgisi kaybolur. Bu yüzden ΔY ile ΔX'in işaretini ayrı ayrı yazıp bölgeyi seçmek gerekir. N, M'nin güneybatısındadır; doğrultu kabaca çizildiğinde de bu görülür. Ters yönün semt açısı 40,5159 gradın kendisidir: 240,5159 − 200 = 40,5159.

**Bölgelerin özeti.** ΔY ve ΔX'in işaretleri doğrultunun bölgesini verir. Yardımcı açı mutlak değerlerle, α' = arctan(|ΔY|/|ΔX|) olarak alınırsa (0 ile 100 grad arasında çıkar) semt açısı şöyle bulunur: ΔY artı, ΔX artı ise α = α' (birinci bölge, 0–100 grad); ΔY artı, ΔX eksi ise α = 200 − α' (ikinci bölge, 100–200 grad); ΔY eksi, ΔX eksi ise α = 200 + α' (üçüncü bölge, 200–300 grad); ΔY eksi, ΔX artı ise α = 400 − α' (dördüncü bölge, 300–400 grad). Bu problemde ikisi de eksi olduğundan üçüncü bölge geçerlidir ve α = 200 + 40,5159 = 240,5159 grad çıkar; yukarıdaki sonuçla aynıdır. ΔX = 0 ise bölme yapılamaz; doğrultu ya 100 ya 300 gradtır ve ΔY'nin işaretine bakılarak seçilir.

## Problem 3: Kapalı poligon, kapanmalar ve alan

**Verilenler.** Dört köşeli kapalı bir poligonun (A, B, C, D) köşeleri saat yönünde dolaşılmıştır. A noktasının koordinatları Y = 250,000 m, X = 400,000 m'dir; AB doğrultusunun semt açısı daha önce hesaplanmış ve 118,3989 gradır. Ölçülen iç açılar: β_A = 92,8359, β_B = 93,5379, β_C = 110,9409, β_D = 102,6881 grad. Ölçülen yatay kenar uzunlukları: AB = 112,370 m, BC = 91,954 m, CD = 92,174 m, DA = 98,540 m. Bu örnek için kabul edilen sınırlar: açı kapanma farkı için ±0,0060 grad, koordinat kapanması için bağıl 1/5.000.

**İstenen.** Açı ve koordinat kapanma farkları, B, C ve D'nin düzeltilmiş koordinatları ve poligonun alanı.

**Hazırlık.** Çözüme başlamadan önce poligon kabaca çizilir: A'dan 118 gradlık bir doğrultuyla güneydoğuya gidilir, B'de sağa dönülerek güneybatıya, C'de yine sağa dönülerek kuzeybatıya, D'de kuzeydoğuya gidilerek A'ya dönülür. Dönüşler hep sağa, yani saat yönünde olduğundan iç açılar yürüyüşün sağında kalır ve semt açısı aktarma formülündeki eksi işaret buradan gelir. Dört iç açının her biri dik açıya, yani 100 grada yakındır (yaklaşık 93 ile 111 grad arası) ve toplamları 400'e yakın olmalıdır; ölçülenler bu beklentiye uyuyor.

**Çözüm. Açı kapanması.** İç açıların teorik toplamı (4 − 2) × 200 = 400 gradır. Ölçülenlerin toplamı 92,8359 + 93,5379 + 110,9409 + 102,6881 = 400,0028 gradır. Kapanma farkı f_β = +0,0028 grad olup sınırın içindedir. Açıların hepsi eşit duyarlıkla ölçüldüğünden fark eşit paylaştırılır: her açıya −0,0028/4 = −0,0007 grad verilir. Düzeltilmiş açılar 92,8352; 93,5372; 110,9402 ve 102,6874 gradır ve toplamları tam 400,0000'dır.

**Semt açılarının aktarılması.** Dolaşım saat yönünde olduğundan iç açı yürüyüşün sağındadır; her köşede α_sonraki = α_önceki + 200 − β kullanılır:

α_BC = 118,3989 + 200 − 93,5372 = 224,8617 grad
α_CD = 224,8617 + 200 − 110,9402 = 313,9215 grad
α_DA = 313,9215 + 200 − 102,6874 = 411,2341, yani 400 çıkarılarak 11,2341 grad

Kontrol: A köşesinde 11,2341 + 200 − 92,8352 = 118,3989 çıkar; başlangıçtaki semt açısına döndük.

**Koordinat farkları.** Her kenar için ΔY = D·sin α ve ΔX = D·cos α hesaplanır:

AB: sin = 0,958527; cos = −0,285003; ΔY = +107,710; ΔX = −32,026
BC: sin = −0,380675; cos = −0,924709; ΔY = −35,005; ΔX = −85,031
CD: sin = −0,976185; cos = 0,216940; ΔY = −89,979; ΔX = +19,996
DA: sin = 0,175550; cos = 0,984470; ΔY = +17,299; ΔX = +97,010

**Koordinat kapanması.** ΣΔY = +0,025 m = f_y; ΣΔX = −0,051 m = f_x. Bileşke f_s = √(0,025² + 0,051²) = 0,0568 m. Kenarların toplamı 395,038 m olduğundan bağıl kapanma 0,0568/395,038 = 1/6.955'tir; 1/5.000 sınırını sağlar. Düzeltme yapılmasaydı, A'dan çıkıp B, C ve D'den geçen hesap A'ya dönerken Y = 250,025 m ve X = 399,949 m bulunurdu: başlangıç noktasının 2,5 cm doğusunda ve 5,1 cm güneyinde, yani poligon "açık kalırdı".

**Düzeltmelerin dağıtımı.** Düzeltmeler hatanın tersi işaretli ve kenar uzunluğuyla orantılıdır: v_Y = −f_y·D/ΣD ve v_X = −f_x·D/ΣD. Milimetreye yuvarlanınca v_Y, AB, BC, CD ve DA için sırasıyla −7, −6, −6, −6 mm; v_X ise +14, +12, +12, +13 mm bulunur. Toplamları −25 mm ve +51 mm olup f_y ve f_x'in tam tersidir; v_X için AB'nin 14,51 mm'lik payı, toplam tutsun diye 15 yerine 14'e yuvarlanmıştır. Düzeltilmiş koordinat farkları:

AB: ΔY = +107,703; ΔX = −32,012
BC: ΔY = −35,011; ΔX = −85,019
CD: ΔY = −89,985; ΔX = +20,008
DA: ΔY = +17,293; ΔX = +97,023

Toplamları sıfırdır: 107,703 − 35,011 − 89,985 + 17,293 = 0 ve −32,012 − 85,019 + 20,008 + 97,023 = 0.

**Düzeltilmiş koordinatlar.** A'dan başlayarak: B (Y = 357,703; X = 367,988), C (Y = 322,692; X = 282,969), D (Y = 232,707; X = 302,977). DA farkı eklenince A'ya geri dönülür: 232,707 + 17,293 = 250,000 ve 302,977 + 97,023 = 400,000.

Kontrol için kenar uzunlukları düzeltilmiş koordinatlardan yeniden hesaplanabilir: AB = 112,360 m, BC = 91,946 m, CD = 92,183 m, DA = 98,552 m. Ölçülenlerden farkları −10, −8, +9 ve +12 mm'dir; bu, kapanma düzeltmesinin kenarlara yaptığı küçük oynamadır ve beklenen büyüklüktedir.

**Alan.** 2F = Σ Y_i·(X_(i+1) − X_(i−1)):

A: 250,000 × (367,988 − 302,977) = 250,000 × 65,011 = +16.252,75
B: 357,703 × (282,969 − 400,000) = 357,703 × (−117,031) = −41.862,34
C: 322,692 × (302,977 − 367,988) = 322,692 × (−65,011) = −20.978,53
D: 232,707 × (400,000 − 282,969) = 232,707 × 117,031 = +27.233,93

Toplam 2F = −19.354,19 m²; dolaşım saat yönünde olduğundan işaret eksidir. Alan F = 9.677,09 m². Ters biçim, Σ X_i·(Y_(i−1) − Y_(i+1)), aynı −19.354,19 değerini verir.

Alan ikinci bir yoldan da bulunabilir. AC köşegeni çizilir ve dörtgen ABC ile ACD üçgenlerine bölünür; bir üçgenin alanı, bir köşeden çıkan iki kenarın koordinat farklarının çapraz çarpımının yarısıdır. Bu hesaptan ABC = 5.138,787 m² ve ACD = 4.538,306 m² bulunur; toplamları 9.677,093 m²'dir. İki yöntemin uyuşması, koordinat listesinde yazım hatası olmadığını da gösterir.

**Yorum.** Açı kapanması 28 cc, koordinat kapanması 5,7 cm çıktı; ikisi de kabul sınırının içindedir ve düzeltmeler kenar başına 15 mm'yi geçmedi. Alan yaklaşık 0,97 hektardır; bu sayı yatay izdüşümün alanıdır. Sıra önemlidir: koordinat farkları ancak düzeltilmiş açılardan çıkan semt açılarıyla hesaplanabilir; açıları düzeltmeden koordinata geçilirse açıdaki fark, kapanmayı kenar hatası gibi gösterir ve dağıtım yanlış kenarlara yapılır.

Alanın yazılışına dair bir not: köşe koordinatları 3 cm kadar belirsizse, bu poligonun alanı birkaç metrekare belirsizdir. Hesap iç tutarlılık için ondalıkları taşır, ama sonuç rapora 9.677 m², yani yaklaşık 0,97 ha olarak yazılır; ondalık basamaklar olmayan bir duyarlığı varmış gibi gösterir.
