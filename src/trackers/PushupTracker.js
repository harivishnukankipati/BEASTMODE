const MIN_VISIBILITY = 0.5;
const DOWN_ANGLE_THRESHOLD = 95;
const UP_ANGLE_THRESHOLD = 155;
const REP_COOLDOWN_MS = 450;

export function calculateJointAngle(a, b, c) {
  if (!a || !b || !c) return null;
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);
  if (magAB === 0 || magCB === 0) return null;
  const cosAngle = Math.min(1, Math.max(-1, (abx * cbx + aby * cby) / (magAB * magCB)));
  return Math.round((Math.acos(cosAngle) * 180) / Math.PI);
}

function pickBestArm(landmarks) {
  const left = [landmarks[11], landmarks[13], landmarks[15]];
  const right = [landmarks[12], landmarks[14], landmarks[16]];
  const leftVis = Math.min(...left.map((p) => p?.visibility ?? 0));
  const rightVis = Math.min(...right.map((p) => p?.visibility ?? 0));
  if (leftVis < MIN_VISIBILITY && rightVis < MIN_VISIBILITY) return null;
  return leftVis >= rightVis ? { side: 'Left', points: left } : { side: 'Right', points: right };
}

export function createPushupTracker() {
  let reps = 0;
  let phase = 'UP';
  let lastRepAt = 0;
  const angleHistory = [];

  return {
    reset() {
      reps = 0;
      phase = 'UP';
      lastRepAt = 0;
      angleHistory.length = 0;
    },
    processLandmarks(landmarks, now = Date.now()) {
      if (!landmarks) {
        return { reps, stage: 'LOW_VISIBILITY', elbowAngle: null, activeSide: null, repIncremented: false };
      }
      const arm = pickBestArm(landmarks);
      if (!arm) {
        return { reps, stage: 'LOW_VISIBILITY', elbowAngle: null, activeSide: null, repIncremented: false };
      }
      const rawAngle = calculateJointAngle(arm.points[0], arm.points[1], arm.points[2]);
      if (rawAngle === null) {
        return { reps, stage: 'LOW_VISIBILITY', elbowAngle: null, activeSide: arm.side, repIncremented: false };
      }

      angleHistory.push(rawAngle);
      if (angleHistory.length > 3) angleHistory.shift();
      const smoothAngle = Math.round(angleHistory.reduce((a, b) => a + b, 0) / angleHistory.length);

      let repIncremented = false;
      if (smoothAngle <= DOWN_ANGLE_THRESHOLD) {
        phase = 'DOWN';
      } else if (smoothAngle >= UP_ANGLE_THRESHOLD) {
        if (phase === 'DOWN' && now - lastRepAt >= REP_COOLDOWN_MS) {
          lastRepAt = now;
          reps += 1;
          repIncremented = true;
        }
        phase = 'UP';
      }

      return {
        reps,
        stage: phase,
        elbowAngle: smoothAngle,
        activeSide: arm.side,
        repIncremented,
      };
    },
  };
}
