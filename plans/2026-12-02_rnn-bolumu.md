# 5. bölüm planı: "Tekrarlayan ağlar (RNN ve LSTM)"

- **Tarih:** 2026-12-02
- **Durum:** onaylandı (2026-12-02). 0. aşama (ön deneme), 1. aşama (motor, `RNN_Earthquake.py`), 2. aşama
  (iskelet, Deprem ve Eğitim sekmeleri), 3. aşama (Teori), 4. aşama (Matematik), 5. aşama (Kodlama), 6. aşama
  (Alıştırma) ve 7. aşama (inceleme: [reviews/7_2026-12-02_rnn-bolumu.md](../reviews/7_2026-12-02_rnn-bolumu.md))
  bitti (2026-12-02); sonuçlar "0. aşamanın sonuçları"nda. Kararlar aşağıda. Bölüm 1.5.0 ile yayımlandı
  (2026-12-03). Öğretim üyesinin önerisiyle Deprem sekmesine rastgele deprem eklendi, 1.6.0 (2026-12-03).
- **Öğretim üyesinin isteği (2026-12-02):** sıradaki bölüm RNN ve LSTM olsun. Ana örnek deprem: bir yapının
  zemin hareketine tepkisi.
- **Dayanak:**
  - repo'nun yanındaki `rnn-spike` klasöründe (repo dışında) iki ön kontrol (2026-12-02):
    - özdeğerlerden periyot ve sönüm (`eig_check.py`);
    - saf JavaScript'te LSTM eğitim hızı (`lstm_timing.mjs`).
  - MYZ303E ders planının 10. haftası, "Dizi modelleri ve zaman serileri":
    - konular: RNN, gradyan sorunları, LSTM, GRU, 1B-CNN, pencereleme, zaman serisi tahmini, anomali tespiti;
    - laboratuvar: "yapı sağlığı izleme: titreşim kayıtlarından hasar tespiti";
    - veri adayı: "sentetik kesme çerçevesi".

## Kararlar

1. **Ana örnek (öğretim üyesi, 2026-12-02):** deprem. Bir yapının zemin ivmesine tepkisi; veriyi bölümün
   kendi kodu üretir.
2. **Bina:** ana örnek tek katlı bina. 3 katlı kesme çerçevesi Kodlama'da ★★★ alıştırma.
3. **Doğrusal olmayan davranış:** iki doğrulu (bilinear) yay: ağırlığın %20'si kadar kuvvette akar, sonra
   rijitliğinin %10'u kalır. Önce elastik–tam plastik seçilmişti; ön denemede pekleşmesiz bina 200 kaydın 29'unda
   5 cm'yi, birinde 20 cm'yi aşan kalıcı ötelenme yaptı (gerçekçi değil, öğrenilemeyen bir rastlantı). %10
   pekleşmeyle en büyük kalıcı ötelenme 3,8 cm, kayıtların %78'i akıyor (2026-12-02, ön deneme).
4. **1B-CNN:** Teori'de kısa bir kart ve Kodlama'da bir alıştırma. Eğitim sekmesi RNN ailesiyle sınırlı.
5. **Gerçek kayıtlar:** sitede yok. Kodlama sekmesi, öğrencinin kendi indirdiği kaydı modele vermesini
   anlatır. AFAD'dan izin şimdilik istenmiyor.
6. **Ders haftası:** bölüm 10. haftanın etkileşimli sayfası; hasar tespiti kısmı laboratuvara bağlanır.
7. **Python dosyası:** tek dosya, `RNN_Earthquake.py`.

2–7. kararları öğretim üyesi bana bıraktı ("Uygun kararları sen ver", 2026-12-02); §11'deki önerilerim
karar olarak yazıldı. Ön denemenin sonucu bir kararı değiştirirse burada yazılır ve öğretim üyesine söylenir.
Öğretim üyesi bölüm bitene kadar durmamamı istedi ("Bölümü bitirene kadar durma", 2026-12-02).

## 0. aşamanın sonuçları (2026-12-02)

Ön deneme `rnn-spike` klasöründe; sitedeki sayılar bölümün kendi dosyasıyla (`RNN_Earthquake.py`) üretildi ve
`web/tools/export_rnn_assets.py` ile yazıldı.

- **Üreteç:** Python ve TypeScript aynı depremi üretiyor: rastgele parametreler bit bit aynı, sinyaller 10⁻¹⁴
  içinde aynı (log ve cos'un son basamağı) ✓.
- **Motor:** dört hücrenin BPTT'si sonlu farklarla 10⁻¹¹ içinde tutuyor; sekiz modelin tahminleri ve gradyanları
  PyTorch'la 10⁻⁹ içinde aynı ✓ (`tests/unit/rnn.test.ts`).
- **Sitedeki modeller** (50 test kaydında NRMSE; parantez içinde 0,6–0,8 g'lik güçlü depremlerde) ✓:

  | Model | Doğrusal bina (16 nöron, 150 epoch) | Akan bina (32 nöron, 200 adımlık pencere, 400 epoch) |
  | --- | --- | --- |
  | Aktivasyonsuz RNN (2 nöron) | 0,0023 (0,0022) | 0,922 (0,779) |
  | tanh RNN | 0,058 (0,239) | 0,203 (0,457) |
  | GRU | 0,030 (0,187) | 0,074 (0,167) |
  | LSTM | 0,021 (0,201) | 0,109 (0,298) |

  Bütün modeller Adam, gradyan kırpma (norm 1) ve kosinüsle oranın yüzde birine inen öğrenme oranıyla eğitildi.
  Sabit oranla doğrulama hatası epoch'tan epoch'a sıçrıyordu (aktivasyonsuz RNN'de 0,004 ile 0,12 arası) ve en iyi
  epoch donanıma göre değişiyordu (aynı dosya CPU'da 0,0035, GPU'da 0,0118); kosinüsle ikisinde de 0,0021 ✓.

- **Özdeğer:** sitedeki doğrusal RNN'in özdeğerleri 0,9680 ± 0,2054i (binanınki 0,9680 ± 0,2055i): T = 0,6001 s,
  ζ = %5,00 ✓. Hasarlı binayla yeniden eğitilince: %10 rijitlik kaybında T = 0,6326 s (beklenen 0,6325), %20'de
  0,6709 (0,6708), %30'da 0,7173 (0,7171) ✓.
- **Pencereler:** akan binada 16 nöronlu LSTM tam kayıtla 0,25'te kaldı, 200 adımlık pencereyle 0,12'ye indi
  (epoch başına beş kat güncelleme) ✓. Bu yüzden akan bina modelleri pencereyle eğitildi.
- **Pencereli MLP** (Teori 1): son 0,02 / 0,2 / 0,5 / 1 / 2 / 3 / 5 s'yi gören MLP'nin test NRMSE'si 1,00 / 0,88 /
  0,76 / 0,61 / 0,35 / 0,23 / 0,094; parametre 1.153'ten 9.121'e ✓.
- **Hasar alarmı** (aktivasyonsuz RNN, eşik sağlam binanın 50 doğrulama kaydındaki NRMSE'nin %99'luk dilimi:
  0,0044): gürültüsüz %0,5 rijitlik kaybı 50 kaydın hepsinde yakalanıyor; %5 gürültüde %1, %10 gürültüde %2
  kayıp hepsinde yakalanıyor (%10 gürültüde %1'lik kayıp kayıtların %76'sında, %0,5'lik %8'inde); yanlış alarm
  %4–6 ✓ (`python RNN_Earthquake.py damage --noise 0.05`).
- **Tarayıcıda hız:** doğrusal RNN 30 epoch'u Chrome'da yaklaşık 5 s'de eğitiyor; GRU (16 nöron, 100 kayıt)
  epoch başına yaklaşık 1 s ✓. Akan bina tarayıcının bu bütçesinde (30 epoch) 0,53'ün altına inmiyor ✓; Eğitim
  sekmesi bunu söylüyor.
- **Değişen ayrıntılar:**
  - Eğitim Web Worker yerine ana iş parçacığında, her kayıttan sonra kısa molalarla (`runSliced`) yapılıyor:
    kurulumu daha basit, `file://` ile sorunsuz, sayfa donmuyor.
  - Öğrenme oranı kosinüsle azalıyor (yukarıda); tarayıcıdaki eğitim de aynı takvimi kullanıyor.
  - Akan bina modelleri tam kayıt yerine 200 adımlık pencerelerle eğitildi (yukarıda).

## Özet: öğretim üyesine

1. **Yer:** YOLO'dan sonra, 5. bölüm. `web/src/chapters/rnn/chapter.json` zaten "yakında" olarak duruyor;
   Dikkat (6) ve Transformer (7) yerlerinde kalır.
2. **Omurga dört soru:**
   1. *Sıralı veride neden bellek gerekir?* (1–2. kısımlar)
   2. *Bina zaten bir RNN mi?* (3–4)
   3. *Uzun bellek neden zor öğrenilir, LSTM bunu nasıl çözer?* (5–7)
   4. *Mühendis sonucu nasıl okur?* (8)
3. **Ana örnek:** tek katlı bir bina, yani tek serbestlik dereceli bir sistem. Girdi zemin ivmesi, çıktı
   tepe yer değiştirmesi.
   - Yer hareketleri yapay: Kanai–Tajimi süzgecinden geçmiş beyaz gürültü, bir zarf fonksiyonu, 0,05–0,4 g
     arası en büyük yer ivmesi (PGA) ✓.
   - Tepki, hareket denkleminin çözümü.
   - İndirme de lisans sorunu da yok. Ders planındaki "sentetik kesme çerçevesi" adayıyla örtüşüyor.
4. **Bölümün "aha" anı:** doğrusal bir binanın ayrıklaştırılmış hareket denklemi, 2 gizli nöronlu ve
   aktivasyonsuz bir RNN'dir. Ağı yalnızca kayıtlarla eğitip yineleme matrisinin özdeğerlerine bakınca
   binanın periyodu ve sönüm oranı geri okunur. Ön kontrolde üç binada denendi ✓ (§2):
   - T = 0,6 s ve ζ = %5 olan binada ağ T = 0,604 s ve ζ = %4,87 buldu;
   - periyot üç binada da %1'den daha yakın çıktı;
   - sönümü okumak daha zor: az sönümlü binada %2 yerine %2,57.
5. **LSTM neden gerekli:** sönüm, binanın unutmasıdır; gradyan da geçmişe doğru aynı hızla söner. Akan
   (plastik şekil değiştiren) bir binanın kalıcı ötelenmesini ise ağın deprem boyunca hatırlaması gerekir.
   Burada basit RNN'in zorlanacağını, LSTM ile GRU'nun daha iyi olacağını bekliyorum ⟨ölçülecek⟩.
6. **Hasar tespiti:** sağlam binanın kayıtlarıyla eğitilen model, rijitliği azalmış binada yanılır.
   Tahmin hatası bir eşiği aşınca alarm verilir. Ders planındaki 10. hafta laboratuvarına ve
   4. bölümdeki TP, FP, FN'ye bağlanır ⟨ölçülecek⟩.
7. **Her şey tarayıcıda:** veri üretimi, eğitim ve tahmin.
   - Motor elle yazılmış TypeScript, MLP bölümündeki `net.js` gibi; TF.js kullanılmaz. Böylece her zaman
     adımındaki gradyan çizilebilir.
   - Ön kontrolde, 16 gizli nöronlu bir LSTM'de 32 kayıt × 1000 adımlık bir batch'in ileri hesabı ve zamanda
     geri yayılımı yaklaşık 0,35 s sürdü ✓ (kaba ölçüm). 200 kayıtla bir epoch birkaç saniye eder.
8. **Sekmeler:** Teori, Deprem (yeni sekme, canlı model), Eğitim (tarayıcıda canlı eğitim), Matematik,
   Kodlama, Alıştırma.
9. **İki oturuma bölünebilir:**
   - 1–4. kısımlar: bellek ve fizikle bağ.
   - 5–8. kısımlar: eğitimin güçlüğü, LSTM ve mühendislik okuması.
10. **Dürüst mesaj:** ağ, gördüğü depremlere benzeyen depremlerde iyidir. Eğitimdekinden güçlü bir depremde
    ya da başka bir binada yanılabilir. Fizik modelinin yerini tutmaz; ölçümlerden binanın bir "dijital
    ikizini" kurmanın bir yoludur (14. haftaya köprü).
11. **Ölçü:**
    - Teori: 8 kısım ve 8 demo.
    - Matematik: 8 kısım.
    - Kodlama: 14 adım.
    - Alıştırma: yaklaşık 30 soru.

---

## Etiketler

- **✓:** ön kontrolde ölçüldü ya da hesaplandı.
- **⟨ölçülecek⟩:** ön denemede ya da bölüm yazılırken bölümün kendi koduyla ölçülecek; o zamana kadar metne
  girmez.
- **(doğrulanacak):** tarih ya da iddia birincil kaynaktan doğrulanmadı; doğrulanmazsa metne girmez.

## 1. Öğrenme hedefleri

Bölümün sonunda öğrenci şunları yapabilir:

1. Sıralı verinin MLP ve CNN'den neden farklı bir yapı istediğini açıklar: sıra, değişken uzunluk ve bellek.
   Sabit bir pencereyle çalışan bir MLP'nin sınırını gösterir.
2. Bir RNN hücresinin ileri hesabını, h_t = tanh(W h_{t−1} + U x_t + b), birkaç adım elle yapar.
   - Ağı zamanda açılmış olarak çizer.
   - Zamandaki ağırlık paylaşımını CNN'deki uzaydaki paylaşımla karşılaştırır.
3. Tek serbestlik dereceli bir sistemin hareket denklemini durum-uzay biçiminde yazar ve ayrıklaştırır.
   Bunun 2 gizli nöronlu, aktivasyonsuz bir RNN olduğunu gösterir.
4. Bir yineleme matrisinin özdeğerlerinden periyodu ve sönüm oranını hesaplar.
5. Zamanda geri yayılımı (BPTT) küçük bir örnekte uygular. Kaybolan ve patlayan gradyanı Jacobian'ların
   çarpımıyla açıklar ve sönümle ilişkilendirir.
6. LSTM'in kapılarını (unutma, girdi, çıktı) ve hücre durumunun gradyanı nasıl taşıdığını açıklar.
   GRU'yu LSTM ile karşılaştırır ve iki hücrenin parametre sayılarını hesaplar.
7. Gradyan kırpmayı, kesilmiş BPTT'yi (pencereler) ve girdi ile çıktının ölçeklenmesini uygular.
8. Bir tepki tahmin modelini mühendislik ölçüleriyle değerlendirir: tepe yer değiştirme hatası ve NRMSE.
   Eğitim aralığının dışına çıkmanın (dışkestirim) ve başka bir binaya taşımanın risklerini tartışır.
9. Tahmin hatasından bir hasar alarmı kurar, eşiğini seçer ve alarmı TP, FP ve FN ile değerlendirir.
10. PyTorch'ta veri üretir, RNN ve LSTM eğitir ve sonucu ölçer. İsterse kendi indirdiği gerçek bir deprem
    kaydını modele verir.

**Ön koşullar:**

- **Bölüm 2:** geri yayılım, gradyan inişi, Adam, ortalama kare hata (MSE), aşırı uyum; eğitim, doğrulama
  ve test ayrımı.
- **Bölüm 3:** ağırlık paylaşımı ve evrişim (1B evrişimle karşılaştırma için).
- **Bölüm 4:** TP, FP, FN, kesinlik ve duyarlılık (hasar alarmı için).
- **Yapı dinamiği:** tek serbestlik dereceli sistem, periyot, sönüm. İnşaat öğrencilerine tanıdık;
  Teori'de kısa bir hatırlatma olur.

## 2. Veri ve model

| Konu | Değer |
| --- | --- |
| Bina | Tek katlı bina, yani tek serbestlik dereceli sistem: kütle m, rijitlik k, sönüm oranı ζ. Bölümün binası T = 0,6 s ve ζ = %5. Akan sürümü için akma dayanımı ⟨ölçülecek⟩ (elastik–tam plastik ya da Bouc–Wen; §11, soru 2) |
| Yer hareketleri | Kanai–Tajimi süzgecinden geçmiş beyaz gürültü: zemin frekansı 1,5–4 Hz, zemin sönümü 0,4–0,7 ✓. Zarf: 1–3 s yükselme, 6–12 s'ye kadar güçlü kısım, sonra sönen kuyruk ✓. PGA 0,05–0,4 g, süre 20 s ✓ |
| Veri setleri | Eğitim, doğrulama ve test için yaklaşık 200, 50 ve 50 kayıt ⟨ölçülecek⟩. Teste ayrıca 0,6–0,8 g'lik, eğitimdekinden güçlü kayıtlar konur (dışkestirim) |
| Çözüm | Doğrusal bina, hareket denkleminin 0,005 s adımla tam çözümü (matris üsteli) ✓. Ağ kaydı 0,02 s adımla (50 Hz) görür: 4 örneğin ortalaması alınıp her dördüncüsü tutulur ✓. Akan bina Newmark yöntemiyle (ortalama ivme) çözülür ⟨ölçülecek⟩ |
| Birimler | Girdi g cinsinden, çıktı cm cinsinden; eğitimde çıktı standart sapmasına bölünür ✓ |
| Ölçüm gürültüsü | Hasar tespiti kısmında tepkiye %2–5 gürültü eklenir ⟨ölçülecek⟩ |
| Modeller | Aktivasyonsuz RNN (2 gizli nöron), tanh RNN, GRU, LSTM (8–16 gizli nöron) ⟨ölçülecek⟩. 1B-CNN: §11, soru 3 |
| Özdeğer kontrolü | Aktivasyonsuz RNN (W, U, V ve girdiden çıktıya doğrudan bir terim), 120 eğitim kaydı, Adam, 400 adım, gradyan kırpma ✓. Sonuçlar aşağıdaki tabloda |
| Tarayıcıda hız | Saf JS, LSTM, batch 32 kayıt × 1000 adım, ileri hesap ve BPTT: 8 nöronla 0,12 s, 16 nöronla 0,35 s, 32 nöronla 1,1 s ✓ (kaba ölçüm; makine o sırada başka bir işle yüklüydü) |
| Sitedeki dosyalar | Veri dosyası yok: tarayıcı veriyi aynı tohumla kendisi üretir ve Python ile aynı sayıları verdiği birim testinde denetlenir ⟨ölçülecek⟩. Yalnızca önceden eğitilmiş dört modelin ağırlıkları gelir (birkaç KB) |
| Gerçek kayıtlar | Sitede dağıtılmaz (§11, soru 4). AFAD TADAS'ta ve ESM'de dalga formlarının yeniden dağıtım koşulu bulunamadı (2026-12-02). Kodlama sekmesi, öğrencinin kendi indirdiği bir kaydı modele vermeyi anlatır |

**Özdeğer kontrolü (✓, `rnn-spike/eig_check.log`):**

| Bina | Gerçek özdeğer | Ağın bulduğu (2 nöron) | Okunan T ve ζ | Doğrulama NRMSE | Tepe hatası |
| --- | --- | --- | --- | --- | --- |
| T = 0,6 s, ζ = %5 | 0,9680 ± 0,2055i | 0,9686 ± 0,2043i | 0,604 s; %4,87 | 0,082 | %1,7 |
| T = 1,2 s, ζ = %2 | 0,9924 ± 0,1043i | 0,9918 ± 0,1045i | 1,196 s; %2,57 | 0,246 | %3,4 |
| T = 0,3 s, ζ = %8 | 0,8840 ± 0,3921i | 0,8841 ± 0,3941i | 0,299 s; %7,75 | 0,039 | %1,0 |

- **Periyot:** üç binada da %1'den daha yakın okundu ✓.
- **Sönüm daha zor:** az sönümlü binada %2 yerine %2,57 bulundu ✓. Gerçek binalarda da sönüm periyottan
  daha belirsiz bulunur; Teori 4'te bu da söylenir.
- **Uzun periyot, az sönüm:** T = 1,2 s'lik binada hata daha büyük (NRMSE 0,246). Eğitim kısa tutuldu
  (400 adım); NRMSE'nin daha uzun eğitimle düşmesi beklenir ⟨ölçülecek⟩.
- **3 gizli nöron:** aynı çift yine bulunuyor (0,6 s'lik binada 0,594 s ve %4,82; 1,2 s'lik binada 1,179 s
  ve %2,72; 0,3 s'lik binada 0,299 s ve %7,77) ✓. Üçüncü özdeğer gerçel (0,89, 0,78 ve 0,83) ve binada
  karşılığı yok. "Fazla nöron, olmayan bir mod uydurur" diye öğretilebilir.

## 3. Sekmeler ve sayfa yapısı

| Sekme | İçerik |
| --- | --- |
| **Teori** | 8 kısım, her birinde bir demo (§4). |
| **Deprem** (yeni, `#deprem`) | Bölümün binası (T = 0,6 s, ζ = %5), doğrusal ve akan sürümleriyle. Ayrıntısı tablonun altında. |
| **Eğitim** | Tarayıcıda canlı eğitim. Ayrıntısı tablonun altında. |
| **Matematik** | 8 kısım (§5). |
| **Kodlama** | 14 adım, `RNN_Earthquake.py` dosyasıyla (§6). |
| **Alıştırma** | Yaklaşık 30 soru (§7). |

**Deprem sekmesi:**

- **Deprem seçimi:** test depremlerinden biri ya da yeni bir deprem. Yeni depremde tohum ve PGA seçilir
  (0,05–0,8 g); 0,4 g'nin üstünün eğitimde görülmediği uyarısıyla.
- **Grafikler:**
  - üstte zemin ivmesi;
  - altta gerçek tepki (fizik) ve dört modelin tahmini;
  - "Oynat" ile zaman imleci ilerler, bina çizimi sallanır (yer değiştirme abartılı ölçekte) ve gizli
    durum bir ısı haritasında görünür.
- **Ölçüler:** NRMSE, tepe yer değiştirmesi (gerçek ve tahmin), akan binada kalıcı ötelenme.
- **"Hasarlı bina" kaydırıcısı:** rijitlik kaybı %0–30. Modelin hatası büyür; eşik aşılınca alarm verilir.

**Eğitim sekmesi:**

- **Ayarlar:**
  - bina: T 0,2–2 s, ζ %1–10, akma var ya da yok;
  - kayıt sayısı;
  - model: aktivasyonsuz RNN, tanh RNN, GRU, LSTM;
  - gizli nöron sayısı, öğrenme oranı, gradyan kırpma, pencere uzunluğu.
- **Canlı grafikler:**
  - eğitim ve doğrulama kaybı;
  - aynı test depreminin her epoch'taki tahmini;
  - gradyanın geçmişe doğru büyüklüğü (log ölçekte; kaybolan gradyan);
  - aktivasyonsuz modelde özdeğerlerin birim çember üzerindeki yolu, okunan T ve ζ ile gerçekleri.
- **Çalışma:** eğitim bir Web Worker'da çalışır, sayfa donmaz; durdurulup sürdürülebilir.

**Sözlük:** yeni bir "Diziler" grubunda yaklaşık 18 terim:

- sıralı veri, gizli durum, zamanda açma;
- BPTT, kesilmiş BPTT, patlayan gradyan, gradyan kırpma;
- LSTM, hücre durumu, kapı, GRU;
- tek serbestlik dereceli sistem, durum-uzay, özdeğer, sönüm oranı, PGA;
- dışkestirim, hasar tespiti.

Var olan "Kaybolan gradyan" terimi RNN'e bağlanır.

## 4. Teori (8 kısım)

### Bölüm A: bellek ve fizik (ilk oturum)

**1. Sıralı veri: sıra önemlidir.**

- Deprem kaydında, köprü titreşiminde, trafik yoğunluğunda ve metinde örneklerin sırası anlam taşır.
- Binanın şu anki yer değiştirmesi yalnızca şu anki zemin ivmesine değil, geçmişine de bağlıdır; bina
  "hatırlar".
- MLP'ye son n örneği sabit bir pencere olarak vermek bir çözümdür, ama sınırlıdır: pencere kısa olursa
  bellek yetmez, uzun olursa parametre sayısı büyür.

*Demo:* aynı zemin ivmesi iki farklı anda; bina iki farklı yerde. Pencere uzunluğu kaydırıcısıyla
pencereli MLP'nin hatası değişir ⟨ölçülecek⟩.

**2. Bellek: tekrarlayan hücre.**

- Hücre: h_t = tanh(W h_{t−1} + U x_t + b), ŷ_t = V h_t + c.
- Aynı W, U, V her adımda kullanılır. Bu, CNN'deki uzayda ağırlık paylaşımının zamandaki karşılığıdır.
- Zamanda açılınca RNN, katmanları aynı ağırlıkları paylaşan derin bir ağ olur.
- Görev türleri:
  - çoktan çoğa: deprem → tepki;
  - çoktan bire: kayıttan "hasar var mı?";
  - sonraki değeri tahmin: zaman serisi tahmini.
- Kısa tarih: Jordan 1986, Elman 1990, LSTM 1997 (doğrulanacak).
- Çift yönlü RNN yalnızca adıyla anılır: gelecekteki girdiyi kullandığı için gerçek zamanlı tahminde
  kullanılamaz.

*Demo:* 3 gizli nöronlu bir RNN'e adım adım girdi verilir; her adımda h ve çıkış görünür.

**3. Fizikle köprü: bina zaten bir RNN.**

- Hareket denklemi: m ü + c u̇ + k u = −m a_g.
- Durum vektörü x = [u, u̇] ile: ẋ = A x + B a_g.
- Δt adımla ayrıklaştırınca: x_{k+1} = A_d x_k + B_d a_k, A_d = e^{AΔt}. Bu, 2 gizli nöronlu ve
  aktivasyonsuz bir RNN'dir; gizli durum binanın yer değiştirmesi ve hızıdır.
- Ağ yalnızca girdiyi ve çıktıyı görür; W'yi kayıtlardan öğrenir.

*Demo:* solda fiziğin A_d'si (T ve ζ kaydırıcılarıyla), sağda aynı ağırlıklı RNN; ikisi aynı çıktıyı
verir. Bir itmeden sonra serbest titreşim, ikisinde de aynı.

**4. Ağ binayı tanıdı mı? Özdeğerler.**

- Aktivasyonsuz RNN'i yalnızca kayıtlarla eğitip W'nin özdeğerlerine bakılır:
  λ = e^{(−ζω ± iω_D)Δt}. Açısı periyodu, büyüklüğü sönümü verir.
- Özdeğerler taban değişiminden etkilenmez. Ağın gizli nöronları u ve u̇ olmak zorunda değildir, ama
  özdeğerleri aynıdır.
- Ön kontrolde periyot %1'den daha yakın, sönüm daha belirsiz okundu ✓. Gerçek ölçümlerde de sönüm
  periyottan daha belirsiz bulunur.
- Mühendislik bağlamı: kayıtlardan sistem tanımlama (operasyonel modal analiz) ve yapı sağlığı izleme.

*Demo:* eğitim sırasında özdeğerler birim çember üzerinde gerçek değere doğru ilerler; okunan T ve ζ yazar.

### Bölüm B: eğitim, LSTM ve okuma (ikinci oturum)

**5. Zamanda geri yayılım.**

- Kayıp her adımdaki hataların toplamıdır. W'nin gradyanı da her adımdan gelen katkıların toplamıdır.
- 1000 adım, 1000 katmanlı bir ağ demektir; bellek ve süre buna göre artar.
- Kesilmiş BPTT ve pencereler (ders planındaki "pencereleme"): gizli durum taşınır, gradyan k adımda kesilir.

*Demo:* bir adımdaki hatanın gradyanı geriye doğru izlenir; geçmiş adımlara düşen büyüklük log ölçekte
görünür.

**6. Kaybolan ve patlayan gradyan.**

- Jacobian çarpımı: ∂h_t/∂h_k = Π W diag(f′). |λ| < 1 ise üstel olarak küçülür, |λ| > 1 ise patlar.
- Fiziksel yorum: sönüm unutmaktır.
  - T = 0,6 s ve ζ = %5 olan binada, 0,02 s adımla |λ| = e^{−ζωΔt} ≈ 0,9896 ✓.
  - 10 s (500 adım) önceki girdinin etkisi 0,9896^500 ≈ %0,5'e iner ✓. Bina 10 s önceki sarsıntıyı
    gerçekten unutmuştur.
- Akan binada ise kalıcı ötelenmenin hatırlanması gerekir; bunun için |λ| ≈ 1 olan bir yön gerekir. tanh'ın
  doyması gradyanı daha da küçültür.
- Patlamaya karşı gradyan kırpma.
- Kaynaklar: Hochreiter 1991; Bengio, Simard ve Frasconi 1994; Pascanu ve ark. 2013 (doğrulanacak).

*Demo:* |λ| kaydırıcısı (0,9, 0,99, 1,01); geçmişe akan gradyanın grafiği değişir.

**7. LSTM ve GRU.**

- Hücre durumu toplamayla güncellenir: c_t = f ⊙ c_{t−1} + i ⊙ g. Unutma kapısı f ≈ 1 iken gradyan
  neredeyse kayıpsız geçer.
- Kapılar (unutma, girdi, çıktı), sigmoid ile 0 ile 1 arasında açılan musluklardır.
- GRU'nun iki kapısı var, parametresi daha az.
- Akan binada tanh RNN, GRU ve LSTM karşılaştırılır ⟨ölçülecek⟩.
- Kaynaklar (doğrulanacak):
  - Hochreiter ve Schmidhuber 1997; unutma kapısı Gers ve ark. 2000; GRU Cho ve ark. 2014;
  - inşaat mühendisliğinden: Zhang ve ark. 2019, LSTM ile doğrusal olmayan sismik tepki tahmini.

*Demo:* akan binanın bir kaydında LSTM'in kapıları ve hücre durumu zaman içinde görünür. Bir nöronun
kalıcı ötelenmeyi izleyip izlemediği ⟨ölçülecek⟩.

**8. Mühendis sonucu nasıl okur?**

- **Hata ölçüleri:** NRMSE, tepe yer değiştirme hatası, kalıcı ötelenme hatası.
- **Dışkestirim:** eğitimde en çok 0,4 g görmüş model 0,8 g'de nasıl davranır ⟨ölçülecek⟩.
- **Başka bir bina ya da zemin:** alan değişimi.
- **Hasar tespiti:**
  - sağlam binanın kayıtlarıyla eğitilen modelin hatası rijitlik kaybıyla büyür;
  - eşik, sağlam binanın doğrulama kayıtlarındaki hatalardan seçilir;
  - sonuç TP, FP ve FN ile değerlendirilir (4. bölüm);
  - ölçüm gürültüsünün etkisi.
- **Gerçek binada ölçüm:** ivmeölçerler ivme ölçer; yer değiştirme ya ivmeden türetilir ya da başka bir
  ölçerle bulunur.
- **Dijital ikiz** (14. hafta) ve gerçek kayıtların neden dağıtılmadığı (lisans).

*Demo:* rijitlik kaybı kaydırıcısı (%0–30). Tahmin gerçekten ayrışır, hata eşiği aşınca alarm verilir.
Birçok depremle kurulan TP/FP tablosu.

**Özet ve kendinizi sınayın:** önceki bölümlerdeki gibi dört soru ve katlanmış cevaplar.

## 5. Matematik (8 kısım)

1. **Gösterim ve boyutlar:** x_t, h_t ve ŷ_t'nin boyutları. Parametre sayıları:
   - RNN: H(n + H + 2);
   - GRU: 3H(n + H + 2);
   - LSTM: 4H(n + H + 2).

   PyTorch her kapı için iki bias tutar. Sayısal örnek: n = 1 ve H = 16 için LSTM 1216 parametre, çıkış
   katmanıyla 1233 ✓.
2. **Hareket denkleminden RNN'e:**
   - A = [[0, 1], [−ω², −2ζω]];
   - A_d = e^{AΔt} ve B_d = A⁻¹(A_d − I)B;
   - kapalı biçim (Nigam ve Jennings 1969 (doğrulanacak)) ve Newmark ile karşılaştırma;
   - T = 0,6 s, ζ = 0,05 ve Δt = 0,02 s için sayılarla A_d ⟨hesaplanacak⟩.
3. **Özdeğerler, periyot ve sönüm:**
   - λ = e^{sΔt}, s = −ζω ± iω√(1 − ζ²);
   - geri dönüş: ω = |ln λ| / Δt, ζ = −Re(ln λ) / |ln λ|, T = 2π/ω;
   - taban değişimi: P W P⁻¹ aynı özdeğerleri verir;
   - ön kontrolde eğitilmiş W ile sayısal örnek ✓.
4. **BPTT:**
   - δ_t = Vᵀe_t + Wᵀ diag(1 − h_{t+1}²) δ_{t+1};
   - ∂L/∂W = Σ_t diag(1 − h_t²) δ_t h_{t−1}ᵀ;
   - 3 adımlık bir örnek elle.
5. **Kaybolan ve patlayan gradyan:**
   - aktivasyonsuz ağda ∂h_t/∂h_k tam olarak W^{t−k}; tanh ile üst sınır (‖W‖ · max|f′|)^{t−k};
   - spektral yarıçap;
   - 0,9^100 ≈ 2,7·10⁻⁵ ve 1,1^100 ≈ 1,4·10⁴ ✓;
   - gradyan kırpma: norm eşiği aşınca gradyanı ölçeklemek.
6. **LSTM:**
   - i, f, o = σ(·), g = tanh(·); c_t = f ⊙ c_{t−1} + i ⊙ g; h_t = o ⊙ tanh(c_t);
   - ∂c_t/∂c_{t−1} = diag(f_t): doğrudan yol;
   - unutma kapısının bias'ını 1 ile başlatmak (Jozefowicz ve ark. 2015 (doğrulanacak)).
7. **GRU:**
   - r ve z kapıları; aday durum n;
   - PyTorch'un kuralı h_t = (1 − z) ⊙ n + z ⊙ h_{t−1} (bazı kaynaklarda z ile 1 − z yer değiştirir);
   - LSTM ile parametre karşılaştırması.
8. **Ölçüler ve hasar eşiği:**
   - MSE, NRMSE, tepe hatası; ölçekleme;
   - rijitlik kaybı periyodu uzatır: T′ = T / √(1 − kayıp). %20 kayıpta %11,8 uzama ✓;
   - eşik, sağlam doğrulama kayıtlarının hatalarının %99'luk dilimi ⟨ölçülecek⟩.

## 6. Kodlama (14 adım)

Kök klasöre bölümün Python dosyası gelir: `RNN_Earthquake.py`, alt komutlarla (§11, soru 6). Adımlar:

1. **Ne yapacağız?** İş akışı: veri üret → eğit → ölç → özdeğer → hasar → gerçek kayıt.
2. **Ortamı hazırlamak:** "Bu dosyayı nasıl çalıştırırım?" kutusu; `pip install torch numpy matplotlib`.
   GPU gerekmez, CPU yeter ⟨ölçülecek: süre⟩.
3. **Yapay deprem üretmek:** beyaz gürültü, Kanai–Tajimi süzgeci, zarf, PGA'ya ölçekleme; bir grafik.
4. **Binanın tepkisi:** durum-uzay ve matris üsteli; akan bina için Newmark.
5. **Veri seti:** eğitim, doğrulama ve test; ölçekleme; `Dataset` ve `DataLoader`; pencereler.
6. **Aktivasyonsuz RNN'i elle yazmak** (bir döngüyle) ve eğitmek.
7. **Özdeğerlerden T ve ζ.**
8. **`nn.RNN`, `nn.GRU`, `nn.LSTM`:** `batch_first`, çıktının boyutları, ilk gizli durum.
9. **Eğitim döngüsü:** MSE, Adam, `clip_grad_norm_`, erken durdurma.
10. **Eğitim eğrilerini okumak.**
11. **Test:** NRMSE, tepe hatası, güçlü depremlerle dışkestirim.
12. **Hasar tespiti:** hasarlı bina, hataların dağılımı, eşik, TP, FP ve FN.
13. **Kendi kaydın:** AFAD'dan kendi indirdiğin bir kaydı okumak. Biçim, birim ve örnekleme hızını
    50 Hz'e çevirmek, sonra modele vermek. Kayıt site tarafından dağıtılmaz.
14. **Tam dosya ve alıştırmalar:**
    - gizli nöron sayısını ve pencereyi değiştirmek;
    - gürültülü ölçümle özdeğer okumak;
    - 3 katlı kesme çerçevesi (6 nöron, 3 mod) ★★★;
    - 1B-CNN ile karşılaştırma.

## 7. Alıştırma (yaklaşık 30 soru)

Kısımlar Teori'nin sırasında, sonda "Hepsi bir arada" ve "Eğitilmiş modelle deneyler" var. Önceki
bölümlerdeki gibi sayısal sorularda tipik yanlışlara özel geri bildirim verilir. Örnekler:

- 3 adımlık bir RNN ileri hesabı (tipik yanlış: h_{t−1}'i unutmak).
- n = 1 ve H = 16 için LSTM'in parametre sayısı (tipik yanlış: kapı sayısıyla, yani 4 ile çarpmamak).
- λ = 0,9686 ± 0,2043i ve Δt = 0,02 s ise binanın periyodu ve sönüm oranı.
- 0,99^200 kaçtır, gradyan için ne anlama gelir?
- Hücrenin unutması için hangi kapının kapanması gerekir?
- Rijitlik %19 azalınca periyot ne kadar uzar? Cevap: 1/0,9, yani %11,1 (tipik yanlış: %19 ya da %9,5).
- Eğitimde en çok 0,4 g görmüş bir model 0,8 g'de neden yanılabilir?
- Hasar alarmının TP, FP ve FN sayılarından kesinliği ve duyarlılığı.
- Gerçek modelle deneyler:
  - Bu depremde LSTM'in tepe hatası tanh RNN'inkinden küçük mü?
  - Rijitlik %20 azalınca alarm çalıyor mu?

Bütün cevaplar birim testinde bölümün koduyla ve gerçek modellerle yeniden hesaplanır.

## 8. Motor ve testler

- `web/src/engines/rnn/` (TypeScript):
  - **deprem üreteci:** tohumlu rastgele sayı üreteci, yer hareketi, doğrusal ve akan bina. Python dosyası
    aynı üreteci kullanır, böylece öğrenci sitede ve Colab'da aynı 17 numaralı depremi görür;
  - **hücreler:** aktivasyonsuz RNN, tanh RNN, GRU, LSTM; ileri hesap, BPTT, Adam, gradyan kırpma;
  - **Web Worker:** Blob ile; `file://` üzerinden de çalışır (sitedeki `shared/runbox.js` gibi).
- **Birim testleri:**
  - her hücre için sayısal gradyan kontrolü;
  - PyTorch ile tutarlılık: aynı ağırlıklar aynı çıktıyı ve gradyanı verir
    (`tests/fixtures/rnn-parity.json`);
  - deprem üreteci Python ile aynı sayıları verir;
  - Alıştırma'daki cevaplar.
- **e2e:** Deprem ve Eğitim sekmeleri, 8 tarayıcı profili. Motor TF.js ve WebGL kullanmadığı için CI'daki
  WebGL'siz Firefox'ta da aynı çalışır.
- **Dışa aktarma:** `web/tools/export_rnn_assets.py` dört modelin ağırlıklarını ve test fikstürünü yazar
  (YOLO'daki `export_yolo_assets.py` gibi).

## 9. İş sırası

| Aşama | İş | Çıktı |
| --- | --- | --- |
| 0 | Ön deneme: Python ve TypeScript'te aynı deprem üreteci; dört model; akan bina; hasar tespiti; tarayıcıda hız (Chromium, CPU'da Firefox, telefon profili) | ölçümler, varsayılan ayarlar |
| 1 | `engines/rnn/`: üreteç, hücreler, BPTT, Adam, kırpma, Worker; birim testleri | motor ve testler |
| 2 | Bölüm iskeleti; Deprem ve Eğitim sekmeleri; yeni sekme kimliği (`quake`, `#deprem`) | çalışan sayfa |
| 3 | Teori: 8 kısım ve demolar; sözlük terimleri | 8 kısım, 8 demo, 21 sözlük terimi |
| 4 | Matematik | 8 kısım, 6 hesap aracı |
| 5 | Kodlama ve `RNN_Earthquake.py` | 14 adım, gerçek terminal çıktıları |
| 6 | Alıştırma ve testleri | 9 kısımda 27 soru; 4'ü eğitilmiş modellerle deney |
| 7 | İnceleme: 8 tarayıcı profili, telefon, iki dil, erişilebilirlik; `reviews/7_…` dosyası | 14 bulgu, hepsi çözüldü |
| 8 | Sürüm 1.5.0, siz isteyince | 2026-12-03'te yayımlandı |

Her aşama ayrı bir commit; her aşamanın sonunda size gösteririm. Büyüklük YOLO bölümüne yakın. Eğitim
dakikalar sürdüğü için ön deneme YOLO'dakinden kısa.

## 10. Riskler

| Risk | Yapılacak |
| --- | --- |
| Akan binada LSTM, tanh RNN'den belirgin iyi çıkmaz. | Sonuç saklanmaz. Daha uzun bellek isteyen bir görev denenir: kayıt bitince kalıcı ötelenmeyi tahmin etmek (çoktan bire) ya da daha uzun kayıtlar. |
| Gürültülü ölçümde özdeğer okuması bozulur. | Teori 4 gürültüsüz kayıtla anlatılır; gürültü, Kodlama'da bir alıştırma olur. |
| Telefonda ya da Firefox ve WebKit'te eğitim yavaş kalır. | Varsayılan ayarlar küçültülür (8 nöron, daha az kayıt). Deprem sekmesi önceden eğitilmiş ağırlıklarla her zaman çalışır. |
| TypeScript ve Python üreteçleri yuvarlamada ayrışır. | İki taraf da float64 ile hesaplar; test bir toleransla karşılaştırır. Tohum aynı olduğu için kayıtlar aynı kalır. |

## 11. Açık sorular

Kapandı (2026-12-02): öğretim üyesi kararları bana bıraktı. Önerilerin hepsi karar oldu (yukarıdaki
"Kararlar", 2–7). Sorular kayıt için duruyor.

1. **Bina:** ana örnek tek katlı bina mı olsun, 3 katlı kesme çerçevesi mi?
   - Öneri: tek katlı. Özdeğer dersi böyle temiz: 2 nöron, 1 mod.
   - 3 katlı çerçeve Kodlama'da ★★★ alıştırma olur (6 nöron, 3 mod).
2. **Doğrusal olmayan davranış:** elastik–tam plastik mi, Bouc–Wen mi?
   - Elastik–tam plastik: basit, öğrencinin bildiği model; kalıcı ötelenme açıkça görünür.
   - Bouc–Wen: yumuşak geçişli; literatürdeki LSTM çalışmalarında yaygın (doğrulanacak).
   - Öneri: elastik–tam plastik. Ön denemede LSTM'in farkını göstermezse Bouc–Wen denenir.
3. **1B-CNN:** ders planının 10. haftasında 1B-CNN de var.
   - Öneri: Teori'de kısa bir kart ("başka bir yol: zamanda evrişim"; 3. bölüme köprü) ve Kodlama'da bir
     alıştırma.
   - Eğitim sekmesi, bölümün başlığına uygun olarak RNN ailesiyle sınırlı kalır.
4. **Gerçek kayıtlar:** AFAD TADAS'ta ve ESM'de dalga formlarının yeniden dağıtım koşulu bulunamadı.
   - Öneri: sitede gerçek kayıt olmasın; Kodlama, öğrencinin kendi indirdiği kaydı anlatsın.
   - İsterseniz AFAD'dan izin istenir; izin gelirse 1999 Kocaeli ve 2023 Kahramanmaraş'tan birer kayıt
     Deprem sekmesine eklenir.
   - El Centro 1940 kaydı (NOAA NCEI arşivi) ABD kamu verisi olabilir (doğrulanacak). Doğrulanırsa tek
     gerçek örnek olarak eklenebilir.
5. **Ders haftası:** 10. haftanın laboratuvarı "titreşim kayıtlarından hasar tespiti".
   - Öneri: bu bölüm o haftanın etkileşimli sayfası olsun; hasar tespiti kısmı laboratuvara bağlansın.
6. **Python dosyası:** tek dosya `RNN_Earthquake.py` mı?
   - Önerilen alt komutlar: `data`, `train`, `eig`, `test`, `damage`, `record`, `export`.
   - Öneri: tek dosya; veri üretimi kısa olduğu için YOLO'daki gibi ayrı bir veri dosyasına gerek yok.
