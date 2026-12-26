import type { KenneyDirection } from '../game/freePlacementTypes';
import {
  FURNITURE_ASSET_CATALOG,
  getKenneyAssetById,
  getKenneyCanonicalFilename,
} from '../game/kenneyCatalog';

/**
 * Lazy Vite asset loader table for Kenney Isometric PNG sprites.
 *
 * - Uses `import.meta.glob` with `eager: false` so none of the 558 PNGs are bundled
 *   into the main JavaScript chunk upfront.
 * - Vite still rewrites every resolved import into a content-hashed asset URL at build time.
 * - Keeps `src/game/kenneyCatalog.ts` pure and independent of Vite / browser APIs.
 * - Does not move, rename, or delete any uploaded PNG files.
 */
const KENNEY_GLOB_LOADERS = import.meta.glob<string>(
  '../assets/images/kenney-furniture/Isometric/*.png',
  {
    import: 'default',
  }
);
const FURNITURE_BITS_LOADERS = import.meta.glob<string>(
  '../assets/images/furniture-bits/*.png',
  { import: 'default' }
);

/** Lookup index keyed strictly by exact PNG filename (never fragile path strings). */
const LOADER_BY_FILENAME = new Map<string, () => Promise<string>>();
for (const [globPath, loader] of Object.entries({ ...KENNEY_GLOB_LOADERS, ...FURNITURE_BITS_LOADERS })) {
  const filename = globPath.split('/').pop();
  if (filename) {
    LOADER_BY_FILENAME.set(filename, loader);
  }
}

const resolvedUrlCache = new Map<string, string>();
const inFlightLoads = new Map<string, Promise<string | null>>();

/** Checks whether the exact filename exists in Vite's discovered glob table. */
export function hasKenneyAssetFile(filename: string): boolean {
  return LOADER_BY_FILENAME.has(filename);
}

/** Checks whether a catalog asset and direction resolve to a real bundled PNG file. */
export function hasKenneyAsset(assetId: string, direction: KenneyDirection): boolean {
  const filename = getKenneyCanonicalFilename(assetId, direction);
  return filename ? LOADER_BY_FILENAME.has(filename) : false;
}

/**
 * Resolves the nearest available direction if a requested orientation is missing
 * (e.g., `bathroomCabinet` missing `SW`, `bathroomCabinetDrawer` missing `NE`).
 */
export function resolveAvailableKenneyDirection(
  assetId: string,
  preferred: KenneyDirection
): KenneyDirection | undefined {
  const asset = getKenneyAssetById(assetId);
  if (!asset || asset.availableDirections.length === 0) return undefined;
  if (asset.availableDirections.includes(preferred)) return preferred;

  const fallbackOrder: Record<KenneyDirection, KenneyDirection[]> = {
    NE: ['NW', 'SE', 'SW'],
    NW: ['NE', 'SW', 'SE'],
    SE: ['SW', 'NE', 'NW'],
    SW: ['SE', 'NW', 'NE'],
  };
  return fallbackOrder[preferred].find((d) => asset.availableDirections.includes(d))
    ?? asset.availableDirections[0];
}

/** Returns a synchronously cached content-hashed URL if already loaded, else null. */
export function getCachedKenneyAssetUrl(
  assetId: string,
  direction: KenneyDirection
): string | null {
  const filename = getKenneyCanonicalFilename(assetId, direction);
  if (!filename) return null;
  return resolvedUrlCache.get(filename) ?? null;
}

/**
 * Lazily resolves a content-hashed Vite URL for the specified catalog asset and direction.
 * Deduplicates concurrent requests and caches resolved URLs in memory.
 */
export async function loadKenneyAssetUrl(
  assetId: string,
  direction: KenneyDirection
): Promise<string | null> {
  const resolvedDir = resolveAvailableKenneyDirection(assetId, direction);
  if (!resolvedDir) return null;
  const filename = getKenneyCanonicalFilename(assetId, resolvedDir);
  if (!filename) return null;

  const cached = resolvedUrlCache.get(filename);
  if (cached) return cached;

  const pending = inFlightLoads.get(filename);
  if (pending) return pending;

  const loader = LOADER_BY_FILENAME.get(filename);
  if (!loader) {
    return null;
  }

  const task = loader()
    .then((url) => {
      resolvedUrlCache.set(filename, url);
      return url;
    })
    .finally(() => {
      inFlightLoads.delete(filename);
    });

  inFlightLoads.set(filename, task);
  return task;
}

/** Preloads all available directions for a list of catalog asset IDs on demand. */
export async function preloadKenneyAssets(assetIds: readonly string[]): Promise<void> {
  const tasks: Promise<string | null>[] = [];
  for (const id of assetIds) {
    const asset = getKenneyAssetById(id);
    if (!asset) continue;
    for (const dir of asset.availableDirections) {
      tasks.push(loadKenneyAssetUrl(id, dir));
    }
  }
  await Promise.all(tasks);
}

/**
 * Audits every entry in `KENNEY_CATALOG` against Vite's discovered glob table
 * to detect any missing or mismatched asset filenames.
 */
export function getMissingKenneyCatalogFiles(): Array<{
  assetId: string;
  direction: KenneyDirection;
  filename: string;
}> {
  const missing: Array<{ assetId: string; direction: KenneyDirection; filename: string }> = [];
  for (const asset of FURNITURE_ASSET_CATALOG) {
    for (const dir of asset.availableDirections) {
      const filename = asset.renderMeta[dir]?.filename;
      if (!filename || !LOADER_BY_FILENAME.has(filename)) {
        missing.push({ assetId: asset.id, direction: dir, filename: filename ?? '(none)' });
      }
    }
  }
  return missing;
}
