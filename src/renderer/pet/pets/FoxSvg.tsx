import React from 'react';
import { AnimationState } from '../../../shared/types';

export const FoxSvg: React.FC<{ animation: AnimationState }> = ({ animation }) => {
  const sleepy = animation === 'sleepy' || animation === 'yawn' || animation === 'meditate';
  return (
    <svg className={`sprout-svg pet-svg-fox state-${animation}`} width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Fox desktop pet">
      <g className="sprout-character">
        <path className="pet-fox-tail" d="M92 101 C119 105 122 77 103 73 C111 88 102 91 91 87" fill="#d97732" stroke="#873d27" strokeWidth="3" strokeLinejoin="round" />
        <path d="M103 73 C112 80 114 87 108 91 C104 87 101 83 98 80" fill="#fff5df" />
        <g className="pet-fox-ears">
          <path d="M38 61 L38 24 L66 48 Z" fill="#e9873e" stroke="#853e28" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M44 48 L44 34 L56 48 Z" fill="#f7b49b" />
          <path d="M102 61 L102 24 L74 48 Z" fill="#e9873e" stroke="#853e28" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M96 48 L96 34 L84 48 Z" fill="#f7b49b" />
        </g>
        <path d="M70 45 C48 45 34 61 36 87 C38 108 51 119 70 119 C89 119 102 108 104 87 C106 61 92 45 70 45Z" fill="#ed9848" stroke="#873d27" strokeWidth="2.5" />
        <path d="M42 85 C50 72 61 70 70 77 C79 70 90 72 98 85 C91 103 81 110 70 110 C59 110 49 103 42 85Z" fill="#fff1d7" />
        <ellipse cx="50" cy="87" rx="6" ry="3.5" fill="#fb7185" opacity=".55" />
        <ellipse cx="90" cy="87" rx="6" ry="3.5" fill="#fb7185" opacity=".55" />
        <g className="sprout-eyes">
          {sleepy ? <><path d="M53 76 Q58 80 63 76 M77 76 Q82 80 87 76" fill="none" stroke="#38271f" strokeWidth="2.5" strokeLinecap="round" /></> : <><ellipse cx="58" cy="75" rx="4" ry="5" fill="#38271f" /><ellipse cx="82" cy="75" rx="4" ry="5" fill="#38271f" /><circle cx="59" cy="73" r="1.4" fill="white" /><circle cx="83" cy="73" r="1.4" fill="white" /></>}
        </g>
        <path d="M66 85 L74 85 L70 90 Z" fill="#54342a" />
        <path d={animation === 'thinking' ? 'M67 96 Q70 94 73 96' : 'M63 96 Q70 102 77 96'} fill="none" stroke="#54342a" strokeWidth="2" strokeLinecap="round" />
        {animation === 'hydrate' && <path d="M106 48 C101 55 102 59 106 60 C110 59 111 55 106 48Z" fill="#60c5f2" />}
        {animation === 'focus-flame' && <path d="M70 38 C64 31 73 28 70 22 C82 31 78 37 70 38Z" fill="#fb923c" />}
      </g>
    </svg>
  );
};
