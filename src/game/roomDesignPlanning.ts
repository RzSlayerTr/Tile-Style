import { getInstanceBounds, moveFurnitureInstance } from './freePlacementEngine';
import { FURNITURE_ASSET_CATALOG, getKenneyAssetById } from './kenneyCatalog';
import type { AssetCategory, KenneyAssetDef, PlacedFurnitureInstance, RoomLayoutState } from './freePlacementTypes';

type RoomKind = 'living' | 'kitchen' | 'bedroom' | 'entry' | 'office' | 'sunroom' | 'library' | 'terrace';
interface RoomProfile {
  tags: readonly string[];
  categories: readonly AssetCategory[];
  essentials: readonly string[];
}
const PROFILES: Record<RoomKind, RoomProfile> = {
  living: { tags: ['living', 'lounge', 'salon'], categories: ['sofas_lounge', 'tables_desks', 'rugs', 'chairs_stools', 'plants_decor'], essentials: ['tileWallTV', 'kayCouch', 'tableCoffee', 'rugRectangle', 'pottedPlant'] },
  kitchen: { tags: ['kitchen', 'dining'], categories: ['kitchen', 'tables_desks', 'chairs_stools', 'tabletop_accessories'], essentials: ['kitchenFridge', 'kitchenStove', 'kitchenCabinet', 'kayDiningTable', 'chair'] },
  bedroom: { tags: ['bedroom'], categories: ['beds_bedroom', 'cabinets_storage', 'floor_lighting', 'rugs'], essentials: ['kayBedDouble', 'bedDouble', 'sideTable', 'lampRoundTable', 'rugRectangle'] },
  entry: { tags: ['entry'], categories: ['rugs', 'cabinets_storage', 'chairs_stools', 'plants_decor'], essentials: ['rugDoormat', 'coatRackStanding', 'bench', 'pottedPlant'] },
  office: { tags: ['office', 'studio', 'loft'], categories: ['tables_desks', 'chairs_stools', 'tabletop_accessories', 'bookcases_shelves'], essentials: ['kayDesk', 'desk', 'chairDesk', 'computerScreen', 'kayTableLamp', 'bookcaseOpenLow'] },
  sunroom: { tags: ['sunroom', 'living'], categories: ['plants_decor', 'chairs_stools', 'tables_desks', 'rugs'], essentials: ['pottedPlant', 'kayCactus', 'loungeChairRelax', 'tableRound', 'rugRound'] },
  library: { tags: ['library', 'office', 'bedroom'], categories: ['bookcases_shelves', 'chairs_stools', 'tables_desks', 'floor_lighting'], essentials: ['bookcaseOpen', 'books', 'kayDesk', 'chair', 'kayStandingLamp'] },
  terrace: { tags: ['terrace', 'sunroom'], categories: ['chairs_stools', 'plants_decor', 'tables_desks', 'rugs'], essentials: ['loungeChairRelax', 'pottedPlant', 'tableRound', 'rugDoormat'] },
};
const ROOM_KINDS: Record<string, RoomKind> = {
  h1_living: 'living', h1_kitchen: 'kitchen', h1_bedroom: 'bedroom', h2_entry: 'entry',
  h2_lounge: 'living', h2_studio: 'office', h3_salon: 'living', h3_sunroom: 'sunroom',
  h3_suite: 'bedroom', h4_terrace: 'terrace', h4_library: 'library', h4_skyline: 'living',
};
export function getRoomKind(roomId: string): RoomKind {
  return ROOM_KINDS[roomId.replace(/^free_/, '')] ?? 'living';
}

function fitsRoom(asset: KenneyAssetDef, layout: RoomLayoutState): boolean {
  const { widthTiles: w, depthTiles: d, heightTiles: h } = asset.footprint;
  if (asset.layer === 'wall') return w <= Math.max(layout.gridCols, layout.gridRows) && h <= 2.6;
  if (asset.layer === 'ceiling') return w <= layout.gridCols && d <= layout.gridRows || d <= layout.gridCols && w <= layout.gridRows;
  if (asset.layer === 'tabletop') return layout.items.some((item) => getKenneyAssetById(item.assetId)?.supportsTabletop);
  return w <= layout.gridCols && d <= layout.gridRows || d <= layout.gridCols && w <= layout.gridRows;
}

/** Rank useful, room-sized pieces first. Existing pieces rank lower so suggestions fill gaps. */
export function recommendFurniture(layout: RoomLayoutState, unlocked?: ReadonlySet<string>): string[] {
  const profile = PROFILES[getRoomKind(layout.roomId)];
  const placed = new Set(layout.items.map((item) => item.assetId));
  return FURNITURE_ASSET_CATALOG.flatMap((asset, index) => {
    if (!fitsRoom(asset, layout)) return [];
    const essential = profile.essentials.indexOf(asset.id);
    const tag = profile.tags.findIndex((value) => asset.roomTags.includes(value));
    const category = profile.categories.indexOf(asset.category);
    if (essential < 0 && tag < 0 && category < 0) return [];
    const score = (essential >= 0 ? 100 - essential * 3 : 0) +
      (tag >= 0 ? 30 - tag * 4 : 0) + (category >= 0 ? 20 - category * 2 : 0) -
      (placed.has(asset.id) ? 25 : 0) + (!unlocked || unlocked.has(asset.id) ? 200 : 0);
    return [{ id: asset.id, score, index }];
  }).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 24).map((entry) => entry.id);
}

function preferredPosition(item: PlacedFurnitureInstance, asset: KenneyAssetDef, kind: RoomKind, ordinal: number) {
  const id = asset.id.toLowerCase();
  if (asset.layer === 'rug') return { x: .51, z: .52 };
  if (asset.category === 'beds_bedroom') return { x: .48, z: .22 };
  if (asset.category === 'sofas_lounge') return { x: .23, z: .52 };
  if (asset.category === 'kitchen' || asset.category === 'bathroom' || asset.category === 'laundry') {
    return ordinal % 2 ? { x: .20, z: .43 } : { x: .48, z: .19 };
  }
  if (asset.category === 'tables_desks') return /desk|office/.test(id) || kind === 'office' || kind === 'library'
    ? { x: .48, z: .22 } : { x: .53, z: .53 };
  if (asset.category === 'chairs_stools') return { x: .73, z: ordinal % 2 ? .38 : .65 };
  if (asset.category === 'cabinets_storage' || asset.category === 'bookcases_shelves') return { x: .18, z: .32 };
  if (asset.category === 'plants_decor' || asset.category === 'floor_lighting') return ordinal % 2
    ? { x: .79, z: .18 } : { x: .16, z: .78 };
  return { x: item.x, z: item.z, absolute: true };
}

export interface RoomArrangement {
  layout: RoomLayoutState;
  moved: number;
}

/** Improve placement incrementally using the same collision rules as manual editing.
 * Existing wall/ceiling items stay in place and tabletop children move with their parent.
 */
export function proposeRoomArrangement(layout: RoomLayoutState, now = Date.now()): RoomArrangement {
  const kind = getRoomKind(layout.roomId);
  const movable = layout.items.filter((item) => {
    const layer = getKenneyAssetById(item.assetId)?.layer;
    return layer === 'floor' || layer === 'rug';
  }).sort((a, b) => {
    const area = (item: PlacedFurnitureInstance) => {
      const fp = getKenneyAssetById(item.assetId)?.footprint;
      return fp ? fp.widthTiles * fp.depthTiles : 0;
    };
    return area(b) - area(a) || a.instanceId.localeCompare(b.instanceId);
  });
  let next = layout;
  let moved = 0;
  const counts = new Map<AssetCategory, number>();
  for (const item of movable) {
    const asset = getKenneyAssetById(item.assetId);
    if (!asset) continue;
    const ordinal = counts.get(asset.category) ?? 0;
    counts.set(asset.category, ordinal + 1);
    const target = preferredPosition(item, asset, kind, ordinal);
    const tx = 'absolute' in target ? target.x : target.x * layout.gridCols;
    const tz = 'absolute' in target ? target.z : target.z * layout.gridRows;
    const score = (x: number, z: number) => (x - tx) ** 2 + (z - tz) ** 2;
    const currentScore = score(item.x, item.z);
    const points: { x: number; z: number; score: number }[] = [];
    for (let x = .25; x < layout.gridCols; x += .5) {
      for (let z = .25; z < layout.gridRows; z += .5) {
        const bounds = getInstanceBounds({ ...item, x, z }, asset);
        if (bounds.minX < 0 || bounds.minZ < 0 || bounds.maxX > layout.gridCols || bounds.maxZ > layout.gridRows) continue;
        const value = score(x, z);
        if (value + .15 < currentScore) points.push({ x, z, score: value });
      }
    }
    points.sort((a, b) => a.score - b.score);
    for (const point of points.slice(0, 40)) {
      const result = moveFurnitureInstance(next, item.instanceId, { x: point.x, z: point.z, updatedAt: now });
      if (result.ok) { next = result.layout; moved++; break; }
    }
  }
  return { layout: next, moved };
}
