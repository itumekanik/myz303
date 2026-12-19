/**
 * Chapter 8, the Transformer: registers this chapter's 6 tabs and re-exports the shared data loaders
 * and drawing helpers from ./lab.ts.
 */
import { TABS } from "../../shared/page.ts";

export * from "./lab.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  inside: { tab: "#tab-inside", panel: "#panel-inside", hash: "#ic-yapi" },
  vit: { tab: "#tab-vit", panel: "#panel-vit", hash: "#vit" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});
