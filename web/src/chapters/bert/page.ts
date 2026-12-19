/**
 * Chapter 10, BERT: shared tab registration and plotting/UI re-exports.
 */
import { TABS } from "../../shared/page.ts";

export * from "../../shared/plots.ts";
export { keepFocus, onThemeChange } from "../../shared/ui.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  train: { tab: "#tab-train", panel: "#panel-train", hash: "#egitim" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});
