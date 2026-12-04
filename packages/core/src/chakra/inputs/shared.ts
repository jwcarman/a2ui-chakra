import type {Ref} from 'react';
import {toText} from '../../text';

// Literal props are checked against the schemas before they get here, but a bound value comes straight from the data
// model, so everything below reads it defensively.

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

/** Display text, or undefined when there is none. */
export const optionalText = (v: unknown): string | undefined => {
  const text = toText(v);
  return text === '' ? undefined : text;
};

/** The entries of a list as text; entries that are missing or are objects are skipped. */
export const toStringList = (v: unknown): string[] =>
  Array.isArray(v) ? v.flatMap((x: unknown) => (x == null || typeof x === 'object' ? [] : [toText(x)])) : [];

/** A choice in a RadioGroup, Select, SegmentedControl or CheckboxGroup. */
export type Option = {label: string; value: string; description?: string};

/** The well-formed options, each value once (the first wins); an option without a label shows its value. */
export const optionsFrom = (v: unknown): Option[] => {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return v.flatMap((x: unknown) => {
    if (x == null || typeof x !== 'object' || Array.isArray(x)) return [];
    const {label, value, description} = x as Record<string, unknown>;
    if (typeof value !== 'string' || seen.has(value)) return [];
    seen.add(value);
    return [{label: optionalText(label) ?? value, value, description: optionalText(description)}];
  });
};

/** The entries of a list that are plain objects; anything else (or a non-list) is skipped. */
export const objects = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x: unknown): x is Record<string, unknown> => x != null && typeof x === 'object' && !Array.isArray(x)) : [];

/** A resolved action, or undefined when there is none. */
export const actionOf = (v: unknown): (() => void) | undefined => (typeof v === 'function' ? (v as () => void) : undefined);

/** The shell hands every control the one `accessibilityRef`; this types it for the element the control renders. */
export const refAs = <T extends HTMLElement>(ref: Ref<HTMLElement> | undefined): Ref<T> | undefined => ref as Ref<T> | undefined;
