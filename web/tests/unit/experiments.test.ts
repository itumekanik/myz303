import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadChapters } from "../../scripts/chapters.mjs";
import { experimentInfo, experimentLabels } from "../../src/shared/experiments.ts";

test("every interactive chapter tab names its data, model, runtime and a control in both languages", () => {
  const chapters = loadChapters(fileURLToPath(new URL("../../src/chapters", import.meta.url)));
  for (const chapter of chapters) {
    for (const tab of chapter.page.tabs) {
      if (["math", "code", "practice"].includes(tab) || (chapter.id === "retrieval" && tab === "theory")) continue;
      const info = experimentInfo(chapter.id, tab);
      assert.ok(info, chapter.id + " " + tab);
      assert.equal(info.length, experimentLabels.length);
      for (const value of info) for (const language of ["tr", "en"] as const) assert.ok(value[language].trim());
    }
  }
});

test("CNN metadata distinguishes archived, local, live and initial models", () => {
  const reference = { source: "bundled" as const, server: false, initial: false, running: false, reference: true };
  assert.equal(experimentInfo("cnn", "train", reference)?.[1].en, "PyTorch replay");
  const live = { ...reference, reference: false, running: true, source: "new" as const };
  assert.equal(experimentInfo("cnn", "train", live)?.[1].tr, "Sıfırdan eğitim");
  assert.equal(experimentInfo("cnn", "train", live)?.[2].tr, "TensorFlow.js");
  assert.equal(experimentInfo("cnn", "train", { ...live, server: true })?.[2].tr, "Yerel PyTorch");
  const local = { ...live, running: false, source: "local" as const };
  assert.equal(experimentInfo("cnn", "infer", local)?.[1].en, "Saved local CNN");
  assert.equal(experimentInfo("cnn", "infer", { ...local, initial: true })?.[1].en, "Initial weights");
  assert.equal(experimentInfo("yolo", "train")?.[1].tr, "Kayıtlı eğitim");
});
