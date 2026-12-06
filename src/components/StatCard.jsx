import { motion } from 'framer-motion';

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  highlight = false,
  compact = false,
  className = '',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`rounded-2xl border bg-[#0E1511] ${
        highlight
          ? 'border-[#A5FF75]/35 bg-[#121D16]'
          : 'border-[#A5FF75]/14 hover:border-[#A5FF75]/25'
      } ${compact ? 'p-3.5' : 'p-4 sm:p-5'} transition-colors ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#88A192]">
            {label}
          </p>
          <p className="font-mono-num mt-1.5 truncate text-2xl font-bold text-[#ECF7F0]">
            {value}
          </p>
          {subtext && (
            <p className="mt-1 truncate text-xs text-[#88A192]">{subtext}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              highlight
                ? 'border-[#A5FF75]/35 bg-[#A5FF75]/15 text-[#A5FF75]'
                : 'border-[#A5FF75]/15 bg-[#131D17] text-[#A5FF75]'
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
