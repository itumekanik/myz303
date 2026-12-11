# Doğrulama kaydı

## Anlık görüntü ve yöntem

- İncelenen kaynak `903cc4b`, dal `main`, ders sürümü `1.10.0`. Derleme için Windows’ta sistem PATH’indeki eski Node yerine kurulu Node `22.23.1` kullanıldı. Kaynak dosyalar, önceki denetimler, üretilmiş veri ve ağırlıkların ilgili parçaları, mevcut birim ve Playwright testleri okundu. Öğrenci görevleri için kod yolu, kopya girdi, beklenen sayı ve görünür sonuç birlikte değerlendirildi. [Node gereksinimi](../web/package.json#L8), [CI](../.github/workflows/web.yml#L105).
- Rapor yazımı `review2/` ile sınırlı. Derleme, Playwright çıktıları ve gerçek Python sunucusu denemesi geçici kopyada yürütüldü. Var olan yerel web derlemesi de seçili görsel/etkileşim tekrarlarında salt okunur olarak açıldı. Bu derlemenin sayfa altında bildirdiği commit `2175eb1`. Sonraki kaynak farkları arasında Transformer Üretim’de yeni başlangıca tıklama düzeltmesi var. Seçili görsel ve elle kurulan karşı örneklerin sürümü raporun ilgili yerinde belirtiliyor.

## Çalıştırılan denetimler

| Kontrol | Sonuç | Ne kontrol edildi? |
| --- | --- | --- |
| Birim testleri | **436 geçti, 0 başarısız**, 48 test grubu. | Gradient ve Python–JS paritesi, model ağırlıkları, deterministik örnekler, arama ve vaka hesapları, alıştırma sayılarını oluşturan yordamlar, bölüm keşfi. Alt bölüm raporlarında geçen 339, 61 ve 15 sayıları bu paketteki hedefli koşulardır. |
| Tip denetimi, ESLint, Prettier | **Geçti.** | `tsc --noEmit`, `eslint .` ve paketin Prettier kontrolü. Depo dosyalarına format uygulaması yapılmadı. |
| Yeni web derlemesi | **Geçti.** | Geçici kopyada bir ana sayfa, sekiz bölüm, veri ve vendor paketleri üretildi. İlk kopya komutu bağımlılıkların `dist` alt dizinlerini de hariç bırakmıştı. Kopya kapsamı düzeltildikten sonra güncel kaynak normal derleme ile başarılı oldu. |
| Chrome, HTTP ve `file://` | Tam turda 250 test için 243 `ok`, proje koşuluyla 7 atlama gözlendi. | Geçici derlemede `test:e2e` ile aynı iki profil. Son test sonucu geldikten sonra süreç kapanmadı. Sonlandırma nedeniyle toplu başarı kodu alınamadı. |
| Chrome, hedefli HTTP ve `file://` tekrarı | **16 geçti, çıkış kodu 0.** | Sunucu yaşam döngüsü ayrı yönetilen geçici derlemede iki modda ana sayfa ve temsilî bölüm görevleri. Yeni GPT başlangıcı, YOLO çıkarımı, RNN kayıt karşılaştırması, gömme araması, Attention tahmini, CNN geçişi ve MLP XOR dahil. |
| Chrome, dar görünüm | **9 giriş açıldı**, sayfa genişliği her birinde `320/320`, ilk yüklemede yakalanan sayfa hatası `0`. | Yerel hazır derlemede ana sayfa ve 8 Teori girişi, görünür sekmeler ve yaklaşık başlık yüksekliği. Transformer’da End tuşu Alıştırma sekmesini seçip odakladı. |
| Python Perceptron ve MLP | **Geçti.** | AND/OR/NAND `%100`, XOR `%50` (tek perceptron), MLP XOR `4/4`, iki hilal test `%90,5`. Elle geri yayılım ve merkezî fark arasında `9,1×10⁻¹²` en büyük fark. |
| Gerçek Python HTTP paneli | **200 yanıtları, protokol sürümü 5**, HTML sunucu modu ile işaretli. | Geçici dizinde gerçek `TrainingSession` ve `InferenceEngine` ile `/api/status` ve `/`. Bu deneme canlı eğitim veya checkpoint yazımı başlatmadı. [Panel](../dashboard.py#L648), [web protokolü](../web/src/engines/cnn/backend.ts). |

## Görsel örneklem

Chrome’da her bölümden bir ana görünüm kontrol edildi. Örneklem açık ve koyu temayı, masaüstünü ve 320/390 piksel dar ekranı içeriyor. Tek bir bölümün bütün tema, ekran, dil ve etkileşim durumlarını kapsamaz.

| Görünüm | Ekranda görülen ve önerilen ilk değişiklik |
| --- | --- |
| Perceptron · nöron | Tıklanan girdi, ağırlık, `z`, çıkış ve vurgulu tablo satırı birbirini destekliyor. İlk öğrenme rotası için en iyi örnek. Başlangıç sorusunu bu kartta, tüm kontrollerin yakınında tutun. |
| MLP · deneme | Koyu temadaki karar çizgisi okunaklı, daire/çarpı ve test halkası sınıfları ayırt ediyor. 960×820’de beş deney önerisi ve büyük düzlem, asıl eğitim kontrollerinden önce geliyor. İlk deney için ayar ve tek epoch düğmesini görünür alana çekin. |
| CNN · çıkarım | Tuval, tahmin ve test örnekleri 1200 pikselde aynı sırada. İlk beklemede yükleme ve boş durum yazıları görünüyor. Sabit eğitim öncesi/sonrası kontrolü katmanların alt sağını örtmeye aday. Görselin değerlendirme kaynağına başlık yakınında yer verilebilir. |
| YOLO · tespit | Uydu galerisi, yükleme anında da ilk görseli sağlıyor. İki uydu örneği aynı şehir adıyla tekrarlanıyor ve seçili örneğin kimliği yalnız alt kartta tam görünüyor. Küçük karta kısa örnek kimliği eklemek karşılaştırmayı anlatmayı kolaylaştırır. |
| RNN · deprem | Girdi ve çıktı zaman eksenlerinin üst üste hizalanması iyi. Varsayılan elastik kayıtta çizgiler üst üste geldiği için hata çok az görünür. Hata görünümü veya yakınlaştırma bir adımda açılabilir. Alarm satırında `hata 0,004` ve `eşik 0,004` yan yana görünürken karar tam duyarlılıkla hesaplanıyor. Yuvarlama eşitliği olduğunda fazladan basamak ya da `hata − eşik` değerini verin. [Alarm satırı](../web/src/chapters/rnn/earthquake.ts#L589) |
| Gömmeler · tokenizer | 390 pikselde giriş, dil anahtarı ve kelime parçaları rahatça sarılıyor. İlk Türkçe örnek bir donatı kuralı gibi okunabiliyor ve İngilizce eşi aynı mevzuat atfını içermiyor. Benzer ekleri ve noktalama etkisini yansız bir örnek cümleyle öğretmek, dil karşılaştırmasının girdilerini eşler. [Hazır cümleler](../web/src/chapters/embeddings/tokenizer.ts#L34) |
| Dikkat · harita | Sıcaklık hücrelerinde ad ve sayının birlikte bulunması güçlü. 1200×850’de cümle ve iki başlığın dağılımı görünür, üç tahmin sütunu aşağıda kalıyor. İlk seçili kelimede en az ilk tahmin ve doğru yanıtın sırasını yakın tutmak ilk gözlem döngüsünü tamamlar. |
| Transformer · üretim | Koyu temada 390 pikselde eylemler okunuyor. Bir sonuç görmeden önce sıcaklık, top-p, top-k, token sayısı ve seed geliyor. İlk turda “Bir token yaz” ile ilk üç aday, ikinci turda diğer örnekleme ayarları daha düşük başlangıç yükü sağlar. |

## Kanıt düzeyleri ve sınırlar

- **Kaynak ve yeniden hesaplama.** Perceptron marjı, iki sekmede cevap üstüne yazılması, veri bölmeleri, YOLO eşleşme mantığı, RNN eşik karşılaştırması, sıfır vektör araması ve Attention hazır örneklerinin sıraları yeniden izlenebilir. Girdi, ilgili sayı ve kod bağı raporlarda bulunuyor. [Perceptron ve MLP](02-perceptron-mlp.md), [görüntü hattı](03-cnn-yolo.md), [dizi ve dikkat hattı](04-rnn-gommeler-dikkat.md).
- **Görünür işlev bozukluğu.** MLP örneğinde veri sayısı `120 → 121`, eğitim doğruluğu `%57 → %58`, kayıp yaklaşık `0,684` olarak kalıyor. Transformer’da eğitim paragrafından alınan bir istem ve yalnızca bir yeni token ile kopya kartı `%96,6` gösterebiliyor. Boş metin puanı ve ViT temizleme durumu da mevcut Chrome derlemesinde tekrarlandı. Bunlar, tarayıcı testleri yeşil olduğunda da öğrenci deneyiminde görülebilecek hata tipleri. [PM-04](02-perceptron-mlp.md), [TF bulguları](05-transformer-gpt-vit.md).
- **Kapsam dışında kalan doğrulamalar.** Firefox/WebKit ve gerçek Android/iOS cihazları, ekran okuyucuyla tam görev turu, uzun GPU/CPU eğitimleri, trafik altında yükleme süreleri, yayınlanmış sitenin ZIP dağıtımı ve derlemdeki tüm mesleki ifadelerin uzman incelemesi bu koşuda kapsam dışı. Yazılan görsel ve pedagojik kabul ölçütleri bir kullanıcı çalışmasında ayrıca sınanabilir. [Tarayıcı matrisi](../web/playwright.config.ts), [derlem kökeni](../corpus/README.md#L8), [pilot görevler](06-yol-haritasi.md).

## Sonraki düzeltmeler için önerilen test biçimi

| İncelenen davranış | Testin sorması gereken soru |
| --- | --- |
| Bir sonuç panelin durumu değişince güncellenir. | A isteği sürerken B’yi seçince ve Temizle’ye basınca tüm sayılar/görseller B’ye ya da boş duruma mı ait? |
| Bir karşılaştırma tek bir ayarı değiştirir. | Seed, örnek grubu, tokenizer, değerlendirme ufku, skor birimi ve payda aynı mı? |
| Bir sayı doğru hesaplanmıştır. | Bir karşı örnek veya sınır değeri beklenen sonucu üretiyor mu? Örneğin aynı nesneye iki kutu, sıfır normlu sorgu, pencere oluşturamayan GPT girişleri. |
| Bir etkileşim anlaşılır ve yapılabilir. | Klavye ve dokunmayla aynı görev aynı sonuca ulaşıyor mu? Ekrandaki durum ve geri bildirim, görev sırasında kendi kendini açıklıyor mu? |
| Bir açıklama öğrenciyi sonraki işe taşır. | Öğrenci yeni örnekte aynı prensibi kullanıp kısa bir gerekçe söyleyebiliyor mu? |
