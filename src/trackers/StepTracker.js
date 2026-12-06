const STEP_THRESHOLD = 1.65;
const MIN_STEP_INTERVAL_MS = 320;
const MAX_STEP_INTERVAL_MS = 1400;

export function createStepTracker() {
  let steps = 0;
  let baseline = 9.81;
  let wasAbove = false;
  let lastPeakAt = 0;

  return {
    reset() {
      steps = 0;
      baseline = 9.81;
      wasAbove = false;
      lastPeakAt = 0;
    },
    processAcceleration(x = 0, y = 0, z = 0, now = Date.now()) {
      const mag = Math.hypot(x, y, z);
      baseline = baseline * 0.96 + mag * 0.04;
      const signedDelta = mag - baseline;
      const dynamicDelta = Math.abs(signedDelta);
      const liveMagnitude = Number(dynamicDelta.toFixed(2));
      let stepIncremented = false;

      if (signedDelta >= STEP_THRESHOLD && !wasAbove) {
        wasAbove = true;
        const deltaMs = now - lastPeakAt;
        if (lastPeakAt === 0 || (deltaMs >= MIN_STEP_INTERVAL_MS && deltaMs <= 4000)) {
          lastPeakAt = now;
          if (deltaMs <= MAX_STEP_INTERVAL_MS || steps === 0) {
            steps += 1;
            stepIncremented = true;
          }
        } else if (deltaMs > 4000) {
          lastPeakAt = now;
          steps += 1;
          stepIncremented = true;
        }
      } else if (signedDelta < STEP_THRESHOLD * 0.45) {
        wasAbove = false;
      }

      return { steps, liveMagnitude, stepIncremented };
    },
  };
}
