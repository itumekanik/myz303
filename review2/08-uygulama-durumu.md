# Astra dalında uygulama durumu

Denetim, kaynak ağacının ilk durumunu kayda alıyor. Aşağıdaki tablo Astra dalındaki değişiklikleri ve öğrencinin deneyebileceği güncel akışı gösterir.

| Durak | Uygulanan değişiklik | Öğrenci görevi |
| --- | --- | --- |
| Dersin bütünü | Bölüm soruları ve deney kısayolları ana sayfadaki rotaya bağlandı. İlerleme, geri dönüş ve bölüm geçişleri sayfada denetleniyor. | Ana sayfadaki sorudan ilgili deneye geçin. Deneyde değişen tek ayarı ve ölçülen sonucu söyleyin. |
| Perceptron ve MLP | İlk iki bölüm XOR ve temsil üzerinden birbirine bağlandı. Yeni örnekler karar eşiğini ve saklı katman gradyanını ayrı gösteriyor. Kayıp grafikleri klavyeyle okunabiliyor. | Tek güncellemenin skoru değiştirmesinin tahmini de değiştirip değiştirmediğini kontrol edin. MLP’de bir kayıp platosunda gerçek gradyan değerini okuyun. |
| CNN ve YOLO | Piksel, ara harita ve tespit kutusu değerleri okunabiliyor. CNN’de kırpmasız öteleme aynı görüntülerin eşlenik kopyalarıyla karşılaştırılıyor. YOLO'nun tek kare ölçümü ile arşiv eşleştirmesi açıklanıyor. | İlk deneyde piksel kaybı ile konum değişikliğini ayırın. İkinci deneyde model kutusunu ve eşleşen referansı birlikte okuyun. |
| RNN ve Gömme | RNN ısı haritasında zaman ve nöron seçimi var. LSTM unutma kapısının hareket zirvesindeki ve hemen önceki değerleri seçilebiliyor. Gömme ve arama ekranlarında sayısal değerler ve örnekler daha açık. | Seçili nöronun iki adımını karşılaştırın. Bir kelimenin yakınlığını ve bir pasajın sorguya uygunluğunu farklı görevler olarak sınayın. |
| Dikkat ve BERT | Ayrı eğitim belgeleriyle hazırlanan dört Dikkat koşusu ortak test boşluklarında karşılaştırılıyor. BERT’e geçiş, boşluk doldurmadan iki yönlü kodlayıcıya bağlanıyor. | Aynı test cümlesinde ağırlık ve konum seçeneklerini karşılaştırın. BERT şemasında boşluğu taşıyıp görünür bağlamı ve hedefi ayırın. |
| Transformer ve sohbet | 2017 çeviri yapısı adımlı şemayla başlıyor. GPT ön eğitimi ve soru-cevap için ince ayar çalıştırıldı. Tarayıcıda serbest metin, aynı soru biçimi ve sohbet ağırlıklarıyla kontrollü üretim yapılabiliyor. | Aynı soruda yalnızca biçimi, sonra yalnızca ağırlıkları değiştirin. Metin akıcılığını ve cevap isabetini ayrı değerlendirin. |
| RAG | Arama, pasaj seçimi, bağlam ve üretim birbirine bağlandı. Aynı sohbet modeli sabit tutularak pasajsız ve pasajlı cevaplar üretiliyor. | Girdiye hangi pasajın sığdığını kontrol edin. Cevaptaki bir iddiayı kaynak cümlesiyle destekleyin veya çürütün. |

## Ölçüm ve kapsam

- GPT ön eğitiminin ayrı tekrarı mevcut tarayıcı karşılaştırmasının taban ağırlıklarını değiştirmeden yapıldı. Sohbet modeli dersle birlikte gelen taban GPT'nin ağırlıklarından başlıyor.
- Gözetimli sohbet eğitiminin iki sınavı var. Biri eğitilen konuların yeni soru biçimlerini, diğeri ayrılmış konu ailelerini ölçüyor. Cevabın bitmesi, referans cevabın olasılığı ve üretilen cevabın eşleşmesi ayrı okunuyor.
- RAG laboratuvarı arama ve kaynak desteğini gözle görünür kılıyor. Eldeki küçük model kaynak eklenince de hatalı cevap üretebilir. Pasaj ile cevabın karşılaştırılması, deneyin son adımıdır.
- Manuel ekran okuyucu ve öğrenci oturumları sonraki turda. YOLO arşivini baştan üretmek için ham SpaceNet/OSM verisi ve eğitim koşusunun ağırlıkları gerekiyor.

[Transformer](../web/src/chapters/transformer/theory.ts) · [Sohbet veri kümesi](../web/tools/chat_curriculum.json) · [Sohbet eğitim komutu](../web/tools/train_transformer_chat.py) · [RAG üretim deneyi](../web/src/chapters/retrieval/generation.ts)

## Tamamlamadan kanıt denetimine

RAG deneyinde soru, asistan ve üretim ayarları sabit. Öğrenci önce beklentisini seçiyor. Ardından
pasajsız, aramanın getirdiği pasajla ve dersin bilinen kanıt pasajı doğrudan verildiğinde çıkan
cevapları inceliyor. Bilinen pasajın bulunmadığı örnekte üçüncü koşulun neden çalıştırılamadığı
gösteriliyor.

Kapanış görevinde Üretim sekmesindeki metin Sohbet'e taşınıyor. Öğrenci başlangıcı soruya dönüştürüyor.
Sohbetten seçtiği tek iddiayı RAG'de derlemden bulduğu veya kendisinin eklediği bir alıntıyla
karşılaştırıyor. İddia, alıntı ve değerlendirme ekranda birlikte izlenebiliyor.

Sohbet eğitimine kaynaklı cevaplar, çelişen bilgiyi ayırt etme ve kaynak yetersizken çekimser
kalma örnekleri eklendi. Ayrı değerlendirmede 14 cevaplanabilir ve 8 cevaplanamaz soru bulunuyor.
Yeni model, cevaplanamaz 8 sorunun 4'ünde uygun çekimserlik gösterdi. Cevaplanabilir 14 soruda
ölçütün aradığı kavramları doğrulayan cevap üretmedi. Derste bu iki sonuç ayrı tablolarda ve
modelin gerçek çıktılarıyla gösteriliyor.
