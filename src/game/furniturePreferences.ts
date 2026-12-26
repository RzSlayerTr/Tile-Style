export const FURNITURE_PREFERENCES_KEY = 'tile_style_furniture_preferences_v1';
export interface FurniturePreferences {
  favorites: string[];
  recent: string[];
}
const EMPTY: FurniturePreferences = { favorites: [], recent: [] };

export function parseFurniturePreferences(raw: string | null): FurniturePreferences {
  if (!raw) return { ...EMPTY };
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return { ...EMPTY };
    const data = value as Partial<FurniturePreferences>;
    const clean = (items: unknown, limit: number) =>
      Array.isArray(items) ? [...new Set(items.filter((id): id is string =>
        typeof id === 'string' && /^[a-zA-Z0-9_]+$/.test(id)))].slice(0, limit) : [];
    return { favorites: clean(data.favorites, 100), recent: clean(data.recent, 16) };
  } catch {
    return { ...EMPTY };
  }
}

export function toggleFurnitureFavorite(prefs: FurniturePreferences, id: string): FurniturePreferences {
  return { ...prefs, favorites: prefs.favorites.includes(id)
    ? prefs.favorites.filter((item) => item !== id) : [id, ...prefs.favorites].slice(0, 100) };
}

export function markFurnitureUsed(prefs: FurniturePreferences, id: string): FurniturePreferences {
  return { ...prefs, recent: [id, ...prefs.recent.filter((item) => item !== id)].slice(0, 16) };
}

export function loadFurniturePreferences(): FurniturePreferences {
  try { return parseFurniturePreferences(localStorage.getItem(FURNITURE_PREFERENCES_KEY)); }
  catch { return { ...EMPTY }; }
}

export function saveFurniturePreferences(prefs: FurniturePreferences): void {
  try { localStorage.setItem(FURNITURE_PREFERENCES_KEY, JSON.stringify(prefs)); }
  catch { /* The editor remains usable when browser storage is unavailable. */ }
}
