import { Award, Check, LogOut, Pencil } from 'lucide-react';
import { useState } from 'react';
import { StatCard } from '../components/StatCard.jsx';
import { XPBar } from '../components/XPBar.jsx';
import { LEVELS } from '../utils/levelSystem.js';
import { PRESET_AVATARS } from '../utils/xpSystem.js';

export function Profile({
  currentPlayer,
  stats,
  levelInfo,
  achievements,
  onUpdateAvatar,
  onUpdateUsername,
  onLogout,
  onToast,
}) {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(currentPlayer?.username || '');

  if (!currentPlayer) return null;

  const avatar =
    PRESET_AVATARS.find((a) => a.id === currentPlayer.avatarId) || PRESET_AVATARS[0];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalDistanceKm = Number((stats.totalRunKm + stats.totalCycleKm).toFixed(2));

  const handleSaveName = (e) => {
    e.preventDefault();
    const res = onUpdateUsername(nameInput);
    if (!res.ok) {
      onToast({ type: 'error', title: 'Update Failed', message: res.error });
      return;
    }
    setEditingName(false);
    onToast({ type: 'success', title: 'Profile Updated', message: 'Username saved locally.' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#ECF7F0] sm:text-3xl">Player Profile</h1>
          <p className="mt-1 text-xs text-[#88A192]">
            Customize your RPG avatar and inspect lifetime stats.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      <section className="rounded-3xl border border-[#A5FF75]/20 bg-[#0E1511] p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <img
            src={avatar.src}
            alt={avatar.name}
            className="h-20 w-20 shrink-0 rounded-2xl border border-[#A5FF75]/35 bg-[#090D0B]"
          />

          <div className="flex-1">
            {editingName ? (
              <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  minLength={3}
                  className="rounded-xl border border-[#A5FF75]/35 bg-[#090D0B] px-3 py-2 text-sm text-[#ECF7F0] outline-none"
                  required
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#A5FF75] px-3 py-2 text-xs font-bold text-[#090D0B]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-[#ECF7F0]">{currentPlayer.username}</h2>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(currentPlayer.username);
                    setEditingName(true);
                  }}
                  className="rounded-lg p-1.5 text-[#88A192] hover:bg-white/5 hover:text-[#A5FF75]"
                  aria-label="Edit username"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="font-mono-num rounded-lg border border-[#A5FF75]/25 bg-[#090D0B] px-2.5 py-1 text-[#A5FF75]">
                {currentPlayer.playerId}
              </span>
              <span className="rounded-lg border border-[#A5FF75]/25 bg-[#131D17] px-2.5 py-1 font-semibold text-[#ECF7F0]">
                Rank: Level {levelInfo.level} — {levelInfo.title}
              </span>
              <span className="rounded-lg border border-white/10 bg-[#090D0B] px-2.5 py-1 text-[#88A192]">
                Joined {new Date(currentPlayer.joinedAt).toLocaleDateString()}
              </span>
            </div>

            <div className="mt-4">
              <XPBar progressPercent={levelInfo.progressPercent} showLabel />
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total XP" value={stats.totalXp.toLocaleString()} highlight />
        <StatCard label="Total Workouts" value={stats.totalWorkouts} />
        <StatCard label="Total Steps" value={stats.totalSteps.toLocaleString()} />
        <StatCard label="Total Distance" value={`${totalDistanceKm} km`} />
        <StatCard
          label="Achievements"
          value={`${unlockedCount}/${achievements.length}`}
          icon={Award}
        />
      </section>

      <section className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5">
        <h2 className="text-base font-semibold text-[#ECF7F0]">Customize Preset Avatar</h2>
        <p className="mt-1 text-xs text-[#88A192]">Select your tactical RPG emblem.</p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PRESET_AVATARS.map((av) => {
            const active = currentPlayer.avatarId === av.id;
            return (
              <button
                key={av.id}
                type="button"
                onClick={() => {
                  onUpdateAvatar(av.id);
                  onToast({
                    type: 'success',
                    title: 'Avatar Updated',
                    message: `Equipped ${av.name} (${av.role}).`,
                  });
                }}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-3.5 transition ${
                  active
                    ? 'border-[#A5FF75] bg-[#131D17]'
                    : 'border-[#A5FF75]/12 bg-[#090D0B] hover:border-[#A5FF75]/35'
                }`}
              >
                <img src={av.src} alt={av.name} className="h-12 w-12 rounded-xl" />
                <div className="text-center">
                  <p className="text-xs font-bold text-[#ECF7F0]">{av.name}</p>
                  <p className="text-[10px] text-[#88A192]">{av.role}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-5">
        <h2 className="text-base font-semibold text-[#ECF7F0]">Level Progression</h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-5">
          {LEVELS.map((lvl) => {
            const reached = stats.totalXp >= lvl.minXp;
            return (
              <div
                key={lvl.level}
                className={`rounded-xl border p-3 ${
                  reached
                    ? 'border-[#A5FF75]/40 bg-[#131D17]'
                    : 'border-[#A5FF75]/10 bg-[#090D0B]'
                }`}
              >
                <p className="font-mono-num text-xs font-bold text-[#A5FF75]">{lvl.badge}</p>
                <p className="mt-1 text-sm font-bold text-[#ECF7F0]">{lvl.title}</p>
                <p className="font-mono-num mt-0.5 text-[11px] text-[#88A192]">{lvl.minXp} XP</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
