/** The well-formed entries of a list prop; a non-array is an empty list and malformed entries are skipped. */
export function readList<T>(value: unknown, isItem: (v: unknown) => v is T): T[] {
  return Array.isArray(value) ? (value as unknown[]).filter(isItem) : [];
}
