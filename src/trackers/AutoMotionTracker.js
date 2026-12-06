import { haversineDistanceKm } from './RunningTracker.js';

const STEP_THRESHOLD = 1.6;
const MIN_STEP_INTERVAL_MS = 280;
const MAX_STEP_INTERVAL_MS = 1400;
const MOTION_WINDOW_MS = 2500;
const STEP_RATE_WINDOW_MS = 6000;
const MAX_GPS_ACCURACY_M = 45;

export const MOTION_STATES = {
  STILL: 'STILL',
  WALKING: 'WALKING',
  RUNNING: 'RUNNING',
  CYCLING: 'CYCLING',
};

export function createAutoMotionTracker() {
  let steps = 0;
  let baseline = 9.81;
  let wasAbove = false;
  let lastPeakAt = 0;
  let liveMagnitude = 0;

  let activityState = MOTION_STATES.STILL;
  let activeSeconds = 0;
  let walkingSeconds = 0;
  let runningSeconds = 0;
  let cyclingSeconds = 0;

  let distanceKm = 0;
  let walkDistanceKm = 0;
  let runDistanceKm = 0;
  let cycleDistanceKm = 0;
  let gpsSpeedKmh = 0;
  let gpsAccuracyMeters = null;
  let lastGpsPoint = null;
  let lastGpsAt = 0;

  const magSamples = [];
  const stepTimestamps = [];
  const segments = [];
  let currentSegment = null;

  function classifyState(now) {
    // Prune rolling windows
    while (magSamples.length && now - magSamples[0].t > MOTION_WINDOW_MS) {
      magSamples.shift();
    }
    while (stepTimestamps.length && now - stepTimestamps[0] > STEP_RATE_WINDOW_MS) {
      stepTimestamps.shift();
    }

    const avgIntensity =
      magSamples.length > 0
        ? magSamples.reduce((sum, s) => sum + s.v, 0) / magSamples.length
        : 0;

    const peakIntensity =
      magSamples.length > 0 ? Math.max(...magSamples.map((s) => s.v)) : 0;

    const cadenceSpm =
      stepTimestamps.length >= 2
        ? Math.round((stepTimestamps.length / (STEP_RATE_WINDOW_MS / 1000)) * 60)
        : 0;

    const freshGps = lastGpsAt > 0 && now - lastGpsAt < 12000;
    const speed = freshGps ? gpsSpeedKmh : 0;

    let nextState = MOTION_STATES.STILL;

    if (freshGps && speed >= 11.5 && cadenceSpm < 100) {
      nextState = MOTION_STATES.CYCLING;
    } else if (
      avgIntensity >= 3.2 ||
      (peakIntensity >= 4.2 && avgIntensity >= 1.8 && cadenceSpm >= 70) ||
      (cadenceSpm >= 140 && avgIntensity >= 1.9) ||
      (freshGps && speed >= 7.2 && speed < 22 && avgIntensity >= 1.6)
    ) {
      nextState = MOTION_STATES.RUNNING;
    } else if (
      avgIntensity >= 1.05 ||
      cadenceSpm >= 40 ||
      (freshGps && speed >= 2.0 && speed < 7.2)
    ) {
      nextState = MOTION_STATES.WALKING;
    }

    activityState = nextState;
    return {
      activityState,
      avgIntensity: Number(avgIntensity.toFixed(2)),
      cadenceSpm,
    };
  }

  function updateSegment(state, now, stepAdded = 0, distAddedKm = 0) {
    if (state === MOTION_STATES.STILL) {
      if (currentSegment) {
        currentSegment.endedAt = now;
        currentSegment = null;
      }
      return;
    }

    if (!currentSegment || currentSegment.activity !== state) {
      if (currentSegment) {
        currentSegment.endedAt = now;
      }
      currentSegment = {
        id: `seg-${now}-${segments.length + 1}`,
        activity: state,
        startedAt: now,
        endedAt: now,
        durationSec: 0,
        steps: stepAdded,
        distanceKm: distAddedKm,
      };
      segments.unshift(currentSegment);
      if (segments.length > 30) segments.pop();
    } else {
      currentSegment.endedAt = now;
      currentSegment.steps += stepAdded;
      currentSegment.distanceKm = Number((currentSegment.distanceKm + distAddedKm).toFixed(4));
    }
  }

  function getSnapshot(now = Date.now()) {
    const classified = classifyState(now);
    const heartPoints = Math.round((walkingSeconds / 60) * 1 + ((runningSeconds + cyclingSeconds) / 60) * 2);

    return {
      steps,
      liveMagnitude,
      avgIntensity: classified.avgIntensity,
      cadenceSpm: classified.cadenceSpm,
      activityState: classified.activityState,
      activeSeconds,
      moveMinutes: Math.floor(activeSeconds / 60),
      heartPoints,
      walkingSeconds,
      runningSeconds,
      cyclingSeconds,
      distanceKm,
      walkDistanceKm,
      runDistanceKm,
      cycleDistanceKm,
      gpsSpeedKmh,
      gpsAccuracyMeters,
      segments: segments.map((s) => ({ ...s })),
    };
  }

  return {
    reset() {
      steps = 0;
      baseline = 9.81;
      wasAbove = false;
      lastPeakAt = 0;
      liveMagnitude = 0;
      activityState = MOTION_STATES.STILL;
      activeSeconds = 0;
      walkingSeconds = 0;
      runningSeconds = 0;
      cyclingSeconds = 0;
      distanceKm = 0;
      walkDistanceKm = 0;
      runDistanceKm = 0;
      cycleDistanceKm = 0;
      gpsSpeedKmh = 0;
      gpsAccuracyMeters = null;
      lastGpsPoint = null;
      lastGpsAt = 0;
      magSamples.length = 0;
      stepTimestamps.length = 0;
      segments.length = 0;
      currentSegment = null;
    },

    processAcceleration(x = 0, y = 0, z = 0, now = Date.now()) {
      const mag = Math.hypot(x, y, z);
      baseline = baseline * 0.96 + mag * 0.04;
      const signedDelta = mag - baseline;
      const dynamicDelta = Math.abs(signedDelta);
      liveMagnitude = Number(dynamicDelta.toFixed(2));
      magSamples.push({ t: now, v: dynamicDelta });

      let stepIncremented = false;
      if (signedDelta >= STEP_THRESHOLD && !wasAbove) {
        wasAbove = true;
        const deltaMs = now - lastPeakAt;
        if (lastPeakAt === 0 || (deltaMs >= MIN_STEP_INTERVAL_MS && deltaMs <= 4000)) {
          lastPeakAt = now;
          if (deltaMs <= MAX_STEP_INTERVAL_MS || steps === 0) {
            steps += 1;
            stepTimestamps.push(now);
            stepIncremented = true;
          }
        } else if (deltaMs > 4000) {
          lastPeakAt = now;
          steps += 1;
          stepTimestamps.push(now);
          stepIncremented = true;
        }
      } else if (signedDelta < STEP_THRESHOLD * 0.45) {
        wasAbove = false;
      }

      const { activityState: nextState } = classifyState(now);
      if (stepIncremented && nextState !== MOTION_STATES.STILL) {
        updateSegment(nextState, now, 1, 0);
      }

      return {
        ...getSnapshot(now),
        stepIncremented,
      };
    },

    processGps(coords, timestamp = Date.now()) {
      const { latitude, longitude, accuracy, speed } = coords;
      gpsAccuracyMeters = Math.round(accuracy ?? 0);
      if (gpsAccuracyMeters > MAX_GPS_ACCURACY_M) {
        return getSnapshot(timestamp);
      }

      lastGpsAt = timestamp;
      if (typeof speed === 'number' && !Number.isNaN(speed) && speed >= 0) {
        gpsSpeedKmh = Number((speed * 3.6).toFixed(1));
      }

      if (!lastGpsPoint) {
        lastGpsPoint = { latitude, longitude, timestamp };
        return getSnapshot(timestamp);
      }

      const deltaKm = haversineDistanceKm(
        lastGpsPoint.latitude,
        lastGpsPoint.longitude,
        latitude,
        longitude
      );
      const deltaMeters = deltaKm * 1000;
      const dtSec = Math.max(1, (timestamp - lastGpsPoint.timestamp) / 1000);
      const impliedSpeedKmh = (deltaKm / dtSec) * 3600;

      if (deltaMeters >= 3 && impliedSpeedKmh <= 70) {
        distanceKm = Number((distanceKm + deltaKm).toFixed(4));
        lastGpsPoint = { latitude, longitude, timestamp };

        if (speed === null || speed === undefined) {
          gpsSpeedKmh = Number(impliedSpeedKmh.toFixed(1));
        }

        const { activityState: state } = classifyState(timestamp);
        if (state === MOTION_STATES.CYCLING) {
          cycleDistanceKm = Number((cycleDistanceKm + deltaKm).toFixed(4));
        } else if (state === MOTION_STATES.RUNNING) {
          runDistanceKm = Number((runDistanceKm + deltaKm).toFixed(4));
        } else {
          walkDistanceKm = Number((walkDistanceKm + deltaKm).toFixed(4));
        }

        if (state !== MOTION_STATES.STILL) {
          updateSegment(state, timestamp, 0, deltaKm);
        }
      }

      return getSnapshot(timestamp);
    },

    tickSecond(now = Date.now()) {
      const { activityState: state } = classifyState(now);
      if (state !== MOTION_STATES.STILL) {
        activeSeconds += 1;
        if (state === MOTION_STATES.WALKING) walkingSeconds += 1;
        else if (state === MOTION_STATES.RUNNING) runningSeconds += 1;
        else if (state === MOTION_STATES.CYCLING) cyclingSeconds += 1;

        updateSegment(state, now, 0, 0);
        if (currentSegment) {
          currentSegment.durationSec += 1;
        }
      } else if (currentSegment) {
        currentSegment.endedAt = now;
        currentSegment = null;
      }

      return getSnapshot(now);
    },

    getSnapshot,
  };
}
