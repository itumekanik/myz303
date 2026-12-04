# Dal: Yapı statiği (`yapi-statigi`)

Klasör: `corpus/yapi-statigi/`. Toplam hedef yaklaşık 20.200 kelime (Türkçe) ve iki İngilizce çeviri.

## Konu yelpazesi

Hepsini işlemek zorunda değilsin; belgelere dağıt ve derinlemesine yaz. Gerilme, şekil değiştirme ve burkulma
mekanik dalında; çelik, ahşap ve betonarme elemanların boyutlandırılması kendi dallarında. Onlara yalnızca kısa
değin.

- Yapı sistemleri ve modelleme: kiriş, konsol, çerçeve, kafes, kemer, kablo; mesnetler (kayıcı mesnet, sabit
  mafsallı mesnet, ankastre mesnet); rijit ve mafsallı düğümler; yükler (sabit ve hareketli yük, kar, rüzgâr) ve yük
  yolu.
- İzostatik ve hiperstatik sistemler: denge denklemleri, hiperstatiklik derecesi, sistemin kararlılığı (oynak
  sistemler).
- Kafes sistemler: düğüm noktası yöntemi, kesim (Ritter) yöntemi, sıfır çubuklar, üst ve alt başlık, dikmeler ve
  diyagonaller.
- Kesit tesirleri: normal kuvvet, kesme kuvveti ve eğilme momenti diyagramları; yük, kesme kuvveti ve moment
  arasındaki bağıntılar; çerçevelerde diyagramlar.
- Kemerler ve kablolar: üç mafsallı kemer, kemer ekseni ve basınç çizgisi, kablonun asılış biçimi, yatay kuvvet ile
  kablonun sarkması arasındaki ilişki.
- Etki çizgileri: hareketli yük (köprüde taşıt), etki çizgisinin çizilmesi ve kullanılması, Müller-Breslau ilkesi.
- Yer değiştirmeler: virtüel iş ilkesi, birim yük yöntemi, Maxwell karşıtlık teoremi.
- Hiperstatik sistemlerin çözümü: kuvvet yöntemi (uygunluk denklemleri), açı yöntemi, Cross yöntemi, rijitlik
  matrisi ve bilgisayar programları; modelleme hataları ve sonuçların elle kontrolü.
- Sıcaklık değişiminin ve mesnet çökmesinin hiperstatik sistemlerdeki etkisi.

Ortak kelimeler bu dalda doğal anlamlarıyla: kesit (kesit tesirleri), yük, mesnet, düğüm, eğim (dönme), başlık
(kafesin üst ve alt başlığı), kapasite.

## Benzetme ilişkileri

Kuralların 9. bölümüne bak. Bu dalın çiftleri:

- **izostatik – denge** ve **hiperstatik – uygunluk:** izostatik sistem yalnızca denge denklemleriyle çözülür;
  hiperstatik sistem ayrıca uygunluk (süreklilik) koşulları ister.
- **kablo – çekme** ve **kemer – basınç:** kablo yalnızca çekme taşır; ekseni iyi seçilmiş bir kemer çoğunlukla
  basınç taşır.
- **kuvvet – öteleme** ve **moment – dönme:** birim kuvvet ötelemeyi, birim moment dönmeyi verir; ankastre mesnet
  ötelemeyi ve dönmeyi tutar, mafsallı mesnet yalnızca ötelemeyi.
- **kiriş – eğilme** ve **kolon – eksenel:** kiriş çoğunlukla eğilmeyle, kolon ve kafes çubuğu eksenel kuvvetle
  çalışır.
- **eğilme – moment** ve **kesme – kuvvet:** eğilme momenti ve kesme kuvveti diyagramları.

## Belgeler

| Dosya | Tür | Konu | Hedef |
| --- | --- | --- | --- |
| 01 | ders-notu | Yapı sistemleri, mesnetler ve yük yolu; izostatik ve hiperstatik sistemler | 2.000 |
| 02 | ders-notu | Kesit tesirleri ve kafes sistemler | 2.000 |
| 03 | ders-notu | Kemerler, kablolar ve etki çizgileri | 2.000 |
| 04 | ders-notu | Yer değiştirmeler ve hiperstatik sistemlerin çözümü: virtüel iş, kuvvet yöntemi, açı yöntemi, Cross yöntemi, rijitlik matrisi | 1.800 |
| 05 | cozumlu-ornek | 3 problem: basit kiriş ve konsolda mesnet tepkileri ve diyagramlar, bir portal çerçevenin moment diyagramı | 1.500 |
| 06 | cozumlu-ornek | 3 problem: kafeste çubuk kuvvetleri (düğüm noktası ve kesim yöntemi), üç mafsallı kemer, kablo | 1.500 |
| 07 | cozumlu-ornek | 3 problem: birim yük yöntemiyle sehim ve dönme, kuvvet yöntemiyle iki açıklıklı sürekli kiriş, etki çizgisiyle en büyük moment | 1.500 |
| 08 | saha-notu | Bir proje bürosunda iki haftalık hesap günlüğü: bir okul binasının modeli, elle kontroller, programın uyarıları, mimarla görüşme | 1.000 |
| 09 | saha-notu | Bir yaya köprüsünün yükleme deneyinde ölçüm ekibinin notları: yük kademeleri, okumalar, sıcaklık, aksaklıklar | 900 |
| 10 | rapor | Kat ilavesi istenen mevcut bir binanın statik değerlendirme raporu: yükler, model, sonuçlar, öneriler | 1.300 |
| 11 | terimler | 18–22 terim: mesnet, ankastre mesnet, mafsal, hiperstatiklik derecesi, oynak sistem, kesit tesiri, kafes, sıfır çubuk, basınç çizgisi, etki çizgisi, virtüel iş, birim yük yöntemi, uygunluk denklemi, rijitlik, dağıtma katsayısı, taşıma katsayısı, rijitlik matrisi, yük yolu… | 1.500 |
| 12 | soru-cevap | Öğrenci soruları: hiperstatik yapı neden daha güvenli olabilir, sıcaklık değişimi izostatik yapıda neden kesit tesiri doğurmaz, mesnet çökmesi neden moment doğurur, bilgisayar varken neden elle hesap… | 1.100 |
| 13 | soru-cevap | Öğrenci soruları: kemer neden eğri, kablo neden sarkar, kafeste neden üçgen, sıfır çubuk neden kaldırılmaz… | 900 |
| 14 | vaka | Bir bilgisayar modelinde mesnet hatası: ankastre sanılan bir bağlantı, elle kontrolde fark edilen moment farkı, düzeltme | 1.200 |

İngilizce: `en/` altında 14'ün ve 12'nin çevirisi.
