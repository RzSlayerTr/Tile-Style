import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Home,
  LayoutGrid,
  Lock,
  Map as MapIcon,
  MapPin,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { GARDEN_MAP_BACKDROP, HOUSES, LEVELS, MAP_CHAPTERS } from '../game/catalog';
import { getT } from '../game/i18n';
import {
  MAX_MODE_STARS,
  countChapterEarnedStars,
  countModeEarnedStars,
  getLevelEarnedStars,
} from '../game/progression';
import { GameMode, Language } from '../game/types';
import { resolveAssetUrl } from './assetUrls';
import { BottomNavBar } from './BottomNavBar';

interface LevelMapModalProps {
  lang: Language;
  gameMode: GameMode;
  highestLevelUnlocked: number;
  currentLevelIndex: number;
  completedLevelIds: number[];
  levelStars: Record<number, number>;
  levelBestScores: Record<number, number>;
  blueprintTokens: number;
  unclaimedChallengesCount?: number;
  onOpenChallenges?: () => void;
  onChangeGameMode: (mode: GameMode) => void;
  onSelectLevel: (levelIndex: number) => void;
  onGoMenu: () => void;
  onOpenHome: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

const STEP_SPACING = 72;
const TOP_PADDING = 135;
const BOTTOM_PADDING = 115;
const SVG_WIDTH = 400;

function getNodePos(index: number, total: number) {
  // Ascend from bottom (Level 1 at cottage garden) up to top (Level 100 at Mediterranean villa)
  const y = TOP_PADDING + (total - 1 - index) * STEP_SPACING;
  const wave = Math.sin(index * 0.72 + 0.35);
  const xPct = 50 + wave * 28; // 22% .. 78%
  const xSvg = (xPct / 100) * SVG_WIDTH;
  return { xPct, xSvg, y };
}

/**
 * Illustrated Winding Garden Estate Level Map (1..100):
 * Cobblestone stepping-stone trail ascending from cottage garden & wooden bridge up past
 * fountain & rose beds to the grand villa, with chapter jumps, mode toggle, and 5-tab bar.
 */
export function LevelMapModal({
  lang,
  gameMode,
  highestLevelUnlocked,
  currentLevelIndex,
  completedLevelIds,
  levelStars,
  levelBestScores,
  blueprintTokens,
  unclaimedChallengesCount = 0,
  onOpenChallenges,
  onChangeGameMode,
  onSelectLevel,
  onGoMenu,
  onOpenHome,
  onOpenShop,
  onOpenSettings,
  onClose,
}: LevelMapModalProps) {
  const t = getT(lang);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [visibleRange, setVisibleRange] = useState({ top: 0, bottom: 1600 });
  const completedSet = useMemo(() => new Set(completedLevelIds), [completedLevelIds]);

  const totalStarsEarned = useMemo(() => countModeEarnedStars(levelStars), [levelStars]);
  const maxStars = MAX_MODE_STARS;

  const gardenPct = Math.round((completedSet.size / Math.max(1, LEVELS.length)) * 100);

  const totalHeight = TOP_PADDING + (LEVELS.length - 1) * STEP_SPACING + BOTTOM_PADDING;

  const nodeCoords = useMemo(() => LEVELS.map((_, idx) => getNodePos(idx, LEVELS.length)), []);

  // Smooth SVG cubic bezier path connecting stepping stones 1 -> 100
  const pathData = useMemo(() => {
    if (nodeCoords.length === 0) return '';
    let d = `M ${nodeCoords[0].xSvg.toFixed(1)} ${nodeCoords[0].y.toFixed(1)}`;
    for (let i = 1; i < nodeCoords.length; i++) {
      const prev = nodeCoords[i - 1];
      const curr = nodeCoords[i];
      const midY = (prev.y + curr.y) / 2;
      d += ` C ${prev.xSvg.toFixed(1)} ${midY.toFixed(1)}, ${curr.xSvg.toFixed(1)} ${midY.toFixed(1)}, ${curr.xSvg.toFixed(1)} ${curr.y.toFixed(1)}`;
    }
    return d;
  }, [nodeCoords]);

  const grouped = useMemo(
    () =>
      MAP_CHAPTERS.map((chapter) => {
        const levels = LEVELS.map((def, idx) => ({ def, idx })).filter(
          (x) => x.def.id >= chapter.levelRange[0] && x.def.id <= chapter.levelRange[1]
        );
        const chapterStars = countChapterEarnedStars(
          levelStars,
          chapter.levelRange[0],
          chapter.levelRange[1]
        );
        const firstIdx = levels[0]?.idx ?? 0;
        const houseThumb = chapter.houseId
          ? HOUSES.find((h) => h.id === chapter.houseId)?.thumbnail
          : undefined;
        return {
          chapter,
          houseThumb,
          firstIdx,
          chapterStars,
          chapterMaxStars: levels.length * 3,
        };
      }),
    [levelStars]
  );

  const scrollToLevelIndex = (idx: number) => {
    const container = scrollContainerRef.current;
    const coord = nodeCoords[idx];
    if (!container || !coord) return;
    const targetTop = Math.max(0, coord.y - container.clientHeight * 0.55);
    container.scrollTo({ top: targetTop, behavior: 'auto' });
  };

  useEffect(() => {
    const focusIdx = Math.min(currentLevelIndex, highestLevelUnlocked);
    const id = window.setTimeout(() => scrollToLevelIndex(focusIdx), 20);
    return () => window.clearTimeout(id);
    // Re-center map on mount and whenever switching between Normal and Time Attack modes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameMode]);

  // Build repeating scenic garden tiles so the tall path always sits on rich illustrated grass/garden art
  const backdropTiles = useMemo(() => {
    const tileH = 780;
    const count = Math.ceil(totalHeight / tileH);
    return Array.from({ length: count }, (_, i) => i);
  }, [totalHeight]);

  return (
    <div
      data-testid="map-modal-backdrop"
      className="absolute inset-0 z-50 flex flex-col bg-[#2E231B]/68 anim-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        data-testid="map-modal"
        aria-label={t.levelsMap}
        className="relative flex flex-col w-full h-full bg-[#DCE9CD] anim-map-enter overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Warm Cream & Oak Garden Estate HUD Bar */}
        <div className="shrink-0 z-20 bg-gradient-to-b from-[#FFFDF8] to-[#F3E4CE] border-b-[2px] border-[#5C3D24] shadow-[0_3px_12px_rgba(67,39,18,0.12)] safe-top-pad pb-2">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="ts-hud-pill inline-flex items-center gap-1 px-2.5 h-8 rounded-full shrink-0">
                <Star className="w-3.5 h-3.5 fill-[#F3B32A] text-[#8E5910]" />
                <span
                  data-testid="map-total-stars"
                  className="font-display text-xs font-extrabold text-[#432712] tabular-nums"
                >
                  {totalStarsEarned}/{maxStars}
                </span>
              </div>
              <div
                title={`${lang === 'tr' ? 'Bölüm ilerlemesi' : 'Level progress'}: %${gardenPct}`}
                aria-label={`${lang === 'tr' ? 'Bölüm ilerlemesi' : 'Level progress'}: %${gardenPct}`}
                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-[#EAF3EC] border-[2px] border-[#37784E] shadow-[0_2.5px_0_rgba(36,82,53,0.3)] shrink-0"
              >
                <Home className="w-3.5 h-3.5 text-[#37784E] shrink-0" />
                <span className="font-display text-[11.5px] font-extrabold text-[#245235] tabular-nums">
                  %{gardenPct}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenChallenges && (
                <button
                  type="button"
                  data-testid="map-challenges-btn"
                  aria-label={t.challengesBtn}
                  title={t.challengesBtn}
                  onClick={onOpenChallenges}
                  className="relative px-2.5 h-8 rounded-full bg-gradient-to-b from-[#FCE6A6] to-[#E9B546] border-[2px] border-[#8A5612] text-[#4E2C04] text-[11px] font-display font-black inline-flex items-center gap-1 cursor-pointer shadow-[0_2.5px_0_rgba(110,68,14,0.45)] active:translate-y-[1px]"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#7A4409]" />
                  {unclaimedChallengesCount > 0 && (
                    <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-[#C65848] border border-[#FFFDF8] text-[#FFFDF8] text-[9px] font-black flex items-center justify-center tabular-nums">
                      {unclaimedChallengesCount}
                    </span>
                  )}
                </button>
              )}
              {blueprintTokens > 0 && (
                <div className="ts-hud-pill px-2.5 h-8 rounded-full text-[11px] font-display font-extrabold text-[#663F0A] flex items-center gap-1 tabular-nums">
                  <Sparkles className="w-3 h-3 text-[#C28222] shrink-0" />
                  <span>{blueprintTokens}</span>
                </div>
              )}
              <button
                type="button"
                aria-label={t.cancel}
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-gradient-to-b from-[#FFFDF8] to-[#F1DEC2] hover:brightness-97 border-[2px] border-[#5C3D24] flex items-center justify-center cursor-pointer shadow-[0_2.5px_0_rgba(76,48,25,0.44)] active:translate-y-[1px]"
              >
                <X className="w-4 h-4 text-[#432712]" />
              </button>
            </div>
          </div>

          {/* Mode Toggle + Full-Width 4-Chapter Quick-Jump Rail (zero clipping at 360px & 390px) */}
          <div className="flex flex-col gap-1.5 mt-2">
            <div className="grid grid-cols-2 p-0.5 rounded-xl bg-[#7D5230] border-[1.5px] border-[#4F311A] shadow-[inset_0_1px_2px_rgba(38,20,8,0.28)]">
              <button
                type="button"
                data-testid="map-mode-normal"
                onClick={() => onChangeGameMode('normal')}
                className={`px-2 h-7 rounded-[9px] font-display text-[10.5px] font-extrabold cursor-pointer transition-colors ${
                  gameMode === 'normal'
                    ? 'bg-[#FFFDF8] text-[#432712] shadow-xs'
                    : 'text-[#F5E6D3] hover:text-white'
                }`}
              >
                {t.normalMode}
              </button>
              <button
                type="button"
                data-testid="map-mode-time"
                onClick={() => onChangeGameMode('time_attack')}
                className={`px-2 h-7 rounded-[9px] font-display text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  gameMode === 'time_attack'
                    ? 'bg-[#FFFDF8] text-[#2B5D8A] shadow-xs'
                    : 'text-[#F5E6D3] hover:text-white'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span>{t.timeAttackMode}</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {grouped.map(({ chapter, firstIdx }) => (
                <button
                  key={`jump-${chapter.id}`}
                  type="button"
                  data-testid={`map-jump-${chapter.levelRange[0]}`}
                  onClick={() => scrollToLevelIndex(firstIdx)}
                  className="h-6 px-1 rounded-lg bg-[#FFFDF8] hover:bg-[#F5E8D5] border-[1.5px] border-[#5C3D24]/70 text-[9.5px] font-display font-extrabold text-[#432712] tabular-nums flex items-center justify-center gap-1 cursor-pointer shadow-[0_1.5px_0_rgba(76,48,25,0.2)]"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: chapter.accentColor }}
                  />
                  <span>
                    {chapter.levelRange[0]}–{chapter.levelRange[1]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Isometric Garden Estate Canvas with Winding Cobblestone Path */}
        <div
          ref={scrollContainerRef}
          onScroll={(event) => {
            const { scrollTop, clientHeight } = event.currentTarget;
            setVisibleRange({ top: Math.max(0, scrollTop - 850), bottom: scrollTop + clientHeight + 850 });
          }}
          className="relative flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain select-none"
        >
          <div className="relative w-full mx-auto" style={{ height: `${totalHeight}px` }}>
            {/* Layered Illustrated Garden Terrain (feathered upright segments over lush meadow base) */}
            <div
              className="absolute inset-0 pointer-events-none overflow-hidden"
              style={{
                background:
                  'linear-gradient(180deg, #B3D88A 0%, #8FC369 25%, #7DB45B 55%, #91C66C 82%, #A6D47D 100%)',
              }}
            >
              {backdropTiles.map((tileIdx) => {
                const mask =
                  tileIdx === 0
                    ? 'linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 82%, rgba(0,0,0,0) 100%)'
                    : 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 16%, rgba(0,0,0,1) 84%, rgba(0,0,0,0) 100%)';
                return (
                  <img
                    key={tileIdx}
                    src={resolveAssetUrl(GARDEN_MAP_BACKDROP)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-[800px] object-cover object-center block -mt-6 first:mt-0"
                    style={{
                      transform: tileIdx % 2 === 1 ? 'scaleX(-1)' : undefined,
                      WebkitMaskImage: mask,
                      maskImage: mask,
                      contentVisibility: 'auto',
                      containIntrinsicSize: 'auto 800px',
                    }}
                  />
                );
              })}
              {/* Gentle sunlit grass wash so stepping stones and SVG path always pop crisply */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(246,248,236,0.16) 0%, rgba(232,240,216,0.10) 50%, rgba(242,236,218,0.18) 100%)',
                }}
              />
            </div>

            {/* Winding Cobblestone Path SVG */}
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${totalHeight}`}
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Soft ground shadow under stone road */}
              <path
                d={pathData}
                fill="none"
                stroke="rgba(64, 52, 34, 0.30)"
                strokeWidth="36"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Warm earth curb */}
              <path
                d={pathData}
                fill="none"
                stroke="#8B6F4E"
                strokeWidth="29"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Light cobblestone fill */}
              <path
                d={pathData}
                fill="none"
                stroke="#EFE0C6"
                strokeWidth="23"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Cobble texture dashes */}
              <path
                d={pathData}
                fill="none"
                stroke="#D8C29F"
                strokeWidth="16"
                strokeDasharray="6 14"
                strokeLinecap="round"
              />
            </svg>

            {/* Grand Summit Banner at Level 200 */}
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none"
              data-testid="map-summit-200"
            >
              <div className="px-3.5 py-1.5 rounded-full bg-gradient-to-b from-[#FFE6A3] to-[#E3A93A] border-[2px] border-[#784A12] shadow-[0_3px_0_rgba(92,58,14,0.38)] flex items-center gap-1.5 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5 text-[#66390A]" />
                <span className="font-display text-[11px] font-black text-[#4A2906] tracking-wide">
                  {lang === 'tr' ? `Zirve · Bölüm ${LEVELS.length}` : `Summit · Level ${LEVELS.length}`}
                </span>
              </div>
            </div>

            {/* Chapter Landmark Banners along the Garden Estate (1–200) */}
            {grouped.map(({ chapter, houseThumb, firstIdx, chapterStars, chapterMaxStars }) => {
              const coord = nodeCoords[firstIdx];
              if (!coord) return null;
              const bannerTop = Math.max(48, coord.y - 64);
              const alignRight = coord.xPct < 52;
              return (
                <div
                  key={`landmark-${chapter.id}`}
                  id={`chapter-${chapter.id}`}
                  className="absolute z-10 pointer-events-none"
                  style={{
                    top: `${bannerTop}px`,
                    left: alignRight ? 'auto' : '12px',
                    right: alignRight ? '12px' : 'auto',
                  }}
                >
                  <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-[#FFFDF8]/95 border-[2px] border-[#8A6848] shadow-[0_3px_0_rgba(68,51,37,0.3)] max-w-[190px]">
                    {houseThumb ? (
                      <img
                        src={houseThumb}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-xl object-cover border border-[#C9B7A0] shrink-0"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded-xl border border-[#5C3D24]/30 flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: chapter.accentColor }}
                      >
                        <Crown className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-display text-[10.5px] font-extrabold text-[#3A2F26] truncate leading-tight">
                        {chapter.name[lang]}
                      </div>
                      <div className="text-[9px] font-bold text-[#8A6128] flex items-center gap-1 tabular-nums">
                        <Star className="w-2.5 h-2.5 fill-[#F0B429] text-[#8F5910]" />
                        {chapterStars}/{chapterMaxStars} · {chapter.levelRange[0]}–{chapter.levelRange[1]}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Stepping-Stone Level Nodes (1–200) */}
            {LEVELS.map((def, idx) => {
              const coord = nodeCoords[idx];
              if (coord.y < visibleRange.top || coord.y > visibleRange.bottom) return null;
              const unlocked = idx <= highestLevelUnlocked;
              const completed = completedSet.has(def.id);
              const isCurrent = idx === currentLevelIndex;
              const stars = getLevelEarnedStars(levelStars, def.id);
              const best = levelBestScores[def.id] ?? 0;

              return (
                <div
                  key={def.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
                  style={{
                    left: `${coord.xPct}%`,
                    top: `${coord.y}px`,
                  }}
                >
                  {/* Active Pin + Play Pill */}
                  {isCurrent && unlocked && (
                    <div className="mb-1 flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3D7A55] border-[1.5px] border-[#FFFDF8] text-[#FFFDF8] text-[9px] font-display font-extrabold shadow-md whitespace-nowrap">
                      <MapPin className="w-2.5 h-2.5 fill-current" />
                      <span>{t.play}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!unlocked}
                    data-testid={`map-level-${def.id}`}
                    data-stars={stars}
                    data-completed={completed ? 'true' : 'false'}
                    data-unlocked={unlocked ? 'true' : 'false'}
                    aria-label={`${t.lvl} ${def.id}${def.isBoss ? ` (${t.bossStageBadge})` : def.isMiniBoss ? ` (${t.miniBossBadge})` : ''}`}
                    title={`${t.lvl} ${def.id}${def.archetype ? ` · ${t.archetypes[def.archetype]}` : ''}${best > 0 ? ` · ${t.best}: ${best}` : ''}`}
                    onClick={() => onSelectLevel(idx)}
                    className={`relative rounded-full font-display font-extrabold flex items-center justify-center transition-transform ${
                      def.isBoss ? 'w-16 h-16' : 'w-14 h-14'
                    } ${
                      !unlocked
                        ? def.isBoss
                          ? 'bg-gradient-to-b from-[#C7BA9E] to-[#98876A] border-[3px] border-[#6E5C3E] text-[#4E3F29] shadow-[0_4px_0_#4F422D] cursor-not-allowed opacity-92'
                          : 'bg-gradient-to-b from-[#D2CCC0] to-[#A79E90] border-[3px] border-[#787064] text-[#5C5449] shadow-[0_4px_0_#595249] cursor-not-allowed opacity-90'
                        : def.isBoss
                          ? 'bg-gradient-to-b from-[#FFF3AF] via-[#F2B233] to-[#C87612] border-[3.5px] border-[#FFFDF8] ring-[4.5px] ring-[#F5C542]/90 outline outline-[1.5px] outline-[#7D4608]/80 text-[#472402] shadow-[0_5px_0_#7F4406,0_10px_20px_rgba(74,42,8,0.42)] cursor-pointer hover:scale-105 active:translate-y-[2px]'
                          : isCurrent
                            ? 'bg-gradient-to-b from-[#FFE684] via-[#F7B928] to-[#D98218] border-[3px] border-[#FFF6CF] ring-4 ring-[#F5BA3B]/65 text-[#4A2703] shadow-[0_5px_0_#8E4D08,0_8px_16px_rgba(74,42,8,0.35)] cursor-pointer hover:scale-105 active:translate-y-[2px]'
                            : completed
                              ? 'bg-gradient-to-b from-[#FFF3C4] via-[#F6C84C] to-[#D79221] border-[3px] border-[#FFFDF8] text-[#4C2C07] shadow-[0_4px_0_#8F570C,0_5px_10px_rgba(68,42,10,0.26)] cursor-pointer hover:scale-105 active:translate-y-[2px]'
                              : def.isMiniBoss
                                ? 'bg-gradient-to-b from-[#F4EBFA] to-[#DEC9EE] border-[3px] border-[#8A63B0] text-[#4A2F66] shadow-[0_4px_0_#5E3D7D] cursor-pointer hover:scale-105 active:translate-y-[2px]'
                                : 'bg-gradient-to-b from-[#FFFDF8] to-[#EBD9BA] border-[3px] border-[#C9913B] text-[#4A3623] shadow-[0_4px_0_#8C5E1E] cursor-pointer hover:scale-105 active:translate-y-[2px]'
                    }`}
                  >
                    {/* Boss Crown Emblem */}
                    {def.isBoss && (
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#6B3B06] to-[#3B1F02] border-[1.5px] border-[#FFE592] text-[#FFD966] shadow-[0_2px_4px_rgba(45,24,4,0.45)] flex items-center">
                        <Crown className="w-3.5 h-3.5 fill-[#FFD966]" />
                      </span>
                    )}
                    {/* Mini-Boss Milestone Crest */}
                    {!def.isBoss && def.isMiniBoss && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#8A63B0] border border-[#FFFDF8] text-white shadow-sm flex items-center justify-center">
                        <Sparkles className="w-2.5 h-2.5" />
                      </span>
                    )}

                    {!unlocked ? (
                      <div className="flex flex-col items-center leading-none">
                        <Lock className="w-3.5 h-3.5 text-[#524A40] mb-0.5" />
                        <span className="text-[11px] font-extrabold tabular-nums">{def.id}</span>
                      </div>
                    ) : (
                      <span className="text-lg font-black tabular-nums drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
                        {def.id}
                      </span>
                    )}

                    {/* Completed Mode Badge */}
                    {completed && gameMode === 'normal' && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#369C57] border-[1.8px] border-[#FFFDF8] text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3 stroke-[3.2]" />
                      </span>
                    )}
                    {completed && gameMode === 'time_attack' && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#3C7EE3] border-[1.8px] border-[#FFFDF8] text-white flex items-center justify-center shadow-xs">
                        <Clock className="w-2.5 h-2.5 stroke-[2.8]" />
                      </span>
                    )}
                  </button>

                  {/* 1-3 Stars beneath unlocked/completed stepping stones */}
                  {unlocked && (
                    <div className="mt-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#3B2B1E]/65">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-2.5 h-2.5 ${
                            stars >= n
                              ? 'fill-[#FFD24C] text-[#FFEFA6]'
                              : 'fill-[#786554] text-[#9A8570]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Unified Warm Cream & Oak 5-Tab Navigation Dock */}
        <BottomNavBar
          ariaLabel={t.levelsMap}
          items={[
            {
              id: 'menu',
              label: t.homeMenu,
              icon: LayoutGrid,
              iconColorClass: 'text-[#6B4E37]',
              onClick: onGoMenu,
            },
            {
              id: 'home',
              label: t.myHome,
              icon: Home,
              iconColorClass: 'text-[#3B856E]',
              onClick: onOpenHome,
            },
            {
              id: 'map',
              label: t.mapNav,
              icon: MapIcon,
              iconColorClass: 'text-[#C47B34]',
              active: true,
              ariaCurrent: 'page',
              onClick: onClose,
            },
            {
              id: 'shop',
              label: t.shop,
              icon: ShoppingBag,
              iconColorClass: 'text-[#C65848]',
              badge: blueprintTokens,
              badgeVariant: 'terracotta',
              onClick: onOpenShop,
            },
            {
              id: 'settings',
              label: t.settings,
              icon: Settings,
              iconColorClass: 'text-[#6A503C]',
              onClick: onOpenSettings,
            },
          ]}
        />
      </div>
    </div>
  );
}
