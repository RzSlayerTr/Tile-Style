/**
 * Pure, deterministic progression-unlock notification helpers for Free Home Design (Phase 5.2C).
 *
 * Intentionally free of React, DOM, browser globals, localStorage, and Vite.
 * Reuses `getNewlyUnlockedKenneyAssets` from `freePlacementUnlocks.ts` and
 * `getNewlyUnlockedFreeRoomMappings` from `freePlacementIntegration.ts`.
 * Does NOT modify storage schemas, registries, rewards, or ownership derivation.
 */

import {
  getNewlyUnlockedFreeRoomMappings,
  type FreeRoomMappingEntry,
} from './freePlacementIntegration';
import type { AssetCategory } from './freePlacementTypes';
import {
  getNewlyUnlockedKenneyAssets,
  type FurnitureUnlockSourceKind,
  type NewlyUnlockedFurnitureItem,
} from './freePlacementUnlocks';
import { getKenneyAssetById } from './kenneyCatalog';
import { newlyUnlockedFurniturePack } from './furniturePackUnlocks';
import type { Language, PersistedProgress } from './types';

export const CATEGORY_LABELS_I18N: Readonly<Record<AssetCategory, { en: string; tr: string }>> = {
  sofas_lounge: { en: 'Sofas & Lounge', tr: 'Koltuk ve Oturma' },
  chairs_stools: { en: 'Chairs & Stools', tr: 'Sandalye ve Tabure' },
  tables_desks: { en: 'Tables & Desks', tr: 'Masa ve Sehpa' },
  beds_bedroom: { en: 'Beds & Bedroom', tr: 'Yatak Odası' },
  cabinets_storage: { en: 'Cabinets & Storage', tr: 'Dolap ve Depolama' },
  bookcases_shelves: { en: 'Bookcases & Shelves', tr: 'Kitaplık ve Raf' },
  rugs: { en: 'Rugs', tr: 'Halılar' },
  floor_lighting: { en: 'Floor Lighting', tr: 'Ayaklı Aydınlatma' },
  wall_ceiling_lighting: { en: 'Wall & Ceiling Lights', tr: 'Duvar ve Tavan Işıkları' },
  plants_decor: { en: 'Plants & Decor', tr: 'Bitki ve Dekor' },
  kitchen: { en: 'Kitchen', tr: 'Mutfak' },
  bathroom: { en: 'Bathroom', tr: 'Banyo' },
  laundry: { en: 'Laundry', tr: 'Çamaşır' },
  tabletop_accessories: { en: 'Electronics & Accessories', tr: 'Elektronik ve Aksesuar' },
};

export interface FreeDesignFurnitureUnlockSummaryItem {
  assetId: string;
  name: string;
  category: AssetCategory;
  categoryLabel: string;
  sourceKind: FurnitureUnlockSourceKind;
}

export interface FreeDesignRoomUnlockSummaryItem {
  freeRoomId: string;
  legacyRoomId: string;
  label: string;
  shortLabel: string;
}

export interface FreeDesignUnlockTransition {
  newlyUnlockedFurniture: NewlyUnlockedFurnitureItem[];
  newlyUnlockedRooms: FreeRoomMappingEntry[];
  hasNewUnlocks: boolean;
}

export interface FreeDesignUnlockNotification {
  id: string;
  kind: 'furniture' | 'rooms' | 'combined';
  title: string;
  body: string;
  furnitureItems: FreeDesignFurnitureUnlockSummaryItem[];
  unlockedRooms: FreeDesignRoomUnlockSummaryItem[];
  totalFurnitureCount: number;
  extraFurnitureCount: number;
}

export const MAX_NAMED_UNLOCK_ITEMS = 3;

/**
 * Compares two `PersistedProgress` snapshots to identify genuine newly unlocked
 * Free Design furniture and rooms.
 *
 * Safety guarantees:
 * - Returns empty transition when `previousProgress` is `null` (initial hydration).
 * - Deduplicates against optional `seenFurnitureIds` and `seenFreeRoomIds` sets so
 *   ordinary rerenders, StrictMode double-effects, and already-owned items never re-notify.
 */
export function detectProgressionUnlockTransition(
  previousProgress: PersistedProgress | null,
  nextProgress: PersistedProgress,
  seenFurnitureIds?: ReadonlySet<string>,
  seenFreeRoomIds?: ReadonlySet<string>
): FreeDesignUnlockTransition {
  if (!previousProgress) {
    return {
      newlyUnlockedFurniture: [],
      newlyUnlockedRooms: [],
      hasNewUnlocks: false,
    };
  }

  const rawFurniture = [
    ...getNewlyUnlockedKenneyAssets(previousProgress, nextProgress),
    ...newlyUnlockedFurniturePack(previousProgress, nextProgress),
  ];
  const newlyUnlockedFurniture = seenFurnitureIds
    ? rawFurniture.filter((item) => !seenFurnitureIds.has(item.assetId))
    : rawFurniture;

  const rawRooms = getNewlyUnlockedFreeRoomMappings(
    previousProgress.placedStyles,
    nextProgress.placedStyles
  );
  const newlyUnlockedRooms = seenFreeRoomIds
    ? rawRooms.filter((entry) => entry.freeRoomId && !seenFreeRoomIds.has(entry.freeRoomId))
    : rawRooms;

  return {
    newlyUnlockedFurniture,
    newlyUnlockedRooms,
    hasNewUnlocks: newlyUnlockedFurniture.length > 0 || newlyUnlockedRooms.length > 0,
  };
}

/**
 * Formats a concise, localized (EN/TR) unlock notification payload using real Kenney
 * furniture names, localized categories, and Free Design room names.
 */
export function buildFreeDesignUnlockNotification(args: {
  id: string;
  newlyUnlockedFurniture: readonly NewlyUnlockedFurnitureItem[];
  newlyUnlockedRooms: readonly FreeRoomMappingEntry[];
  lang: Language;
  maxNamedItems?: number;
}): FreeDesignUnlockNotification | null {
  const { id, newlyUnlockedFurniture, newlyUnlockedRooms, lang } = args;
  const maxNamed = Math.max(1, args.maxNamedItems ?? MAX_NAMED_UNLOCK_ITEMS);

  if (newlyUnlockedFurniture.length === 0 && newlyUnlockedRooms.length === 0) {
    return null;
  }

  const allFurnitureItems: FreeDesignFurnitureUnlockSummaryItem[] = newlyUnlockedFurniture.map(
    (entry) => {
      const asset = getKenneyAssetById(entry.assetId);
      const category: AssetCategory = asset?.category ?? 'plants_decor';
      return {
        assetId: entry.assetId,
        name: asset?.name[lang] ?? entry.assetId,
        category,
        categoryLabel: CATEGORY_LABELS_I18N[category][lang],
        sourceKind: entry.source.kind,
      };
    }
  );

  const visibleItems = allFurnitureItems.slice(0, maxNamed);
  const extraFurnitureCount = Math.max(0, allFurnitureItems.length - visibleItems.length);

  const unlockedRooms: FreeDesignRoomUnlockSummaryItem[] = newlyUnlockedRooms
    .filter((entry): entry is FreeRoomMappingEntry & { freeRoomId: string } => Boolean(entry.freeRoomId))
    .map((entry) => ({
      freeRoomId: entry.freeRoomId,
      legacyRoomId: entry.legacyRoomId,
      label: entry.label[lang],
      shortLabel: entry.shortLabel[lang],
    }));

  const hasFurniture = allFurnitureItems.length > 0;
  const hasRooms = unlockedRooms.length > 0;

  if (hasRooms && !hasFurniture) {
    const roomNames = unlockedRooms.map((r) => r.shortLabel).join(', ');
    return {
      id,
      kind: 'rooms',
      title:
        lang === 'tr'
          ? 'Yeni Serbest Tasarım Odaları Açıldı'
          : 'New Free Design Rooms Unlocked',
      body:
        lang === 'tr'
          ? `${roomNames} artık Serbest Tasarım'da kullanılabilir.`
          : `${roomNames} ${unlockedRooms.length === 1 ? 'is' : 'are'} now available in Free Design.`,
      furnitureItems: [],
      unlockedRooms,
      totalFurnitureCount: 0,
      extraFurnitureCount: 0,
    };
  }

  const formattedFurnitureList = visibleItems
    .map((item) => `${item.name} (${item.categoryLabel})`)
    .join(', ');
  const extraSuffix =
    extraFurnitureCount > 0
      ? lang === 'tr'
        ? ` ve ${extraFurnitureCount} diğer`
        : ` and ${extraFurnitureCount} more`
      : '';

  if (hasFurniture && !hasRooms) {
    const isSingle = allFurnitureItems.length === 1;
    return {
      id,
      kind: 'furniture',
      title:
        lang === 'tr'
          ? isSingle
            ? "Serbest Tasarım'da Yeni Mobilya"
            : `${allFurnitureItems.length} Yeni Mobilya Açıldı`
          : isSingle
            ? 'New in Free Design'
            : `${allFurnitureItems.length} Furniture Unlocked`,
      body:
        lang === 'tr'
          ? `${formattedFurnitureList}${extraSuffix} artık Serbest Tasarım'da kullanılabilir.`
          : `${formattedFurnitureList}${extraSuffix} ${isSingle ? 'is' : 'are'} now available in Free Design.`,
      furnitureItems: visibleItems,
      unlockedRooms: [],
      totalFurnitureCount: allFurnitureItems.length,
      extraFurnitureCount,
    };
  }

  const roomNames = unlockedRooms.map((r) => r.shortLabel).join(', ');
  return {
    id,
    kind: 'combined',
    title:
      lang === 'tr'
        ? 'Serbest Tasarım İçeriği Açıldı'
        : 'New Free Design Content Unlocked',
    body:
      lang === 'tr'
        ? `${roomNames} · ${formattedFurnitureList}${extraSuffix} artık Serbest Tasarım'da kullanılabilir.`
        : `${roomNames} · ${formattedFurnitureList}${extraSuffix} are now available in Free Design.`,
    furnitureItems: visibleItems,
    unlockedRooms,
    totalFurnitureCount: allFurnitureItems.length,
    extraFurnitureCount,
  };
}
