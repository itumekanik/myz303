# Öğrenme rotası ve önerilen yeni bölümler

## Önce mevcut bölümlerde tek bir ana yol

Yolun omurgası **“Bu model hangi yapıyı kullanıyor ve nerede yanılıyor?”** olabilir. İlk örnekte problem görünür olsun. Öğrenci sonucu görmeden bir tahmin yapsın, tek bir değişkeni oynatsın, gördüğü farkı bir ölçümle açıklasın. Bölüm sonunda aynı fikri yeni örneğe taşısın. Bir bölümün tam laboratuvarı ve türetmeleri aynı yerde kalabilir. Çözümlü örnek, öğrenci çözümü ve daha sonra geri çağırma sırası için [IES uygulama rehberi](https://ies.ed.gov/ncee/wwc/PracticeGuide/1).

| Bölüm | Açılış sorusu | Bir ana deney | Çıkış görevi ve köprü |
| --- | --- | --- | --- |
| 1 · Perceptron | “Bu dört noktayı tek çizgiyle ayırabilir misin?” | AND’de bir yanlış tahmini adım adım düzelt. Aynı aracı XOR’da bir epoch çalıştır. | XOR’un neden ayrılamadığını çiz. İki ara cevabı AND ile birleştiren doğruluk tablosunu tamamla. |
| 2 · MLP | “Aradaki nöronlara doğru cevabı kim veriyor?” | Bir XOR örneğinin kaybından tek bir ağırlığın güncelleme işaretini çıkar. Gizli uzayda aynı dört noktayı tekrar gör. | Daha geniş ağ için eğitim ve doğrulama eğrilerini yorumla. Bir rakam kayınca sabit girişlerin nasıl değiştiğini çiz. |
| 3 · CNN | “Aynı çizgiyi nerede görürsem göreyim tanıyabilir miyim?” | Tek rakam, evrişim penceresi, ReLU ve havuzlama üzerinden bir hücrenin izini sür. Aynı ağırlığı iki konumda göster. | Yüksek skorlu bir yanlışla doğruluk ve model skoru ayrımını yap. İkinci nesne ekleyince hangi yeni çıktıya ihtiyaç olduğunu söyle. |
| 4 · YOLO | “Kaç yapı var, nerede ve örnekte ne kadar alan kaplıyor?” | Bir uydu karesinde sınıf, kutu ve maske arasındaki farkı; aynı karede güven eşiği değişince eşleşmeleri izle. | İki hatayı sayım ve kaplanan alan bakımından karşılaştır. Ardından her biri tek bir an yerine bir dizi kare olsaydı önceki durumun ne işe yarayacağını sor. |
| 5 · RNN | “Şu an gördüğün sayı aynıyken cevap niçin değişebilir?” | Son ivmesi aynı, geçmişi farklı iki kaydı aynı noktada durdur. Son örnek, pencere ve saklanan durumla çıkan tahmini karşılaştır. | Bir kayıt üzerinde kısa/uzun vade hatasını ve başlangıç durumunun rolünü açıkla. “Sıradaki veri kelime olsaydı ağa ne verirdik?” ile geç. |
| 6 · Gömme | “Aynı kökün farklı eklerini ve farklı kelimeleri ağ nasıl görebilir?” | Bir Türkçe kök ve iki eki, kelime ve alt parça düzeyinde karşılaştır. Sonra bir cümlenin sözcükle ve benzerlikle aramasını dene. | Aynı vektöre düşen iki farklı anlamı seç. Dizide hangi komşu kelimenin ayrımı sağlayacağını tahmin et. |
| 7 · Dikkat | “Tek kelimenin hangi anlamda kullanıldığını cümleden nasıl çıkarırız?” | Aynı kelimeyi iki cümlede seç. Pozisyonu ve modeli sabit tutarak öğrenilmiş ağırlığı tekdüze ağırlıkla karşılaştır. | Dikkat ağırlığı ile doğru tahminin ayrımını göster. Soldan sağa metin üretirken geleceğin maskelenmesi gerektiğini öngör. |
| 8 · Transformer | “Model akıcı yazdığında söylediğine güvenebilir miyiz?” | Aynı başlangıçtan trigram ve küçük GPT üret. Tek üretim adımında maske, kalan adaylar ve logitleri oku. | Bir iddiayı belgeye bağla veya desteklenmiyor diye işaretle. ViT yan görevinde aynı fikrin görüntü parçalarıyla nasıl kurulduğunu göster. |

Yol tarihsel dönüm noktalarını kullanıyor ve içerik bağımlılığına göre ilerliyor. Ana sayfada “tarihsel sırayla” yerine bu ilişkiyi açıkça söylemek daha doğru. Mevcut dizide YOLO `2015`, RNN `1997`, gömmeler `2013` diye işaretleniyor. Her tarih doğrudan o demoda çalıştırılan modelin yılını göstermiyor. [Ana sayfa metni](../web/src/app/landing.ts#L104), [YOLO](../web/src/chapters/yolo/chapter.json#L6), [RNN](../web/src/chapters/rnn/chapter.json#L6), [Gömmeler](../web/src/chapters/embeddings/chapter.json#L6).

## Üç teslim dalgası

| Sıra | Yapılacak iş | Tamamlanma ölçütü |
| --- | --- | --- |
| 1 · Sonuçların doğruluğu | Öğrenciyi yanlış sonuca götüren ve bir eylemden sonra eski sonucu gösteren P1’leri düzelt. İlk sırada eğitim/doğrulama/test, YOLO eşleşme/payda, RNN doygunluk iddiası, gömme aramasında sıfır vektör, Attention gözlem seçimi ve gerçek dil modeli değerlendirme pencereleri. | Her düzeltmenin görünür bir öğrenci senaryosu ve mevcut birim/E2E yoluna eklenen sayısal karşı örneği var. Ölçüm etiketi, örnek sayısı ve tek değişken kodla tutarlı. |
| 2 · Akış ve erişim | Önce Perceptron → MLP → CNN’de açılış, deney, çıkış ve dönüş bağı pilotu. Başarılı düzeni diğer beş bölüme aktar. Araçları eşdeğer klavye ve dokunma eylemiyle aç. | İki öğrenci yolun başından çalışıp tek bir görevde takıldıkları yeri rahatça gösterebiliyor. Mobilde ilk hipotez ve kontrol bulunabiliyor, ayar değiştikçe metrik ve örnek kimliği birlikte güncelleniyor. |
| 3 · Aktarım ve yeni bölüm | 9. bölüm için Bölüm 6’nın aramasını ve Bölüm 8’in olgu örneğini yeniden kullan. Önce kaynak bulunabilen küçük bir okuma ve değerlendirme deneyi. Sonra diğer adayları ekle. | Öğrenci ilk kez gördüğü soruda retrieval hatası, metni yanlış yorumlama ve yetersiz kaynak durumunu ayırabiliyor. Bölüm aynı değerlendirme kümesinde dayanaklı cevap, kaynak bulma ve doğru çekimserliği ayrı puanlıyor. |

### Pilot oturumun ölçümü

1. İlk 15 dakika için bir Perceptron veya CNN açılışı, bir ön tahmin, iki tıklama ve bir çıkış açıklaması seçin. Tahminin doğru olması şartı yerine gerekçenin değişen ve sabit kalan unsurları anmasını izleyin.
2. İkinci turda öğrenciye sayfada çözülmemiş bir varyant verin. Örneğin iki görüntüde aynı sınıf skoru yüksekken biri yanlış, ya da iki doğrulama eğrisinde en iyi epoch farklı. Değeri okuyup hangi sonucun hangi gerekçeyle verildiğini isteyin.
3. Bir oturumu klavyeyle ve bir oturumu dar telefon ekranıyla yapın. Tab ile ilgili alanın bulunması, ilk anlamlı deney süresi, yardım açma nedeni ve görev sonunda doğru özet not alınabilir. Pilot gözlemi kullanıcıların kullandığı donanıma göre tekrar edin.
4. Sonraki bölüm başında önceki fikri 30–60 saniyelik yeni soruda geri çağırın. İlk iki bölümde XOR/temsil, CNN–YOLO’da sınıf/konum, RNN–transformer hattında zaman/pozisyon, YOLO–RAG’de ölçüm paydası ve kaynak kapsamı bu görevleri taşıyabilir.

## Yeni bölüm adayları

### 9 · Kaynak bulma ve kanıta dayalı cevap

En doğal devam. Bölüm 6’da arama, Bölüm 8’de akıcı ama desteklenmeyen iddialar zaten var. Açılışta modelin dilbilgisel olarak tutarlı yazdığı bir cümle ile derlemden seçilmiş kısa paragraf gösterilir. Öğrenci hangi ifadenin paragraf tarafından desteklendiğini işaretler. İlk üç mod, yalnız soru, anahtar sözcükle bulunan pasajlar ve gömmeyle bulunan pasajlar. Öğrenci `k` ve pasaj boyutundan yalnız birini değiştirir. Küçük GPT’nin talimata uyacağı varsayımını engellemek için ilk turda pasajı seçme ve sonuca kaynak ekleme işini deterministik yürütün. Üretim ikinci turda devreye girebilir. Kaynak kartı belge ve paragrafı, metin kanıt vurgusunu, ilgili pasaj yoksa açık bir çekimser yanıtı gösterir. [Bölüm 6 arama aracı](../web/src/chapters/embeddings/space.ts), [Bölüm 8 açık köprüsü](../web/src/chapters/transformer/theory.ts#L327).

**Öğrenci ürünü** Aynı soruyu üç yöntemle cevaplayan küçük karşılaştırma tablosu. İki destekli, iki cevaplanamayan, bir çelişkili ve bir yüzeyde benzer ama ilgisiz dokümanlı görevle başlanabilir. Hedef metrikler `recall@k`, cevap doğruluğu, alıntının gerçekten cevabı desteklemesi ve uygun çekimserlik. Derlemdeki kurgu metinler deney malzemesi olarak işaretlensin. [Derlem kökeni](../corpus/README.md#L8).

### 10 · Küçük modelin yeni bir göreve uyarlanması

8. bölümdeki 15 dallı sınıflandırmayı genişletir. Aynı etiketler ve ayrılmış belgeler üzerinden sıfırdan, dondurulmuş özellik ve ince ayarı karşılaştırın. Öğrenci ilk adımda bir ve on etiketle oluşan sonuçların hangi koşulu kullandığını kaydeder. İkinci adımda yakın iki dalın karışıklıklarını inceler. İleri rota için küçük bir uyarlama katmanı ve ayarlanan parametre sayısı eklenebilir. Talimat ayarı ve tercih verisini yalnız bir küçük etiketleme örneği üzerinden verin. **Öğrenci ürünü** Tek bir doğruluk hanesi yerine örnek sayısı, sınıf bazında hata, birkaç seed’de dağılım ve aday seçiminde kullanılan doğrulama başlığı. [Mevcut deney](../web/src/chapters/transformer/theory.ts#L269).

### 11 · Modeli zorlayan örnekler ve karşılaştırılabilir değerlendirme

Yolun bir bitirme laboratuvarı. Her öğrenci bir aile seçer ve aynı model için bir başlangıç veri kümesi, bir kontrollü değişim ve bir karşı örnek çalışır. CNN’de rakam konumu ve kırpma, YOLO’da görünür nesne sayısı ve eşleştirme, RNN’de geçmişin boyu ve genlik, metinde eş anlam veya kaynak yokluğu. Trafik ışığı gibi tek başarı rozeti yerine “hangi koşulda çalıştı, hangi ölçüyle, bir hata örneği” kartı. Kaydedilen koşu için veri kimliği, seçilen model, denenen ayar ve sınırlandırılmış sonuç cümlesi bulunur. Bu bölüm, ilk sekiz bölümde test ve metriğin doğru adlandırılması tamamlanınca daha güçlü olur.

### Görüntü hattına seçmeli köprü · Artık bağlantı ve aktarım

Üçüncü bölümden ViT’ye geçen öğrenci, küçük CNN ve bir artık blok üzerinde aynı gradyan okuma görevini yapabilir. Önce özellik çıkışı, kısa yol ve tensör şekli ele alınır. Sonra benzer veriyle dondurulmuş ve yeniden eğitilmiş küçük sınıflandırıcı. YOLO’nun ön eğitimli omurgası ve Transformer’daki artık akış aynı kavrama geri bağlanır. Bu rota mevcut iki görsel durakta verilebilir. [CNN](03-cnn-yolo.md), [Transformer](05-transformer-gpt-vit.md).
