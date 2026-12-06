import {
  Download,
  Palette,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isIndexedDbSupported } from '../utils/storage.js';

const THEMES = [
  { id: 'emerald', label: 'Neon Emerald (Default)' },
  { id: 'tactical', label: 'Tactical Dark' },
  { id: 'high-contrast', label: 'High Contrast' },
];

export function Settings({
  settings,
  onUpdateSettings,
  onResetProgress,
  onResetHistory,
  onResetAchievements,
  onResetLogins,
  onExportData,
  onImportData,
  onToast,
}) {
  const fileInputRef = useRef(null);
  const [pendingReset, setPendingReset] = useState(null); // null | 'progress' | 'history' | 'achievements' | 'logins'
  const [cameraPermState, setCameraPermState] = useState('unknown');
  const [geoPermState, setGeoPermState] = useState('unknown');

  const checkPermissions = async () => {
    if (!navigator.permissions?.query) {
      setCameraPermState('unsupported');
      setGeoPermState('unsupported');
      return;
    }
    try {
      const cam = await navigator.permissions.query({ name: 'camera' });
      setCameraPermState(cam.state);
    } catch {
      setCameraPermState('check-on-use');
    }
    try {
      const geo = await navigator.permissions.query({ name: 'geolocation' });
      setGeoPermState(geo.state);
    } catch {
      setGeoPermState('check-on-use');
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      if (!navigator.permissions?.query) {
        if (active) {
          setCameraPermState('unsupported');
          setGeoPermState('unsupported');
        }
        return;
      }
      try {
        const cam = await navigator.permissions.query({ name: 'camera' });
        if (active) setCameraPermState(cam.state);
      } catch {
        if (active) setCameraPermState('check-on-use');
      }
      try {
        const geo = await navigator.permissions.query({ name: 'geolocation' });
        if (active) setGeoPermState(geo.state);
      } catch {
        if (active) setGeoPermState('check-on-use');
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleExport = () => {
    const data = onExportData();
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `real-life-fitness-${data.player.playerId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast({
      type: 'success',
      title: 'JSON Exported',
      message: 'Downloaded your local RPG save file.',
    });
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await onImportData(parsed);
      if (!res.ok) {
        onToast({ type: 'error', title: 'Import Failed', message: res.error });
      }
    } catch {
      onToast({
        type: 'error',
        title: 'Invalid JSON',
        message: 'Selected file could not be parsed as valid JSON.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const sensorDiagnostics = [
    {
      label: 'Camera (MediaDevices)',
      available: Boolean(navigator.mediaDevices?.getUserMedia),
      extra: `Permission: ${cameraPermState}`,
    },
    {
      label: 'GPS (Geolocation API)',
      available: 'geolocation' in navigator,
      extra: `Permission: ${geoPermState}`,
    },
    {
      label: 'Motion Sensors (DeviceMotion)',
      available: 'DeviceMotionEvent' in window,
      extra:
        typeof window.DeviceMotionEvent?.requestPermission === 'function'
          ? 'Requires iOS prompt on start'
          : 'Standard browser event',
    },
    {
      label: 'IndexedDB Workout Storage',
      available: isIndexedDbSupported(),
      extra: 'Local workout log store',
    },
    {
      label: 'LocalStorage Profile Store',
      available: typeof window.localStorage !== 'undefined',
      extra: 'Active profile & stats',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#ECF7F0] sm:text-3xl">Settings</h1>
        <p className="mt-1 text-xs text-[#88A192] sm:text-sm">
          Manage theme preferences, audio feedback, sensor diagnostics, and local backups.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#A5FF75]" />
            <h2 className="text-base font-semibold text-[#ECF7F0]">Theme Preferences</h2>
          </div>

          <div className="mt-4 space-y-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: t.id })}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                  settings.theme === t.id
                    ? 'border-[#A5FF75] bg-[#131D17] text-[#A5FF75]'
                    : 'border-[#A5FF75]/12 bg-[#090D0B] text-[#ECF7F0] hover:border-[#A5FF75]/35'
                }`}
              >
                <span>{t.label}</span>
                {settings.theme === t.id && <span>Active</span>}
              </button>
            ))}
          </div>

          <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-[#A5FF75]/12 bg-[#090D0B] px-3.5 py-2.5 text-xs">
            <span className="text-[#ECF7F0]">Compact Dashboard Cards</span>
            <input
              type="checkbox"
              checked={Boolean(settings.compactCards)}
              onChange={(e) => onUpdateSettings({ compactCards: e.target.checked })}
              className="h-4 w-4 accent-[#A5FF75]"
            />
          </label>
        </div>

        <div className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5">
          <div className="flex items-center gap-2">
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#A5FF75]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#88A192]" />
            )}
            <h2 className="text-base font-semibold text-[#ECF7F0]">Audio &amp; Feedback</h2>
          </div>
          <p className="mt-1 text-xs text-[#88A192]">
            Play subtle synthesized chimes on reps, XP gains, achievements, and level-ups.
          </p>

          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`mt-4 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
              settings.soundEnabled
                ? 'border-[#A5FF75]/40 bg-[#A5FF75]/12 text-[#A5FF75]'
                : 'border-[#A5FF75]/15 bg-[#090D0B] text-[#88A192]'
            }`}
          >
            <span>Sound Effects</span>
            <span>{settings.soundEnabled ? 'Enabled' : 'Muted'}</span>
          </button>

          <div className="mt-4 rounded-xl border border-[#A5FF75]/15 bg-[#090D0B] p-3.5 text-xs text-[#88A192]">
            <div className="flex items-center gap-2 font-semibold text-[#ECF7F0]">
              <ShieldCheck className="h-4 w-4 text-[#A5FF75]" />
              Local Privacy Guarantee
            </div>
            <p className="mt-1 leading-relaxed">
              Camera video is analyzed frame-by-frame in browser memory using MediaPipe WASM.
              No footage, photos, or GPS trails leave your device.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#ECF7F0]">
              Camera Permission &amp; Sensor Availability
            </h2>
            <p className="mt-0.5 text-xs text-[#88A192]">
              Live diagnostic status of browser hardware APIs on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={checkPermissions}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#A5FF75]/20 bg-[#090D0B] px-3 py-1.5 text-xs font-medium text-[#ECF7F0] hover:border-[#A5FF75]/50"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#A5FF75]" />
            Refresh
          </button>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {sensorDiagnostics.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#A5FF75]/12 bg-[#090D0B] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#ECF7F0]">{item.label}</p>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    item.available
                      ? 'bg-[#A5FF75]/15 text-[#A5FF75]'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {item.available ? 'Available' : 'Unsupported'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#88A192]">{item.extra}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5">
        <h2 className="text-base font-semibold text-[#ECF7F0]">
          Local Data Backup &amp; Reset
        </h2>
        <p className="mt-1 text-xs text-[#88A192]">
          Export your stats and workout logs as JSON, restore from a backup, or reset
          progress.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-[#A5FF75]/35 bg-[#A5FF75]/12 px-4 py-2.5 text-xs font-semibold text-[#A5FF75] transition hover:bg-[#A5FF75]/20"
          >
            <Download className="h-4 w-4" />
            Export Data (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#A5FF75]/20 bg-[#090D0B] px-4 py-2.5 text-xs font-semibold text-[#ECF7F0] transition hover:border-[#A5FF75]/50"
          >
            <Upload className="h-4 w-4 text-[#A5FF75]" />
            Import Data (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setPendingReset('history')}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
          >
            <RefreshCw className="h-4 w-4" />
            Reset Workout History
          </button>

          <button
            type="button"
            onClick={() => setPendingReset('achievements')}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
          >
            <RefreshCw className="h-4 w-4" />
            Reset Achievements
          </button>

          <button
            type="button"
            onClick={() => setPendingReset('logins')}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            Reset Saved Logins
          </button>

          <button
            type="button"
            onClick={() => setPendingReset('progress')}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            Reset All Game Progress
          </button>
        </div>

        {pendingReset && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3">
            <span className="text-xs font-medium text-rose-200">
              {pendingReset === 'history' && 'Clear all saved workout history logs for this player?'}
              {pendingReset === 'achievements' && 'Reset all unlocked achievements and badge progress?'}
              {pendingReset === 'logins' && 'Erase all saved local login profiles and sign out?'}
              {pendingReset === 'progress' && 'Erase all XP, levels, achievements, and workout history?'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (pendingReset === 'history') await onResetHistory?.();
                  else if (pendingReset === 'achievements') onResetAchievements?.();
                  else if (pendingReset === 'logins') await onResetLogins?.();
                  else if (pendingReset === 'progress') await onResetProgress?.();
                  setPendingReset(null);
                }}
                className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setPendingReset(null)}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-[#ECF7F0]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
