# 15 dakikalık öğrenci pilotu

[Transformer'ın Üretim sekmesindeki öğrenci pilotunu açın](../web/dist/transformer.html#uretim/tg-pilot). Repo kökünde `cd web` ve `npm run build` ile yerel sayfaları hazırlayabilirsiniz.

Öğrenciye şu görevi verin. Kendi metin başlangıcınızdan bir devam üretin. O metinden bir soru kurup Sohbet'e sorun. Yanıttaki tek bir iddiayı RAG'ye taşıyıp bir kaynak cümlesiyle sınayın. Kaynak yetersizse buna karar verip nedenini açıklayın.

| Süre | Gözlem |
| --- | --- |
| 0–2 dakika | Üretim'de pilotu başlatın. Öğrencinin görevi kendi sözleriyle anlatmasını isteyin. |
| 2–7 dakika | İlk metin üretimini ve Sohbet'e geçişi izleyin. Öğrenci, devamı soruya çevirdiğini nasıl anlıyor? |
| 7–13 dakika | Öğrenci iddiayı seçsin, bir pasaj bulsun veya kendi alıntısını eklesin. Alıntının iddiayı desteklediği, onunla çeliştiği ya da yetersiz kaldığı kararını kaydetsin. |
| 13–15 dakika | Nerede duraksadığını ve hangi değişikliğin yardım edeceğini sorun. Doğru pasaj elle verildiğinde asistan yine yanılırsa, hangi adımı inceleyeceğini kendi sözleriyle açıklamasını isteyin. |

Pilot özeti Sohbet'e geçişi, RAG'ye geçişi ve ilk kanıt değerlendirmesine kadar geçen süreyi gösterir. Modelin bekleme süresi de adım süresine dahil. Öğrenci özete kendi gözlemini ekleyebilir. Kaydedilen özet adım sürelerini, kararı ve gözlem alanını içerir. Bir öğrenci RAG'ye ulaşmadan durursa, en son tamamladığı adımla yardım istediği noktayı oturum notuna alın.

Bir oturumun sonucunda öğrencinin yaptığı son bağımsız eylemi ve yardımın ne zaman gerektiğini yazın. Öğrenci destekleyici cümleyi gösterebiliyor veya kanıtın neden yetersiz olduğunu açıklayabiliyorsa görevi tamamladı. Birden fazla öğrenci aynı kontrolde duraksarsa, önce o kontrolün etiketini, ekrandaki yerini ve ilk açılış durumunu gözden geçirin.

Tarayıcı otomasyonu pilotun mekanik akışını sınar. Okunabilirliği, öğrencinin kavramı nasıl anladığını ve hangi açıklamanın işine yaradığını öğrenci oturumunda gözlemleyin.
