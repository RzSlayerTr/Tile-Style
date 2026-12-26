import { HOUSES, ROOMS, isHouseUnlocked } from './catalog';
import { getFreeRoomMappingByLegacyId, createDefaultLayoutForMappedRoom, type FreeRoomMappingEntry, type LockedFreeRoomInfo } from './freePlacementIntegration';
import { createEmptyEditorRoom, getDefaultAssetDirection, type EditorRoomPreset } from './freePlacementEditor';
import { addFurnitureInstance } from './freePlacementEngine';
import { getLegacySlotUnlockMapping } from './freePlacementUnlocks';
import { getKenneyAssetById } from './kenneyCatalog';
import type { RoomLayoutState } from './freePlacementTypes';
import type { Language, PersistedProgress } from './types';

/** Stable IDs preserve existing free layouts. Every campaign room now has an editor. */
export function freeHomeRoomId(legacyRoomId: string): string | undefined {
  if (!ROOMS.some((room) => room.id === legacyRoomId)) return undefined;
  return getFreeRoomMappingByLegacyId(legacyRoomId)?.freeRoomId ?? `free_${legacyRoomId}`;
}

export function legacyHomeRoomId(freeRoomId: string): string | undefined {
  return ROOMS.find((room) => freeHomeRoomId(room.id) === freeRoomId)?.id;
}

/** Houses open when their first campaign level opens. Previously unlocked houses stay open. */
export function getFreeHomeRooms(progress: PersistedProgress, lang: Language): {
  available: EditorRoomPreset[];
  locked: LockedFreeRoomInfo[];
} {
  const reached = Math.max(progress.normal.maxUnlockedLevel, progress.timeAttack.maxUnlockedLevel);
  const available: EditorRoomPreset[] = [];
  const locked: LockedFreeRoomInfo[] = [];
  for (const room of ROOMS) {
    const house = HOUSES.find((entry) => entry.id === room.houseId)!;
    const roomId = freeHomeRoomId(room.id)!;
    const gridCols = room.houseId === 'compact_loft' && room.id === 'h2_lounge' ? 5 : 6;
    const gridRows = gridCols === 5 ? 4 : 6;
    const label = `${house.name[lang]} · ${room.name[lang]}`;
    if (reached >= house.levelRange[0] || isHouseUnlocked(house.index, progress.placedStyles)) {
      available.push({ roomId, label, shortLabel: room.shortName[lang], gridCols, gridRows });
    } else {
      const requiredLevel = house.levelRange[0];
      locked.push({
        legacyRoomId: room.id, freeRoomId: roomId, houseId: house.id, houseIndex: house.index,
        label, shortLabel: room.shortName[lang], requiredHouseName: house.name[lang],
        completedSlots: Math.min(reached - 1, requiredLevel - 1), totalSlots: requiredLevel - 1,
        reason: lang === 'tr' ? `Bölüm ${requiredLevel} açıldığında kullanılabilir` : `Available when level ${requiredLevel} is unlocked`,
      });
    }
  }
  return { available, locked };
}

export function resolveFreeHomeRoom(legacyRoomId: string, available: readonly EditorRoomPreset[]): string {
  const requested = freeHomeRoomId(legacyRoomId);
  return available.find((room) => room.roomId === requested)?.roomId ?? available[0]?.roomId ?? 'free_h1_living';
}

export function getAvailableFreeHomeMappings(progress: PersistedProgress): FreeRoomMappingEntry[] {
  const ids = new Set(getFreeHomeRooms(progress, 'en').available.map((room) => room.roomId));
  return ROOMS.flatMap((room) => {
    const freeRoomId = freeHomeRoomId(room.id)!;
    const previous = getFreeRoomMappingByLegacyId(room.id);
    if (!ids.has(freeRoomId) || !previous) return [];
    return [{ ...previous, status: 'supported' as const, freeRoomId }];
  });
}

/** Convert old slot placements only when a free layout does not already exist. */
export function createFreeHomeLayout(
  roomId: string,
  placedStyles: Readonly<Record<string, number>>,
  now = Date.now()
): RoomLayoutState {
  const legacyId = legacyHomeRoomId(roomId);
  const room = ROOMS.find((entry) => entry.id === legacyId);
  if (!room) return createEmptyEditorRoom(roomId, 6, 6, now);
  const compact = room.id === 'h2_lounge';
  const placedSlots = room.slotIds.filter((id) => placedStyles[id] !== undefined);
  if (!placedSlots.length) {
    return createDefaultLayoutForMappedRoom(roomId, now) ??
      createEmptyEditorRoom(roomId, compact ? 5 : 6, compact ? 4 : 6, now);
  }
  let layout = createEmptyEditorRoom(roomId, compact ? 5 : 6, compact ? 4 : 6, now);
  const mappings = getLegacySlotUnlockMapping();
  for (const slotId of placedSlots) {
    const entry = mappings.get(slotId);
    const asset = entry && getKenneyAssetById(entry.assetId);
    if (!asset || !asset.canPlaceIndependently) continue;
    let placed = false;
    for (let z = 0.5; z < layout.gridRows && !placed; z += 0.5) {
      for (let x = 0.5; x < layout.gridCols && !placed; x += 0.5) {
        const result = addFurnitureInstance(layout, {
          instanceId: `legacy_${slotId}`, assetId: asset.id, direction: getDefaultAssetDirection(asset),
          x, z, addedAt: now,
        });
        if (result.ok) {
          layout = result.layout;
          placed = true;
        }
      }
    }
  }
  return layout;
}
