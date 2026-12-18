/**
 * Chapter 10, Practice tab: renders buildBertPractice() via shared/practice-view.js.
 */
import { createPractice } from "../../shared/practice-view.js";
import { buildBertPractice } from "./questions.ts";

createPractice({ main: "#px-main", toc: "#px-toc", summary: "#px-summary", sections: buildBertPractice() });
