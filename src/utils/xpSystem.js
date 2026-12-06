export const EXERCISE_TYPES = {
  AUTO_MOTION: 'auto_motion',
  PUSHUPS: 'pushups',
  SQUATS: 'squats',
  WALKING: 'walking',
  RUNNING: 'running',
  CYCLING: 'cycling',
  SKIPPING: 'skipping',
};

export const EXERCISE_META = {
  [EXERCISE_TYPES.AUTO_MOTION]: {
    id: EXERCISE_TYPES.AUTO_MOTION,
    name: 'Auto Motion',
    shortName: 'Auto Fit',
    trackingMethod: 'Auto Sensor + GPS',
    xpRuleLabel: 'Auto Walk / Run / Cycle XP',
    description:
      'Google Fit-style passive motion classifier tracking Move Minutes, Heart Points, steps & optional GPS distance.',
  },
  [EXERCISE_TYPES.PUSHUPS]: {
    id: EXERCISE_TYPES.PUSHUPS,
    name: 'Push-Ups',
    shortName: 'Push-Ups',
    trackingMethod: 'AI Camera Pose',
    xpRuleLabel: '10 push-ups = 10 XP',
    description: 'MediaPipe Pose Landmarker tracks shoulder, elbow & wrist angles.',
  },
  [EXERCISE_TYPES.SQUATS]: {
    id: EXERCISE_TYPES.SQUATS,
    name: 'Squats',
    shortName: 'Squats',
    trackingMethod: 'AI Camera Pose',
    xpRuleLabel: '10 squats = 10 XP',
    description: 'MediaPipe Pose Landmarker tracks hip, knee & ankle flexion.',
  },
  [EXERCISE_TYPES.WALKING]: {
    id: EXERCISE_TYPES.WALKING,
    name: 'Walking',
    shortName: 'Walking',
    trackingMethod: 'Device Motion Sensor',
    xpRuleLabel: '1000 steps = 20 XP',
    description: 'Accelerometer peak detection estimates real-world steps.',
  },
  [EXERCISE_TYPES.RUNNING]: {
    id: EXERCISE_TYPES.RUNNING,
    name: 'Running',
    shortName: 'Running',
    trackingMethod: 'Browser GPS',
    xpRuleLabel: '1 KM running = 30 XP',
    description: 'High-accuracy Geolocation tracks distance, duration & pace.',
  },
  [EXERCISE_TYPES.CYCLING]: {
    id: EXERCISE_TYPES.CYCLING,
    name: 'Cycling',
    shortName: 'Cycling',
    trackingMethod: 'Browser GPS',
    xpRuleLabel: '1 KM cycling = 15 XP',
    description: 'Geolocation tracks route distance, duration & average speed.',
  },
  [EXERCISE_TYPES.SKIPPING]: {
    id: EXERCISE_TYPES.SKIPPING,
    name: 'Skipping',
    shortName: 'Skipping',
    trackingMethod: 'AI Camera Pose',
    xpRuleLabel: '50 skips = 10 XP',
    description: 'Vertical pose state machine detects real jump cycles.',
  },
};

export const PRESET_AVATARS = [
  { id: 'striker', name: 'Striker', role: 'Agility Class', src: '/avatars/striker.svg' },
  { id: 'vanguard', name: 'Vanguard', role: 'Strength Class', src: '/avatars/vanguard.svg' },
  { id: 'strider', name: 'Strider', role: 'Endurance Class', src: '/avatars/strider.svg' },
  { id: 'apex', name: 'Apex', role: 'Hybrid Class', src: '/avatars/apex.svg' },
  { id: 'ranger', name: 'Ranger', role: 'Precision Class', src: '/avatars/ranger.svg' },
  { id: 'titan', name: 'Titan', role: 'Power Class', src: '/avatars/titan.svg' },
];

export const DEFAULT_SETTINGS = {
  theme: 'emerald',
  soundEnabled: true,
  compactCards: false,
};

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyDailyStats(dateKey = getLocalDateKey()) {
  return {
    dateKey,
    steps: 0,
    pushups: 0,
    squats: 0,
    runKm: 0,
    cycleKm: 0,
    skips: 0,
    moveMinutes: 0,
    heartPoints: 0,
    calories: 0,
    workouts: 0,
    xpEarned: 0,
  };
}

export function createInitialPlayerStats() {
  return {
    totalXp: 0,
    totalWorkouts: 0,
    totalSteps: 0,
    totalPushups: 0,
    totalSquats: 0,
    totalRunKm: 0,
    totalCycleKm: 0,
    totalSkips: 0,
    totalMoveMinutes: 0,
    totalHeartPoints: 0,
    totalCalories: 0,
    unlockedAchievements: [],
    achievementUnlockDates: {},
    activeDates: [],
    awardedActivityIds: [],
    daily: createEmptyDailyStats(getLocalDateKey()),
  };
}

export function calculateWorkoutXp({
  type,
  reps = 0,
  distanceKm = 0,
  steps = 0,
  runDistanceKm = 0,
  cycleDistanceKm = 0,
  verified = true,
}) {
  if (!verified) return 0;

  switch (type) {
    case EXERCISE_TYPES.PUSHUPS:
      return reps > 0 ? Math.floor(reps) : 0;
    case EXERCISE_TYPES.SQUATS:
      return reps > 0 ? Math.floor(reps) : 0;
    case EXERCISE_TYPES.RUNNING:
      return distanceKm >= 0.02 ? Math.max(1, Math.round(distanceKm * 30)) : 0;
    case EXERCISE_TYPES.CYCLING:
      return distanceKm >= 0.03 ? Math.max(1, Math.round(distanceKm * 15)) : 0;
    case EXERCISE_TYPES.SKIPPING:
      return reps >= 5 ? Math.floor((reps / 50) * 10) : 0;
    case EXERCISE_TYPES.WALKING:
      return steps >= 50 ? Math.floor((steps / 1000) * 20) : 0;
    case EXERCISE_TYPES.AUTO_MOTION: {
      const stepXp = steps >= 50 ? Math.floor((steps / 1000) * 20) : 0;
      const runXp = runDistanceKm >= 0.02 ? Math.round(runDistanceKm * 30) : 0;
      const cycleXp = cycleDistanceKm >= 0.03 ? Math.round(cycleDistanceKm * 15) : 0;
      const remainingDist = Math.max(0, distanceKm - runDistanceKm - cycleDistanceKm);
      const walkGpsXp = remainingDist >= 0.05 && stepXp === 0 ? Math.round(remainingDist * 15) : 0;
      return stepXp + runXp + cycleXp + walkGpsXp;
    }
    default:
      return 0;
  }
}

export function estimateWorkoutCalories({ type, reps = 0, distanceKm = 0, steps = 0, heartPoints = 0 }) {
  switch (type) {
    case EXERCISE_TYPES.PUSHUPS:
      return Math.round(reps * 0.45);
    case EXERCISE_TYPES.SQUATS:
      return Math.round(reps * 0.4);
    case EXERCISE_TYPES.WALKING:
      return Math.round(steps * 0.04);
    case EXERCISE_TYPES.RUNNING:
      return Math.round(distanceKm * 62);
    case EXERCISE_TYPES.CYCLING:
      return Math.round(distanceKm * 28);
    case EXERCISE_TYPES.SKIPPING:
      return Math.round(reps * 0.14);
    case EXERCISE_TYPES.AUTO_MOTION:
      return Math.round(steps * 0.04 + distanceKm * 35 + heartPoints * 3.5);
    default:
      return 0;
  }
}

export function calculateStreak(activeDates = []) {
  if (!activeDates.length) return 0;
  const uniqueSorted = [...new Set(activeDates)].sort().reverse();
  const todayKey = getLocalDateKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  if (uniqueSorted[0] !== todayKey && uniqueSorted[0] !== yesterdayKey) {
    return 0;
  }

  let streak = 1;
  const cursor = new Date(`${uniqueSorted[0]}T00:00:00`);

  for (let i = 1; i < uniqueSorted.length; i++) {
    cursor.setDate(cursor.getDate() - 1);
    const expected = getLocalDateKey(cursor);
    if (uniqueSorted[i] === expected) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

let audioCtx = null;

function playTone(freq, duration = 0.09, type = 'sine', gainValue = 0.06, delay = 0) {
  if (typeof window === 'undefined') return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const startTime = audioCtx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainValue, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  } catch {
    // optional audio feedback
  }
}

export const soundEffects = {
  rep: (enabled) => enabled && playTone(660, 0.07, 'triangle', 0.05),
  xp: (enabled) => {
    if (!enabled) return;
    playTone(523.25, 0.08, 'sine', 0.05, 0);
    playTone(783.99, 0.12, 'sine', 0.06, 0.07);
  },
  achievement: (enabled) => {
    if (!enabled) return;
    playTone(587.33, 0.09, 'triangle', 0.06, 0);
    playTone(739.99, 0.09, 'triangle', 0.06, 0.08);
    playTone(880, 0.16, 'triangle', 0.07, 0.16);
  },
  levelUp: (enabled) => {
    if (!enabled) return;
    playTone(440, 0.1, 'triangle', 0.06, 0);
    playTone(554.37, 0.1, 'triangle', 0.06, 0.09);
    playTone(659.25, 0.12, 'triangle', 0.07, 0.18);
    playTone(880, 0.25, 'sine', 0.08, 0.28);
  },
};
