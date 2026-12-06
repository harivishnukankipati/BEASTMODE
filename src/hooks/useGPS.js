import { useCallback, useEffect, useRef, useState } from 'react';
import { createCyclingTracker } from '../trackers/CyclingTracker.js';
import { createRunningTracker, formatPace } from '../trackers/RunningTracker.js';

export function useGPS({ mode = 'running', onPermissionDenied }) {
  const isSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  const [isTracking, setIsTracking] = useState(false);
  const [distanceKm, setDistanceKm] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0);
  const [accuracyMeters, setAccuracyMeters] = useState(null);
  const [pointsCount, setPointsCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Ready to lock GPS signal');
  const [error, setError] = useState(null);

  const watchIdRef = useRef(null);
  const trackerRef = useRef(
    mode === 'cycling' ? createCyclingTracker() : createRunningTracker()
  );
  const onPermissionDeniedRef = useRef(onPermissionDenied);

  useEffect(() => {
    onPermissionDeniedRef.current = onPermissionDenied;
  }, [onPermissionDenied]);

  const stop = useCallback(() => {
    if (watchIdRef.current !== null && isSupported) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
    setStatusMessage('Tracking stopped');
  }, [isSupported]);

  const start = useCallback(() => {
    if (!isSupported) {
      const msg = 'Browser Geolocation API is not supported on this device.';
      setError(msg);
      return false;
    }

    stop();
    trackerRef.current =
      mode === 'cycling' ? createCyclingTracker() : createRunningTracker();
    trackerRef.current.reset();

    setError(null);
    setDistanceKm(0);
    setElapsedSec(0);
    setCurrentSpeedKmh(0);
    setAccuracyMeters(null);
    setPointsCount(0);
    setStatusMessage('Acquiring GPS satellite fix...');
    setIsTracking(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const update = trackerRef.current.processPosition(
          position.coords,
          position.timestamp
        );
        setDistanceKm(update.distanceKm);
        setCurrentSpeedKmh(update.currentSpeedKmh);
        setAccuracyMeters(update.accuracyMeters);
        setPointsCount(update.pointsCount);
        setStatusMessage(update.statusMessage);
      },
      (geoErr) => {
        let msg = 'Unable to read GPS location.';
        if (geoErr.code === 1) {
          msg = 'GPS permission denied. Enable location access to track outdoor distance.';
          onPermissionDeniedRef.current?.(msg);
        } else if (geoErr.code === 2) {
          msg = 'GPS signal unavailable. Check location services or move outdoors.';
        } else if (geoErr.code === 3) {
          msg = 'GPS request timed out while acquiring signal.';
        }
        setError(msg);
        setStatusMessage(msg);
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 }
    );

    return true;
  }, [isSupported, mode, stop]);

  useEffect(() => {
    if (!isTracking) return undefined;
    const id = window.setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [isTracking]);

  useEffect(() => () => stop(), [stop]);

  const avgSpeedKmh =
    elapsedSec > 0 && distanceKm > 0
      ? Number(((distanceKm / elapsedSec) * 3600).toFixed(1))
      : 0;

  return {
    isSupported,
    isTracking,
    distanceKm,
    elapsedSec,
    currentSpeedKmh,
    avgSpeedKmh,
    paceLabel: formatPace(distanceKm, elapsedSec),
    accuracyMeters,
    pointsCount,
    statusMessage,
    error,
    start,
    stop,
  };
}
