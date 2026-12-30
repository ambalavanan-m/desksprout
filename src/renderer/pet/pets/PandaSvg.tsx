import React from 'react';
import { AnimationState } from '../../../shared/types';

export const PandaSvg: React.FC<{ animation: AnimationState }> = ({ animation }) => {
  const sleepy = animation === 'sleepy' || animation === 'yawn' || animation === 'meditate';
  return (
    <svg className={`sprout-svg pet-svg-panda state-${animation}`} width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Panda desktop pet">
      <g className="sprout-character">
        <g className="pet-panda-ears">
          <circle cx="45" cy="45" r="16" fill="#202c2b" />
          <circle cx="95" cy="45" r="16" fill="#202c2b" />
        </g>
        <ellipse cx="70" cy="84" rx="39" ry="38" fill="#fffdf7" stroke="#273433" strokeWidth="2.7" />
        <ellipse cx="54" cy="77" rx="11" ry="15" transform="rotate(22 54 77)" fill="#263231" />
        <ellipse cx="86" cy="77" rx="11" ry="15" transform="rotate(-22 86 77)" fill="#263231" />
        <g className="sprout-eyes">
          {sleepy ? <><path d="M48 77 Q54 81 60 77 M80 77 Q86 81 92 77" fill="none" stroke="#fffdf7" strokeWidth="2.5" strokeLinecap="round" /></> : <><circle cx="55" cy="77" r="3.5" fill="#fffdf7" /><circle cx="85" cy="77" r="3.5" fill="#fffdf7" /><circle cx="56" cy="76" r="1.3" fill="#263231" /><circle cx="86" cy="76" r="1.3" fill="#263231" /></>}
        </g>
        <ellipse cx="70" cy="88" rx="4.5" ry="3.4" fill="#273433" />
        <path d={animation === 'thinking' ? 'M67 96 Q70 94 73 96' : 'M63 95 Q70 102 77 95'} fill="none" stroke="#273433" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="47" cy="91" rx="5" ry="3" fill="#fb9b9b" opacity=".45" />
        <ellipse cx="93" cy="91" rx="5" ry="3" fill="#fb9b9b" opacity=".45" />
        <ellipse cx="70" cy="115" rx="22" ry="13" fill="#293735" />
        <path d="M52 114 Q70 103 88 114 Q84 128 70 128 Q56 128 52 114Z" fill="#fffdf7" />
        {animation === 'hydrate' && <path d="M108 49 C103 56 104 60 108 61 C112 60 113 56 108 49Z" fill="#55bdf2" />}
      </g>
    </svg>
  );
};
