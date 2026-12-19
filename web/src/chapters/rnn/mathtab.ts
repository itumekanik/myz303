/**
 * The RNN Math tab: eight sections rendered by lesson.js (createLesson), with derivations revealed one line at a
 * time and widgets that compute with the chapter's engine (engines/rnn) and its trained models. The formulas
 * follow PyTorch's nn.RNN, nn.GRU and nn.LSTM (two biases per gate) and RNN_Earthquake.py; no number is typed in
 * by hand where a widget can compute it.
 */
import { fmtNum, h } from "../../shared/core.js";
import { L } from "../../shared/i18n.js";
import { createLesson } from "../../shared/lesson.js";
import { paramCount, type Kind } from "../../engines/rnn/cells.ts";
import { eigenvalues, periodDamping } from "../../engines/rnn/metrics.ts";
import { DT, sample, YIELDING } from "../../engines/rnn/quake.ts";
import type { Text } from "../../shared/chapters.ts";
import { MODEL_NAMES, loadModels, slider } from "./page.ts";
import { discreteBuilding, forgetGates, MAIN_RECORD, scalarBptt } from "./lessons.ts";

const R = String.raw;
const nf = (v: number, d = 2) => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
/** A number inside TeX: the Turkish decimal comma needs braces. */
const tx = (v: number, d = 2) => nf(v, d).replace(/,/g, "{,}");
const T = (t: Text) => L(t) as string;
const eq = (tex: string) => h("div", { class: "m-eq", text: `\\(\\displaystyle ${tex}\\)` });
const why = (text: string) => h("p", { class: "m-why", text });

type State = Record<string, Record<string, number | string>>;

function seg(options: [string, string][], value: string, label: string, pick: (v: string) => void): HTMLElement {
  const box = h("div", { class: "seg", role: "group", "aria-label": label });
  for (const [v, text] of options) {
    const b = h("button", { type: "button", "aria-pressed": String(v === value), text });
    b.addEventListener("click", () => {
      for (const o of box.children) o.setAttribute("aria-pressed", String(o === b));
      pick(v);
    });
    box.append(b);
  }
  return box;
}

// =====================================================================
// Widgets
// =====================================================================

const WIDGETS: Record<string, (state: State) => HTMLElement> = {
  /** Parameter counts of the four cells for any number of hidden neurons. */
  params(state) {
    const s = (state.params ??= { kind: "lstm", H: 16 });
    const out = h("div", { class: "m-widget-out" });
    const draw = () => {
      const kind = s.kind as Kind;
      const H = s.H as number;
      const G = { linear: 1, rnn: 1, gru: 3, lstm: 4 }[kind];
      const cell = kind === "linear" ? H * H + 2 * H + 1 : G * H * (1 + H + 2);
      out.replaceChildren(
        eq(
          kind === "linear"
            ? R`\underbrace{${H}^2}_{W} + \underbrace{${H}}_{U} + \underbrace{${H}}_{V} + \underbrace{1}_{D} = ${cell}`
            : R`\underbrace{${G}\cdot ${H}\,(1 + ${H} + 2)}_{\text{${T({ tr: "hücre", en: "cell" })}}} + \underbrace{${H} + 1}_{\text{${T({ tr: "çıkış", en: "output" })}}} = ${cell} + ${H + 1} = ${cell + H + 1}`,
        ),
        why(
          T({
            tr: `${T(MODEL_NAMES[kind])}, ${H} gizli nöron: ${nf(paramCount(kind, H), 0)} parametre (motorun saydığı). ${kind === "linear" ? "Aktivasyonsuz RNN'in biası yok; D, girdiden çıktıya doğrudan giden tek ağırlık." : `Her kapı için girdi ağırlığı (${H} × 1), tekrarlayan ağırlık (${H} × ${H}) ve PyTorch'taki gibi iki bias.`}`,
            en: `${T(MODEL_NAMES[kind])}, ${H} hidden neurons: ${nf(paramCount(kind, H), 0)} parameters (as the engine counts them). ${kind === "linear" ? "The linear RNN has no bias; D is the one weight from input straight to output." : `Every gate has input weights (${H} × 1), recurrent weights (${H} × ${H}) and, as in PyTorch, two biases.`}`,
          }),
        ),
      );
    };
    const kinds = seg(
      (["linear", "rnn", "gru", "lstm"] as Kind[]).map((k) => [k, T(MODEL_NAMES[k])]),
      s.kind as string,
      T({ tr: "Hücre", en: "Cell" }),
      (v) => {
        s.kind = v;
        draw();
      },
    );
    const size = slider(T({ tr: "Gizli nöron sayısı H", en: "Hidden neurons H" }), {
      min: 2,
      max: 64,
      step: 1,
      value: s.H as number,
      format: (v) => String(v),
      onInput: (v) => {
        s.H = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, kinds, size, out);
  },

  /** The exact one-step matrices of the building for any period and damping, and their eigenvalues. */
  discrete(state) {
    const s = (state.discrete ??= { T: 0.6, zeta: 0.05 });
    const out = h("div", { class: "m-widget-out" });
    const draw = () => {
      const T0 = s.T as number;
      const z = s.zeta as number;
      const { Ad, Bd } = discreteBuilding(T0, z);
      const lam = eigenvalues([Ad[0][0], Ad[0][1], Ad[1][0], Ad[1][1]], 2)[0];
      const pd = periodDamping(lam)!;
      out.replaceChildren(
        eq(
          R`A_d = \begin{bmatrix} ${tx(Ad[0][0], 4)} & ${tx(Ad[0][1], 5)} \\ ${tx(Ad[1][0], 3)} & ${tx(Ad[1][1], 4)} \end{bmatrix}, \qquad B_d = \begin{bmatrix} ${tx(Bd[0] * 1e4, 3)} \cdot 10^{-4} \\ ${tx(Bd[1], 4)} \end{bmatrix}`,
        ),
        eq(
          R`\lambda = ${tx(lam.re, 4)} \pm ${tx(Math.abs(lam.im), 4)}\,i \;\Rightarrow\; T = ${tx(pd.T, 4)}\ \text{s},\ \ \zeta = ${tx(pd.zeta, 4)}`,
        ),
        why(
          T({
            tr: "Özdeğerden geri okunan periyot ve sönüm, kaydırıcılardakilerle aynı: A_d binayı eksiksiz taşır.",
            en: "The period and damping read back from the eigenvalue are the ones on the sliders: A_d carries the whole building.",
          }),
        ),
      );
    };
    const sT = slider(T({ tr: "Periyot T", en: "Period T" }), {
      min: 0.2,
      max: 2,
      step: 0.05,
      value: s.T as number,
      format: (v) => `${nf(v, 2)} s`,
      onInput: (v) => {
        s.T = v;
        draw();
      },
    });
    const sZ = slider(T({ tr: "Sönüm oranı ζ", en: "Damping ratio ζ" }), {
      min: 0.01,
      max: 0.2,
      step: 0.01,
      value: s.zeta as number,
      format: (v) => nf(v, 2),
      onInput: (v) => {
        s.zeta = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "rq-slider-grid" }, sT, sZ), out);
  },

  /** The trained linear RNN's W, and the period and damping it gives. */
  eigen() {
    const out = h("div", { class: "m-widget-out" }, why(T({ tr: "Model yükleniyor…", en: "Loading the model…" })));
    loadModels().then(
      (Lm) => {
        const W = Lm.models.elastic.linear.p.whh;
        const tr = W[0] + W[3];
        const det = W[0] * W[3] - W[1] * W[2];
        const lam = eigenvalues(W, 2)[0];
        const r = Math.hypot(lam.re, lam.im);
        const th = Math.atan2(Math.abs(lam.im), lam.re);
        const w = Math.hypot(Math.log(r), th) / DT;
        const pd = periodDamping(lam)!;
        out.replaceChildren(
          eq(R`W = \begin{bmatrix} ${tx(W[0], 4)} & ${tx(W[1], 4)} \\ ${tx(W[2], 4)} & ${tx(W[3], 4)} \end{bmatrix}`),
          eq(
            R`\begin{aligned} \operatorname{${T({ tr: "iz", en: "tr" })}} W &= ${tx(tr, 4)}, \quad \det W = ${tx(det, 4)} \\ \Rightarrow\; \lambda &= \tfrac{${tx(tr, 4)}}{2} \pm i\sqrt{${tx(det, 4)} - \big(\tfrac{${tx(tr, 4)}}{2}\big)^2} = ${tx(lam.re, 4)} \pm ${tx(Math.abs(lam.im), 4)}\,i \end{aligned}`,
          ),
          eq(
            R`\begin{aligned} |\lambda| &= \sqrt{\det W} = ${tx(r, 5)}, \quad \theta = ${tx(th, 5)}\ \text{rad} \\ \Rightarrow\; \omega &= \frac{\sqrt{\ln^2|\lambda| + \theta^2}}{\Delta t} = ${tx(w, 3)}\ \text{rad/s} \end{aligned}`,
          ),
          eq(
            R`T = \frac{2\pi}{\omega} = ${tx(pd.T, 4)}\ \text{s}, \qquad \zeta = \frac{-\ln|\lambda|}{\sqrt{\ln^2|\lambda| + \theta^2}} = ${tx(pd.zeta, 4)}`,
          ),
          why(
            T({
              tr: "Bunlar bu sayfadaki eğitilmiş modelin ağırlıkları; ağ yalnızca deprem kayıtlarını gördü. Binanın gerçek değerleri T = 0,6 s ve ζ = 0,05.",
              en: "These are the weights of the trained model on this page; the network saw only earthquake records. The building's true values are T = 0.6 s and ζ = 0.05.",
            }),
          ),
        );
      },
      (e: Error) => out.replaceChildren(why(e.message)),
    );
    return h("div", { class: "m-widget" }, out);
  },

  /** BPTT by hand for a one-neuron RNN over three steps, checked against a finite difference. */
  bptt(state) {
    const s = (state.bptt ??= { w: 0.5 });
    const out = h("div", { class: "m-widget-out" });
    const draw = () => {
      const w = s.w as number;
      const r = scalarBptt(w);
      const rows = [0, 1, 2].map((t) =>
        h(
          "tr",
          {},
          h("th", { scope: "row", text: String(t + 1) }),
          h("td", { text: nf([1, 0, 0][t], 0) }),
          h("td", { text: nf(r.h[t], 4) }),
          h("td", { text: nf([0.5, 0.3, 0.1][t], 1) }),
          h("td", { text: nf(r.e[t], 4) }),
          h("td", { text: nf(r.delta[t], 4) }),
          h("td", { text: nf(r.parts[t], 4) }),
        ),
      );
      out.replaceChildren(
        h(
          "div",
          { class: "yo-table-wrap" },
          h(
            "table",
            { class: "yo-table" },
            h(
              "thead",
              {},
              h(
                "tr",
                {},
                ...["t", "xₜ", "hₜ", "yₜ", "eₜ", "δₜ", T({ tr: "katkı", en: "share" })].map((c) => h("th", { scope: "col", text: c })),
              ),
            ),
            h("tbody", {}, ...rows),
          ),
        ),
        eq(
          R`\frac{\partial L}{\partial w} = \sum_t (1 - h_t^2)\,\delta_t\,h_{t-1} = ${tx(r.grad, 5)} \qquad \text{(${T({ tr: "sonlu fark", en: "finite difference" })}: } ${tx(r.numeric, 5)}\text{)}`,
        ),
        why(
          T({
            tr: R`\(e_t = \tfrac23(h_t - y_t)\) o anın kendi hatası; \(\delta_t\) ise ona \(t + 1\)'den geri gelen kısmı ekler. İlk adımın katkısı 0, çünkü \(h_0 = 0\).`,
            en: R`\(e_t = \tfrac23(h_t - y_t)\) is the instant's own error; \(\delta_t\) adds what comes back from \(t + 1\). The first step contributes 0, because \(h_0 = 0\).`,
          }),
        ),
      );
    };
    const sw = slider(T({ tr: "Yineleme ağırlığı w", en: "Recurrent weight w" }), {
      min: -1.5,
      max: 1.5,
      step: 0.1,
      value: s.w as number,
      format: (v) => nf(v, 1),
      onInput: (v) => {
        s.w = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, sw, out);
  },

  /** |λ|^k for any size and number of steps. */
  power(state) {
    const s = (state.power ??= { lam: 0.9896, k: 500 });
    const out = h("div", { class: "m-widget-out" });
    const draw = () => {
      const lam = s.lam as number;
      const k = s.k as number;
      const v = lam ** k;
      const e = Math.floor(Math.log10(v));
      const shown = v >= 0.01 && v < 1e4 ? tx(v, v < 1 ? 4 : 1) : R`${tx(v / 10 ** e, 2)} \cdot 10^{${e}}`;
      out.replaceChildren(
        eq(R`|\lambda|^{k} = ${tx(lam, 4)}^{${k}} = ${shown} \qquad (${tx(k * DT, 1)}\ \text{s})`),
        why(
          T({
            tr:
              v < 0.01
                ? "Bu kadar geriden gelen hata pratikte sıfır: kaybolan gradyan."
                : v > 100
                  ? "Bu kadar geriden gelen hata yüzlerce kat büyür: patlayan gradyan."
                  : "Etki hâlâ ölçülebilir büyüklükte.",
            en:
              v < 0.01
                ? "An error from this far back is practically zero: a vanishing gradient."
                : v > 100
                  ? "An error from this far back grows hundreds of times: an exploding gradient."
                  : "The effect is still of a measurable size.",
          }),
        ),
      );
    };
    const sl = slider("|λ|", {
      min: 0.8,
      max: 1.05,
      step: 0.0005,
      value: s.lam as number,
      format: (v) => nf(v, 4),
      onInput: (v) => {
        s.lam = v;
        draw();
      },
    });
    const sk = slider(T({ tr: "Adım sayısı k", en: "Steps k" }), {
      min: 1,
      max: 1000,
      step: 1,
      value: s.k as number,
      format: (v) => String(v),
      onInput: (v) => {
        s.k = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "rq-slider-grid" }, sl, sk), out);
  },

  /** The forget gates of the trained yielding-building LSTM on record 17. */
  forget() {
    const out = h("div", { class: "m-widget-out" }, why(T({ tr: "Model yükleniyor…", en: "Loading the model…" })));
    loadModels().then(
      (Lm) => {
        const m = Lm.models.yielding.lstm;
        const s = sample("test", MAIN_RECORD, YIELDING);
        const g = forgetGates(m, s.x);
        const order = g.last.map((v, i) => [v, i] as [number, number]).sort((a, b) => b[0] - a[0]);
        const [top, k] = order[0];
        const mean = g.all.reduce((a, b) => a + b, 0) / g.all.length;
        const low = order[order.length - 1][0];
        out.replaceChildren(
          eq(
            R`\bar f = ${tx(mean, 2)} \;\text{(${T({ tr: "32 hücre, bütün kayıt", en: "32 cells, the whole record" })})}, \qquad \bar f_{${k + 1}} = ${tx(top, 4)} \;\Rightarrow\; \bar f_{${k + 1}}^{\,250} = ${tx(top ** 250, 2)}`,
          ),
          why(
            T({
              tr: `Akan binanın LSTM'i, kayıt 17: unutma kapılarının ortalaması ${nf(mean, 2)}. ${k + 1}. hücrenin kapısı son 5 saniyede ortalama ${nf(top, 4)}; bu hücre 250 adımda belleğinin %${nf(top ** 250 * 100, 0)}'ini korur. En unutkan hücrenin kapısı ${nf(low, 2)}. Eğitim unutma bias'larını 1'den ${nf(Math.min(...g.bias), 2)}–${nf(Math.max(...g.bias), 2)} aralığına taşıdı.`,
              en: `The yielding building's LSTM, record 17: the mean of the forget gates is ${nf(mean, 2)}. Cell ${k + 1}'s gate averages ${nf(top, 4)} over the last 5 seconds; that cell keeps ${nf(top ** 250 * 100, 0)}% of its memory over 250 steps. The most forgetful cell's gate is ${nf(low, 2)}. Training moved the forget biases from 1 to ${nf(Math.min(...g.bias), 2)}–${nf(Math.max(...g.bias), 2)}.`,
            }),
          ),
        );
      },
      (e: Error) => out.replaceChildren(why(e.message)),
    );
    return h("div", { class: "m-widget" }, out);
  },
};

// =====================================================================
// Sections
// =====================================================================

const MATH = [
  {
    id: "rm-notation",
    title: { tr: "Gösterim ve parametre sayıları", en: "Notation and parameter counts" },
    blocks: [
      {
        p: {
          tr: R`Bir kayıt \(N = 1000\) adımdır, adım \(\Delta t = 0{,}02\) s. Her adımda girdi \(x_t\) zemin ivmesidir (0,1 g'ye bölünmüş), çıktı \(\hat y_t\) tepe yer değiştirmesinin tahminidir (2 cm'ye bölünmüş); ikisi de böylece 1 civarındadır. Gizli durum \(h_t\) H sayıdır.`,
          en: R`A record is \(N = 1000\) steps with \(\Delta t = 0.02\) s. At every step the input \(x_t\) is the ground acceleration (divided by 0.1 g) and the output \(\hat y_t\) is the predicted roof displacement (divided by 2 cm), so both are about 1. The hidden state \(h_t\) is H numbers.`,
        },
      },
      { eq: R`h_t = \tanh\big(W_{ih}\,x_t + b_{ih} + W_{hh}\,h_{t-1} + b_{hh}\big), \qquad \hat y_t = V h_t + b_y, \qquad h_0 = 0` },
      {
        table: {
          head: [
            { tr: "Hücre", en: "Cell" },
            { tr: "Hücrenin parametreleri", en: "Parameters of the cell" },
            { tr: "H = 16, n = 1 (çıkışla)", en: "H = 16, n = 1 (with the output)" },
          ],
          rows: [
            [{ tr: "aktivasyonsuz RNN", en: "linear RNN" }, R`\(H^2 + 2H + 1\)`, { tr: "9 (H = 2)", en: "9 (H = 2)" }],
            [{ tr: "tanh RNN", en: "tanh RNN" }, R`\(H\,(n + H + 2)\)`, "304 + 17 = 321"],
            ["GRU", R`\(3H\,(n + H + 2)\)`, "912 + 17 = 929"],
            ["LSTM", R`\(4H\,(n + H + 2)\)`, "1216 + 17 = 1233"],
          ],
        },
      },
      {
        p: {
          tr: R`Parametre sayısı kaydın uzunluğuna bağlı değildir: aynı ağırlıklar her adımda kullanılır. Bölüm 2'deki MLP'ye son 250 örneği vermek (pencere) 9.121 parametre gerektirmişti.`,
          en: R`The number of parameters does not depend on the record's length: the same weights are used at every step. Giving the MLP of chapter 2 the last 250 samples (a window) took 9,121 parameters.`,
        },
      },
      { widget: "params" },
      {
        model: {
          tr: R`Bu bölümün modelleri: doğrusal bina için 2 nöronlu aktivasyonsuz RNN (9), 16 nöronlu tanh RNN (321), GRU (929) ve LSTM (1.233); akan bina için 32 nöronlu tanh RNN (1.153), GRU (3.393) ve LSTM (4.513).`,
          en: R`This chapter's models: for the linear building a linear RNN with 2 neurons (9), and a tanh RNN (321), GRU (929) and LSTM (1,233) with 16; for the yielding building a tanh RNN (1,153), GRU (3,393) and LSTM (4,513) with 32.`,
        },
      },
      { links: [{ tab: "theory", section: "r-cell" }, { tab: "inside", section: "ri-weights" }, { tab: "train" }] },
    ],
  },
  {
    id: "rm-motion",
    title: { tr: "Hareket denkleminden RNN'e", en: "From the equation of motion to an RNN" },
    blocks: [
      {
        p: {
          tr: R`Tek serbestlik dereceli bina: \(m\ddot u + c\dot u + k u = -m\,a_g\). m'ye bölüp \(\omega^2 = k/m\) ve \(2\zeta\omega = c/m\) yazınca:`,
          en: R`The single-degree-of-freedom building: \(m\ddot u + c\dot u + k u = -m\,a_g\). Divide by m and write \(\omega^2 = k/m\), \(2\zeta\omega = c/m\):`,
        },
      },
      { eq: R`\ddot u + 2\zeta\omega\,\dot u + \omega^2 u = -a_g` },
      {
        derive: {
          title: { tr: "Bir adımlık güncelleme", en: "The update over one step" },
          steps: [
            {
              tex: R`s = \begin{bmatrix} u \\ \dot u \end{bmatrix}, \qquad \dot s = \underbrace{\begin{bmatrix} 0 & 1 \\ -\omega^2 & -2\zeta\omega \end{bmatrix}}_{A} s + \underbrace{\begin{bmatrix} 0 \\ -1 \end{bmatrix}}_{B} a_g`,
              why: {
                tr: "İkinci mertebeden denklem, iki birinci mertebeden denkleme ayrılır: durum-uzay.",
                en: "The second-order equation splits into two first-order ones: the state-space form.",
              },
            },
            {
              tex: R`s(t + \Delta t) = e^{A\Delta t}\, s(t) + \int_0^{\Delta t} e^{A\tau}\, d\tau\; B\, a`,
              why: {
                tr: R`Doğrusal bir denklemin tam çözümü; \(a_g\) adım boyunca sabit (\(a\)) sayıldı.`,
                en: R`The exact solution of a linear equation, with \(a_g\) held constant (\(a\)) over the step.`,
              },
            },
            {
              tex: R`s_{k+1} = A_d\, s_k + B_d\, a_k, \qquad A_d = e^{A\Delta t}, \quad B_d = A^{-1}(A_d - I)\, B`,
              why: { tr: "İntegral kapalı biçimde alınır (A tersinir).", en: "The integral comes out in closed form (A is invertible)." },
            },
            {
              tex: R`A_d = e^{-\zeta\omega\Delta t}\begin{bmatrix} \cos\omega_D\Delta t + \frac{\zeta\omega}{\omega_D}\sin\omega_D\Delta t & \frac{1}{\omega_D}\sin\omega_D\Delta t \\ -\frac{\omega^2}{\omega_D}\sin\omega_D\Delta t & \cos\omega_D\Delta t - \frac{\zeta\omega}{\omega_D}\sin\omega_D\Delta t \end{bmatrix}`,
              why: {
                tr: R`\(\zeta < 1\) için matris üstelinin açık biçimi; \(\omega_D = \omega\sqrt{1 - \zeta^2}\) sönümlü açısal frekans (Nigam ve Jennings'in 1969'daki adım adım tepki hesabındaki katsayılar bunlardır).`,
                en: R`The matrix exponential written out for \(\zeta < 1\); \(\omega_D = \omega\sqrt{1 - \zeta^2}\) is the damped angular frequency (the coefficients of Nigam and Jennings' 1969 step-by-step response computation).`,
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Son satır, \(W = A_d\), \(U = B_d\) ve \(V = [1\ \ 0]\) olan aktivasyonsuz bir RNN'dir. Bu bölümün verisi ise başka bir yolla üretilir: bina 0,005 s adımla Newmark'ın ortalama ivme yöntemiyle çözülür (akan bina için de aynı kod) ve dört adımın ortalaması alınır; ağ 0,02 s'lik kaydı görür. Bu yüzden ağın öğrendiği W, \(A_d\)'ye bire bir eşit olmaz; ama aynı binayı anlattığı için özdeğerleri aynı yere gider (sonraki kısım).`,
          en: R`The last line is a linear RNN with \(W = A_d\), \(U = B_d\) and \(V = [1\ \ 0]\). This chapter's data are made another way: the building is solved with Newmark's average-acceleration method in steps of 0.005 s (the same code also for the yielding building) and every four steps are averaged; the network sees the 0.02 s record. So the W the network learns is not exactly \(A_d\); but since it describes the same building, its eigenvalues go to the same place (next section).`,
        },
      },
      { widget: "discrete" },
      { links: [{ tab: "theory", section: "r-physics" }] },
    ],
  },
  {
    id: "rm-eigen",
    title: { tr: "Özdeğerler, periyot ve sönüm", en: "Eigenvalues, period and damping" },
    blocks: [
      {
        derive: {
          title: { tr: "Özdeğerden periyoda ve sönüme", en: "From the eigenvalue to the period and damping" },
          steps: [
            {
              tex: R`\det(A - sI) = s^2 + 2\zeta\omega\, s + \omega^2 = 0 \;\Rightarrow\; s = -\zeta\omega \pm i\,\omega\sqrt{1-\zeta^2}`,
              why: { tr: "Sürekli zamandaki sistemin kökleri (kutupları).", en: "The roots (poles) of the continuous-time system." },
            },
            {
              tex: R`\lambda = e^{s\Delta t} \qquad \big(A_d = e^{A\Delta t} \;\Rightarrow\; \lambda(A_d) = e^{\lambda(A)\,\Delta t}\big)`,
              why: {
                tr: "Matris üstelinin özdeğerleri, matrisin özdeğerlerinin üstelidir.",
                en: "The eigenvalues of a matrix exponential are the exponentials of the matrix's eigenvalues.",
              },
            },
            {
              tex: R`\ln\lambda = s\,\Delta t \;\Rightarrow\; |s| = \frac{|\ln\lambda|}{\Delta t} = \sqrt{\zeta^2\omega^2 + \omega^2(1-\zeta^2)} = \omega`,
              why: { tr: "Kökün büyüklüğü tam olarak ω'dır.", en: "The size of the root is exactly ω." },
            },
            {
              tex: R`T = \frac{2\pi}{\omega} = \frac{2\pi\,\Delta t}{|\ln\lambda|}, \qquad \zeta = \frac{-\operatorname{Re}(\ln\lambda)}{|\ln\lambda|} = \frac{-\ln|\lambda|}{\sqrt{\ln^2|\lambda| + \theta^2}}`,
              why: {
                tr: R`\(\theta\) özdeğerin açısıdır. Açı periyodu, büyüklük sönümü taşır.`,
                en: R`\(\theta\) is the eigenvalue's angle. The angle carries the period, the size the damping.`,
              },
            },
          ],
        },
      },
      {
        derive: {
          title: { tr: "Taban değişimi özdeğerleri değiştirmez", en: "A change of basis keeps the eigenvalues" },
          steps: [
            {
              tex: R`h = P\,s \;\Rightarrow\; h_{k+1} = P A_d P^{-1} h_k + P B_d\, a_k`,
              why: {
                tr: "Ağın gizli nöronları binanın u ve u̇'sının herhangi bir doğrusal karışımı olabilir (P tersinir bir matris).",
                en: "The network's hidden neurons may be any linear mixture of the building's u and u̇ (P an invertible matrix).",
              },
            },
            {
              tex: R`\det\big(P A_d P^{-1} - \lambda I\big) = \det\big(P\,(A_d - \lambda I)\,P^{-1}\big) = \det(A_d - \lambda I)`,
              why: {
                tr: "Aynı karakteristik polinom, aynı özdeğerler: W'nin elemanları farklı olsa da periyot ve sönüm okunabilir.",
                en: "The same characteristic polynomial, the same eigenvalues: W's entries may differ, but the period and damping can still be read.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Bu sayfadaki eğitilmiş aktivasyonsuz RNN'le hesap (2 × 2 bir matrisin özdeğeri, iz ve determinanttan):`,
          en: R`The computation with the trained linear RNN on this page (the eigenvalue of a 2 × 2 matrix, from its trace and determinant):`,
        },
      },
      { widget: "eigen" },
      { links: [{ tab: "theory", section: "r-eigen" }, { tab: "train" }] },
    ],
  },
  {
    id: "rm-bptt",
    title: { tr: "Zamanda geri yayılım", en: "Backpropagation through time" },
    blocks: [
      {
        p: {
          tr: R`İleri yayılım: \(a_t = W h_{t-1} + U x_t + b\), \(h_t = \tanh(a_t)\), \(\hat y_t = V h_t + b_y\); kayıp \(L = \frac1N\sum_t(\hat y_t - y_t)^2\). Çıktının hatası \(e_t = \partial L/\partial \hat y_t = \frac2N(\hat y_t - y_t)\).`,
          en: R`The forward pass: \(a_t = W h_{t-1} + U x_t + b\), \(h_t = \tanh(a_t)\), \(\hat y_t = V h_t + b_y\); the loss \(L = \frac1N\sum_t(\hat y_t - y_t)^2\). The output's error is \(e_t = \partial L/\partial \hat y_t = \frac2N(\hat y_t - y_t)\).`,
        },
      },
      {
        derive: {
          title: { tr: "Geriye doğru: δₜ", en: "Backwards: δₜ" },
          steps: [
            {
              tex: R`\delta_t \equiv \frac{\partial L}{\partial h_t} = V^{\!\top} e_t + \Big(\frac{\partial h_{t+1}}{\partial h_t}\Big)^{\!\top} \delta_{t+1}`,
              why: {
                tr: R`\(h_t\) kaybı iki yoldan etkiler: o anın çıktısından ve bir sonraki gizli durumdan. Yolların katkıları toplanır (zincir kuralı).`,
                en: R`\(h_t\) affects the loss along two paths: through this instant's output and through the next hidden state. The contributions of the paths add up (chain rule).`,
              },
            },
            {
              tex: R`\frac{\partial h_{t+1}}{\partial h_t} = \operatorname{diag}\big(1 - h_{t+1}^2\big)\,W \;\Rightarrow\; \delta_t = V^{\!\top} e_t + W^{\!\top}\operatorname{diag}\big(1 - h_{t+1}^2\big)\,\delta_{t+1}`,
              why: {
                tr: R`\(\tanh' = 1 - \tanh^2\). Sondan başlanır: \(\delta_N = V^\top e_N\).`,
                en: R`\(\tanh' = 1 - \tanh^2\). Start from the end: \(\delta_N = V^\top e_N\).`,
              },
            },
            {
              tex: R`\frac{\partial L}{\partial W} = \sum_{t=1}^{N} \operatorname{diag}\big(1 - h_t^2\big)\,\delta_t\, h_{t-1}^{\!\top}, \qquad \frac{\partial L}{\partial U} = \sum_t \operatorname{diag}\big(1 - h_t^2\big)\,\delta_t\, x_t`,
              why: {
                tr: "W her adımda kullanıldığı için her adımın katkısı toplanır.",
                en: "W is used at every step, so the contribution of every step is added.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Elle küçük bir örnek: tek nöronlu bir RNN, \(h_t = \tanh(w\,h_{t-1} + x_t)\), \(\hat y_t = h_t\), girdi bir itme \(x = (1, 0, 0)\), hedef \(y = (0{,}5;\ 0{,}3;\ 0{,}1)\). Tablodaki sayılar bu sayfada hesaplanır; gradyan, w'yi çok az oynatarak bulunan sonlu farkla karşılaştırılır.`,
          en: R`A small example by hand: a one-neuron RNN, \(h_t = \tanh(w\,h_{t-1} + x_t)\), \(\hat y_t = h_t\), the input a jolt \(x = (1, 0, 0)\), the target \(y = (0.5, 0.3, 0.1)\). The numbers in the table are computed on this page; the gradient is compared with a finite difference, found by moving w a tiny bit.`,
        },
      },
      { widget: "bptt" },
      {
        p: {
          tr: R`Kesilmiş BPTT: kayıt \(K\) adımlık pencerelere bölünür (kayıp \(L\) ile karışmasın); ileri yayılım pencereden pencereye \(h\)'yi taşır, ama \(\delta\) pencerenin başında sıfırlanır (önceki pencereye gradyan gitmez) ve her pencereden sonra ağırlıklar güncellenir. Bellek \(N\) yerine \(K\) adım için tutulur.`,
          en: R`Truncated BPTT: the record is cut into windows of \(K\) steps (distinct from the loss \(L\)); the forward pass carries \(h\) from window to window, but \(\delta\) is set to zero at the start of a window (no gradient goes to the previous window), and the weights are updated after every window. Memory is kept for \(K\) steps instead of \(N\).`,
        },
      },
      { links: [{ tab: "theory", section: "r-bptt" }] },
    ],
  },
  {
    id: "rm-vanish",
    title: { tr: "Kaybolan ve patlayan gradyan", en: "Vanishing and exploding gradients" },
    blocks: [
      {
        derive: {
          title: { tr: "k adım geriye", en: "k steps back" },
          steps: [
            {
              tex: R`\frac{\partial h_t}{\partial h_k} = \prod_{j=k+1}^{t} \operatorname{diag}\big(1 - h_j^2\big)\, W`,
              why: {
                tr: "Önceki kısmın tek adımlık türevlerinin çarpımı.",
                en: "The product of the one-step derivatives of the previous section.",
              },
            },
            {
              tex: R`\Big\|\frac{\partial h_t}{\partial h_k}\Big\| \le \big(\|W\| \cdot \max|\tanh'|\big)^{t-k} \le \|W\|^{\,t-k}`,
              why: {
                tr: R`\(\tanh'\) en çok 1'dir; burada \(\|W\|\) matrisin bir vektörü en fazla kaç kat büyütebildiğini ölçen operatör normudur. Her adım çarpımı en fazla \(\|W\|\) kadar büyütebilir.`,
                en: R`\(\tanh'\) is at most 1; here \(\|W\|\) is the operator norm — the largest factor by which \(W\) can stretch any vector. Every step scales the product by at most \(\|W\|\).`,
              },
            },
            {
              tex: {
                tr: R`\text{aktivasyonsuz:}\quad W^{\,t-k} = P\,\Lambda^{t-k} P^{-1}, \qquad |\lambda|^{t-k}\ \to\ \begin{cases} 0 & |\lambda| < 1 \\ \infty & |\lambda| > 1 \end{cases}`,
                en: R`\text{linear:}\quad W^{\,t-k} = P\,\Lambda^{t-k} P^{-1}, \qquad |\lambda|^{t-k}\ \to\ \begin{cases} 0 & |\lambda| < 1 \\ \infty & |\lambda| > 1 \end{cases}`,
              },
              why: {
                tr: "Aktivasyonsuz ağda çarpım tam olarak W'nin kuvvetidir ve en büyük özdeğerin büyüklüğü belirler: kaybolur ya da patlar.",
                en: "In the linear network the product is exactly a power of W, and the size of the largest eigenvalue decides: it vanishes or explodes.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Sayılarla: \(0{,}9^{100} \approx 2{,}7\cdot 10^{-5}\), \(1{,}1^{100} \approx 1{,}4\cdot 10^{4}\). Bu bölümün binasında \(|\lambda| = e^{-\zeta\omega\Delta t} = e^{-0{,}05\cdot 10{,}47\cdot 0{,}02} \approx 0{,}9896\): 500 adımda (10 s) \(\approx 0{,}005\).`,
          en: R`In numbers: \(0.9^{100} \approx 2.7\cdot 10^{-5}\), \(1.1^{100} \approx 1.4\cdot 10^{4}\). For this chapter's building \(|\lambda| = e^{-\zeta\omega\Delta t} = e^{-0.05\cdot 10.47\cdot 0.02} \approx 0.9896\): over 500 steps (10 s) \(\approx 0.005\).`,
        },
      },
      { widget: "power" },
      {
        p: {
          tr: R`Gradyan kırpma: bütün parametrelerin gradyanı tek bir vektör \(g\) sayılır; normu eşiği (\(\tau\)) aşınca aynı oranla küçültülür. Yön korunur, adımın boyu sınırlanır. Bu bölümde \(\tau = 1\).`,
          en: R`Gradient clipping: the gradients of all the parameters count as one vector \(g\); when its norm passes the threshold (\(\tau\)) it is scaled down by one factor. The direction is kept, the step's size is capped. In this chapter \(\tau = 1\).`,
        },
      },
      { eq: R`g \leftarrow g \cdot \min\Big(1,\ \frac{\tau}{\|g\|}\Big)` },
      { links: [{ tab: "theory", section: "r-vanish" }] },
    ],
  },
  {
    id: "rm-lstm",
    title: { tr: "LSTM'in denklemleri ve gradyanı", en: "The LSTM's equations and gradient" },
    blocks: [
      {
        eq: R`\begin{aligned} i_t &= \sigma(W_{ii}x_t + b_{ii} + W_{hi}h_{t-1} + b_{hi}) & f_t &= \sigma(W_{if}x_t + b_{if} + W_{hf}h_{t-1} + b_{hf}) \\ g_t &= \tanh(W_{ig}x_t + b_{ig} + W_{hg}h_{t-1} + b_{hg}) & o_t &= \sigma(W_{io}x_t + b_{io} + W_{ho}h_{t-1} + b_{ho}) \\ c_t &= f_t \odot c_{t-1} + i_t \odot g_t & h_t &= o_t \odot \tanh(c_t) \end{aligned}`,
      },
      {
        p: {
          tr: R`PyTorch üç sigmoid kapısı ile tanh adayının ağırlıklarını i, f, g, o sırasıyla dört blokta tutar. weight_ih_l0 (4H × n) girdiden, weight_hh_l0 (4H × H) önceki gizli durumdan gelir. Her matrisin bir bias vektörü (4H) var. Sayfanın motoru aynı düzeni kullanır.`,
          en: R`PyTorch stacks the three sigmoid gates and the tanh candidate in four blocks in i, f, g, o order. weight_ih_l0 (4H × n) is for the input and weight_hh_l0 (4H × H) for the previous hidden state. Each matrix has a bias vector (4H). This page's engine uses the same layout.`,
        },
      },
      {
        derive: {
          title: { tr: "Hücre durumundan geriye", en: "Back through the cell state" },
          steps: [
            {
              tex: {
                tr: R`\frac{\partial c_t}{\partial c_{t-1}}\Big|_{\text{doğrudan}} = \operatorname{diag}(f_t)`,
                en: R`\frac{\partial c_t}{\partial c_{t-1}}\Big|_{\text{direct}} = \operatorname{diag}(f_t)`,
              },
              why: {
                tr: R`\(c_t = f_t \odot c_{t-1} + \dots\) içinde \(c_{t-1}\) yalnızca f ile çarpılır; arada tanh ya da W yoktur.`,
                en: R`In \(c_t = f_t \odot c_{t-1} + \dots\), \(c_{t-1}\) is only multiplied by f; there is no tanh and no W in between.`,
              },
            },
            {
              tex: {
                tr: R`\frac{\partial c_t}{\partial c_k}\Big|_{\text{doğrudan}} = \prod_{j=k+1}^{t} \operatorname{diag}(f_j)`,
                en: R`\frac{\partial c_t}{\partial c_k}\Big|_{\text{direct}} = \prod_{j=k+1}^{t} \operatorname{diag}(f_j)`,
              },
              why: {
                tr: "Unutma kapısı 1'e yaklaştıkça doğrudan yoldaki azalma yavaşlar. Tam gradyanda önceki gizli durumdan kapılara ve aday güncellemesine giden yollar da toplanır.",
                en: "As the forget gate approaches 1, decay along the direct path slows. The full gradient also adds the routes through the previous hidden state into the gates and candidate update.",
              },
            },
            {
              tex: R`\sigma(1) \approx 0{,}73 \;\Rightarrow\; 0{,}73^{10} \approx 0{,}04, \qquad 0{,}999^{250} \approx 0{,}78`,
              why: {
                tr: "Bias 1 ile başlayan bir kapı on adımda neredeyse unutur; uzun bellek için ağın bazı kapıları 1'e çok yakın açmayı öğrenmesi gerekir.",
                en: "A gate that starts with bias 1 nearly forgets within ten steps; for long memory the network must learn to open some gates very close to 1.",
              },
            },
          ],
        },
      },
      {
        p: {
          tr: R`Bu sayfadaki eğitilmiş LSTM (akan bina) bunu öğrenmiş mi?`,
          en: R`Has the trained LSTM on this page (yielding building) learned it?`,
        },
      },
      { widget: "forget" },
      {
        links: [
          { tab: "theory", section: "r-lstm" },
          { tab: "inside", section: "ri-cell" },
        ],
      },
    ],
  },
  {
    id: "rm-gru",
    title: { tr: "GRU'nun denklemleri", en: "The GRU's equations" },
    blocks: [
      {
        eq: R`\begin{aligned} r_t &= \sigma(W_{ir}x_t + b_{ir} + W_{hr}h_{t-1} + b_{hr}) \\ z_t &= \sigma(W_{iz}x_t + b_{iz} + W_{hz}h_{t-1} + b_{hz}) \\ n_t &= \tanh\big(W_{in}x_t + b_{in} + r_t \odot (W_{hn}h_{t-1} + b_{hn})\big) \\ h_t &= (1 - z_t) \odot n_t + z_t \odot h_{t-1} \end{aligned}`,
      },
      {
        p: {
          tr: R`Bunlar PyTorch'un denklemleridir (nn.GRU). r sıfırlama kapısıdır: geçmişin aday duruma ne kadar gireceğini belirler; z güncelleme kapısıdır: eski durumun ne kadarının olduğu gibi kalacağını. Bazı kaynaklarda z ile \(1 - z\)'nin yeri değişiktir; anlam aynıdır, yalnızca z'nin hangi ucunun "hatırla" anlamına geldiği değişir.`,
          en: R`These are PyTorch's equations (nn.GRU). r is the reset gate: how much of the past enters the candidate state; z is the update gate: how much of the old state stays as it is. Some sources swap z and \(1 - z\); the meaning is the same, only which end of z means "remember" changes.`,
        },
      },
      {
        derive: {
          title: { tr: "GRU'nun otoyolu", en: "The GRU's highway" },
          steps: [
            {
              tex: {
                tr: R`\frac{\partial h_t}{\partial h_{t-1}}\Big|_{\text{doğrudan}} = \operatorname{diag}(z_t)`,
                en: R`\frac{\partial h_t}{\partial h_{t-1}}\Big|_{\text{direct}} = \operatorname{diag}(z_t)`,
              },
              why: {
                tr: "z 1'e yakınken gizli durum adımdan adıma neredeyse değişmeden ve gradyan neredeyse kaybolmadan geçer: LSTM'in hücre durumunun işini burada gizli durum görür.",
                en: "While z is near 1 the hidden state passes from step to step almost unchanged and the gradient almost without fading: here the hidden state does the job of the LSTM's cell state.",
              },
            },
            {
              tex: R`3H\,(n + H + 2) \quad\text{vs}\quad 4H\,(n + H + 2)`,
              why: {
                tr: "GRU iki kapı ve bir aday güncellemesiyle üç parametre bloğu, LSTM üç kapı ve bir aday güncellemesiyle dört blok kullanır.",
                en: "The GRU uses three parameter blocks for two gates and a candidate update. The LSTM uses four for three gates and a candidate update.",
              },
            },
          ],
        },
      },
      {
        model: {
          tr: R`Akan binada en iyi sonucu GRU verdi: NRMSE 0,074 (LSTM 0,11). Doğrusal binada ise LSTM biraz önde: 0,021 (GRU 0,030). Hangisinin iyi olduğu göreve bağlıdır.`,
          en: R`On the yielding building the GRU did best: NRMSE 0.074 (LSTM 0.11). On the linear building the LSTM is a little ahead: 0.021 (GRU 0.030). Which one is better depends on the task.`,
        },
      },
      { links: [{ tab: "theory", section: "r-lstm" }, { tab: "inside", section: "ri-cell" }, { tab: "quake" }] },
    ],
  },
  {
    id: "rm-metrics",
    title: { tr: "Ölçüler ve hasar eşiği", en: "Measures and the damage threshold" },
    blocks: [
      {
        eq: {
          tr: R`\text{NRMSE} = \frac{\sqrt{\frac1N\sum_t (\hat y_t - y_t)^2}}{\sqrt{\frac1N\sum_t y_t^2}}, \qquad \text{tepe hatası} = \frac{\big|\max_t|\hat y_t| - \max_t|y_t|\big|}{\max_t|y_t|}`,
          en: R`\text{NRMSE} = \frac{\sqrt{\frac1N\sum_t (\hat y_t - y_t)^2}}{\sqrt{\frac1N\sum_t y_t^2}}, \qquad \text{peak error} = \frac{\big|\max_t|\hat y_t| - \max_t|y_t|\big|}{\max_t|y_t|}`,
        },
      },
      {
        p: {
          tr: R`Tablolardaki NRMSE her kaydın NRMSE'sinin 50 kayıt üzerindeki ortalamasıdır. Kalıcı ötelenme, kaydın son saniyesinin (50 adım) ortalamasıdır.`,
          en: R`The NRMSE in the tables is the mean over 50 records of each record's NRMSE. The permanent drift is the mean of the record's last second (50 steps).`,
        },
      },
      {
        derive: {
          title: { tr: "Rijitlik kaybı periyodu ne kadar uzatır?", en: "How much does a loss of stiffness lengthen the period?" },
          steps: [
            {
              tex: R`k' = (1 - d)\,k \;\Rightarrow\; \omega' = \omega\sqrt{1 - d} \;\Rightarrow\; T' = \frac{T}{\sqrt{1 - d}}`,
              why: { tr: "Kütle aynı kalır, rijitlik d oranında azalır.", en: "The mass stays, the stiffness drops by the fraction d." },
            },
            {
              tex: R`d = 0{,}2:\ \ \frac{T'}{T} = \frac{1}{\sqrt{0{,}8}} \approx 1{,}118 \;(+\%11{,}8), \qquad d = 0{,}19:\ \ \frac{1}{0{,}9} \approx 1{,}111`,
              why: {
                tr: "Tipik yanlış: periyodun rijitlikle aynı oranda değiştiğini sanmak.",
                en: "A typical mistake: thinking the period changes by the same fraction as the stiffness.",
              },
            },
            {
              tex: R`d \ll 1:\quad \frac{T'}{T} \approx 1 + \frac{d}{2}`,
              why: {
                tr: "Küçük hasarda periyot, rijitlik kaybının yarısı kadar uzar: %1 kayıp ≈ %0,5 uzama. Bu kadar küçük bir fark bile 20 s'lik kayıtta faz kaymasıyla birikir; alarm bu yüzden duyarlıdır.",
                en: "For small damage the period grows by half the stiffness loss: a 1% loss ≈ 0.5% longer. Even such a small difference piles up as a phase shift over a 20 s record; that is why the alarm is so sensitive.",
              },
            },
          ],
        },
      },
      {
        derive: {
          title: { tr: "Eşik: %99'luk dilim", en: "The threshold: the 99th percentile" },
          steps: [
            {
              tex: R`e_{(0)} \le e_{(1)} \le \dots \le e_{(49)}, \qquad p = 0{,}99\cdot(50 - 1) = 48{,}51`,
              why: {
                tr: "Sağlam binanın 50 doğrulama kaydındaki hatalar sıralanır; dilimin sıradaki yeri bulunur.",
                en: "The errors on the undamaged building's 50 validation records are sorted; the place of the percentile in the order is found.",
              },
            },
            {
              tex: R`q_{99} = e_{(48)} + 0{,}51\,\big(e_{(49)} - e_{(48)}\big)`,
              why: {
                tr: "İki komşu sıra arasında doğrusal (numpy'ın varsayılanı). Bu bölümde gürültüsüz ölçümde \\(q_{99} \\approx 0{,}0044\\).",
                en: "Linear between the two neighbouring ranks (numpy's default). In this chapter, with noise-free measurements, \\(q_{99} \\approx 0.0044\\).",
              },
            },
            {
              tex: {
                tr: R`\text{kesinlik} = \frac{TP}{TP + FP}, \qquad \text{duyarlılık} = \frac{TP}{TP + FN}`,
                en: R`\text{precision} = \frac{TP}{TP + FP}, \qquad \text{recall} = \frac{TP}{TP + FN}`,
              },
              why: {
                tr: "Alarmlar 4. bölümdeki gibi sayılır: hasarlı binada çalan alarm TP, sessiz kalan FN; sağlam binada çalan FP.",
                en: "Alarms are counted as in chapter 4: an alarm on the damaged building is a TP, a silent one an FN; an alarm on the undamaged building an FP.",
              },
            },
          ],
        },
      },
      { links: [{ tab: "theory", section: "r-read" }, { tab: "quake" }] },
    ],
  },
];

createLesson({ tab: "math", main: "#rm-main", toc: "#rm-toc", sections: MATH, widgets: WIDGETS, kicker: { tr: "Kısım", en: "Section" } });
