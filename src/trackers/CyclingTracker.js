import { haversineDistanceKm } from './RunningTracker.js';

export function createCyclingTracker() {
  let distanceKm = 0;
  let lastPoint = null;
  let pointsCount = 0;
  let currentSpeedKmh = 0;

  return {
    reset() {
      distanceKm = 0;
      lastPoint = null;
      pointsCount = 0;
      currentSpeedKmh = 0;
    },
    processPosition(coords, timestamp = Date.now()) {
      const { latitude, longitude, accuracy, speed } = coords;
      const accuracyMeters = Math.round(accuracy ?? 0);

      if (accuracyMeters > 45) {
        return {
          distanceKm,
          currentSpeedKmh,
          accuracyMeters,
          pointsCount,
          statusMessage: `Low GPS accuracy (${accuracyMeters}m). Move outdoors.`,
        };
      }

      if (typeof speed === 'number' && !Number.isNaN(speed) && speed >= 0) {
        currentSpeedKmh = Number((speed * 3.6).toFixed(1));
      }

      if (!lastPoint) {
        lastPoint = { latitude, longitude, timestamp };
        pointsCount = 1;
        return {
          distanceKm,
          currentSpeedKmh,
          accuracyMeters,
          pointsCount,
          statusMessage: 'GPS locked — tracking ride',
        };
      }

      const deltaKm = haversineDistanceKm(lastPoint.latitude, lastPoint.longitude, latitude, longitude);
      const deltaMeters = deltaKm * 1000;
      const dtSec = Math.max(1, (timestamp - lastPoint.timestamp) / 1000);
      const impliedSpeedKmh = (deltaKm / dtSec) * 3600;

      if (deltaMeters >= 3 && impliedSpeedKmh <= 85) {
        distanceKm = Number((distanceKm + deltaKm).toFixed(4));
        lastPoint = { latitude, longitude, timestamp };
        pointsCount += 1;
        if (speed === null || speed === undefined) {
          currentSpeedKmh = Number(impliedSpeedKmh.toFixed(1));
        }
      }

      return {
        distanceKm,
        currentSpeedKmh,
        accuracyMeters,
        pointsCount,
        statusMessage: 'GPS locked — tracking ride',
      };
    },
  };
}
