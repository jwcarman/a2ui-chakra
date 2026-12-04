/**
 * A value as display text: null/undefined are '', strings are themselves, numbers, booleans and bigints their
 * usual text, and anything else (objects, arrays) its JSON, so a stray object never renders as "[object Object]".
 */
export function toText(v: unknown): string {
  if (v == null) return '';
  switch (typeof v) {
    case 'string':
      return v;
    case 'number':
    case 'boolean':
    case 'bigint':
      return v.toString();
    default:
      return JSON.stringify(v) ?? '';
  }
}

/**
 * Pairs each item with a React key built from its content, for lists whose items have no id of their own. A repeated
 * item gets a numbered suffix, so keys stay unique, and a key follows its item when the list is reordered.
 */
export function keyed<T>(items: readonly T[]): {key: string; item: T}[] {
  const seen = new Map<string, number>();
  return items.map(item => {
    const base = toText(item);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return {key: n === 0 ? base : `${base}\u0000${n}`, item};
  });
}
