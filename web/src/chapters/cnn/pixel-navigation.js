import { clamp } from "../../shared/core.js";

/** Moves within a row or column without wrapping into another row/column. */
export function movePixel(key, index, width, height) {
  const offset = {
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
  }[key];
  if (!offset) return null;
  const row = clamp(Math.floor(index / width) + offset[0], 0, height - 1);
  const col = clamp((index % width) + offset[1], 0, width - 1);
  return row * width + col;
}

export function pixelAtPointer(event, canvas, width, height) {
  const box = canvas.getBoundingClientRect();
  const row = clamp(Math.floor(((event.clientY - box.top) / box.height) * height), 0, height - 1);
  const col = clamp(Math.floor(((event.clientX - box.left) / box.width) * width), 0, width - 1);
  return row * width + col;
}
