import React, { useState } from 'react';

export type StretchKind = 'neck-roll' | 'shoulder-shrug' | 'wrist-stretch';

interface StretchInfo {
  id: StretchKind;
  shortLabel: string;
  title: string;
  tip: string;
}

const STRETCHES: StretchInfo[] = [
  {
    id: 'neck-roll',
    shortLabel: 'Neck',
    title: 'Neck Roll',
    tip: 'Tilt gently side to side.',
  },
  {
    id: 'shoulder-shrug',
    shortLabel: 'Shoulders',
    title: 'Shoulder Shrug',
    tip: 'Lift, hold 2s, release.',
  },
  {
    id: 'wrist-stretch',
    shortLabel: 'Wrists',
    title: 'Wrist Stretch',
    tip: 'Flex palms softly up & down.',
  },
];

const StretchIllustration: React.FC<{ kind: StretchKind }> = ({ kind }) => {
  if (kind === 'neck-roll') {
    return (
      <svg width="48" height="44" viewBox="0 0 48 44" fill="none" aria-hidden="true">
        <path d="M12 18c0-6 5-11 12-11s12 5 12 11" stroke="var(--accent-strong)" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 3" />
        <path d="m34 14 2 4 3-3" stroke="var(--accent-strong)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="24" cy="21" r="7" fill="var(--accent)" fillOpacity="0.22" stroke="var(--accent-strong)" strokeWidth="2" />
        <path d="M13 38c2-6 7-9 11-9s9 3 11 9" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'shoulder-shrug') {
    return (
      <svg width="48" height="44" viewBox="0 0 48 44" fill="none" aria-hidden="true">
        <circle cx="24" cy="14" r="6" fill="var(--accent)" fillOpacity="0.22" stroke="var(--accent-strong)" strokeWidth="2" />
        <path d="M10 31c3-7 8-9 14-9s11 2 14 9" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 24v-6m0 0-3 3m3-3 3 3" stroke="var(--accent-strong)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M37 24v-6m0 0-3 3m3-3 3 3" stroke="var(--accent-strong)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="48" height="44" viewBox="0 0 48 44" fill="none" aria-hidden="true">
      <rect x="8" y="23" width="18" height="7" rx="3.5" fill="var(--accent)" fillOpacity="0.2" stroke="var(--text)" strokeWidth="1.8" />
      <path d="M26 25l8-8c1.5-1.5 3.5.5 2 2l-7 8" stroke="var(--accent-strong)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 11c3 1 5 3 6 6" stroke="var(--accent-strong)" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2 3" />
      <path d="M29 33c3 0 6-2 7-5" stroke="var(--accent-strong)" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2 3" />
    </svg>
  );
};

export const StretchCardSvg: React.FC = () => {
  const [active, setActive] = useState<StretchKind>('neck-roll');
  const current = STRETCHES.find((item) => item.id === active) ?? STRETCHES[0];

  return (
    <div className="stretch-card-panel">
      <div className="stretch-card-tabs" role="tablist" aria-label="Quick desk stretches">
        {STRETCHES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active === item.id}
            className={active === item.id ? 'active' : ''}
            onClick={() => setActive(item.id)}
          >
            {item.shortLabel}
          </button>
        ))}
      </div>
      <div className="stretch-card-body">
        <StretchIllustration kind={current.id} />
        <div className="stretch-card-text">
          <strong>{current.title}</strong>
          <span>{current.tip}</span>
        </div>
      </div>
    </div>
  );
};
