import type { Language } from './types';

export const ROOM_FINISHES = {
  wall: [
    { name: { tr: 'Krem', en: 'Cream' }, left: '#f4efe6', right: '#e7dfd1' },
    { name: { tr: 'Adaçayı', en: 'Sage' }, left: '#dce9d7', right: '#c3d7bd' },
    { name: { tr: 'Gül', en: 'Rose' }, left: '#f0dad5', right: '#dfbdb7' },
    { name: { tr: 'Gökyüzü', en: 'Sky' }, left: '#dbe8ef', right: '#bbd1df' },
    { name: { tr: 'Kırağı', en: 'Frost' }, left: '#e8f3f3', right: '#bed8df' },
    { name: { tr: 'Pirinç', en: 'Brass' }, left: '#e8d8b8', right: '#cdb18a' },
    { name: { tr: 'Zeytin', en: 'Olive' }, left: '#dce4c8', right: '#b5c498' },
    { name: { tr: 'Şafak', en: 'Dawn' }, left: '#ead9d5', right: '#bca8c5' },
  ],
  floor: [
    { name: { tr: 'Meşe', en: 'Oak' }, color: '#dfd2be' },
    { name: { tr: 'Ceviz', en: 'Walnut' }, color: '#b38d69' },
    { name: { tr: 'Akçaağaç', en: 'Maple' }, color: '#ecd6a7' },
    { name: { tr: 'Taş', en: 'Stone' }, color: '#c3c5c3' },
    { name: { tr: 'Buz Mermeri', en: 'Ice marble' }, color: '#cbdde1' },
    { name: { tr: 'Bakır Meşe', en: 'Copper oak' }, color: '#bd8961' },
    { name: { tr: 'Kum Taşı', en: 'Sandstone' }, color: '#d7b98e' },
    { name: { tr: 'Altın Mermer', en: 'Golden marble' }, color: '#d9c6a6' },
  ],
} as const;

export const ROOM_THEME_PRESETS = [
  { id: 'winter', name: { tr: 'Kış Bahçesi', en: 'Winter Garden' }, level: 125, wall: 4, floor: 4 },
  { id: 'atelier', name: { tr: 'Metropol Atölye', en: 'Metropolitan Atelier' }, level: 150, wall: 5, floor: 5 },
  { id: 'aegean', name: { tr: 'Ege Pavilyonu', en: 'Aegean Pavilion' }, level: 175, wall: 6, floor: 6 },
  { id: 'horizon', name: { tr: 'Büyük Ufuk', en: 'Grand Horizon' }, level: 200, wall: 7, floor: 7 },
] as const;

export function validFinishIndex(value: unknown, kind: keyof typeof ROOM_FINISHES): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < ROOM_FINISHES[kind].length ? value : 0;
}

export function finishName(kind: keyof typeof ROOM_FINISHES, index: number, lang: Language): string {
  return ROOM_FINISHES[kind][validFinishIndex(index, kind)].name[lang];
}
