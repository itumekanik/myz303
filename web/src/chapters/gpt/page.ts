/**
 * Chapter 9, GPT: shared tab registration (7 Decoder-only GPT tabs) and plotting/UI/lab re-exports.
 */
import { TABS } from "../../shared/page.ts";

export * from "../transformer/lab.ts";
export { onThemeChange } from "../../shared/ui.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  train: { tab: "#tab-train", panel: "#panel-train", hash: "#egitim" },
  generate: { tab: "#tab-generate", panel: "#panel-generate", hash: "#uretim" },
  chat: { tab: "#tab-chat", panel: "#panel-chat", hash: "#sohbet" },
  layers: { tab: "#tab-layers", panel: "#panel-layers", hash: "#katmanlar" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});
