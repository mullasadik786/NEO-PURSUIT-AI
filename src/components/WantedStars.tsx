import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { WANTED_STAR_GUIDE } from '../data/cityData';

interface WantedStarsProps {
  stars: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function WantedStars({ stars, size = 'md', showLabel = true }: WantedStarsProps) {
  const safeStars = Math.max(0, Math.min(5, Math.round(stars)));
  const tier = WANTED_STAR_GUIDE[safeStars] ?? WANTED_STAR_GUIDE[0];

  const iconSize = size === 'lg' ? 'w-7 h-7' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <div className="flex items-center gap-3">
      <div
        className="flex items-center gap-1"
        role="img"
        aria-label={`Wanted level ${safeStars} out of 5 stars: ${tier.label}`}
      >
        {[1, 2, 3, 4, 5].map((index) => {
          const active = index <= safeStars;
          const isHigh = safeStars >= 4;
          return (
            <motion.div
              key={index}
              initial={false}
              animate={{
                scale: active ? [1, 1.18, 1] : 0.94,
                opacity: active ? 1 : 0.35,
              }}
              transition={{ duration: 0.2 }}
            >
              <Star
                className={`${iconSize} transition-colors ${
                  active
                    ? isHigh
                      ? 'fill-red-500 text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.65)]'
                      : 'fill-amber-400 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]'
                    : 'text-slate-600'
                }`}
              />
            </motion.div>
          );
        })}
      </div>

      {showLabel && (
        <span className={`font-mono-tabular text-xs font-semibold tracking-wide ${tier.color}`}>
          {safeStars}/5 · {tier.label}
        </span>
      )}
    </div>
  );
}
