import { CSSProperties, lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Clock,
  Crown,
  Globe,
  Grid3x3,
  Hammer,
  Home,
  Infinity as InfinityIcon,
  Leaf,
  Lightbulb,
  Link2,
  Lock,
  Map,
  Music,
  Paintbrush,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Shuffle,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GEM_META, getFurnitureById, getLevelTitle, getRoomById } from '../game/catalog';
import { BOOSTER_CONFIG, BOOSTER_SHOP_ORDER, isBoosterUnlocked } from '../game/economy';
import { formatStr, getT } from '../game/i18n';
import { gameAudio } from '../game/audio';
import { BUILD_ID, BUILD_TIMESTAMP, formatBuildTimestamp } from '../game/buildInfo';
import { getBossSignature } from '../game/bossMechanics';
import { getTimeAttackDuration } from '../game/matchEngine';
import {
  ActiveSessionMode,
  BoosterInventory,
  GameMode,
  Language,
  LevelDef,
  PersistedProgress,
} from '../game/types';
import { FurnitureArt } from './FurnitureArt';
import { getIntroAdvice } from '../game/introCoaching';

const FurnitureRewardPreview = lazy(() => import('./FurnitureRewardPreview').then((m) => ({ default: m.FurnitureRewardPreview })));
const SaveBackupControls = lazy(() => import('./SaveBackupControls').then((m) => ({ default: m.SaveBackupControls })));

const CONFETTI_COLORS = ['#479469', '#4A7BC7', '#DC9A2E', '#D1604D', '#8A63B0', '#398F8F'];

function ConfettiOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      {Array.from({ length: 28 }).map((_, i) => {
        const left = `${(i * 37) % 100}%`;
        const delay = `${((i * 0.17) % 1.4).toFixed(2)}s`;
        const dur = `${(2.1 + ((i * 0.23) % 1.2)).toFixed(2)}s`;
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        return (
          <span
            key={i}
            style={{
              left,
              top: '-16px',
              backgroundColor: color,
              ['--delay' as string]: delay,
              ['--dur' as string]: dur,
            }}
            className="absolute w-2.5 h-3.5 rounded-[2px] anim-confetti"
          />
        );
      })}
    </div>
  );
}

interface PreLevelBriefModalProps {
  lang: Language;
  gameMode: GameMode;
  level: LevelDef;
  bestScore: number;
  earnedStars: number;
  isReplay: boolean;
  boosters: BoosterInventory;
  onChangeGameMode: (mode: GameMode) => void;
  onStart: () => void;
  onClose: () => void;
}

export function PreLevelBriefModal({
  lang,
  gameMode,
  level,
  bestScore,
  earnedStars,
  isReplay,
  boosters,
  onChangeGameMode,
  onStart,
  onClose,
}: PreLevelBriefModalProps) {
  const t = getT(lang);
  const room = getRoomById(level.roomId);
  const hasChains = (level.chains?.length ?? 0) > 0 || (level.chainSpecs?.length ?? 0) > 0;
  const hasStones = (level.stones?.length ?? 0) > 0;
  const hasHoles = (level.holes?.length ?? 0) > 0;
  const hasConveyors = (level.conveyors?.length ?? 0) > 0;
  const hasFrost = (level.frost?.length ?? 0) > 0;
  const hasIvy = (level.ivy?.length ?? 0) > 0;
  const hasDelivery = (level.collectibles?.length ?? 0) > 0 || (level.deliveryCols?.length ?? 0) > 0;
  const timeAttackSec = getTimeAttackDuration(level);
  const difficulty = level.difficulty ?? 1;
  const bossSignature = getBossSignature(level);
  const introAdvice = gameMode === 'normal' ? getIntroAdvice(level.id, lang) : null;

  return (
    <div
      data-testid="brief-modal-backdrop"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#2E2219]/62 safe-modal-pad overflow-y-auto anim-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        data-testid="brief-modal"
        aria-label={formatStr(t.levelLabel, { lvl: level.id })}
        className="w-full max-w-[364px] max-h-full overflow-y-auto rounded-[28px] bg-[#FFFDF8] p-5 text-center casa-panel anim-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center flex-wrap gap-1.5">
            <span className="px-2.5 py-1 rounded-full bg-[#4A3A2D] text-[#FFFDF8] font-display text-xs font-extrabold tabular-nums">
              {formatStr(t.levelLabel, { lvl: level.id })}
            </span>
            {level.isBoss && (
              <span className="px-2.5 py-1 rounded-full bg-gradient-to-b from-[#FFE69D] to-[#E5A732] border border-[#8F5A12] text-[#4E2C04] font-display text-[10px] font-black inline-flex items-center gap-1">
                <Crown className="w-3 h-3" />
                {t.bossStageBadge}
              </span>
            )}
            {!level.isBoss && level.isMiniBoss && (
              <span className="px-2 py-1 rounded-full bg-[#E8DDF5] border border-[#9E84C2] text-[#4F3275] font-display text-[10px] font-black inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {t.miniBossBadge}
              </span>
            )}
          </div>
          <button
            type="button"
            data-testid="brief-close-btn"
            aria-label={t.cancel}
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EFE6D8] hover:bg-[#E2D4C0] text-[#4C3C2F] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 className="font-display text-2xl font-extrabold text-[#3A2F26] leading-tight">
          {getLevelTitle(level, lang)}
        </h2>
        <p className="text-xs font-semibold text-[#7A6756] mt-0.5 tabular-nums">
          {room.name[lang]} · {level.rows}×{level.cols} · {level.numColors} {t.colors} ·{' '}
          {gameMode === 'time_attack'
            ? `${timeAttackSec} ${t.secondsShort}`
            : `${level.moves} ${t.moves}`}
        </p>

        {/* Archetype + Difficulty Pips */}
        <div className="mt-2 flex items-center justify-center gap-2">
          {level.archetype && (
            <span className="px-2 py-0.5 rounded-full bg-[#EAF3EC] border border-[#82AF90] text-[#2A5A3C] font-display text-[10px] font-extrabold">
              {t.archetypes[level.archetype]}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5EFE4] border border-[#DED1BE]">
            {[1, 2, 3, 4, 5].map((pip) => (
              <span
                key={pip}
                className={`w-1.5 h-1.5 rounded-full ${
                  pip <= difficulty ? 'bg-[#C97C36]' : 'bg-[#D9CCB8]'
                }`}
              />
            ))}
          </span>
        </div>

        {/* Classic vs Time Attack Switcher inside Brief */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#EFE6D8] border border-[#D4C3AD] mt-2.5">
          <button
            type="button"
            onClick={() => onChangeGameMode('normal')}
            className={`h-8 rounded-xl font-display text-[11px] font-extrabold cursor-pointer transition-all ${
              gameMode === 'normal'
                ? 'bg-[#FFFDF8] text-[#3A2F26] shadow-xs'
                : 'text-[#6E5B49] hover:text-[#3A2F26]'
            }`}
          >
            {t.normalMode} ({level.moves})
          </button>
          <button
            type="button"
            onClick={() => onChangeGameMode('time_attack')}
            className={`h-8 rounded-xl font-display text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-all ${
              gameMode === 'time_attack'
                ? 'bg-[#3C7EE3] text-[#FFFDF8] shadow-xs'
                : 'text-[#6E5B49] hover:text-[#3A2F26]'
            }`}
          >
            <Clock className="w-3 h-3" />
            {t.timeAttackMode} ({timeAttackSec}
            {t.secondsShort})
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 my-3">
          {[0, 1, 2].map((i) => {
            const lit = earnedStars >= i + 1;
            return (
              <div
                key={i}
                className={`py-1.5 px-1 rounded-xl border-[2px] flex flex-col items-center ${
                  lit ? 'bg-[#FCF2DC] border-[#D99F42]' : 'bg-[#F5EFE4] border-[#DED1BE]'
                }`}
              >
                <Star
                  className={`w-5 h-5 ${
                    lit ? 'fill-[#E5AA3C] text-[#7F5414]' : 'fill-[#E2D8C9] text-[#B8A793]'
                  }`}
                />
                <span className="text-[11px] font-display font-extrabold text-[#3A2F26] tabular-nums mt-0.5">
                  {level.starThresholds[i]}
                </span>
              </div>
            );
          })}
        </div>

        {introAdvice && <details className="mb-3 rounded-xl border border-[#b8cdb6] bg-[#eaf3ec] p-2 text-left text-xs text-[#2a5a3c]">
          <summary className="cursor-pointer font-extrabold">{lang === 'tr' ? 'Bölüm ipucu' : 'Level tip'}</summary>
          <p className="mt-1">{introAdvice}</p>
        </details>}

        {bestScore > 0 && (
          <p className="text-[11px] font-bold text-[#3D7A55] mb-2 tabular-nums">
            {t.best}: {bestScore} {t.pts}
          </p>
        )}

        <div className="rounded-2xl bg-[#F5EFE4] border-[2px] border-[#DED1BE] p-3 mb-3 text-left">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A6756] mb-2">
            {t.targets}
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <div className="px-2.5 py-1.5 rounded-xl bg-[#EAF3EC] border-[1.5px] border-[#82AF90] text-[11px] font-extrabold text-[#2A5A3C] tabular-nums">
              {t.target}: {level.starThresholds[0]} {t.pts}
            </div>
            {(level.objectives ?? []).map((obj, idx) => {
              if (obj.kind === 'score' || obj.kind === 'crates') return null;
              if (obj.kind === 'frost') {
                return (
                  <div
                    key={`obj-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#E4F0F8] border-[1.5px] border-[#8BB8D6] text-[10.5px] font-extrabold text-[#215273] tabular-nums"
                  >
                    <Snowflake className="w-3 h-3" />
                    {t.objFrost}: {obj.target}
                  </div>
                );
              }
              if (obj.kind === 'ivy') {
                return (
                  <div
                    key={`obj-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#E5F2E0] border-[1.5px] border-[#78A866] text-[10.5px] font-extrabold text-[#2F5E24] tabular-nums"
                  >
                    <Leaf className="w-3 h-3" />
                    {t.objIvy}: {obj.target}
                  </div>
                );
              }
              if (obj.kind === 'deliver') {
                return (
                  <div
                    key={`obj-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#FCF2DC] border-[1.5px] border-[#D49F4F] text-[10.5px] font-extrabold text-[#7D4F12] tabular-nums"
                  >
                    {t.objDeliver}: {obj.target}
                  </div>
                );
              }
              if (obj.kind === 'stones') {
                return (
                  <div
                    key={`obj-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#EDE6DA] border-[1.5px] border-[#B9A792] text-[10.5px] font-extrabold text-[#4E3E2E] tabular-nums"
                  >
                    <Shield className="w-3 h-3" />
                    {t.objStones}: {obj.target}
                  </div>
                );
              }
              if (obj.kind === 'chains') {
                return (
                  <div
                    key={`obj-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#E8DEC9] border-[1.5px] border-[#B8A182] text-[10.5px] font-extrabold text-[#4C3C2F] tabular-nums"
                  >
                    <Link2 className="w-3 h-3" />
                    {t.objChains}: {obj.target}
                  </div>
                );
              }
              if (obj.kind === 'special') {
                return (
                  <div
                    key={`obj-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#F9EAE4] border-[1.5px] border-[#D68B78] text-[10.5px] font-extrabold text-[#7E3222] tabular-nums"
                  >
                    <Sparkles className="w-3 h-3" />
                    {t.objSpecial}: {obj.target}
                  </div>
                );
              }
              if (obj.kind === 'color' && obj.color) {
                const meta = GEM_META[obj.color];
                return (
                  <div
                    key={`obj-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[#FFFDF8] border-[1.5px] border-[#D4C3AD] text-[10.5px] font-extrabold text-[#3A2F26] tabular-nums"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    {lang === 'tr' ? meta.labelTr : meta.label}: {obj.target}
                  </div>
                );
              }
              return null;
            })}
            {level.crates.map((c, idx) => {
              const furn = getFurnitureById(c.furnitureId);
              if (!furn) return null;
              const isBonusChest = gameMode === 'time_attack' || isReplay;
              return (
                <div
                  key={`${c.furnitureId}-${idx}`}
                  className="flex items-center gap-1.5 pr-2.5 pl-1 py-1 rounded-xl bg-[#FCF2DC] border-[1.5px] border-[#D49F4F]"
                >
                  <div className="w-7 h-7 flex items-center justify-center">
                    {isBonusChest ? (
                      <Star className="w-5 h-5 fill-[#E5AA3C] text-[#7F5414]" />
                    ) : (
                      <FurnitureArt kind={furn.kind} style={furn.styles[0]} />
                    )}
                  </div>
                  <div className="leading-none">
                    <div className="text-[10px] font-bold text-[#3A2F26]">
                      {gameMode === 'time_attack'
                        ? t.timeAttackChestLabel
                        : isReplay
                          ? t.tokens
                          : furn.name[lang]}
                    </div>
                    <div className="text-[9px] font-bold text-[#946218] tabular-nums">
                      {c.hp}× {t.hitLabel}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center flex-wrap gap-1.5 mt-2.5 pt-2 border-t border-[#DED1BE] text-[10px] font-bold text-[#635141]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8DEC9] text-[#4C3C2F]">
              <Grid3x3 className="w-3 h-3" /> {t.shapes[level.shape]}
            </span>
            {hasConveyors && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#DEECEE] text-[#2F636B]">
                <ArrowLeftRight className="w-3 h-3" /> {t.conveyor}
              </span>
            )}
            {hasChains && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8DEC9] text-[#4C3C2F]">
                <Link2 className="w-3 h-3" /> {t.chains}
              </span>
            )}
            {hasStones && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8DEC9] text-[#4C3C2F]">
                <Shield className="w-3 h-3" /> {t.stones}
              </span>
            )}
            {hasFrost && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E4F0F8] text-[#215273]">
                <Snowflake className="w-3 h-3" /> {t.frostLabel}
              </span>
            )}
            {hasIvy && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E5F2E0] text-[#2F5E24]">
                <Leaf className="w-3 h-3" /> {t.ivyLabel}
              </span>
            )}
            {hasDelivery && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FCF2DC] text-[#7D4F12]">
                {t.deliveryLabel}
              </span>
            )}
            {hasHoles && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8DEC9] text-[#4C3C2F]">
                {t.cutout}
              </span>
            )}
          </div>
        </div>

        {bossSignature && (
          <div
            data-testid="brief-boss-signature"
            className="mb-3 rounded-2xl border-[1.8px] px-3 py-2 text-left flex items-start gap-2"
            style={{
              backgroundColor: `${bossSignature.accentColor}16`,
              borderColor: `${bossSignature.accentColor}88`,
            }}
          >
            <Crown
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: bossSignature.accentColor }}
            />
            <div className="min-w-0">
              <div
                className="font-display text-[11px] font-black leading-tight"
                style={{ color: bossSignature.accentColor }}
              >
                {bossSignature.title[lang]} · {formatStr(t.bossPulseBadge, { n: bossSignature.everyNTurns })}
              </div>
              <p className="text-[10.5px] font-semibold text-[#4E3C2C] leading-snug mt-0.5">
                {bossSignature.description[lang]}
              </p>
            </div>
          </div>
        )}

        {level.tutorialTip && (
          <div className="mb-3 rounded-2xl bg-[#EAF3EC] border-[1.5px] border-[#82AF90] px-3 py-2 text-left flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-[#2A5A3C] shrink-0 mt-0.5" />
            <p className="text-[11px] font-bold text-[#244E34] leading-snug">
              {level.tutorialTip[lang]}
            </p>
          </div>
        )}

        <div className="grid grid-cols-4 gap-1.5 mb-4">
          <div className="py-1.5 px-1 rounded-xl bg-[#EFE6D8] text-[10px] font-bold text-[#524133] flex items-center justify-center gap-1 tabular-nums">
            <Hammer className="w-3 h-3 text-[#A86F24]" /> {boosters.hammer}
          </div>
          <div className="py-1.5 px-1 rounded-xl bg-[#EFE6D8] text-[10px] font-bold text-[#524133] flex items-center justify-center gap-1 tabular-nums">
            <Paintbrush className="w-3 h-3 text-[#8E43BD]" /> {boosters.paintbrush}
          </div>
          <div className="py-1.5 px-1 rounded-xl bg-[#EFE6D8] text-[10px] font-bold text-[#524133] flex items-center justify-center gap-1 tabular-nums">
            <Plus className="w-3 h-3 text-[#3D7A55]" />
            {gameMode === 'time_attack' ? `10${t.secondsShort}` : '5'} ({boosters.extraMoves})
          </div>
          <div className="py-1.5 px-1 rounded-xl bg-[#EFE6D8] text-[10px] font-bold text-[#524133] flex items-center justify-center gap-1 tabular-nums">
            <Shuffle className="w-3 h-3 text-[#4A7BC7]" /> {boosters.shuffle}
          </div>
        </div>

        <button
          type="button"
          data-start="true"
          data-testid="brief-play-btn"
          onClick={onStart}
          className="w-full h-12 px-5 rounded-[18px] text-[#FFFDF8] font-display text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer casa-btn-sage"
        >
          <Play className="w-4 h-4 fill-[#FFFDF8]" />
          {isReplay ? t.replayLevel : t.startLevel}
        </button>
      </div>
    </div>
  );
}

interface LevelWinModalProps {
  lang: Language;
  gameMode: GameMode;
  sessionMode?: ActiveSessionMode;
  customTitle?: string;
  bonusTokensGranted?: number;
  hasNextWeeklyStage?: boolean;
  onNextWeeklyStage?: () => void;
  onBackToHub?: () => void;
  level: LevelDef;
  score: number;
  starsEarned: number;
  bestScore: number;
  movesLeft: number;
  timeLeft: number;
  tokensGained: number;
  discoveredFurnitureIds: string[];
  earnedAssetIds?: string[];
  onPlaceAsset?: (id: string) => void;
  hasMoreLevels: boolean;
  onDecorate: () => void;
  onReplay: () => void;
  onOpenMap: () => void;
  onNextLevel: () => void;
}

export function LevelWinModal({
  lang,
  gameMode,
  sessionMode,
  customTitle,
  bonusTokensGranted = 0,
  hasNextWeeklyStage = false,
  onNextWeeklyStage,
  onBackToHub,
  level,
  score,
  starsEarned,
  bestScore,
  movesLeft,
  timeLeft,
  tokensGained,
  discoveredFurnitureIds,
  earnedAssetIds = [],
  onPlaceAsset,
  hasMoreLevels,
  onDecorate,
  onReplay,
  onOpenMap,
  onNextLevel,
}: LevelWinModalProps) {
  const t = getT(lang);
  const [revealedStars, setRevealedStars] = useState(0);
  const effectiveMode: ActiveSessionMode = sessionMode ?? gameMode;
  const isChallengeMode =
    effectiveMode === 'daily' || effectiveMode === 'weekly' || effectiveMode === 'bonus';
  const totalBonusTokens = tokensGained + bonusTokensGranted;

  useEffect(() => {
    const timers: number[] = [];
    for (let i = 1; i <= starsEarned; i++) {
      timers.push(window.setTimeout(() => setRevealedStars(i), 200 * i));
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [starsEarned]);

  const uniqueFurniture = Array.from(new Set(discoveredFurnitureIds))
    .map((id) => getFurnitureById(id))
    .filter((f): f is NonNullable<ReturnType<typeof getFurnitureById>> => Boolean(f));

  return (
    <div
      data-testid="win-modal-backdrop"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#2E2219]/62 safe-modal-pad overflow-y-auto anim-backdrop-in"
    >
      <div
        role="dialog"
        data-testid="win-modal"
        aria-label={customTitle ?? formatStr(t.levelCleared, { lvl: level.id })}
        className="relative overflow-x-clip overflow-y-auto w-full max-w-[354px] max-h-full rounded-[28px] bg-[#FFFDF8] p-5 sm:p-6 text-center casa-panel anim-modal-pop"
      >
        <ConfettiOverlay />
        <div className="relative z-10">
          <div className="flex items-center justify-center gap-2 mb-3">
            {[1, 2, 3].map((n) => {
              const show = revealedStars >= n;
              return (
                <div
                  key={n}
                  className={`${n === 2 ? '-translate-y-2 scale-110' : ''} ${
                    show ? 'anim-star-pop' : ''
                  }`}
                >
                  <Star
                    className={`w-10 h-10 drop-shadow-sm ${
                      show ? 'fill-[#E5AA3C] text-[#7F5414]' : 'fill-[#E3D9CB] text-[#B8A793]'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <h2 className="font-display text-2xl font-extrabold text-[#3A2F26]">
            {customTitle ??
              (starsEarned >= 3 ? t.perfectWin : formatStr(t.levelCleared, { lvl: level.id }))}
          </h2>
          <p className="text-xs font-semibold text-[#75614F] mt-1">
            {isChallengeMode
              ? totalBonusTokens > 0
                ? formatStr(t.tokensEarned, { n: totalBonusTokens })
                : t.challengeHubTitle
              : effectiveMode === 'time_attack'
                ? totalBonusTokens > 0
                  ? `${formatStr(t.tokensEarned, { n: totalBonusTokens })} · ${t.timeAttackWinHint}`
                  : t.timeAttackWinHint
                : totalBonusTokens > 0
                  ? formatStr(t.tokensEarned, { n: totalBonusTokens })
                  : uniqueFurniture.length > 0
                    ? t.blueprintsUnlocked
                    : formatStr(t.levelCleared, { lvl: level.id })}
          </p>
          {!isChallengeMode && starsEarned >= 3 && (
            <p className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FCF2DC] border border-[#D49F4F] text-[10px] font-extrabold text-[#7D4F12]">
              <Sparkles className="w-3 h-3" />
              {t.threeStarBonusHint}
            </p>
          )}

          {/* Discovered furniture badges (Normal mode only) */}
          {effectiveMode === 'normal' && earnedAssetIds.length > 0 && onPlaceAsset && (
            <section className="mt-3 space-y-2" aria-label={lang === 'tr' ? 'Yeni mobilyalar' : 'New furniture'}>
              <h3 className="text-sm font-extrabold text-[#49321e]">{lang === 'tr' ? 'Yeni mobilyaların' : 'Your new furniture'}</h3>
              <Suspense fallback={<p className="text-xs">{lang === 'tr' ? 'Mobilyalar yükleniyor…' : 'Loading furniture…'}</p>}>
                {earnedAssetIds.map((id) => <FurnitureRewardPreview key={id} assetId={id} lang={lang} onPlace={onPlaceAsset} />)}
              </Suspense>
            </section>
          )}
          {effectiveMode === 'normal' && uniqueFurniture.length > 0 && (
            <div className="flex items-center justify-center flex-wrap gap-2 mt-3">
              {uniqueFurniture.map((furn) => (
                <div
                  key={furn.id}
                  className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-2xl bg-[#FCF2DC] border-[1.5px] border-[#D49F4F] shadow-xs"
                >
                  <div className="w-7 h-7 shrink-0">
                    <FurnitureArt kind={furn.kind} style={furn.styles[0]} />
                  </div>
                  <span className="text-[10px] font-display font-extrabold text-[#4D3414]">
                    {furn.name[lang]}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-center gap-4 py-3 my-4 rounded-2xl bg-[#F5EFE4] border-[2px] border-[#DED1BE]">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7A6756] font-extrabold">
                {t.score}
              </div>
              <div className="font-display text-xl font-extrabold text-[#3A2F26] tabular-nums">
                {score}
              </div>
            </div>
            <div className="w-px h-8 bg-[#D5C6B2]" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7A6756] font-extrabold">
                {t.best}
              </div>
              <div className="font-display text-xl font-extrabold text-[#B57B20] tabular-nums">
                {bestScore}
              </div>
            </div>
            <div className="w-px h-8 bg-[#D5C6B2]" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7A6756] font-extrabold">
                {effectiveMode === 'time_attack' ? t.bonusTimeLeft : t.bonusMoves}
              </div>
              <div className="font-display text-xl font-extrabold text-[#3D7A55] tabular-nums">
                {effectiveMode === 'time_attack' ? `+${timeLeft}${t.secondsShort}` : `+${movesLeft}`}
              </div>
            </div>
          </div>

          {isChallengeMode ? (
            <div className="flex flex-col gap-2">
              {hasNextWeeklyStage && onNextWeeklyStage && (
                <button
                  type="button"
                  data-start="true"
                  data-testid="win-next-weekly-btn"
                  onClick={onNextWeeklyStage}
                  className="w-full h-12 px-4 rounded-[18px] text-[#FFFDF8] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer casa-btn-sage"
                >
                  {t.nextLevel}
                  <ArrowRight className="w-4 h-4 stroke-[2.8]" />
                </button>
              )}
              <button
                type="button"
                data-start={!hasNextWeeklyStage ? 'true' : undefined}
                data-testid="win-hub-btn"
                onClick={onBackToHub ?? onOpenMap}
                className={`w-full h-11 px-4 rounded-[16px] font-display font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer ${
                  hasNextWeeklyStage
                    ? 'casa-btn-cream text-[#3A2F26]'
                    : 'casa-btn-sage text-[#FFFDF8]'
                }`}
              >
                <Trophy className="w-4 h-4" />
                {t.challengesBtn}
              </button>
              <button
                type="button"
                data-testid="win-replay-btn"
                onClick={onReplay}
                className="w-full h-9 px-3 rounded-[14px] bg-[#EFE6D8] hover:bg-[#E2D4C0] text-[#594638] font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.replay}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {hasMoreLevels && (
                <button
                  type="button"
                  data-start="true"
                  data-testid="win-next-btn"
                  onClick={onNextLevel}
                  className="w-full h-12 px-4 rounded-[18px] text-[#FFFDF8] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer casa-btn-sage"
                >
                  {t.nextLevel}
                  <ArrowRight className="w-4 h-4 stroke-[2.8]" />
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="win-replay-btn"
                  onClick={onReplay}
                  className="h-11 px-3 rounded-[16px] text-[#3A2F26] font-display font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer casa-btn-cream"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t.replay}
                </button>
                <button
                  type="button"
                  data-testid="win-home-btn"
                  onClick={onDecorate}
                  className="h-11 px-3 rounded-[16px] text-[#493012] font-display font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer casa-btn-honey"
                >
                  <Home className="w-4 h-4" />
                  {t.myHome}
                </button>
              </div>
              <button
                type="button"
                data-testid="win-map-btn"
                onClick={onOpenMap}
                className="w-full h-9 px-3 rounded-[14px] bg-[#EFE6D8] hover:bg-[#E2D4C0] text-[#594638] font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Map className="w-3.5 h-3.5" />
                {t.levelsMap}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface OutOfMovesModalProps {
  lang: Language;
  gameMode: GameMode;
  sessionMode?: ActiveSessionMode;
  objectiveHint?: string;
  onOpenChallenges?: () => void;
  level: LevelDef;
  foundCount: number;
  totalCount: number;
  score: number;
  extraMovesCount: number;
  onUseExtraMoves: () => void;
  onRetry: () => void;
  onOpenMap: () => void;
}

export function OutOfMovesModal({
  lang,
  gameMode,
  sessionMode,
  objectiveHint,
  onOpenChallenges,
  level,
  foundCount,
  totalCount,
  score,
  extraMovesCount,
  onUseExtraMoves,
  onRetry,
  onOpenMap,
}: OutOfMovesModalProps) {
  const t = getT(lang);
  const effectiveMode: ActiveSessionMode = sessionMode ?? gameMode;
  const isTimeMode = effectiveMode === 'time_attack';
  const isChallengeMode =
    effectiveMode === 'daily' || effectiveMode === 'weekly' || effectiveMode === 'bonus';
  const metScoreButNotObjectives = score >= level.starThresholds[0];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#2E2219]/58 safe-modal-pad overflow-y-auto anim-backdrop-in">
      <div
        role="dialog"
        aria-label={isTimeMode ? t.timeUp : t.outOfMoves}
        className="w-full max-w-[336px] max-h-full overflow-y-auto rounded-[28px] bg-[#FFFDF8] p-5 sm:p-6 text-center casa-panel anim-modal-pop"
      >
        <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-[#CC5E4B] border-[2px] border-[#6B281E] text-white flex items-center justify-center shadow-[0_4px_0_#5E2219]">
          {isTimeMode ? <Clock className="w-7 h-7" /> : <RotateCcw className="w-7 h-7" />}
        </div>
        <h2 className="font-display text-2xl font-extrabold text-[#3A2F26]">
          {isTimeMode ? t.timeUp : t.outOfMoves}
        </h2>
        <p className="text-xs font-semibold text-[#75614F] mt-1">
          {objectiveHint ??
            (metScoreButNotObjectives
              ? formatStr(t.objectivesIncompleteHint, { score: level.starThresholds[0] })
              : formatStr(t.soClose, { lvl: level.id, score: level.starThresholds[0] }))}
        </p>

        <div className="flex items-center justify-center gap-6 py-3 my-4 rounded-2xl bg-[#F5EFE4] border-[2px] border-[#DED1BE]">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#7A6756] font-extrabold">
              {t.score}
            </div>
            <div className="font-display text-lg font-extrabold text-[#3A2F26] tabular-nums">
              {score} / {level.starThresholds[0]}
            </div>
          </div>
          {totalCount > 0 && (
            <>
              <div className="w-px h-8 bg-[#D5C6B2]" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#7A6756] font-extrabold">
                  {t.crates}
                </div>
                <div className="font-display text-lg font-extrabold text-[#B57B20] tabular-nums">
                  {foundCount}/{totalCount}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {extraMovesCount > 0 && (
            <button
              type="button"
              onClick={onUseExtraMoves}
              className="w-full h-12 px-4 rounded-[18px] text-[#493012] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer casa-btn-honey"
            >
              <Sparkles className="w-4 h-4" />
              {isTimeMode ? t.extraTime : t.extraMoves} ({extraMovesCount})
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="w-full h-11 px-4 rounded-[16px] bg-[#4A3A2D] hover:bg-[#3A2D22] text-[#FFFDF8] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer casa-btn"
          >
            <RotateCcw className="w-4 h-4" />
            {t.retryLevel}
          </button>
          <button
            type="button"
            onClick={isChallengeMode && onOpenChallenges ? onOpenChallenges : onOpenMap}
            className="w-full h-10 px-4 rounded-[14px] bg-[#EFE6D8] hover:bg-[#E2D4C0] text-[#594638] font-display font-bold text-xs cursor-pointer"
          >
            {isChallengeMode ? t.challengesBtn : t.backToMap}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ShopModalProps {
  lang: Language;
  tokens: number;
  boosters: BoosterInventory;
  highestReachedLevel: number;
  onBuyBooster: (booster: keyof BoosterInventory) => void;
  onClose: () => void;
}

const SHOP_VISUALS: Record<
  keyof BoosterInventory,
  { icon: typeof Hammer; bg: string }
> = {
  hammer: { icon: Hammer, bg: 'from-[#F8CE7B] to-[#D68B27]' },
  paintbrush: { icon: Paintbrush, bg: 'from-[#C884F4] to-[#8738C4]' },
  shuffle: { icon: Shuffle, bg: 'from-[#72B7FF] to-[#2F75DF]' },
  extraMoves: { icon: Plus, bg: 'from-[#76C88C] to-[#3B8254]' },
};

export function ShopModal({
  lang,
  tokens,
  boosters,
  highestReachedLevel,
  onBuyBooster,
  onClose,
}: ShopModalProps) {
  const t = getT(lang);

  const labelByKey: Record<keyof BoosterInventory, string> = {
    hammer: t.hammer,
    paintbrush: t.paintbrush,
    shuffle: t.shuffle,
    extraMoves: `${t.extraMoves} / ${t.extraTime}`,
  };

  const items = BOOSTER_SHOP_ORDER.map((key) => {
    const cfg = BOOSTER_CONFIG[key];
    const visual = SHOP_VISUALS[key];
    return {
      key,
      label: labelByKey[key],
      cost: cfg.cost,
      unlockLevel: cfg.unlockLevel,
      unlocked: isBoosterUnlocked(key, highestReachedLevel),
      count: boosters[key],
      icon: visual.icon,
      bg: visual.bg,
    };
  });

  return (
    <div
      data-testid="shop-modal-backdrop"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#2E2219]/62 safe-modal-pad overflow-y-auto anim-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        data-testid="shop-modal"
        aria-label={t.shop}
        className="w-full max-w-[354px] max-h-full overflow-y-auto rounded-[28px] bg-[#FFFDF8] p-5 casa-panel anim-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#72B7FF] to-[#2F75DF] border-[2px] border-[#1F4F9E] text-white flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#3A2F26] leading-tight">
                {t.shop}
              </h2>
              <p className="text-[11px] font-semibold text-[#75614F]">{t.shopSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label={t.cancel}
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EFE6D8] hover:bg-[#E2D4C0] text-[#4C3C2F] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="my-3 px-3 py-2 rounded-2xl bg-[#FCF2DC] border-[1.8px] border-[#D99F42] flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#6E4916]">{t.tokens}</span>
          <span
            data-testid="shop-token-balance"
            className="font-display text-lg font-black text-[#8A5410] tabular-nums"
          >
            {tokens}
          </span>
        </div>

        <div className="space-y-2 mb-3">
          {items.map((item) => {
            const Icon = item.icon;
            const affordable = tokens >= item.cost;
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border-[1.8px] ${
                  item.unlocked
                    ? 'bg-[#F5EFE4] border-[#DED1BE]'
                    : 'bg-[#EDE6DA] border-[#CFC1AF] opacity-85'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-b ${item.bg} border-[2px] border-white/80 shadow-xs text-white flex items-center justify-center shrink-0 ${
                      item.unlocked ? '' : 'grayscale opacity-75'
                    }`}
                  >
                    {item.unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs font-extrabold text-[#3A2F26] truncate">
                      {item.label}
                    </div>
                    <div className="text-[10px] font-bold text-[#75614F] tabular-nums">
                      ×{item.count}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid={`shop-buy-${item.key}`}
                  disabled={!item.unlocked}
                  onClick={() => onBuyBooster(item.key)}
                  className={`h-9 px-3 rounded-xl font-display text-xs font-extrabold shrink-0 transition-all tabular-nums ${
                    !item.unlocked
                      ? 'bg-[#DDD2C2] border border-[#BCA993] text-[#73614F] cursor-not-allowed'
                      : affordable
                        ? 'casa-btn-sage text-[#FFFDF8] cursor-pointer'
                        : 'bg-[#E2D6C3] border border-[#BDA992] text-[#7D6A58] opacity-80 cursor-pointer'
                  }`}
                >
                  {item.unlocked
                    ? `${t.buy} · ${item.cost}`
                    : formatStr(t.unlockAtLevel, { lvl: item.unlockLevel })}
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-center text-[11px] font-semibold text-[#7A6756]">{t.earnTokensHint}</p>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  lang: Language;
  progress: PersistedProgress;
  musicVolume: number;
  sfxVolume: number;
  highScore: number;
  levelNumber: number;
  blueprintTokens: number;
  onToggleLanguage: () => void;
  onChangeSfxVolume: (volume: number) => void;
  onChangeMusicVolume: (volume: number) => void;
  onGoMenu: () => void;
  onOpenMechanicGuide?: () => void;
  onResetProgress: () => { ok: boolean; errorMessage?: string } | void;
  onClose: () => void;
}

export function SettingsModal({
  lang,
  progress,
  musicVolume,
  sfxVolume,
  highScore,
  levelNumber,
  blueprintTokens,
  onToggleLanguage,
  onChangeSfxVolume,
  onChangeMusicVolume,
  onGoMenu,
  onOpenMechanicGuide,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const t = getT(lang);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const lastSfxRef = useRef(sfxVolume > 0 ? sfxVolume : 100);
  const lastMusicRef = useRef(musicVolume > 0 ? musicVolume : 100);

  useEffect(() => {
    if (sfxVolume > 0) lastSfxRef.current = sfxVolume;
  }, [sfxVolume]);

  useEffect(() => {
    if (musicVolume > 0) lastMusicRef.current = musicVolume;
  }, [musicVolume]);

  const sfxMuted = sfxVolume <= 0;
  const musicMuted = musicVolume <= 0;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#2E2219]/58 safe-modal-pad overflow-y-auto anim-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t.settings}
        className="w-full max-w-[340px] max-h-full flex flex-col overflow-hidden rounded-[28px] bg-[#FFFDF8] casa-panel anim-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 pt-4 pb-3.5 bg-gradient-to-b from-[#FFFDF8] to-[#F5E8D4] border-b-[2px] border-[#DFCBB0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-b from-[#A07855] to-[#6F4B2B] border-[2px] border-[#4A301A] text-[#FFFDF8] flex items-center justify-center shrink-0 shadow-[0_2.5px_0_#3E2714]">
              <Settings className="w-4.5 h-4.5" />
            </div>
            <h2 className="font-display text-lg font-extrabold text-[#3A2F26] leading-tight truncate">
              {t.settings}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="w-9 h-9 rounded-full bg-[#EFE6D8] hover:bg-[#E2D4C0] border border-[#D4C0A5] text-[#4C3C2F] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto overscroll-y-contain">
          <div className="grid grid-cols-3 gap-2 mb-3.5 text-center">
            <div className="p-2 rounded-2xl bg-[#F5EFE4] border-[1.5px] border-[#D9C7AE] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              <div className="text-[10px] font-bold text-[#7A6756] uppercase tracking-wide">
                {t.lvl}
              </div>
              <div className="font-display font-black text-base text-[#3A2F26] tabular-nums">
                {levelNumber}
              </div>
            </div>
            <div className="p-2 rounded-2xl bg-[#FCF4E2] border-[1.5px] border-[#DCBE82] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              <div className="text-[10px] font-bold text-[#8A6224] uppercase tracking-wide">
                {t.best}
              </div>
              <div className="font-display font-black text-base text-[#A16B16] tabular-nums">
                {highScore}
              </div>
            </div>
            <div className="p-2 rounded-2xl bg-[#EAF3EC] border-[1.5px] border-[#96BE9F] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              <div className="text-[10px] font-bold text-[#356B47] uppercase tracking-wide">
                {t.tokens}
              </div>
              <div className="font-display font-black text-base text-[#27603B] tabular-nums">
                {blueprintTokens}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="settings-lang-btn"
            onClick={onToggleLanguage}
            className="w-full h-12 px-3.5 rounded-2xl bg-[#F5EFE4] hover:bg-[#EBE0CE] border-[1.5px] border-[#D6C6B0] text-[#3A2F26] font-bold text-sm flex items-center justify-between mb-2 cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-[#3D7A55]" />
              <span>{t.language}</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#FFFDF8] border border-[#C8B296] font-display text-xs font-extrabold text-[#432712]">
              {lang === 'tr' ? 'Türkçe (TR)' : 'English (EN)'}
            </span>
          </button>

          <div
            className={`w-full px-3.5 pt-2.5 pb-2 rounded-2xl border-[1.5px] mb-2 transition-colors ${
              sfxMuted
                ? 'bg-[#EFE8DC] border-[#D0C0AA]'
                : 'bg-[#F5EFE4] border-[#D6C6B0]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <button
                type="button"
                data-testid="settings-sound-btn"
                aria-pressed={sfxMuted}
                aria-label={formatStr(sfxMuted ? t.unmuteChannel : t.muteChannel, {
                  name: t.soundEffects,
                })}
                onClick={() => {
                  if (sfxMuted) {
                    const restored = lastSfxRef.current > 0 ? lastSfxRef.current : 100;
                    gameAudio.setSfxVolume(restored);
                    onChangeSfxVolume(restored);
                    gameAudio.playUiToggle();
                  } else {
                    lastSfxRef.current = sfxVolume;
                    gameAudio.setSfxVolume(0);
                    onChangeSfxVolume(0);
                  }
                }}
                className="flex items-center gap-2 text-[#3A2F26] font-bold text-sm cursor-pointer rounded-lg py-0.5 pr-1 hover:opacity-85 transition-opacity"
              >
                <span
                  className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    sfxMuted
                      ? 'bg-[#EAE0D2] border-[#C6B49D] text-[#B94D3B]'
                      : 'bg-[#EAF3EC] border-[#9EC5A8] text-[#3D7A55]'
                  }`}
                >
                  {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </span>
                <span>{t.soundEffects}</span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                {sfxMuted && (
                  <span
                    data-testid="settings-sfx-muted-badge"
                    className="px-2 py-0.5 rounded-full bg-[#F7E3DF] border border-[#DDA49A] font-display text-[10px] font-extrabold text-[#A34232]"
                  >
                    {t.mutedLabel}
                  </span>
                )}
                <span
                  data-testid="settings-sfx-value"
                  className={`min-w-[44px] text-center px-2 py-0.5 rounded-full font-display text-[11px] font-black border tabular-nums ${
                    sfxMuted
                      ? 'bg-[#EAE0D2] border-[#C6B49D] text-[#6B5642]'
                      : 'bg-[#3D7A55] border-[#265239] text-[#FFFDF8]'
                  }`}
                >
                  {sfxVolume}%
                </span>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={sfxVolume}
              data-testid="settings-sfx-slider"
              aria-label={t.soundEffects}
              aria-valuetext={`${sfxVolume}%`}
              onChange={(e) => {
                const next = Number(e.target.value);
                gameAudio.setSfxVolume(next);
                onChangeSfxVolume(next);
              }}
              onPointerUp={() => {
                if (sfxVolume > 0) gameAudio.playUiToggle();
              }}
              onKeyUp={(e) => {
                if (
                  sfxVolume > 0 &&
                  (e.key === 'ArrowLeft' ||
                    e.key === 'ArrowRight' ||
                    e.key === 'ArrowUp' ||
                    e.key === 'ArrowDown')
                ) {
                  gameAudio.playUiToggle();
                }
              }}
              style={
                {
                  '--slider-pct': `${sfxVolume}%`,
                  '--slider-fill': sfxMuted ? '#B8A895' : '#3D7A55',
                  '--slider-thumb-border': sfxMuted ? '#9A8874' : '#265239',
                } as CSSProperties
              }
              className="ts-audio-slider"
            />
          </div>

          <div
            className={`w-full px-3.5 pt-2.5 pb-2 rounded-2xl border-[1.5px] mb-3.5 transition-colors ${
              musicMuted
                ? 'bg-[#EFE8DC] border-[#D0C0AA]'
                : 'bg-[#F5EFE4] border-[#D6C6B0]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <button
                type="button"
                data-testid="settings-music-btn"
                aria-pressed={musicMuted}
                aria-label={formatStr(musicMuted ? t.unmuteChannel : t.muteChannel, {
                  name: t.music,
                })}
                onClick={() => {
                  if (musicMuted) {
                    const restored = lastMusicRef.current > 0 ? lastMusicRef.current : 100;
                    gameAudio.setMusicVolume(restored);
                    onChangeMusicVolume(restored);
                  } else {
                    lastMusicRef.current = musicVolume;
                    gameAudio.setMusicVolume(0);
                    onChangeMusicVolume(0);
                  }
                  if (sfxVolume > 0) gameAudio.playUiToggle();
                }}
                className="flex items-center gap-2 text-[#3A2F26] font-bold text-sm cursor-pointer rounded-lg py-0.5 pr-1 hover:opacity-85 transition-opacity"
              >
                <span
                  className={`relative w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    musicMuted
                      ? 'bg-[#EAE0D2] border-[#C6B49D] text-[#B94D3B]'
                      : 'bg-[#EAF3EC] border-[#9EC5A8] text-[#3D7A55]'
                  }`}
                >
                  <Music className="w-4 h-4" />
                  {musicMuted && (
                    <span
                      aria-hidden="true"
                      className="absolute w-4.5 h-[2px] bg-[#B94D3B] rotate-45 rounded-full"
                    />
                  )}
                </span>
                <span>{t.music}</span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                {musicMuted && (
                  <span
                    data-testid="settings-music-muted-badge"
                    className="px-2 py-0.5 rounded-full bg-[#F7E3DF] border border-[#DDA49A] font-display text-[10px] font-extrabold text-[#A34232]"
                  >
                    {t.mutedLabel}
                  </span>
                )}
                <span
                  data-testid="settings-music-value"
                  className={`min-w-[44px] text-center px-2 py-0.5 rounded-full font-display text-[11px] font-black border tabular-nums ${
                    musicMuted
                      ? 'bg-[#EAE0D2] border-[#C6B49D] text-[#6B5642]'
                      : 'bg-[#3D7A55] border-[#265239] text-[#FFFDF8]'
                  }`}
                >
                  {musicVolume}%
                </span>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={musicVolume}
              data-testid="settings-music-slider"
              aria-label={t.music}
              aria-valuetext={`${musicVolume}%`}
              onChange={(e) => {
                const next = Number(e.target.value);
                gameAudio.setMusicVolume(next);
                onChangeMusicVolume(next);
              }}
              style={
                {
                  '--slider-pct': `${musicVolume}%`,
                  '--slider-fill': musicMuted ? '#B8A895' : '#3D7A55',
                  '--slider-thumb-border': musicMuted ? '#9A8874' : '#265239',
                } as CSSProperties
              }
              className="ts-audio-slider"
            />
          </div>

          <Suspense fallback={null}><SaveBackupControls lang={lang} progress={progress} /></Suspense>
          {onOpenMechanicGuide && (
            <button
              type="button"
              data-testid="settings-guide-btn"
              onClick={onOpenMechanicGuide}
              className="w-full h-12 px-3.5 rounded-2xl bg-[#EAF3EC] hover:bg-[#DCECE0] border-[1.5px] border-[#86B091] text-[#264D34] font-bold text-sm flex items-center justify-between mb-2.5 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-[#37784E]" />
                <span>{lang === 'tr' ? 'Mekanik Rehberi' : 'Mechanic Guide'}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#37784E]" />
            </button>
          )}

          <button
            type="button"
            onClick={onGoMenu}
            className="w-full h-11 px-4 rounded-[16px] bg-[#4A3A2D] hover:bg-[#3A2D22] text-[#FFFDF8] font-display font-extrabold text-sm mb-2.5 cursor-pointer casa-btn"
          >
            {t.mainMenu}
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                setResetError(null);
                setConfirmReset(true);
              }}
              className="w-full h-10 px-4 rounded-2xl border-[1.5px] border-[#DFB0A6] bg-[#FDF1EE] hover:bg-[#F9E3DD] text-[#9E3E2E] font-bold text-xs cursor-pointer transition-colors"
            >
              {t.resetProgress}
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-[#FDF1EE] border-[1.5px] border-[#DFB0A6]">
              <p className="text-xs text-[#8A3224] font-bold text-center mb-2.5">
                {t.resetConfirmText}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    setResetError(null);
                  }}
                  className="h-9 rounded-xl bg-white border border-[#D4C3B0] text-[#524133] text-xs font-bold cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  data-testid="confirm-reset-btn"
                  onClick={() => {
                    const result = onResetProgress();
                    if (result && !result.ok) {
                      setResetError(result.errorMessage ?? t.progressResetError);
                      return;
                    }
                    setResetError(null);
                    setConfirmReset(false);
                  }}
                  className="h-9 rounded-xl bg-[#CC5E4B] hover:bg-[#B24B39] text-white text-xs font-bold cursor-pointer"
                >
                  {t.resetAll}
                </button>
              </div>
              {resetError && (
                <p
                  role="alert"
                  data-testid="settings-reset-error"
                  className="mt-2 rounded-lg border border-[#D89A8E] bg-[#FFF8F6] px-2.5 py-1.5 text-[11px] font-semibold text-[#8A3224] text-center"
                >
                  {resetError}
                </p>
              )}
            </div>
          )}

          <div
            data-testid="settings-build-info"
            className="mt-3 pt-2.5 border-t border-[#E6D9C7] text-center text-[10.5px] leading-snug text-[#8C7966] font-medium tabular-nums select-all"
          >
            <div>
              <span className="font-bold">{t.buildLabel}:</span>{' '}
              <span data-testid="settings-build-id">{BUILD_ID}</span>
            </div>
            {BUILD_TIMESTAMP && (
              <div>
                <span className="font-bold">{t.builtAtLabel}:</span>{' '}
                <span data-testid="settings-build-time">
                  {formatBuildTimestamp(BUILD_TIMESTAMP, lang)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface EndlessSummaryModalProps {
  lang: Language;
  runScore: number;
  bestScore: number;
  isNewRecord: boolean;
  isNewPhaseRecord?: boolean;
  isNewComboRecord?: boolean;
  runBestCombo: number;
  allTimeBestCombo: number;
  runCount: number;
  tierLabel: string;
  runPhase?: number;
  highestPhase?: number;
  runObstaclesCleared?: number;
  runChallengesCompleted?: number;
  runSpecialsCreated?: number;
  runSpecialCombos?: number;
  runMoves?: number;
  longestRunMoves?: number;
  earnedBadgeLabels?: string[];
  onPlayAgain: () => void;
  onGoMenu: () => void;
  onContinue?: () => void;
}

export function EndlessSummaryModal({
  lang,
  runScore,
  bestScore,
  isNewRecord,
  isNewPhaseRecord = false,
  isNewComboRecord = false,
  runBestCombo,
  allTimeBestCombo,
  runCount,
  tierLabel,
  runPhase = 1,
  highestPhase = 1,
  runObstaclesCleared = 0,
  runChallengesCompleted = 0,
  runSpecialsCreated = 0,
  runSpecialCombos = 0,
  runMoves = 0,
  longestRunMoves = 0,
  earnedBadgeLabels = [],
  onPlayAgain,
  onGoMenu,
  onContinue,
}: EndlessSummaryModalProps) {
  const t = getT(lang);
  const locale = lang === 'tr' ? 'tr-TR' : 'en-US';
  const anyNewRecord = isNewRecord || isNewPhaseRecord || isNewComboRecord;
  const ptsToRecord = Math.max(0, bestScore - runScore);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#2E2219]/60 safe-modal-pad overflow-y-auto anim-backdrop-in">
      {anyNewRecord && <ConfettiOverlay />}
      <div
        role="dialog"
        data-testid="endless-summary-modal"
        aria-label={t.endlessSummaryTitle}
        className="relative z-10 w-full max-w-[356px] max-h-full overflow-y-auto rounded-[28px] bg-[#FFFDF8] p-5 text-center casa-panel anim-modal-pop"
      >
        <div className="mx-auto mb-2.5 w-13 h-13 rounded-2xl bg-gradient-to-b from-[#6FA88B] to-[#3D7A5C] border-[2px] border-[#264E3B] text-white flex items-center justify-center shadow-[0_4px_0_#1E4030]">
          <InfinityIcon className="w-7 h-7 stroke-[2.5]" />
        </div>

        <h2 className="font-display text-2xl font-extrabold text-[#3A2F26] leading-tight">
          {t.endlessSummaryTitle}
        </h2>
        <p className="text-xs font-bold text-[#4C7A63] mt-0.5">
          {formatStr(t.endlessPhaseLabel, { n: runPhase })} · {tierLabel}
        </p>

        {anyNewRecord && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {isNewRecord && (
              <span
                data-testid="endless-new-record-badge"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#FFE89F] to-[#F2BC45] border-[1.6px] border-[#8F5A12] text-[#4E2C04] font-display text-[10.5px] font-black shadow-[0_1.5px_0_#7A4B0C]"
              >
                <Trophy className="w-3 h-3 fill-[#FFF6C2] text-[#7A4B0C]" />
                {t.endlessNewRecord}
              </span>
            )}
            {isNewPhaseRecord && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCEFE3] border border-[#3D7A5C] text-[#1F4A35] font-display text-[10px] font-black">
                {t.endlessNewPhaseRecord}
              </span>
            )}
            {isNewComboRecord && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FCE6CE] border border-[#C26E24] text-[#6E3608] font-display text-[10px] font-black">
                {t.endlessNewComboRecord}
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 mt-3.5 mb-2.5">
          <div className="rounded-2xl bg-[#F5EFE4] border-[1.8px] border-[#DED1BE] px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[#7A6756] font-extrabold">
              {t.score}
            </div>
            <div
              data-testid="endless-summary-score"
              className="font-display text-xl font-black text-[#3A2F26] tabular-nums"
            >
              {runScore.toLocaleString(locale)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FCF2DC] border-[1.8px] border-[#D99F42] px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-[#8C5B18] font-extrabold">
              {t.endlessBest}
            </div>
            <div
              data-testid="endless-summary-best"
              className="font-display text-xl font-black text-[#8A5410] tabular-nums"
            >
              {bestScore.toLocaleString(locale)}
            </div>
          </div>
        </div>

        {(isNewRecord || bestScore > 0) && (
          <p className="text-[10.5px] font-bold text-[#6E5641] mb-2.5 tabular-nums">
            {isNewRecord
              ? t.endlessRecordVsBest
              : formatStr(t.endlessPointsToRecord, { n: ptsToRecord.toLocaleString(locale) })}
          </p>
        )}

        <div className="grid grid-cols-3 gap-1.5 mb-3">
          <div className="rounded-xl bg-[#F5EFE4] border border-[#DED1BE] px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wide text-[#7A6756] font-extrabold truncate">
              {t.endlessHighestPhase}
            </div>
            <div className="font-display text-sm font-black text-[#3D7A55] tabular-nums">
              {Math.max(runPhase, highestPhase)}
            </div>
          </div>
          <div className="rounded-xl bg-[#F5EFE4] border border-[#DED1BE] px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wide text-[#7A6756] font-extrabold truncate">
              {t.endlessBestCombo}
            </div>
            <div className="font-display text-sm font-black text-[#9E5410] tabular-nums">
              {runBestCombo}×
              {allTimeBestCombo > runBestCombo ? (
                <span className="text-[9px] font-bold text-[#7A6756] ml-0.5">
                  /{allTimeBestCombo}×
                </span>
              ) : null}
            </div>
          </div>
          <div className="rounded-xl bg-[#F5EFE4] border border-[#DED1BE] px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wide text-[#7A6756] font-extrabold truncate">
              {t.endlessChallengesDone}
            </div>
            <div className="font-display text-sm font-black text-[#4B6B8A] tabular-nums">
              {runChallengesCompleted}
            </div>
          </div>
          <div className="rounded-xl bg-[#F5EFE4] border border-[#DED1BE] px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wide text-[#7A6756] font-extrabold truncate">
              {t.endlessObstaclesCleared}
            </div>
            <div className="font-display text-sm font-black text-[#594638] tabular-nums">
              {runObstaclesCleared}
            </div>
          </div>
          <div className="rounded-xl bg-[#F5EFE4] border border-[#DED1BE] px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wide text-[#7A6756] font-extrabold truncate">
              {t.endlessSpecialsCreated}
            </div>
            <div className="font-display text-sm font-black text-[#7B4B8A] tabular-nums">
              {runSpecialsCreated}
              {runSpecialCombos > 0 ? (
                <span className="text-[9px] font-bold text-[#7A6756] ml-0.5">
                  ({runSpecialCombos}×)
                </span>
              ) : null}
            </div>
          </div>
          <div className="rounded-xl bg-[#F5EFE4] border border-[#DED1BE] px-2 py-1.5">
            <div className="text-[9px] uppercase tracking-wide text-[#7A6756] font-extrabold truncate">
              {t.endlessRuns}
            </div>
            <div className="font-display text-sm font-black text-[#594638] tabular-nums">
              {runCount}
            </div>
          </div>
        </div>

        {(runMoves > 0 || longestRunMoves > 0) && (
          <div className="mb-2.5 text-[10.5px] font-bold text-[#6E5641] tabular-nums">
            {runMoves} {t.endlessMovesUnit} · {t.endlessLongestRun}:{' '}
            {Math.max(runMoves, longestRunMoves)} {t.endlessMovesUnit}
          </div>
        )}

        {earnedBadgeLabels.length > 0 && (
          <div className="mb-3 rounded-xl bg-[#FBF4E5] border border-[#E2CDA6] px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#8C5B18] mb-1">
              {t.endlessBadgesLabel}
            </div>
            <div className="flex flex-wrap justify-center gap-1">
              {earnedBadgeLabels.map((label) => (
                <span
                  key={label}
                  className="px-2 py-0.5 rounded-full bg-[#FFFDF8] border border-[#D4B47A] text-[10px] font-bold text-[#5A3D17]"
                >
                  ★ {label}
                </span>
              ))}
            </div>
          </div>
        )}

        <p className="text-[10.5px] font-semibold text-[#75614F] mb-3">{t.endlessNoFurniture}</p>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-testid="endless-play-again-btn"
            onClick={onPlayAgain}
            className="w-full h-11 px-4 rounded-[18px] text-[#FFFDF8] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer casa-btn-sage"
          >
            <RotateCcw className="w-4 h-4" />
            {t.endlessPlayAgain}
          </button>
          {onContinue && (
            <button
              type="button"
              onClick={onContinue}
              className="w-full h-10 px-4 rounded-[14px] bg-[#EFE6D8] hover:bg-[#E2D4C0] text-[#4A3A2D] font-display font-bold text-xs cursor-pointer"
            >
              {t.continuePlaying}
            </button>
          )}
          <button
            type="button"
            data-testid="endless-menu-btn"
            onClick={onGoMenu}
            className="w-full h-10 px-4 rounded-[14px] bg-[#4A3A2D] hover:bg-[#3A2D22] text-[#FFFDF8] font-display font-extrabold text-xs cursor-pointer"
          >
            {t.endlessBackMenu}
          </button>
        </div>
      </div>
    </div>
  );
}

