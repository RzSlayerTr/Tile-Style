import { addFurnitureInstance, validateRoomLayout } from './freePlacementEngine';
import { resolvePointerCandidate } from './freePlacementEditor';
import type { RoomLayoutState } from './freePlacementTypes';
import { getKenneyAssetById } from './kenneyCatalog';

export const ROOM_TEMPLATES_KEY = 'tile_style_room_templates_v1';
export const MAX_SAVED_TEMPLATES = 8;

interface TemplateSlot {
  ids: readonly string[];
  x: number;
  z: number;
}
interface BuiltInTemplate {
  id: string;
  name: { tr: string; en: string };
  surfaces: { wall: number; floor: number };
  slots: readonly TemplateSlot[];
}

const sofa = ['kayCouch', 'loungeSofa'];
const plant = ['kayCactus', 'pottedPlant'];
const table = ['kayCoffeeTable', 'tableCoffee'];
const chair = ['kayArmchair', 'chair'];
const rug = ['kayRug', 'rugRectangle'];
const television = ['tileWallTV'];

export const BUILT_IN_ROOM_TEMPLATES: readonly BuiltInTemplate[] = [
  { id: 'nordic', name: { tr: 'Nordik salon', en: 'Nordic living' }, surfaces: { wall: 0, floor: 0 },
    slots: [{ ids: rug, x: .52, z: .52 }, { ids: sofa, x: .22, z: .55 },
      { ids: table, x: .54, z: .55 }, { ids: plant, x: .15, z: .16 }, { ids: television, x: .62, z: 0 }] },
  { id: 'city', name: { tr: 'Şehir sineması', en: 'City cinema' }, surfaces: { wall: 3, floor: 3 },
    slots: [{ ids: sofa, x: .58, z: .72 }, { ids: television, x: 0, z: .48 },
      { ids: table, x: .44, z: .42 }, { ids: chair, x: .78, z: .25 }, { ids: plant, x: .15, z: .16 }] },
  { id: 'aegean', name: { tr: 'Ege esintisi', en: 'Aegean retreat' }, surfaces: { wall: 1, floor: 2 },
    slots: [{ ids: rug, x: .52, z: .52 }, { ids: chair, x: .26, z: .45 },
      { ids: sofa, x: .66, z: .69 }, { ids: plant, x: .15, z: .15 }, { ids: table, x: .55, z: .36 }] },
  { id: 'reading', name: { tr: 'Okuma köşesi', en: 'Reading corner' }, surfaces: { wall: 2, floor: 1 },
    slots: [{ ids: chair, x: .28, z: .43 }, { ids: ['bookcaseOpenLow'], x: .58, z: .12 },
      { ids: ['sideTable'], x: .50, z: .56 }, { ids: plant, x: .16, z: .16 }, { ids: rug, x: .50, z: .52 }] },
  { id: 'studio', name: { tr: 'Yaratıcı stüdyo', en: 'Creative studio' }, surfaces: { wall: 0, floor: 1 },
    slots: [{ ids: ['kayDesk', 'desk'], x: .54, z: .18 }, { ids: ['kayChair', 'chair'], x: .54, z: .39 },
      { ids: ['bookcaseOpenLow'], x: .15, z: .48 }, { ids: plant, x: .82, z: .16 }, { ids: sofa, x: .61, z: .76 }] },
];

export interface SavedRoomTemplate {
  id: string;
  name: string;
  layout: RoomLayoutState;
}

/** Fit each available piece near its suggested position, using normal placement validation. */
export function createBuiltInRoomLayout(
  id: string, current: RoomLayoutState, unlocked?: ReadonlySet<string>, now = Date.now()
): RoomLayoutState | null {
  const template = BUILT_IN_ROOM_TEMPLATES.find((entry) => entry.id === id);
  if (!template) return null;
  let layout: RoomLayoutState = { ...current, items: [], surfaces: { ...template.surfaces }, updatedAt: now };
  for (const slot of template.slots) {
    const asset = slot.ids.map(getKenneyAssetById).find((entry) =>
      entry && (!unlocked || unlocked.has(entry.id)));
    if (!asset) continue;
    const points: { x: number; z: number; distance: number }[] = [];
    for (let x = 0; x <= current.gridCols; x += .25) {
      for (let z = 0; z <= current.gridRows; z += .25) {
        points.push({ x, z, distance: (x - slot.x * current.gridCols) ** 2 + (z - slot.z * current.gridRows) ** 2 });
      }
    }
    points.sort((a, b) => a.distance - b.distance);
    for (const point of points) {
      const candidate = resolvePointerCandidate({
        layout, asset, worldX: point.x, worldZ: point.z, mode: 'new', now,
      });
      const result = addFurnitureInstance(layout, candidate);
      if (result.ok) { layout = result.layout; break; }
    }
  }
  return layout.items.length ? layout : null;
}

/** Templates are only reusable in equally sized rooms and cannot grant locked furniture. */
export function prepareSavedRoomLayout(
  template: SavedRoomTemplate, current: RoomLayoutState, unlocked?: ReadonlySet<string>, now = Date.now()
): RoomLayoutState | null {
  const source = template.layout;
  if (source.gridCols !== current.gridCols || source.gridRows !== current.gridRows ||
      source.items.some((item) => unlocked && !unlocked.has(item.assetId))) return null;
  const next = { ...source, roomId: current.roomId, items: source.items.map((item) => ({ ...item })), updatedAt: now };
  return validateRoomLayout(next).valid ? next : null;
}

export function parseSavedRoomTemplates(raw: string | null): SavedRoomTemplate[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(data)) return [];
    const result: SavedRoomTemplate[] = [];
    for (const value of data) {
      if (!value || typeof value.id !== 'string' || typeof value.name !== 'string' ||
          !value.name.trim() || !value.layout || result.some((entry) => entry.id === value.id)) continue;
      const layout = value.layout as RoomLayoutState;
      if (!Number.isInteger(layout.gridCols) || !Number.isInteger(layout.gridRows) ||
          layout.gridCols < 1 || layout.gridRows < 1 || layout.gridCols > 30 || layout.gridRows > 30 ||
          !Array.isArray(layout.items) || layout.items.length > 500 || !validateRoomLayout(layout).valid) continue;
      result.push({ id: value.id, name: value.name.trim().slice(0, 32), layout });
      if (result.length === MAX_SAVED_TEMPLATES) break;
    }
    return result;
  } catch { return []; }
}

export function loadSavedRoomTemplates(): SavedRoomTemplate[] {
  try { return parseSavedRoomTemplates(localStorage.getItem(ROOM_TEMPLATES_KEY)); }
  catch { return []; }
}

export function saveRoomTemplates(templates: SavedRoomTemplate[]): boolean {
  try { localStorage.setItem(ROOM_TEMPLATES_KEY, JSON.stringify(templates.slice(0, MAX_SAVED_TEMPLATES))); return true; }
  catch { return false; }
}
