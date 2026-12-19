/**
 * The RNN Coding tab: a walk through RNN_Earthquake.py, rendered by lesson.js. The excerpts are cut from the
 * file when the page is built (bundled as text), so they never drift from the code. The terminal outputs are
 * real runs of the file (the models of this site were trained with it on a graphics card; the CPU times were
 * measured on the course's laptop).
 */
import PY from "../../../../RNN_Earthquake.py";
import { createLesson } from "../../shared/lesson.js";

const R = String.raw;
const F = "RNN_Earthquake.py";
const PACKAGES = "torch numpy matplotlib";

// ---------------------------------------------------------------------- real outputs of the file
const OUT = {
  data: ["$ python RNN_Earthquake.py data", "saved runs\\rnn\\record17.png"],
  trainLinear: [
    "$ python RNN_Earthquake.py train linear --device cpu",
    "epoch    1  training loss 0.34207  validation NRMSE 0.9202  (0 s)",
    "epoch   10  training loss 0.00996  validation NRMSE 0.2440  (1 s)",
    "epoch   20  training loss 0.00238  validation NRMSE 0.0990  (1 s)",
    "epoch   30  training loss 0.00155  validation NRMSE 0.0189  (2 s)",
    "epoch   40  training loss 0.00072  validation NRMSE 0.0093  (3 s)",
    "epoch   50  training loss 0.00073  validation NRMSE 0.0437  (3 s)",
    "…",
    "epoch  100  training loss 0.00000  validation NRMSE 0.0028  (7 s)",
    "epoch  110  training loss 0.00000  validation NRMSE 0.0030  (7 s)",
    "epoch  120  training loss 0.00000  validation NRMSE 0.0023  (8 s)",
    "epoch  130  training loss 0.00000  validation NRMSE 0.0021  (8 s)",
    "epoch  140  training loss 0.00000  validation NRMSE 0.0021  (9 s)",
    "epoch  150  training loss 0.00000  validation NRMSE 0.0021  (10 s)",
    "best validation NRMSE 0.0021; saved runs\\rnn\\elastic\\linear2.pt",
  ],
  trainGru: [
    "$ python RNN_Earthquake.py train gru --device cpu",
    "epoch    1  training loss 0.37070  validation NRMSE 0.9940  (6 s)",
    "epoch   10  training loss 0.05549  validation NRMSE 0.3412  (56 s)",
    "epoch   20  training loss 0.00671  validation NRMSE 0.1024  (106 s)",
    "epoch   30  training loss 0.00516  validation NRMSE 0.0768  (155 s)",
    "…",
    "epoch  120  training loss 0.00043  validation NRMSE 0.0290  (572 s)",
    "epoch  130  training loss 0.00047  validation NRMSE 0.0302  (617 s)",
    "epoch  140  training loss 0.00045  validation NRMSE 0.0285  (662 s)",
    "epoch  150  training loss 0.00039  validation NRMSE 0.0286  (710 s)",
    "best validation NRMSE 0.0285; saved runs\\rnn\\elastic\\gru16.pt",
  ],
  eig: [
    "$ python RNN_Earthquake.py eig",
    "eigenvalues of W: +0.9680+0.2054i, +0.9680-0.2054i",
    "period 0.6001 s (the building's: 0.6000 s), damping ratio 0.0500 (the building's: 0.05)",
  ],
  eigDamage: [
    "$ python RNN_Earthquake.py eig --damage 0.2",
    "runs\\rnn\\elastic\\linear2-damage20.pt not found: training it first",
    "…",
    "best validation NRMSE 0.0019; saved runs\\rnn\\elastic\\linear2-damage20.pt",
    "eigenvalues of W: +0.9734+0.1842i, +0.9734-0.1842i",
    "period 0.6709 s (the building's: 0.6708 s), damping ratio 0.0500 (the building's: 0.05)",
  ],
  test: [
    "$ python RNN_Earthquake.py test gru",
    "test   (0.05-0.4 g): NRMSE 0.0301, peak error 1.3%, permanent drift error 0.003 cm",
    "record 17 of the test set: runs\\rnn\\test17-gru16.png",
    "strong (0.6-0.8 g): NRMSE 0.1874, peak error 19.2%, permanent drift error 0.004 cm",
    "$ python RNN_Earthquake.py test gru --yielding",
    "test   (0.05-0.4 g): NRMSE 0.0736, peak error 2.2%, permanent drift error 0.070 cm",
    "record 17 of the test set: runs\\rnn\\test17-gru32.png",
    "strong (0.6-0.8 g): NRMSE 0.1672, peak error 12.8%, permanent drift error 0.255 cm",
    "$ python RNN_Earthquake.py test linear --yielding",
    "test   (0.05-0.4 g): NRMSE 0.9224, peak error 36.3%, permanent drift error 0.614 cm",
    "record 17 of the test set: runs\\rnn\\test17-linear2.png",
    "strong (0.6-0.8 g): NRMSE 0.7791, peak error 43.1%, permanent drift error 1.635 cm",
  ],
  window: [
    "$ python RNN_Earthquake.py window",
    "window   1 samples (0.02 s):  1153 parameters, test NRMSE 1.0014",
    "window  10 samples (0.20 s):  1441 parameters, test NRMSE 0.8822",
    "window  25 samples (0.50 s):  1921 parameters, test NRMSE 0.7569",
    "window  50 samples (1.00 s):  2721 parameters, test NRMSE 0.6139",
    "window 100 samples (2.00 s):  4321 parameters, test NRMSE 0.3548",
    "window 150 samples (3.00 s):  5921 parameters, test NRMSE 0.2307",
    "window 250 samples (5.00 s):  9121 parameters, test NRMSE 0.0944",
  ],
  damage: [
    "$ python RNN_Earthquake.py damage --noise 0.05",
    "threshold 0.0623 (noise 5%); false alarms on the healthy building: 6% of 50 records",
    "stiffness - 0.5%: period + 0.3%, mean NRMSE 0.0643, alarm on  64% of the records",
    "stiffness - 1.0%: period + 0.5%, mean NRMSE 0.0887, alarm on 100% of the records",
    "stiffness - 2.0%: period + 1.0%, mean NRMSE 0.1468, alarm on 100% of the records",
    "stiffness - 5.0%: period + 2.6%, mean NRMSE 0.3381, alarm on 100% of the records",
    "stiffness -10.0%: period + 5.4%, mean NRMSE 0.6225, alarm on 100% of the records",
    "stiffness -20.0%: period +11.8%, mean NRMSE 0.9744, alarm on 100% of the records",
  ],
  record: [
    "$ python write_record.py",
    "$ python RNN_Earthquake.py record record17.txt --rate 100 --unit gal",
    "2000 samples at 100.0 Hz (20.0 s), PGA 0.314 g",
    "linear: NRMSE 0.0039, peak 4.02 cm (true 4.02 cm)",
    "gru   : NRMSE 0.0269, peak 3.96 cm (true 4.02 cm)",
    "lstm  : NRMSE 0.0206, peak 4.03 cm (true 4.02 cm)",
  ],
};

const CODE = [
  {
    id: "rc-plan",
    title: { tr: "Ne yapacağız?", en: "What will we do?" },
    blocks: [
      {
        p: {
          tr: R`Bu bölümün sekiz modelini tek bir dosyayla, <code>${F}</code> ile sıfırdan yeniden üreteceğiz. İndirilecek veri yok: depremleri de binanın tepkisini de dosya kendisi üretir. Akış:`,
          en: R`We will reproduce the eight models of this chapter from scratch with one file, <code>${F}</code>. There is nothing to download: the file makes the earthquakes and the building's response itself. The flow:`,
        },
      },
      {
        list: [
          {
            tr: R`<b>Yapay depremler:</b> Kanai–Tajimi süzgecinden geçmiş beyaz gürültü; sitedekiyle aynı rastgele sayılar.`,
            en: R`<b>Synthetic earthquakes:</b> white noise through a Kanai–Tajimi filter; the same random numbers as the site.`,
          },
          {
            tr: R`<b>Binanın tepkisi:</b> hareket denklemi Newmark yöntemiyle; bina doğrusal ya da akan (iki doğrulu yay).`,
            en: R`<b>The building's response:</b> the equation of motion with Newmark's method; the building is linear or yielding (a bilinear spring).`,
          },
          {
            tr: R`<b>Dört model:</b> aktivasyonsuz RNN, tanh RNN, GRU ve LSTM; PyTorch ile.`,
            en: R`<b>Four models:</b> a linear RNN, a tanh RNN, a GRU and an LSTM; with PyTorch.`,
          },
          {
            tr: R`<b>Okuma:</b> özdeğerlerden periyot ve sönüm, test ve dışkestirim, pencereli MLP ile karşılaştırma, hasar alarmı ve kendi deprem kaydınız.`,
            en: R`<b>Reading:</b> the period and damping from the eigenvalues, testing and extrapolation, a comparison with an MLP with a window, a damage alarm and your own earthquake record.`,
          },
        ],
      },
      {
        table: {
          head: [
            { tr: "Komut", en: "Command" },
            { tr: "Ne yapar", en: "What it does" },
          ],
          rows: [
            [
              "<code>data</code>",
              {
                tr: "17 numaralı test depremini ve iki binanın tepkisini çizer",
                en: "plots test earthquake 17 and both buildings' responses",
              },
            ],
            [
              "<code>train linear</code>",
              {
                tr: "bir modeli eğitir: <code>linear</code>, <code>rnn</code>, <code>gru</code> ya da <code>lstm</code>; <code>--yielding</code> akan bina için",
                en: "trains a model: <code>linear</code>, <code>rnn</code>, <code>gru</code> or <code>lstm</code>; <code>--yielding</code> for the yielding building",
              },
            ],
            [
              "<code>eig</code>",
              {
                tr: "aktivasyonsuz RNN'in özdeğerlerinden periyot ve sönüm; <code>--damage 0.2</code> hasarlı bina",
                en: "the period and damping from the linear RNN's eigenvalues; <code>--damage 0.2</code> a damaged building",
              },
            ],
            [
              "<code>test gru</code>",
              { tr: "test kayıtlarında ve güçlü depremlerde hata", en: "errors on the test records and on strong earthquakes" },
            ],
            [
              "<code>window</code>",
              { tr: "son n örneği gören bir MLP, karşılaştırma için", en: "an MLP that sees the last n samples, to compare" },
            ],
            [
              "<code>damage</code>",
              {
                tr: "tahmin hatasından hasar alarmı; <code>--noise 0.05</code> ölçüm gürültüsü",
                en: "a damage alarm from the prediction error; <code>--noise 0.05</code> measurement noise",
              },
            ],
            [
              "<code>record dosya.txt</code>",
              { tr: "kendi deprem kaydınızı modellere verir", en: "gives your own earthquake record to the models" },
            ],
          ],
        },
      },
      {
        run: {
          file: F,
          text: PY,
          packages: PACKAGES,
          args: "train linear",
          writefile: true,
          colab: {
            tr: "Colab'da PyTorch, NumPy ve Matplotlib hazırdır. Sonuçlar `runs/rnn` klasörüne yazılır; oturum kapanınca silinir.",
            en: "Colab already has PyTorch, NumPy and Matplotlib. The results are written to the `runs/rnn` folder and deleted when the session ends.",
          },
          extra: {
            tr: "CPU yeter: aktivasyonsuz RNN birkaç saniyede, doğrusal binanın GRU'su yaklaşık 12 dakikada eğitilir. Akan binanın modelleri (400 epoch, 32 nöron) CPU'da uzun sürer; Colab'da **Çalışma zamanı → Çalışma zamanı türünü değiştir → T4 GPU** ile model başına birkaç dakika.",
            en: "A CPU is enough: the linear RNN trains in seconds, the linear building's GRU in about 12 minutes. The yielding building's models (400 epochs, 32 neurons) take long on a CPU; on Colab with **Runtime → Change runtime type → T4 GPU**, a few minutes per model.",
          },
        },
      },
    ],
  },
  {
    id: "rc-settings",
    title: { tr: "Ayarlar", en: "Settings" },
    blocks: [
      {
        p: {
          tr: R`Dosyanın başındaki sayılar binayı ve eğitimi belirler. Akan bina daha zor bir görev olduğu için onun tanh RNN'i, GRU'su ve LSTM'i iki kat nöronla, daha uzun ve pencerelerle eğitilir. Aktivasyonsuz RNN her iki binada da 2 nöronludur ve kaydı hep bütün olarak görür: onu dosya bir kerede, evrişimle hesaplar.`,
          en: R`The numbers at the top of the file set the building and the training. The yielding building is a harder task, so its tanh RNN, GRU and LSTM are trained with twice the neurons, for longer and with windows. The linear RNN has 2 neurons for both buildings and always sees whole records: the file computes it at once, by convolution.`,
        },
      },
      {
        file: {
          from: "#--------------- Hyperparameters",
          to: "RUNS = Path(",
          notes: [
            {
              at: "T_BUILDING = 0.6",
              text: {
                tr: "Binanın doğal periyodu; ζ = %5 betonarme için olağan bir sönüm.",
                en: "The building's natural period; ζ = 5% is a usual damping for reinforced concrete.",
              },
            },
            {
              at: "CY = 0.2",
              text: {
                tr: "Akan bina: ağırlığının %20'si kadar yatay kuvvette akar, sonra rijitliğinin %10'u kalır (iki doğrulu yay).",
                en: "The yielding building: it yields at a lateral force of 20% of its weight and then keeps 10% of its stiffness (a bilinear spring).",
              },
            },
            {
              at: "WINDOW = {",
              text: {
                tr: "Kesilmiş BPTT: 200 adımlık (4 s) pencereler, gizli durum pencereden pencereye taşınır.",
                en: "Truncated BPTT: windows of 200 steps (4 s); the hidden state is carried from window to window.",
              },
            },
            {
              at: "X_SCALE = 0.1",
              text: {
                tr: "Girdi ve çıktı 1 civarına ölçeklenir: ağların başlangıç ağırlıkları bu büyüklükler için seçilmiştir.",
                en: "Input and output are scaled to about 1: the networks' initial weights are chosen for such sizes.",
              },
            },
            {
              at: "SEEDS = {",
              text: {
                tr: "Kayıt i'nin tohumu: BASE + i. Sitedeki 17 numaralı test kaydı burada da 3017 tohumlu kayıttır.",
                en: "The seed of record i: BASE + i. Test record 17 of the site is the record with seed 3017 here too.",
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: "rc-quake",
    title: { tr: "Yapay deprem", en: "A synthetic earthquake" },
    blocks: [
      {
        p: {
          tr: R`Önce rastgele sayılar: Python'un kendi üreteci yerine 32 bitlik küçük bir üreteç (mulberry32). Aynı tohumla Python'da da sayfanın JavaScript'inde de aynı sayıları verir; bu yüzden sitedeki ve Colab'daki 17 numaralı deprem aynıdır.`,
          en: R`Random numbers first: instead of Python's own generator, a small 32-bit one (mulberry32). With the same seed it gives the same numbers in Python and in the page's JavaScript; that is why earthquake 17 is the same on the site and in Colab.`,
        },
      },
      { file: { from: "class Rand:", to: "        return math.sqrt(-2 * math.log(1 - u1))" } },
      {
        p: {
          tr: R`Kanai–Tajimi modeli: yer, beyaz gürültüyle sarsılan bir zemin tabakasının üstündedir; zemin tabakası kendi frekansında (1,5–4 Hz) salınan sönümlü bir osilatördür. Kaydı bir zarf yükseltir, bir süre güçlü tutar ve söndürür; sonra en büyük ivme (PGA) istenen değere ölçeklenir.`,
          en: R`The Kanai–Tajimi model: the ground sits on a soil layer shaken by white noise; the soil layer is a damped oscillator vibrating at its own frequency (1.5–4 Hz). An envelope makes the record rise, stay strong for a while and fade; then its peak acceleration (PGA) is scaled to the value wanted.`,
        },
      },
      {
        file: {
          from: "def ground_motion(",
          to: "    return acc, [x * scale / G for x in a50]",
          notes: [
            {
              at: "xf, vf = newmark(",
              text: {
                tr: "Zemin tabakası da bir osilatördür: aynı Newmark çözücüsü (bir sonraki adım).",
                en: "The soil layer is an oscillator too: the same Newmark solver (next step).",
              },
            },
            {
              at: "scale = pga * G",
              text: {
                tr: "Ölçek 50 Hz'lik kaydın tepesine göre: ağın gördüğü PGA tam istenen değerdir.",
                en: "The scale follows the peak of the 50 Hz record: the PGA the network sees is exactly the one wanted.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.data },
    ],
  },
  {
    id: "rc-newmark",
    title: { tr: "Binayı çözmek: Newmark", en: "Solving the building: Newmark" },
    blocks: [
      {
        p: {
          tr: R`Hareket denklemi \(\ddot u + 2\zeta\omega\dot u + f(u) = -a_g\), Newmark'ın ortalama ivme yöntemiyle 0,005 s adımla çözülür. Yay iki doğruludur: elastik kısım akmadan sonra sabit kalır, doğrusal kısım (rijitliğin %10'u) sürer. Kuvvet yer değiştirmeye bağlı olduğu için her adımda birkaç Newton yinelemesi gerekir.`,
          en: R`The equation of motion \(\ddot u + 2\zeta\omega\dot u + f(u) = -a_g\) is solved with Newmark's average-acceleration method in steps of 0.005 s. The spring is bilinear: the elastic part stays constant after yielding, the linear part (10% of the stiffness) goes on. The force depends on the displacement, so every step needs a few Newton iterations.`,
        },
      },
      {
        file: {
          from: "def newmark(",
          to: "    return us, vs",
          notes: [
            {
              at: "a0 = 4 / (dt * dt)",
              text: {
                tr: "Ortalama ivme yöntemi (β = 1/4, γ = 1/2): her zaman kararlıdır.",
                en: "The average-acceleration method (β = 1/4, γ = 1/2): always stable.",
              },
            },
            {
              at: "for _ in range(20):",
              text: {
                tr: "Newton: elastikse bir adımda, akarken birkaç adımda yakınsar.",
                en: "Newton: one step while elastic, a few while yielding.",
              },
            },
            {
              at: "up = u + du - fy2 / k2",
              text: {
                tr: "Akınca plastik yer değiştirme güncellenir: kalıcı ötelenme buradan doğar.",
                en: "On yielding the plastic displacement is updated: the permanent drift comes from here.",
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: "rc-dataset",
    title: { tr: "Tepki ve veri seti", en: "The response and the dataset" },
    blocks: [
      {
        p: {
          tr: R`Bina 200 Hz'de çözülür, ağ 50 Hz'i görür: her dört örneğin ortalaması alınır. Bir veri seti, bir kümenin ilk n kaydının zemin ivmesi (g) ve tepe yer değiştirmesidir (cm). Eğitim, doğrulama ve test kümeleri farklı tohumlardan gelir: 1000+, 2000+, 3000+.`,
          en: R`The building is solved at 200 Hz, the network sees 50 Hz: every four samples are averaged. A dataset is the ground acceleration (g) and the roof displacement (cm) of the first n records of a set. The training, validation and test sets come from different seeds: 1000+, 2000+, 3000+.`,
        },
      },
      { file: { from: "def building(", to: "    return np.array(X, dtype=np.float32), np.array(Y, dtype=np.float32)" } },
    ],
  },
  {
    id: "rc-linear",
    title: { tr: "Aktivasyonsuz RNN", en: "The linear RNN" },
    blocks: [
      {
        p: {
          tr: R`Teorideki binanın biçimi: \(h_t = W h_{t-1} + U x_t\), \(y_t = V h_t + D x_t\). <code>loop</code> tanımın kendisidir. Ama Python'da 1000 küçük adım yavaştır; <code>forward</code> aynı sayıları evrişimle hesaplar: doğrusal bir RNN, girdinin dürtü tepkisiyle (\(k_j = V W^j U\)) evrişimidir. Evrişim FFT ile hızlı alınır; \(W^j\)'ler de kare alarak (W, W², W⁴, …) yaklaşık on adımda bulunur.`,
          en: R`The building's form from the Theory tab: \(h_t = W h_{t-1} + U x_t\), \(y_t = V h_t + D x_t\). <code>loop</code> is the definition itself. But 1000 small steps are slow in Python; <code>forward</code> computes the same numbers as a convolution: a linear RNN is the input convolved with its impulse response (\(k_j = V W^j U\)). The convolution is quick with an FFT, and the \(W^j\) come in about ten steps by squaring (W, W², W⁴, …).`,
        },
      },
      {
        file: {
          from: "class LinearRNN(nn.Module):",
          to: "        return y + self.D[0, 0] * x",
          notes: [
            {
              at: "0.9 * torch.eye(hidden)",
              text: {
                tr: "W, birim matrisin 0,9 katı civarında başlar: kararlı, yavaş sönen bir başlangıç.",
                en: "W starts near 0.9 times the identity: a stable start that fades slowly.",
              },
            },
            {
              at: "P = torch.cat([P, Wm @ P], dim=1)",
              text: { tr: "Her turda bilinen sütun sayısı iki katına çıkar.", en: "Every round doubles the number of known columns." },
            },
            {
              at: "torch.fft.irfft(",
              text: {
                tr: "2n uzunlukta FFT: dairesel değil doğrusal evrişim.",
                en: "An FFT of length 2n: a linear, not a circular, convolution.",
              },
            },
          ],
        },
      },
      {
        callout: "info",
        title: { tr: "1B-CNN'e köprü", en: "A bridge to the 1D CNN" },
        text: {
          tr: "Bu evrişim hilesi bir gerçeği gösterir: doğrusal bir sistem zamanda bir evrişimdir. 1B-CNN bu dürtü tepkisini sonlu bir pencereyle (filtre) doğrudan öğrenir; RNN ise sonsuz uzunluktaki tepkiyi birkaç sayıyla (W) taşır.",
          en: "This convolution trick shows a fact: a linear system is a convolution in time. A 1D CNN learns this impulse response directly over a finite window (a filter); an RNN carries the infinitely long response in a few numbers (W).",
        },
      },
    ],
  },
  {
    id: "rc-recurrent",
    title: { tr: "nn.RNN, nn.GRU, nn.LSTM", en: "nn.RNN, nn.GRU, nn.LSTM" },
    blocks: [
      {
        p: {
          tr: R`PyTorch'un hazır hücreleri tek bir sınıfta: <code>batch_first=True</code> ile girdi (kayıt, adım, özellik) biçimindedir; tek girdimiz olduğu için sona bir boyut eklenir. Çıktı her adımın gizli durumudur; üstüne bir <code>nn.Linear</code> her adımın yer değiştirmesini verir.`,
          en: R`PyTorch's ready-made cells in one class: with <code>batch_first=True</code> the input has the shape (record, step, feature); we have one input, so a dimension is added at the end. The output is every step's hidden state; an <code>nn.Linear</code> on top gives every step's displacement.`,
        },
      },
      {
        file: {
          from: "class Recurrent(nn.Module):",
          to: "    return model",
          notes: [
            {
              at: "h, state = self.rnn(",
              text: {
                tr: "state, son adımın gizli durumudur (LSTM'de (h, c) ikilisi): pencereden pencereye taşımak için.",
                en: "state is the last step's hidden state (for an LSTM the pair (h, c)): to carry it from window to window.",
              },
            },
            {
              at: "model.rnn.bias_ih_l0[hidden:2 * hidden] = 1.0",
              text: {
                tr: "LSTM'in unutma kapısı açık başlar (bias 1): ilk başta bellek silinmez (Jozefowicz ve ark. 2015).",
                en: "The LSTM's forget gate starts open (bias 1): at first the memory is not wiped (Jozefowicz and colleagues 2015).",
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: "rc-train",
    title: { tr: "Eğitim döngüsü", en: "The training loop" },
    blocks: [
      {
        p: {
          tr: R`Kayıp ortalama kare hata, iyileştirici Adam. Öğrenme oranı kosinüs eğrisiyle yüzde birine iner: başta büyük adımlar, sonda dengeye oturan küçük adımlar. Gradyan, normu 1'i aşınca kırpılır. Pencere varsa kayıt parçalara bölünür ve gizli durum <code>detach</code> edilerek taşınır: ileri yayılım sürer, gradyan pencere sınırında kesilir. Doğrulama hatası en düşük epoch'un ağırlıkları saklanır.`,
          en: R`The loss is the mean squared error, the optimizer Adam. The learning rate falls along a cosine to a hundredth: big steps first, small steps that settle at the end. The gradient is clipped when its norm passes 1. With a window, the record is cut into pieces and the hidden state is carried on with <code>detach</code>: the forward pass goes on, the gradient stops at the window's edge. The weights of the epoch with the lowest validation error are kept.`,
        },
      },
      {
        file: {
          from: "def train(kind, hidden, yielding",
          to: "    return model",
          notes: [
            {
              at: "CosineAnnealingLR",
              text: {
                tr: "Sabit bir oranla aktivasyonsuz RNN'in doğrulama hatası epoch'tan epoch'a 0,004 ile 0,12 arasında sıçrıyordu ve en iyi epoch donanıma göre değişiyordu; kosinüsle kararlı ve CPU'da da GPU'da da aynı sonuca iniyor.",
                en: "With a constant rate the linear RNN's validation error jumped between 0.004 and 0.12 from epoch to epoch, and the best epoch depended on the hardware; with the cosine it is steady and ends the same on a CPU and a GPU.",
              },
            },
            {
              at: "state = tuple(z.detach()",
              text: {
                tr: "detach: gizli durumun değeri kalır, geçmişi (hesap grafiği) atılır.",
                en: "detach: the hidden state's value stays, its history (the computation graph) is dropped.",
              },
            },
            {
              at: "nn.utils.clip_grad_norm_",
              text: { tr: "Gradyan kırpma: patlayan gradyana karşı.", en: "Gradient clipping: against an exploding gradient." },
            },
            {
              at: "model.load_state_dict(best_state)",
              text: {
                tr: "Erken durdurmanın fikri: en iyi doğrulama hatasının ağırlıkları.",
                en: "The idea of early stopping: the weights with the best validation error.",
              },
            },
          ],
        },
      },
      { term: "PowerShell", lines: OUT.trainLinear },
      {
        p: {
          tr: R`Doğrusal binanın GRU'su (CPU'da). Ağırlıklar ve her epoch'un hatası <code>runs/rnn/elastic/</code> klasörüne yazılır; sitedeki modeller bu dosyalardan gelir.`,
          en: R`The linear building's GRU (on a CPU). The weights and every epoch's error are written to the <code>runs/rnn/elastic/</code> folder; the site's models come from these files.`,
        },
      },
      { term: "PowerShell", lines: OUT.trainGru },
    ],
  },
  {
    id: "rc-eig",
    title: { tr: "Özdeğerlerden periyot ve sönüm", en: "The period and damping from the eigenvalues" },
    blocks: [
      {
        p: {
          tr: R`Eğitilmiş aktivasyonsuz RNN'in W'sinin özdeğerleri; her karmaşık çift için \(s = \ln\lambda / \Delta t\), periyot \(2\pi/|s|\), sönüm \(-\operatorname{Re}(s)/|s|\).`,
          en: R`The eigenvalues of the trained linear RNN's W; for every complex pair \(s = \ln\lambda / \Delta t\), the period \(2\pi/|s|\), the damping \(-\operatorname{Re}(s)/|s|\).`,
        },
      },
      { file: { from: "def eigen(model):", to: "    return lam, found" } },
      { term: "PowerShell", lines: OUT.eig },
      {
        p: {
          tr: R`<code>--damage</code> ile bina rijitliğinin bir kısmını yitirmiş olarak üretilir ve model onunla yeniden eğitilir (dosya yoksa önce eğitir):`,
          en: R`With <code>--damage</code> the building is made with part of its stiffness lost, and the model is trained again on it (if the file is missing it trains first):`,
        },
      },
      { term: "PowerShell", lines: OUT.eigDamage },
    ],
  },
  {
    id: "rc-test",
    title: { tr: "Test ve dışkestirim", en: "Testing and extrapolation" },
    blocks: [
      {
        p: {
          tr: R`Eğitimde hiç görülmemiş 50 test kaydı (0,05–0,4 g) ve eğitimdekinden güçlü 50 kayıt (0,6–0,8 g). Komut ayrıca 17 numaralı test kaydının gerçek ve tahmin edilen tepkisini çizer.`,
          en: R`50 test records never seen in training (0.05–0.4 g) and 50 records stronger than any in training (0.6–0.8 g). The command also plots test record 17's true and predicted response.`,
        },
      },
      { file: { from: "def test(model, yielding, device, name):", to: '            print(f"record 17 of the test set: {out}")' } },
      { term: "PowerShell", lines: OUT.test },
    ],
  },
  {
    id: "rc-window",
    title: { tr: "Karşılaştırma: pencereli MLP", en: "A comparison: an MLP with a window" },
    blocks: [
      {
        p: {
          tr: R`Belleği olmayan bir ağa son n örneği verirsek ne olur? Her an için son n örnek bir satır olur ve Bölüm 2'deki gibi bir MLP onları görür.`,
          en: R`What if a network without memory is given the last n samples? For every instant the last n samples make one row, and an MLP as in chapter 2 sees them.`,
        },
      },
      { file: { from: "def window_mlp(device):", to: '    json.dump(results, open(RUNS / "window.json", "w"))' } },
      { term: "PowerShell", lines: OUT.window },
    ],
  },
  {
    id: "rc-damage",
    title: { tr: "Hasar alarmı", en: "A damage alarm" },
    blocks: [
      {
        p: {
          tr: R`Sağlam binanın modeli, hasarlı binanın tepkisini tahmin edemez. Eşik, sağlam binanın 50 doğrulama kaydındaki hataların %99'luk dilimidir; <code>--noise</code> iki ölçere de gürültü ekler.`,
          en: R`The model of the undamaged building cannot predict the damaged building's response. The threshold is the 99th percentile of the errors on the undamaged building's 50 validation records; <code>--noise</code> adds noise to both sensors.`,
        },
      },
      { file: { from: "def damage_alarm(", to: '              f"alarm on {np.mean(e > threshold):4.0%} of the records")' } },
      { term: "PowerShell", lines: OUT.damage },
    ],
  },
  {
    id: "rc-record",
    title: { tr: "Kendi deprem kaydınız", en: "Your own earthquake record" },
    blocks: [
      {
        p: {
          tr: R`Gerçek kayıtlar bu sitede yok: AFAD TADAS'ın ve ESM'nin yeniden dağıtım koşulunu bulamadık. Ama kendiniz indirebilirsiniz (örneğin AFAD'ın deprem kayıtları sayfasından); kullanım koşullarına uyun. Dosya her satırda bir ivme değeri içeren bir metin dosyası olmalı; sayı olmayan satırlar (başlıklar) atlanır, çok sütunluysa son sütun okunur. <code>--rate</code> saniyedeki örnek sayısı, <code>--unit</code> birimdir (AFAD kayıtları genellikle gal, yani cm/s²).`,
          en: R`Real records are not on this site: we found no redistribution terms for AFAD TADAS or ESM. But you can download them yourself (for example from AFAD's earthquake records page); follow their terms of use. The file must be text with one acceleration per line; lines that are not a number (headers) are skipped, and of several columns the last one is read. <code>--rate</code> is the samples per second, <code>--unit</code> the unit (AFAD records are usually in gal, that is cm/s²).`,
        },
      },
      { file: { from: "def own_record(", to: '        print(f"{kind:6s}: NRMSE' } },
      {
        p: {
          tr: R`Biçimi denemek için 17 numaralı test kaydını 100 Hz'lik, gal birimli bir dosyaya yazıp okuyalım:`,
          en: R`To try the format, write test record 17 to a file at 100 Hz in gal and read it back:`,
        },
      },
      {
        code: R`import RNN_Earthquake as R
acc, x, meta = R.ground_motion(R.SEEDS["test"] + 17)      # 200 Hz, m/s²
with open("record17.txt", "w") as f:
    f.write("\n".join(f"{a * 100:.4f}" for a in acc[::2]))  # 100 Hz, gal (cm/s²)`,
        name: "write_record.py",
      },
      { term: "PowerShell", lines: OUT.record },
      {
        callout: "warn",
        title: { tr: "Kaydın binası, modelin binası değildir", en: "The record's building is not the model's building" },
        text: {
          tr: "Modeller bu bölümün binasını (T = 0,6 s) öğrendi. Gerçek bir kayıt yalnızca girdidir: 'gerçek tepki', bu binanın o depremdeki Newmark çözümüdür, kaydın alındığı binanınki değil. Kayıt eğitimdeki 0,4 g'yi aşıyorsa sonuç bir dışkestirimdir.",
          en: "The models learned this chapter's building (T = 0.6 s). A real record is only the input: the 'true response' is this building's Newmark solution under that earthquake, not that of the building where the record was taken. If the record goes beyond the 0.4 g of training, the result is an extrapolation.",
        },
      },
    ],
  },
  {
    id: "rc-exercises",
    title: { tr: "Tam dosya ve alıştırmalar", en: "The whole file and exercises" },
    blocks: [
      { file: { whole: true } },
      {
        list: [
          {
            tr: "★ Gizli nöron sayısını değiştirin (<code>train gru --hidden 4</code>, <code>--hidden 32</code>): hata ve süre nasıl değişiyor?",
            en: "★ Change the number of hidden neurons (<code>train gru --hidden 4</code>, <code>--hidden 32</code>): how do the error and the time change?",
          },
          {
            tr: "★ <code>T_BUILDING = 1.2</code> ve <code>ZETA = 0.02</code> yapın, <code>eig</code>'i çalıştırın: ağ yeni binanın periyodunu ve sönümünü buluyor mu? Sönüm neden daha zor?",
            en: "★ Set <code>T_BUILDING = 1.2</code> and <code>ZETA = 0.02</code> and run <code>eig</code>: does the network find the new building's period and damping? Why is the damping harder?",
          },
          {
            tr: "★★ Akan binada LSTM'i farklı pencerelerle eğitin (<code>--window 0</code>, <code>50</code>, <code>500</code>): en iyisi hangisi, neden?",
            en: "★★ Train the LSTM on the yielding building with other windows (<code>--window 0</code>, <code>50</code>, <code>500</code>): which is best, and why?",
          },
          {
            tr: "★★ Ölçümlere %5 gürültü ekleyip aktivasyonsuz RNN'i eğitin: özdeğerden okunan periyot ve sönüm ne kadar bozuluyor?",
            en: "★★ Add 5% noise to the measurements and train the linear RNN: how much do the period and damping read from the eigenvalue suffer?",
          },
          {
            tr: "★★ Bir 1B-CNN yazın (<code>nn.Conv1d</code>, yalnızca geçmişe bakan nedensel dolguyla) ve GRU ile karşılaştırın: kaç parametre, ne kadar hata, ne kadar geriye bakıyor?",
            en: "★★ Write a 1D CNN (<code>nn.Conv1d</code> with causal padding, looking only at the past) and compare it with the GRU: how many parameters, how much error, how far back does it see?",
          },
          {
            tr: "★★★ 3 katlı bir kesme çerçevesi: kütle, rijitlik ve sönüm matrisleriyle Newmark'ı matris biçiminde yazın, tepe katın yer değiştirmesini çıktı alın. 6 gizli nöronlu aktivasyonsuz RNN'in özdeğerlerinden üç modun periyotlarını bulun.",
            en: "★★★ A 3-storey shear frame: write Newmark in matrix form with mass, stiffness and damping matrices, and take the top floor's displacement as the output. Find the periods of the three modes from the eigenvalues of a linear RNN with 6 hidden neurons.",
          },
          {
            tr: "★★ Kendi indirdiğiniz gerçek bir kaydı <code>record</code> ile modellere verin; PGA eğitim aralığının dışındaysa ne görüyorsunuz?",
            en: "★★ Give a real record you downloaded yourself to the models with <code>record</code>; what do you see if its PGA is outside the training range?",
          },
        ],
      },
    ],
  },
];

createLesson({
  tab: "code",
  main: "#rc-main",
  toc: "#rc-toc",
  sections: CODE,
  kicker: { tr: "Adım", en: "Step" },
  source: { text: PY, name: F },
});
