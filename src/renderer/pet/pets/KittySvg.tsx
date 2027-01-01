import React from 'react';
import { isExpression } from '../ExpressionSvg';
import { AnimationState } from '../../../shared/types';

interface PetSvgProps {
  animation: AnimationState;
}

export const KittySvg: React.FC<PetSvgProps> = ({ animation }) => {
  const showGlasses = animation === 'glasses' || animation === 'coding';
  const showZzz = animation === 'sleepy' || animation === 'yawn' || animation === 'low-battery';
  const isHappy = animation === 'happy' || animation === 'wave';

  return (
    <svg
      className={`sprout-svg state-${animation}`}
      width="140"
      height="140"
      viewBox="0 0 140 140"
      role="img"
      aria-label="Kitty desktop pet"
    >
      <defs>
        <radialGradient id="kittyBody" cx="42%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="65%" stopColor="#fed7aa" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
      </defs>
      <g className="sprout-character">
        {/* Tail */}
        <path
          className="sprout-leaves"
          d="M98 106 C118 102 122 82 110 74"
          fill="none"
          stroke="#ea580c"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Ears */}
        <path className="kitty-ear-left" d="M40 62 L44 30 L64 48 Z" fill="#fdba74" stroke="#c2410c" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M46 54 L48 39 L58 49 Z" fill="#fda4af" />
        <path className="kitty-ear-right" d="M100 62 L96 30 L76 48 Z" fill="#fdba74" stroke="#c2410c" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M94 54 L92 39 L82 49 Z" fill="#fda4af" />
        {/* Head/Body */}
        <ellipse cx="70" cy="84" rx="35" ry="33" fill="url(#kittyBody)" stroke="#b45309" strokeWidth="2.5" />
        {/* Blush */}
        <ellipse cx="48" cy="84" rx="6" ry="3.5" fill="#fb7185" opacity="0.55" />
        <ellipse cx="92" cy="84" rx="6" ry="3.5" fill="#fb7185" opacity="0.55" />
        {/* Eyes */}
        <g className="sprout-eyes">
          {showZzz ? (
            <>
              <path d="M52 75 Q57 79 62 75" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M78 75 Q83 79 88 75" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="57" cy="74" r="4.5" fill="#29150a" />
              <circle cx="83" cy="74" r="4.5" fill="#29150a" />
              <circle cx="58.5" cy="72.5" r="1.5" fill="#ffffff" />
              <circle cx="84.5" cy="72.5" r="1.5" fill="#ffffff" />
            </>
          )}
        </g>
        {/* Nose & whiskers */}
        <polygon points="67,80 73,80 70,84" fill="#fb7185" />
        {animation === 'yawn' || isExpression(animation) ? null : isHappy ? (
          <path d="M62 86 Q70 94 78 86" stroke="#451a03" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M65 86 Q70 90 75 86" stroke="#451a03" strokeWidth="2" fill="none" strokeLinecap="round" />
        )}
        <path d="M40 78 L28 75 M40 84 L28 86 M100 78 L112 75 M100 84 L112 86" stroke="#92400e" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        {/* Paws */}
        <ellipse className="sprout-arm-left" cx="44" cy="108" rx="9" ry="7" fill="#fff7ed" stroke="#c2410c" strokeWidth="2" />
        <ellipse className="sprout-arm-right" cx="96" cy="108" rx="9" ry="7" fill="#fff7ed" stroke="#c2410c" strokeWidth="2" />
        {/* Optional glasses */}
        {showGlasses && (
          <g fill="rgba(255,255,255,0.22)" stroke="#1e293b" strokeWidth="2.2">
            <rect x="47" y="67" width="18" height="14" rx="5" />
            <rect x="75" y="67" width="18" height="14" rx="5" />
            <line x1="65" y1="73" x2="75" y2="73" />
          </g>
        )}
        {showZzz && (
          <text className="sprout-zzz" x="98" y="42" fill="#e2e8f0" fontSize="14" fontWeight="700">
            Zzz
          </text>
        )}
      </g>
    </svg>
  );
};
