import {resolveChoice} from './conditional';

const PALETTES = new Map<string, string>([
  ['neutral', 'gray'],
  ['info', 'blue'],
  ['success', 'green'],
  ['warning', 'orange'],
  ['error', 'red'],
]);

/** The Chakra color palette for a tone; an unknown or missing tone is gray. */
export const paletteFor = (tone?: unknown): string => {
  const resolved = resolveChoice(tone);
  return (typeof resolved === 'string' ? PALETTES.get(resolved) : undefined) ?? 'gray';
};

/** The text color for a tone: the palette's `fg`, or nothing (the inherited color) for neutral or no tone. */
export const toneFg = (tone: unknown): string | undefined => {
  const resolved = resolveChoice(tone);
  return typeof resolved === 'string' && resolved !== 'neutral' ? `${paletteFor(resolved)}.fg` : undefined;
};
