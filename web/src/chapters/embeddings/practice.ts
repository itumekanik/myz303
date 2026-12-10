/**
 * Chapter 6, Practice tab: the questions of questions.ts, shown by shared/practice-view.js. The experiments load
 * the three trained models (data/text-models.js) and learn the page's Turkish BPE (about a second) the first time
 * one of them runs.
 */
import { createPractice } from "../../shared/practice-view.js";
import { spaces, tokenizers } from "./page.ts";
import { buildPractice, type EmbLab } from "./questions.ts";

const lab = async (): Promise<EmbLab> => {
  const [s, t] = await Promise.all([spaces(), tokenizers()]);
  return {
    merges: t.tr.merges,
    words: s.file.words,
    counts: s.file.counts,
    dim: s.models["sgns-0"].dim,
    units: { "sgns-0": s.models["sgns-0"].unit, "sgns-1": s.models["sgns-1"].unit, ppmi: s.models.ppmi.unit },
    analogies: s.file.analogies,
    label: s.label,
    names: s.names,
  };
};

createPractice({ main: "#px-main", toc: "#px-toc", summary: "#px-summary", sections: buildPractice(lab) });
