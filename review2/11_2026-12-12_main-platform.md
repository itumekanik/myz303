# 11 · Yerel main üzerinde öğretim platformu denetimi

12 Aralık 2026 · `d7f35a994fa747c6a65170b1df95070d1a9026cf` · 9 bölüm · 59 sekme · 243 alıştırma ve bitirme deneyi

**Karar** — Öğretmen eşliğinde bir deney dersi için çok iyi bir temel var. Bazı sayısal gösterimler öğrenciye yanlış sonuç veriyor. Bu maddeler giderilmeden sonuçları puanlanan bağımsız bir uygulama olarak kullanmak sakıncalı. Serbest Türkçe mühendislik soru-cevabı da henüz güvenilir bir işlev değil. Öğrencinin gerçek model hatasını yakalaması dersin ölçülebilir bir hedefi olabilir.

| Dosya | Ne için okunmalı? |
| --- | --- |
| [12 · İlk yedi bölüm](12_2026-12-12_bolumler-1-7.md) | Her bölümün güçlü yanı, doğrulanan sorunlar, kaynak konumu, düzeltme ve kabul deneyi |
| [13 · Transformer, GPT, ViT ve RAG](13_2026-12-12_gpt-rag.md) | Gerçek model yanıtları, derlemin izi, arama ve kaynak hataları, animasyon ve öğretim rotası |
| [14 · Deneyleri tekrarlama](14_2026-12-12_deneyler.mjs) | Yerel modelleri ve ders motorunu okuyan bağımsız Node betiği. Çalışma komutu ve kapsamı aşağıda |
| [Önceki birleşim incelemesi](../reviews/12_2026-12-12_astra-dali.md) | Önceden kapatılan 26 bulgu ve O1–O12. Bu raporun inceleme noktası bunlardan sonraki yerel sürüm |

## Denetim özeti

47 kayıt var. 42 açık bulgu ve 5 tasarım önerisi. Her kaydın tek kimliği var. Önceki incelemedeki açık konulara bağlanan sekiz satır da bu sayıya dahil. Öncelikler risk değerlendirmesidir, 47 yazılım hatası bulunduğu anlamına gelmez.

| Öncelik | Kayıt | Önce hangi riski azaltmalı? |
| --- | ---: | --- |
| P1 | 20 | Yanlış sayı, eksik veri, kilitlenen deney, kaybolan öğrenci çalışması, temel erişim ve ölçme hataları |
| P2 | 25 | Kontrolsüz karşılaştırma, eksik yönlendirme, verinin kapsamı ve tekrarlanabilirlik |
| P3 | 2 | Terimler, belgeleme ve arayüz adları |

**İlk düzeltme için altı kısa kanıt** — D01'de sıfır toplam AND'de başarı sayılıyor. D10'da ikinci eğitim sırasında dil değiştirmek hizalama düğmesine basıldığında hataya yol açıyor. D14'te dört dalın örnek hedefi sözlük dışında. R04'te 1 500 kg kaydından 500 kg geçebiliyor. R05 ve R06'da öğrenci seçimi veya gözlemi kayboluyor. Bu altı sorun eğitim verisi ve büyük modeller yeniden üretilmeden ele alınabilir.

## Kapsam ve kanıt düzeyi

- `main`, Astra ucu `5ba13f1` üzerine dört commit içeriyor. Fark 51 dosya, 642 eklenen ve 229 çıkarılan satır. Denetim başında çalışma ağacı temizdi. Yerel `origin/main` kaydı `d5fb864` ve 20 commit gerideydi. Bu bilgi uzak sunucunun bugünkü durumunu kanıtlamaz. Dal değiştirilmedi, uzak depo güncellenmedi.
- **Sürüm ayrımı önemli.** [Paket](../web/package.json) ve [değişiklik günlüğü](../CHANGELOG.md) 1.10.0 gösteriyor. Mevcut `web/dist/assets/landing-CEL2JFW4.js` içine yazılan kimlik `5ba13f1`. Bu yüzden yerel hazır paketi açarak yapılan bir kontrol son düzeltmeleri kaçırabilir. Bu turda kaynaklar [derleme seçenekleri](../web/scripts/build.mjs#L88) ve sayfa üreticisiyle bellekte derlendi. Üretilen 10 HTML sayfasının ortak sürüm bilgisi `d7f35a9` olarak kontrol edildi. Mevcut `dist` değiştirilmedi.
- Node 22.23.1 ile TypeScript `--noEmit`, ESLint ve Prettier geçti. **482/482 birim testi geçti**, atlanan yok. Bu sonuç eğitim değerlerinin her koşulda doğru olduğunu garanti etmiyor.
- Playwright ile ayrı, geçici ve başsız Chrome oturumlarında dizin ve bölüm sayfaları incelendi. İstekler test içinde karşılandı. HTML, CSS ve JS bellek derlemesinden, veriler `web/public` içinden, hazır bağımlılık dosyaları yerel paketten geldi. Kullanıcının açık sekmeleri ve profili kullanılmadı.
- **236 sekme ve genişlik gözlemi** yapıldı. TR açık tema 320 ve 1280 piksel, EN koyu tema 360 ve 1440 piksel. İlk açılışta ana belgede yatay taşma saptanmadı. Bazı veriler gecikmeli çiziliyor. Bu ölçüm her tablo hücresinin, kanvasın ve etkileşimden sonraki her durumun ekrana sığdığını kanıtlamaz. Dokuz “Deneyi aç” bağlantısı klavyeden etkinleştirildi. Dokuzu da hedef sekmeye, bölüm kimliği olan dördü de beklenen bölüme ulaştı.
- Seçili akışlar ayrıca etkileşimle doğrulandı. AND sınır tablosu, CNN erişilebilirlik ağacı, ikinci gömme eğitimi, iki GPT'nin yanıtı, RAG'de TR/EN değişimi, aynı sorguyu yineleme ve bitirme notu. Ayrı motor deneyleri ve yalnız koddan görülen riskler ilgili satırlarda belirtiliyor.

**Durum anahtarı** — P1 yanlış sonuç, çalışmayı durduran hata, öğrenci çalışması kaybı veya temel erişim engeli. P2 öğretimi, karşılaştırmayı ya da tekrarlanabilirliği zayıflatan durum. P3 metin ve gezinme iyileştirmesi. “Açık” mevcut sürümün bulgusu. “Öneri” tasarım tercihi. “Açık · O…” önceki kaydı güncelleyen veya yeniden doğrulayan gözlem. Önerilen kabul deneyleri henüz yapılmış ürün düzeltmeleri anlamına gelmez.

## Platform çapında bulgular

| Kimlik | Yer ve gözlem | Sonraki sürüm için kabul ölçütü | Durum |
| --- | --- | --- | --- |
| P01 · P1 | [Başlatıcı](../start.bat#L45) dizin sayfası varsa derlemeyi atlıyor. [Panel](../dashboard.py#L655) zaman damgasına göre uyarabiliyor. Denetimde disk ve dalın kimlikleri farklıydı. | Eski paketin üzerine yeni kaynak alındığında kullanıcıya iki kimliği göster. Yeniden derleme öner. Dağıtımdaki sayfa ve indirilen ZIP için derleme kimliklerini karşılaştır. | Açık |
| P02 · P2 | [Panel](../dashboard.py#L884) doğrudan 3. bölümde, ZIP ana haritada açılıyor. [Ana sayfa](../web/src/app/landing.ts#L99) sadece son bölüm ve başlangıç için büyük düğmeler sunuyor. Sekiz numaralı kart çeviri sorusunu gösteriyor. Sohbet arayan kişi bu karttan soru alanına gideceğini anlayamayabilir. | Genel başlangıçta haritayı göster. CNN kısayolunu koru. “İki modele soru sor” ile `transformer.html#sohbet/tc-question` adresine doğrudan git. Bu hedef ve “kaldığın yere dön” adresi denendi. | Öneri |
| P03 · P1 | [CNN ayarlarında](../web/src/chapters/cnn/panels.html#L8) her `label` içinde yardım düğmesi sayı alanından önce geliyor. Dört girişin `labels.length` değeri 0. Erişilebilirlik ağacında ilk alan yalnızca “spinbutton 10” olarak çıktı. TR ve EN'de görüldü. | Düğmeyi etiketin dışına al. `for` ve `id` eşleştir. Her dilde dört sayı alanını adıyla bul ve yardım düğmesini ayrı odakla. | Açık |
| P04 · P2 | [Okuma kaydı](../web/src/shared/chapters.ts#L34) bölüm ve adresi saklıyor. [Gezinme](../web/src/shared/core.js#L535) sekmeyi gösterince kaydı yeniliyor. Uzun metinde elle aşağı kaydırılan son başlık kendiliğinden yeni bir bölüm adresi olmuyor. | Uzun içerikte “Buradan devam et” işlemi görünür başlığı saklasın. Deneyi geri yüklemiyorsa açıkça “bu bölüme dön” densin. Yeni sekme açma ve yenileme durumlarını ayrı sına. | Öneri |
| P05 · P2 | [Ana sayfa metni](../web/src/app/landing.ts#L129) her bölümde Matematik ve Kodlama sekmelerine yönlendiriyor. [9. bölüm](../web/src/chapters/retrieval/chapter.json) yalnızca Teori, Deneme alanı ve Alıştırma sunuyor. | İlk sekiz bölüm ile bitirme çalışmasının farklı yapısını tanıt. 9. bölüme gerekli hesapları deneyin içinden açılan iki kısa açıklamayla bağla. | Açık · O1 |
| P06 · P2 | [Yayın akışı](../.github/workflows/web.yml) yalnızca `itumekanik/myz303` koşuluyla çalışıyor. Python kontrolü küçük GPT eğitiyor. Yeni sohbet, cümle kimliği ve dayanak seçimi eğitim zincirini yeniden üretmiyor. Firefox, WebKit ve telefon profilleri etiket işinde çalışıyor. | Yayın öncesi paketli model, eğitim girdi özeti ve ayrım kimliklerini doğrula. Minik bir SFT adımında soru ve dolgu hedeflerinin kayıptan çıktığını denetle. ZIP'in gerçekten indirilebildiğini ve sürümünün siteyle eşleştiğini test et. | Açık · O10/O11 |
| P07 · P2 | [Ders paketinde](../web/src/shared/engine.ts) yerel PyTorch ile tarayıcı yolu ayrılmış. [Sürüm bilgisi](../web/src/shared/version.ts#L33) doğru kimliği taşıyabiliyor. Ancak ilk girişte uygulamanın hazır ağırlık kullandığı, eğitimin yeniden başladığı ve kayıtlı koşu izlendiği yerler bölümden bölüme değişiyor. | Her deneyde tek satırda veri, ağırlık kaynağı, kullanılan yürütücü ve değiştirilebilen parametre görünsün. Aynı değerin anlamı iki dilde korunsun. | Öneri |

### İlk öğrenme rotası ve görsel hiyerarşi

Öğrenciye önce tek bir olay üzerinden soru sormak platformun en güçlü tasarım kararı. Teori kartı, ayarlanabilir model, içerideki hesabı açma, gerçek Python kodu ve geri bildirim birbirini tamamlıyor. Özellikle operatör adını ezberlemeden bir sonucun neden değiştiğini incelemek mümkün.

Öğretim yükü eşit dağılmıyor. 320 piksel genişlikte ilk ölçümde CNN Teori yaklaşık 25.700, Gömmeler Kodlama 69.400, Transformer Kodlama 73.100 CSS pikseli uzunluğundaydı. Kod satırları ve formüller dahil. Bu uzunluklar tek başına kusur sayılmaz. Yeni öğrenci hangi küçük kısmın ilk hedef için yeterli olduğunu göremeyebilir. **Önerim**, var olan ayrıntıyı koruyarak her rotada bir tahmin, tek değişkenli deney, görünür sonuç ve bir aktarım sorusu işaretlemek. Kodlama ve matematik ayrıntıları ilgili sonucun yanında açılabilir.

- **İlk geçiş** bir örneği adım adım gösterir. İkinci geçişte aynı ölçekte yeni veri gelir. Öğrenci önce tahminini kilitler, sonra aynı hesap yeniden oynatılır. Son soruda bir veri koşulu değiştirilir. Bu sıra, [IES öğretim rehberindeki](https://ies.ed.gov/ncee/WWC/PracticeGuide/1) çözümlü örnek, grafikle açıklama, geri çağırma ve gerekçelendirme önerilerini birleştirir.
- **Görsel dil** her animasyonda “neyi sabit tuttuk, ne değişti, nereden okuyacağım?” sorularını cevaplamalı. RNN ve ViT için seçim örneği [12](12_2026-12-12_bolumler-1-7.md) ve [13](13_2026-12-12_gpt-rag.md) içinde. Hareketin durdurulması, klavye ile tek adım ve metinle eşdeğer sonuç korunmalı. Seçili görünüm ve tema çiftlerinde düz renkli metin kontrastı örneklendi. Düşük çıkan öğeler süs niteliğindeki oklarla sınırlı kaldı. SVG, grafik, fotoğraf ve karışık zeminler için görsel denetim gerekiyor. Tam [WCAG 2.2](https://www.w3.org/TR/WCAG22/) uygunluğu ölçülmedi.
- **Doğal akış** “bir nokta nasıl sınıflanır?” → “peki çizgi yetmezse?” → “aynı işareti farklı yerde nasıl bulurum?” → “kaç tane ve nerede?” → “ya aynı girdi farklı zamanlarda farklı sonuç verirse?” → “kelimeleri nasıl temsil ederim?” → “hangi bağlam önemli?” → “hangi bilgiye erişebilir?” → “ürettiği iddiayı ne doğrular?” şeklinde kurulabilir. 4→5 geçişine aynı binanın iki uydu görüntüsü ile sensör kaydını, 5→6 geçişine ivme dizisiyle kelime dizisini yan yana koymak yeterli.

## Ölçme ve geri bildirim

[Ortak soru motoru](../web/src/shared/practice.ts) ve sekiz bölümün `questions.ts` kaynakları doğrudan sayıldı. Her sayısal soruda en az bir tipik hata tanımlı. Çoktan seçmeli sorularda 288 yanlış seçeneğin tamamında iki dilde gerekçe var. Bu yatırımı korumak gerekir.

| Bölüm | Sayı girme | Çoktan seçmeli | Tahmin | Modelle deney | Toplam | En uzun tek seçenek doğru, TR / EN |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Perceptron | 8 | 8 | 4 | 0 | 20 | 3 / 2 |
| MLP | 11 | 11 | 6 | 0 | 28 | 7 / 6 |
| CNN | 12 | 8 | 2 | 3 | 25 | 5 / 5 |
| YOLO | 21 | 16 | 0 | 5 | 42 | 14 / 12 |
| RNN | 14 | 12 | 0 | 5 | 31 | 10 / 9 |
| Gömmeler | 15 | 13 | 0 | 5 | 33 | 5 / 4 |
| Dikkat | 12 | 13 | 0 | 5 | 30 | 8 / 8 |
| Transformer | 9 | 18 | 0 | 7 | 34 | 12 / 12 |
| **Toplam** | **102** | **99** | **12** | **30** | **243** | **64 / 58** |

| Kimlik | Bulgu, kanıt ve öneri | Durum |
| --- | --- | --- |
| Ö01 · P1 | 99 soruda kaynak metnin karakter sayısı karşılaştırıldı. Eşit uzunluklara puan vermeden yalnız en uzun seçeneği seçmek TR'de 64, EN'de 58 doğru sağlıyor. Her sorunun seçenek sayısına göre eşit olasılıklı tahminin beklenen doğrusu 25,5. Bu, öğrenci davranışı ölçümü değil, seçenek yazımındaki ipucu. İlk düzeltme YOLO ve RNN ile [g-halluc](../web/src/chapters/transformer/questions.ts#L656), [g-lens](../web/src/chapters/transformer/questions.ts#L751) ve [g-cnn](../web/src/chapters/transformer/questions.ts#L1097) olmalı. Doğru seçeneğin açıklamasını geri bildirime taşı, bütün seçenekleri benzer özgüllükte yaz, sayımı iki dilde tekrarla. | Açık |
| Ö02 · P2 | [Bölüm içinde](../web/src/shared/practice-view.js#L260) tamamlanan ve doğru ayrılıyor. [Ana kart](../web/src/app/landing.ts#L31) yalnız tamamlananı gösteriyor. [Kayıt](../web/src/shared/practice.ts#L247) gösterilmiş cevap ve kaçırılmış tahmini de tamamlanmış sayıyor. Kabul deneyi olarak bir doğru, bir gösterilen, bir kaçırılan cevapla “3 işlendi, 1 doğru, 2 tekrar” görünmeli. | Açık |
| Ö03 · P2 | [Transformer bankasında](../web/src/chapters/transformer/questions.ts#L876) maske, çapraz dikkat, sınıflandırmaya aktarım ve ViT soruları var. 34 maddenin hiçbiri sohbet eğitiminde kayıp maskesini veya aynı işaretlerle ağırlık karşılaştırmasını doğrudan sınamıyor. Öğrenciye üç hedef ver, hangilerinden kayıp alındığını ve niçinini seçtir. | Açık |
| Ö04 · P2 | [Bitirme deneyinde](../web/src/chapters/retrieval/course-finish.ts#L287) boş olmayan gözlem özet için yeterli. [Ana sayfa](../web/src/app/landing.ts#L31) bu sonucu göstermiyor. Gözlemden öğrenme başarısı çıkarmadan “özet hazırlandı” durumu sun. [Bitirme ölçütlerini](13_2026-12-12_gpt-rag.md) öğrenciye başta göster. | Açık · O1 |
| Ö05 · P3 | [README](../README.md#L381) YOLO'da 42 soruya ek 15 soru ve 5 deney varmış gibi okunuyor. 42 toplamı bu grupları içeriyor. [RNN](../README.md#L392) açıklamasında 27+4 yerine güncel dağılım 26+5. [MBE](../README.md#L93) işaretli yanlılık ölçüsü olarak ayrılmalı. +10 ve −10 hatada MBE sıfır, MAE 10. [Dropout](../README.md#L140) için oran beklenen sıklık olarak yazılmalı. | Açık |

**Ö01 için örnek düzeltme** — “Model 20 denemede sayı üretti. Okunabilen sayıların hiçbiri beklenen değerle eşleşmedi. Hangisini ölçtük?” Seçenekler “Sayısal yanıtların isabetini”, “Eğitimde örneğin sıklığını”, “Modelin kopyalama oranını”, “Kaynak belgenin doğruluğunu” olabilir. Neden diğerlerinin çıkarılamadığını yanıt sonrasında açıkla.

## Takip sırası

1. **Önce yanlış sonuçları ve veri kaybını kaldır.** P01, P03, D01–D04, D06, D08–D10, D12, D14, R04–R06. Her birine aşağıdaki dosyalardaki karşı örneği başarısız test olarak ekle. Düzeltme sonrasında aynı sayıları ve kullanıcı eylemlerini yeniden dene.
2. **Ardından öğrenciye rota ver.** Soru kısayolu, alan sorusunu güvenli biçimde inceleme, Ö01–Ö04, R01–R03, denk koşullarda iki model ve çizim ölçekleri. Dili ve temayı değiştirip aynı deneye dönmek kabul testlerinin parçası olsun.
3. **Sonra sınıfa taşı.** [Mevcut pilot](09-ogrenci-pilotu.md) ilk tur için uygun. Önerilen ilk küçük grupta beş yeni öğrenciye ana sayfadan bir soru sorma, aynı girdiyi iki modele verme ve tek dayanak gösterme görevleri verilsin. Yardım verilmeden soruyu bulma süresi, zorlanılan ilk kontrol ve doğru gerekçe kaydedilsin. Önerilen hedef en az dördünün soru alanını 30 saniyede bulması ve kaynak yetersizliğini doğru açıklaması. Bunlar ölçülmüş sonuçlar değil.
4. **Bundan sonra genişlet.** 9. bölümün devamı için “Bir cevabı nasıl değerlendiririz?” laboratuvarı doğal. Ardından Türkçe belge araması, yeniden sıralama ve bağlam bütçesi için küçük bir 10. bölüm düşünülebilir. Yeni bir model ailesine geçmeden önce öğrencinin erişim, üretim ve doğrulama hatalarını ayırabildiği gözlenmeli.

## Tekrar çalıştırma ve sınırlar

Repo kökünde Node 22.18+ ile `node review2/14_2026-12-12_deneyler.mjs` komutu D01–D03, D08–D09, D14, Ö01, G01, G03, G07 ve R01–R04 deneylerinin sayısal bölümünü yeniden üretir. Kaynakları ve paketli ağırlıkları okur, yalnızca standart çıktıya yazar. D02 eksen sınırı, D14 seçim kuralı ve G07 örnek numaraları bu sürümü belgelemek için sabit tutuldu. Betiğin başarıyla sonlanması deneylerin çalıştığını gösterir. Bir bulgunun kapandığını doğrulamak için güncel arayüzü ve ilgili kabul ölçütünü de denetleyin.

Bu turda gerçek öğrenci, fiziksel telefon, ekran okuyucu veya klavye ile tüm dersin elle geçişi yapılmadı. Tam Playwright matrisi, çevrimdışı ZIP, Firefox/WebKit, GPU eğitimi, PyTorch sunucusu ve ham uydu verisinin yeniden üretimi çalıştırılmadı. Uzak yayın ile yerel `main` eşitliği doğrulanmadı. Önceki incelemenin başarıları bu sürümde yeniden çalıştırılmış sayılmadı. Değişiklikler yalnız bu denetim için `review2` altına eklenen dosyalardır.
