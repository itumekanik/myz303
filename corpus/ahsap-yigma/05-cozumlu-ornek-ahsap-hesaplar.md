---
dal: ahsap-yigma
tur: cozumlu-ornek
baslik: Ahşap elemanlarda dört çözümlü örnek
dil: tr
---

# Ahşap elemanlarda dört çözümlü örnek

Bu örneklerde iğne yapraklı yapısal kereste kullanılmıştır. İzin verilen gerilmeler, elastisite modülü, çivi kapasitesi ve katsayılar, her problemde verilenler arasında belirtilen kabullerdir; gerçek bir projede bunlar kereste sınıfına, yük süresine ve nem koşuluna göre yönetmelikten alınır. Hesaplarda N ve mm birim çifti kullanılmış, 1 MPa = 1 N/mm² olarak alınmıştır. Kuvvet ve uzunluk birimlerinin karıştığı hesaplarda en sık yapılan hata birim dönüşümüdür; her adımın yanına birimi yazmak, 1 kN·m = 10⁶ N·mm ve 1 kN/m = 1 N/mm eşitliklerini akılda tutmak işi kolaylaştırır.

## Problem 1: Ahşap kirişte eğilme, kayma ve sehim

**Verilenler.** Basit mesnetli bir döşeme kirişi; açıklık L = 4,0 m, kesit b × h = 100 mm × 200 mm. Düzgün yayılı yük q = 3,0 kN/m (kirişin kendi ağırlığı dâhil, hizmet yükü). Elastisite modülü E = 10.000 MPa. Kabul edilen izin verilen değerler: eğilme gerilmesi 12 MPa, kayma gerilmesi 1,0 MPa, sehim sınırı L/250.

**İstenen.** Eğilme ve kayma gerilmelerini hesaplamak, en büyük sehimi sınırla karşılaştırmak.

**Çözüm.**

En büyük moment orta noktada oluşur: M = q·L²/8 = 3,0 × 4,0² / 8 = 6,0 kN·m = 6,0 × 10⁶ N·mm.

Kesit modülü W = b·h²/6 = 100 × 200² / 6 = 666.667 mm³. Eğilme gerilmesi σ = M / W = 6,0 × 10⁶ / 666.667 = 9,0 MPa. Bu değer izin verilen 12 MPa'nın altındadır (oran 0,75).

Mesnetteki kesme kuvveti V = q·L/2 = 3,0 × 4,0 / 2 = 6,0 kN. Dikdörtgen kesitte en büyük kayma gerilmesi τ = 1,5·V / (b·h) = 1,5 × 6.000 / (100 × 200) = 0,45 MPa. İzin verilen 1,0 MPa'dan küçüktür.

Sehim için atalet momenti I = b·h³/12 = 100 × 200³ / 12 = 6,667 × 10⁷ mm⁴ gerekir. Yayılı yükte orta nokta sehimi δ = 5·q·L⁴ / (384·E·I) ile hesaplanır. q = 3,0 N/mm ve L = 4.000 mm için L⁴ = 2,56 × 10¹⁴ mm⁴. Pay: 5 × 3,0 × 2,56 × 10¹⁴ = 3,84 × 10¹⁵. Payda: 384 × 10.000 × 6,667 × 10⁷ = 2,56 × 10¹⁴. Böylece δ = 15,0 mm. Sınır L/250 = 4.000 / 250 = 16 mm olduğundan koşul sağlanmıştır (oran 0,94).

**Yorum.** Eğilme ve kayma rahat, sehim ise sınırın hemen altında. Ahşap kirişlerde çoğu zaman belirleyici olan sehimdir, dayanım değil. Üstelik buradaki değer anlık sehimdir; kalıcı yük altında zaman içinde sehim büyüyeceği için gerçek projede ek bir kontrol gerekir. Kesit yüksekliğini 200 mm'den 220 mm'ye çıkarırsak, atalet momenti (220/200)³ = 1,331 kat artar ve sehim 15,0 / 1,331 = 11,3 mm'ye iner; eğilme gerilmesi ise yüksekliğin karesiyle azalır ve 6,0 × 10⁶ / (100 × 220² / 6) = 7,4 MPa olur. Sehim, yüksekliğe duyarlılığı en fazla olan büyüklüktür.

**Kendi ağırlığı kontrolü.** Verilen yükün kirişin kendi ağırlığını içerdiğini doğrulayalım. Kesit alanı 0,10 × 0,20 = 0,02 m², iğne yapraklı ahşabın birim hacim ağırlığı 5 kN/m³ alınırsa kirişin ağırlığı 0,02 × 5 = 0,10 kN/m olur; bu, toplam 3,0 kN/m'lik yükün yaklaşık %3'üdür ve yük içinde zaten sayılmıştır.

**Uzun süreli sehim.** Yükün 2,0 kN/m'si kalıcı, 1,0 kN/m'si değişken olsun; sürünme katsayısı 0,6 ve son sehim sınırı yine L/250 kabul edilsin. Anlık sehim yükle orantılı olduğundan kalıcı yükün payı 15,0 × 2,0 / 3,0 = 10,0 mm, değişken yükün payı 5,0 mm'dir. Sürünmeyle kalıcı kısım 10,0 × (1 + 0,6) = 16,0 mm olur ve son sehim 16,0 + 5,0 = 21,0 mm bulunur. Bu değer 16 mm'lik sınırı aşar; 100 × 200 mm'lik kesit uzun süreli koşulda yetersizdir. 100 × 220 mm'lik kesitte son sehim 21,0 / 1,331 = 15,8 mm olur ve sınır sağlanır (oran 0,99). İlk bakışta yeterli görünen kiriş, sürünme hesaba katıldığında büyütülmek zorunda kaldı.

## Problem 2: Nem değişiminin yarattığı boyut farkı

**Verilenler.** Bir odanın zemini 150 mm genişliğinde iğne yapraklı tahtalarla kaplanacak; oda genişliği boyunca tahtalar yan yana dizildiğinde 3,60 m'yi dolduruyor. Tahtalardan alınan bir numunenin ıslak kütlesi 62,4 g, fırın kuru kütlesi 52,0 g. Isıtılan odada denge nem içeriği %10 kabul edilmiştir. Enine doğrultuda nem içeriğindeki her %1'lik değişim boyutu %0,2 değiştirir (kabul). Nem içeriği lif doygunluk noktasının altındadır.

**İstenen.** Tahtaların nem içeriğini bulmak; kuruma sonrası tek bir tahtadaki ve oda genişliği boyunca toplam boyut kaybını hesaplamak; tahtalar %12 nemde gelseydi sonucu karşılaştırmak.

**Çözüm.**

Nem içeriği u = (m ıslak − m kuru) / m kuru × 100 = (62,4 − 52,0) / 52,0 × 100 = %20,0.

Tahta sayısı 3.600 / 150 = 24'tür. Denge nemine inerken nem içeriği 20,0 − 10 = 10 puan azalır. Enine birim boyut değişimi 10 × %0,2 = %2,0 olur. Tek tahtadaki daralma 150 × 0,020 = 3,0 mm, 24 tahtada toplam 24 × 3,0 = 72 mm'dir.

Tahtalar %12 nemde gelseydi nem farkı 12 − 10 = 2 puan, birim değişim 2 × %0,2 = %0,4, tek tahtada 150 × 0,004 = 0,6 mm, toplamda 24 × 0,6 = 14,4 mm olurdu.

**Yorum.** Nemli tahtalar yerine dizilirse her derzde yaklaşık 3 mm, oda boyunca toplam yedi santimetreye varan aralık açılır; %12'de gelen kerestede aynı olay 14 mm'ye iner. Kerestenin, kullanılacağı ortamın denge nem içeriğine yakın bir nemle yerleştirilmesi bu yüzden arzu edilir. Hesapta liflere paralel yöndeki boyut değişimi ihmal edilmiştir; bu doğrultudaki katsayı enine olandan çok daha küçüktür.

**Ek soru: şişme.** Aynı tahtalar şantiyede yağmur yiyip nem içeriği %12'den %20'ye çıkarsa nem farkı 8 puan, birim boyut artışı 8 × %0,2 = %1,6 olur. Bir tahta 150 × 0,016 = 2,4 mm genişler, 24 tahtada toplam 24 × 2,4 = 57,6 mm'ye ulaşır. Tahtalar duvarlar arasına sıkı döşenmişse bu genleşme gidecek yer bulamaz, zemin kabarır ve tahtalar birbirine bastığı yerde ezilir. Kereste bu nedenle şantiyede yağmurdan korunarak bekletilir.

## Problem 3: Çivili birleşimde çivi sayısı

**Verilenler.** Bir çatı makasında 50 mm kalınlığında ve 100 mm genişliğinde iki ahşap parça yan yana bindirilip çivilenecek (tek kesitli birleşim). Parçalar arasında F = 6,0 kN'luk çekme kuvveti aktarılacak. Çivi çapı d = 4,0 mm, boyu 90 mm. Bir çivinin tek kesitte izin verilen yük kapasitesi R = 0,55 kN alınmıştır. Yerleşim kuralları (örnek için kabul edilen değerler, çivi çapı cinsinden): liflere paralel doğrultuda çiviler arası en az 10d, liflere dik doğrultuda en az 5d, yüklü uca (kuvvetin parçayı çektiği uca) en az 15d, yüksüz uca en az 10d, kenara en az 5d; ikinci elemana giren çivi boyu en az 8d.

**İstenen.** Çivi sayısını, yerleşimini ve bindirme boyunu belirlemek.

**Çözüm.**

Gerekli çivi sayısı n = F / R = 6,0 / 0,55 = 10,9. En az 11 çivi gerekir; simetri için iki sıra, her sırada altı çivi, toplam 12 çivi seçilir.

Çivi boyu kontrolü: 90 mm'lik çivi, ilk parçanın 50 mm'sini geçer, ikinci parçaya 90 − 50 = 40 mm girer. 8d = 32 mm olduğundan koşul sağlanır.

Aralıklar: paralel doğrultuda 10d = 40 mm, dik doğrultuda 5d = 20 mm, yüklü uca 15d = 60 mm, yüksüz uca 10d = 40 mm, kenara 5d = 20 mm. Parça genişliği 100 mm olduğundan sıralar kenardan 30 mm içeriye yerleştirilir; kenar mesafesi 30 mm ≥ 20 mm, sıralar arası uzaklık 40 mm ≥ 20 mm olur. Bir sıradaki altı çivi arasında beş aralık vardır. Bindirmenin iki ucu da birer parçanın yüklü ucudur, çünkü çekmede her parçanın çivileri kendi ucuna doğru bastırır. Gerekli bindirme boyu 60 + 5 × 40 + 60 = 320 mm bulunur. İkinci sıra 20 mm kaydırılırsa iki sıranın çivileri aynı enine kesite gelmez ve yarılma riski azalır; bindirme bu durumda 340 mm olur.

Kapasite kontrolü: 12 × 0,55 = 6,6 kN ≥ 6,0 kN. Kullanım oranı 6,0 / 6,6 = 0,91.

**Yorum.** Çivi sayısını belirleyen yalnızca kuvvet değil, yerleşim kuralları olmuştur; çiviler daha sık dizilemediği için bindirme 340 mm'ye uzamıştır. Parça bu boyu karşılamıyorsa çivi yerine bulon ya da çelik levha kullanılır.

Hesapta çivi kapasitesi kuru ahşap için alınmıştır. Islak ahşaba çakılan çiviler, ahşap kurudukça gevşeyebilir; bu nedenle birleşim nem içeriği yüksek kerestede yapılacaksa kapasite azaltılır ya da kereste kurumadan çivilenmez.

## Problem 4: Ahşap dikmede basınç, burkulma ve mesnet kontrolü

**Verilenler.** Bir çatı aşığını taşıyan dikme; kesit 100 mm × 100 mm, boy 2,4 m, iki ucu mafsallı kabul edilebilir (burkulma boyu 2,4 m). Eksenel basınç kuvveti N = 25 kN. Elastisite modülü, güvenli tarafta kalmak için E = 8.000 MPa alınmıştır. Kabul edilen izin verilen değerler: liflere paralel basınç 8,0 MPa, liflere dik basınç 2,0 MPa, burkulma güvenlik oranı en az 3. Dikme, altta 100 mm genişliğinde yatay bir ahşap taban kirişine oturmaktadır.

**İstenen.** Basınç gerilmesini, burkulma güvenliğini ve mesnetteki liflere dik basıncı kontrol etmek.

**Çözüm.**

Alan A = 100 × 100 = 10.000 mm². Basınç gerilmesi σ = N / A = 25.000 / 10.000 = 2,5 MPa < 8,0 MPa (oran 0,31).

Atalet momenti I = 100 × 100³ / 12 = 8,333 × 10⁶ mm⁴. Atalet yarıçapı i = √(I / A) = √833,3 = 28,87 mm; narinlik λ = 2.400 / 28,87 = 83,1.

Euler burkulma yükü N_cr = π²·E·I / L_k² = 9,870 × 8.000 × 8,333 × 10⁶ / 2.400² = 114.200 N ≈ 114,2 kN. Güvenlik oranı 114,2 / 25 = 4,57 ≥ 3; koşul sağlanır.

Mesnetteki liflere dik basınç: dikmenin tabanı taban kirişinin liflerine dik bastığından σ₉₀ = 25.000 / 10.000 = 2,5 MPa olur ve izin verilen 2,0 MPa'yı aşar. Gereken temas alanı 25.000 / 2,0 = 12.500 mm²; kiriş genişliği 100 mm olduğundan, kiriş boyunca 125 mm uzunluk gerekir. Dikmenin altına 130 mm uzunluğunda, 100 mm genişliğinde bir çelik levha konursa temas alanı 13.000 mm² olur ve σ₉₀ = 25.000 / 13.000 = 1,92 MPa ≤ 2,0 MPa sağlanır.

**Yorum.** Dikme basınçta da burkulmada da rahat; sorun altındaki kirişte. Ahşap yapılarda sık görülen durum budur: kuvvet dikmenin liflerinden sorunsuz geçer, ama liflere dik doğrultuda ezilebilen kirişe binince tehlike başlar. Çelik levha yükü yaymasına yardım eder; bu hesapta levhanın yeterince rijit olduğu ve yükü bütün alana düzgün yaydığı varsayılmıştır. Dikmenin orta noktası bir çapraz bağla yanal olarak tutulursa burkulma boyu 1,2 m olur ve Euler yükü dört katına, 114,2 × 4 = 456,9 kN'a çıkar; böylece burkulma, dikmenin yük taşımasını artık sınırlamaz.
