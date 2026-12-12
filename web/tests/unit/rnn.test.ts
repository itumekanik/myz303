/**
 * Chapter 5's engine (engines/rnn) against Python: tests/fixtures/rnn-parity.json and public/data/rnn-models.js
 * were written by tools/export_rnn_assets.py from the runs of RNN_Earthquake.py.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import {
  backward,
  createModel,
  forward,
  KINDS,
  modelFrom,
  mseGrad,
  partsOf,
  predict,
  TORCH_NAMES,
  X_SCALE,
  Y_SCALE,
  zeroState,
  type Kind,
} from "../../src/engines/rnn/cells.ts";
import { eigenvalueOf, eigenvalues, nrmse, percentile, periodDamping } from "../../src/engines/rnn/metrics.ts";
import {
  ELASTIC,
  FREE_SEEDS,
  freeSample,
  groundMotion,
  PGA,
  Rand,
  response,
  sample,
  SEEDS,
  YIELDING,
  type Building,
  type Split,
} from "../../src/engines/rnn/quake.ts";
import { finish, scoreSteps, Trainer } from "../../src/engines/rnn/train.ts";
import { sameInputMoments, TOY, toyOutputs, toySteps } from "../../src/chapters/rnn/lessons.ts";

const web = join(dirname(fileURLToPath(import.meta.url)), "../..");

interface Fixture {
  records: {
    split: Split;
    index: number;
    building: Building & { cy: number | null };
    meta: { pga: number; fg: number };
    x: number[];
    y: number[];
  }[];
  models: Record<string, { pred: number[]; loss120: number; grad120: Record<string, number[]> }>;
  thresholds: Record<string, number>;
}
const fixture = JSON.parse(readFileSync(join(web, "tests/fixtures/rnn-parity.json"), "utf8")) as Fixture;

interface ModelSet {
  buildings: Record<
    "elastic" | "yielding",
    { building: Building; models: Record<Kind, { H: number; state: Record<string, number[]>; test: { nrmse: number }; params: number }> }
  >;
}
function modelSet(): ModelSet {
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(readFileSync(join(web, "public/data/rnn-models.js"), "utf8"), { window });
  return window.__AI_DATA__!["rnn-models"] as ModelSet;
}
const set = modelSet();

/** The largest difference, divided by the largest value of the reference. */
function relDiff(a: ArrayLike<number>, ref: ArrayLike<number>): number {
  let worst = 0;
  let scale = 1e-300;
  for (let i = 0; i < ref.length; i++) {
    worst = Math.max(worst, Math.abs(a[i] - ref[i]));
    scale = Math.max(scale, Math.abs(ref[i]));
  }
  return worst / scale;
}

const LINEAR_NAMES: Record<string, string> = { wih: "U", whh: "W", wout: "V", d: "D" };

describe("rnn: the earthquake generator", () => {
  it("compares two actual moments even below 0.08 g, without inventing a fallback pair", () => {
    const main = sample("test", 17, ELASTIC);
    assert.deepEqual(sameInputMoments(main.x, main.y), [346, 428]);
    const weak = freeSample(FREE_SEEDS, 0.05, ELASTIC);
    const pair = sameInputMoments(weak.x, weak.y);
    assert.ok(pair);
    const [a, b] = pair;
    assert.ok(b - a >= 60);
    assert.ok(Math.abs(weak.x[a] - weak.x[b]) <= 0.004);
    assert.ok(Math.abs(weak.y[a] - weak.y[b]) > 0.1);
    assert.equal(sameInputMoments([0, 0], [0, 1]), null);
  });

  it("makes the same records as RNN_Earthquake.py (seed, soil, envelope, PGA, Newmark, bilinear spring)", () => {
    for (const r of fixture.records) {
      const [lo, hi] = PGA[r.split];
      const m = groundMotion(SEEDS[r.split] + r.index, lo, hi);
      assert.equal(m.pga, r.meta.pga, "the numbers drawn are exactly the same");
      assert.equal(m.fg, r.meta.fg);
      assert.ok(relDiff(m.x, r.x) < 1e-12, `${r.split} ${r.index}: ground acceleration`);
      const b = { ...r.building, cy: r.building.cy ?? Infinity };
      assert.ok(relDiff(response(m.acc, b), r.y) < 1e-12, `${r.split} ${r.index}: roof displacement`);
    }
  });

  it("draws uniform numbers in [0, 1) and normal numbers with mean 0 and variance 1", () => {
    const r = new Rand(42);
    let s = 0;
    let s2 = 0;
    for (let i = 0; i < 20000; i++) {
      const u = r.uniform();
      assert.ok(u >= 0 && u < 1);
      const g = r.gauss();
      s += g;
      s2 += g * g;
    }
    assert.ok(Math.abs(s / 20000) < 0.03);
    assert.ok(Math.abs(s2 / 20000 - 1) < 0.05);
  });

  it("makes a random earthquake of no set; another PGA is the same earthquake, scaled", () => {
    const sets = Object.values(SEEDS);
    assert.ok(FREE_SEEDS > Math.max(...sets) + 200, "no set reaches the free seeds");
    const peak = (v: ArrayLike<number>) => Math.max(...Array.from(v, Math.abs));
    const a = freeSample(FREE_SEEDS + 4321, 0.2, ELASTIC);
    const b = freeSample(FREE_SEEDS + 4321, 0.6, ELASTIC);
    assert.ok(Math.abs(peak(a.x) - 0.2) < 1e-12, "the PGA is the one chosen");
    assert.equal(a.motion.fg, b.motion.fg);
    assert.ok(
      relDiff(
        b.x,
        a.x.map((v) => 3 * v),
      ) < 1e-12,
      "three times the PGA, three times the record",
    );
    assert.ok(
      relDiff(
        b.y,
        a.y.map((v) => 3 * v),
      ) < 1e-9,
      "and three times the linear building's response",
    );
    // the yielding building does not scale: it yields under the stronger one
    const ya = freeSample(FREE_SEEDS + 4321, 0.2, YIELDING);
    const yb = freeSample(FREE_SEEDS + 4321, 0.6, YIELDING);
    assert.ok(
      relDiff(
        yb.y,
        ya.y.map((v) => 3 * v),
      ) > 0.05,
    );
  });
});

describe("rnn: the cells", () => {
  it("isolates the effect of the input history from the cell biases", () => {
    const example = toyOutputs();
    const baseline = toyOutputs(toySteps(TOY.x.map(() => 0)));
    assert.equal(example[0], baseline[0]);
    assert.notEqual(baseline[0], 0);
    assert.equal(TOY.x[4], 0);
    assert.equal(example[4].toFixed(3), "-0.850");
    assert.equal(baseline[4].toFixed(3), "-0.450");
    assert.ok(Math.abs(example[7] - baseline[7]) < Math.abs(example[4] - baseline[4]));
  });

  it("backpropagation through time matches finite differences, for every cell", () => {
    for (const kind of KINDS) {
      const H = kind === "linear" ? 2 : 3;
      const m = createModel(kind, H, 5);
      const r = new Rand(9);
      const x = Float64Array.from({ length: 12 }, () => r.gauss());
      const y = Float64Array.from({ length: 12 }, () => r.gauss());
      const init = zeroState(m);
      init.h.fill(0.3);
      if (kind === "lstm") init.c.fill(-0.2);
      const lossOf = () => mseGrad(forward(m, x, 2, 10, init).y, y, 2, 8, new Float64Array(8));
      const tr = forward(m, x, 2, 10, init);
      const dy = new Float64Array(8);
      mseGrad(tr.y, y, 2, 8, dy);
      const grad = new Float64Array(m.params.length);
      backward(m, tr, x, 2, dy, grad);
      const num = new Float64Array(m.params.length);
      for (let i = 0; i < m.params.length; i++) {
        const keep = m.params[i];
        m.params[i] = keep + 1e-5;
        const lp = lossOf();
        m.params[i] = keep - 1e-5;
        const lm = lossOf();
        m.params[i] = keep;
        num[i] = (lp - lm) / 2e-5;
      }
      assert.ok(relDiff(grad, num) < 1e-8, `${kind}: ${relDiff(grad, num)}`);
    }
  });

  it("starts an LSTM with its forget gate open, as RNN_Earthquake.py does", () => {
    const H = 4;
    const m = createModel("lstm", H, 1);
    assert.deepEqual([...m.p.bih.subarray(H, 2 * H)], [1, 1, 1, 1]);
    assert.deepEqual([...m.p.bhh.subarray(H, 2 * H)], [0, 0, 0, 0]);
    // the other gates keep PyTorch's uniform start
    for (const v of [...m.p.bih.subarray(0, H), ...m.p.bih.subarray(2 * H)]) assert.ok(Math.abs(v) <= 1 / Math.sqrt(H));
  });

  it("gives PyTorch's predictions and gradients with the trained weights", () => {
    const rec = fixture.records[0];
    for (const key of ["elastic", "yielding"] as const) {
      for (const kind of KINDS) {
        const t = set.buildings[key].models[kind];
        const m = modelFrom(kind, t.H, t.state);
        const ref = fixture.models[`${key}/${kind}`];
        assert.ok(relDiff(predict(m, rec.x), ref.pred) < 1e-9, `${key}/${kind}: prediction`);
        const x = Float64Array.from(rec.x.slice(0, 120), (v) => v / X_SCALE);
        const y = Float64Array.from(rec.y.slice(0, 120), (v) => v / Y_SCALE);
        const tr = forward(m, x);
        const dy = new Float64Array(120);
        const loss = mseGrad(tr.y, y, 0, 120, dy);
        assert.ok(Math.abs(loss - ref.loss120) / ref.loss120 < 1e-9, `${key}/${kind}: loss`);
        const grad = new Float64Array(m.params.length);
        backward(m, tr, x, 0, dy, grad);
        const g = partsOf(grad, kind, t.H);
        for (const part of ["wih", "whh", "bih", "bhh", "wout", "bout", "d"] as const) {
          if (!g[part].length) continue;
          const name = kind === "linear" ? LINEAR_NAMES[part] : TORCH_NAMES[part];
          assert.ok(relDiff(g[part], ref.grad120[name]) < 1e-8, `${key}/${kind}: gradient of ${name}`);
        }
      }
    }
  });

  it("scores every trained model on the 50 test records as Python did", () => {
    for (const key of ["elastic", "yielding"] as const) {
      const b = key === "elastic" ? ELASTIC : YIELDING;
      const records = Array.from({ length: 50 }, (_, i) => sample("test", i, b));
      for (const kind of KINDS) {
        const t = set.buildings[key].models[kind];
        const score = finish(scoreSteps(modelFrom(kind, t.H, t.state), records));
        assert.equal(Number(score.nrmse.toPrecision(4)), t.test.nrmse, `${key}/${kind}`);
      }
    }
  });
});

describe("rnn: what the linear network says about the building", () => {
  it("eigenvalues of 2 × 2 and 3 × 3 matrices", () => {
    const two = eigenvalues([0.9, -0.2, 0.3, 0.95], 2);
    // trace 1.85, determinant 0.915: 0.925 ± i·sqrt(0.915 − 0.925²)
    assert.ok(Math.abs(two[0].re - 0.925) < 1e-12 && Math.abs(two[0].im - Math.sqrt(0.915 - 0.925 ** 2)) < 1e-12);
    const three = eigenvalues([2, 0, 0, 0, 0.9, -0.2, 0, 0.3, 0.95], 3);
    const real = three.find((l) => Math.abs(l.im) < 1e-9)!;
    assert.ok(Math.abs(real.re - 2) < 1e-9);
    assert.ok(three.some((l) => Math.abs(l.re - 0.925) < 1e-9 && l.im > 0));
  });

  it("the building's eigenvalue gives its period and damping back", () => {
    const l = eigenvalueOf(0.6, 0.05);
    assert.ok(Math.abs(l.re - 0.968) < 5e-4 && Math.abs(l.im - 0.2055) < 5e-4);
    const pd = periodDamping(l)!;
    assert.ok(Math.abs(pd.T - 0.6) < 1e-12 && Math.abs(pd.zeta - 0.05) < 1e-12);
  });

  it("the trained linear RNN found T ≈ 0.6 s and ζ ≈ 5 % from the records alone", () => {
    const t = set.buildings.elastic.models.linear;
    const m = modelFrom("linear", t.H, t.state);
    const pd = periodDamping(eigenvalues(m.p.whh, 2)[0])!;
    assert.ok(Math.abs(pd.T - 0.6) < 0.003, `T = ${pd.T}`);
    assert.ok(Math.abs(pd.zeta - 0.05) < 0.003, `ζ = ${pd.zeta}`);
  });

  it("retains the last completed epoch on cancellation, including Adam and the next shuffle", () => {
    const create = () =>
      new Trainer({
        kind: "linear",
        H: 2,
        building: ELASTIC,
        records: 100,
        options: { lr: 0.01, batch: 8, clip: 1, window: 0 },
        seed: 7,
      });
    const control = create();
    const resumed = create();
    finish(control.epochSteps());
    finish(resumed.epochSteps());
    for (const interruptedAt of [81, 113]) {
      const interrupted = resumed.epochSteps();
      for (let i = 0; i < interruptedAt; i++) assert.equal(interrupted.next().done, false);
      assert.equal(resumed.epoch, 1);
      assert.equal(resumed.history.length, 1);
      assert.deepEqual(resumed.model.params, control.model.params);
      assert.deepEqual(resumed.opt, control.opt);
    }
    assert.equal(finish(resumed.epochSteps()).val, finish(control.epochSteps()).val);
    assert.deepEqual(resumed.model.params, control.model.params);
  });

  it("trains a linear RNN in the browser's way and it finds the period", () => {
    const trainer = new Trainer({
      kind: "linear",
      H: 2,
      building: ELASTIC,
      records: 40,
      options: { lr: 0.01, batch: 8, clip: 1, window: 0 },
      seed: 7,
    });
    let last = 1;
    for (let e = 0; e < 25; e++) {
      trainer.cosine(e, 25);
      last = finish(trainer.epochSteps()).val;
    }
    assert.ok(last < 0.15, `validation NRMSE ${last}`);
    const pd = periodDamping(eigenvalues(trainer.model.p.whh, 2)[0]);
    assert.ok(pd && Math.abs(pd.T - 0.6) < 0.03, `T = ${pd?.T}`);
  });
});

describe("rnn: the damage alarm", () => {
  it("percentile is numpy's (linear between ranks)", () => {
    assert.equal(percentile([1, 2, 3, 4], 50), 2.5);
    assert.equal(percentile([5, 1, 3], 100), 5);
    assert.ok(Math.abs(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 99) - 9.91) < 1e-12);
  });

  it("the threshold of the linear RNN is the one Python computes", () => {
    const t = set.buildings.elastic.models.linear;
    const m = modelFrom("linear", t.H, t.state);
    const errors = Array.from({ length: 50 }, (_, i) => {
      const s = sample("val", i, ELASTIC);
      return nrmse(predict(m, s.x), s.y);
    });
    assert.ok(Math.abs(percentile(errors, 99) - fixture.thresholds["elastic/linear"]) < 1e-9);
  });
});
