export const paletteOptions = ['editorial', 'neutral', 'warm'] as const;
export const typographyOptions = ['current', 'alternative'] as const;
export type PalettePreset = typeof paletteOptions[number];
export type TypographyPreset = typeof typographyOptions[number];

export function readPalette(value: unknown): PalettePreset {
  return typeof value === 'string' && paletteOptions.includes(value as PalettePreset) ? value as PalettePreset : 'editorial';
}

export function readTypography(value: unknown): TypographyPreset {
  return typeof value === 'string' && typographyOptions.includes(value as TypographyPreset) ? value as TypographyPreset : 'current';
}
