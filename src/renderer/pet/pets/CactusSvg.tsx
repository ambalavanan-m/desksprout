import React from 'react';
import { AnimationState } from '../../../shared/types';

export const CactusSvg: React.FC<{ animation: AnimationState }> = ({ animation }) => {
  const sleepy = animation === 'sleepy' || animation === 'yawn' || animation === 'meditate';
  return (
    <svg className={`sprout-svg pet-svg-cactus state-${animation}`} width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Cactus desktop pet">
      <g className="sprout-character">
        <path d="M47 96 L93 96 L88 121 Q87 124 83 124 L57 124 Q53 124 52 121Z" fill="#cf805b" stroke="#8c4c3a" strokeWidth="2.4" />
        <path d="M45 101 L95 101" stroke="#f3b084" strokeWidth="4" strokeLinecap="round" />
        <g className="pet-cactus-arms" fill="none" stroke="#3b9b66" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
          <path d="M57 92 L57 73 Q57 66 49 66 L45 66 L45 57" />
          <path d="M83 92 L83 73 Q83 66 91 66 L95 66 L95 57" />
        </g>
        <path d="M70 36 C57 36 53 47 53 59 L53 96 Q53 103 70 103 Q87 103 87 96 L87 59 C87 47 83 36 70 36Z" fill="#58b978" stroke="#28754f" strokeWidth="2.7" />
        <path d="M70 37 L70 98" stroke="#a9e3a8" strokeWidth="2" opacity=".65" />
        <path d="M65 48 L62 53 M76 58 L79 63 M62 75 L65 80 M75 84 L78 89" stroke="#e9f4b4" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M64 70 Q70 75 76 70" fill="none" stroke="#174833" strokeWidth="2.2" strokeLinecap="round" />
        <g className="sprout-eyes">
          {sleepy ? <><path d="M59 62 Q63 66 67 62 M73 62 Q77 66 81 62" fill="none" stroke="#174833" strokeWidth="2.4" strokeLinecap="round" /></> : <><circle cx="63" cy="62" r="3.2" fill="#174833" /><circle cx="77" cy="62" r="3.2" fill="#174833" /><circle cx="64" cy="61" r="1" fill="white" /><circle cx="78" cy="61" r="1" fill="white" /></>}
        </g>
        <path d="M70 38 C62 33 64 25 70 21 C76 25 78 33 70 38Z" fill="#f4729b" stroke="#b74072" strokeWidth="1.8" />
        {animation === 'hydrate' && <path d="M106 46 C101 53 102 57 106 58 C110 57 111 53 106 46Z" fill="#55bdf2" />}
      </g>
    </svg>
  );
};
