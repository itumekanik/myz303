/**
 * The page's GPT as gpt_page.npz, for Transformer_Corpus.py's `page` command: one .npy file per weight in a ZIP, as
 * numpy.savez writes it, with the names and shapes of PyTorch's state_dict. The numbers are the ones the page runs
 * (8-bit numbers times their scale, exact in float32), and tokenizer.npy: the characters and merges as UTF-8 JSON,
 * so that Python can refuse the model when its corpus gives other tokens. The sine position codes are not in it:
 * Python computes them.
 */
import type { Merge } from "../../engines/text/bpe.ts";
import { params, type Linear, type Norm, type Weights } from "../../engines/transformer/gpt.ts";
import { zipFiles } from "../embeddings/zip.ts";

/** One array in NumPy's .npy format, version 1.0: the magic bytes, a header, then little-endian float32 numbers (or
 * bytes, with descr "|u1"). */
export function npy(data: ArrayLike<number>, shape: readonly number[], descr: "<f4" | "|u1" = "<f4"): Uint8Array {
  const dims = shape.length === 1 ? `${shape[0]},` : shape.join(", ");
  let header = `{'descr': '${descr}', 'fortran_order': False, 'shape': (${dims}), }`;
  header += " ".repeat((64 - ((10 + header.length + 1) % 64)) % 64) + "\n"; // the data starts at a multiple of 64
  const size = descr === "|u1" ? 1 : 4;
  const out = new Uint8Array(10 + header.length + size * data.length);
  out.set([0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59, 1, 0]); // \x93NUMPY 1.0
  const view = new DataView(out.buffer);
  view.setUint16(8, header.length, true);
  for (let i = 0; i < header.length; i++) out[10 + i] = header.charCodeAt(i);
  const at = 10 + header.length;
  if (size === 1) out.set(Array.from(data), at);
  else for (let i = 0; i < data.length; i++) view.setFloat32(at + 4 * i, data[i], true);
  return out;
}

/** The shape PyTorch gives a weight of the model, from its name. */
function shapeOf(w: Weights, name: string): number[] {
  const { V, dim, context } = w.cfg;
  if (name === "tokens") return [V, dim];
  if (name === "positions") return [context, dim];
  if (name.startsWith("norm.")) return [dim];
  if (name === "head.weight") return [V, dim];
  if (name === "head.bias") return [V];
  const [, layer, part, kind] = name.split(".");
  const x = w.blocks[Number(layer)][part as keyof Weights["blocks"][number]] as Linear | Norm;
  if ("W" in x) return kind === "weight" ? [x.nOut, x.nIn] : [x.nOut];
  return [x.w.length];
}

/** gpt_page.npz: every weight of the model as name.npy, and the tokenizer it reads with. */
export function npzOf(w: Weights, tok: { chars: readonly string[]; merges: readonly Merge[] }): Uint8Array {
  const files = params(w).map((p) => {
    const shape = shapeOf(w, p.name);
    if (shape.reduce((a, b) => a * b, 1) !== p.data.length) throw new Error(`${p.name}: the shape does not fit`);
    return { name: `${p.name}.npy`, data: npy(p.data, shape) };
  });
  const json = new TextEncoder().encode(JSON.stringify({ chars: tok.chars, merges: tok.merges.map(([a, b]) => [a, b]) }));
  files.push({ name: "tokenizer.npy", data: npy(json, [json.length], "|u1") });
  return zipFiles(files);
}
