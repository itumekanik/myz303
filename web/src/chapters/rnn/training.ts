/**
 * Chapter 5, Training tab: a network trained in this browser, with the recipe of RNN_Earthquake.py
 * (engines/rnn/train.ts). The reader picks the building, the model and the settings; while it trains, the page
 * shows the losses, the prediction on validation record 17, how far back in time the error reaches (the gradient
 * through time) and, for the linear RNN, its eigenvalues walking to the building's own.
 */
import { h } from "../../shared/core.js";
import { gradientThroughTime, KINDS, paramCount, predict, type Kind } from "../../engines/rnn/cells.ts";
import { eigenvalueOf, eigenvalues, nrmse, periodDamping, type Complex } from "../../engines/rnn/metrics.ts";
import { DT, ELASTIC, sample, YIELDING, type Building } from "../../engines/rnn/quake.ts";
import { runSliced, Trainer, type EpochResult } from "../../engines/rnn/train.ts";
import { MODEL_NAMES, SeriesPlot, T, focusKey, legend, nf, restoreFocus, slider, unitCircle } from "./page.ts";
import { doublePress } from "../../shared/ui.ts";

const secondPress = doublePress();
/** the status line while training runs, written again in the other language after a switch */
let progress: (() => string) | null = null;

interface Settings {
  building: "elastic" | "yielding";
  T: number;
  zeta: number;
  kind: Kind;
  H: number;
  records: number;
  epochs: number;
  lr: number;
  batch: number;
  clip: number;
  window: number;
}

const DEFAULTS: Settings = {
  building: "elastic",
  T: 0.6,
  zeta: 0.05,
  kind: "linear",
  H: 2,
  records: 100,
  epochs: 40,
  lr: 0.01,
  batch: 8,
  clip: 1,
  window: 0,
};

const settings: Settings = { ...DEFAULTS };
let trainer: Trainer | null = null;
let running = false;
let stopAsked = false;
let lossPlot: SeriesPlot;
let predPlot: SeriesPlot;
let gradPlot: SeriesPlot;
let eigPath: Complex[][] = [];

const root = () => document.getElementById("rt-root")!;
/** A number inside TeX (the Turkish decimal comma needs braces). */
const tex = (v: number, d = 1) => nf(v, d).replace(/,/g, "{,}");

const building = (): Building => ({ ...(settings.building === "elastic" ? ELASTIC : YIELDING), T: settings.T, zeta: settings.zeta });

/** Rough seconds per epoch on this computer, measured after the first epoch. */
let secondsPerEpoch = 0;

function seg<V extends string | number>(
  options: [V, string][],
  value: V,
  label: string,
  pick: (v: V) => void,
  disabled = false,
): HTMLElement {
  const box = h("div", { class: "seg", role: "group", "aria-label": label });
  for (const [v, text] of options) {
    const b = h("button", { type: "button", "aria-pressed": String(v === value), text, disabled }) as HTMLButtonElement;
    b.addEventListener("click", () => {
      for (const o of box.children) o.setAttribute("aria-pressed", String(o === b));
      pick(v);
    });
    box.append(b);
  }
  return box;
}

function controls(): HTMLElement {
  const lock = running;
  const hiddenSlider = slider(T({ tr: "Gizli nöron sayısı", en: "Hidden neurons" }), {
    min: settings.kind === "linear" ? 2 : 4,
    max: settings.kind === "linear" ? 3 : 32,
    step: settings.kind === "linear" ? 1 : 4,
    value: settings.H,
    format: (v) => String(v),
    onInput: (v) => {
      settings.H = v;
      reset();
    },
  });
  const sliders = [
    slider(T({ tr: "Binanın periyodu", en: "The building's period" }), {
      min: 0.2,
      max: 2,
      step: 0.05,
      value: settings.T,
      format: (v) => `${nf(v, 2)} s`,
      onInput: (v) => {
        settings.T = v;
        reset();
      },
    }),
    slider(T({ tr: "Sönüm oranı", en: "Damping ratio" }), {
      min: 0.01,
      max: 0.1,
      step: 0.01,
      value: settings.zeta,
      format: (v) => T({ tr: `%${nf(v * 100, 0)}`, en: `${nf(v * 100, 0)}%` }),
      onInput: (v) => {
        settings.zeta = v;
        reset();
      },
    }),
    hiddenSlider,
    slider(T({ tr: "Eğitim kaydı", en: "Training records" }), {
      min: 20,
      max: 200,
      step: 20,
      value: settings.records,
      format: (v) => String(v),
      onInput: (v) => {
        settings.records = v;
        reset();
      },
    }),
    slider(T({ tr: "Epoch", en: "Epochs" }), {
      min: 5,
      max: 150,
      step: 5,
      value: settings.epochs,
      format: (v) => String(v),
      onInput: (v) => {
        settings.epochs = v;
        estimate();
      },
    }),
    slider(T({ tr: "Öğrenme oranı", en: "Learning rate" }), {
      min: -3,
      max: -1,
      step: 0.25,
      value: Math.log10(settings.lr),
      format: (v) => nf(10 ** v, 4),
      onInput: (v) => {
        settings.lr = 10 ** v;
        reset();
      },
    }),
    slider(T({ tr: "Gradyan kırpma (en büyük norm)", en: "Gradient clipping (largest norm)" }), {
      min: 0,
      max: 5,
      step: 0.5,
      value: settings.clip,
      format: (v) => (v ? nf(v, 1) : T({ tr: "kapalı", en: "off" })),
      onInput: (v) => {
        settings.clip = v;
        reset();
      },
    }),
    slider(T({ tr: "Pencere (kesilmiş BPTT)", en: "Window (truncated BPTT)" }), {
      min: 0,
      max: 500,
      step: 50,
      value: settings.window,
      format: (v) =>
        v
          ? T({ tr: `${v} adım (${nf(v * DT, 0)} s)`, en: `${v} steps (${nf(v * DT, 0)} s)` })
          : T({ tr: "bütün kayıt", en: "whole record" }),
      onInput: (v) => {
        settings.window = v;
        reset();
      },
    }),
  ];
  for (const s of sliders) s.input.disabled = lock;
  const start = h("button", { type: "button", class: "btn primary", id: "rt-start", text: startLabel() }) as HTMLButtonElement;
  start.addEventListener("click", () => {
    if (secondPress()) return; // a double click is one press, not a start and a stop
    if (running) stopAsked = true;
    else void train();
  });
  const again = h("button", {
    type: "button",
    class: "btn",
    id: "rt-reset",
    text: T({ tr: "Baştan", en: "Start over" }),
    disabled: lock || !trainer?.epoch,
  }) as HTMLButtonElement;
  again.addEventListener("click", () => reset());
  const primarySliders = [sliders[0], sliders[1], sliders[2], sliders[4]];
  const advancedSliders = [sliders[3], sliders[5], sliders[6], sliders[7]];
  const advanced = h(
    "details",
    { class: "rq-advanced", id: "rt-advanced", open: advancedOpen || null },
    h("summary", {
      text: T({ tr: "İleri ayarlar (η, kırpma, BPTT penceresi, kayıt)", en: "Advanced settings (η, clipping, BPTT window, records)" }),
    }),
    h("div", { class: "rq-advanced-body" }, ...advancedSliders),
  ) as HTMLDetailsElement;
  advanced.addEventListener("toggle", () => {
    advancedOpen = advanced.open;
  });
  return h(
    "div",
    { class: "card rq-controls" },
    h("h2", { text: T({ tr: "Ayarlar", en: "Settings" }) }),
    seg(
      [
        ["elastic", T({ tr: "Doğrusal bina", en: "Linear building" })],
        ["yielding", T({ tr: "Akan bina", en: "Yielding building" })],
      ],
      settings.building,
      T({ tr: "Bina", en: "Building" }),
      (v) => {
        settings.building = v;
        reset(true);
      },
      lock,
    ),
    seg(
      KINDS.map((k) => [k, T(MODEL_NAMES[k])] as [Kind, string]),
      settings.kind,
      T({ tr: "Model", en: "Model" }),
      (v) => {
        settings.kind = v;
        settings.H = v === "linear" ? 2 : 16;
        // one default for every model: the page trains fewer epochs on fewer records than Python, so a larger step
        settings.lr = DEFAULTS.lr;
        reset(true);
      },
      lock,
    ),
    ...primarySliders,
    advanced,
    h("p", { class: "sub", id: "rt-estimate" }),
    h("div", { class: "rq-buttons" }, start, again),
  );
}

let advancedOpen = false;

const startLabel = () =>
  running
    ? T({ tr: "Durdur", en: "Stop" })
    : trainer?.epoch
      ? T({ tr: "Eğitime devam et", en: "Continue training" })
      : T({ tr: "Eğitimi başlat", en: "Start training" });

function estimate(): void {
  const host = document.getElementById("rt-estimate");
  if (!host) return;
  const n = paramCount(settings.kind, settings.H);
  const per = secondsPerEpoch
    ? ` ${T({ tr: "Bu bilgisayarda bir epoch", en: "One epoch on this computer:" })} ${nf(secondsPerEpoch, secondsPerEpoch < 10 ? 2 : 0)} s${T({ tr: ".", en: "." })}`
    : "";
  host.textContent =
    T({ tr: `${T(MODEL_NAMES[settings.kind])}: ${nf(n, 0)} parametre.`, en: `${T(MODEL_NAMES[settings.kind])}: ${nf(n, 0)} parameters.` }) +
    per;
}

function render(): void {
  lossPlot = new SeriesPlot({
    label: T({ tr: "Kayıp eğrileri", en: "Loss curves" }),
    unit: "NRMSE",
    height: 170,
    dt: 1,
    x0: 1,
    xUnit: "",
    range: [0, 1],
  });
  predPlot = new SeriesPlot({
    label: T({ tr: "Doğrulama kaydı 17: gerçek ve tahmin", en: "Validation record 17: true and predicted" }),
    unit: "cm",
    height: 190,
  });
  gradPlot = new SeriesPlot({
    label: T({ tr: "Gradyanın zamanda geriye ulaşması", en: "How far back the gradient reaches" }),
    unit: "log₁₀",
    height: 150,
    range: [-8, 0],
  });
  const focus = focusKey(root());
  root().replaceChildren(
    h("p", {
      class: "sub try-cue",
      text: T({
        tr: "Önerilen 3 deney: (1) Varsayılan 'Aktivasyonsuz RNN' ile Eğitimi başlat'a basın — 5 saniyede özdeğerlerin birim çemberdeki gerçek binaya yürüyüşünü izleyin; (2) Binanın periyodunu 1,20 s yapıp yeniden eğitin; (3) 'Akan bina' + 'GRU' (pencere 200) seçerek doğrusal olmayan öğrenmeyi görün.",
        en: "3 quick experiments: (1) click Start training with the default 'Linear RNN' and watch the eigenvalues walk to the building's true ring in seconds; (2) change the period to 1.20 s and retrain; (3) switch to 'Yielding building' + 'GRU' (window 200) to see nonlinear training.",
      }),
    }),
    h(
      "div",
      { class: "rq-tab" },
      h(
        "div",
        { class: "rq-main" },
        h(
          "div",
          { class: "card rq-view" },
          h(
            "div",
            { class: "card-head" },
            h(
              "div",
              {},
              h("h2", { text: T({ tr: "Bu tarayıcıda bir ağ eğitin", en: "Train a network in this browser" }) }),
              h("p", {
                class: "sub",
                text: T({
                  tr: `Deprem kayıtları burada üretilir; ağ, RNN_Earthquake.py'deki tarifle (Adam, kosinüsle azalan öğrenme oranı, ortalama kare hata, gradyan kırpma) burada eğitilir. Sunucu yok, ekran kartı gerekmez. Aktivasyonsuz RNN saniyeler içinde eğitilir; GRU ve LSTM bir iki dakika sürer. Ayarları doğrulama kümesinde karşılaştırın. Nihai test kayıtlarını burada kullanmıyoruz. Durdurursanız son tamamlanan epoch korunur. "Eğitime devam et" kosinüsü baştan başlatır, bu yüzden hata önce biraz yükselebilir.`,
                  en: `The earthquake records are made here and the network is trained here, with the recipe of RNN_Earthquake.py (Adam, a learning rate that falls along a cosine, mean squared error, gradient clipping). No server, no graphics card. The linear RNN trains in seconds; a GRU or an LSTM takes a minute or two. Tune on validation records. The final test records are set aside. Stopping keeps the last completed epoch. "Continue training" starts the cosine again, so the error may rise a little at first.`,
                }),
              }),
            ),
          ),
          h("p", { class: "rq-status", id: "rt-status", role: "status" }),
          h("div", {
            class: "rq-plot-title",
            text: T({ tr: "Doğrulama hatası (NRMSE), epoch epoch", en: "Validation error (NRMSE), epoch by epoch" }),
          }),
          lossPlot.wrap,
          h("div", {
            class: "rq-plot-title",
            text: T({
              tr: "Doğrulama kaydı 17: gerçek tepki ve ağın tahmini",
              en: "Validation record 17: the true response and the network's prediction",
            }),
          }),
          predPlot.wrap,
          legend([
            { style: "truth", text: T({ tr: "gerçek", en: "true" }) },
            { style: settings.kind, text: T(MODEL_NAMES[settings.kind]) },
          ]),
        ),
        h("div", { class: "rq-side" }, controls()),
      ),
      h(
        "div",
        { class: "rq-pair" },
        h(
          "div",
          { class: "card" },
          h("h2", { text: T({ tr: "Hata zamanda ne kadar geriye ulaşıyor?", en: "How far back in time does the error reach?" }) }),
          h("p", {
            class: "sub",
            text: T({
              tr: "Doğrulama kaydı 17'nin 10. saniyesindeki çıktının, önceki her andaki gizli duruma göre türevinin büyüklüğü (log ölçek, 10. saniyedekine göre). Eğri sola doğru ne kadar hızlı düşerse ağ o kadar kısa bir geçmişten öğrenir: kaybolan gradyan.",
              en: "The size of the derivative of the output at second 10 of validation record 17 with respect to the hidden state at every earlier instant (log scale, relative to second 10). The faster the curve falls to the left, the shorter the past the network learns from: the vanishing gradient.",
            }),
          }),
          gradPlot.wrap,
          h("p", { class: "sub", id: "rt-grad-note" }),
        ),
        h("div", { class: "card", id: "rt-eig-card" }),
      ),
    ),
  );
  estimate();
  drawAll();
  restoreFocus(root(), focus);
}

/** Throws the trained network away (new settings, or "Start over"). */
function reset(rebuild = false): void {
  if (running) return;
  trainer = null;
  eigPath = [];
  secondsPerEpoch = 0;
  if (rebuild) render();
  else {
    const start = document.getElementById("rt-start");
    if (start) start.textContent = startLabel();
    (document.getElementById("rt-reset") as HTMLButtonElement | null)?.setAttribute("disabled", "");
    estimate();
    drawAll();
  }
}

function setStatus(text: string): void {
  const s = document.getElementById("rt-status");
  if (s) s.textContent = text;
}

function drawAll(): void {
  const hist = trainer?.history ?? [];
  // validation curve over the epochs (x = epoch)
  const val = Float64Array.from(hist, (e) => e.val);
  lossPlot.set(val.length ? [{ values: val, style: settings.kind }] : [], [0, Math.max(1, ...val.filter(Number.isFinite)) * 1.05]);
  // the prediction on validation record 17
  const b = building();
  const validation17 = sample("val", 17, b);
  const lines: { values: ArrayLike<number>; style: Kind | "truth" }[] = [{ values: validation17.y, style: "truth" }];
  if (trainer) lines.unshift({ values: predict(trainer.model, validation17.x), style: settings.kind });
  predPlot.set(lines);
  // the gradient through time from second 10
  const at = 500;
  const gradNote = document.getElementById("rt-grad-note");
  if (trainer) {
    const g = gradientThroughTime(trainer.model, validation17.x, at).h;
    // Subtract logs to retain tiny ratios without underflow in the division.
    const logs = Float64Array.from(g.slice(0, at + 1), (v) => Math.log10(v) - Math.log10(g[at]));
    const finite = logs.filter(Number.isFinite);
    gradPlot.set([{ values: logs, style: settings.kind }], [Math.min(-8, ...finite), Math.max(0.5, ...finite)]);
    const ratio = (v: number) =>
      Number.isFinite(v)
        ? `\\(10^{${tex(v, 2)}}\\)`
        : v === -Infinity
          ? T({ tr: "sayısal sıfır", en: "numerical zero" })
          : T({ tr: "tanımsız", en: "undefined" });
    const back = (s: number) => logs[Math.max(0, at - Math.round(s / DT))];
    if (gradNote)
      gradNote.textContent = T({
        tr: `1 s geriye: ${ratio(back(1))}; 5 s geriye: ${ratio(back(5))}.`,
        en: `1 s back: ${ratio(back(1))}; 5 s back: ${ratio(back(5))}.`,
      });
  } else {
    gradPlot.set([], [-8, 0.5]);
    if (gradNote) gradNote.textContent = T({ tr: "Eğitim başlayınca çizilir.", en: "Drawn once training starts." });
  }
  drawEigen();
  const status = hist.length
    ? T({
        tr: `Epoch ${hist.length}: doğrulama NRMSE ${nf(hist[hist.length - 1].val, 3)}, doğrulama kaydı 17'de ${nf(nrmse(lines[0].values, validation17.y), 3)}.`,
        en: `Epoch ${hist.length}: validation NRMSE ${nf(hist[hist.length - 1].val, 3)}, ${nf(nrmse(lines[0].values, validation17.y), 3)} on validation record 17.`,
      })
    : T({ tr: "Hazır. Ayarları seçip eğitimi başlatın.", en: "Ready. Pick the settings and start training." });
  if (!running) setStatus(status);
  else if (progress) setStatus(progress());
}

/** The linear RNN's eigenvalues on the unit circle, and the period and damping they stand for. */
function drawEigen(): void {
  const card = document.getElementById("rt-eig-card");
  if (!card) return;
  const title = h("h2", {
    text: T({ tr: "Özdeğerler: ağ binayı tanıdı mı?", en: "Eigenvalues: has the network recognised the building?" }),
  });
  if (settings.kind !== "linear") {
    card.replaceChildren(
      title,
      h("p", {
        class: "sub",
        text: T({
          tr: "Bu çizim aktivasyonsuz RNN için: onun tekrarlayan ağırlık matrisi W, binanın hareket denklemiyle aynı biçimdedir. tanh'lı ağlarda W'nin özdeğerleri tek başına periyodu vermez.",
          en: "This drawing is for the linear RNN: its recurrent matrix W has the same form as the building's equation of motion. In the networks with tanh, the eigenvalues of W alone do not give the period.",
        }),
      }),
    );
    return;
  }
  const truth = eigenvalueOf(settings.T, settings.zeta);
  const last = eigPath[eigPath.length - 1];
  const text: string[] = [];
  const pd = last ? last.map((l) => (l.im > 0 ? periodDamping(l) : null)).find((v) => v) : null;
  text.push(
    T({
      tr: `Binanın özdeğeri (halka): ${nf(truth.re, 4)} ± ${nf(truth.im, 4)}i, yani T = ${nf(settings.T, 2)} s, ζ = %${nf(settings.zeta * 100, 0)}.`,
      en: `The building's eigenvalue (ring): ${nf(truth.re, 4)} ± ${nf(truth.im, 4)}i, that is T = ${nf(settings.T, 2)} s, ζ = ${nf(settings.zeta * 100, 0)}%.`,
    }),
  );
  if (last) {
    text.push(
      pd
        ? T({
            tr: `Ağın W'sinden okunan: T = ${nf(pd.T, 3)} s, ζ = %${nf(pd.zeta * 100, 2)}.`,
            en: `Read from the network's W: T = ${nf(pd.T, 3)} s, ζ = ${nf(pd.zeta * 100, 2)}%.`,
          })
        : T({
            tr: "W'nin özdeğerleri henüz gerçel: ağ salınımı bulamadı.",
            en: "W's eigenvalues are still real: the network has not found the oscillation yet.",
          }),
    );
  }
  const canvas = unitCircle(truth, eigPath, text.join(" "));
  card.replaceChildren(
    title,
    h("div", { class: "rq-eig-row" }, canvas, h("div", { class: "rq-eig-text" }, ...text.map((t) => h("p", { text: t })))),
  );
}

async function train(): Promise<void> {
  if (running) return;
  if (!trainer) {
    trainer = new Trainer({
      kind: settings.kind,
      H: settings.H,
      building: building(),
      records: settings.records,
      options: { lr: settings.lr, batch: settings.batch, clip: settings.clip, window: settings.window },
      seed: 7,
    });
    eigPath = [];
  }
  running = true;
  stopAsked = false;
  render();
  const first = trainer.epoch;
  const goal = trainer.epoch + settings.epochs;
  while (trainer.epoch < goal && !stopAsked) {
    const epoch = trainer.epoch + 1;
    progress = () => T({ tr: `Epoch ${epoch} / ${goal} eğitiliyor…`, en: `Training epoch ${epoch} of ${goal}…` });
    setStatus(progress());
    trainer.cosine(trainer.epoch - first, settings.epochs);
    const result: EpochResult | null = await runSliced(trainer.epochSteps(), () => stopAsked);
    if (!result) break;
    secondsPerEpoch = result.seconds;
    if (settings.kind === "linear") eigPath.push(eigenvalues(trainer.model.p.whh, trainer.model.H));
    drawAll();
    estimate();
  }
  // Before the first completed epoch there is no trained state to display.
  if (trainer.epoch === 0) {
    trainer = null;
    eigPath = [];
  }
  running = false;
  stopAsked = false;
  progress = null;
  render();
}

let started = false;

function begin(): void {
  if (started) return;
  started = true;
  render();
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "train") begin();
});
document.addEventListener("lang-change", () => {
  if (started) render();
});
