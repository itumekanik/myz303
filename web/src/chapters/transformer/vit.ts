/**
 * Chapter 8, ViT tab. A digit drawn by hand (made MNIST-like as chapter 3 does: engines/cnn/drawing.ts) or picked
 * from MNIST's test set goes through the ViT of ViT_MNIST.py (engines/transformer/vit.ts, the same numbers as
 * PyTorch): its 49 patches, the ten digits' probabilities, where [CLS] looks in every block and through all of them
 * (the rollout), how alike the learned position vectors of the patches are; and the ViT against chapter 3's CNN,
 * trained by Python on 1,000, 5,000 and 50,000 images.
 */
import { h } from "../../shared/core.js";
import { preprocessDrawing } from "../../engines/cnn/drawing.ts";
import { clsAttention, positionSimilarity, swapPatches, vitForward, type VitPass } from "../../engines/transformer/vit.ts";
import { sci } from "../../shared/plots.ts";
import { onThemeChange } from "../../shared/ui.ts";
import { button, color, int, keepFocus, nf, pct, T, type VitLab, vitLab } from "./page.ts";

/**
 * Test digits to pick: the first of every digit in MNIST's test set (0 … 9), and two the page's ViT gets wrong:
 * number 247, a 4 it reads as a 6 (88%), and number 340, a 5 it hesitates over and reads as a 3 (45%).
 */
const PICKS = [3, 2, 1, 18, 4, 8, 11, 0, 61, 7, 247, 340];

const state = { picked: 0 as number | null, patch: 24, cursor: 24, probe: 24, probeHidden: false, probeSwapped: false };

let V: VitLab | null = null;
let started = false;
let input: Float64Array = new Float64Array(784);
let pass: VitPass | null = null;
let attention: { perBlock: Float64Array[]; rollout: Float64Array } | null = null;
let similarity: Float64Array | null = null;
let inked = false;
let inputRevision = 0;
const root = (): HTMLElement => document.getElementById("tv-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });

function predict(): void {
  pass = vitForward(V!.vit, input, 1);
  attention = clsAttention(V!.vit, pass);
}

function pick(index: number): void {
  inputRevision++;
  state.probeHidden = false;
  state.probeSwapped = false;
  state.picked = index;
  const px = V!.pixels.subarray(index * 784, index * 784 + 784);
  for (let i = 0; i < 784; i++) input[i] = px[i] / 255;
  predict();
}

/** A 28 × 28 image (values 0 … 1) on a canvas, optionally with a 7 × 7 heat over it and the patch grid. */
function digitCanvas(
  px: ArrayLike<number>,
  size: number,
  o: { label: string; heat?: ArrayLike<number>; grid?: boolean },
): HTMLCanvasElement {
  const canvas = h("canvas", { class: "tf-digit", role: "img", "aria-label": o.label }) as HTMLCanvasElement;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  const draw = () => {
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = size / 28;
    for (let y = 0; y < 28; y++)
      for (let x = 0; x < 28; x++) {
        const v = Math.round(255 * (1 - Math.max(0, Math.min(1, px[y * 28 + x]))));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x * cell, y * cell, Math.ceil(cell), Math.ceil(cell));
      }
    const side = V!.vit.side;
    const p = size / side;
    if (o.heat) {
      let max = 1e-12;
      for (let i = 0; i < o.heat.length; i++) max = Math.max(max, o.heat[i]);
      ctx.fillStyle = color("--series-1");
      for (let k = 0; k < side * side; k++) {
        ctx.globalAlpha = 0.75 * (o.heat[k] / max);
        ctx.fillRect((k % side) * p, Math.floor(k / side) * p, p, p);
      }
      ctx.globalAlpha = 1;
    }
    if (o.grid) {
      ctx.strokeStyle = color("--grid");
      ctx.lineWidth = 1;
      for (let k = 1; k < side; k++) {
        ctx.beginPath();
        ctx.moveTo(k * p, 0);
        ctx.lineTo(k * p, size);
        ctx.moveTo(0, k * p);
        ctx.lineTo(size, k * p);
        ctx.stroke();
      }
    }
  };
  draw();
  onThemeChange(canvas, draw);
  return canvas;
}

// ---------------------------------------------------------------------
// Drawing by hand
// ---------------------------------------------------------------------
/** The drawing pad lives as long as the page: redrawing the tab (a click, a language switch) must not wipe it. */
let padCanvas: HTMLCanvasElement | null = null;
let clearPad: (() => void) | null = null;

function makePad(): HTMLCanvasElement {
  const canvas = h("canvas", { class: "tf-pad", width: "280", height: "280" }) as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  let pointer: number | null = null;
  const clear = () => {
    pointer = null;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 280, 280);
    inked = false;
  };
  clear();
  clearPad = clear;
  let last: [number, number] = [0, 0];
  const point = (e: PointerEvent): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [((e.clientX - box.left) * 280) / box.width, ((e.clientY - box.top) * 280) / box.height];
  };
  const stroke = (a: [number, number], b: [number, number]) => {
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 20;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
    inked = true;
  };
  const read = async () => {
    if (!inked) return;
    const revision = inputRevision;
    const out = await preprocessDrawing(canvas.toDataURL("image/png")).catch(() => null);
    if (revision !== inputRevision) return;
    if (out) {
      input = Float64Array.from(out);
      predict();
    } else {
      inked = false;
    }
    renderResult();
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (pointer !== null || e.button !== 0) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // a pointer the browser does not know (a made-up event) cannot be captured; drawing works without it
    }
    if (state.picked !== null) clear();
    inputRevision++;
    pointer = e.pointerId;
    state.picked = null;
    state.probeHidden = false;
    state.probeSwapped = false;
    pass = null;
    attention = null;
    for (const b of root().querySelectorAll(".tf-pick[aria-pressed='true']")) b.setAttribute("aria-pressed", "false");
    last = point(e);
    stroke(last, last);
    renderResult();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointer) return;
    const p = point(e);
    stroke(last, p);
    last = p;
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    void read();
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  return canvas;
}

function pad(): HTMLElement {
  padCanvas ??= makePad();
  padCanvas.setAttribute(
    "aria-label",
    T({
      tr: "Çizim alanı: fareyle ya da parmağınızla bir rakam çizin",
      en: "Drawing area: draw a digit with the mouse or a finger",
    }),
  );
  const erase = button(
    T({ tr: "Temizle", en: "Clear" }),
    () => {
      inputRevision++;
      clearPad!();
      state.picked = null;
      state.probeHidden = false;
      state.probeSwapped = false;
      pass = null;
      attention = null;
      for (const b of root().querySelectorAll(".tf-pick[aria-pressed='true']")) b.setAttribute("aria-pressed", "false");
      renderResult();
    },
    "btn btn-small",
  );
  erase.id = "tv-clear";
  return h("div", { class: "tf-pad-box" }, padCanvas, erase);
}

function picks(): HTMLElement {
  const box = h("div", {
    class: "tf-picks",
    role: "group",
    "aria-label": T({ tr: "Test kümesinden rakamlar", en: "Digits from the test set" }),
  });
  for (const index of PICKS) {
    const px = V!.pixels.subarray(index * 784, index * 784 + 784);
    const b = h(
      "button",
      {
        type: "button",
        class: "tf-pick",
        "aria-pressed": String(state.picked === index),
        "data-focus": `tv-pick-${index}`,
        title: T({ tr: `Test rakamı ${index} (etiketi ${V!.labels[index]})`, en: `Test digit ${index} (label ${V!.labels[index]})` }),
      },
      digitCanvas(
        Float64Array.from(px, (v) => v / 255),
        42,
        { label: T({ tr: `${V!.labels[index]} rakamı`, en: `a ${V!.labels[index]}` }) },
      ),
    );
    b.addEventListener("click", () => {
      clearPad?.();
      pick(index);
      keepFocus(root(), render);
    });
    box.append(b);
  }
  return box;
}

const bestClass = (p: Float64Array): number => p.reduce((best, q, i) => (q > p[best] ? i : best), 0);
const patchLocation = (index: number, side: number): string =>
  T({
    tr: `Satır ${Math.floor(index / side) + 1}, sütun ${(index % side) + 1}`,
    en: `Row ${Math.floor(index / side) + 1}, column ${(index % side) + 1}`,
  });

/** A numeric reading of the attention maps, plus a controlled change to the same image. */
function patchProbe(p: VitPass, att: NonNullable<typeof attention>): HTMLElement {
  const v = V!.vit;
  const summary = h("output", { id: "tv-patch-weights", class: "eb-count", for: "tv-probe", role: "status" });
  const trial = h("div", { id: "tv-patch-trial", class: "eb-rows", "aria-live": "polite" });
  const exchanged = h("div", { id: "tv-patch-exchange", class: "eb-rows", "aria-live": "polite" });
  const select = h(
    "select",
    { id: "tv-probe", class: "eb-input", "data-focus": "tv-probe" },
    ...Array.from({ length: v.n }, (_, i) =>
      h("option", { value: String(i), selected: i === state.probe, text: patchLocation(i, v.side) }),
    ),
  ) as HTMLSelectElement;
  const show = () => {
    const index = state.probe;
    const weights = att.perBlock.map((m, b) => T({ tr: `blok ${b + 1}: ${pct(m[index], 2)}`, en: `block ${b + 1}: ${pct(m[index], 2)}` }));
    summary.textContent = `${patchLocation(index, v.side)} · ${weights.join(" · ")} · ${T({ tr: "birleşik", en: "combined" })}: ${pct(att.rollout[index], 2)}`;
    trial.replaceChildren();
    if (!state.probeHidden) return;
    const before = bestClass(p.p);
    const masked = input.slice();
    const size = v.s.patch;
    const start = Math.floor(index / v.side) * size * 28 + (index % v.side) * size;
    let changed = 0;
    for (let r = 0; r < size; r++) {
      const offsets = start + r * 28;
      for (let c = 0; c < size; c++) if (masked[offsets + c] > 0) changed++;
      masked.fill(0, offsets, offsets + size);
    }
    const after = changed ? vitForward(v, masked, 1).p : p.p;
    const winner = bestClass(after);
    const change = (after[before] - p.p[before]) * 100;
    trial.append(
      h("p", {
        class: "eb-count",
        text: changed
          ? T({
              tr: `Özgün giriş: ${before} (${pct(p.p[before], 1)}). Yama sıfırlanınca: ${winner} (${pct(after[winner], 1)}). ${before} sınıfının skoru ${pct(after[before], 1)} oldu (${nf(change, 1)} yüzde puan fark).`,
              en: `Original: ${before} (${pct(p.p[before], 1)}). After blanking: ${winner} (${pct(after[winner], 1)}). Class ${before}'s score is now ${pct(after[before], 1)} (${nf(change, 1)} percentage-point change).`,
            })
          : T({
              tr: "Bu yamanın bütün pikselleri zaten sıfır. Girdi ve sonuç aynı kaldı.",
              en: "All pixels in this patch were already zero. The input and prediction stayed the same.",
            }),
      }),
    );
    if (changed) {
      trial.append(
        digitCanvas(masked, 112, {
          label: T({ tr: "Seçili yaması boşaltılmış rakam", en: "Digit with the selected patch blanked" }),
          grid: true,
        }),
      );
    }
  };
  select.addEventListener("change", () => {
    state.probe = Number(select.value);
    state.probeHidden = false;
    state.probeSwapped = false;
    exchanged.replaceChildren();
    show();
  });
  const run = button(T({ tr: "Yamayı boşalt ve karşılaştır", en: "Blank the patch and compare" }), () => {
    state.probeHidden = true;
    show();
  });
  run.id = "tv-blank-patch";
  const showSwap = () => {
    const first = state.probe;
    const neighbor = Math.floor(first / v.side) * v.side + ((first + 1) % v.side);
    const distance = (i: number) =>
      Math.abs(Math.floor(i / v.side) - Math.floor(first / v.side)) + Math.abs((i % v.side) - (first % v.side));
    const candidates = [
      neighbor,
      ...Array.from({ length: v.n }, (_, i) => i)
        .filter((i) => i !== first && i !== neighbor)
        .sort((a, b) => distance(a) - distance(b)),
    ];
    const second = candidates.find((i) => swapPatches(v, input, first, i).some((p, j) => p !== input[j]));
    if (second === undefined) {
      exchanged.replaceChildren(
        h("p", {
          text: T({
            tr: "Tüm yamalar aynı. Girdi değişmedi. Başka bir rakam seçin.",
            en: "All patches are identical. The input did not change. Choose a different digit.",
          }),
        }),
      );
      return;
    }
    const swapped = swapPatches(v, input, first, second);
    const changed = swapped.reduce((n, p, j) => n + Number(p !== input[j]), 0);
    const withoutPositions = { ...v, positions: null };
    const withPositions = vitForward(v, swapped, 1);
    const before = vitForward(withoutPositions, input, 1);
    const after = vitForward(withoutPositions, swapped, 1);
    const largestDifference = (a: Float64Array, b: Float64Array) => a.reduce((max, score, i) => Math.max(max, Math.abs(score - b[i])), 0);
    const positioned = largestDifference(p.scores, withPositions.scores);
    const unpositioned = largestDifference(before.scores, after.scores);
    exchanged.replaceChildren(
      ...(second !== neighbor
        ? [
            h("p", {
              class: "sub",
              text: T({
                tr: "İlk çiftin pikselleri aynıydı, girdi değişmedi. Deney için içeriği farklı en yakın yama kullanıldı.",
                en: "The initial pair was identical and left the input unchanged. The experiment uses the nearest different patch.",
              }),
            }),
          ]
        : []),
      h("p", { class: "sub", text: T({ tr: `Değişen piksel sayısı · ${changed}`, en: `Changed pixels · ${changed}` }) }),
      h("p", {
        class: "eb-count",
        text: T({
          tr: `${patchLocation(first, v.side)} ↔ ${patchLocation(second, v.side)}. En büyük logit değişimi konum vektörleriyle ${nf(positioned, 6)}, konum vektörleri çıkarılınca ${sci(unpositioned, 2)}.`,
          en: `${patchLocation(first, v.side)} ↔ ${patchLocation(second, v.side)}. The largest logit change is ${nf(positioned, 6)} with position vectors and ${sci(unpositioned, 2)} with position vectors removed.`,
        }),
      }),
      digitCanvas(swapped, 112, {
        label: T({ tr: "İki yamasının yeri değiştirilen rakam", en: "Digit with two patches swapped" }),
        grid: true,
      }),
    );
  };
  const swap = button(T({ tr: "İki yamanın yerini değiştir", en: "Swap two patches" }), () => {
    state.probeSwapped = true;
    showSwap();
  });
  show();
  if (state.probeSwapped) showSwap(); // kept across a language switch
  return h(
    "fieldset",
    { class: "eb-rows" },
    h("legend", { text: T({ tr: "Bir yamanın ağırlığını ve etkisini karşılaştırın", en: "Compare a patch’s weight and effect" }) }),
    h(
      "div",
      { class: "eb-tools" },
      h("label", { class: "eb-row" }, h("span", { text: T({ tr: "İncelenecek yama", en: "Patch to inspect" }) }), select),
      run,
      swap,
    ),
    summary,
    trial,
    exchanged,
    h("p", {
      class: "eb-muted",
      text: T({
        tr: "Boşaltma, seçilen yamanın piksellerini sıfırlar. Yer değiştirme, iki yamanın içindeki pikselleri aynı sırada tutar. İkinci karşılaştırmada aynı ViT’nin konum vektörleri çıkarılır.",
        en: "Blanking zeros the selected patch. Swapping preserves pixel order within each patch. The second comparison removes position vectors from the same ViT.",
      }),
    }),
  );
}

// ---------------------------------------------------------------------
// The result
// ---------------------------------------------------------------------
let resultHost: HTMLElement | null = null;

function result(): HTMLElement {
  const p = pass;
  if (!p) {
    return h("p", {
      role: "status",
      class: "eb-count",
      text: inked
        ? T({ tr: "Çizim okunuyor…", en: "Reading the drawing…" })
        : T({ tr: "Yeni bir rakam çizin ya da test kümesinden seçin.", en: "Draw a new digit or choose one from the test set." }),
    });
  }
  const best = bestClass(p.p);
  const label = state.picked !== null ? V!.labels[state.picked] : null;
  const bars = h(
    "div",
    { class: "eb-bars" },
    ...Array.from(p.p, (q, c) =>
      h(
        "div",
        { class: "eb-bar-row" + (c === best ? " tf-best" : "") },
        h("span", { class: "eb-bar-name", text: String(c) }),
        h(
          "span",
          { class: "eb-bar", "aria-hidden": "true" },
          h("span", { class: "eb-bar-fill", style: `width: ${Math.max(1, q * 100)}%` }),
        ),
        h("span", { class: "eb-bar-value", text: pct(q, 1) }),
      ),
    ),
  );
  const att = attention!;
  const maps = h(
    "div",
    { class: "tf-vit-maps" },
    ...att.perBlock.map((m, b) =>
      h(
        "figure",
        {},
        digitCanvas(input, 112, { label: T({ tr: `Blok ${b + 1}: [CLS]'nin dikkati`, en: `Block ${b + 1}: [CLS]'s attention` }), heat: m }),
        h("figcaption", { text: T({ tr: `Blok ${b + 1}`, en: `Block ${b + 1}` }) }),
      ),
    ),
    h(
      "figure",
      {},
      digitCanvas(input, 112, {
        label: T({ tr: "Bütün bloklar boyunca (rollout)", en: "Through all blocks (rollout)" }),
        heat: att.rollout,
      }),
      h("figcaption", { text: T({ tr: "Hepsi boyunca", en: "Through all" }) }),
    ),
  );
  return h(
    "div",
    { class: "eb-rows" },
    h("p", {
      role: "status",
      class: "eb-count",
      text:
        T({ tr: `ViT'nin cevabı: ${best} (${pct(p.p[best], 1)})`, en: `The ViT's answer: ${best} (${pct(p.p[best], 1)})` }) +
        (label !== null ? T({ tr: `; doğrusu ${label}.`, en: `; the right one is ${label}.` }) : "."),
    }),
    h(
      "div",
      { class: "tf-vit-row" },
      h(
        "figure",
        {},
        digitCanvas(input, 168, { label: T({ tr: "Giriş ve 49 yaması", en: "The input and its 49 patches" }), grid: true }),
        h("figcaption", { text: T({ tr: "49 yama (4 × 4 piksel)", en: "49 patches (4 × 4 pixels)" }) }),
      ),
      bars,
    ),
    h("h3", {
      class: "eb-h3",
      text: T({ tr: "[CLS] nereye bakıyor? (başlıkların ortalaması)", en: "Where does [CLS] look? (the heads' mean)" }),
    }),
    maps,
    patchProbe(p, att),
    h("p", {
      class: "eb-muted",
      text: T({
        tr: "Renkler her haritanın en yüksek yama ağırlığına göre ölçeklenir. Haritalar [CLS]'nin kendi payını çizmez. Birleşik harita, dikkat ağırlıklarını katmanlar arasında izler; son sınıf skoruna katkıyı ölçmez.",
        en: "Colours are scaled to the largest patch weight in each map. The maps omit [CLS]'s own share. The combined map traces attention across layers; it does not measure contribution to the final class score.",
      }),
    }),
  );
}

function renderResult(): void {
  resultHost?.replaceChildren(result());
}

function digitCard(): HTMLElement {
  resultHost = h("div", { id: "tv-result" }, result());
  return card(
    h("h2", { text: T({ tr: "Bir rakam ViT'den geçiyor", en: "A digit through the ViT" }) }),
    intro(
      T({
        tr: "ViT, 28 × 28'lik rakamı 4 × 4 piksellik 49 yamaya böler; her yama bir token olur (16 piksel bir doğrusal katmanla 64 sayılık bir vektöre). Başa [CLS] adında bir token daha eklenir; bloklar GPT'ninkilerle aynıdır ama maske yoktur: her yama her yamaya bakar. Rakamın kararı son bloktan sonra [CLS]'nin vektöründen okunur. Bir rakam çizin ya da test kümesinden seçin.",
        en: "The ViT cuts the 28 × 28 digit into 49 patches of 4 × 4 pixels; each patch becomes a token (16 pixels to a vector of 64 numbers through a linear layer). One more token, [CLS], goes in front; the blocks are the GPT's, but without the mask: every patch looks at every patch. The digit is read from [CLS]'s vector after the last block. Draw a digit or pick one from the test set.",
      }),
    ),
    h("div", { class: "tf-vit-input" }, pad(), picks()),
    resultHost,
  );
}

// ---------------------------------------------------------------------
// Position vectors
// ---------------------------------------------------------------------
function positionsCard(): HTMLElement {
  const v = V!.vit;
  const side = v.side;
  similarity ??= positionSimilarity(v);
  const S = similarity;
  const k = state.patch;
  const row = S.subarray(k * v.n, (k + 1) * v.n);
  const grid = h("div", {
    class: "tf-patch-grid",
    role: "group",
    "aria-label": T({ tr: "Yamanın yeri", en: "The patch's place" }),
    "aria-describedby": "tv-position-instructions",
    style: `--side: ${side}`,
  });
  for (let i = 0; i < v.n; i++) {
    const a = Math.max(0, row[i]);
    const label = T({
      tr: `${patchLocation(i, side)}: seçili yamayla benzerlik ${nf(row[i], 2)}`,
      en: `${patchLocation(i, side)}: similarity to selected patch ${nf(row[i], 2)}`,
    });
    const b = h("button", {
      type: "button",
      class: "tf-patch" + (i === k ? " selected" : ""),
      "aria-pressed": String(i === k),
      "aria-label": label,
      tabindex: i === state.cursor ? "0" : "-1",
      "data-focus": `tv-patch-${i}`,
      style: `--w: ${Math.round(a * 100)}%`,
      title: label,
      text: i === k ? "●" : "",
    });
    b.addEventListener("click", () => {
      state.patch = state.cursor = i;
      render();
    });
    grid.append(b);
  }
  grid.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !(event.target instanceof HTMLButtonElement)) return;
    const i = state.cursor;
    const col = i % side;
    const start = i - col;
    const moves: Record<string, number | undefined> = {
      ArrowLeft: col > 0 ? i - 1 : i,
      ArrowRight: col < side - 1 ? i + 1 : i,
      ArrowUp: i >= side ? i - side : i,
      ArrowDown: i + side < v.n ? i + side : i,
      Home: start,
      End: Math.min(start + side - 1, v.n - 1),
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.target.tabIndex = -1;
    const target = grid.children[next] as HTMLButtonElement;
    state.cursor = next;
    target.tabIndex = 0;
    target.focus();
  });
  const f = V!.file.vit.similarity;
  return card(
    h("h2", { text: T({ tr: "Konum vektörleri ızgarayı biliyor mu?", en: "Do the position vectors know the grid?" }) }),
    intro(
      T({
        tr: "Her yamanın yerine bir vektör eklenir ve bu vektörler eğitimle öğrenilir: kimse ViT'ye yamaların bir ızgarada durduğunu söylemez. Bir yama seçin: renk, onun konum vektörünün öbür yamalarınkine kosinüs benzerliği. Komşu yamalar uzaktakilerden daha benzer; kenar yamaları birbirine benziyor (MNIST testinde dış halka yamalarının yaklaşık %93’ü tamamen boş). Izgara var, ama büyük veriyle eğitilen ViT'lerdeki kadar belirgin değil.",
        en: "A vector is added for each patch's place, and these vectors are learned: nobody tells the ViT that the patches lie on a grid. Pick a patch: the colour is the cosine similarity of its position vector with the others'. Neighbouring patches are more alike than far ones; the edge patches are alike (about 93% of outer-ring patches in the MNIST test set are entirely blank). The grid is there, but less clear than in ViTs trained on much more data.",
      }),
    ),
    h("p", {
      id: "tv-position-instructions",
      text: T({
        tr: "Ok tuşlarıyla konumlar arasında ilerleyin. Enter ya da Boşluk ile yeni karşılaştırma yamasını seçin.",
        en: "Use the arrow keys to move between positions. Press Enter or Space to select a new comparison patch.",
      }),
    }),
    grid,
    h("p", {
      class: "eb-count",
      text: T({
        tr: `Ortalama benzerlik: komşu yamalar ${nf(f.neighbour, 2)}, altı adımdan uzak yamalar ${nf(f.far, 2)}.`,
        en: `Mean similarity: neighbouring patches ${nf(f.neighbour, 2)}, patches more than six steps apart ${nf(f.far, 2)}.`,
      }),
    }),
  );
}

// ---------------------------------------------------------------------
// The ViT against chapter 3's CNN
// ---------------------------------------------------------------------
function compareCard(): HTMLElement {
  const f = V!.file.vit;
  const table = h(
    "table",
    { class: "yo-table" },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        ...[
          { tr: "Eğitim görüntüsü", en: "Training images" },
          { tr: "ViT", en: "ViT" },
          { tr: "CNN (3. bölüm)", en: "CNN (chapter 3)" },
        ].map((t) => h("th", { scope: "col", text: T(t) })),
      ),
    ),
    h(
      "tbody",
      {},
      ...f.sizes.map((r) =>
        h("tr", {}, h("th", { scope: "row", text: int(r.n) }), h("td", { text: pct(r.vit, 1) }), h("td", { text: pct(r.cnn, 1) })),
      ),
    ),
  );
  const sizes = f.sizes[0];
  return card(
    h("h2", { text: T({ tr: "ViT mi, CNN mi?", en: "ViT or CNN?" }) }),
    intro(
      T({
        tr: `Bu MNIST koşuları aynı görüntüleri, 6.000 güncellemeyi ve 128 örneklik batch'i kullanıyor. Tablo 10.000 test rakamındaki doğruluğu verir. CNN yerel ve paylaşılan evrişim kullanır; ViT yerel yamaları dikkatle birleştirir. Mimari, ağırlık sönümü ve parametre sayısı farklı: ViT ${int(sizes.vit_parameters)}, CNN ${int(sizes.cnn_parameters)}.`,
        en: `These MNIST runs use the same images, 6,000 updates and batches of 128. The table reports accuracy on 10,000 test digits. CNN uses shared local convolutions; ViT combines local patches with attention. Architecture, weight decay and parameter counts differ: ViT ${int(sizes.vit_parameters)}, CNN ${int(sizes.cnn_parameters)}.`,
      }),
    ),
    h("div", { class: "yo-table-wrap" }, table),
    h(
      "ul",
      { class: "tf-notes" },
      h("li", {
        text: T({
          tr: `Konum vektörleri olmadan ViT (50.000 görüntü): ${pct(f.extra.nopos.test, 1)}. Yamalar sırasız bir küme olur.`,
          en: `The ViT without position vectors (50,000 images): ${pct(f.extra.nopos.test, 1)}. The patches become an unordered set.`,
        }),
      }),
      h("li", {
        text: T({
          tr: `7 × 7 piksellik 16 yamayla: ${pct(f.extra.patch7.test, 1)}; daha az token, daha hızlı, ama dikkat haritaları kaba.`,
          en: `With 16 patches of 7 × 7 pixels: ${pct(f.extra.patch7.test, 1)}; fewer tokens, faster, but coarse attention maps.`,
        }),
      }),
      h("li", {
        text: T({
          tr: `2 blok ve 48 boyutla (${int(f.extra.small.parameters)} parametre): ${pct(f.extra.small.test, 1)}.`,
          en: `With 2 blocks and 48 dimensions (${int(f.extra.small.parameters)} parameters): ${pct(f.extra.small.test, 1)}.`,
        }),
      }),
      h("li", {
        text: T({
          tr: `Bu sayfadaki ViT (ağırlıkları 8 bit): testte ${pct(f.test_8bit, 2)}; Python'daki tam hali ${pct(f.test, 2)}.`,
          en: `The ViT on this page (weights in 8 bits): ${pct(f.test_8bit, 2)} on the test; the full one in Python ${pct(f.test, 2)}.`,
        }),
      }),
    ),
  );
}

function render(): void {
  if (!V) return;
  keepFocus(root(), () => root().replaceChildren(h("div", { class: "eb-tab" }, digitCard(), positionsCard(), compareCard())));
}

function start(): void {
  if (started) return;
  started = true;
  vitLab().then(
    (v) => {
      V = v;
      pick(PICKS[0]);
      render();
    },
    (e: Error) => root().replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })),
  );
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "vit") start();
});
document.addEventListener("lang-change", () => {
  if (V) render();
});
