// Tones are Chakra color palettes, so a theme restyles them. An unknown tone from the agent reads as neutral.
const PALETTE = new Map<unknown, string>([
  ['neutral', 'gray'],
  ['info', 'blue'],
  ['good', 'green'],
  ['warning', 'orange'],
  ['bad', 'red'],
]);

/** The Chakra color palette for an agent-supplied tone; anything unknown is gray. */
export const paletteFor = (tone: unknown): string => PALETTE.get(tone) ?? 'gray';

/** A finite number, or undefined for anything else (unset bindings, strings, NaN). */
export const finite = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** The items that are non-null objects, so malformed entries written by an agent are skipped rather than thrown on. */
export const objects = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => x != null && typeof x === 'object' && !Array.isArray(x)) : [];

/** A non-empty string, or undefined. */
export const text = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined);
