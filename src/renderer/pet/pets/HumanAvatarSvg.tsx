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
  const {
    skinTone, hairStyle, hairColor, outfitColor, accessory, eyeShape, eyeColor,
    facialHair, outfitStyle, glassesFrame, blushIntensity, freckles, mole,
  } = config;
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
      <g className="sprout-character">
        {/* Back hair layer */}
        {(hairStyle === 'long' || hairStyle === 'ponytail') && (
          <path
            d={hairStyle === 'ponytail'
              ? 'M92 39 C112 35 113 61 104 83 C100 71 96 61 88 56 Z M40 60 C36 86 38 106 44 114 L96 114 C102 106 104 86 100 60 Z'
              : 'M40 60 C36 86 38 106 44 114 L96 114 C102 106 104 86 100 60 Z'}
            fill={hairColor}
          />
        )}
        {hairStyle === 'bob' && (
          <path
            d="M40 58 C37 78 40 90 47 93 L93 93 C100 90 103 78 100 58 Z"
            fill={hairColor}
          />
        )}
        {(hairStyle === 'bun' || hairStyle === 'afro') && (
          hairStyle === 'bun'
            ? <circle cx="70" cy="24" r="13" fill={hairColor} />
            : <path d="M41 54 C36 41 41 24 53 24 C56 14 67 15 71 19 C80 13 91 19 91 26 C103 29 104 43 98 55 C90 47 82 43 70 44 C58 43 49 47 41 54 Z" fill={hairColor} />
        )}
        {hairStyle === 'braids' && (
          <>
            <path d="M44 57 C36 70 44 79 39 91 C34 103 43 109 47 101 C43 94 52 88 46 79 C52 70 48 63 44 57 Z" fill={hairColor} />
            <path d="M96 57 C104 70 96 79 101 91 C106 103 97 109 93 101 C97 94 88 88 94 79 C88 70 92 63 96 57 Z" fill={hairColor} />
          </>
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
        {outfitStyle === 'hoodie' && (
          <>
            <path d="M55 92 Q70 112 85 92" fill="none" stroke="rgba(15,23,42,0.28)" strokeWidth="3" />
            <path d="M65 98 L64 112 M75 98 L76 112" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5" />
          </>
        )}
        {outfitStyle === 'sweater' && (
          <path d="M43 108 H97 M43 113 H97" stroke="rgba(255,255,255,0.36)" strokeWidth="1.5" />
        )}
        {outfitStyle === 'blazer' && (
          <>
            <path d="M60 91 L67 103 L60 109 L54 94 M80 91 L73 103 L80 109 L86 94" fill="rgba(255,255,255,0.2)" stroke="rgba(15,23,42,0.32)" strokeWidth="1.5" />
            <circle cx="70" cy="108" r="1.5" fill="rgba(15,23,42,0.5)" />
          </>
        )}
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
        <ellipse cx="54" cy="68" rx="5" ry="2.8" fill="#fb7185" opacity={blushIntensity * (variant === 'female' ? 0.72 : 0.58)} />
        <ellipse cx="86" cy="68" rx="5" ry="2.8" fill="#fb7185" opacity={blushIntensity * (variant === 'female' ? 0.72 : 0.58)} />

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
        {hairStyle === 'ponytail' && (
          <path d="M42 56 C41 34 55 27 70 27 C85 27 99 34 98 56 C90 46 81 42 70 45 C58 42 49 46 42 56 Z" fill={hairColor} />
        )}
        {hairStyle === 'buzz' && (
          <path d="M45 51 C45 35 56 29 70 29 C84 29 95 35 95 51 C84 43 56 43 45 51 Z" fill={hairColor} />
        )}
        {hairStyle === 'braids' && (
          <path d="M42 56 C41 34 55 27 70 27 C85 27 99 34 98 56 C90 46 81 42 70 45 C58 42 49 46 42 56 Z" fill={hairColor} />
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
              {eyeShape === 'almond' ? (
                <>
                  <path d="M53 60 Q59 53 65 60 Q59 67 53 60 Z" fill={eyeColor} />
                  <path d="M75 60 Q81 53 87 60 Q81 67 75 60 Z" fill={eyeColor} />
                </>
              ) : (
                <>
                  <ellipse cx="59" cy="60" rx={eyeShape === 'wide' ? 5 : 4} ry={eyeShape === 'wide' ? 5 : 4} fill={eyeColor} />
                  <ellipse cx="81" cy="60" rx={eyeShape === 'wide' ? 5 : 4} ry={eyeShape === 'wide' ? 5 : 4} fill={eyeColor} />
                </>
              )}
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

        {facialHair === 'stubble' && (
          <g fill={hairColor} opacity="0.5">
            <circle cx="61" cy="79" r="0.8" /><circle cx="66" cy="81" r="0.8" />
            <circle cx="72" cy="81" r="0.8" /><circle cx="78" cy="79" r="0.8" />
          </g>
        )}
        {facialHair === 'mustache' && (
          <path d="M62 77 Q66 74 70 77 Q74 74 78 77 Q75 82 70 79 Q65 82 62 77 Z" fill={hairColor} />
        )}
        {facialHair === 'beard' && (
          <path d="M51 71 Q53 85 70 88 Q87 85 89 71 Q84 77 79 77 Q70 82 61 77 Q56 77 51 71 Z" fill={hairColor} opacity="0.92" />
        )}
        {freckles && (
          <g fill="#8a5638" opacity="0.52">
            <circle cx="52" cy="67" r="0.75" /><circle cx="56" cy="70" r="0.75" /><circle cx="59" cy="67" r="0.75" />
            <circle cx="81" cy="67" r="0.75" /><circle cx="84" cy="70" r="0.75" /><circle cx="88" cy="67" r="0.75" />
          </g>
        )}
        {mole && <circle cx="88" cy="73" r="1.1" fill="#70402d" />}

        {/* Glasses accessory */}
        {showGlasses && (
          <g fill="rgba(255,255,255,0.18)" stroke="#1e293b" strokeWidth="2.2">
            {glassesFrame === 'round' && <><circle cx="59" cy="59.5" r="8" /><circle cx="81" cy="59.5" r="8" /></>}
            {glassesFrame === 'square' && <><rect x="50" y="52" width="18" height="15" rx="2" /><rect x="72" y="52" width="18" height="15" rx="2" /></>}
            {glassesFrame === 'aviator' && <><path d="M50 53 H68 L66 64 Q59 72 52 64 Z" /><path d="M72 53 H90 L88 64 Q81 72 74 64 Z" /></>}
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
