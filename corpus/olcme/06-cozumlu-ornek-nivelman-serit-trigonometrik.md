---
dal: olcme
tur: cozumlu-ornek
baslik: Çözümlü örnekler: nivelman, şerit ölçüsünün düzeltmesi ve trigonometrik nivelman
dil: tr
---

# Çözümlü örnekler: nivelman, şerit ölçüsünün düzeltmesi ve trigonometrik nivelman

Birinci problemde bir dayalı nivelman güzergâhının kapanma hatası bulunur ve dağıtılır; ikincisinde eğimli arazide şerit ölçüsü yataya indirgenir; üçüncüsünde bir noktanın kotu total station ile hesaplanır. Bütün uzunluklar metre, kotlar da metre cinsindendir.

## Problem 1: Dayalı nivelman güzergâhı

**Verilenler.** A röper noktasının kotu 83,462 m, B röper noktasının kotu 85,103 m'dir. İkisi arasında dört nivo kurulumuyla ve 1, 2, 3 numaralı üç dönüm noktasından geçen bir güzergâh ölçülmüştür. Nivo her kurulumda geri ve ileri mira arasında eşit uzaklığa yerleştirilmiştir. Okumalar ve kurulum başına toplam uzaklıklar:

Kurulum 1 (A → 1): geri okuma 1,534; ileri okuma 0,822; uzaklık 58,4 m
Kurulum 2 (1 → 2): geri okuma 1,876; ileri okuma 0,771; uzaklık 47,6 m
Kurulum 3 (2 → 3): geri okuma 0,943; ileri okuma 1,341; uzaklık 66,2 m
Kurulum 4 (3 → B): geri okuma 1,206; ileri okuma 0,991; uzaklık 51,8 m

Bu örnek için kabul edilen kapanma sınırı, K kilometre cinsinden güzergâh uzunluğu olmak üzere ±20·√K mm'dir.

**İstenen.** Kapanma hatası, düzeltmelerin dağıtımı ve 1, 2, 3 noktalarının düzeltilmiş kotları.

**Çözüm.** Nivo her kurulumda yalnızca yükseklik farkını verir; bu fark geri okumadan ileri okuma çıkarılarak bulunur: Δh₁ = 1,534 − 0,822 = +0,712; Δh₂ = 1,876 − 0,771 = +1,105; Δh₃ = 0,943 − 1,341 = −0,398; Δh₄ = 1,206 − 0,991 = +0,215. Toplam ΣΔh = +1,634 m. Kontrol: Σgeri = 5,559 ve Σileri = 3,925, farkları 1,634'tür.

Hesaplanan B kotu 83,462 + 1,634 = 85,096 m'dir; bilinen kot 85,103 m. Kapanma hatası hesaplanan eksi bilinen olarak f_h = 85,096 − 85,103 = −0,007 m, yani −7 mm'dir. Toplam uzaklık 224,0 m, K = 0,224 km, sınır 20·√0,224 = 20 × 0,473 = 9,5 mm olduğundan |−7| mm sınırın içinde kalır ve dağıtım yapılır.

Düzeltmeler hatanın tersi işaretlidir: toplam +7 mm. Her kurulumun payı uzaklıkla orantılıdır, v = 7 × L/224,0: 1,83; 1,49; 2,07 ve 1,62 mm. Milimetreye yuvarlanınca 2, 1, 2 ve 2 mm olur; toplamı 7'dir. Düzeltilmiş yükseklik farkları +0,714; +1,106; −0,396 ve +0,217 m'dir ve toplamları 1,641 m, yani B ile A'nın kot farkıdır.

Kotlar A'dan başlayarak düzeltilmiş farklarla bulunur:

Nokta 1: 83,462 + 0,714 = 84,176 m
Nokta 2: 84,176 + 1,106 = 85,282 m
Nokta 3: 85,282 − 0,396 = 84,886 m
B: 84,886 + 0,217 = 85,103 m

Son satırın bilinen kotla aynı çıkması hesabın kapandığını gösterir. Düzeltme ilk noktaya yalnızca 2 mm, 3. noktaya ise 5 mm yansır, çünkü düzeltmeler biriktirilerek uygulanır.

**Yorum.** Dört kurulumda toplam 7 mm'lik kapanma, kurulum başına yaklaşık 7/√4 = 3,5 mm'lik bir belirsizliğe karşılık gelir; çünkü rastlantısal hatalar kurulum sayısının karekökü ile büyür. Hata bu örnekte kabul edilen 9,5 mm'lik sınırın içindedir, ama özenli bir mühendislik nivelmanında kurulum başına beklenen 1–2 mm'den büyüktür; okuma ve düzeçleme alışkanlıklarına bakmakta yarar vardır. Kapanma sınırı aşsaydı dağıtım yapılmaz, kaba hata aranır, güzergâh gerekirse yeniden ölçülürdü.

**Kontrol ve bir ek soru.** Aynı güzergâhı alet ufku yöntemiyle de hesaplamak, defterdeki işlemlerin doğru olduğunu gösterir. Kurulum 1'de ufuk 83,462 + 1,534 = 84,996 m'dir; 1 numaralı noktanın düzeltilmemiş kotu 84,996 − 0,822 = 84,174 m çıkar ve bu, yukarıda Δh ile bulunan 83,462 + 0,712 = 84,174 m ile aynıdır. Düzeltmeler uzaklığa göre değil de kurulum sayısına göre, yani her kurulum için 7/4 = 1,75 mm olarak dağıtılsaydı, yuvarlamayla 2, 2, 2 ve 1 mm elde edilirdi. Düzeltilmiş kotlar yalnızca 2. ve 3. noktalarda ve en fazla 1 mm farklı çıkardı; bu güzergâhta kurulumların uzaklıkları birbirine yakın olduğundan iki dağıtım yöntemi arasındaki fark, hatanın kendisinden çok küçüktür. Uzaklıkların çok farklı olduğu güzergâhlarda uzaklığa göre dağıtım daha savunulabilirdir.

## Problem 2: Şerit ölçüsünde sıcaklık, gerginlik ve eğim düzeltmesi

**Verilenler.** Eğimli bir arazide AB kenarı, 20 °C'de boyu 30,000 m olan çelik şerit ile ölçülmüştür. Eğik uzunluk, üç tam boy artı 12,436 m'dir: S = 3 × 30,000 + 12,436 = 102,436 m. A ile B arasındaki yükseklik farkı nivelmanla h = 4,215 m bulunmuştur. Ölçü sırasında şerit sıcaklığı 31 °C, çekme kuvveti 80 N'dur; şeridin standart kuvveti 50 N, kesit alanı 3,6 mm², çeliğin elastisite modülü 210.000 N/mm², genleşme katsayısı 1,15 × 10⁻⁵ 1/°C'dir. Şeridin 20 °C ve standart kuvvetteki gerçek boyu nominal boyuna eşit kabul edilmiştir.

**İstenen.** AB kenarının yatay uzunluğu.

**Çözüm.** Sıcaklık düzeltmesi: C_t = α·(t − 20)·S = 1,15 × 10⁻⁵ × 11 × 102,436 = +0,0130 m. Şerit 31 °C'de nominalden uzun olduğundan okunan sayılar gerçek mesafeden küçüktür; düzeltme artıdır.

Gerginlik düzeltmesi: C_p = (P − P₀)·S/(A·E) = 30 × 102,436/(3,6 × 210.000) = 3.073,1/756.000 = +0,0041 m. Şerit standarttan sert çekildiği için bu da artıdır.

Eğim düzeltmesi: C_h = −h²/(2S) = −4,215²/(2 × 102,436) = −17,766/204,872 = −0,0867 m. İlk iki düzeltme uygulanmış uzunluk 102,453 m'dir; eğim düzeltmesi bu değerle hesaplansa fark 0,02 mm'nin altında kalır. Tam formülle √(S² − h²) bulunsaydı ikinci derece terim yaklaşık 0,04 mm daha eklerdi; bu hassasiyette önemsizdir.

Yatay uzunluk: D = 102,436 + 0,013 + 0,004 − 0,087 = 102,366 m.

**Yorum.** Eğim yüzde 4,1'dir (4,215/102,436) ve eğim düzeltmesi 87 mm'ye ulaşarak üç düzeltmenin en büyüğüdür; eğimli arazide şeritle ölçüp eğimi hesaba katmamak 1/1.200 mertebesinde bir hataya yol açar. Sıcaklık düzeltmesi 13 mm'dir; sıcaklığın atlanması yaklaşık 1/7.900'lük bir bağıl hata demektir ve güneşte kalan şeridin sıcaklığı havanınkinden yüksek olabileceğinden, sıcaklık mümkünse şeride değdirilen bir termometreyle ölçülür. Gerginlik düzeltmesi 4 mm'dir; el ile çekerken kuvvet dinamometreyle sınanmazsa 30 N'luk bir sapma görünmeden geçer. 4 mm tek kenarda küçük görünür; ama hep aynı yönde biriktiği için çok sayıda kenarda toplanır.

**Kontrol.** Yalnızca eğimle indirgenmiş uzunluk √(102,436² − 4,215²) = 102,349 m'dir. Sıcaklık ve gerginliğin toplam +0,017 m'si eklenince 102,366 m çıkar; birinci yoldaki sonuçla aynıdır.

**Ek soru.** Şerit sıcaklığı standart sıcaklıktan kaç derece uzaklaşırsa, sıcaklık düzeltmesi atlandığında 1/10.000'lik bir bağıl hata yapılır? Bağıl hata α·Δt olduğundan Δt = (1/10.000) ÷ (1,15 × 10⁻⁵) = 8,7 °C bulunur. Yani standart sıcaklıktan yaklaşık 9 °C sapan bir günde sıcaklık düzeltmesini atlayan ölçü, 1/10.000'lik hassasiyeti tutturamaz. Eğim için aynı soru sorulursa, h²/(2S²) = 1/10.000 koşulundan h/S = 0,0141 çıkar: yüzde 1,4'ten dik bir arazide eğim düzeltmesi bu hassasiyet için hesaba katılmalıdır. İki sayı, şerit ölçüsünde hangi düzeltmenin hangi koşulda atlanabileceğini hızla kestirmeye yarar.

## Problem 3: Trigonometrik nivelmanla yükseklik

**Verilenler.** A noktasının kotu 214,380 m'dir. Total station A'ya kurulmuş; yer işaretinden aletin yatay eksenine kadar yükseklik i = 1,512 m, B noktasındaki prizmanın yüksekliği t = 1,800 m'dir. Ölçülen eğik uzunluk S = 438,215 m, zenit açısı z = 96,4120 graddır. Işık kırılma katsayısı k = 0,13, Dünya yarıçapı R = 6.371 km alınmıştır. Kontrol için B'ye kurulan alet B→A yönünde ölçülmüştür: i' = 1,498 m, t' = 1,650 m, eğik uzunluk 438,219 m, zenit açısı 103,5280 grad.

**İstenen.** B noktasının kotu.

**Çözüm.** cos 96,4120 = 0,056330 ve sin 96,4120 = 0,998412'dir. Bu durumda S·cos z = 438,215 × 0,056330 = 24,685 m ve yatay uzunluk D = S·sin z = 437,519 m olur. Alet ve prizma yüksekliklerinin farkı i − t = 1,512 − 1,800 = −0,288 m'dir.

Yer eğriliği ve kırılma düzeltmesi: c = (1 − k)·D²/(2R) = 0,87 × 437,519²/(2 × 6.371.000) = 0,0131 m.

Yükseklik farkı: Δh = S·cos z + i − t + c = 24,685 − 0,288 + 0,013 = 24,410 m. B'nin kotu: H_B = 214,380 + 24,410 = 238,790 m.

Karşılıklı ölçü: B'den bakılırken 438,219 × cos 103,5280 = 438,219 × (−0,055391) = −24,273 m olur ve i' − t' = −0,152 m eklenince düzeltmesiz değer −24,425 m bulunur. A'dan ölçülen düzeltmesiz değer 24,685 − 0,288 = 24,397 m'dir. Eğrilik ve kırılma ham değerleri iki yönde de aynı işaretle eksiltir: A'dan ölçülen değer gerçek farktan c kadar küçük, B'den ölçülen değerin mutlak değeri c kadar büyük çıkar. İkisinin ortalaması etkiyi götürür: (24,397 + 24,425)/2 = 24,411 m. Fark 24,425 − 24,397 = 0,028 m'nin yarısı 0,014 m, hesaplanan c ile (0,013 m) uyuşur.

**Yorum.** İki yöntem 1 mm'lik farkla örtüşüyor ve B'nin kotu 238,790 ile 238,791 m arasındadır. Bu uyum ölçünün iç tutarlılığını gösterir; aletin uzunluk ölçeği gibi iki yönde de aynı oranda etkileyen bir hata ise ortalamada kalır. İyi bir ölçü bile açı doğruluğuyla sınırlıdır: z'deki 0,0010 gradlık hata 438 m'de 438 × 0,0010 × π/200 = 6,9 mm yükseklik hatası demektir. Milimetre toleranslı kot verme gibi işlerde bu yüzden nivo ve mira tercih edilir; bu yöntem, nivonun gidemediği geçişlerde ve santimetre doğruluğun yettiği yerlerde kullanılır.

**Duyarlık değerlendirmesi.** Elektronik uzunluk ölçerin ±(2 mm + 2 ppm) doğruluğu 438 m'de ±2,9 mm eder; bu hata kotu yalnızca cos z = 0,056 çarpanıyla etkiler ve 0,16 mm kadardır, ihmal edilir. Alet yüksekliği şeritle, prizma yüksekliği jalonun bölüntüsünden ±2 mm duyarlıkla okunuyorsa, i − t farkının hatası ±2,8 mm'dir. Zenit açısındaki ±0,0010 grad ise 6,9 mm yapar. Üçünün birleşik etkisi √(6,9² + 2,8² + 0,16²) = ±7,5 mm'dir; yani B'nin kotu 238,790 m ± yaklaşık 8 mm olarak verilmelidir. Karşılıklı ölçü bu belirsizliği ortadan kaldırmaz; iki bağımsız sonucun ortalaması rastlantısal kısmı biraz küçültür, asıl kazanç ise eğrilik ve kırılmanın tahmin edilmesine gerek kalmaması ve kaba hataların görünür olmasıdır.

**Ek soru.** Prizma yüksekliği 1,800 m yerine yanlışlıkla 1,880 m girilseydi ne olurdu? t formülde eksi işaretle yer aldığından Δh 0,080 m eksik çıkar ve B'nin kotu 238,710 m bulunurdu. Karşılıklı ölçü bu hatayı yakalardı: iki yönün ham değerleri arasındaki 0,028 m'lik fark 0,108 m'ye çıkar ve hesaplanan c ile uyuşmazdı. Yani karşılıklı ölçü yalnızca eğrilik ve kırılmayı değil, alet ve prizma yüksekliğinde yapılan kaba hataları da görünür kılar. Bu nedenle her iki yükseklik de ölçüm sırasında iki kişi tarafından okunarak deftere yazılır.
