import assert from "node:assert/strict";
import { it } from "node:test";
import { retrieve, retrievalTokens } from "../../src/chapters/retrieval/cases.ts";
import { words } from "../../src/engines/text/text.ts";

it("preserves IDs and values in retrieval while keeping the original embeddings experiment unchanged", () => {
  assert.deepEqual(retrievalTokens("K‑17 C30/37 İLK 12,5 mm 8 m²"), ["k-17", "c30/37", "ilk", "12,5", "mm", "8", "m²"]);
  assert.deepEqual(words("K-17 C30/37"), ["k", "c"]);
  assert.deepEqual(
    retrieve("tr", "K-17", 3)
      .map(({ passage }) => passage.id)
      .sort(),
    ["P1", "P2"],
  );
  assert.deepEqual(retrieve("tr", "K-42", 3), []);
  assert.deepEqual(
    retrieve("tr", "N-42", 3).map(({ passage }) => passage.id),
    ["P3"],
  );
});

it("resolves mentions to distinct sentences even when two readings have identical passage scores", () => {
  for (const language of ["tr", "en"] as const) {
    const [first] = retrieve(language, "12 mm", 3);
    const [second] = retrieve(language, "18 mm", 3);
    assert.equal(first.score, second.score);
    assert.deepEqual(first.mentions, [{ id: "P1.2", matches: ["12"] }]);
    assert.deepEqual(second.mentions, [{ id: "P1.1", matches: ["18"] }]);
  }
});

it("keeps the word-only baseline for the two search and cutoff demonstrations", () => {
  assert.deepEqual(
    retrieve("tr", "numune ölçüm", 3).map((hit) => hit.passage.id),
    ["P1", "P3"],
  );
  assert.deepEqual(
    retrieve("tr", "ikinci okumada ölçüm günü", 2).map((hit) => hit.passage.id),
    ["P1", "P3"],
  );
  assert.deepEqual(
    retrieve("en", "second reading measurement date", 2).map((hit) => hit.passage.id),
    ["P1", "P2"],
  );
});
