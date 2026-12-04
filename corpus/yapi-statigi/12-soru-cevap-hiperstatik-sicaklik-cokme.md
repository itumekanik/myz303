---
dal: yapi-statigi
tur: soru-cevap
baslik: Hiperstatik sistemler, sıcaklık, mesnet çökmesi ve elle hesap üzerine sorular
dil: tr
---

# Hiperstatik sistemler, sıcaklık, mesnet çökmesi ve elle hesap üzerine sorular

Yapı statiği dersinden sonra öğrencilerin ofis saatinde sorduğu sorulardan derlendi.

**Soru: Hocam, hiperstatik yapıların daha güvenli olduğunu söylüyorsunuz. Fazla bağ neden güvenlik demek? Bağ arttıkça çözmesi zorlaşıyor, ters gidecek şey de artıyor gibi geliyor.**

Fazla bağın kendisi güvenlik değil; yükün başka yoldan taşınabilmesi güvenlik. İzostatik bir sistemde her bağ zorunludur. Biri devre dışı kalırsa denge denklemleri artık sağlanamaz ve sistem çöker. Hiperstatik sistemde bir kesit akmaya başlasa ya da bir bağ yetersiz kalsa bile yük, rijitliği hâlâ yeterli olan elemanlara geçer; sistem hemen çökmez, önce şekil değiştirir ve bunu fark edersin. Bir de moment tarafı var: düzgün yük altında iki ucu ankastre bir kirişin en büyük momenti q·L²/12'dir, basit kirişin q·L²/8'i. Aynı yük için tasarım momenti üçte bir azalır.

Ama "daha güvenli olabilir" dedim, "daha güvenlidir" demedim. Fazla bağlar gevrek davranıyorsa, yani yük aktarmadan ani kırılıyorsa avantaj kalmaz. Hiperstatik sistem ayrıca sıcaklığa ve çökmeye duyarlıdır: izostatik sistemde zararsız olan bir mesnet oturması, burada iç kuvvet doğurur.

**Soru: Sıcaklık değişimi izostatik yapıda neden kesit tesiri doğurmaz? Çelik ısınınca uzuyor, uzamaya karşı bir şey yok mu?**

Karşı koyan bir şey olmadığı için doğurmaz; uzama bir kuvvet değil, bir şekil değişimidir. Basit mesnetli bir kirişin bir ucu kayıcı mesnete oturur. Isınan kiriş uzayınca kayıcı uç, uzayan miktar kadar ilerler ve kimse buna itiraz etmez. İzostatik sistemde bilinmeyenlerin hepsi yalnızca denge denklemleriyle bulunur. Yük yoksa denge denklemlerinin tek çözümü sıfır tepki, sıfır kesit tesiridir. Sıcaklık yük eklemediği için denklemlerin sağ tarafı değişmez; yapı yalnızca şeklini değiştirir. Üst yüz alt yüzden daha sıcaksa kiriş hafifçe eğrilir ve sehim yapar, ama bu eğrilik içeride moment bırakmaz, çünkü kirişi tutan hiçbir fazla bağ eğriliği engellemez.

Hiperstatik bir sistemde ise durum değişir. Aynı kiriş iki ucundan sabit mafsallı mesnetlere oturtulursa, uzamak isteyen kiriş mesnetleri iter ve mesnetler de kirişe karşılık verir. Burada artık denge yetmez: hiperstatik sistemde kirişin boyunun değişmeden kalması gerektiğini söyleyen uygunluk koşulu kirişin içinde bir basınç kuvveti yaratır.

**Soru: Mesnet çökmesi neden moment doğurur? Kiriş biraz aşağı inse olmaz mı?**

Kiriş yalnızca aşağı inemez, çünkü öbür mesnetlere de bağlıdır. İki açıklıklı sürekli bir kirişi düşün: orta mesnet 8 mm çöküyor, uç mesnetler yerinde kalıyor. Kiriş eskiden düzdü; şimdi üç noktadan geçmek zorunda ve bu üç noktanın ikisi yüksekte, biri alçakta. Düz kalamaz, bükülmek zorunda. Eğriliğin olduğu yerde moment vardır, çünkü eğrilik ile moment doğru orantılıdır. Çöken mesnet kirişe bir yük değil, bir yer değiştirme dayatıyor; iç kuvvet bu dayatmadan doğuyor. Hiperstatik kirişte bu dayatma uygunluk koşuluna girer ve momenti doğurur.

İzostatik kirişte olay farklıdır. Orada bir mesnet çökerse kiriş katı bir cisim gibi hareket eder, yeni konumuna oturur ve eğilmez. Hiperstatik kirişte çökme momenti kiriş rijitliğiyle orantılıdır: kesiti büyütürsen aynı çökmeden doğan moment de büyür. Zemin hareketinden çekinilen yerlerde bu yüzden çoğu zaman izostatik sistem seçilir ya da mesnet hareketi hesaba katılır.

**Soru: Bilgisayar saniyede çözerken neden elle hesap yapmayı öğreniyoruz?**

Bilgisayar sana soruyu cevaplar, ama soruyu doğru sorup sormadığını kontrol etmez. Program, ona söylediğin mesnedin ankastre olduğuna, girdiğin yükün doğru olduğuna inanır. Sonuç tertemiz bir moment diyagramı olarak gelir, ama eğer model yanlışsa diyagram da yanlıştır ve yanlışlığı kendi kendine fark ettirmez. Bu hatayı yakalayabilmek için sonucun nasıl bir değer çıkması gerektiğini önceden bilmelisin.

Elle hesap bu yüzden bir tahmin makinesi gibi çalışır. Örneğin iki mesnet arasında düzgün yük taşıyan bir kirişin açıklık momenti, uçların ankastre ya da mafsallı olmasından bağımsız olarak q·L²/8'den büyük çıkamaz; programın verdiği değer bu sınırı aşıyorsa model hatalıdır. Mesnet tepkilerinin toplamı yük toplamına eşit mi? Kolon eksenel kuvvetleri, yük alanıyla kaba bir çarpımla aynı mertebede mi? Bu soruların cevabı beş dakikada elle bulunur. Ayrıca ön tasarımda, kesitleri seçerken bilgisayarı beklemezsin; elle bir ilk değer verirsin.

**Soru: Bir kirişin kesitini büyüttük, kapasitesi arttı ama momenti de arttı. Neden?**

Çünkü hiperstatik sistemde yük, rijit olana akar. Rijitlik kesitin eylemsizlik momentiyle orantılıdır. Kirişi büyütünce daha rijit oldu ve bu kiriş, çerçevedeki yükten daha büyük bir pay çekti; komşu kirişin ve kolonların payı azaldı. Kesit büyüdüğünde kapasite de artar; ama moment kapasiteden hızlı artarsa talep/kapasite oranı iyileşmeyebilir. Bu yüzden büyütülmüş kesitle çerçeveyi yeniden çözmen gerekir; eski diyagramla çalışırsan yanılırsın. İzostatik sistemde böyle bir şey olmaz: kirişin kesitini istediğin kadar değiştir, momentlerin değişmez.

**Soru: Hocam, uygunluk koşulunun denge denkleminden farkı ne? Bana ikisi aynı şey gibi geliyor.**

Denge kuvvetlerle, uygunluk yer değiştirmelerle ilgilidir. Denge denklemi, bir parçanın ya da bütün yapının yerinde kalması için kuvvetlerin ve momentlerin toplamının sıfır olmasını ister. Uygunluk koşulu ise yapı şekil değiştirdikten sonra da parçaların birbirinden kopmamasını, üst üste binmemesini ve mesnetlere bağlı kalmasını ister. İzostatik sistemde denge denklemleri bilinmeyenlerin hepsini verir; uygunluk da sağlanır ama yazman gerekmez, çünkü sistem şekil değiştirirken zaten bütün kalır. Hiperstatik sistemde ise fazla bilinmeyen vardır ve denge denklemleri bu fazlalığı çözmez; eksik denklemleri uygunluk koşulları verir.

Orta mesnetli bir kirişte "orta mesnette sehim sıfırdır" demek bir uygunluk koşuludur. Bu koşulu yazabilmek için kirişin eğilme rijitliğini bilmen gerekir; yani hiperstatik sistemde malzeme ve kesit bilgisi vazgeçilmezdir. İzostatik sistemde ise yalnızca geometri ve yükler yeter.

**Soru: Kuvvet yöntemiyle açı yöntemi arasında nasıl seçim yapıyoruz? Hep aynısını kullansak olmaz mı?**

Bilinmeyen sayısına göre seçiyoruz; hep aynısını kullanırsan bazı sistemlerde gereksiz uzun bir yola girersin. Kuvvet yönteminin bilinmeyen sayısı hiperstatiklik derecesidir; açı yönteminin bilinmeyenleri düğüm dönmeleri ile kat ötelemeleridir. Tabanları mafsallı, tek açıklıklı bir portal çerçevede hiperstatiklik derecesi 1'dir, kuvvet yöntemi tek denklemle biter. Açı yönteminde ise iki köşenin dönmesi ve bir yan öteleme, yani üç bilinmeyen vardır.

Beş katlı, üç açıklıklı bir çerçevede durum tersine döner. Taban ankastre olduğunda hiperstatiklik derecesi 3·m + r − 3·j = 3·35 + 12 − 3·24 = 45'tir; bu, 45 uygunluk denklemi demektir. Açı yönteminde ise 20 düğümün dönmesi ve 5 katın ötelemesi, toplam 25 bilinmeyen çıkar. Çok katlı çerçevelerde bu yüzden yer değiştirme esaslı yöntemler, sonunda da rijitlik matrisi kullanılır. İki yöntem aynı sonucu verir; fark yalnızca harcanan emektedir.
