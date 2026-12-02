/**
 * Chapter 5, Practice tab: the questions of questions.ts, shown by shared/practice-view.js. The experiments
 * load the chapter's eight trained models (data/rnn-models.js) the first time one of them runs.
 */
import { createPractice } from "../../shared/practice-view.js";
import { loadModels } from "./page.ts";
import { buildPractice, type RnnLab } from "./questions.ts";

const lab = (): Promise<RnnLab> => loadModels().then((L) => ({ models: L.models }));

createPractice({ main: "#px-main", toc: "#px-toc", summary: "#px-summary", sections: buildPractice(lab) });
