# 15 dakikalık öğrenci pilotu

[Transformer'ın Üretim sekmesindeki öğrenci pilotunu açın](../web/dist/transformer.html#uretim/tg-pilot). Repo kökünde `cd web` ve `npm run build` ile yerel sayfaları hazırlayabilirsiniz.

Öğrenciye şu görevi verin. Kendi metin başlangıcınızdan bir devam üretin. O metinden bir soru kurup Sohbet'e sorun. Yanıttaki tek bir iddiayı RAG'ye taşıyıp bir kaynak cümlesiyle sınayın. Kaynak yetersizse buna karar verip nedenini açıklayın.

| Süre | Gözlem |
| --- | --- |
| 0–2 dakika | Üretim'de pilotu başlatın. Öğrencinin görevi kendi sözleriyle anlatmasını isteyin. |
| 2–7 dakika | İlk metin üretimini ve Sohbet'e geçişi izleyin. Öğrenci, devamı soruya çevirdiğini nasıl anlıyor? |
| 7–13 dakika | Öğrenci iddiayı seçsin, bir pasaj bulsun veya kendi alıntısını eklesin. Alıntının iddiayı desteklediği, onunla çeliştiği ya da yetersiz kaldığı kararını kaydetsin. |
| 13–15 dakika | Kapanıştaki kısa cümle kontrolünü yaptırın. Öğrenci, ilk okumaya ait doğru cevap için gösterilen ikinci okuma cümlesini değerlendirsin. Cevabı ve dayanağı ayrı ayrı nasıl kontrol ettiğini sorun. |

Pilot özeti Sohbet'e geçişi, RAG'ye geçişi ve ilk kanıt değerlendirmesine kadar geçen süreyi gösterir. Modelin bekleme süresi de adım süresine dahil. Öğrenci özete kendi gözlemini ekleyebilir. Kısa cümle kontrolünde ilk seçim kayda geçer. Öğrenci geri bildirimi okuduktan sonra ikinci bir seçim yapabilir. Bir öğrenci RAG'ye ulaşmadan durursa, en son tamamladığı adımla yardım istediği noktayı oturum notuna alın.

Bir oturumun sonucunda öğrencinin yaptığı son bağımsız eylemi ve yardımın ne zaman gerektiğini yazın. Öğrenci destekleyici cümleyi gösterebiliyor veya kanıtın neden yetersiz olduğunu açıklayabiliyorsa görevi tamamladı. Cümle kontrolünde beklenen açıklama, P1.1'in belgede bulunması ve P1.2'nin ilk okuma için 12 mm'yi bildirmesidir. Katılımcı bu farkı kendisi söyleyene kadar doğru seçeneği göstermeyin. Birden fazla öğrenci aynı kontrolde duraksarsa, o kontrolün etiketini, ekrandaki yerini ve ilk açılış durumunu gözden geçirin.

Erken bitiren öğrenciyle RAG'deki Montaj kaydını açın. Seçicinin gösterdiği cümleyi GPT'yi çalıştırmadan önce incelemesini isteyin. Yanlış bir cümle seçilmiş olsaydı sorunun hangi aşamada başlayacağını, doğru cümle verilmesine rağmen cevap yanlış olsaydı hangi aşamaya bakacağını sorun. Taslağın sayı kontrolünden geçip geçmeyeceğini tahmin etsin. Ardından [Sohbet’teki cevap kontrolüne](../web/dist/transformer.html#sohbet/tc-answer-check) geçin. Rozet sorusunda 9 sayısı kontrolden geçtiğinde, kaynak cümlesinin hangi nesneyi saydığını kendisinin göstermesini isteyin.

Ek bir dakika varsa [RAG’deki kelime değiştirme alıştırmasını](../web/dist/retrieval.html#deneme/rr-source-contrast) açın. Öğrenciye genişlik veya onaylı ölçüm örneğini seçtirin. A ve B arasında geçip hangi kelimenin kararını değiştirdiğini, miktar kontrolünün neden aynı kalabileceğini açıklamasını isteyin.

Alternatif olarak [çelişen kayıtlar alıştırmasını](../web/dist/retrieval.html#deneme/rr-source-conflict) açın. Öğrenciye iki kaydın hangi şartlarda çatıştığını ve birini seçmek için hangi bilgiye ihtiyaç duyduğunu sorun. Üretim karşılaştırmasında sıranın değişmesiyle kaynak kimliklerinin neye işaret ettiğini kontrol etsin.

Tarayıcı otomasyonu pilotun mekanik akışını sınar. Okunabilirliği, öğrencinin kavramı nasıl anladığını ve hangi açıklamanın işine yaradığını öğrenci oturumunda gözlemleyin.
