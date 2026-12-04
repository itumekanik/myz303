---
dal: celik
tur: cozumlu-ornek
baslik: Çözümlü örnekler: bulonlu birleşim, kenar mesafeleri ve köşe kaynak
dil: tr
---

# Çözümlü örnekler: bulonlu birleşim, kenar mesafeleri ve köşe kaynak

Üç problemde de çelik S235'tir (fy = 235 MPa, fu = 360 MPa), bulonlar 8.8 sınıfıdır (fub = 800 MPa); bulon, kaynak ve net kesit dayanımları γM2 = 1,25 ile, öngermeli bulonun kayma direnci γM3 = 1,25 ile bölünür; brüt kesitte akma için γM0 = 1,00'dır. Bulon için kesme dayanımı Fv,Rd = αv · fub · A / γM2 ve ezilme dayanımı Fb,Rd = k1 · αb · fu · d · t / γM2 ifadeleriyle bulunur. Burada αv = 0,6 alınmıştır; kesme düzlemi bulonun dişli kısmından geçer ve A, bulonun gerilme alanıdır. Kenar mesafeleri ve aralıklar için bu örneklerde kabul edilen alt sınırlar şunlardır: kuvvet doğrultusunda kenar mesafesi e1 ≥ 1,2·d0, aralık p1 ≥ 2,2·d0; kuvvete dik kenar mesafesi e2 ≥ 1,2·d0, aralık p2 ≥ 2,4·d0. Kendi yönetmeliğinizdeki değerlerle karşılaştırın.

## Problem 1: Tek kesmeli bulonlu birleşimde bulon sayısı

**Verilenler.** İki levha 180 mm × 10 mm kesitlidir ve bindirmeli birleşir. Birleşimde M20 8.8 bulonlar (gerilme alanı A = 245 mm², delik çapı d0 = 22 mm) kullanılacak. Her bulon tek kesme düzleminde çalışır. Bulonlar kuvvet doğrultusunda iki sıra, her sırada iki bulon olacak biçimde dizilmiştir: e1 = 40 mm, p1 = 70 mm, e2 = 40 mm, p2 = 100 mm. Tasarım kuvveti FEd = 300 kN.

**İstenen.** Bir bulonun dayanımı, gereken bulon sayısı ve levhanın net kesit kontrolü. Ayrıca aynı birleşim sürtünmeyle çalışan öngermeli 10.9 bulonlarla yapılsaydı kaç bulon gerekeceği.

**Çözüm.** Bulonun kesme dayanımı:

Fv,Rd = 0,6 × 800 × 245 / 1,25 = 94.080 N = 94,08 kN.

Ezilme için önce katsayılar bulunur. Uç bulonda αd = e1 / (3·d0) = 40 / 66 = 0,606. αb, αd ile fub/fu = 800/360 = 2,22 ve 1,0 değerlerinin en küçüğüdür; burada 0,606'dır. Yan kenar için k1 = min(2,8·e2/d0 − 1,7; 2,5) = min(3,39; 2,5) = 2,5. Ezilme dayanımı:

Fb,Rd = 2,5 × 0,606 × 360 × 20 × 10 / 1,25 = 87.273 N = 87,27 kN.

Bindirmeli birleşimde her bulon, iki levhadan birinin ucuna yakındır; bu nedenle bütün bulonlar için uç bulon değeri alınır. Bir bulonun dayanımı min(94,08; 87,27) = 87,27 kN'dur, belirleyici olan ezilmedir. Gereken bulon sayısı 300 / 87,27 = 3,44 olduğundan dört bulon seçilir. Dört bulonun dayanımı 4 × 87,27 = 349,1 kN; kontrol: 300 / 349,1 = 0,86 ≤ 1.

Levhanın ilk bulon sırasındaki net kesiti, iki delik düşülerek bulunur: An = (180 − 2 × 22) × 10 = 1360 mm². Nu,Rd = 0,9 × 1360 × 360 / 1,25 = 352.512 N = 352,5 kN ≥ 300 kN, levha da yeterlidir. Brüt kesitin akma dayanımı 180 × 10 × 235 = 423 kN'dur.

Öngermeli seçenekte bulon M20 10.9'dur ve öngerme kuvveti Fp,C = 0,7 × 1000 × 245 = 171,5 kN'dur. Sürtünme yüzeyi kumlanıp alkali çinko silikat boyayla kaplanmış kabul edilerek μ = 0,4 alınır (yalnızca kumlanmış, gevşek pası alınmış bir yüzeyde bu değer 0,5'tir). Bir sürtünme yüzeyinde bir bulonun kayma direnci, normal delik için:

Fs,Rd = ks · n · μ · Fp,C / γM3 = 1 × 1 × 0,4 × 171,5 / 1,25 = 54,9 kN.

Burada ks = 1 (normal delik), n = 1 (tek sürtünme yüzeyi) ve γM3 = 1,25'tir. 300 / 54,9 = 5,47 olduğundan altı bulon gerekir; altı bulonun kayma direnci 329,3 kN'dur.

**Yorum.** Bu birleşimde levha kalınlığı ve kenar mesafesi bulonun dayanımını sınırlıyor. Levha 12 mm olsaydı ezilme dayanımı 104,7 kN'a çıkardı ve bu kez 94,08 kN'luk kesme dayanımı belirleyici olurdu. Ezilmenin belirleyici olması aslında istenen bir durumdur: çelik levha delik kenarında akarak uyarı verir ve sünek davranır, bulonun kesilmesi ise ani olur. Kesme belirleyici olduğunda levhayı kalınlaştırmak bir şey kazandırmaz; çare bulon çapını ya da sayısını artırmaktır. Ezilme belirleyiciyken ise kenar mesafesini artırmak, levhayı kalınlaştırmak kadar işe yarar. Öngermeli bulonlu seçenek aynı kuvvet için dört yerine altı bulon istiyor; karşılığında birleşim servis yükü altında hiç kaymıyor ve bulon, delik duvarına hiç dayanmıyor. Titreşen ya da yönü değişen yüklerde bu üstünlük, bulon sayısındaki artışa değer.

## Problem 2: Kenar mesafelerinin en küçük değerleri

**Verilenler.** 10 mm kalınlıklı bir levhaya M16 8.8 bulonlarla (A = 157 mm², d0 = 18 mm) bir çubuk bağlanıyor. Üç bulon, kuvvet doğrultusunda tek sıra hâlinde dizilecek. Levha genişliği 80 mm olacağından e2 = 40 mm'dir; bu değer k1 = 2,5 alınabilmesi için gerekli yaklaşık 1,5·d0 = 27 mm'nin üstündedir.

**İstenen.** (a) En küçük kenar mesafesi ve bulon aralığı ile levhanın en küçük boyu. (b) e1 = 22 mm ile e1 = 36 mm için uç bulonun ezilme dayanımı; kesme dayanımıyla karşılaştırma.

**Çözüm.** (a) Alt sınırlar: e1,min = 1,2 × 18 = 21,6 mm; p1,min = 2,2 × 18 = 39,6 mm. Üç bulonun bulunduğu sırada, bulonların uçlara ve birbirine en yakın hâli için levha boyu:

L = 2 × 21,6 + 2 × 39,6 = 122,4 mm → uygulamada 125 mm.

(b) Bulonun kesme dayanımı Fv,Rd = 0,6 × 800 × 157 / 1,25 = 60.288 N = 60,29 kN. Uç bulonda ezilme, αb = αd = e1 / (3·d0) ile hesaplanır.

e1 = 22 mm: αd = 22 / 54 = 0,407; Fb,Rd = 2,5 × 0,407 × 360 × 16 × 10 / 1,25 = 46.900 N = 46,9 kN.
e1 = 36 mm: αd = 36 / 54 = 0,667; Fb,Rd = 2,5 × 0,667 × 360 × 16 × 10 / 1,25 = 76.800 N = 76,8 kN.

Kenar mesafesinin üst sınırı da vardır. Bu örnekte e1,max = 4 · t + 40 mm kabul edilirse e1,max = 4 × 10 + 40 = 80 mm bulunur; seçilen 36 mm bu sınırın çok altındadır. Üst sınır, kenara uzak kalan bulonun levha kenarını tutamayıp aralığa nem girmesini önlemek içindir.

**Yorum.** Alt sınıra yakın bir kenar mesafesi ile uç bulonun dayanımı 46,9 kN'a düşüyor ve ezilme, 60,29 kN'luk kesme dayanımının altında kalıyor. Kenar mesafesi 36 mm'ye, yani 2·d0'a çıkarılınca ezilme 76,8 kN olur ve uç bulonda belirleyici olan bulonun kesilmesi olur: dayanım 46,9 kN'dan 60,29 kN'a, yaklaşık yüzde 29 artar. Aradaki bulonlarda ise p1 = 39,6 mm ile ezilme dayanımı 55,7 kN'dur; onlarda da kesmenin belirleyici olması için aralık yaklaşık 42 mm'ye çıkarılmalıdır. Levha boyu ise 125 mm'den, 2 × 36 + 2 × 39,6 = 151,2 mm hesabıyla, uygulamada 155 mm'ye çıkar. Levhayı birkaç santimetre uzatmak, bulonun dayanımını yükseltmenin en ucuz yoludur; bulon sayısını artırmak çoğu zaman daha pahalıdır.

## Problem 3: Yan köşe kaynakların boyu

**Verilenler.** 80 mm × 8 mm kesitli bir düz levha, düğüm levhasına bindirilerek iki yan köşe kaynakla bağlanıyor. Dikişler kuvvet doğrultusuna paraleldir, her biri levhanın bir kenarındadır. Dikiş kalınlığı a = 4 mm (kenar uzunluğu yaklaşık 5,7 mm). Tasarım çekme kuvveti FEd = 120 kN. Kaynak dayanımı için basitleştirilmiş yöntem kullanılır: fvw,d = fu / (√3 · βw · γM2) ve βw = 0,8 (S235). Dikişin etkili boyu, dikiş boyundan 2·a düşülerek bulunur. Kuvvet doğrultusundaki dikişlerin etkili boyu, aralarındaki uzaklıktan, yani levha genişliğinden az olmamalıdır.

**İstenen.** Dikiş boyu.

**Çözüm.** Kaynağın hesap dayanımı:

fvw,d = 360 / (1,732 × 0,8 × 1,25) = 207,8 MPa.

Dikişin birim uzunluk dayanımı a · fvw,d = 4 × 207,8 = 831,4 N/mm'dir. İki dikişin toplam etkili boyu:

Σl = 120.000 / 831,4 = 144,3 mm.

Her dikişin etkili boyu 144,3 / 2 = 72,2 mm bulunur; bu değer levha genişliği olan 80 mm'den küçük olduğundan boy kuralı belirleyicidir ve etkili boy 80 mm alınır. Dikişlerin başı ve sonu için 2·a = 8 mm eklenince gerçek boy 88 mm olur; dikiş boyu 90 mm seçilir (etkili boy 82 mm). Kontrol: iki dikişin dayanımı 2 × 82 × 831,4 = 136.350 N = 136,3 kN ≥ 120 kN, oran 0,88. Levhanın kendisi de yeterlidir: Npl = 80 × 8 × 235 = 150,4 kN.

**Yorum.** Dikiş kalınlığını 5 mm'ye çıkarmak, birim boy dayanımını 1039 N/mm'ye yükseltir ve gereken etkili boyu her dikiş için 57,7 mm'ye indirir; ama bu değer levha genişliği olan 80 mm'nin altında kaldığı için boyu yine 90 mm'den az seçemezsiniz. Üstelik kalınlık 4 mm'den 5 mm'ye çıkınca dikişin kaynak metali hacmi yaklaşık yüzde 56 artar (25/16). Bu örnekte ince ve uzun dikiş, kalın ve kısa dikişten hem daha ekonomiktir hem de yükü kenarlara yığmaz. Dikiş kalınlığını 3 mm'ye indirirsek birim boy dayanımı 623,5 N/mm olur; her dikişin etkili boyu 96,2 mm, gerçek boyu 102,2 mm, uygulamada 105 mm çıkar. Kaynak metalinin hacmi dikiş kalınlığının karesi ve dikiş boyuyla orantılı olduğundan 3 mm'lik çözümde 9 × 105 = 945, 4 mm'lik çözümde 16 × 90 = 1440 birim kaynak metali harcanır; yani yaklaşık yüzde 34 daha azdır. Karşılığında dikiş boyu uzar ve kaynakçı daha uzun süre çalışır.
