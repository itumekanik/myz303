import assert from "node:assert/strict";
import { test } from "node:test";
import { BOOKMARK, READING_PLACE, savedPlace, visibleSection } from "../../src/shared/reading.ts";

const chapters = [
  { id: "mlp", url: "mlp.html" },
  { id: "cnn", url: "cnn.html" },
];
const place = { chapter: "mlp", hash: "#teori/ml-hidden" };

test("scrolling a long lesson identifies the visible heading under the sticky bar", () => {
  const sections = [
    { id: "ml-act", top: -900, bottom: 20 },
    { id: "ml-hidden", top: -400, bottom: 500 },
    { id: "ml-loss", top: 520, bottom: 900 },
    { id: "hidden", top: 0, bottom: 0 },
  ];
  assert.equal(visibleSection(sections, 70, 700), "ml-hidden");
  assert.equal(
    visibleSection(
      sections.map((item) => ({ ...item, top: item.top - 400, bottom: item.bottom - 400 })),
      70,
      700,
    ),
    "ml-loss",
  );
  assert.equal(visibleSection([], 70, 700), null);
  assert.equal(visibleSection([{ id: "bad/url", top: 10, bottom: 150 }], 70, 700), null);
});

test("a manually pinned heading survives a reload and a new tab writing its automatic position", () => {
  const store = new Map([[BOOKMARK, JSON.stringify(place)]]);
  const storage = { getItem: (key: string) => store.get(key) ?? null };
  store.set(READING_PLACE, JSON.stringify({ chapter: "mlp", hash: "#teori" }));
  assert.deepEqual(savedPlace(storage, chapters), place);
  const other = { chapter: "cnn", hash: "#egitim" };
  store.set(READING_PLACE, JSON.stringify(other));
  assert.deepEqual(savedPlace(storage, chapters), place);
  store.delete(BOOKMARK);
  assert.equal(savedPlace(storage, chapters, true), null);
  assert.deepEqual(savedPlace(storage, chapters), other);
});

test("broken bookmarks cannot redirect the return link or hide a usable automatic entry", () => {
  for (const broken of [
    "{",
    JSON.stringify({ chapter: "missing", hash: "#teori" }),
    JSON.stringify({ ...place, hash: "#teori/../../elsewhere" }),
  ]) {
    assert.deepEqual(savedPlace({ getItem: (key) => (key === BOOKMARK ? broken : JSON.stringify(place)) }, chapters), place);
  }
  assert.equal(
    savedPlace(
      {
        getItem() {
          throw new Error("unavailable");
        },
      },
      chapters,
    ),
    null,
  );
});
