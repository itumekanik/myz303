/**
 * Chapter 9, Practice tab: renders buildGptPractice() via shared/practice-view.js.
 */
import { createPractice } from "../../shared/practice-view.js";
import { buildGptPractice } from "./questions.ts";

createPractice({ main: "#px-main", toc: "#px-toc", summary: "#px-summary", sections: buildGptPractice() });
