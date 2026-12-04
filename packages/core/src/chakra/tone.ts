const PALETTES = new Map<string, string>([
  ['neutral', 'gray'],
  ['info', 'blue'],
  ['success', 'green'],
  ['warning', 'orange'],
  ['error', 'red'],
]);

/** The Chakra color palette for a tone; an unknown or missing tone is gray. */
export const paletteFor = (tone?: string): string => PALETTES.get(tone ?? '') ?? 'gray';

/** The text color for a tone: the palette's `fg`, or nothing (the inherited color) for neutral or no tone. */
export const toneFg = (tone: unknown): string | undefined => (typeof tone === 'string' && tone !== 'neutral' ? `${paletteFor(tone)}.fg` : undefined);
