import { getLevelInfo } from './levelSystem.js';
import { calculateStreak } from './xpSystem.js';

export const ACHIEVEMENTS = [
  {
    id: 'first_steps',
    title: 'First Steps',
    description: 'Complete 1,000 steps.',
    metric: 'totalSteps',
    target: 1000,
    unit: 'steps',
    icon: 'Footprints',
    tier: 'Common',
  },
  {
    id: 'push_master',
    title: 'Push Master',
    description: 'Complete 50 push-ups.',
    metric: 'totalPushups',
    target: 50,
    unit: 'push-ups',
    icon: 'Dumbbell',
    tier: 'Rare',
  },
  {
    id: 'squat_hero',
    title: 'Squat Hero',
    description: 'Complete 50 squats.',
    metric: 'totalSquats',
    target: 50,
    unit: 'squats',
    icon: 'Zap',
    tier: 'Rare',
  },
  {
    id: 'marathon_beginner',
    title: 'Marathon Beginner',
    description: 'Run 5 KM total distance.',
    metric: 'totalRunKm',
    target: 5,
    unit: 'km',
    icon: 'Flame',
    tier: 'Epic',
  },
  {
    id: 'cycling_explorer',
    title: 'Cycling Explorer',
    description: 'Cycle 10 KM total distance.',
    metric: 'totalCycleKm',
    target: 10,
    unit: 'km',
    icon: 'Bike',
    tier: 'Epic',
  },
  {
    id: 'jump_master',
    title: 'Jump Master',
    description: 'Complete 100 skips.',
    metric: 'totalSkips',
    target: 100,
    unit: 'skips',
    icon: 'Sparkles',
    tier: 'Rare',
  },
  {
    id: 'xp_hunter',
    title: 'XP Hunter',
    description: 'Earn 500 total XP.',
    metric: 'totalXp',
    target: 500,
    unit: 'XP',
    icon: 'Target',
    tier: 'Rare',
  },
  {
    id: 'warrior',
    title: 'Warrior',
    description: 'Reach Level 2 (Warrior).',
    metric: 'level',
    target: 2,
    unit: 'level',
    icon: 'Shield',
    tier: 'Epic',
  },
  {
    id: 'champion',
    title: 'Champion',
    description: 'Reach Level 3 (Champion).',
    metric: 'level',
    target: 3,
    unit: 'level',
    icon: 'Crown',
    tier: 'Legendary',
  },
  {
    id: 'consistency_king',
    title: 'Consistency King',
    description: 'Exercise for 7 consecutive days.',
    metric: 'streakDays',
    target: 7,
    unit: 'days',
    icon: 'CalendarCheck',
    tier: 'Legendary',
  },
];

export function buildAchievementBaseline(stats) {
  const levelInfo = getLevelInfo(stats.totalXp || 0);
  const streakDays = calculateStreak(stats.activeDates || []);
  return {
    totalSteps: stats.totalSteps || 0,
    totalPushups: stats.totalPushups || 0,
    totalSquats: stats.totalSquats || 0,
    totalRunKm: stats.totalRunKm || 0,
    totalCycleKm: stats.totalCycleKm || 0,
    totalSkips: stats.totalSkips || 0,
    totalXp: stats.totalXp || 0,
    level: levelInfo.level,
    streakDays,
  };
}

export function evaluateAchievements(stats, currentlyUnlocked = []) {
  const levelInfo = getLevelInfo(stats.totalXp || 0);
  const streakDays = calculateStreak(stats.activeDates || []);
  const baseline = stats.achievementBaseline || null;

  const rawValues = {
    totalSteps: stats.totalSteps || 0,
    totalPushups: stats.totalPushups || 0,
    totalSquats: stats.totalSquats || 0,
    totalRunKm: stats.totalRunKm || 0,
    totalCycleKm: stats.totalCycleKm || 0,
    totalSkips: stats.totalSkips || 0,
    totalXp: stats.totalXp || 0,
    level: levelInfo.level,
    streakDays,
  };

  const metricValues = baseline
    ? {
        totalSteps: Math.max(0, rawValues.totalSteps - (baseline.totalSteps || 0)),
        totalPushups: Math.max(0, rawValues.totalPushups - (baseline.totalPushups || 0)),
        totalSquats: Math.max(0, rawValues.totalSquats - (baseline.totalSquats || 0)),
        totalRunKm: Math.max(0, Number((rawValues.totalRunKm - (baseline.totalRunKm || 0)).toFixed(3))),
        totalCycleKm: Math.max(0, Number((rawValues.totalCycleKm - (baseline.totalCycleKm || 0)).toFixed(3))),
        totalSkips: Math.max(0, rawValues.totalSkips - (baseline.totalSkips || 0)),
        totalXp: Math.max(0, rawValues.totalXp - (baseline.totalXp || 0)),
        level: rawValues.level > (baseline.level || 1) ? rawValues.level : 0,
        streakDays: Math.max(0, rawValues.streakDays - (baseline.streakDays || 0)),
      }
    : rawValues;

  const unlockedSet = new Set(currentlyUnlocked);
  const newlyUnlocked = [];

  const statuses = ACHIEVEMENTS.map((ach) => {
    const current = metricValues[ach.metric] ?? 0;
    const reached = current >= ach.target;
    const unlocked = unlockedSet.has(ach.id) || reached;

    if (reached && !unlockedSet.has(ach.id)) {
      newlyUnlocked.push(ach);
    }

    const progress = Math.min(100, Math.max(0, (current / ach.target) * 100));
    return { ...ach, current, progress, unlocked };
  });

  return { statuses, newlyUnlocked, streakDays };
}
