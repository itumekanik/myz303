/**
 * The preview tool's pure parts (scripts/preview.mjs): folder names, which files are compared with the live
 * site, the comparison itself and the commit check. Building, serving and publishing need git and the network.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { comparedFiles, differences, safeName, sameCommit } from "../../scripts/preview.mjs";

describe("previews (scripts/preview.mjs)", () => {
  it("names a preview folder after its ref", () => {
    assert.equal(safeName("main"), "main");
    assert.equal(safeName("codex/astra-civil-learning"), "codex-astra-civil-learning");
    assert.equal(safeName("v1.11.0"), "v1.11.0");
    assert.equal(safeName("HEAD~2"), "HEAD-2");
    assert.equal(safeName("///"), "ref");
  });

  it("compares the pages and scripts, and the data only when asked", () => {
    const files = {
      "index.html": "a",
      "assets/landing-X.js": "b",
      "assets/landing-X.js.map": "c",
      "data/mnist.js": "d",
      "vendor/tf.min.js": "e",
      "ai-learning-path.zip": "f",
      ".nojekyll": "g",
      "build.json": "h",
    };
    assert.deepEqual(comparedFiles(files), ["assets/landing-X.js", "build.json", "index.html"]);
    assert.deepEqual(comparedFiles(files, true), ["assets/landing-X.js", "build.json", "data/mnist.js", "index.html", "vendor/tf.min.js"]);
  });

  it("lists the files that differ or are missing online", () => {
    const expected = { "index.html": "1", "a.js": "2", "b.js": "3" };
    const actual = { "index.html": "1", "a.js": "9", "b.js": null };
    assert.deepEqual(differences(expected, actual, ["index.html", "a.js", "b.js"]), [
      { path: "a.js", expected: "2", actual: "9" },
      { path: "b.js", expected: "3", actual: null },
    ]);
  });

  it("matches a commit and its abbreviation either way, with at least 7 digits", () => {
    assert.ok(sameCommit("5e622d8a1b2c3d4e", "5e622d8"));
    assert.ok(sameCommit("5e622d8", "5e622d8a1b2c3d4e"));
    assert.ok(!sameCommit("5e622d", "5e622d8a1b2c3d4e"));
    assert.ok(!sameCommit("5e622d9", "5e622d8a1b2c3d4e"));
    assert.ok(!sameCommit("", "5e622d8"));
  });
});
