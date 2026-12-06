const MIN_VISIBILITY = 0.5;
const CALIBRATION_FRAMES = 18;
const JUMP_RISE_RATIO = 0.12;
const LAND_RETURN_RATIO = 0.05;
const JUMP_COOLDOWN_MS = 260;

export function createSkippingTracker() {
  let jumps = 0;
  let baselineHipY = null;
  let baselineTorso = null;
  let jumpState = 'GROUNDED';
  let lastJumpAt = 0;
  const samples = [];

  return {
    reset() {
      jumps = 0;
      baselineHipY = null;
      baselineTorso = null;
      jumpState = 'GROUNDED';
      lastJumpAt = 0;
      samples.length = 0;
    },
    recalibrate() {
      baselineHipY = null;
      baselineTorso = null;
      jumpState = 'GROUNDED';
      samples.length = 0;
    },
    processLandmarks(landmarks, now = Date.now()) {
      if (!landmarks) {
        return { jumps, stage: 'UNAVAILABLE', calibrationProgress: 0, verticalDeltaPct: 0, jumpIncremented: false };
      }

      const ls = landmarks[11];
      const rs = landmarks[12];
      const lh = landmarks[23];
      const rh = landmarks[24];
      const minVis = Math.min(...[ls, rs, lh, rh].map((p) => p?.visibility ?? 0));

      if (minVis < MIN_VISIBILITY) {
        return {
          jumps,
          stage: 'UNAVAILABLE',
          calibrationProgress: baselineHipY === null ? Math.round((samples.length / CALIBRATION_FRAMES) * 100) : 100,
          verticalDeltaPct: 0,
          jumpIncremented: false,
        };
      }

      const shoulderY = (ls.y + rs.y) / 2;
      const hipY = (lh.y + rh.y) / 2;
      const torsoHeight = Math.abs(hipY - shoulderY);
      if (torsoHeight < 0.06) {
        return { jumps, stage: 'UNAVAILABLE', calibrationProgress: 0, verticalDeltaPct: 0, jumpIncremented: false };
      }

      if (baselineHipY === null) {
        samples.push({ hipY, torsoHeight });
        const pct = Math.min(100, Math.round((samples.length / CALIBRATION_FRAMES) * 100));
        if (samples.length >= CALIBRATION_FRAMES) {
          baselineHipY = samples.reduce((s, v) => s + v.hipY, 0) / samples.length;
          baselineTorso = samples.reduce((s, v) => s + v.torsoHeight, 0) / samples.length;
          return { jumps, stage: 'READY', calibrationProgress: 100, verticalDeltaPct: 0, jumpIncremented: false };
        }
        return { jumps, stage: 'CALIBRATING', calibrationProgress: pct, verticalDeltaPct: 0, jumpIncremented: false };
      }

      const riseNormalized = (baselineHipY - hipY) / Math.max(0.08, baselineTorso);
      const verticalDeltaPct = Math.round(riseNormalized * 100);

      if (jumpState === 'GROUNDED' && Math.abs(riseNormalized) < LAND_RETURN_RATIO) {
        baselineHipY = baselineHipY * 0.96 + hipY * 0.04;
      }

      let jumpIncremented = false;
      let stage = 'READY';

      if (jumpState === 'GROUNDED') {
        if (riseNormalized >= JUMP_RISE_RATIO) {
          jumpState = 'AIRBORNE';
          stage = 'AIRBORNE';
        }
      } else if (jumpState === 'AIRBORNE') {
        stage = 'AIRBORNE';
        if (riseNormalized <= LAND_RETURN_RATIO) {
          if (now - lastJumpAt >= JUMP_COOLDOWN_MS) {
            lastJumpAt = now;
            jumps += 1;
            jumpIncremented = true;
          }
          jumpState = 'GROUNDED';
          stage = 'READY';
        }
      }

      return { jumps, stage, calibrationProgress: 100, verticalDeltaPct, jumpIncremented };
    },
  };
}
