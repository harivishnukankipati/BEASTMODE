import { Filter, History as HistoryIcon, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EXERCISE_META, formatDuration } from '../utils/xpSystem.js';

export function History({ workouts, loadingHistory, onResetHistory }) {
  const [filterType, setFilterType] = useState('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const filtered = useMemo(() => {
    if (filterType === 'all') return workouts;
    return workouts.filter((w) => w.type === filterType);
  }, [filterType, workouts]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#ECF7F0] sm:text-3xl">Workout History</h1>
          <p className="mt-1 text-xs text-[#88A192] sm:text-sm">
            Stored locally in IndexedDB on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-[#A5FF75]" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            aria-label="Filter workout history by exercise type"
            className="rounded-xl border border-[#A5FF75]/20 bg-[#0E1511] px-3 py-2 text-xs font-medium text-[#ECF7F0] outline-none focus:border-[#A5FF75]"
          >
            <option value="all">All Exercises ({workouts.length})</option>
            {Object.values(EXERCISE_META).map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          {workouts.length > 0 && onResetHistory && (
            !confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset History
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5">
                <span className="text-[11px] text-rose-200">Clear logs?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await onResetHistory();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-[#ECF7F0]"
                >
                  Cancel
                </button>
              </div>
            )
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-4 sm:p-5">
        {loadingHistory ? (
          <p className="py-8 text-center text-sm text-[#88A192]">
            Loading local workout logs...
          </p>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center">
            <HistoryIcon className="mx-auto h-8 w-8 text-[#88A192]" />
            <p className="mt-2 text-sm font-medium text-[#ECF7F0]">
              No matching workouts found
            </p>
            <p className="mt-1 text-xs text-[#88A192]">
              Complete and save a session in the Exercise Tracker to record it here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#A5FF75]/15 text-[11px] uppercase tracking-wider text-[#88A192]">
                  <th className="pb-3 pr-4">Exercise</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Duration</th>
                  <th className="pb-3 pr-4">Reps / Steps</th>
                  <th className="pb-3 pr-4">Distance</th>
                  <th className="pb-3 text-right">XP Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A5FF75]/10">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#131D17]/50">
                    <td className="py-3.5 pr-4 font-semibold text-[#ECF7F0]">{item.name}</td>
                    <td className="py-3.5 pr-4 text-xs text-[#88A192]">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="font-mono-num py-3.5 pr-4 text-xs text-[#ECF7F0]">
                      {formatDuration(item.durationSec)}
                    </td>
                    <td className="font-mono-num py-3.5 pr-4 text-xs text-[#ECF7F0]">
                      {item.reps > 0
                        ? `${item.reps} reps`
                        : item.steps > 0
                          ? `${item.steps} steps`
                          : '—'}
                    </td>
                    <td className="font-mono-num py-3.5 pr-4 text-xs text-[#ECF7F0]">
                      {item.distanceKm > 0 ? `${item.distanceKm.toFixed(2)} km` : '—'}
                    </td>
                    <td className="py-3.5 text-right">
                      <span className="font-mono-num inline-block rounded-lg border border-[#A5FF75]/30 bg-[#A5FF75]/12 px-2.5 py-0.5 text-xs font-bold text-[#A5FF75]">
                        +{item.xpEarned} XP
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
