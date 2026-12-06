import {
  Activity,
  Award,
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  User,
} from 'lucide-react';
import { PRESET_AVATARS } from '../utils/xpSystem.js';
import { XPBar } from './XPBar.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'workout', label: 'Exercise Tracker', icon: Activity },
  { id: 'history', label: 'Workout History', icon: History },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'profile', label: 'Player Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ activeTab, onSelectTab, currentPlayer, levelInfo, totalXp, onLogout }) {
  const avatar =
    PRESET_AVATARS.find((a) => a.id === currentPlayer?.avatarId) || PRESET_AVATARS[0];

  return (
    <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#A5FF75]/12 lg:bg-[#0B110E]">
      <div className="flex items-center gap-3 border-b border-[#A5FF75]/10 px-6 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#A5FF75]/35 bg-[#A5FF75]/12 text-[#A5FF75]">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <p className="font-display text-base font-bold tracking-wider text-[#ECF7F0]">
            BEASTMODE
          </p>
          <p className="font-display text-[11px] font-semibold tracking-widest text-[#A5FF75]">
            FITNESS RPG
          </p>
        </div>
      </div>

      {currentPlayer && (
        <div className="mx-4 mt-4 rounded-2xl border border-[#A5FF75]/15 bg-[#0E1511] p-4">
          <div className="flex items-center gap-3">
            <img
              src={avatar.src}
              alt={avatar.name}
              className="h-11 w-11 shrink-0 rounded-xl border border-[#A5FF75]/30 bg-[#090D0B]"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#ECF7F0]">
                {currentPlayer.username}
              </p>
              <p className="font-mono-num text-[11px] text-[#88A192]">
                {currentPlayer.playerId}
              </p>
            </div>
            <span className="font-mono-num rounded-lg border border-[#A5FF75]/30 bg-[#A5FF75]/12 px-2 py-0.5 text-[11px] font-bold text-[#A5FF75]">
              {levelInfo.badge}
            </span>
          </div>
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-[#88A192]">{levelInfo.title}</span>
              <span className="font-mono-num text-[#ECF7F0]">{totalXp} XP</span>
            </div>
            <XPBar progressPercent={levelInfo.progressPercent} heightClass="h-2" />
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-1 px-4 py-5" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'border border-[#A5FF75]/30 bg-[#A5FF75]/12 text-[#A5FF75]'
                  : 'border border-transparent text-[#88A192] hover:bg-[#131D17] hover:text-[#ECF7F0]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#A5FF75]/10 p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 px-3.5 py-2.5 text-sm font-medium text-rose-300 transition hover:border-rose-500/35 hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
