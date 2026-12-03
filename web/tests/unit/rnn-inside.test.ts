/**
 * Chapter 5's Inside tab: the signals inside the cells (engines/rnn/signals.ts), checked against the cells'
 * own equations, the weights cut into blocks, saturation, and the 2 × 2 matrix that turns the linear RNN's
 * hidden state into the building's displacement and velocity.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { KINDS, modelFrom, paramCount, predict, type Kind, type Model } from "../../src/engines/rnn/cells.ts";
import { nrmse } from "../../src/engines/rnn/metrics.ts";
import { ELASTIC, response, responseState, sample, YIELDING, type Building } from "../../src/engines/rnn/quake.ts";
import {
  blockValues,
  decodeState,
  FLAT,
  GATE_NAMES,
  neuronAt,
  paramBlocks,
  saturation,
  signalsOf,
  stateMap,
  untrained,
} from "../../src/engines/rnn/signals.ts";

const web = join(dirname(fileURLToPath(import.meta.url)), "../..");
type Key = "elastic" | "yielding";
const set = (() => {
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(readFileSync(join(web, "public/data/rnn-models.js"), "utf8"), { window });
  return window.__AI_DATA__!["rnn-models"] as {
    buildings: Record<Key, { building: Building; models: Record<Kind, { H: number; state: Record<string, number[]> }> }>;
  };
})();
const model = (key: Key, kind: Kind): Model => modelFrom(kind, set.buildings[key].models[kind].H, set.buildings[key].models[kind].state);
const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
const close = (a: number, b: number, tol = 1e-12) => Math.abs(a - b) <= tol * (1 + Math.abs(b));

describe("rnn inside: the signals of every cell", () => {
  const rec = sample("test", 17, YIELDING);

  for (const kind of KINDS) {
    it(`${kind}: the prediction is the model's, and the gates follow from their inputs`, () => {
      const m = model("yielding", kind);
      const s = signalsOf(m, rec.x);
      assert.equal(s.steps, 1000);
      const p = predict(m, rec.x);
      for (let t = 0; t < s.steps; t++) assert.ok(close(s.y[t], p[t], 1e-9), `y at ${t}`);
      for (const name of GATE_NAMES[kind]) {
        const tanh = name === "n" || name === "g";
        for (let k = 0; k < s.steps * m.H; k += 97) {
          const v = s.gates[name][k];
          assert.ok(close(v, tanh ? Math.tanh(s.pre[name][k]) : sigmoid(s.pre[name][k])), `${name} ${k}`);
          if (!tanh) assert.ok(v > 0 && v < 1);
        }
      }
    });
  }

  it("rnn: h = tanh(a); GRU: h = (1 − z) n + z h_prev; LSTM: c = f c_prev + i g and h = o tanh(c)", () => {
    const H = 32;
    const rnn = signalsOf(model("yielding", "rnn"), rec.x);
    for (let k = 0; k < rnn.steps * H; k += 101) assert.ok(close(rnn.h[H + k], Math.tanh(rnn.pre.a[k])));
    const gru = signalsOf(model("yielding", "gru"), rec.x);
    for (let k = 0; k < gru.steps * H; k += 101) {
      const z = gru.gates.z[k];
      assert.ok(close(gru.h[H + k], (1 - z) * gru.gates.n[k] + z * gru.h[k]));
    }
    const lstm = signalsOf(model("yielding", "lstm"), rec.x);
    for (let k = 0; k < lstm.steps * H; k += 101) {
      const c = lstm.gates.f[k] * lstm.c[k] + lstm.gates.i[k] * lstm.gates.g[k];
      assert.ok(close(lstm.c[H + k], c));
      assert.ok(close(lstm.h[H + k], lstm.gates.o[k] * Math.tanh(c)));
    }
  });

  it("one neuron at one step: its sums give back the states the forward pass kept", () => {
    for (const kind of KINDS) {
      const m = model("elastic", kind);
      const s = signalsOf(m, rec.x);
      for (const [t, i] of [
        [0, 0],
        [345, 1],
        [999, m.H - 1],
      ]) {
        const n = neuronAt(m, s, t, i);
        if (kind === "linear") assert.ok(close(n.parts!.value, n.h));
        else if (kind === "rnn") assert.ok(close(n.parts!.value, n.h));
        else if (kind === "gru") {
          const { r, z, n: cand } = n.gates!;
          assert.ok(close(cand.wh, r.value * n.ghn!));
          assert.ok(close((1 - z.value) * cand.value + z.value * n.hPrev, n.h));
        } else {
          const { i: gi, f, g, o } = n.gates!;
          assert.ok(close(f.value * n.cPrev! + gi.value * g.value, n.c!));
          assert.ok(close(o.value * Math.tanh(n.c!), n.h));
        }
        for (const part of Object.values(n.gates ?? { p: n.parts! })) assert.ok(close(part.ux + part.b + part.wh, part.sum));
      }
    }
  });

  it("before training: the same structure, PyTorch's random start, and a prediction that misses", () => {
    for (const kind of KINDS) {
      const m = model("elastic", kind);
      const u = untrained(kind, m.H);
      assert.equal(u.params.length, m.params.length);
      const err = nrmse(predict(u, rec.x), response(rec.motion.acc, ELASTIC));
      assert.ok(err > 0.5, `${kind}: NRMSE ${err} before training`);
    }
  });
});

describe("rnn inside: weights and saturation", () => {
  it("cuts the weights into blocks that cover every parameter once", () => {
    for (const kind of KINDS) {
      for (const H of [2, 16, 32]) {
        const blocks = paramBlocks(kind, H);
        assert.equal(
          blocks.reduce((n, b) => n + b.rows * b.cols, 0),
          paramCount(kind, H),
          `${kind} ${H}`,
        );
      }
      const m = model("elastic", kind);
      const all = paramBlocks(kind, m.H).flatMap((b) => [...blockValues(m, b)]);
      assert.equal(all.length, m.params.length);
    }
    // LSTM: the forget gate's input bias started at 1; it is the second block of four
    const lstm = model("elastic", "lstm");
    const bif = paramBlocks("lstm", 16).find((b) => b.name === "b_if")!;
    assert.equal(bif.offset, 16);
    assert.equal(blockValues(lstm, bif).length, 16);
  });

  it("finds more saturated tanh inputs on a stronger earthquake (the yielding building's LSTM), and counts them right", () => {
    const m = model("yielding", "lstm");
    const rec = sample("test", 17, YIELDING);
    const share = (k: number) =>
      saturation(
        signalsOf(
          m,
          rec.x.map((v) => v * k),
        ),
      ).tanhFlat;
    // more than two percentage points more at 0.8 g than at the record's 0.32 g
    assert.ok(share(0.8 / rec.motion.pga) > share(1) + 0.02, `${share(0.8 / rec.motion.pga)} vs ${share(1)}`);
    const gru = model("elastic", "gru");
    const sat = saturation(signalsOf(gru, sample("test", 17, ELASTIC).x));
    assert.equal(sat.tanh.length, 1000 * 16);
    assert.equal(sat.sigma.length, 2 * 1000 * 16);
    assert.equal(sat.tanhFlat, sat.tanh.filter((v) => Math.abs(v) > FLAT.tanh).length / sat.tanh.length);
    assert.equal(saturation(signalsOf(model("elastic", "linear"), sample("test", 17, ELASTIC).x)).tanh.length, 0);
  });
});

describe("rnn inside: the linear RNN's two neurons are the building's state", () => {
  it("a matrix found on training records gives the displacement and the velocity of test records", () => {
    const m = model("elastic", "linear");
    const M = stateMap(
      m,
      ELASTIC,
      [0, 1, 2, 3, 4].map((i) => sample("train", i, ELASTIC)),
    );
    assert.equal(M.length, 2);
    assert.equal(M[0].length, 3);
    // the input's column of the velocity is half a step of acceleration: 0.1 g × 0.01 s = 0.98 cm/s
    assert.ok(Math.abs(M[1][2] - 0.981) < 0.02, `velocity per input ${M[1][2]}`);
    for (const i of [3, 17, 30, 45]) {
      const rec = sample("test", i, ELASTIC);
      const { u, v } = decodeState(M, signalsOf(m, rec.x));
      const truth = responseState(rec.motion.acc, ELASTIC);
      assert.ok(nrmse(u, truth.u) < 0.01, `record ${i}: displacement ${nrmse(u, truth.u)}`);
      assert.ok(nrmse(v, truth.v) < 0.02, `record ${i}: velocity ${nrmse(v, truth.v)}`);
      // the displacement of responseState is the one the networks learn
      const y = response(rec.motion.acc, ELASTIC);
      for (let t = 0; t < y.length; t += 50) assert.ok(close(truth.u[t], y[t]));
    }
  });
});
