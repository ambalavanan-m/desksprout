import React from 'react';
import { CozyAccessory, PetId, SeasonalMood } from '../../shared/types';

interface CozyAccessorySvgProps {
  petId: PetId;
  accessories: CozyAccessory[];
  accessoryColors: Partial<Record<CozyAccessory, string>>;
  seasonalMood: SeasonalMood;
  animation: string;
  reducedMotion: boolean;
}

type CozyOffset = { x: number; y: number; scale: number };

export const COZY_ANCHOR_OFFSETS: Record<Exclude<PetId, 'custom'>, Partial<Record<CozyAccessory, CozyOffset>>> = {
  sprout: {
    beanie: { x: 0, y: 1, scale: 1 },
    scarf: { x: 0, y: 0, scale: 1 },
    headphones: { x: 0, y: 2, scale: 1 },
    'coffee-mug': { x: -2, y: 1, scale: 1 },
  },
  kitty: {
    beanie: { x: 0, y: 5, scale: 0.96 },
    scarf: { x: 0, y: 2, scale: 0.98 },
    headphones: { x: 0, y: 6, scale: 0.98 },
    'coffee-mug': { x: 3, y: 3, scale: 0.96 },
  },
  bunny: {
    beanie: { x: 0, y: -8, scale: 0.92 },
    scarf: { x: 0, y: 5, scale: 0.96 },
    headphones: { x: 0, y: 1, scale: 0.92 },
    'coffee-mug': { x: 1, y: 5, scale: 0.94 },
  },
  robot: {
    beanie: { x: 0, y: 3, scale: 0.9 },
    scarf: { x: 0, y: 1, scale: 0.96 },
    headphones: { x: 0, y: 4, scale: 0.94 },
    'coffee-mug': { x: -2, y: 2, scale: 0.94 },
  },
  male: {
    beanie: { x: 0, y: -2, scale: 0.96 },
    scarf: { x: 0, y: 3, scale: 0.98 },
    headphones: { x: 0, y: 0, scale: 0.96 },
    'coffee-mug': { x: 2, y: 1, scale: 0.94 },
  },
  female: {
    beanie: { x: 0, y: -2, scale: 0.96 },
    scarf: { x: 0, y: 3, scale: 0.98 },
    headphones: { x: 0, y: 0, scale: 0.96 },
    'coffee-mug': { x: 2, y: 1, scale: 0.94 },
  },
  fox: {
    beanie: { x: 0, y: -2, scale: 0.96 },
    scarf: { x: 0, y: 3, scale: 0.98 },
    headphones: { x: 0, y: 1, scale: 0.96 },
    'coffee-mug': { x: 1, y: 2, scale: 0.94 },
  },
  frog: {
    beanie: { x: 0, y: 2, scale: 0.92 },
    scarf: { x: 0, y: 4, scale: 0.96 },
    headphones: { x: 0, y: 2, scale: 0.94 },
    'coffee-mug': { x: 1, y: 3, scale: 0.94 },
  },
  panda: {
    beanie: { x: 0, y: 0, scale: 0.98 },
    scarf: { x: 0, y: 4, scale: 0.98 },
    headphones: { x: 0, y: 1, scale: 0.96 },
    'coffee-mug': { x: 1, y: 2, scale: 0.94 },
  },
  ghost: {
    beanie: { x: 0, y: 1, scale: 0.94 },
    scarf: { x: 0, y: 4, scale: 0.96 },
    headphones: { x: 0, y: 2, scale: 0.94 },
    'coffee-mug': { x: 1, y: 3, scale: 0.94 },
  },
  owlet: {
    beanie: { x: 0, y: -3, scale: 0.94 },
    scarf: { x: 0, y: 3, scale: 0.96 },
    headphones: { x: 0, y: 1, scale: 0.94 },
    'coffee-mug': { x: 1, y: 2, scale: 0.94 },
  },
  cactus: {
    beanie: { x: 0, y: 0, scale: 0.92 },
    scarf: { x: 0, y: 3, scale: 0.94 },
    headphones: { x: 0, y: 1, scale: 0.92 },
    'coffee-mug': { x: 1, y: 2, scale: 0.92 },
  },
};

const DEFAULT_TINTS: Record<CozyAccessory, string> = {
  beanie: '#f97316',
  scarf: '#ef4444',
  headphones: '#64748b',
  'coffee-mug': '#f8fafc',
  sunhat: '#fbbf24',
  'wizard-hat': '#8b5cf6',
  'bow-tie': '#ef4444',
  'leaf-crown': '#22c55e',
  'winter-earmuffs': '#60a5fa',
  bandana: '#f43f5e',
};

const anchorStyle = (
  petId: PetId,
  accessory: CozyAccessory
): React.CSSProperties => {
  const offset = petId === 'custom'
    ? COZY_ANCHOR_OFFSETS.sprout[accessory]
    : COZY_ANCHOR_OFFSETS[petId]?.[accessory];
  return {
    '--cozy-x': `${offset?.x ?? 0}px`,
    '--cozy-y': `${offset?.y ?? 0}px`,
    '--cozy-scale': `${offset?.scale ?? 1}`,
  } as React.CSSProperties;
};

const tintStyle = (
  accessory: CozyAccessory,
  accessoryColors: Partial<Record<CozyAccessory, string>>
): React.CSSProperties =>
  ({ '--cozy-tint': accessoryColors[accessory] ?? DEFAULT_TINTS[accessory] }) as React.CSSProperties;

export const CozyAccessorySvg: React.FC<CozyAccessorySvgProps> = ({
  petId,
  accessories,
  accessoryColors,
  seasonalMood,
  animation,
  reducedMotion,
}) => (
  <div className={`cozy-overlays mood-${seasonalMood} ${reducedMotion ? 'cozy-reduced-motion' : ''}`} aria-hidden="true">
    {seasonalMood === 'snowflake' && (
      <svg className="cozy-mood cozy-snowflake-fx" viewBox="0 0 140 140">
        <g fill="none" stroke="#dbeafe" strokeWidth="2" strokeLinecap="round">
          <path d="M24 22v18M15 31h18M18 25l12 12M30 25L18 37" />
          <path d="M112 38v14M105 45h14M107 40l10 10M117 40l-10 10" />
        </g>
      </svg>
    )}
    {seasonalMood === 'rainy-window' && <span className="cozy-rain" />}
    {seasonalMood === 'lamp-glow' && <span className="cozy-lamp-glow" />}
    {seasonalMood === 'hot-cocoa' && accessories.includes('coffee-mug') && (
      <svg className="cozy-hot-cocoa" viewBox="0 0 140 140">
        <rect x="13" y="82" width="23" height="20" rx="5" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
        <path d="M36 87q9 0 7 9-2 7-8 5" fill="none" stroke="#475569" strokeWidth="2" />
        <path d="M19 78q-3-6 1-11M28 78q-3-6 1-11" fill="none" stroke="#cbd5e1" strokeWidth="2" className="cozy-mug-steam" />
      </svg>
    )}

    {seasonalMood === 'autumn-leaves' && (
      <svg className="cozy-mood cozy-autumn-leaves" viewBox="0 0 140 140">
        <g fill="#f59e0b" stroke="#b45309" strokeWidth="1">
          <path className="cozy-leaf leaf-a" d="M20 20c12-5 17 8 6 12-8 2-10-7-6-12Z" />
          <path className="cozy-leaf leaf-b" d="M112 28c10 4 4 16-5 12-7-4-1-13 5-12Z" fill="#ef4444" />
          <path className="cozy-leaf leaf-c" d="M96 78c11-2 14 11 3 13-8 1-9-9-3-13Z" fill="#d97706" />
        </g>
      </svg>
    )}
    {seasonalMood === 'cherry-blossoms' && (
      <svg className="cozy-mood cozy-cherry-blossoms" viewBox="0 0 140 140">
        <g fill="#f9a8d4" opacity="0.9">
          <circle className="cozy-petal petal-a" cx="24" cy="24" r="4" />
          <circle className="cozy-petal petal-b" cx="112" cy="36" r="3" />
          <circle className="cozy-petal petal-c" cx="96" cy="98" r="4" />
        </g>
      </svg>
    )}
    {seasonalMood === 'fireflies' && (
      <svg className="cozy-mood cozy-fireflies" viewBox="0 0 140 140">
        <g fill="#fde047">
          <circle className="cozy-firefly firefly-a" cx="28" cy="55" r="3" />
          <circle className="cozy-firefly firefly-b" cx="112" cy="72" r="3" />
          <circle className="cozy-firefly firefly-c" cx="78" cy="20" r="2.5" />
        </g>
      </svg>
    )}
    {seasonalMood === 'rainbow-mist' && (
      <svg className="cozy-mood cozy-rainbow-mist" viewBox="0 0 140 140">
        <g fill="none" strokeWidth="5" strokeLinecap="round" opacity="0.42">
          <path d="M12 106Q70 35 128 106" stroke="#ef4444" />
          <path d="M20 106Q70 48 120 106" stroke="#facc15" />
          <path d="M28 106Q70 61 112 106" stroke="#22c55e" />
          <path d="M36 106Q70 74 104 106" stroke="#60a5fa" />
        </g>
      </svg>
    )}

    {accessories.includes('beanie') && (
      <svg className="cozy-accessory cozy-beanie" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'beanie'), ...tintStyle('beanie', accessoryColors) }}>
        <path d="M47 43Q48 18 70 16q22 2 23 27Z" fill="var(--cozy-tint)" stroke="#7c2d12" strokeWidth="2" />
        <rect x="44" y="38" width="52" height="10" rx="5" fill="var(--cozy-tint)" opacity="0.78" stroke="#7c2d12" strokeWidth="2" />
        <circle cx="70" cy="14" r="5" fill="var(--cozy-tint)" stroke="#7c2d12" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('scarf') && (
      <svg className="cozy-accessory cozy-scarf" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'scarf'), ...tintStyle('scarf', accessoryColors) }}>
        {/* Hanging tail first so the wrap band overlaps its top edge.
            Wider and shorter than a ribbon, with a soft drape curve. */}
        <path d="M82 100q10 2 15 0l4 22q-8 4-17 1Z" fill="var(--cozy-tint)" stroke="rgba(0,0,0,0.28)" strokeWidth="2" strokeLinejoin="round" />
        {/* Knit stripes on the tail */}
        <path d="M86 111q7 2 14 0M87 118q7 2 14 0" fill="none" stroke="#fff7ed" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        {/* Fringe tassels */}
        <path d="M87 124l0 5M93 125l0 5M99 124l0 5" fill="none" stroke="var(--cozy-tint)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Wrap band hugging the neck: thicker, curved with the body,
            sitting just under the chin instead of low like a collar */}
        <path d="M41 89q29 13 58 0q2 7 0 13q-29 12-58 0q-2-6 0-13Z" fill="var(--cozy-tint)" stroke="rgba(0,0,0,0.28)" strokeWidth="2" strokeLinejoin="round" />
        {/* Knit stripes along the band */}
        <path d="M45 95q25 11 50 0" fill="none" stroke="#fff7ed" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        <path d="M46 101q24 10 48 0" fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    )}
    {accessories.includes('headphones') && (
      <svg className="cozy-accessory cozy-headphones" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'headphones'), ...tintStyle('headphones', accessoryColors) }}>
        <path d="M40 71Q40 26 70 26q30 0 30 45" fill="none" stroke="var(--cozy-tint)" strokeWidth="7" strokeLinecap="round" />
        <rect x="33" y="65" width="15" height="28" rx="7" fill="var(--cozy-tint)" stroke="#1e293b" strokeWidth="2" />
        <rect x="92" y="65" width="15" height="28" rx="7" fill="var(--cozy-tint)" stroke="#1e293b" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('coffee-mug') && seasonalMood !== 'hot-cocoa' && (
      <svg className={`cozy-accessory cozy-mug state-${animation}`} viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'coffee-mug'), ...tintStyle('coffee-mug', accessoryColors) }}>
        <rect x="13" y="82" width="23" height="20" rx="5" fill="var(--cozy-tint)" stroke="#475569" strokeWidth="2" />
        <path d="M36 87q9 0 7 9-2 7-8 5" fill="none" stroke="#475569" strokeWidth="2" />
        <path className="cozy-mug-steam" d="M19 78q-3-6 1-11M28 78q-3-6 1-11" fill="none" stroke="#cbd5e1" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('sunhat') && (
      <svg className="cozy-accessory cozy-sunhat" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'beanie'), ...tintStyle('sunhat', accessoryColors) }}>
        <path d="M34 58q36-22 72 0-36 20-72 0Z" fill="var(--cozy-tint)" stroke="#a16207" strokeWidth="2" />
        <path d="M49 55q2-28 21-28t21 28Z" fill="var(--cozy-tint)" stroke="#a16207" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('wizard-hat') && (
      <svg className="cozy-accessory cozy-wizard-hat" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'beanie'), ...tintStyle('wizard-hat', accessoryColors) }}>
        <path d="M38 55Q54 42 56 18q25 18 35 37Z" fill="var(--cozy-tint)" stroke="#4c1d95" strokeWidth="2" />
        <path d="M38 55h53l12 8H26Z" fill="var(--cozy-tint)" stroke="#4c1d95" strokeWidth="2" />
        <circle cx="74" cy="40" r="3" fill="#fde68a" />
      </svg>
    )}
    {accessories.includes('bow-tie') && (
      <svg className="cozy-accessory cozy-bow-tie" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'scarf'), ...tintStyle('bow-tie', accessoryColors) }}>
        <path d="M66 91Q48 82 35 93v-20q18 11 31 4ZM74 91q18-9 31 2V73q-18 11-31 4Z" fill="var(--cozy-tint)" stroke="#991b1b" strokeWidth="2" />
        <circle cx="70" cy="84" r="7" fill="var(--cozy-tint)" stroke="#991b1b" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('leaf-crown') && (
      <svg className="cozy-accessory cozy-leaf-crown" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'beanie'), ...tintStyle('leaf-crown', accessoryColors) }}>
        <path d="M36 45q10-16 18 3 8-18 16-2 8-17 16 2 10-18 18-3" fill="none" stroke="var(--cozy-tint)" strokeWidth="10" strokeLinecap="round" />
      </svg>
    )}
    {accessories.includes('winter-earmuffs') && (
      <svg className="cozy-accessory cozy-earmuffs" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'headphones'), ...tintStyle('winter-earmuffs', accessoryColors) }}>
        <path d="M40 65Q40 28 70 28q30 0 30 37" fill="none" stroke="#334155" strokeWidth="5" />
        <circle cx="38" cy="68" r="13" fill="var(--cozy-tint)" stroke="#1e293b" strokeWidth="2" />
        <circle cx="102" cy="68" r="13" fill="var(--cozy-tint)" stroke="#1e293b" strokeWidth="2" />
      </svg>
    )}
    {accessories.includes('bandana') && (
      <svg className="cozy-accessory cozy-bandana" viewBox="0 0 140 140" style={{ ...anchorStyle(petId, 'scarf'), ...tintStyle('bandana', accessoryColors) }}>
        <path d="M43 88q27 10 54 0l-7 12q-20 9-40 0Z" fill="var(--cozy-tint)" stroke="#9f1239" strokeWidth="2" />
        <path d="M82 98l15 24-18-8Z" fill="var(--cozy-tint)" stroke="#9f1239" strokeWidth="2" />
      </svg>
    )}
  </div>
);
