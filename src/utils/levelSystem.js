export const LEVELS = [
  { level: 1, title: 'Rookie', minXp: 0, badge: 'LV.1', tagline: 'Initiated into real-world training' },
  { level: 2, title: 'Warrior', minXp: 500, badge: 'LV.2', tagline: 'Forged through consistent effort' },
  { level: 3, title: 'Champion', minXp: 1500, badge: 'LV.3', tagline: 'Proven across strength and endurance' },
  { level: 4, title: 'Legend', minXp: 3000, badge: 'LV.4', tagline: 'Relentless discipline in every session' },
  { level: 5, title: 'Master', minXp: 6000, badge: 'LV.5', tagline: 'Peak real-life athletic mastery' },
];

export function getLevelInfo(totalXp = 0) {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let currentLevel = LEVELS[0];
  let nextLevel = LEVELS[1] || null;

  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i].minXp) {
      currentLevel = LEVELS[i];
      nextLevel = LEVELS[i + 1] || null;
    }
  }

  if (!nextLevel) {
    return {
      level: currentLevel.level,
      title: currentLevel.title,
      badge: currentLevel.badge,
      tagline: currentLevel.tagline,
      minXp: currentLevel.minXp,
      nextLevel: null,
      xpIntoLevel: safeXp - currentLevel.minXp,
      xpRequiredForNext: 0,
      xpRemaining: 0,
      progressPercent: 100,
    };
  }

  const levelSpan = nextLevel.minXp - currentLevel.minXp;
  const xpIntoLevel = safeXp - currentLevel.minXp;
  const xpRemaining = Math.max(0, nextLevel.minXp - safeXp);
  const progressPercent = Math.min(100, Math.max(0, (xpIntoLevel / levelSpan) * 100));

  return {
    level: currentLevel.level,
    title: currentLevel.title,
    badge: currentLevel.badge,
    tagline: currentLevel.tagline,
    minXp: currentLevel.minXp,
    nextLevel,
    xpIntoLevel,
    xpRequiredForNext: levelSpan,
    xpRemaining,
    progressPercent,
  };
}
