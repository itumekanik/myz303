# İncelemeler

Projenin incelemeleri ve her bulgunun ne olduğu bu klasörde. Bir incelemenin konusunun kapanıp
kapanmadığı, neyin sonraya bırakıldığı buradan izlenir.

## Dosya adları

`<sıra>_<tarih>_<konu>.md`. Örnek: `5_2026-11-26_pedagojik-inceleme.md`.

- **Sıra:** 1, 2, 3 … İncelemeler yapıldıkları sırayla numaralanır.
- **Tarih:** incelemenin yapıldığı gün (YYYY-AA-GG).
- **Konu:** kısa, küçük harfli, tireli.

## Her dosyada

1. **Kapsam:** neye ve nasıl bakıldı.
2. **Bulgular:** her biri bir kimlikle (örneğin `P3`, `K2`). Bulgunun yeri, sorunu ve durumu bir
   tabloda yazılır.
3. **Doğrulanamayanlar:** bakılamayan ya da denenemeyen şeyler.
4. **Takip:** sonradan ne yapıldı. Bir bulgu sonraki bir işte kapanırsa, durumu bu dosyada
   güncellenir ve hangi işte kapandığı yazılır.

## Durumlar

| Durum | Anlamı |
| --- | --- |
| **Çözüldü** | Düzeltildi ve doğrulandı. Hangi commit'te olduğu `git log -- reviews/<dosya>` ile ya da yazılan commit numarasından bulunur. |
| **Açık: eğitmen kararı** | Bir öğretim tercihi. Karar verilince yapılır ya da bırakılır. |
| **Açık: büyük iş** | Yapılması kararlaştırılırsa ayrı bir iş olarak ele alınır. |
| **Açık** | Yapılacak, henüz yapılmadı. |
| **Ertelendi** | Bilerek sonraya bırakıldı, nedeni yanında yazılı. |
| **Bırakıldı** | Bilerek yapılmayacak, nedeni yanında yazılı. |

## Liste

| Dosya | Tarih | Konu | Açık kalanlar |
| --- | --- | --- | --- |
| [1_2026-11-14_arayuz-ve-duyarlilik.md](1_2026-11-14_arayuz-ve-duyarlilik.md) | 2026-11-14 | Arayüz, 320 px'den geniş ekrana | yok (3 madde bilerek bırakıldı) |
| [2_2026-11-19_pedagojik-inceleme.md](2_2026-11-19_pedagojik-inceleme.md) | 2026-11-19 | İlk üç bölümün pedagojik incelemesi | yok |
| [3_2026-11-22_genel-gozden-gecirme.md](3_2026-11-22_genel-gozden-gecirme.md) | 2026-11-22 | Site ve Python panelinin genel gözden geçirmesi (1.0.1) | 2 |
| [4_2026-11-26_genel-kontrol.md](4_2026-11-26_genel-kontrol.md) | 2026-11-26 | Genel kontrol, ana sayfa bağlantısı, kod taraması | 3 |
| [5_2026-11-26_pedagojik-inceleme.md](5_2026-11-26_pedagojik-inceleme.md) | 2026-11-26 | İlk üç bölümün ikinci pedagojik incelemesi | 14 (çoğu eğitmen kararı) |
| [6_2026-11-27_yolo-bolumu.md](6_2026-11-27_yolo-bolumu.md) | 2026-11-27 | YOLO bölümünün incelemesi: erişilebilirlik, kod taraması, içerik | yok (Y6 ve Y7, 2026-12-01'de modeller yeniden eğitilerek çözüldü) |
| [7_2026-12-02_rnn-bolumu.md](7_2026-12-02_rnn-bolumu.md) | 2026-12-02 | RNN bölümünün incelemesi: erişilebilirlik, kod taraması, içerik | yok |
| [8_2026-12-03_rnn-ic-yapi.md](8_2026-12-03_rnn-ic-yapi.md) | 2026-12-03 | RNN bölümünün iç yapı görünümleri: erişilebilirlik, kod taraması | yok |
| [9_2026-12-10_tokenizasyon-gommeler-bolumu.md](9_2026-12-10_tokenizasyon-gommeler-bolumu.md) | 2026-12-10 | Tokenizasyon ve gömmeler bölümünün incelemesi: erişilebilirlik, kod ve içerik taraması | yok |
| [10_2026-12-11_dikkat-mekanizmasi-bolumu.md](10_2026-12-11_dikkat-mekanizmasi-bolumu.md) | 2026-12-11 | Dikkat mekanizması bölümünün incelemesi: erişilebilirlik, kod ve içerik taraması | yok (T9 ve T22 bilerek bırakıldı) |
| [11_2026-12-11_transformer-bolumu.md](11_2026-12-11_transformer-bolumu.md) | 2026-12-11 | Transformer bölümünün incelemesi: erişilebilirlik, kod ve içerik taraması | T22: Kodlama sekmesinin ilk açılışı (ortak kod, küçük) |
| [12_2026-12-12_astra-dali.md](12_2026-12-12_astra-dali.md) | 2026-12-12 | `codex/astra-learning-path` dalının incelemesi (dersin ikinci denetimi, sohbet modeli, 9. bölüm RAG) ve birleştirilmesi | 8 (O1, O2, O12 eğitmen kararı; O3, O4, O5, O8 inceleme 13'te kapandı) |
| [13_2026-12-12_astra-civil-dali.md](13_2026-12-12_astra-civil-dali.md) | 2026-12-12 | `codex/astra-civil-learning` dalının incelemesi (İnşaat GPT'si, alıntı modeli, sözlükte arama, sürüm ve CI araçları) ve birleştirilmesi | 5 (C1 büyük iş; C2, C4 eğitmen kararı) |
| [14_2026-12-13_animasyon-ve-kavramlar.md](14_2026-12-13_animasyon-ve-kavramlar.md) | 2026-12-13 | Dokuz bölümde adım adım hesaplar, açıklamalar ve sözlük | yok |

Codex'in aynı günlerde yazdığı ikinci genel denetim [../review2/](../review2/README.md) klasöründe; o dalın
birleştirme incelemesi ve bulgularının durumu 12 numaralı dosyada.

İlk üç dosya, o günlerdeki konuşmalardan ve commit'lerden sonradan yazıldı. Onlarda yalnızca
bulguların özeti ve bugünkü durumları var.
