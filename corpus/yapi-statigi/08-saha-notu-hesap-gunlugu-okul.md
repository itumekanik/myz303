---
dal: yapi-statigi
tur: saha-notu
baslik: Bir okul binasının modeli için iki haftalık hesap günlüğü
dil: tr
---

# Bir okul binasının modeli için iki haftalık hesap günlüğü

Proje bürosu, 3 katlı betonarme okul binası. Plan 28 x 13 m = 364 m². X yönünde 4 açıklık x 7,0 m, y yönünde 2 açıklık x 6,5 m, 15 kolon. Kolonlar 40x40, kirişler 30x60 (döşeme kalınlığı 20 cm dâhil; döşeme altında kalan gövde 30x40, 3,0 kN/m). Malzeme C30 ve B420C. Notlar bana ait; hesabı iki kişi yapıyoruz.

**Hf1 Pzt.** Mimari revizyon 4 geldi. Aks sistemi değişmemiş, ama zemin kat salonunda bir kolonun yeri sorgulanmış (bkz. Hf2 Sal). Modeli sıfırdan kurdum: çubuk elemanlar, kolon ayakları ankastre, döşemeler rijit diyafram. Kolon-kiriş düğümleri rijit. Öğleden sonra yük tanımları: sabit yük 6,0 kN/m² (döşeme, şap, kaplama), bölme duvarları için eşdeğer 1,2 kN/m², hareketli yük sınıflarda 3,5 kN/m². Dış duvar yükü kirişlere 4,5 kN/m çizgisel.

**Hf1 Sal.** İlk çözüm. Program 11 uyarı verdi. Bakılanlar: (1) merdiven boşluğunun köşesinde bir düğüm diyafram dışında kalmış, düğümü diyaframa aldım. (2) Üç döşeme elemanında en-boy oranı 7'ye yakın; ağ sıklığını artırdım. Geri kalan uyarılar öz ağırlık ve ağ ile ilgili, sakıncasız. Hatırlatma: uyarının olmaması modelin doğru olduğu anlamına gelmez.

**Hf1 Çar.** Elle toplam yük kontrolü. Sabit yük: döşeme 3 x 364 x 6,0 = 6.552 kN; bölme 3 x 364 x 1,2 = 1.310 kN; dış duvar (çevre 82 m) 3 x 82 x 4,5 = 1.107 kN; kolon öz ağırlığı 15 x 0,4 x 0,4 x 3,2 x 25 x 3 = 576 kN; kirişler (84 + 65 = 149 m, 3 kat) 3 x 149 x 3,0 = 1.341 kN. Toplam 10.886 kN. Programın sabit yükteki mesnet tepkileri toplamı 9.779 kN. Fark 1.107 kN, yani yüzde 10. Hareketli yük toplamı iki tarafta da 3.822 kN, tam tutuyor. Fark tam olarak dış duvar yükü kadar: duvar yükü ayrı bir yük durumunda tanımlanmış ve kombinasyona eklenmemiş. Hata yük yolunda değil, kombinasyonda.

**Hf1 Per.** Kombinasyona duvar yük durumunu ekledim. Mesnet tepkileri toplamı 10.886 kN. Şimdi tutuyor. Hesap yükleri ve deprem kombinasyonlarını yeniden tanımladık. Not: bu hatayı yalnızca toplam yüke bakınca fark ettik; kolon tepkilerine tek tek bakılsa yüzde 10 fark gözden kaçabilirdi, çünkü her kolonda farklı yüzdede kalıyor.

**Hf1 Cum.** Kiriş kontrolü, x yönünde ara aksta 7 m'lik kiriş. Döşemeden gelen yük genişliği 6,5 m. Çizgisel yük, hizmet düzeyinde: 6,5 x (6,0 + 1,2 + 3,5) + 3,0 = 72,6 kN/m. İki ucu ankastre alırsak mesnet momenti q·L²/12 = 72,6 x 49/12 = 296 kN·m. Programda orta mesnet momenti 281 kN·m. Yüzde 5 fark; sürekli kirişte komşu açıklıkların rijitliği devreye giriyor, beklenen. Kesme kuvveti: q·L/2 = 254 kN, programda 250. Tutuyor. Çizici kâğıdı bitti, ekrandan çalıştık.

**Hf1 Cum, akşamüstü.** Merdiven kolu modelde eğik çubuk. İzostatik olduğu için denge denklemleriyle elle çözdüm: yatay izdüşüm 3,6 m, toplam yük 9 kN/m² x 1,4 m genişlik = 12,6 kN/m (yatay izdüşüm üzerinde). Basit kiriş gibi M = 12,6 x 3,6²/8 = 20,4 kN·m. Programda 20,9. Tamam. Bilgisayar donunca kayıt 40 dakika geriye döndü; otomatik kayıt aralığını 5 dakikaya indirdim.

**Hf2 Pzt.** Periyot kontrolü. Kaba kural, 0,1 s x kat sayısı = 0,30 s. Programda 1. mod 0,36 s. Makul. Kat ötelemelerine baktık: yatay kuvvet kat başına 100 kN verildiğinde programda x yönünde en üst kat ötelemesi 2,9 mm. Elle: E = 32 GPa ile tek kolonun yanal rijitliği 12·EI/h³ = 25 kN/mm (kirişler rijit varsayımıyla), 15 kolon 375 kN/mm. Kat kesmeleri 300, 200, 100 kN; kuvvet bölü rijitlikten öteleme 0,8 + 0,53 + 0,27 = 1,6 mm. Kirişler rijit olmadığı için program daha büyük çıkar, elle bulduğumuz değer alt sınır. Yön tutuyor.

**Hf2 Pzt, öğleden sonra.** Kolon yük kontrolü, ara akstaki iç kolon. Yük alanı 7,0 x 6,5 = 45,5 m², hizmet yükü 10,7 kN/m², kat başına 487 kN. Kirişlerin payı 13,5 m x 3,0 kN/m = 40,5 kN, kolon öz ağırlığı 12,8 kN, yani kat başına yaklaşık 540 kN. Eksenel kuvvet kat kat birikiyor: üst kat kolonunda 540, ortada 1.080, zemin katta 1.620 kN. Programda zemin kat kolonu 1.635 kN. Yüzde 1 fark, süreklilikten gelen yük aktarımı.

**Hf2 Sal.** Mimarla görüşme, 10:00. İstek: zemin kat çok amaçlı salonunda, 14 m açıklığı bölen ortadaki kolon kalksın. Hesabımız: o kolonun üstünde 1. ve 2. kat kolonları duruyor, her kat için kolon başına 7 x 6,5 x 10,7 = 487 kN, iki kat 974 kN. Bu yük artık 14 m'lik kirişin ortasına nokta yük olarak biner: M = P·L/4 = 974 x 14/4 = 3.409 kN·m. Aynı yerdeki mevcut kirişte 296 kN·m. On bir katı. Kiriş derinliği kat yüksekliğinin yarısına yaklaşır, kapı geçişi kalmaz. Mimar önce kirişi döşeme kalınlığı içine gömmeyi önerdi; kiriş sığlaştıkça aynı momenti taşımak için donatının çok arttığını, bir noktadan sonra kesitin hiç yetmediğini gösterdim. Kolonu kaldırmak yerine salonun 3,5 m yana kaydırılması konuşuldu. Karar bekliyor. Kahve makinesi bozuk.

**Hf2 Çar.** Mimar cevap verdi, salon yana kaydırılıyor. Kolon aksları değişmiyor, kiriş yerleri de aynı. Revizyon 5 olarak dosyaya girdi. Güzel. Öğleden sonra hesap yükü kombinasyonlarını bir kez daha elle denedik: 1,4 G + 1,6 Q ile zemin kat iç kolonunun hesap yükü yaklaşık 2.364 kN.

**Hf2 Per.** Çerçevenin hiperstatik olduğunu bir kez daha gördüm: aks 3'te bir kirişin kesitini 30x60'tan 30x70'e çıkardım, o kiriş daha çok moment çekti, komşusunun momenti azaldı, kolon momentleri de değişti. Hiperstatik çerçevede düğümde kolon ile kirişin dönmesi aynı olmak zorunda olduğu için uygunluk koşulu momentleri rijitliklere göre paylaştırıyor. Elle kontrol için bu kiriş artık "ankastre kiriş" varsayımıyla tutmuyor; kabaca qL²/10 ile bakıyorum, beklenti ±%10.

**Hf2 Cum.** Son kontrol listesi: (1) mesnet tepkileri toplamı yük toplamıyla aynı, (2) kolon eksenel kuvvetleri alt katta üstten büyük, (3) simetrik açıklıklarda düşey yük moment diyagramları simetrik, (4) kolon ayaklarındaki momentlerin işareti yatay yükün yönüyle tutarlı. Dördü de tamam. Rapor taslağı ofise bırakıldı. Yağmur yağıyor, gün boyunca.
