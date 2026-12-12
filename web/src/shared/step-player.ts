/** Manual and timed playback of the same discrete calculation. Only one can run at a time. */
import { L } from "./i18n.js";

interface StepOptions {
  id: string;
  /** Number of frames, including the initial frame. Paint receives zero-based indices. */
  count: number;
  initial?: number;
  /** Frame zero may be the setup, before any operations have been performed. */
  startAt?: 0 | 1;
  interval?: number;
  /** Suppress rapid live announcements during playback, keep manual controls accessible. */
  liveRegion?: HTMLElement;
  paint: (index: number) => void;
}

let pauseActive: (() => void) | undefined;
const pause = () => pauseActive?.();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
document.addEventListener("tab-shown", pause);
document.addEventListener("lang-change", pause, true);
window.addEventListener("pagehide", pause);

export function stepPlayer({ id, count, initial = 0, startAt = 1, interval = 1800, liveRegion, paint }: StepOptions) {
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError("A step player needs at least one frame");
  const last = count - 1;
  const text = (tr: string, en: string) => L({ tr, en }) as string;
  const element = document.createElement("div");
  element.id = id;
  element.className = "step-player";
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", text("Adım adım incele", "Step through the calculation"));
  const counter = document.createElement("span");
  counter.className = "step-count";
  counter.setAttribute("aria-atomic", "true");
  let index = 0;
  let timer: number | undefined;

  function control(kind: string, label: string, click: () => void) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `btn small step-${kind}`;
    button.id = `${id}-${kind}`;
    button.textContent = label;
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") !== "true") click();
    });
    element.append(button);
    return button;
  }

  const prev = control("prev", text("Geri", "Back"), () => go(index - 1));
  const play = control("play", "", toggle);
  play.classList.add("primary");
  const next = control("next", text("İleri", "Next"), () => go(index + 1));
  const reset = control("reset", text("Başa dön", "Reset"), () => go(0));
  element.append(counter);
  // Keep the last button focused even at the end of a sequence.
  function sync() {
    const running = timer !== undefined;
    const label = running
      ? text("Duraklat", "Pause")
      : index === last && last > 0
        ? text("Yeniden oynat", "Replay")
        : text("Oynat", "Play");
    if (play.textContent !== label) play.textContent = label;
    if (element.dataset.playing !== String(running)) {
      counter.setAttribute("aria-live", running ? "off" : "polite");
      liveRegion?.setAttribute("aria-live", running ? "off" : "polite");
    }
    play.setAttribute("aria-disabled", String(count === 1));
    prev.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === last));
    reset.setAttribute("aria-disabled", String(index === 0 && !running));
    element.dataset.playing = String(running);
    const message = text(`Adım ${index + startAt} / ${last + startAt}`, `Step ${index + startAt} of ${last + startAt}`);
    if (counter.textContent !== message) counter.textContent = message;
  }

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    if (pauseActive === stop) pauseActive = undefined;
    sync();
  }

  function go(frame: number) {
    index = Math.max(0, Math.min(last, Math.trunc(frame)));
    stop();
    paint(index);
  }

  function toggle() {
    if (timer !== undefined) return stop();
    pause();
    if (index === last) go(0);
    pauseActive = stop;
    timer = window.setInterval(() => {
      if (!element.isConnected || !element.getClientRects().length || document.hidden) return stop();
      index++;
      if (index === last) stop();
      else sync();
      paint(index);
    }, interval);
    sync();
  }

  element.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case "ArrowLeft":
        go(index - 1);
        break;
      case "ArrowRight":
        go(index + 1);
        break;
      case "Home":
        go(0);
        break;
      case "End":
        go(last);
        break;
      default:
        return;
    }
    event.preventDefault();
  });
  go(initial);
  return {
    element,
    go,
    stop,
    get index() {
      return index;
    },
  };
}
