import { useState } from 'react';
import { Camera, MoveHorizontal, Sparkles, X } from 'lucide-react';
import { getT } from '../game/i18n';
import { Language, RoomDef, RoomSurfacePref } from '../game/types';
import { RoomScene } from './RoomScene';

interface BeforeAfterModalProps {
  lang: Language;
  room: RoomDef;
  discoveredIds: Set<string>;
  placedStyles: Record<string, number>;
  surfacePref?: RoomSurfacePref;
  titleOverride?: string;
  onOpenPhotoMode?: () => void;
  onClose: () => void;
}

const noop = () => {};

/**
 * Interactive Before / After reveal slider comparing the bare original room
 * against the player's furnished & custom-finished isometric space.
 */
export function BeforeAfterModal({
  lang,
  room,
  discoveredIds,
  placedStyles,
  surfacePref,
  titleOverride,
  onOpenPhotoMode,
  onClose,
}: BeforeAfterModalProps) {
  const t = getT(lang);
  const [split, setSplit] = useState(50);

  return (
    <div
      data-testid="before-after-backdrop"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#2E2219]/68 safe-modal-pad overflow-y-auto anim-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        data-testid="before-after-modal"
        aria-label={titleOverride ?? t.beforeAfterTitle}
        className="w-full max-w-[392px] max-h-full overflow-y-auto rounded-[28px] bg-[#FFFDF8] p-4 sm:p-5 casa-panel anim-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#6ED663] to-[#3B8B47] border-[2px] border-[#265A2E] text-[#FFFDF8] flex items-center justify-center shrink-0 shadow-[0_2px_0_#1D4523]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold text-[#3A2F26] leading-tight truncate">
                {titleOverride ?? t.beforeAfterTitle}
              </h2>
              <p className="text-[11px] font-semibold text-[#75614F] leading-snug">
                {room.name[lang]} · {t.beforeAfterSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="before-after-close"
            aria-label={t.cancel}
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EFE6D8] hover:bg-[#E2D4C0] text-[#4C3C2F] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Comparison Viewport */}
        <div className="relative w-full aspect-[10/9] rounded-[22px] overflow-hidden border-[2px] border-[#B9A389] bg-gradient-to-b from-[#F5EDE1] to-[#E6D7C2] shadow-inner select-none">
          {/* AFTER layer (full styled room) */}
          <div className="absolute inset-0">
            <RoomScene
              lang={lang}
              room={room}
              discoveredIds={discoveredIds}
              placedStyles={placedStyles}
              selectedSlotId={null}
              recentlyPlacedId={null}
              surfacePref={surfacePref}
              photoMode
              idSuffix="after"
              onSelectSlot={noop}
              onLockedSlotClick={noop}
            />
          </div>

          {/* BEFORE layer (bare original room, clipped from left) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              clipPath: `inset(0 ${100 - split}% 0 0)`,
            }}
          >
            <RoomScene
              lang={lang}
              room={room}
              discoveredIds={discoveredIds}
              placedStyles={{}}
              selectedSlotId={null}
              recentlyPlacedId={null}
              photoMode
              isBeforePreview
              idSuffix="before"
              onSelectSlot={noop}
              onLockedSlotClick={noop}
            />
          </div>

          {/* Vertical Divider Line + Handle */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-[2.5px] bg-[#FFFDF8] shadow-[0_0_8px_rgba(44,28,14,0.45)] pointer-events-none z-20"
            style={{ left: `${split}%`, transform: 'translateX(-50%)' }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFFDF8] border-[2px] border-[#6E492B] text-[#4B2D16] shadow-[0_4px_12px_rgba(44,28,14,0.3)] flex items-center justify-center">
              <MoveHorizontal className="w-4 h-4 stroke-[2.4]" />
            </div>
          </div>

          {/* Corner Labels */}
          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-[#4A3A2D]/88 text-[#FFFDF8] font-display text-[10px] font-black tracking-wide uppercase">
            {t.beforeLabel}
          </span>
          <span className="absolute top-2.5 right-2.5 z-10 px-2.5 py-0.5 rounded-full bg-[#3D7A55]/92 text-[#FFFDF8] font-display text-[10px] font-black tracking-wide uppercase">
            {t.afterLabel}
          </span>

          {/* Accessible Range Input spanning the full viewport */}
          <input
            type="range"
            min={0}
            max={100}
            value={split}
            data-testid="before-after-slider"
            aria-label={t.beforeAfterSliderLabel}
            onChange={(e) => setSplit(Number(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
          />
        </div>

        {/* Actions */}
        <div className={`mt-3.5 ${onOpenPhotoMode ? 'grid grid-cols-2 gap-2' : 'flex'}`}>
          {onOpenPhotoMode && (
            <button
              type="button"
              data-testid="before-after-photo-btn"
              onClick={onOpenPhotoMode}
              className="h-11 px-3 rounded-[16px] casa-btn-cream text-[#3A2F26] font-display text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#5D4837]" />
              {t.photoModeBtn}
            </button>
          )}
          <button
            type="button"
            data-testid="before-after-done-btn"
            onClick={onClose}
            className={`h-11 px-4 rounded-[16px] casa-btn-sage text-[#FFFDF8] font-display text-xs font-extrabold flex items-center justify-center cursor-pointer ${
              onOpenPhotoMode ? '' : 'w-full'
            }`}
          >
            {t.continuePlaying}
          </button>
        </div>
      </div>
    </div>
  );
}
