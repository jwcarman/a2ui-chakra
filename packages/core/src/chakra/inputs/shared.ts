import type {Ref} from 'react';
import {useA2uiSurface} from '@a2ui/react';
import type {DataContext} from '@a2ui/web_core';
import {useComponentNode, useNodeDataContext} from '../node';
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

/**
 * A choice in a RadioGroup, Select, SegmentedControl, CheckboxGroup or MultiSelect. An inactive one (Select and
 * MultiSelect only) is not offered, but still shows where it is already chosen.
 */
export type Option = {label: string; value: string; description?: string; inactive?: boolean};

/** The well-formed options, each value once (the first wins); an option without a label shows its value. */
export const optionsFrom = (v: unknown): Option[] => {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return v.flatMap((x: unknown) => {
    if (x == null || typeof x !== 'object' || Array.isArray(x)) return [];
    const {label, value, description, inactive} = x as Record<string, unknown>;
    if (typeof value !== 'string' || seen.has(value)) return [];
    seen.add(value);
    return [
      {
        label: optionalText(label) ?? value,
        value,
        description: optionalText(description),
        inactive: inactive === true ? true : undefined,
      },
    ];
  });
};

/** The entries of a list that are plain objects; anything else (or a non-list) is skipped. */
export const objects = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v)
    ? v.filter((x: unknown): x is Record<string, unknown> => x != null && typeof x === 'object' && !Array.isArray(x))
    : [];

/** A resolved action, or undefined when there is none. */
export const actionOf = (v: unknown): (() => void) | undefined =>
  typeof v === 'function' ? (v as () => void) : undefined;

/** The shell hands every control the one `accessibilityRef`; this types it for the element the control renders. */
export const refAs = <T extends HTMLElement>(ref: Ref<HTMLElement> | undefined): Ref<T> | undefined =>
  ref as Ref<T> | undefined;

/** Where `sendItemAction` resolves an action, and how it sends one: the component's data context and dispatch. */
export type ItemActionTarget = {
  dataContext: Pick<DataContext, 'resolveAction'>;
  dispatch: (action: Record<string, unknown>) => Promise<void>;
};

const isThenable = (v: unknown): v is PromiseLike<unknown> =>
  v != null && typeof (v as {then?: unknown}).then === 'function';

/**
 * Runs the action of an item in an `items` list (a Menu item, a Breadcrumb item) the way the binder runs a Button's.
 * The binder hands a Button a ready-to-call action, but not an item's: an `items` prop is a list or a `{"@path"}`
 * binding, so the binder treats it as data. Literal items arrive with their bindings already resolved; items bound to a
 * path arrive raw from the data model. Either way this resolves the action through the component's data context, with
 * user activation: a function call (such as openUrl) runs there and sends nothing; an event is resolved (its context
 * read from the data model, relative to the component's row) and then sent to the agent.
 */
export async function sendItemAction(target: ItemActionTarget, action: unknown): Promise<void> {
  if (typeof action === 'function') {
    await (action as () => unknown)();
    return;
  }
  if (action == null || typeof action !== 'object' || Array.isArray(action)) return;
  const raw = action as Record<string, unknown>;
  const isFunctionCall =
    (raw.functionCall != null && typeof raw.functionCall === 'object') || 'call' in raw || '@call' in raw;
  let resolved: unknown = target.dataContext.resolveAction(raw, {userActivation: true});
  if (isThenable(resolved)) resolved = await resolved;
  if (isFunctionCall || resolved == null || typeof resolved !== 'object') return;
  await target.dispatch(resolved as Record<string, unknown>);
}

/**
 * Sends an item's action from the component being rendered: resolved at its row (relative paths and the row index point
 * at that row) and sent with its component id, as the binder sends a Button's. Does nothing outside a surface.
 */
export function useSendItemAction(): (action: unknown) => void {
  const node = useComponentNode();
  const surface = useA2uiSurface();
  const dataContext = useNodeDataContext();
  return action => {
    if (!node || !surface || !dataContext) return;
    void sendItemAction(
      {dataContext, dispatch: resolved => surface.dispatchAction(resolved, node.componentId)},
      action,
    );
  };
}
