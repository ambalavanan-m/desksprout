import React from 'react';
import { CozyAccessory, SeasonalMood } from '../../shared/types';

interface CozyAccessorySvgProps {
  accessories: CozyAccessory[];
  seasonalMood: SeasonalMood;
  animation: string;
}

export const CozyAccessorySvg: React.FC<CozyAccessorySvgProps> = ({
  accessories,
  seasonalMood,
  animation,
}) => (
  <div className={`cozy-overlays mood-${seasonalMood}`} aria-hidden="true">
    {seasonalMood === 'snowflake' && (
      <span className="cozy-snowflake cozy-snowflake-a">✦</span>
    )}
    {seasonalMood === 'snowflake' && (
      <span className="cozy-snowflake cozy-snowflake-b">❄</span>
    )}
    {seasonalMood === 'rainy-window' && <span className="cozy-rain" />}
    {seasonalMood === 'lamp-glow' && <span className="cozy-lamp-glow" />}
    {seasonalMood === 'hot-cocoa' && accessories.includes('coffee-mug') && (
      <span className="cozy-cocoa">☕</span>
    )}

    {accessories.includes('beanie') && (
      <svg className="cozy-accessory cozy-beanie" viewBox="0 0 140 140">
        <path d="M47 43 Q48 18 70 16 Q92 18 93 43 Z" fill="#f97316" stroke="#9a3412" strokeWidth="2" />
        <rect x="44" y="38" width="52" height="10" rx="5" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
        <circle cx="70" cy="14" r="5" fill="#fed7aa" stroke="#9a3412" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('scarf') && (
      <svg className="cozy-accessory cozy-scarf" viewBox="0 0 140 140">
        <path d="M43 92 Q70 104 97 92 L94 103 Q70 114 46 103 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
        <path d="M84 101 L92 126 L104 123 L96 98 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('headphones') && (
      <svg className="cozy-accessory cozy-headphones" viewBox="0 0 140 140">
        <path d="M40 71 Q40 26 70 26 Q100 26 100 71" fill="none" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
        <rect x="33" y="65" width="15" height="28" rx="7" fill="#64748b" stroke="#1e293b" strokeWidth="2" />
        <rect x="92" y="65" width="15" height="28" rx="7" fill="#64748b" stroke="#1e293b" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('coffee-mug') && seasonalMood !== 'hot-cocoa' && (
      <svg className={`cozy-accessory cozy-mug state-${animation}`} viewBox="0 0 140 140">
        <rect x="13" y="82" width="23" height="20" rx="5" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
        <path d="M36 87 Q45 87 43 96 Q41 103 35 101" fill="none" stroke="#475569" strokeWidth="2" />
        <path className="cozy-mug-steam" d="M19 78 Q16 72 20 67 M28 78 Q25 72 29 67" fill="none" stroke="#cbd5e1" strokeWidth="2" />
      </svg>
    )}
  </div>
);
