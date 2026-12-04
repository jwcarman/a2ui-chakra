import type {ReactNode} from 'react';
import {toText} from '@jwcarman/a2ui-chakra';

// Literal props are checked against the schemas before they get here, but a bound value comes straight from the data
// model, so everything below reads it defensively.

// A child reference is an id, or {id, basePath} for the items of a templated list (the core's `one` pattern).
type Kid = string | {id: string; basePath?: string};
export type Build = (id: string, basePath?: string) => ReactNode;

/** The id of a child reference, or undefined when it is not one. */
export const kidId = (c: unknown): string | undefined => {
  if (typeof c === 'string') return c === '' ? undefined : c;
  if (c == null || typeof c !== 'object') return undefined;
  const {id} = c as Record<string, unknown>;
  return typeof id === 'string' && id !== '' ? id : undefined;
};

/** Renders one child reference, or nothing when it is not one. */
export function one(c: unknown, build: Build): ReactNode {
  if (kidId(c) === undefined) return null;
  const kid = c as Kid;
  return typeof kid === 'string' ? build(kid) : build(kid.id, kid.basePath);
}

/** The entries of a list that are plain objects; anything else (or a non-list) is skipped. */
export const objects = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x: unknown): x is Record<string, unknown> => x != null && typeof x === 'object' && !Array.isArray(x)) : [];

/** A resolved action, or undefined when there is none. */
export const actionOf = (v: unknown): (() => void) | undefined => (typeof v === 'function' ? (v as () => void) : undefined);

/** Display text, trimmed; empty when there is none. */
export const textOf = (v: unknown): string => toText(v).trim();

/** A finite number from a number or a numeric string; anything else (empty text, objects, NaN) is undefined. */
export const toNumber = (v: unknown): number | undefined => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v !== 'string' || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** A whole number between `lo` and `hi`, or `fallback` when `v` is not a number. */
export const clampInt = (v: unknown, lo: number, hi: number, fallback: number): number => {
  const n = toNumber(v);
  if (n === undefined) return fallback;
  return Math.min(hi, Math.max(lo, Math.round(n)));
};
