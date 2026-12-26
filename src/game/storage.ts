import { LEVELS } from './catalog';
import { BoosterKey, INITIAL_BOOSTERS } from './economy';
import { createDefaultLoginCalendar } from './loginCalendar';
import { calculateStars } from './matchEngine';
import { FLOOR_FINISHES, WALL_FINISHES } from './surfaces';
import {
  DailyChallengeState,
  EndlessStats,
  GameMode,
  LifetimeStats,
  ModeProgressState,
  PersistedProgress,
  RoomSurfacePref,
  WeeklyChallengeState,
} from './types';

export const PROGRESS_STORAGE_KEY = 'tile_and_style_progress_v1';
const STORAGE_KEY = PROGRESS_STORAGE_KEY;
const CORRUPT_BACKUP_KEY = 'tile_and_style_progress_corrupt_backup';
const LEGACY_STORAGE_KEYS = ['casamatch_progress_v1'];
const CURRENT_SCHEMA_VERSION = 8;
const TOTAL_LEVELS = LEVELS.length;
const TOTAL_HOUSES = 4;

// Map legacy v1/v2 slot IDs to v3/v4/v5 multi-room slot IDs to preserve player furniture!
const LEGACY_SLOT_MAP: Record<string, string> = {
  cozy_rug: 'h1_liv_rug',
  cozy_sofa: 'h1_liv_sofa',
  cozy_table: 'h1_liv_table',
  cozy_lamp: 'h1_liv_lamp',
  studio_bed: 'h1_bed_bed',
  studio_shelf: 'h1_bed_shelf',
  studio_desk: 'h2_stu_desk',
  studio_lamp: 'h2_lng_lamp',
  studio_plant: 'h2_stu_plant',
  grand_rug: 'h3_sal_rug',
  grand_sofa: 'h3_sal_sofa',
  grand_art: 'h3_sui_art',
  grand_table: 'h3_sal_table',
  grand_pendant: 'h3_sal_pendant',
  grand_armchair: 'h3_sun_chair',
  grand_tree: 'h3_sun_tree',
};

interface LegacyProgressShape extends Partial<PersistedProgress> {
  version?: number;
  currentLevelIndex?: number;
  highestLevelUnlocked?: number;
  completedLevelIds?: number[];
  levelStars?: Record<number, number>;
  levelBestScores?: Record<number, number>;
  timeAttackClears?: number[];
  timeAttackBestScores?: Record<number, number>;
}

export function clampAudioVolume(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.min(100, Math.round(value)));
  }
  return Math.max(0, Math.min(100, Math.round(fallback)));
}

export function resolveMigratedAudioSettings(parsed: {
  muted?: unknown;
  musicEnabled?: unknown;
  musicVolume?: unknown;
  sfxVolume?: unknown;
}): {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  musicEnabled: boolean;
} {
  const legacyMuted = Boolean(parsed.muted);
  const legacyMusicEnabled = typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true;

  const fallbackSfx = legacyMuted ? 0 : 100;
  const fallbackMusic = legacyMuted || !legacyMusicEnabled ? 0 : 100;

  const sfxVolume = clampAudioVolume(parsed.sfxVolume, fallbackSfx);
  const musicVolume = clampAudioVolume(parsed.musicVolume, fallbackMusic);

  return {
    musicVolume,
    sfxVolume,
    muted: sfxVolume === 0 && musicVolume === 0,
    musicEnabled: musicVolume > 0,
  };
}

export function createDefaultModeProgress(): ModeProgressState {
  return {
    currentLevel: 1,
    maxUnlockedLevel: 1,
    completedLevels: [],
    bestScores: {},
    stars: {},
  };
}

export function createDefaultDailyChallenge(): DailyChallengeState {
  return {
    lastCompletedDate: null,
    completedDates: [],
    streak: 0,
    bestStreak: 0,
    bestScore: 0,
  };
}

export function createDefaultWeeklyChallenge(weekKey = ''): WeeklyChallengeState {
  return {
    weekKey,
    completedStages: [],
    bestScores: {},
    grandRewardClaimed: false,
  };
}

export function createDefaultLifetimeStats(): LifetimeStats {
  return {
    matchesMade: 0,
    bombsTriggered: 0,
    rainbowsTriggered: 0,
    specialCombos: 0,
    frostCleared: 0,
    ivyCleared: 0,
    deliveriesCompleted: 0,
    stonesCleared: 0,
    chainsBroken: 0,
    cratesOpened: 0,
  };
}

export function createDefaultEndlessStats(): EndlessStats {
  return {
    highestPhase: 1,
    totalObstaclesCleared: 0,
    totalChallengesCompleted: 0,
    totalSpecialsCreated: 0,
    totalSpecialCombos: 0,
    longestRunMoves: 0,
  };
}

export function createDefaultProgress(): PersistedProgress {
  return {
    version: CURRENT_SCHEMA_VERSION,
    language: 'tr',
    preferredMode: 'normal',
    currentHouseIndex: 0,
    currentRoomId: 'h1_living',
    normal: createDefaultModeProgress(),
    timeAttack: createDefaultModeProgress(),
    score: 0,
    highScore: 0,
    discoveredFurnitureIds: [],
    placedStyles: {},
    roomSurfaces: {},
    completedHouseIds: [],
    blueprintTokens: 0,
    boosters: { ...INITIAL_BOOSTERS },
    muted: false,
    musicEnabled: true,
    musicVolume: 100,
    sfxVolume: 100,
    endlessBestScore: 0,
    endlessRunCount: 0,
    endlessBestCombo: 0,
    endlessStats: createDefaultEndlessStats(),
    dailyChallenge: createDefaultDailyChallenge(),
    weeklyChallenge: createDefaultWeeklyChallenge(),
    loginCalendar: createDefaultLoginCalendar(),
    bonusLevelsCompleted: [],
    bonusBestScores: {},
    claimedMilestoneIds: [],
    claimedDesignGoalIds: [],
    unlockedAchievementIds: [],
    completedTutorials: [],
    lifetimeStats: createDefaultLifetimeStats(),
  };
}

/** Records a mechanic tutorial as completed so it never auto-interrupts again. */
export function markTutorialCompleted(
  progress: PersistedProgress,
  tutorialId: string
): PersistedProgress {
  if (!tutorialId || progress.completedTutorials.includes(tutorialId)) return progress;
  return {
    ...progress,
    completedTutorials: [...progress.completedTutorials, tutorialId],
  };
}

export function updateRoomSurface(
  progress: PersistedProgress,
  roomId: string,
  patch: Partial<RoomSurfacePref>
): PersistedProgress {
  const prev = progress.roomSurfaces[roomId] ?? { wallStyle: 0, floorStyle: 0 };
  const wallStyle =
    patch.wallStyle !== undefined
      ? Math.max(0, Math.min(WALL_FINISHES.length - 1, Math.round(patch.wallStyle)))
      : prev.wallStyle;
  const floorStyle =
    patch.floorStyle !== undefined
      ? Math.max(0, Math.min(FLOOR_FINISHES.length - 1, Math.round(patch.floorStyle)))
      : prev.floorStyle;
  return {
    ...progress,
    roomSurfaces: {
      ...progress.roomSurfaces,
      [roomId]: { wallStyle, floorStyle },
    },
  };
}

export function getModeProgress(progress: PersistedProgress, mode: GameMode): ModeProgressState {
  return mode === 'time_attack' ? progress.timeAttack : progress.normal;
}

/** Records the start of a new Endless run without touching Normal/Time Attack or furniture state. */
export function recordEndlessRunStart(progress: PersistedProgress): PersistedProgress {
  return {
    ...progress,
    endlessRunCount: progress.endlessRunCount + 1,
  };
}

/** Immediately updates Endless high score and best combo without mutating Normal/Time Attack/furniture. */
export function updateEndlessRecord(
  progress: PersistedProgress,
  runScore: number,
  runCombo?: number
): PersistedProgress {
  const safeScore = Math.max(0, Math.round(runScore));
  const safeCombo = runCombo !== undefined ? Math.max(0, Math.round(runCombo)) : 0;
  const nextBestScore = Math.max(progress.endlessBestScore, safeScore);
  const nextBestCombo = Math.max(progress.endlessBestCombo, safeCombo);
  if (
    nextBestScore === progress.endlessBestScore &&
    nextBestCombo === progress.endlessBestCombo
  ) {
    return progress;
  }
  return {
    ...progress,
    endlessBestScore: nextBestScore,
    endlessBestCombo: nextBestCombo,
  };
}

/**
 * Safely accumulates Endless Mode 3.0 lifetime stats and monotonically raises
 * personal records (highestPhase, longestRunMoves). Returns same ref if unchanged.
 */
export function updateEndlessStats(
  progress: PersistedProgress,
  patch: {
    phase?: number;
    obstaclesClearedDelta?: number;
    challengesCompletedDelta?: number;
    specialsCreatedDelta?: number;
    specialCombosDelta?: number;
    runMoves?: number;
  }
): PersistedProgress {
  const prev = progress.endlessStats ?? createDefaultEndlessStats();
  const safePhase =
    typeof patch.phase === 'number' && Number.isFinite(patch.phase)
      ? Math.max(1, Math.round(patch.phase))
      : 1;
  const safeMoves =
    typeof patch.runMoves === 'number' && Number.isFinite(patch.runMoves)
      ? Math.max(0, Math.round(patch.runMoves))
      : 0;
  const addPos = (v: number | undefined) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0;

  const next: EndlessStats = {
    highestPhase: Math.max(prev.highestPhase, safePhase),
    totalObstaclesCleared: prev.totalObstaclesCleared + addPos(patch.obstaclesClearedDelta),
    totalChallengesCompleted:
      prev.totalChallengesCompleted + addPos(patch.challengesCompletedDelta),
    totalSpecialsCreated: prev.totalSpecialsCreated + addPos(patch.specialsCreatedDelta),
    totalSpecialCombos: prev.totalSpecialCombos + addPos(patch.specialCombosDelta),
    longestRunMoves: Math.max(prev.longestRunMoves, safeMoves),
  };

  if (
    next.highestPhase === prev.highestPhase &&
    next.totalObstaclesCleared === prev.totalObstaclesCleared &&
    next.totalChallengesCompleted === prev.totalChallengesCompleted &&
    next.totalSpecialsCreated === prev.totalSpecialsCreated &&
    next.totalSpecialCombos === prev.totalSpecialCombos &&
    next.longestRunMoves === prev.longestRunMoves
  ) {
    return progress;
  }

  return {
    ...progress,
    endlessStats: next,
  };
}

export function recordModeLevelLaunch(
  progress: PersistedProgress,
  mode: GameMode,
  levelNumber: number
): PersistedProgress {
  if (mode === 'endless') return progress;
  const safeInput = Number.isFinite(levelNumber) ? levelNumber : 1;
  const safeLevel = Math.max(1, Math.min(TOTAL_LEVELS, Math.round(safeInput)));
  const prevMode = getModeProgress(progress, mode);
  const nextMode: ModeProgressState = {
    ...prevMode,
    currentLevel: safeLevel,
    maxUnlockedLevel: Math.max(prevMode.maxUnlockedLevel, safeLevel),
  };

  return mode === 'time_attack'
    ? { ...progress, timeAttack: nextMode }
    : { ...progress, normal: nextMode };
}

export function recordModeLevelWin(
  progress: PersistedProgress,
  mode: GameMode,
  params: {
    levelId: number;
    finalLevelScore: number;
    bonusPoints: number;
    earnedStars: number;
    discoveredFurnitureIds: string[];
  }
): PersistedProgress {
  if (mode === 'endless') return progress;
  const safeLevelInput = Number.isFinite(params.levelId) ? params.levelId : 1;
  const safeLevelId = Math.max(1, Math.min(TOTAL_LEVELS, Math.round(safeLevelInput)));
  const safeStarsInput = Number.isFinite(params.earnedStars) ? params.earnedStars : 1;
  const clampedStars = Math.max(1, Math.min(3, Math.round(safeStarsInput)));
  const safeFinalScore = Number.isFinite(params.finalLevelScore)
    ? Math.max(0, Math.round(params.finalLevelScore))
    : 0;
  const safeBonusPoints = Number.isFinite(params.bonusPoints)
    ? Math.max(0, Math.round(params.bonusPoints))
    : 0;

  const prevMode = getModeProgress(progress, mode);
  const rawPrevStars = prevMode.stars[safeLevelId];
  const prevStars =
    typeof rawPrevStars === 'number' && Number.isFinite(rawPrevStars)
      ? Math.max(0, Math.min(3, Math.round(rawPrevStars)))
      : 0;
  const rawPrevBest = prevMode.bestScores[safeLevelId];
  const prevBest =
    typeof rawPrevBest === 'number' && Number.isFinite(rawPrevBest)
      ? Math.max(0, Math.round(rawPrevBest))
      : 0;

  const gotNewThreeStar = clampedStars === 3 && prevStars < 3;

  const completedLevels = prevMode.completedLevels.includes(safeLevelId)
    ? prevMode.completedLevels
    : [...prevMode.completedLevels, safeLevelId];
  const nextUnlocked = Math.min(TOTAL_LEVELS, Math.max(prevMode.maxUnlockedLevel, safeLevelId + 1));
  const nextCurrent = Math.min(TOTAL_LEVELS, Math.max(prevMode.currentLevel, safeLevelId + 1));

  const nextMode: ModeProgressState = {
    currentLevel: nextCurrent,
    maxUnlockedLevel: nextUnlocked,
    completedLevels,
    stars: {
      ...prevMode.stars,
      [safeLevelId]: Math.max(prevStars, clampedStars),
    },
    bestScores: {
      ...prevMode.bestScores,
      [safeLevelId]: Math.max(prevBest, safeFinalScore),
    },
  };

  const discovered = new Set(progress.discoveredFurnitureIds);
  if (mode === 'normal') {
    for (const furnId of params.discoveredFurnitureIds) {
      discovered.add(furnId);
    }
  }

  const totalScore = progress.score + safeBonusPoints;

  return {
    ...progress,
    ...(mode === 'time_attack' ? { timeAttack: nextMode } : { normal: nextMode }),
    discoveredFurnitureIds: Array.from(discovered),
    boosters: gotNewThreeStar
      ? { ...progress.boosters, hammer: progress.boosters.hammer + 1 }
      : progress.boosters,
    score: totalScore,
    highScore: Math.max(progress.highScore, totalScore),
  };
}

export function recordLifetimeDelta(
  progress: PersistedProgress,
  delta: Partial<LifetimeStats>
): PersistedProgress {
  const prev = progress.lifetimeStats;
  return {
    ...progress,
    lifetimeStats: {
      matchesMade: prev.matchesMade + Math.max(0, Math.round(delta.matchesMade ?? 0)),
      bombsTriggered: prev.bombsTriggered + Math.max(0, Math.round(delta.bombsTriggered ?? 0)),
      rainbowsTriggered:
        prev.rainbowsTriggered + Math.max(0, Math.round(delta.rainbowsTriggered ?? 0)),
      specialCombos: prev.specialCombos + Math.max(0, Math.round(delta.specialCombos ?? 0)),
      frostCleared: prev.frostCleared + Math.max(0, Math.round(delta.frostCleared ?? 0)),
      ivyCleared: prev.ivyCleared + Math.max(0, Math.round(delta.ivyCleared ?? 0)),
      deliveriesCompleted:
        prev.deliveriesCompleted + Math.max(0, Math.round(delta.deliveriesCompleted ?? 0)),
      stonesCleared: prev.stonesCleared + Math.max(0, Math.round(delta.stonesCleared ?? 0)),
      chainsBroken: prev.chainsBroken + Math.max(0, Math.round(delta.chainsBroken ?? 0)),
      cratesOpened: prev.cratesOpened + Math.max(0, Math.round(delta.cratesOpened ?? 0)),
    },
  };
}

export function recordDailyChallengeWin(
  progress: PersistedProgress,
  params: {
    dateKey: string;
    yesterdayKey: string;
    score: number;
    rewardTokens: number;
    rewardBooster?: BoosterKey;
  }
): { progress: PersistedProgress; isFirstClearToday: boolean } {
  const prev = progress.dailyChallenge;
  const alreadyCompletedToday = prev.completedDates.includes(params.dateKey);
  const completedDates = alreadyCompletedToday
    ? prev.completedDates
    : [...prev.completedDates.slice(-29), params.dateKey];

  let nextStreak = prev.streak;
  if (!alreadyCompletedToday) {
    nextStreak = prev.lastCompletedDate === params.yesterdayKey ? prev.streak + 1 : 1;
  }
  const bestStreak = Math.max(prev.bestStreak, nextStreak);
  const bestScore = Math.max(prev.bestScore, Math.round(params.score));
  const tokensEarned = alreadyCompletedToday ? 0 : params.rewardTokens;

  const nextBoosters = { ...progress.boosters };
  if (!alreadyCompletedToday && params.rewardBooster) {
    nextBoosters[params.rewardBooster] = (nextBoosters[params.rewardBooster] ?? 0) + 1;
  }

  return {
    isFirstClearToday: !alreadyCompletedToday,
    progress: {
      ...progress,
      blueprintTokens: progress.blueprintTokens + tokensEarned,
      boosters: nextBoosters,
      dailyChallenge: {
        lastCompletedDate: params.dateKey,
        completedDates,
        streak: nextStreak,
        bestStreak,
        bestScore,
      },
    },
  };
}

export function recordWeeklyStageWin(
  progress: PersistedProgress,
  params: {
    weekKey: string;
    stageIndex: number;
    score: number;
    stageRewardTokens: number;
    grandRewardTokens: number;
  }
): { progress: PersistedProgress; completedAllFiveNow: boolean } {
  const prev =
    progress.weeklyChallenge.weekKey === params.weekKey
      ? progress.weeklyChallenge
      : createDefaultWeeklyChallenge(params.weekKey);

  const stage = Math.max(0, Math.min(4, Math.round(params.stageIndex)));
  const isNewStage = !prev.completedStages.includes(stage);
  const completedStages = isNewStage
    ? [...prev.completedStages, stage].sort((a, b) => a - b)
    : prev.completedStages;

  const bestScores = {
    ...prev.bestScores,
    [stage]: Math.max(prev.bestScores[stage] ?? 0, Math.round(params.score)),
  };

  const allDone = completedStages.length >= 5;
  const completedAllFiveNow = allDone && !prev.grandRewardClaimed;
  const tokensToAdd =
    (isNewStage ? params.stageRewardTokens : 0) +
    (completedAllFiveNow ? params.grandRewardTokens : 0);

  const nextBoosters = completedAllFiveNow
    ? {
        ...progress.boosters,
        hammer: progress.boosters.hammer + 1,
        paintbrush: progress.boosters.paintbrush + 1,
      }
    : progress.boosters;

  return {
    completedAllFiveNow,
    progress: {
      ...progress,
      blueprintTokens: progress.blueprintTokens + tokensToAdd,
      boosters: nextBoosters,
      weeklyChallenge: {
        weekKey: params.weekKey,
        completedStages,
        bestScores,
        grandRewardClaimed: prev.grandRewardClaimed || completedAllFiveNow,
      },
    },
  };
}

export function recordBonusLevelWin(
  progress: PersistedProgress,
  params: {
    bonusId: number;
    score: number;
    rewardTokens: number;
    rewardBooster?: BoosterKey;
  }
): { progress: PersistedProgress; isFirstClear: boolean } {
  const isFirstClear = !progress.bonusLevelsCompleted.includes(params.bonusId);
  const bonusLevelsCompleted = isFirstClear
    ? [...progress.bonusLevelsCompleted, params.bonusId]
    : progress.bonusLevelsCompleted;
  const bonusBestScores = {
    ...progress.bonusBestScores,
    [params.bonusId]: Math.max(progress.bonusBestScores[params.bonusId] ?? 0, Math.round(params.score)),
  };

  const nextBoosters = { ...progress.boosters };
  if (isFirstClear && params.rewardBooster) {
    nextBoosters[params.rewardBooster] = (nextBoosters[params.rewardBooster] ?? 0) + 1;
  }

  return {
    isFirstClear,
    progress: {
      ...progress,
      blueprintTokens: progress.blueprintTokens + (isFirstClear ? params.rewardTokens : 0),
      boosters: nextBoosters,
      bonusLevelsCompleted,
      bonusBestScores,
    },
  };
}

export function claimMilestoneReward(
  progress: PersistedProgress,
  milestoneId: string,
  rewardTokens: number,
  rewardBooster?: BoosterKey
): PersistedProgress {
  if (progress.claimedMilestoneIds.includes(milestoneId)) return progress;
  const nextBoosters = { ...progress.boosters };
  if (rewardBooster) {
    nextBoosters[rewardBooster] = (nextBoosters[rewardBooster] ?? 0) + 1;
  }
  return {
    ...progress,
    blueprintTokens: progress.blueprintTokens + Math.max(0, rewardTokens),
    boosters: nextBoosters,
    claimedMilestoneIds: [...progress.claimedMilestoneIds, milestoneId],
  };
}

export function unlockAchievements(
  progress: PersistedProgress,
  newlyUnlockedIds: string[],
  tokensEarned: number,
  boostersEarned?: Partial<Record<BoosterKey, number>>
): PersistedProgress {
  const fresh = newlyUnlockedIds.filter((id) => !progress.unlockedAchievementIds.includes(id));
  if (fresh.length === 0) return progress;
  const nextBoosters = { ...progress.boosters };
  if (boostersEarned) {
    for (const [key, count] of Object.entries(boostersEarned)) {
      const k = key as BoosterKey;
      const add = Math.max(0, Math.round(count ?? 0));
      if (add > 0) {
        nextBoosters[k] = (nextBoosters[k] ?? 0) + add;
      }
    }
  }
  return {
    ...progress,
    blueprintTokens: progress.blueprintTokens + Math.max(0, tokensEarned),
    boosters: nextBoosters,
    unlockedAchievementIds: [...progress.unlockedAchievementIds, ...fresh],
  };
}

function clampLevelNumber(n: unknown, fallback = 1): number {
  const parsed = typeof n === 'string' && n.trim() !== '' ? Number(n) : n;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(TOTAL_LEVELS, Math.round(parsed)));
}

function sanitizeLevelIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  for (const item of raw) {
    const num = typeof item === 'string' && item.trim() !== '' ? Number(item) : item;
    if (typeof num === 'number' && Number.isFinite(num)) {
      const id = Math.round(num);
      if (Number.isInteger(id) && id >= 1 && id <= TOTAL_LEVELS) {
        seen.add(id);
      }
    }
  }
  return Array.from(seen);
}

function sanitizeNumericMap(
  raw: unknown,
  maxVal?: number,
  omitZero = false
): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    const id = Number(k);
    const val = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
    if (
      Number.isInteger(id) &&
      id >= 1 &&
      id <= TOTAL_LEVELS &&
      typeof val === 'number' &&
      Number.isFinite(val) &&
      val >= 0
    ) {
      const rounded = Math.round(val);
      const clamped = maxVal !== undefined ? Math.max(0, Math.min(maxVal, rounded)) : rounded;
      if (omitZero && clamped <= 0) continue;
      out[id] = clamped;
    }
  }
  return out;
}

function sanitizeModeProgress(raw: unknown): ModeProgressState {
  if (!raw || typeof raw !== 'object') return createDefaultModeProgress();
  const obj = raw as Partial<ModeProgressState>;
  const completedSet = new Set<number>(sanitizeLevelIds(obj.completedLevels));
  const stars = sanitizeNumericMap(obj.stars, 3, true);
  const bestScores = sanitizeNumericMap(obj.bestScores);

  // Any level with recorded earned stars (>= 1) is completed
  for (const key of Object.keys(stars)) {
    const lvlId = Number(key);
    if (stars[lvlId] >= 1) {
      completedSet.add(lvlId);
    }
  }

  // Reconstruct completion & star count ONLY from genuine saved bestScores records
  // when stars[lvlId] is missing (never fabricate stars solely from maxUnlockedLevel or currentLevel,
  // and never overwrite an already-recorded valid star count)
  for (const key of Object.keys(bestScores)) {
    const lvlId = Number(key);
    const levelDef = LEVELS[lvlId - 1];
    if (!levelDef) continue;
    const score = bestScores[lvlId];
    const scoreStars = calculateStars(score, levelDef.starThresholds);
    if (scoreStars >= 1) {
      completedSet.add(lvlId);
      if ((stars[lvlId] ?? 0) <= 0) {
        stars[lvlId] = scoreStars;
      }
    }
  }

  // Guarantee every genuinely completed level has at least 1 star when its star entry is missing
  for (const lvlId of completedSet) {
    if ((stars[lvlId] ?? 0) <= 0) {
      const levelDef = LEVELS[lvlId - 1];
      const score = bestScores[lvlId];
      const scoreStars =
        levelDef && typeof score === 'number' && score > 0
          ? calculateStars(score, levelDef.starThresholds)
          : 0;
      stars[lvlId] = Math.max(scoreStars, 1);
    }
  }

  const completedLevels = Array.from(completedSet).sort((a, b) => a - b);
  const maxCompleted = completedLevels.length > 0 ? completedLevels[completedLevels.length - 1] : 0;
  const minUnlockedFromClears = maxCompleted > 0 ? Math.min(TOTAL_LEVELS, maxCompleted + 1) : 1;
  const maxUnlockedLevel = Math.max(
    minUnlockedFromClears,
    clampLevelNumber(obj.maxUnlockedLevel, 1)
  );
  const currentLevel = Math.min(
    maxUnlockedLevel,
    clampLevelNumber(obj.currentLevel, maxUnlockedLevel)
  );

  return {
    currentLevel,
    maxUnlockedLevel,
    completedLevels,
    bestScores,
    stars,
  };
}

/**
 * Safely migrates v1–v8 saves (including legacy CasaMatch saves) into v8 schema
 * with strictly isolated Normal and Time Attack progression states.
 */
export function migrateProgress(raw: unknown): PersistedProgress {
  const defaults = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return defaults;
  const parsed = raw as LegacyProgressShape;

  const rawVersion: unknown = parsed.version;
  const parsedVersion =
    typeof rawVersion === 'string' && rawVersion.trim() !== ''
      ? Number(rawVersion)
      : rawVersion;
  const hasValidNumericVersion =
    typeof parsedVersion === 'number' &&
    Number.isInteger(parsedVersion) &&
    parsedVersion >= 1;
  const hasKnownShape =
    hasValidNumericVersion ||
    (parsedVersion === undefined &&
      Boolean(
        parsed.normal ||
          Array.isArray(parsed.completedLevelIds) ||
          Array.isArray(parsed.discoveredFurnitureIds)
      ));

  if (!hasKnownShape) {
    return defaults;
  }

  const language = parsed.language === 'en' ? 'en' : 'tr';
  const remapSlotId = (id: string): string => LEGACY_SLOT_MAP[id] ?? id;

  const discoveredSet = new Set<string>();
  if (Array.isArray(parsed.discoveredFurnitureIds)) {
    for (const id of parsed.discoveredFurnitureIds) {
      if (typeof id === 'string') discoveredSet.add(remapSlotId(id));
    }
  }

  const placedStyles: Record<string, number> = {};
  if (parsed.placedStyles && typeof parsed.placedStyles === 'object') {
    for (const [k, v] of Object.entries(parsed.placedStyles)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 2) {
        placedStyles[remapSlotId(k)] = Math.round(v);
      }
    }
  }

  // Normal mode: use explicit v5+ structure if present, else migrate legacy flat progress through sanitizeModeProgress
  let normal: ModeProgressState;
  if (parsed.normal && typeof parsed.normal === 'object') {
    normal = sanitizeModeProgress(parsed.normal);
  } else {
    const legacyCurrent =
      typeof parsed.currentLevelIndex === 'number' && Number.isFinite(parsed.currentLevelIndex)
        ? clampLevelNumber(parsed.currentLevelIndex + 1, 1)
        : 1;
    const legacyUnlocked =
      typeof parsed.highestLevelUnlocked === 'number' && Number.isFinite(parsed.highestLevelUnlocked)
        ? clampLevelNumber(parsed.highestLevelUnlocked + 1, 1)
        : 1;
    normal = sanitizeModeProgress({
      currentLevel: legacyCurrent,
      maxUnlockedLevel: Math.max(legacyUnlocked, legacyCurrent),
      completedLevels: parsed.completedLevelIds,
      stars: parsed.levelStars,
      bestScores: parsed.levelBestScores,
    });
  }

  // Time Attack mode: use explicit v5+ structure if present, else migrate only legacy timeAttack fields,
  // or initialize cleanly at Level 1 if never played.
  let timeAttack: ModeProgressState;
  if (parsed.timeAttack && typeof parsed.timeAttack === 'object') {
    timeAttack = sanitizeModeProgress(parsed.timeAttack);
  } else {
    const legacyTimeClears = sanitizeLevelIds(parsed.timeAttackClears);
    const legacyTimeBests = sanitizeNumericMap(parsed.timeAttackBestScores);
    if (legacyTimeClears.length > 0 || Object.keys(legacyTimeBests).length > 0) {
      const maxCleared = legacyTimeClears.length > 0 ? Math.max(...legacyTimeClears) : 0;
      const maxUnlockedLevel = Math.min(TOTAL_LEVELS, Math.max(1, maxCleared + 1));
      timeAttack = sanitizeModeProgress({
        currentLevel: maxUnlockedLevel,
        maxUnlockedLevel,
        completedLevels: legacyTimeClears,
        bestScores: legacyTimeBests,
        stars: {},
      });
    } else {
      timeAttack = createDefaultModeProgress();
    }
  }

  const boosters = {
    hammer:
      typeof parsed.boosters?.hammer === 'number'
        ? Math.max(0, Math.round(parsed.boosters.hammer))
        : defaults.boosters.hammer,
    paintbrush:
      typeof parsed.boosters?.paintbrush === 'number'
        ? Math.max(0, Math.round(parsed.boosters.paintbrush))
        : defaults.boosters.paintbrush,
    extraMoves:
      typeof parsed.boosters?.extraMoves === 'number'
        ? Math.max(0, Math.round(parsed.boosters.extraMoves))
        : defaults.boosters.extraMoves,
    shuffle:
      typeof parsed.boosters?.shuffle === 'number'
        ? Math.max(0, Math.round(parsed.boosters.shuffle))
        : defaults.boosters.shuffle,
  };

  return {
    version: CURRENT_SCHEMA_VERSION,
    language,
    preferredMode:
      parsed.preferredMode === 'time_attack'
        ? 'time_attack'
        : parsed.preferredMode === 'endless'
          ? 'endless'
          : 'normal',
    currentHouseIndex:
      typeof parsed.currentHouseIndex === 'number'
        ? Math.max(0, Math.min(TOTAL_HOUSES - 1, Math.round(parsed.currentHouseIndex)))
        : 0,
    currentRoomId: typeof parsed.currentRoomId === 'string' ? parsed.currentRoomId : 'h1_living',
    normal,
    timeAttack,
    score: typeof parsed.score === 'number' ? Math.max(0, Math.round(parsed.score)) : 0,
    highScore: typeof parsed.highScore === 'number' ? Math.max(0, Math.round(parsed.highScore)) : 0,
    discoveredFurnitureIds: Array.from(discoveredSet),
    placedStyles,
    roomSurfaces: (() => {
      const out: Record<string, RoomSurfacePref> = {};
      if (parsed.roomSurfaces && typeof parsed.roomSurfaces === 'object') {
        for (const [roomId, pref] of Object.entries(parsed.roomSurfaces)) {
          if (pref && typeof pref === 'object') {
            const p = pref as Partial<RoomSurfacePref>;
            out[roomId] = {
              wallStyle:
                typeof p.wallStyle === 'number' && Number.isFinite(p.wallStyle)
                  ? Math.max(0, Math.min(WALL_FINISHES.length - 1, Math.round(p.wallStyle)))
                  : 0,
              floorStyle:
                typeof p.floorStyle === 'number' && Number.isFinite(p.floorStyle)
                  ? Math.max(0, Math.min(FLOOR_FINISHES.length - 1, Math.round(p.floorStyle)))
                  : 0,
            };
          }
        }
      }
      return out;
    })(),
    completedHouseIds: Array.isArray(parsed.completedHouseIds)
      ? parsed.completedHouseIds.filter((x): x is string => typeof x === 'string')
      : [],
    blueprintTokens:
      typeof parsed.blueprintTokens === 'number'
        ? Math.max(0, Math.round(parsed.blueprintTokens))
        : 0,
    boosters,
    ...resolveMigratedAudioSettings(parsed),
    endlessBestScore:
      typeof parsed.endlessBestScore === 'number' && Number.isFinite(parsed.endlessBestScore)
        ? Math.max(0, Math.round(parsed.endlessBestScore))
        : 0,
    endlessRunCount:
      typeof parsed.endlessRunCount === 'number' && Number.isFinite(parsed.endlessRunCount)
        ? Math.max(0, Math.round(parsed.endlessRunCount))
        : 0,
    endlessBestCombo:
      typeof parsed.endlessBestCombo === 'number' && Number.isFinite(parsed.endlessBestCombo)
        ? Math.max(0, Math.round(parsed.endlessBestCombo))
        : 0,
    endlessStats: (() => {
      const rawStats = (parsed as { endlessStats?: unknown }).endlessStats;
      if (!rawStats || typeof rawStats !== 'object') return createDefaultEndlessStats();
      const s = rawStats as Partial<EndlessStats>;
      const num = (v: unknown, min = 0) =>
        typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.round(v)) : min;
      return {
        highestPhase: num(s.highestPhase, 1),
        totalObstaclesCleared: num(s.totalObstaclesCleared, 0),
        totalChallengesCompleted: num(s.totalChallengesCompleted, 0),
        totalSpecialsCreated: num(s.totalSpecialsCreated, 0),
        totalSpecialCombos: num(s.totalSpecialCombos, 0),
        longestRunMoves: num(s.longestRunMoves, 0),
      };
    })(),
    dailyChallenge: (() => {
      const rawDaily = parsed.dailyChallenge;
      if (!rawDaily || typeof rawDaily !== 'object') return createDefaultDailyChallenge();
      return {
        lastCompletedDate:
          typeof rawDaily.lastCompletedDate === 'string' ? rawDaily.lastCompletedDate : null,
        completedDates: Array.isArray(rawDaily.completedDates)
          ? rawDaily.completedDates.filter((d): d is string => typeof d === 'string').slice(-30)
          : [],
        streak:
          typeof rawDaily.streak === 'number' && Number.isFinite(rawDaily.streak)
            ? Math.max(0, Math.round(rawDaily.streak))
            : 0,
        bestStreak:
          typeof rawDaily.bestStreak === 'number' && Number.isFinite(rawDaily.bestStreak)
            ? Math.max(0, Math.round(rawDaily.bestStreak))
            : 0,
        bestScore:
          typeof rawDaily.bestScore === 'number' && Number.isFinite(rawDaily.bestScore)
            ? Math.max(0, Math.round(rawDaily.bestScore))
            : 0,
      };
    })(),
    weeklyChallenge: (() => {
      const rawWeekly = parsed.weeklyChallenge;
      if (!rawWeekly || typeof rawWeekly !== 'object') return createDefaultWeeklyChallenge();
      const stages = Array.isArray(rawWeekly.completedStages)
        ? Array.from(
            new Set(
              rawWeekly.completedStages
                .filter((s): s is number => typeof s === 'number' && Number.isFinite(s))
                .map((s) => Math.max(0, Math.min(4, Math.round(s))))
            )
          )
        : [];
      return {
        weekKey: typeof rawWeekly.weekKey === 'string' ? rawWeekly.weekKey : '',
        completedStages: stages,
        bestScores: sanitizeNumericMap(rawWeekly.bestScores),
        grandRewardClaimed: Boolean(rawWeekly.grandRewardClaimed),
      };
    })(),
    loginCalendar: (() => {
      const rawCal = parsed.loginCalendar;
      if (!rawCal || typeof rawCal !== 'object') return createDefaultLoginCalendar();
      return {
        lastClaimDate:
          typeof rawCal.lastClaimDate === 'string' ? rawCal.lastClaimDate : null,
        streakDay:
          typeof rawCal.streakDay === 'number' && Number.isFinite(rawCal.streakDay)
            ? Math.max(0, Math.min(7, Math.round(rawCal.streakDay)))
            : 0,
        totalDaysClaimed:
          typeof rawCal.totalDaysClaimed === 'number' && Number.isFinite(rawCal.totalDaysClaimed)
            ? Math.max(0, Math.round(rawCal.totalDaysClaimed))
            : 0,
      };
    })(),
    bonusLevelsCompleted: sanitizeLevelIds(parsed.bonusLevelsCompleted),
    bonusBestScores: sanitizeNumericMap(parsed.bonusBestScores),
    claimedMilestoneIds: Array.isArray(parsed.claimedMilestoneIds)
      ? parsed.claimedMilestoneIds.filter((s): s is string => typeof s === 'string')
      : [],
    claimedDesignGoalIds: Array.isArray(parsed.claimedDesignGoalIds)
      ? Array.from(new Set(parsed.claimedDesignGoalIds.filter((s): s is string => typeof s === 'string' && s.length <= 100)))
      : [],
    unlockedAchievementIds: Array.isArray(parsed.unlockedAchievementIds)
      ? parsed.unlockedAchievementIds.filter((s): s is string => typeof s === 'string')
      : [],
    completedTutorials: Array.isArray(parsed.completedTutorials)
      ? Array.from(
          new Set(
            parsed.completedTutorials.filter(
              (s): s is string => typeof s === 'string' && s.length > 0 && s.length <= 48
            )
          )
        )
      : [],
    lifetimeStats: (() => {
      const rawStats = parsed.lifetimeStats;
      if (!rawStats || typeof rawStats !== 'object') return createDefaultLifetimeStats();
      const num = (v: unknown) =>
        typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0;
      return {
        matchesMade: num(rawStats.matchesMade),
        bombsTriggered: num(rawStats.bombsTriggered),
        rainbowsTriggered: num(rawStats.rainbowsTriggered),
        specialCombos: num(rawStats.specialCombos),
        frostCleared: num(rawStats.frostCleared),
        ivyCleared: num(rawStats.ivyCleared),
        deliveriesCompleted: num(rawStats.deliveriesCompleted),
        stonesCleared: num(rawStats.stonesCleared),
        chainsBroken: num(rawStats.chainsBroken),
        cratesOpened: num(rawStats.cratesOpened),
      };
    })(),
  };
}

let lastSavedJson: string | null = null;

function readStoredSchemaVersion(rawJson: string | null): number | null {
  if (!rawJson) return null;
  try {
    const parsed = JSON.parse(rawJson) as { version?: unknown } | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const rawVersion = parsed.version;
    const num =
      typeof rawVersion === 'string' && rawVersion.trim() !== ''
        ? Number(rawVersion)
        : rawVersion;
    if (typeof num === 'number' && Number.isInteger(num) && num >= 1) {
      return num;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadProgress(): PersistedProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const diskVersion = readStoredSchemaVersion(raw);
      const migrated = migrateProgress(parsed);
      if (diskVersion !== null && diskVersion >= CURRENT_SCHEMA_VERSION) {
        // Already at current or newer schema: preserve disk verbatim without overwriting
        lastSavedJson = raw;
        return migrated;
      }
      lastSavedJson = null;
      saveProgress(migrated);
      return migrated;
    }
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const migrated = migrateProgress(JSON.parse(legacyRaw));
        lastSavedJson = null;
        saveProgress(migrated);
        return migrated;
      }
    }
    lastSavedJson = null;
    return createDefaultProgress();
  } catch {
    if (raw) {
      try {
        if (!window.localStorage.getItem(CORRUPT_BACKUP_KEY)) {
          window.localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
        }
      } catch {
        // Ignore backup quota errors
      }
    }
    lastSavedJson = null;
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PersistedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    const existingRaw = window.localStorage.getItem(STORAGE_KEY);
    const existingVersion = readStoredSchemaVersion(existingRaw);
    if (existingVersion !== null && existingVersion > CURRENT_SCHEMA_VERSION) {
      // Never allow an older client build to downgrade or overwrite a newer schema on disk
      return;
    }
    const serialized = JSON.stringify({ ...progress, version: CURRENT_SCHEMA_VERSION });
    if (serialized === lastSavedJson) return;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    lastSavedJson = serialized;
  } catch {
    // Ignore storage quota errors
  }
}

export interface ClearProgressStorageAdapter {
  getItem?(key: string): string | null;
  setItem?(key: string, value: string): void;
  removeItem(key: string): void;
}

export type TryClearProgressResult =
  | { ok: true; progress: PersistedProgress }
  | { ok: false; error: string };

export function tryClearProgress(
  preserveLanguage?: 'tr' | 'en',
  storageOverride?: ClearProgressStorageAdapter | null
): TryClearProgressResult {
  const storage: ClearProgressStorageAdapter | null | undefined =
    storageOverride !== undefined
      ? storageOverride
      : typeof window !== 'undefined'
        ? (() => {
            try {
              return window.localStorage ?? null;
            } catch {
              return null;
            }
          })()
        : undefined;

  if (storageOverride !== undefined && !storage) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  if (typeof window !== 'undefined' && storageOverride === undefined && !storage) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }

  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
      storage.removeItem(CORRUPT_BACKUP_KEY);
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        storage.removeItem(legacyKey);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : 'Failed to clear game progress from storage.';
      return { ok: false, error: msg };
    }
  }

  lastSavedJson = null;
  const fresh = createDefaultProgress();
  if (preserveLanguage) fresh.language = preserveLanguage;
  return { ok: true, progress: fresh };
}

export function clearProgress(preserveLanguage?: 'tr' | 'en'): PersistedProgress {
  const res = tryClearProgress(preserveLanguage);
  if (res.ok) return res.progress;
  lastSavedJson = null;
  const fresh = createDefaultProgress();
  if (preserveLanguage) fresh.language = preserveLanguage;
  return fresh;
}

