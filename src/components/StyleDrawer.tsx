import { Check, X } from 'lucide-react';
import { getT } from '../game/i18n';
import { FurnitureSlotDef, Language } from '../game/types';
import { FurnitureArt } from './FurnitureArt';

interface StyleDrawerProps {
  lang: Language;
  slot: FurnitureSlotDef | null;
  currentStyleIndex: number | undefined;
  onChooseStyle: (slotId: string, styleIndex: number) => void;
  onClose: () => void;
}

export function StyleDrawer({
  lang,
  slot,
  currentStyleIndex,
  onChooseStyle,
  onClose,
}: StyleDrawerProps) {
  if (!slot) return null;
  const t = getT(lang);

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end bg-[#2F231A]/42 anim-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={slot.name[lang]}
        className="relative w-full max-h-[82dvh] overflow-y-auto overscroll-y-contain rounded-t-[28px] bg-[#FCF8F1]/98 pt-3 safe-drawer-pad shadow-[0_-12px_36px_rgba(48,34,24,0.22)] border-t-2 border-[#D8C9B5] anim-drawer-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#C9B9A4]" />

        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#3A2F26] leading-tight">
              {slot.name[lang]}
            </h3>
            <p className="text-xs font-medium text-[#756250]">
              {currentStyleIndex === undefined ? t.chooseStyleHint : t.restyleHint}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="w-10 h-10 rounded-full bg-[#EFE6D8] hover:bg-[#E4D7C4] text-[#4C3C2F] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {slot.styles.map((styleOpt, idx) => {
            const isActive = currentStyleIndex === idx;
            return (
              <button
                key={styleOpt.id}
                type="button"
                data-testid={`style-option-${idx}`}
                onClick={() => onChooseStyle(slot.id, idx)}
                className={`relative flex flex-col items-center p-2.5 rounded-2xl border-2 border-b-[4px] transition-all cursor-pointer active:translate-y-[1px] active:scale-[0.98] ${
                  isActive
                    ? 'border-[#3D7A55] bg-gradient-to-b from-[#F4FAF6] to-[#E3F1E7] shadow-[0_6px_14px_rgba(45,98,66,0.16)]'
                    : 'border-[#D7C7B2] bg-gradient-to-b from-[#FFFDF9] to-[#F3EBE0] hover:border-[#B8A083] shadow-[0_3px_8px_rgba(62,46,32,0.08)]'
                }`}
              >
                {isActive && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#3D7A55] text-white flex items-center justify-center shadow border border-white/80">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
                <div
                  className="w-full aspect-square flex items-center justify-center p-1.5 mb-1.5 rounded-xl"
                  style={{
                    background: isActive
                      ? 'radial-gradient(circle at 50% 60%, rgba(255,255,255,0.85), rgba(212,232,218,0.45))'
                      : 'radial-gradient(circle at 50% 60%, rgba(255,254,250,0.9), rgba(226,213,195,0.42))',
                  }}
                >
                  <FurnitureArt kind={slot.kind} style={styleOpt} />
                </div>
                <div className="flex items-start gap-1 w-full justify-center min-h-[26px]">
                  <span
                    className="w-2.5 h-2.5 mt-[2px] rounded-full shrink-0 border border-[#5B4938]/35 shadow-inner"
                    style={{ backgroundColor: styleOpt.swatch }}
                  />
                  <span className="text-[10.5px] font-bold text-[#3A2F26] leading-tight text-left line-clamp-2">
                    {styleOpt.name[lang]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
