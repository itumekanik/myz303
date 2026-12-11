/**
 * Chapter 7, Practice tab: the questions of questions.ts, shown by shared/practice-view.js. The experiments use the
 * three trained models and the corpus's sentences the other tabs load (page.ts: lab()).
 */
import { createPractice } from "../../shared/practice-view.js";
import { lab } from "./page.ts";
import { buildPractice, type AttLab } from "./questions.ts";

const attLab = async (): Promise<AttLab> => {
  const l = await lab();
  return {
    vocab: l.vocab,
    index: l.data.index,
    models: l.models,
    heads: l.file.heads,
    rows: [...l.data.train, ...l.data.valid, ...l.data.test],
  };
};

createPractice({ main: "#px-main", toc: "#px-toc", summary: "#px-summary", sections: buildPractice(attLab) });
