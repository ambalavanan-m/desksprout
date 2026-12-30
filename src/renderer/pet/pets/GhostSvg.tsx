import React from 'react';
import { AnimationState } from '../../../shared/types';

export const GhostSvg: React.FC<{ animation: AnimationState }> = ({ animation }) => {
  const sleepy = animation === 'sleepy' || animation === 'yawn' || animation === 'meditate';
  return (
    <svg className={`sprout-svg pet-svg-ghost state-${animation}`} width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Ghost desktop pet">
      <g className="sprout-character">
        <path className="pet-ghost-sheet" d="M39 116 L39 67 C39 45 52 31 70 31 C88 31 101 45 101 67 L101 116 Q93 109 85 116 Q77 123 70 116 Q62 109 54 116 Q46 123 39 116Z" fill="#f4f4ff" stroke="#8f91bd" strokeWidth="2.7" strokeLinejoin="round" />
        <path d="M48 51 Q61 37 78 42" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75" />
        <ellipse cx="50" cy="87" rx="5" ry="3" fill="#f79bb0" opacity=".5" />
        <ellipse cx="90" cy="87" rx="5" ry="3" fill="#f79bb0" opacity=".5" />
        <g className="sprout-eyes">
          {sleepy ? <><path d="M53 75 Q58 79 63 75 M77 75 Q82 79 87 75" fill="none" stroke="#333455" strokeWidth="2.6" strokeLinecap="round" /></> : <><ellipse cx="58" cy="75" rx="4" ry="5" fill="#333455" /><ellipse cx="82" cy="75" rx="4" ry="5" fill="#333455" /><circle cx="59" cy="73" r="1.3" fill="white" /><circle cx="83" cy="73" r="1.3" fill="white" /></>}
        </g>
        <path d={animation === 'thinking' ? 'M67 88 Q70 86 73 88' : 'M64 88 Q70 94 76 88'} fill="none" stroke="#555679" strokeWidth="2.2" strokeLinecap="round" />
        {animation === 'celebrate' && <path d="M32 43 L35 35 M108 43 L105 35 M70 24 L70 16" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />}
      </g>
    </svg>
  );
};
