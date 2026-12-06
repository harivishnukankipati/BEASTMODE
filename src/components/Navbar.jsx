import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  Crown,
  History,
  Info,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { PRESET_AVATARS } from '../utils/xpSystem.js';

const MOBILE_ITEMS = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'workout', label: 'Track', icon: Activity },
  { id: 'history', label: 'History', icon: History },
  { id: 'achievements', label: 'Badges', icon: Award },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TOAST_STYLES = {
  xp: { border: 'border-[#A5FF75]/40', iconBg: 'bg-[#A5FF75]/15 text-[#A5FF75]', Icon: Sparkles },
  achievement: { border: 'border-amber-400/40', iconBg: 'bg-amber-400/15 text-amber-300', Icon: Award },
  level: { border: 'border-[#A5FF75]/60', iconBg: 'bg-[#A5FF75]/20 text-[#A5FF75]', Icon: Crown },
  success: { border: 'border-emerald-400/35', iconBg: 'bg-emerald-400/15 text-emerald-300', Icon: CheckCircle2 },
  error: { border: 'border-rose-400/45', iconBg: 'bg-rose-400/15 text-rose-300', Icon: AlertTriangle },
  info: { border: 'border-[#A5FF75]/20', iconBg: 'bg-[#131D17] text-[#A5FF75]', Icon: Info },
};

export function Navbar({ activeTab, onSelectTab, currentPlayer, levelInfo, onLogout }) {
  const avatar =
    PRESET_AVATARS.find((a) => a.id === currentPlayer?.avatarId) || PRESET_AVATARS[0];

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#A5FF75]/12 bg-[#090D0B]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#A5FF75]/35 bg-[#A5FF75]/12 text-[#A5FF75]">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-xs font-bold tracking-wider text-[#ECF7F0]">
              BEASTMODE
            </p>
            <p className="font-mono-num text-[10px] text-[#A5FF75]">
              {levelInfo.badge} {levelInfo.title}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {currentPlayer && (
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className="rounded-xl p-0.5 transition hover:opacity-90"
              aria-label="Open player profile"
            >
              <img
                src={avatar.src}
                alt={avatar.name}
                className="h-9 w-9 rounded-lg border border-[#A5FF75]/30 bg-[#0E1511]"
              />
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-300"
            aria-label="Logout"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#A5FF75]/14 bg-[#0B110E]/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-6 gap-0.5 py-1.5">
          {MOBILE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition ${
                  active ? 'text-[#A5FF75]' : 'text-[#88A192]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'stroke-[2.4]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export function ToastStack({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-3 top-3 z-50 flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2 sm:right-5 sm:top-5"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = cfg.Icon;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${cfg.border} bg-[#0E1511]/95 p-3.5 shadow-2xl backdrop-blur-md`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#ECF7F0]">{toast.title}</p>
                {toast.message && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#88A192]">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded-md p-1 text-[#88A192] transition hover:bg-white/5 hover:text-[#ECF7F0]"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
