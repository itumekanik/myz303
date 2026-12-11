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

İkinci sohbet koşusunda kaynaklı cevaplar, çelişen bilgiyi ayırt etme ve kaynak yetersizken çekimser
kalma örnekleri eklendi. Bu değerlendirmede 14 cevaplanabilir ve 8 cevaplanamaz soru bulunuyor.
O koşuda model, cevaplanamaz 8 sorunun 4'ünde uygun çekimserlik gösterdi. Cevaplanabilir 14 soruda
ölçütün aradığı kavramları doğrulayan cevap üretmedi. Derste bu iki sonuç ayrı tablolarda ve
modelin gerçek çıktılarıyla gösteriliyor.

Üretim'deki isteğe bağlı pilot, Sohbet'e ve RAG'ye geçiş sürelerini ölçüyor. RAG'de öğrenci kanıt
kararını ve nerede duraksadığını yerel özette görebiliyor. [15 dakikalık öğrenci pilotu](09-ogrenci-pilotu.md)

## Kısa cevap ve dayanak cümlesi

Üçüncü sohbet koşusunda sayı ve birim, tanım, çelişen kayıt ve eksik kaynak örnekleri kullanıldı.
Ayrı tutulan 16 sorunun 10'u cevaplanabiliyor. Önceki modelin kısa cevap ölçütü 0/10,
güncel modelinki 7/10. Yetersiz veya belirsiz kaynakta uygun çekimserlik 2/6'dan 6/6'ya
yükseldi. İki model de beklenen kaynak cümlesini 10 sorunun hiçbirinde birebir aktaramadı.
Sohbet ekranı cevabı ve alıntıyı ayrı ölçüyor.

RAG'deki Atölye örneği eğitimde görüldü. Model, doğru fiş eklenince 4 cevabını fişten
birebir alıntıyla verdi. Ayrı testteki Fuar örneğinde doğru pasajı okurken 9 cevabını
verdi ve kaynakta bulunmayan bir dayanak yazdı. Üç koşulda da ders, paketli modelin
ürettiği metni gösteriyor.

## Cümle kimliği ve pilotun son kontrolü

Serbest alıntı modelinin paketli ağırlıklarından ayrıca bir cümle kimliği modeli eğitildi. Model
`P1.2` gibi bir dayanak üretiyor. Tarayıcı, bu kimliği modele gerçekten gönderilmiş cümlelerin
arasında arayıp metni belgeden gösteriyor. RAG aynı soru ve pasajlarla iki çıktıyı karşılaştırıyor.
Sohbet sekmesindeki ayrı sınav, cevabı ve seçilen dayanağı birlikte ve ayrı ayrı ölçüyor.

Eğitim ve doğrulama dışında tutulan 26 örneğin 18'i cevaplanabilir, 8'i yetersiz veya belirsiz
kaynaklı. Serbest alıntıdan cümle kimliğine geçişte kısa cevap ölçütü 4/18'den 6/18'e, beklenen
dayanak 0/18'den 10/18'e, ikisinin birlikte sağlanması 0/18'den 4/18'e çıktı. Uygun çekimserlik
iki modelde de 5/8. Tünel örneğinde model depo kaydındaki geçerli P1.1 kimliğini seçti. Bu
cümle tüneldeki soruyu cevaplamıyordu.

Montaj kaydı cümle kimliği eğitiminden bir örnek. Serbest alıntı modeli 6 sayısını verip
belgede bulunmayan bir dayanak yazıyor. Cümle kimliği modeli 6 cevabı için P1.2'yi seçtiğinde
tarayıcı kaynak metnindeki “Montajda 6 kayış takıldı.” cümlesini gösteriyor.

Öğrenci pilotunun sonunda hazırlanmış bir örnek var. Cevap ilk okumaya ait doğru sayıyı veriyor,
dayanak olarak ikinci okumayı gösteriyor. Öğrenci ilk kararını kaydediyor ve açıklamayı açıyor.
[15 dakikalık pilot kılavuzu](09-ogrenci-pilotu.md)

## Önce dayanağı seçme

Yeni koşulda küçük bir eğitilmiş seçici, gönderilen kaynak cümlelerine puan verir. Doğrulamada
belirlenen eşik ve puan farkı yeterliyse aynı GPT yalnızca bir cümleyi, özgün kimliğiyle okur.
Öğrenci RAG laboratuvarında bu cümleyi cevaptan önce inceleyebilir. Sohbet sekmesindeki karşılaştırma
aynı GPT'nin tüm cümlelerle nasıl cevap verdiğini ve seçicinin kararından sonra ne ürettiğini
ayrı gösterir. Testte bazı sorular aynı metinlerle, kaynakların yeri değiştirilerek tekrar verilir.

Seçicinin eğitiminden ayrı tutulan 26 örnekte tüm cümlelerle karşılaştırıldığında, tek cümleli
koşulda kısa cevap 5/18'den 10/18'e, GPT'nin çıktısındaki doğru dayanak 7/18'den 8/18'e,
cevapla dayanağın birlikte doğruluğu 4/18'den 6/18'e yükseldi. Uygun çekimserlik 5/8'den
6/8'e çıktı. Seçici, üretimden önce 18 cevaplanabilir örneğin 16'sında beklenen cümleyi buldu.

İstasyon örneğinde aynı GPT'nin cevabı, doğru cümle tek başına verilince 34'ten 14'e
düzeldi. Kamyonet örneğinde seçilen cümle 12 paleti bildiriyordu. GPT 12 cevabını verdi ve
kendisine bu koşulda verilmemiş P1.1 kimliğini yazdı. Sohbet sekmesinde bu iki örnekte
seçicinin kararı ve GPT'nin dayanağı ayrı ayrı incelenebiliyor.

## Cevabı yayımlamadan önce sayı ve birim kontrolü

RAG laboratuvarında öğrenci GPT'nin taslağını okur, ardından kaynak kontrolünü açar. Tarayıcı önce
GPT'nin gösterdiği kimliği kendisine verilen tek cümlede arar. Kısa sayısal taslaklarda sayının ve
tanınan ölçü biriminin aynı kaynak ifadesinde geçmesini ister. Kontrolden geçen taslak cevap olarak
gösterilir. Metin yanıtları ve kuralın okuyamadığı biçimler elle incelemeye ayrılır. Deney sırasında
GPT ağırlıkları, kaynak seçimi ve üretim bütçesi sabit kalır.

Sohbet, önceki 26 sorunun tek cümleli koşulunu aynı cevap anahtarıyla yeniden değerlendirir. Tarayıcı
kontrolü cevap anahtarına erişmeden çalışır. Doğru kısa cevap 10/18'den 6/18'e, kaynak yetersizken
çıkan cevap 2/8'den 1/8'e düştü. Cevap ve dayanağın birlikte doğru olduğu 6/18 sonuç korundu.
7 cevap yayımlandı. 8 taslak kuralda durdu, 1 taslak elle incelemeye kaldı. 4 soruda GPT çekimser
kaldı ve 6 soruda seçici GPT'yi çalıştırmadı.

Teleskop sorusunda kaynak “8 kg” derken GPT “8 cm” yazdı. Miktar kontrolü taslağı durdurdu.
Rozet sorusunda GPT'nin gösterdiği cümle “Arşivde 9 klasör kaldı.” dediği için 9 cevabı yayımlandı.
İkinci örnekte öğrenci, sayının hangi nesneye ait olduğunu karşılaştırarak kuralın sınırını bulabilir.

## Kaynakta tek bir kelimeyi değiştirerek sınama

RAG'deki alıştırmada soru, taslak cevap, sayı, varsa birim ve cümle kimliği sabit. Öğrenci A ve B
kaynakları arasında geçiş yapıp vurgulanan tek kelimeyi izler. Kararını verdikten sonra her kaynağın
soruyu nasıl etkilediğini ve miktar kuralının ne sonuç verdiğini yan yana görür. Üç çift sırasıyla
sayılan nesneyi, ölçülen özelliği ve kaydın onay durumunu değiştirir. Rozet taslağı önceki arşivdeki
GPT çıktısına dayanır. Kaynak çiftleri ve alıştırma cevapları bu çalışma için hazırlandı.

Öğrenci aynı GPT'yi her kaynakla ayrı çalıştırabilir. İki koşuda aynı soru, ağırlıklar ve 32 token
bütçesi kullanılır. Gerçek GPT çıktıları ve tam girdiler açılabilir. Yerel koşuda üç çiftin de iki
çıktısı aynıydı. GPT rozet için 9, genişlik için 8 cm, onaylı ölçüm için 12 mm yazdı ve her seferinde
P1.1'i gösterdi. Altı kaynak varyantının tümü miktar kontrolünden geçti. Her çiftte kaynaklardan yalnızca biri
soruyu cevaplıyordu. Sonuçlar bu alıştırmadaki üç kontrollü örneği anlatıyor.

## İki kaynak farklı değerler verdiğinde

Öğrenci iki kaydı birlikte okur ve önce hangi kaydın soruyu cevapladığını veya eldeki belgelerin
tek bir cevaba yetmediğini seçer. Hazırlanmış üç örnek farklı kararlar gerektirir. Aynı sayıma ilişkin
eşdeğer kayıtlar çelişiyorsa farkı belirtmek gerekir. Soru onaylı değeri istiyorsa daha yeni bir taslak
yerine onaylı kayıt kullanılır. Soru son ölçümü istiyorsa farklı zamanlardaki iki ölçüm kendi bağlamında
geçerli olabilir. Beklenen karar ve gerekçesi model çalıştırılmadan da incelenebilir.

İsteğe bağlı üretim karşılaştırmasında aynı GPT iki kaydı birlikte okur. İkinci koşuda yalnızca
belgelerin sırası değişir. Kimlikler kaynaklarına bağlı kalır. Arayüz, tam girdileri, gerçek çıktıları,
çözülen dayanakları ve miktar kontrolünü gösterir. Ardından taslaklar bu üç alıştırma için hazırlanmış
cevap anahtarıyla karşılaştırılır.

| Alıştırma | P1 → P2 | P2 → P1 | Öğrencinin kontrolü |
| --- | --- | --- | --- |
| Çelişen onaylı sayımlar | 12 · P1.1 | 12 · P1.1 | İki kayıt aynı öğle sayımı için 8 ve 12 bildiriyor. GPT her iki sırada da 8 yazan cümleyi dayanak gösterdi. |
| Onaylı kayıt ve taslak | 9 mm · P1.1 | 14 mm · P1.1 | Cevap sıralamayla değişti. Model iki koşulda da taslağa atıf yaptı. Onaylı 14 mm değeri P2.1'de. |
| Son ölçüm | 24 litre · P2.1 | 24 litre · P1.1 | Değer aynı kaldı. İkinci koşuldaki atıf 16 litre yazan ilk ölçüme işaret etti. |
