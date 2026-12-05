// Value-axis ticks at round steps. Recharts' own "nice" ticks can land on quarter steps that the integer format rounds
// into repeated labels (1, 1, 1, 0, 0) and on odd decimal steps (0.55, 1.1); these are steps a reader can count on.

import {finite} from './common';

/** The multiples of a power of ten a step may be. */
const MULTIPLES = [1, 2, 2.5, 5];

/** How many ticks an axis aims for; the round step whose count is nearest wins, then the one that hugs the data. */
const AIM = 5;

/** `v` rounded to the decimals of `step`, so 0.1 + 0.2 reads 0.3. */
function clean(v: number, step: number): number {
  const decimals = Math.max(0, 1 - Math.floor(Math.log10(step)));
  return Number(v.toFixed(decimals)) + 0; // + 0 turns -0 into 0
}

/** Every round step near `range`, smallest first. */
function candidates(range: number): number[] {
  const top = Math.floor(Math.log10(range));
  const out: number[] = [];
  for (let e = top - 2; e <= top + 1; e++) for (const m of MULTIPLES) out.push(m * 10 ** e);
  return out;
}

/** The first and last tick index of `step` around `lo`..`hi`. */
const bounds = (lo: number, hi: number, step: number): [number, number] => [
  Math.floor(lo / step + 1e-9),
  Math.ceil(hi / step - 1e-9),
];

/** How far a step is from the aim: its distance from five ticks, then the span its ticks cover. */
function score(lo: number, hi: number, step: number): [number, number] {
  const [first, last] = bounds(lo, hi, step);
  return [Math.abs(last - first + 1 - AIM), (last - first) * step];
}

const better = (a: [number, number], b: [number, number]): boolean => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

/**
 * The ticks of a value axis that holds `values`, from a round number at or below the least to one at or above the
 * greatest: as near five as a step of 1, 2, 2.5 or 5 times a power of ten, and under `integer` a whole step of at least 1.
 * `zero` keeps 0 on the axis, as a bar or area needs. Undefined when there is nothing to draw.
 */
export function valueTicks(values: number[], {integer, zero}: {integer: boolean; zero: boolean}): number[] | undefined {
  const drawn = values.filter(v => Number.isFinite(v));
  if (drawn.length === 0) return undefined;
  let lo = Math.min(...drawn, ...(zero ? [0] : []));
  let hi = Math.max(...drawn, ...(zero ? [0] : []));
  if (lo === hi) {
    if (hi > 0) lo = 0;
    else if (lo < 0) hi = 0;
    else hi = 1;
  }
  const allowed = candidates(hi - lo).filter(s => !integer || (s >= 1 && Number.isInteger(s)));
  let step = allowed[0] ?? 1;
  for (const s of allowed) if (better(score(lo, hi, s), score(lo, hi, step))) step = s;
  const [first, last] = bounds(lo, hi, step);
  const ticks: number[] = [];
  for (let i = first; i <= last; i++) ticks.push(clean(i * step, step));
  return ticks;
}

/** What a stacked chart draws to: each row's positive values summed upward, and its negative values downward. */
export function stackedExtent(rows: Record<string, unknown>[], keys: string[]): number[] {
  const out: number[] = [];
  for (const row of rows) {
    const values = keys.map(k => row[k]).filter(finite);
    if (values.some(v => v > 0)) out.push(values.filter(v => v > 0).reduce((a, b) => a + b, 0));
    if (values.some(v => v < 0)) out.push(values.filter(v => v < 0).reduce((a, b) => a + b, 0));
  }
  return out;
}

/** Every number `keys` hold across `rows`, for an axis that is not stacked. */
export const seriesValues = (rows: Record<string, unknown>[], keys: string[]): number[] =>
  rows.flatMap(row => keys.map(k => row[k]).filter(finite));

/**
 * The value axis of a series chart: its ticks and a domain that ends on the first and last. `stacked` reads each row's
 * total; `zero` keeps 0 on the axis. Empty props (Recharts' own axis) when there is nothing to draw.
 */
export function valueAxis(
  rows: Record<string, unknown>[],
  keys: string[],
  {integer, zero, stacked = false}: {integer: boolean; zero: boolean; stacked?: boolean},
): {ticks?: number[]; domain?: [number, number]} {
  const ticks = valueTicks(stacked ? stackedExtent(rows, keys) : seriesValues(rows, keys), {integer, zero});
  const first = ticks?.[0];
  const last = ticks?.at(-1);
  return ticks && first !== undefined && last !== undefined ? {ticks, domain: [first, last]} : {};
}
