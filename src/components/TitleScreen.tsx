import { memo } from 'react';
import {
  Clock,
  Gift,
  Globe,
  Home,
  Infinity as InfinityIcon,
  Map,
  Play,
  Settings,
  ShoppingBag,
  Star,
  Trophy,
} from 'lucide-react';
import { HERO_BACKDROP_IMAGE } from '../game/catalog';
import { formatStr, getT } from '../game/i18n';
import { GameMode, Language } from '../game/types';
import { resolveAssetUrl } from './assetUrls';
import { TileAndStyleLogo } from './TitleArtwork';

interface TitleScreenProps {
  lang: Language;
  gameMode: GameMode;
  hasProgress: boolean;
  totalStars: number;
  maxStars: number;
  currentHouseName: string;
  currentRoomName: string;
  unlockedFurnitureCount: number;
  totalFurnitureCount: number;
  currentLevelNumber: number;
  endlessBestScore: number;
  endlessRunCount: number;
  challengeNotificationCount?: number;
  loginUnclaimed?: boolean;
  onToggleLanguage: () => void;
  onChangeGameMode: (mode: GameMode) => void;
  onPlay: () => void;
  onOpenChallenges?: () => void;
  onOpenLoginCalendar?: () => void;
  onOpenMap: () => void;
  onOpenHome: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
}

const SPARKLES = [
  { left: '16%', top: '28%', size: 5, dur: '7.2s', delay: '0s' },
  { left: '34%', top: '42%', size: 4, dur: '8.6s', delay: '1.1s' },
  { left: '24%', top: '62%', size: 6, dur: '6.8s', delay: '2.3s' },
  { left: '52%', top: '34%', size: 4, dur: '9.1s', delay: '0.6s' },
  { left: '69%', top: '48%', size: 5, dur: '7.9s', delay: '1.8s' },
  { left: '82%', top: '31%', size: 4, dur: '8.4s', delay: '2.9s' },
];

/**
 * Commercial casual hero landing screen for Tile & Style matching the reference:
 * Sunlit Scandinavian living room, friendly designer with blueprint, sleeping tabby cat,
 * warm cream & walnut beveled pills, glossy 3D Tile & Style logo, dynamic room card,
 * mode toggle, emerald Play CTA, and Harita / Evim / Dükkan bar.
 */
export const TitleScreen = memo(function TitleScreen({
  lang,
  gameMode,
  hasProgress,
  totalStars,
  maxStars,
  currentHouseName,
  currentRoomName,
  unlockedFurnitureCount,
  totalFurnitureCount,
  currentLevelNumber,
  endlessBestScore,
  endlessRunCount,
  challengeNotificationCount = 0,
  loginUnclaimed = false,
  onToggleLanguage,
  onChangeGameMode,
  onPlay,
  onOpenChallenges,
  onOpenLoginCalendar,
  onOpenMap,
  onOpenHome,
  onOpenShop,
  onOpenSettings,
}: TitleScreenProps) {
  const t = getT(lang);

  const collectionPct = Math.round((unlockedFurnitureCount / Math.max(1, totalFurnitureCount)) * 100);

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between overflow-hidden anim-view-enter"
      style={{
        background: 'linear-gradient(180deg, #EFE6D8 0%, #DFCEB7 55%, #B99C7C 100%)',
      }}
    >
      {/* Full-bleed illustrated sunlit Scandinavian living room */}
      <img
        src={resolveAssetUrl(HERO_BACKDROP_IMAGE)}
        alt=""
        decoding="async"
        fetchPriority="high"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none anim-hero-breathe"
      />

      {/* Warm drifting sunlight rays from tall window */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -left-16 w-[240px] h-[560px] anim-sun-beam"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,249,224,0.52) 0%, rgba(255,240,196,0.18) 55%, rgba(255,240,196,0) 100%)',
        }}
      />

      {/* Delicate floating golden dust motes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {SPARKLES.map((s, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-[#FFFDF2] anim-dust-float"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              opacity: 0.72,
              ['--dur' as string]: s.dur,
              ['--delay' as string]: s.delay,
            }}
          />
        ))}
      </div>

      {/* Tasteful top & bottom daylight scrims for crisp contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(251,245,235,0.45) 0%, rgba(251,245,235,0.06) 36%, rgba(42,28,16,0.04) 64%, rgba(36,22,12,0.56) 100%)',
        }}
      />

      {/* Top Bar: Star Pill · Mail · Challenges · Login Calendar · TR/EN · Settings */}
      <div className="relative z-20 w-full flex items-center justify-between gap-1 safe-top-pad pb-1">
        <div className="flex items-center gap-1 min-w-0">
          {/* Star Counter Pill with overlapping 3D gold star */}
          <div className="relative flex items-center h-[32px] pl-6 pr-2 sm:h-[34px] sm:pl-8 sm:pr-3 rounded-full bg-gradient-to-b from-[#FFFDF7] to-[#F3E1C4] border-[2px] border-[#8D5A36] shadow-[0_3px_0_#6B4122,0_5px_12px_rgba(62,38,18,0.22),inset_0_2px_0_rgba(255,255,255,0.88)] shrink-0">
            <Star
              className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-[26px] h-[26px] sm:w-[30px] sm:h-[30px] fill-[#FFD147] text-[#9A5D12] stroke-[2]"
              style={{ filter: 'drop-shadow(0 2px 2px rgba(96,54,10,0.4))' }}
            />
            <span
              data-testid="title-total-stars"
              className="font-display text-[11.5px] sm:text-[13px] font-black text-[#4B2B14] tabular-nums whitespace-nowrap"
            >
              {totalStars}/{maxStars}
            </span>
          </div>

          {/* Challenges & Events Trophy Pill */}
          {onOpenChallenges && (
            <button
              type="button"
              data-testid="hero-challenges-btn"
              aria-label={t.challengesBtn}
              onClick={onOpenChallenges}
              className="relative h-[32px] px-1.5 sm:h-[34px] sm:px-2.5 rounded-full bg-gradient-to-b from-[#FFEAA6] to-[#E9B546] hover:brightness-103 border-[2px] border-[#8A5612] shadow-[0_3px_0_#68400C,0_5px_12px_rgba(62,38,18,0.22),inset_0_2px_0_rgba(255,255,255,0.85)] flex items-center gap-1 cursor-pointer active:translate-y-[1px] shrink-0"
            >
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#784308] stroke-[2.2]" />
              {challengeNotificationCount > 0 && (
                <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-[#CC5E4B] border-[1.5px] border-[#FFFDF8] text-[#FFFDF8] font-display text-[9.5px] font-black flex items-center justify-center tabular-nums">
                  {challengeNotificationCount}
                </span>
              )}
            </button>
          )}

          {/* 7-Day Login Reward Calendar Button */}
          {onOpenLoginCalendar && (
            <button
              type="button"
              data-testid="hero-calendar-btn"
              aria-label={t.loginCalendarBtn}
              onClick={onOpenLoginCalendar}
              className="relative h-[32px] w-[32px] sm:h-[34px] sm:w-[34px] rounded-full bg-gradient-to-b from-[#FFFDF7] to-[#F3E1C4] hover:brightness-102 border-[2px] border-[#8D5A36] shadow-[0_3px_0_#6B4122,0_5px_12px_rgba(62,38,18,0.22),inset_0_2px_0_rgba(255,255,255,0.88)] flex items-center justify-center cursor-pointer active:translate-y-[1px] shrink-0"
            >
              <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C25C43] stroke-[2.3]" />
              {loginUnclaimed && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#CC5E4B] border-[1.5px] border-[#FFFDF8]"
                />
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* TR/EN Toggle Pill */}
          <button
            type="button"
            data-testid="lang-toggle-btn"
            data-lang={lang}
            aria-label={t.language}
            onClick={onToggleLanguage}
            className="h-[32px] px-2 sm:h-[34px] sm:px-3 rounded-full bg-gradient-to-b from-[#FFFDF7] to-[#F3E1C4] hover:brightness-102 border-[2px] border-[#8D5A36] shadow-[0_3px_0_#6B4122,0_5px_12px_rgba(62,38,18,0.22),inset_0_2px_0_rgba(255,255,255,0.88)] flex items-center gap-1 cursor-pointer active:translate-y-[1px] font-display text-[11px] sm:text-xs whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#6B4122] stroke-[2.1] shrink-0" />
            <span>
              <span
                className={lang === 'tr' ? 'font-black text-[#43230E]' : 'font-bold text-[#9A795B]'}
              >
                TR
              </span>
              <span className="font-bold text-[#9A795B]">/</span>
              <span
                className={lang === 'en' ? 'font-black text-[#43230E]' : 'font-bold text-[#9A795B]'}
              >
                EN
              </span>
            </span>
          </button>

          {/* Settings Button */}
          <button
            type="button"
            aria-label={t.settings}
            onClick={onOpenSettings}
            className="w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] rounded-full bg-gradient-to-b from-[#FFFDF7] to-[#F3E1C4] hover:brightness-102 border-[2px] border-[#8D5A36] shadow-[0_3px_0_#6B4122,0_5px_12px_rgba(62,38,18,0.22),inset_0_2px_0_rgba(255,255,255,0.88)] flex items-center justify-center cursor-pointer active:translate-y-[1px] shrink-0"
          >
            <Settings className="w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] text-[#6B4122] stroke-[2.3]" />
          </button>
        </div>

      </div>

      {/* Upper-Center: Glossy 3D Logo + Subtitle + Room Progress Card */}
      <div className="relative z-10 w-full flex flex-col items-center px-[max(1rem,env(safe-area-inset-left))] pt-[clamp(2px,0.8dvh,8px)] pb-1 text-center">
        <div className="inline-flex items-center justify-center max-w-[92%]">
          <TileAndStyleLogo />
        </div>

        <p
          className="-mt-0.5 text-[14px] font-display font-extrabold text-[#4B2D16] tracking-tight"
          style={{
            textShadow: '0 1px 0 rgba(255,252,244,0.95), 0 2px 8px rgba(255,248,236,0.9)',
          }}
        >
          {t.tagline}
        </p>

        {/* Warm Parchment Room Progress Card (or Endless Best Record Card) */}
        {gameMode === 'endless' ? (
          <div
            data-testid="hero-endless-pill"
            className="mt-2 w-full max-w-[332px] rounded-[20px] ts-hud-card px-3.5 py-2 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#E3F0E7] border-[1.5px] border-[#4A7E5E] flex items-center justify-center shrink-0">
              <InfinityIcon className="w-5 h-5 text-[#2C6B47] stroke-[2.5]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-[13px] font-black text-[#432712] truncate leading-tight">
                {t.endlessMode} · {t.endlessBest}
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5 text-[12px] tabular-nums">
                <span
                  data-testid="hero-endless-best"
                  className="font-display font-black text-[#8A5410]"
                >
                  {endlessBestScore.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')} {t.scoreUnit}
                </span>
                <span className="font-bold text-[#3D6E51] text-[11px]">
                  {t.endlessRuns}: {endlessRunCount}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div
            data-testid="hero-house-pill"
            className="mt-2 w-full max-w-[332px] rounded-[20px] bg-gradient-to-b from-[#FFFBF2] to-[#F2DFC2] border-[2.5px] border-[#8D5A36] shadow-[0_4px_0_#6E4223,0_8px_18px_rgba(62,38,18,0.22),inset_0_2px_0_rgba(255,255,255,0.9)] px-3.5 py-2 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#EFE0C7]/75 border border-[#D4B894] flex items-center justify-center shrink-0">
              <Home className="w-5 h-5 text-[#7A4B26] stroke-[2.2]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-[13px] font-black text-[#472913] truncate leading-tight">
                {currentHouseName}: {currentRoomName}
              </div>
              <div className="flex items-center gap-2 mt-1" aria-label={lang === 'tr' ? 'Açılan mobilyalar' : 'Unlocked furniture'}>
                <div className="flex-1 h-2.5 rounded-full bg-[#DFC8A6] border border-[#B99268] overflow-hidden shadow-[inset_0_1px_2px_rgba(74,46,20,0.2)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#9EE45B] via-[#66C749] to-[#3B9642] transition-all duration-300"
                    style={{ width: `${collectionPct}%` }}
                  />
                </div>
                <span className="font-display text-[12px] font-black text-[#4F6E32] tabular-nums leading-none shrink-0">
                  {unlockedFurnitureCount}/{totalFurnitureCount}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tactile Action Deck */}
      <div
        className="relative z-10 w-full flex flex-col items-center pt-2 gap-[clamp(8px,1.25dvh,12px)] mt-auto"
        style={{
          paddingBottom: 'max(1.25rem, calc(env(safe-area-inset-bottom) + 0.5rem))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* 3-Way Rounded Mode Toggle: Normal · Zamana Karşı · Sonsuz */}
        <div className="w-full max-w-[356px] flex items-center gap-1 p-1 rounded-full bg-gradient-to-b from-[#9E6A44] to-[#774B2A] border-[2.5px] border-[#5E381C] shadow-[0_4px_0_rgba(68,38,16,0.45),0_8px_18px_rgba(44,24,10,0.34),inset_0_2px_3px_rgba(40,20,6,0.25)]">
          <button
            type="button"
            data-testid="mode-normal-btn"
            onClick={() => onChangeGameMode('normal')}
            className={`flex-1 min-w-0 h-[38px] px-2 rounded-full font-display text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
              gameMode === 'normal'
                ? 'bg-gradient-to-b from-[#FFFDF8] to-[#F4E1C3] text-[#462712] border border-[#D4B084] shadow-[0_2px_0_#A67D53]'
                : 'text-[#F7E8D4] hover:text-white'
            }`}
          >
            <Trophy
              className={`w-3.5 h-3.5 shrink-0 ${
                gameMode === 'normal' ? 'fill-[#F5C542] text-[#8F5A14]' : 'text-[#F5C542]'
              }`}
            />
            <span>{t.normalMode}</span>
          </button>
          <button
            type="button"
            data-testid="mode-time-btn"
            onClick={() => onChangeGameMode('time_attack')}
            className={`shrink-0 h-[38px] px-2.5 rounded-full font-display text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
              gameMode === 'time_attack'
                ? 'bg-gradient-to-b from-[#FFFDF8] to-[#F4E1C3] text-[#462712] border border-[#D4B084] shadow-[0_2px_0_#A67D53]'
                : 'text-[#F7E8D4] hover:text-white'
            }`}
          >
            <Clock
              className={`w-3.5 h-3.5 shrink-0 ${
                gameMode === 'time_attack' ? 'text-[#C85328]' : 'text-[#F5CE93]'
              }`}
            />
            <span>{t.timeAttackMode}</span>
          </button>
          <button
            type="button"
            data-testid="mode-endless-btn"
            onClick={() => onChangeGameMode('endless')}
            className={`flex-1 min-w-0 h-[38px] px-2 rounded-full font-display text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
              gameMode === 'endless'
                ? 'bg-gradient-to-b from-[#FFFDF8] to-[#E6F3EA] text-[#264A3B] border border-[#8BB59E] shadow-[0_2px_0_#598A72]'
                : 'text-[#F7E8D4] hover:text-white'
            }`}
          >
            <InfinityIcon
              className={`w-3.5 h-3.5 shrink-0 ${
                gameMode === 'endless' ? 'text-[#2E6B52]' : 'text-[#BBE6CC]'
              }`}
            />
            <span>{t.endlessMode}</span>
          </button>
        </div>

        {/* Primary Emerald-Green Play CTA with Gold Bevel Rim */}
        <button
          type="button"
          data-start="true"
          data-testid="hero-play-btn"
          onClick={onPlay}
          className="relative w-full max-w-[344px] h-[58px] px-5 rounded-full bg-gradient-to-b from-[#6ED663] via-[#41AA46] to-[#267A30] border-[3px] border-[#F6CA5E] ring-[2px] ring-[#664112] shadow-[0_5px_0_#1E5924,0_10px_22px_rgba(32,74,34,0.44),inset_0_2px_0_rgba(255,255,255,0.52)] hover:brightness-105 active:translate-y-[2px] text-[#FFFDF8] font-display flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          {/* Decorative corner sparkles */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-2.5 text-[11px] text-[#FFF7BA]/90 select-none"
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 bottom-2 text-[11px] text-[#FFF7BA]/90 select-none"
          >
            ✦
          </span>

          <span
            className="text-[20px] font-black tracking-wide uppercase whitespace-nowrap"
            style={{ textShadow: '0 2px 3px rgba(18, 66, 24, 0.6)' }}
          >
            {gameMode === 'endless' ? t.play : hasProgress ? t.continuePlaying : t.play}
          </span>
          <span
            className="text-[15px] font-extrabold text-[#F5FFE8] tabular-nums whitespace-nowrap"
            style={{ textShadow: '0 1px 2px rgba(18, 66, 24, 0.5)' }}
          >
            (
            {gameMode === 'endless'
              ? t.endlessMode
              : formatStr(t.levelLabel, { lvl: currentLevelNumber })}
            )
          </span>
          <Play className="w-5 h-5 fill-[#FFFDF8] text-[#FFFDF8] ml-0.5 shrink-0 drop-shadow-[0_1px_2px_rgba(18,66,24,0.6)]" />
        </button>

        {/* Bottom 3 Warm-Cream Beveled Navigation Cards: Harita · Evim · Dükkan */}
        <div className="w-full max-w-[344px] grid grid-cols-3 gap-2">
          <button
            type="button"
            data-testid="menu-levels-btn"
            onClick={onOpenMap}
            className="h-[48px] px-2 rounded-[16px] bg-gradient-to-b from-[#FFFDF7] to-[#F2DFC2] hover:brightness-102 border-[2.2px] border-[#8D5A36] shadow-[0_4px_0_#6B4122,0_6px_12px_rgba(52,32,14,0.22),inset_0_2px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] text-[#4B2B14] font-display text-[13px] font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all"
          >
            <Map className="w-[18px] h-[18px] text-[#CE8234] stroke-[2.4] shrink-0" />
            <span className="truncate">{t.mapNav}</span>
          </button>

          <button
            type="button"
            data-testid="menu-home-btn"
            onClick={onOpenHome}
            className="h-[48px] px-2 rounded-[16px] bg-gradient-to-b from-[#FFFDF7] to-[#F2DFC2] hover:brightness-102 border-[2.2px] border-[#8D5A36] shadow-[0_4px_0_#6B4122,0_6px_12px_rgba(52,32,14,0.22),inset_0_2px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] text-[#4B2B14] font-display text-[13px] font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all"
          >
            <Home className="w-[18px] h-[18px] text-[#3E947B] stroke-[2.4] shrink-0" />
            <span className="truncate">{t.myHome}</span>
          </button>

          <button
            type="button"
            data-testid="menu-shop-btn"
            onClick={onOpenShop}
            className="h-[48px] px-2 rounded-[16px] bg-gradient-to-b from-[#FFFDF7] to-[#F2DFC2] hover:brightness-102 border-[2.2px] border-[#8D5A36] shadow-[0_4px_0_#6B4122,0_6px_12px_rgba(52,32,14,0.22),inset_0_2px_0_rgba(255,255,255,0.9)] active:translate-y-[2px] text-[#4B2B14] font-display text-[13px] font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all"
          >
            <ShoppingBag className="w-[18px] h-[18px] text-[#D85A4B] stroke-[2.4] shrink-0" />
            <span className="truncate">{t.shop}</span>
          </button>
        </div>
      </div>
    </div>
  );
});
