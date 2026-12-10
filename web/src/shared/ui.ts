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

const themeDraws = new WeakMap<object, () => void>();

/**
 * Calls `draw` on every theme change for as long as `owner` lives. The listener holds `owner` only weakly and the
 * drawing is kept with it, so a plot that has left the page (the Training tab draws a new eigenvalue plot every
 * epoch) can be collected with its canvas; its listener then removes itself.
 */
export function onThemeChange(owner: object, draw: () => void): void {
  themeDraws.set(owner, draw);
  const ref = new WeakRef(owner);
  const listener = () => {
    const o = ref.deref();
    if (o) themeDraws.get(o)?.();
    else document.removeEventListener("theme-change", listener);
  };
  document.addEventListener("theme-change", listener);
}
