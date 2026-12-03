# 5. bölüme model yapısı ve iç işleyiş görünümleri (RNN, GRU, LSTM)

- **Tarih:** 2026-12-03
- **Durum:** onaylandı (2026-12-03, "devam et. Bitirene kadar durma"); kararlar aşağıdaki önerilerimle aynı.
  Uygulandı (2026-12-03): A (Teori'de zamanda açılmış şema, `schematic.ts`), B (İç yapı sekmesi, `inside.ts`,
  `cellviews.ts`, motorda `signals.ts`), C (bağlantılar; Alıştırma'da 4 soru, toplam 31). Kısa inceleme:
  [reviews/8_2026-12-03_rnn-ic-yapi.md](../reviews/8_2026-12-03_rnn-ic-yapi.md) (13 bulgu, hepsi çözüldü). Yalnızca yerelde commit;
  sürüm 1.7.0, öğretim üyesi isteyince.
- **Öğretim üyesinin isteği (2026-12-03):** RNN, LSTM ve öteki modellerin yapıları için CNN bölümündeki gibi
  model yapısı görünümleri; yanında da iç işleyişlerinin görselleştirmeleri.

## CNN'de ne var, RNN'de ne eksik

| | CNN bölümü | RNN bölümü (1.6.0) |
| --- | --- | --- |
| Mimari şeması | Teori'nin başında: girişten tahmine her katman bir kutu; kutularda seçili rakamın gerçek haritaları, altlarında boyutlar; oklar ilgili kısma götürür; "Eğitim öncesi / Eğitilmiş" anahtarı | yok |
| Katman katman görünüm | Çıkarım sekmesi: her katmanın adı, boyutu, kısa açıklaması ve çizilen rakam için çıktıları | Deprem sekmesinde yalnızca seçili modelin gizli durumu (ısı haritası) |
| Hücrenin / katmanın içi | Teori'de tek bir pikselin elle hesabı | Teori 2: elle seçilmiş ağırlıklı, 3 nöronlu oyuncak hücre; Teori 7: yalnızca LSTM'in unutma kapıları |
| Ağırlıklar | 32 Conv1 filtresi | Teori 4: aktivasyonsuz RNN'in W'si (2 × 2) |

Motor her adımın gizli durumunu, LSTM'in hücre durumunu ve kapıların değerlerini (GRU: r, z, n; LSTM: i, f,
g, o) zaten saklıyor (`engines/rnn/cells.ts`, `forward`). Görünümler sitedeki sekiz eğitilmiş modelle, yeni
eğitim ve yeni veri olmadan çizilir.

## Öneri

### A. Teori'nin başına zamanda açılmış mimari şeması (CNN şemasının karşılığı)

- Soldan sağa beş hücre kutusu: t−2 … t+2. Her kutuya alttan o anın zemin ivmesi girer, sağa gizli durum
  (LSTM'de ayrıca hücre durumu) akar, üstten tahmin çıkar. Kutuların üstünde: "her adımda aynı W, U, b".
- Vektörler eğitilmiş modelin test kaydı 17'deki gerçek değerleriyle renklenir (CNN'deki gerçek haritalar
  gibi): gizli durum 16 ya da 32 renkli kare, girdi ve tahmin sayı.
- Kutunun içi seçili modele göre değişir: aktivasyonsuz RNN, tanh RNN, GRU, LSTM. Altta boyutlar ve parametre
  sayısı (ör. "LSTM, 16 nöron: 4 kapı × 16 = 64 satır; 1.216 + 17 = 1.233 parametre").
- Üstte CNN'deki gibi bir çubuk: model, bina ve an (zaman kaydırıcısı). Altta kesikli ok: "Eğitimde: kayıp →
  zamanda geri yayılım → Adam bütün ağırlıkları günceller".
- Kutulara ve oklara tıklayınca ilgili kısım açılır (hücre → Teori 2, geri yayılım → Teori 5, kapılar →
  Teori 7).
- "Eğitim öncesi / Eğitilmiş" anahtarı: aynı şema rastgele başlangıç ağırlıklarıyla; tahmin tutmaz, gizli
  durum anlamsızdır. Yapının tek başına yetmediğini, ağırlıkların öğrenildiğini gösterir.

### B. Yeni sekme: "İç yapı" (CNN'deki Çıkarım katman görünümünün karşılığı)

Deprem'den sonra (`#ic-yapi`, sekme kimliği `inside`). Üstte model, bina ve kayıt seçimi (test, güçlü,
rastgele), zaman kaydırıcısı ve "Oynat".

1. **Hücre şeması, canlı:** seçili modelin hücresi (dört ayrı çizim). Her çizgide o andaki vektör renkli
   kareler olarak; kapılarda açıklık ("unutma kapısı ortalaması 0,97: bellek korunuyor"). Bir nörona
   tıklayınca denklem o nöronun sayılarıyla yazılır, ör. c₇ = 0,98 · 0,53 + 0,12 · 0,40 = 0,57.
2. **Sinyaller zamanda:** CNN'deki katman satırları gibi; her satırda ad, boyut, kısa açıklama ve 1000
   adımlık ısı haritası, hepsinde aynı zaman imleci: girdi, kapılar, hücre durumu, gizli durum, tahmin ve
   gerçek.
3. **Aktivasyonsuz RNN'in iki nöronu binanın durumudur:** sabit bir 2 × 2 matris gizli durumu yer değiştirmeye
   ve hıza çevirir. Grafikte ağın "taşıdığı" yer değiştirme ve hız, gerçeğinin üstünde.
4. **Ağırlıklar:** her kapının W ve U blokları ısı haritası olarak, biaslar, blok blok parametre tablosu.
   LSTM'de unutma biası: başlangıçta 1, eğitimden sonra ne oldu.
5. **Doyma:** tanh ve σ girişlerinin dağılımı. 0,8 g'lik güçlü ya da rastgele bir depremde değerler uçlara
   yığılır: dışkestirimin içeriden görünüşü.

### C. Bağlantılar

- Teori 2, Teori 7 ve Matematik'in hücre kısımlarından "İç yapı'da canlı görün" bağlantısı; sözlükte "kapı" ve
  "hücre durumu" terimlerinden.
- Alıştırma'ya 3–4 soru (ör. "bu anda unutma kapısı 0,2: hücre ne yapıyor?").

## Ön kontrol (2026-12-03)

Aktivasyonsuz RNN'in (doğrusal bina) gizli durumundan fiziksel duruma 2 × 2 matris, test kaydı 3'te en küçük
kareler ile bulundu, test kaydı 17'de denendi: yer değiştirme NRMSE 0,005, hız NRMSE 0,06. Hızın karşılaştırıldığı
"gerçek" 50 Hz'lik yer değiştirmenin sonlu farkı olduğundan bu sayı biraz kötümser; uygulamada Newmark'ın hızıyla
karşılaştırılacak. Binanın tam ayrık modelinden doğrudan hesaplanan matris (ağırlıkların benzerlik dönüşümü) ise
%10–12 sapıyor: kayıt 200 Hz'den 50 Hz'e ortalandığı için ağın zamanlaması tam ayrık modelden biraz farklı. Sitede
en küçük kareler matrisi kullanılır ve böyle açıklanır.

Uygulamada (Newmark'ın hızıyla): matrise o adımın girdisi de üçüncü sütun olarak eklendi, [u, u̇] = M [h₁, h₂, x].
Hızın girdi sütunu 0,98 cm/s çıktı: 0,1 g × 0,01 s, yani yarım adımlık ivme (kayıt her adımda ortalandığı için
adımın ortalama hızı ile sonundaki hız bu kadar ayrılır; çıktıdaki D de bu yüzden var). 5 eğitim kaydında bulunan
matris dört test kaydında yer değiştirmeyi en kötü NRMSE 0,005, hızı 0,010 ile verdi. Ayrıca: u ≈ 0,475 · h₁
(birinci nöron ölçeklenmiş yer değiştirmenin kendisi) ve doğrusal binada girdi ağırlıkları U = [−0,003; −0,275]: zemin
ivmesi neredeyse yalnızca ikinci nörona, yani hıza giriyor, binada olduğu gibi (akan binada U = [−0,18; −0,34]; sayfa
bu cümleyi yalnızca payın %5'in altında olduğu modelde yazar).

## Kararlar (önerim)

1. **Yer:** yeni sekme "İç yapı". Deprem sekmesi zaten uzun; YOLO bölümünde de 7 sekme var. Seçenek: Deprem
   sekmesinin altına eklemek.
2. **Teori şeması:** evet, Teori'nin girişinden hemen sonra (CNN'deki yerinde).
3. **Eğitim öncesi / Eğitilmiş anahtarı:** evet, şemada ve "İç yapı"da.
4. **Modeller:** dört tekrarlayan model, iki bina. Pencereli MLP Teori 1'de kalır.
5. **Deprem sekmesindeki gizli durum kartı:** kalır, "İç yapı"ya bağlantı verir.
6. **Python dosyası:** değişmez; görünümler yalnızca sitede.

## Aşamalar

| Aşama | İş |
| --- | --- |
| 0 | Ön kontrol (yukarıda, yapıldı); şema ve dört hücre çiziminin taslakları, ekran görüntüleriyle size gösterilir |
| 1 | Ortak parçalar: vektör şeridi, dört hücre çizimi, zaman ısı haritası satırı; motordan sinyalleri adlarıyla toplayan yardımcı; birim testleri |
| 2 | "İç yapı" sekmesi (B1–B5), iki dilde |
| 3 | Teori'deki mimari şeması (A) ve "Eğitim öncesi / Eğitilmiş" anahtarı |
| 4 | Bağlantılar, Alıştırma soruları, sözlük; uçtan uca testler (8 profil), axe, iki dil, telefon; kısa inceleme |
| 5 | Sürüm 1.7.0, siz isteyince |

Büyüklük: YOLO'nun Çıktılar sekmesine yakın.

## Riskler

| Risk | Yapılacak |
| --- | --- |
| Hücre çizimi telefona sığmaz. | Dar ekranda çizim dikey düzene geçer; ısı haritaları kaydırılmaz, ölçeklenir. |
| 32 nöronlu modellerde şeritler kalabalık. | Nöronlar etkinliklerine göre sıralanır; ilk 16'sı gösterilir, "hepsi" ile tamamı. |
| Bilgi, Deprem'deki gizli durum kartıyla örtüşür. | Deprem'deki kart kısa kalır ve "İç yapı"ya bağlantı verir. |
