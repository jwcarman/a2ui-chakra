import {ResolvedBinding} from '@a2ui/web_core';

// A conditional choice (see `conditional` in the catalog rules) arrives resolved: a plain value, or a list of rules whose
// `if` has been bound like `visible` and `disabled` (it may be wrapped in a ResolvedBinding).

const unwrap = (raw: unknown): unknown => (raw instanceof ResolvedBinding ? (raw.value as unknown) : raw);

/**
 * The value a conditional choice stands for. A value that is not a list is returned as it is; for a list of rules it is
 * the `then` of the first rule whose `if` is absent or true, and `undefined` when none matches (as if the prop were left out).
 */
export function resolveChoice(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  for (const rule of value as unknown[]) {
    if (typeof rule !== 'object' || rule === null) continue;
    const {if: condition, then} = rule as {if?: unknown; then?: unknown};
    if (condition === undefined || unwrap(condition) === true) return then;
  }
  return undefined;
}
