import React from 'react';
import { AnimationState, AvatarConfig } from '../../../shared/types';

interface HumanAvatarSvgProps {
  animation: AnimationState;
  variant: 'male' | 'female';
  config: AvatarConfig;
}

export const HumanAvatarSvg: React.FC<HumanAvatarSvgProps> = ({
  animation,
  variant,
  config,
}) => {
  const { skinTone, hairStyle, hairColor, outfitColor, accessory } = config;
  const showZzz = animation === 'sleepy' || animation === 'yawn' || animation === 'low-battery';
  const showGlasses =
    accessory === 'glasses' || animation === 'glasses' || animation === 'coding';
  const showHeadphones = accessory === 'headphones';
  const isHappy = animation === 'happy' || animation === 'wave';

  return (
    <svg
      className={`sprout-svg state-${animation}`}
      width="140"
      height="140"
      viewBox="0 0 140 140"
      role="img"
      aria-label={variant === 'female' ? 'Female avatar pet' : 'Male avatar pet'}
    >
      <ellipse cx="70" cy="126" rx="30" ry="6" fill="rgba(0,0,0,0.22)" />
      <g className="sprout-character">
        {/* Back hair layer for long / bob / bun */}
        {hairStyle === 'long' && (
          <path
            d="M40 60 C36 86 38 106 44 114 L96 114 C102 106 104 86 100 60 Z"
            fill={hairColor}
          />
        )}
        {hairStyle === 'bob' && (
          <path
            d="M40 58 C37 78 40 90 47 93 L93 93 C100 90 103 78 100 58 Z"
            fill={hairColor}
          />
        )}
        {hairStyle === 'bun' && (
          <circle cx="70" cy="24" r="13" fill={hairColor} />
        )}

        {/* Torso / Outfit */}
        <path
          d={
            variant === 'female'
              ? 'M45 122 C46 98 54 90 70 90 C86 90 94 98 95 122 Z'
              : 'M40 122 C41 96 52 89 70 89 C88 89 99 96 100 122 Z'
          }
          fill={outfitColor}
          stroke="rgba(0,0,0,0.25)"
          strokeWidth="2"
        />
        {/* Collar accent */}
        <path
          d="M60 90 Q70 100 80 90"
          fill="none"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Arms */}
        <ellipse
          cx="41"
          cy="108"
          rx="7"
          ry="11"
          transform="rotate(14 41 108)"
          fill={outfitColor}
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="1.8"
        />
        <circle cx="38" cy="117" r="5" fill={skinTone} />

        <g className="sprout-arm-right">
          <ellipse
            cx="99"
            cy="108"
            rx="7"
            ry="11"
            transform="rotate(-14 99 108)"
            fill={outfitColor}
            stroke="rgba(0,0,0,0.22)"
            strokeWidth="1.8"
          />
          <circle cx="102" cy="117" r="5" fill={skinTone} />
        </g>

        {/* Neck */}
        <rect x="63" y="81" width="14" height="12" rx="5" fill={skinTone} />

        {/* Ears */}
        <circle cx="43" cy="63" r="6" fill={skinTone} stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" />
        <circle cx="97" cy="63" r="6" fill={skinTone} stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" />

        {/* Head */}
        <rect
          x="44"
          y="34"
          width="52"
          height="52"
          rx={variant === 'female' ? 24 : 20}
          fill={skinTone}
          stroke="rgba(0,0,0,0.18)"
          strokeWidth="2"
        />

        {/* Blush */}
        <ellipse cx="54" cy="68" rx="5" ry="2.8" fill="#fb7185" opacity={variant === 'female' ? 0.52 : 0.28} />
        <ellipse cx="86" cy="68" rx="5" ry="2.8" fill="#fb7185" opacity={variant === 'female' ? 0.52 : 0.28} />

        {/* Front Hair Styles */}
        {hairStyle === 'short' && (
          <path
            d="M42 54 C42 32 58 26 70 26 C84 26 98 32 98 54 C92 44 82 42 70 43 C58 44 48 44 42 54 Z"
            fill={hairColor}
          />
        )}
        {hairStyle === 'quiff' && (
          <path
            d="M42 53 C42 30 56 20 74 22 C88 23 99 34 98 53 C92 42 80 37 68 41 C57 44 48 44 42 53 Z"
            fill={hairColor}
          />
        )}
        {hairStyle === 'curly' && (
          <g fill={hairColor}>
            <circle cx="50" cy="40" r="10" />
            <circle cx="62" cy="32" r="11" />
            <circle cx="76" cy="32" r="11" />
            <circle cx="90" cy="40" r="10" />
            <circle cx="44" cy="50" r="7" />
            <circle cx="96" cy="50" r="7" />
          </g>
        )}
        {(hairStyle === 'long' || hairStyle === 'bob' || hairStyle === 'bun') && (
          <path
            d="M42 56 C41 34 55 27 70 27 C85 27 99 34 98 56 C90 46 81 42 70 45 C58 42 49 46 42 56 Z"
            fill={hairColor}
          />
        )}

        {/* Eyes */}
        <g className="sprout-eyes">
          {showZzz ? (
            <>
              <path d="M54 60 Q59 64 64 60" stroke="#1f2937" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M76 60 Q81 64 86 60" stroke="#1f2937" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="59" cy="60" r="4" fill="#1e293b" />
              <circle cx="81" cy="60" r="4" fill="#1e293b" />
              <circle cx="60.4" cy="58.6" r="1.3" fill="#ffffff" />
              <circle cx="82.4" cy="58.6" r="1.3" fill="#ffffff" />
              {variant === 'female' && (
                <>
                  <path d="M54 56 L57 57.5" stroke="#1e293b" strokeWidth="1.4" strokeLinecap="round" />
                  <path d="M86 56 L83 57.5" stroke="#1e293b" strokeWidth="1.4" strokeLinecap="round" />
                </>
              )}
            </>
          )}
        </g>

        {/* Mouth */}
        {isHappy ? (
          <path d="M63 72 Q70 79 77 72" stroke="#7c2d12" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M64 73 Q70 77 76 73" stroke="#7c2d12" strokeWidth="2" fill="none" strokeLinecap="round" />
        )}

        {/* Glasses accessory */}
        {showGlasses && (
          <g fill="rgba(255,255,255,0.18)" stroke="#1e293b" strokeWidth="2.2">
            <rect x="50" y="53" width="17" height="13" rx="4" />
            <rect x="73" y="53" width="17" height="13" rx="4" />
            <line x1="67" y1="59" x2="73" y2="59" />
          </g>
        )}

        {/* Headphones accessory */}
        {showHeadphones && (
          <g>
            <path d="M40 60 C40 24 100 24 100 60" fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
            <rect x="35" y="53" width="9" height="19" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="96" y="53" width="9" height="19" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
          </g>
        )}

        {showZzz && (
          <text className="sprout-zzz" x="98" y="34" fill="#e2e8f0" fontSize="13" fontWeight="700">
            Zzz
          </text>
        )}
      </g>
    </svg>
  );
};
