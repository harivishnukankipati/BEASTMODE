import { AnimatePresence, motion } from 'framer-motion';
import { Crown, ShieldCheck, Sparkles } from 'lucide-react';

export function LevelUpModal({ levelUpBanner, onDismiss }) {
  return (
    <AnimatePresence>
      {levelUpBanner && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.88, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="w-full max-w-md rounded-3xl border border-[#A5FF75]/45 bg-[#0E1511] p-6 text-center shadow-2xl"
          >
            <motion.div
              initial={{ rotate: -10, scale: 0.8 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ delay: 0.1, type: 'spring' }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#A5FF75]/40 bg-[#A5FF75]/15 text-[#A5FF75]"
            >
              <Crown className="h-8 w-8" />
            </motion.div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#A5FF75]/30 bg-[#131D17] px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#A5FF75]">
              <Sparkles className="h-3.5 w-3.5" />
              Level Upgraded
            </div>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#ECF7F0]">
              Level {levelUpBanner.level} — {levelUpBanner.title}
            </h2>
            <p className="mt-2 text-sm text-[#88A192]">{levelUpBanner.tagline}</p>

            <div className="mt-5 rounded-2xl border border-[#A5FF75]/15 bg-[#090D0B] p-4 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#88A192]">New Rank Badge</span>
                <span className="font-mono-num font-bold text-[#A5FF75]">
                  {levelUpBanner.badge}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-[#88A192]">Next Milestone</span>
                <span className="font-mono-num text-[#ECF7F0]">
                  {levelUpBanner.nextLevel
                    ? `Lv.${levelUpBanner.nextLevel.level} ${levelUpBanner.nextLevel.title} (${levelUpBanner.nextLevel.minXp} XP)`
                    : 'Max Rank Achieved'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A5FF75] px-5 py-3 text-sm font-bold text-[#090D0B] transition hover:brightness-105"
            >
              <ShieldCheck className="h-4 w-4" />
              Continue Training
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
