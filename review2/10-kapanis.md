# Astra dalında dersin kapanışı

Yerel derlemede [dersi başlatın](../web/dist/index.html) veya [RAG bitirme deneyini açın](../web/dist/retrieval.html#alistirma/rr-course-finish). Sayfalar `web` dizininde `npm run build` ile hazırlanır. Bu kayıt güncel rota ve son düzeltmeleri gösterir. Önceki kaynak ve deney ayrıntıları [uygulama durumunda](08-uygulama-durumu.md) bulunur.

| Bölümler | Öğrencinin kapanışta sınayabileceği davranış |
| --- | --- |
| Perceptron ve MLP | Sıra tohumuyla aynı Perceptron koşusunu yeniden başlatın. MLP’de aynı ilk ağırlıklarla aktivasyonu değiştirin, doğrulama ile bir koşu seçin ve sonra ayrılmış test sonucunu açın. |
| CNN ve YOLO | Gerçek MNIST örneğinde güçlü bir yanlış tahmini inceleyin. CNN kanalları arasında ortak renk ölçeği kullanın. YOLO’da eşik, eşleştirme ve ölçüm paydasını ayrı takip edin. |
| RNN, Gömme ve Dikkat | Deprem kaydının aynı anını İç Yapı’da açın. Gömmenin sözlük kapsamına ve bir sonucun tam paragrafına bakın. Dikkat’te seçili cümle, model, maske ve başlığı sayısal izlemeye taşıyın. Dal komşuluğunu farklı belgelerle sınırlayın. |
| Transformer, GPT ve Sohbet | 2017 çeviri şemasından BERT ve GPT’nin görünür bağlamlarına geçin. Hazır GPT’yi bir metinden devam ettirin, sohbet için eğitilmiş kopyayı aynı soru biçiminde çalıştırın ve gerçekten hangi token’ların üretildiğini görün. ViT’de iki yamayı değiştirip aynı modelin logitlerini konum vektörleriyle ve vektörler çıkarıldığında karşılaştırın. |
| RAG | Pasaj aramasını, dayanak seçimini ve üretilen iddiayı ayrı ölçün. Miktar kuralının ve kaynak sırasının etkisini inceleyin. Bitirme deneyinde aynı sorgu, pasaj kümesi ve `k` ile TF-IDF ve word2vec araması yapın. Ardından aynı GPT’nin kaynaksız ve iki arama sonucu verilen cevaplarını okuyup bir gözlem yazın. |

Bitirme özeti soru, sorgu, `k`, modele verilen pasaj kimlikleri, üç GPT taslağı ve öğrencinin gözlemini bir araya getirir. Bu çıktı tarayıcıda hazırlanır ve kopyalanabilir. Hazırlanmış soru ve pasajlar kurgu ders örnekleridir. Sohbet modeli ve belge eğitim bölüşümleri, önceki koşularıyla birlikte [uygulama kaydında](08-uygulama-durumu.md) açıklanır.

Etiket rengi örneğinde `numune ölçüm` sorgusuyla ve `k=1` ile TF-IDF, P1 ölçüm fişini getiriyor. word2vec ise etiket rengini bildiren P3 fotoğraf notunu getiriyor. `k=3` seçildiğinde P3, TF-IDF sonuçlarına da giriyor. P1 önce verildiğinde P3 bağlam bütçesine sığmıyor ve ekranda gönderilmeyen pasaj olarak işaretleniyor. Fuar örneğinde `fuar alanında stant kuruldu` sorgusuyla iki yöntem de P1’i buluyor. Kaynaksız GPT çekimser kalıyor. Pasaj kullanılan iki koşulda GPT 9 cevabını P1.1’e bağlıyor.

## Otomatik doğrulama

- Derleme, TypeScript, ESLint ve Prettier kontrolleri tamamlandı. 481 birim testi geçti.
- HTTP ve yerel dosya modlarında yapılan tam Chromium taramasında 312 senaryo geçti, 9 senaryo çalışma kipine göre atlandı. Bir senaryo, CNN hazır olmadan sabit örnek düğmesinin etkin olabildiğini gösterdi.
- CNN düğmeleri model hazır olana kadar kapatıldı. Model yüklemesini bilerek geciktiren senaryo ve aynı akışı kullanan kontroller yeniden çalıştırıldı. Bu turda 18 senaryo geçti, 6 sunucu senaryosu yerel dosya moduna uygulanmadığı için atlandı. Bitirme deneyinin son hali HTTP ve yerel dosyada doğrulandı.

## Sınıfta doğrulanacak kısım

[15 dakikalık pilot](09-ogrenci-pilotu.md) öğrenciyle yapılacak görevleri tarif ediyor. Gerçek öğrenci oturumu ve manuel ekran okuyucu incelemesi henüz yapılmadı. YOLO’nun yayınlanan arşivi mevcut veri bölüşümüyle kullanılıyor. Şehir bazlı yeni veri bölüşümüyle tekrar eğitim için ham SpaceNet/OSM verileri ve ilgili hazırlama ortamı gerekiyor. İleri bölüm adayları [yol haritasında](06-yol-haritasi.md) duruyor.
