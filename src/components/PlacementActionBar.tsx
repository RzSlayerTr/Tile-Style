import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Lock, Move, Package, RotateCcw, RotateCw, Trash2, X } from 'lucide-react';
import type { CalibrationTier } from '../game/freePlacementCalibration';
import { LAYER_LABELS } from '../game/freePlacementEditor';
import type {
  KenneyAssetDef,
  KenneyDirection,
  PlacedFurnitureInstance,
  PlacementLayer,
} from '../game/freePlacementTypes';
import type { Language } from '../game/types';
import { canCustomizeFurniture, FURNITURE_TONES, TONE_LABELS } from '../game/furnitureTones';
import type { FurnitureTone } from '../game/freePlacementTypes';
import {
  getCachedKenneyAssetUrl,
  loadKenneyAssetUrl,
  resolveAvailableKenneyDirection,
} from './kenneyAssetUrls';

const LAYER_LABELS_I18N: Readonly<Record<PlacementLayer, { en: string; tr: string }>> = {
  floor: { en: LAYER_LABELS.floor, tr: 'Zemin' },
  tabletop: { en: LAYER_LABELS.tabletop, tr: 'Masaüstü' },
  wall: { en: LAYER_LABELS.wall, tr: 'Duvar' },
  ceiling: { en: LAYER_LABELS.ceiling, tr: 'Tavan' },
  rug: { en: LAYER_LABELS.rug, tr: 'Halı' },
};

const ActionPreviewThumb: React.FC<{
  asset: KenneyAssetDef;
  direction: KenneyDirection;
}> = ({ asset, direction }) => {
  const resolvedDir = resolveAvailableKenneyDirection(asset.id, direction) ?? direction;
  const key = `${asset.id}:${resolvedDir}`;
  const [loadedMap, setLoadedMap] = useState<Record<string, string>>({});
  const [failedMap, setFailedMap] = useState<Record<string, true>>({});
  const cachedUrl = getCachedKenneyAssetUrl(asset.id, resolvedDir);
  const url = failedMap[key] ? null : (cachedUrl ?? loadedMap[key] ?? null);

  useEffect(() => {
    if (cachedUrl || failedMap[key] || loadedMap[key]) return;
    let cancelled = false;
    void loadKenneyAssetUrl(asset.id, resolvedDir).then((next) => {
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
  }, [asset.id, resolvedDir, cachedUrl, failedMap, loadedMap, key]);

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d6c2a5] bg-[#f4ebdc] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full object-contain"
          onError={() => setFailedMap((prev) => (prev[key] ? prev : { ...prev, [key]: true }))}
        />
      ) : (
        <Package className="h-4 w-4 text-[#8a6d4f]" aria-hidden="true" />
      )}
    </div>
  );
};

export interface PlacementActionBarProps {
  /** Selected instance currently in the room (when not placing a new item). */
  selectedInstance: PlacedFurnitureInstance | null;
  selectedAsset: KenneyAssetDef | null;
  selectedCalibrationTier?: CalibrationTier;
  attachedChildCount?: number;
  /** True when the selected existing instance is not yet unlocked in progression (grandfathered). */
  isGrandfatheredLocked?: boolean;
  /** Localized unlock hint explaining how to unlock additional copies. */
  unlockHintText?: string;
  lang?: Language;
  /** Asset currently armed in tap-to-place mode. */
  placingAsset: KenneyAssetDef | null;
  showDebugInfo: boolean;
  onRotateCCW: () => void;
  onRotateCW: () => void;
  onDuplicate: () => void;
  onAdjustWallHeight: (delta: number) => void;
  onRemove: () => void;
  onDeselect: () => void;
  onCancelPlacement: () => void;
  onToneChange?: (tone: FurnitureTone) => void;
}

export const PlacementActionBar: React.FC<PlacementActionBarProps> = ({
  selectedInstance,
  selectedAsset,
  selectedCalibrationTier,
  attachedChildCount = 0,
  isGrandfatheredLocked = false,
  unlockHintText,
  lang = 'en',
  placingAsset,
  showDebugInfo,
  onRotateCCW,
  onRotateCW,
  onDuplicate,
  onAdjustWallHeight,
  onRemove,
  onDeselect,
  onCancelPlacement,
  onToneChange,
}) => {
  if (placingAsset) {
    return (
      <div
        role="toolbar"
        aria-label={lang === 'tr' ? 'Yerleşim kontrolleri' : 'Placement controls'}
        data-testid="placement-action-bar"
        className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#3d7a55] bg-[#fffdf8]/95 px-3.5 py-2.5 text-[#432712] shadow-[0_8px_24px_rgba(36,82,53,0.2)] backdrop-blur-sm"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <ActionPreviewThumb asset={placingAsset} direction="SE" />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-[#245235]">
              {lang === 'tr'
                ? `Yerleştiriliyor: ${placingAsset.name.tr}`
                : `Placing ${placingAsset.name.en}`}
            </p>
            <p className="truncate text-xs font-medium text-[#5c3d24]">
              {LAYER_LABELS_I18N[placingAsset.layer][lang]} ·{' '}
              {lang === 'tr'
                ? 'Odada bir noktaya dokunun'
                : 'Tap a spot in the room to place'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancelPlacement}
          className="flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#c7b090] bg-[#f4e8d6] px-3.5 text-xs font-bold text-[#432712] transition hover:bg-[#ead8be] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          {lang === 'tr' ? 'İptal' : 'Cancel'}
        </button>
      </div>
    );
  }

  if (!selectedInstance || !selectedAsset) {
    return null;
  }

  const displayName = selectedAsset.name[lang];
  const tierNote =
    showDebugInfo && selectedCalibrationTier === 'provisional'
      ? 'Provisional'
      : showDebugInfo && selectedCalibrationTier === 'partial'
        ? 'Partial'
        : null;

  return (
    <div
      role="toolbar"
      aria-label={
        lang === 'tr' ? `${displayName} için işlemler` : `Actions for ${displayName}`
      }
      data-testid="placement-action-bar"
      className="flex flex-col gap-2 rounded-2xl border-2 border-[#5c3d24] bg-[#fffdf8]/95 px-3 py-2.5 text-[#432712] shadow-[0_8px_24px_rgba(67,39,18,0.18)] backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3.5"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <ActionPreviewThumb asset={selectedAsset} direction={selectedInstance.direction} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate font-display text-sm font-bold text-[#432712]">
            <span className="truncate">{displayName}</span>
            {isGrandfatheredLocked && (
              <span
                data-testid="selected-grandfathered-badge"
                title={unlockHintText}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#c99746] bg-[#faf2e3] px-1.5 py-0.5 text-[10px] font-bold text-[#8a5710]"
              >
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                {lang === 'tr' ? 'Kilitli' : 'Locked'}
              </span>
            )}
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium text-[#6c4f37] tabular-nums">
            <span>{LAYER_LABELS_I18N[selectedAsset.layer][lang]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#432712]">
              {lang === 'tr'
                ? `Yön ${selectedInstance.direction}`
                : `Facing ${selectedInstance.direction}`}
            </span>
            {attachedChildCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {lang === 'tr'
                    ? `üstte ${attachedChildCount}`
                    : `${attachedChildCount} on top`}
                </span>
              </>
            )}
            <span className="hidden items-center gap-0.5 text-[#7c5f43] sm:inline-flex">
              <span aria-hidden="true">·</span>
              <Move className="h-3 w-3" aria-hidden="true" />
              {lang === 'tr' ? 'Sürükleyerek taşı' : 'Drag to move'}
            </span>
            {tierNote && (
              <>
                <span aria-hidden="true">·</span>
                <span>{tierNote}</span>
              </>
            )}
            {showDebugInfo && (
              <>
                <span aria-hidden="true">·</span>
                <span>{selectedInstance.instanceId}</span>
              </>
            )}
          </p>
          {isGrandfatheredLocked && unlockHintText && (
            <p className="truncate text-[11px] font-medium text-[#8a5710]">
              {lang === 'tr'
                ? `Mevcut öğe kullanılabilir · Yeni kopya için: ${unlockHintText}`
                : `Existing copy usable · ${unlockHintText} for more`}
            </p>
          )}
        </div>
      </div>

      {onToneChange && canCustomizeFurniture(selectedAsset) && <div role="group" aria-label={lang === 'tr' ? 'Mobilya tonu' : 'Furniture tone'} className="flex flex-wrap gap-1">
        {FURNITURE_TONES.map((tone) => <button key={tone} type="button" onClick={() => onToneChange(tone)}
          aria-pressed={(selectedInstance.tone ?? 'natural') === tone}
          className="min-h-8 rounded-lg border border-[#c7b090] px-2 text-xs font-bold aria-pressed:bg-[#3d7a55] aria-pressed:text-white">
          {TONE_LABELS[tone][lang]}
        </button>)}
      </div>}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {selectedAsset.layer === 'wall' && ([-0.2, 0.2] as const).map((delta) => (
          <button key={delta} type="button" onClick={() => onAdjustWallHeight(delta)}
            aria-label={delta > 0 ? (lang === 'tr' ? 'Yukarı taşı' : 'Move up') : (lang === 'tr' ? 'Aşağı taşı' : 'Move down')}
            className="flex min-h-[42px] w-[42px] items-center justify-center rounded-xl border border-[#bfa786] bg-[#fffdf8]">
            {delta > 0 ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
          </button>
        ))}
        <button type="button" onClick={onDuplicate} disabled={isGrandfatheredLocked}
          aria-label={lang === 'tr' ? 'Yeni kopya yerleştir' : 'Place another copy'}
          title={lang === 'tr' ? 'Yeni kopya yerleştir' : 'Place another copy'}
          className="flex min-h-[42px] w-[42px] items-center justify-center rounded-xl border border-[#bfa786] bg-[#fffdf8] disabled:opacity-40">
          <Copy className="h-4 w-4" aria-hidden="true" />
        </button>
        {selectedAsset.layer !== 'wall' && <><button
          type="button"
          onClick={onRotateCCW}
          aria-label={
            lang === 'tr'
              ? `${displayName} öğesini sola döndür`
              : `Rotate ${selectedAsset.name.en} counter-clockwise`
          }
          className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#bfa786] bg-[#fffdf8] px-3 text-xs font-bold text-[#432712] transition hover:bg-[#f2e6d4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3d7a55] sm:flex-none cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'tr' ? 'Sola' : 'Left'}</span>
        </button>

        <button
          type="button"
          onClick={onRotateCW}
          aria-label={
            lang === 'tr'
              ? `${displayName} öğesini sağa döndür`
              : `Rotate ${selectedAsset.name.en} clockwise`
          }
          className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#bfa786] bg-[#fffdf8] px-3 text-xs font-bold text-[#432712] transition hover:bg-[#f2e6d4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3d7a55] sm:flex-none cursor-pointer"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'tr' ? 'Sağa' : 'Right'}</span>
        </button></>}

        <button
          type="button"
          onClick={onRemove}
          aria-label={
            attachedChildCount > 0
              ? lang === 'tr'
                ? `${displayName} öğesini ve üzerindeki ${attachedChildCount} masaüstü öğesini envantere geri al`
                : `Remove ${selectedAsset.name.en} and return ${attachedChildCount} tabletop items to inventory`
              : lang === 'tr'
                ? `${displayName} öğesini kaldır`
                : `Remove ${selectedAsset.name.en}`
          }
          title={
            attachedChildCount > 0
              ? lang === 'tr'
                ? `Bu öğeyi ve üzerindeki ${attachedChildCount} masaüstü öğesini envantere geri alır`
                : `Removes this item and returns ${attachedChildCount} tabletop ${attachedChildCount === 1 ? 'item' : 'items'} to inventory`
              : lang === 'tr'
                ? 'Bu öğeyi envantere geri al'
                : 'Return this item to inventory'
          }
          className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#a94232] bg-[#c85b47] px-3 text-xs font-bold text-[#fffdf8] transition hover:bg-[#b54d3b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85b47] sm:flex-none cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'tr' ? 'Kaldır' : 'Remove'}</span>
        </button>

        <button
          type="button"
          onClick={onDeselect}
          aria-label={lang === 'tr' ? 'Düzenlemeyi bitir' : 'Done editing item'}
          className="flex min-h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-[#c7b090] bg-[#f4e8d6] text-[#432712] transition hover:bg-[#ead8be] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3d7a55] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
