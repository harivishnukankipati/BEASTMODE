import { calculateJointAngle } from './PushupTracker.js';

const MIN_VISIBILITY = 0.5;
const SQUAT_DOWN_ANGLE = 105;
const SQUAT_UP_ANGLE = 158;
const REP_COOLDOWN_MS = 500;

function pickBestLeg(landmarks) {
  const left = [landmarks[23], landmarks[25], landmarks[27]];
  const right = [landmarks[24], landmarks[26], landmarks[28]];
  const leftVis = Math.min(...left.map((p) => p?.visibility ?? 0));
  const rightVis = Math.min(...right.map((p) => p?.visibility ?? 0));
  if (leftVis < MIN_VISIBILITY && rightVis < MIN_VISIBILITY) return null;
  return leftVis >= rightVis ? { side: 'Left', points: left } : { side: 'Right', points: right };
}

export function createSquatTracker() {
  let reps = 0;
  let phase = 'STANDING';
  let lastRepAt = 0;
  const angleHistory = [];

  return {
    reset() {
      reps = 0;
      phase = 'STANDING';
      lastRepAt = 0;
      angleHistory.length = 0;
    },
    processLandmarks(landmarks, now = Date.now()) {
      if (!landmarks) {
        return { reps, stage: 'LOW_VISIBILITY', kneeAngle: null, activeSide: null, repIncremented: false };
      }
      const leg = pickBestLeg(landmarks);
      if (!leg) {
        return { reps, stage: 'LOW_VISIBILITY', kneeAngle: null, activeSide: null, repIncremented: false };
      }
      const rawAngle = calculateJointAngle(leg.points[0], leg.points[1], leg.points[2]);
      if (rawAngle === null) {
        return { reps, stage: 'LOW_VISIBILITY', kneeAngle: null, activeSide: leg.side, repIncremented: false };
      }

      angleHistory.push(rawAngle);
      if (angleHistory.length > 3) angleHistory.shift();
      const smoothAngle = Math.round(angleHistory.reduce((a, b) => a + b, 0) / angleHistory.length);

      let repIncremented = false;
      if (smoothAngle <= SQUAT_DOWN_ANGLE) {
        phase = 'SQUATTING';
      } else if (smoothAngle >= SQUAT_UP_ANGLE) {
        if (phase === 'SQUATTING' && now - lastRepAt >= REP_COOLDOWN_MS) {
          lastRepAt = now;
          reps += 1;
          repIncremented = true;
        }
        phase = 'STANDING';
      }

      return {
        reps,
        stage: phase,
        kneeAngle: smoothAngle,
        activeSide: leg.side,
        repIncremented,
      };
    },
  };
}
