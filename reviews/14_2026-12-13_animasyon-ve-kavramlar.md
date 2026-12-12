# 14 · Animasyonlar ve kavram açıklamaları

## Kapsam

13 Aralık 2026’da MYZ303E’nin dokuz web bölümünü Türkçe ve İngilizce inceledik.
Her bölümde öğrencinin sonucu görmeden önce tahmin edebileceği bir ara adım aradık.
Girişteki ▶ bağlantısı o adıma götürür. Gösterimler öğrencinin komutuyla başlar.

## Bulgular

| Kimlik | Bölüm ve eksik kalan soru | Durum ve nasıl sınanacağı |
| --- | --- | --- |
| A1 | Perceptron · Puan değişince sınıf da değişir mi? | Çözüldü. AND’in ilk örneğine geri dönüp öğrenme oranını 0,05 yapın. Sıfır girdide yalnızca sabit terim değişir. XOR’da aynı noktayı çizim ve doğruluk tablosunda izleyin. |
| A2 | MLP · Geri yayılım hangi değerleri kullanır? | Çözüldü. İleri hesap ile gradyanları sırayla izleyin. Son adımda tek örneğin kaybı ile dört örneğin ortalamasını karşılaştırın. |
| A3 | CNN · Bir hücrenin hesabına bias kaç kez girer? | Çözüldü. Seçilen pencerenin çarpımları birikir, en son bias bir kez eklenir. 5×5 ve 3×3 filtreleri karşılaştırın. |
| A4 | YOLO · Çakışan kutuların hangileri elenir? | Çözüldü. Modeli çalıştırın. Her turda seçilen, elenen ve bekleyen kutuları sayın. IoU eşiğini değiştirip aynı adayları tekrar izleyin. |
| A5 | RNN · İki sıfır girdi nasıl farklı çıktılar verir? | Çözüldü. Beşinci adımda geçmişi farklı iki diziyi karşılaştırın. İlk gizli nöronda geçmişten ve güncel girdiden gelen katkıları ayrı okuyun. |
| A6 | Tokenizasyon ve gömmeler · Her BPE birleşimi seçilen kelimeyi değiştirir mi? | Çözüldü. Kelimeyi etkileyen sonraki birleşime atlayın. Küçük örnekte ilk birleşim 169 parçayı 156’ya indirir. Word2vec eğitiminden sonra beş turu yeniden oynatın. |
| A7 | Dikkat · Ağırlık nasıl çıktıya dönüşür? | Çözüldü. Seçilen başlığın bir bileşeninde değerleri ağırlıklarıyla çarpıp toplamı kontrol edin. Eşit ağırlıklı modelde hangi adımların atlandığını bulun. |
| A8 | Transformer · Model hangi konumu görür ve hangisini tahmin eder? | Çözüldü. Bir satır ilerleyin. Önceki hedefin girdiye eklendiğini görün. Tabloda aynı satırdaki gerçek hedef ile modelin en olası seçimini karşılaştırın. |
| A9 | Kaynak arama · En yüksek puan cevabı doğrular mı? | Çözüldü. İlk görevde iki hazır sorgunun pasaj puanlarını izleyin. Ölçümün yazılı olduğu cümleyi bulun. K-42 sorgusuyla tanımsız benzerliği, K-17 ile sıfır puanı sınayın. |

## Teknik dayanaklar

Sözlükte dikkat, çok başlı dikkat ve nedensel maske için [Vaswani ve arkadaşları, bölüm 3](https://arxiv.org/html/1706.03762v7#S3) esas alındı.
Pasaj puanlarında [Introduction to Information Retrieval, bölüm 6](https://nlp.stanford.edu/IR-book/pdf/irbookonlinereading.pdf#page=165) ile dersin kendi TF-IDF hesabı karşılaştırıldı.
Sabit kanal örneği [PyTorch BatchNorm2d formülüne](https://docs.pytorch.org/docs/stable/generated/torch.nn.modules.batchnorm.BatchNorm2d.html), erken durdurma açıklaması [Keras’taki sabır süresi ve en iyi ağırlıklara dönüş seçeneklerine](https://keras.io/api/callbacks/early_stopping/) dayanıyor.

## Takip ve sınırlar

Adımların tarayıcı testleri `web/tests/e2e` içinde `lesson motion` adıyla bulunur.
Pasaj puanlarının her örnekte terim katkılarının toplamına eşit olduğu iki dilde birim testleriyle kontrol edildi.
Dar ekran kontrollerinde 320 piksel genişlik kullanıldı. Gerçek cihazda ekran okuyucu deneyimi ve öğrencilerin öğrenme kazanımı bu testlerle ölçülmedi.
