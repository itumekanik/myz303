/**
 * The Detection tab: both trained models on a validation tile (or the reader's own image), in the
 * browser. The network runs once per image; moving the confidence or NMS slider only repeats the
 * post-processing (engines/yolo/detect.ts), so the reader sees what each step removes.
 *
 * With a validation tile the true outlines are known: a prediction that overlaps a true object of
 * its class by mask IoU ≥ 0.5 is correct (green), the others are wrong (red), true objects nobody
 * found are missed (orange). Areas are mask pixels × the ground size of a pixel.
 */
import { $, fmtNum, fmtPct, h } from "../../shared/core.js";
import { unpack } from "../../engines/data.ts";
import { aboveConfidence, candidateCount, coefficients, nms, type Candidate } from "../../engines/yolo/detect.ts";
import { toImageBox } from "../../engines/yolo/image.ts";
import { instanceMask, type InstanceMask } from "../../engines/yolo/masks.ts";
import { compareLandCover, matchPredictions } from "../../engines/yolo/metrics.ts";
import { loadModel, runLandCover, runSegmentation, type LandCoverResult, type SegmentationOutput } from "../../engines/yolo/model.ts";
import { maskIou, unionArea } from "../../engines/yolo/raster.ts";
import {
  CITIES,
  MATCH_RGB,
  SEG_CLASSES,
  SEG_RGB,
  SEM_CLASSES,
  SEM_RGB,
  T,
  TileView,
  classOverlay,
  css,
  decodeImage,
  loadSamples,
  maskOverlay,
  type Layer,
  type Sample,
  type SampleSet,
  type Truth,
  truthsOf,
} from "./page.ts";
import type { Rgb } from "../../engines/yolo/image.ts";
import type { Text } from "../../shared/chapters.ts";

const MATCH_IOU = 0.5;
/** The tile shown first: buildings, a river and four sports fields the model finds. */
const FIRST = "Shanghai_img209";
/** The largest side an uploaded image is read at (a 100-megapixel photo would need ~700 MB, and Safari limits a canvas to 16.7 megapixels). */
const MAX_SIDE = 4000;

interface Shown extends Candidate {
  mask: InstanceMask;
  imageBox: [number, number, number, number];
  /** index of the matched true object, -1 if none (only with a validation tile) */
  truth: number;
}

/** What the page knows about the image on screen. */
interface Current {
  /** the file name of an uploaded image (a sample is named by its city and tile) */
  label: string;
  image: HTMLImageElement;
  rgb: Rgb;
  sample: Sample | null;
  metresPerPixel: [number, number] | null;
  instances?: SegmentationOutput;
  land?: LandCoverResult;
  truths?: Truth[];
  trueClasses?: Uint8Array;
  pending?: ModelView[];
  failed?: Partial<Record<ModelView, string>>;
}

type ModelView = "objects" | "land";

const state = {
  set: null as SampleSet | null,
  pick: 0,
  current: null as Current | null,
  conf: 0.25,
  iou: 0.7,
  view: "objects" as ModelView,
  compare: false,
  boxes: true,
  object: null as number | null,
  selection: 0,
  decoding: false,
  imageError: false,
};

let started = false;
let view: TileView | null = null;

const root = () => $("#yd-root") as HTMLElement;
const nf = (v: number, d = 0) => fmtNum(v, d) as string;
const pct = (v: number, d = 1) => fmtPct(100 * v, d) as string;

// ---------------------------------------------------------------------
// Running the models
// ---------------------------------------------------------------------

async function showSample(k: number): Promise<void> {
  const s = state.set!.samples[k];
  state.pick = k;
  const selection = beginImage();
  try {
    const [{ image, rgb }, truth] = await Promise.all([
      decodeImage(`data:image/jpeg;base64,${s.jpeg}`),
      unpack(s.landCover).catch(() => undefined),
    ]);
    showImage(selection, { label: s.tile, image, rgb, sample: s, metresPerPixel: s.metresPerPixel, trueClasses: truth });
  } catch {
    imageFailed(selection);
  }
}

async function showUpload(file: File): Promise<void> {
  state.pick = -1;
  state.compare = false;
  const selection = beginImage();
  const url = URL.createObjectURL(file);
  try {
    const { image, rgb } = await decodeImage(url, MAX_SIDE);
    showImage(selection, { label: file.name, image, rgb, sample: null, metresPerPixel: null });
  } catch {
    imageFailed(selection);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function beginImage(): number {
  state.current = null;
  state.object = null;
  state.imageError = false;
  state.decoding = true;
  render();
  return ++state.selection;
}

function imageFailed(selection: number): void {
  if (selection !== state.selection) return;
  state.decoding = false;
  state.imageError = true;
  render();
}

function showImage(selection: number, current: Current): void {
  if (selection !== state.selection) return;
  state.decoding = false;
  state.current = current;
  void analyse(current, state.view);
}

async function analyse(current: Current, mode: ModelView): Promise<void> {
  const pending = (current.pending ??= []);
  const failed = (current.failed ??= {});
  if (pending.includes(mode) || (mode === "objects" ? current.instances : current.land)) return;
  delete failed[mode];
  pending.push(mode);
  render();
  try {
    const model = await loadModel(mode === "objects" ? "seg" : "sem");
    await new Promise((r) => setTimeout(r, 0)); // let the status paint before the CPU is busy
    if (state.current !== current) return;
    if (mode === "objects") {
      current.instances = await runSegmentation(model, current.rgb);
      if (current.sample) current.truths = truthsOf(current.sample, current.instances.letterbox);
    } else current.land = await runLandCover(model, current.rgb);
  } catch (e) {
    failed[mode] = (e as Error).message;
  } finally {
    pending.splice(pending.indexOf(mode), 1);
    if (state.current === current && state.view === mode) render();
  }
}

/** Confidence filter, NMS and masks again, from the network output kept in memory. */
function postprocess(c: Current): { above: number; shown: Shown[]; missed: number[] } {
  const r = c.instances!;
  const classes = SEG_CLASSES.length;
  const above = aboveConfidence(r.head, classes, state.conf);
  const kept = nms(above, state.iou);
  const shown: Shown[] = kept.map((k) => ({
    ...k,
    mask: instanceMask(coefficients(r.head, classes, k.index), r.protos, k.box, r.letterbox.size),
    imageBox: toImageBox(k.box, r.letterbox, c.rgb.width, c.rgb.height),
    truth: -1,
  }));
  let missed: number[] = [];
  if (c.truths) {
    const truths = c.truths;
    const m = matchPredictions(shown, truths, (p, t) => maskIou(shown[p].mask, truths[t].mask), MATCH_IOU);
    m.matches.forEach((x, i) => (shown[i].truth = x.truth));
    missed = m.missed;
  }
  return { above: above.length, shown, missed };
}

// ---------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------

function picker(): HTMLElement {
  const set = state.set!;
  const thumbs = set.samples.map((s, k) =>
    h(
      "button",
      {
        type: "button",
        class: "yo-thumb",
        "aria-pressed": String(k === state.pick),
        "data-sample": k,
        title: `${T(CITIES[s.city])} · ${s.tile}`,
        "aria-label": `${T(CITIES[s.city])} · ${s.tile}`,
      },
      h("img", { src: `data:image/jpeg;base64,${s.jpeg}`, alt: "", loading: "lazy" }),
      h("span", { text: `${T(CITIES[s.city])} · ${s.tile}` }),
    ),
  );
  thumbs.forEach((b, k) => b.addEventListener("click", () => void showSample(k)));
  const input = h("input", { type: "file", accept: "image/*", class: "yo-file", id: "yd-file" }) as HTMLInputElement;
  input.addEventListener("change", () => input.files?.[0] && void showUpload(input.files[0]));
  const upload = h(
    "label",
    { class: "btn small yo-upload", for: "yd-file" },
    T({ tr: "Kendi görüntünüzü yükleyin", en: "Upload your own image" }),
  );
  return h(
    "div",
    { class: "card yo-picker" },
    h(
      "div",
      { class: "card-head" },
      h(
        "div",
        {},
        h("h2", { text: T({ tr: "Bir kare seçin", en: "Pick a tile" }) }),
        h("p", {
          class: "sub",
          text: T({
            tr: "Bu sekiz doğrulama karesi, eğitimdeki dört şehirden geliyor. Sonuç listesinden bir bina seçin. Beyaz kutunun içindeki hangi pikselleri model binaya katmış?",
            en: "These eight validation tiles come from the four training cities. Select a building in the results. Which pixels inside the white box did the model assign to the building?",
          }),
        }),
      ),
      h("div", { class: "yo-upload-box" }, input, upload),
    ),
    h("div", { class: "yo-thumbs" }, ...thumbs),
    h("p", {
      class: "sub yo-note",
      text: T({
        tr: "Görüntünüz bilgisayarınızda kalır. Model, kuş bakışı uydu görüntüleriyle eğitildi (yaklaşık 0,3 m/piksel). Ölçek veya açı değişirse başarı düşebilir.",
        en: "Your image stays on your computer. The model trained on overhead satellite images at about 0.3 m per pixel. Performance can drop at other scales or angles.",
      }),
    }),
  );
}

function controls(): HTMLElement {
  const slider = (label: string, min: number, max: number, step: number, value: number, set: (v: number) => void) => {
    const input = h("input", { type: "range", min, max, step, value }) as HTMLInputElement;
    const out = h("output", { text: nf(value, 2) });
    input.addEventListener("input", () => {
      set(Number(input.value));
      out.textContent = nf(Number(input.value), 2);
      refresh();
    });
    return h("label", { class: "yo-slider" }, h("span", { text: label }), input, out);
  };
  const check = (label: string, value: boolean, set: (v: boolean) => void, disabled = false) => {
    const input = h("input", { type: "checkbox", checked: value, disabled }) as HTMLInputElement;
    input.addEventListener("change", () => {
      set(input.checked);
      refresh();
    });
    return h("label", { class: "yo-check" }, input, h("span", { text: label }));
  };
  const objects = state.view === "objects";
  return h(
    "div",
    { class: "card yo-controls" },
    h("h2", { text: T({ tr: "Ayarlar", en: "Settings" }) }),
    objects ? slider(T({ tr: "Güven eşiği", en: "Confidence threshold" }), 0.05, 0.95, 0.05, state.conf, (v) => (state.conf = v)) : null,
    objects ? slider(T({ tr: "NMS IoU eşiği", en: "NMS IoU threshold" }), 0.3, 0.95, 0.05, state.iou, (v) => (state.iou = v)) : null,
    objects ? check(T({ tr: "Kutuları göster", en: "Show the boxes" }), state.boxes, (v) => (state.boxes = v)) : null,
    check(
      objects
        ? T({ tr: "Referans etiketlerle karşılaştır", en: "Compare with the reference labels" })
        : T({ tr: "Referans haritayı göster", en: "Show the reference map" }),
      state.compare,
      (v) => (state.compare = v),
      objects ? !state.current?.truths : !state.current?.trueClasses,
    ),
    h("div", { class: "yo-pipeline", id: "yd-pipeline", role: "status", "aria-atomic": "true" }),
    objects
      ? h("p", {
          class: "sub",
          text: T({
            tr: "Önce yalnızca güven eşiğini artırın. Sadece skoru eşiği aşan adaylar kalır. Ardından NMS, aynı sınıfta daha önce seçilen bir kutuyla örtüşmesi (IoU) ikinci eşiği aşan kutuları eler.",
            en: "First raise only the confidence threshold. Only scores above it pass. Next, NMS drops a box when its overlap (IoU) with a previously kept box of the same class exceeds the second threshold.",
          }),
        })
      : null,
  );
}

function render(): void {
  const host = root();
  if (!state.set) return;
  const c = state.current;
  const active = document.activeElement;
  const focusKey =
    active instanceof HTMLInputElement && active.id === "yd-file"
      ? "#yd-file"
      : active instanceof HTMLButtonElement && host.contains(active)
        ? active.dataset.sample != null
          ? `[data-sample="${active.dataset.sample}"]`
          : active.dataset.mode
            ? `[data-mode="${active.dataset.mode}"]`
            : active.id === "yd-retry"
              ? '[data-mode="' + state.view + '"]'
              : null
        : null;
  const seg = h(
    "div",
    { class: "seg", role: "group", "aria-label": T({ tr: "Gösterilen model", en: "Model shown" }) },
    ...(
      [
        ["objects", T({ tr: "Nesneler", en: "Objects" })],
        ["land", T({ tr: "Arazi örtüsü", en: "Land cover" })],
      ] as const
    ).map(([value, label]) => {
      const b = h("button", { type: "button", "data-mode": value, "aria-pressed": String(state.view === value), text: label });
      b.addEventListener("click", () => {
        state.view = value;
        if (c && !c.failed?.[value] && !(value === "objects" ? c.instances : c.land) && !c.pending?.includes(value)) {
          void analyse(c, value);
        } else render();
      });
      return b;
    }),
  );
  view = new TileView(T({ tr: "Seçilen kare ve modelin bulduğu nesneler", en: "The chosen tile and what the model found" }));
  const error = c?.failed?.[state.view];
  const retry = error
    ? h("button", { id: "yd-retry", class: "btn small", type: "button", text: T({ tr: "Yeniden dene", en: "Retry" }) })
    : null;
  retry?.addEventListener("click", () => void analyse(c!, state.view));
  const status =
    state.imageError || error
      ? h(
          "p",
          { class: "banner yo-status", role: "alert" },
          state.imageError
            ? T({ tr: "Görüntü açılamadı.", en: "The image could not be opened." })
            : `${T({ tr: "Bu model çalıştırılamadı.", en: "This model could not run." })} ${error} `,
          retry,
        )
      : state.decoding || c?.pending?.includes(state.view)
        ? h("p", {
            class: "yo-status",
            role: "status",
            text: state.decoding
              ? T({ tr: "Görüntü açılıyor…", en: "Opening the image…" })
              : T({ tr: "Seçili model hazırlanıyor ve çalıştırılıyor…", en: "Loading and running the selected model…" }),
          })
        : null;
  host.replaceChildren(
    h(
      "p",
      { class: "sub try-cue" },
      T({
        tr: "İpucu: Bir şehir karesi seçip sağda güven eşiğini 0,10 ile 0,60 arasında gezdirin; sonra 'Referans etiketlerle karşılaştır'ı açıp TP/FP/FN renklerini inceleyin ve üstten 'Arazi örtüsü' modeline geçip farkı görün.",
        en: "Tip: pick a city tile and sweep the confidence threshold between 0.10 and 0.60; then enable 'Compare with the reference labels' to inspect TP/FP/FN colors, and switch to 'Land cover' above to contrast semantic segmentation.",
      }),
    ),
    h(
      "div",
      { class: "yo-detect" },
      picker(),
      h(
        "div",
        { class: "yo-main" },
        h(
          "div",
          { class: "card yo-view-card" },
          h(
            "div",
            { class: "card-head" },
            h("h2", { text: c ? (c.sample ? `${T(CITIES[c.sample.city])} · ${c.sample.tile}` : c.label) : "" }),
            seg,
          ),
          status,
          view.canvas,
          h("div", { class: "yo-legend", id: "yd-legend" }),
          h("p", {
            class: "sub",
            text: T({
              tr: "Görüntü ve bina sınırları: SpaceNet 2 (CC BY-SA 4.0). Spor sahası, yol, yeşil alan, su ve otopark etiketleri: © OpenStreetMap katkıcıları (ODbL).",
              en: "Imagery and building outlines: SpaceNet 2 (CC BY-SA 4.0). Sports field, road, green, water and parking labels: © OpenStreetMap contributors (ODbL).",
            }),
          }),
        ),
        h("div", { class: "yo-side" }, controls(), h("div", { class: "card yo-results", id: "yd-results" })),
      ),
    ),
  );
  refresh();
  if (focusKey) host.querySelector<HTMLElement>(focusKey)?.focus({ preventScroll: true });
}

/** Redraws the tile and the numbers for the current settings, without rebuilding the page. */
function refresh(): void {
  const c = state.current;
  if (!c || !view) return;
  const legend = $("#yd-legend") as HTMLElement;
  const results = $("#yd-results") as HTMLElement;
  const pipeline = $("#yd-pipeline") as HTMLElement | null;
  if (state.view === "objects" ? !c.instances : !c.land) {
    view.show(c.image, c.rgb.width, c.rgb.height, []);
    legend.replaceChildren();
    results.replaceChildren();
    return;
  }
  if (state.view === "objects") showObjects(c, legend, results, pipeline);
  else showLand(c, legend, results);
}

const swatch = (rgb: readonly number[], label: string, outline = false) =>
  h("span", { class: "yo-key" }, h("i", { style: outline ? `border: 2px solid ${css(rgb)}` : `background: ${css(rgb)}` }), label);

function inspectObjects(tile: Current, shown: Shown[], layer: Layer): HTMLElement | null {
  if (!shown.length) {
    state.object = null;
    return null;
  }
  if (!shown.some((item) => item.index === state.object)) state.object = null;
  const select = h(
    "select",
    { id: "yd-object" },
    h("option", { value: "", text: T({ tr: "Nesne seçin", en: "Select an object" }) }),
    ...shown.map((item, i) => h("option", { value: item.index, text: `${i + 1}. ${T(SEG_CLASSES[item.cls])} · ${pct(item.score)}` })),
  ) as HTMLSelectElement;
  select.value = state.object == null ? "" : String(state.object);
  const detail = h("p", { class: "sub", id: "yd-object-detail", role: "status" });
  const highlight = () => {
    const item = shown.find((candidate) => candidate.index === state.object);
    if (!item) {
      layer.paint = undefined;
      detail.textContent = "";
      return;
    }
    const [x, y, right, bottom] = item.imageBox;
    layer.paint = (ctx, scale, dpr) => {
      ctx.save();
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 5 * dpr;
      ctx.strokeRect(x * scale, y * scale, (right - x) * scale, (bottom - y) * scale);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2 * dpr;
      ctx.strokeRect(x * scale, y * scale, (right - x) * scale, (bottom - y) * scale);
      ctx.restore();
    };
    const truth = tile.truths?.[item.truth];
    const match = truth
      ? T({
          tr: `Referansla eşleşti (maske IoU ${pct(maskIou(item.mask, truth.mask))}).`,
          en: `Matched a reference (mask IoU ${pct(maskIou(item.mask, truth.mask))}).`,
        })
      : tile.truths
        ? T({ tr: "Eşleşen referans yok.", en: "No matching reference." })
        : T({ tr: "Bu görüntü için referans etiket yok.", en: "This image has no reference annotations." });
    const boxPixels = item.mask.width * item.mask.height;
    const size = tile.instances!.letterbox.size;
    detail.textContent = `${select.selectedOptions[0]?.textContent}. ${match} ${T({
      tr: `Kutu: görüntüde soldan ${nf(x)}, üstten ${nf(y)}, ${nf(right - x)} × ${nf(bottom - y)} piksel. Modelin ${size} × ${size} girişinde bu kutuda ${nf(boxPixels)} piksel var. Maske bunların ${nf(item.mask.area)} tanesini nesneye katıyor.`,
      en: `Box: ${nf(x)} from the left, ${nf(y)} from the top, ${nf(right - x)} × ${nf(bottom - y)} image pixels. On the model’s ${size} × ${size} input grid, the box contains ${nf(boxPixels)} pixels. The mask assigns ${nf(item.mask.area)} of them to the object.`,
    })}`;
  };
  select.addEventListener("change", () => {
    state.object = select.value ? Number(select.value) : null;
    highlight();
    view!.draw();
  });
  highlight();
  return h(
    "div",
    { class: "yo-object-inspector" },
    h("label", {}, T({ tr: "Haritada incelenecek nesne", en: "Object to inspect on the map" }), select),
    detail,
  );
}

function showObjects(c: Current, legend: HTMLElement, results: HTMLElement, pipeline: HTMLElement | null): void {
  const { above, shown, missed } = postprocess(c);
  const lb = c.instances!.letterbox;
  const compare = state.compare && !!c.truths;
  const colour = (s: Shown) => (compare ? (s.truth >= 0 ? MATCH_RGB.hit : MATCH_RGB.wrong) : SEG_RGB[s.cls]);
  const layer: Layer = {
    canvas: maskOverlay(
      lb.size,
      shown.map((s) => ({ mask: s.mask, rgb: colour(s) })),
      0.45,
    ),
    letterbox: lb,
    boxes: state.boxes
      ? shown.map((s) => ({
          box: s.imageBox,
          rgb: colour(s),
          label: `${compare ? (s.truth >= 0 ? "✓ " : "× ") : ""}${nf(s.score, 2)}`,
          dashed: compare && s.truth < 0,
        }))
      : [],
    polygons: compare ? missed.map((k) => ({ xy: c.truths![k].xy, rgb: MATCH_RGB.missed, width: 2, dashed: true })) : [],
  };
  const inspector = inspectObjects(c, shown, layer);
  view!.show(c.image, c.rgb.width, c.rgb.height, [layer]);

  legend.replaceChildren(
    ...(compare
      ? [
          swatch(MATCH_RGB.hit, T({ tr: "doğru tespit (✓)", en: "correct (✓)" })),
          swatch(MATCH_RGB.wrong, T({ tr: "eşleşmeyen tespit (×)", en: "unmatched (×)" })),
          swatch(MATCH_RGB.missed, T({ tr: "kaçan (doğru sınır)", en: "missed (true outline)" }), true),
        ]
      : SEG_CLASSES.map((name, k) => swatch(SEG_RGB[k], T(name)))),
  );

  if (pipeline) {
    pipeline.replaceChildren(
      h(
        "div",
        {},
        h("strong", { text: nf(candidateCount(lb.size)) }),
        T({ tr: " aday (her ızgara hücresinde bir)", en: " candidates (one per grid cell)" }),
      ),
      h(
        "div",
        {},
        h("strong", { text: nf(above) }),
        T({ tr: ` güven eşiğini (${nf(state.conf, 2)}) geçti`, en: ` passed the confidence threshold (${nf(state.conf, 2)})` }),
      ),
      h("div", {}, h("strong", { text: nf(shown.length) }), T({ tr: " nesne NMS'ten sonra kaldı", en: " objects left after NMS" })),
    );
  }

  // numbers per class
  const mpp = c.metresPerPixel;
  const content = { x: lb.left, y: lb.top, width: lb.width, height: lb.height }; // not the grey border of an upload
  const groundArea = mpp ? c.rgb.width * c.rgb.height * mpp[0] * mpp[1] : null;
  const share = (masks: InstanceMask[]) => unionArea(masks, lb.size, lb.size, content) / (content.width * content.height);
  const areaText = (fraction: number) => (groundArea == null ? pct(fraction) : `${nf(fraction * groundArea)} m²`);
  // one column per class, one row per number (the side column is narrow)
  const perClass = SEG_CLASSES.map((_, k) => {
    const mine = shown.filter((s) => s.cls === k);
    const coverage = share(mine.map((s) => s.mask));
    const truths = c.truths?.filter((t) => t.cls === k) ?? [];
    const referenceCoverage = share(truths.map((t) => t.mask));
    const hits = mine.filter((s) => s.truth >= 0).length;
    return { found: mine.length, coverage, truths: truths.length, referenceCoverage, hits };
  });
  const line = (label: Text, cell: (p: (typeof perClass)[number]) => string) =>
    h("tr", {}, h("th", { scope: "row", text: T(label) }), ...perClass.map((p) => h("td", { text: cell(p) })));
  const rows: HTMLElement[] = [
    line({ tr: "bulunan", en: "found" }, (p) => nf(p.found)),
    line({ tr: "maske alanı", en: "mask coverage" }, (p) => areaText(p.coverage)),
  ];
  if (c.truths) {
    const ratio = (hits: number, total: number) => (total ? `${nf(hits)}/${nf(total)} (${pct(hits / total, 0)})` : "–");
    rows.push(
      line({ tr: "referans", en: "reference" }, (p) => nf(p.truths)),
      line({ tr: "referans alanı", en: "reference coverage" }, (p) => areaText(p.referenceCoverage)),
      line({ tr: "eşleşen (TP)", en: "matched (TP)" }, (p) => nf(p.hits)),
      line({ tr: "fazladan (FP)", en: "unmatched prediction (FP)" }, (p) => nf(p.found - p.hits)),
      line({ tr: "kaçan (FN)", en: "missed reference (FN)" }, (p) => nf(p.truths - p.hits)),
      line({ tr: "kesinlik", en: "precision" }, (p) => ratio(p.hits, p.found)),
      line({ tr: "duyarlılık", en: "recall" }, (p) => ratio(p.hits, p.truths)),
    );
  }
  const head = [T({ tr: "ölçü", en: "measure" }), ...SEG_CLASSES.map((name) => T(name))];
  results.replaceChildren(
    h("h2", { text: T({ tr: "Sonuç", en: "Result" }) }),
    ...(inspector ? [inspector] : []),
    h(
      "div",
      { class: "yo-table-wrap" },
      h(
        "table",
        { class: "yo-table" },
        h("thead", {}, h("tr", {}, ...head.map((t) => h("th", { scope: "col", text: t })))),
        h("tbody", {}, ...rows),
      ),
    ),
    c.truths
      ? h("p", {
          class: "sub",
          text: T({
            tr: "Kesinlik, tahminlerin ne kadarının bir referansla eşleştiğini gösterir. Duyarlılık, referansların ne kadarını bulduğunuzu gösterir. Payda sıfırsa oran tanımsızdır (–).",
            en: "Precision asks what fraction of predictions matched a reference. Recall asks what fraction of references were found. A dash (–) means the denominator is zero.",
          }),
        })
      : null,
    h(
      "p",
      { class: "yo-big" },
      T({ tr: "Çatı maskelerinin görüntüde kapladığı pay: ", en: "Image share covered by roof masks: " }),
      h("strong", { text: pct(perClass[0].coverage) }),
    ),
    h("p", {
      class: "sub",
      text: mpp
        ? T({
            tr: `Eşleşme için tahmin ve referans aynı sınıfta olmalı. Maskelerin ortak alanının birleşim alanına oranı (IoU) en az ${nf(MATCH_IOU, 2)} olmalı. Her ikisi de yalnızca bir kez eşleşebilir. Alan hesabında aynı sınıfın örtüşen pikselleri bir kez sayılır. Görüntüde bir piksel yaklaşık ${nf(mpp[0], 2)} m × ${nf(mpp[1], 2)} m’dir. Çatı izdüşümü bina tabanından farklı olabilir.`,
            en: `A match requires the same class and a mask IoU (intersection area divided by union area) of at least ${nf(MATCH_IOU, 2)}. Each prediction and each reference can match only once. Area counts overlapping pixels of one class once. Each image pixel spans about ${nf(mpp[0], 2)} m × ${nf(mpp[1], 2)} m. A roof projection may differ from the building footprint.`,
          })
        : T({
            tr: "Yüklenen görüntü için maske kaplaması görüntü yüzdesi olarak verilir. Zemindeki alan için görüntünün ölçeği ve çekim geometrisi gerekir.",
            en: "For an upload, mask coverage is reported as a share of the image. Ground area requires the image scale and camera geometry.",
          }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: `Nesne modeli bu bilgisayarda ${nf(c.instances!.ms.network)} ms'de çalıştı.`,
        en: `The instance model ran in ${nf(c.instances!.ms.network)} ms on this computer.`,
      }),
    }),
  );
}

function showLand(c: Current, legend: HTMLElement, results: HTMLElement): void {
  const land = c.land!;
  const lb = land.letterbox;
  const truth = state.compare && c.trueClasses;
  const layer: Layer = truth
    ? { canvas: classOverlay(c.trueClasses!, c.rgb.width, c.rgb.height) }
    : { canvas: classOverlay(land.classes, lb.size, lb.size), letterbox: lb };
  view!.show(c.image, c.rgb.width, c.rgb.height, [layer]);
  legend.replaceChildren(...SEM_CLASSES.slice(1).map((name, k) => swatch(SEM_RGB[k + 1], T(name))));

  const total = land.counts.reduce((a, b) => a + b, 0);
  const rows: HTMLElement[] = [];
  const compare = c.trueClasses ? compareLandCover(land.classes, lb, c.trueClasses, c.rgb.width, c.rgb.height, SEM_CLASSES.length) : null;
  const shareText = (value: number) => (Number.isFinite(value) ? pct(value) : "–");
  SEM_CLASSES.forEach((name, k) => {
    const cells: (string | HTMLElement)[] = [
      swatch(SEM_RGB[k], T(name)),
      shareText(compare ? compare.predictedShare[k] : land.counts[k] / total),
    ];
    if (compare) cells.push(shareText(compare.referenceShare[k]), Number.isNaN(compare.iou[k]) ? "–" : nf(compare.iou[k], 2));
    rows.push(h("tr", {}, ...cells.map((v, i) => h(i ? "td" : "th", { scope: i ? null : "row" }, v))));
  });
  const head = [
    T({ tr: "sınıf", en: "class" }),
    T({ tr: "model", en: "model" }),
    ...(compare ? [T({ tr: "referans", en: "reference" }), T({ tr: "Piksel IoU", en: "Pixel IoU" })] : []),
  ];
  results.replaceChildren(
    h("h2", { text: T({ tr: "Arazi örtüsü dağılımı", en: "How much of the tile is what?" }) }),
    h(
      "div",
      { class: "yo-table-wrap" },
      h(
        "table",
        { class: "yo-table" },
        h("thead", {}, h("tr", {}, ...head.map((t) => h("th", { scope: "col", text: t })))),
        h("tbody", {}, ...rows),
      ),
    ),
    compare
      ? h(
          "p",
          { class: "yo-big" },
          T({ tr: "Doğru sınıflanan piksel: ", en: "Pixels classified correctly: " }),
          h("strong", { text: shareText(compare.accuracy) }),
        )
      : null,
    compare &&
      h("p", {
        class: "sub",
        text: T({
          tr: `Paylar, IoU ve doğruluk aynı ${nf(compare.valid)} referans pikselinden hesaplandı. ${nf(compare.ignored)} etiketsiz piksel dışarıda. Binalar SpaceNet 2'den, diğer katmanlar OpenStreetMap'ten gelir. Paketli referansta spor sahaları yeşile katıldı ve yol orta çizgilerine varsayılan genişlik verildi.`,
          en: `Shares, IoU and accuracy use the same ${nf(compare.valid)} reference pixels. ${nf(compare.ignored)} unlabelled pixels are excluded. Buildings come from SpaceNet 2 and other layers from OpenStreetMap. The bundled labels map sports fields to green and assume widths for road centrelines.`,
        }),
      }),
    h("p", {
      class: "sub",
      text: T({
        tr: `Her piksel tek sınıf alır. Binaları ayrı ayrı saymak için Nesneler görünümüne geçin. Ağ ${nf(land.ms.network)} ms'de çalıştı.`,
        en: `Each pixel gets one class. Switch to Objects to count individual buildings. The network ran in ${nf(land.ms.network)} ms.`,
      }),
    }),
  );
}

async function start(): Promise<void> {
  if (started) return;
  started = true;
  try {
    state.set = await loadSamples();
  } catch (e) {
    root().replaceChildren(h("p", { class: "banner", role: "alert", text: (e as Error).message }));
    return;
  }
  render();
  await showSample(
    Math.max(
      0,
      state.set.samples.findIndex((s) => s.name === FIRST),
    ),
  );
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "detect") void start();
});
document.addEventListener("lang-change", () => {
  if (state.set) render();
});
