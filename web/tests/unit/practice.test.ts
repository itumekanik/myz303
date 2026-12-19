import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { buildPractice, type CnnLab } from "../../src/chapters/cnn/questions.ts";
import { mnist, type Packed } from "../../src/engines/cnn/data.ts";
import { forward } from "../../src/engines/cnn/forward.ts";
import { unpackWeights, type PackedModel } from "../../src/engines/cnn/weights.ts";
import { PRACTICE as MLP_PRACTICE } from "../../src/chapters/mlp/questions.ts";
import { buildPractice as buildYoloPractice, type YoloLab } from "../../src/chapters/yolo/questions.ts";
import { buildPractice as buildRnnPractice, type RnnLab } from "../../src/chapters/rnn/questions.ts";
import { buildPractice as buildEmbPractice, type EmbLab } from "../../src/chapters/embeddings/questions.ts";
import { buildPractice as buildAttPractice, type AttLab } from "../../src/chapters/attention/questions.ts";
import { MODEL_ORDER, weightsOf, type AttentionFile } from "../../src/engines/attention/data.ts";
import { corpusData } from "../../src/engines/attention/sentences.ts";
import type { Weights } from "../../src/engines/attention/model.ts";
import { buildPractice as buildTfPractice, type TfLab } from "../../src/chapters/transformer/questions.ts";
import { buildGptPractice } from "../../src/chapters/gpt/questions.ts";
import { buildRetrievalPractice } from "../../src/chapters/retrieval/questions.ts";
import { gptOf, vitOf, type TransformerFile } from "../../src/engines/transformer/data.ts";
import { corpusOf, modelOf, type CorpusFile, type ModelsFile } from "../../src/engines/text/corpus.ts";
import { unitRows, wordBranches } from "../../src/engines/text/space.ts";
import { trainBPE } from "../../src/engines/text/bpe.ts";
import { countWords } from "../../src/engines/text/text.ts";
import { modelFrom, type Kind, type Model } from "../../src/engines/rnn/cells.ts";
import { createModel, initRuntime, type PackedYolo } from "../../src/engines/yolo/model.ts";
import { gunzipSync } from "node:zlib";
import { fromBase64, unpack } from "../../src/engines/data.ts";
import { PRACTICE } from "../../src/chapters/perceptron/questions.ts";
import { ruleStep, stepFn, trainFromZero, zOf } from "../../src/chapters/perceptron/model.ts";
import { chapterSummary, createProgress, matches, mistakeOf, parseNumber, plainMath, readNumber } from "../../src/shared/practice.ts";

function memoryStore(initial?: string) {
  let data = initial ?? null;
  return {
    getItem: () => data,
    setItem: (_key: string, value: string) => {
      data = value;
    },
    read: () => data,
  };
}

/** A data file, run the way a page runs it. */
function dataFile<T>(name: string): T {
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  const file = join(dirname(fileURLToPath(import.meta.url)), `../../public/data/${name}.js`);
  runInNewContext(readFileSync(file, "utf8"), { window });
  return window.__AI_DATA__![name] as T;
}

let loadedLab: Promise<CnnLab> | null = null;
const cnnLab = (): Promise<CnnLab> => {
  loadedLab ??= (async () => {
    const data = dataFile<{ images: Packed; labels: Packed }>("mnist-test");
    return { weights: unpackWeights(dataFile<PackedModel>("cnn-trained")), test: await mnist(data.images, data.labels) };
  })();
  return loadedLab;
};

/** The YOLO experiments: the instance model in ONNX Runtime (Node) and the Shanghai tile as the browsers decode it. */
let loadedYolo: Promise<YoloLab> | null = null;
const yoloLab = (): Promise<YoloLab> => {
  loadedYolo ??= (async () => {
    const web = join(dirname(fileURLToPath(import.meta.url)), "../..");
    await initRuntime(async () => new Uint8Array(readFileSync(join(web, "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm"))));
    const packed = dataFile<PackedYolo>("yolo-seg");
    const unzip = (b64: string) => new Uint8Array(gunzipSync(fromBase64(b64)));
    const model = await createModel(unzip((packed.onnx as { gzip: string }).gzip), packed.names, packed.size);
    const tile = (
      JSON.parse(readFileSync(join(web, "tests/fixtures/yolo-parity.json"), "utf8")) as {
        practiceTile: { width: number; height: number; rgb: { gzip: string } };
      }
    ).practiceTile;
    return { model, tile: { width: tile.width, height: tile.height, data: unzip(tile.rgb.gzip) } };
  })();
  return loadedYolo;
};

/** The RNN experiments: the eight trained models of data/rnn-models.js, as the page loads them. */
const rnnLab = async (): Promise<RnnLab> => {
  const set = dataFile<{
    buildings: Record<"elastic" | "yielding", { models: Record<Kind, { H: number; state: Record<string, number[]> }> }>;
  }>("rnn-models");
  const models = {} as RnnLab["models"];
  for (const key of ["elastic", "yielding"] as const) {
    models[key] = {} as Record<Kind, Model>;
    for (const kind of ["linear", "rnn", "gru", "lstm"] as Kind[]) {
      const t = set.buildings[key].models[kind];
      models[key][kind] = modelFrom(kind, t.H, t.state);
    }
  }
  return { models };
};

/** The embedding experiments: the three trained models of data/text-models.js and the Turkish BPE, as the page has them. */
let loadedEmb: Promise<EmbLab> | null = null;
const embLab = (): Promise<EmbLab> => {
  loadedEmb ??= (async () => {
    const packed = dataFile<{ json: { gzip: string } }>("text-corpus").json.gzip;
    const corpus = corpusOf(JSON.parse(new TextDecoder().decode(gunzipSync(fromBase64(packed)))) as CorpusFile);
    const file = structuredClone(dataFile<ModelsFile>("text-models"));
    const units = {} as EmbLab["units"];
    let dim = 0;
    for (const name of ["sgns-0", "sgns-1", "ppmi"] as const) {
      const m = await modelOf(file, name);
      dim = m.dim;
      units[name] = unitRows(m.vectors, file.words.length, m.dim);
    }
    const { label, names } = wordBranches(corpus.docs, file.words);
    const merges = trainBPE(countWords(corpus.docs.map((d) => d.words)), 2000);
    return { merges, words: file.words, counts: file.counts, dim, units, analogies: file.analogies, label, names };
  })();
  return loadedEmb;
};

/** The attention experiments: the three models of data/attention-models.js and the corpus's sentences, as the page has them. */
let loadedAtt: Promise<AttLab> | null = null;
const attLab = (): Promise<AttLab> => {
  loadedAtt ??= (async () => {
    const packed = dataFile<{ json: { gzip: string } }>("text-corpus").json.gzip;
    const corpus = corpusOf(JSON.parse(new TextDecoder().decode(gunzipSync(fromBase64(packed)))) as CorpusFile);
    const words = dataFile<ModelsFile>("text-models").words;
    const file = structuredClone(dataFile<AttentionFile>("attention-models"));
    const models = {} as Record<(typeof MODEL_ORDER)[number], Weights>;
    for (const name of MODEL_ORDER) models[name] = await weightsOf(file.models[name]);
    const data = corpusData(corpus.docs, words);
    return { vocab: words, index: data.index, models, heads: file.heads, rows: [...data.train, ...data.valid, ...data.test] };
  })();
  return loadedAtt;
};

/** The Transformer experiments: the GPT and the ViT of data/transformer-models.js and MNIST's test digits, as the page has them. */
let loadedTf: Promise<TfLab> | null = null;
const tfLab = (): Promise<TfLab> => {
  loadedTf ??= (async () => {
    const file = structuredClone(dataFile<TransformerFile>("transformer-models"));
    const digits = dataFile<{ images: Packed; labels: Packed }>("mnist-test");
    const [images, labels] = await Promise.all([unpack(digits.images), unpack(digits.labels)]);
    const count = new DataView(labels.buffer, labels.byteOffset).getUint32(4);
    return {
      gpt: await gptOf(file.gpt),
      vit: await vitOf(file.vit),
      pixels: images.subarray(16, 16 + count * 784),
      labels: labels.subarray(8, 8 + count),
    };
  })();
  return loadedTf;
};

const BANKS = [
  { name: "perceptron", sections: PRACTICE, count: 20, theory: ["p-neuron", "p-boundary", "p-rule", "p-converge", "p-xor", undefined] },
  {
    name: "mlp",
    sections: MLP_PRACTICE,
    count: 28,
    theory: ["ml-act", "ml-hidden", "ml-loss", "ml-backprop", "ml-capacity", "ml-general", "ml-images", undefined],
  },
  {
    name: "cnn",
    sections: buildPractice(cnnLab),
    count: 25,
    theory: ["t-conv", "t-act", "t-pool", "t-softmax", "t-opt", "t-drop", "t-bn", "m-pool", undefined],
  },
  {
    name: "yolo",
    sections: buildYoloPractice(yoloLab),
    count: 42,
    theory: ["y-tasks", "y-iou", "y-grid", "y-nms", "y-masks", "y-train", "y-metrics", "y-read", "yr-cm-intro", "yr-cm-multi", undefined],
  },
  {
    name: "rnn",
    sections: buildRnnPractice(rnnLab),
    count: 31,
    theory: ["r-seq", "r-cell", "r-physics", "r-eigen", "r-bptt", "r-vanish", "r-lstm", "r-read", undefined],
  },
  {
    name: "embeddings",
    sections: buildEmbPractice(embLab),
    count: 33,
    theory: ["e-text", "e-words", "e-bpe", "e-cost", "e-tfidf", "e-count", "e-w2v", "e-space", undefined],
  },
  {
    name: "attention",
    sections: buildAttPractice(attLab),
    count: 30,
    theory: ["a-limit", "a-dict", "a-pool", "a-scale", "a-self", "a-train", "a-order", "a-heads", undefined],
  },
  {
    name: "transformer",
    sections: buildTfPractice(tfLab),
    count: 21,
    theory: ["gt-family", "gt-block", "gt-next", "gt-tokens", "gt-measure", "gt-pretrain", "gt-vit", undefined],
  },
  {
    name: "gpt",
    sections: buildGptPractice(() => tfLab().then((x) => x.gpt)),
    count: 27,
    theory: ["gp-surgery", "gp-causal", "gp-studio", "gp-kvcache", "gp-inference", "gp-lifecycle", "gp-modern", undefined],
  },
  {
    name: "retrieval",
    sections: buildRetrievalPractice(),
    count: 10,
    theory: ["rr-why-rag", "rr-search", "rr-budget", "rr-grounding", "rr-limits"],
  },
];
const questions = BANKS.flatMap((b) => b.sections.flatMap((s) => s.questions));
const L = (text: { en: string }) => text.en;
const texts = (value: unknown): string[] => {
  if (typeof value === "function" || value === null || typeof value !== "object") return [];
  if ("tr" in value && "en" in value) return [String(value.tr), String(value.en)];
  return Object.values(value).flatMap(texts);
};

describe("a typed number (practice.ts)", () => {
  const good: [string, number][] = [
    ["0,3", 0.3],
    ["0.3", 0.3],
    [" -0,15 ", -0.15],
    ["−0.15", -0.15],
    [",5", 0.5],
    [".5", 0.5],
    ["+2", 2],
    ["64", 64],
    ["1,", 1],
  ];
  for (const [text, value] of good) it(`reads "${text}"`, () => assert.equal(parseNumber(text), value));
  for (const text of ["", " ", "abc", "1,2,3", "1.2.3", "1,2.3", "-", ",", "1e3", "Infinity", "NaN", "0x10", "2 3"]) {
    it(`rejects "${text}"`, () => assert.equal(parseNumber(text), null));
  }
  const readings: [string, number[]][] = [
    ["1.024", [1.024, 1024]], // Turkish thousands point, or a decimal point
    ["1,024", [1.024, 1024]],
    ["1024", [1024]],
    ["1.024.000", [1024000]],
    ["1.024,5", [1024.5]],
    ["-1,024.5", [-1024.5]],
    ["0.500", [0.5]], // no thousands group starts with 0
    ["0,3", [0.3]],
    ["abc", []],
    ["1.02.4", []],
  ];
  for (const [text, values] of readings)
    it(`reads "${text}" as ${JSON.stringify(values)}`, () => assert.deepEqual(readNumber(text), values));
  it("accepts a sum's rounding error, not a near miss", () => {
    assert.ok(matches(0.1 + 0.2, 0.3));
    assert.ok(!matches(0.31, 0.3));
  });
  it("knows a typical wrong number, in any of its readings, within the question's tolerance", () => {
    const q = {
      tolerance: 0.006,
      mistakes: [
        { value: 0.3, why: { tr: "log10", en: "log10" } },
        { value: 1024, why: { tr: "bin", en: "thousand" } },
      ],
    };
    assert.equal(mistakeOf(q, readNumber("0,301")), q.mistakes[0]);
    assert.equal(mistakeOf(q, readNumber("1.024")), q.mistakes[1]);
    assert.equal(mistakeOf(q, readNumber("0,5")), null);
    assert.equal(mistakeOf({}, [0.3]), null);
  });
  it("accepts a rounded result within the question's tolerance", () => {
    assert.ok(matches(0.693, 0.69, 0.006));
    assert.ok(matches(0.69, 0.69, 0.006));
    assert.ok(!matches(0.7, 0.69, 0.006));
  });
});

describe("labels for screen readers (practice.ts)", () => {
  it("turns a formula into plain text", () => {
    assert.equal(plainMath(String.raw`\(\hat y = 0\)`), "ŷ = 0");
    assert.equal(plainMath(String.raw`\((1,\ 1,\ -0{,}5)\)`), "(1, 1, -0,5)");
    assert.equal(plainMath(String.raw`yeni \(w_1 =\)`), "yeni w1 =");
    assert.equal(plainMath(String.raw`En küçük \(\eta\) öğrenir`), "En küçük η öğrenir");
    assert.equal(plainMath(String.raw`\(z \le 0\), \(z \ge 1\), \(a \to b\)`), "z ≤ 0, z ≥ 1, a → b");
    assert.equal(plainMath(String.raw`\(\cos(\omega\Delta t) =\)`), "cos(ωΔt) =");
    assert.equal(plainMath(String.raw`\(\partial L/\partial w =\)`), "∂L/∂w =");
  });

  it("leaves no TeX in the name of any input", () => {
    for (const q of questions) {
      const labels = q.kind === "number" ? [q.label] : q.kind === "choice" ? q.options.map((o) => o.text) : q.options;
      for (const label of labels) {
        for (const text of [label.tr, label.en]) {
          const name = plainMath(text);
          assert.ok(name, `${q.id}: an empty name`);
          assert.doesNotMatch(name, /[\\{}_]/, `${q.id}: ${name}`);
        }
      }
    }
  });
});

describe("progress (practice.ts)", () => {
  it("is saved, read back and counted", () => {
    const store = memoryStore();
    const first = createProgress("demo", ["a", "b", "c"], store);
    first.set("a", { status: "correct", pick: 1 });
    first.set("b", { status: "revealed" });
    assert.deepEqual(first.summary(), { total: 3, done: 2, correct: 1 });
    const again = createProgress("demo", ["a", "b", "c"], store);
    assert.deepEqual(again.get("a"), { status: "correct", pick: 1 });
    assert.deepEqual(chapterSummary("demo", store), { total: 3, done: 2 });
  });

  it("preserves answers from another tab and does not restore cleared answers", () => {
    const store = memoryStore();
    const first = createProgress("demo", ["a", "b", "c"], store);
    const second = createProgress("demo", ["a", "b", "c"], store);
    first.set("a", { status: "correct" });
    second.set("b", { status: "missed" });
    assert.deepEqual(createProgress("demo", ["a", "b", "c"], store).summary(), { total: 3, done: 2, correct: 1 });
    first.clear("b");
    second.set("c", { status: "correct" });
    assert.deepEqual(second.summary(), { total: 3, done: 2, correct: 2 });
  });

  it("keeps the other chapters, and forgets a chapter when it is reset", () => {
    const store = memoryStore();
    createProgress("one", ["a"], store).set("a", { status: "correct" });
    const two = createProgress("two", ["b"], store);
    two.set("b", { status: "missed" });
    two.clearAll();
    assert.equal(chapterSummary("two", store), null);
    assert.deepEqual(chapterSummary("one", store), { total: 1, done: 1 });
  });

  it("ignores questions that no longer exist and damaged records", () => {
    const store = memoryStore(
      JSON.stringify({ demo: { total: 3, answers: { gone: { status: "correct" }, a: { status: "nope" }, b: { status: "missed" } } } }),
    );
    const p = createProgress("demo", ["a", "b"], store);
    assert.equal(p.get("a"), undefined);
    assert.deepEqual(p.summary(), { total: 2, done: 1, correct: 0 });
    for (const broken of ["not json", "[]", "null", '{"demo":5}', '{"demo":{"total":"x"}}']) {
      const s = memoryStore(broken);
      assert.equal(chapterSummary("demo", s), null);
      assert.equal(createProgress("demo", ["a"], s).summary().done, 0);
    }
  });

  it("brings the start page's count up to date when the questions change", () => {
    const store = memoryStore(JSON.stringify({ demo: { total: 2, answers: { a: { status: "correct" }, gone: { status: "missed" } } } }));
    assert.deepEqual(chapterSummary("demo", store), { total: 2, done: 2 }); // looks finished
    createProgress("demo", ["a", "b", "c"], store); // the chapter opens with its new questions
    assert.deepEqual(chapterSummary("demo", store), { total: 3, done: 1 });
    const untouched = memoryStore();
    createProgress("demo", ["a"], untouched);
    assert.equal(untouched.read(), null); // nothing is written for a chapter never practised
  });

  it("works without storage, and when writing fails", () => {
    const none = createProgress("demo", ["a"], null);
    none.set("a", { status: "correct" });
    assert.equal(none.summary().done, 1);
    const full = createProgress("demo", ["a"], {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    });
    full.set("a", { status: "correct" });
    assert.equal(full.summary().done, 1);
  });
});

describe("the perceptron model", () => {
  it("outputs 1 only for z > 0", () => {
    assert.equal(stepFn(1e-9), 1);
    assert.equal(stepFn(0), 0);
    assert.equal(stepFn(-1), 0);
  });

  it("applies the rule only after a mistake", () => {
    const model = { w: [0, 0], b: 0 };
    assert.equal(ruleStep(model, [1, 1], 0, 0.5).e, 0);
    assert.deepEqual(model, { w: [0, 0], b: 0 });
    const step = ruleStep(model, [1, 0], 1, 0.5);
    assert.equal(step.e, 1);
    assert.deepEqual(model, { w: [0.5, 0], b: 0.5 });
  });

  it("learns AND, never XOR, and XOR with the product feature", () => {
    const X = [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ];
    const and = trainFromZero(
      X.map((x, i) => ({ x, y: [0, 0, 0, 1][i]! })),
      0.25,
      100,
    );
    assert.ok(and.converged);
    X.forEach((x, i) => assert.equal(stepFn(zOf(and.model.w, and.model.b, x)), [0, 0, 0, 1][i]));
    assert.ok(
      !trainFromZero(
        X.map((x, i) => ({ x, y: [0, 1, 1, 0][i]! })),
        0.25,
        1000,
      ).converged,
    );
    assert.ok(
      trainFromZero(
        X.map(([a, b], i) => ({ x: [a!, b!, a! * b!], y: [0, 1, 1, 0][i]! })),
        0.25,
        200,
      ).converged,
    );
  });
});

describe("the CNN questions and SimpleCNN itself", () => {
  it("flatten to the 1024 values and count the BatchNorm parameters of the real model", async () => {
    const { weights } = await cnnLab();
    assert.equal(forward(weights, new Float32Array(784)).pool2.length, 1024);
    assert.equal(weights["batch2.weight"].length + weights["batch2.bias"].length, 128);
  });

  it("a saved model result is kept, a damaged one is dropped", () => {
    const answers = {
      good: { status: "correct", pick: 2, run: { answer: 2, values: [39, 46] } },
      text: { status: "missed", pick: 0, run: { answer: 2, values: ["<img src=x>"] } },
      none: { status: "missed", pick: 0, run: { answer: "2", values: [1] } },
    };
    const p = createProgress("demo", Object.keys(answers), memoryStore(JSON.stringify({ demo: { total: 3, answers } })));
    assert.deepEqual(p.get("good")?.run, { answer: 2, values: [39, 46] });
    assert.deepEqual(p.get("text"), { status: "missed", pick: 0 });
    assert.deepEqual(p.get("none"), { status: "missed", pick: 0 });
  });
});

for (const bank of BANKS) {
  describe(`the questions of chapter "${bank.name}"`, () => {
    const own = bank.sections.flatMap((s) => s.questions);

    it("have unique ids, in the sections of the Theory tab", () => {
      const ids = own.map((q) => q.id);
      assert.equal(new Set(ids).size, ids.length);
      assert.equal(ids.length, bank.count);
      assert.deepEqual(
        bank.sections.map((s) => s.read.section),
        bank.theory,
      );
    });

    it("are written in both languages", () => {
      for (const text of texts(bank.sections)) assert.ok(text.trim(), "an empty text");
      for (const q of own) {
        assert.notEqual(q.q.tr, q.q.en, q.id);
        assert.notEqual(q.explain.tr, q.explain.en, q.id);
      }
    });

    it("do not give away the answer by its position", () => {
      const positions = new Set(own.filter((q) => q.kind === "choice").map((q) => q.answer));
      assert.ok(positions.size >= 3, "the right option is in the same few places");
    });

    for (const q of own) {
      it(`${q.id}: the stated answer is what the model computes`, async () => {
        if (q.kind === "number") {
          assert.ok(matches(q.compute(), q.answer, q.tolerance), `computed ${q.compute()}, stated ${q.answer}`);
          for (const m of q.mistakes ?? []) {
            // a typical mistake is never the answer, and gets its own explanation, not another one's
            assert.ok(!matches(m.value, q.answer, q.tolerance), `the mistake ${m.value} is the answer`);
            assert.equal(mistakeOf(q, [m.value]), m, `the mistake ${m.value} is taken for another`);
          }
          // a student who rounds the right answer is not told about a mistake they did not make: rounded to the
          // decimals the question asks for, it counts; asked for none, two or three significant digits are no mistake
          const answer: number = q.answer;
          if (q.decimals !== undefined) {
            const rounded = Number(answer.toFixed(q.decimals));
            assert.ok(matches(rounded, answer, q.tolerance), `${rounded}, the answer to ${q.decimals} decimals, is not taken`);
          } else
            for (const digits of [2, 3]) {
              const rounded = Number(answer.toPrecision(digits));
              const mistake = mistakeOf(q, [rounded]);
              assert.equal(mistake, null, `the answer rounded to ${rounded} reads as the mistake ${mistake?.value}`);
            }
        } else if (q.kind === "model") {
          const run = await q.run();
          const text = q.describe(run.values);
          assert.equal(run.answer, q.answer, L(text));
          assert.ok(q.answer >= 0 && q.answer < q.options.length);
          assert.ok(text.tr && text.en);
          assert.ok(run.values.every((v) => Number.isFinite(v)));
        } else if (q.kind === "predict") {
          const run = q.run();
          assert.equal(run.answer, q.answer, L(run.result));
          assert.ok(q.answer >= 0 && q.answer < q.options.length);
          assert.ok(run.result.tr && run.result.en);
        } else {
          assert.ok(q.answer >= 0 && q.answer < q.options.length);
          if (q.compute) assert.equal(q.compute(), q.answer);
          q.options.forEach((option, k) => {
            if (k !== q.answer) assert.ok(option.why, `option ${k} does not say why it is wrong`);
          });
        }
      });
    }
  });
}
