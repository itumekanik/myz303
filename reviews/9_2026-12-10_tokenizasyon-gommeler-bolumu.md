# 9 · Tokenizasyon ve gömmeler bölümünün incelemesi

- **Tarih:** 2026-12-10
- **Sürüm:** 1.7.0 yayında. 6. bölüm yalnızca yerelde commit edildi; sürüm numarası değişmedi, push yapılmadı.
- **Plan:** [plans/2026-12-04_tokenizasyon-gommeler.md](../plans/2026-12-04_tokenizasyon-gommeler.md), 8. aşama.

## Kapsam

1. **Otomatik denetim:** sekiz sekme (Teori, Tokenizer, Gömme uzayı, Eğitim, İç yapı, Matematik, Kodlama,
   Alıştırma) iki dilde ve üç genişlikte (1280, 375, 320 px): sayfa hataları, KaTeX hataları, yatay taşma,
   İngilizce sayfada kalan Türkçe metin. axe ile erişilebilirlik, açık ve koyu temada, her sekmede.
2. **Kod taraması:** bölümü yazmamış üç ayrı Claude ajanı.
   - Motor, Python dosyası, dışa aktarma aracı ve zip yazıcısı: hesaplar Python'la karşılaştırıldı, Python dosyası
     küçük öğrenci derlemleriyle denendi.
   - Sayfaların davranışı: sayfa Playwright ile `file://` ve http üzerinden sürüldü.
   - Metinlerdeki sayılar, formüller ve iddialar: motorla ve veri dosyalarıyla yeniden hesaplandı.

   Her bulgu kod okunarak ya da çalıştırılarak doğrulandı, sonra düzeltildi.
3. **İçerik:** Türkçe ve İngilizce metinlerin aynı şeyi söylemesi; değişen sayılara yapıştırılmış Türkçe ekler.
4. **Testler:** lint, tip denetimi, birim testleri ve sekiz tarayıcı profilinde uçtan uca testler.

## Bulgular

| No | Bulgu | Durum |
| --- | --- | --- |
| T1 | Kod taraması (iki ajan ayrı ayrı), Eğitim sekmesi: ilk eğitimden sonra ayarlar açılıyor, "İkinci tohumla eğit" ise o anki ayarlarla eğitiyordu. Boyut değişince karşılaştırma NaN veriyor ve üst üste haritalar boş kalıyordu. Dal ya da token değişince iki sözlüğün satırları farklı kelimelerdi; sayılar uyarısız yanlıştı (hizalamadan sonra 1,00, örtüşme %2). Yöntem değişince word2vec ile PPMI "tohum 0" ve "tohum 1" diye karşılaştırılıyordu | Çözüldü: her eğitim ayarlarını başlarken saklıyor. İkinci tohum ilk eğitimin ayarlarıyla, ilk eğitim erken durdurulduysa aynı tur sayısıyla eğitiliyor. Düğme bunu söylüyor. Uçtan uca testi eklendi (ilk eğitimden sonra boyut değişiyor, sonuçta NaN yok) |
| T2 | Kod taraması, Python: Windows'un "Tümünü ayıkla"sı corpus.zip'i kendi adında bir klasöre açar ve `corpus/corpus/…` oluşur. Dosya iç klasörü bir dal, README.md'yi bir belge sayıyordu: `stats` "1 documents", `classify` çöküyordu | Çözüldü: iç içe klasörü tanıyor; başında `---` başlığı olmayan .md dosyaları belge sayılmıyor. Denendi: 210 belge |
| T3 | Kod taraması, Python: `--corpus corpus/betonarme` yalnızca `en/` çevirilerini okuyordu ("en" adlı bir dal), Türkçe belgeleri atlıyordu | Çözüldü: `en/` bir dal değil, çeviri klasörü; klasördeki belgeler kendi adında bir dal |
| T4 | Kod taraması, Python: öğrencinin kendi derleminde az belge ya da kısa metin. Dalda en çok 3 belge varsa `classify` çöküyordu; boş bir dosya `stats`, `bpe`, `ppmi`, `search` ve `train`'i çökertiyordu; 1.000 kelimenin altında Heaps "nan" yazıyordu; `map` ve `gensim` derlemimizin dal ve kelimelerini arıyordu; UTF-8 olmayan bir .txt dosyası okunamıyordu | Çözüldü: küçük bir dal belgelerinin en çok üçte birini sınava ayırıyor (sayfada da aynı kural; derlemimizde değişen bir şey yok). Boş belgeler atlanıyor; yetersiz metinde komutlar ne gerektiğini söyleyen bir mesajla duruyor; `map` derlemdeki dalları seçiyor; `gensim` benzetmeyi kelimeler yoksa atlıyor; cp1254 (eski Windows Türkçesi) okunuyor. İki küçük derlemle bütün komutlar denendi |
| T5 | Kod taraması, Python: model dosyalarının adı `--min-count` ve `--epochs`'u taşımıyordu; `train --epochs 1` varsayılan modelin üstüne yazıyor, sonraki komutlar onu uyarısız yüklüyordu. Kendi derleminin klasörü "corpus" adını taşıyorsa dosya adları bizimkilerle aynıydı | Çözüldü: varsayılandan farklı ayarlar ve kendi derlemin adı dosya adında; yüklenen modelin ayarları denetleniyor. CI'daki bir turluk eğitim adımı buna göre güncellendi. Kodlama sekmesindeki not yeni kuralı anlatıyor |
| T6 | Kod taraması: Python'un haritası sayfadakinin ayna görüntüsüydü (ana bileşenlerin işareti). Fikstür mutlak değerleri sakladığı için test bunu göremiyordu | Çözüldü: Python da her ekseni en uzak noktası pozitif olacak biçimde çeviriyor; fikstür işaretleri de saklıyor, birim testi onları karşılaştırıyor |
| T7 | Kod taraması, Python: hata mesajları (stderr) Windows'ta yönlendirilince Türkçe harfleri bozuyordu ("donatı") | Çözüldü: stderr de UTF-8 |
| T8 | Kod taraması, Python: `cost` kendi derleminde "no documents" diyordu (asıl sorun çeviri olmaması); `align` ikinci tohum yokken `--seed 1`'i söylemiyordu; `bpe` bir ekin doğduğu birleştirmeyi sayfadan farklı seçiyordu (derlemimizde fark yok) | Çözüldü: üç mesaj ve kural düzeltildi |
| T9 | Kod taraması: hiçbir kelimesi bilinmeyen bir sorgu ("paslanırsa", boş, "123") Gömme uzayı'nda ve Teori demosunda skoru 0 olan ilk paragrafları listeliyordu | Çözüldü: "eşleşen bir şey yok" yazıyor; skoru 0 olan sonuç gösterilmiyor (Python'da da). Uçtan uca testi eklendi |
| T10 | Kod taraması, klavye: Eğitim sekmesinde dal, yöntem, Eğit/Durdur ve eğitimin sonu; Gömme uzayı'nda dal düğmeleri ve komşu kelimeler kartı yeniden kuruyor, odak sayfanın başına düşüyordu | Çözüldü: odak aynı düğmede ya da yeni listenin ilk kelimesinde kalıyor. Uçtan uca testi eklendi |
| T11 | Kod taraması, İç yapı: "durak", "yolcu" gibi ulaşım kelimelerinde en yakın komşulardan "otobüs" aynı zamanda "ilgisiz" satırında gösteriliyordu (cos 0,82) | Çözüldü: ilgisiz kelime, uzak dallardan altı kelime arasından seçilen kelimeye en az benzeyeni |
| T12 | Kod taraması, Teori: dil değişince sekme baştan kuruluyor, eski demoların word2vec, maliyet ve sınıflandırıcı hesapları sayfada olmayan bir görünümde sürüyordu; yeni demoda ikinci bir hesap da başlatılabiliyordu | Çözüldü: sayfadan kalkan demonun hesabı duruyor. Yayından sonra kalanı da çözüldü: demolar kendilerine verileni ve öğrendiklerini saklıyor (yazılan metin ve kök, BPE adımı, ölçülen token bedeli, eğitilmiş sınıflandırıcı, word2vec haritası, seçili görünümler); dil değişince yeni demo kaldığı yerden başlıyor, süren bir hesap da durmadan yeni demoya çiziyor. Uçtan uca testi eklendi |
| T13 | Kod taraması, Tokenizer: birleştirme oynatıcısı başka sekmeye geçince duruyor ama düğmesi "Durdur" kalıyordu; dil değişince eski oynatıcı görünmeyen kartta sürüyordu | Çözüldü: oynatıcı nerede olursa olsun durduruluyor ve düğmesi "Oynat"a dönüyor |
| T14 | Kod taraması, Eğitim: eğitim sürerken dil değişince metnin bir kısmı Türkçe kalıyordu; Durdur'dan sonra durum satırı eski turu gösteriyordu; tur süresi tahmini kaydırıcıları izlemiyordu; izlenen kelimenin başındaki ve sonundaki boşluk "sözlükte yok" dedirtiyordu | Çözüldü |
| T15 | Kod taraması, Teori 2: kök kutusuna tek harf yazınca "k ile başlayan 0 farklı kelime" yazıyordu | Çözüldü: en az iki harf istiyor |
| T16 | Kod taraması, donmalar: iki tohumun komşu karşılaştırması (15 dalda 2,1 s), Alıştırma'daki örtüşme deneyi (2,0 s), Tokenizer'da çok uzun metin (her tuşa basışta yeniden bölme) | Çözüldü: komşu karşılaştırması dilimler hâlinde (sayfa çizmeyi sürdürüyor); Tokenizer metni 2.000 karakterle sınırlı ve yazma durunca bölünüyor. Yayından sonra kalanı da çözüldü: sayım dilimler hâlinde (her kelimenin ortakları kendi listesinde sıralanıyor), PPMI'ın yavaş döngüleri düzeltildi, SVD her çarpımda dilimli ve sıcak döngüler sıradan fonksiyonlarda. 15 dal ve 10'luk pencerede en uzun kare arası 1,9 s'den 60–70 ms'ye indi; sayım 3,6 s sürüyor, Durdur her an çalışıyor, sonuçlar bit bit aynı. Uçtan uca testi eklendi |
| T17 | Kod taraması: her renk işareti (dal işaretleri, çizgi açıklamaları) tema için ayrı bir dinleyici ekliyordu; on turluk bir eğitimde 140'a, kelime değiştirdikçe yüzlerceye çıkıyordu | Çözüldü: işaretler CSS değişkenleriyle boyanan SVG; temayı dinleyici olmadan izliyor |
| T18 | axe, renk kontrastı (ciddi): Teori 5'teki karışıklık matrisinin koyu hücrelerinde beyaz yazı (3,1:1); Tokenizer'da token numaraları (4,4:1) | Çözüldü: koyu hücrelerde açık temada sayfanın mürekkebi, koyu temada beyaz; token numaraları daha koyu |
| T19 | axe, boş tablo başlığı (küçük): karışıklık matrisi, birlikte geçme tablosu ve Matematik'teki bir tablonun köşe hücresi | Çözüldü: köşe hücreleri başlık değil |
| T20 | axe, odaklanamayan kaydırma alanı (ciddi): Kodlama'da uzun satırlı terminal çıktıları ve Matematik'te iki widget formülü yatay kayıyor, klavyeyle kaydırılamıyordu | Çözüldü, bütün bölümlerde: terminal kutuları kod kutuları gibi odak alıyor; kutusundan geniş bir formül, geniş olduğu sürece odak alıyor (telefonda da) |
| T21 | İçerik taraması: Procrustes'in bulduğu R ortogonal ama her zaman bir dönme değil. Bizim iki tohumda ve word2vec ile sayım arasında det R = −1: içinde bir yansıma var. Metinler "dönme" diyordu | Çözüldü: Teori, Matematik, sözlük ve Kodlama "ortogonal dönüşüm (dönme, gerekirse yansıma)" diyor; "dönme"nin bölümde yansımayı da kapsayan bir kısaltma olduğu söyleniyor. Ölçümler "Procrustes'le hizalandıktan sonra" diye yazılıyor |
| T22 | İçerik taraması: softmax Bölüm 2'ye atfedilmişti (Teori'de iki, Matematik'te bir, Kodlama'da ve Python'da bir yer); softmax Bölüm 3'te anlatılıyor | Çözüldü |
| T23 | İçerik taraması, iki dil: Matematik'teki altı formül tek dilde yazılmıştı; İngilizce sayfada "sayı", "her yerde", "tekrar", "parti", "yalnızca … bağlı" ve "0{,}75" görünüyordu | Çözüldü: formüllerin İngilizceleri var |
| T24 | İçerik taraması, sayılar ve ifadeler: "en sık kelime sonu parçaları ler, lar, nın, ları, dır" bir seçmeydi (gerçek sıra ler, lar, i, r, k…); BPE'nin uyguladığı birleştirme numaraları "hep artar" değil "azalmaz"; "ve" için f ≈ 0,027 ve %22 yerine 0,032 ve %21; Zipf grafiğinin notu grafikte olmayan seyrek kelimelerden söz ediyordu; "kolon"un komşu listesinde "kolonu" atlanmıştı; 108 çiftin %51'i "birbirinin" değil "birinin öbürünün" en yakın 10'unda; maliyet demosu ilk paragrafı değil iki dilde de 12 kelimelik ilk paragrafı gösteriyor; 1.143.355 "çift" değil matrisin dolu hücresi (572.486 farklı çift); tekil değerler "hızla düşer" değil (yalnızca ilki büyük); Procrustes türetiminde "min" yanlış yerdeydi; sözlükteki çok anlamlılık maddesi dikkat ve Transformer'ın bu yüzden geliştirildiğini söylüyordu (bağlama göre değişen gömmeler: ELMo ve BERT, 2018) | Çözüldü: hepsi düzeltildi, iki dilde |
| T25 | İçerik taraması, küçük: gömme boyutu "birkaç düzine ya da yüz" (genellikle 50–300); köprü widget'ının notu gürültü dağılımının 0,75. kuvvetini anmıyordu; adım widget'ı "büyük adımda kayıp artabilir" diyor ama kaydırıcının hiçbir değerinde artmıyordu; dönme widget'ında koyu temada beyaz olan noktalara "siyah" deniyordu; "697'i doğru" | Çözüldü |
| T26 | Kendi taramam: değişen sayılara yapıştırılmış Türkçe ekler ("%58'i", "%34'ünü", "0,532'e") sayı değişince yanlış ek alabiliyordu (Eğitim, Gömme uzayı, Matematik) | Çözüldü: cümleler eke gerek bırakmıyor |

## İçerik

Doğru bulunanlar (içerik taraması, motorla ve veri dosyalarıyla yeniden hesaplayarak):

- **Derlem:** 210 belge ve 30 çeviri, 15 dal; 1.901.555 karakter ve 2.101.617 bayt; 251.632 kelime, 28.081'i
  farklı; bir kez geçen 13.296 kelime (%47); "ve" 6.916; görülmemiş kelimeler %6,86.
- **Kelimeler:** Zipf s = 0,767; Heaps 3,52·N^0,735; "kolon"un 30 biçimi.
- **BPE ve maliyet:** 108 temel sembol; kelime başına 1,78 token; eklerin doğduğu birleştirmeler (81, 82, 84, 90,
  163); 0,96 ve 2,12 kat.
- **TF-IDF ve sayım:** sınıflandırıcıda 878 paragrafın 697'si doğru (%79,4); tekil değerler; PPMI blokları; 6 × 6
  oyuncak örnek.
- **word2vec ve uzay:** ayarlar; tur başına 1.172.187 çift; 677.500 parametre; 62 benzetmeden yedisi üç modelde
  birinci; tohumlar −0,07 → 0,91 ve %58; köprü korelasyonu 0,90.
- **Türetmeler:** BPE, TF-IDF, softmax gradyanı, PMI, Eckart–Young, rastgele SVD, SGNS kaybı ve gradyanları,
  Levy–Goldberg kayması, GL(d) değişmezliği ve Procrustes.
- **Atıflar:** Gage 1994; Sennrich, Haddow ve Birch 2016; Kudo 2018; Firth 1957; Harris 1954; Deerwester ve ark.
  1990; Mikolov ve ark. 2013; Levy ve Goldberg 2014; Levy, Goldberg ve Dagan 2015; Bojanowski ve ark. 2017;
  Schönemann 1966.

Motor taraması matematikte hata bulmadı: mulberry32 (NumPy 1 ve 2), PPMI ve bağlam yumuşatması, rastgele SVD,
Jacobi yöntemleri, word2vec'in kaybı, gradyanları, adım takvimi, seyreltme ve gürültü çekimi, softmax regresyonu
ve Adam, TF-IDF, yığınlı BPE, Procrustes ve PCA iki dilde aynı. Zip arşivi Python'un `zipfile`'ı, .NET ve Windows
Gezgini'yle açılıyor; 240 belge depodakilerle bayt bayt aynı.

## Doğrulanamayanlar

- **macOS'un Arşiv İzlencesi:** zip yalnızca Windows'ta, Python'da ve .NET'te açıldı. Alanların hepsi standart.
- **Google Colab:** Kodlama sekmesinin Colab yolu (zip'i yükleyip dosyayı çalıştırmak) Colab'da denenmedi.
  Aynı akış boş bir klasörde denendi: dosya zip'i açtı, `stats` çıktısı depodakiyle aynı.
- **Gerçek telefonlar:** yalnızca öykünülmüş Android ve iPhone'da denendi.

## Testler

Bu incelemenin commit'inden önce, bütün düzeltmelerle:

- Lint ve tip denetimi temiz; 330 birim testi geçti. Parite fikstürü yeniden üretildi: PCA'nın işaretleri de
  karşılaştırılıyor. Veri dosyaları bayt bayt aynı kaldı.
- Uçtan uca testler, Chrome'da http ve `file://` ile bütün takım: 187 test geçti (7'si önceden de atlanan,
  profile bağlı testler). Yeni testler: ikinci tohum ilk eğitimden sonra boyut değişse de doğru; klavye odağı
  dal düğmesinde kalıyor; bilinen kelimesi olmayan sorgu bir şey listelemiyor; bölümün sekiz sekmesi telefon
  genişliğinde.
- Firefox, WebKit, Android ve iPhone'da bölümün, sitenin ve RNN'in testlerinden 395'i geçti. Biri (Firefox,
  http, perceptron'un Alıştırma sekmesi) yük altında Firefox'un çizim katmanı çöktüğü için düştü
  ("RenderCompositorSWGL failed mapping default framebuffer"); tek başına üç kez çalıştırınca geçti.
- Denetim, düzeltmelerden sonra: 8 sekme × 2 dil × 3 genişlikte sayfa hatası, KaTeX hatası ve taşma yok; axe açık
  ve koyu temada temiz. İngilizce sayfada görünen Türkçe yalnızca derlemin kendi kelimeleri ve paragrafları.
- Python dosyası iki küçük öğrenci derlemiyle (iki dal, birkaç belge; boş, kısa ve cp1254 dosyalar) bütün
  komutlarıyla denendi; elle açılmış `corpus/corpus` ve CI'ın adımları da.

## Takip

- Bölüm 2026-12-10'da 1.8.0 sürümüyle yayımlandı; iki açık bulgu (T12, T16) onunla birlikte yayına çıktı.
- Aynı gün, yayından sonra, ikisi de çözüldü ve yerelde commit edildi; bir sonraki sürümle yayına çıkacak:
  - T12: dil değişince Teori demoları kaldıkları yerden başlıyor; süren bir eğitim yeni demoda sürüyor.
  - T16: sayım ve SVD dilimler hâlinde; 15 dal ve 10'luk pencerede en uzun kare arası 60–70 ms.
- Ders: bir hesabı dilimlere bölmek yetmiyor, sıcak döngü generator'ın içinde kalınca tarayıcı onu bir süre yavaş
  koşturabiliyor (bir soğuk çalıştırmada 0,4 s'lik takılma). Döngüler sıradan fonksiyonlara taşındı, generator
  yalnızca sırayı yönetiyor.
