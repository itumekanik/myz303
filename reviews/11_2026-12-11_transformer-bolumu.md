# 11 · Transformer bölümünün incelemesi

- **Tarih:** 2026-12-11
- **Sürüm:** inceleme 1.9.0 yayındayken yapıldı; bölüm 2026-12-11'de 1.10.0 sürümüyle yayımlandı (aşağıda, Takip).
- **Plan:** [plans/2026-12-11_transformer.md](../plans/2026-12-11_transformer.md), 7. aşama.

## Kapsam

1. **Otomatik denetim:** dokuz sekme (Teori, Üretim, Katmanlar, Eğitim, ViT, İç yapı, Matematik, Kodlama,
   Alıştırma) iki dilde ve üç genişlikte (1280, 375, 320 px): sayfa hataları, KaTeX hataları, yatay taşma,
   İngilizce sayfada kalan Türkçe metin. axe ile erişilebilirlik, açık ve koyu temada, her sekmede.
2. **Kod taraması:** bölümü yazmamış üç ayrı Claude ajanı.
   - Motor, iki Python dosyası, dışa aktarma aracı ve `.npz` yazıcısı: motor PyTorch'la karşılaştırıldı, Python
     dosyaları küçük ayarlarla ve küçük öğrenci derlemleriyle, deponun dışında bir çalışma klasöründe denendi.
   - Sayfaların davranışı: sayfa Playwright ile `file://` üzerinden sürüldü (Chromium, Firefox, WebKit); yarışlar,
     klavye, donmalar, uç girdiler.
   - Metinlerdeki sayılar, formüller ve iddialar: motorla ve veri dosyalarıyla yeniden hesaplandı; iki dil ve
     değişen sayılara yapıştırılmış Türkçe ekler.

   Her bulgu kod okunarak ya da çalıştırılarak doğrulandı, sonra düzeltildi.
3. **Testler:** lint, tip denetimi, birim testleri ve uçtan uca testler.

## Bulgular

| No | Bulgu | Durum |
| --- | --- | --- |
| T1 | Kod taraması, Python: `--corpus .` (ya da `./`, `C:/`) etiketi boş bırakıyordu; öğrencinin kendi derlemiyle eğittiği model ana modelin dosyasına (`runs/transformer/gpt.pt`) yazılıyor, sonraki komut "başka ayarlar" deyip bir saat yeniden eğitiyordu. Aynı kural 6. ve 7. bölümün dosyalarında da vardı | Çözüldü, üç dosyada: etiket klasörün tam yolundan alınıyor (`--corpus .` klasörün adı), boşsa "own". Denendi: model `…_dot.pt` olarak kaydediliyor |
| T2 | Kod taraması, Python: `page` yalnızca dizilerin biçimine bakıyordu; biraz farklı bir derlemle (aynı karakter ve birleştirme sayısı, başka token'lar) sayfanın modeli uyarısız kaydediliyor, test kaybı 3,765 yerine 7,629 çıkıyordu. Olmayan, yarım inmiş ya da npz olmayan dosya hata dökümü veriyordu; sayı olmayan ağırlıklar kaydediliyordu | Çözüldü: `gpt_page.npz` modelin karakterlerini ve birleştirmelerini de taşıyor (`tokenizer.npy`); `page` derlemden öğrenilen token'larla karşılaştırıp uymazsa duruyor. Olmayan, bozuk ve sayı olmayan dosyalar birer mesajla duruyor. Denendi: bizim derlemle 3,765, değiştirilmiş derlemle mesaj |
| T3 | Kod taraması, Python: ıraksayan bir eğitim (çok büyük `--lr`) sayı olmayan ağırlıkları "en iyi adım" sayıp kaydediyordu; günlük "–" yazdığı için öğrenci fark etmiyordu | Çözüldü: doğrulaması olan eğitimde sayı olmayan kayıp hiçbir zaman en iyi sayılmıyor; eğitim kaybı sayı olmaktan çıkınca eğitim "daha küçük bir adım deneyin" mesajıyla duruyor, hiçbir şey kaydedilmiyor (sayfanın motorunda da aynı kural) |
| T4 | Kod taraması, dışa aktarma aracı: `page` ya da depo kökünde çalıştırılan `train` `gpt.pt`'yi değiştirirse araç eski eğitim kaydını ve ince ayar tablosunu yeni modelle birlikte yayımlayacaktı (`history []`, `best null`) | Çözüldü: eğitim kaydı ve ince ayar tablosu modelin parmak izini taşıyor; uymazsa ya da `gpt.pt` eğitim kaydı olmayan (`page`'in yazdığı) bir dosyaysa araç bir mesajla duruyor. Yerel önbelleğe bugünkü modelin parmak izi yazıldı |
| T5 | Kod taraması, Alıştırma: x-copy ve x-fck deneyleri sayfayı donduruyor, "Model çalışıyor…" yazısı hiç görünmüyordu (x-copy Chromium'da 5,4 s, Firefox'ta 8,5 s; x-fck 0,8–1,2 s) | Çözüldü: iki deney dilimler hâlinde (kopyalama sınavı dizi dizi, 20 metin tek tek); en uzun kare arası 200 ve 50 ms, yazı görünüyor. Cevaplar değişmedi |
| T6 | Kod taraması, Üretim: dört kaydırıcı fareyle sürüklenemiyordu; her `input` olayı bütün sekmeyi, sürüklenen kaydırıcıyla birlikte yeniden kuruyordu (sıcaklık 0,8 → 0,9'da kalıyordu) | Çözüldü: kaydırıcılar değeri bırakılınca uyguluyor (ortak `slider`'a `onChange` eklendi); sürüklerken yalnızca değer yazısı değişiyor. Uçtan uca testi eklendi |
| T7 | Kod taraması, Üretim ve Katmanlar: kutuya yazılıp henüz uygulanmamış metin her yeniden çizimde siliniyordu: yazma sürerken her 12 ms'de, bir token'a ya da başlığa tıklayınca, dil değişince | Çözüldü: yazma sürerken yalnızca düğmeler, metin ve kopya kartı yeniden çiziliyor; kutulardaki taslak saklanıyor. Uçtan uca testi eklendi |
| T8 | Kod taraması: dil değişimi sayfayı 0,4–1,6 s donduruyordu (Teori'nin demoları GPT'yi yeniden hesaplıyordu); Teori okuma yerini 180 px kaybediyordu | Çözüldü: demoların sabit hesapları (ilk skorlar, açgözlü metin, sıcaklık başına örnek, logit lens) bir kez yapılıp saklanıyor; dil değişiminde en uzun kare arası 100–200 ms. Teori okunan kısmı yerinde tutuyor (iki dilin metin uzunluğu farkı kadar, 44 px, kayabiliyor) |
| T9 | Kod taraması, Teori 6: "20 kez yazdır" sürerken dil değişirse sonuç kayboluyordu | Çözüldü: sonuç o an sayfada olan demoya çiziliyor |
| T10 | Kod taraması, ViT: elle çizilen rakam herhangi bir yeniden çizimde (bir yamaya tıklamak, dil değişimi) siliniyordu; sonra çizilenler yalnızca yeni çizgilerle okunuyordu (1 + iki kol → "6"). Çizimden sonra seçili test rakamı basılı görünmeye devam ediyordu | Çözüldü: çizim alanı sayfa boyunca aynı; çizim okununca seçili rakam bırakılıyor. Uçtan uca testi eklendi |
| T11 | Kod taraması: ısı haritaları (Katmanlar'ın 16 haritası, oyuncağın başlıkları, Teori 10) tema değişince eski arka planla kalıyordu | Çözüldü: haritalar temayla yeniden çiziliyor |
| T12 | Kod taraması, klavye: beş düğmeden sonra odak sayfanın başına düşüyordu ("Bu başlangıçla", Katmanlar "Göster", ilk "Eğitim metninde ara", son token'ı yazan "Bir token yaz", Teori 6 "20 kez yazdır") | Çözüldü: ilk ikisinin kimliği var; meşgulken devre dışı kalan düğmeler `disabled` yerine `aria-disabled` (odak düğmede kalıyor, görünüşleri aynı) |
| T13 | Kod taraması, Üretim: metin 128 token'ı geçince her token, bütün pencere yeniden hesaplanan dilimlenmemiş bir adımdı (Chromium'da 190 ms, saniyede 5 kare) | Çözüldü: kayan pencerede hesap blok blok (motorda `nextScoresSteps`, Python'la aynı sayılar, birim testi var); en uzun kare arası 67 ms. Katmanlar'da 300 token'lık bir metni göstermek (0,58 s) ve puanlamak (0,27 s) bırakıldı: metin 128 token'a kesiliyor, bekleme tek tıklamanın |
| T14 | Kod taraması, eski sayılar: kopya araması sonucu yeni token'lar yazılınca da duruyordu; oyuncağın parametre sayısı katman ve başlık seçilince değişmiyordu (10.680 → 6.392) | Çözüldü |
| T15 | Kod taraması, Python: `score` bağlamdan uzun bir metinde `IndexError` veriyordu | Çözüldü: metin kesiliyor ve kaç token'ın kesildiği yazıyor |
| T16 | Kod taraması, Python: dalında az dosya olan derlemlerde `train`, `ngram`, `finetune` ve `hf` `ZeroDivisionError` veriyordu; boş bir akışta değerlendirme −1 pencere sayıyordu (motorda da) | Çözüldü: boş akış "ölçülmedi" (NaN) veriyor; komutlar kaç dosya gerektiğini söyleyen bir mesajla duruyor. Denendi: tek dosya, iki, üç dosyalı derlemler |
| T17 | Kod taraması, Python, hata dökümleri: `heads --no-attention`, 100'den küçük sözlük, `--context 3`, `copy --heads 0`, ViT'de `--patch 0`, `--heads 0`, `--steps 0`, `--batch 0`, `look --patch 28`; `generate --branches hidrolik "Kanalda akım"` metni dal sanıyordu | Çözüldü: her biri ya çalışıyor ya da bir mesajla duruyor; ViT'nin ayarları MNIST yüklenmeden denetleniyor; dallardan sonra yazılan metin metin olarak alınıyor |
| T18 | Kod taraması, Python (6. bölümün ortak okuyucusu): `--corpus my.zip` zip dosyasının sıkıştırılmış baytlarını metin diye okuyordu | Çözüldü: "zip dosyası, açıp klasörü verin" diyor (derlemimizin zip'i yine kendiliğinden açılıyor) |
| T19 | Kod taraması: derlemde "[?]" yazıyorsa BPE onu bir parça olarak öğrenebiliyor, görülmemiş her karakter o parçaya kodlanıyordu (Python ve sayfa) | Çözüldü, iki tarafta: görülmemiş karakter bölünürken metinde geçemeyecek bir işaretle tutuluyor. Birim testi var |
| T20 | Kod taraması, motor: kod noktası sırası diye yazılan karşılaştırma UTF-16 birimlerini karşılaştırıyordu (U+FFFF'ten sonraki karakterler; 6. bölümün ortak yardımcısında da). Bölünemez boşluk (Word'den yapıştırılan metinlerde sık) [?] oluyordu. `copies.ts`'in açıklaması Python'da olmayan bir ölçümden söz ediyordu | Çözüldü: karşılaştırma kod noktalarıyla (derlemimizde sonuç değişmiyor, parite testleri geçiyor); bölünemez, ince ve öbür Unicode boşlukları iki tarafta da boşluk; açıklama düzeltildi |
| T21 | axe, kaydırılabilir alan (ciddi), açık ve koyu temada: Teori 1'in formülü 1280 px'de bile yana kayıyor, klavyeyle kaydırılamıyordu | Çözüldü: formül üç satır; ayrıca bütün bölümlerin Teori formülleri, kutularından geniş oldukları sürece odak alıyor (Matematik ve Kodlama'daki gibi) |
| T22 | Kod taraması, Kodlama: sekmenin ilk açılışı 0,8–0,9 s donduruyor; `lesson.js` 13 adımı, iki dosyanın tamamı dahil (1.508 satır), bir seferde kuruyor | Açık: ortak kod (4., 6., 7. ve 8. bölümlerin "bütün dosya" adımları); ayrı küçük bir iş |
| T23 | İçerik taraması: rakamları tek tek tutmak "GPT-2'nin yolu" diye anlatılıyordu (Teori 4, bir alıştırma, Python dosyası, motorun açıklamaları). GPT-2 rakam dizilerini bir arada bırakıp birleştirir; tek tek kesen LLaMA gibi modeller | Çözüldü: "GPT-2'ninkine benzer bir yol"; rakamların bu bölümün seçimi olduğu, GPT-2'nin, LLaMA'nın ve GPT-4'ün ne yaptığı yazıyor |
| T24 | İçerik taraması: Üretim'in puanlama düğmesi ve Katmanlar ile İç yapı'nın örnek cümleleri "test belgesinden" diyordu; üç cümle de derlemde yok (bölüm için yazıldı) | Çözüldü: "Örnek cümle" |
| T25 | İçerik taraması: "16. token'da 3,77" ve demodaki "16. ve 127. token": dizindeki 16 ve 127, 17. ve 128. token. Teori "son", demo "ilk" 10–16 token diyordu | Çözüldü: "17. token (öncesinde 16 token)", "128. token"; ikisinde de "en yakın 10–16 token" |
| T26 | İçerik taraması: aynı model ve ayarlar iki metin gösteriyordu (Teori 1 ve Eğitim'in 4.000. adımı ile Üretim'in ilk metni 100. karakterde ayrılıyor): Python'daki kaydı 8 bite yuvarlanmamış model yazmıştı | Çözüldü, açıklanarak: iki yer metinleri yuvarlanmamış modelin yazdığını, sayfanın modelinin bir süre sonra ayrılabileceğini söylüyor |
| T27 | İçerik taraması: iki formül İngilizce sayfada Türkçeydi (Teori 3 ve Matematik'te "bit/karakter", "karakter sayısı"); Türkçe sıcaklık widget'ında "%" sayının sonundaydı | Çözüldü |
| T28 | İçerik taraması: Teori 2'nin formülü \(\sqrt{d}\)'ye bölüyordu; kod \(\sqrt{d_h} = \sqrt{32}\)'ye böler | Çözüldü: formül \(\sqrt{d_h}\), notta \(d_h = 32\) |
| T29 | İçerik taraması: sözlükteki "ince ayar" maddesi "ikisi de rastgele ağırlıklardan çok daha iyi" diyordu; bölümün tablosunda bütün etiketlerle sabit model (%49,0) sıfırdan eğitilenin (%54,6) gerisinde | Çözüldü: "etiket azken çok daha iyi; etiket çoğaldıkça fark kapanır" |
| T30 | İçerik taraması: oyuncak "tekrarın ikinci sembolünden sonrası bilinebilir" diyordu; maske ve işaretler ikinci sembolden başlıyor, yani ilk sembolden sonrası | Çözüldü |
| T31 | İçerik taraması: "model her olguyu bir ya da birkaç kez gördü": model eğitim metnini 38 kez okudu | Çözüldü: "olgu metinde bir ya da birkaç kez geçer; model onu ancak birkaç düzine kez gördü" |
| T32 | İçerik taraması, küçük doğruluk hataları: 7. bölümün bilinmeyen kelimesi [?] yazılmıştı ([UNK]); karakter modeli "yalnızca 2.000 birleştirmeli modelden geride" deniyordu (hepsinden geride); "yalnızca bir öncekine bakmak ikili modeldir" (artık akışla en çok üçlü); "akımın" tek token sanılıyordu; eğitim eğrisi "o adıma kadarki ortalama" (önceki 100 adımın ortalaması); ısınmanın 2017 düzeni için "şart" olduğu (adım boyu da birlikte değişti); 4. bloğun çıktısı "sonraki bloğun girdisi" (son normalizasyona gider); GPT-2'nin sayıları "makalesinden" (124 milyon yayımlanan modelden, token sayısı makalede yok); "Hugging Face bir kütüphanedir" (kütüphane transformers); oyuncak "yarım dakika" (bir dakika kadar); Kodlama'daki ince ayar sayılarının Teori'ninkilerden ondalıkta farkı açıklanmıyordu | Çözüldü: hepsi iki dilde |
| T33 | İçerik taraması: planın Matematik'e koyduğu "bugünkü modellerin farkları" notu yazılmamıştı; Teori 1 bugünkü modelleri "yalnızca çok daha büyük" diye anlatıyordu | Çözüldü: Matematik 1'de "Bugünkü modellerde ne farklı?" (RoPE, RMSNorm, SwiGLU, uzmanların karışımı, paylaşılan anahtar ve değerler); Teori 1 bu nota işaret ediyor |
| T34 | İçerik taraması, değişen sayılara yapıştırılmış ekler: İç yapı'da `${dh}'şer` | Çözüldü: cümle eke gerek bırakmıyor |
| T35 | İçerik taraması, yazım: birimlerde kesme işareti ("bit'e", "bit'te", "bit'le", "nat'ı", "Nat'tan"), "2/3'ü", "SimpleCNN.py'u"; İngilizcede tekil-çoğul ("1 tokens written", "kept 1 candidates", "stands 1 times") | Çözüldü: "bite", "bitte", "bitle", "natı", "Nattan", "2/3'si", "SimpleCNN.py'si"; tekil ve çoğul ayrı; tek aday kalınca adım metni bunu söylüyor |
| T36 | Kendi taramam, öbür tarayıcılar: bölümün uçtan uca testlerinden 10'u Firefox, WebKit ve iPhone profillerinde kırıldı. Hepsi testin varsayımıydı: WebKit'te (Safari'de olduğu gibi) bir tıklama düğmeye odak vermiyor; Firefox ve WebKit derlemi Chromium'dan yavaş okuyor (5 s'lik bekleme yetmedi); WebKit'te oyuncağın 1.500 adımı öbür testlerin yanında 200 s'ye sığmadı; iPhone öykünmesinde bir dokunmadan sonraki fare basışı `pointerdown` göndermiyor. Sayfa doğru davranıyor: çizim alanında `touch-action: none` var, parmakla çizilir | Çözüldü: testler önceki bölümlerdeki gibi odağı klavyeyle deniyor ve yavaş tarayıcılara uzun süre tanıyor; iPhone'da çizim dokunma olaylarıyla. Sayfa, yakalanamayan bir işaretçiyle de çiziyor |
| T37 | CI, 1.10.0: `main`'in ilk çalışması Üretim testinde kırıldı. "Hepsini yaz"daki yarım saniyelik çift tıklama koruması, CI'ın hızlı çalıştırıcısında açgözlü metin 100 ms'den kısa sürede yazılınca, yeni bir başlangıç için yapılan ikinci basışı yutuyordu; yerel çalıştırmalar bunu göstermeyecek kadar yavaştı. Site yayımlanmadı | Çözüldü (d5fb864): koruma yalnızca aynı yazmanın basışlarını sayıyor; yeni bir başlangıçtan ya da ayardan sonra basış hep yazıyor. Yarışı her makinede yaratan bir uçtan uca testi eklendi. Bu commit'in çalışması geçti ve siteyi yayımladı |
| T38 | CI, 1.10.0: etiketin Firefox, WebKit ve telefon işi 30 dakikalık sınıra takılıp kesildi (1.9.0'da 29 dakika sürmüştü; 8. bölümün eğitimleri ekledi) | Çözüldü: iş akışının sınırı 75 dakika. Bu sürümün bu testleri yerelde çalıştırıldı: 750 testten 732'si geçti, 16'sı koşula bağlı atlandı, ikisi yük altında zaman aşımına uğradı ve tek başına geçti |

## İçerik

Doğru bulunanlar (içerik ve motor taramaları, veri dosyalarıyla ve PyTorch'la yeniden hesaplayarak):

- **Parametreler:** 1.071.232; blok başına 198.272; ViT 205.066, konumsuz 201.866, küçük 72.810; oyuncak 10.680.
- **Kayıplar:** test kaybı 3,765 nat (8 bitle 3,7654), 1,723 bit/karakter, şaşkınlık 43,2; bütün değişkelerin bit/karakteri;
  sayım modelleri 3,07, 2,05 ve 1,87; eğitim kaydı 7,70, 5,56 ve 3,72.
- **Başlıklar ve kopyalama:** %60 ve 3,1 token; 12,0–23,9 token; [DOC] en çok %5,4, eşit dağılımda %3,5; 45 pencere;
  kopyalama sınavı 13,67 ve 13,73 nat. Logit lens'in satırları; oyuncakta %90'a 1.200. adımda ulaşılması.
- **Uydurma:** 20 farklı sayı, hiçbiri 30; "fck = 30" derlemin tamamında bir kez.
- **ViT:** bütün tablolar; konum benzerliği 0,23 ve 0,04; 247 numaralı görüntü → 6 (%87,7).
- **Formüller:** normalizasyon önce blok, katman normalizasyonu ve türevi, tanh GELU ve türevi, kayıp, şaşkınlık, bit,
  sıcaklık, top-p kuralı (motor, Python, widget ve soru aynı), ısınma ve kosinüs, AdamW, yama gömmesinin adımlı evrişim
  olması.
- **Tarih ve kaynaklar:** Transformer, BERT, GPT, GPT-2, GPT-3, ViT; Kneser–Ney; tümevarım başlıkları; KV önbelleği; RoPE;
  dikkat havuzları; BERTurk; WordPiece.
- **Alıştırma:** 34 sorunun işaretli cevaplarının hepsi doğru.
- **Motor:** birim testinin ötesinde de PyTorch'la aynı. Bağlamı aşan yazma (90–127 token'lık başlangıçlar, 140 token),
  bağların ve uç sıcaklıkların olduğu 300 skor vektörü, 48 uç metnin token'ları, 900 sayım modeli olasılığı, kopya dizini,
  ViT'de 20 rakam ve boş, doymuş ve gürültülü görüntüler.

## Doğrulanamayanlar

- **Gerçek BERTurk ve ViT:** `hf` komutları yalnızca Hugging Face'in küçük rastgele test modelleriyle denendi; büyük
  modeller (450 ve 350 MB) indirilmedi.
- **Ana modelin aynen yeniden eğitimi:** GPU'da iki eğitim aynı sonucu vermiyor (3,765, 3,774, 3,771). Sayfanın sayıları
  dışa aktarılan modelin sayıları; Kodlama sekmesi farkı söylüyor.
- **Gerçek telefonlar:** dar ekranlar Playwright'ın telefon görünümleriyle denendi, gerçek cihazla değil.

## Testler

- **Lint ve tip denetimi:** temiz.
- **Birim testleri:** 436 test geçiyor. Bölümün testine inceleme bulguları için beş test eklendi: kayan pencerede blok blok
  hesap, öğrenilmiş bir "[?]" parçası, kod noktası sırası, Unicode boşluklar, boş akış.
- **Uçtan uca testler:** bütün bölümler Chromium'da http ve `file://` üzerinden: 239 test geçti, 7 test koşula bağlı
  olarak atlandı. 8. bölümün 12 testi sekiz profilin hepsinde geçiyor (Chromium, Firefox ve WebKit'te http ve `file://`,
  Android, iPhone): 96 test. Yeni testler: yazılan metnin, sürüklenen kaydırıcının ve çizimin yeniden çizimlerde
  kaybolmaması; Kodlama'nın indirmeleri; Alıştırma'nın bir deneyi.
- **Otomatik denetim:** dokuz sekme, iki dil, üç genişlik: sayfa hatası, KaTeX hatası ve yatay taşma yok. axe açık ve
  koyu temada ihlal bulmuyor. İngilizce sayfada kalan Türkçe yalnızca derlemin örnek metinleri ve token'ları.
- **Python:** iki dosyanın bütün komutları küçük ayarlarla, inceleme ajanının öğrenci derlemleriyle ve uç ayarlarla;
  CI'daki 6., 7. ve 8. bölüm komutları deponun dışında bir klasörde.

## Takip

- **Sürüm:** bölüm 2026-12-11'de 1.10.0 sürümüyle yayımlandı: sürüm commit'i 2175eb1, etiket v1.10.0. `main`'in ilk
  çalışması bir testte kırıldı (T37); düzeltme d5fb864 siteyi yayımladı, etiket sürüm commit'inde kaldı. Etiketin
  tarayıcı işi süre sınırına takıldı (T38); bu testler yerelde çalıştırıldı.
- **Açık:** T22, Kodlama sekmesinin ilk açılışı (ortak kod).
