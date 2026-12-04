---
dal: mekanik
tur: soru-cevap
baslik: Statik dersinden öğrenci soruları
dil: tr
---

# Statik dersinden öğrenci soruları

**Soru:** Hocam, moment denklemini yazarken istediğim noktayı seçebiliyorum. Her noktada başka bir denklem çıkmaz mı? Hangisi doğru?

**Cevap:** Çıkar, ama hepsi doğrudur, çünkü aynı bilgiyi başka bir yazılışla söylerler. Cisim dengede ve kuvvetlerin bileşkesi sıfırsa, bir noktaya göre moment toplamı sıfır çıkıyorsa başka bir noktaya göre de sıfır çıkar. Nedeni şu: momenti A'dan B'ye taşırsanız, toplam momente bileşke kuvvetin B'ye göre momenti kadar bir fark eklenir; bileşke sıfır olduğu için fark da sıfırdır. Yani yeni bir nokta seçmek yeni bir bilgi vermez, yalnızca denklemin görünüşünü değiştirir.

Seçimi işimize gelecek biçimde yaparız. Bilinmeyen birkaç kuvvetin etki çizgilerinin kesiştiği noktayı seçerseniz o kuvvetler momentten düşer ve denklemde tek bilinmeyen kalır. Mesela 6 m açıklıklı bir kirişte A'da iki, B'de bir bilinmeyen var. A'ya göre moment alırsanız Ax ve Ay'nin kolu sıfır olur ve denklemde yalnızca By kalır; çözümü tek satırda bulursunuz. Dikkat edeceğiniz tek nokta: iki moment denklemi ile bir kuvvet denklemi de yazabilirsiniz, ama üçüncü bir noktaya göre yazacağınız dördüncü denklem yeni bir bilinmeyeni çözmez. Yazarsanız, çözümü kontrol etmek için kullanın.

**Soru:** Sürtünme kuvveti neden temas alanına bağlı değil? Geniş bir lastik, dar bir lastikten daha çok tutmaz mı?

**Cevap:** Çoğu katı yüzey çifti için tutmaz; sürtünme kuvveti yalnızca yüzeyler arasındaki dik kuvvete ve yüzeylerin cinsine bağlıdır. Sezgimiz, daha büyük alanın daha çok sürtünme demek olduğunu söyler; ama gözümüzle gördüğümüz temas alanı gerçek temas alanı değildir. İki katı yüzey mikroskopta bakıldığında tepeciklerden oluşur ve yalnızca bu tepeciklerin uçlarında temas eder. Gerçek temas alanı, görünen alanın çok küçük bir kesridir. Yük artınca tepecikler biraz ezilir, temas alanı büyür; temas alanı yüke orantılı artar. Yani gerçek alan dik kuvvetle orantılıdır, görünen alanla değil.

Kasayı yan yatırıp aynı ağırlığı daha geniş bir yüzeye yaydığınızda, her tepeciğe düşen yük azalır; ama temas eden tepecik sayısı aynı oranda artar ve toplam gerçek alan değişmez. Bu kural kauçuk ve çok yumuşak malzemelerde tam sağlanmaz; lastiğin yola tutunması ısıya, hıza ve yüzeyin nemine de bağlıdır. Geniş lastiğin yararı büyük ölçüde başka etkenlerden gelir: ısının daha iyi dağılması, aşınmanın dengelenmesi ve yumuşak malzemenin yüzeye uyum sağlaması gibi. Kasa, çelik levha ya da blok gibi katı cisimler için μ·N kuralı yeterince iyi çalışır.

**Soru:** Kuvvet çifti neden hangi noktaya göre alırsam alayım aynı momenti veriyor?

**Cevap:** Çünkü iki kuvvet eşit ve zıt. Noktayı kaydırdığınızda iki kol aynı miktarda değişir, kolların farkı ise hep kuvvetler arasındaki dik uzaklığa eşit kalır. Bir örnek: iki kuvvetin her biri 10 kN, aralarındaki dik uzaklık 0,4 m olsun. Momenti, çiftin dışında, kuvvetlerden birine 1 m uzaklıkta bir noktaya göre alalım. Yakın kuvvetin kolu 1 m, uzak kuvvetin kolu 1,4 m ve ikisi zıt yönde döndürür: 10·1,4 − 10·1 = 4 kN·m. Şimdi noktayı iki kuvvetin arasına, birinden 0,1 m uzağa koyun. Bu kez iki kuvvet aynı yönde döndürür: 10·0,1 + 10·0,3 = 4 kN·m. Nokta başka yere gitse de sonuç hep F·d = 10·0,4 = 4 kN·m'dir.

Çiftin momentine bu nedenle "serbest vektör" de denir: cismin hangi noktasına konursa konsun, cisme aynı dönme etkisini yapar. Ötelemeyi bileşke kuvvetin belirlediğini hatırlarsanız şu sonuç çıkar: çiftin bileşkesi sıfır olduğu için cismin ağırlık merkezi yerinden oynamaz, ama cisim döner. Dönme etkisinin ölçüsü olan moment, çiftte tek ve değişmez bir sayıdır.

**Soru:** Cisim duruyorsa sürtünme kuvveti her zaman μ·N'dir, değil mi?

**Cevap:** Hayır. Cisim durduğu sürece sürtünme kuvveti, onu kaydırmaya çalışan kuvvet kadardır; μs·N yalnızca ulaşabileceği en büyük değerdir. Bir örnek: ağırlığı 5 kN olan bir blok, yatayla 10° yapan bir rampada duruyor ve μs = 0,40. Bloğu aşağı çeken bileşen 5·sin 10° = 0,87 kN'dur. Blok kaymadığına göre sürtünme kuvveti tam 0,87 kN olmak zorundadır; fazlası olamaz, olsaydı blok yukarı doğru hızlanırdı, oysa sürtünme yalnızca kaymaya karşı koyar. Oysa μs·N = 0,40·4,92 = 1,97 kN'dur. Sürtünmenin yalnızca yüzde 44'ü kullanılmaktadır.

Rampa dikleştikçe kaydırıcı bileşen artar, sürtünme kuvveti de onu dengelemek için artar ve sonunda sınıra, μs·N değerine ulaşır. Bu andan sonra blok kayar ve sürtünme kuvveti kinetik değere, μk·N'ye düşer. İkisini birbirine karıştırmak hesapta tipik bir hatadır: cisim duruyor ve kayma sınırında değilse sürtünme kuvvetini denge denklemlerinden hesaplarız, katsayıdan değil.

**Soru:** Ankastre mesnette neden moment tepkisi var da mafsalda yok?

**Cevap:** Mafsal dönmeye izin verdiği için. Mesnet neyi engelliyorsa, onu karşılayan bir tepki doğar: öteleme engellenmişse kuvvet, dönme engellenmişse moment. Sabit mafsallı mesnet yatay ve düşey ötelemeyi önler, dolayısıyla iki kuvvet bileşeni verir; ama kiriş mafsalın etrafında serbestçe dönebildiği için moment taşımaz. Kapının menteşesini düşünün: kapıyı yerinden oynatmaya çalışırsanız menteşe kuvvetle karşılık verir, ama kapıyı döndürmeye çalışırsanız menteşe karşı koymaz.

Ankastre mesnette ise hem öteleme hem dönme engellenmiştir; duvara gömülü bir konsol, uçtaki yükün hem kuvvetini hem momentini duvara aktarır. Konsolun ucuna 8 kN'luk yük 1,5 m kolla etkiyorsa duvar 8 kN'luk düşey kuvvetin yanında 12 kN·m'lik bir moment de taşır. Bir kiriş iki ucundan ankastre bağlanırsa, uçlardaki bu dönme engeli kirişin ortasındaki momenti azaltır; ama bu durum hiperstatik sistemlerin konusuna girer.
