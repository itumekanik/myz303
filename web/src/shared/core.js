/*
 * Shared by every chapter page: DOM and number helpers, color scales, the tooltip, the SVG
 * charts, tab navigation with browser history, the theme and language switches and the
 * chapter path under the top bar. Loaded after i18n.js and before the page's own scripts.
 *
 * A page defines TABS = { key: { tab, panel, hash } } in its own script; navigation reads it
 * once the page has loaded (DOMContentLoaded), so the order of the scripts does not matter.
 */

// =====================================================================
// Helpers
// =====================================================================
import { TABS, hooks } from "./page.ts";
import { wireSwitches } from "./switches.ts";
import { CHAPTERS, clearBookmark, saveReadingPlace, storedPlace } from "./chapters.ts";
import { visibleSection } from "./reading.ts";
import { experimentInfo, experimentLabels } from "./experiments.ts";
import { versionLine } from "./version.ts";
import { I18N, L, applyStaticTranslations, t } from "./i18n.js";

export const $ = (selector, root = document) => root.querySelector(selector);
export const SVG_NS = "http://www.w3.org/2000/svg";

/** Creates an HTML element. Text always goes through textContent. */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children) if (child != null) node.append(child);
  return node;
}

export function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) if (value != null) node.setAttribute(key, value);
  return node;
}

export function svgText(x, y, content, cls, anchor = "start") {
  const node = svg("text", { x, y, class: cls, "text-anchor": anchor });
  node.textContent = content;
  return node;
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const cssList = (name) => cssVar(name).split(",").map((s) => s.trim()).filter(Boolean);

// Numbers follow the language: 0,001 and %99,29 in Turkish, 0.001 and 99.29% in English
export const locale = () => (I18N.lang === "en" ? "en-US" : "tr-TR");
export const formats = {};
export function fmtNum(value, digits) {
  const key = `${I18N.lang}:${digits}`;
  formats[key] ??= new Intl.NumberFormat(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return formats[key].format(value);
}
export const pctText = (text) => (I18N.lang === "en" ? `${text}%` : `%${text}`);
export const fmtPct = (value, digits = 2) => pctText(fmtNum(value, digits));
export const fmtInt = (value) => fmtNum(value, 0);
export const fmtTick = (value) => new Intl.NumberFormat(locale(), { maximumSignificantDigits: 2 }).format(value);
/** Probability label: a tiny value shows as "<0.1%" instead of 0.0%. */
export const fmtProb = (p) => (p < 0.001 ? `<${fmtPct(0.1, 1)}` : fmtPct(p * 100, 1));

export function fmtDuration(seconds) {
  if (seconds == null || !isFinite(seconds)) return "—";
  seconds = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(seconds / 3600);
  const min = Math.floor((seconds % 3600) / 60);
  const sec = String(seconds % 60).padStart(2, "0");
  return hrs ? `${hrs}:${String(min).padStart(2, "0")}:${sec}` : `${min}:${sec}`;
}

// =====================================================================
// Color scales & pixel painting
// =====================================================================
export const LUTS = {};

export function hexToRgb(hex) {
  const v = parseInt(hex.replace("#", ""), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

/** Interpolates a list of hex stops into a 256-entry RGB lookup table. */
export function buildLut(stops) {
  const rgb = stops.map(hexToRgb);
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * (rgb.length - 1);
    const k = Math.min(Math.floor(t), rgb.length - 2);
    const f = t - k;
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = rgb[k][c] + (rgb[k + 1][c] - rgb[k][c]) * f;
  }
  return lut;
}

export function readLuts() {
  LUTS.seq = buildLut(cssList("--seq-stops"));   // activations: 0 -> peak
  LUTS.div = buildLut(cssList("--div-stops"));   // filter weights: negative <- 0 -> positive
  LUTS.gray = buildLut(["#000000", "#ffffff"]);  // MNIST images as the model sees them
  LUTS.ramp = buildLut(cssList("--surface-ramp")); // neutral background (Theory: loss surface)

  // Dropout view (Theory): 0-253 is the sequential scale, 254-255 marks a dropped value
  const dropped = hexToRgb(cssVar("--drop-cell"));
  LUTS.drop = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const source = Math.round((i * 255) / 253) * 3;
    for (let c = 0; c < 3; c++) LUTS.drop[i * 3 + c] = i < 254 ? LUTS.seq[source + c] : dropped[c];
  }
}

export function lutColor(name, value) {
  const lut = LUTS[name];
  const j = clamp(Math.round(value), 0, 255) * 3;
  return `rgb(${lut[j]}, ${lut[j + 1]}, ${lut[j + 2]})`;
}

/** Paints a w x h grid of values (0-255, or -1..1 when signed) onto a canvas. */
export function paint(canvas, values, w, h, lutName, signed = false) {
  canvas._paint = [values, w, h, lutName, signed];
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, h);
  const lut = LUTS[lutName];
  for (let i = 0; i < w * h; i++) {
    const v = signed ? (values[i] + 1) * 127.5 : values[i];
    const j = clamp(Math.round(v), 0, 255) * 3;
    image.data[i * 4] = lut[j];
    image.data[i * 4 + 1] = lut[j + 1];
    image.data[i * 4 + 2] = lut[j + 2];
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

export function repaintAll() {
  for (const canvas of document.querySelectorAll("canvas")) {
    if (canvas._repaint) canvas._repaint();            // canvases with extra drawing on top
    else if (canvas._paint) paint(canvas, ...canvas._paint);
  }
}

// =====================================================================
// Tooltip
// =====================================================================
export const tip = $("#tooltip");
export let hoverHost = null;
/** Marks the chart under the pointer (other modules cannot assign hoverHost, an imported binding). */
export const setHoverHost = (host) => { hoverHost = host; };

/** rows: [{ value, label, color? }] — the value leads, the label follows. */
export function showTip(x, y, title, rows = []) {
  tip.replaceChildren();
  if (title) tip.append(h("div", { class: "tip-title", text: title }));
  for (const row of rows) {
    const line = h("div", { class: "tip-row" });
    if (row.color) line.append(h("span", { class: "tip-key", style: `background:${row.color}` }));
    line.append(h("strong", { text: row.value }), h("span", { text: row.label }));
    tip.append(line);
  }
  tip.hidden = false;
  const box = tip.getBoundingClientRect();
  let left = x + 14;
  let top = y + 14;
  if (left + box.width > innerWidth - 8) left = x - 14 - box.width;
  if (top + box.height > innerHeight - 8) top = y - 14 - box.height;
  tip.style.left = `${Math.max(8, left)}px`;
  tip.style.top = `${Math.max(8, top)}px`;
}

export function hideTip() {
  tip.hidden = true;
}

// Charts re-render while training; drop a stale hover once the pointer leaves the chart
document.addEventListener("pointermove", (event) => {
  if (hoverHost && !hoverHost.contains(event.target)) {
    hoverHost._hover = null;
    hoverHost = null;
    hideTip();
  }
}, { passive: true });

export function attachGridTooltip(container, describe) {
  container.addEventListener("pointermove", (event) => {
    const target = event.target.closest("canvas, [data-i]");
    const info = target && container.contains(target) ? describe(target, event) : null;
    if (info) showTip(event.clientX, event.clientY, info.title, info.rows);
    else hideTip();
  });
  container.addEventListener("pointerleave", hideTip);
}

// =====================================================================
// Charts (hand-made SVG)
// =====================================================================
export function niceStep(range, count) {
  const raw = range / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(raw));
  const f = raw / power;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * power;
}

export function linearTicks(min, max, step, format) {
  const ticks = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) {
    ticks.push({ v: +v.toFixed(10), label: format(+v.toFixed(10)) });
  }
  return ticks;
}

export const logFloor = (v) => { const b = 10 ** Math.floor(Math.log10(v)); return v >= 3 * b ? 3 * b : b; };
export const logCeil = (v) => { const b = 10 ** Math.floor(Math.log10(v)); return v <= b ? b : v <= 3 * b ? 3 * b : 10 * b; };

export function logTicks(min, max) {
  const ticks = [];
  for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
    for (const m of [1, 3]) {
      const v = +(m * 10 ** e).toPrecision(3);
      if (v >= min * 0.999 && v <= max * 1.001) ticks.push({ v, label: fmtTick(v) });
    }
  }
  return ticks;
}

/** Debiased exponential moving average (the same smoothing TensorBoard uses). */
export function smooth(values, weight = 0.95) {
  let last = 0;
  return values.map((v, i) => {
    last = last * weight + (1 - weight) * v;
    return last / (1 - weight ** (i + 1));
  });
}

/** Read plotted samples with a native slider, without rebuilding the controls when the chart redraws. */
export function createPlotReader() {
  const summary = h("summary");
  const picker = h("select");
  const seriesLabel = h("span");
  const seriesControl = h("label", {}, seriesLabel, picker);
  const range = h("input", { type: "range", min: 0, max: 0, step: 1, value: 0 });
  const sampleLabel = h("span");
  const sampleControl = h("label", {}, sampleLabel, range);
  const value = h("p", { class: "plot-reader-value" });
  const element = h("details", { class: "plot-reader", hidden: true }, summary,
    h("div", { class: "plot-reader-controls" }, seriesControl, sampleControl), value);
  let sources = [];
  let heading = "";

  function read() {
    const series = sources[picker.selectedIndex];
    if (!element.open || !series) return;
    const point = series.describe(Number(range.value));
    const text = [point.title, ...(point.rows ?? []).map(({ label, value }) => `${label} ${value}`)].join(" · ");
    if (value.textContent !== text) {
      range.setAttribute("aria-valuetext", text);
      value.textContent = text;
    }
  }

  function setLength() {
    const count = sources[picker.selectedIndex]?.count ?? 0;
    const index = Number(range.value);
    const max = Math.max(0, count - 1);
    if (Number(range.max) !== max) range.max = String(max);
    if (index > max) range.value = String(max);
    sampleControl.hidden = count <= 1;
    read();
  }

  range.addEventListener("input", read);
  picker.addEventListener("change", () => {
    range.value = "0";
    setLength();
  });
  element.addEventListener("toggle", read);

  return {
    element,
    update(label, series) {
      sources = series.filter((s) => s.count > 0);
      element.hidden = !sources.length;
      if (!sources.length) return;
      const title = L({ tr: "Grafik değerleri", en: "Chart values" });
      if (heading !== `${title} · ${label}`) {
        heading = `${title} · ${label}`;
        summary.textContent = title;
        summary.setAttribute("aria-label", heading);
        seriesLabel.textContent = L({ tr: "Seri", en: "Series" });
        sampleLabel.textContent = L({ tr: "Örnek", en: "Sample" });
        picker.setAttribute("aria-label", `${seriesLabel.textContent} · ${label}`);
        range.setAttribute("aria-label", `${sampleLabel.textContent} · ${label}`);
      }
      seriesControl.hidden = sources.length <= 1;
      if (sources.length !== picker.options.length || sources.some((s, i) => s.label !== picker.options[i]?.value)) {
        const previous = picker.value;
        picker.replaceChildren(...sources.map((s) => h("option", { value: s.label, text: s.label })));
        if (sources.some((s) => s.label === previous)) picker.value = previous;
      }
      setLength();
    },
  };
}

// A language change can rebuild a whole lesson, replacing open chart readers.
// Match by stable section id and chart order, since titles and series labels change.
document.addEventListener("lang-change", () => {
  for (const reader of document.querySelectorAll("details.plot-reader[open]")) {
    const section = reader.parentElement?.closest("[id]");
    if (!section) continue;
    const id = section.id;
    const ordinal = Array.from(section.querySelectorAll("details.plot-reader")).indexOf(reader);
    const series = reader.querySelector("select").selectedIndex;
    const sample = reader.querySelector("input").value;
    requestAnimationFrame(() => {
      const next = document.getElementById(id)?.querySelectorAll("details.plot-reader")[ordinal];
      if (!next) return;
      next.open = true;
      const picker = next.querySelector("select");
      if (series >= 0 && series < picker.options.length && picker.selectedIndex !== series) {
        picker.selectedIndex = series;
        picker.dispatchEvent(new Event("change"));
      }
      const range = next.querySelector("input");
      range.value = sample;
      range.dispatchEvent(new Event("input"));
    });
  }
}, true);

const chartReaders = new WeakMap();

function updateChart(host, image, label, series) {
  let reader = chartReaders.get(host);
  if (!reader) {
    reader = createPlotReader();
    chartReaders.set(host, reader);
  }
  if (reader.element.parentElement === host && reader.element.previousElementSibling) {
    reader.element.previousElementSibling.replaceWith(image);
  } else {
    host.replaceChildren(image, reader.element);
  }
  reader.update(label, series);
}

/**
 * Line chart with gridlines, a crosshair and a shared tooltip.
 * All series share point indexes; x values start at 1 and step by 1.
 */
export function lineChart(host, o) {
  host._render = () => lineChart(host, o);
  if (!host.clientWidth) { host._w = 0; return; }   // hidden: the resize observer redraws it once shown
  host._w = host.clientWidth;
  const W = host.clientWidth;
  const H = +host.dataset.height || 220;
  const m = { l: 48, r: 16, t: 10, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const xSpan = (o.x.max - o.x.min) || 1;
  const X = (v) => m.l + ((v - o.x.min) / xSpan) * iw;
  const f = o.y.log ? (v) => Math.log10(Math.max(v, o.y.min)) : (v) => v;
  const fMin = f(o.y.min);
  const fSpan = (f(o.y.max) - fMin) || 1;
  const Y = (v) => m.t + ih - ((clamp(f(v), fMin, fMin + fSpan) - fMin) / fSpan) * ih;

  const root = svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": o.label });
  for (const t of o.y.ticks) {
    root.append(svg("line", { x1: m.l, x2: W - m.r, y1: Y(t.v), y2: Y(t.v), class: "gridline" }));
    root.append(svgText(m.l - 8, Y(t.v) + 4, t.label, "tick", "end"));
  }
  for (const v of o.x.grid || []) {
    root.append(svg("line", { x1: X(v), x2: X(v), y1: m.t, y2: m.t + ih, class: "gridline" }));
  }
  for (const t of o.x.ticks) root.append(svgText(X(t.v), H - 6, t.label, "tick", "middle"));
  root.append(svg("line", { x1: m.l, x2: W - m.r, y1: m.t + ih, y2: m.t + ih, class: "baseline" }));

  const count = o.series[0].points.length;
  if (!count) root.append(svgText(m.l + iw / 2, m.t + ih / 2, o.empty, "empty-chart", "middle"));

  for (const s of o.series) {
    if (!s.points.length) continue;
    let d = "";
    s.points.forEach((p, i) => { d += `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`; });
    root.append(svg("path", { d, class: "series-line", "stroke-dasharray": s.dash ?? "", style: `stroke:${s.color};stroke-width:${s.width || 2}px` }));
    if (s.markers) {
      for (const p of s.points) root.append(svg("circle", { cx: X(p[0]), cy: Y(p[1]), r: 4, class: "marker", style: `fill:${s.color}` }));
    }
  }

  updateChart(host, root, o.label, [{ label: o.label, count, describe: o.tooltip }]);
  if (!count) return;

  // Hover layer: the crosshair snaps to the nearest point; one tooltip lists every series
  const cross = svg("line", { y1: m.t, y2: m.t + ih, class: "crosshair", visibility: "hidden" });
  const dots = o.series.filter((s) => s.hoverDot !== false)
    .map((s) => [s, svg("circle", { r: 4, class: "marker", style: `fill:${s.color}`, visibility: "hidden" })]);
  const hit = svg("rect", { x: m.l - 6, y: m.t, width: iw + 12, height: ih, class: "hit" });
  root.append(cross, ...dots.map((d) => d[1]), hit);

  const show = (clientX, clientY) => {
    const box = root.getBoundingClientRect();
    const xValue = o.x.min + (((clientX - box.left) * (W / box.width) - m.l) / iw) * xSpan;
    const i = clamp(Math.round(xValue) - 1, 0, count - 1);
    const xPos = X(o.series[0].points[i][0]);
    cross.setAttribute("x1", xPos);
    cross.setAttribute("x2", xPos);
    cross.setAttribute("visibility", "visible");
    for (const [s, dot] of dots) {
      const p = s.points[i];
      dot.setAttribute("cx", X(p[0]));
      dot.setAttribute("cy", Y(p[1]));
      dot.setAttribute("visibility", "visible");
    }
    const t = o.tooltip(i);
    showTip(clientX, clientY, t.title, t.rows);
    host._hover = [clientX, clientY];
    hoverHost = host;
  };
  hit.addEventListener("pointermove", (e) => show(e.clientX, e.clientY));
  hit.addEventListener("pointerleave", () => {
    host._hover = null;
    cross.setAttribute("visibility", "hidden");
    for (const [, dot] of dots) dot.setAttribute("visibility", "hidden");
    hideTip();
  });
  if (host._hover) show(...host._hover);
}

/** Path for a horizontal bar: square at the baseline, 4px rounded data-end. */
export function barPath(x, y, w, hgt, r = 4) {
  r = Math.min(r, w, hgt / 2);
  return `M${x},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + hgt - r}A${r},${r} 0 0 1 ${x + w - r},${y + hgt}H${x}Z`;
}

export function probabilityChart(host, probabilities, prediction) {
  host._render = () => probabilityChart(host, probabilities, prediction);
  if (!host.clientWidth) { host._w = 0; return; }   // hidden: the resize observer redraws it once shown
  host._w = host.clientWidth;
  const W = host.clientWidth;
  const rowH = 24;
  const thick = 14;
  const m = { l: 24, r: 64, t: 2, b: 2 };
  const H = m.t + m.b + rowH * 10;
  const iw = W - m.l - m.r;
  const chartLabel = t("a.probs");
  const root = svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "list", "aria-label": chartLabel });
  const description = (digit) => ({
    title: `${t("digit")} ${digit}`,
    rows: [{
      value: fmtPct(probabilities[digit] * 100, 2),
      label: digit === prediction ? L({ tr: "tahmin edilen sınıf", en: "predicted class" }) : t("probability"),
      color: digit === prediction ? "var(--series-1)" : "var(--bar-muted)",
    }],
  });

  probabilities.forEach((p, digit) => {
    const y = m.t + digit * rowH;
    const top = digit === prediction;
    const row = svg("g", { class: "bar-row", role: "listitem", "aria-label": `${t("digit")} ${digit}: ${fmtPct(p * 100, 1)}` });
    row.append(svgText(m.l - 12, y + rowH / 2 + 4, String(digit), "bar-label", "middle"));
    const w = p * iw;
    if (w >= 0.5) {
      row.append(svg("path", {
        d: barPath(m.l, y + (rowH - thick) / 2, w, thick),
        class: "bar",
        style: `fill:${top ? "var(--series-1)" : "var(--bar-muted)"}`,
      }));
    }
    const label = fmtProb(p);
    const value = svgText(m.l + w + 6, y + rowH / 2 + 4, label, "bar-value");
    if (top) value.style.fill = "var(--text)";
    row.append(value, svg("rect", { x: 0, y, width: W, height: rowH, fill: "transparent" }));
    const tipFor = (e) => {
      const tip = description(digit);
      showTip(e.clientX, e.clientY, tip.title, tip.rows);
    };
    row.addEventListener("pointermove", tipFor);
    row.addEventListener("pointerleave", hideTip);
    root.append(row);
  });
  updateChart(host, root, chartLabel, [{ label: chartLabel, count: probabilities.length, describe: description }]);
}

/**
 * Calls back in the next frame after `target` changes size. A redraw inside a ResizeObserver
 * callback can change the layout again, which Safari reports as a page error.
 */
export function watchSize(target, callback) {
  let frame = 0;
  const observer = new ResizeObserver(() => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      callback();
    });
  });
  observer.observe(target);
  return {
    disconnect() {
      cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
    },
  };
}

const resizedHosts = new Set();
let resizeFrame = 0;
export const resizeObserver = new ResizeObserver((entries) => {
  for (const entry of entries) resizedHosts.add(entry.target);
  resizeFrame ||= requestAnimationFrame(() => {
    resizeFrame = 0;
    const hosts = [...resizedHosts];
    resizedHosts.clear();
    for (const host of hosts) {
      if (!host.isConnected) {   // a demo rebuilt after a language change: let the old chart go
        resizeObserver.unobserve(host);
        continue;
      }
      if (host._render && host.clientWidth && host.clientWidth !== host._w) host._render();
    }
  });
});
document.querySelectorAll(".chart").forEach((chart) => resizeObserver.observe(chart));

// =====================================================================
// Tabs and navigation
// ---------------------------------------------------------------------
// Switching tabs and jumping to a section are real browser-history steps, so Back / Forward
// return to the previous place at the same scroll position. The address shows where you are
// (#teori/t-bn), so a reload or a shared link opens the same spot.
// =====================================================================
history.scrollRestoration = "manual";   // restored here, once the tab's content is visible
export const nav = { tab: null, section: null, scroll: {} };  // current tab and section, last scroll position in each tab
export const firstTab = () => Object.keys(TABS)[0];
export const glossaryOpenNow = () => Boolean(hooks.glossaryIsOpen?.());

export function parseHash(hash) {
  let text = hash || "";
  try {
    text = decodeURIComponent(text);
  } catch {
    text = "";   // a malformed address opens the first tab
  }
  const [base, section] = text.split("/");
  const tab = Object.keys(TABS).find((key) => TABS[key].hash === base);
  return { tab: tab ?? firstTab(), section: tab && section ? section : null };
}

export const hashFor = (tab, section) => TABS[tab].hash + (section ? `/${section}` : "");

/** Shows a tab without touching the history. */
export function showTab(name) {
  if (!TABS[name]) name = firstTab();
  if (nav.tab && nav.tab !== name) nav.scroll[nav.tab] = window.scrollY;
  nav.tab = name;
  document.body.dataset.tab = name;   // CSS can show things only on some tabs
  for (const [key, tab] of Object.entries(TABS)) {
    const active = key === name;
    $(tab.tab).setAttribute("aria-selected", String(active));
    $(tab.tab).tabIndex = active ? 0 : -1;   // arrow keys move between tabs (see below)
    const panel = $(tab.panel);
    panel.hidden = !active;
    if (active) panel.tabIndex = 0;
    else panel.removeAttribute("tabindex");
  }
  showNotice(null);
  saveReadingPlace(CHAPTER, hashFor(name, nav.section));
  if (lessonCheck) lessonCheck.hidden = name !== chapterOf(CHAPTER).route.tab;
  renderExperimentInfo();
  hideTip();
  document.dispatchEvent(new CustomEvent("tab-shown", { detail: name }));
}

/** The navigation notice under the tabs ({ tr, en } or null), written again when the language changes. */
let notice = null;
function showNotice(text) {
  notice = text;
  const el = $("#nav-notice");
  if (el) el.textContent = text ? L(text) : "";
}
document.addEventListener("lang-change", () => notice && showNotice(notice));

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let scrollRequest = 0;
/** How long a linked section may take to appear: tabs that load data draw it late (10 s on a slow laptop). */
const SECTION_WAIT = 30_000;
/** The scroll behavior to use: smooth only if the reader has not asked for less motion. */
export const scrollMode = (smooth) => (smooth && !reducedMotion.matches ? "smooth" : "instant");

/** Scrolls to a position or a section as soon as it exists (some tabs render lazily). */
export function scrollWhenReady({ y = null, section = null, smooth = false, flash = false, focus = false }) {
  const request = ++scrollRequest;
  const started = performance.now();
  let watcher = null;   // after 4 s of frames: wait for the page to change instead
  let timer = 0;
  let startY = null;    // where the reader was when the waiting began: if they scroll away, they are not moved
  let finished = false;
  const finish = () => {
    finished = true;
    watcher?.disconnect();
    clearTimeout(timer);
  };
  const attempt = () => {
    if (finished) return;
    if (request !== scrollRequest) return finish();
    const waited = performance.now() - started;
    if (section) {
      const target = document.getElementById(section);
      if (target && !target.closest("[hidden]")) {
        for (let d = target.closest("details[data-expand-on-jump]"); d; d = d.parentElement?.closest("details[data-expand-on-jump]")) {
          d.open = true;
        }
      }
      if (target && target.getClientRects().length) {
        finish();
        if (startY !== null && Math.abs(window.scrollY - startY) > 40) return;   // the reader went on meanwhile
        if (target.matches("details[data-expand-on-jump]")) target.open = true;
        target.scrollIntoView({ behavior: scrollMode(smooth), block: "start" });
        if (focus) {   // keyboard users continue from the place they jumped to
          if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
          target.classList.add("nav-target");
          target.focus({ preventScroll: true });
        }
        if (flash) {   // show where the jump landed
          target.classList.remove("nav-flash");
          void target.getBoundingClientRect();
          target.classList.add("nav-flash");
          setTimeout(() => target.classList.remove("nav-flash"), 1800);
        }
        return;
      }
    } else {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room >= y - 2 || waited > 2500) {
        window.scrollTo({ top: y, behavior: "instant" });
        return;
      }
    }
    if (waited < 4000) requestAnimationFrame(attempt);
    else if (section && !watcher && waited < SECTION_WAIT) {
      // a tab that loads its data draws the section later: look again whenever the page changes
      startY = window.scrollY;
      watcher = new MutationObserver(attempt);
      watcher.observe(document.body, { childList: true, subtree: true });
      timer = setTimeout(attempt, SECTION_WAIT - waited);
    } else if (section && waited >= SECTION_WAIT) {
      finish();
      if (section !== nav.section) return;
      nav.section = null;
      history.replaceState({ ...history.state, section: null }, "", hashFor(nav.tab));
      saveReadingPlace(CHAPTER, hashFor(nav.tab));
      showNotice({
        tr: "Bu bağlantıdaki kısım bulunamadı. Sekmenin kendisi gösteriliyor.",
        en: "That section could not be found. Showing the tab itself.",
      });
    }
  };
  attempt();
}

/** Goes to a tab and, optionally, a section in it, as a new history step. */
export function navigate(tab, section = null, { replace = false } = {}) {
  if (!TABS[tab] || (tab === nav.tab && !section)) return;
  if (tab === nav.tab && section === nav.section) {   // already here: back to its start, no new history step
    scrollWhenReady({ section, smooth: true, focus: !glossaryOpenNow() });
    return;
  }
  history.replaceState({ ...history.state, tab: nav.tab, scroll: window.scrollY }, "");   // where Back returns
  const entry = { tab, section, scroll: null, glossary: glossaryOpenNow() };   // an open glossary panel stays open
  if (replace) history.replaceState(entry, "", hashFor(tab, section));
  else history.pushState(entry, "", hashFor(tab, section));
  const sameTab = tab === nav.tab;
  nav.section = section;
  showTab(tab);
  if (section) scrollWhenReady({ section, smooth: sameTab, flash: !sameTab, focus: !glossaryOpenNow() });
  else scrollWhenReady({ y: nav.scroll[tab] ?? 0 });   // back where you were reading in that tab
}

/** The name the other scripts use to switch tabs. */
export const selectTab = (name) => navigate(name);

window.addEventListener("popstate", (event) => {
  const state = event.state || { ...parseHash(location.hash), scroll: null };
  const section = state.section ?? null;
  const panelOnly = state.tab === nav.tab && section === nav.section && Boolean(state.glossary) !== glossaryOpenNow();
  nav.section = section;
  hooks.syncGlossary?.(state);   // the glossary panel opens or closes with the history entry
  if (panelOnly) return;   // only the panel changed: the page stays where it is
  showTab(state.tab);
  if (state.scroll != null) scrollWhenReady({ y: state.scroll });
  else if (state.section) scrollWhenReady({ section: state.section });
  else scrollWhenReady({ y: 0 });
});

// Phones: the top bar slides away while scrolling down (reading) and comes back on the way up
export const phoneWidth = matchMedia("(max-width: 720px)");
export let lastScrollY = window.scrollY;
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  const bar = $(".topbar").offsetHeight;
  if (!phoneWidth.matches || y <= bar) document.body.classList.remove("topbar-away");
  else if (y > lastScrollY + 6) document.body.classList.add("topbar-away");
  else if (y < lastScrollY - 6) document.body.classList.remove("topbar-away");
  lastScrollY = y;
}, { passive: true });

// Keep the current history entry's scroll position up to date, so Forward also lands right
export let scrollSaveTimer = 0;
window.addEventListener("scroll", () => {
  clearTimeout(scrollSaveTimer);
  scrollSaveTimer = setTimeout(() => {
    if (nav.tab) history.replaceState({ ...history.state, tab: nav.tab, scroll: window.scrollY }, "");
  }, 250);
}, { passive: true });

// Sticky bars sit right under the top bar, whose height changes with the window width
new ResizeObserver(() => document.documentElement.style.setProperty("--topbar-h", `${$(".topbar").offsetHeight}px`)).observe($(".topbar"));

// Any element with data-go="tab:section" is a link to that place (data-chapter: on another page)
document.addEventListener("click", (event) => {
  const link = event.target.closest?.("[data-go]");
  if (!link) return;
  event.preventDefault();
  const [tab, section] = link.dataset.go.split(":");
  goToChapterPlace({ chapter: link.dataset.chapter, tab, section: section || null });
  // The link was in the tab just left: keep the keyboard on the page
  if (!section && TABS[tab] && !link.getClientRects().length) $(TABS[tab].tab).focus();
});

export function wireTabs() {
  for (const [key, tab] of Object.entries(TABS)) $(tab.tab).addEventListener("click", () => navigate(key));
  // Tab list keyboard support: ← → Home End move between tabs
  $(".tabs").addEventListener("keydown", (event) => {
    const keys = Object.keys(TABS);
    const i = keys.indexOf(nav.tab);
    const next = { ArrowRight: keys[(i + 1) % keys.length], ArrowLeft: keys[(i - 1 + keys.length) % keys.length],
      Home: keys[0], End: keys[keys.length - 1] }[event.key];
    if (!next) return;
    event.preventDefault();
    navigate(next, null, { replace: true });   // moving along the tabs is not a history step each
    $(TABS[next].tab).focus();
  });
}

// Open the tab (and section) in the address. Waits for the other scripts, so they hear it.
document.addEventListener("DOMContentLoaded", () => {
  wireTabs();
  $(".skip-link")?.addEventListener("click", (event) => {
    event.preventDefault();
    const main = $("#lesson-main");
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: "start" });
  });
  renderLessonRoute();
  const { tab, section } = parseHash(location.hash);
  // A reload returns to where the reader was; a link or a first visit opens its section
  const saved = history.state?.tab === tab ? history.state.scroll : null;
  history.replaceState({ tab, section, scroll: saved ?? null }, "", hashFor(tab, section));
  nav.section = section;
  showTab(tab);
  if (saved != null) scrollWhenReady({ y: saved });
  else if (section) scrollWhenReady({ section });
});


// =====================================================================
// Chapters: the learning path from the perceptron to today's networks
// =====================================================================
/** Every chapter page has <body data-chapter="id">. A chapter without a url is still to come (url: the chapter's page). */
export { CHAPTERS };   // chapters.ts: generated by scripts/build.mjs from src/chapters/*/chapter.json
export const CHAPTER = document.body.dataset.chapter || "cnn";

/** Tab addresses are the same on every chapter page. */
export const TAB_HASHES = { train: "#egitim", infer: "#cikarim", detect: "#tespit", outputs: "#ciktilar", quake: "#deprem", tokenizer: "#tokenizer", space: "#gomme-uzayi", attend: "#dikkat", senses: "#anlamlar", generate: "#uretim", chat: "#sohbet", layers: "#katmanlar", vit: "#vit", inside: "#ic-yapi", play: "#deneme", theory: "#teori", math: "#matematik", code: "#kodlama", practice: "#alistirma" };
export const TAB_NAMES = {
  train: { tr: "Eğitim", en: "Training" }, infer: { tr: "Çıkarım", en: "Inference" }, detect: { tr: "Tespit", en: "Detection" }, outputs: { tr: "Çıktılar", en: "Outputs" }, quake: { tr: "Deprem", en: "Earthquake" }, tokenizer: { tr: "Tokenizer", en: "Tokenizer" }, space: { tr: "Gömme uzayı", en: "Embedding space" }, attend: { tr: "Dikkat haritası", en: "Attention map" }, senses: { tr: "Anlamlar", en: "Meanings" }, generate: { tr: "Üretim", en: "Generate" }, chat: { tr: "Sohbet", en: "Chat" }, layers: { tr: "Katmanlar", en: "Layers" }, vit: { tr: "ViT", en: "ViT" }, inside: { tr: "İç yapı", en: "Inside" }, play: { tr: "Deneme alanı", en: "Playground" },
  theory: { tr: "Teori", en: "Theory" }, math: { tr: "Matematik", en: "Math" }, code: { tr: "Kodlama", en: "Coding" },
  practice: { tr: "Alıştırma", en: "Practice" },
};
export const chapterOf = (id) => CHAPTERS.find((c) => c.id === id);

let cnnContext;
let lastExperiment = "";
function renderExperimentInfo() {
  if (!nav.tab) return;
  const info = experimentInfo(CHAPTER, nav.tab, cnnContext);
  let line = $("#experiment-info");
  if (!line) {
    line = h("dl", { id: "experiment-info" });
    $("#lesson-route").after(line);
  }
  const key = JSON.stringify([nav.tab, I18N.lang, info]);
  if (key === lastExperiment) return;
  lastExperiment = key;
  line.hidden = !info;
  if (info) {
    line.setAttribute("aria-label", L({ tr: "Deney bilgisi", en: "Experiment details" }));
    line.replaceChildren(...info.map((value, index) =>
      h("div", {}, h("dt", { text: L(experimentLabels[index]) }), h("dd", { text: L(value) }))));
  }
}

document.addEventListener("cnn-context", (event) => {
  cnnContext = event.detail;
  renderExperimentInfo();
});
document.addEventListener("lang-change", renderExperimentInfo);

function renderLessonRoute() {
  const route = chapterOf(CHAPTER)?.route;
  if (!route) return;
  const panel = $("#lesson-route");
  const task = h("a", {
    class: "btn primary",
    href: hashFor(route.tab, route.section),
    "data-go": `${route.tab}:${route.section ?? ""}`,
    text: L({ tr: "Deneyi aç →", en: "Open the experiment →" }),
  });
  const motion = route.motion;
  const actions = h("div", { class: "lesson-actions" }, task);
  if (motion) actions.append(h("a", {
    class: "lesson-motion",
    href: hashFor(motion.tab, motion.section),
    "data-go": `${motion.tab}:${motion.section}`,
  }, h("span", { "aria-hidden": "true", text: "▶" }), L(motion.title)));
  panel.replaceChildren(
    h("div", { class: "lesson-question" },
      h("h2", { id: "lesson-route-title", text: L(route.question) }),
      h("p", { text: L(route.task) })),
    actions,
  );
  panel.hidden = false;
}

document.addEventListener("lang-change", renderLessonRoute);

// Keep the question and its interpretation at the actual experiment. A chapter either
// builds a two-column Theory section or gives the experiment a tab of its own.
let lessonCheck;
function renderLessonCheck() {
  const route = chapterOf(CHAPTER)?.route;
  if (!route) return;
  const expanded = lessonCheck?.querySelector("details")?.open;
  const section = route.section && document.getElementById(route.section);
  const final = CHAPTER === "retrieval";
  lessonCheck ??= h("aside", { id: "lesson-check", "aria-labelledby": "lesson-check-title" });
  lessonCheck.hidden = nav.tab !== route.tab;
  lessonCheck.replaceChildren(
    h("div", { class: "lesson-prompt" },
      !section ? h("p", { class: "lesson-task", text: L(route.task) }) : null,
      h("strong", { id: "lesson-check-title", text: L(route.takeaway) }),
      h("details", { open: expanded },
        h("summary", { text: L({ tr: "Örnek açıklamayı göster", en: "Show a worked explanation" }) }),
        h("p", { text: L(route.answer) }))),
    h("a", { class: "btn small", href: hashFor("practice", route.practice), "data-go": `practice:${route.practice}`,
      text: L(final ? { tr: "Bitirme deneyine geç →", en: "Open the final experiment →" }
        : { tr: "İlgili alıştırmaya geç →", en: "Try a related exercise →" }) }),
  );
  if (section) section.append(lessonCheck);
  else $("#lesson-route").after(lessonCheck);
}

// The chapter's document handlers build (and translate) the target section first.
window.addEventListener("DOMContentLoaded", () => {
  renderLessonCheck();
  document.addEventListener("lang-change", renderLessonCheck);
});
/**
 * Section titles ({ id: { tr, en } }) that links can show before, or without, rendering the section.
 * The perceptron chapter's titles live here (its pages read them from here), so the CNN page can
 * name them too; lesson tabs add their own sections when they start.
 */
export const PLACE_TITLES = {
  "rr-intro": { tr: "Kaynak bulma ve kanıta dayalı cevap", en: "Retrieval and evidence-based answers" },
  "rr-why-rag": { tr: "Neden kaynak arama (RAG)?", en: "Why retrieval (RAG)?" },
  "rr-search": { tr: "Kelime ve anlamsal arama, parçalama", en: "Lexical vs. semantic search and chunking" },
  "rr-budget": { tr: "Bağlam penceresi ve k dengesi", en: "Context window and the k trade-off" },
  "rr-grounding": { tr: "Dayanak gösterme: serbest alıntıdan kanıt seçiciye", en: "Grounding: from free quotes to evidence-first" },
  "rr-limits": { tr: "Tek kelime farkı, çelişen kaynaklar ve konum etkisi", en: "One-word contrast, conflicts and position bias" },
  "rr-recap": { tr: "Tüm öğrenme yolunun büyük resmi", en: "The big picture across the learning path" },
  "gp-intro": { tr: "GPT: Attention Is All You Need'den canlı eğitime", en: "GPT: From Attention Is All You Need to live training" },
  "gp-surgery": { tr: "2017 Transformer'dan GPT'ye mimari dönüşüm", en: "Architectural morph: 2017 Transformer → GPT" },
  "gp-causal": { tr: "Tek ileri geçişte T paralel tahmin", en: "T parallel predictions in one pass" },
  "gp-pipeline": { tr: "Sonraki-token eğitiminin 6 aşaması", en: "The 6 phases of next-token training" },
  "gp-preln": { tr: "Post-LN'den Pre-LN'e gradyan otoyolu", en: "Post-LN vs Pre-LN gradient highway" },
  "gp-lifecycle": { tr: "Ön eğitim, SFT ve tercih hizalama", en: "Pretraining, SFT and alignment" },
  "gp-inference": { tr: "Çıkarım ve 2B gömme uzayı simülasyonu", en: "Inference and 2D embedding-space simulation" },
  "gp-kvcache": { tr: "Eğitim paralel, çıkarım sıralı: KV-Cache", en: "Parallel training, sequential inference: KV-Cache" },
  "gp-recap": { tr: "GPT özeti", en: "GPT recap" },
  "gp-studio": { tr: "Canlı GPT Eğitim Stüdyosu", en: "Live GPT Training Studio" },
  "bt-intro": { tr: "BERT: Çift yönlü Kodlayıcı ve MLM", en: "BERT: Bidirectional Encoder & MLM" },
  "bt-surgery": { tr: "2017 Transformer'dan BERT'e mimari dönüşüm", en: "Architectural morph: 2017 Transformer → BERT" },
  "bt-bidir": { tr: "Çift yönlü tam dikkat (T × T)", en: "Full bidirectional attention (T × T)" },
  "bt-mlm": { tr: "Maskeli Dil Modelleme ve 80/10/10", en: "Masked Language Modeling & 80/10/10" },
  "bt-pipeline": { tr: "BERT MLM eğitiminin 6 aşaması", en: "The 6 phases of BERT MLM training" },
  "bt-segments": { tr: "[CLS], [SEP], Segmentler ve RoBERTa", en: "[CLS], [SEP], Segments & RoBERTa" },
  "bt-finetune": { tr: "Tek BERT gövdesi, 4 görev başlığı ve RAG", en: "One BERT backbone, 4 task heads & RAG" },
  "bt-recap": { tr: "BERT özeti", en: "BERT recap" },
  "bt-studio": { tr: "Canlı BERT MLM Eğitim Stüdyosu", en: "Live BERT MLM Training Studio" },
  "rr-generation": { tr: "Kaynaklar ve bağlam penceresi", en: "Sources and the context window" },
  "rr-score-trace": { tr: "Pasaj puanları", en: "Passage scores" },
  "rr-position-lab": { tr: "Konum duyarlılığı laboratuvarı", en: "Position bias lab" },
  "rr-civil-claim": { tr: "İnşaat derlemi ve iddia sınama", en: "Civil corpus & claim check" },
  "rr-benchmarks": { tr: "Kontrollü RAG kanıt kayıtları", en: "Controlled RAG evidence records" },
  "rr-source-contrast": { tr: "Tek kelime farkı laboratuvarı", en: "One-word shift lab" },
  "rr-source-conflict": { tr: "Çelişen kayıtlar laboratuvarı", en: "Conflicting records lab" },
  "rr-course-finish": { tr: "Bitirme deneyi", en: "Final experiment" },
  "gm2-arch": { tr: "Kodlayıcı-Kod Çözücü'den GPT'ye denklem farkı", en: "From Encoder-Decoder to GPT in equations" },
  "gm2-causal": { tr: "Nedensel maske ve paralel tensör boyutları", en: "Causal mask and parallel tensor shapes" },
  "gm2-preln": { tr: "Post-LN ve Pre-LN gradyan akışı", en: "Post-LN vs Pre-LN gradient flow" },
  "gm2-loss": { tr: "Sonraki-token kaybı ve logit gradyanı", en: "Next-token loss and the logit gradient" },
  "gm2-opt": { tr: "Isınma, kosinüs takvimi, kırpma ve AdamW", en: "Warmup, cosine schedule, clipping & AdamW" },
  "gm2-scale": { tr: "12 L d² parametre hesabı ve KV-Cache belleği", en: "12 L d² parameter count and KV-Cache memory" },
  "bm-arch": { tr: "Kodlayıcı-Kod Çözücü'den BERT'e denklem farkı", en: "From Encoder-Decoder to BERT in equations" },
  "bm-bidir": { tr: "Tam T × T çift yönlü dikkat vs. nedensel maske", en: "Full T × T bidirectional attention vs. causal mask" },
  "bm-mlm": { tr: "Maskeli Dil Modelleme (MLM) kaybı ve 80/10/10", en: "Masked Language Modeling (MLM) loss & 80/10/10" },
  "bm-emb": { tr: "3 parçalı gömme: Token + Segment + Konum", en: "3-part embeddings: Token + Segment + Position" },
  "bm-heads": { tr: "İnce ayar başlıkları: [CLS], QA Kesiti ve RAG Havuzlama", en: "Fine-tuning heads: [CLS], Extractive QA & RAG Pooling" },
  "rrm-bm25": { tr: "TF-IDF'ten BM25'e: doygunluk ve uzunluk normalizasyonu", en: "From TF-IDF to BM25" },
  "rrm-rrf": { tr: "Hibrit arama ve RRF (Reciprocal Rank Fusion)", en: "Hybrid search & RRF" },
  "rrm-metrics": { tr: "Arama metrikleri: Recall@k, Precision@k, MRR ve NDCG@k", en: "Retrieval metrics" },
  "rrm-rerank": { tr: "Bi-Encoder vs Cross-Encoder: maliyet ve doğruluk", en: "Bi-Encoder vs Cross-Encoder" },
  "rrm-gates": { tr: "Bağlam bütçesi ve eşik + marj çekimserlik kuralı", en: "Context budget & abstention gates" },
  "rrc-chunk": { tr: "Örtüşmeli parçalama (Chunking + Overlap)", en: "Overlapping chunking" },
  "rrc-hybrid": { tr: "BM25 + Yoğun vektör hibrit arama ve RRF birleştirme", en: "BM25 + dense hybrid RRF" },
  "rrc-budget": { tr: "Bağlam bütçesi paketleme ve çekimserlik kapısı", en: "Context budget & abstention" },
  "rrc-verify": { tr: "Sayı + birim doğrulayıcı ve RAG demosu", en: "Number + unit verifier & RAG demo" },
  "gp-modern": { tr: "Ölçekleme yasaları, bağlam içi öğrenme ve modern GPT", en: "Scaling laws, ICL & modern GPT" },
  "gm2-scaling": { tr: "Ölçekleme yasaları (Chinchilla) ve modern GPT", en: "Scaling laws (Chinchilla) & modern GPT" },
  "gpc-causal": { tr: "CausalSelfAttention: tek maske, paralel eğitim", en: "CausalSelfAttention in PyTorch" },
  "gpc-block": { tr: "Pre-LN GPT yığını ve ağırlık bağlama", en: "Pre-LN GPT stack & Weight Tying" },
  "gpc-kvcache": { tr: "KV-Cache'li generate() döngüsü", en: "KV-Cache generate() loop" },
  "gpc-train-sft": { tr: "Ön eğitim kaydırması ve SFT kayıp maskelemesi", en: "Pretraining shift & SFT masking" },
  "gpc-hf": { tr: "Hugging Face AutoModelForCausalLM", en: "Hugging Face AutoModelForCausalLM" },
  "btc-diff": { tr: "GPT vs BERT: PyTorch'ta 5 satırlık mimari fark", en: "GPT vs BERT in PyTorch" },
  "btc-mlm": { tr: "%15 + 80/10/10 MLM tensör maskeleme döngüsü", en: "15% + 80/10/10 MLM masking loop" },
  "btc-heads": { tr: "Tek gövde, üç görev başlığı: [CLS], NER ve QA", en: "Downstream task heads" },
  "btc-sbert": { tr: "Sentence-BERT (Bi-Encoder): Mean Pooling + Kosinüs", en: "Sentence-BERT Mean Pooling" },
  "btc-hf": { tr: "Hugging Face Türkçe BERT ve mini-BERT demosu", en: "Hugging Face Turkish BERT & demo" },
  "tc-answer-check": { tr: "Cevap kontrolü (önce dayanak)", en: "Answer check (evidence-first)" },
  "tc-evidence-first": { tr: "Önce-dayanak değerlendirmesi", en: "Evidence-first evaluation" },
  "tc-pointer": { tr: "Cümle kimliği değerlendirmesi", en: "Sentence-ID evaluation" },
  "tc-grounded": { tr: "Dayanaklı yanıt değerlendirmesi", en: "Grounded answer evaluation" },
  "tc-assessment": { tr: "Sohbet ve çekimserlik değerlendirmesi", en: "Chat & abstention evaluation" },
  "tw-chat-training": { tr: "SFT kayıp maskelemesi", en: "SFT loss masking" },
  "ai-motion": { tr: "Bir dikkat satırının hesabı", en: "Computing one attention row" },
  "gt-next-motion": { tr: "Görünür girdiler ve hedef", en: "Visible inputs and target" },
  // Chapter 1: Theory, Math and Coding sections of perceptron.html
  "p-intro": { tr: "Perceptron: öğrenen ilk yapay nöron", en: "The perceptron: the first artificial neuron that learns" },
  "p-neuron": { tr: "Bir perceptron nasıl karar verir?", en: "How does a perceptron decide?" },
  "p-boundary": { tr: "Geometri: karar sınırı", en: "Geometry: the decision boundary" },
  "p-rule": { tr: "Öğrenme kuralı", en: "The learning rule" },
  "p-converge": { tr: "Ne zaman öğrenebilir? Doğrusal ayrılabilirlik", en: "When can it learn? Linear separability" },
  "p-xor": { tr: "Sınır: XOR problemi", en: "The limit: the XOR problem" },
  "pm-notation": { tr: "Gösterim ve ileri yayılım", en: "Notation and the forward computation" },
  "pm-geometry": { tr: "Karar sınırının geometrisi", en: "The geometry of the decision boundary" },
  "pm-rule": { tr: "Öğrenme kuralı ve neden işe yaradığı", en: "The learning rule and why it works" },
  "pm-gd": { tr: "Gradyan inişi olarak perceptron", en: "The perceptron as gradient descent" },
  "pm-converge": { tr: "Yakınsama teoremi", en: "The convergence theorem" },
  "pm-xor": { tr: "XOR neden imkânsız?", en: "Why XOR is impossible" },
  "pc-plan": { tr: "Ne yazacağız?", en: "What will we write?" },
  "pc-data": { tr: "Ayarlar ve veri", en: "Settings and data" },
  "pc-step": { tr: "Basamak fonksiyonu", en: "The step function" },
  "pc-class": { tr: "Perceptron sınıfı: başlatma ve tahmin", en: "The Perceptron class: setup and prediction" },
  "pc-fit": { tr: "Öğrenme kuralı: fit", en: "The learning rule: fit" },
  "pc-run": { tr: "Çalıştırmak ve sonucu okumak", en: "Running it and reading the result" },
  "pc-torch": { tr: "Aynısı PyTorch ile", en: "The same in PyTorch" },
  "pc-exercises": { tr: "Alıştırmalar", en: "Exercises" },
  // Chapter 4: Theory and Math sections of yolo.html (the glossary links to them from every page)
  "y-intro": { tr: "Nesne tespiti ve segmentasyon: YOLO nasıl çalışır?", en: "Object detection and segmentation: how does YOLO work?" },
  "y-tasks": { tr: "Ne ve nerede? Dört görev", en: "What and where? Four tasks" },
  "y-iou": { tr: "Kutu ve IoU", en: "Boxes and IoU" },
  "y-grid": { tr: "Tek bakışta: üç ölçekte ızgara", en: "One look: a grid at three scales" },
  "y-nms": { tr: "Çok fazla aday: güven eşiği ve NMS", en: "Too many candidates: the confidence threshold and NMS" },
  "y-masks": { tr: "Maskeler: prototipler ve katsayılar", en: "Masks: prototypes and coefficients" },
  "y-train": { tr: "Nasıl eğitilir?", en: "How is it trained?" },
  "y-metrics": { tr: "Ne kadar iyi? Kesinlik, duyarlılık, mAP", en: "How good? Precision, recall, mAP" },
  "y-read": { tr: "Mühendis sonucu nasıl okur?", en: "How does an engineer read the result?" },
  "yr-intro": { tr: "Eğitim bitti: hangi dosyaya, nasıl bakılır?", en: "Training is over: which files to read, and how?" },
  "yr-folder": { tr: "Eğitim klasörü: hangi dosya, ne zaman?", en: "The training folder: which file, when?" },
  "yr-console": { tr: "Eğitim sürerken: konsoldaki satırlar", en: "While training runs: the console lines" },
  "yr-results": { tr: "results.csv: eğitim nasıl gitti, hangi ağırlık?", en: "results.csv: how did training go, which weights?" },
  "yr-labels": { tr: "labels.jpg: verinin özeti", en: "labels.jpg: a summary of the data" },
  "yr-batches": { tr: "Yığın resimleri: model ne gördü, ne buldu?", en: "Batch pictures: what did the model see and find?" },
  "yr-cm-intro": { tr: "Karışıklık matrisi I: dört kutu", en: "Confusion matrix I: four boxes" },
  "yr-cm-multi": { tr: "Karışıklık matrisi II: üç sınıf (kedi, köpek, fare)", en: "Confusion matrix II: three classes (cat, dog, mouse)" },
  "yr-ap": { tr: "AP ve mAP elle: sıralı bir liste", en: "AP and mAP by hand: a ranked list" },
  "yr-cm-toy": { tr: "Karışıklık matrisi III: tespitte matris", en: "Confusion matrix III: the matrix in detection" },
  "yr-cm-real": { tr: "Karışıklık matrisi IV: bizim modelin matrisi", en: "Confusion matrix IV: our model's matrix" },
  "yr-cm-sem": { tr: "Karışıklık matrisi V: arazi örtüsü, piksel piksel", en: "Confusion matrix V: land cover, pixel by pixel" },
  "yr-curves": { tr: "Hangi eşik? P, R, F1 ve PR eğrileri", en: "Which threshold? The P, R, F1 and PR curves" },
  "yr-recap": { tr: "Eğitim bitince: kontrol listesi", en: "When training ends: a checklist" },
  "ym-notation": { tr: "Gösterim ve boyutlar", en: "Notation and sizes" },
  "ym-boxes": { tr: "Kutunun kodlanması", en: "How a box is encoded" },
  "ym-iou": { tr: "IoU ve IoU kayıpları", en: "IoU and the IoU losses" },
  "ym-cls": { tr: "Sınıf skoru: sigmoid ve ikili çapraz entropi", en: "The class score: sigmoid and binary cross-entropy" },
  "ym-mask": { tr: "Maske: prototiplerin doğrusal birleşimi", en: "The mask: a linear combination of prototypes" },
  "ym-nms": { tr: "NMS: algoritma ve maliyeti", en: "NMS: the algorithm and its cost" },
  "ym-ap": { tr: "Kesinlik, duyarlılık ve AP", en: "Precision, recall and AP" },
  "ym-area": { tr: "Alan ve hatası", en: "Area and its error" },
  // Chapter 5: Theory and Math sections of rnn.html (the glossary links to them from every page)
  "r-intro": { tr: "Tekrarlayan ağlar: depremde bir binanın tepkisini öğrenmek", en: "Recurrent networks: learning a building's response to an earthquake" },
  "r-seq": { tr: "Sıralı veri: sıra önemlidir", en: "Sequences: order matters" },
  "r-cell": { tr: "Bellek: tekrarlayan hücre", en: "Memory: the recurrent cell" },
  "r-physics": { tr: "Fizikle köprü: bina zaten bir RNN", en: "A bridge to physics: the building is an RNN" },
  "r-eigen": { tr: "Ağ binayı tanıdı mı? Özdeğerler", en: "Has the network recognised the building? Eigenvalues" },
  "r-bptt": { tr: "Zamanda geri yayılım", en: "Backpropagation through time" },
  "r-vanish": { tr: "Kaybolan ve patlayan gradyan", en: "Vanishing and exploding gradients" },
  "r-lstm": { tr: "LSTM ve GRU: kapılı bellek", en: "LSTM and GRU: gated memory" },
  "r-read": { tr: "Mühendis sonucu nasıl okur?", en: "How does an engineer read the result?" },
  "rm-notation": { tr: "Gösterim ve parametre sayıları", en: "Notation and parameter counts" },
  "rm-motion": { tr: "Hareket denkleminden RNN'e", en: "From the equation of motion to an RNN" },
  "rm-eigen": { tr: "Özdeğerler, periyot ve sönüm", en: "Eigenvalues, period and damping" },
  "rm-bptt": { tr: "Zamanda geri yayılım", en: "Backpropagation through time" },
  "rm-vanish": { tr: "Kaybolan ve patlayan gradyan", en: "Vanishing and exploding gradients" },
  "rm-lstm": { tr: "LSTM'in denklemleri ve gradyanı", en: "The LSTM's equations and gradient" },
  "rm-gru": { tr: "GRU'nun denklemleri", en: "The GRU's equations" },
  "rm-metrics": { tr: "Ölçüler ve hasar eşiği", en: "Measures and the damage threshold" },
  "r-schematic": { tr: "Zamanda açılmış ağ", en: "The network unrolled in time" },
  "ri-cell": { tr: "Hücrenin içi, adım adım", en: "Inside the cell, step by step" },
  "ri-signals": { tr: "Sinyaller zamanda", en: "Signals over time" },
  "ri-state": { tr: "Aktivasyonsuz RNN'in iki nöronu binanın durumudur", en: "The linear RNN's two neurons are the building's state" },
  "ri-weights": { tr: "Ağırlıklar", en: "The weights" },
  "ri-sat": { tr: "Doyma: tanh ve σ nerede düzleşir?", en: "Saturation: where do tanh and σ go flat?" },
  // Chapter 6: Theory sections of embeddings.html (the glossary links to them from every page)
  "e-intro": { tr: "Tokenizasyon ve gömmeler: metinden vektöre", en: "Tokenization and embeddings: from text to vectors" },
  "e-text": { tr: "Metin bir sayı dizisidir", en: "Text is a sequence of numbers" },
  "e-words": { tr: "Kelimeler ve sözlük", en: "Words and the vocabulary" },
  "e-bpe": { tr: "Harften alt-kelimeye: BPE", en: "From letters to subwords: BPE" },
  "e-cost": { tr: "Tokenizer'ın bedeli", en: "What a tokenizer costs" },
  "e-tfidf": { tr: "One-hot, kelime torbası ve TF-IDF", en: "One-hot, bag of words and TF-IDF" },
  "e-count": { tr: "Dağılım hipotezi ve sayım", en: "The distributional hypothesis and counting" },
  "e-w2v": { tr: "Tahminle öğrenmek: word2vec", en: "Learning by prediction: word2vec" },
  "e-space": { tr: "Gömme uzayını okumak", en: "Reading the embedding space" },
  // Chapter 7: Theory sections of attention.html (the glossary links to them from every page)
  "a-intro": { tr: "Dikkat mekanizması: kelimeler birbirine bakar", en: "The attention mechanism: words look at each other" },
  "a-limit": { tr: "Tek vektörün sınırı", en: "The limit of one vector" },
  "a-dict": { tr: "Yumuşak sözlük: sorgu, anahtar, değer", en: "A soft dictionary: query, key, value" },
  "a-pool": { tr: "Dikkatle ortalama: hangi kelime sayılır?", en: "Averaging with attention: which word counts?" },
  "a-scale": { tr: "Ölçekli iç çarpım ve softmax", en: "Scaled dot product and softmax" },
  "a-self": { tr: "Öz-dikkat: her kelime hem soran hem cevaplayan", en: "Self-attention: every word asks and answers" },
  "a-train": { tr: "Boşluk doldurma: ağırlıklar nasıl öğrenilir?", en: "Filling blanks: how the weights are learned" },
  "a-order": { tr: "Sıra ve konum", en: "Order and position" },
  "a-heads": { tr: "Çok kafalı dikkat ve bağlama göre anlam", en: "Multi-head attention and meaning in context" },
  // Chapter 8: Theory sections of transformer.html
  "gt-intro": { tr: "Transformer: dikkati üst üste koymak", en: "The Transformer: attention, stacked" },
  "gt-block": { tr: "Bir katmandan bir bloğa", en: "From a layer to a block" },
  "gt-next": { tr: "Bir sonraki token: nedensel maske", en: "The next token: the causal mask" },
  "gt-measure": { tr: "Bir dil modelini ölçmek", en: "Measuring a language model" },
  "gt-tokens": { tr: "Token'lar: boşluk da metnin parçası", en: "Tokens: the space is part of the text" },
  "gt-write": { tr: "Metin üretmek: sıcaklık, top-k, top-p", en: "Writing: temperature, top-k, top-p" },
  "gt-facts": { tr: "Akıcı ama doğru mu?", en: "Fluent, but right?" },
  "gt-layers": { tr: "Bloklar ve kafalar", en: "Blocks and heads" },
  "gt-family": { tr: "Kodlayıcı, kod çözücü ve ikisi birden", en: "Encoder, decoder, and both" },
  "gt-pretrain": { tr: "Ön eğitim ve ince ayar", en: "Pretraining and fine-tuning" },
  "gt-vit": { tr: "Görüntüler de bir dizi: ViT", en: "Images are sequences too: ViT" },
  "gt-recap": { tr: "Özet: bir sonraki token, ölçekte", en: "Recap: the next token, at scale" },
  // Chapter 2: Theory, Math and Coding sections of mlp.html
  "ml-intro": { tr: "Çok katmanlı ağ: gizli katmanlar ve geri yayılım", en: "The multilayer network: hidden layers and backpropagation" },
  "ml-act": { tr: "Basamaktan yumuşak eşiğe: aktivasyonlar", en: "From the step to a soft threshold: activations" },
  "ml-hidden": { tr: "Gizli katman: veriyi yeniden çizmek", en: "The hidden layer: redrawing the data" },
  "ml-loss": { tr: "Hatayı ölçmek: kayıp ve gradyan inişi", en: "Measuring the error: the loss and gradient descent" },
  "ml-backprop": { tr: "Geri yayılım: hatayı geriye dağıtmak", en: "Backpropagation: sending the error back" },
  "ml-capacity": { tr: "Kaç nöron yeter? Evrensel yaklaşım", en: "How many neurons? Universal approximation" },
  "ml-general": { tr: "Ezberlemek mi, genellemek mi? Eğitim, doğrulama, test", en: "Memorizing or generalizing? Training, validation, test" },
  "ml-images": { tr: "Görüntülerde MLP ve sınırları", en: "The MLP on images, and its limits" },
  "mm-forward": { tr: "Katmanlar ve ileri yayılım", en: "Layers and the forward pass" },
  "mm-act": { tr: "Aktivasyonlar ve türevleri", en: "Activations and their derivatives" },
  "mm-loss": { tr: "Çapraz entropi ve çıktıdaki gradyan", en: "Cross-entropy and the gradient at the output" },
  "mm-backprop": { tr: "Geri yayılımın dört denklemi", en: "The four equations of backpropagation" },
  "mm-train": { tr: "Eğitim: mini-batch ve başlangıç ağırlıkları", en: "Training: mini-batches and initial weights" },
  "mm-universal": { tr: "Evrensel yaklaşım teoremi", en: "The universal approximation theorem" },
  "mc-plan": { tr: "Ne yazacağız?", en: "What will we write?" },
  "mc-data": { tr: "Ayarlar ve veri", en: "Settings and data" },
  "mc-act": { tr: "Aktivasyon ve türevi", en: "The activation and its derivative" },
  "mc-class": { tr: "MLP sınıfı: ağırlıklar ve ileri yayılım", en: "The MLP class: weights and the forward pass" },
  "mc-backward": { tr: "Geri yayılım: backward", en: "Backpropagation: backward" },
  "mc-fit": { tr: "Eğitim döngüsü: fit", en: "The training loop: fit" },
  "mc-check": { tr: "Gradyanı kontrol etmek", en: "Checking the gradient" },
  "mc-run": { tr: "Çalıştırmak ve sonucu okumak", en: "Running it and reading the result" },
  "mc-torch": { tr: "Aynısı PyTorch ile", en: "The same in PyTorch" },
  "mc-exercises": { tr: "Alıştırmalar", en: "Exercises" },
};

/** Goes to a place on this page, or opens the other chapter's page at that place. */
export function goToChapterPlace({ chapter, tab, section = null }) {
  if (!chapter || chapter === CHAPTER) {
    navigate(tab, section);
    return;
  }
  const target = chapterOf(chapter);
  if (target?.url) location.href = target.url + (TAB_HASHES[tab] || "") + (section ? `/${section}` : "");
}

/** Find the section in view at the time the reader bookmarks it, independently of the last link followed. */
function currentReadingPlace() {
  const panel = $(TABS[nav.tab].panel);
  const candidates = panel.querySelectorAll("article[id], section[id], .card[id], #tc-question");
  const bounds = [...candidates].map((node) => {
    const { top, bottom } = node.getBoundingClientRect();
    return { id: node.id, top, bottom };
  });
  const section = visibleSection(bounds, Math.max(0, $(".topbar").getBoundingClientRect().bottom), innerHeight);
  const node = section ? document.getElementById(section) : null;
  const heading = node?.querySelector("h2, h3, summary");
  const title = (section && PLACE_TITLES[section] && L(PLACE_TITLES[section]))
    || heading?.textContent?.trim() || node?.labels?.[0]?.textContent?.trim() || L(TAB_NAMES[nav.tab]);
  return { section, title, hash: hashFor(nav.tab, section) };
}

function updateBookmark() {
  if (!nav.tab) return;
  const place = currentReadingPlace();
  const pin = storedPlace(true);
  const same = pin?.chapter === CHAPTER && pin.hash === place.hash;
  $("#bookmark-save").textContent = L(same
    ? { tr: "Başlığı güncelle", en: "Update bookmark" }
    : { tr: "Buradan devam et", en: "Resume here" });
  $("#bookmark-clear").hidden = !pin;
  const link = $("#bookmark-link");
  link.hidden = !pin;
  if (pin) {
    const chapter = chapterOf(pin.chapter);
    link.href = chapter.url + pin.hash;
    link.textContent = chapter.short + " · " + L({ tr: "İşareti yeni sekmede aç ↗", en: "Open bookmark in a new tab ↗" });
  } else link.removeAttribute("href");
  $("#bookmark-title").textContent = place.title;
  $("#bookmark-status").textContent = L(same ? {
    tr: "Ana sayfadaki dönüş bağlantısı bu başlığı açar. Deney ayarları saklanmaz.",
    en: "The Home page return link opens this heading. Experiment settings are not saved.",
  } : pin ? {
    tr: "Bu başlığı kaydederseniz önceki yer işaretinin yerini alır. Deney ayarları saklanmaz.",
    en: "Saving this heading replaces your previous bookmark. Experiment settings are not saved.",
  } : {
    tr: "Ana sayfadan bu başlığa dönmek için “Buradan devam et”i seçin. Deney ayarları saklanmaz.",
    en: "Choose “Resume here” to return to this heading from Home. Experiment settings are not saved.",
  });
}

function bookmarkControls() {
  const save = h("button", { id: "bookmark-save", class: "btn small", type: "button" });
  const clear = h("button", { id: "bookmark-clear", class: "btn small", type: "button",
    text: L({ tr: "İşareti kaldır", en: "Remove bookmark" }) });
  const status = h("p", { id: "bookmark-status", role: "status" });
  const blocked = L({ tr: "Tarayıcı kayda izin vermedi. Başlık bağlantısını adres çubuğundan kopyalayın.",
    en: "Storage is unavailable. Copy the heading link from the address bar." });
  save.addEventListener("click", () => {
    const { section, hash } = currentReadingPlace();
    nav.section = section;
    history.replaceState({ ...history.state, section, scroll: window.scrollY }, "", hash);
    saveReadingPlace(CHAPTER, hash);
    const ok = saveReadingPlace(CHAPTER, hash, true);
    updateBookmark();
    status.textContent = ok ? L({
      tr: "Başlık kaydedildi. Ana sayfadaki dönüş bağlantısı bu başlığı açar. Deney ayarları saklanmaz.",
      en: "Bookmark saved. The Home page return link opens this heading. Experiment settings are not saved.",
    }) : blocked;
  });
  clear.addEventListener("click", () => {
    const ok = clearBookmark();
    save.focus({ preventScroll: true });
    updateBookmark();
    status.textContent = ok ? L({ tr: "İşaret kaldırıldı. Artık son açılan yer hatırlanır.",
      en: "Bookmark removed. Home will follow the last opened location." }) : blocked;
  });
  return h("div", { class: "chm-bookmark" }, h("strong", { id: "bookmark-title" }),
    h("div", {}, save, clear), status, h("a", { id: "bookmark-link", target: "_blank", rel: "noopener" }));
}

/** The page title opens a plain disclosure with chapter links. */
export function renderChapters() {
  const button = $("#chapter-btn");
  const menu = $("#chapter-menu");
  if (!button || !menu) return;
  const pathName = L({ tr: "Öğrenme yolu", en: "Learning path" });
  const list = h("ol", { class: "chm-list" });
  CHAPTERS.forEach((c, k) => {
    const current = c.id === CHAPTER;
    const meta = current ? `${c.year} · ${L({ tr: "şu an buradasınız", en: "you are here" })}`
      : c.url ? c.year : `${c.year} · ${L({ tr: "yakında", en: "coming soon" })}`;
    const inner = [
      h("span", { class: "chm-num", text: String(k + 1) }),
      h("span", { class: "chm-text" },
        h("span", { class: "chm-title", text: L(c.title) }),
        h("span", { class: "chm-sub", text: L(c.sub) }),
        h("span", { class: "chm-meta", text: meta })),
    ];
    const item = c.url && !current
      ? h("a", { class: "chm-item", href: c.url }, ...inner)
      : h("span", { class: `chm-item${current ? " current" : " soon"}`, "aria-current": current ? "page" : null }, ...inner);
    list.append(h("li", {}, item));
  });
  menu.setAttribute("aria-label", pathName);
  const home = h("a", { class: "chm-home", href: "index.html" }, L({ tr: "← Ana sayfa", en: "← Home page" }));
  menu.replaceChildren(h("div", { class: "chm-head" }, h("span", { text: pathName }), home), bookmarkControls(), list, versionLine("chm-version"));
  if (!menu.hidden) updateBookmark();
  const here = CHAPTERS.findIndex((c) => c.id === CHAPTER) + 1;
  button.title = `${pathName} · ${L({ tr: "Bölüm", en: "Chapter" })} ${here}/${CHAPTERS.length}`;
}

export function setChapterMenu(open, { focusButton = false } = {}) {
  const button = $("#chapter-btn");
  const menu = $("#chapter-menu");
  if (!button || !menu || open === !menu.hidden) return;
  if (open) {   // just under the top bar, whatever its height at this width
    updateBookmark();
    menu.scrollTop = 0;
    const bar = $(".topbar").getBoundingClientRect();
    menu.style.top = `${Math.round(bar.bottom - menu.parentElement.getBoundingClientRect().top + 6)}px`;
    menu.style.maxHeight = `${Math.max(140, Math.round(window.innerHeight - bar.bottom - 12))}px`;
  }
  menu.hidden = !open;
  button.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("chapter-menu-open", open);
  if (focusButton) button.focus();
}

document.addEventListener("click", (event) => {
  const menu = $("#chapter-menu");
  if (!menu) return;
  if (event.target.closest("#chapter-btn")) setChapterMenu(menu.hidden);
  else if (!event.target.closest("#chapter-menu")) setChapterMenu(false);
});
// Capture phase, so Esc closes only the menu and not the glossary behind it
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || $("#chapter-menu")?.hidden !== false) return;
  event.stopImmediatePropagation();
  setChapterMenu(false, { focusButton: true });
}, true);
// Tab past the last chapter closes it (a click elsewhere is handled above; the window getting
// focus back is not a reason to close it)
$(".brand")?.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setChapterMenu(false);
});
document.addEventListener("lang-change", renderChapters);
renderChapters();

/**
 * The top bar takes one row on a wide screen. The widths in style.css at which it drops the
 * subtitle, then the model badge, then puts the tabs on a row of their own suit the usual fonts;
 * with a wider font, longer badge text or the other language it would wrap earlier and leave the
 * badges alone on a second row. So above 1040px the same steps are also taken here (classes
 * fit-1 … fit-3), one at a time, until the bar fits.
 */
const FIT_STEPS = ["fit-1", "fit-2", "fit-3"];
const stacked = window.matchMedia("(max-width: 1040px)");
function fitTopbar() {
  const bar = $(".topbar");
  if (!bar) return;
  bar.classList.remove(...FIT_STEPS);
  if (stacked.matches) return;   // the stylesheet's own two-row layout
  const wraps = () => {
    const rows = [...bar.children].filter((el) => el.offsetParent !== null).map((el) => el.getBoundingClientRect().top);
    return Math.max(...rows) - Math.min(...rows) > 20;
  };
  for (const step of FIT_STEPS) {
    if (!wraps()) break;
    bar.classList.add(step);
  }
}
if ($(".topbar")) {
  watchSize($(".topbar"), fitTopbar);
  if ($(".badges")) watchSize($(".badges"), fitTopbar);   // badge text that changes (the CNN page's device)
  stacked.addEventListener("change", fitTopbar);
  document.addEventListener("lang-change", fitTopbar);
  document.fonts?.ready.then(fitTopbar);
  fitTopbar();
}


// Theme and language switches (switches.ts). Canvases keep their pixels, so repaint them with
// the new theme's color scales.
wireSwitches();
document.addEventListener("theme-change", () => {
  readLuts();
  repaintAll();
});

applyStaticTranslations();
readLuts();

// Automatic compact section jump bar for long Theory and Outputs tabs
const SECTION_NAV_TABS = [
  { tab: "theory", panel: "#panel-theory" },
  { tab: "outputs", panel: "#panel-outputs" },
];
const navSignatures = new WeakMap();

function syncSectionNavs() {
  for (const { tab, panel: selector } of SECTION_NAV_TABS) {
    const panel = $(selector);
    if (!panel) continue;
    const sections = [...panel.querySelectorAll("article.t-section[id]")];
    const existing = panel.querySelector("nav.section-nav");
    if (sections.length < 4) {
      existing?.remove();
      navSignatures.delete(panel);
      continue;
    }
    const items = sections.map((sec) => ({
      id: sec.id,
      num: sec.querySelector(".t-num")?.textContent?.trim() || "",
      title: sec.querySelector("h2")?.textContent?.trim() || "",
    }));
    const sig = `${I18N.lang}|${items.map((x) => `${x.id}:${x.num}:${x.title}`).join("|")}`;
    const firstSection = sections[0];
    if (existing && navSignatures.get(panel) === sig && existing.nextElementSibling === firstSection) continue;
    navSignatures.set(panel, sig);
    const navEl = h(
      "nav",
      {
        class: "section-nav",
        "aria-label": L({ tr: "Bu sekmedeki kısımlar", en: "Sections in this tab" }),
      },
      h("span", { class: "section-nav-label", text: L({ tr: "Kısımlar:", en: "Jump to:" }) }),
      ...items.map((item) =>
        h(
          "button",
          { type: "button", class: "section-pill", "data-go": `${tab}:${item.id}` },
          item.num ? h("span", { class: "section-pill-num", text: `${item.num}.` }) : null,
          h("span", { text: item.title }),
        ),
      ),
    );
    if (existing) existing.replaceWith(navEl);
    else firstSection.before(navEl);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  syncSectionNavs();
  let frame = 0;
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      syncSectionNavs();
    });
  };
  for (const { panel: selector } of SECTION_NAV_TABS) {
    const panel = $(selector);
    if (panel) new MutationObserver(schedule).observe(panel, { childList: true, subtree: true });
  }
  document.addEventListener("tab-shown", schedule);
  document.addEventListener("lang-change", schedule);
});
