# Dal: Mekanik (`mekanik`)

Klasör: `corpus/mekanik/`. Toplam hedef yaklaşık 20.400 kelime (Türkçe) ve iki İngilizce çeviri.

## Konu yelpazesi

Hepsini işlemek zorunda değilsin; belgelere dağıt ve derinlemesine yaz. Bu dal statik ve mukavemettir. Kafes,
çerçeve ve hiperstatik sistemlerin çözümü yapı statiği dalında; çelik, ahşap ve beton elemanların tasarımı kendi
dallarında. Onlara yalnızca kısa değin.

- Statik: kuvvet ve moment, kuvvet çifti, bileşke, serbest cisim diyagramı, denge denklemleri, mesnet tepkileri,
  sürtünme (statik ve kinetik sürtünme katsayısı, eğik düzlem, kama), ağırlık merkezi, alan atalet momenti, Steiner
  teoremi.
- Gerilme ve şekil değiştirme: normal ve kayma gerilmesi, birim uzama, Hooke yasası, elastisite modülü, Poisson
  oranı, çekme deneyi ve gerilme–şekil değiştirme eğrisi (orantılı sınır, akma, pekleşme, boyun verme, kopma), sünek
  ve gevrek malzemeler, güvenlik katsayısı, gerilme yığılması.
- Eksenel yüklü çubuklar: uzama ve kısalma, sıcaklık etkisi.
- Burulma: dairesel kesitli miller, kayma gerilmesi, burulma açısı, içi boş miller.
- Eğilme: eğilme gerilmesi (σ = M·y/I), tarafsız eksen, kesit modülü, I kesitin verimi, kirişte kayma gerilmesinin
  dağılışı.
- Bileşik gerilmeler: Mohr dairesi, asal gerilmeler, en büyük kayma gerilmesi.
- Sehim: elastik eğri, basit ve konsol kirişlerde sehim ve dönme açısı.
- Burkulma: Euler kritik yükü, burkulma boyu, mesnet koşullarının etkisi, narinlik.
- Mukavemet laboratuvarı: deney makineleri, numune hazırlama, ölçüm (uzama ölçer, şekil değiştirme ölçer pulu).

Ortak kelimeler bu dalda doğal anlamlarıyla: akma (malzemenin akması), kesit (kesit alanı, kesit modülü), yük,
basınç, gerilme, eğim (elastik eğrinin eğimi), moment.

## Benzetme ilişkileri

Kuralların 9. bölümüne bak. Bu dalın çiftleri:

- **çekme – uzama** ve **basınç – kısalma:** çekilen çubuk uzar, basılan çubuk kısalır.
- **eğilme – moment** ve **kesme – kuvvet:** eğilme momenti ve kesme kuvveti; kesitte eğilme gerilmesini moment,
  kayma gerilmesini kesme kuvveti doğurur.
- **kuvvet – öteleme** ve **moment – dönme:** kuvvet cismi öteler, moment döndürür; dengede ikisinin de bileşkesi
  sıfırdır.
- **gerilme – MPa** ve **kuvvet – kN:** gerilme MPa ile, kuvvet kN ile verilir; hesaplarda ve deney sonuçlarında
  doğal olarak geçer.
- **kiriş – sehim** ve **kolon – burkulma:** kirişte sehim, kolonda ve basınç çubuğunda burkulma kontrol edilir.
- **çelik – sünek** ve **beton – gevrek:** çekme deneyinde çelik sünek davranır; beton, dökme demir ve cam gevrek
  davranır.

## Belgeler

| Dosya | Tür | Konu | Hedef |
| --- | --- | --- | --- |
| 01 | ders-notu | Kuvvet, moment ve denge: serbest cisim diyagramı, mesnet tepkileri, sürtünme | 2.000 |
| 02 | ders-notu | Gerilme ve şekil değiştirme: çekme deneyi, Hooke yasası, sünek ve gevrek davranış, eksenel yüklü çubuklar | 2.000 |
| 03 | ders-notu | Kirişlerde eğilme ve kayma gerilmeleri, sehim | 2.000 |
| 04 | ders-notu | Burulma, Mohr dairesi ve kolonlarda burkulma | 1.800 |
| 05 | cozumlu-ornek | 3–4 problem: mesnet tepkileri, sürtünmeli eğik düzlem, ağırlık merkezi ve atalet momenti, eksenel çubukta uzama ve sıcaklık etkisi | 1.800 |
| 06 | cozumlu-ornek | 3–4 problem: kirişte eğilme ve kayma gerilmesi, konsolda sehim, milde burulma, Euler burkulma yükü | 1.800 |
| 07 | saha-notu | Mukavemet laboratuvarında bir dönemin defteri: deneyler, numuneler, makine arızası, öğrenci grupları | 1.000 |
| 08 | saha-notu | Bir şantiyede ağır bir makine parçasının vinçle kaldırılması: ağırlık merkezi, sapan açıları, halat kuvvetleri, rüzgâr | 900 |
| 09 | rapor | Çelik ve alüminyum numunelerde çekme deneyi raporu: elastisite modülü, akma dayanımı, çekme dayanımı, kopma uzaması | 1.200 |
| 10 | rapor | Basit mesnetli kirişlerde sehim deneyi raporu: ölçülen ve hesaplanan sehimler, farkın nedenleri | 1.200 |
| 11 | terimler | 18–22 terim: kuvvet çifti, serbest cisim diyagramı, sürtünme katsayısı, ağırlık merkezi, atalet momenti, birim şekil değiştirme, elastisite modülü, Poisson oranı, akma dayanımı, pekleşme, boyun verme, süneklik, tarafsız eksen, kesit modülü, asal gerilme, burulma açısı, sehim, narinlik, kritik yük, güvenlik katsayısı… | 1.500 |
| 12 | soru-cevap | Öğrenci soruları (mukavemet): kirişlerde neden I kesit, kayma gerilmesi neden tarafsız eksende en büyük, kısa kolon neden burkulmaz, çatlak neden köşeden başlar… | 1.100 |
| 13 | soru-cevap | Öğrenci soruları (statik): moment için nokta seçmek neden serbest, sürtünme neden temas alanına bağlı değil, kuvvet çifti neden her noktaya göre aynı momenti verir… | 900 |
| 14 | vaka | Bir döşeme kalıbının altındaki dikmelerin burkulması: eksik çaprazlar, burkulma boyu, inceleme ve önlemler | 1.200 |

İngilizce: `en/` altında 14'ün ve 12'nin çevirisi.
