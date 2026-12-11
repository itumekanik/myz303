import { h } from "../../shared/core.js";
import { keepFocus, seg, T } from "./page.ts";
import { doublePress } from "../../shared/ui.ts";

const secondPlay = doublePress();

type Architecture = "both" | "encoder" | "decoder";

const SOURCE = ["Kolon", "yükü", "taşır", "."];
const TRANSLATION = ["The", "column", "carries", "the", "load", "."];
const state = { mode: "both" as Architecture, translateStep: 0, gptStep: 0, masked: 1 };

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
          lane(T(label.input), masked, value),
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
              lane(T(label.prefix), prefix, prefix.length - 1),
              connection(T({ tr: "Kod çözücü · nedensel öz-dikkat", en: "Decoder · causal self-attention" })),
              lane(T({ tr: "Son hedef konumunun sorgusu", en: "Query at the last target position" }), [`q${prefix.length}`], 0),
            ),
          ),
          connection(T(label.cross)),
          lane(T(label.target), [target], 0),
        );
        status.textContent = T({
          tr: `Kod çözücü ${prefix.length} hedef konumunu ve çapraz dikkatle ${SOURCE.length} kaynak temsilini görür. Örnek çeviride sıradaki parça “${target}”.`,
          en: `The decoder sees ${prefix.length} target positions plus ${SOURCE.length} source representations through cross-attention. The next piece in the example translation is “${target}”.`,
        });
      } else {
        output.replaceChildren(
          lane(T(label.input), prefix, prefix.length - 1),
          connection(T({ tr: "Nedensel öz-dikkat · görünen önek", en: "Causal self-attention · visible prefix" })),
          lane(T(label.target), [target], 0),
        );
        status.textContent = T({
          tr: `GPT ${prefix.length} konumluk öneki okur. Bu örnekte bir sonraki hedef “${target}”.`,
          en: `GPT reads a prefix of ${prefix.length} positions. The next target in this example is “${target}”.`,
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
      h("div", { class: "eb-tools tf-architecture-tools" }, h("label", { class: "eb-field" }, sliderLabel, range), next, play),
      output,
      status,
      h("p", {
        class: "sub rq-caption",
        text: T({
          tr: "Şema, hangi bilginin hangi adıma ulaşabildiğini gösterir. Parçalar okunabilirlik için kelime düzeyinde ve hedefler örnek çeviriden alınmıştır.",
          en: "The diagram shows what information can reach each step. Pieces are displayed at word level, and targets come from the example translation.",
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
