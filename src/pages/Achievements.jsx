import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AchievementCard } from '../components/AchievementCard.jsx';

export function Achievements({ achievements, stats, onResetAchievements }) {
  const [filter, setFilter] = useState('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const visible = useMemo(() => {
    if (filter === 'unlocked') return achievements.filter((a) => a.unlocked);
    if (filter === 'locked') return achievements.filter((a) => !a.unlocked);
    return achievements;
  }, [achievements, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#ECF7F0] sm:text-3xl">Achievements</h1>
          <p className="mt-1 text-xs text-[#88A192] sm:text-sm">
            {unlockedCount} of {achievements.length} real-world badges unlocked.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#A5FF75]/18 bg-[#0E1511] p-1">
            {[
              { id: 'all', label: `All (${achievements.length})` },
              { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
              { id: 'locked', label: `Locked (${achievements.length - unlockedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-[#A5FF75] text-[#090D0B]'
                    : 'text-[#88A192] hover:text-[#ECF7F0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {onResetAchievements && (
            !confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Badges
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5">
                <span className="text-[11px] text-rose-200">Reset badges?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetAchievements();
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

      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map((ach, idx) => (
          <AchievementCard
            key={ach.id}
            achievement={ach}
            unlockedAt={stats.achievementUnlockDates?.[ach.id]}
            index={idx}
          />
        ))}
      </div>
    </div>
  );
}
