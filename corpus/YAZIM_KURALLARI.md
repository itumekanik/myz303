# Derlem yazım kuralları (pilot, 2026-12-04)

Bu metinler, inşaat mühendisliği öğrencileri için bir öğretim sitesinin "Tokenizasyon ve gömmeler" bölümünde
**derlem** olarak kullanılacak. Site, metinlerden tokenizer (BPE) ve kelime gömmeleri (word2vec) eğitecek:
kelimelerin hangi kelimelerle birlikte geçtiğini sayacak. Öğrenciler metinleri okuyabilir de. Bu yüzden metin hem
doğru ve okunabilir hem de doğal Türkçe olmalı. Sitede, metni bir dil modelinin yazdığı açıkça söylenecek.

## 1. Dil

- Doğal, akıcı, doğru Türkçe. Türkçe harfler doğru: ç, ğ, ı, İ, ö, ş, ü. Büyük harfli "İ" ve "I" doğru yerde.
- İnşaat mühendisliğinde yerleşik Türkçe terimler: kolon, kiriş, döşeme, donatı, paspayı, etriye, debi, savak,
  menfez, kavşak, şerit, dever… İngilizce terim gerekirse yalnızca parantez içinde ve seyrek.
- Terimleri doğal bağlamlarında ve farklı çekim ekleriyle kullan: kolon, kolonlar, kolonun, kolonların, kolondaki,
  kolonlarda, kolonlara… Aynı terimin hep aynı kalıpta geçmesinden kaçın.
- Sayılar Türkçe yazımla: ondalık için virgül (2,5 m), binlik için nokta (12.500 taşıt). Birimler SI: kN, kN·m,
  MPa, mm, cm², m³/s, km/sa. Formüller düz metinle ve az: "M = q·L²/8" gibi. LaTeX yok.

## 2. Özgünlük ve doğruluk

- Hiçbir kitaptan, ders notundan, standarttan (TS 500, Eurocode, TBDY 2018, şartnameler) ya da web sayfasından
  alıntı yapma, yakın yeniden yazma yapma. Kendi cümlelerinle anlat. İnternette arama yapma; bildiğinle yaz.
- **Uydurma yok.** Yönetmelik ve standart madde numarası, standartlardaki sınır değerler, gerçek kişi, firma,
  proje ve olay ayrıntısı yalnızca kesin biliyorsan yazılır. Emin değilsen genel söyle: "yönetmelikler en az
  donatı için bir alt sınır verir". Kurgusal metinlerde (saha notu, vaka) gerçek kişi ve firma adı yok; yer adları
  genel: "bir ilçede", "kuzey girişindeki kavşak", "dere üzerindeki menfez".
- Çözümlü örneklerde sayılar kendi içinde tutarlı ve doğru hesaplanmış olsun. Her ara sonucu yaz; birimleri taşı.
  Hesabı bitirince bir kez daha kontrol et.

## 3. Türler ve ses

Her tür kendi sesiyle yazılsın; okuyan, hangi türü okuduğunu ilk paragraftan anlasın.

- **ders-notu:** açıklayıcı; tanım, neden, nasıl, küçük örnek. Uzun ve kısa cümleler karışık. Ara başlıklar (##).
- **cozumlu-ornek:** her problem "Verilenler", "İstenen", "Çözüm" düzeninde; adım adım hesap, sayılar ve birimler;
  sonunda kısa bir yorum (sonuç ne anlama geliyor).
- **saha-notu:** kısa, kuru, tarihli girişler; yarım cümleler, saha kısaltmaları ("C30 döküldü, slump 18 cm,
  6 küp alındı"). Kişisel gözlemler, aksaklıklar, hava durumu.
- **rapor:** resmi dil, edilgen çatı ("numuneler hazırlanmıştır"), bölümler: amaç, yöntem, sonuçlar,
  değerlendirme. Tablo yerine düz metin listeleri.
- **terimler:** sözlük maddeleri. Her terim kalın yazılmış bir başlık satırı ve 3–6 cümlelik açıklama.
- **soru-cevap:** öğrencilerin soruları ve hocanın cevapları. Konuşma diline daha yakın, "neden" ağırlıklı.
- **vaka:** bir sorunun nasıl fark edildiği, incelendiği ve çözüldüğü. Kurgusal ama gerçekçi; anlatı akışı.

## 4. Kaçınılacaklar

- Dolgu kalıpları: "önemli bir rol oynar", "büyük önem taşır", "kritik öneme sahiptir", "hayati önem", "bu
  bağlamda", "unutulmamalıdır ki", "göz önünde bulundurulmalıdır", "bir diğer önemli nokta", "özetlemek
  gerekirse", "sonuç olarak" (her bölüm sonunda), "günümüzde", "çok yönlü". Her biri bütün dal metninde en çok
  bir iki kez.
- Her paragrafı aynı kalıpla açmak ya da bitirmek; her bölümü bir özetle kapatmak.
- Yinelenen paragraflar, aynı örneğin iki belgede tekrar anlatılması.
- Tablo, kod bloğu, resim, bağlantı. Madde işaretleri az; metin çoğunlukla paragraf.
- Başka dalların konusuna uzun uzun girmek. Kısa değinmeler doğal ve serbest.

## 5. Ortak kelimeler

Bazı kelimeler birden çok dalda farklı anlamda geçer: kesit, akım, yük, yatak, dalga, yoğunluk, kapasite, eğim,
hız, basınç, kanal, tabaka, akma. Kendi dalının anlamında, zorlamadan ve doğal sıklıkta kullan. Örneğin
hidrolikte "yük" enerji yüküdür, betonarmede taşınan kuvvettir; trafikte "akım" taşıt akımıdır, hidrolikte su
akımıdır. Bu kelimeleri sırf geçsin diye metne sokma.

## 6. Biçim

- Her belge ayrı bir dosya: `NN-tur-kisa-baslik.md`. Dosya adı ASCII, küçük harf, tire ile (`01-ders-notu-egilme.md`).
- Dosyanın başında şu blok:

  ```yaml
  ---
  dal: <dal kısaltması>
  tur: <tür>
  baslik: <Türkçe başlık>
  dil: tr
  ---
  ```

- Sonra bir `#` başlık ve metin. Ara başlıklar `##`.
- İngilizce çeviriler `en/` alt klasöründe aynı dosya adıyla; blokta `dil: en` ve `kaynak: <Türkçe dosyanın adı>`.
  Çeviri doğal İngilizce olsun, kelimesi kelimesine değil; terimler İngilizcedeki yerleşik karşılıklarıyla.

## 7. Bitirmeden önce

- Kelime sayılarını ölç (`wc -w`); hedeflerin ±%15'i içinde olsun.
- Türkçe harfleri, hesapları ve dolgu kalıplarını gözden geçir.
- Emin olamadığın bir bilgi kaldıysa çıkar ya da genel söyle; raporunda listele.

## 8. Pilottan dersler (2026-12-04)

İlk iki dalın teknik okumasında en sık çıkanlar:

- **Aynı şeyi iki kez anlatma.** Terimler belgesi ders notundaki tanım cümlesini kopyalamaz, terimi başka bir
  açıdan anlatır. Vaka ile saha notu farklı olaylardır. Bir açıklama (örneğin bir hatanın nedeni) tek bir belgede
  tam anlatılır, ötekilerde en çok bir cümleyle anılır.
- **Nakarat yok.** "Eski binalarda sık…" gibi bir kalıp ya da "… budur." gibi bir kapanış bütün dalda en çok bir
  iki kez.
- **Kesin fizik.** "Sürtünme yoktur" yerine "ihmal edilecek kadar küçüktür"; enerji yok olmaz, ısıya dönüşür;
  bir oran bir koşula bağlıysa (örneğin Froude sayısına) bunu söyle.
- **Soru–cevapta tutarlılık.** Cevabın ilk kelimesi soruyla uyuşsun: "…gerek kalmaz mı?" sorusunun cevabı
  "Kalır, çünkü…" diye başlar.
- **Yazım (TDK):** hâl, hâlâ, dükkân, rüzgâr, cıva; "yavaşlamak".
- **Saha dili de Türkçe:** "plywood" değil "kontrplak".

## 9. İlişkiler

Site, kelime gömmeleriyle "a − b + c" benzetmeleri de gösterecek (kral − erkek + kadın ≈ kraliçe gibi). Bunun için
dalının temel ilişkilerini farklı belgelerde ve farklı bağlamlarda doğal biçimde tekrar tekrar anlat: hangi
malzeme hangi kuvveti taşır, hangi eleman nasıl çalışır, hangi akım hangi formülle hesaplanır, hangi büyüklük
hangi birimle ölçülür… "A için B neyse C için de D odur" biçiminde benzetme cümleleri yazma; ilişkiler metnin
doğal akışında geçsin.
