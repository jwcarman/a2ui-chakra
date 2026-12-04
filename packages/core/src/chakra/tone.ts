const PALETTES = new Map<string, string>([
  ['neutral', 'gray'],
  ['info', 'blue'],
  ['success', 'green'],
  ['warning', 'orange'],
  ['error', 'red'],
]);

/** The Chakra color palette for a tone; an unknown or missing tone is gray. */
export const paletteFor = (tone?: string): string => PALETTES.get(tone ?? '') ?? 'gray';
