import test from 'node:test';
import assert from 'node:assert/strict';
import { getHouseSlotIds } from './catalog';
import {
  getInventoryEntries,
  loadEditorRoom,
  persistEditorRoom,
  rotateSelectedInstance,
} from './freePlacementEditor';
import {
  checkFreeRoomAccess,
  createDefaultLayoutForMappedRoom,
  getLockedSupportedFreeRoomInfos,
  getUnsupportedFreeRoomInfos,
} from './freePlacementIntegration';
import {
  FREE_LAYOUTS_SCHEMA_VERSION,
  FREE_LAYOUTS_STORAGE_KEY,
  loadAllFreeLayouts,
  type KeyValueStorageAdapter,
} from './freePlacementStorage';
import { deriveUnlockedKenneyAssets, getStarterKitAssetIds } from './freePlacementUnlocks';
import { executeFullGameReset } from './gameReset';
import { getT } from './i18n';
import { loadProgress, saveProgress } from './storage';
import { FURNITURE_ASSET_CATALOG } from './kenneyCatalog';
import { FURNITURE_PREFERENCES_KEY } from './furniturePreferences';
import { ROOM_TEMPLATES_KEY } from './roomTemplates';

const MAIN_STORAGE_KEY = 'tile_and_style_progress_v1';

interface MockStorageOptions {
  failGetKeys?: ReadonlySet<string>;
  failRemoveKeys?: ReadonlySet<string>;
  failSetKeys?: ReadonlySet<string>;
}

function createMockStorage(
  initial: Record<string, string> = {},
  options: MockStorageOptions = {}
) {
  const store = new Map<string, string>(Object.entries(initial));
  const adapter: KeyValueStorageAdapter = {
    getItem(key: string) {
      if (options.failGetKeys?.has(key)) {
        throw new Error(`Simulated getItem failure for ${key}`);
      }
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      if (options.failSetKeys?.has(key)) {
        throw new Error(`Simulated setItem failure for ${key}`);
      }
      store.set(key, value);
    },
    removeItem(key: string) {
      if (options.failRemoveKeys?.has(key)) {
        throw new Error(`Simulated removeItem failure for ${key}`);
      }
      store.delete(key);
    },
  };
  return { store, adapter };
}

function buildHouse1CompleteStyles(): Record<string, number> {
  const placed: Record<string, number> = {};
  for (const id of getHouseSlotIds('starter_home')) {
    placed[id] = 1;
  }
  return placed;
}

test('executeFullGameReset clears both main progress and Free Design layouts, preserving language & unrelated keys', () => {
  const h1Complete = buildHouse1CompleteStyles();
  const initialMain = {
    version: 8,
    language: 'en' as const,
    preferredMode: 'normal' as const,
    currentHouseIndex: 1,
    currentRoomId: 'h2_lounge',
    normal: {
      currentLevel: 25,
      maxUnlockedLevel: 25,
      completedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      bestScores: { 1: 3500 },
      stars: { 1: 3, 2: 3, 3: 3 },
    },
    timeAttack: {
      currentLevel: 4,
      maxUnlockedLevel: 4,
      completedLevels: [1, 2, 3],
      bestScores: {},
      stars: {},
    },
    score: 25000,
    highScore: 25000,
    blueprintTokens: 90,
    musicVolume: 60,
    sfxVolume: 80,
    discoveredFurnitureIds: ['h1_liv_rug', 'h1_liv_sofa'],
    placedStyles: h1Complete,
  };

  const env = createMockStorage({
    [MAIN_STORAGE_KEY]: JSON.stringify(initialMain),
    [FURNITURE_PREFERENCES_KEY]: '{"favorites":["chair"],"recent":[]}',
    [ROOM_TEMPLATES_KEY]: '[]',
    unrelated_user_key: 'keep-me-intact',
  });

  // Persist custom Free Design layouts in both rooms before reset
  const customLiving = {
    ...createDefaultLayoutForMappedRoom('free_h1_living', 100)!,
    items: [],
    updatedAt: 555,
  };
  const customLounge = {
    ...createDefaultLayoutForMappedRoom('free_h2_lounge', 200)!,
    updatedAt: 666,
  };
  assert.equal(persistEditorRoom(customLiving, true, { storage: env.adapter }).ok, true);
  assert.equal(persistEditorRoom(customLounge, true, { storage: env.adapter }).ok, true);
  assert.equal(env.store.has(FREE_LAYOUTS_STORAGE_KEY), true);

  // Execute coordinated reset preserving English language
  const result = executeFullGameReset({ preserveLanguage: 'en', storage: env.adapter });
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.freeLayoutsRemoved, true);
  assert.equal(result.freshProgress.language, 'en');
  assert.equal(result.freshProgress.version, 8);
  assert.equal(result.freshProgress.normal.currentLevel, 1);
  assert.equal(result.freshProgress.normal.completedLevels.length, 0);
  assert.deepEqual(result.freshProgress.placedStyles, {});
  assert.deepEqual(result.freshProgress.discoveredFurnitureIds, []);

  // Both storage keys are removed; unrelated keys remain untouched
  assert.equal(env.store.has(MAIN_STORAGE_KEY), false);
  assert.equal(env.store.has(FREE_LAYOUTS_STORAGE_KEY), false);
  assert.equal(env.store.has(FURNITURE_PREFERENCES_KEY), false);
  assert.equal(env.store.has(ROOM_TEMPLATES_KEY), false);
  assert.equal(env.store.get('unrelated_user_key'), 'keep-me-intact');

  // Re-deriving ownership & room access from fresh progress reverts strictly to 12 starter items & locked House 2
  const unlocked = deriveUnlockedKenneyAssets(result.freshProgress).unlockedIds;
  assert.equal(unlocked.size, 12);
  assert.deepEqual(Array.from(unlocked).sort(), Array.from(getStarterKitAssetIds()).sort());
  assert.equal(
    checkFreeRoomAccess('free_h2_lounge', result.freshProgress.placedStyles, 'en').allowed,
    false
  );
  assert.equal(
    checkFreeRoomAccess('free_h1_living', result.freshProgress.placedStyles, 'en').allowed,
    true
  );

  // Reloading Free Design layouts from storage returns empty saved array and default starter living room
  const loadedMap = loadAllFreeLayouts({ storage: env.adapter });
  assert.equal(loadedMap.ok, true);
  assert.equal(loadedMap.exists, false);
  assert.deepEqual(loadedMap.rooms, []);
  const reloadedLiving = loadEditorRoom(
    'free_h1_living',
    () => createDefaultLayoutForMappedRoom('free_h1_living', 999)!,
    { storage: env.adapter }
  );
  assert.equal(reloadedLiving.source, 'default');
  assert.equal(reloadedLiving.layout.items.length, 11);

  // Persisting fresh progress + new Free Layout works cleanly and repeated reset is idempotent
  (globalThis as unknown as { window?: unknown }).window = { localStorage: env.adapter };
  try {
    saveProgress(result.freshProgress);
    assert.equal(loadProgress().normal.currentLevel, 1);
  } finally {
    delete (globalThis as unknown as { window?: unknown }).window;
  }

  const secondReset = executeFullGameReset({ preserveLanguage: 'tr', storage: env.adapter });
  assert.equal(secondReset.ok, true);
  if (secondReset.ok) {
    assert.equal(secondReset.freeLayoutsRemoved, false);
    assert.equal(secondReset.freshProgress.language, 'tr');
  }
});

test('executeFullGameReset aborts safely on Free Layouts error and rolls back if main progress removal fails', () => {
  const savedFree = JSON.stringify({
    schemaVersion: FREE_LAYOUTS_SCHEMA_VERSION,
    updatedAt: 100,
    rooms: [createDefaultLayoutForMappedRoom('free_h1_living', 100)],
  });
  const savedMain = JSON.stringify({ version: 8, score: 1234 });

  // Case 1: Free Layouts removal throws -> main progress must NOT be wiped
  const envFailFree = createMockStorage(
    { [FREE_LAYOUTS_STORAGE_KEY]: savedFree, [MAIN_STORAGE_KEY]: savedMain },
    { failRemoveKeys: new Set([FREE_LAYOUTS_STORAGE_KEY]) }
  );
  const res1 = executeFullGameReset({ preserveLanguage: 'en', storage: envFailFree.adapter });
  assert.equal(res1.ok, false);
  if (!res1.ok) {
    assert.equal(res1.stage, 'free_layouts');
  }
  assert.equal(envFailFree.store.get(MAIN_STORAGE_KEY), savedMain);
  assert.equal(envFailFree.store.get(FREE_LAYOUTS_STORAGE_KEY), savedFree);

  // Case 2: Main progress removal fails after Free Layouts removed -> Free Layouts rolls back cleanly
  const envFailMain = createMockStorage(
    { [FREE_LAYOUTS_STORAGE_KEY]: savedFree, [MAIN_STORAGE_KEY]: savedMain,
      [ROOM_TEMPLATES_KEY]: '[]', [FURNITURE_PREFERENCES_KEY]: '{}' },
    { failRemoveKeys: new Set([MAIN_STORAGE_KEY]) }
  );
  const res2 = executeFullGameReset({ preserveLanguage: 'en', storage: envFailMain.adapter });
  assert.equal(res2.ok, false);
  if (!res2.ok) {
    assert.equal(res2.stage, 'main_progress');
    assert.equal(res2.rolledBackFreeLayouts, true);
  }
  assert.equal(envFailMain.store.get(MAIN_STORAGE_KEY), savedMain);
  assert.equal(envFailMain.store.get(ROOM_TEMPLATES_KEY), '[]');
  assert.equal(envFailMain.store.get(FURNITURE_PREFERENCES_KEY), '{}');
  assert.equal(envFailMain.store.get(FREE_LAYOUTS_STORAGE_KEY), savedFree);

  // Case 3: Null storage fails safely instead of faking success
  const res3 = executeFullGameReset({ preserveLanguage: 'en', storage: null });
  assert.equal(res3.ok, false);
  if (!res3.ok) {
    assert.equal(res3.stage, 'free_layouts');
  }
});

test('UI regression invariants: localization error string, inventory filters, grandfathered items, rotation, and room access info', () => {
  assert.ok(getT('en').progressResetError.length > 10);
  assert.ok(getT('tr').progressResetError.length > 10);

  const starterIds = new Set(getStarterKitAssetIds());
  const baseLayout = createDefaultLayoutForMappedRoom('free_h1_living', 100)!;

  // Ownership filters match expected counts on fresh starter profile
  const allEntries = getInventoryEntries(
    baseLayout,
    { category: 'all', layer: 'all', ownership: 'all', search: '' },
    starterIds
  );
  const unlockedEntries = getInventoryEntries(
    baseLayout,
    { category: 'all', layer: 'all', ownership: 'unlocked', search: '' },
    starterIds
  );
  const lockedEntries = getInventoryEntries(
    baseLayout,
    { category: 'all', layer: 'all', ownership: 'locked', search: '' },
    starterIds
  );
  const placedEntries = getInventoryEntries(
    baseLayout,
    { category: 'all', layer: 'all', ownership: 'placed', search: '' },
    starterIds
  );
  assert.equal(allEntries.length, FURNITURE_ASSET_CATALOG.length);
  assert.equal(unlockedEntries.length, 12);
  assert.equal(lockedEntries.length, FURNITURE_ASSET_CATALOG.length - 12);
  assert.ok(placedEntries.length >= 10);

  // Rotating an existing item in starter living room succeeds and persists direction update
  const chair = baseLayout.items.find((it) => it.assetId === 'chair')!;
  const rotated = rotateSelectedInstance(baseLayout, chair.instanceId, 'cw', 200);
  assert.equal(rotated.ok, true);
  assert.notEqual(
    rotated.layout.items.find((it) => it.instanceId === chair.instanceId)?.direction,
    chair.direction
  );

  // Room access helper reports accurate locked & unsupported room progress metadata
  const lockedInfos = getLockedSupportedFreeRoomInfos('en', {});
  assert.equal(lockedInfos.length, 2);
  assert.equal(lockedInfos[0].completedSlots, 0);
  assert.ok(lockedInfos[0].totalSlots > 0);
  const unsupportedInfos = getUnsupportedFreeRoomInfos('en', {});
  assert.equal(unsupportedInfos.length, 2);
});
