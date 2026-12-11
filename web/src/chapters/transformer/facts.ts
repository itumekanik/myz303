import { readNumber } from "../../shared/practice.ts";

/** Read one signed numeral, accepting both decimal conventions but flagging ambiguous grouping. */
export function firstWrittenNumber(text: string): { display: string; value: number | null } {
  const raw = text.match(/(?:[+\-−–]\s*)?(?:\d+(?:[.,]\d+)*|[.,]\d+)(?:[eE][+\-−–]?\d+)?/)?.[0];
  if (!raw) return { display: "—", value: null };
  const [mantissa, power = "0"] = raw.replace(/\s/g, "").replace(/[−–]/g, "-").toLowerCase().split("e");
  const readings = readNumber(mantissa);
  const value = readings[0] * 10 ** Number(power);
  return { display: raw, value: readings.length === 1 && Number.isFinite(value) ? value : null };
}
