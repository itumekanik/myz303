/**
 * Chapter 8, Practice tab: the questions of questions.ts, shown by shared/practice-view.js. The experiments use the
 * page's GPT (gptLab(): no corpus needed) and the ViT with MNIST's test digits (vitLab()), as the other tabs load them.
 */
import { createPractice } from "../../shared/practice-view.js";
import { gptLab, vitLab } from "./page.ts";
import { buildPractice, type TfLab } from "./questions.ts";

let tfPromise: Promise<TfLab> | null = null;

const tfLab = (): Promise<TfLab> => {
  tfPromise ??= (async () => {
    const [{ gpt }, v] = await Promise.all([gptLab(), vitLab()]);
    return { gpt, vit: v.vit, pixels: v.pixels, labels: v.labels };
  })();
  tfPromise.catch(() => (tfPromise = null));
  return tfPromise;
};

createPractice({ main: "#px-main", toc: "#px-toc", summary: "#px-summary", sections: buildPractice(tfLab) });
