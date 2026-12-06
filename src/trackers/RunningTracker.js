export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatPace(distanceKm, durationSeconds) {
  if (!distanceKm || distanceKm < 0.01 || durationSeconds <= 0) return '--:-- /km';
  const paceMinutes = durationSeconds / 60 / distanceKm;
  if (!Number.isFinite(paceMinutes) || paceMinutes > 60) return '--:-- /km';
  const mins = Math.floor(paceMinutes);
  const secs = Math.round((paceMinutes - mins) * 60);
  return `${mins}:${String(secs % 60).padStart(2, '0')} /km`;
}

export function createRunningTracker() {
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
          statusMessage: 'GPS locked — tracking run',
        };
      }

      const deltaKm = haversineDistanceKm(lastPoint.latitude, lastPoint.longitude, latitude, longitude);
      const deltaMeters = deltaKm * 1000;
      const dtSec = Math.max(1, (timestamp - lastPoint.timestamp) / 1000);
      const impliedSpeedKmh = (deltaKm / dtSec) * 3600;

      if (deltaMeters >= 3 && impliedSpeedKmh <= 42) {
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
        statusMessage: 'GPS locked — tracking run',
      };
    },
  };
}
