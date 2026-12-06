import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bike,
  Camera,
  Footprints,
  HeartPulse,
  Info,
  Loader2,
  MapPin,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera.js';
import { useGPS } from '../hooks/useGPS.js';
import { useMotion } from '../hooks/useMotion.js';
import { MOTION_STATES } from '../trackers/AutoMotionTracker.js';
import { createPushupTracker } from '../trackers/PushupTracker.js';
import { createSkippingTracker } from '../trackers/SkippingTracker.js';
import { createSquatTracker } from '../trackers/SquatTracker.js';
import {
  calculateWorkoutXp,
  EXERCISE_META,
  EXERCISE_TYPES,
  formatDuration,
  soundEffects,
} from '../utils/xpSystem.js';

function CameraWorkoutPanel({ exerciseType, soundEnabled, onToast, onSaveWorkout }) {
  const pushupRef = useRef(createPushupTracker());
  const squatRef = useRef(createSquatTracker());
  const skippingRef = useRef(createSkippingTracker());
  const sessionIdRef = useRef(null);

  const [reps, setReps] = useState(0);
  const [angle, setAngle] = useState(null);
  const [activeSide, setActiveSide] = useState(null);
  const [stage, setStage] = useState('READY');
  const [calibrationPct, setCalibrationPct] = useState(0);
  const [verticalDeltaPct, setVerticalDeltaPct] = useState(0);

  const handleLandmarks = useCallback(
    (landmarks) => {
      if (exerciseType === EXERCISE_TYPES.PUSHUPS) {
        const res = pushupRef.current.processLandmarks(landmarks);
        setReps(res.reps);
        setAngle(res.elbowAngle);
        setActiveSide(res.activeSide);
        setStage(res.stage);
        if (res.repIncremented) soundEffects.rep(soundEnabled);
      } else if (exerciseType === EXERCISE_TYPES.SQUATS) {
        const res = squatRef.current.processLandmarks(landmarks);
        setReps(res.reps);
        setAngle(res.kneeAngle);
        setActiveSide(res.activeSide);
        setStage(res.stage);
        if (res.repIncremented) soundEffects.rep(soundEnabled);
      } else if (exerciseType === EXERCISE_TYPES.SKIPPING) {
        const res = skippingRef.current.processLandmarks(landmarks);
        setReps(res.jumps);
        setStage(res.stage);
        setCalibrationPct(res.calibrationProgress);
        setVerticalDeltaPct(res.verticalDeltaPct);
        if (res.jumpIncremented) soundEffects.rep(soundEnabled);
      }
    },
    [exerciseType, soundEnabled]
  );

  const camera = useCamera({
    onLandmarks: handleLandmarks,
    onPermissionDenied: (msg) =>
      onToast({ type: 'error', title: 'Camera Permission Denied', message: msg }),
  });

  const handleStart = async () => {
    pushupRef.current.reset();
    squatRef.current.reset();
    skippingRef.current.reset();
    sessionIdRef.current = `${exerciseType}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setReps(0);
    setAngle(null);
    setActiveSide(null);
    setCalibrationPct(0);
    setVerticalDeltaPct(0);
    setStage(exerciseType === EXERCISE_TYPES.SKIPPING ? 'CALIBRATING' : 'READY');

    const ok = await camera.start();
    if (ok) {
      const meta = EXERCISE_META[exerciseType];
      onToast({
        type: 'info',
        title: `Workout Started: ${meta.name}`,
        message:
          exerciseType === EXERCISE_TYPES.SKIPPING
            ? 'Stand still briefly to calibrate your standing baseline.'
            : 'Frame your body clearly inside the camera viewport.',
      });
    }
  };

  const handleStopAndSave = async () => {
    const finalReps = reps;
    const durationSec = camera.elapsedSec;
    camera.stop();

    if (finalReps <= 0) {
      onToast({
        type: 'info',
        title: 'Session Stopped',
        message: 'No verified movements were detected, so 0 XP was awarded.',
      });
      return;
    }

    await onSaveWorkout({
      sessionId: sessionIdRef.current || `${exerciseType}-${Date.now()}`,
      type: exerciseType,
      durationSec,
      reps: finalReps,
      verified: true,
    });
    setReps(0);
  };

  const isMirrored = camera.facingMode === 'user';
  const previewXp = calculateWorkoutXp({ type: exerciseType, reps, verified: true });

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#A5FF75]/20 bg-[#070B09]">
        <div className="relative aspect-[4/3] w-full sm:aspect-video">
          <video
            ref={camera.videoRef}
            playsInline
            muted
            className={`h-full w-full object-cover ${isMirrored ? '-scale-x-100' : ''} ${
              camera.status === 'tracking' ? 'opacity-100' : 'opacity-20'
            }`}
          />
          <canvas
            ref={camera.canvasRef}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
              isMirrored ? '-scale-x-100' : ''
            }`}
          />

          <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A5FF75]/25 bg-[#090D0B]/85 px-3 py-1 text-xs backdrop-blur-sm">
              <span
                className={`h-2 w-2 rounded-full ${
                  camera.status === 'tracking'
                    ? camera.poseDetected
                      ? 'animate-pulse bg-[#A5FF75]'
                      : 'bg-amber-400'
                    : camera.status === 'initializing'
                      ? 'animate-pulse bg-amber-300'
                      : 'bg-slate-500'
                }`}
              />
              <span className="font-medium text-[#ECF7F0]">
                {camera.status === 'tracking'
                  ? camera.poseDetected
                    ? 'Pose Locked'
                    : 'Searching for Body...'
                  : camera.status === 'initializing'
                    ? 'Loading MediaPipe AI...'
                    : camera.status === 'error'
                      ? 'Camera Error'
                      : 'Camera Idle'}
              </span>
            </div>

            <button
              type="button"
              onClick={camera.toggleFacingMode}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#A5FF75]/25 bg-[#090D0B]/85 px-3 py-1 text-xs font-medium text-[#ECF7F0] backdrop-blur-sm hover:border-[#A5FF75]/60"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#A5FF75]" />
              <span>{camera.facingMode === 'user' ? 'Front' : 'Rear'}</span>
            </button>
          </div>

          {camera.status === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A5FF75]/30 bg-[#131D17] text-[#A5FF75]">
                <Camera className="h-6 w-6" />
              </div>
              <p className="mt-3 max-w-xs text-sm font-medium text-[#ECF7F0]">
                Press Start to activate local AI pose detection
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#88A192]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#A5FF75]" />
                Processed 100% locally on your device
              </p>
            </div>
          )}

          {camera.status === 'initializing' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090D0B]/70 p-6 text-center backdrop-blur-xs">
              <Loader2 className="h-8 w-8 animate-spin text-[#A5FF75]" />
              <p className="mt-3 text-sm font-medium text-[#ECF7F0]">
                Initializing camera &amp; MediaPipe Pose Landmarker...
              </p>
            </div>
          )}

          {camera.status === 'error' && camera.error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090D0B]/85 p-6 text-center">
              <AlertTriangle className="h-8 w-8 text-rose-400" />
              <p className="mt-2 max-w-sm text-sm font-semibold text-rose-200">
                {camera.error}
              </p>
            </div>
          )}
        </div>
      </div>

      {exerciseType === EXERCISE_TYPES.SKIPPING &&
        camera.status === 'tracking' &&
        stage === 'CALIBRATING' && (
          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            <div className="flex items-center justify-between font-semibold">
              <span>Calibrating standing height baseline...</span>
              <span className="font-mono-num">{calibrationPct}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#090D0B]">
              <div className="h-full bg-amber-400" style={{ width: `${calibrationPct}%` }} />
            </div>
          </div>
        )}

      {exerciseType === EXERCISE_TYPES.SKIPPING &&
        camera.status === 'tracking' &&
        stage === 'UNAVAILABLE' && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Pose landmarks unavailable for reliable jump tracking. Step back into full
              lighting with shoulders and hips visible.
            </span>
          </div>
        )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#A5FF75]/18 bg-[#090D0B] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#88A192]">
            {exerciseType === EXERCISE_TYPES.SKIPPING ? 'Jumps' : 'Reps'}
          </p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#A5FF75]">{reps}</p>
        </div>

        <div className="rounded-xl border border-[#A5FF75]/18 bg-[#090D0B] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#88A192]">
            {exerciseType === EXERCISE_TYPES.SKIPPING
              ? 'Vertical Lift'
              : exerciseType === EXERCISE_TYPES.PUSHUPS
                ? 'Elbow Angle'
                : 'Knee Angle'}
          </p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#ECF7F0]">
            {exerciseType === EXERCISE_TYPES.SKIPPING
              ? `${verticalDeltaPct}%`
              : angle !== null
                ? `${angle}°`
                : '--'}
          </p>
        </div>

        <div className="rounded-xl border border-[#A5FF75]/18 bg-[#090D0B] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Phase</p>
          <p className="mt-1.5 text-sm font-bold text-[#ECF7F0]">
            {stage === 'LOW_VISIBILITY' ? 'Adjust Framing' : stage}
          </p>
          {activeSide && <p className="text-[10px] text-[#88A192]">{activeSide} side</p>}
        </div>

        <div className="rounded-xl border border-[#A5FF75]/18 bg-[#090D0B] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Time / Est. XP</p>
          <p className="font-mono-num mt-1 text-lg font-bold text-[#ECF7F0]">
            {formatDuration(camera.elapsedSec)}
          </p>
          <p className="font-mono-num text-xs text-[#A5FF75]">+{previewXp} XP</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {camera.status !== 'tracking' && camera.status !== 'initializing' ? (
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#A5FF75] px-5 py-3 text-sm font-bold text-[#090D0B] transition hover:brightness-105 sm:flex-none"
          >
            <Play className="h-4 w-4" />
            Start {EXERCISE_META[exerciseType].name}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleStopAndSave}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/25 sm:flex-none"
            >
              <Square className="h-4 w-4" />
              Stop &amp; Save ({reps})
            </button>
            {exerciseType === EXERCISE_TYPES.SKIPPING && (
              <button
                type="button"
                onClick={() => {
                  skippingRef.current.recalibrate();
                  setCalibrationPct(0);
                  setStage('CALIBRATING');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#A5FF75]/20 bg-[#090D0B] px-4 py-3 text-sm text-[#ECF7F0] hover:border-[#A5FF75]/50"
              >
                <RefreshCw className="h-4 w-4 text-[#A5FF75]" />
                Recalibrate
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function WalkingPanel({ stats, onToast, onSaveWorkout }) {
  const sessionIdRef = useRef(null);
  const motion = useMotion({
    onError: (msg) =>
      onToast({ type: 'error', title: 'Motion Sensor Unavailable', message: msg }),
  });

  const handleStart = async () => {
    sessionIdRef.current = `walking-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const ok = await motion.start();
    if (ok) {
      onToast({
        type: 'info',
        title: 'Workout Started: Walking',
        message: 'Carry your phone naturally while walking to count steps.',
      });
    }
  };

  const handleStopAndSave = async () => {
    const steps = motion.steps;
    const durationSec = motion.elapsedSec;
    motion.stop();

    if (steps <= 0) {
      onToast({
        type: 'info',
        title: 'Walking Stopped',
        message: 'No motion steps were detected, so 0 XP was awarded.',
      });
      return;
    }

    await onSaveWorkout({
      sessionId: sessionIdRef.current || `walking-${Date.now()}`,
      type: EXERCISE_TYPES.WALKING,
      durationSec,
      steps,
      verified: true,
    });
  };

  const previewXp = calculateWorkoutXp({
    type: EXERCISE_TYPES.WALKING,
    steps: motion.steps,
    verified: true,
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#A5FF75]/18 bg-[#090D0B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#A5FF75]/30 bg-[#A5FF75]/12 text-[#A5FF75]">
              <Footprints className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#ECF7F0]">DeviceMotion Step Detector</h3>
              <p className="text-xs text-[#88A192]">
                {motion.isSupported
                  ? motion.isTracking
                    ? motion.sensorSignalReceived
                      ? 'Receiving live accelerometer telemetry'
                      : 'Listening for motion sensor events...'
                    : 'Ready to request motion sensor access'
                  : 'DeviceMotion API unsupported in this browser'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
              motion.isTracking
                ? 'border-[#A5FF75]/40 bg-[#A5FF75]/15 text-[#A5FF75]'
                : 'border-[#A5FF75]/15 bg-[#131D17] text-[#88A192]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                motion.isTracking ? 'animate-pulse bg-[#A5FF75]' : 'bg-slate-500'
              }`}
            />
            {motion.isTracking ? 'Tracking Active' : 'Standby'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Session Steps</p>
            <p className="font-mono-num mt-1 text-2xl font-bold text-[#A5FF75]">{motion.steps}</p>
          </div>
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Today Total</p>
            <p className="font-mono-num mt-1 text-2xl font-bold text-[#ECF7F0]">
              {(stats.daily?.steps || 0) + motion.steps}
            </p>
          </div>
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Accel Delta</p>
            <p className="font-mono-num mt-1 text-2xl font-bold text-[#ECF7F0]">
              {motion.liveMagnitude}
            </p>
            <p className="text-[10px] text-[#88A192]">m/s²</p>
          </div>
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Time / Est. XP</p>
            <p className="font-mono-num mt-1 text-lg font-bold text-[#ECF7F0]">
              {formatDuration(motion.elapsedSec)}
            </p>
            <p className="font-mono-num text-xs text-[#A5FF75]">+{previewXp} XP</p>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#A5FF75]/15 bg-[#090D0B] p-3.5 text-xs text-[#88A192]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A5FF75]" />
        <div>
          <p className="font-medium text-[#ECF7F0]">Estimated Tracking Accuracy</p>
          <p className="mt-0.5 leading-relaxed">
            Accelerometer step counting is estimated (~80–90% accuracy on mobile while active).
            Devices without motion sensors will stay at 0 steps — no fake steps are generated.
          </p>
        </div>
      </div>

      {motion.error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{motion.error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {!motion.isTracking ? (
          <button
            type="button"
            onClick={handleStart}
            disabled={!motion.isSupported}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A5FF75] px-5 py-3 text-sm font-bold text-[#090D0B] transition hover:brightness-105 disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Start Step Tracking
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopAndSave}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/25"
          >
            <Square className="h-4 w-4" />
            Stop &amp; Save ({motion.steps} steps)
          </button>
        )}
      </div>
    </div>
  );
}

function GpsPanel({ mode, onToast, onSaveWorkout }) {
  const sessionIdRef = useRef(null);
  const gps = useGPS({
    mode,
    onPermissionDenied: (msg) =>
      onToast({ type: 'error', title: 'GPS Permission Denied', message: msg }),
  });

  const isCycling = mode === 'cycling';
  const exerciseType = isCycling ? EXERCISE_TYPES.CYCLING : EXERCISE_TYPES.RUNNING;

  const handleStart = () => {
    sessionIdRef.current = `${mode}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const ok = gps.start();
    if (ok) {
      onToast({
        type: 'info',
        title: `Workout Started: ${isCycling ? 'Cycling' : 'Running'}`,
        message: 'Tracking GPS coordinates locally in your browser.',
      });
    }
  };

  const handleStopAndSave = async () => {
    const distanceKm = gps.distanceKm;
    const durationSec = gps.elapsedSec;
    const avgSpeedKmh = gps.avgSpeedKmh;
    const paceLabel = gps.paceLabel;
    gps.stop();

    if (distanceKm < 0.01 && durationSec < 5) {
      onToast({
        type: 'info',
        title: 'Tracking Stopped',
        message: 'No measurable GPS distance was recorded, so 0 XP was awarded.',
      });
      return;
    }

    await onSaveWorkout({
      sessionId: sessionIdRef.current || `${mode}-${Date.now()}`,
      type: exerciseType,
      durationSec,
      distanceKm,
      avgSpeedKmh,
      paceLabel,
      verified: true,
    });
  };

  const previewXp = calculateWorkoutXp({
    type: exerciseType,
    distanceKm: gps.distanceKm,
    verified: true,
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#A5FF75]/18 bg-[#090D0B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#A5FF75]/30 bg-[#A5FF75]/12 text-[#A5FF75]">
              {isCycling ? <Bike className="h-5 w-5" /> : <MapPin className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#ECF7F0]">
                {isCycling ? 'GPS Cycling Tracker' : 'GPS Running Tracker'}
              </h3>
              <p className="text-xs text-[#88A192]">{gps.statusMessage}</p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
              gps.isTracking
                ? 'border-[#A5FF75]/40 bg-[#A5FF75]/15 text-[#A5FF75]'
                : 'border-[#A5FF75]/15 bg-[#131D17] text-[#88A192]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                gps.isTracking ? 'animate-pulse bg-[#A5FF75]' : 'bg-slate-500'
              }`}
            />
            {gps.isTracking ? 'GPS Live' : 'Standby'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Distance</p>
            <p className="font-mono-num mt-1 text-2xl font-bold text-[#A5FF75]">
              {gps.distanceKm.toFixed(2)}
            </p>
            <p className="text-[10px] text-[#88A192]">kilometers</p>
          </div>
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">
              {isCycling ? 'Avg Speed' : 'Avg Pace'}
            </p>
            <p className="font-mono-num mt-1 text-xl font-bold text-[#ECF7F0]">
              {isCycling ? `${gps.avgSpeedKmh.toFixed(1)} km/h` : gps.paceLabel}
            </p>
          </div>
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Duration</p>
            <p className="font-mono-num mt-1 text-2xl font-bold text-[#ECF7F0]">
              {formatDuration(gps.elapsedSec)}
            </p>
          </div>
          <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#88A192]">Accuracy / XP</p>
            <p className="font-mono-num mt-1 text-lg font-bold text-[#ECF7F0]">
              {gps.accuracyMeters !== null ? `±${gps.accuracyMeters}m` : '--'}
            </p>
            <p className="font-mono-num text-xs text-[#A5FF75]">+{previewXp} XP</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-[#88A192]">
        <ShieldCheck className="h-4 w-4 text-[#A5FF75]" />
        <span>GPS coordinates stay strictly in your browser and are never uploaded.</span>
      </div>

      {gps.error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{gps.error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {!gps.isTracking ? (
          <button
            type="button"
            onClick={handleStart}
            disabled={!gps.isSupported}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A5FF75] px-5 py-3 text-sm font-bold text-[#090D0B] transition hover:brightness-105 disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Start {isCycling ? 'GPS Ride' : 'GPS Run'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopAndSave}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/25"
          >
            <Square className="h-4 w-4" />
            Stop &amp; Save ({gps.distanceKm.toFixed(2)} km)
          </button>
        )}
      </div>
    </div>
  );
}

function FitDualRings({ moveMinutes, heartPoints, activityState }) {
  const moveGoal = 30;
  const heartGoal = 20;
  const moveRatio = Math.min(1, moveMinutes / moveGoal);
  const heartRatio = Math.min(1, heartPoints / heartGoal);

  const outerR = 66;
  const innerR = 50;
  const outerC = 2 * Math.PI * outerR;
  const innerC = 2 * Math.PI * innerR;

  const stateMeta = {
    [MOTION_STATES.STILL]: { label: 'Still', color: 'text-[#88A192]' },
    [MOTION_STATES.WALKING]: { label: 'Walking', color: 'text-[#A5FF75]' },
    [MOTION_STATES.RUNNING]: { label: 'Running', color: 'text-amber-300' },
    [MOTION_STATES.CYCLING]: { label: 'Cycling', color: 'text-sky-300' },
  }[activityState] || { label: 'Still', color: 'text-[#88A192]' };

  return (
    <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
      <svg className="h-44 w-44 -rotate-90" viewBox="0 0 160 160">
        <circle
          cx="80"
          cy="80"
          r={outerR}
          fill="none"
          stroke="rgba(165, 255, 117, 0.14)"
          strokeWidth="10"
        />
        <motion.circle
          cx="80"
          cy="80"
          r={outerR}
          fill="none"
          stroke="#A5FF75"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={outerC}
          animate={{ strokeDashoffset: outerC * (1 - moveRatio) }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
        <circle
          cx="80"
          cy="80"
          r={innerR}
          fill="none"
          stroke="rgba(56, 189, 248, 0.15)"
          strokeWidth="10"
        />
        <motion.circle
          cx="80"
          cy="80"
          r={innerR}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={innerC}
          animate={{ strokeDashoffset: innerC * (1 - heartRatio) }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-xs font-bold uppercase tracking-wider ${stateMeta.color}`}>
          {stateMeta.label}
        </span>
        <span className="font-mono-num mt-0.5 text-xl font-bold text-[#ECF7F0]">
          {heartPoints}
        </span>
        <span className="text-[10px] text-[#88A192]">Heart Pts</span>
      </div>
    </div>
  );
}

function AutoMotionPanel({ autoMotion, stats, onStartAutoMotion, onStopAndSaveAutoMotion }) {
  const { snapshot, isTracking, isMotionSupported, isGpsSupported, gpsAssistEnabled, gpsStatus, elapsedSec, sensorSignalReceived, error } =
    autoMotion;

  const previewXp = calculateWorkoutXp({
    type: EXERCISE_TYPES.AUTO_MOTION,
    steps: snapshot.steps,
    distanceKm: snapshot.distanceKm,
    runDistanceKm: snapshot.runDistanceKm,
    cycleDistanceKm: snapshot.cycleDistanceKm,
    verified: true,
  });

  const totalDailyMoveMins = (stats.daily?.moveMinutes || 0) + snapshot.moveMinutes;
  const totalDailyHeartPts = (stats.daily?.heartPoints || 0) + snapshot.heartPoints;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#A5FF75]/18 bg-[#090D0B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#A5FF75]/30 bg-[#A5FF75]/12 text-[#A5FF75]">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#ECF7F0]">
                Auto Motion Fitness Tracker
              </h3>
              <p className="text-xs text-[#88A192]">
                {isMotionSupported
                  ? isTracking
                    ? sensorSignalReceived
                      ? 'Auto-classifying Still, Walking, Running & Cycling in real time'
                      : 'Listening for motion sensor telemetry...'
                    : 'Automatically detects activity type, steps, Move Minutes & Heart Points'
                  : 'DeviceMotion API unsupported in this browser'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
              isTracking
                ? 'border-[#A5FF75]/40 bg-[#A5FF75]/15 text-[#A5FF75]'
                : 'border-[#A5FF75]/15 bg-[#131D17] text-[#88A192]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isTracking ? 'animate-pulse bg-[#A5FF75]' : 'bg-slate-500'
              }`}
            />
            {isTracking ? 'Auto Tracking Live' : 'Standby'}
          </span>
        </div>

        {/* Google Fit style Ring + Telemetry */}
        <div className="mt-5 flex flex-col items-center gap-6 md:flex-row">
          <FitDualRings
            moveMinutes={totalDailyMoveMins}
            heartPoints={totalDailyHeartPts}
            activityState={snapshot.activityState}
          />

          <div className="grid w-full flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#A5FF75]">
                Move Minutes
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#ECF7F0]">
                {totalDailyMoveMins}
              </p>
              <p className="text-[10px] text-[#88A192]">
                Session: {formatDuration(snapshot.activeSeconds)} active
              </p>
            </div>

            <div className="rounded-xl border border-sky-400/20 bg-[#0E1511] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-sky-300">
                Heart Points
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#ECF7F0]">
                {totalDailyHeartPts}
              </p>
              <p className="text-[10px] text-[#88A192]">1/min walk • 2/min run</p>
            </div>

            <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#88A192]">
                Auto Steps
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#A5FF75]">
                {snapshot.steps}
              </p>
              <p className="text-[10px] text-[#88A192]">
                Cadence: {snapshot.cadenceSpm} spm
              </p>
            </div>

            <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#88A192]">
                Detected Motion
              </p>
              <p className="mt-1 text-lg font-bold text-[#ECF7F0]">
                {snapshot.activityState}
              </p>
              <p className="font-mono-num text-[10px] text-[#88A192]">
                Intensity: {snapshot.avgIntensity} m/s²
              </p>
            </div>

            <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#88A192]">
                GPS Distance
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[#ECF7F0]">
                {snapshot.distanceKm.toFixed(2)}
              </p>
              <p className="text-[10px] text-[#88A192]">
                {gpsAssistEnabled ? `${snapshot.gpsSpeedKmh.toFixed(1)} km/h` : 'GPS assist off'}
              </p>
            </div>

            <div className="rounded-xl border border-[#A5FF75]/15 bg-[#0E1511] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#88A192]">
                Session / Est. XP
              </p>
              <p className="font-mono-num mt-1 text-lg font-bold text-[#ECF7F0]">
                {formatDuration(elapsedSec)}
              </p>
              <p className="font-mono-num text-xs text-[#A5FF75]">+{previewXp} XP</p>
            </div>
          </div>
        </div>

        {/* Optional GPS Speed/Distance Assist toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A5FF75]/12 bg-[#0E1511] px-4 py-3 text-xs">
          <div>
            <p className="font-semibold text-[#ECF7F0]">
              GPS Speed &amp; Distance Assist (Walk / Run / Cycle)
            </p>
            <p className="text-[11px] text-[#88A192]">{gpsStatus}</p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={gpsAssistEnabled}
              disabled={!isGpsSupported}
              onChange={(e) => autoMotion.toggleGpsAssist(e.target.checked)}
              className="h-4 w-4 accent-[#A5FF75]"
            />
            <span className="font-semibold text-[#A5FF75]">
              {gpsAssistEnabled ? 'Enabled' : 'Off'}
            </span>
          </label>
        </div>

        {/* Auto-Detected Activity Timeline */}
        {snapshot.segments.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#A5FF75]/12 bg-[#0E1511] p-3.5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#88A192]">
              Detected Activity Journal
            </p>
            <div className="space-y-1.5">
              {snapshot.segments.slice(0, 5).map((seg) => (
                <div
                  key={seg.id}
                  className="flex items-center justify-between rounded-lg bg-[#090D0B] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Activity className="h-3.5 w-3.5 text-[#A5FF75]" />
                    <span className="font-semibold text-[#ECF7F0]">{seg.activity}</span>
                    <span className="text-[#88A192]">
                      {new Date(seg.startedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="font-mono-num flex items-center gap-3 text-[#88A192]">
                    <span>{formatDuration(seg.durationSec)}</span>
                    {seg.steps > 0 && <span className="text-[#A5FF75]">{seg.steps} steps</span>}
                    {seg.distanceKm > 0 && (
                      <span className="text-sky-300">{seg.distanceKm.toFixed(2)} km</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#A5FF75]/15 bg-[#090D0B] p-3.5 text-xs text-[#88A192]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A5FF75]" />
        <div>
          <p className="font-medium text-[#ECF7F0]">How Auto Motion Works in Browser</p>
          <p className="mt-0.5 leading-relaxed">
            Like Google Fit, Auto Motion listens to your accelerometer (and optional GPS) to
            classify Walking, Running, and Cycling automatically and keeps running while you
            navigate tabs. Web browsers pause sensor access if the tab is closed or screen
            locks; zero fake counts are ever added.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {!isTracking ? (
          <button
            type="button"
            onClick={() => onStartAutoMotion({ withGps: gpsAssistEnabled })}
            disabled={!isMotionSupported}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A5FF75] px-5 py-3 text-sm font-bold text-[#090D0B] transition hover:brightness-105 disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Start Auto Motion Tracker
          </button>
        ) : (
          <button
            type="button"
            onClick={onStopAndSaveAutoMotion}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/25"
          >
            <Square className="h-4 w-4" />
            Stop &amp; Save ({snapshot.steps} steps • +{previewXp} XP)
          </button>
        )}
      </div>
    </div>
  );
}

export function Workout({
  selectedExercise,
  onSelectExercise,
  stats,
  settings,
  autoMotion,
  onStartAutoMotion,
  onStopAndSaveAutoMotion,
  onToast,
  onSaveWorkout,
}) {
  const activeMeta = EXERCISE_META[selectedExercise] || EXERCISE_META[EXERCISE_TYPES.AUTO_MOTION];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#ECF7F0] sm:text-3xl">
            Real-Life Exercise Tracker
          </h1>
          <p className="mt-1 text-xs text-[#88A192] sm:text-sm">
            Real movement verified via MediaPipe Pose AI, GPS, and device accelerometers.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-[#A5FF75]/25 bg-[#0E1511] px-3 py-2 text-xs text-[#88A192]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#A5FF75]" />
          <span>On-device only • No video or GPS uploaded</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {Object.values(EXERCISE_META).map((ex) => {
          const active = ex.id === activeMeta.id;
          const isAutoLive =
            ex.id === EXERCISE_TYPES.AUTO_MOTION && autoMotion?.isTracking;
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => onSelectExercise(ex.id)}
              className={`rounded-2xl border p-3 text-left transition ${
                active
                  ? 'border-[#A5FF75] bg-[#131D17]'
                  : 'border-[#A5FF75]/14 bg-[#0E1511] hover:border-[#A5FF75]/35'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <p className={`text-sm font-bold ${active ? 'text-[#A5FF75]' : 'text-[#ECF7F0]'}`}>
                  {ex.name}
                </p>
                {isAutoLive && (
                  <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#A5FF75]" />
                )}
              </div>
              <p className="mt-0.5 text-[10px] text-[#88A192]">{ex.trackingMethod}</p>
              <p className="font-mono-num mt-1.5 text-[10px] font-semibold text-[#A5FF75]">
                {ex.xpRuleLabel}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-3xl border border-[#A5FF75]/18 bg-[#0E1511] p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#A5FF75]/10 pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#ECF7F0]">{activeMeta.name}</h2>
            <p className="text-xs text-[#88A192]">{activeMeta.description}</p>
          </div>
          <span className="font-mono-num rounded-lg border border-[#A5FF75]/25 bg-[#090D0B] px-3 py-1 text-xs font-semibold text-[#A5FF75]">
            {activeMeta.xpRuleLabel}
          </span>
        </div>

        {activeMeta.id === EXERCISE_TYPES.AUTO_MOTION && (
          <AutoMotionPanel
            autoMotion={autoMotion}
            stats={stats}
            onStartAutoMotion={onStartAutoMotion}
            onStopAndSaveAutoMotion={onStopAndSaveAutoMotion}
          />
        )}

        {(activeMeta.id === EXERCISE_TYPES.PUSHUPS ||
          activeMeta.id === EXERCISE_TYPES.SQUATS ||
          activeMeta.id === EXERCISE_TYPES.SKIPPING) && (
          <CameraWorkoutPanel
            key={activeMeta.id}
            exerciseType={activeMeta.id}
            soundEnabled={settings.soundEnabled}
            onToast={onToast}
            onSaveWorkout={onSaveWorkout}
          />
        )}

        {activeMeta.id === EXERCISE_TYPES.WALKING && (
          <WalkingPanel
            key="walking"
            stats={stats}
            onToast={onToast}
            onSaveWorkout={onSaveWorkout}
          />
        )}

        {activeMeta.id === EXERCISE_TYPES.RUNNING && (
          <GpsPanel
            key="running"
            mode="running"
            onToast={onToast}
            onSaveWorkout={onSaveWorkout}
          />
        )}

        {activeMeta.id === EXERCISE_TYPES.CYCLING && (
          <GpsPanel
            key="cycling"
            mode="cycling"
            onToast={onToast}
            onSaveWorkout={onSaveWorkout}
          />
        )}
      </div>
    </div>
  );
}
