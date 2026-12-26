/**
 * Centralized motion & animation configuration for Tile & Style.
 * All durations, easing curves, stagger delays, and particle caps live here
 * so timing and feel can be tuned in one place without hunting across components.
 */

export const MOTION_DURATIONS = {
  // Match-3 Board
  swapMs: 165,
  invalidSwapMs: 260,
  hitStopMs: 48,
  matchClearMs: 215,
  comboClearMs: 265,
  gravityBaseMs: 220,
  gravityPerCellMs: 42,
  gravityMaxMs: 380,
  gravityStaggerMs: 22,
  clearStaggerMs: 16,
  conveyorShiftMs: 240,
  beamMs: 360,
  particleMs: 520,
  floatScoreMs: 900,
  bonusBannerMs: 1180,
  boardShakeMs: 310,
  shuffleMs: 340,
  hintDelayMs: 4500,

  // HUD & Boosters
  starFillMs: 420,
  starFlashMs: 580,
  bonusFlashMs: 650,
  toastMs: 2400,

  // Isometric Room & Furniture
  furnitureSettleMs: 560,
  furniturePuffMs: 580,
  roomSwitchMs: 240,
  houseCompleteDelayMs: 480,

  // Navigation & Overlays
  screenEnterMs: 260,
  viewSwitchMs: 240,
  mapEnterMs: 260,
  modalEnterMs: 240,
  drawerEnterMs: 250,
  backdropEnterMs: 180,
  tabGlideMs: 240,
  badgePopMs: 320,
} as const;

export const MOTION_EASE = {
  springPop: 'cubic-bezier(0.22, 1.28, 0.36, 1)',
  springSoft: 'cubic-bezier(0.22, 1.12, 0.36, 1)',
  settle: 'cubic-bezier(0.18, 0.9, 0.28, 1)',
  anticipate: 'cubic-bezier(0.36, -0.18, 0.56, 1)',
  tabGlide: 'cubic-bezier(0.25, 1.08, 0.4, 1)',
  exitSoft: 'cubic-bezier(0.4, 0, 0.85, 0.6)',
} as const;

export const MOTION_CAPS = {
  maxParticles: 40,
  maxParticlesPerTile: 5,
  maxParticlesPerTileLarge: 3,
  maxClearCellsForParticles: 14,
  maxFloatingTexts: 8,
  maxDropCells: 4,
} as const;

/** Limit decorative work on touch devices and respect reduced-motion preferences. */
export function getParticleBudget(coarsePointer: boolean, reducedMotion: boolean) {
  return reducedMotion ? { maxParticles: 0, perTile: 0, largePerTile: 0, maxCells: 0 }
    : coarsePointer ? { maxParticles: 20, perTile: 2, largePerTile: 2, maxCells: 10 }
      : { maxParticles: MOTION_CAPS.maxParticles, perTile: MOTION_CAPS.maxParticlesPerTile,
          largePerTile: MOTION_CAPS.maxParticlesPerTileLarge, maxCells: MOTION_CAPS.maxClearCellsForParticles };
}

/** Warm Scandinavian palette accents for particles and dust puffs (no neon glows). */
export const MOTION_PALETTE = {
  sparkGold: '#F4C95D',
  sparkCream: '#FFF5DC',
  dustOat: '#E8DAC3',
  dustWood: '#C9A276',
  sageGlow: '#78AD82',
  terracottaGlow: '#D77A61',
} as const;

/** Computes natural gravity drop duration scaled subtly with distance fallen. */
export function computeFallDropDuration(fallDistance: number): number {
  const safeDist = Math.max(1, Math.min(MOTION_CAPS.maxDropCells, Math.round(fallDistance)));
  return Math.min(
    MOTION_DURATIONS.gravityMaxMs,
    MOTION_DURATIONS.gravityBaseMs + (safeDist - 1) * MOTION_DURATIONS.gravityPerCellMs
  );
}

/** Computes bounded micro-stagger so clears and refills cascade smoothly without lag. */
export function computeTileStaggerMs(
  row: number,
  col: number,
  stepMs: number = MOTION_DURATIONS.gravityStaggerMs,
  maxStaggerMs = 96
): number {
  const raw = Math.max(0, row) * (stepMs * 0.45) + Math.max(0, col) * stepMs;
  return Math.min(maxStaggerMs, Math.round(raw));
}

/** Computes clear anticipation/pop duration based on chain/special intensity. */
export function computeClearDelayMs(params: {
  comboDepth: number;
  maxMatchSize: number;
  hasBonus: boolean;
}): number {
  if (params.comboDepth >= 2 || params.maxMatchSize >= 4 || params.hasBonus) {
    return MOTION_DURATIONS.comboClearMs;
  }
  return MOTION_DURATIONS.matchClearMs;
}

/** Computes clamped 0..100 fill percentage for GPU scaleX star progress meters. */
export function computeStarProgressPct(
  score: number,
  thresholds: [number, number, number]
): number {
  const maxScore = Math.max(1, thresholds[2]);
  return Math.min(100, Math.max(0, (score / maxScore) * 100));
}

/** Computes clamped GPU scaleX factor (0..1) for smooth progress fills. */
export function computeStarScaleX(score: number, thresholds: [number, number, number]): number {
  return Number((computeStarProgressPct(score, thresholds) / 100).toFixed(4));
}

/** Maps a fallDistance to a GPU translateY starting offset percentage. */
export function computeDropOffsetPct(fallDistance: number): number {
  const safeDist = Math.max(1, Math.min(MOTION_CAPS.maxDropCells, fallDistance));
  return Math.round(Math.min(220, 48 + safeDist * 42));
}
