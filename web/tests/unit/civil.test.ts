import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { it } from "node:test";
import assert from "node:assert/strict";
import { civilSearch, contributions, glossary } from "../../src/engines/text/civil.ts";
import { unpack, type Packed } from "../../src/engines/data.ts";
import { corpusOf } from "../../src/engines/text/corpus.ts";
import { search, TfIdf } from "../../src/engines/text/tfidf.ts";
import { gptOf, type TransformerFile } from "../../src/engines/transformer/data.ts";
import { quotePrompt, type CivilFile } from "../../src/engines/transformer/civil.ts";
import { promptWithRoles } from "../../src/engines/transformer/chat.ts";
import { chapterProgress, hasCourseSummary } from "../../src/shared/practice.ts";

function data<T>(name: string): T {
  const window: { __AI_DATA__: Record<string, T> } = { __AI_DATA__: {} };
  runInNewContext(readFileSync(new URL("../../public/data/" + name + ".js", import.meta.url), "utf8"), { window });
  return window.__AI_DATA__[name];
}
const docs = corpusOf(JSON.parse(new TextDecoder().decode(await unpack(data<{ json: Packed }>("text-corpus").json)))).docs;
const file = data<CivilFile>("transformer-civil");
const index = glossary(docs, file.primer);
const answer = (text: string) => civilSearch(index, text).answer;
it("keeps descriptions attached to their headings and distinguishes a purpose from a failure", () => {
  for (const prompt of ["Beton kürünün amacı nedir?", "BETON KÜRÜ NEDİR?", "Beton kurunun amaci nedir?", "Taze beton neden sulanır?"]) {
    const hit = answer(prompt)!;
    assert.equal(hit.entry.branch, "betonarme", prompt);
    assert.ok(hit.quote.includes("hidratasyonu"));
    assert.ok(hit.entry.passage.includes(hit.quote));
  }
  assert.match(answer("Kür yapılmazsa ne olur?")!.quote, /eksik.+geçirimli/);
  assert.match(answer("Kür nasıl yapılır?")!.quote, /sulanır/);
  assert.match(answer("Betonda pas payı neden bırakılır?")!.quote, /korozyon/);
  assert.match(answer("SU ÇİMENTO ORANI nedir?")!.quote, /kütlesi/);
  assert.match(answer("Hiyetograf nedir?")!.quote, /yağış/);
  assert.match(answer("Betonun kür süresi neye bağlıdır?")!.quote, /çimento türüne/);
  assert.match(answer("Su çimento oranı artarsa ne olur?")!.quote, /Aynı çimento ve agregayla/);
  assert.equal(answer("Betonun sınıfı nedir?"), undefined);
  assert.equal(answer("Etriye bir kolonda ne işe yarar?")!.entry.term, "Etriye");
  assert.equal(answer("Kür işlemi betona nasıl bir fayda sağlar?")!.entry.term, "Kür");
});
it("does not offer a definition as a site decision, a measurement or an unrelated currency answer", () => {
  for (const q of [
    "Bu kolon güvenli mi?",
    "Kür 8 gün yeterli mi?",
    "Hangi çimento kullanılmalı?",
    "Kürdan nedir?",
    "Dolar kuru nedir?",
    "Kürsü nedir?",
    "K-42 beton dayanımı kaç MPa?",
    "Kolon ve kirişin farkı nedir?",
    "Numunem sağlam mı?",
    "",
  ])
    assert.equal(answer(q), undefined, q);
  assert.equal(answer("Kolon nedir?")!.entry.supplemental, true);
});
it("keeps the letters a reader typed: kur, kura and kuru are no kür (reviews/13)", () => {
  // other words that fold to kur: exchange rates, a lottery, dry ground
  for (const q of [
    "Kurlar neden yükseldi?",
    "Sterlin kuru nedir?",
    "Altın kuru nedir?",
    "Kura nedir?",
    "Kuru zemin nedir?",
    "Kuru karışım nedir?",
  ])
    assert.equal(answer(q), undefined, q);
  // the same questions without Turkish letters still find kür, and the accusative works when the ü is typed
  for (const q of ["kur nedir", "beton kurunun amaci nedir", "Kürü nasıl yaparız?", "Kür yapılmazsa ne olur?"])
    assert.equal(answer(q)?.entry.term, "Kür", q);
  assert.equal(answer("kiriste donati nedir")?.entry.term, "donatı");
  // a heading that contains a request word is a concept, not a request
  for (const term of ["Güvenlik katsayısı", "Birim fiyat", "Uygunluk denklemi"])
    assert.equal(answer(`${term} nedir?`)?.entry.term.toLocaleLowerCase("tr"), term.toLocaleLowerCase("tr"));
  assert.equal(answer("Birim fiyat kaç TL?"), undefined);
});
it("keeps raw TF-IDF products additive and explicitly counts words outside the index", () => {
  const words = [
    ["beton", "kürü"],
    ["kiriş", "beton"],
    ["fay", "fay", "fay"],
  ];
  const f = new TfIdf(words);
  const matrix = f.matrix(words);
  const query = ["beton", "beton", "kürünün"];
  const [top] = search(matrix, f.vector(query), 1);
  const terms = contributions(f, matrix, query, top.row);
  assert.deepEqual(
    terms.map((t) => t.df),
    [2, 0],
  );
  assert.ok(Math.abs(terms.reduce((s, t) => s + t.product, 0) - top.score) < 1e-10);
});
it("surfaces a genuine tokenizer collision and avoids truncated quote prompts", async () => {
  const base = data<TransformerFile>("transformer-models");
  const model = await gptOf({ ...base.gpt, weights: file.weights });
  const prompt = (text: string) => promptWithRoles(model.tok, text).ids;
  assert.deepEqual(prompt("F₇ kaç kN?"), prompt("F₈ kaç kN?"));
  assert.notDeepEqual(prompt("F7 kaç kN?"), prompt("F8 kaç kN?"));
  assert.ok(prompt("F₇ kaç kN?").includes(1));
  const q = "Beton kürünün amacı nedir?";
  const quote = answer(q)!.quote;
  const input = quotePrompt(model, q, quote)!;
  assert.ok(input.prompt.text.includes(quote));
  assert.ok(input.prompt.ids.length + 1 + input.limit <= model.w.cfg.context);
  assert.equal(quotePrompt(model, q, quote.repeat(5)), null);
  assert.equal(quotePrompt(model, "F₇ kaç kN?", quote), null);
});
it("separates worked items, correct answers, retries and the independent final summary", () => {
  const data = JSON.stringify({
    demo: { total: 8, answers: { a: { status: "correct" }, b: { status: "revealed" }, c: { status: "missed" } } },
  });
  const store = { getItem: (key: string) => (key === "rag-finish-v1" ? "1" : data), setItem: () => {} };
  assert.deepEqual(chapterProgress("demo", store), { total: 8, done: 3, correct: 1, review: 2 });
  assert.ok(hasCourseSummary(store));
  assert.equal(hasCourseSummary(null), false);
});
