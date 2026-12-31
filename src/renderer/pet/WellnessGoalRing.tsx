import React from 'react';
import { WellnessDailyStats } from '../../shared/types';

export function computeWellnessProgress(
  stats: WellnessDailyStats,
  breaksGoal: number,
  hydrationGoal: number
): number {
  const bTarget = Math.max(1, breaksGoal);
  const hTarget = Math.max(1, hydrationGoal);
  const bRatio = Math.min(1, Math.max(0, stats.breaksTaken) / bTarget);
  const hRatio = Math.min(1, Math.max(0, stats.hydrationGlasses) / hTarget);
  return (bRatio + hRatio) / 2;
}

interface WellnessGoalRingProps {
  stats: WellnessDailyStats;
  breaksGoal: number;
  hydrationGoal: number;
  size?: number;
  compact?: boolean;
}

export const WellnessGoalRing: React.FC<WellnessGoalRingProps> = ({
  stats,
  breaksGoal,
  hydrationGoal,
  size = 56,
  compact = false,
}) => {
  const progress = computeWellnessProgress(stats, breaksGoal, hydrationGoal);
  const percent = Math.round(progress * 100);
  const complete = progress >= 1;
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  return (
    <div
      className={`wellness-goal-ring ${complete ? 'is-complete' : ''} ${compact ? 'is-compact' : ''}`}
      aria-label={`Daily wellness goal ${percent}% complete`}
    >
      <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="var(--border)" strokeWidth="4.5" />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={complete ? 'var(--accent-strong)' : 'var(--accent)'}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 28 28)"
        />
        {complete ? (
          <path
            d="M28 36v-10M28 29c-5 0-8-4-7-9 5 0 8 4 7 9ZM28 27c5 0 8-4 7-9-5 0-8 4-7 9Z"
            stroke="var(--accent-strong)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="var(--accent)"
            fillOpacity="0.28"
          />
        ) : (
          <text x="28" y="32" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--text)">
            {percent}%
          </text>
        )}
      </svg>
      {!compact && (
        <div className="wellness-goal-meta">
          <strong>{complete ? 'Goal complete!' : 'Daily wellness goal'}</strong>
          <span>
            Breaks {stats.breaksTaken}/{breaksGoal} · Water {stats.hydrationGlasses}/{hydrationGoal}
          </span>
        </div>
      )}
    </div>
  );
};
