# Sıralı veriden öz-dikkate

Bu denetim öğrenme yolunun 5–7. bölümlerini, web arayüzünü, hesap motorlarını, dağıtılan veriyi, Python eşlerini ve testleri kapsar. Önceki incelemeler geçmiş değişiklikleri anlamak için okundu. Bulgular mevcut kaynakta yeniden kontrol edildi. **P1** temel bir kavramı veya deneyin sonucunu yanlış öğretebilen bulguyu, **P2** belirli bir akışı aksatan veya yöntemi eksik açıklayan bulguyu, **P3** öğrenme ve okunabilirlik iyileştirmesini gösterir. Sayısal denemeler yayıma hazırlanan yerel veri dosyalarıyla ve kaynak motorla yapıldı.

| Bölüm | Ana yolda öğrencinin cevaplayacağı soru | Sekmeler |
| --- | --- | --- |
| 5 · RNN ve LSTM | Aynı anlık ivmede bina neden iki farklı yöne hareket edebilir? | Teori, Deprem, İç yapı, Eğitim, Matematik, Kodlama, Alıştırma |
| 6 · Tokenizasyon ve gömmeler | Bir yazıyı sayılara dönüştürürken hangi ayrımlar korunur, hangileri kaybolur? | Teori, Tokenizer, Gömme uzayı, Eğitim, İç yapı, Matematik, Kodlama, Alıştırma |
| 7 · Dikkat | Aynı sözcüğü farklı cümlelerde ayıracak temsil nasıl hesaplanır? | Teori, Dikkat haritası, Anlamlar, Eğitim, İç yapı, Matematik, Kodlama, Alıştırma |

Bölüm manifestleri ve teori girişleri bu yolun büyük kısmını zaten kuruyor. Ortak Türkçe inşaat derlemi, Deprem'den sonraki metin örneklerine alan sürekliliği veriyor. Temel seviye için her bölümün öğretici bir karşı örneği var. İyileştirme, o karşı örneği ilk iki dakikada bir tahmin, bir karşılaştırma ve bir açıklama ile tamamlatmak. [RNN manifesti](../web/src/chapters/rnn/chapter.json#L3-L13) · [Gömme manifesti](../web/src/chapters/embeddings/chapter.json#L3-L12) · [Dikkat manifesti](../web/src/chapters/attention/chapter.json#L3-L12)

## 5 · RNN ve LSTM

### Güçlü uygulamalar

- Aynı anlık ivme ile farklı yer değiştirme örneği belleğe gerçek ihtiyaç doğuruyor. Pencereli MLP ve zamanda evrişim, RNN'i tek seçenek gibi sunmuyor. Tek katlı doğrusal sistemden iki durum değişkenine ve oradan tekrarlayan hücreye geçiş, önceki CNN bölümündeki ağırlık paylaşımına bağlanabilecek güçlü bir fikir. [Teori](../web/src/chapters/rnn/theory.ts#L87-L158)
- Eğitilmiş ve eğitim öncesi ağırlıkları karşılaştıran açılmış şema, seçili hücreyi aynı model ve aynı zamandaki İç yapı görünümüne taşıyor. Gerçek ileri geçişten gelen nöron ve kapı değerlerini ayrı incelemek, burada şemayı bir çizimden ölçüm aracına dönüştürüyor. Nöron ve zaman için tuval dışı denetimler var. [Şema](../web/src/chapters/rnn/schematic.ts#L194-L323) · [İç yapı denetimleri](../web/src/chapters/rnn/inside.ts#L272-L388) · [Geçiş testi](../web/tests/e2e/rnn.spec.ts#L205-L216)
- Aktivasyonsuz RNN'in öğrenilen durumundan yer değiştirme ve hızın koordinat dönüşümüyle okunması, «bir nöron bir fiziksel niceliktir» kolaycılığını önlüyor. Birim testi, dönüşümü eğitim kayıtlarında kurup ayrı test kayıtlarında kontrol ediyor. Sönüm, tepe ve kalıcı ötelenmenin birlikte okunması da iyi bir model değerlendirme örneği. [Durum kartı](../web/src/chapters/rnn/inside.ts#L648-L715) · [Durum testi](../web/tests/unit/rnn-inside.test.ts) · [Deprem sonuçları](../web/src/chapters/rnn/earthquake.ts#L495-L547)
- Alıştırmalarda «kesinlik yerine duyarlılık» gibi makul yanlışlara geri bildirim var. Canlı deneyde gürültülü sağlam doğrulamadan eşik çıkarılıp ayrı sağlam ve hasarlı test kayıtlarının sayılması özenli. Sabit tohum iki koşulu karşılaştırılabilir yapıyor. [Alıştırmalar](../web/src/chapters/rnn/questions.ts#L938-L1005) · [Alarm deneyi](../web/src/chapters/rnn/theory-demos.ts#L636-L715)

### Bulgular

#### R5-01 · P1 · MLP girdisi sıralıdır, pencere uzunluğu ve kayıt uzunluğu ayrı kavramlardır

Teori ilk paragrafta MLP'nin girdisine «sırasız bir sayı listesi» diyor. Yoğun katman her girdi konumu için ayrı ağırlık taşıyor. Örneğin iki girişli `y = 2x₀ − x₁`, `[1, 0]` için `2`, `[0, 1]` için `−1` verir. Bölümün söylediği asıl farklılık, Bölüm 2'deki MLP'nin zaman boyunca ilerleyen bir durumunun olmaması. Aynı kartın «kaydın uzunluğu sabitlenir» ifadesi de kayan pencerenin örnek sayısı ile toplam kayıt süresini karıştırıyor. Sabit pencere, kayıt boyunca tekrar uygulanabilir. [Teori 1](../web/src/chapters/rnn/theory.ts#L87-L105) · [Pencereli MLP](../RNN_Earthquake.py#L395-L426)

**Kabul ölçütü** olarak aynı değerlerin yerini değiştirip çıktıyı gözleyen iki girişli örnek kullanılsın. Öğrenci RNN'in farkını «sırayı gören ağ» yerine «aynı güncellemeyi tekrar kullanan ve durum taşıyan ağ» olarak açıklayabilsin.

#### R5-02 · P1 · Güçlü kayıtlara ilişkin doyma açıklaması kendi verisiyle uyuşmuyor

Teori, Deprem ve özet cevapları, doğrusal binada güçlü depremlerdeki hatayı tanh veya sigmoide doyma olarak bağlıyor. İç yapı aynı olguyu daha dikkatli anlatıyor ve eşiklerin sabit tanımını veriyor. Dağıtılan ağırlıklarla 50 test ve 50 güçlü kaydı tekrar hesapladım. Aktivasyon payları her kayıtta hesaplanıp kayıtlar üzerinden ortalandı. [Teori ve cevaplar](../web/src/chapters/rnn/theory.ts#L243-L279) · [Deprem notu](../web/src/chapters/rnn/earthquake.ts#L554-L575) · [İç yapı açıklaması](../web/src/chapters/rnn/inside.ts#L981-L1029) · [Doyma eşikleri](../web/src/engines/rnn/signals.ts#L209-L231)

| Elastik bina | Test → güçlü NRMSE | `\|a\| > 2` tanh girişi, test → güçlü | `\|a\| > 4` sigmoid girişi, test → güçlü |
| --- | --- | --- | --- |
| tanh RNN | 0,058 → 0,239 | %0 → %0 | σ kullanılmıyor |
| GRU | 0,030 → 0,187 | %0 → %0,010 | %0 → %0 |
| LSTM | 0,021 → 0,201 | %2,824 → %2,829 | %0 → %0 |

Akan binanın LSTM'inde karşı örnek de ölçüldü. Tanh doyma payı %0,903'ten %5,702'ye çıkıyor. Sonuç, doymanın bina ve modele bağlı gözlem olarak öğretilebileceğini gösteriyor. Elastik binada verinin desteklediği açıklama, eğitim büyüklüğü aralığı dışında doğrusal olmayan modelin hata artışı. Öğrenciye önce aynı kaydı PGA ile ölçekletip tepe hatasını gözletmek, ardından doyma yüzdesini açmak daha öğretici olur. Teori, Alıştırma ve Deprem metninin aynı tanım ve deney sonucunu kullanması kabul ölçütü olmalı. [Üretilen kayıtlar](../web/src/engines/rnn/quake.ts) · [Dağıtılan koşular](../web/public/data/rnn-models.js)

#### R5-03 · P1 · Doğrudan bellek yolu, bütün LSTM gradyanına eşitleniyor

Teori'deki `∂cₜ/∂cₜ₋₁ = fₜ`, önceki gizli durum ve kapı değerleri sabit tutularak ele alınan doğrudan hücre yolu için doğru. «Yalnızca f ile çarpılır» genellemesi, `hₜ₋₁` üzerinden kapılara gelen diğer gradyan yollarını siliyor. Motorun geri geçişi iki yolu da topluyor. `f = 0,99` sabit kaldığında doğrudan yolun 100 adımda yaklaşık %37'yi taşıması da «1'e yakınsa yüzlerce adım neredeyse kaybolmadan» ifadesinin koşula bağlı olduğunu gösteriyor. Ayrıca özet cevabı «dört kapı» derken anlatım doğru biçimde üç sigmoid kapısı ve bir tanh aday güncellemesi gösteriyor. [Teori 7](../web/src/chapters/rnn/theory.ts#L218-L231) · [Özet](../web/src/chapters/rnn/theory.ts#L274-L279) · [Geri geçiş](../web/src/engines/rnn/cells.ts#L315-L359)

Ana anlatım için `g` aday güncellemesini ayrı adlandırıp doğrudan hücre yolunu kalın çizgiyle gösterin. İleri seviye notta `diag(fₜ)` ve gizli durumdan geçen diğer yolları çizmek yeterli. Teori'nin `Wᵏ` açıklaması da doğrusal örneğe bağlansın. Tanh RNN'de her andaki Jacobian çarpılır, özdeğer üzerinden verilen basit katsayı genel bir garanti sunmaz. Kabul örneğinde 0,9 ve 0,99 unutma kapılarının aynı adım sayısından sonra taşıdığı pay birlikte okunabilmeli. [Teori 6](../web/src/chapters/rnn/theory.ts#L197-L215) · [Matematik](../web/src/chapters/rnn/mathtab.ts#L550-L662)

#### R5-04 · P2 · Alarmın hangi sensörü kullandığı ve eşiğin neyi ifade ettiği işlemin yanında görünmüyor

Deprem kartı eğitimli ağın girdisi olarak zemin ivmesini doğru tanıtıyor. Alarm ise ağın tahminiyle seçilen binanın Newmark yer değiştirmesini karşılaştırıyor. Gerçek uygulamada bu ikinci sinyalin ayrıca ölçülmesi veya tahmin edilmesi gerekir. «Gerçek (Newmark)» ve sallanan «gerçek bina» etiketini «referans simülasyon» şeklinde okuyabilmek, animasyon ile saha verisi arasındaki ayrımı görünür yapar. Teori deneyi gürültüyü iki sinyale uyguluyor ve gürültülü sağlam doğrulamayla eşiği yeniden çıkarıyor. Deprem kartındaki gürültüsüz tek kayıtla aynı bağlam görünümüne sahip olduğunda bu ayrım kolayca kaçıyor. [Deprem kartı](../web/src/chapters/rnn/earthquake.ts#L340-L354) · [Sonuç ve alarm](../web/src/chapters/rnn/earthquake.ts#L495-L605) · [Gürültü modeli](../web/src/chapters/rnn/lessons.ts#L79-L100)

Eşiğin `0,004431…`, varsayılan 17. test kaydının hatasının `0,004181…` olduğunu aynı motorla ölçtüm. İkisi de arayüzde `0,004` görünüyor. Kıyas işlemini ve gerektiğinde bir ek ondalığı gösterin. Kalibrasyon yüzdeliği ile yeni test kayıtlarındaki yanlış alarm payı ayrı okunmalı. Elli kayıtta bir sonuç iki yüzde puanı değiştirir. Alıştırmaya «%0,5 hasarı 50/50 gördük» sonucunun başka bir ölçüm ve binaya taşınıp taşınmayacağı sorusu eklenebilir. [Karar karşılaştırması ve biçimleme](../web/src/chapters/rnn/earthquake.ts#L589-L605) · [Alıştırma](../web/src/chapters/rnn/questions.ts#L1068-L1097)

#### R5-05 · P2 · İç yapı hızlı açılıyor, ancak hangi katmanı okumalı sorusu öğrenciye kalıyor

Tek ekranda hücre çizimi, zaman boyunca sinyal şeritleri, ağırlıklar ve doyma ayrıntıları yararlı birer araç. İlk ziyarette aynı anda verildiğinde `h`, `c`, `g`, `f`, tepe, nöron ve ağırlık arasında amaç kaybolabilir. Varsayılan kısa görevde «en büyük yer değiştirmeden hemen önce `f` ne yapıyor» gibi bir soru, hedef zamanı ve nöronu belirleyebilir. Klavyedeki zaman sürgüsü ve önceki/sonraki nöron kontrolleri korunmalı. Seçilen anın verisini küçük bir özet tabloda göstermek, ısı haritasındaki renk farkını metinle karşılaştırmayı da mümkün kılar. Test, sıçrama hedefini ve kullanılan nöronun bütün gösterimlerde tutarlı kaldığını denetleyebilir. [Hücre kartı ve denetimler](../web/src/chapters/rnn/inside.ts#L272-L418) · [Isı haritası](../web/src/chapters/rnn/inside.ts#L517-L568)

**Önerilen okuma sırası.** Aynı ivmeli iki anı göster → tahmin al → iki durum değişkeniyle açıkla → Deprem'de elastik ve akan modeli aynı kayıtta kıyasla → GRU ya da LSTM'nin bir kapısını izle → «daha büyük depremde ve gürültüde sonuç hâlâ geçerli mi» deneyine dön. Özdeğer, BPTT türetimi ve Python koşusu bu akışın yanından derinleşme yolu olarak açılabilir.

## 6 · Tokenizasyon ve gömmeler

### Güçlü uygulamalar

- Unicode, NFC, Türkçe `I/İ`, Zipf ve BPE'ye Türkçe örneklerle başlanması bölümün güçlü kimliği. Küçük oyuncak derlemde birleştirme yaptırıp ardından 210 belgeden öğrenilen BPE'nin gerçek birleştirmelerini açması doğru soyutlama sırası. Alt-kelime ile kelime sonu işaretinin mekanik bağlantısı görülebiliyor. [Teori 1–3](../web/src/chapters/embeddings/theory.ts#L87-L148) · [Birleştirme oynatıcısı](../web/src/chapters/embeddings/tokenizer.ts#L201-L336)
- TF-IDF sınıflandırıcısında bölüşüm belge bazında, terim ağırlıkları yalnızca eğitim paragraflarından kuruluyor. Gömme bölümünde buna ek olarak sayım, word2vec, iki tohum, komşular ve Procrustes bulunuyor. Harita, ilk iki bileşende kalan varyansı ve komşuların daha yüksek boyutta arandığını söylüyor. Kelimeyi haritanın dışındaki kutudan da arayabilmek iyi. [TF-IDF deney kodu](../web/src/chapters/embeddings/theory-demos.ts#L602-L642) · [Harita açıklaması](../web/src/chapters/embeddings/space.ts#L98-L173) · [İki tohum](../web/src/chapters/embeddings/training.ts#L241-L288)
- `E` satırı, bağlam vektörü, nokta çarpımı ve bir SGD adımının ayrı görünmesi «benzerliği önceden sisteme yazdılar» yanılgısına karşı güçlü. Kod ve tarayıcı aynı derlemi taşıyor, `corpus.zip` testte kaynak dosyalarla bayt düzeyinde karşılaştırılıyor. [İç yapı](../web/src/chapters/embeddings/inside.ts#L49-L319) · [Parite ve ZIP testleri](../web/tests/unit/text.test.ts)

### Bulgular

#### G6-01 · P1 · Gömme sözlüğüne girmeyen sorgu kelimesi sahte sonuç listesi üretebiliyor

Anlamsal arama, `meanVector` içinde sözcüğün katkısını ancak hem TF-IDF hem gömme sözlüğünde yer alıyorsa hesaplıyor. Sonuç listesini gösteren koruma ise yalnızca TF-IDF sözlüğüne bakıyor. Derlem dosyasıyla doğrulanan `aashto` sözcüğü paragraf sözlüğünde var, dağıtılan gömme sözlüğünde yok. Anlamsal sorgu vektörü sıfır oluyor, bütün skorlar sıfır kalıyor ve yine de `topK` ilk beş indeksi veriyor. `paslanırsa` gibi iki sözlükte de olmayan örneğin boş çıkması bu durumu kapsamıyor. [Sorgu vektörü ve listeler](../web/src/chapters/embeddings/space.ts#L517-L563) · [Sıralama](../web/src/engines/text/tfidf.ts#L100-L110)

İki arama kolu kendi kullanılabilir kelimelerini ve sıfır-norm durumunu değerlendirsin. Kabul örneği olarak `aashto` metinsel eşleşmeleri gösterebilmeli, gömme sütunu kullanılabilir vektör bulunmadığını açıklamalı. «Az görülen biçim» örneğini önce deneyip sonra sözlük kapsamını açmak da bu düzeltmeyi pedagojik fırsata çevirir. [Arama arayüzü](../web/src/chapters/embeddings/space.ts#L584-L636) · [Mevcut arama E2E'si](../web/tests/e2e/embeddings.spec.ts#L169-L193)

#### G6-02 · P1 · Token parçası, token kimliği ve normalize metin ayrı çıktılar

«BPE her kelimeyi bilinen parçalara böler» kuralı burada yalnızca temel sembolleri zaten eğitimden bilinen kelimeler için geçerli. Parçalar eğitimden oluşan sözlüğe bakıyor ve bulunamayan kimliği `?` gösteriyor. `m² 14,5 αβ 𐐀` girdisinde sayı ve noktalama sözcük çıkarımında kayboluyor, İngilizce modelde Yunan harflerinin kimliği oluşmuyor, iki alfabetik model de `𐐨` parçasını eğitimde bilmiyor. Basit parçalama çıktısı ile bir modele verilebilecek geçerli kimlik dizisi ayrılmalı. [Teori BPE](../web/src/chapters/embeddings/theory.ts#L126-L148) · [Tokenizer sözcük ve kimlikler](../web/src/chapters/embeddings/tokenizer.ts#L102-L161) · [Temel sembol sözlüğü ve `?`](../web/src/chapters/embeddings/page.ts#L94-L100) · [Kimlik gösterimi](../web/src/chapters/embeddings/page.ts#L158-L174)

Birinci kartta normalize ve filtrelenmiş metin satırını, sonra kullanılan BPE'yi, sonra bilinmeyen parça sayısını kısaca gösterin. `?` işareti yardımcı teknoloji için «bu sözlükte kimliği yok» diye okunabilsin. Dikkat ve Transformer'a geçişte sözlük kapsamını art arda ölçmek için Türkçe ekli biçim, birim içeren sayı, noktalama ve bir karakter örneği aynı küçük deneyde kullanılabilir. [Tokenizer açıklaması](../web/src/chapters/embeddings/tokenizer.ts#L185-L192) · [Aşırı genelleme](../web/src/chapters/embeddings/tokenizer.ts#L578-L594)

#### G6-03 · P2 · Türkçenin token bedeli deneyinden geniş genelleme çıkıyor

30 paralel belgenin farklı tokenizerlarla ölçülmesi iyi tasarlanmış bir soru. Teori önce ölçümü Türkçe/İngilizce sözcük sayısı ve iki BPE ile veriyor, ardından büyük modellerde Türkçenin daha pahalı olduğuna genelliyor. Ölçülen 0,96 ve 2,12 oranları bu belgelerin, filtrelemenin, dil örnekleminin ve bu BPE'lerin oranı. Sayılara «token / kelime», «aynı içerikte toplam token» ve «karşılaştırılan tokenizer» başlıklarını aynı görselde verin. Seçilen çeviri paragrafının iki tarafa farklı uzunlukta aktarılmasının paydadaki etkisi de ölçümden görülebilir. [Teori 4](../web/src/chapters/embeddings/theory.ts#L151-L168) · [Bedel deney motoru](../web/src/engines/text/bpe.ts#L283-L315)

#### G6-04 · P2 · Haritayı fareyle keşfetme klavyede eşdeğer bir yol istemektedir

Kelime kutusu bilinen bir kelimeye gitmeyi sağlıyor. Haritadaki bir noktayı önceden adını bilmeden seçmek ve komşulukları keşfetmek ise `pointermove` ve `click` olaylarına bağlı. `role="img"` ve açıklama tuvali tanımlar, keşif işlemini sağlamaz. Dikkat bölümünde aynı bileşen için kullanılan önceki/sonraki nokta yaklaşımı örnek alınabilir. Çok sayıda nokta için seçili dalın etiketli sözcüklerinden açılır liste ve metin olarak «şu an seçili, sekiz komşu» çıktısı daha hızlı bir başlangıç sağlar. [Gömme haritası](../web/src/chapters/embeddings/space.ts#L144-L173) · [Tuval olayları](../web/src/shared/plots.ts#L495-L520) · [Dikkat'teki denetim](../web/src/chapters/attention/senses.ts#L308-L347)

#### G6-05 · P3 · Derlem aramasında bulguyu doğrulayabilmek için metin kökeni bir adım uzakta

Arama kartı başlık, dal, skor ve 260 karakterlik kırpılmış paragraf gösteriyor. Tam paragrafa ve derlemdeki belgeye geçiş, «benzer belirdi, gerçekten ilgili mi» sorusunu öğretilebilir yapar. Bir iyi, bir konu olarak yakın fakat sorgunun istediğini yanıtlamayan örneği yan yana vermek, kosinüsün arama skoru olmasını modelin doğruluğundan ayırır. Derlemin model üretimi ve model incelemesinden geçtiği açıklaması korunmalı. Özellikle inşaat örnekleri deney malzemesi olarak etiketlenmeli. [Arama sonuçlarının sunumu](../web/src/chapters/embeddings/space.ts#L561-L581) · [Derlemin kökeni](../corpus/README.md#L7-L21)

**Önerilen okuma sırası.** `Kolonlarımızdakiler` ve noktalama içeren bir cümleyi ver → token sınırını tahmin ettir → üç BPE birleştirmesi yaptır → BPE kimliğiyle `E` satırının iki ayrı işlem olduğunu göster → bir sorguyu iki yöntemle ara → `basınç`ın tek vektöründeki iki alanı gözle. Zipf/Heaps, PPMI-SVD, SGNS ve hizalama ayrıntısı ayrı oturumda daha rahat sindirilir. Var olan iki oturum önerisi ilk başarılı etkileşimden sonra tekrar görünür kılınabilir. [İki oturum önerisi](../web/src/chapters/embeddings/theory.ts#L29-L43)

## 7 · Dikkat mekanizması

### Güçlü uygulamalar

- Tek vektörün sınırından yumuşak eşleşmeye, ardından ölçek ve Q/K/V'ye ilerliyor. `basınç` örneği statik gömmeyi hatırlatıyor. Konumsuz ağda cümleyi karıştırıp aynı maskenin tahminini izlemek, permütasyon özelliğine doğrudan kanıt sağlıyor. [Teori başlangıcı](../web/src/chapters/attention/theory.ts#L29-L79) · [Konum deneyi](../web/src/chapters/attention/theory.ts#L214-L233)
- Dikkat haritası satır odaklı okuma, hücre ağırlıkları ve gerçek kelimenin sırasını gösteriyor. İç yapı, girdi ve konum kodu, sorgu/anahtar/değer, ölçek, ağırlıklı toplam ve sınıflandırma çıktısını modelden üretiyor. En önemli uyarı da yerinde. Yüksek karışım ağırlığı tek başına sınıflandırma kararının kanıtı olarak öğretilmiyor. [Harita](../web/src/chapters/attention/attend.ts#L141-L198) · [İç yapı](../web/src/chapters/attention/inside.ts#L113-L246) · [Dikkat ağırlığının yorumu](../web/src/chapters/attention/theory.ts#L235-L253)
- Sıklık tabanının eklenmesi, top-1/top-5 ile kaybın birlikte gösterilmesi ve düşük mutlak başarıyı saklamamak iyi. Aynı cümlede tekrarlayan sözcüğün komşusunu dışarıda bırakma ve «düz ortalama konu dallarını daha iyi ayırabiliyor» sonucu da korunmalı. [Eğitim tablosu](../web/src/chapters/attention/training.ts#L90-L179) · [Anlamlar deney kodu](../web/src/chapters/attention/senses.ts#L93-L118) · [Komşuluk tablosu](../web/src/chapters/attention/senses.ts#L474-L484)

### Bulgular

#### D7-01 · P1 · Başarı örneklerinin seçimi ve eğitim verisine ilişkin ifade, gördüğümüz tahminleri fazla güçlü gösteriyor

Dikkat haritasındaki örnekler, ana modelin doğru kelimeyi birinci bildiği ve iki kontrolün üçüncü veya daha alt sıraya koyduğu örneklerden elle listelenmiş. Kod yorumu seçim kuralını açıkça yazıyor. Arayüz yalnızca «test belgelerinden, eğitimde hiç görmedi» diyor. Dağıtılan ağırlıkları yeniden çalıştırdığımda ana model listedeki **11 örneğin tamamında** birinci bildi. Kontroller doğru cevabı 4–18. sıraya koydu. Bütün 7.204 test boşluğunda ana modelin top-1 oranı yaklaşık %6,2. Seçili örnekler mekanizmaya giriş için kullanışlı ve genel performansı kestirmek için yanlı. Ayrıca gömme başlangıcı ve sözcük sözlüğü test belgelerini de kullandı. Etkinin küçük olduğu veya aynı başlangıçtan dolayı model sıralamasını etkilemeyeceği eldeki karşılaştırmadan çıkarılamaz. [Örnek seçim şartı](../web/src/chapters/attention/page.ts#L48-L64) · [Arayüz açıklaması](../web/src/chapters/attention/attend.ts#L266-L270) · [Bölüşüm ve açıklama](../web/src/chapters/attention/training.ts#L160-L179) · [Sözlük bölüşümü](../web/src/engines/attention/sentences.ts#L91-L131)

İlk örneğin yanında «mekanizmanın iyi çalıştığı seçilmiş örnek» yazılsın. Ardından aynı test havuzundan sabit tohumlu örnek ile üç modelin de yanıldığı bir örnek seçilebilsin. Yüzdelerin yanında «testten önce öğrenilmiş bütün temsil» adımı ayrı kaydedilsin. Temiz ölçüm için bu bölümün sözcük sözlüğü ve word2vec dahil bütün ön öğrenmenin yalnızca eğitim belgelerinde yapıldığı bir koşu gerekli. Mevcut kayıt, yöntem farkını anlatan deney olarak tutulabilir. Kabulde geçiş kartındaki, Harita'daki ve Eğitim'deki cümleler aynı deney tanımını kullanmalı.

#### D7-02 · P1 · Eşit ağırlık ile konumsuz dikkat doğrudan karşılaştırıldığında iki etken değişiyor

Dağıtılan veri üzerinden ayarları tekrar okudum. Ana model `attention + sin`, eşit ağırlık kontrolü `uniform + sin`, üçüncü model `attention + none`. Eşit ağırlık, diğer tokenlara verilen katsayıyı sabitler. Girdide konum kodları, değer ve çıktı izdüşümü, artık bağlantı ve maskenin kendi konum vektörü kalır. «Düz ortalama» kısa adı bu ayrıntıyı gizliyor. Ana modeli her kontrol ile ayrı kıyaslamak birer ayar değiştirir. Eşit ağırlıkla konumsuz dikkati kıyaslayıp konumsuz dikkati «biraz süslü düz ortalama» saymak, ağırlık ve konumun etkilerini karıştırıyor. [Deney ayarları](../Attention_Corpus.py#L695-L700) · [Model etiketleri](../web/src/chapters/attention/page.ts#L35-L46) · [İleri geçiş](../web/src/engines/attention/model.ts#L188-L217) · [Teori karşılaştırması](../web/src/chapters/attention/theory.ts#L214-L231)

Eğitim tablosunda «Ağırlıklar» ve «Konum» sütunları açılmalı. Önce aynı konumla sabit/öğrenilen ağırlık, sonra aynı ağırlık kuralıyla konumlu/konumsuz gösterilmeli. Dördüncü `uniform + none` deneyi iki etkenin birlikte etkisini okumayı mümkün kılar. Kaybın daha iyi olması, doğru kelimeye ortalamada daha iyi olasılık atanmasıyla uyumlu. Olasılık kalibrasyonu veya her cümlede daha iyi sıralama gibi bir sonuç için kendi ölçüsü gerekir. [Gösterilen ölçüler](../web/src/chapters/attention/training.ts#L90-L179)

#### D7-03 · P2 · Anlamlar grafiği dal etiketini ölçüyor, sözcük anlamını dolaylı inceliyor

«Bağlam anlamı ayırıyor» cümlesindeki doğrudan ölçü, bir sözcük geçişinin en yakın komşusunun aynı inşaat dalında bulunma oranı. Bütün derlemde çalışıyor, aynı cümleyi dışlıyor, aynı belgedeki başka cümleyi dışlamıyor. Aynı alanın kelime seçimi, benzer cümle kalıpları ve belge üslubu da bu puanı yükseltebilir. PCA grafiğinin görsel kümeleri bu ayrımı tek başına açıklamıyor. [Anlamlar hesapları](../web/src/chapters/attention/senses.ts#L84-L118) · [Yorum](../web/src/chapters/attention/senses.ts#L474-L484) · [Teori 8](../web/src/chapters/attention/theory.ts#L235-L245)

Grafikte «alan komşuluğu» ifadesi kullanılmalı. Bir deneyde komşular farklı belgelerden seçilsin. Daha ileri bir adım olarak 12–20 cümle için insan tarafından açıklamalı bir sözcük-anlam etiketi ekleyip dal ve anlam etiketleri yan yana görülebilir. Kabul örneği, aynı dalda kullanımı farklı olan veya iki farklı dalda aynı anlamda kullanılan bir çift içermeli.

#### D7-04 · P2 · Haritadaki «seçilen sözcüğü gizle» ayarı yazılı maskelerin durumunu açıklamıyor

Kod, yazılı `[MASK]` veya `_` işaretini seçimden bağımsız biçimde maske kimliğine dönüştürüyor. «Seçilen kelimeyi gizle» kapatıldığında yazılı maskeler kalıyor. Açıkken kullanıcı başka kelimeye tıklarsa o da maskeleniyor. Bu, çok maskeli eğitimle uyumlu olabilir, fakat ekranda hangi boşlukların gerçekten modele girdiği ve hangisinin tahmin edildiği açık olmalı. Ek olarak tarayıcının ayırıcı yer tutucusu `qqboslukqq`, gerçek metinde aynı dizeye rastlayınca onu da maskeliyor. Okumaya dayalı Node denemesinde `qqboslukqq basınç _` iki maske üretti. Python `encode` başka bir geçici dize kullanıyor, dolayısıyla her iki tarafta farklı çakışma var. [Harita girdi ve tahmin](../web/src/chapters/attention/attend.ts#L64-L106) · [Tahmin edilen konum](../web/src/chapters/attention/attend.ts#L289-L325) · [Tarayıcı kodlama](../web/src/engines/attention/sentences.ts#L135-L154) · [Python kodlama](../Attention_Corpus.py#L403-L411)

Maskeyi sözcükten ayrı giriş öğesi olarak taşıyın. Metinde girilen boşluklarla geçici gizlemeyi görünür biçimde ayırın. Kabul örnekleri boş giriş, tek sözcük, iki yazılı `[MASK]`, seçilen farklı sözcük ve iki geçici dizenin doğal girdi olarak kullanılması. Hem Python hem tarayıcı aynı kimlik dizisini üretmeli. [Mevcut tarayıcı kenar durumları](../web/tests/e2e/attention.spec.ts#L62-L112) · [Kodlama parite testi](../web/tests/unit/attention.test.ts)

#### D7-05 · P2 · İlk karşılaşmada gösterilen `d` ile gerçekten kullanılan başlık boyutu karışabiliyor

Teori 5, öz-dikkati önce tek başlık formülüyle anlatıp aynı bölümde ana modelin 50 × 50 matrislerine geçiyor. Canlı modelde skor böleni `√25 = 5`. İki başlığa geçişte `d_model` ve `d_k` ayrımını matris boyutlarının yanına almak, okuyucunun gerçek sayı üzerinden `√50` sonucuna gitmesini önler. Benzer bir sınır, «öz-dikkat sırayı görmez» cümlesi için geçerli. Permütasyon simetrisi bu deneyde konum bilgisi ve konuma bağlı maske olmadığında geçerli. Bu koşul 8. bölümde nedensel maskeye geçişi temizler. «Türkçede fiil sona» yerine örnekte değişen sıfat–isim eşleştirmesiyle ilerlemek yeterli. [Teori 5 ve 7](../web/src/chapters/attention/theory.ts#L172-L231) · [Başlık ve cevaplar](../web/src/chapters/attention/theory.ts#L235-L275) · [Bir başlığın sayısal hesabı](../web/src/chapters/attention/inside.ts#L151-L200)

#### D7-06 · P3 · Eğitim, üretim ve açıklama aynı cümleyle bağlanabilir

Dikkat haritasında seçilen kelime ve model durumu sekme içinde korunuyor. İç yapı sekmesi kendi örneğini, hedefini ve başlığını kuruyor. Aynı cümleye iki kez seçim yapmak yerine «bu satırı İç yapı'da hesapla» eylemi cümleyi, hedef konumu ve başlığı devretsin. Tek bir satırı tabloyla önce okuyup tam matrise sonra geçen dar ekran düzeni, açıklama açısından da güçlü. Son adımda yüksek ağırlıklı ve düşük ağırlıklı iki sözcüğün ayrı ayrı gizlenip tahmin kayması karşılaştırılabilir. Bu deney, pertürbasyonun yeni bir girdi oluşturduğunu da anlatsın. [Harita durumu](../web/src/chapters/attention/attend.ts#L32-L60) · [İç yapı denetimleri](../web/src/chapters/attention/inside.ts#L42-L113) · [Teori özeti](../web/src/chapters/attention/theory.ts#L263-L275)

**Önerilen okuma sırası.** `basınç`ın iki cümlesinde hangi kelime bilgi veriyor diye sor → üç değerle ağırlıklı ortalama yaptır → aynı cümlenin tek Q/K/V satırını hesaplat → seçilen başarılı ve rastgele boşluğu yan yana göster → cümleyi karıştır → maskeli boşluk ile bir sonraki token görevini iki örnekte kıyasla. Öğrenci, Transformer'a geçmeden önce aynı terimlerle `gösterilen bağlam`, `tahmin edilen konum`, `başlık ölçeği` ve `eğitim hedefi` kavramlarını açıklayabilmeli. [Transformer köprüsü](../web/src/chapters/attention/theory.ts#L277-L280)

## Test ve devam planı

- **Bu turda çalıştırıldı.** Node 22.23.1 ile `rnn.test.ts`, `rnn-inside.test.ts`, `text.test.ts`, `attention.test.ts` toplam **61/61 geçti**. Bunlar sismik üreteç, modeller ve gradyanlar, BPE ve sözcük vektörleri, maskeli dikkat ve PyTorch/Python paritesini kapsıyor. Sayısal okumalar mevcut veri dosyalarından ayrıca tekrar hesaplandı. Bu bölüm dosyasının bulguları için yeni bir tarayıcı profili çalıştırılmadı. Cihaz üzerindeki kaydırma, yardımcı teknoloji duyuruları ve ekran renkleri kaynak üzerinden değerlendirildi. Python deneyleri baştan eğitilmedi.
- **İlk teslim.** R5-01–03, G6-01–02, D7-01–02 ve D7-05. Hesap ve arayüz aynı deney sözlüğünü kullansın. «Tahmin → sonucu gör → nedenini kendi cümlenle açıkla» minik turunun her bölümün ilk iki dakikasına sığdığı bir öğrenci denemesi yapın.
- **İkinci teslim.** Alarm karşılaştırması, sıfır vektör, yazılı maskeler, karışık Unicode ve klavye keşfi için odaklı regresyonlar. Aynı cümle ve seçili konumu Dikkat haritası → İç yapı arasında, aynı kayıt ve anı Deprem → İç yapı arasında aktararak devam yolunu netleştirin. İlk açılışta bir görev, ardından tam deney kartları gösterilebilir.
- **Yeni bölüm adayı.** Transformer'dan sonra «Arama, kaynak ve cevap» iyi bir devam. Önce `aashto` benzeri seyrek sorguda sözcük araması ve gömme aramasının kapsam farkını ölçtürün. Sonra bir paragrafı getirip cevap ile kaynağı eşleştirin. Paragraf getirme başarısı ve cevabın kaynağa dayanması ayrı ölçüler olsun. Yeni mimari yığınına ihtiyaç duymadan mevcut derlemi ve arama araçlarını kullanır.
- **Mevcut bölüme eklenebilecek laboratuvar.** «Aynı sınav, farklı modeller» küçük ölçüm laboratuvarı. Başarılı örnek seçimini rastgele örnekle, temiz test ile sızıntılı temsili, %99'luk eşik ile test yanlış alarm oranını karşılaştırın. Böylece veri bölme ve geçerli karşılaştırma, her model ailesinde tekrar kullanılan bir alışkanlık olur.
