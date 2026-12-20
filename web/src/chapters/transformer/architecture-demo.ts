import { h, svg, svgText } from "../../shared/core.js";
import { keepFocus, pct, seg, T } from "./lab.ts";
import { doublePress } from "../../shared/ui.ts";

const secondPlay = doublePress();

type Architecture = "both" | "encoder" | "decoder";

const SOURCE = ["Kolon", "yükü", "taşır", "."];
const TRANSLATION = ["The", "column", "carries", "the", "load", "."];
const state = { mode: "both" as Architecture, translateStep: 0, gptStep: 0, masked: 1 };
const predictions: Record<Architecture, string> = { both: "", encoder: "", decoder: "" };
const paths = {
  decoder: { tr: "Yalnızca o ana kadarki önek", en: "Only the prefix so far" },
  both: { tr: "Tüm kaynak ve hedef öneki", en: "The whole source and the target prefix" },
  encoder: { tr: "Maskenin sağında ve solunda bulunan tüm parçalar", en: "All available context to the left and right of the mask" },
};

const label = {
  source: { tr: "Türkçe kaynak", en: "Turkish source" },
  memory: { tr: "Kodlayıcının kaynak temsilleri", en: "Encoder's source representations" },
  prefix: { tr: "Kod çözücünün gördüğü hedef öneki", en: "Target prefix visible to the decoder" },
  input: { tr: "Görünen metin", en: "Visible text" },
  cross: { tr: "Çapraz dikkat · Q hedeften, K ve V kaynaktan", en: "Cross-attention · target Q, source K and V" },
  target: { tr: "Sıradaki hedef", en: "Next target" },
  maskTarget: { tr: "Saklanan hedef", en: "Hidden target" },
};

function lane(title: string, pieces: readonly string[], selected = -1): HTMLElement {
  return h(
    "div",
    { class: "tf-architecture-lane" },
    h("span", { class: "eb-muted", text: title }),
    h(
      "ul",
      { class: "tf-tokens tf-architecture-pieces", role: "list", "aria-label": title },
      ...pieces.map((text, i) => h("li", { class: i === selected ? "tf-tok selected" : "tf-tok", text })),
    ),
  );
}

function connection(text: string): HTMLElement {
  return h("div", { class: "tf-architecture-link" }, h("span", { "aria-hidden": "true" }), h("strong", { text }));
}

/** Illustrative SOV→SVO alignment weights for "Kolon yükü taşır ." → "The column carries the load ." */
const CROSS_ALIGN: readonly (readonly number[])[] = [
  [0.72, 0.14, 0.1, 0.04], // The ← Kolon
  [0.88, 0.06, 0.04, 0.02], // column ← Kolon
  [0.08, 0.1, 0.78, 0.04], // carries ← taşır (SOV→SVO!)
  [0.1, 0.7, 0.16, 0.04], // the ← yükü
  [0.06, 0.84, 0.08, 0.02], // load ← yükü
  [0.05, 0.05, 0.12, 0.78], // . ← .
  [0.04, 0.06, 0.15, 0.75], // [SON] ← .
];

/** Arrows represent available information paths plus an illustrative TR→EN SOV↔SVO alignment diagram. */
function crossAttention(step: number) {
  const arrows = svg("svg", { viewBox: "0 0 360 52", "aria-hidden": "true", focusable: "false" });
  for (const [role, x, end] of [
    ["k", 54, 150],
    ["v", 124, 180],
    ["q", 271, 210],
  ] as const) {
    const path = svg("path", { class: `tf-cross-path tf-cross-${role}`, d: `M${x} 2 C${x} 24 ${end} 16 ${end} 46`, pathLength: 100 });
    arrows.append(path, svg("path", { class: `tf-cross-${role}`, d: `M${end - 5} 40 L${end} 47 L${end + 5} 40` }));
  }

  // Live TR -> EN SOV/SVO alignment arcs for the active target word
  const targetIdx = Math.min(Math.max(0, step - 1), CROSS_ALIGN.length - 1);
  const weights = CROSS_ALIGN[targetIdx];
  const targetWord = targetIdx < TRANSLATION.length ? TRANSLATION[targetIdx] : T({ tr: "[SON]", en: "[END]" });
  const alignSvg = svg("svg", {
    viewBox: "0 0 360 92",
    class: "tf-align-svg",
    role: "img",
    "aria-label": T({
      tr: `Türkçe→İngilizce SOV↔SVO çapraz dikkat hizalaması: ${targetWord}`,
      en: `Turkish→English SOV↔SVO cross-attention alignment for ${targetWord}`,
    }),
  });
  const srcXs = [54, 144, 234, 314];
  const tgtX = 180;
  SOURCE.forEach((tok, i) => {
    const w = weights[i];
    const x = srcXs[i];
    alignSvg.append(
      svg("path", {
        d: `M${x} 28 C${x} 52 ${tgtX} 44 ${tgtX} 68`,
        fill: "none",
        stroke: w > 0.5 ? "var(--accent)" : "var(--series-1)",
        "stroke-width": (0.8 + w * 4.2).toFixed(1),
        "stroke-opacity": (0.2 + w * 0.8).toFixed(2),
      }),
    );
    alignSvg.append(
      svg("rect", {
        x: x - 34,
        y: 6,
        width: 68,
        height: 22,
        rx: 6,
        fill: w > 0.5 ? "var(--accent-soft)" : "var(--surface-2)",
        stroke: w > 0.5 ? "var(--accent)" : "var(--border)",
      }),
    );
    alignSvg.append(svgText(x, 21, `${tok} ${pct(w, 0)}`, "tf-align-pill-text", "middle"));
  });
  alignSvg.append(
    svg("rect", {
      x: tgtX - 54,
      y: 68,
      width: 108,
      height: 20,
      rx: 6,
      fill: "var(--series-1)",
      "fill-opacity": 0.16,
      stroke: "var(--series-1)",
    }),
  );
  alignSvg.append(svgText(tgtX, 82, `q${step} → "${targetWord}"`, "tf-align-pill-text", "middle"));

  const sovNote =
    targetIdx === 2
      ? T({
          tr: "SOV → SVO sıçraması: Türkçe fiil “taşır” cümlenin sonunda, İngilizce “carries” ortada — çapraz dikkat doğrudan 3. kaynak konuma zıplar!",
          en: "SOV → SVO jump: Turkish verb “taşır” sits at the end while English “carries” comes early — cross-attention jumps straight to source slot 3!",
        })
      : T({
          tr: `q${step} her kaynak anahtarıyla (K) karşılaştırılır. Softmax puanları ağırlığa çevirir; yukarıdaki örnek yaylar “${targetWord}” hedefinin kaynakta nereye odaklandığını gösterir.`,
          en: `q${step} is compared with each source key (K). Softmax turns scores into weights; the illustrative arcs above show where “${targetWord}” aligns in the source.`,
        });

  return h(
    "div",
    { class: "tf-cross", "data-cross-step": String(step) },
    h(
      "div",
      { class: "tf-cross-labels" },
      h("strong", { class: "tf-cross-k", text: "K" }),
      h("strong", { class: "tf-cross-v", text: "V" }),
      h("strong", { class: "tf-cross-q", text: `Q · q${step}` }),
    ),
    arrows,
    h("strong", { text: T(label.cross) }),
    alignSvg,
    h("span", { class: "sub", text: sovNote }),
  );
}

function visibility(mode: Architecture, value: number) {
  const pieces = mode === "both" ? TRANSLATION : SOURCE;
  const title = T({ tr: "Sıra · kapalı parçalar", en: "Sequence · hidden pieces" });
  const result = lane(
    title,
    pieces.map((text, i) => (i < value ? text : "•••")),
    value,
  );
  result.querySelectorAll("li").forEach((piece, i) => {
    if (i >= value) {
      piece.classList.add("tf-arch-locked");
      piece.setAttribute("aria-label", T({ tr: `${i + 1}. konum gizli`, en: `Position ${i + 1} hidden` }));
    }
  });
  return result;
}

export function familyDemo(): HTMLElement {
  const body = h("div", { class: "tf-architecture-body" });
  let timer: ReturnType<typeof setInterval> | undefined;
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }

  function draw() {
    const mode = state.mode;
    const translation = mode === "both";
    const bert = mode === "encoder";
    const targets = translation ? [...TRANSLATION, "[SON]"] : [...SOURCE, "[SON]"];
    const stage = translation ? state.translateStep : bert ? state.masked : state.gptStep;
    const output = h("div", { class: "tf-architecture-flow" });
    const status = h("p", { class: "rq-readout", role: "status", id: "gt-family-status" });
    const sliderLabel = bert
      ? T({ tr: "Saklanacak parçanın konumu", en: "Position of the piece to hide" })
      : T({ tr: "Hedef adımı", en: "Target step" });
    const max = (bert ? SOURCE : targets).length - 1;
    const range = h("input", { type: "range", id: "gt-family-step", min: 0, max, step: 1, value: stage }) as HTMLInputElement;
    const playLabel = T({ tr: "Adımları oynat", en: "Play the steps" });
    const stopLabel = T({ tr: "Durdur", en: "Stop" });
    const play = h("button", { type: "button", class: "btn small", text: playLabel });
    const next = h("button", { type: "button", class: "btn small", text: T({ tr: "Sonraki adım", en: "Next step" }) });
    const forecast = h(
      "select",
      { class: "eb-input", id: "gt-family-predict" },
      h("option", { value: "", text: T({ tr: "Tahmininizi seçin", en: "Choose your prediction" }) }),
      ...Object.entries(paths).map(([value, text]) => h("option", { value, text: T(text) })),
    ) as HTMLSelectElement;
    forecast.value = predictions[mode];
    const feedback = h("p", { class: "sub", "aria-live": "polite", id: "gt-family-feedback" });
    const respond = () => {
      predictions[mode] = forecast.value;
      feedback.textContent = !forecast.value
        ? ""
        : forecast.value === mode
          ? T({
              tr: `Doğru · ${paths[mode].tr}. Adımı değiştirip açık konumları izleyin.`,
              en: `Correct · ${paths[mode].en}. Change the step and watch which positions are visible.`,
            })
          : T({
              tr: `Bu mimarinin erişimi · ${paths[mode].tr}. Kapalı parçaları ve açık konumları inceleyin.`,
              en: `This architecture can access · ${paths[mode].en}. Inspect the hidden pieces and the visible positions.`,
            });
    };
    forecast.addEventListener("change", respond);
    respond();

    function paint(value: number) {
      if (translation) state.translateStep = value;
      else if (bert) state.masked = value;
      else state.gptStep = value;
      const target = bert ? SOURCE[value] : targets[value] === "[SON]" ? T({ tr: "[SON]", en: "[END]" }) : targets[value];
      const start = T({ tr: "[BAŞLA]", en: "[START]" });
      range.value = String(value);
      range.setAttribute(
        "aria-valuetext",
        T({ tr: `Adım ${value + 1} / ${max + 1} · ${target}`, en: `Step ${value + 1} / ${max + 1} · ${target}` }),
      );
      next.setAttribute("aria-disabled", String(value >= max)); // focusable at the last step
      if (bert) {
        const masked = SOURCE.map((piece, i) => (i === value ? "[MASK]" : piece));
        output.replaceChildren(
          h(
            "div",
            { class: "tf-architecture-branches" },
            lane(T(label.input), masked, value),
            lane(
              T({ tr: "Maskeye ulaşabilen komşular", en: "Context visible to the mask" }),
              [
                ...SOURCE.slice(0, value),
                `${value > 0 ? "→ " : ""}[MASK]${value < SOURCE.length - 1 ? " ←" : ""}`,
                ...SOURCE.slice(value + 1),
              ],
              value,
            ),
          ),
          connection(T({ tr: "Çift yönlü öz-dikkat", en: "Bidirectional self-attention" })),
          lane(T(label.maskTarget), [target], 0),
        );
        status.textContent = T({
          tr: `BERT'in [MASK] konumu bütün görünen parçaları okur. Bu örnekte eğitim hedefi “${target}”.`,
          en: `BERT's [MASK] position can read every visible piece. The training target in this example is “${target}”.`,
        });
        return;
      }
      const prefix = [start, ...targets.slice(0, value)];
      if (translation) {
        output.replaceChildren(
          h(
            "div",
            { class: "tf-architecture-branches" },
            h(
              "div",
              { class: "tf-architecture-branch" },
              lane(T(label.source), SOURCE),
              connection(T({ tr: "Kodlayıcı · çift yönlü öz-dikkat", en: "Encoder · bidirectional self-attention" })),
              lane(
                T(label.memory),
                SOURCE.map((_, i) => `h${i + 1}`),
              ),
            ),
            h(
              "div",
              { class: "tf-architecture-branch" },
              visibility(mode, value),
              lane(T(label.prefix), prefix, prefix.length - 1),
              connection(T({ tr: "Kod çözücü · nedensel öz-dikkat", en: "Decoder · causal self-attention" })),
              lane(T({ tr: "Son hedef konumunun sorgusu", en: "Query at the last target position" }), [`q${prefix.length}`], 0),
            ),
          ),
          crossAttention(prefix.length),
          lane(T(label.target), [target], 0),
        );
        status.textContent = T({
          tr: `Kod çözücü ${prefix.length} hedef konumunu ve çapraz dikkatle ${SOURCE.length} kaynak temsilini görür. Örnek çeviride sıradaki parça “${target}”.`,
          en: `The decoder sees ${prefix.length} target position${prefix.length === 1 ? "" : "s"} plus ${SOURCE.length} source representations through cross-attention. The next piece in the example translation is “${target}”.`,
        });
      } else {
        output.replaceChildren(
          h("div", { class: "tf-architecture-branches" }, lane(T(label.input), prefix, prefix.length - 1), visibility(mode, value)),
          connection(T({ tr: "Nedensel öz-dikkat · görünen önek", en: "Causal self-attention · visible prefix" })),
          lane(T(label.target), [target], 0),
        );
        status.textContent = T({
          tr: `GPT ${prefix.length} konumluk öneki okur. Gelecek parçalar kapalıdır. Q, K ve V aynı diziden gelir. Ayrı bir kaynak yolu yoktur. Sıradaki hedef “${target}”.`,
          en: `GPT reads a prefix of ${prefix.length} position${prefix.length === 1 ? "" : "s"}. Future pieces are hidden. Q, K and V come from this sequence, with no separate source path. The next target is “${target}”.`,
        });
      }
    }

    function pause() {
      stop();
      play.textContent = playLabel;
    }
    function advance() {
      paint(Math.min(max, Number(range.value) + 1));
    }
    range.addEventListener("input", () => {
      pause();
      paint(Number(range.value));
    });
    next.addEventListener("click", () => {
      if (next.getAttribute("aria-disabled") === "true") return;
      pause();
      advance();
    });
    play.addEventListener("click", () => {
      if (secondPlay()) return; // a double click is one press
      if (timer) {
        pause();
        return;
      }
      if (!forecast.value) {
        feedback.textContent = T({
          tr: "Oynatmadan önce hangi bilgiye erişildiğini tahmin edin. Tek tek ilerlemek için Sonraki adım’ı kullanabilirsiniz.",
          en: "Predict the available information before playing. You can also use Next step to advance manually.",
        });
        forecast.focus();
        return;
      }
      paint(0);
      play.textContent = stopLabel;
      timer = setInterval(() => {
        if (!body.isConnected || body.closest("[hidden]")) {
          pause();
          return;
        }
        advance();
        if (Number(range.value) >= max) pause();
      }, 1050);
    });

    body.replaceChildren(
      seg<Architecture>(
        [
          ["both", T({ tr: "İkisi birden", en: "Both" })],
          ["decoder", "GPT"],
          ["encoder", "BERT"],
        ],
        mode,
        T({ tr: "Mimari", en: "Architecture" }),
        (picked) => {
          stop();
          state.mode = picked;
          keepFocus(body, draw);
        },
      ),
      h(
        "div",
        { class: "eb-tools" },
        h("label", {
          for: forecast.id,
          text: T({ tr: "Bu adımda model hangi bilgiyi kullanabilir?", en: "Which information can the model use at this step?" }),
        }),
        forecast,
      ),
      feedback,
      h("div", { class: "eb-tools tf-architecture-tools" }, h("label", { class: "eb-field" }, sliderLabel, range), next, play),
      output,
      status,
      h("p", {
        class: "sub rq-caption",
        text: T({
          tr: "Şemada her kelime ve nokta bir parça sayılır. Hedefi siz görebilirsiniz, modelden ise gizlenir. Hedefler önceden yazılmış örneklerden gelir. Modelin gerçek tahminlerini Bölüm 9 (GPT) Üretim sekmesinde görebilirsiniz.",
          en: "The diagram treats each word and the full stop as one piece. You can see the target, which is hidden from the model. Targets come from prepared examples. Actual model predictions are in Chapter 9 (GPT)'s Generate tab.",
        }),
      }),
    );
    paint(stage);
  }
  draw();
  return h(
    "div",
    { class: "t-demo eb-demo" },
    h("div", { class: "rq-demo-head", text: T({ tr: "Bir cümle, üç bilgi akışı", en: "One sentence, three information paths" }) }),
    body,
  );
}
