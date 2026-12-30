import React from 'react';
import { AnimationState } from '../../../shared/types';

export const FrogSvg: React.FC<{ animation: AnimationState }> = ({ animation }) => {
  const sleepy = animation === 'sleepy' || animation === 'yawn' || animation === 'meditate';
  return (
    <svg className={`sprout-svg pet-svg-frog state-${animation}`} width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Frog desktop pet">
      <g className="sprout-character">
        <path d="M41 102 C26 101 24 88 34 83 C38 91 43 92 49 91" fill="#71c976" stroke="#287b56" strokeWidth="2.5" />
        <path d="M99 102 C114 101 116 88 106 83 C102 91 97 92 91 91" fill="#71c976" stroke="#287b56" strokeWidth="2.5" />
        <ellipse cx="70" cy="87" rx="39" ry="32" fill="#75ce78" stroke="#287b56" strokeWidth="2.7" />
        <ellipse cx="70" cy="96" rx="22" ry="17" fill="#c7ed9f" />
        <g className="pet-frog-eye-bulbs">
          <circle cx="51" cy="57" r="14" fill="#79d47b" stroke="#287b56" strokeWidth="2.5" />
          <circle cx="89" cy="57" r="14" fill="#79d47b" stroke="#287b56" strokeWidth="2.5" />
        </g>
        <g className="sprout-eyes">
          {sleepy ? <><path d="M45 58 Q51 62 57 58 M83 58 Q89 62 95 58" fill="none" stroke="#173c36" strokeWidth="2.4" strokeLinecap="round" /></> : <><circle cx="51" cy="57" r="4.3" fill="#173c36" /><circle cx="89" cy="57" r="4.3" fill="#173c36" /><circle cx="52" cy="55" r="1.4" fill="white" /><circle cx="90" cy="55" r="1.4" fill="white" /></>}
        </g>
        <path d="M56 80 Q70 88 84 80" fill="none" stroke="#22554a" strokeWidth="2.7" strokeLinecap="round" />
        <ellipse className="pet-frog-throat" cx="70" cy="82" rx="13" ry="7" fill="#d8f4ad" opacity=".8" />
        {animation === 'hydrate' && <path d="M108 45 C103 52 104 56 108 57 C112 56 113 52 108 45Z" fill="#55bdf2" />}
        {animation === 'focus-flame' && <path d="M70 39 C64 32 73 29 70 23 C82 32 78 38 70 39Z" fill="#fb923c" />}
      </g>
    </svg>
  );
};
