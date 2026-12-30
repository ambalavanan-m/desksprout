import React from 'react';
import { AnimationState } from '../../../shared/types';

export const OwletSvg: React.FC<{ animation: AnimationState }> = ({ animation }) => {
  const sleepy = animation === 'sleepy' || animation === 'yawn' || animation === 'meditate';
  return (
    <svg className={`sprout-svg pet-svg-owlet state-${animation}`} width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Owlet desktop pet">
      <g className="sprout-character">
        <g className="pet-owlet-tufts">
          <path d="M42 54 Q34 37 45 30 Q55 34 57 48" fill="#98604b" stroke="#543a37" strokeWidth="2" />
          <path d="M98 54 Q106 37 95 30 Q85 34 83 48" fill="#98604b" stroke="#543a37" strokeWidth="2" />
        </g>
        <ellipse cx="70" cy="81" rx="37" ry="39" fill="#a96f53" stroke="#543a37" strokeWidth="2.7" />
        <ellipse cx="70" cy="91" rx="23" ry="24" fill="#f6dfbd" />
        <ellipse cx="54" cy="72" rx="14" ry="15" fill="#f8edd9" />
        <ellipse cx="86" cy="72" rx="14" ry="15" fill="#f8edd9" />
        <g className="sprout-eyes">
          {sleepy ? <><path d="M47 73 Q54 77 61 73 M79 73 Q86 77 93 73" fill="none" stroke="#392b2d" strokeWidth="2.5" strokeLinecap="round" /></> : <><circle cx="54" cy="72" r="5" fill="#392b2d" /><circle cx="86" cy="72" r="5" fill="#392b2d" /><circle cx="55.5" cy="70.5" r="1.5" fill="white" /><circle cx="87.5" cy="70.5" r="1.5" fill="white" /></>}
        </g>
        <path d="M64 81 L76 81 L70 89 Z" fill="#e8993f" stroke="#a75b30" strokeWidth="1.2" />
        <path d="M55 109 Q70 115 85 109" fill="none" stroke="#9e684e" strokeWidth="2" strokeLinecap="round" />
        <path d="M48 117 L45 123 M57 119 L56 125 M83 119 L84 125 M92 117 L95 123" stroke="#e8993f" strokeWidth="2.5" strokeLinecap="round" />
        {animation === 'hydrate' && <path d="M109 46 C104 53 105 57 109 58 C113 57 114 53 109 46Z" fill="#55bdf2" />}
      </g>
    </svg>
  );
};
