/**
 * Chapter 11, Practice tab: renders the 10 scored RAG questions via shared/practice-view.js
 * right above the Capstone Final Experiment (#rr-course-finish).
 */
import { createPractice } from "../../shared/practice-view.js";
import { buildRetrievalPractice } from "./questions.ts";

createPractice({
  main: "#px-main",
  toc: "#px-toc",
  summary: "#px-summary",
  sections: buildRetrievalPractice(),
});
