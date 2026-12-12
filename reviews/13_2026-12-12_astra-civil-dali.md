# 13 · `codex/astra-civil-learning` dalının incelemesi

- **Tarih:** 2026-12-12
- **İncelenen:** `codex/astra-civil-learning` (uç d69238a), main'in d7f35a9 commit'inden çıkan 3 commit: 129 dosya,
  +5.750 / −821 satır. Dalı OpenAI Codex yazdı: üç yeni denetim ([review2/11–15](../review2/15_2026-12-12_astra-civil.md),
  47 kayıt) ve karşılıkları, Sohbet'e bir İnşaat GPT'si ve ayrı bir alıntı modeli, RAG'e 15 Türkçe sözlükte arama ve
  bir konum deneyi, bölüm yer imleri, deney bilgileri, sonuca göre alıştırma ilerlemesi, sürüm ve CI araçları
  (`web/tools/site_release.py`, `verify_archives.py`), YOLO betiklerine `--hold-out` ve `--metric-masks`.
- **Sonuç:** dal birleştirmeye uygun bulundu; aşağıdaki düzeltmelerden sonra main'e alındı (Takip).

## Kapsam

1. **Testler, düzeltmeden önce:** lint, tip denetimi, 507 birim testi, `eval-civil.mjs`, derleme, Chromium'da HTTP
   ve `file://` uçtan uca (335 geçti, 9 atlandı), sürüm testleri (5) ve CI'ın Python işinin bütün adımları (yeni
   `test_vision`, `verify_archives.py`, `train_civil.py --check`, `train_quotation.py --check` dahil) depo dışında
   bir çalışma klasöründe. Hepsi geçti.
2. **Kod taraması:** dalı yazmamış dört Claude ajanı, dört alanda: CI, sürüm araçları ve ortak kod; İnşaat GPT'si,
   alıntı modeli ve RAG; 1–4. bölümler ve görüntü betikleri; 5–8. bölümler. Codex'in tablosundaki sayılar tarayıcı
   motoruyla yeniden üretildi; bulgular kod okunarak ya da çalıştırılarak doğrulandı, sonra düzeltildi. İnceleme
   12'deki düzeltmelerin (A1–A26) geri bozulmadığı ayrıca denetlendi: bozulan yok.
3. **Gizlilik ve boyut:** eklenen satırlarda yerel yol, kullanıcı adı ya da e-posta yok; iki yeni model 2,8 MB.

## Bulgular

| No | Bulgu | Durum |
| --- | --- | --- |
| B1 | RAG, cevap kontrolü: "kaç" ya da "ne kadar"dan sonra birim olmayan her kelime "elle inceleme"ye gidiyordu. Bölümün ilk örneği "K-17 ikinci okumada ne kadar yer değiştirdi?"de doğru ve dayanaklı "18 mm" durduruluyordu (main'de geçiyordu); "kaç gün" de | Çözüldü: "ne kadar"dan sonra yalnızca tanınan birimler istenen birim sayılıyor; "kaç"tan sonraki bilinmeyen kelime yine elle incelemeye gidiyor; gün, hafta, yıl birim. Birim testi: dersin örnekleri geçiyor. Sohbet'teki arşiv cevap kontrolünün toplamları değişmedi |
| B2 | Alıntı modelinin "birebir" başarısı ezberden geliyordu ve bu söylenmiyordu: model, ayrılan altı kavram dışındaki bütün sözlük cümleleriyle eğitildi. Geliştirme sorularında 24 alıntının gördüğü 19'unu birebir, görmediği 5'inin hiçbirini yazdı; ikinci kontrolde gördüğü 9'unun hepsini, görmediği 3'ünün 2'sini. Pasajdaki kelimeler değişince eğitimdeki kelimeleri yazdı | Çözüldü (metin): kartta, README'de ve review2/15'in tablosunun altında söyleniyor. Sayılar ajanın ve benim betiğimle ayrı ayrı sayıldı |
| B3 | İnşaat GPT'sinin geliştirme soruları eğitimden "çıkarılmış" deniyordu; 20 sorunun her biri bir eğitim sorusundan bir iki kelimeyle ayrılıyor ("Beton kürünün amacı nedir?" ile "… ne?"), yani 20/20 öğretilen ifadeyi hatırlamayı ölçüyor | Çözüldü (metin): README ve review2/15 |
| B4 | Sözlük araması Türkçe harfleri sadeleştirdiği için "Kurlar neden yükseldi?", "Sterlin kuru nedir?", "Kura nedir?", "Kuru zemin nedir?" gibi sorulara kürün tanımını "birebir eşleşti" diye veriyordu; "Güvenlik katsayısı / Birim fiyat / Uygunluk denklemi nedir?" ise istek kurallarına takılıp reddediliyordu | Çözüldü: sorunun kullandığı Türkçe harfler korunuyor (ü yazan birinin "kurlar"ı kür değil); kür'ün kalın ünlülü ekleri (kura, kurlar, kurda) ve ü'süz "kuru" kür sayılmıyor; istek kuralları eşleşen başlığın dışındaki kelimelere bakıyor. Birim testi; `eval-civil` sayıları aynı (20/20, 26/26, 8/8, 19/24; 11/12; son kontrol 9/12) |
| B5 | RAG, "Kaynaklı cevap al": çift tıklama aramayı başlatıp iptal ediyordu | Çözüldü: `doublePress`; e2e testi çift tıklıyor |
| B6 | RAG, konum deneyi: düğme `disabled` olunca odak sayfanın başına düşüyordu (inceleme 12'nin A8'i gibi) | Çözüldü: `setBusy`; e2e testi odağı denetliyor |
| B7 | Sohbet, küçük: inşaat modelinin çıktısı "Sohbet için eğitilen GPT" başlığıyla görünüyordu; alt indis ipucu her bilinmeyen karakterde (emoji dahil) çıkıyordu; iki istem biçimindeki GPT metninde `lang="tr"` yoktu; eğitim sayıları biçimsizdi (3662); sözlük yüklenemeyince "yeterli dayanak yok" deniyordu | Çözüldü |
| B8 | CI: işlerin "yalnızca itumekanik/myz303'te" çalışma kuralı (610f198) kaldırılmıştı; ayna depo her sürümde Python ve kontrol işlerini, etiketlerde 75 dakikalık tarayıcı işini ikinci kez çalıştıracaktı | Çözüldü: kural ve `branches: [main]` geri; README buna göre |
| B9 | Yayın sonrası denetim: 4 deneme × 15 s, önbellek aşımı yok, her denemede 45 MB ZIP iniyordu; CDN eski kopyayı bir dakika sunarsa başarılı bir yayın kırmızı görünecekti | Çözüldü: adreslere `?v=<commit>`, ZIP'ten önce sayfa ve `build.json` kimliği, yaklaşık beş dakika deneme |
| B10 | `site_release.py`: commit karşılaştırması yalnızca tek yönde önek kabul ediyordu | Çözüldü: iki yönde, en az 7 hane; birim testi |
| B11 | `site_release.py check` (start.bat ve panel): aynı commit'te dosya zamanlarına bakıyordu; sitenin ZIP'ini `web/dist`'e açan öğrenci her açılışta yersiz "sayfalar eski olabilir" uyarısı alacaktı | Çözüldü: aynı commit'te yalnızca commit'lenmemiş değişiklik (`git status`) uyarı veriyor; git yoksa uyarı yok; birim testi |
| B12 | `PLAYWRIGHT_STAGE=1` çalışamazdı (Playwright `test-results`'ı genel kurulumdan önce siliyor) | Çözüldü: seçenek kaldırıldı |
| B13 | Ana sayfa, başka sekmede değişen alıştırma ilerlemesini yenilemiyordu | Çözüldü |
| B14 | CHANGELOG'un `[Unreleased]` bölümü dosyanın düzenine uymuyordu ve henüz yayımlanmamış 9. bölümü, sohbet modelini ve inceleme 12'nin düzeltmelerini içermiyordu | Çözüldü: Added / Changed / Fixed |
| B15 | Perceptron, Teori: sınır tutamağının ok tuşları kayan nokta hatası biriktiriyordu; 6 basışta b = −0,49999999999999994 ve iki köşe yanlış sınıfta görünüyordu (kaydırıcı −0,50 gösterirken). Dalın D01 düzeltmesi bu yolu kapsamıyordu | Çözüldü: tuşlar 0,05'lik ızgaraya oturuyor; e2e testi |
| B16 | CNN, panoyla: geri yüklenen referans koşu yeni koşu sayılıyordu; ilk açılışta "bu testi daha önce gördünüz" yazıyor, bayrağı kalıcı kaydediyor, test örneklerini gizliyordu | Çözüldü: bayrak yalnızca son test başarıyla çalışınca; testi yapılmış geri yüklenmiş koşu test örneklerini gösteriyor |
| B17 | CNN alıştırması `dr-eval`: yeniden yazılan doğru cevap "sonuç rastgele olmasın" fikrini düşürmüştü, şıkların açıklaması ise ona dayanıyordu | Çözüldü |
| B18 | Kayıtlı çıktılar: CNN'de eğitim kayıpları da yeni ortalamayla 4. ondalıkta değişiyor; YOLO `predict` çıktısı çalıştırılmadan elle düzenlenmişti ("…") ve yeni "weights:" satırını içermiyordu; kayıtlı ölçüm çıktılarında da bu satır yok; `--metric-masks` boyama kuralını da değiştiriyor (bina maskeleri yaklaşık %4 küçük) | Çözüldü: CNN notu genişledi; YOLO'nun gerçek kaydı geri kondu, önceki sürümle alındığı ve güncel biçim yazıldı; ölçüm notu ve maske notu eklendi |
| B19 | ViT: iki yamayı değiştirince sonuç "null" yazısıyla başlıyordu (`replaceChildren(null)`) | Çözüldü; e2e testi |
| B20 | Mimari demo: İngilizce sayfa 320 px'te taşıyordu (333 px); GPT ve BERT için "okların başlangıcını inceleyin" deniyordu, oklar yalnızca "İkisi birden"de var; "1 positions" | Çözüldü |
| B21 | RNN, Eğitim: eğitim sürerken dil değişince durum satırı boşalıyordu; Başlat/Durdur'a çift tıklama eğitimi başlatıp durduruyor, durdurunca odak düşüyordu (main'de de); gradyan kartı "kayıt 17" diyordu ama grafik doğrulama kaydı 17'yi (başka bir deprem) gösteriyor; Deprem sekmesindeki yeni bağlantıda `data-go` yoktu | Çözüldü |
| B22 | Sohbet, Firefox: sekme artık üç model yüklüyor ve İnşaat GPT'si ötekilerden sonra yükleniyordu; Firefox'ta `file://` üzerinden sekme 5 saniyeyi aştı, üç e2e testi düştü (WebKit geçti; dalın yeni testleri hiç Firefox ve WebKit'te koşmamıştı) | Çözüldü: İnşaat GPT'si ötekilerle aynı anda yükleniyor; testler paneli 60 s'ye kadar bekliyor. Sohbet testleri Chromium, Firefox ve WebKit'te geçti (24/24) |

### Açık kalanlar

| No | Konu | Durum |
| --- | --- | --- |
| C1 | Alıntı modelinin ezberi metinde söyleniyor; gerçek bir alıntı yeteneği için alıntılanan cümleler eğitimden ayrılıp model yeniden eğitilmeli | Açık: büyük iş |
| C2 | İnşaat GPT'sinin denetimi `corpus/` içindeki sözlük dosyalarının özetine bağlı: bir sözlükte yazım hatası düzeltmek CI'da modelin yeniden eğitilmesini ister | Açık: eğitmen kararı |
| C3 | Sohbet sekmesi açılırken İnşaat GPT'sini de yüklüyor (B22'den beri ötekilerle aynı anda); o dosya yüklenemezse sekmenin tamamı (arşiv değerlendirmeleri dahil) açılmıyor | Açık |
| C4 | RAG'de yazılan sorgular varsayılan olarak Türkçe aranıyor (arama dili seçicisi ayrı); İngilizce sayfada İngilizce yazan okur, seçiciyi değiştirene kadar sonuç bulamıyor | Açık: eğitmen kararı |
| C5 | Küçükler: "5 ila 8 gün"de alt sınır belirsiz miktar sayılıyor; ilk kullanımda 150–310 ms'lik tek uzun görevler (inşaat cevabı, iddia kâğıdının dizini); `civil_transfer.json` "500. adım" diyor, paketteki model 600. adımda ve aktarım sonuçları görüldükten sonra seçildi; Sohbet ve inşaat kartındaki açık `<details>` paneller dil değişince kapanıyor; yer imi menüsünün metni kaydetmeden önce de "bu başlığa dönersiniz" diyor; deney bilgisi satırı bazı demolarda yanlış (MLP'de "Veri: XOR"); bazı yeniden yazılan şıklarda yeni ipuçları; CNN doğrulama başlığında "etiket" sözcüğü yok | Açık |

İnceleme 12'nin açık kalanlarından O3, O4, O5 ve O8 bu dalda kapandı (o dosyanın tablosunda yazılı). İnceleme 11'deki
T22 açık.

## Doğrulanamayanlar

- Firefox, WebKit ve telefon öykünmeleri: yeni e2e testleri bir sürüm etiketinde altı tarayıcı ayarında ilk kez
  koşacak; sürenin 75 dakikalık sınıra sığıp sığmadığı bilinmiyor.
- GitHub Pages'in önbellek gecikmesi gerçek bir yayında gözlenmedi (B9 bir risk değerlendirmesi).
- Modellerin eğitimi yeniden çalıştırılmadı; paketteki çıktılar tarayıcı motoruyla yeniden üretildi.

## Testler

- **Düzeltmelerden sonra:**
  - Lint, tip denetimi ve biçim temiz.
  - 509 birim testinin hepsi geçti; bunlara cevap kontrolü, harf duyarlı sözlük araması ve sürüm aracının iki yeni
    testi dahil.
  - `eval-civil.mjs` sayıları değişmedi: 20/20, 26/26, 8/8, 19/24; aktarımda 11/12; son kontrolde 9/12, 12/12, 4/4.
  - Chromium'da HTTP ve `file://` uçtan uca: 337 geçti, 9 çalışma kipine göre atlandı. Yeni denetimler: Perceptron
    tutamağı, ViT takasında "null" yok, sözlük kartına çift tıklama, konum deneyinde odak.
  - Sürüm testleri 6/6.
- **Firefox ve WebKit (`file://`):** dalın yeni ve değişen sekiz e2e dosyası (inşaat, RAG, kaynak alıştırmaları,
  bitirme deneyi, sohbet, ilk bölümler) çalıştırıldı: 56 testin 53'ü geçti. Düşen üçü B22'ydi; düzeltmeden sonra
  Sohbet testleri dört profilde 24/24.
- **CI'ın Python işi** dalın üzerinde geçti; düzeltmeler Python tarafında yalnızca `site_release.py`'yi değiştirdi ve
  onun testleri geçiyor.

## Takip

- 2026-12-12: düzeltmeler commit'lendi, dal main'e alındı. Gönderilmedi; sürüm yapılmadı.
