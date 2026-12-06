import { useCallback, useEffect, useRef, useState } from 'react';
import { createAutoMotionTracker, MOTION_STATES } from '../trackers/AutoMotionTracker.js';
import { createStepTracker } from '../trackers/StepTracker.js';

export function useMotion({ onStep, onError }) {
  const isSupported = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;

  const [isTracking, setIsTracking] = useState(false);
  const [steps, setSteps] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveMagnitude, setLiveMagnitude] = useState(0);
  const [sensorSignalReceived, setSensorSignalReceived] = useState(false);
  const [error, setError] = useState(null);

  const trackerRef = useRef(createStepTracker());
  const listenerRef = useRef(null);
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const stop = useCallback(() => {
    if (listenerRef.current) {
      window.removeEventListener('devicemotion', listenerRef.current);
      listenerRef.current = null;
    }
    setIsTracking(false);
  }, []);

  const start = useCallback(async () => {
    if (!isSupported) {
      const msg = 'DeviceMotion API is not supported on this browser or device.';
      setError(msg);
      onError?.(msg);
      return false;
    }

    stop();
    trackerRef.current.reset();
    setError(null);
    setSteps(0);
    setElapsedSec(0);
    setLiveMagnitude(0);
    setSensorSignalReceived(false);

    if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
      try {
        const response = await window.DeviceMotionEvent.requestPermission();
        if (response !== 'granted') {
          const msg = 'Motion sensor permission was denied.';
          setError(msg);
          onError?.(msg);
          return false;
        }
      } catch (err) {
        const msg = err?.message || 'Unable to request motion sensor permission.';
        setError(msg);
        onError?.(msg);
        return false;
      }
    }

    const handleMotion = (event) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc || (acc.x === null && acc.y === null && acc.z === null)) return;

      setSensorSignalReceived(true);
      const res = trackerRef.current.processAcceleration(
        acc.x || 0,
        acc.y || 0,
        acc.z || 0,
        Date.now()
      );
      setLiveMagnitude(res.liveMagnitude);
      setSteps(res.steps);
      if (res.stepIncremented) {
        onStepRef.current?.();
      }
    };

    listenerRef.current = handleMotion;
    window.addEventListener('devicemotion', handleMotion, { passive: true });
    setIsTracking(true);
    return true;
  }, [isSupported, onError, stop]);

  useEffect(() => {
    if (!isTracking) return undefined;
    const id = window.setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [isTracking]);

  useEffect(() => () => stop(), [stop]);

  return {
    isSupported,
    isTracking,
    steps,
    elapsedSec,
    liveMagnitude,
    sensorSignalReceived,
    error,
    start,
    stop,
  };
}

const INITIAL_AUTO_SNAPSHOT = {
  steps: 0,
  liveMagnitude: 0,
  avgIntensity: 0,
  cadenceSpm: 0,
  activityState: MOTION_STATES.STILL,
  activeSeconds: 0,
  moveMinutes: 0,
  heartPoints: 0,
  walkingSeconds: 0,
  runningSeconds: 0,
  cyclingSeconds: 0,
  distanceKm: 0,
  walkDistanceKm: 0,
  runDistanceKm: 0,
  cycleDistanceKm: 0,
  gpsSpeedKmh: 0,
  gpsAccuracyMeters: null,
  segments: [],
};

export function useAutoMotion({ onError }) {
  const isMotionSupported = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  const isGpsSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  const [isTracking, setIsTracking] = useState(false);
  const [gpsAssistEnabled, setGpsAssistEnabled] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sensorSignalReceived, setSensorSignalReceived] = useState(false);
  const [snapshot, setSnapshot] = useState(INITIAL_AUTO_SNAPSHOT);
  const [error, setError] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('GPS assist off (motion-only)');

  const trackerRef = useRef(createAutoMotionTracker());
  const motionListenerRef = useRef(null);
  const gpsWatchRef = useRef(null);
  const sessionIdRef = useRef(null);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const stopGpsWatch = useCallback(() => {
    if (gpsWatchRef.current !== null && isGpsSupported) {
      navigator.geolocation.clearWatch(gpsWatchRef.current);
      gpsWatchRef.current = null;
    }
  }, [isGpsSupported]);

  const startGpsWatch = useCallback(() => {
    if (!isGpsSupported) {
      setGpsStatus('GPS unsupported in this browser');
      return;
    }
    stopGpsWatch();
    setGpsStatus('Acquiring GPS speed & distance...');

    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const nextSnap = trackerRef.current.processGps(position.coords, position.timestamp);
        setSnapshot(nextSnap);
        const acc = Math.round(position.coords.accuracy ?? 0);
        setGpsStatus(
          acc > 45
            ? `GPS low accuracy (±${acc}m) — move outdoors`
            : `GPS active (±${acc}m)`
        );
      },
      (geoErr) => {
        const msg =
          geoErr.code === 1
            ? 'GPS permission denied (continuing with motion sensor only)'
            : 'GPS signal unavailable (continuing with motion sensor only)';
        setGpsStatus(msg);
        stopGpsWatch();
      },
      { enableHighAccuracy: true, maximumAge: 1500, timeout: 15000 }
    );
  }, [isGpsSupported, stopGpsWatch]);

  const stop = useCallback(() => {
    if (motionListenerRef.current) {
      window.removeEventListener('devicemotion', motionListenerRef.current);
      motionListenerRef.current = null;
    }
    stopGpsWatch();
    setIsTracking(false);
  }, [stopGpsWatch]);

  const start = useCallback(
    async ({ withGps = gpsAssistEnabled } = {}) => {
      if (!isMotionSupported) {
        const msg = 'DeviceMotion API is not supported on this browser or device.';
        setError(msg);
        onErrorRef.current?.(msg);
        return false;
      }

      stop();
      trackerRef.current.reset();
      sessionIdRef.current = `auto_motion-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setError(null);
      setElapsedSec(0);
      setSensorSignalReceived(false);
      setSnapshot(INITIAL_AUTO_SNAPSHOT);
      setGpsAssistEnabled(withGps);
      setGpsStatus(withGps ? 'Requesting GPS assist...' : 'GPS assist off (motion-only)');

      if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
        try {
          const response = await window.DeviceMotionEvent.requestPermission();
          if (response !== 'granted') {
            const msg = 'Motion sensor permission was denied.';
            setError(msg);
            onErrorRef.current?.(msg);
            return false;
          }
        } catch (err) {
          const msg = err?.message || 'Unable to request motion sensor permission.';
          setError(msg);
          onErrorRef.current?.(msg);
          return false;
        }
      }

      const handleMotion = (event) => {
        const acc = event.accelerationIncludingGravity || event.acceleration;
        if (!acc || (acc.x === null && acc.y === null && acc.z === null)) return;

        setSensorSignalReceived(true);
        const nextSnap = trackerRef.current.processAcceleration(
          acc.x || 0,
          acc.y || 0,
          acc.z || 0,
          Date.now()
        );
        setSnapshot(nextSnap);
      };

      motionListenerRef.current = handleMotion;
      window.addEventListener('devicemotion', handleMotion, { passive: true });
      setIsTracking(true);

      if (withGps) {
        startGpsWatch();
      }
      return true;
    },
    [gpsAssistEnabled, isMotionSupported, startGpsWatch, stop]
  );

  const toggleGpsAssist = useCallback(
    (enabled) => {
      setGpsAssistEnabled(enabled);
      if (!isTracking) {
        setGpsStatus(enabled ? 'GPS assist will start with tracker' : 'GPS assist off (motion-only)');
        return;
      }
      if (enabled) {
        startGpsWatch();
      } else {
        stopGpsWatch();
        setGpsStatus('GPS assist off (motion-only)');
      }
    },
    [isTracking, startGpsWatch, stopGpsWatch]
  );

  useEffect(() => {
    if (!isTracking) return undefined;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setSnapshot(trackerRef.current.tickSecond(Date.now()));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isTracking]);

  useEffect(() => () => stop(), [stop]);

  return {
    isMotionSupported,
    isGpsSupported,
    isTracking,
    gpsAssistEnabled,
    gpsStatus,
    elapsedSec,
    sensorSignalReceived,
    snapshot,
    sessionIdRef,
    error,
    start,
    stop,
    toggleGpsAssist,
  };
}
