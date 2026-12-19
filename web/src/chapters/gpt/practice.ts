/**
 * Chapter 9, Practice tab: renders buildGptPractice() via shared/practice-view.js, backed by the page's 1.07M GPT.
 */
import { createPractice } from "../../shared/practice-view.js";
import { gptLab } from "./page.ts";
import { buildGptPractice } from "./questions.ts";

createPractice({
  main: "#px-main",
  toc: "#px-toc",
  summary: "#px-summary",
  sections: buildGptPractice(() => gptLab().then((x) => x.gpt)),
});
