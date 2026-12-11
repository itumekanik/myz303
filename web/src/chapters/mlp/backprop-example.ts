/** The starting weights of the 2 → 2 → 1 example shared by Theory and Math. */
export const BACKPROP_START = {
  W: [
    [0.6, -0.4],
    [-0.3, 0.8],
  ],
  b: [0.1, -0.2],
  v: [0.9, -0.7],
  c: 0.2,
};

export function backpropExample() {
  const { W, b, v, c } = BACKPROP_START;
  return {
    sizes: [2, 2, 1],
    layers: [
      { act: "sigmoid", W: W.map((row) => row.slice()), b: b.slice() },
      { act: "sigmoid", W: [v.slice()], b: [c] },
    ],
    epoch: 0,
  };
}
