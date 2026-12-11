/**
 * Small helpers the chapter pages share: redrawing a canvas when the theme changes, and keeping the keyboard focus
 * when a card rebuilds itself.
 */

/**
 * What has the keyboard focus inside `host`, as a key that survives rebuilding `host`: an id, or a button's text
 * inside a named group of buttons. Controls that rebuild their own card use it to keep the focus where it was.
 */
export function focusKey(host: Element): string | null {
  const el = document.activeElement;
  if (!el || el === document.body || !host.contains(el)) return null;
  if (el.id) return `#${el.id}`;
  const group = el.closest("[role=group][aria-label]");
  return group && el.textContent ? `${group.getAttribute("aria-label")}\n${el.textContent}` : null;
}

export function restoreFocus(host: Element, key: string | null): void {
  if (!key) return;
  if (key.startsWith("#")) {
    (host.querySelector(`#${CSS.escape(key.slice(1))}`) as HTMLElement | null)?.focus();
    return;
  }
  const [group, text] = key.split("\n");
  for (const g of host.querySelectorAll("[role=group][aria-label]")) {
    if (g.getAttribute("aria-label") !== group) continue;
    for (const b of g.querySelectorAll("button")) if (b.textContent === text) return b.focus();
  }
}

/**
 * A start/stop button's double-click guard: true for a press within `ms` of the previous one, which a double click
 * would otherwise turn into a start and an immediate stop (chapter 7's Train button, chapter 8's Generate). Keep one
 * per button at module level, so that a redraw between the two clicks does not forget the first.
 */
export function doublePress(ms = 500): () => boolean {
  let last = -Infinity;
  return () => {
    const now = performance.now();
    if (now - last < ms) return true;
    last = now;
    return false;
  };
}

/** A button that stays focusable while it cannot be used: aria-disabled, which its handler checks with isBusy(). */
export const setBusy = (button: HTMLElement, busy: boolean): void => button.setAttribute("aria-disabled", String(busy));
export const isBusy = (button: HTMLElement): boolean => button.getAttribute("aria-disabled") === "true";

/**
 * Draws `host` again and puts the keyboard focus back on the control that had it: the same `data-focus` key
 * (chips of a sentence), the same id, or the same button text in a group of the same name.
 */
export function keepFocus(host: Element, redraw: () => void): void {
  const el = document.activeElement as HTMLElement | null;
  const inside = !!el && el !== document.body && host.contains(el);
  const key = inside ? (el!.dataset.focus ?? null) : null;
  const other = inside && !key ? focusKey(host) : null;
  redraw();
  if (key) (host.querySelector(`[data-focus="${CSS.escape(key)}"]`) as HTMLElement | null)?.focus();
  else restoreFocus(host, other);
}

const themeDraws = new WeakMap<object, () => void>();
const themeOwners = new Set<WeakRef<object>>();
let themeListening = false;

/**
 * Calls `draw` on every theme change for as long as `owner` lives. One listener for the whole page holds the
 * owners only weakly and the drawing is kept with each, so a plot that has left the page (the Training tabs draw
 * new plots every epoch, a language switch builds a tab again) can be collected with its canvas; the owners that
 * were collected are forgotten at the next registration or theme change.
 */
export function onThemeChange(owner: object, draw: () => void): void {
  themeDraws.set(owner, draw);
  for (const r of themeOwners) if (!r.deref()) themeOwners.delete(r);
  themeOwners.add(new WeakRef(owner));
  if (themeListening) return;
  themeListening = true;
  document.addEventListener("theme-change", () => {
    for (const r of themeOwners) {
      const o = r.deref();
      if (o) themeDraws.get(o)?.();
      else themeOwners.delete(r);
    }
  });
}
