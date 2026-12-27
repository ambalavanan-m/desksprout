import React from 'react';
import { AnimationState } from '../../shared/types';

interface SproutSvgProps {
  animation: AnimationState;
}

export const SproutSvg: React.FC<SproutSvgProps> = ({ animation }) => {
  const showGlasses = animation === 'glasses' || animation === 'coding';
  const showCoffeeMug = animation === 'coding';
  const isSleepy = animation === 'sleepy' || animation === 'yawn';
  const isLowBattery = animation === 'low-battery';
  const isHappy = animation === 'happy' || animation === 'wave';

  return (
    <svg
      className={`sprout-svg state-${animation}`}
      viewBox="0 0 140 140"
      width="124"
      height="124"
      role="img"
      aria-label="DeskSprout desktop pet"
    >
      <defs>
        <radialGradient id="sproutBodyGrad" cx="42%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#baf09d" />
          <stop offset="65%" stopColor="#7ed675" />
          <stop offset="100%" stopColor="#5ab65d" />
        </radialGradient>
        <linearGradient id="potGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e69e73" />
          <stop offset="100%" stopColor="#c4754d" />
        </linearGradient>
        <linearGradient id="potRimGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f0b088" />
          <stop offset="100%" stopColor="#d4845a" />
        </linearGradient>
        <linearGradient id="leafLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#93e27f" />
          <stop offset="100%" stopColor="#4fae5a" />
        </linearGradient>
        <linearGradient id="leafRightGrad" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#a9ec8e" />
          <stop offset="100%" stopColor="#58b962" />
        </linearGradient>
        <linearGradient id="mugGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse className="sprout-shadow" cx="70" cy="126" rx="34" ry="6" fill="rgba(16, 28, 18, 0.22)" />

      <g className="sprout-character">
        {/* Little terracotta pot */}
        <path
          d="M46 98 L94 98 L87 122 Q86 125 82 125 L58 125 Q54 125 53 122 Z"
          fill="url(#potGrad)"
          stroke="#8d4f32"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect
          x="41"
          y="91"
          width="58"
          height="10"
          rx="5"
          fill="url(#potRimGrad)"
          stroke="#8d4f32"
          strokeWidth="2"
        />
        {/* Tiny decorative stripe on pot */}
        <path d="M51 108 L89 108" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" strokeLinecap="round" />

        {/* Sprout stem & swaying leaves */}
        <g className="sprout-leaves">
          <path
            d="M70 46 Q70 32 71 25"
            fill="none"
            stroke="#3f944b"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            className="leaf-left"
            d="M70 28 C58 14, 41 18, 43 32 C45 41, 61 36, 70 28 Z"
            fill="url(#leafLeftGrad)"
            stroke="#367a3f"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            className="leaf-right"
            d="M71 26 C81 10, 99 12, 98 27 C97 37, 81 35, 71 26 Z"
            fill="url(#leafRightGrad)"
            stroke="#367a3f"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>

        {/* Subtle leaf sparkles when happy or waving */}
        {isHappy && (
          <g className="sprout-sparkles" fill="#fde68a" stroke="#ca8a04" strokeWidth="0.9" strokeLinejoin="round">
            <path d="M36 18 L37.8 22.2 L42 24 L37.8 25.8 L36 30 L34.2 25.8 L30 24 L34.2 22.2 Z" />
            <path d="M106 16 L107.4 19.2 L110.6 20.6 L107.4 22 L106 25.2 L104.6 22 L101.4 20.6 L104.6 19.2 Z" />
          </g>
        )}

        {/* Left & right tiny arms */}
        <path
          className="sprout-arm-left"
          d="M42 75 Q30 73 29 82"
          fill="none"
          stroke="#489e4e"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          className="sprout-arm-right"
          d="M98 75 Q110 71 112 61"
          fill="none"
          stroke="#489e4e"
          strokeWidth="5.5"
          strokeLinecap="round"
        />

        {/* Round sprout body */}
        <ellipse
          cx="70"
          cy="71"
          rx="32"
          ry="26"
          fill="url(#sproutBodyGrad)"
          stroke="#367a3f"
          strokeWidth="2.4"
        />
        {/* Top glossy highlight */}
        <ellipse cx="57" cy="57" rx="10" ry="5" fill="rgba(255,255,255,0.34)" transform="rotate(-18 57 57)" />

        {/* Subtle cheeks */}
        <ellipse cx="49" cy="76" rx="5.5" ry="3.2" fill="#f79bb0" opacity="0.58" />
        <ellipse cx="91" cy="76" rx="5.5" ry="3.2" fill="#f79bb0" opacity="0.58" />

        {/* Eyes */}
        {isLowBattery ? (
          <g className="sprout-eyes-low-battery">
            {/* Half-open eyes under drooping lids */}
            <ellipse cx="57" cy="70.5" rx="4.2" ry="2.4" fill="#1e3521" />
            <ellipse cx="83" cy="70.5" rx="4.2" ry="2.4" fill="#1e3521" />
            <g stroke="#1f3b22" strokeWidth="2.6" fill="none" strokeLinecap="round">
              <path d="M51.5 67.5 Q57 64.8 62.5 67.5" />
              <path d="M77.5 67.5 Q83 64.8 88.5 67.5" />
            </g>
          </g>
        ) : isSleepy ? (
          <g className="sprout-eyes-sleepy" stroke="#1f3b22" strokeWidth="2.8" fill="none" strokeLinecap="round">
            <path d="M52 70 Q57 74 62 70" />
            <path d="M78 70 Q83 74 88 70" />
          </g>
        ) : (
          <g className="sprout-eyes">
            <ellipse cx="57" cy="69" rx="4.2" ry="5" fill="#1e3521" />
            <circle cx="55.6" cy="67.2" r="1.5" fill="#ffffff" />
            <ellipse cx="83" cy="69" rx="4.2" ry="5" fill="#1e3521" />
            <circle cx="81.6" cy="67.2" r="1.5" fill="#ffffff" />
          </g>
        )}

        {/* Mouth */}
        {animation === 'yawn' ? (
          <ellipse cx="70" cy="80" rx="4" ry="5" fill="#2d4c30" />
        ) : isLowBattery ? (
          /* Small tired yawn */
          <ellipse cx="70" cy="80.5" rx="3" ry="3.8" fill="#2d4c30" />
        ) : isHappy ? (
          <path
            d="M62 78 Q70 86 78 78"
            fill="none"
            stroke="#1e3521"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        ) : isSleepy ? (
          <path
            d="M66 80 Q70 78 74 80"
            fill="none"
            stroke="#1e3521"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M64 78 Q70 83 76 78"
            fill="none"
            stroke="#1e3521"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* Optional focus glasses layer */}
        {showGlasses && (
          <g className="sprout-glasses">
            <rect
              x="47"
              y="62"
              width="20"
              height="13"
              rx="4.5"
              fill="rgba(220, 245, 255, 0.28)"
              stroke="#243a29"
              strokeWidth="2.4"
            />
            <rect
              x="73"
              y="62"
              width="20"
              height="13"
              rx="4.5"
              fill="rgba(220, 245, 255, 0.28)"
              stroke="#243a29"
              strokeWidth="2.4"
            />
            <path d="M67 68 L73 68" stroke="#243a29" strokeWidth="2.4" />
            <path d="M40 66 L47 67" stroke="#243a29" strokeWidth="2" strokeLinecap="round" />
            <path d="M93 67 L100 66" stroke="#243a29" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* Tiny steaming coffee mug during coding sessions */}
        {showCoffeeMug && (
          <g className="sprout-coffee-mug">
            <path
              d="M27 81 Q33 77 33 83 Q33 89 27 86"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect
              x="14"
              y="78"
              width="14"
              height="13"
              rx="3"
              fill="url(#mugGrad)"
              stroke="#475569"
              strokeWidth="1.8"
            />
            <circle cx="21" cy="84.5" r="2.2" fill="#34d399" />
            <path
              className="sprout-mug-steam"
              d="M18 75 Q16.5 71 18.5 68 M23 75 Q21.5 71 23.5 68"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Floating Zzz when sleepy or running on low battery */}
        {(isSleepy || isLowBattery) && (
          <g className="sprout-zzz" fill="#d9f7d6" stroke="#2b5231" strokeWidth="1" fontWeight="700">
            <text x="98" y="47" fontSize="13">z</text>
            <text x="108" y="34" fontSize="16">Z</text>
          </g>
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
