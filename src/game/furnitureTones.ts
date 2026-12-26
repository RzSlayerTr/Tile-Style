import type { FurnitureTone, KenneyAssetDef } from './freePlacementTypes';

export const FURNITURE_TONES: readonly FurnitureTone[] = ['natural', 'warm', 'cool', 'sage'];
export const TONE_LABELS: Record<FurnitureTone, { tr: string; en: string }> = {
  natural: { tr: 'Orijinal', en: 'Original' }, warm: { tr: 'Sıcak', en: 'Warm' },
  cool: { tr: 'Soğuk', en: 'Cool' }, sage: { tr: 'Adaçayı', en: 'Sage' },
};
const FILTERS: Record<FurnitureTone, string> = {
  natural: 'none', warm: 'sepia(.32) saturate(1.18) hue-rotate(-12deg)',
  cool: 'sepia(.24) saturate(1.12) hue-rotate(155deg)', sage: 'sepia(.3) saturate(1.1) hue-rotate(65deg)',
};
export function isFurnitureTone(value: unknown): value is FurnitureTone {
  return typeof value === 'string' && FURNITURE_TONES.includes(value as FurnitureTone);
}
export function furnitureToneFilter(tone?: FurnitureTone): string { return FILTERS[tone ?? 'natural']; }
export function canCustomizeFurniture(asset: KenneyAssetDef): boolean {
  return ['sofas_lounge', 'chairs_stools', 'tables_desks', 'beds_bedroom', 'cabinets_storage', 'bookcases_shelves', 'rugs'].includes(asset.category);
}
