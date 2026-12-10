---
dal: deprem
tur: cozumlu-ornek
baslik: Çözümlü örnekler: tasarım ivmesi, taban kesme kuvveti ve kat ötelemeleri
dil: tr
---

# Çözümlü örnekler: tasarım ivmesi, taban kesme kuvveti ve kat ötelemeleri

Üç problem aynı binayı kullanır: beş katlı, betonarme perde–çerçeve sistemli bir konut binası. Spektrum olarak tepki spektrumu notundaki sadeleştirilmiş tasarım spektrumu alınmıştır; yönetmelikteki ayrıntılı bağıntılar ve alt sınır kontrolleri bu örneklerde yapılmamıştır. Birimler kN, m ve s'dir. Problemler birbirinin sonucunu kullanır: önce spektrumdan kuvvet bulunur, sonra bu kuvvet katlara dağıtılır, en sonunda kuvvetlerin yol açtığı ötelemeler sınır değerle karşılaştırılır.

## Problem 1: Spektrumdan tasarım ivmesi ve taban kesme kuvveti

**Verilenler**

- Kat ağırlıkları (ölü yük ile hareketli yükün hesaba katılan kısmının toplamı): 1.-4. katlarda 2.400 kN, çatı katında 2.000 kN.
- Birinci mod periyodu, çatlamış kesit rijitlikleriyle yapılan modal analizden T₁ = 0,55 s (kaba kuraldan beklenenden biraz uzun).
- Tasarım spektrumu: SDS = 0,90 g, SD1 = 0,45 g; TA = 0,2·TB, TB = SD1/SDS.
- Taşıyıcı sistem davranış katsayısı R = 6, bina önem katsayısı I = 1,0; g = 9,81 m/s².

**İstenen**

a) Köşe periyotları ve T₁ için elastik tasarım spektral ivmesi.
b) Elastik taban kesme kuvveti.
c) Tasarım taban kesme kuvveti ve bina ağırlığına oranı.
d) Perde eklenerek periyot 0,35 s'ye düşerse tasarım taban kesme kuvveti (R aynı alınacak).
e) Bina önem katsayısı I = 1,5 olsaydı, yani bina okul gibi daha yüksek güvenle tasarlanan bir yapı olsaydı, tasarım taban kesme kuvveti.

**Çözüm**

a) Köşe periyotları:
TB = SD1/SDS = 0,45/0,90 = 0,50 s
TA = 0,2 × 0,50 = 0,10 s
T₁ = 0,55 s, TB = 0,50 s'den büyüktür; spektrumun azalan kolundadır:
Sae(T₁) = SD1/T₁ = 0,45/0,55 = 0,818 g
Bu ivme m/s² cinsinden 0,818 × 9,81 = 8,03 m/s²'dir.

b) Toplam ağırlık:
W = 4 × 2.400 + 2.000 = 11.600 kN
Bina tamamen elastik kalsaydı, kütle ile spektral ivmenin çarpımından (W/g × Sae·g = W·Sae):
Vel = W·Sae(T₁) = 11.600 × 0,818 = 9.491 kN

c) Süneklik nedeniyle kuvvet R'ye bölünür:
Vt = I·W·Sae(T₁)/R = 1,0 × 11.600 × 0,818 / 6 = 1.581,8 kN
Oran: Vt/W = 1.581,8/11.600 = 0,136

d) T = 0,35 s, TA = 0,10 s ile TB = 0,50 s arasındadır; platodadır ve Sae = 0,90 g'dir:
Vt = 1,0 × 11.600 × 0,90 / 6 = 1.740 kN
Artış: 1.740/1.581,8 = 1,10, yani %10.

e) I = 1,5 ile (T₁ = 0,55 s için):
Vt = 1,5 × 11.600 × 0,818 / 6 = 2.372,7 kN
Kuvvet, önem katsayısıyla doğru orantılı olarak %50 artar.

**Yorum.** Tasarım kuvveti bina ağırlığının %13,6'sına karşılık gelir. Elastik kuvvet bunun altı katıdır; aradaki fark, yapının akarak ve enerji tüketerek karşılaması beklenen kısımdır. Rijitlik artırılıp periyot kısalınca spektral ivme, dolayısıyla kuvvet arttı: kuvvet büyür, ama öteleme küçülür. Bu örnekte yapının ağırlığı perdeyle biraz artacağı için gerçek artış daha fazla olurdu; hesap, perde ağırlığını ve R'nin değişmesini ihmal eden bir karşılaştırmadır. Elastik kuvvetin altıda birine inmesi, yapının akarak enerji tüketeceğine güvenmek demektir; bu güvenin karşılığı, kolon ve kirişlerin yeterli süneklik düzeyine sahip olması ve sargı ayrıntılarının sağlanmasıdır. Bunlar yoksa R = 6 kullanmak doğru olmaz; yönetmelik, ayrıntıları yetersiz sistemlere daha küçük bir R verir. Önem katsayısı ise süneklikten bağımsızdır: aynı binanın okul olarak kullanılması taban kesme kuvvetini, yapıyı daha sünek yapmadan, daha yükseğe taşır.

## Problem 2: Kat kuvvetlerinin dağıtılması

**Verilenler**

- Problem 1'in binası, Vt = 1.581,8 kN.
- Kat döşemelerinin zeminden yükseklikleri: 3,2 - 6,4 - 9,6 - 12,8 - 16,0 m.
- Kat ağırlıkları: 2.400 - 2.400 - 2.400 - 2.400 - 2.000 kN.
- Bu örnekte tepe ek kuvveti hesaba katılmamıştır.
- Taşıyıcı sistemde 4 perde ve 16 çerçeve kolonu vardır; analizde perdelerin zemin kat kesme kuvvetinin %72'sini aldığı bulunmuştur.

**İstenen**

a) Kat kuvvetleri.
b) Kat kesme kuvvetleri.
c) Taban devrilme momenti ve bileşke kuvvetin yüksekliği.
d) Zemin kat kesme kuvvetinin perdelere ve çerçeve kolonlarına düşen payları.

**Çözüm**

a) Dağıtım Fi = Vt·(wi·hi)/Σ(wj·hj) ile yapılır. Önce kat ağırlığı ile yüksekliğin çarpımı:
1. kat: 2.400 × 3,2 = 7.680 kN·m
2. kat: 2.400 × 6,4 = 15.360 kN·m
3. kat: 2.400 × 9,6 = 23.040 kN·m
4. kat: 2.400 × 12,8 = 30.720 kN·m
5. kat: 2.000 × 16,0 = 32.000 kN·m
Toplam: Σ(wj·hj) = 108.800 kN·m
Dağıtım katsayısı: Vt/Σ = 1.581,8/108.800 = 0,014539 1/m
Kat kuvvetleri:
F₁ = 7.680 × 0,014539 = 111,7 kN
F₂ = 15.360 × 0,014539 = 223,3 kN
F₃ = 23.040 × 0,014539 = 335,0 kN
F₄ = 30.720 × 0,014539 = 446,6 kN
F₅ = 32.000 × 0,014539 = 465,2 kN
Kontrol: 111,7 + 223,3 + 335,0 + 446,6 + 465,2 = 1.581,8 kN = Vt.

b) Kat kesme kuvvetleri, üstteki kat kuvvetlerinin toplamıdır:
V₅ = 465,2 kN
V₄ = 465,2 + 446,6 = 911,8 kN
V₃ = 911,8 + 335,0 = 1.246,8 kN
V₂ = 1.246,8 + 223,3 = 1.470,1 kN
V₁ = 1.470,1 + 111,7 = 1.581,8 kN

c) Taban devrilme momenti:
M = 111,7 × 3,2 + 223,3 × 6,4 + 335,0 × 9,6 + 446,6 × 12,8 + 465,2 × 16,0
M = 357,4 + 1.429,1 + 3.216,0 + 5.716,5 + 7.443,2 = 18.162 kN·m
Bileşke kuvvetin yüksekliği: M/Vt = 18.162/1.581,8 = 11,48 m (bina yüksekliğinin %72'si).

d) Zemin kat kesme kuvveti V₁ = 1.581,8 kN. Perdelerin payı:
0,72 × 1.581,8 = 1.138,9 kN ; perde başına 1.138,9/4 = 284,7 kN
Çerçevenin payı:
1.581,8 − 1.138,9 = 442,9 kN ; kolon başına 442,9/16 = 27,7 kN
Kolonda eğilme momentinin sıfır noktasının kolonun orta yüksekliğinde olduğu kabul edilirse, kolonun uçlarındaki moment:
M = 27,7 × 3,2/2 = 44,3 kN·m

**Yorum.** Kat kuvvetleri yukarı doğru artar; çatı katı ağırlık bakımından daha hafif olduğu hâlde en büyük kuvveti alır, çünkü yükseklik daha fazladır. Kat kesme kuvveti ise tabana doğru birikir. Zemin kattaki 1.581,8 kN'luk kesme kuvvetinin perdeler ve çerçeveler arasında nasıl paylaşılacağı rijitliklerine bağlıdır ve ayrı bir analizin konusudur; bu rijitlik oranı, perdelerin kesmenin çoğunu neden aldığını da belirler. Devrilme momenti ise çerçevenin dış kolonlarında eksenel kuvvet çiftine, perdelerde eğilme momentine dönüşür; temel ve kolon tasarımında bu moment de kullanılır. Perdeler zemin kat kesme kuvvetinin %72'sini taşıdığı için kolon başına düşen kesme yalnızca 27,7 kN'dur; kesmenin tamamı kolonlara paylaştırılsaydı kolon başına 1.581,8/16 = 98,9 kN, yani yaklaşık üç buçuk katı düşerdi. Çerçeve kolonlarındaki moment ise 44 kN·m mertebesindedir ve kolon kesiti için küçük bir değerdir.

## Problem 3: Kat ötelemesi ve göreli kat ötelemesi oranı

**Verilenler**

- Problem 2'deki azaltılmış kuvvetlerle yapılan elastik analizde kat döşemelerinin yatay ötelemeleri (mm): 3,6 - 8,2 - 12,5 - 16,1 - 18,9.
- Kat yüksekliği 3,20 m; toplam bina yüksekliği 16,0 m.
- Gerçek öteleme, eşit yer değiştirme kuralı gereği elastik ötelemenin R/I = 6 katıdır.
- Göreli kat ötelemesi oranı için bu örnekte varsayılan sınır 0,010'dur; yönetmelik gerçek sınırı yapı türüne ve dolgu duvarın bağlantısına göre kendisi verir.

**İstenen**

a) Her kat için göreli kat ötelemesi.
b) Gerçek göreli kat ötelemesi ve oranı.
c) Sınır kontrolü, çatı ötelemesinin yüksekliğe oranı.
d) Sınır 0,008 olsaydı gereken rijitlik artışı.

**Çözüm**

a) Elastik göreli ötelemeler, ardışık döşeme ötelemelerinin farkıdır:
Δ₁ = 3,6 mm
Δ₂ = 8,2 − 3,6 = 4,6 mm
Δ₃ = 12,5 − 8,2 = 4,3 mm
Δ₄ = 16,1 − 12,5 = 3,6 mm
Δ₅ = 18,9 − 16,1 = 2,8 mm

b) Gerçek ötelemeler 6 ile çarpılarak bulunur ve kat yüksekliği 3.200 mm'ye bölünür:
1. kat: 6 × 3,6 = 21,6 mm ; 21,6/3.200 = 0,00675
2. kat: 6 × 4,6 = 27,6 mm ; 27,6/3.200 = 0,00863
3. kat: 6 × 4,3 = 25,8 mm ; 25,8/3.200 = 0,00806
4. kat: 6 × 3,6 = 21,6 mm ; 21,6/3.200 = 0,00675
5. kat: 6 × 2,8 = 16,8 mm ; 16,8/3.200 = 0,00525

c) En büyük oran 2. katta 0,00863'tür ve 0,010'u aşmaz; sınır sağlanır, bu katta yaklaşık %14 pay vardır. Çatı ötelemesi:
δ₅ = 6 × 18,9 = 113,4 mm ; 113,4/16.000 = 0,0071

d) Sınır 0,008 olsaydı 2. kat (0,00863) ve 3. kat (0,00806) sağlamazdı. En elverişsiz katta gereken azalma:
0,00863/0,008 = 1,079
Rijitlik bütün binada artırılırsa periyot kısalır ve azalan kolda kuvvet de büyür; öteleme yalnızca 1/√k ile azaldığından rijitliğin yaklaşık 1,079² = 1,16 katına, yani %16 artırılması gerekir (periyot 0,51 s'ye iner, hâlâ azalan koldadır). Yalnızca 2. kat periyodu pek değiştirmeden yerel olarak rijitleştirilirse %8 yeter; 3. kat için de yaklaşık %1'lik bir artış gerekir.

**Yorum.** En büyük oran taban katında değil, ikinci kattadır; perde–çerçeve sistemlerde taban katını perdenin ankastre ucu tuttuğundan en büyük göreli öteleme çoğu zaman bir iki kat yukarıda görülür. Yapı sınırı sağlıyor, ama pay dar. Sınır aşılsaydı çözüm, dayanımı değil rijitliği artıran bir müdahale olurdu. Problem 1(d)'deki gibi periyodu 0,55 s'den 0,35 s'ye indiren bir rijitlik artışı, k ∝ 1/T² olduğundan rijitliği (0,55/0,35)² = 2,47 katına çıkarır. Kuvvet yalnızca %10 arttığı için ötelemeler kabaca 1,10/2,47 = 0,45 katına, yani en elverişsiz katta yaklaşık 0,0038'e iner. Rijitlik ile öteleme arasındaki bu ters ilişki, perde eklemenin neden öteleme sınırını sağlamanın en doğrudan yolu olduğunu açıklar. Sınırın 0,010'dan 0,008'e inmesi, yani yüzde yirmi sıkılaşması, aynı binada iki katın sağlanamamasına yol açar. Öteleme kontrolü, analizin sonunda yapılan bir onay işleminden çok, rijitlik kararını yönlendiren bir ölçüttür; bu örnekte 2. ve 3. katlar, sınır 0,008 alınsaydı öteleme açısından yetersiz kalırdı.

## Kabullerin okunması

Üç problemin sonuçları, birlikte okunması gereken kabullere dayanır. Ağırlıklar ölü yük ile hareketli yükün katılan kısmını içerir; periyot modal analizden gelir ve çatlamış kesit rijitliğine dayanır; spektrum sadeleştirilmiştir ve zemin sınıfının etkisi SDS ile SD1'in içindedir; R = 6, sistemin yeterince sünek ayrıntılandırıldığını varsayar; öteleme sınırı bir örnek değerdir. Bu kabullerden birini değiştirmek sonucu değiştirir. Ağırlık %10 artarsa taban kesme kuvveti de %10 artar. Periyot 0,55 s yerine 0,50 s çıkarsa spektral ivme 0,818 g'den 0,90 g'ye, yani %10 yükselir. Bu duyarlılık, hesabı tek bir sayıya bağlamak yerine, kabullerin değişiminde sonucun nasıl oynadığına bakmak gerektiğini gösterir; periyodu yaklaşık yüzde on belirsiz olan bir binanın taban kesme kuvveti de aynı oranda belirsizdir.
