import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Armchair, Bath, BedDouble, Clock3, CookingPot, Eye, Lock, Package, Search, SlidersHorizontal, Sparkles, Star, Tv, X } from 'lucide-react';
import {
  CATEGORY_ORDER,
  LAYER_LABELS,
  LAYER_ORDER,
  getInventoryCategoryCounts,
  getInventoryEntries,
  getOwnershipStats,
  type InventoryEntrySummary,
  type OwnershipFilter,
} from '../game/freePlacementEditor';
import { CATEGORY_LABELS_I18N } from '../game/freePlacementNotifications';
import type {
  AssetCategory,
  PlacementLayer,
  RoomLayoutState,
} from '../game/freePlacementTypes';
import type { Language } from '../game/types';
import type { FurniturePreferences } from '../game/furniturePreferences';
import { getKenneyAssetById } from '../game/kenneyCatalog';
import { getFurnitureUnlockEntry } from '../game/freePlacementUnlocks';
import { recommendFurniture } from '../game/roomDesignPlanning';
import { getCachedKenneyAssetUrl, loadKenneyAssetUrl } from './kenneyAssetUrls';

interface InventoryThumbnailProps {
  entry: InventoryEntrySummary;
  isGrandfathered: boolean;
  lang: Language;
}

const InventoryThumbnail: React.FC<InventoryThumbnailProps> = ({
  entry,
  isGrandfathered,
  lang,
}) => {
  const { asset, defaultDirection, unlocked, placedCount } = entry;
  const key = `${asset.id}:${defaultDirection}`;
  const [loadedMap, setLoadedMap] = useState<Record<string, string>>({});
  const [failedMap, setFailedMap] = useState<Record<string, true>>({});

  const cachedUrl = getCachedKenneyAssetUrl(asset.id, defaultDirection);
  const url = failedMap[key] ? null : (cachedUrl ?? loadedMap[key] ?? null);

  useEffect(() => {
    if (cachedUrl || failedMap[key] || loadedMap[key]) return;
    let cancelled = false;
    void loadKenneyAssetUrl(asset.id, defaultDirection).then((next) => {
      if (cancelled) return;
      if (next) {
        setLoadedMap((prev) => (prev[key] === next ? prev : { ...prev, [key]: next }));
      } else {
        setFailedMap((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [asset.id, defaultDirection, cachedUrl, failedMap, loadedMap, key]);

  return (
    <div
      className={`relative flex h-16 w-full items-center justify-center rounded-xl border p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] ${
        unlocked
          ? 'border-[#e4d6c2] bg-[#f4ebdc]'
          : isGrandfathered
            ? 'border-[#e4c998] bg-[#f7ebd4]'
            : 'border-[#ddd2c2] bg-[#ebe3d6]'
      }`}
    >
      {!url ? (
        <Package
          className={`h-5 w-5 ${unlocked ? 'text-[#8a6d4f]' : 'text-[#9e9182]'}`}
          aria-hidden="true"
        />
      ) : (
        <img
          src={url}
          alt=""
          draggable={false}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`max-h-full max-w-full object-contain ${
            unlocked ? '' : 'opacity-45 grayscale'
          }`}
          onError={() => setFailedMap((prev) => (prev[key] ? prev : { ...prev, [key]: true }))}
        />
      )}
      {placedCount > 0 && (
        <span
          aria-hidden="true"
          className={`absolute left-1.5 top-1.5 inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums shadow-xs ${
            isGrandfathered
              ? 'border border-[#c99746] bg-[#fff8e8] text-[#8a5710]'
              : 'border border-[#285238] bg-[#3d7a55] text-[#fffdf8]'
          }`}
          title={
            lang === 'tr' ? `Odada ${placedCount} adet` : `${placedCount} placed in room`
          }
        >
          ×{placedCount}
        </span>
      )}
      {!unlocked && (
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-md border border-[#9d876d] bg-[#fffdf8] text-[#5c3d24] shadow-xs"
        >
          <Lock className="h-3 w-3" />
        </span>
      )}
    </div>
  );
};

const OWNERSHIP_FILTER_ORDER: readonly OwnershipFilter[] = [
  'all',
  'unlocked',
  'locked',
  'placed',
] as const;

const OWNERSHIP_FILTER_LABELS: Readonly<Record<OwnershipFilter, { en: string; tr: string }>> = {
  all: { en: 'All', tr: 'Tümü' },
  unlocked: { en: 'Unlocked', tr: 'Açık' },
  locked: { en: 'Locked', tr: 'Kilitli' },
  placed: { en: 'Placed', tr: 'Odada' },
};

const LAYER_LABELS_I18N: Readonly<Record<PlacementLayer, { en: string; tr: string }>> = {
  floor: { en: LAYER_LABELS.floor, tr: 'Zemin' },
  tabletop: { en: LAYER_LABELS.tabletop, tr: 'Masaüstü' },
  wall: { en: LAYER_LABELS.wall, tr: 'Duvar' },
  ceiling: { en: LAYER_LABELS.ceiling, tr: 'Tavan' },
  rug: { en: LAYER_LABELS.rug, tr: 'Halı' },
};

export interface FurnitureInventoryDrawerProps {
  layout: RoomLayoutState;
  activePlacementAssetId: string | null;
  showDebugInfo: boolean;
  /** Optional progression-derived ownership set (omitted only in standalone preview sandbox). */
  unlockedAssetIds?: ReadonlySet<string>;
  preferences: FurniturePreferences;
  onToggleFavorite: (assetId: string) => void;
  /** Optional UI language (defaults to `'en'`). */
  lang?: Language;
  onSelectForPlacement: (assetId: string) => void;
  onStartDrag: (assetId: string, clientX: number, clientY: number, pointerId: number) => void;
  /** Optional mobile close handler when rendered as a bottom sheet. */
  onCloseMobile?: () => void;
  className?: string;
}

export const FurnitureInventoryDrawer: React.FC<FurnitureInventoryDrawerProps> = ({
  layout,
  activePlacementAssetId,
  showDebugInfo,
  unlockedAssetIds,
  preferences,
  onToggleFavorite,
  lang = 'en',
  onSelectForPlacement,
  onStartDrag,
  onCloseMobile,
  className = '',
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'media' | AssetCategory>('all');
  const [selectedLayer, setSelectedLayer] = useState<'all' | PlacementLayer>('all');
  const [selectedOwnership, setSelectedOwnership] = useState<OwnershipFilter>('all');
  const [search, setSearch] = useState('');
  const [roomTag, setRoomTag] = useState('');
  const [collection, setCollection] = useState<'recommended' | 'all' | 'favorites' | 'recent'>('recommended');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState({ key: '', limit: 24 });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [loadedPreview, setLoadedPreview] = useState<{ id: string; url: string | null } | null>(null);
  const categoryId = useId();
  const previewAsset = previewId ? getKenneyAssetById(previewId) : undefined;
  useEffect(() => {
    let cancelled = false;
    if (previewAsset) {
      void loadKenneyAssetUrl(previewAsset.id, previewAsset.availableDirections[0]).then((url) => {
        if (!cancelled) setLoadedPreview({ id: previewAsset.id, url });
      });
    }
    return () => { cancelled = true; };
  }, [previewAsset]);
  useEffect(() => {
    if (!previewId) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setPreviewId(null); }
    };
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [previewId]);
  const categoryCounts = useMemo(() => getInventoryCategoryCounts(), []);

  // Track pointer down per card so dragging past 8px starts canvas drag immediately,
  // while a crisp tap activates tap-to-place mode (works smoothly on mouse & touch).
  const pendingDragRef = useRef<{
    assetId: string;
    pointerId: number;
    startX: number;
    startY: number;
    started: boolean;
  } | null>(null);

  const ownershipStats = useMemo(
    () => getOwnershipStats(unlockedAssetIds),
    [unlockedAssetIds]
  );
  const recommendations = useMemo(() => recommendFurniture(layout, unlockedAssetIds), [layout, unlockedAssetIds]);

  const entries = useMemo(() => {
    const result = getInventoryEntries(
        layout,
        {
          category: selectedCategory,
          layer: selectedLayer,
          ownership: selectedOwnership,
          search,
          roomTag: roomTag || undefined,
        },
        unlockedAssetIds
      );
    if (collection === 'favorites') return result.filter((entry) => preferences.favorites.includes(entry.asset.id));
    if (collection === 'recent') return preferences.recent.flatMap((id) => result.filter((entry) => entry.asset.id === id));
    if (collection === 'recommended') return recommendations.flatMap((id) => result.filter((entry) => entry.asset.id === id));
    return result;
  }, [layout, selectedCategory, selectedLayer, selectedOwnership, search, roomTag, collection, preferences, unlockedAssetIds, recommendations]);

  const totalCatalogCount = ownershipStats.totalCount;
  const filterKey = JSON.stringify([selectedCategory, selectedLayer, selectedOwnership, search, roomTag, collection]);
  const visibleLimit = page.key === filterKey ? page.limit : 24;
  const hasSearch = search.trim().length > 0;
  const hasAnyFilter =
    hasSearch ||
    selectedCategory !== 'all' ||
    selectedLayer !== 'all' ||
    selectedOwnership !== 'all' || roomTag !== '' || collection !== 'all';

  return (
    <aside
      aria-label={lang === 'tr' ? 'Mobilya envanteri' : 'Furniture inventory'}
      data-testid="furniture-inventory-drawer"
      className={`flex flex-col border-[#cbb699] bg-[#faf4ea] text-[#432712] ${className}`}
    >
      {/* Mobile sheet grabber handle */}
      {onCloseMobile && (
        <div className="flex justify-center pt-1.5 pb-0.5 lg:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[#cbb597]" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#dfd1bc] px-3.5 py-1.5 lg:px-4 lg:py-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm font-extrabold tracking-tight text-[#432712]">
              {lang === 'tr' ? 'Mobilya Kataloğu' : 'Furniture Catalog'}
            </h2>
            <span
              data-testid="inventory-ownership-counter"
              className="inline-flex items-center rounded-md border border-[#b9d6c2] bg-[#e9f4ec] px-2 py-0.5 text-[11px] font-bold text-[#245235] tabular-nums"
            >
              {lang === 'tr'
                ? `Açık ${ownershipStats.unlockedCount} / ${ownershipStats.totalCount}`
                : `Unlocked ${ownershipStats.unlockedCount} / ${ownershipStats.totalCount}`}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#6c4f37] tabular-nums">
            {lang === 'tr'
              ? `${totalCatalogCount} öğeden ${entries.length} tanesi gösteriliyor`
              : `Showing ${entries.length} of ${totalCatalogCount} items`}
          </p>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={lang === 'tr' ? 'Envanteri kapat' : 'Close inventory'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#c7b090] bg-[#fffdf8] text-[#432712] transition hover:bg-[#f2e6d4] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col gap-1.5 border-b border-[#dfd1bc] bg-[#f7efe2]/75 px-3 py-2 lg:gap-2 lg:px-3.5 lg:py-2.5">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(152px,46%)] gap-1.5 lg:grid-cols-1 lg:gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#80654a] lg:left-3"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={lang === 'tr' ? 'Mobilya ara' : 'Search furniture'}
              placeholder={
                lang === 'tr' ? 'Koltuk, lamba, halı ara…' : 'Search chairs, lamps, rugs…'
              }
              value={search}
              onChange={(e) => { setSearch(e.target.value); if (collection === 'recommended') setCollection('all'); }}
              className="min-h-[36px] lg:min-h-[38px] w-full rounded-xl border border-[#cbb699] bg-[#fffdf8] pl-8 pr-7 text-xs text-[#432712] placeholder:text-[#8b735a] focus:border-[#3d7a55] focus:outline-none focus:ring-2 focus:ring-[#3d7a55]/25 lg:pl-9 lg:pr-8"
            />
            {hasSearch && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={lang === 'tr' ? 'Aramayı temizle' : 'Clear search'}
                className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#7c5f43] hover:bg-[#efe3d1] hover:text-[#432712] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor={categoryId}>
              {lang === 'tr' ? 'Kategoriye göre filtrele' : 'Filter by category'}
            </label>
            <select
              id={categoryId}
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value as 'all' | 'media' | AssetCategory);
                if (collection === 'recommended') setCollection('all');
              }}
              className="min-h-[36px] lg:min-h-[38px] w-full rounded-xl border border-[#cbb699] bg-[#fffdf8] px-2 text-xs font-semibold text-[#432712] focus:border-[#3d7a55] focus:outline-none focus:ring-2 focus:ring-[#3d7a55]/25 lg:px-2.5"
            >
              <option value="all">
                {lang === 'tr'
                  ? `Tüm kategoriler (${totalCatalogCount})`
                  : `All categories (${totalCatalogCount})`}
              </option>
              <option value="media">{lang === 'tr' ? 'TV ve elektronik' : 'TV & electronics'}</option>
              {CATEGORY_ORDER.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS_I18N[cat][lang]} ({categoryCounts[cat]})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar" role="group"
          aria-label={lang === 'tr' ? 'Hızlı kategoriler' : 'Quick categories'}>
          {([
            ['sofas_lounge', Armchair, lang === 'tr' ? 'Koltuk' : 'Sofas'],
            ['beds_bedroom', BedDouble, lang === 'tr' ? 'Yatak' : 'Beds'],
            ['kitchen', CookingPot, lang === 'tr' ? 'Mutfak' : 'Kitchen'],
            ['bathroom', Bath, lang === 'tr' ? 'Banyo' : 'Bath'],
            ['media', Tv, lang === 'tr' ? 'TV ve elektronik' : 'TV & tech'],
          ] as const).map(([category, Icon, label]) => (
            <button key={category} type="button" aria-pressed={selectedCategory === category}
              onClick={() => {
                setSelectedCategory(selectedCategory === category ? 'all' : category);
                if (collection === 'recommended') setCollection('all');
              }}
              className="flex shrink-0 items-center gap-1 rounded-xl border border-[#cbb699] bg-[#fffdf8] px-2.5 py-1.5 text-xs font-bold aria-pressed:bg-[#3d7a55] aria-pressed:text-white">
              <Icon className="h-4 w-4" aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar" role="group"
          aria-label={lang === 'tr' ? 'Koleksiyon' : 'Collection'}>
          {([
            ['recommended', Sparkles, lang === 'tr' ? 'Bu oda' : 'For this room'],
            ['all', null, lang === 'tr' ? 'Tümü' : 'All'],
            ['favorites', Star, lang === 'tr' ? 'Favoriler' : 'Favorites'],
            ['recent', Clock3, lang === 'tr' ? 'Son kullanılan' : 'Recently used'],
          ] as const).map(([key, Icon, label]) => (
            <button key={key} type="button" aria-pressed={collection === key} onClick={() => setCollection(key)}
              className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#5c3d24] aria-pressed:bg-[#dce9d7]">
              {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}{label}
            </button>
          ))}
          <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen}
            className="ml-auto flex shrink-0 items-center gap-1 rounded-lg border border-[#cbb699] px-2 text-xs font-semibold lg:hidden">
            <SlidersHorizontal className="h-3.5 w-3.5" />{lang === 'tr' ? 'Filtreler' : 'Filters'}
          </button>
        </div>

        <div className={`${filtersOpen ? 'flex' : 'hidden'} flex-col gap-1.5 lg:flex`}>
          <select value={roomTag} onChange={(e) => {
            setRoomTag(e.target.value);
            if (collection === 'recommended') setCollection('all');
          }}
            aria-label={lang === 'tr' ? 'Odaya göre filtrele' : 'Filter by room'}
            className="ml-auto shrink-0 rounded-lg border border-[#cbb699] bg-[#fffdf8] px-2 text-xs">
            {[
              ['', 'Tüm odalar', 'All rooms'], ['living', 'Salon', 'Living room'],
              ['bedroom', 'Yatak odası', 'Bedroom'], ['kitchen', 'Mutfak', 'Kitchen'],
              ['bathroom', 'Banyo', 'Bathroom'], ['office', 'Çalışma odası', 'Office'],
            ].map(([value, tr, en]) => <option key={value} value={value}>{lang === 'tr' ? tr : en}</option>)}
          </select>

        {/* Ownership segmented filter */}
        <div
          className="grid grid-cols-4 gap-1 rounded-xl border border-[#d9c5a9] bg-[#eadcc8] p-0.5 lg:p-1"
          role="group"
          data-testid="inventory-ownership-filters"
          aria-label={lang === 'tr' ? 'Sahiplik durumuna göre filtrele' : 'Filter by ownership'}
        >
          {OWNERSHIP_FILTER_ORDER.map((filterKey) => (
            <button
              key={filterKey}
              type="button"
              data-testid={`ownership-filter-${filterKey}`}
              onClick={() => setSelectedOwnership(filterKey)}
              aria-pressed={selectedOwnership === filterKey}
              className={`min-h-[28px] lg:min-h-[30px] rounded-lg px-1.5 py-1 text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                selectedOwnership === filterKey
                  ? 'bg-[#fffdf8] text-[#245235] shadow-xs'
                  : 'text-[#6c4f37] hover:text-[#432712]'
              }`}
            >
              {OWNERSHIP_FILTER_LABELS[filterKey][lang]}
            </button>
          ))}
        </div>

        {/* Single-row horizontally scrollable layer filter */}
        <div
          className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5"
          role="group"
          aria-label={lang === 'tr' ? 'Yerleşim yüzeyine göre filtrele' : 'Filter by placement surface'}
        >
          <button
            type="button"
            onClick={() => setSelectedLayer('all')}
            aria-pressed={selectedLayer === 'all'}
            className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              selectedLayer === 'all'
                ? 'bg-[#3d7a55] text-[#fffdf8] shadow-xs'
                : 'bg-[#eee3d2] text-[#5c3d24] hover:bg-[#e5d5bc]'
            }`}
          >
            {lang === 'tr' ? 'Tümü' : 'All'}
          </button>
          {LAYER_ORDER.map((layer) => (
            <button
              key={layer}
              type="button"
              onClick={() => setSelectedLayer(layer)}
              aria-pressed={selectedLayer === layer}
              className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                selectedLayer === layer
                  ? 'bg-[#3d7a55] text-[#fffdf8] shadow-xs'
                  : 'bg-[#eee3d2] text-[#5c3d24] hover:bg-[#e5d5bc]'
              }`}
            >
              {LAYER_LABELS_I18N[layer][lang]}
            </button>
          ))}
        </div>
        </div>
      </div>

      {/* Scrollable Catalog Grid */}
      <div className="flex-1 overflow-y-auto px-3 py-2 lg:py-3">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#cbb699] bg-[#fffdf8]/80 px-4 py-9 text-center">
            <p className="font-display text-xs font-bold text-[#432712]">
              {hasSearch
                ? lang === 'tr'
                  ? `"${search.trim()}" için sonuç bulunamadı`
                  : `No matches for "${search.trim()}"`
                : lang === 'tr'
                  ? 'Bu filtrede mobilya yok'
                  : 'No furniture matches these filters'}
            </p>
            <p className="text-[11px] text-[#75614f]">
              {hasAnyFilter
                ? lang === 'tr'
                  ? 'Tüm mobilyaları görmek için filtreleri sıfırlayın.'
                  : 'Reset active filters to browse the full catalog.'
                : null}
            </p>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedLayer('all');
                  setSelectedOwnership('all');
                  setSearch('');
                  setRoomTag('');
                  setCollection('all');
                }}
                className="mt-1 min-h-[36px] rounded-xl border border-[#c7b090] bg-[#fffdf8] px-3.5 py-1.5 text-xs font-bold text-[#432712] hover:bg-[#f2e6d4] cursor-pointer"
              >
                {lang === 'tr' ? 'Filtreleri temizle' : 'Clear filters'}
              </button>
            )}
          </div>
        ) : (
          <>
          <div className="grid grid-cols-2 gap-2" data-testid="inventory-grid">
            {entries.slice(0, visibleLimit).map((entry) => {
              const {
                asset,
                calibrationTier,
                placedCount,
                hasMissingDirections,
                unlocked,
                unlockHint,
                proxyNote,
              } = entry;
              const isArmed = unlocked && activePlacementAssetId === asset.id;
              const isGrandfathered = !unlocked && placedCount > 0;
              const displayName = asset.name[lang];
              const hintText = unlockHint?.[lang];
              const titleParts: string[] = [];

              if (!unlocked) {
                titleParts.push(
                  lang === 'tr'
                    ? `${displayName} — Kilitli${hintText ? ` (${hintText})` : ''}`
                    : `${displayName} — Locked${hintText ? ` (${hintText})` : ''}`
                );
                if (isGrandfathered) {
                  titleParts.push(
                    lang === 'tr'
                      ? 'Mevcut öğe odada kullanılabilir, ancak yeni kopya eklenemez.'
                      : 'Existing placed copy remains usable, but additional copies are locked.'
                  );
                }
              } else if (showDebugInfo && calibrationTier === 'provisional') {
                titleParts.push(`${displayName} — Provisional geometry, available for testing`);
              } else {
                titleParts.push(`${displayName} — Drag into room or click to place`);
              }
              if (proxyNote) {
                titleParts.push(proxyNote);
              }

              const statusBits = [
                isGrandfathered
                  ? lang === 'tr'
                    ? 'Sadece odada · Kilitli'
                    : 'In room only · Locked'
                  : null,
                unlocked && showDebugInfo && calibrationTier === 'provisional'
                  ? 'Provisional'
                  : unlocked && showDebugInfo && calibrationTier === 'partial'
                    ? 'Partial'
                    : null,
                unlocked && hasMissingDirections
                  ? `No ${asset.missingDirections.join('/')}`
                  : null,
              ].filter(Boolean);

              return (
                <div key={asset.id} className="relative">
                <button
                  type="button"
                  disabled={!unlocked}
                  aria-disabled={!unlocked}
                  data-inventory-asset-id={asset.id}
                  data-locked={unlocked ? 'false' : 'true'}
                  data-placed-count={placedCount}
                  aria-label={
                    !unlocked
                      ? lang === 'tr'
                        ? `${displayName} (Kilitli${hintText ? `, ${hintText}` : ''})${placedCount > 0 ? `, ${placedCount} odada` : ''}`
                        : `${displayName} (Locked${hintText ? `, ${hintText}` : ''})${placedCount > 0 ? `, ${placedCount} in room` : ''}`
                      : lang === 'tr'
                        ? `${displayName} yerleştir (${LAYER_LABELS_I18N[asset.layer].tr})${placedCount > 0 ? `, ${placedCount} odada` : ''}`
                        : `Place ${displayName} (${LAYER_LABELS_I18N[asset.layer].en})${placedCount > 0 ? `, ${placedCount} in room` : ''}`
                  }
                  aria-pressed={unlocked ? isArmed : undefined}
                  title={titleParts.join(' · ')}
                  onPointerDown={(ev) => {
                    if (!unlocked) return;
                    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
                    pendingDragRef.current = {
                      assetId: asset.id,
                      pointerId: ev.pointerId,
                      startX: ev.clientX,
                      startY: ev.clientY,
                      started: false,
                    };
                  }}
                  onPointerMove={(ev) => {
                    if (!unlocked) return;
                    const p = pendingDragRef.current;
                    if (!p || p.pointerId !== ev.pointerId || p.started) return;
                    if (Math.hypot(ev.clientX - p.startX, ev.clientY - p.startY) >= 8) {
                      p.started = true;
                      onStartDrag(asset.id, ev.clientX, ev.clientY, ev.pointerId);
                      pendingDragRef.current = null;
                    }
                  }}
                  onPointerUp={(ev) => {
                    if (pendingDragRef.current?.pointerId === ev.pointerId) {
                      pendingDragRef.current = null;
                    }
                  }}
                  onPointerCancel={() => {
                    pendingDragRef.current = null;
                  }}
                  onClick={() => {
                    if (!unlocked) return;
                    onSelectForPlacement(asset.id);
                  }}
                  className={`flex h-full w-full flex-col items-stretch gap-1.5 rounded-2xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3d7a55] ${
                    !unlocked
                      ? isGrandfathered
                        ? 'cursor-not-allowed border-dashed border-[#c99746] bg-[#faf2e3] text-[#6d5841]'
                        : 'cursor-not-allowed border-dashed border-[#cfc2ae] bg-[#f4ede2]/85 text-[#7d6c5a]'
                      : isArmed
                        ? 'cursor-pointer border-2 border-[#285238] bg-[#e9f4ec] shadow-sm'
                        : 'cursor-pointer border-[#ddd0bc] bg-[#fffdf8] shadow-[0_1px_0_rgba(92,61,36,0.08)] hover:border-[#b79d7c] hover:bg-[#fcf6eb]'
                  }`}
                >
                  <InventoryThumbnail
                    entry={entry}
                    isGrandfathered={isGrandfathered}
                    lang={lang}
                  />
                  <div className="flex w-full flex-col gap-0.5 px-0.5">
                    <span
                      className={`line-clamp-2 text-xs font-bold leading-snug ${
                        unlocked ? 'text-[#432712]' : 'text-[#6c5b49]'
                      }`}
                    >
                      {displayName}
                    </span>
                    <span className="text-[11px] font-medium leading-tight text-[#755a40] tabular-nums">
                      {LAYER_LABELS_I18N[asset.layer][lang]} · {asset.footprint.widthTiles}×{asset.footprint.depthTiles}
                    </span>
                    {!unlocked && hintText && (
                      <span
                        data-testid={`unlock-hint-${asset.id}`}
                        className="line-clamp-2 text-[10px] font-semibold leading-snug text-[#7a5d3d]"
                      >
                        {hintText}
                      </span>
                    )}
                    {statusBits.length > 0 && (
                      <span
                        className={`text-[10px] leading-tight tabular-nums ${
                          isGrandfathered ? 'font-bold text-[#9a6314]' : 'text-[#7c5f43]'
                        }`}
                      >
                        {statusBits.join(' · ')}
                      </span>
                    )}
                  </div>
                </button>
                <div className="absolute right-1.5 top-1.5 flex gap-1">
                  <button type="button" onClick={() => setPreviewId(asset.id)}
                    aria-label={lang === 'tr' ? `${displayName} önizlemesi` : `Preview ${displayName}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cbb699] bg-[#fffdf8]">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => onToggleFavorite(asset.id)}
                    aria-pressed={preferences.favorites.includes(asset.id)}
                    aria-label={lang === 'tr' ? `${displayName} favori` : `Favorite ${displayName}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cbb699] bg-[#fffdf8] text-[#95641d]">
                    <Star className="h-4 w-4" fill={preferences.favorites.includes(asset.id) ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                </div>
                </div>
              );
            })}
          </div>
          {entries.length > visibleLimit && (
            <button type="button" onClick={() => setPage({ key: filterKey, limit: visibleLimit + 24 })}
              className="mt-3 min-h-10 w-full rounded-xl border border-[#cbb699] bg-[#fffdf8] text-xs font-bold">
              {lang === 'tr' ? 'Daha fazla göster' : 'Show more'} · {visibleLimit}/{entries.length}
            </button>
          )}
          </>
        )}
      </div>
      {previewAsset && (
        <div role="dialog" aria-modal="true" aria-label={previewAsset.name[lang]}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#30251c]/75 p-4"
          onClick={() => setPreviewId(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-[#fffdf8] p-5 text-[#432712] shadow-xl"
            onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold">{previewAsset.name[lang]}</h3>
              <button autoFocus type="button" onClick={() => setPreviewId(null)}
                aria-label={lang === 'tr' ? 'Kapat' : 'Close'} className="rounded-lg p-2"><X className="h-5 w-5" /></button>
            </div>
            <div className="my-3 flex h-48 items-center justify-center rounded-xl bg-[#f1e5d3]">
              {loadedPreview?.id === previewAsset.id && loadedPreview.url
                ? <img src={loadedPreview.url} alt="" className="max-h-full max-w-full object-contain" /> : <Package />}
            </div>
            <p className="text-sm">{LAYER_LABELS_I18N[previewAsset.layer][lang]} · {previewAsset.footprint.widthTiles} × {previewAsset.footprint.depthTiles}</p>
            {unlockedAssetIds && !unlockedAssetIds.has(previewAsset.id) ? (
              <p className="mt-3 text-sm font-semibold">{getFurnitureUnlockEntry(previewAsset.id)?.unlockHint[lang] ?? (lang === 'tr' ? 'Kilitli' : 'Locked')}</p>
            ) : (
              <button type="button" onClick={() => { onSelectForPlacement(previewAsset.id); setPreviewId(null); }}
                className="mt-3 w-full rounded-xl bg-[#3d7a55] p-3 font-bold text-white">
                {lang === 'tr' ? 'Yerleştir' : 'Place'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle desktop footer tip */}
      <div className="hidden border-t border-[#dfd1bc] bg-[#f7efe2]/60 px-4 py-2 text-[11px] font-medium text-[#6c4f37] lg:block">
        {lang === 'tr'
          ? 'Açık mobilyayı odaya sürükleyin veya dokunarak yerleştirin.'
          : 'Drag unlocked furniture into the room or click to place it.'}
      </div>
    </aside>
  );
};
