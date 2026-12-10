# Dal: Hidrolik ve akışkanlar mekaniği (`hidrolik`)

Klasör: `corpus/hidrolik/`. Toplam hedef yaklaşık 10.800 kelime (Türkçe) ve bir İngilizce çeviri.

## Konu yelpazesi

Hepsini işlemek zorunda değilsin; belgelere dağıt ve derinlemesine yaz.

- Akışkan özellikleri: yoğunluk, özgül ağırlık, viskozite, yüzey gerilimi, sıkışabilirlik.
- Hidrostatik: basınç dağılımı, manometreler, düzlem ve eğri yüzeylere etkiyen kuvvetler (kapaklar), kaldırma
  kuvveti, yüzme dengesi.
- Süreklilik ve enerji: debi, ortalama hız, Bernoulli denklemi, enerji çizgisi, hidrolik eğim çizgisi,
  piyezometrik yük.
- Boru akımı: laminer ve türbülanslı akım, Reynolds sayısı, Darcy–Weisbach, sürtünme katsayısı, Moody diyagramı,
  yersel kayıplar, seri ve paralel borular, şebekeler, pompalar ve pompa karakteristiği, kavitasyon, su darbesi.
- Açık kanal akımı: düzenli akım, Manning denklemi, hidrolik yarıçap, özgül enerji, kritik derinlik, Froude sayısı,
  nehir ve sel rejimi, hidrolik sıçrama, savaklar ve kapaklar, kanal kesitinin boyutlandırılması.
- Akarsu hidroliği: akarsu yatağı, taşkın yatağı, köprü ayağı çevresinde oyulma, sediment taşınımı (kısa), menfez.
- Ölçümler: savak kalibrasyonu, ventürimetre, pitot tüpü, akım ölçümü.

Ortak kelimeler bu dalda doğal anlamlarıyla: akım (boru akımı, kanal akımı), kesit (kanal kesiti, ıslak kesit),
yük (enerji yükü, basınç yükü, hız yükü), yatak (akarsu yatağı, taşkın yatağı), dalga (yüzey dalgası, su darbesi,
taşkın dalgası), yoğunluk, hız, eğim (taban eğimi, enerji çizgisinin eğimi), kapasite (menfez kapasitesi), basınç,
kanal.

## Belgeler

| Dosya | Tür | Konu | Hedef |
| --- | --- | --- | --- |
| 01 | ders-notu | Borularda akım ve enerji kayıpları | 2.000 |
| 02 | ders-notu | Açık kanal akımı: Manning denklemi, kritik derinlik, hidrolik sıçrama | 2.000 |
| 03 | cozumlu-ornek | 3–4 problem: ventürimetreyle debi, Darcy–Weisbach ile boru yük kaybı, Manning ile trapez kanal debisi, kritik derinlik ve Froude sayısı | 1.800 |
| 04 | saha-notu | Bir taşkından sonra dere boyunca saha gözlem notları: su izleri, yatak erozyonu, köprü ayağında oyulma, menfezde sediment, akım ölçümü | 1.000 |
| 05 | rapor | Laboratuvar deney raporu: üçgen savağın kalibrasyonu ya da bir boruda sürtünme kayıpları | 1.200 |
| 06 | terimler | 12–16 terim: debi, hidrolik yarıçap, ıslak çevre, kritik derinlik, Froude sayısı, Reynolds sayısı, hidrolik sıçrama, savak, piyezometrik çizgi, kavitasyon, su darbesi, oyulma, menfez, taşkın yatağı… | 1.000 |
| 07 | soru-cevap | Öğrenci soruları: neden borularda türbülans çoğunlukla kaçınılmaz, kritik derinlik neden önemli, hidrolik sıçrama nerede işe yarar… | 800 |
| 08 | vaka | Şehir içinde bir derenin sağanakta taşması: menfezin kesiti, sediment, kapasite hesabı ve çözüm | 1.000 |

İngilizce: `en/` altında 08'in çevirisi.

## 1. aşama: büyütme (2026-12-10)

Dal, 01–08'e altı yeni belgeyle (09–14) yaklaşık 19.100 kelimeye büyüyor. Mevcut sekiz belgeyi oku ama değiştirme;
orada anlatılanı (boru akımı ve kayıplar, açık kanal akımı, taşkın sonrası dere, üçgen savak kalibrasyonu, menfez
taşkını) yeniden anlatma, gerekirse bir cümleyle an. Yeni belgeler özellikle hidrostatiği, pompaları ve su darbesini,
hidrolik sıçramayı işlesin. Su kaynakları ve hidroloji ayrı bir dal.

Benzetme ilişkileri (kuralların 9. bölümü; çiftler dalın bütün belgelerinde, 01–14, sayılır):

- **boru – darcy** ve **kanal – manning:** boruda kayıp Darcy–Weisbach, kanalda akım Manning denklemiyle hesaplanır.
- **boru – reynolds** ve **kanal – froude:** boru akımının rejimini Reynolds sayısı, kanal akımınınkini Froude sayısı
  belirler.
- **laminer – türbülanslı** ve **nehir – sel:** boru akımında laminer ve türbülanslı rejim, kanal akımında nehir ve
  sel rejimi.
- **pompa – kavitasyon** ve **basınç – derinlik:** pompada düşük basınç kavitasyona yol açar; durgun suda basınç
  derinlikle artar.

| Dosya | Tür | Konu | Hedef |
| --- | --- | --- | --- |
| 09 | ders-notu | Hidrostatik: basınç dağılımı, manometreler, kapaklara etkiyen kuvvetler, kaldırma kuvveti ve yüzme dengesi | 2.000 |
| 10 | ders-notu | Pompalar ve boru şebekeleri: pompa karakteristiği ve işletme noktası, seri ve paralel pompalar, kavitasyon, su darbesi, şebeke hesabının mantığı | 2.000 |
| 11 | cozumlu-ornek | 3 problem: dikdörtgen bir kapağa etkiyen hidrostatik kuvvet ve etki noktası, bir pompanın işletme noktası, hidrolik sıçramada eşlenik derinlik ve enerji kaybı | 1.800 |
| 12 | saha-notu | Bir terfi merkezinde işletme günleri: pompa değişimi, kavitasyon sesi, ani vana kapanmasında su darbesi, basınç okumaları | 900 |
| 13 | rapor | Laboratuvar deney raporu: kanalda hidrolik sıçrama, eşlenik derinlikler, enerji kaybı, kuramla karşılaştırma | 1.200 |
| 14 | soru-cevap | Öğrenci soruları: çelik gemi neden batmaz, baraj kapağı neden altta daha güçlü yapılır, pompa neden kavitasyon yapar, musluk hızlı kapanınca boru neden vurur… | 1.000 |

İngilizce: `en/` altında 14'ün çevirisi de.
