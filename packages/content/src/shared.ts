const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/** The address when it is an absolute http, https or mailto URL, otherwise undefined (relative, other schemes, garbage). */
export const safeUrl = (url: unknown): string | undefined => {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  try {
    return SAFE_PROTOCOLS.has(new URL(trimmed).protocol) ? trimmed : undefined;
  } catch {
    return undefined;
  }
};

/** True for http and https addresses, which open in a new tab. */
export const isWeb = (url: string): boolean => /^https?:/i.test(url);

/** A label/value pair for display. */
export type Fact = {label: string; value: unknown};

/** The entries that are objects carrying both a label and a value; malformed entries written by an agent are skipped. */
export const factsFrom = (v: unknown): Fact[] =>
  Array.isArray(v)
    ? v.flatMap((x: unknown) => {
        if (x == null || typeof x !== 'object' || Array.isArray(x)) return [];
        const {label, value} = x as Record<string, unknown>;
        return typeof label === 'string' && label !== '' && value != null ? [{label, value}] : [];
      })
    : [];

type Size = 'sm' | 'md' | 'lg';

const SIZES = new Map<unknown, Size>([
  ['sm', 'sm'],
  ['md', 'md'],
  ['lg', 'lg'],
]);

/** A Chakra size token for an agent-supplied size; anything unknown is "md". */
export const sizeFor = (size: unknown): Size => SIZES.get(size) ?? 'md';
