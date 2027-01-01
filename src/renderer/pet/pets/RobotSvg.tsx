import React from 'react';
import { isExpression } from '../ExpressionSvg';
import { AnimationState } from '../../../shared/types';

interface PetSvgProps {
  animation: AnimationState;
}

export const RobotSvg: React.FC<PetSvgProps> = ({ animation }) => {
  const showGlasses = animation === 'glasses' || animation === 'coding';
  const isLowBattery = animation === 'low-battery';
  const showZzz = animation === 'sleepy' || animation === 'yawn' || isLowBattery;

  return (
    <svg
      className={`sprout-svg state-${animation}`}
      width="140"
      height="140"
      viewBox="0 0 140 140"
      role="img"
      aria-label="Robot desktop pet"
    >
      <defs>
        <linearGradient id="robotBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <g className="sprout-character">
        {/* Antenna */}
        <g className="sprout-leaves">
          <line x1="70" y1="48" x2="70" y2="28" stroke="#0284c7" strokeWidth="4" strokeLinecap="round" />
          <circle
            className={isLowBattery ? 'sprout-battery-low-bar' : undefined}
            cx="70"
            cy="24"
            r="6"
            fill={isLowBattery ? '#ef4444' : '#22d3ee'}
            stroke="#0369a1"
            strokeWidth="2"
          />
        </g>
        {/* Head */}
        <rect x="34" y="48" width="72" height="58" rx="18" fill="url(#robotBody)" stroke="#0369a1" strokeWidth="2.5" />
        {/* Screen face */}
        <rect x="44" y="58" width="52" height="36" rx="10" fill="#0f172a" />
        {/* Eyes */}
        <g className="sprout-eyes">
          {isLowBattery ? (
            <>
              {/* Dim half-closed eyes under drooping lids, running out of power */}
              <ellipse cx="58" cy="74.5" rx="5" ry="2.2" fill="#b45309" opacity="0.85" />
              <ellipse cx="82" cy="74.5" rx="5" ry="2.2" fill="#b45309" opacity="0.85" />
              <g stroke="#38bdf8" strokeWidth="2.6" fill="none" strokeLinecap="round">
                <path d="M52 71 Q58 68.4 64 71" />
                <path d="M76 71 Q82 68.4 88 71" />
              </g>
            </>
          ) : showZzz ? (
            <>
              <line x1="53" y1="74" x2="63" y2="74" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
              <line x1="77" y1="74" x2="87" y2="74" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="58" cy="73" r="5" fill="#34d399" />
              <circle cx="82" cy="73" r="5" fill="#34d399" />
            </>
          )}
        </g>
        {/* Mouth: small tired yawn on low battery, smile line otherwise */}
        {animation === 'yawn' || isExpression(animation) ? null : isLowBattery ? (
          <ellipse cx="70" cy="86" rx="3.2" ry="4" fill="#082f49" stroke="#38bdf8" strokeWidth="1.8" />
        ) : (
          <path d="M60 85 Q70 90 80 85" stroke="#38bdf8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        )}
        {/* Side ears */}
        <rect x="26" y="68" width="8" height="18" rx="4" fill="#7dd3fc" stroke="#0369a1" strokeWidth="2" />
        <rect className="sprout-arm-right" x="106" y="68" width="8" height="18" rx="4" fill="#7dd3fc" stroke="#0369a1" strokeWidth="2" />
        {/* Base feet */}
        <rect x="46" y="106" width="18" height="12" rx="5" fill="#0284c7" />
        <rect x="76" y="106" width="18" height="12" rx="5" fill="#0284c7" />
        {showGlasses && (
          <g fill="rgba(56,189,248,0.18)" stroke="#7dd3fc" strokeWidth="2">
            <rect x="49" y="65" width="18" height="16" rx="4" />
            <rect x="73" y="65" width="18" height="16" rx="4" />
            <line x1="67" y1="72" x2="73" y2="72" />
          </g>
        )}
        {showZzz && (
          <text className="sprout-zzz" x="98" y="42" fill="#7dd3fc" fontSize="14" fontWeight="700">
            Zzz
          </text>
        )}
        {/* Low-battery indicator with a single blinking red bar */}
        {isLowBattery && (
          <g className="sprout-battery">
            <rect
              x="9"
              y="30"
              width="25"
              height="13"
              rx="3.5"
              fill="rgba(255, 253, 247, 0.92)"
              stroke="#475569"
              strokeWidth="2"
            />
            <path
              d="M36.5 33.5 L39 33.5 Q40.5 33.5 40.5 36.5 Q40.5 39.5 39 39.5 L36.5 39.5"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect className="sprout-battery-low-bar" x="12" y="33" width="5" height="7" rx="1.5" fill="#ef4444" />
          </g>
        )}
      </g>
    </svg>
  );
};
