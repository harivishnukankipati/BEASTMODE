import { motion } from 'framer-motion';
import {
  Activity,
  Award,
  Bike,
  ChevronRight,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  History,
  MapPin,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import { StatCard } from '../components/StatCard.jsx';
import { XPBar } from '../components/XPBar.jsx';
import { EXERCISE_META, EXERCISE_TYPES, formatDuration, PRESET_AVATARS } from '../utils/xpSystem.js';

export function Dashboard({
  currentPlayer,
  stats,
  levelInfo,
  achievements,
  workouts,
  streakDays,
  settings,
  autoMotion,
  onStopAndSaveAutoMotion,
  onNavigateTab,
  onLaunchExercise,
}) {
  const daily = stats.daily || {};
  const compact = settings.compactCards;
  const avatar =
    PRESET_AVATARS.find((a) => a.id === currentPlayer?.avatarId) || PRESET_AVATARS[0];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const recentWorkouts = workouts.slice(0, 5);
  const liveSnap = autoMotion?.snapshot;

  return (
    <div className="space-y-6">
      {autoMotion?.isTracking && liveSnap && (
        <motion.section
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A5FF75]/40 bg-[#121D16] px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#A5FF75]/35 bg-[#A5FF75]/15 text-[#A5FF75]">
              <HeartPulse className="h-4 w-4 animate-pulse" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#A5FF75]">
                Auto Motion Live • {liveSnap.activityState}
              </p>
              <p className="font-mono-num text-xs text-[#ECF7F0]">
                {liveSnap.steps} steps • {liveSnap.moveMinutes} Move Mins • {liveSnap.heartPoints} Heart Pts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLaunchExercise(EXERCISE_TYPES.AUTO_MOTION)}
              className="rounded-xl border border-[#A5FF75]/30 bg-[#090D0B] px-3 py-1.5 text-xs font-semibold text-[#ECF7F0] hover:border-[#A5FF75]/60"
            >
              Open Auto Fit
            </button>
            <button
              type="button"
              onClick={onStopAndSaveAutoMotion}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
            >
              <Square className="h-3 w-3" />
              Stop &amp; Save
            </button>
          </div>
        </motion.section>
      )}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[#A5FF75]/22 bg-[#0E1511] p-5 sm:p-7"
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <img
              src={avatar.src}
              alt={avatar.name}
              className="h-14 w-14 shrink-0 rounded-2xl border border-[#A5FF75]/35 bg-[#090D0B]"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#A5FF75]/30 bg-[#A5FF75]/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#A5FF75]">
                  Level {levelInfo.level} • {levelInfo.title}
                </span>
                <span className="font-mono-num text-xs text-[#88A192]">
                  ID: {currentPlayer?.playerId}
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold text-[#ECF7F0] sm:text-3xl">
                Welcome back, {currentPlayer?.username}
              </h1>
              <p className="mt-0.5 text-xs text-[#88A192]">
                {streakDays > 0
                  ? `${streakDays}-day active training streak`
                  : 'Complete a real-world workout today to start your streak'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('workout')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A5FF75] px-5 py-3 text-sm font-bold text-[#090D0B] transition hover:brightness-105"
          >
            <Activity className="h-4 w-4" />
            Start Workout
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-[#A5FF75]/14 bg-[#090D0B] p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-xs font-medium uppercase tracking-wider text-[#88A192]">
                Total Experience
              </span>
              <p className="font-mono-num text-2xl font-bold text-[#A5FF75]">
                {stats.totalXp.toLocaleString()} XP
              </p>
            </div>
            <div className="text-right text-xs">
              {levelInfo.nextLevel ? (
                <>
                  <p className="text-[#88A192]">
                    Next: Lv.{levelInfo.nextLevel.level} {levelInfo.nextLevel.title}
                  </p>
                  <p className="font-mono-num font-semibold text-[#ECF7F0]">
                    {levelInfo.xpRemaining.toLocaleString()} XP required
                  </p>
                </>
              ) : (
                <p className="font-semibold text-[#A5FF75]">Maximum Level Reached</p>
              )}
            </div>
          </div>
          <XPBar progressPercent={levelInfo.progressPercent} heightClass="h-3" />
        </div>
      </motion.section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#88A192]">
            Today&apos;s Real-World Telemetry
          </h2>
          <span className="font-mono-num text-xs text-[#A5FF75]">
            +{daily.xpEarned || 0} XP today
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard
            compact={compact}
            label="Daily Steps"
            value={(daily.steps || 0).toLocaleString()}
            subtext={`Total: ${stats.totalSteps.toLocaleString()}`}
            icon={Footprints}
          />
          <StatCard
            compact={compact}
            label="Push-Ups"
            value={daily.pushups || 0}
            subtext={`Total: ${stats.totalPushups}`}
            icon={Dumbbell}
          />
          <StatCard
            compact={compact}
            label="Squats"
            value={daily.squats || 0}
            subtext={`Total: ${stats.totalSquats}`}
            icon={Zap}
          />
          <StatCard
            compact={compact}
            label="Run Dist."
            value={`${(daily.runKm || 0).toFixed(2)} km`}
            subtext={`Total: ${stats.totalRunKm.toFixed(2)} km`}
            icon={MapPin}
          />
          <StatCard
            compact={compact}
            label="Cycle Dist."
            value={`${(daily.cycleKm || 0).toFixed(2)} km`}
            subtext={`Total: ${stats.totalCycleKm.toFixed(2)} km`}
            icon={Bike}
          />
          <StatCard
            compact={compact}
            label="Est. Calories"
            value={`${daily.calories || 0} kcal`}
            subtext={`Total: ${stats.totalCalories} kcal`}
            icon={Flame}
            highlight
          />
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#ECF7F0]">Daily Workout Summary</h2>
            <Sparkles className="h-4 w-4 text-[#A5FF75]" />
          </div>

          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-[#A5FF75]/10 bg-[#090D0B] px-3.5 py-2.5">
              <span className="text-[#88A192]">Sessions Completed Today</span>
              <span className="font-mono-num font-bold text-[#ECF7F0]">{daily.workouts || 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#A5FF75]/10 bg-[#090D0B] px-3.5 py-2.5">
              <span className="text-[#88A192]">Skipping Jumps Today</span>
              <span className="font-mono-num font-bold text-[#ECF7F0]">{daily.skips || 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#A5FF75]/10 bg-[#090D0B] px-3.5 py-2.5">
              <span className="text-[#88A192]">Move Mins / Heart Pts Today</span>
              <span className="font-mono-num font-bold text-sky-300">
                {daily.moveMinutes || 0} min • {daily.heartPoints || 0} pts
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#A5FF75]/10 bg-[#090D0B] px-3.5 py-2.5">
              <span className="text-[#88A192]">XP Earned Today</span>
              <span className="font-mono-num font-bold text-[#A5FF75]">+{daily.xpEarned || 0} XP</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#A5FF75]/10 bg-[#090D0B] px-3.5 py-2.5">
              <span className="text-[#88A192]">Lifetime Workouts</span>
              <span className="font-mono-num font-bold text-[#ECF7F0]">{stats.totalWorkouts}</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {Object.values(EXERCISE_META).map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onLaunchExercise(ex.id)}
                className="rounded-xl border border-[#A5FF75]/15 bg-[#131D17] px-2.5 py-2 text-center text-xs font-medium text-[#ECF7F0] transition hover:border-[#A5FF75]/50 hover:text-[#A5FF75]"
              >
                {ex.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#ECF7F0]">Achievement Showcase</h2>
              <p className="text-xs text-[#88A192]">
                {unlockedCount} of {achievements.length} badges unlocked
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('achievements')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A5FF75] hover:underline"
            >
              View All
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {achievements.slice(0, 6).map((ach) => (
              <div
                key={ach.id}
                className={`rounded-xl border p-3 ${
                  ach.unlocked
                    ? 'border-[#A5FF75]/35 bg-[#131D17]'
                    : 'border-[#A5FF75]/10 bg-[#090D0B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award
                      className={`h-4 w-4 shrink-0 ${
                        ach.unlocked ? 'text-[#A5FF75]' : 'text-[#88A192]'
                      }`}
                    />
                    <span className="text-xs font-semibold text-[#ECF7F0]">{ach.title}</span>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      ach.unlocked ? 'bg-[#A5FF75]/20 text-[#A5FF75]' : 'bg-white/5 text-[#88A192]'
                    }`}
                  >
                    {ach.unlocked ? 'Unlocked' : `${Math.round(ach.progress)}%`}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#88A192]">{ach.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#A5FF75]" />
            <h2 className="text-base font-semibold text-[#ECF7F0]">Recent Activity History</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#A5FF75] hover:underline"
          >
            Full History
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentWorkouts.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#A5FF75]/20 bg-[#090D0B] p-6 text-center">
            <p className="text-sm font-medium text-[#ECF7F0]">No workouts recorded yet</p>
            <p className="mt-1 text-xs text-[#88A192]">
              Start a real-world camera, GPS, or step session in the Exercise Tracker.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#A5FF75]/10">
            {recentWorkouts.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold text-[#ECF7F0]">{w.name}</p>
                  <p className="text-xs text-[#88A192]">
                    {new Date(w.createdAt).toLocaleString()} • {formatDuration(w.durationSec)}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-right">
                  <div className="font-mono-num text-xs text-[#ECF7F0]">
                    {w.reps > 0 && <span>{w.reps} reps</span>}
                    {w.steps > 0 && <span>{w.steps} steps</span>}
                    {w.distanceKm > 0 && <span>{w.distanceKm.toFixed(2)} km</span>}
                  </div>
                  <span className="font-mono-num rounded-lg border border-[#A5FF75]/30 bg-[#A5FF75]/12 px-2.5 py-1 text-xs font-bold text-[#A5FF75]">
                    +{w.xpEarned} XP
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
