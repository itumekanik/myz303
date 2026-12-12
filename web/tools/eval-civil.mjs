/** Replay the packaged, quantized model with the browser decoder. Node >=22.18, from any directory. */
import assert from "node:assert/strict";
import process from "node:process";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { unpack } from "../src/engines/data.ts";
import { finish } from "../src/engines/run.ts";
import { corpusOf } from "../src/engines/text/corpus.ts";
import { glossary, civilSearch } from "../src/engines/text/civil.ts";
import { gptOf } from "../src/engines/transformer/data.ts";
import { quotePrompt } from "../src/engines/transformer/civil.ts";
import { promptWithRoles, replySteps } from "../src/engines/transformer/chat.ts";

function read(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}
function data(name) {
  const window = {};
  runInNewContext(read("../public/data/" + name + ".js"), { window });
  return structuredClone(window.__AI_DATA__[name]);
}

const file = data("transformer-civil");
const model = await gptOf({ ...data("transformer-models").gpt, weights: file.weights });
const reader = await gptOf({ ...data("transformer-models").gpt, weights: data("transformer-quotation").weights });
const corpus = corpusOf(JSON.parse(new TextDecoder().decode(await unpack(data("text-corpus").json))));
const index = glossary(corpus.docs, file.primer);
const references = new Map(file.primer.map(([key, , target]) => [key, target]));
const decode = (prompt, limit, active = model) => {
  const r = finish(replySteps(active.w, prompt, limit));
  return { text: model.tok.decode(r.ids).trim(), stopped: r.stopped };
};
const run = (q) => decode(promptWithRoles(model.tok, q));
const decline = "Bu soruyu yanıtlamak için yeterli bilgim yok.";
const verbose = process.argv.includes("--verbose");
console.log(
  index.filter((e) => !e.supplemental).length,
  "original glossary entries +",
  index.filter((e) => e.supplemental).length,
  "extra course cards",
);
const suites = process.argv.includes("--postcheck") ? ["civil_postcheck.json"] : ["civil_eval.json", "civil_transfer.json"];
for (const path of suites) {
  const suite = JSON.parse(read(path));
  let exact = 0,
    top1 = 0,
    top3 = 0,
    original = 0,
    declined = 0,
    withheld = 0,
    attempted = 0,
    literal = 0;
  const all = [...suite.reworded, ...suite.unseen];
  for (const [term, question] of all) {
    const reference = references.get(term);
    if (reference) {
      const { text, stopped } = run(question);
      const ok = stopped && text === reference;
      if (ok) exact++;
      if (verbose || !ok) console.log("GPT", question, "→", text);
    }
    const { hits, answer } = civilSearch(index, question);
    const relevant = (h) =>
      h &&
      (term === "kür eksikliği"
        ? h.entry.term.toLocaleLowerCase("tr") === "kür" && h.quote.includes("eksik")
        : h.entry.term.toLocaleLowerCase("tr") === term);
    if (hits.slice(0, 3).some(relevant)) top3++;
    if (relevant(answer)) {
      top1++;
      if (!answer.entry.supplemental) original++;
    } else console.log("SOURCE MISS", question, answer?.entry.term);
    if (!answer) continue;
    assert.ok(answer.entry.passage.includes(answer.quote));
    if (!answer.entry.supplemental) {
      const doc = corpus.docs.find((d) => "corpus/" + d.branch + "/" + d.file === answer.entry.source);
      assert.ok(doc?.text.includes(answer.quote));
    }
    const input = quotePrompt(model, question, answer.quote);
    if (input) {
      attempted++;
      const draft = decode(input.prompt, input.limit, reader);
      if (draft.stopped && draft.text === answer.quote) literal++;
      if (verbose) console.log("DRAFT", draft.text);
    }
    if (verbose) console.log("SOURCE", answer.entry.source, answer.entry.term, "→", answer.quote);
  }
  for (const question of suite.unsupported) {
    const { text, stopped } = run(question);
    if (stopped && text === decline) declined++;
    else console.log("GPT DID NOT DECLINE", question, "→", text);
    if (!civilSearch(index, question).answer) withheld++;
    else console.log("SOURCE NOT WITHHELD", question);
  }
  console.log(
    suite.protocol,
    JSON.stringify({
      exact,
      questions: suite.reworded.length,
      top1,
      top3,
      original,
      sourceQuestions: all.length,
      declined,
      withheld,
      unsupported: suite.unsupported.length,
      literal,
      attempted,
    }),
  );
  if (suite.protocol === "civil-tr-v1") {
    assert.equal(exact, suite.reworded.length);
    assert.equal(top1, all.length);
    assert.equal(original, all.length);
    assert.equal(declined, suite.unsupported.length);
    assert.ok(literal >= 19, "Regression in reproducing selected glossary sentences");
  } else if (suite.protocol === "civil-tr-transfer-1") {
    assert.ok(exact >= 11);
    assert.equal(top1, all.length);
    assert.equal(declined, suite.unsupported.length);
  }
  assert.equal(withheld, suite.unsupported.length);
}

// Repeated definitions are a coverage diagnostic. Some prompts occur in training.
if (process.argv.includes("--sweep")) {
  for (const template of ["{} nedir?", "Bana {} kavramını açıklar mısın?"]) {
    let matched = 0;
    for (const [term, target] of references) {
      const name = term[0].toLocaleUpperCase("tr") + term.slice(1);
      const question = template.replace("{}", name);
      const { text, stopped } = run(question);
      if (stopped && text === target) matched++;
      else console.log("DEFINITION MISS", question, text);
    }
    console.log("Definition coverage", template, matched, "/", references.size);
  }
}
