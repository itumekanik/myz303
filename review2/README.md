# Yapay zekâ öğrenme yolu · Baştan sona denetim

**12 Aralık 2026** · [Yerel main denetimi](11_2026-12-12_main-platform.md) ve [düzeltme ve doğrulama kaydı](15_2026-12-12_astra-civil.md). Aşağıda önceki incelemenin kayıtları var.

11 Aralık 2026 · İncelenen kaynak `903cc4b` · Ders sürümü `1.10.0` · 76 önceliklendirilmiş bulgu

> Bu klasörü Codex, `codex/astra-learning-path` dalında yazdı. Satır numaralı bağlantılar `903cc4b`'deki kaynağı
> gösterir. Dalın birleştirme incelemesi ve düzeltmeleri: [reviews/12_2026-12-12_astra-dali.md](../reviews/12_2026-12-12_astra-dali.md).
> `codex/astra-civil-learning` dalının (11–15 numaralı belgeler) incelemesi: [reviews/13_2026-12-12_astra-civil-dali.md](../reviews/13_2026-12-12_astra-civil-dali.md).

Dersin korunması gereken yanı, öğrencinin gerçek bir hesabı izleyebilmesi. XOR’daki bir yanlış güncellemeden CNN’de tek hücreye, RNN’de saklı duruma ve GPT’de bir sonraki token’ın adaylarına kadar aynı fikir çalışıyor. Derinleşme seçenekleri de güçlü. Bir örneğin matematiğine, gerçek Python dosyasına ve sayısal alıştırmaya geçmek mümkün. En büyük gelişim alanı ilk öğrenme rotası. Her bölüm, öğrencinin bir soruyla başlayıp tek bir gözlem yapmasını ve gördüğünden geçerli bir sonuç çıkarmasını kolaylaştırmalı. Kısa öneri, **önce yanıltıcı ölçümleri düzeltmek, sonra sekiz bölümün ana deneylerini görünür bir rotaya bağlamak**.

## Nereden okumalı?

| Rapor | Kapsam |
| --- | --- |
| [01 · Ortak deneyim](01-ortak-deneyim.md) | Ana sayfa, rota, mobil ve görsel hiyerarşi, klavye, sözlük, ilerleme, çalışma modları |
| [02 · Perceptron ve MLP](02-perceptron-mlp.md) | Kapılar, marj ve XOR, gizli uzay, gradyan, genelleme, deney durumu |
| [03 · CNN ve YOLO](03-cnn-yolo.md) | Çıkarım, eğitim, katman haritaları, MNIST, SpaceNet, segmentasyon ve metrikler |
| [04 · RNN, gömmeler, dikkat](04-rnn-gommeler-dikkat.md) | Diziler ve yapı cevabı, BPE, vektör araması, maskeli dil görevi ve karşılaştırmalar |
| [05 · Transformer, GPT ve ViT](05-transformer-gpt-vit.md) | Üretim, ölçüm, iç yapı, eğitim, aktarım ve görüntü deneyi |
| [06 · Yol haritası ve yeni bölümler](06-yol-haritasi.md) | Sekiz çıkış görevi, üç teslim dalgası, kaynaklı cevap ve diğer bölüm adayları |
| [07 · Doğrulama kaydı](07-dogrulama.md) | Kaynak anlık görüntüsü, testler, karşı örnekler ve doğrulama sınırları |
| [08 · Uygulama durumu](08-uygulama-durumu.md) | Astra dalında tamamlanan iyileştirmeler ve model deneyleri |
| [09 · Öğrenci pilotu](09-ogrenci-pilotu.md) | Kolaylaştırıcı görevleri ve gözlem ölçütleri |
| [10 · Kapanış](10-kapanis.md) | Güncel ders rotası, son düzeltmeler ve otomatik doğrulama |

## Önce ele alınacak örnekler

| Bulgu | Öğrenciye etkisi | İlk düzeltme |
| --- | --- | --- |
| MLP ve CNN deneyleri ayar değiştirirken test sonucunu gösteriyor. | Öğrenci hangi modeli seçeceğini aynı test sonucuna göre belirleyebilir. | Deneme karşılaştırmasını doğrulamayla yap. Bir model seçildikten sonra bağımsız testi aç. [PM-05](02-perceptron-mlp.md), [CNN-01](03-cnn-yolo.md) |
| MLP’de veri değişince eski kayıp, CNN ve ViT’de temizleyince eski sonuç ekranda kalabiliyor. | Öğrenci ekrandaki sonucu şu anki verisine ait sanabilir. | Girdi değişince bütün sonuç bileşenlerini aynı anda değiştir veya önceki sonucu açıkça işaretle. [PM-04](02-perceptron-mlp.md), [CNN-02](03-cnn-yolo.md), [ViT bulguları](05-transformer-gpt-vit.md) |
| YOLO bazı ölçümleri farklı eşleşme veya payda varsayımlarıyla açıklıyor. | Kutu, maske ve fiziksel alan yorumları birbirine karışabiliyor. | Aynı örnek, koordinat sistemi ve geçerli piksel alanı üzerinden sayım ve IoU öğret. [YOLO bulguları](03-cnn-yolo.md) |
| RNN’de güçlü kayıt hatası doymaya bağlanıyor. | Dağıtılan modelde gösterilen doygunluk ölçüsü bu nedeni desteklemiyor. | Önce ölçülen hata artışını göster. Olası mekanizmaları ayrı karşılaştırmalı deneyde sınat. [R5-02](04-rnn-gommeler-dikkat.md) |
| Gömme araması sıfır vektörlü sorguda anlamsal sonuç çıkarabiliyor. Dikkat bölümünde öğretici örnekler ana modelin başarılı olduğu örneklerden seçilmiş. | Öğrenci hem alakasız eşleşmeyi hem de başarı örneklerini genel performans kanıtı olarak okuyabilir. | Arama sonucunda vektör kapsamını göster. Dikkatte bir başarısız örneği ve tüm test kümesinin ölçeğini aynı akışa al. [G6-01 ve D7-01](04-rnn-gommeler-dikkat.md) |
| GPT kopya ölçümü, kullanıcının yazdığı başlangıcı da hesaba katıyor. | Eğitim metninden kopyalanan bir istem, model yalnız bir token üretse de %96,6 eşleşme gösterebiliyor. | Yalnız üretimde oluşan pencereleri say. Pencere yoksa ölçümün oluşmadığını göster. [TF-02](05-transformer-gpt-vit.md) |
| Temel grafik ve düzlem görevlerinin bir bölümü tuvale tıklamaya veya imlece bağlı. | Klavyeyle kullanılan rota deneyin en önemli bilgilerine kısmen erişebiliyor. | Bir ana görevde koordinat, sayı ve seçili nöron için eşdeğer yerel kontroller ekle. [O-03](01-ortak-deneyim.md) |

## Kapsam ve öncelik

Güncel Astra dalındaki karşılıklar [uygulama durumu tablosunda](08-uygulama-durumu.md) yer alıyor.

Web dersinin girişini, sekiz bölümün sekmelerini, ilgili Python örneklerini, veri üretme ve dışa aktarma akışlarını, ortak arayüzü, derlem belgelerini ve testleri öğrenci görevleri üzerinden izledim. Önceki `reviews/` belgeleri, önceki bulguların durumunu anlamak için referans. Bu inceleme güncel kaynak hakkında. İncelemeler sayısal karşı örnek, tarayıcı tekrarı veya kod yolu kanıtını işaretliyor. Tarihsel ve kaynak kökeni ayrıntıları ilgili raporda bulunuyor. Tüm derlem belgelerinin mesleki doğruluğu için ayrı bir uzman incelemesi gerekir.

- **P1** Doğrudan yanlış bir kavramı, yanlış ölçümü veya girdiyle uyuşmayan sonucu öğrenciye öğretebilecek sorun.
- **P2** Akışı, erişimi, tekrarlanabilirliği ya da açıklığın sınırlarını önemli ölçüde etkileyen sorun.
- **P3** Dersi geliştirecek seçmeli içerik ve anlatım fırsatı.

Önerilen ilk yeni bölüm **Kaynak bulma ve kanıta dayalı cevap**. Mevcut gömme aramasıyla GPT’nin desteklenmeyen iddialarını tek deneyde buluşturuyor. Öğrencinin çıktısı küçük bir karşılaştırma tablosu ve belgeden dayanak gösterilmiş bir cevap. Ön koşul, arama ve metin değerlendirme P1’lerinin düzeltilmesi. [Bölüm taslağı ve kabul ölçütleri](06-yol-haritasi.md#9--kaynak-bulma-ve-kanıta-dayalı-cevap).
