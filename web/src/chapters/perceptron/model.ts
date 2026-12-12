/**
 * The perceptron itself: the forward computation and the learning rule. The Theory demos, the
 * Playground and the Practice questions all run this code, and the unit tests check the answers
 * of the questions against it.
 */
export interface Model {
  w: number[];
  b: number;
}

export interface Example {
  x: readonly number[];
  y: number;
}

export const stepFn = (z: number): 0 | 1 => (z > 0 ? 1 : 0);

export function zOf(w: readonly number[], b: number, x: readonly number[]): number {
  let z = 0;
  for (let i = 0; i < w.length; i++) z += w[i]! * x[i]!;
  return z + b;
}

/** Add the gate sliders in 0.05 ticks. Free drags and training still use continuous weights. */
export function gateScore(w: readonly number[], b: number, x: readonly number[]): number {
  // Binary subdivisions preserve the ×½ control without rounding a freely dragged line.
  const scale = 20 * 2 ** 20;
  const a = w[0]! * scale,
    c = w[1]! * scale,
    bias = b * scale;
  if (Number.isSafeInteger(a) && Number.isSafeInteger(c) && Number.isSafeInteger(bias)) {
    return (a * x[0]! + c * x[1]! + bias) / scale;
  }
  return zOf(w, b, x);
}

/** One step of the perceptron rule on example (x, y). Returns what happened. */
export function ruleStep(model: Model, x: readonly number[], y: number, eta: number) {
  const z = zOf(model.w, model.b, x);
  const yHat = stepFn(z);
  const e = y - yHat;
  const before = { w: [...model.w], b: model.b };
  if (e) {
    for (let i = 0; i < model.w.length; i++) model.w[i]! += eta * e * x[i]!;
    model.b += eta * e;
  }
  return { x, y, z, yHat, e, before, after: { w: [...model.w], b: model.b } };
}

/** The gate lesson starts on the 0.05 grid and only adds multiples of 0.05.
 * Keep every update on that grid so exact ties still give class 0 after many steps. */
export function gateRuleStep(model: Model, x: readonly number[], y: number, eta: number) {
  const ticks = (v: number) => Math.round(20 * v);
  const scaled = { w: model.w.map(ticks), b: ticks(model.b) };
  const step = ruleStep(scaled, x, y, ticks(eta));
  const before = { w: [...model.w], b: model.b };
  model.w = scaled.w.map((v) => v / 20);
  model.b = scaled.b / 20;
  return { ...step, z: step.z / 20, before, after: { w: [...model.w], b: model.b } };
}

/** Trains from zero weights, in the given order, until an epoch without a mistake or the limit. */
export function trainFromZero(points: readonly Example[], eta: number, maxEpochs: number) {
  const model: Model = { w: new Array<number>(points[0]!.x.length).fill(0), b: 0 };
  let epochs = 0;
  let lastMistakes = 0;
  while (epochs < maxEpochs) {
    epochs++;
    lastMistakes = 0;
    for (const p of points) if (ruleStep(model, p.x, p.y, eta).e) lastMistakes++;
    if (!lastMistakes) break;
  }
  return { model, epochs, lastMistakes, converged: lastMistakes === 0 };
}
