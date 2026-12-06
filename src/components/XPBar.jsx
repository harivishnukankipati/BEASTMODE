import { motion } from 'framer-motion';

export function XPBar({ progressPercent = 0, heightClass = 'h-3', showLabel = false }) {
  const clamped = Math.min(100, Math.max(0, progressPercent));

  return (
    <div className="w-full">
      <div
        className={`w-full overflow-hidden rounded-full border border-[#A5FF75]/15 bg-[#090D0B] p-0.5 ${heightClass}`}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="h-full rounded-full bg-[#A5FF75]"
        />
      </div>
      {showLabel && (
        <div className="mt-1 flex justify-between text-[11px] text-[#88A192]">
          <span>Level Progress</span>
          <span className="font-mono-num text-[#A5FF75]">{Math.round(clamped)}%</span>
        </div>
      )}
    </div>
  );
}
