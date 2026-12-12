import { NET } from "../../engines/net.js";
import { Rand } from "../../engines/rand.ts";

export type PlaygroundPreset = "xor" | "circle" | "moons" | "spiral" | "blobs" | "noisy" | "empty";
type HiddenActivation = "sigmoid" | "tanh" | "relu";

interface Point {
  x: [number, number];
  y: 0 | 1;
}

interface PlaygroundPoint extends Point {
  validation?: boolean;
}

/** Same square for the samples, hidden maps and keyboard coordinates, with room for markers. */
export function playgroundRadius(points: readonly Point[]): number {
  const extent = points.reduce((r, p) => Math.max(r, Math.abs(p.x[0]), Math.abs(p.x[1])), 0);
  return Math.max(1.5, Math.ceil(extent * 1.12 * 4) / 4);
}

function makePreset(kind: PlaygroundPreset, seed: number): Point[] {
  const rand = new Rand(seed * 7919 + kind.length);
  const points: Point[] = [];
  const count = kind === "noisy" ? 100 : 160;
  if (kind === "empty") return points;
  if (kind === "xor") {
    while (points.length < count) {
      const a = rand.between(-1.2, 1.2);
      const b = rand.between(-1.2, 1.2);
      if (Math.abs(a) > 0.1 && Math.abs(b) > 0.1) points.push({ x: [a, b], y: a * b > 0 ? 0 : 1 });
    }
    return points;
  }
  for (let i = 0; i < count; i++) {
    const k = i % 2 === 0 ? 0 : 1;
    if (kind === "circle") {
      const rad = k === 0 ? Math.sqrt(rand.uniform()) * 0.55 : 0.85 + rand.uniform() * 0.4;
      const t = rand.uniform() * 2 * Math.PI;
      points.push({ x: [rad * Math.cos(t), rad * Math.sin(t)], y: k === 0 ? 1 : 0 });
    } else if (kind === "moons") {
      const t = rand.uniform() * Math.PI;
      const x = k ? 1 - Math.cos(t) : Math.cos(t);
      const y = k ? 0.5 - Math.sin(t) : Math.sin(t);
      points.push({ x: [(x - 0.5) * 1.15 + 0.1 * rand.gauss(), (y - 0.25) * 1.15 + 0.1 * rand.gauss()], y: k });
    } else if (kind === "spiral") {
      const t = 0.25 + (Math.floor(i / 2) / (count / 2)) * 3 * Math.PI;
      const rad = (t / (3 * Math.PI + 0.25)) * 1.35;
      points.push({
        x: [rad * Math.cos(t + k * Math.PI) + 0.04 * rand.gauss(), rad * Math.sin(t + k * Math.PI) + 0.04 * rand.gauss()],
        y: k,
      });
    } else if (kind === "blobs") {
      points.push({ x: [(k ? 0.55 : -0.55) + 0.32 * rand.gauss(), (k ? 0.45 : -0.45) + 0.32 * rand.gauss()], y: k });
    } else if (kind === "noisy") {
      points.push({ x: [(k ? 0.45 : -0.45) + 0.5 * rand.gauss(), (k ? 0.35 : -0.35) + 0.5 * rand.gauss()], y: k });
    }
  }
  return points;
}

/** Reserve roughly one quarter of each class, with the total rounded down. */
export function playgroundData(preset: PlaygroundPreset, seed: number): PlaygroundPoint[] {
  const points = makePreset(preset, seed);
  const zeros = points.filter((point) => point.y === 0).length;
  const quotas = [Math.floor(zeros / 4), Math.floor(points.length / 4) - Math.floor(zeros / 4)];
  const seen = [0, 0];
  const used = [0, 0];
  const totals = [zeros, points.length - zeros];
  return points.map((point) => {
    const label = point.y;
    const index = seen[label]++;
    const remaining = totals[label] - index;
    const needed = quotas[label] - used[label];
    const validation = needed > 0 && (index % 4 === (label === 0 ? 3 : 1) || needed === remaining);
    if (validation) used[label]++;
    return { ...point, validation };
  });
}

export function playgroundFinalSet(preset: PlaygroundPreset, seed: number): Point[] {
  return makePreset(preset, seed + 100003);
}

/** Hold the starting parameters fixed when comparing hidden activation functions. */
export function playgroundModel(layers: number, width: number, act: HiddenActivation, seed: number, sharedStart: boolean) {
  const rand = new Rand(seed * 31 + layers * 7 + width);
  const sizes = [2, ...Array<number>(layers).fill(width), 1];
  const net = NET.create(sizes, { act: sharedStart ? "tanh" : act, out: "sigmoid", rand: () => rand.uniform() });
  if (sharedStart) for (const layer of net.layers.slice(0, -1)) layer.act = act;
  return net;
}

export function playgroundEpoch(net: ReturnType<typeof NET.create>, points: PlaygroundPoint[], rate: number) {
  const train = points.filter((point) => !point.validation);
  if (!train.length) return null;
  const rand = new Rand(net.epoch + 1);
  NET.trainEpoch(net, train, { lr: rate, batch: 10, rand: () => rand.uniform() });
  const validation = points.filter((point) => point.validation);
  return { train: NET.lossOf(net, train), val: validation.length ? NET.lossOf(net, validation) : null };
}
