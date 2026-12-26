/**
 * Data-driven furniture unlock registry for Tile & Style's Free Home Design system (Phase 5.2A).
 *
 * Pure TypeScript — intentionally free of React, DOM, browser APIs, localStorage, and Vite.
 *
 * Core invariants:
 * - Every one of the 120 `KENNEY_CATALOG` asset families appears exactly once.
 * - Every unlock source references a real existing progression identifier from
 *   `catalog.ts`, `progression.ts`, `challenges.ts`, or `kenneyCatalog.ts`.
 * - Ownership is derived purely and deterministically from existing `PersistedProgress`
 *   fields without mutating progress or modifying either storage schema.
 */

import { FURNITURE_CATALOG, LEVELS } from './catalog';
import { BONUS_LEVELS } from './challenges';
import type { AssetCategory } from './freePlacementTypes';
import { KENNEY_CATALOG, getKenneyAssetById } from './kenneyCatalog';
import { ACHIEVEMENTS, STAR_MILESTONES } from './progression';
import type { PersistedProgress } from './types';
import { FURNITURE_PACK_UNLOCKS, unlockedFurniturePackEntries } from './furniturePackUnlocks';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FurnitureUnlockSourceKind =
  | 'starter'
  | 'legacy_slot'
  | 'level_clear'
  | 'star_milestone'
  | 'bonus_level'
  | 'achievement';

export type FurnitureUnlockSource =
  | { readonly kind: 'starter' }
  | { readonly kind: 'legacy_slot'; readonly slotId: string; readonly foundInLevel: number }
  | { readonly kind: 'level_clear'; readonly levelId: number; readonly tier: 'mini_boss' | 'house_boss' }
  | { readonly kind: 'star_milestone'; readonly milestoneId: string; readonly starsRequired: number }
  | { readonly kind: 'bonus_level'; readonly bonusId: number; readonly unlockAtLevel: number }
  | { readonly kind: 'achievement'; readonly achievementId: string };

export interface FurnitureUnlockEntry {
  /** Foreign key referencing `KenneyAssetDef.id`. */
  readonly assetId: string;
  /** Exact progression mechanism granting ownership of this furniture family. */
  readonly source: FurnitureUnlockSource;
  /** Optional house affinity (0=Nordic Cottage, 1=City Loft, 2=Coast Villa, 3=Sun Penthouse). */
  readonly houseAffinity?: 0 | 1 | 2 | 3;
  /** Localized short unlock requirement label for locked inventory cards. */
  readonly unlockHint: { readonly en: string; readonly tr: string };
  /** Explicit note when a legacy slot has no 1:1 geometric equivalent in the Kenney pack. */
  readonly proxyNote?: string;
}

export interface CategoryUnlockCounts {
  readonly unlocked: number;
  readonly total: number;
}

export interface KenneyUnlockSnapshot {
  /** Deterministic set of all unlocked `KenneyAssetDef.id` values. */
  readonly unlockedIds: ReadonlySet<string>;
  /** Lookup mapping each unlocked asset ID to its registered unlock source. */
  readonly sourceByAssetId: ReadonlyMap<string, FurnitureUnlockSource>;
  /** Unlocked vs. total asset counts grouped by `AssetCategory`. */
  readonly countsByCategory: Readonly<Record<AssetCategory, CategoryUnlockCounts>>;
}

export interface NewlyUnlockedFurnitureItem {
  readonly assetId: string;
  readonly source: FurnitureUnlockSource;
  readonly unlockHint: { readonly en: string; readonly tr: string };
}

export type UnlockSourceDistribution = Readonly<Record<FurnitureUnlockSourceKind, number>>;

// ---------------------------------------------------------------------------
// Complete 120-Family Unlock Registry
// ---------------------------------------------------------------------------

/**
 * Exhaustive progression registry mapping all 120 Kenney asset families:
 * - 12 Starter Kit (basic living corner; kitchen/beds/bathroom/laundry/tech start locked)
 * - 39 Legacy Slot Bridge (1:1 with `FURNITURE_CATALOG`, Levels 1–91)
 * - 26 Star Milestone Chests (10 `STAR_MILESTONES`: `stars_12` through `stars_540`)
 * - 16 Bonus Vault Levels (8 `BONUS_LEVELS`, 2 families each)
 * - 24 Mini-Boss / House Boss Clears (8 mini-bosses × 1 + 8 house bosses × 2, Levels 12–200)
 * - 3 Mastery Achievements
 */
export const FURNITURE_UNLOCK_REGISTRY: readonly FurnitureUnlockEntry[] = [
  // =========================================================================
  // 1. STARTER KIT (12) — Available immediately on a new profile
  // =========================================================================
  {
    assetId: 'loungeSofa',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'chair',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'bench',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'tableCoffee',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'sideTable',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'desk',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'rugRectangle',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'pottedPlant',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'lampRoundTable',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'bookcaseOpenLow',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'books',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },
  {
    assetId: 'pillow',
    source: { kind: 'starter' },
    houseAffinity: 0,
    unlockHint: { en: 'Starter kit', tr: 'Başlangıç seti' },
  },

  // =========================================================================
  // 2. LEGACY SLOT BRIDGE (39) — 1:1 with `FURNITURE_CATALOG` (Levels 1–91)
  // =========================================================================
  // House 1: Nordic Cottage (10)
  {
    assetId: 'rugSquare',
    source: { kind: 'legacy_slot', slotId: 'h1_liv_rug', foundInLevel: 1 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Woven Rug (Lv 1)', tr: 'Dokuma Halıyı keşfet (Bölüm 1)' },
  },
  {
    assetId: 'loungeDesignSofa',
    source: { kind: 'legacy_slot', slotId: 'h1_liv_sofa', foundInLevel: 2 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Linen Sofa (Lv 2)', tr: 'Keten Kanepeyi keşfet (Bölüm 2)' },
  },
  {
    assetId: 'tableCoffeeSquare',
    source: { kind: 'legacy_slot', slotId: 'h1_liv_table', foundInLevel: 3 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Coffee Table (Lv 3)', tr: 'Orta Sehpayı keşfet (Bölüm 3)' },
  },
  {
    assetId: 'lampRoundFloor',
    source: { kind: 'legacy_slot', slotId: 'h1_liv_lamp', foundInLevel: 4 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Floor Lamp (Lv 4)', tr: 'Lambaderi keşfet (Bölüm 4)' },
  },
  {
    assetId: 'kitchenBar',
    source: { kind: 'legacy_slot', slotId: 'h1_kit_table', foundInLevel: 5 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Breakfast Island (Lv 5)', tr: 'Kahvaltı Adasını keşfet (Bölüm 5)' },
  },
  {
    assetId: 'chairCushion',
    source: { kind: 'legacy_slot', slotId: 'h1_kit_chair', foundInLevel: 6 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Bistro Chair (Lv 6)', tr: 'Bistro Sandalyeyi keşfet (Bölüm 6)' },
  },
  {
    assetId: 'lampSquareCeiling',
    source: { kind: 'legacy_slot', slotId: 'h1_kit_lamp', foundInLevel: 7 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Pendant Light (Lv 7)', tr: 'Sarkıt Lambayı keşfet (Bölüm 7)' },
    proxyNote: 'Kenney pack has no hanging pendant lamp; mapped to flush ceiling lamp.',
  },
  {
    assetId: 'bedSingle',
    source: { kind: 'legacy_slot', slotId: 'h1_bed_bed', foundInLevel: 10 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Platform Bed (Lv 10)', tr: 'Platform Yatağı keşfet (Bölüm 10)' },
  },
  {
    assetId: 'bookcaseClosed',
    source: { kind: 'legacy_slot', slotId: 'h1_bed_shelf', foundInLevel: 11 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Oak Bookshelf (Lv 11)', tr: 'Meşe Kitaplığı keşfet (Bölüm 11)' },
  },
  {
    assetId: 'plantSmall1',
    source: { kind: 'legacy_slot', slotId: 'h1_bed_plant', foundInLevel: 15 },
    houseAffinity: 0,
    unlockHint: { en: 'Discover Monstera Plant (Lv 15)', tr: 'Monstera Bitkisini keşfet (Bölüm 15)' },
  },

  // House 2: City Loft (9)
  {
    assetId: 'rugDoormat',
    source: { kind: 'legacy_slot', slotId: 'h2_ent_rug', foundInLevel: 26 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Runner Rug (Lv 26)', tr: 'Yolluk Halıyı keşfet (Bölüm 26)' },
  },
  {
    assetId: 'coatRack',
    source: { kind: 'legacy_slot', slotId: 'h2_ent_art', foundInLevel: 28 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Gallery Art (Lv 28)', tr: 'Galeri Tablosunu keşfet (Bölüm 28)' },
    proxyNote: 'Kenney pack has no framed wall art; mapped to wall-mounted entryway coat rack.',
  },
  {
    assetId: 'plantSmall2',
    source: { kind: 'legacy_slot', slotId: 'h2_ent_tree', foundInLevel: 30 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Fiddle Leaf Fig (Lv 30)', tr: 'Kemancı İncirini keşfet (Bölüm 30)' },
  },
  {
    assetId: 'loungeSofaLong',
    source: { kind: 'legacy_slot', slotId: 'h2_lng_sofa', foundInLevel: 32 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Loft Sofa (Lv 32)', tr: 'Loft Kanepeyi keşfet (Bölüm 32)' },
  },
  {
    assetId: 'tableCoffeeGlass',
    source: { kind: 'legacy_slot', slotId: 'h2_lng_table', foundInLevel: 34 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Loft Table (Lv 34)', tr: 'Loft Sehpasını keşfet (Bölüm 34)' },
  },
  {
    assetId: 'lampSquareTable',
    source: { kind: 'legacy_slot', slotId: 'h2_lng_lamp', foundInLevel: 36 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Arc Lamp (Lv 36)', tr: 'Yay Lambayı keşfet (Bölüm 36)' },
    proxyNote: 'Kenney pack has no floor arc lamp; mapped to modern square table lamp.',
  },
  {
    assetId: 'deskCorner',
    source: { kind: 'legacy_slot', slotId: 'h2_stu_desk', foundInLevel: 37 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Studio Desk (Lv 37)', tr: 'Stüdyo Masasını keşfet (Bölüm 37)' },
  },
  {
    assetId: 'bookcaseOpen',
    source: { kind: 'legacy_slot', slotId: 'h2_stu_shelf', foundInLevel: 38 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Display Shelf (Lv 38)', tr: 'Sergi Rafını keşfet (Bölüm 38)' },
  },
  {
    assetId: 'plantSmall3',
    source: { kind: 'legacy_slot', slotId: 'h2_stu_plant', foundInLevel: 40 },
    houseAffinity: 1,
    unlockHint: { en: 'Discover Studio Plant (Lv 40)', tr: 'Stüdyo Bitkisini keşfet (Bölüm 40)' },
  },

  // House 3: Coast Villa (10)
  {
    assetId: 'rugRound',
    source: { kind: 'legacy_slot', slotId: 'h3_sal_rug', foundInLevel: 51 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Statement Rug (Lv 51)', tr: 'Vurgu Halısını keşfet (Bölüm 51)' },
  },
  {
    assetId: 'loungeSofaCorner',
    source: { kind: 'legacy_slot', slotId: 'h3_sal_sofa', foundInLevel: 53 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Grand Sectional (Lv 53)', tr: 'Büyük Köşe Koltuğu keşfet (Bölüm 53)' },
  },
  {
    assetId: 'tableCoffeeGlassSquare',
    source: { kind: 'legacy_slot', slotId: 'h3_sal_table', foundInLevel: 55 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Sculpted Table (Lv 55)', tr: 'Heykelsi Sehpayı keşfet (Bölüm 55)' },
  },
  {
    assetId: 'ceilingFan',
    source: { kind: 'legacy_slot', slotId: 'h3_sal_pendant', foundInLevel: 57 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Villa Chandelier (Lv 57)', tr: 'Villa Avizesini keşfet (Bölüm 57)' },
    proxyNote: 'Kenney pack has no chandelier; mapped to ceiling fan fixture.',
  },
  {
    assetId: 'loungeChairRelax',
    source: { kind: 'legacy_slot', slotId: 'h3_sun_chair', foundInLevel: 59 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Reading Chair (Lv 59)', tr: 'Okuma Koltuğunu keşfet (Bölüm 59)' },
  },
  {
    assetId: 'benchCushion',
    source: { kind: 'legacy_slot', slotId: 'h3_sun_tree', foundInLevel: 61 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Olive Tree (Lv 61)', tr: 'Zeytin Ağacını keşfet (Bölüm 61)' },
    proxyNote: 'Kenney pack only has 4 plant families across 6 legacy plant/tree slots; mapped to sunroom bench.',
  },
  {
    assetId: 'benchCushionLow',
    source: { kind: 'legacy_slot', slotId: 'h3_sun_plant', foundInLevel: 63 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Terrace Plant (Lv 63)', tr: 'Teras Bitkisini keşfet (Bölüm 63)' },
    proxyNote: 'Kenney pack only has 4 plant families across 6 legacy plant/tree slots; mapped to low sunroom bench.',
  },
  {
    assetId: 'bedDouble',
    source: { kind: 'legacy_slot', slotId: 'h3_sui_bed', foundInLevel: 64 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Suite Bed (Lv 64)', tr: 'Süit Yatağı keşfet (Bölüm 64)' },
  },
  {
    assetId: 'bathroomMirror',
    source: { kind: 'legacy_slot', slotId: 'h3_sui_art', foundInLevel: 65 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Suite Canvas (Lv 65)', tr: 'Süit Tablosunu keşfet (Bölüm 65)' },
    proxyNote: 'Kenney pack has no framed canvas; mapped to wall-mounted framed mirror.',
  },
  {
    assetId: 'lampSquareFloor',
    source: { kind: 'legacy_slot', slotId: 'h3_sui_lamp', foundInLevel: 73 },
    houseAffinity: 2,
    unlockHint: { en: 'Discover Brass Lamp (Lv 73)', tr: 'Pirinç Lambayı keşfet (Bölüm 73)' },
  },

  // House 4: Sun Penthouse (10)
  {
    assetId: 'rugRounded',
    source: { kind: 'legacy_slot', slotId: 'h4_ter_rug', foundInLevel: 76 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Outdoor Rug (Lv 76)', tr: 'Dış Mekân Halısını keşfet (Bölüm 76)' },
  },
  {
    assetId: 'loungeDesignChair',
    source: { kind: 'legacy_slot', slotId: 'h4_ter_chair', foundInLevel: 78 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Lounge Chair (Lv 78)', tr: 'Lounge Koltuğunu keşfet (Bölüm 78)' },
  },
  {
    assetId: 'sideTableDrawers',
    source: { kind: 'legacy_slot', slotId: 'h4_ter_tree', foundInLevel: 80 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Cypress Planter (Lv 80)', tr: 'Selvi Saksısını keşfet (Bölüm 80)' },
    proxyNote: 'Kenney pack only has 4 plant families across 6 legacy plant/tree slots; mapped to drawer side table.',
  },
  {
    assetId: 'bookcaseClosedWide',
    source: { kind: 'legacy_slot', slotId: 'h4_lib_shelf', foundInLevel: 82 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Walnut Library (Lv 82)', tr: 'Ceviz Kütüphaneyi keşfet (Bölüm 82)' },
  },
  {
    assetId: 'tableCross',
    source: { kind: 'legacy_slot', slotId: 'h4_lib_desk', foundInLevel: 84 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Reading Desk (Lv 84)', tr: 'Okuma Masasını keşfet (Bölüm 84)' },
  },
  {
    assetId: 'lampWall',
    source: { kind: 'legacy_slot', slotId: 'h4_lib_lamp', foundInLevel: 86 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Reading Arc (Lv 86)', tr: 'Okuma Lambasını keşfet (Bölüm 86)' },
    proxyNote: 'Kenney pack has no floor arch lamp; mapped to wall-mounted reading sconce.',
  },
  {
    assetId: 'loungeDesignSofaCorner',
    source: { kind: 'legacy_slot', slotId: 'h4_sky_sofa', foundInLevel: 87 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Curved Sectional (Lv 87)', tr: 'Kavisli Köşe Koltuğu keşfet (Bölüm 87)' },
  },
  {
    assetId: 'tableGlass',
    source: { kind: 'legacy_slot', slotId: 'h4_sky_table', foundInLevel: 88 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover Marble Table (Lv 88)', tr: 'Mermer Masayı keşfet (Bölüm 88)' },
  },
  {
    assetId: 'cabinetTelevision',
    source: { kind: 'legacy_slot', slotId: 'h4_sky_art', foundInLevel: 89 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover the level 89 reward', tr: '89. bölüm ödülünü keşfet' },
    proxyNote: 'Kenney pack has no framed canvas; mapped to skyline media cabinet focal unit.',
  },
  {
    assetId: 'televisionModern',
    source: { kind: 'legacy_slot', slotId: 'h4_sky_pendant', foundInLevel: 91 },
    houseAffinity: 3,
    unlockHint: { en: 'Discover the level 91 reward', tr: '91. bölüm ödülünü keşfet' },
    proxyNote: 'Kenney pack only has 2 ceiling fixtures; mapped to modern penthouse TV centerpiece.',
  },

  // =========================================================================
  // 3. STAR MILESTONE CHESTS (26) — 10 real `STAR_MILESTONES`
  // =========================================================================
  // stars_12 (3)
  {
    assetId: 'kitchenCabinet',
    source: { kind: 'star_milestone', milestoneId: 'stars_12', starsRequired: 12 },
    houseAffinity: 0,
    unlockHint: { en: 'Claim Starter Blueprint Chest (12★)', tr: 'İlk Çizim Sandığını aç (12★)' },
  },
  {
    assetId: 'kitchenSink',
    source: { kind: 'star_milestone', milestoneId: 'stars_12', starsRequired: 12 },
    houseAffinity: 0,
    unlockHint: { en: 'Claim Starter Blueprint Chest (12★)', tr: 'İlk Çizim Sandığını aç (12★)' },
  },
  {
    assetId: 'kitchenStove',
    source: { kind: 'star_milestone', milestoneId: 'stars_12', starsRequired: 12 },
    houseAffinity: 0,
    unlockHint: { en: 'Claim Starter Blueprint Chest (12★)', tr: 'İlk Çizim Sandığını aç (12★)' },
  },
  // stars_30 (3)
  {
    assetId: 'kitchenFridgeSmall',
    source: { kind: 'star_milestone', milestoneId: 'stars_30', starsRequired: 30 },
    houseAffinity: 0,
    unlockHint: { en: 'Claim Cottage Mastery Chest (30★)', tr: 'Kulübe Ustalık Sandığını aç (30★)' },
  },
  {
    assetId: 'kitchenCabinetDrawer',
    source: { kind: 'star_milestone', milestoneId: 'stars_30', starsRequired: 30 },
    houseAffinity: 0,
    unlockHint: { en: 'Claim Cottage Mastery Chest (30★)', tr: 'Kulübe Ustalık Sandığını aç (30★)' },
  },
  {
    assetId: 'toaster',
    source: { kind: 'star_milestone', milestoneId: 'stars_30', starsRequired: 30 },
    houseAffinity: 0,
    unlockHint: { en: 'Claim Cottage Mastery Chest (30★)', tr: 'Kulübe Ustalık Sandığını aç (30★)' },
  },
  // stars_60 (3)
  {
    assetId: 'bathroomSink',
    source: { kind: 'star_milestone', milestoneId: 'stars_60', starsRequired: 60 },
    houseAffinity: 1,
    unlockHint: { en: 'Claim Loft Design Chest (60★)', tr: 'Loft Tasarım Sandığını aç (60★)' },
  },
  {
    assetId: 'bathroomCabinet',
    source: { kind: 'star_milestone', milestoneId: 'stars_60', starsRequired: 60 },
    houseAffinity: 1,
    unlockHint: { en: 'Claim Loft Design Chest (60★)', tr: 'Loft Tasarım Sandığını aç (60★)' },
  },
  {
    assetId: 'toilet',
    source: { kind: 'star_milestone', milestoneId: 'stars_60', starsRequired: 60 },
    houseAffinity: 1,
    unlockHint: { en: 'Claim Loft Design Chest (60★)', tr: 'Loft Tasarım Sandığını aç (60★)' },
  },
  // stars_100 (3)
  {
    assetId: 'washer',
    source: { kind: 'star_milestone', milestoneId: 'stars_100', starsRequired: 100 },
    houseAffinity: 1,
    unlockHint: { en: 'Claim Century Star Vault (100★)', tr: 'Yüz Yıldız Kasasını aç (100★)' },
  },
  {
    assetId: 'kitchenCoffeeMachine',
    source: { kind: 'star_milestone', milestoneId: 'stars_100', starsRequired: 100 },
    houseAffinity: 1,
    unlockHint: { en: 'Claim Century Star Vault (100★)', tr: 'Yüz Yıldız Kasasını aç (100★)' },
  },
  {
    assetId: 'kitchenMicrowave',
    source: { kind: 'star_milestone', milestoneId: 'stars_100', starsRequired: 100 },
    houseAffinity: 1,
    unlockHint: { en: 'Claim Century Star Vault (100★)', tr: 'Yüz Yıldız Kasasını aç (100★)' },
  },
  // stars_150 (3)
  {
    assetId: 'bathtub',
    source: { kind: 'star_milestone', milestoneId: 'stars_150', starsRequired: 150 },
    houseAffinity: 2,
    unlockHint: { en: 'Claim Villa Architect Chest (150★)', tr: 'Villa Baş Mimar Sandığını aç (150★)' },
  },
  {
    assetId: 'shower',
    source: { kind: 'star_milestone', milestoneId: 'stars_150', starsRequired: 150 },
    houseAffinity: 2,
    unlockHint: { en: 'Claim Villa Architect Chest (150★)', tr: 'Villa Baş Mimar Sandığını aç (150★)' },
  },
  {
    assetId: 'table',
    source: { kind: 'star_milestone', milestoneId: 'stars_150', starsRequired: 150 },
    houseAffinity: 2,
    unlockHint: { en: 'Claim Villa Architect Chest (150★)', tr: 'Villa Baş Mimar Sandığını aç (150★)' },
  },
  // stars_220 (3)
  {
    assetId: 'tableCloth',
    source: { kind: 'star_milestone', milestoneId: 'stars_220', starsRequired: 220 },
    houseAffinity: 2,
    unlockHint: { en: 'Claim Penthouse Golden Chest (220★)', tr: 'Çatı Katı Altın Sandığını aç (220★)' },
  },
  {
    assetId: 'tableRound',
    source: { kind: 'star_milestone', milestoneId: 'stars_220', starsRequired: 220 },
    houseAffinity: 2,
    unlockHint: { en: 'Claim Penthouse Golden Chest (220★)', tr: 'Çatı Katı Altın Sandığını aç (220★)' },
  },
  {
    assetId: 'stoolBar',
    source: { kind: 'star_milestone', milestoneId: 'stars_220', starsRequired: 220 },
    houseAffinity: 2,
    unlockHint: { en: 'Claim Penthouse Golden Chest (220★)', tr: 'Çatı Katı Altın Sandığını aç (220★)' },
  },
  // stars_280 (2)
  {
    assetId: 'kitchenFridge',
    source: { kind: 'star_milestone', milestoneId: 'stars_280', starsRequired: 280 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Grand Master Crown (280★)', tr: 'Büyük Usta Tacını aç (280★)' },
  },
  {
    assetId: 'kitchenStoveElectric',
    source: { kind: 'star_milestone', milestoneId: 'stars_280', starsRequired: 280 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Grand Master Crown (280★)', tr: 'Büyük Usta Tacını aç (280★)' },
  },
  // stars_360 (2)
  {
    assetId: 'kitchenCabinetUpper',
    source: { kind: 'star_milestone', milestoneId: 'stars_360', starsRequired: 360 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Nordic Tour Chest (360★)', tr: 'Kuzey Turu Sandığını aç (360★)' },
  },
  {
    assetId: 'kitchenCabinetUpperDouble',
    source: { kind: 'star_milestone', milestoneId: 'stars_360', starsRequired: 360 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Nordic Tour Chest (360★)', tr: 'Kuzey Turu Sandığını aç (360★)' },
  },
  // stars_450 (2)
  {
    assetId: 'hoodModern',
    source: { kind: 'star_milestone', milestoneId: 'stars_450', starsRequired: 450 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Atelier Masterpiece Vault (450★)', tr: 'Atölye Başyapıt Kasasını aç (450★)' },
  },
  {
    assetId: 'kitchenBlender',
    source: { kind: 'star_milestone', milestoneId: 'stars_450', starsRequired: 450 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Atelier Masterpiece Vault (450★)', tr: 'Atölye Başyapıt Kasasını aç (450★)' },
  },
  // stars_540 (2)
  {
    assetId: 'kitchenFridgeLarge',
    source: { kind: 'star_milestone', milestoneId: 'stars_540', starsRequired: 540 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Legendary Architect Crown (540★)', tr: 'Efsanevi Mimar Tacını aç (540★)' },
  },
  {
    assetId: 'hoodLarge',
    source: { kind: 'star_milestone', milestoneId: 'stars_540', starsRequired: 540 },
    houseAffinity: 3,
    unlockHint: { en: 'Claim Legendary Architect Crown (540★)', tr: 'Efsanevi Mimar Tacını aç (540★)' },
  },

  // =========================================================================
  // 4. BONUS VAULT LEVELS (16) — 8 real `BONUS_LEVELS` × 2 families each
  // =========================================================================
  {
    assetId: 'cardboardBoxClosed',
    source: { kind: 'bonus_level', bonusId: 1, unlockAtLevel: 8 },
    houseAffinity: 0,
    unlockHint: { en: 'Clear Bonus Vault I', tr: 'Bonus Kasa I’i tamamla' },
  },
  {
    assetId: 'cardboardBoxOpen',
    source: { kind: 'bonus_level', bonusId: 1, unlockAtLevel: 8 },
    houseAffinity: 0,
    unlockHint: { en: 'Clear Bonus Vault I', tr: 'Bonus Kasa I’i tamamla' },
  },
  {
    assetId: 'trashcan',
    source: { kind: 'bonus_level', bonusId: 2, unlockAtLevel: 18 },
    houseAffinity: 0,
    unlockHint: { en: 'Clear Bonus Vault II', tr: 'Bonus Kasa II’yi tamamla' },
  },
  {
    assetId: 'coatRackStanding',
    source: { kind: 'bonus_level', bonusId: 2, unlockAtLevel: 18 },
    houseAffinity: 0,
    unlockHint: { en: 'Clear Bonus Vault II', tr: 'Bonus Kasa II’yi tamamla' },
  },
  {
    assetId: 'laptop',
    source: { kind: 'bonus_level', bonusId: 3, unlockAtLevel: 28 },
    houseAffinity: 1,
    unlockHint: { en: 'Clear Bonus Vault III', tr: 'Bonus Kasa III’ü tamamla' },
  },
  {
    assetId: 'chairDesk',
    source: { kind: 'bonus_level', bonusId: 3, unlockAtLevel: 28 },
    houseAffinity: 1,
    unlockHint: { en: 'Clear Bonus Vault III', tr: 'Bonus Kasa III’ü tamamla' },
  },
  {
    assetId: 'computerScreen',
    source: { kind: 'bonus_level', bonusId: 4, unlockAtLevel: 40 },
    houseAffinity: 1,
    unlockHint: { en: 'Clear Bonus Vault IV', tr: 'Bonus Kasa IV’ü tamamla' },
  },
  {
    assetId: 'computerKeyboard',
    source: { kind: 'bonus_level', bonusId: 4, unlockAtLevel: 40 },
    houseAffinity: 1,
    unlockHint: { en: 'Clear Bonus Vault IV', tr: 'Bonus Kasa IV’ü tamamla' },
  },
  {
    assetId: 'bathroomSinkSquare',
    source: { kind: 'bonus_level', bonusId: 5, unlockAtLevel: 55 },
    houseAffinity: 2,
    unlockHint: { en: 'Clear Bonus Vault V', tr: 'Bonus Kasa V’i tamamla' },
  },
  {
    assetId: 'toiletSquare',
    source: { kind: 'bonus_level', bonusId: 5, unlockAtLevel: 55 },
    houseAffinity: 2,
    unlockHint: { en: 'Clear Bonus Vault V', tr: 'Bonus Kasa V’i tamamla' },
  },
  {
    assetId: 'showerRound',
    source: { kind: 'bonus_level', bonusId: 6, unlockAtLevel: 70 },
    houseAffinity: 2,
    unlockHint: { en: 'Clear Bonus Vault VI', tr: 'Bonus Kasa VI’yı tamamla' },
  },
  {
    assetId: 'bathroomCabinetDrawer',
    source: { kind: 'bonus_level', bonusId: 6, unlockAtLevel: 70 },
    houseAffinity: 2,
    unlockHint: { en: 'Clear Bonus Vault VI', tr: 'Bonus Kasa VI’yı tamamla' },
  },
  {
    assetId: 'dryer',
    source: { kind: 'bonus_level', bonusId: 7, unlockAtLevel: 85 },
    houseAffinity: 3,
    unlockHint: { en: 'Clear Bonus Vault VII', tr: 'Bonus Kasa VII’yi tamamla' },
  },
  {
    assetId: 'washerDryerStacked',
    source: { kind: 'bonus_level', bonusId: 7, unlockAtLevel: 85 },
    houseAffinity: 3,
    unlockHint: { en: 'Clear Bonus Vault VII', tr: 'Bonus Kasa VII’yi tamamla' },
  },
  {
    assetId: 'cabinetTelevisionDoors',
    source: { kind: 'bonus_level', bonusId: 8, unlockAtLevel: 95 },
    houseAffinity: 3,
    unlockHint: { en: 'Clear Bonus Vault VIII', tr: 'Bonus Kasa VIII’i tamamla' },
  },
  {
    assetId: 'speaker',
    source: { kind: 'bonus_level', bonusId: 8, unlockAtLevel: 95 },
    houseAffinity: 3,
    unlockHint: { en: 'Clear Bonus Vault VIII', tr: 'Bonus Kasa VIII’i tamamla' },
  },

  // =========================================================================
  // 5. MINI-BOSS & HOUSE BOSS LEVELS (24) — 8 Mini × 1 + 8 House Boss × 2
  // =========================================================================
  // Mini-bosses (8)
  {
    assetId: 'cabinetBed',
    source: { kind: 'level_clear', levelId: 12, tier: 'mini_boss' },
    houseAffinity: 0,
    unlockHint: { en: 'Clear Level 12 Milestone', tr: '12. Bölümü tamamla' },
  },
  {
    assetId: 'computerMouse',
    source: { kind: 'level_clear', levelId: 37, tier: 'mini_boss' },
    houseAffinity: 1,
    unlockHint: { en: 'Clear Level 37 Milestone', tr: '37. Bölümü tamamla' },
  },
  {
    assetId: 'pillowBlue',
    source: { kind: 'level_clear', levelId: 62, tier: 'mini_boss' },
    houseAffinity: 2,
    unlockHint: { en: 'Clear Level 62 Milestone', tr: '62. Bölümü tamamla' },
  },
  {
    assetId: 'speakerSmall',
    source: { kind: 'level_clear', levelId: 87, tier: 'mini_boss' },
    houseAffinity: 3,
    unlockHint: { en: 'Clear Level 87 Milestone', tr: '87. Bölümü tamamla' },
  },
  {
    assetId: 'pillowLong',
    source: { kind: 'level_clear', levelId: 112, tier: 'mini_boss' },
    houseAffinity: 0,
    unlockHint: { en: 'Clear Level 112 Milestone', tr: '112. Bölümü tamamla' },
  },
  {
    assetId: 'pillowBlueLong',
    source: { kind: 'level_clear', levelId: 137, tier: 'mini_boss' },
    houseAffinity: 1,
    unlockHint: { en: 'Clear Level 137 Milestone', tr: '137. Bölümü tamamla' },
  },
  {
    assetId: 'stoolBarSquare',
    source: { kind: 'level_clear', levelId: 162, tier: 'mini_boss' },
    houseAffinity: 2,
    unlockHint: { en: 'Clear Level 162 Milestone', tr: '162. Bölümü tamamla' },
  },
  {
    assetId: 'televisionAntenna',
    source: { kind: 'level_clear', levelId: 187, tier: 'mini_boss' },
    houseAffinity: 3,
    unlockHint: { en: 'Clear Level 187 Milestone', tr: '187. Bölümü tamamla' },
  },

  // House bosses (16)
  {
    assetId: 'cabinetBedDrawer',
    source: { kind: 'level_clear', levelId: 25, tier: 'house_boss' },
    houseAffinity: 0,
    unlockHint: { en: 'Clear House Boss Level 25', tr: '25. Ev Finalini tamamla' },
  },
  {
    assetId: 'loungeChair',
    source: { kind: 'level_clear', levelId: 25, tier: 'house_boss' },
    houseAffinity: 0,
    unlockHint: { en: 'Clear House Boss Level 25', tr: '25. Ev Finalini tamamla' },
  },
  {
    assetId: 'chairModernCushion',
    source: { kind: 'level_clear', levelId: 50, tier: 'house_boss' },
    houseAffinity: 1,
    unlockHint: { en: 'Clear House Boss Level 50', tr: '50. Ev Finalini tamamla' },
  },
  {
    assetId: 'chairModernFrameCushion',
    source: { kind: 'level_clear', levelId: 50, tier: 'house_boss' },
    houseAffinity: 1,
    unlockHint: { en: 'Clear House Boss Level 50', tr: '50. Ev Finalini tamamla' },
  },
  {
    assetId: 'bedBunk',
    source: { kind: 'level_clear', levelId: 75, tier: 'house_boss' },
    houseAffinity: 2,
    unlockHint: { en: 'Clear House Boss Level 75', tr: '75. Ev Finalini tamamla' },
  },
  {
    assetId: 'cabinetBedDrawerTable',
    source: { kind: 'level_clear', levelId: 75, tier: 'house_boss' },
    houseAffinity: 2,
    unlockHint: { en: 'Clear House Boss Level 75', tr: '75. Ev Finalini tamamla' },
  },
  {
    assetId: 'loungeSofaOttoman',
    source: { kind: 'level_clear', levelId: 100, tier: 'house_boss' },
    houseAffinity: 3,
    unlockHint: { en: 'Clear House Boss Level 100', tr: '100. Ev Finalini tamamla' },
  },
  {
    assetId: 'bookcaseClosedDoors',
    source: { kind: 'level_clear', levelId: 100, tier: 'house_boss' },
    houseAffinity: 3,
    unlockHint: { en: 'Clear House Boss Level 100', tr: '100. Ev Finalini tamamla' },
  },
  {
    assetId: 'chairRounded',
    source: { kind: 'level_clear', levelId: 125, tier: 'house_boss' },
    houseAffinity: 0,
    unlockHint: { en: 'Clear House Boss Level 125', tr: '125. Ev Finalini tamamla' },
  },
  {
    assetId: 'tableCrossCloth',
    source: { kind: 'level_clear', levelId: 125, tier: 'house_boss' },
    houseAffinity: 0,
    unlockHint: { en: 'Clear House Boss Level 125', tr: '125. Ev Finalini tamamla' },
  },
  {
    assetId: 'kitchenBarEnd',
    source: { kind: 'level_clear', levelId: 150, tier: 'house_boss' },
    houseAffinity: 1,
    unlockHint: { en: 'Clear House Boss Level 150', tr: '150. Ev Finalini tamamla' },
  },
  {
    assetId: 'kitchenCabinetUpperLow',
    source: { kind: 'level_clear', levelId: 150, tier: 'house_boss' },
    houseAffinity: 1,
    unlockHint: { en: 'Clear House Boss Level 150', tr: '150. Ev Finalini tamamla' },
  },
  {
    assetId: 'kitchenCabinetCornerInner',
    source: { kind: 'level_clear', levelId: 175, tier: 'house_boss' },
    houseAffinity: 2,
    unlockHint: { en: 'Clear House Boss Level 175', tr: '175. Ev Finalini tamamla' },
  },
  {
    assetId: 'kitchenCabinetCornerRound',
    source: { kind: 'level_clear', levelId: 175, tier: 'house_boss' },
    houseAffinity: 2,
    unlockHint: { en: 'Clear House Boss Level 175', tr: '175. Ev Finalini tamamla' },
  },
  {
    assetId: 'kitchenFridgeBuiltIn',
    source: { kind: 'level_clear', levelId: 200, tier: 'house_boss' },
    houseAffinity: 3,
    unlockHint: { en: 'Clear House Boss Level 200', tr: '200. Ev Finalini tamamla' },
  },
  {
    assetId: 'kitchenCabinetUpperCorner',
    source: { kind: 'level_clear', levelId: 200, tier: 'house_boss' },
    houseAffinity: 3,
    unlockHint: { en: 'Clear House Boss Level 200', tr: '200. Ev Finalini tamamla' },
  },

  // =========================================================================
  // 6. MASTERY ACHIEVEMENTS (3) — Existing `ACHIEVEMENTS` IDs
  // =========================================================================
  {
    assetId: 'bear',
    source: { kind: 'achievement', achievementId: 'ach_interior_stylist' },
    unlockHint: { en: 'Unlock Interior Stylist badge', tr: 'İç Mekân Stilisti rozetini aç' },
  },
  {
    assetId: 'radio',
    source: { kind: 'achievement', achievementId: 'ach_three_star_pro' },
    unlockHint: { en: 'Unlock Perfectionist Stylist badge', tr: 'Kusursuz Tasarımcı rozetini aç' },
  },
  {
    assetId: 'televisionVintage',
    source: { kind: 'achievement', achievementId: 'ach_special_synergy' },
    unlockHint: { en: 'Unlock Special Synergy badge', tr: 'Özel Sinerji rozetini aç' },
  },
] as const;

// ---------------------------------------------------------------------------
// Precomputed Lookup Maps (Deterministic, Zero Mutation)
// ---------------------------------------------------------------------------

const UNLOCK_ENTRY_BY_ASSET_ID: ReadonlyMap<string, FurnitureUnlockEntry> = new Map(
  [...FURNITURE_UNLOCK_REGISTRY, ...FURNITURE_PACK_UNLOCKS].map((entry) => [entry.assetId, entry])
);

/** Combined ownership for the player-facing catalog. Legacy starter layouts retain their original kit. */
export function deriveUnlockedFurnitureIds(progress: PersistedProgress): ReadonlySet<string> {
  const ids = new Set(deriveUnlockedKenneyAssets(progress).unlockedIds);
  for (const entry of unlockedFurniturePackEntries(progress)) ids.add(entry.assetId);
  return ids;
}

const ALL_CATEGORIES: readonly AssetCategory[] = [
  'sofas_lounge',
  'chairs_stools',
  'tables_desks',
  'beds_bedroom',
  'cabinets_storage',
  'bookcases_shelves',
  'rugs',
  'floor_lighting',
  'wall_ceiling_lighting',
  'plants_decor',
  'kitchen',
  'bathroom',
  'laundry',
  'tabletop_accessories',
] as const;

const TOTAL_COUNTS_BY_CATEGORY: Readonly<Record<AssetCategory, number>> = (() => {
  const counts = Object.fromEntries(ALL_CATEGORIES.map((cat) => [cat, 0])) as Record<
    AssetCategory,
    number
  >;
  for (const asset of KENNEY_CATALOG) {
    counts[asset.category] += 1;
  }
  return counts;
})();

// ---------------------------------------------------------------------------
// Helpers & Derivation API
// ---------------------------------------------------------------------------

export function getFurnitureUnlockEntry(assetId: string): FurnitureUnlockEntry | undefined {
  return UNLOCK_ENTRY_BY_ASSET_ID.get(assetId);
}

export function getStarterKitAssetIds(): readonly string[] {
  return FURNITURE_UNLOCK_REGISTRY.filter((entry) => entry.source.kind === 'starter').map(
    (entry) => entry.assetId
  );
}

export function getUnlockSourceDistribution(): UnlockSourceDistribution {
  const dist: Record<FurnitureUnlockSourceKind, number> = {
    starter: 0,
    legacy_slot: 0,
    level_clear: 0,
    star_milestone: 0,
    bonus_level: 0,
    achievement: 0,
  };
  for (const entry of FURNITURE_UNLOCK_REGISTRY) {
    dist[entry.source.kind] += 1;
  }
  return dist;
}

export function getLegacySlotUnlockMapping(): ReadonlyMap<string, FurnitureUnlockEntry> {
  const map = new Map<string, FurnitureUnlockEntry>();
  for (const entry of FURNITURE_UNLOCK_REGISTRY) {
    if (entry.source.kind === 'legacy_slot') {
      map.set(entry.source.slotId, entry);
    }
  }
  return map;
}

export function getProxyUnlockEntries(): readonly FurnitureUnlockEntry[] {
  return FURNITURE_UNLOCK_REGISTRY.filter((entry) => Boolean(entry.proxyNote));
}

function isEntryUnlocked(
  entry: FurnitureUnlockEntry,
  sets: {
    discovered: ReadonlySet<string>;
    completedLevels: ReadonlySet<number>;
    claimedMilestones: ReadonlySet<string>;
    bonusCompleted: ReadonlySet<number>;
    achievements: ReadonlySet<string>;
  }
): boolean {
  const { source } = entry;
  switch (source.kind) {
    case 'starter':
      return true;
    case 'legacy_slot':
      return sets.discovered.has(source.slotId);
    case 'level_clear':
      return sets.completedLevels.has(source.levelId);
    case 'star_milestone':
      return sets.claimedMilestones.has(source.milestoneId);
    case 'bonus_level':
      return sets.bonusCompleted.has(source.bonusId);
    case 'achievement':
      return sets.achievements.has(source.achievementId);
  }
}

/**
 * Purely and deterministically derives unlocked Kenney furniture ownership
 * from existing persisted progress fields. Never mutates `progress`.
 */
export function deriveUnlockedKenneyAssets(progress: PersistedProgress): KenneyUnlockSnapshot {
  const sets = {
    discovered: new Set<string>(progress.discoveredFurnitureIds ?? []),
    completedLevels: new Set<number>(progress.normal?.completedLevels ?? []),
    claimedMilestones: new Set<string>(progress.claimedMilestoneIds ?? []),
    bonusCompleted: new Set<number>(progress.bonusLevelsCompleted ?? []),
    achievements: new Set<string>(progress.unlockedAchievementIds ?? []),
  };

  const unlockedIds = new Set<string>();
  const sourceByAssetId = new Map<string, FurnitureUnlockSource>();
  const unlockedByCategory = Object.fromEntries(ALL_CATEGORIES.map((cat) => [cat, 0])) as Record<
    AssetCategory,
    number
  >;

  for (const entry of FURNITURE_UNLOCK_REGISTRY) {
    if (!isEntryUnlocked(entry, sets)) continue;
    unlockedIds.add(entry.assetId);
    sourceByAssetId.set(entry.assetId, entry.source);
    const asset = getKenneyAssetById(entry.assetId);
    if (asset) {
      unlockedByCategory[asset.category] += 1;
    }
  }

  const countsByCategory = Object.fromEntries(
    ALL_CATEGORIES.map((cat) => [
      cat,
      {
        unlocked: unlockedByCategory[cat],
        total: TOTAL_COUNTS_BY_CATEGORY[cat],
      },
    ])
  ) as Record<AssetCategory, CategoryUnlockCounts>;

  return {
    unlockedIds,
    sourceByAssetId,
    countsByCategory,
  };
}

/**
 * Compares two `PersistedProgress` snapshots and returns only genuinely newly
 * unlocked Kenney furniture families in deterministic registry order.
 */
export function getNewlyUnlockedKenneyAssets(
  previousProgress: PersistedProgress,
  nextProgress: PersistedProgress
): NewlyUnlockedFurnitureItem[] {
  const prevSnapshot = deriveUnlockedKenneyAssets(previousProgress);
  const nextSnapshot = deriveUnlockedKenneyAssets(nextProgress);
  const newlyUnlocked: NewlyUnlockedFurnitureItem[] = [];

  for (const entry of FURNITURE_UNLOCK_REGISTRY) {
    if (!prevSnapshot.unlockedIds.has(entry.assetId) && nextSnapshot.unlockedIds.has(entry.assetId)) {
      newlyUnlocked.push({
        assetId: entry.assetId,
        source: entry.source,
        unlockHint: entry.unlockHint,
      });
    }
  }

  return newlyUnlocked;
}

/**
 * Validates every registry entry against live `KENNEY_CATALOG`, `FURNITURE_CATALOG`,
 * `LEVELS`, `STAR_MILESTONES`, `BONUS_LEVELS`, and `ACHIEVEMENTS` definitions.
 * Intended for unit tests and startup sanity checks.
 */
export function validateFurnitureUnlockRegistry(): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const kenneyIds = new Set(KENNEY_CATALOG.map((a) => a.id));
  const legacySlotMap = new Map(FURNITURE_CATALOG.map((s) => [s.id, s]));
  const levelMap = new Map(LEVELS.map((l) => [l.id, l]));
  const milestoneMap = new Map(STAR_MILESTONES.map((m) => [m.id, m]));
  const bonusMap = new Map(BONUS_LEVELS.map((b) => [b.bonusId, b]));
  const achievementIds = new Set(ACHIEVEMENTS.map((a) => a.id));

  const seenAssets = new Set<string>();
  const seenLegacySlots = new Set<string>();

  for (const entry of FURNITURE_UNLOCK_REGISTRY) {
    if (seenAssets.has(entry.assetId)) {
      errors.push(`Duplicate assetId in registry: ${entry.assetId}`);
    }
    seenAssets.add(entry.assetId);

    if (!kenneyIds.has(entry.assetId)) {
      errors.push(`Unknown Kenney assetId: ${entry.assetId}`);
    }

    const { source } = entry;
    if (source.kind === 'legacy_slot') {
      const slot = legacySlotMap.get(source.slotId);
      if (!slot) {
        errors.push(`Unknown legacy slotId: ${source.slotId} (for ${entry.assetId})`);
      } else if (slot.foundInLevel !== source.foundInLevel) {
        errors.push(
          `Mismatched foundInLevel for ${source.slotId}: registry=${source.foundInLevel}, catalog=${slot.foundInLevel}`
        );
      }
      if (seenLegacySlots.has(source.slotId)) {
        errors.push(`Duplicate legacy slotId mapping: ${source.slotId}`);
      }
      seenLegacySlots.add(source.slotId);
    } else if (source.kind === 'level_clear') {
      const level = levelMap.get(source.levelId);
      if (!level) {
        errors.push(`Unknown levelId: ${source.levelId} (for ${entry.assetId})`);
      } else if (source.tier === 'house_boss' && !level.isBoss) {
        errors.push(`Level ${source.levelId} is not a house boss (for ${entry.assetId})`);
      } else if (source.tier === 'mini_boss' && !level.isMiniBoss) {
        errors.push(`Level ${source.levelId} is not a mini-boss (for ${entry.assetId})`);
      }
    } else if (source.kind === 'star_milestone') {
      const milestone = milestoneMap.get(source.milestoneId);
      if (!milestone) {
        errors.push(`Unknown milestoneId: ${source.milestoneId} (for ${entry.assetId})`);
      } else if (milestone.starsRequired !== source.starsRequired) {
        errors.push(
          `Mismatched starsRequired for ${source.milestoneId}: registry=${source.starsRequired}, catalog=${milestone.starsRequired}`
        );
      }
    } else if (source.kind === 'bonus_level') {
      const bonus = bonusMap.get(source.bonusId);
      if (!bonus) {
        errors.push(`Unknown bonusId: ${source.bonusId} (for ${entry.assetId})`);
      } else if (bonus.unlockAtLevel !== source.unlockAtLevel) {
        errors.push(
          `Mismatched unlockAtLevel for bonus ${source.bonusId}: registry=${source.unlockAtLevel}, catalog=${bonus.unlockAtLevel}`
        );
      }
    } else if (source.kind === 'achievement') {
      if (!achievementIds.has(source.achievementId)) {
        errors.push(`Unknown achievementId: ${source.achievementId} (for ${entry.assetId})`);
      }
    }
  }

  for (const id of kenneyIds) {
    if (!seenAssets.has(id)) {
      errors.push(`Unmapped Kenney assetId: ${id}`);
    }
  }

  for (const slot of FURNITURE_CATALOG) {
    if (!seenLegacySlots.has(slot.id)) {
      errors.push(`Unmapped legacy slotId: ${slot.id}`);
    }
  }

  return { valid: errors.length === 0, errors };
}
