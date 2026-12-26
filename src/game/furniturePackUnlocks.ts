import type { FurnitureUnlockEntry, NewlyUnlockedFurnitureItem } from './freePlacementUnlocks';
import type { PersistedProgress } from './types';

/** The TV, couch and lamp are available immediately. Other pieces reward campaign progress. */
const STARTER_IDS = ['tileWallTV', 'kayCouch', 'kayTableLamp'];
const LEVEL_REWARDS: readonly [number, 'mini_boss' | 'house_boss', readonly string[]][] = [
  [12, 'mini_boss', ['kayArmchair', 'kayCoffeeTable']],
  [25, 'house_boss', ['kayBedDouble', 'kayDesk']],
  [37, 'mini_boss', ['kayChair', 'kayStandingLamp']],
  [50, 'house_boss', ['kayCabinet', 'kayRug']],
  [62, 'mini_boss', ['kayBedSingle', 'kaySideboard']],
  [75, 'house_boss', ['kayShelf', 'kayDiningTable']],
  [87, 'mini_boss', ['kayPicture', 'kayCactus']],
];

export const FURNITURE_PACK_UNLOCKS: readonly FurnitureUnlockEntry[] = [
  ...STARTER_IDS.map((assetId): FurnitureUnlockEntry => ({
    assetId, source: { kind: 'starter' }, unlockHint: { en: 'Starter collection', tr: 'Başlangıç koleksiyonu' },
  })),
  ...LEVEL_REWARDS.flatMap(([levelId, tier, ids]) => ids.map((assetId): FurnitureUnlockEntry => ({
    assetId, source: { kind: 'level_clear', levelId, tier },
    unlockHint: { en: `Complete level ${levelId}`, tr: `${levelId}. bölümü tamamla` },
  }))),
];

export function unlockedFurniturePackEntries(progress: PersistedProgress): readonly FurnitureUnlockEntry[] {
  const completed = new Set(progress.normal.completedLevels);
  return FURNITURE_PACK_UNLOCKS.filter(({ source }) =>
    source.kind === 'starter' || (source.kind === 'level_clear' && completed.has(source.levelId))
  );
}

export function newlyUnlockedFurniturePack(
  previous: PersistedProgress, next: PersistedProgress
): NewlyUnlockedFurnitureItem[] {
  const before = new Set(unlockedFurniturePackEntries(previous).map((entry) => entry.assetId));
  return unlockedFurniturePackEntries(next).filter((entry) => !before.has(entry.assetId)).map((entry) => ({
    assetId: entry.assetId, source: entry.source, unlockHint: entry.unlockHint,
  }));
}
