// Salt okunur denetim deneyleri. Node.js >= 22.18, ağ ve tarayıcı gerekmez.
// Çıktı mevcut kaynak ve paketli veriye aittir. Eski hataları doğru sonuç olarak sabitlemez.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { stepFn, zOf } from "../web/src/chapters/perceptron/model.ts";
import { playgroundData, playgroundModel, playgroundEpoch } from "../web/src/chapters/mlp/playground.ts";
import { NET } from "../web/src/engines/net.js";
import { unpack } from "../web/src/engines/data.ts";
import { finish } from "../web/src/engines/run.ts";
import { corpusOf } from "../web/src/engines/text/corpus.ts";
import { paragraphs, words, splitDocuments } from "../web/src/engines/text/text.ts";
import { search, TfIdf } from "../web/src/engines/text/tfidf.ts";
import { gptOf } from "../web/src/engines/transformer/data.ts";
import { MAX_REPLY_TOKENS, promptWithRoles, replySteps } from "../web/src/engines/transformer/chat.ts";
import { checkSourceAnswer } from "../web/src/engines/transformer/answer-check.ts";
import { resolvePointerReply } from "../web/src/engines/transformer/evidence-pointer.ts";
import { retrieve } from "../web/src/chapters/retrieval/cases.ts";
import { Trainer, scoreSteps } from "../web/src/engines/rnn/train.ts";
import { gradientThroughTime } from "../web/src/engines/rnn/cells.ts";
import { ELASTIC, sample } from "../web/src/engines/rnn/quake.ts";
import { corpusData, sentenceRows } from "../web/src/engines/attention/sentences.ts";
import { swapPatches } from "../web/src/engines/transformer/vit.ts";
import { mnist } from "../web/src/engines/cnn/data.ts";

function data(name) {
  const window = {};
  const file = new URL("../web/public/data/" + name + ".js", import.meta.url);
  runInNewContext(readFileSync(file, "utf8"), { window });
  return structuredClone(window.__AI_DATA__[name]);
}
const log = (label, value) => console.log(label, JSON.stringify(value));
const z = zOf([0.1, 0.2], -0.3, [1, 1]);
log("D01 · eşik", { z, y: stepFn(z), expected: 0 });
for (const seed of [1, 2, 3]) {
  const points = playgroundData("moons", seed);
  const out = points.filter(({ x }) => x.some(t => Math.abs(t) > 1.5));
  log("D02 · eski ±1,5 ekseni", { seed, total: points.length, out: out.length, validation: out.filter(x => x.validation).length });
}
const net = playgroundModel(2, 8, "relu", 1, false);
const points = playgroundData("blobs", 1);
const measured = playgroundEpoch(net, points, 3);
const train = points.filter(p => !p.validation);
const bce = train.map(({ x, y }) => {
  const a = NET.forward(net, x).zs.at(-1)[0];
  return Math.max(a, 0) - y * a + Math.log1p(Math.exp(-Math.abs(a)));
});
log("D03 · BCE", { reported: measured.train, fromLogits: bce.reduce((a, b) => a + b) / bce.length });

const trainer = (lr, clip) => new Trainer({
  kind: "linear", H: 2, records: 100, seed: 7, building: ELASTIC, options: { lr, batch: 8, clip, window: 0 }
});
for (const [rate, clip] of [[0.01, 1], [0.1, 0]]) {
  const t = trainer(rate, clip);
  for (let i = 0; i < 5; i++) {
    t.cosine(i, 5);
    finish(t.epochSteps());
  }
  const g = gradientThroughTime(t.model, sample("test", 17, ELASTIC).x, 500).h;
  log("D08 · ham değerler", { rate, clip, second: t.history[1].val, log10at5s: Math.log10(g[250] / g[500]) });
}
const t = trainer(0.01, 1);
t.cosine(0, 40);
finish(t.epochSteps());
t.cosine(1, 40);
const iter = t.epochSteps();
for (let i = 0; i < 81; i++) iter.next();
log("D09 · kesinti", { last: t.history.at(-1).val, current: finish(scoreSteps(t.model, t.val)).nrmse });

const chapters = ["perceptron", "mlp", "cnn", "yolo", "rnn", "embeddings", "attention", "transformer"];
const all = [];
for (const name of chapters) {
  const mod = await import("../web/src/chapters/" + name + "/questions.ts");
  const bank = mod.PRACTICE ?? mod.buildPractice(() => { throw new Error("Bu sayım modeli çalıştırmaz"); });
  const questions = bank.flatMap(group => group.questions);
  const choice = questions.filter(q => q.kind === "choice");
  const longest = lang => choice.filter(q => q.options.every((o, i) =>
    i === q.answer || o.text[lang].length < q.options[q.answer].text[lang].length)).length;
  all.push(...questions);
  log("Ö01 · " + name, { total: questions.length, choice: choice.length, longestTR: longest("tr"), longestEN: longest("en") });
}
log("Ö01 · soru türleri", Object.fromEntries(Object.entries(Object.groupBy(all, q => q.kind)).map(([k, v]) => [k, v.length])));
log("Ö01 · rastgele işaretlemenin beklenen doğrusu", all.filter(q => q.kind === "choice").reduce((n, q) => n + 1 / q.options.length, 0));

const corpus = corpusOf(JSON.parse(new TextDecoder().decode(await unpack(data("text-corpus").json))));
const vocab = data("text-models").words;
const rows = sentenceRows(corpus.docs, vocab);
// d7f35a9 sürümündeki özel exampleOf fonksiyonunun seçim kuralını sabit veriyle yeniden uygula.
for (const branch of corpus.branches) {
  const d = corpusData(corpus.docs, vocab, [branch], undefined, rows);
  const list = d.valid.length ? d.valid : d.test;
  const row = list.find(r => r.words.length >= 8 && r.words.length <= 14) ?? list[0];
  let at = 1;
  for (let i = 1; i < row.words.length - 1; i++) {
    if (row.ids[i] < d.vocab.length && row.words[i].length > row.words[at].length) at = i;
  }
  if (row.ids[at] >= d.vocab.length) log("D14 · eski kuralın üretemeyeceği hedef", [branch, row.words[at]]);
}
const hold = splitDocuments(corpus.docs);
const learn = corpus.docs.filter((_, i) => !hold.has(i));
const valid = splitDocuments(learn, 1, 1);
const question = "Beton kürünün amacı nedir?";
log("Belge ayrımı", { train: learn.length - valid.size, valid: valid.size, test: hold.size,
  curing: learn.flatMap((doc, i) => /(^|\s)kür\b/iu.test(doc.text) && doc.branch === "yapi-malzemesi"
    ? [[doc.file, valid.has(i) ? "valid" : "train"]] : []) });
const main = data("transformer-models");
const file = data("transformer-chat");
const base = await gptOf(main.gpt);
const chat = await gptOf({ ...main.gpt, weights: file.weights });
function generate(model, prompt) {
  const reply = finish(replySteps(model.w, prompt, MAX_REPLY_TOKENS));
  return { text: model.tok.decode(reply.ids).trim(), count: reply.ids.length, stopped: reply.stopped };
}
log("G01 · ham GPT", generate(base, { text: question, ids: base.tok.encode(question) }));
for (const q of [question, "Betona neden kür uygulanır?", "Beton kürü nedir?", "Kür yapılmazsa ne olur?",
  "Su çimento oranı nedir?", "Hidratasyon nedir?", "GPT nedir?", "CNN nedir?"]) {
  const p = promptWithRoles(base.tok, q);
  log("G01 · " + q, { base: generate(base, p), chat: generate(chat, p) });
}
for (const q of ["F₇ kaç kN?", "F₈ kaç kN?"]) log("G03 · " + q, promptWithRoles(base.tok, q).ids);
const packed = data("mnist-test");
const mn = await mnist(packed.images, packed.labels);
const picks = [3, 2, 1, 18, 4, 8, 11, 0, 61, 7, 247, 340];
let edge = 0, changed = 0, equal = 0;
for (let i = 0; i < mn.count; i++) {
  const pixels = mn.pixels.subarray(i * 784, (i + 1) * 784);
  const nonzero = new Set();
  for (let j = 0; j < 784; j++) {
    if (pixels[j]) nonzero.add(Math.floor(j / 112) * 7 + Math.floor((j % 28) / 4));
  }
  for (let p = 0; p < 49; p++) {
    if (p < 7 || p >= 42 || p % 7 === 0 || p % 7 === 6) {
      edge++;
      if (nonzero.has(p)) changed++;
    }
    if (!picks.includes(i)) continue;
    const swapped = swapPatches({ s: { patch: 4 }, side: 7 }, pixels, p, p - p % 7 + (p + 1) % 7);
    if (pixels.every((v, k) => v === swapped[k])) equal++;
  }
}
log("G07 · ViT", { edge, nonempty: changed, equal, total: picks.length * 49 });
for (const lang of ["tr", "en"]) {
  const docs = lang === "tr" ? corpus.docs : corpus.english;
  const parts = paragraphs(docs);
  const v = parts.map(p => p.words);
  const f = new TfIdf(v);
  const matrix = f.matrix(v);
  log("R01 · " + lang, { docs: docs.length, parts: parts.length, df: words(question, lang).map(w => [w, f.df[f.index.get(w)] ?? 0]) });
  for (const q of [question, "beton kürü", "kür nem hidratasyon"]) {
    const hits = search(matrix, f.vector(words(q, lang)), parts.length).filter(hit => hit.score > 0);
    const pos = hits.findIndex(({ row }) => parts[row].text.includes("**kür**"));
    log(lang + " · " + q, { firstGlossaryRank: pos < 0 ? null : pos + 1,
      top: hits.slice(0, 3).map(({ row, score }) => [docs[parts[row].doc].file, +score.toFixed(4), parts[row].text.slice(0, 65)]) });
  }
}
for (const q of ["K-17", "K-42", "12 mm", "18 mm", "ikinci okumada ölçüm günü", "second reading measurement date"]) {
  log("R02–03 · " + q, retrieve(q.startsWith("second") ? "en" : "tr", q, 2).map(hit => [hit.passage.id, hit.score]));
}
for (const [q, text, answer] of [
  ["Kaç kg?", "Kütle 1 500 kg.", "500 kg"], ["Kaç kg?", "Kütle 1\u202f500 kg.", "500 kg"],
  ["Kaç m?", "Değişim − 8 m.", "8 m"], ["Kaç kPa?", "Basınç 8 MPa.", "8"],
  ["Kaç kg?", "Kütle 500 kg.", "500 kg"], ["Kaç kg?", "Kütle 500 g.", "500 kg"],
]) {
  const resolution = resolvePointerReply("Yanıt: " + answer + ". Dayanak: P1.1.",
    [{ id: "P1.1", position: 1, passageId: "P1", text }]);
  const check = checkSourceAnswer(q, resolution);
  log("R04 · miktar", { q, text, answer, verdict: check.verdict, amounts: check.sourceAmounts });
}
