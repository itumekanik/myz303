---
dal: yapi-statigi
tur: vaka
baslik: Ankastre sanılan kolon tabanı
dil: tr
---

# Ankastre sanılan kolon tabanı

Bir proje bürosu, bir ilçede yapılacak yarı açık depo için çelik portal çerçeveler tasarlıyordu. Her çerçevenin açıklığı 12 m, kolon yüksekliği 5 m, çerçeveler arası 6 m idi; çatı örtüsü olarak hafif sandviç panel düşünülmüştü, bu yüzden çatı yükü küçük, kar yükü ise belirleyiciydi. Kiriş ve kolonlar kaynaklı I profillerdi: kirişin eylemsizlik momenti 48.000 cm⁴, kolonun 24.000 cm⁴. Çatıdan ve öz ağırlıktan gelen yük, hesap düzeyinde, bir çerçevenin kirişine 20 kN/m olarak aktarılıyordu. Modeli büroya yeni katılmış bir mühendis kurmuş, programı çalıştırmış, çıktıları klasöre koymuştu. Büronun bir kuralı vardı: kıdemli mühendis, imzalamadan önce her yeni tip çerçeve için çözümün bir elle kontrolünü yapardı.

## Elle kontrol

Cuma öğleden sonra kıdemli mühendis klasörü açtı. Önce programın verdiği sayılara baktı: kirişin orta noktasında 191 kN·m, kolon–kiriş köşesinde 169 kN·m, kolon tabanında 84 kN·m moment, tabanda 50,5 kN yatay tepki. Sonra çerçevenin detay çizimine baktı. Kolon tabanında ince bir taban levhası ve levhanın ortasına yakın iki ankraj bulonu vardı. Bu detay, tabanı bir mafsal olarak düşünerek çizilmişti: iki bulon birbirine 0,20 m uzaktaydı ve bu kadar küçük bir kolla moment taşıyamazdı.

Hesap kâğıdına çerçevenin hiperstatik olduğunu hatırlatan bir not yazdı ve kendi çözümüne başladı. Mafsallı tabanlı bir portal çerçeve bir kez hiperstatik bir sistemdir, bilinmeyen yatay itme H'dir ve uygunluk koşulu çerçevenin kolon tabanlarının birbirinden uzaklaşmamasıdır. Kiriş ile kolonun rijitlik oranı k = (48.000/24.000)·(5/12) = 0,833 olarak bulundu. Düzgün yayılı yük taşıyan, tabanları mafsallı çerçeve için

H = q·L²/(4·h·(2·k + 3)) = 20·144/(4·5·4,667) = 30,9 kN

ve köşe momenti H·h = 30,9·5 = 154,3 kN·m çıktı. Basit kirişin q·L²/8 = 360 kN·m'lik momentinden köşe momentini çıkarınca kiriş ortası 205,7 kN·m oldu.

Programın sonucuyla elle hesap uyuşmuyordu: ortada 191'e karşı 206, köşede 169'a karşı 154. Köşe momenti programda daha büyük, orta moment daha küçüktü. En çarpıcısı, tabandaki momentti: elle hesapta sıfır, programda 84 kN·m. İlk olarak kendi formülünden şüphelendi. Aynı çerçeve için ankastre taban formülünü de uyguladı: H = 20·144/(4·5·2,833) = 50,8 kN ve taban momenti q·L²/(12·(k + 2)) = 84,7 kN·m. Bu sayılar programın verdiği 50,5 kN ve 84 kN·m ile hemen hemen aynıydı. Yani program, tabanları ankastre almıştı.

Bu kontrolün bir yanı daha vardı. Aynı çerçeve için iki sınır bellidir: iki ucu mafsallı basit kirişte açıklık momenti q·L²/8 = 360 kN·m, iki ucu tam ankastre kirişte q·L²/24 = 120 kN·m olur; gerçek çerçevenin değeri bu ikisinin arasında kalmak zorundadır. Hem programın 191 kN·m'si hem de elle bulunan 206 kN·m aralığın içindeydi. Yani bu kaba kontrol hatayı yakalayamazdı; yakalayan, detayın okunması ve yatay itmenin elle bulunması oldu.

## Ne olmuştu

Kıdemli mühendis genç meslektaşını çağırdı. Modeli birlikte açtılar. Mesnet tanımlarında kolon ayaklarında üç serbestlik derecesinin de, yani yatay ve düşey ötelemenin ve dönmenin, tutulduğunu gördüler. Genç mühendis bunu bilerek seçmemişti: model şablonunda mesnetler varsayılan olarak ankastre geliyordu ve o, "kolon temele bağlı" diye değiştirmemişti. Detay çizimine bakmamıştı; çizimi başka bir mühendis hazırlamıştı.

Genç mühendis önce sonuçların doğru olduğunu savundu: programın çıktıları kendi içinde tutarlıydı, mesnet tepkilerinin toplamı yüke eşitti. Kıdemli mühendis bunu kabul etti; sorun hesabın tutarsızlığı değil, modelin gerçek yapıyla örtüşmemesiydi.

Temel çizimini hazırlayan mühendis de ankastre modelin tepkilerini kullanmıştı. Tabandaki 84 kN·m'lik moment, 120 kN'luk düşey tepkiyle birlikte düşünüldüğünde yaklaşık 0,70 m'lik bir kaçıklık demekti; 2 m genişliğinde bir temelde bu, taban basıncının bir kenarda sıfıra inmesine ve temelin kalkma eğilimine yol açardı. Temeli büyütmeyi düşünüyordu. Tabanlar mafsallıysa moment hiç gelmeyecekti ve temel yalnızca düşey kuvveti ve 30,9 kN'luk yatay kuvveti taşıyacaktı. Yanlış model temeli gereksiz yere büyütecek, kolon tabanını da gerçekte olmayan bir momente göre tasarlatacaktı.

Fark mesnetteydi: programdaki ankastre taban dönmeyi de tuttuğu için kolon tabanına 84 kN·m'lik bir moment yüklüyordu. Bu momenti 0,20 m aralıklı iki bulonla taşımak için çekme tarafındaki bulona yaklaşık 84,7/0,20 ≈ 424 kN çekme gelmesi gerekirdi; detay buna dayanamazdı. Daha kötüsü, ankastre kabulü sistemi üç kez hiperstatik yapmıştı. Gerçekteki sistem bir kez hiperstatikti. Programa göre, daha çok bağ vardı ve çerçeve daha rijit davranıyordu.

## Sonuçlar nasıl değişti

Mühendisler tabanlardaki dönme serbestlik derecelerini serbest bıraktı ve çözümü yeniden çalıştırdı. Programın yeni sonuçları elle hesapla aynıydı: yatay tepki 30,8 kN, köşe momenti 154,1 kN·m, orta moment 205,9 kN·m, taban momenti sıfır. Kiriş orta momenti yüzde 8 artmıştı ve ilk modelin sonucuna göre sıkı seçilmiş profil bu momenti taşımıyordu. Kirişin hizmet yükleri altındaki orta sehimi de yaklaşık 16,7 mm'den 18,6 mm'ye çıkmıştı; bu, büronun kendine koyduğu açıklığın 1/500'ü, yani 24 mm sınırının altında kalıyordu. Kirişin profili, eğilme kapasitesi yüzünden bir boy büyütüldü.

Yanal rijitlik için de bir deneme yaptılar. Köşeye 10 kN'luk yatay yük koyduklarında, ankastre modelde köşenin yatay yer değiştirmesi 1,6 mm, doğru modelde 6,6 mm çıktı. Rijitlik yani birim yer değiştirme başına gereken kuvvet, yaklaşık dört kat azalmıştı. Rüzgâr altında kolonların üst ucunun ne kadar öteleneceği, ilk modelde dört kat küçük hesaplanmıştı. Kolonlarda eksenel kuvvet ise iki modelde de aynı kaldı: her kolon 120 kN'luk düşey tepkiyi eksenel basınç olarak taşıyordu, değişen yalnızca eğilme tarafıydı. Kolonların kendisinde ise taban momentinin sıfır çıkması işi hafifletmişti: kolon kesiti daha küçük moment taşıyacaktı ve temel de momentsiz tasarlanabilecekti.

## Sonrası

Mesnet tipinin yanlış girilmesi, denge denklemlerine bakıldığında fark edilemezdi. Her iki modelde de düşey tepkiler 120 kN'du, yatay tepkiler iki kolonda eşitti ve yük toplamı mesnet toplamıyla tutuyordu. Denge, her iki modelde de sağlanıyordu; farkı yalnızca uygunluk koşulu, yani tabanda dönmenin serbest olup olmadığı yaratıyordu. Hatayı bulan şey, kıdemli mühendisin elle hesapladığı H ve moment değerleriydi.

Büro o hafta bir kural ekledi: modelde mesnet tipleri, varsayılana güvenilmeden, detay çizimiyle tek tek eşleştirilerek işaretlenecek ve kontrol notuna "mesnet tipi detaydan alındı" satırı yazılacaktı. Kıdemli mühendis de kâğıdına, imzaladığı çıktının köşesine, elle hesapla programın farkını yüzde olarak yazmaya başladı. Bir fark yüzde onu aşıyorsa dosya bir daha açılıyordu.

Genç mühendis aynı hafta, kendi başına, elle çözümü kâğıda dökmeyi ve programla karşılaştırmayı alışkanlık hâline getirdi. Bir sonraki projede mesnet tipleri detaydan alındı; ilk çalıştırmada elle hesapla programın farkı yüzde ikinin altında kaldı. Depo çerçevelerinin imalatı, kolon tabanlarındaki iki bulonlu detayla, hiçbir değişiklik yapılmadan sürdü; değişen yalnızca kiriş profili ve hesap dosyasıydı. Hesap raporunun ekine, kolon tabanları için ayrı bir kabul notu eklendi: tabanlar mafsallı alınmıştır, bağlantı detayı çizimdeki taban levhası ve iki bulondur, çizimdeki herhangi bir değişiklik modelin yeniden çalıştırılmasını gerektirir.
