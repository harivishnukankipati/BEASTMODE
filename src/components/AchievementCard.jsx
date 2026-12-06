import { motion } from 'framer-motion';
import {
  Award,
  Bike,
  CalendarCheck,
  Crown,
  Dumbbell,
  Flame,
  Footprints,
  Lock,
  Shield,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';

const ICONS = {
  Footprints,
  Dumbbell,
  Zap,
  Flame,
  Bike,
  Sparkles,
  Target,
  Shield,
  Crown,
  CalendarCheck,
};

export function AchievementCard({ achievement, unlockedAt, index = 0 }) {
  const Icon = ICONS[achievement.icon] || Award;
  const formattedCurrent =
    achievement.unit === 'km'
      ? achievement.current.toFixed(2)
      : Math.floor(achievement.current);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className={`rounded-2xl border p-5 transition ${
        achievement.unlocked
          ? 'border-[#A5FF75]/40 bg-[#121D16]'
          : 'border-[#A5FF75]/12 bg-[#0E1511]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              achievement.unlocked
                ? 'border-[#A5FF75]/40 bg-[#A5FF75]/15 text-[#A5FF75]'
                : 'border-white/10 bg-[#090D0B] text-[#88A192]'
            }`}
          >
            {achievement.unlocked ? (
              <Icon className="h-5 w-5" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[#ECF7F0]">{achievement.title}</h2>
              <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#88A192]">
                {achievement.tier}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#88A192]">{achievement.description}</p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
            achievement.unlocked
              ? 'bg-[#A5FF75]/20 text-[#A5FF75]'
              : 'bg-white/5 text-[#88A192]'
          }`}
        >
          {achievement.unlocked ? 'Unlocked' : 'Locked'}
        </span>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-mono-num text-[#88A192]">
            {formattedCurrent} / {achievement.target} {achievement.unit}
          </span>
          <span className="font-mono-num font-semibold text-[#A5FF75]">
            {Math.round(achievement.progress)}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#090D0B]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${achievement.progress}%` }}
            transition={{ duration: 0.45 }}
            className={`h-full rounded-full ${
              achievement.unlocked ? 'bg-[#A5FF75]' : 'bg-[#A5FF75]/45'
            }`}
          />
        </div>
        {unlockedAt && (
          <p className="mt-2 text-[10px] text-[#88A192]">
            Unlocked on {new Date(unlockedAt).toLocaleDateString()}
          </p>
        )}
      </div>
    </motion.div>
  );
}
