import React from 'react';
import { AnimationState } from '../../../shared/types';

interface PetSvgProps {
  animation: AnimationState;
}

export const BunnySvg: React.FC<PetSvgProps> = ({ animation }) => {
  const showGlasses = animation === 'glasses' || animation === 'coding';
  const showZzz = animation === 'sleepy' || animation === 'yawn' || animation === 'low-battery';

  return (
    <svg
      className={`sprout-svg state-${animation}`}
      width="140"
      height="140"
      viewBox="0 0 140 140"
      role="img"
      aria-label="Bunny desktop pet"
    >
      <defs>
        <radialGradient id="bunnyBody" cx="40%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#f5d0fe" />
          <stop offset="100%" stopColor="#e879f9" />
        </radialGradient>
      </defs>
      <ellipse cx="70" cy="122" rx="32" ry="7" fill="rgba(0,0,0,0.22)" />
      <g className="sprout-character">
        {/* Long ears */}
        <g className="sprout-leaves">
          <ellipse cx="54" cy="36" rx="10" ry="26" transform="rotate(-10 54 36)" fill="#fae8ff" stroke="#a21caf" strokeWidth="2.2" />
          <ellipse cx="54" cy="37" rx="5" ry="18" transform="rotate(-10 54 37)" fill="#f9a8d4" />
          <ellipse cx="86" cy="36" rx="10" ry="26" transform="rotate(10 86 36)" fill="#fae8ff" stroke="#a21caf" strokeWidth="2.2" />
          <ellipse cx="86" cy="37" rx="5" ry="18" transform="rotate(10 86 37)" fill="#f9a8d4" />
        </g>
        {/* Body */}
        <ellipse cx="70" cy="86" rx="33" ry="32" fill="url(#bunnyBody)" stroke="#86198f" strokeWidth="2.3" />
        {/* Blush */}
        <ellipse cx="49" cy="86" rx="6" ry="3.5" fill="#f472b6" opacity="0.55" />
        <ellipse cx="91" cy="86" rx="6" ry="3.5" fill="#f472b6" opacity="0.55" />
        {/* Eyes */}
        <g className="sprout-eyes">
          {showZzz ? (
            <>
              <path d="M53 76 Q58 80 63 76" stroke="#3b0764" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M77 76 Q82 80 87 76" stroke="#3b0764" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="58" cy="75" r="4.5" fill="#2e1065" />
              <circle cx="82" cy="75" r="4.5" fill="#2e1065" />
              <circle cx="59.5" cy="73.5" r="1.5" fill="#ffffff" />
              <circle cx="83.5" cy="73.5" r="1.5" fill="#ffffff" />
            </>
          )}
        </g>
        {/* Nose & smile */}
        <ellipse cx="70" cy="82" rx="3.2" ry="2.2" fill="#f472b6" />
        <path d="M64 87 Q70 92 76 87" stroke="#581c87" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* Paws */}
        <ellipse cx="52" cy="113" rx="8" ry="6" fill="#ffffff" stroke="#a21caf" strokeWidth="2" />
        <ellipse className="sprout-arm-right" cx="88" cy="113" rx="8" ry="6" fill="#ffffff" stroke="#a21caf" strokeWidth="2" />
        {showGlasses && (
          <g fill="rgba(255,255,255,0.22)" stroke="#1e293b" strokeWidth="2.2">
            <rect x="48" y="68" width="18" height="14" rx="5" />
            <rect x="74" y="68" width="18" height="14" rx="5" />
            <line x1="66" y1="74" x2="74" y2="74" />
          </g>
        )}
        {showZzz && (
          <text className="sprout-zzz" x="100" y="54" fill="#f5d0fe" fontSize="14" fontWeight="700">
            Zzz
          </text>
        )}
      </g>
    </svg>
  );
};
