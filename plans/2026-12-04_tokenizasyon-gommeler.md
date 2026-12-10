# 6. bölüm planı: "Tokenizasyon ve gömmeler"

- **Tarih:** 2026-12-04
- **Durum:** onaylandı (2026-12-04). 0. aşama (pilot derlem) bitti (2026-12-04); sonuçları "0. aşamanın
  sonuçları"nda. 1. aşamanın ilk partisi bitti (2026-12-04, 13. karar): beş dal yazıldı, okundu, düzeltildi ve
  `corpus/` klasörüne alındı; sonuçları "1. aşama, ilk parti: sonuçlar"da. İkinci parti de bitti (2026-12-10, 14.
  karar); sonuçları "1. aşama, ikinci parti: sonuçlar"da. Üçüncü parti de bitti (2026-12-10, 15. karar): derlem 15
  dalda 277 bin kelime; sonuçları "1. aşama, üçüncü parti: sonuçlar"da. 2. aşama (motor, Python dosyası ve testler)
  bitti (2026-12-10, 16. karar); sonuçları "2. aşama: sonuçlar"da. 3.–8. aşamalar (sayfa, Teori, Matematik ve İç
  yapı, Kodlama, Alıştırma, inceleme) bitti (2026-12-10, 17. karar); sonuçları "3.–8. aşamalar: sonuçlar"da.
  9. aşama: bölüm 1.8.0 sürümüyle yayımlandı (2026-12-10, 18. karar). Kararlar aşağıda.
- **Öğretim üyesinin isteği (2026-12-04):**
  - Dikkat mekanizmasına ve Transformer'a geçmeden önce ayrı bir bölüm: tokenizer'lar, gömmeler (embedding) ve gömme
    uzayının nasıl belirlendiği. NLP'nin temeli bunlar.
  - Bölümün adı "Tokenizasyon ve gömmeler".
  - Derlem: inşaat mühendisliğinin dalları üzerine kendimizin yazacağı büyük bir metin. Öğretim üyesinin saydığı
    dallar: mekanik, betonarme, yapı statiği, hidrolik, ulaştırma, ahşap, çelik, yapı işletmesi, malzeme.
- **Dayanak:**
  - repo'nun yanındaki `embed-spike` klasöründe (repo dışında) iki ön kontrol (2026-12-04):
    - ders sitesinin iki dilli sayfalarında sözlük büyümesi ve BPE (`extract.mjs`, `bpe_check.mjs`);
    - saf JavaScript'te word2vec eğitim hızı (`sgns_timing.mjs`).
  - MYZ303E ders planının 11. haftası, "NLP temelleri":
    - konular: tokenizasyon, kelime torbası, TF-IDF, kelime gömmeleri (Word2Vec, GloVe), metin sınıflandırma,
      Türkçenin eklemeli yapısı;
    - laboratuvar: inşaat iş kazası raporlarının sınıflandırılması (OSHA).
  - Ders planında sonraki haftalar: 12. hafta dikkat ve Transformer, 13. hafta gömmelerle anlamsal arama ve RAG.

## Kararlar

1. **Bölüm (öğretim üyesi, 2026-12-04):** yeni 6. bölüm, "Tokenizasyon ve gömmeler". Dikkat 7., Transformer 8. bölüm
   olur.
2. **Derlem (öğretim üyesi, 2026-12-04):** inşaat mühendisliğinin dalları üzerine kendi yazdığımız Türkçe metin.
   Mevzuat, Vikipedi ya da OSHA raporları ana derlem olmaz.
3. **Dallar:** §2'deki 15 dal.
4. **Büyüklük:** 0. aşamada üç dalda yaklaşık 30 bin kelimelik pilot: betonarme, hidrolik, ulaştırma ve trafik. Bu
   üç dal birbirinden uzak ama ortak kelimeleri farklı anlamlarda kullanıyor (kesit, akım, yoğunluk, kapasite, eğim,
   hız, dalga); ayrışmayı da çok anlamlılığı da pilotta görmek için seçildi. Hedef 300–500 bin kelime, pilotun
   ölçümlerinden sonra kesinleşir.
5. **İngilizce:** her daldan bir iki Türkçe belgenin İngilizce çevirisi (derlemin yaklaşık %10'u). Pilotta her dalın
   vaka anlatısı çevrilir.
6. **Yazar:** metni Claude yazar, sitede söylenir. Sonradan eklenen belgeler aynı denetimden geçer.
7. **Sınıflandırma:** bölümde dal sınıflandırması. OSHA kaza raporları Kodlama'da ★★ alıştırma, öğrencinin kendi
   indirdiği veriyle.
8. **Python dosyası:** tek dosya `Embeddings_Corpus.py`. Derlem kök klasörde `corpus/`.
9. **Ders haftası:** bölüm 11. haftanın etkileşimli sayfası.

10. **Benzetmeler (öğretim üyesi, 2026-12-04):** ünlü "kral − erkek + kadın ≈ kraliçe" hesabının benzerleri bizim
    derlemin kelimeleriyle bulunup öğrencilere örnek verilecek. Bunun için:
    - derlem yazılmadan önce dallar arası bir benzetme listesi hazırlanır: malzeme ve taşıdığı kuvvet, eleman ve
      çalışma biçimi, akım türü ve formülü, Türkçe ekler…;
    - yazarlar bu ilişkileri doğal biçimde ve farklı bağlamlarda tekrar tekrar anlatır, benzetme cümlesini metne
      sokmadan;
    - sitede iki tohumda ve iki yöntemde (sayım ve word2vec) tutan benzetmeler gösterilir, tutmayanlar da dürüstçe
      gösterilir;
    - giriş kelimeleri dışlanmazsa en yakın kelimenin çoğu zaman girişlerden biri çıktığı da söylenir.
11. **Pilotun üçüncü dalı Sonnet'le (öğretim üyesi, 2026-12-04):** Opus 5.5'le başlatılan ulaştırma ve trafik
    yazarı ilk adımında güvenlik denetimine takıldı (Anthropic'in notuna göre bu zararsız isteklerde de
    olabiliyor) ve hiçbir şey yazmadı. Dal Sonnet'le yazılıyor; daha ucuz modelin derlem için yeterli olup
    olmadığı da böylece görülecek.
12. **Derlem repo'da (öğretim üyesi, 2026-12-04):** teknik okumadan geçen dallar `corpus/` klasörüne alınır.
    Betonarme ve hidrolik alındı; yazım kuralları (`corpus/YAZIM_KURALLARI.md`), dal tanımları
    (`corpus/dallar/`) ve derlemin kimin, nasıl yazdığını anlatan `corpus/README.md` de orada.
13. **1. aşama (öğretim üyesi, 2026-12-04):** "0. aşamanın sonuçları"ndaki öneri onaylandı ("başla"):
    - beşer dallık partiler; Sonnet yazar, Opus okur; dal başına yaklaşık 20 bin kelime, 14 Türkçe belge ve iki
      çeviri;
    - ilk parti, öğretim üyesinin saydığı dallardan malzemeleri ve elemanları ortak olan beşi: mekanik, yapı
      statiği, çelik yapılar, ahşap ve yığma yapılar, yapı malzemesi. Benzetmelerin en çok bu dallar arasında
      tutması bekleniyor (çelik–korozyon ve ahşap–çürüme, çekme–uzama ve basınç–kısalma, kablo–çekme ve
      kemer–basınç…);
    - her dal tanımı benzetme ilişkilerini kelime çiftleri olarak sayar; yazar her çifti en az on cümlede ve üç
      belgede kullanır, `embed-spike/relation_check.py` ile sayar;
    - okuyucu bulgularını bir dosyaya yazar; yazar dosyadaki bulguları uygular, katılmadıklarını gerekçesiyle
      bildirir. Yüksek önemdeki bulguları ben doğrularım;
    - ikinci partiden başlayarak teknik okuma yalnızca teknik hatalara, uydurma değerlere ve sayıların yeniden
      hesabına bakar; dil ve üslup otomatik denetime kalır. İlk partinin okumaları 20 bin kelimede bir saati
      geçti (öğretim üyesi, 2026-12-04: "Olur böyle yapalım şimdilik. Sonra düzeltiriz gerekirse"). Bu madde 14.
      kararla geri alındı.
14. **İkinci parti, tam okuma (öğretim üyesi, 2026-12-10):** ilk partinin sonuçlarından sonra: "Kararımı değiştirdim.
    Devam et ve daha önce yaptığın gibi dikkatli okunsun."
    - İkinci parti başladı: yapı işletmesi, zemin mekaniği, deprem mühendisliği, su kaynakları, yol ve demiryolu.
    - Teknik okuma ilk partideki gibi her şeye bakar: teknik hatalar, uydurma değerler, sayıların yeniden hesabı,
      Türkçe, çeviriler ve üslup.
    - Yalnızca okuyucunun çalışma sırası değişir: bütün belgeleri okuduktan sonra bulgularını belge belge dosyaya
      ekler. İlk partide üç okuyucu bütün bulguları tek bir düşünme yanıtında toplamaya çalıştı, yaklaşık bir saat
      süren bu yanıtlar 128 bin token'lık sınıra dayandı; bağlantı kesildiğinde de iş kayboluyordu.
15. **Üçüncü parti (öğretim üyesi, 2026-12-10):** "İkinci parti: sonuçlar"daki öneri onaylandı ("Başlayalım"):
    - iki yeni dal, yapı işlerinde iş sağlığı ve güvenliği (`is-guvenligi`) ve ölçme bilgisi (`olcme`), dal başına
      yaklaşık 20 bin kelime;
    - pilotun üç dalı (betonarme, hidrolik, ulaştırma ve trafik) altışar yeni belgeyle (09–14) yaklaşık 19 bin
      kelimeye büyür; yazar mevcut sekiz belgeyi okur ama değiştirmez, konuları tekrarlamaz; yeni soru–cevap (14)
      İngilizceye çevrilir; ilişki çiftleri dalın bütün belgelerinde sayılır;
    - okuma 14. karardaki gibi tam kapsamlı; büyütülen dallarda yalnızca yeni belgeler okunur.
16. **Derlem tamam, sitede bölüm başlıyor (öğretim üyesi, 2026-12-10):** "Üçüncü parti: sonuçlar"daki öneri onaylandı
    ("Önerin makul. Devam edelim"): 1. aşama 277 bin kelimeyle bitti; 2. aşamadan (motor, Python dosyası ve testler)
    başlayarak bölüm yazılır. Derlem gerekirse sonra büyür.
17. **Bölüm bitene kadar (öğretim üyesi, 2026-12-10):** 2. aşamanın sonuçlarından sonra: "Devam et, bölüm bitene
    kadar durma". 3–8. aşamalar arada gösterilmeden yapılır; her aşama yine ayrı bir yerel commit. Sürüm (9. aşama)
    öğretim üyesi isteyince.
18. **Sürüm (öğretim üyesi, 2026-12-10):** bölümün bittiğini bildiren rapordan sonra: "evet yayına al". Bölüm 1.8.0
    sürümüyle yayımlanır.

3–9. kararları öğretim üyesi bana bıraktı ("Uygun kararları sen ver, pilot derlemle başla", 2026-12-04); §11'deki
önerilerim karar olarak yazıldı. Ön denemenin sonucu bir kararı değiştirirse burada yazılır ve öğretim üyesine
söylenir.

## Ön kontrollerin sonuçları (2026-12-04)

Ders sitesinin (`MYZ303E`) iki dilli sayfaları aynı içeriği Türkçe ve İngilizce olarak veriyor. Kod, formül ve biçim
işaretleri atılınca Türkçe 34.739, İngilizce 39.399 kelime kaldı. Bu metinler yalnızca ölçüm için okundu; siteye
girmez.

- **Sözlük büyümesi ✓:** Türkçe metinde 6.637 farklı kelime var, İngilizcede 2.879; 2,3 kat. İlk 20.000 kelimede
  5.025'e karşı 2.261. Türkçe farklı kelimelerin yarısı (3.301) metinde bir kez geçiyor, İngilizcede üçte biri
  (943). Aynı içerik, eklerden dolayı Türkçede daha az kelimeyle ama çok daha fazla farklı kelimeyle yazılıyor.
- **BPE ekleri kendisi buluyor ✓:** 2.000 birleştirmelik BPE, Türkçe metinde 1 s'nin altında eğitildi. Kelime
  sonunda başka bir parçanın ardından kullanılan en sık 30 parçanın 22'si, ölçüm için hazırladığım Türkçe ek
  listesinde var: lar, ları, ler, leri, lı, dır, li, ın, sı, nın, den, mek, mak, inde, ların… Kalan sekizin ikisi
  listede olmayan ama yine ek (mez, yor), altısı tek harf. İngilizcede aynı ölçüm ing, es, ly, ed, ation, ment…
  veriyor.
- **Python ve JavaScript aynı BPE'yi veriyor ✓:** iki sayının eşit olduğu çiftlerde kimin seçileceği, yazılış
  sırasına bırakılınca Python'la JavaScript 575. birleştirmede ayrıştı (Python'un kümeleri sırasız). Kural "sayı
  eşitse alfabede önce gelen çift" yapılınca 2.000 birleştirmenin hepsi aynı.
- **Tokenizer'ın bedeli ✓:** kelime başına token sayısı:

  | Metin | Türkçe BPE | İngilizce BPE |
  | --- | --- | --- |
  | Türkçe (34.739 kelime) | 1,58 (54.762 token) | 3,72 (129.347 token) |
  | İngilizce (39.399 kelime) | 2,07 (81.654 token) | 1,17 (45.900 token) |

  Her dil kendi tokenizer'ıyla bile Türkçe %19 daha çok token tutuyor. İngilizceyle eğitilmiş bir tokenizer'da aynı
  içerik Türkçe olarak 2,8 kat token tutuyor (129.347'ye karşı 45.900).
- **word2vec tarayıcıda yeterince hızlı ✓:** saf JavaScript'te skip-gram ve negatif örnekleme, Zipf dağılımlı yapay
  bir token dizisiyle (kaba ölçüm):
  - Node'da 400.000 token, 10.000 kelime, 50 boyut için epoch başına 6,5 s; 100 boyutla 11–13 s.
  - Tarayıcılarda 200.000 token, 5.000 kelime, 50 boyut için epoch başına: Chrome 3,7 s, Firefox 4,8 s, WebKit
    3,4 s. İşlemcisi 4 kat yavaşlatılmış Chrome'da (telefona kaba bir benzetme) 22 s
    (`browser_timing.mjs`).
  - Sık kelimeler seyreltilince (subsampling) daha kısa ⟨ölçülecek⟩.

## 0. aşamanın sonuçları (pilot derlem, 2026-12-04)

Pilot derlem `corpus/` klasöründe: betonarme ve hidrolik (Opus 5.5), ulaştırma ve trafik (Sonnet). Her dalda 8 Türkçe
belge ve vaka anlatısının İngilizcesi var. Toplam 31.246 kelime (`wc -w`), harflerden oluşan 27.948 kelime.
Ölçüm betikleri `embed-spike` klasöründe: `corpus_check.py`, `embed_pilot.py`, `analogy_pilot.py`, `stem_pilot.py`.

- **Yazım ve teknik okuma ✓:**

  | Dal | Yazan | Yazım süresi | Bulgular: yüksek / orta / düşük |
  | --- | --- | --- | --- |
  | Betonarme | Opus | yaklaşık 47 dk | 1 / 9 / yaklaşık 25 |
  | Hidrolik | Opus | yaklaşık 53 dk | 0 / 11 / yaklaşık 20 |
  | Ulaştırma ve trafik | Sonnet | yaklaşık 23 dk | 1 / 14 / yaklaşık 50 |

  - Okuyucular (Opus) bütün sayıları yeniden hesapladı; hepsi tuttu. İstisnalar bir yuvarlama ve bir kabul hatası:
    ulaştırma saha notunda sola dönenler faz 1'in şeritlerine sayılmıştı.
  - Uydurma madde numarası, kişi ya da olay yok.
  - Sonnet'in metni teknik olarak Opus'unkine yakın. Dil pürüzü (kelimesi kelimesine çeviri, ek hataları) ve
    belgeler arası tekrar onda daha çok.
  - Bütün bulgular doğrulandı ve yazarlarca düzeltildi.
- **Maliyet (düzeltildi):** burada önce "dal başına 550–600 bin token" yazmıştım. Bu sayı, görev bildiriminin verdiği
  ajanın son isteğinin boyuydu, yapılan iş değil; yanlışı 1. partide fark ettim. Ajanların kayıtlarından toplanan
  gerçek kullanım (`embed-spike/agent_stats.py`): 10 bin kelimelik bir dalın yazarı düzeltmelerle birlikte 245–395
  bin çıktı token'ı üretti ve önbellekten 16–19 milyon token okudu; okuyucu 126–157 bin çıktı token'ı üretti.
  Sonnet iki kat hızlı yazdı ve birim fiyatı Opus'unkinin yarısı.
- **Otomatik denetim ✓:** yinelenen cümle, dolgu kalıbı ve İngilizce sızıntısı yok. Türler gerçekten farklı sesle
  yazılmış: cümle başına ortalama kelime saha notunda 6,4, soru–cevapta 11,1, ders notunda 14,1.
- **Sözlük ✓:** 27.948 kelimede 7.021 farklı kelime var; yarısından çoğu (3.972) bir kez geçiyor. Heaps üssü 0,83.
  - Dallar eklendikçe sözlük büyüyor: 3.264 → 5.305 → 7.021.
  - Her dalın kelimelerinin %32–42'si öbür dallarda hiç geçmiyor.
- **BPE ✓:** kelime sonu parçalarının en sık 30'unun 27'si Türkçe ek. "-lar" 71., "-dir" 75., "-dır" 81.
  birleştirmede doğuyor. Kelime başına 1,62 token.
- **Tokenizer'ın bedeli ✓:** çevrilmiş üç vaka anlatısı Türkçede 2.659, İngilizcede 3.923 kelime.
  - İngilizce BPE'yle (ders sitesinin İngilizce sayfalarıyla eğitilmiş) Türkçe metin 11.999, İngilizcesi 6.470
    token tutuyor: 1,85 kat.
  - Her dil kendi BPE'siyle bölününce Türkçe 5.442 token tutuyor, İngilizceden az. Ama İngilizce BPE başka bir konu
    alanında eğitildiği için bu karşılaştırma adil değil. Adil bir karşılaştırma büyük bir İngilizce tokenizer
    ister; GPT-2'ninki bir aday, lisansı (doğrulanacak).
- **Harita ✓:** üç dal üç ayrı bölge oluşturuyor (`pilot_map.png`). Ortak kelimeler aralarında: "akım" ve "hız"
  ulaştırma ile hidroliğin, "yük", "kesit" ve "basınç" betonarme ile hidroliğin arasında.
- **Döndürme ✓:** iki tohumla eğitilen iki haritada aynı kelimenin kosinüsü ortalama −0,08. Kelimelerin yarısıyla
  bulunan bir döndürmeden sonra öbür yarıda 0,92. Sayım (SVD) ile word2vec arasında döndürmeden sonra 0,71; en yakın
  10 komşunun örtüşmesi %31.
- **Anlam ✓:** önceden yazılmış 30 ilişkili çiftin (kolon–kiriş, savak–debi, devre–faz…) sözlükte olan 22'si için en
  iyi ayarda ortanca sıra 20 (1.090 kelime içinde); çiftlerin %32'si en yakın 10 komşu arasında. Komşularda belge
  etkisi hâlâ güçlü: "kolon"un komşuları arasında şantiye günlüğünden "kasım" ve "kapalı" var.
- **Kök, yani ilk 5 harf ✓:** kelimelerin yalnızca ilk 5 harfi tutulunca, aynı derlemde ilişkili çiftlerin ortanca
  sırası 7–10'a iniyor ve %52'si en yakın 10 komşu arasına giriyor (yüzey kelimelerinde %27–32). Türkçede biçim
  çokluğu gömmeleri seyreltiyor; tokenizasyon gömmenin kalitesini değiştiriyor. Bu, Teori 7'ye bir bölüm ve Eğitim
  sekmesine bir seçenek olur.
- **Benzetmeler:**
  - İki dalla 12 benzetmeden bir ikisi birinci sıradaydı: darcy − boru + kanal = manning, reynolds − boru + kanal =
    froude, basınç − beton + donatı = çekme, borunun − boru + kanal = kanalın.
  - Üçüncü dal eklenince en çok biri birinci sırada, bir ila altısı ilk üçte; ulaştırmanın beş benzetmesi tutmadı.
  - Dal başına 10 bin kelime benzetmeler için yetmiyor.

**Sonuç:** yazım kuralları ve teknik okuma işliyor. Sonnet de derlem için yeterli, yeter ki teknik okumadan geçsin.
Dal başına 10 bin kelime haritayı kurmaya yetiyor, benzetmelere yetmiyor.

**1. aşama için öneri** (öğretim üyesi onayladı, 2026-12-04; 13. karar):

- **Partiler:** derlem beşer dallık partilerle büyür; her partiden sonra ölçülür, yeterli olunca durulur.
- **Model:** Sonnet yazar, Opus okur.
- **Tasarruf:** yazar her belgeyi tek seferde yazar ve sözcük sayılarını sonda bir kez ölçer; okuyucu bütün hesapları
  tek bir betikte yapar. Pilotta yazarlar 60–125, okuyucular 15–17 araç çağrısı yaptı. 1. partide yazarlar 20 bin
  kelimede 53–72 API çağrısı yaptı (pilotta 10 bin kelimede 81–87), ama belgeleri yazdıktan sonra 95–144 kez
  düzelttiler (Edit); sonuçlar aşağıda.
- **Benzetmeler:** her dal tanımına o dalın benzetme ilişkileri eklenir; her ilişki farklı belgelerde en az on cümlede
  geçer.
- **Büyüklük:** dal başına 20 bin kelime, 15 dalda 300 bin kelime. Dal başına 10 bin kelimeyle 150 bin kelime;
  harita iyi olur, benzetmeler zayıf kalır. (Burada yazdığım "yaklaşık 17 milyon token" tahmini yanlış ölçüye
  dayanıyordu; 1. partinin gerçek maliyeti aşağıda.)

## 1. aşama, ilk parti: sonuçlar (2026-12-04)

Beş dal `corpus/` klasöründe: mekanik, yapı statiği, çelik yapılar, ahşap ve yığma yapılar, yapı malzemesi. Her dalda
14 Türkçe belge ve iki çeviri (12. ve 14. belgeler) var. Beş dal 90.972 Türkçe ve 15.054 İngilizce kelime (`wc -w`).
Derlem sekiz dalda 122.218 Türkçe kelimeye çıktı; bunların 111.777'si yalnızca harflerden oluşuyor. Ölçüm kayıtları
`embed-spike/parti1/` klasöründe.

- **Yazım ✓:** beş Sonnet yazarı aynı anda çalıştı; her dal 33–40 dakikada yazıldı. Dal başına 17.837–18.457 kelime
  çıktı, hedefin %89–92'si. Her belge kendi hedefinin ±%15'i içinde.
- **Teknik okuma ✓:**

  | Dal | Bulgular: yüksek / orta / düşük | Okuma süresi |
  | --- | --- | --- |
  | Mekanik | 11 / 22 / 107 (yüksek bulguların 3'ü çevirilerde) | 1 sa 36 dk |
  | Yapı statiği | 7 / 24 / 46 (yüksek bulgulardan 1'i çeviride) | 3 sa 13 dk |
  | Çelik yapılar | 1 / 49 / 70 | 3 sa 18 dk |
  | Ahşap ve yığma yapılar | 5 / 27 / 96 | 3 sa 16 dk |
  | Yapı malzemesi | 4 / 25 / 78 | 2 sa 2 dk |

  - Okuyucular (Opus) sayıları tek bir betikle yeniden hesapladı; çelikte 189, ahşapta yaklaşık 150 değer. Hesap
    hatası çok az: birkaç yuvarlama ve ahşapta iki küçük sayı. Hatalar hesapta değil, iddialarda ve belgeler arası
    tutarlılıkta. Uydurma madde numarası, kişi ya da olay bulunmadı.
  - Yüksek önemdeki bulgulardan örnekler: yapı statiğinde kesme kuvvetinin işaret kabulü ters yazılmış, Cross
    örneğinde iki mesnet tepkisi yer değiştirmiş, sehim sınırı hesap yüküyle denetlenmiş; ahşapta Flaman bağının
    tanımı, çivi ucunun ahşabı nasıl yardığı ve çekmedeki çivili bindirmenin boyu yanlış; çelikte eksenel kuvvet ve
    momentin basit toplamı "güvenli tarafta" sanılmış; yapı malzemesinde 4 günlük küpler "7 günlük" diye kırılmış.
  - Yüksek bulguların hepsini metinde doğruladım; hepsi gerçek hataydı. Yazarlar bulguların %93–100'ünü uyguladı,
    hiçbirine "yanlış" diye itiraz etmedi; birkaç belirsiz bulguyu ve bazı üslup bulgularını gerekçesiyle uygulamadı
    ya da kısmen uyguladı. Yüksek düzeltmelerin hepsini metinde kontrol ettim.
  - Üç okuma, 11.41'deki (UTC) bağlantı kesintisinde durdu ve kaldığı yerden sürdü. Bu üç okuyucu sonra, araç
    kullanmadan yaklaşık bir saat süren birer düşünme yanıtında 128 bin token'lık çıktı sınırına dayandı; okuma
    süresinin çoğu orada geçti.
- **Benzetme ilişkileri ✓:** dal tanımlarındaki 45 çiftin hepsi en az on cümlede ve üç belgede birlikte geçiyor (10–59
  cümle, 4–10 belge; `relation_check.py`).
- **Otomatik denetim ✓:** 107 dosyanın hepsinde başlık bloğu tam. Sekiz dalda bir yinelenen cümle var ("birimi mm⁴ ya
  da cm⁴'tür") ve iki "sonuç olarak". Türler kendi sesiyle yazılmış: cümle başına ortalama kelime saha notunda 7,8,
  soru–cevapta 12,4, ders notunda 14,8. Okumalardaki en sık dil bulgusu "bu yüzden" nakaratıydı (dal başına 42–49
  kez); yazarlar onu azalttı, ama çoğunu "bu nedenle"ye çevirdi.
- **Sözlük ✓:** 111.777 kelimede 16.700 farklı kelime var; yarısı (8.494) bir kez geçiyor. Heaps üssü 0,71 (pilotta
  0,83). Her dal sözlüğe 1.261–2.424 yeni kelime ekliyor. Her dalın kelimelerinin %10–22'si öbür dallarda hiç
  geçmiyor (pilotta %32–42): yeni dallar birbirine yakın, çok kelime paylaşıyor.
- **BPE ✓:** kelime sonu parçalarının en sık 30'unun 28'i Türkçe ek. "-dır" 76., "-ler" 78., "-lar" 79. birleştirmede
  doğuyor. Kelime başına 1,70 token.
- **Tokenizer'ın bedeli ✓:** çevrilmiş 13 belge Türkçede 12.524, İngilizcede 18.602 kelime. İngilizce BPE'yle Türkçe
  metin İngilizcesinden 1,87 kat çok token tutuyor (pilotta 1,85).
- **Komşular ✓:** sekiz dalda (sözlükte en az 5 kez geçen 3.456 kelime) komşular anlamlı. Örneğin word2vec'te
  "çelik"in komşuları sünek, çeliği, sünektir, alüminyum; "ahşap"ınkiler çürüme, kereste, ahşabı, tahta; "tuğla"nınkiler
  harç, duvarda, harcın, derz; "burkulma"nınkiler euler, boyunun, narinlik. Ortak kelime "basınç"ın en yakın komşusu
  çekme, "akma"nınki akma sınırı ve kopma çevresindeki kelimeler.
- **İlişkili çiftler ✓:** pilottan önce yazılmış 30 çiftin sözlükte olan 26'sı için ortanca sıra sayımda 16, word2vec'te
  20 (3.456 kelime içinde; pilotta 1.090 kelime içinde 20). Çiftlerin %46'sı en yakın 10 komşu arasında (pilotta
  %32). Yeni dallar bu çiftlerin dallarına hiç metin eklemedi; derlemin büyümesi ortak kelimelerin bağlamlarını da
  zenginleştirdi. Dal tanımlarındaki 34 ayrı çift (tohumlanmış) için ortanca sıra yine 16 ve 20; en yakın 10'da %47
  ve %26, en yakın 50'de %79 ve %74.
- **Dallar ve döndürme ✓:** bir dala özgü kelimelerin 10 komşusunun %94–97'si aynı daldan (rastgele %14). İki tohumun
  aynı kelimesinin kosinüsü −0,01; döndürmeden sonra 0,91. Sayım ile word2vec arasında döndürmeden sonra 0,73.
- **Harita:** sekiz dalda iki boyutlu PCA haritası bulanıklaşıyor (`map_8.png`). Bölgeler hâlâ seçiliyor (malzeme
  solda, ahşap ve yığma sol üstte, hidrolik ve trafik altta, statik ve mekanik sağda), ama noktaların çoğu ortada
  üst üste. Kelimelerin çoğu da "ortak" sayılıyor: bir dala özgü sayılmak için sıklığın %75'i o dalda olmalı, 1.824
  kelimenin yalnızca 273'ü bu koşulu sağlıyor. Sitede seçilen dallarla ya da başka bir izdüşümle çizmek gerekecek
  ⟨denenecek⟩.
- **Hız:** 112 bin token'da word2vec'in 30 turu 141 s, SVD 56 s (Node değil Python; üç ölçüm aynı anda koşarken).
- **Benzetmeler ✓:** 39 benzetmenin sözlükte olan 35'inden birinci sırada çıkanlar: sayımda (SVD) iki pencerede de
  11; word2vec'te 2'lik pencerede 4 ve 6, 5'lik pencerede iki tohumda da 10 (pilotta 14 benzetmenin en çok biri).
  Onuncu kararın ölçütüyle, yani aynı pencerede sayımda ve iki word2vec tohumunda da birinci sırada çıkan sekiz
  benzetme var:
  - basınç − beton + çelik = çekme, basınç − beton + donatı = çekme, gevrek − beton + çelik = sünek, kirişin − kiriş +
    kolon = kolonun: altı ölçümün altısında da birinci;
  - çekme − kablo + kemer = basınç, dönme − moment + kuvvet = öteleme, betonun − beton + donatı = donatının, boru −
    reynolds + froude = kanal: 5'lik pencerede.
  - Az farkla kalanlar: korozyon − çelik + ahşap = çürüme (sayımda 1., word2vec'te 2. ya da daha aşağıda), çakıl −
    iri + ince = kum, uzama − çekme + basınç = kısalma, reynolds − boru + kanal = froude.
  - Tutmayanlar: kereste − ahşap + çelik = profil, kaynak − çelik + ahşap = çivi, harç − tuğla + çelik = kaynak,
    tuğlalar − tuğla + duvar = duvarlar, betonun − beton + çelik = çeliğin. Bunlar iki ayrı dalın kelimelerini
    birleştiriyor ya da (çeliğin, duvarlar) seyrek biçimlere dayanıyor.
  - Sekiz sağlam benzetmenin dördü tohumlanmış çiftlerden geliyor. Pilotun dört benzetmesi de kendi dallarına metin
    eklenmeden düzeldi; derlemin büyümesi ortak kelimelerin vektörlerini de iyileştirdi.
  - Giriş kelimeleri dışlanmayınca en yakın kelime çoğu zaman girişlerden biri. Yalnızca birkaç benzetmede, o da tek
    bir ölçümde, girişler dışlanmadan da beklenen kelime çıkıyor: örneğin korozyon − çelik + ahşap = çürüme ve dönme
    − moment + kuvvet = öteleme sayımda 2'lik pencerede, basınç − beton + çelik = çekme word2vec'te 5'lik pencerede
    iki tohumda da.
- **Kök hâlâ yardım ediyor ✓:** pilot çiftleri en yakın 10 komşu arasında yüzey kelimelerinde %27–46, 6 harfli
  kökte %37–59, 5 harfli kökte %48–62 oranında; ortanca sıra 12–30'dan 4–15'e iniyor. Benzetmelerden birinci çıkanlar
  6 harfli kökte 8–16 (yüzeyde 4–11); 5 harfli kökte çoğul ve tamlayan benzetmeleri tek köke düştüğü için daha az
  benzetme denenebiliyor (28). Pilotta da böyleydi; fark biraz küçüldü, çünkü yüzey kelimeleri de daha çok bağlam
  gördü.
- **Maliyet:** ajanların kayıtlarından (`agent_stats.py`; benim yürütmem dâhil değil):

  | | Yazar (Sonnet), düzeltmelerle | Okuyucu (Opus) |
  | --- | --- | --- |
  | Çıktı token'ı | 302–369 bin | 240–346 bin |
  | Önbellekten okunan | 11–18 milyon | 3,1–4,0 milyon |
  | Önbelleğe yazılan | 0,68–1,08 milyon | 0,63–1,27 milyon |
  | API liste fiyatıyla (`claude-api`, 2026-11-03) | 6–9 dolar | 10–16 dolar |

  Beş dal API liste fiyatıyla 90–110 dolar tuttu, dal başına 18–22 dolar; aralık önbelleğe yazmanın süresine bağlı.
  Okumalar maliyetin yaklaşık %60'ı. Opus okuyucuların çıktısı Sonnet yazarlarınkine yakın, birim fiyatı iki katı;
  çıktının çoğu da bir iki uzun düşünme yanıtında.

**Sonuç:** dal başına 20 bin kelime ve tohumlanmış ilişki çiftleri işe yaradı: sekiz benzetme iki yöntemde ve iki
tohumda birinci sırada; pilotta en çok biri, o da tek bir ayarda birinci çıkıyordu. Teknik okuma yine gerçek hatalar
buldu (Türkçe metinlerde 24 yüksek önemde bulgu, çoğu iddia ve tutarlılık hatası), ama maliyetin çoğunu o tuttu.

**İkinci parti için:**

- **Okuma:** ilk partideki gibi tam kapsamlı (14. karar; 13. kararın daraltma maddesi geri alındı). Okuyucu bütün
  belgeleri okuduktan sonra bulgularını belge belge dosyaya ekler ve hesabı betikte yapar; uzun düşünme yanıtları ve
  bağlantı kesintisinde kaybolan iş azalır.
- **Yazım kurallarına eklendi (§8, §9):** "bu yüzden" ve eşanlamlıları belge başına birkaç kez; belgeler kendi içinde
  ve birbiriyle tutarlı; sehim gibi kullanım sınırları hizmet yükleriyle; ilişki cümlesi metne sokulmuş gibi durmasın.
- **Dallar:** yapı işletmesi, zemin mekaniği ve temeller, deprem mühendisliği, su kaynakları, yol (13. karar).
- **Harita:** sekiz dallı haritayı sitede okunur kılmanın yolu denenir (dal seçimi, başka bir izdüşüm).

## 1. aşama, ikinci parti: sonuçlar (2026-12-10)

Beş dal `corpus/` klasöründe: yapı işletmesi, zemin mekaniği, deprem mühendisliği, su kaynakları, yol ve demiryolu
(14. karar). Her dalda 14 Türkçe belge ve iki çeviri (12. ve 14. belgeler) var. Beş dal 92.058 Türkçe ve 15.319
İngilizce kelime (`wc -w`). Derlem on üç dalda 214.276 Türkçe kelimeye çıktı; bunların 195.304'ü yalnızca harflerden
oluşuyor. Ölçüm kayıtları `embed-spike/parti2/` klasöründe.

- **Yazım ✓:** beş Sonnet yazarı aynı anda çalıştı; her dal 30–37 dakikada yazıldı. Düzeltmelerden sonra dal başına
  18.287–18.525 kelime, hedefin %90–91'i. Her belge kendi hedefinin ±%15'i içinde.
- **Teknik okuma ✓ (tam kapsam, 14. karar):**

  | Dal | Bulgular: yüksek / orta / düşük | Okuma süresi |
  | --- | --- | --- |
  | Yapı işletmesi | 5 / 31 / 77 | 33 dk |
  | Zemin mekaniği | 2 / 26 / 101 | 1 sa 6 dk |
  | Deprem mühendisliği | 3 / 32 / 96 | 47 dk |
  | Su kaynakları | 2 / 28 / 123 | 52 dk |
  | Yol ve demiryolu | 1 / 31 / 95 | 1 sa 6 dk |

  - Yine hesaplar neredeyse hep doğru; hatalar kavramda ve tutarlılıkta. Yüksek önemdeki 13 bulgudan örnekler:
    birim fiyat sözleşmede hakedişin götürü bedel gibi hesaplanması ve idarenin yaklaşık maliyeti yayımladığı
    (yapı işletmesi); "deprem şevin kayma direncini değiştirmez" ve temel basıncında brüt ile netin karışması
    (zemin); mafsallı birleşimde rijitliğin "sıfıra gitmesi", "kat sayısı arttıkça periyot küçülür" ve küp
    sonucunun silindir dayanımıyla karşılaştırılması (deprem); hazne ölü hacminin dolma süresinde deltanın iki kez
    sayılması (su kaynakları); alttan gelen çatlaklara yalnızca üst tabakayı yenileyen bir bakım önerisi (yol).
  - Yüksek bulguların hepsini metinde doğruladım; hepsi gerçek hataydı. Yazarlar 653 bulgunun neredeyse hepsini
    uyguladı; yalnızca birkaçını gerekçesiyle kısmen ya da başka biçimde uyguladı ve hiçbirine "yanlış" diye itiraz
    etmedi. Düzeltmeler 7–11 dakika sürdü. Yüksek düzeltmelerin hepsini metinde kontrol
    ettim.
  - Okuyucular bulguları belge belge yazdı ve okumalar 33–66 dakikada bitti (ilk partide bağlantı kesintisiyle 1,5–3
    saat). Ama hepsi bütün belgeleri okuduktan sonra yine 128 bin token'lık sınıra dayanan bir iki düşünme yanıtı
    verdi; talimat bunu önlemedi.
- **Benzetme ilişkileri ✓:** dal tanımlarındaki 41 çiftin hepsi en az on cümlede ve üç belgede birlikte geçiyor (10–38
  cümle). `relation_check.py` artık aynı harflerle başlayan başka kelimeleri ayırıyor (kil ve kilo, beton ve
  betonarme, kazı ve kazık) ve "keşfi" gibi ünlüsü düşen biçimleri sayıyor.
- **Otomatik denetim ✓:** 187 dosyanın hepsinde başlık bloğu tam. Yeni dallarda dolgu kalıbı ve yinelenen cümle yok;
  belgeler arasında ortak sekiz kelimelik dizilerin hepsi formül ya da tanım.
- **Sözlük ✓:** 195.304 kelimede 24.003 farklı kelime var; %48'i bir kez geçiyor. Heaps üssü 0,72. Dallar alfabe
  sırasıyla eklenince yeni dalların her biri sözlüğe 1.067–2.225 kelime getiriyor; on üçüncü dal bile 1.067 yeni
  kelime ekliyor, sözlük doymadı. Her dalın kelimelerinin %7–19'u öbür dallarda geçmiyor.
- **BPE ✓:** kelime başına 1,76 token. Kelime sonu parçalarının en sık 30'unun 24'ü ek listesinde; kalanlar tek harf
  (k, r, n, z). Çevrilmiş 23 belgede İngilizce BPE'yle Türkçe metin 1,86 kat çok token tutuyor (önce 1,87).
- **Çok anlamlı kelimeler ✓:** her kelimeye tek vektör düştüğü için anlamlar karışıyor; dikkat bölümüne köprü olarak
  iyi örnekler:
  - "yol"un komşuları açar, yoldaki, sürücünün, kritik, asfaltın, dönel: trafik, kritik yol ve üstyapı bir arada;
  - "şiddet"inkiler depremin, büyüklük, süreye, hasar, tekerrür, kaydın: deprem şiddeti ile yağış şiddeti;
  - "temel"inkiler granüler, temelin, radye, zemini: üstyapının temel tabakası ile binanın temeli;
  - "kaynak"ta çelik anlamı baskın (70 geçiş, öbür dallarda 33): komşuları atölyede, küt, dikişin, muayene, bulon.
- **İlişkili çiftler ✓:** sözlük 5.562 kelime. Tohumlanmış 75 çiftin ortanca sırası sayımda 11, word2vec'te 16; en
  yakın 10'da %48 ve %37. Pilottan önce yazılmış 30 çiftte (27'si sözlükte) ortanca sıra 17 ve 23, en yakın 10'da
  %37 ve %22: sözlük büyüdükçe bu çiftlerin göreli yeri düştü.
- **Dallar ve döndürme ✓:** bir dala özgü kelimelerin 10 komşusunun %90–97'si aynı daldan (rastgele %9). İki tohum
  döndürmeden sonra 0,91 kosinüsle örtüşüyor; sayım ile word2vec 0,76.
- **Harita:** on üç dalda iki boyutlu PCA haritası okunmuyor (`map_13.png`; ayrıca 10 renkli palet dalları
  karıştırıyordu, 20 renge çıkarıldı). Sitede dal seçimiyle ya da başka bir izdüşümle çizmek gerekiyor ⟨denenecek⟩.
- **Hız:** 195 bin token'da word2vec'in 30 turu 245 s, SVD 175 s (Python, üç ölçüm aynı anda koşarken).
- **Benzetmeler:** 57 benzetmeden (18'i yeni) birinci sırada çıkanlar sayımda 15 ve 16, word2vec'te 4–13. Onuncu
  kararın ölçütüyle sağlam olanlar yedi:
  - kirişin − kiriş + kolon = kolonun, basınç − beton + donatı = çekme, basınç − beton + çelik = çekme: altı ölçümün
    altısında da birinci;
  - korozyon − çelik + ahşap = çürüme, uzama − çekme + basınç = kısalma, gevrek − beton + çelik = sünek, borular −
    boru + kanal = kanallar: 5'lik pencerede. İlk ikisi sekiz dalda az farkla kalıyordu.
  - Sekiz dalda sağlam olan dördü kıl payı düştü: çekme − kablo + kemer = basınç, dönme − moment + kuvvet = öteleme,
    betonun − beton + donatı = donatının (5'lik pencerede bir tohumda 2.–4. sırada), boru − reynolds + froude = kanal.
    Sağlam liste derlem büyüdükçe değişiyor; sitede gösterilecek benzetmeler son derlemle seçilmeli.
  - Yeni dalların 18 benzetmesinden hiçbiri altı ölçümde birden birinci değil. En iyileri: teklif − ihale + hakediş =
    ödeme (5'lik pencerede 1., 1., 4.), geçirimsiz − kil + kum = geçirimli (hep ilk 3'te, bir ölçüm dışında), bitüm −
    asfalt + beton = çimento (hep ilk 5'te), kanal − sulama + içme = boru (sayımda 1.). Dallar arası şok − trafik +
    hidrolik = sıçrama da 5'lik pencerede 1., 1., 2.
  - Tutmayanlar: enerji − büyüklük + şiddet = hasar, hiyetograf − yağış + debi = hidrograf, asfalt − esnek + rijit =
    beton, kohezyon − kil + kum = sürtünme, oturma − temel + şev = kayma. Çok anlamlılık da zarar veriyor olabilir: harç − tuğla +
    çelik = kaynak word2vec'te 2'lik pencerede 134. ve 1.433. sıradan 4.665. ve 4.809. sıraya düştü; "kaynak" artık su
    kaynağı ve iş gücü kaynağı da demek.
- **Kök ✓:** pilot çiftleri en yakın 10 komşu arasında yüzey kelimelerinde %30–48, 6 harfli kökte %36–50, 5 harfli
  kökte %48–55 oranında. Kazanç en çok word2vec'te (%30–33'ten %48–55'e); sayımda küçüldü. Benzetmelerde 6 harfli kök
  yüzey kelimeleriyle aynı düzeyde (birinci çıkanlar 8–17, yüzeyde 4–16).
- **Maliyet:** API liste fiyatıyla beş dal 96–111 dolar, dal başına 19–22 dolar; ilk partiyle aynı. Okumalar
  maliyetin %63'ü. Yazar düzeltmelerle 299–374 bin, okuyucu 226–467 bin çıktı token'ı üretti.

**Sonuç:** derlem on üç dalda 214 bin kelime. Teknik okuma yine her dalda gerçek hatalar buldu (13 yüksek önemde
bulgu) ve hepsi düzeltildi. Sağlam benzetme sayısı sekizden yediye indi, ama birinci sıraya çıkan benzetme sayısı
arttı (sayımda 11'den 15–16'ya); sağlam liste derlem büyüdükçe değişiyor. Yeni dalların çiftleri komşulukta iyi
(tohumlanmış çiftlerin %48'i sayımda en yakın 10'da), benzetmede henüz zayıf. Çok anlamlı kelimeler artık bölümün
en iyi örneklerinden.

**Üçüncü parti için öneri** (öğretim üyesi onayladı, 2026-12-10; 15. karar):

- **Dallar:** §2'nin kalan iki dalı (yapı işlerinde iş sağlığı ve güvenliği, ölçme bilgisi) ve pilotun üç dalının 20
  bin kelimeye büyütülmesi (betonarme, hidrolik, ulaştırma ve trafik; dal başına altı yeni belge). Derlem böylece 15
  dalda yaklaşık 290 bin kelimeye çıkar.
- **Okuma:** ikinci partideki gibi tam kapsamlı (14. karar).
- **Sitede gösterilecek benzetmeler** son derlemle, iki yöntemde ve iki tohumda yeniden seçilir.

## 1. aşama, üçüncü parti: sonuçlar (2026-12-10)

İki yeni dal (iş sağlığı ve güvenliği, ölçme bilgisi) ve pilotun üç dalının 09–14 belgeleri `corpus/` klasöründe
(15. karar). Yeni dallar 18.818 ve 18.699 kelime; betonarme 19.037, hidrolik 18.521, ulaştırma ve trafik 19.133
kelimeye çıktı. Derlem on beş dalda 277.238 Türkçe ve 44.579 İngilizce kelime; Türkçenin 252.092'si yalnızca
harflerden oluşuyor. Ölçüm kayıtları `embed-spike/parti3/` klasöründe.

- **Yazım ✓:** beş Sonnet yazarı aynı anda çalıştı; yeni dallar 33–38, büyütmeler 22–26 dakika sürdü. Büyütmeyi
  yazanlar mevcut sekiz belgeyi okudu; hiçbiri değişmedi (her dosyayı repo'dakiyle karşılaştırdım).
- **Teknik okuma ✓ (tam kapsam):**

  | Dal | Okunan | Bulgular: yüksek / orta / düşük | Okuma süresi |
  | --- | --- | --- | --- |
  | İş sağlığı ve güvenliği | 14 belge ve iki çeviri | 3 / 24 / 84 | 19 dk |
  | Ölçme bilgisi | 14 belge ve iki çeviri | 5 / 19 / 93 (yüksek bulgulardan 1'i çeviride) | 22 dk |
  | Betonarme | 09–14 ve bir çeviri | 3 / 22 / 51 | 17 dk |
  | Hidrolik | 09–14 ve bir çeviri | 1 / 13 / 55 | 17 dk |
  | Ulaştırma ve trafik | 09–14 ve bir çeviri | 3 / 21 / 60 (yüksek bulgulardan 1'i çeviride) | 18 dk |

  - Hesaplar yine neredeyse hep doğru. Yüksek önemdeki bulgulardan örnekler: "düşmenin sonucu yüksekliğe değil
    yüzeye bağlıdır", kısıtlama sisteminde payın sırttaki halkadan ölçülmesi (iş güvenliği); dik açının "90 grad"
    yazılması, rakam karışmasının sayfa kontrolünde yakalandığı, vakada kaymanın kendi dönme hesabından dört kat
    küçük verilmesi (ölçme); en az etriyenin çatlama kesmesinin tamamını taşıdığı, kapasite kesmesinin yalnız sargı
    bölgesinde geçerli sayılması, kalıp alma kuralında küp ile silindirin karışması (betonarme); betonun su altında
    "14,2 kN hafiflemesi" (hidrolik); otobüs kümelenmesinde arkadaki yerine öndeki otobüsün bekletilmesi
    (ulaştırma). Hepsini metinde doğruladım, hepsi gerçek hataydı; düzeltmeleri kontrol ettim.
  - Bu kez okuyucuların hiçbiri 128 bin token'lık düşünme yanıtına girmedi (en uzun yanıt 26–73 bin); okumalar 17–22
    dakika sürdü.
- **Benzetme ilişkileri:** yeni dallarda ve betonarme ile ulaştırmada bütün çiftler eşiğin üstünde; pilotta 2
  cümlede geçen kiriş – eğilme 24'e, 0 cümlede geçen trafik – şok 11'e çıktı. Hidrolikte okuyucu çift sayısını
  artırmak için sokulmuş cümleler buldu; yazar onları çıkarınca beş çift eşiğin altında kaldı (kanal – manning 3,
  kanal – froude 2, laminer – türbülanslı 6, boru – darcy 7, boru – reynolds 8). Zorlama cümle yerine bunu kabul
  ettim.
- **Otomatik denetim ✓:** 240 dosyanın hepsinde başlık bloğu tam; yeni metinlerde dolgu kalıbı ve yinelenen cümle
  yok; belgeler arasında ortak sekiz kelimelik dizilerin hepsi formül ya da veri satırı.
- **Sözlük ve BPE ✓:** 252.092 kelimede 28.224 farklı kelime, %47'si bir kez geçiyor; Heaps üssü 0,71. Kelime başına
  1,79 token. Çevrilmiş 30 belgede İngilizce BPE'yle Türkçe metin 1,86 kat çok token tutuyor.
- **Çok anlamlı kelimeler ✓:** "şerit"in komşuları şeridin, şeritte, sıcaklık, metre, elektronik (taşıt şeridi ile
  şerit metre); "kemer"inkiler düşmeyi, yaşam, ankraj, çaprazlar (emniyet kemeri ile taşıyıcı kemer); "şiddet"te
  artık iş güvenliğindeki anlam baskın (olasılık, puanı, tehlikenin; 50 geçiş), deprem anlamı arkada (büyüklük).
- **İlişkili çiftler ✓:** sözlük 6.826 kelime. Tohumlanmış 108 çiftin ortanca sırası sayımda 13, word2vec'te 16; en
  yakın 10'da %47 ve %41. Pilot çiftlerinde ortanca sıra 28–29, en yakın 10'da %31.
- **Dallar ve döndürme ✓:** bir dala özgü kelimelerin 10 komşusunun %93–98'i aynı daldan (rastgele %8). İki tohum
  döndürmeden sonra 0,91, sayım ile word2vec 0,76 kosinüsle örtüşüyor.
- **Harita:** on beş dalda PCA haritası okunmuyor (`map_15.png`); sitede başka bir çözüm gerekiyor ⟨denenecek⟩.
- **Benzetmeler ✓:** 62 benzetmeden birinci çıkanlar sayımda 18 ve 14, word2vec'te 8–11. Onuncu kararın ölçütüyle
  sağlam yedi benzetme:
  - basınç − beton + donatı = çekme ve uzama − çekme + basınç = kısalma: altı ölçümün altısında da birinci;
  - basınç − beton + çelik = çekme (2'lik pencerede), korozyon − çelik + ahşap = çürüme, kirişin − kiriş + kolon =
    kolonun, betonun − beton + donatı = donatının ve reynolds − boru + kanal = froude (5'lik pencerede; bu sonuncusu
    yeni, kanal – froude çifti az geçse de).
  - Az farkla kalanlar: gevrek − beton + çelik = sünek, teklif − ihale + hakediş = ödeme, kulaklık − gürültü + toz
    = maske (yeni; 5'lik pencerede 2., 1., 1.), dönme − moment + kuvvet = öteleme, açı − teodolit + nivo = yükseklik
    (2'lik pencerede sayımda ve bir tohumda birinci).
  - 1. aşamanın üç ölçümünde de (8, 13 ve 15 dal) sağlam olan üç benzetme var: basınç − beton + donatı = çekme,
    basınç − beton + çelik = çekme, kirişin − kiriş + kolon = kolonun. Korozyon − çelik + ahşap = çürüme ve uzama −
    çekme + basınç = kısalma son iki ölçümde sağlam; sekiz dalda az farkla kalıyorlardı.
- **Kök ✓:** pilot çiftleri en yakın 10'da yüzeyde %31–38, 6 harfli kökte %38–41, 5 harfli kökte %43–57. 6 harfli
  kökte benzetmelerden birinci çıkanlar 13–20 (yüzeyde 8–18).
- **Maliyet:** API liste fiyatıyla beş iş 55–67 dolar; yazarlar 30–38, okuyucular 25–30 dolar (okumalar maliyetin
  %45'i). Okuma başına 4–6 dolar, önceki partilerde 9–16 dolardı.

**Sonuç:** derlem planın 15 dalına ve hedefin alt sınırına yaklaştı (277 bin kelime; hedef 300–500 bin). Benzetmeler
derlem büyüdükçe değişse de üç beş benzetme her ölçümde birinci; site bunları gösterebilir. 1. aşama burada
bitebilir; 2. aşama (sitede bölüm) bu derlemle başlayabilir, derlem gerekirse sonra büyür.

## 2. aşama: sonuçlar (motor, Python dosyası ve testler, 2026-12-10)

Bölümün bütün hesapları iki dilde yazıldı ve birbiriyle karşılaştırıldı (16. karar); sayfalar 3. aşamada.

- **Python dosyası ✓:** kök klasörde `Embeddings_Corpus.py`, on bir komutla: `stats`, `bpe`, `cost`, `search`,
  `classify`, `ppmi`, `train`, `neighbors`, `analogy`, `align`, `map`. Yalnızca `requirements.txt`'teki paketleri
  istiyor (torch, numpy, matplotlib); `--corpus` ile öğrencinin kendi metinlerini de okuyor. Bu makinenin
  işlemcisinde word2vec'in 30 turu 3–4 dakika, sayım ve SVD 3 s, sınıflandırma 5 s. Hugging Face `tokenizers` ve
  gensim adımları Kodlama'yla (6. aşama) eklenecek.
- **Tarayıcı motoru ✓:** `web/src/engines/text/`, TypeScript, TF.js'siz: metin ve kelimeler, Zipf ve Heaps, BPE,
  TF-IDF ve arama, softmax regresyonuyla dal sınıflandırması, birlikte geçme, PPMI ve SVD, word2vec, uzayı okuma
  (komşular, benzetme, Procrustes, PCA). 5. bölümün rastgele sayı üreteci `engines/rand.ts`'e taşındı; iki bölüm
  aynı üreteci kullanıyor.
- **Dışa aktarma ✓:** `web/tools/export_text_assets.py` derlemi (`text-corpus.js`, 1,07 MB) ve Python'da eğitilmiş
  üç modeli yazıyor (`text-models.js`, 1,52 MB: iki tohumla word2vec ve sayım; 6.775 kelime × 50 boyut, sayı başına 8
  bit; 62 benzetmenin her modeldeki sonucu).
- **Birim testleri ✓:** 16 test, 17 s. Sayfadaki motor Python'la aynı sonucu veriyor:
  - derlemin bütün kelimeleri ve sayıları, Zipf, Heaps, sınava ayrılan belgeler;
  - BPE'nin 2000 birleştirmesi, aynı sırada ve aynı sayılarla; kelimelerin parçaları; Türkçe ve İngilizce token
    sayıları;
  - TF-IDF aramasının sonuçları; sınıflandırıcının karışıklık matrisi;
  - birlikte geçme ve PPMI; SVD'nin tekil değerleri ve vektörleri, bütün derlemde de;
  - word2vec: aynı çiftler ve gürültü kelimeleri; iki turluk küçük bir eğitim PyTorch'takiyle (float64) 1e-9 içinde
    aynı; gradyan sonlu farklarla;
  - gönderilen vektörlerde komşular, 62 benzetmenin sırası, iki tohumun hizalanması, harita ve kelimelerin dalları;
  - `text-corpus.js` `corpus/` klasöründeki metinle aynı: bir belge değişip yeniden aktarılmazsa test kırılır.
- **CI:** Python işi `Embeddings_Corpus.py`'yi de çalıştırıyor (stats, bpe, ppmi, bir turluk eğitim, benzetme);
  dosya ya da `corpus/` değişince iş akışı çalışıyor.
- **Derlemde bir düzeltme:** karakter denetimi yapı statiği 02'de bozuk kodlanmış bir kelime buldu ("hayalÃ®" →
  "hayalî").

**Kararlar** (öğretim üyesi bana bıraktı):

1. **Kelime:** NFC ve Türkçe küçük harften sonra harf dizisi (Unicode L). Pilotun düzenli ifadesi "m²" gibi
   biçimleri tek kelime sayıyordu; sayılar bu yüzden biraz değişti (252.092 yerine 251.632 kelime).
2. **Rastgelelik:** her şey mulberry32 ile; Python aynı sayıları NumPy'la topluca üretiyor. Sayfadaki eğitim
   Python'dakiyle aynı kelimeleri atıyor, aynı pencereleri ve gürültü kelimelerini çekiyor.
3. **BPE:** yığınla (heap) hızlandırıldı; sayı eşitse alfabede önce gelen çift. Python'da 2,3 s.
4. **word2vec:** PyTorch'ta `nn.Embedding` ve SGD; bir partideki çiftlerin kayıpları toplanıyor, adım 0,025'ten
   doğrusal düşüyor. Parti 512: 128'le kalite aynı (tohumlanmış çiftlerin %44'ü en yakın 10'da, 62 benzetmeden 10'u
   birinci), süre yarıya iniyor. GPU daha hızlı değil, çünkü her adımın sabit maliyeti baskın.
5. **Sayım:** rastgele yönlerle SVD (Halko, Martinsson ve Tropp 2011 (doğrulanacak)): k + 10 rastgele yön, dört kez
   A·Aᵀ. Tam SVD'den hızlı ve sayfada da çalışıyor.
6. **Sınıflandırma:** her daldan 3 belge sınava ayrılıyor (45 belge, 878 paragraf); softmax regresyonu, Adam, 200
   tur.
7. **Harita, çözüldü:** 15 dalın hepsi yerine seçilen dalların kelimeleriyle PCA. Üç dal üç ayrı bölge, beş dal
   büyük ölçüde ayrı (`embed-spike/parti3/ch_map3_sgns.png`, `ch_map5_sgns.png`). Sayfada dal seçilecek.

**Bölümün koduyla sonuçlar:**

- **Kelimeler:** 210 belgede 251.632 kelime, 28.081 farklı kelime; %47'si bir kez geçiyor. Zipf üssü 0,77 (ilk 1000
  sıra), Heaps V ≈ 3,5·N^0,74. İlk daldan sonra her dal sözlüğe 1.063–2.298 yeni kelime ekliyor. Sınava ayrılan 45
  belgenin 54.048 kelimesinin %6,9'u öbür belgelerde hiç geçmiyor.
- **BPE:** kelime başına 1,78 token. Kelime sonu parçalarının en sıkları ler, lar, i, r, k, in, n, me, nın, li, lı…
  "-dır" 81., "-nın" 82., "-lar" 84., "-ler" 90., "-ları" 163. birleştirmede doğuyor. "kolonlarımızdakiler" →
  kolon ları mı z daki ler.
- **Tokenizer'ın bedeli:** çevrilmiş 30 belge (Türkçede 28.934, İngilizcede 43.132 kelime). Her dil, aynı içeriğin
  yarısıyla eğitilmiş kendi BPE'siyle: İngilizce 59.345, Türkçe 56.991 token (0,96 kat). İngilizce BPE'yle Türkçe
  126.012 token, 2,12 kat. (1. aşamada ders sitesinin İngilizce sayfalarıyla eğitilmiş bir BPE'yle 1,86 kat
  ölçülmüştü.)
- **Arama:** 4.382 paragraf. "kolon donatısı paslanırsa ne olur" sorusunda "paslanırsa" sözlükte yok; sonuçlar
  "kolon donatısı" geçen şantiye notları, korozyon vakası çıkmıyor. TF-IDF yalnızca aynı yazılışı görüyor: gömmelere
  ve köke iyi bir köprü.
- **Sınıflandırma:** hiç görmediği belgelerin paragraflarında %79,4 doğru. En çok karışan: çelik yapılar → mekanik
  (58 paragrafın 18'i), yol → zemin (11). Her dalın en ağır kelimeleri anlamlı (bulon, burkulma, kaynak; kil, kpa,
  konsolidasyon…).
- **Sayım ve tahmin:** sözlük 6.775 kelime (en az 5 geçiş). Tohumlanmış 108 çiftle:

  | | Ortanca sıra | En yakın 10'da | En yakın 50'de | Dal saflığı | Birinci çıkan benzetme (62'den) |
  | --- | --- | --- | --- | --- | --- |
  | Sayım (PPMI + SVD) | 10 | %51 | %77 | 0,97 | 17 |
  | word2vec (iki tohum) | 14–16 | %43–44 | %70 | 0,93 | 10 |

  Bu derlemde sayım tahminden iyi; 1. aşamanın ölçümlerinde de öndeydi.
- **İki tohum:** aynı kelimenin iki vektörünün kosinüsü −0,07, döndürmeden sonra 0,91; en yakın 10 komşunun %58'i
  ortak. word2vec ile sayım arasında −0,03 → 0,73.
- **Sağlam benzetmeler** (5'lik pencerede, sitede gösterilecek vektörlerle sayımda ve iki word2vec tohumunda
  birinci): kirişin − kiriş + kolon = kolonun, basınç − beton + donatı = çekme, uzama − çekme + basınç = kısalma,
  gevrek − beton + çelik = sünek, korozyon − çelik + ahşap = çürüme, teklif − ihale + hakediş = ödeme, kulaklık −
  gürültü + toz = maske. Az farkla kalanlar: betonun − beton + donatı = donatının (2., 1., 1.), reynolds − boru + kanal
  = froude (1., 2., 1.), basınç − beton + çelik = çekme (2., 3., 3.; 1. aşamanın üç ölçümünde sağlamdı).
- **Çok anlamlılık:** "şerit"in komşuları şeridin, şeride, şeritte, taşıt… ve gerginlik, elektronik (şerit metre);
  "kemer"inkiler kemerin… ve düşmeyi, kancayı, yaşam (emniyet kemeri); "şiddet"inkiler olasılık, zararın, puanı
  (risk) ve büyüklük (deprem).
- **Tarayıcıda hız** (Node'da, Chrome'un motoru V8): kelimelere bölme 0,12 s; BPE'nin 2000 birleştirmesi 1,0 s; sayım
  ve SVD 15 dalda 4,5 s, 3 dalda 0,9 s; word2vec'in bir turu 15 dalda 4,9 s (30 tur 2,5 dk), 3 dalda 0,65 s (30 tur
  20 s); sınıflandırıcının 200 turu 3,4 s. Eğitim sekmesi birkaç dalla başlamalı.
- **Ölçüm betikleri:** `embed-spike/chapter_eval.py` ve `engine_timing.mjs`; kayıtlar `embed-spike/parti3/`
  klasöründe (`ch_eval_*.log`, `export*.log`, `engine_timing.log`).

**3. aşama için:** bölüm iskeleti; Tokenizer, Gömme uzayı ve Eğitim sekmeleri; Dikkat 7., Transformer 8. bölüm olur.

## 3.–8. aşamalar: sonuçlar (bölümün sayfası, 2026-12-10)

17. kararla aşamalar arada gösterilmeden yapıldı; her biri ayrı bir yerel commit.

- **3. aşama, iskelet ve üç sekme ✓ (5557bd8):** `embeddings.html`, 6. bölüm; Dikkat 7., Transformer 8. bölüm oldu.
  - **Tokenizer:** yazdığınız metin dört satırda (kelimeler, iki BPE, kod noktaları); BPE'nin birleştirmelerini
    adım adım oynatan bir oynatıcı ve eklerin doğduğu birleştirmeler (-lar 84.); Türkçe büyük-küçük harf tablosu;
    derlemin Zipf ve Heaps çizimleri, dal dal sözlük ve hiç görülmemiş kelimeler.
  - **Gömme uzayı:** üç model (iki word2vec tohumu, PPMI); kelime kartı (komşular, dallardaki sayılar, çok
    anlamlı kelimeler); dalları seçilen harita (en çok 3 dal, renk ve şekille); 62 benzetmenin tablosu; TF-IDF ile
    gömme ortalamasıyla aramanın karşılaştırması.
  - **Eğitim:** word2vec ya da PPMI tarayıcıda, seçilen dallarla; ikinci tohum ve Procrustes'le üst üste.
  - Paylaşılan parçalar: `engines/run.ts` (dilimli çalışma) ve `shared/ui.ts`, 5. bölümden taşındı.
- **4. aşama, Teori ✓ (6ebe71e):** 8 kısım ve 8 demo; giriş tablosu, köprü, özet ve dört soru. Sözlüğe 26 terim
  ("Metin, token'lar ve gömmeler" grubu). Demolardaki sayılar sayfada hesaplanıyor (0,96 ve 2,12 kat token, %79,4
  doğru sınıflandırma, iki tohum −0,07 → 0,91).
- **5. aşama, Matematik ve İç yapı ✓ (cd04895):** Matematik 8 kısım ve 8 widget (Zipf uydurması s = 0,767; BPE ile
  bir kelime; TF-IDF; 6 × 6 oyuncak PPMI ve tekil değerleri; bir SGNS adımı; u·v ile PMI − ln 5 arasında 0,90
  korelasyon; dönme ve Procrustes). İç yapı: E'nin bir satırı, bir çiftin puanı bağlam vektörleriyle, bir SGD adımı,
  bir kelimenin birleştirmeleri. Bunun için sgns-0'ın bağlam vektörleri de `text-models.js`'e girdi (1,99 MB).
- **6. aşama, Kodlama ✓:** 15 adım (plandaki 14'e "Ayarlar ve rastgele sayılar" eklendi), gerçek terminal
  çıktılarıyla (bu dizüstünün işlemcisinde; word2vec'in 30 turu 195 s).
  - **Python dosyasına iki komut:** `hf`, aynı BPE'yi Hugging Face `tokenizers` ile eğitiyor: 2000 birleştirmenin
    ilk 188'i aynı sırada, 1977'si iki listede de var; fark eşitliklerin bozulmasından. Kütüphane 6 kat hızlı (0,35
    s ve 2,2 s). `gensim`, Word2Vec ve FastText'i (3–6 harflik parçalar) eğitiyor: derlemde hiç geçmeyen
    "kolonlarımızdakiler" ve "paslanırsa"ya FastText parçalarından vektör kuruyor (komşuları kolonları, kolonlar…;
    paslanır, paslanmaz, paslı). İkisi de basınç − beton + donatı = çekme.
  - Plandaki scikit-learn ve SciPy gerekmedi: TF-IDF, sınıflandırma ve SVD dosyada yazılı, `requirements.txt`
    değişmedi. `tokenizers` ve `gensim` yalnızca bu iki komut için. Bu makinede kullanıcının Python'una değil,
    `embed-spike/pylib` klasörüne kuruldu (`pip --target`).
  - **corpus.zip:** Kodlama sekmesindeki düğme derlemi tarayıcıda `text-corpus.js`'ten yeniden kuruyor (240 belge ve
    kısa bir README, 2,4 MB), internetsiz de. Dosyalar `corpus/`dakilerle bayt bayt aynı (birim testi). Python dosyası
    yanında corpus.zip bulursa ilk çalıştırmada açıyor: Colab'da zip'i yüklemek yetiyor. Boş bir klasörde denendi:
    `stats` çıktısı depodakiyle aynı.
  - **Yorumlar çıktılarla doğrulandı:** "öğrenci" Betonarme'nin en ağır kelimelerinden, çünkü soru–cevap
    belgelerinde geçiyor (Betonarme'nin ikisinde 18 kez); Mekanik'teki "ı" atalet momentinin I'sı; PPMI'ın ilk tekil
    vektörü kelime sayısının logaritmasıyla 0,95 korelasyonlu; seyreltme yalnızca en sık 31 kelimeye dokunuyor.
- **7. aşama, Alıştırma ✓:** 28 soru ve 5 deney, 9 kısımda: Teori'nin 8 kısmı ve "Eğitilmiş modellerle
  deneyler". 15 sayısal soru (tipik yanlışlara özel geri bildirimle: 10 tabanında logaritma, unutulan bias, tek
  tablo, unutulan işaret…), 13 çoktan seçmeli soru ve 5 deney.
  - Deneyler sayfanın Türkçe BPE'siyle ve üç modelle çalışıyor: "-ları" 163. birleştirmede doğuyor; "kolonlarda"
    kolon · larda; "kemer"in komşularında İSG Yapı statiğine 4'e 1 baskın; 62 benzetmenin birinci bulunanları 10, 10
    ve 17 (sayım önde); iki tohumun en yakın 10 komşusu 3.710 kelimede %58 ortak.
  - Birim testi her cevabı bölümün motoruyla ve gönderilen modellerle yeniden hesaplıyor; seçeneklerin ekran
    okuyucu adlarında TeX kalmıyor (BPE seçeneklerinden kelime sonu işareti bu yüzden çıkarıldı).
  - Telefonda iki taşma bulundu ve düzeltildi: İç yapı'da BPE tablosunun kartı ve gürültü kelimeleri tablosu 375
    px'te sayfayı genişletiyordu. e2e'ye bütün sekmeleri telefon genişliğinde deneyen bir test eklendi; 360 px'te de
    hepsi sığıyor.
- **8. aşama, inceleme ✓:** [reviews/9_2026-12-10_tokenizasyon-gommeler-bolumu.md](../reviews/9_2026-12-10_tokenizasyon-gommeler-bolumu.md).
  Otomatik denetim (8 sekme, iki dil, üç genişlik, axe iki temada) ve bölümü yazmamış üç Claude ajanıyla kod ve
  içerik taraması. 26 bulgu; 24'ü tamamen, ikisi büyük ölçüde çözüldü. En önemlileri:
  - Eğitim sekmesinde ikinci tohum o anki ayarlarla eğitiliyordu (boyut değişince NaN). Artık ilk eğitimin
    ayarlarıyla eğitiliyor.
  - Python dosyası öğrencinin kendi derlemine karşı sağlamlaştı: Windows'ta elle açılan zip (`corpus/corpus`),
    README, az belgeli dallar, boş ya da cp1254 dosyalar artık çökmüyor. Model dosyalarının adı ayarlarını
    taşıyor: kısa bir deneme varsayılan modelin üstüne yazmıyor.
  - Procrustes'in R'si bizim tohumlarda bir yansıma da içeriyor (det R = −1): metinler "ortogonal dönüşüm"
    diyor, "dönme" kısaltması tanımlandı.
  - Softmax Bölüm 3'e atfedildi; Matematik formüllerinin İngilizceleri eklendi; on kadar sayı ve ifade düzeltildi.
  - Erişilebilirlik: kontrast, boş tablo başlıkları; kaydırılan terminal ve geniş formül kutuları artık bütün
    bölümlerde klavyeyle odak alıyor.
  - Açık kalan iki küçük iş: dil değişince Teori demolarının durumu sıfırlanıyor; 15 dal ve 10'luk pencereyle
    sayım sayfayı 2,2 s donduruyor.
- **Testler:** her aşamanın sonunda `npm run check` (lint, tipler, birim testleri, derleme, Chrome'da http ve
  file:// e2e) geçti: 3. aşamada 173, 4.'de 177, 5.'de 181, 6.'da 183, 7.'de 187 e2e testi (7.'de 330 birim
  testi). Kodlama testi 8 tarayıcı
  profilinin hepsinde geçiyor. Kontrol kayıtları `embed-spike/parti3/check_phase*.log`.

## Özet: öğretim üyesine

1. **Yer:** 6. bölüm. Ders planında 11. haftanın etkileşimli sayfası. Dikkat (7) ve Transformer (8) 12. haftaya
   kalır.
2. **Omurga dört soru:**
   1. *Bilgisayar metni nasıl okur?* (1–2. kısımlar)
   2. *Kelimeyi nasıl parçalarız?* (3–4)
   3. *Kelime nasıl vektör olur, gömme uzayı nasıl belirlenir?* (5–7)
   4. *Mühendis gömme uzayını nasıl okur?* (8)
3. **Ana örnek, bizim derlemimiz:** inşaat mühendisliğinin yaklaşık 15 dalında, her dalda birkaç türde metin (§2).
   - Ders notu, çözümlü örnek, saha notu, deney raporu, terim açıklaması, soru–cevap, vaka anlatısı.
   - Her metnin dalı ve türü bilindiği için harita dallara göre renklendirilir ve "bu paragraf hangi dalın?" diye
     sınıflandırma yapılır (11. haftanın laboratuvarındaki metin sınıflandırmanın bizim derlemdeki karşılığı).
   - Hedef büyüklük 300–500 bin kelime ⟨ön denemeden sonra kesinleşir⟩.
4. **Bölümün "aha" anları:**
   - BPE, yalnızca sıklıklara bakarak Türkçenin eklerini bulur ✓ (ön kontrolde).
   - Tarayıcıda eğitim sürerken kelime haritası kendiliğinden düzenlenir: kolon, kiriş, perde bir yerde; debi,
     kanal, savak başka bir yerde. Ağa bu kelimelerin anlamını kimse söylemedi ⟨ölçülecek⟩.
   - İki farklı tohumla eğitilen iki harita farklı görünür, bir döndürmeyle (Procrustes) büyük ölçüde üst üste
     biner ⟨ölçülecek⟩. "Gömme uzayı nasıl belirlenir?" sorusunun cevabı: komşuluklar ve açılar derlemden gelir,
     eksenlerin kendi başına anlamı yoktur. 5. bölümde gizli durumun tabanının serbest olmasının (özdeğerlerin
     aynı kalması) karşılığı.
   - Sayım yolu (birlikte geçme, PMI, SVD) ile tahmin yolu (word2vec) benzer haritalara varır ⟨ölçülecek⟩.
   - Dallar arasında ortak kelimeler (yatak, akım, kesit, dalga, akma, tabaka) haritada dalların arasında kalır.
     Her kelimeye tek vektör düşmesinin sınırı budur; dikkat bölümüne köprü ⟨ölçülecek⟩.
5. **Türkçe:** eklemeli yapı, sözlüğün hızlı büyümesi ✓, görülmemiş kelime biçimleri ve Türkçe büyük-küçük harf
   tuzağı (I/ı, İ/i). Tokenizer'ın bedeli dil modellerinde maliyete yansır ✓ (13. haftaya köprü).
6. **Her şey tarayıcıda:** tokenizer eğitimi, sayım ve SVD, word2vec, arama, sınıflandırma. Daha büyük model Python'da
   bölümün kendi koduyla eğitilip gelir; tarayıcıdaki eğitim de aynı algoritmayı kullanır.
7. **Sekmeler:** Teori, Tokenizer (yeni), Gömme uzayı (yeni), Eğitim, İç yapı, Matematik, Kodlama, Alıştırma.
8. **İki oturuma bölünebilir:**
   - 1–4. kısımlar: metinden token'a.
   - 5–8. kısımlar: token'dan vektöre ve uzayı okumak.
9. **Dürüst mesaj:**
   - Derlemi bir dil modeli (Claude) yazdı. İstatistikleri gerçek Türkçeden farklı olabilir: kalıp ifadeler,
     tekrarlar, dar bir konu yelpazesi. Sitede bu açıkça söylenir.
   - Gömme, derlemin yazarı ne yazdıysa onu öğrenir; önyargı da buradan gelir.
   - Kodlama sekmesinde öğrenci aynı adımları kendi bulduğu gerçek bir metinle tekrarlar ve karşılaştırır.
10. **Ölçü:**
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

1. Metnin bilgisayarda nasıl tutulduğunu açıklar: Unicode, UTF-8, normalizasyon. Türkçe büyük-küçük harf
   dönüşümünün tuzağını bilir.
2. Kelime, harf ve alt-kelime tokenizasyonunu karşılaştırır: sözlük büyüklüğü, görülmemiş kelime (OOV) ve dizi
   uzunluğu arasındaki ödünleşim.
   - Zipf ve Heaps yasalarını derlem üzerinde gösterir.
   - Türkçenin eklemeli yapısının etkisini sayıyla gösterir.
3. BPE'yi küçük bir örnekte elle uygular, eğitir ve yeni bir kelimeyi parçalar. WordPiece, Unigram ve bayt düzeyi
   BPE'yi tanır.
4. Tokenizer seçiminin dil modellerindeki bedelini hesaplar: token sayısı, bağlam uzunluğu, ücret.
5. One-hot, kelime torbası ve TF-IDF vektörlerini hesaplar, kosinüs benzerliğiyle arama yapar ve sınırlarını
   açıklar.
6. Dağılım hipotezini açıklar; birlikte geçme matrisi, PMI ve SVD ile yoğun vektörler kurar.
7. Skip-gram'ı ve negatif örneklemeyi (word2vec) açıklar.
   - Gömme katmanının one-hot çarpı bir matris, yani 2. bölümdeki doğrusal katman olduğunu gösterir.
   - Bir güncelleme adımını elle yapar ve parametre sayısını hesaplar.
8. Gömme uzayını okur: kosinüs benzerliği, en yakın komşular, benzetmeler ve sınırları, boyut seçimi.
   - Uzayın eksenlerinin neden kendi başına anlam taşımadığını açıklar.
   - İki uzayı bir döndürmeyle (Procrustes) hizalar.
9. Statik gömmelerin sınırlarını tartışır: çok anlamlılık, önyargı, derlemin etkisi. Bağlama duyarlı gömmelere,
   yani dikkat ve Transformer'a neden ihtiyaç duyulduğunu açıklar.
10. Python'da derlemi okur, tokenizer eğitir (sıfırdan ve Hugging Face `tokenizers` ile), word2vec eğitir (PyTorch
    ile sıfırdan ve gensim ile), arama ve sınıflandırma yapar.

**Ön koşullar:**

- **Bölüm 2:** doğrusal katman, softmax, çapraz entropi, gradyan inişi.
- **Bölüm 4:** karışıklık matrisi (dal sınıflandırması için).
- **Bölüm 5:** dizi kavramı; taban değişimi ve özdeğerler (döndürme ile karşılaştırma için).
- **Doğrusal cebir:** iç çarpım ve kosinüs; SVD Matematik sekmesinde kısaca anlatılır.

## 2. Derlem

| Konu | Değer |
| --- | --- |
| Dallar | Yaklaşık 15 dal (aşağıda). Dallar dengeli, her dalda yaklaşık aynı miktarda metin |
| Türler | Her dalda: ders notu, sayılarla çözümlü örnek, saha ya da şantiye notu, deney ya da hesap raporu, terim açıklamaları, soru–cevap, vaka ya da tarihçe anlatısı. Her dal her türü kullanmak zorunda değil |
| Büyüklük | Ön denemede 3 dalda dal başına yaklaşık 10 bin kelime. Harita ve komşuların kalitesi ölçülür, gereken büyüklük kestirilir. Hedef 300–500 bin kelime ⟨ön denemeden sonra⟩ |
| Dil | Türkçe. Küçük bir İngilizce parça (§11, soru 3) |
| Biçim | Her belge bir Markdown dosyası. Başında dal, tür, başlık. Kök klasörde `corpus/<dal>/` altında; repo'ya girer (`data/` git'e girmediği için orada değil) |
| Yazan | Claude, alt ajanlarla: her dala bir ajan, ortak yazım kurallarıyla (aşağıda) |
| Denetim | Otomatik denetim ve her dal için ayrı bir ajanın teknik okuması (aşağıda); öğretim üyesi örnekleri okur |
| Lisans | Projenin kendi metni; repo'nun lisansıyla (MIT) dağıtılır. README'deki lisans tablosuna yazılır |
| Sitede | Derlemin sıkıştırılmış kopyası (yaklaşık 1–2 MB ⟨ölçülecek⟩), Python'da eğitilmiş gömmeler (örneğin 10 bin kelime × 100 boyut, 8 bitle yaklaşık 1 MB ⟨ölçülecek⟩), BPE tabloları |

**Önerilen dallar** (öğretim üyesinin saydıkları ilk dokuzun içinde; §11, soru 1):

1. Mekanik (statik ve mukavemet)
2. Yapı statiği
3. Betonarme
4. Çelik yapılar
5. Ahşap ve yığma yapılar
6. Yapı malzemesi ve beton teknolojisi
7. Hidrolik ve akışkanlar mekaniği
8. Ulaştırma ve trafik
9. Yapı işletmesi ve proje yönetimi
10. Zemin mekaniği ve geoteknik
11. Deprem mühendisliği ve yapı dinamiği
12. Su kaynakları ve hidroloji
13. Yol ve demiryolu üstyapısı
14. Yapı işlerinde iş sağlığı ve güvenliği
15. Ölçme bilgisi (geomatik)

**Yazım kuralları** (her ajan aynı kuralları alır; ön denemede sınanır):

- **Özgün metin:** kitaplardan, standartlardan (TS 500, Eurocode) ya da yönetmeliklerden alıntı ve yakın yeniden
  yazım yok.
- **Uydurma yok:** yönetmelik madde numarası, standarttaki sınır değer ve kişi adı yalnızca kesin biliniyorsa
  yazılır; emin olunmayan sayı yazılmaz. Çözümlü örneklerin sayıları kendi içinde tutarlı olur, birimler SI'dır.
- **Türkçe:** doğru Türkçe karakterler, yerleşik terimler (kolon, kiriş, döşeme, debi, savak…). İngilizce terim
  yalnızca parantez içinde ve az.
- **Üslup:** kalıp dolgu ifadeleri ("önemli bir rol oynar", "bu bağlamda") sınırlı; cümle yapısı ve uzunluğu
  değişken; türler gerçekten farklı sesle yazılır (saha notu kısa ve kuru, ders notu açıklayıcı).
- **Ortak kelimeler doğal kullanılır:** birden çok dalda farklı anlamda geçen kelimeler (yatak, akım, kesit, dalga,
  akma, tabaka, kanal, eğim) ve eşanlamlılar (kolon ve sütun, döşeme ve plak) zorlamadan geçer.
- **Formüller** düz metin olarak ve az; sayılar ve birimler bol (tokenizasyonda sayıların nasıl bölündüğü de
  gösterilecek).

**Otomatik denetim:** Türkçe karakter oranı, İngilizce kelime sızıntısı, yinelenen cümleler ve sık tekrarlanan
8'li kelime dizileri, belge ve dal uzunlukları, en sık ifadelerin listesi (dil modeli üslubunu yakalamak için).

**Teknik okuma:** her dalı, o dalı yazmamış ayrı bir ajan yanlış bilgi, uydurma sayı ve tutarsız örnek açısından
okur. Bulgular düzeltilir; şüpheli cümle düzeltilemiyorsa çıkarılır.

**Gerçek metinler:** sitede yok. Kodlama'nın son adımında öğrenci aynı işlemleri kendi bulduğu bir metinle
tekrarlar. Örneğin Vikipedi'nin inşaat maddeleri (CC BY-SA) ya da Resmî Gazete'de yayımlanmış bir yönetmelik
(FSEK 31. madde, (doğrulanacak)).

## 3. Sekmeler ve sayfa yapısı

| Sekme | İçerik |
| --- | --- |
| **Teori** | 8 kısım, her birinde bir demo (§4). |
| **Tokenizer** (yeni, `#tokenizer`) | Ayrıntısı tablonun altında. |
| **Gömme uzayı** (yeni, `#gomme-uzayi`) | Ayrıntısı tablonun altında. |
| **Eğitim** | Tarayıcıda canlı eğitim. Ayrıntısı tablonun altında. |
| **İç yapı** (`#ic-yapi`) | 5. bölümdeki gibi; ayrıntısı tablonun altında. |
| **Matematik** | 8 kısım (§5). |
| **Kodlama** | 14 adım, bölümün Python dosyasıyla (§6). |
| **Alıştırma** | Yaklaşık 30 soru (§7). |

**Tokenizer sekmesi:**

- **Kendi cümlen:** yazılan metin kelime, harf ve BPE ile (Türkçe ve İngilizce eğitilmiş iki BPE) renkli
  parçalara bölünür; token kimlikleri ve sayıları yan yana.
- **Sözlük büyüklüğü kaydırıcısı:** birleştirme sayısı değiştikçe kelime başına token sayısı ve sözlük büyüklüğü.
- **BPE'yi adım adım izlemek:** birleştirme tablosu oynatılır; "lar" ve "ları" kaçıncı adımda doğdu, görülür.
- **Türkçe harf düğmesi:** büyük-küçük harf dönüşümü Türkçe kurallarla ve kurallarsız.
- **Derlemin sayıları:** Zipf ve Heaps grafikleri; dal eklendikçe sözlüğün büyümesi; görülmemiş kelime oranı.

**Gömme uzayı sekmesi:**

- **Harita:** önceden eğitilmiş gömmelerin iki boyutlu görüntüsü (PCA), kelimeler dallarına göre renkli.
- **Bir kelime seç:** en yakın komşular ve kosinüs benzerlikleri; kelimenin dallara göre geçiş sayıları.
- **Benzetme kutusu:** a − b + c; sonucun güvenilirliği açıkça yazılır.
- **Anlamsal arama:** bir soru yazılır, derlemden en yakın paragraflar gelir; TF-IDF ve gömme sonuçları yan yana.
- **Çok anlamlı kelimeler:** yatak, akım, kesit… haritada nerede duruyor, komşuları hangi dallardan.

**Eğitim sekmesi:**

- **Ayarlar:** yöntem (sayım ve SVD ya da word2vec), dallar (derlemin bir kısmı), boyut, pencere, negatif örnek
  sayısı, epoch.
- **Canlı:** kayıp eğrisi; harita her epoch güncellenir; seçilen kelimenin komşuları değişir.
- **İkinci bir tohum:** aynı ayarlarla ikinci bir eğitim; "Döndürerek hizala" düğmesi iki haritayı Procrustes ile
  üst üste getirir ve komşulukların örtüşme oranını yazar.

**İç yapı sekmesi:**

- **Gömme katmanı:** one-hot vektör çarpı gömme matrisi = matristen bir satır seçmek.
- **Skip-gram'ın iki matrisi:** girdi ve çıktı gömmeleri; bir kelime çiftinin puanı.
- **Bir eğitim adımı sayılarla:** iç çarpım, sigmoid, gradyan, güncelleme; bir doğru çift ve k negatif çift.
- **BPE bir kelimeyi nasıl böler:** birleştirmeler sırasıyla uygulanır.

**Sözlük:** yeni bir "Metin" grubunda yaklaşık 20 terim:

- token, tokenizasyon, sözlük (vocabulary), görülmemiş kelime (OOV), derlem;
- BPE, WordPiece, Unigram, bayt düzeyi BPE;
- Zipf yasası, Heaps yasası;
- one-hot, kelime torbası, TF-IDF, kosinüs benzerliği;
- dağılım hipotezi, PMI, SVD, gömme, word2vec, negatif örnekleme, fastText, Procrustes, çok anlamlılık.

## 4. Teori (8 kısım)

### Bölüm A: metinden token'a (ilk oturum)

**1. Metin bir sayı dizisidir.**

- Bilgisayar harfleri sayı olarak tutar: Unicode kod noktaları, UTF-8 baytları. "ş" UTF-8'de iki bayttır.
- Normalizasyon: aynı harf iki biçimde yazılabilir (tek kod noktası ya da harf ve ayrı bir çengel).
- Türkçe büyük-küçük harf: çoğu programlama dilinin varsayılan dönüşümü "I"yı "i" yapar, Türkçede "ı" olmalı;
  "İ" de "i"ye dönmeyebilir. Arama ve sayım bundan bozulur.

*Demo:* bir kelime yazılır; kod noktaları, UTF-8 baytları ve iki türlü küçük harfe çevrilmiş hali görünür.

**2. Kelimeler ve sözlük.**

- Kelimeye bölmek: boşluk, noktalama, kesme işareti ("TBDY'ye", "C30/37").
- Sözlük ve Zipf yasası: birkaç kelime çok sık, kelimelerin çoğu çok seyrek.
- Heaps yasası: metin büyüdükçe sözlük büyümeye devam eder. Türkçede aynı içerik 2,3 kat fazla farklı kelime
  veriyor ✓ (ön kontrolde) ⟨derlemde ölçülecek⟩.
- Görülmemiş kelime: eğitimde hiç geçmemiş bir biçim ("kolonlarımızdakiler") sözlükte yoktur.

*Demo:* derlemde Zipf ve Heaps eğrileri; dallar eklendikçe sözlüğün büyümesi ve görülmemiş kelime oranı.

**3. Harften alt-kelimeye: BPE.**

- Harf tokenizasyonu: sözlük küçük, ama diziler uzun ve tek harf anlam taşımıyor.
- BPE: en sık yan yana gelen iki parçayı birleştir, tekrarla. Birleştirme tablosu yeni bir kelimeyi bölmeye de
  yeter. Kaynaklar: Gage 1994 (sıkıştırma), Sennrich, Haddow ve Birch 2016 (çeviri) (doğrulanacak).
- Türkçede BPE ekleri kendisi bulur ✓.
- Adlarıyla: WordPiece (BERT), Unigram ve SentencePiece (Kudo 2018), bayt düzeyi BPE (GPT-2) (doğrulanacak).

*Demo:* küçük bir derlemde BPE adım adım; birleştirme sayısı kaydırıcısıyla sözlük büyüklüğü ve kelime başına
token.

**4. Tokenizer'ın bedeli.**

- Aynı içerik Türkçe olarak kendi BPE'siyle kelime başına 1,58, İngilizce BPE'yle 3,70 token ✓.
- Dil modellerinde bağlam uzunluğu ve ücret token'la ölçülür: aynı soru Türkçede daha pahalı olabilir ve modelin
  penceresine daha az Türkçe metin sığar.
- Çok dilli tokenizer'lar bu farkı azaltmaya çalışır; 13. haftaya köprü.

*Demo:* aynı paragraf Türkçe ve İngilizce, iki tokenizer'la; token sayıları ve maliyet oranı.

### Bölüm B: token'dan vektöre (ikinci oturum)

**5. One-hot, kelime torbası ve TF-IDF.**

- One-hot: her kelime kendi ekseninde; her kelime çifti birbirine eşit uzaklıkta. "Kolon" ile "sütun" arasındaki
  yakınlık görünmez.
- Belgeyi kelime sayılarıyla temsil etmek; TF-IDF ağırlığı; kosinüs benzerliği.
- Kullanım: arama ve dal sınıflandırması (karışıklık matrisi, 4. bölüm). İyi çalışır, ama eşanlamlıları ve
  ilgili kelimeleri bağlayamaz.

*Demo:* derlemde TF-IDF ile arama; dal sınıflandırıcısının karışıklık matrisi ⟨ölçülecek⟩.

**6. Dağılım hipotezi ve sayım.**

- "Bir kelimeyi yanındaki kelimelerden tanırsın" (Firth 1957 (doğrulanacak)).
- Birlikte geçme matrisi (pencere içinde sayım); PMI ve pozitif PMI.
- SVD ile k boyuta indirmek: yoğun vektörler (LSA, Deerwester ve ark. 1990 (doğrulanacak)). Tekil değerlerin
  düşüşü boyut seçimine ipucu verir.

*Demo:* seçilen on kelimenin birlikte geçme ısı haritası; SVD ile iki boyutlu harita.

**7. Tahminle öğrenmek: word2vec.**

- Skip-gram: merkezdeki kelimeden komşularını tahmin et. Tam softmax pahalı; negatif örnekleme onun yerine "bu
  çift gerçek mi, rastgele mi?" diye sorar (Mikolov ve ark. 2013 (doğrulanacak)).
- Gömme katmanı one-hot çarpı bir matristir; 2. bölümün doğrusal katmanı. İki matris var: girdi ve çıktı
  gömmeleri.
- Sık kelimeleri seyreltme.
- Levy ve Goldberg 2014: negatif örneklemeli skip-gram, kaydırılmış bir PMI matrisini örtük olarak çarpanlarına
  ayırır (doğrulanacak). 6. ve 7. kısımlar aynı yere varır ⟨ölçülecek⟩.
- fastText: kelimeyi harf parçalarının toplamı olarak öğrenir; Türkçede görülmemiş biçimlere de vektör verir
  (Bojanowski ve ark. 2017 (doğrulanacak)).

*Demo:* canlı eğitim; harita her epoch'ta düzenlenir ⟨ölçülecek⟩.

**8. Gömme uzayını okumak.**

- Kosinüs benzerliği ve en yakın komşular; benzetmeler (a − b + c) ve neden her zaman çalışmadıkları.
- **Uzay nasıl belirlenir?**
  - Kayıp yalnızca kelime ve bağlam vektörlerinin iç çarpımlarına bağlıdır.
  - Bu yüzden eksenlerin kendi başına anlamı yoktur: iki tohum iki farklı harita verir, bir döndürme onları üst
    üste getirir ⟨ölçülecek⟩.
  - Aynısı 5. bölümde de vardı: gizli durumun tabanı serbestti, özdeğerler aynı kalıyordu.
- Boyut seçimi: az boyut ayrım yapamaz, çok boyut az veride ezberler ⟨ölçülecek⟩.
- Çok anlamlılık: "yatak" (akarsu yatağı, köprü yatağı, balast yatağı) tek bir vektöre sıkışır ⟨ölçülecek⟩.
  Bağlama göre değişen vektör gerekir: 7. ve 8. bölümler.
- Önyargı: gömme, derlemin yazarı ne yazdıysa onu öğrenir (Bolukbasi ve ark. 2016 (doğrulanacak)). Bizim derlemi
  de bir dil modeli yazdı.

*Demo:* komşular, benzetme kutusu, iki tohumun hizalanması, çok anlamlı kelimeler.

**Özet ve kendinizi sınayın:** önceki bölümlerdeki gibi dört soru ve katlanmış cevaplar.

## 5. Matematik (8 kısım)

1. **Gösterim ve boyutlar:** sözlük büyüklüğü V, boyut d, derlem uzunluğu N. Gömme matrisi E, V × d.
   - One-hot vektör çarpı E, E'nin bir satırıdır.
   - Skip-gram'ın parametre sayısı 2Vd. V = 10.000 ve d = 100 için 2.000.000.
2. **Zipf ve Heaps:** f(r) ∝ r^(−s) ve V(N) = K·N^β. Derlemde s ve β, log–log doğru uydurarak; Türkçe ve İngilizce
   parçalarda β ⟨ölçülecek⟩.
3. **BPE:** algoritma; küçük bir örnekte birleştirmeler elle; yeni bir kelimeyi bölme kuralı (birleştirme sırası).
4. **TF-IDF ve kosinüs:** tf, idf = log(N/df), normalizasyon; sayısal örnek.
5. **PMI ve SVD:** PMI(w, c) = log P(w, c) / (P(w) P(c)); pozitif PMI; M ≈ U_k Σ_k V_kᵀ; gömme U_k Σ_k^(1/2).
   Küçük bir sayısal örnek.
6. **Skip-gram ve negatif örnekleme:**
   - kayıp −log σ(u_o·v_c) − Σ_k log σ(−u_k·v_c);
   - gradyanlar;
   - negatif örnekler f(w)^(3/4) ile; seyreltme;
   - bir adım sayılarla.
7. **Sayım ile tahminin bağı:** optimumda u·v = PMI − log k (Levy ve Goldberg 2014 (doğrulanacak)).
8. **Uzayı okumak:**
   - kosinüs; benzetme (argmax cos(x, b − a + c));
   - kayıp W yerine W·A, C yerine C·A^(−ᵀ) ile değişmez; dönmeler bunun uzaklıkları ve açıları koruyan
     özel halidir;
   - Procrustes: iki uzayı hizalayan dönme, SVD ile tek adımda.

## 6. Kodlama (14 adım)

Kök klasöre bölümün Python dosyası gelir: `Embeddings_Corpus.py`, alt komutlarla (§11, soru 6). Derlem
`corpus/` klasöründen okunur. Adımlar:

1. **Ne yapacağız?** İş akışı: derlemi oku → tokenize et → say → ara ve sınıflandır → gömme eğit → uzayı oku.
2. **Ortamı hazırlamak:** "Bu dosyayı nasıl çalıştırırım?" kutusu; `pip install torch numpy scipy scikit-learn
   tokenizers gensim matplotlib`. GPU gerekmez ⟨ölçülecek: süre⟩.
3. **Derlemi okumak:** dosyalar, dal ve tür etiketleri; Türkçe küçük harf dönüşümü; kelimeye bölmek.
4. **Zipf ve Heaps:** sayılar ve log–log grafikler.
5. **BPE'yi sıfırdan yazmak.**
6. **Hugging Face `tokenizers`:** BPE ve WordPiece; sıfırdan yazdığımızla aynı birleştirmeleri veriyor mu.
7. **Tokenizer'ın bedeli:** Türkçe ve İngilizce parçalarda token sayıları.
8. **TF-IDF ile arama** (scikit-learn).
9. **Dal sınıflandırması:** lojistik regresyon, karışıklık matrisi.
10. **Birlikte geçme, PMI ve SVD** (NumPy ve SciPy).
11. **word2vec'i PyTorch'ta sıfırdan yazmak:** `nn.Embedding`, negatif örnekleme.
12. **gensim ile Word2Vec ve FastText:** görülmemiş Türkçe biçimler.
13. **Uzayı okumak:** komşular, benzetmeler, iki tohumun Procrustes ile hizalanması, iki boyutlu harita.
14. **Tam dosya ve alıştırmalar:**
    - kendi bulduğun gerçek bir metinle aynı adımlar;
    - boyut, pencere ve derlem büyüklüğü deneyleri;
    - kaza raporu sınıflandırması (11. hafta laboratuvarı) ★★;
    - fastText ile word2vec'i görülmemiş biçimlerde karşılaştırmak ★★★.

## 7. Alıştırma (yaklaşık 30 soru)

Kısımlar Teori'nin sırasında, sonda "Hepsi bir arada" ve "Eğitilmiş modelle deneyler" var. Önceki bölümlerdeki
gibi sayısal sorularda tipik yanlışlara özel geri bildirim verilir. Örnekler:

- "IŞIK" kelimesinin Türkçe kurallarla küçük hali; kuralsız dönüşüm ne verir?
- Verilen bir birleştirme tablosuyla "kolonlarda" hangi parçalara bölünür?
- Küçük bir derlemde BPE'nin ilk birleştirmesi hangi çift olur?
- Zipf: en sık kelime 10.000 kez geçiyorsa 10. sıradaki yaklaşık kaç kez geçer?
- TF-IDF ve kosinüs benzerliği hesabı.
- Sayılardan PMI.
- V = 10.000 ve d = 100 için skip-gram'ın parametre sayısı. Cevap 2.000.000 (tipik yanlış: yalnızca bir matrisi
  saymak, 1.000.000).
- Bir negatif örnekleme adımı: σ(u·v) ve gradyan.
- Döndürmeden sonra en yakın komşular değişir mi? (Hayır, kosinüsler korunur.)
- Gerçek modelle deneyler:
  - "yatak"ın en yakın beş komşusu hangi dallardan?
  - Türkçe BPE'de "ları" kaçıncı birleştirmede doğdu?
  - Bu paragraf iki tokenizer'da kaçar token tutuyor?

Bütün cevaplar birim testinde bölümün koduyla ve gerçek modellerle yeniden hesaplanır.

## 8. Motor ve testler

- `web/src/engines/text/` (TypeScript):
  - **metin:** Türkçe büyük-küçük harf, normalizasyon, kelimeye bölme, sayımlar, Zipf ve Heaps;
  - **BPE:** eğitim (artımlı çift sayımı, ön kontroldeki gibi) ve bölme; eşitlikte belirli bir kural, böylece
    Python'la aynı birleştirmeler;
  - **sayım yolu:** TF-IDF, kosinüs, arama; birlikte geçme, PMI, kesik SVD;
  - **word2vec:** tohumlu rastgele sayı üreteci, `Float32Array`, 5. bölümdeki gibi zaman dilimleriyle eğitim
    (`runSliced`), sayfa donmaz;
  - **okuma:** PCA ile iki boyut, Procrustes, benzetme, lojistik regresyon (dal sınıflandırması).
- **Birim testleri:**
  - BPE, Python'daki eşiyle aynı birleştirmeleri verir (fikstür);
  - word2vec gradyanı sonlu farklarla; tohumlu küçük bir eğitim Python'daki eşiyle aynı vektörleri verir;
  - TF-IDF scikit-learn'le, SVD ve Procrustes NumPy'la aynı;
  - Alıştırma'daki cevaplar.
- **e2e:** Tokenizer, Gömme uzayı, Eğitim ve İç yapı sekmeleri, 8 tarayıcı profili. TF.js ve WebGL yok; CI'daki
  WebGL'siz Firefox'ta da aynı çalışır.
- **Dışa aktarma:** `web/tools/export_text_assets.py` derlemi (sıkıştırılmış), Python'da eğitilmiş gömmeleri, BPE
  tablolarını ve test fikstürlerini yazar.

## 9. İş sırası

| Aşama | İş | Çıktı |
| --- | --- | --- |
| 0 | Ön deneme: 3 dalda yaklaşık 30 bin kelimelik pilot derlem; yazım kurallarının sınanması; otomatik denetim; BPE, sayım ve SVD, word2vec; harita ve komşuların kalitesi; gereken derlem büyüklüğü; tarayıcıda hız (Chromium, CPU'da Firefox, telefon profili) | ölçümler, kesinleşmiş yazım kuralları ve derlem büyüklüğü |
| 1 | Derlemin tamamı: yaklaşık 15 dal, alt ajanlarla; otomatik denetim ve teknik okuma; öğretim üyesine örnek belgeler | `corpus/` |
| 2 | `engines/text/` ve `Embeddings_Corpus.py`; birim testleri; dışa aktarma | motor ve testler |
| 3 | Bölüm iskeleti; Tokenizer, Gömme uzayı ve Eğitim sekmeleri; Dikkat 7., Transformer 8. bölüm olur | çalışan sayfa |
| 4 | Teori: 8 kısım ve demolar; sözlük terimleri | 8 kısım, 8 demo |
| 5 | Matematik ve İç yapı | 8 kısım |
| 6 | Kodlama | 14 adım, gerçek terminal çıktıları |
| 7 | Alıştırma ve testleri | yaklaşık 30 soru |
| 8 | İnceleme: 8 tarayıcı profili, telefon, iki dil, erişilebilirlik; `reviews/9_…` dosyası | bulgular ve düzeltmeler |
| 9 | Sürüm 1.8.0, siz isteyince | |

Her aşama ayrı bir commit; her aşamanın sonunda size gösteririm. 0. aşamanın sonunda pilot derlemden örnek
belgeleri de okumanız için getiririm: yazım kuralları ondan sonra kesinleşir.

## 10. Riskler

| Risk | Yapılacak |
| --- | --- |
| Derlem küçük kalır, gömmeler gürültülü çıkar. | Ön denemede büyüklük–kalite ilişkisi ölçülür; gerekirse derlem büyütülür, en az geçiş sayısı yükseltilir ya da boyut küçültülür. |
| Yapay metnin istatistikleri gerçek Türkçeden farklıdır: kalıp ifadeler, tekrarlar, dil modeli üslubu. | Yazım kuralları, farklı türler, otomatik tekrar denetimi. Sitede açıkça söylenir; Kodlama'da gerçek bir metinle karşılaştırma. |
| Metinde teknik yanlış olur. | Her dal ayrı bir ajanca okunur; şüpheli sayı ve standart atfı çıkarılır; öğretim üyesi örnekleri okur. |
| Benzetmeler (a − b + c) küçük derlemde çalışmaz. | Ölçülür. Çalışmazsa Teori bunu dürüstçe gösterir (büyük derlem ister); harita ve komşular öne çıkar. |
| Türkçe biçimlerin çokluğu yüzünden kelime düzeyinde eğitilen gömmeler seyrek kalır. | Ön denemede kelime, BPE token'ı ve fastText'teki gibi harf parçalarıyla eğitim karşılaştırılır; site en iyisini kullanır. |
| Tarayıcıda eğitim yavaş kalır (telefon, Firefox). | Varsayılan: birkaç dal ve 32–50 boyut. Önceden eğitilmiş gömmeler her zaman hazır. |

## 11. Açık sorular

Kapandı (2026-12-04): öğretim üyesi kararları bana bıraktı. Önerilerin hepsi karar oldu (yukarıdaki "Kararlar",
3–9). Sorular kayıt için duruyor.

1. **Dallar:** §2'deki 15 dal uygun mu? Önerim bu liste. Eklenebilecekler: çevre mühendisliği, kıyı ve liman,
   köprüler ve tüneller, yapı fiziği. Dal sayısı artarsa dal başına metin azalır ya da derlem büyür.
2. **Derlemin büyüklüğü ve yazımı:** 300–500 bin kelime, yaklaşık 15 alt ajanla, her biri bir dal (yaklaşık
   25–35 bin kelime). Büyük bir yazım işi: önce 0. aşamada 30 bin kelimelik pilot, sonra gereken büyüklük ölçüme
   göre.
3. **İngilizce parça:**
   - Öneri: her daldan bir iki Türkçe belgenin İngilizce çevirisi de yazılır (derlemin yaklaşık %10'u). Aynı
     içeriğin iki dildeki token sayısını karşılaştıran demo ve sitenin İngilizce sürümü için yeterli.
   - İsterseniz derlemin tamamı İngilizceye de yazılır. O zaman iki dilin uzayları bir döndürmeyle hizalanır
     ("kiriş" → "beam") ve 7. bölümde çeviri için hazır paralel metin olur; ama yazım işi iki katına çıkar.
4. **Derlemin yazarı:** metni Claude yazar, sitede bu söylenir. Siz ya da öğrenciler sonradan belge ekleyebilir;
   eklenen belgeler aynı denetimden geçer.
5. **Sınıflandırma:** öneri: bölümde dal sınıflandırması; OSHA kaza raporları Kodlama'da ★★ alıştırma, öğrencinin
   kendi indireceği veriyle (lisansı (doğrulanacak)).
6. **Python dosyası ve klasör:** öneri: tek dosya `Embeddings_Corpus.py`, alt komutlar `stats`, `bpe`, `tfidf`,
   `classify`, `ppmi`, `train`, `neighbors`, `align`, `export`. Derlem kök klasörde `corpus/`.
7. **Ders haftası:** öneri: bölüm 11. haftanın etkileşimli sayfası olur.
