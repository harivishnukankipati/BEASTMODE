import { DrawingUtils, FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { useCallback, useEffect, useRef, useState } from 'react';

const LOCAL_WASM_PATH = '/mediapipe/wasm';
const LOCAL_MODEL_PATH = '/mediapipe/models/pose_landmarker_lite.task';
const CDN_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

let cachedLandmarkerPromise = null;

async function getSharedPoseLandmarker() {
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
      const create = (modelAssetPath, delegate) =>
        PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath, delegate },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.55,
          minPosePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });

      try {
        return await create(LOCAL_MODEL_PATH, 'GPU');
      } catch {
        try {
          return await create(LOCAL_MODEL_PATH, 'CPU');
        } catch {
          try {
            return await create(CDN_MODEL_PATH, 'GPU');
          } catch {
            return await create(CDN_MODEL_PATH, 'CPU');
          }
        }
      }
    })().catch((err) => {
      cachedLandmarkerPromise = null;
      throw err;
    });
  }
  return cachedLandmarkerPromise;
}

function mapCameraError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      code: 'PERMISSION_DENIED',
      message: 'Camera permission was denied. Allow camera access in your browser settings.',
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return { code: 'NO_CAMERA', message: 'No camera device was detected on this device.' };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return { code: 'CAMERA_BUSY', message: 'Camera is currently in use by another app.' };
  }
  return { code: 'UNKNOWN', message: err?.message || 'Unable to access camera.' };
}

export function useCamera({ onLandmarks, onPermissionDenied }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const runTokenRef = useRef(0);
  const lastFrameTimeRef = useRef(-1);
  const onLandmarksRef = useRef(onLandmarks);
  const onPermissionDeniedRef = useRef(onPermissionDenied);

  const [status, setStatus] = useState('idle'); // idle | initializing | tracking | error
  const [error, setError] = useState(null);
  const [facingMode, setFacingMode] = useState('user');
  const [poseDetected, setPoseDetected] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    onLandmarksRef.current = onLandmarks;
  }, [onLandmarks]);

  useEffect(() => {
    onPermissionDeniedRef.current = onPermissionDenied;
  }, [onPermissionDenied]);

  const stop = useCallback(() => {
    runTokenRef.current += 1;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }

    lastFrameTimeRef.current = -1;
    setPoseDetected(false);
    setStatus('idle');
  }, []);

  const start = useCallback(
    async (overrideFacing) => {
      stop();

      if (!navigator.mediaDevices?.getUserMedia) {
        const msg = 'Camera API is unavailable. Use HTTPS or localhost in a modern browser.';
        setError(msg);
        setStatus('error');
        return false;
      }

      const activeToken = runTokenRef.current;
      const targetFacing = overrideFacing || facingMode;
      setError(null);
      setElapsedSec(0);
      setStatus('initializing');

      try {
        const [landmarker, stream] = await Promise.all([
          getSharedPoseLandmarker(),
          navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          }),
        ]);

        if (runTokenRef.current !== activeToken) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((t) => t.stop());
          setStatus('error');
          setError('Video element unavailable.');
          return false;
        }

        video.srcObject = stream;
        video.playsInline = true;
        video.muted = true;
        await video.play();

        if (runTokenRef.current !== activeToken) {
          stop();
          return false;
        }

        setStatus('tracking');
        let lastProcessMs = 0;

        const renderFrame = () => {
          if (runTokenRef.current !== activeToken) return;

          const currentVideo = videoRef.current;
          const canvas = canvasRef.current;

          if (
            currentVideo &&
            canvas &&
            currentVideo.readyState >= 2 &&
            currentVideo.videoWidth > 0 &&
            currentVideo.videoHeight > 0
          ) {
            if (
              canvas.width !== currentVideo.videoWidth ||
              canvas.height !== currentVideo.videoHeight
            ) {
              canvas.width = currentVideo.videoWidth;
              canvas.height = currentVideo.videoHeight;
            }

            const now = performance.now();
            if (now - lastProcessMs >= 40 && now > lastFrameTimeRef.current) {
              lastProcessMs = now;
              lastFrameTimeRef.current = now;

              try {
                const result = landmarker.detectForVideo(currentVideo, now);
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.clearRect(0, 0, canvas.width, canvas.height);
                  const landmarks = result?.landmarks?.[0] || null;
                  if (landmarks && landmarks.length > 0) {
                    setPoseDetected(true);
                    const drawingUtils = new DrawingUtils(ctx);
                    drawingUtils.drawConnectors(landmarks, PoseLandmarker.POSE_CONNECTIONS, {
                      color: 'rgba(165, 255, 117, 0.72)',
                      lineWidth: 2.5,
                    });
                    drawingUtils.drawLandmarks(landmarks, {
                      color: '#A5FF75',
                      fillColor: '#090D0B',
                      lineWidth: 1.5,
                      radius: 3.5,
                    });
                    onLandmarksRef.current?.(landmarks);
                  } else {
                    setPoseDetected(false);
                    onLandmarksRef.current?.(null);
                  }
                }
              } catch {
                // ignore single-frame inference hiccup
              }
            }
          }

          rafRef.current = requestAnimationFrame(renderFrame);
        };

        rafRef.current = requestAnimationFrame(renderFrame);
        return true;
      } catch (err) {
        const mapped = mapCameraError(err);
        setError(mapped.message);
        setStatus('error');
        if (mapped.code === 'PERMISSION_DENIED') {
          onPermissionDeniedRef.current?.(mapped.message);
        }
        stop();
        return false;
      }
    },
    [facingMode, stop]
  );

  const toggleFacingMode = useCallback(() => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (status === 'tracking') {
      start(next);
    }
  }, [facingMode, start, status]);

  useEffect(() => {
    if (status !== 'tracking') return undefined;
    const id = window.setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => () => stop(), [stop]);

  return {
    videoRef,
    canvasRef,
    status,
    error,
    facingMode,
    poseDetected,
    elapsedSec,
    start,
    stop,
    toggleFacingMode,
  };
}
