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
        {/* Falling flakes, each drifting on its own delay */}
        <g fill="none" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round">
          <g className="cozy-flake flake-a">
            <path d="M22 14v16M15 22h14M17 16l10 12M27 16L17 28" />
          </g>
          <g className="cozy-flake flake-b">
            <path d="M114 30v12M108 36h12M110 31l8 10M118 31l-8 10" />
          </g>
          <g className="cozy-flake flake-c">
            <path d="M96 8v10M91 13h10M92.5 9.5l7 7M99.5 9.5l-7 7" />
          </g>
          <g className="cozy-flake flake-d">
            <path d="M40 34v9M35.5 38.5h9M37 35.5l6 6M43 35.5l-6 6" />
          </g>
        </g>
        {/* Tiny snowflake sticker stuck on the cheek */}
        <g className="cozy-flake-sticker" fill="none" stroke="#bae6fd" strokeWidth="1.6" strokeLinecap="round">
          <path d="M104 88v11M98.5 93.5h11M100 89.5l8 8M108 89.5l-8 8" />
        </g>
      </svg>
    )}
    {seasonalMood === 'rainy-window' && (
      <svg className="cozy-mood cozy-rainy-window" viewBox="0 0 140 140">
        {/* Window frame the pet is sitting by */}
        <rect x="6" y="6" width="128" height="128" rx="14" fill="rgba(56,89,122,0.14)" stroke="#7c9cbd" strokeWidth="3" />
        <path d="M6 40h128" stroke="#7c9cbd" strokeWidth="2" opacity="0.55" />
        {/* Raindrops sliding down the glass */}
        <g fill="none" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round">
          <path className="cozy-raindrop drop-a" d="M28 18v10" />
          <path className="cozy-raindrop drop-b" d="M48 30v8" />
          <path className="cozy-raindrop drop-c" d="M92 16v11" />
          <path className="cozy-raindrop drop-d" d="M116 34v8" />
          <path className="cozy-raindrop drop-e" d="M36 66v9" />
          <path className="cozy-raindrop drop-f" d="M108 70v10" />
        </g>
        <g fill="#e0f2fe" opacity="0.8">
          <circle cx="28" cy="32" r="1.8" />
          <circle cx="92" cy="31" r="1.8" />
          <circle cx="116" cy="46" r="1.5" />
          <circle cx="48" cy="42" r="1.5" />
        </g>
      </svg>
    )}
    {seasonalMood === 'lamp-glow' && (
      <svg className="cozy-mood cozy-lamp-fx" viewBox="0 0 140 140">
        <defs>
          <radialGradient id="cozyLampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#fbbf24" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Warm glow spilling from the shade, pooling on the ground */}
        <circle className="cozy-lamp-halo" cx="104" cy="66" r="42" fill="url(#cozyLampGlow)" />
        <path className="cozy-lamp-cone" d="M100 66 L34 118 Q72 130 118 120 L112 72 Z" fill="rgba(251,191,36,0.13)" />
        {/* Little desk lamp beside the pet: round dome shade on a
            short vertical stem, round base sitting on the ground */}
        <g className="cozy-lamp-body">
          <ellipse cx="114" cy="121" rx="15" ry="4.5" fill="#92400e" />
          <ellipse cx="114" cy="119" rx="15" ry="4.5" fill="#b45309" />
          <path d="M114 118 L114 82" stroke="#92400e" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M96 82 Q96 56 114 56 Q132 56 132 82 Q114 88 96 82 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="114" cy="82" rx="18" ry="4" fill="#fde68a" stroke="#92400e" strokeWidth="1.8" />
          <circle cx="114" cy="86" r="4.5" fill="#fff7cc" />
        </g>
        {/* Dust motes in the light */}
        <g fill="#fde68a" opacity="0.85">
          <circle className="cozy-mote mote-a" cx="84" cy="88" r="1.7" />
          <circle className="cozy-mote mote-b" cx="66" cy="104" r="1.3" />
          <circle className="cozy-mote mote-c" cx="94" cy="104" r="1.5" />
        </g>
      </svg>
    )}
    {seasonalMood === 'hot-cocoa' && (
      <svg className="cozy-hot-cocoa" viewBox="0 0 140 140">
        {/* Warm glow behind the mug */}
        <circle className="cozy-cocoa-glow" cx="26" cy="94" r="24" fill="rgba(251,146,60,0.22)" />
        {/* Saucer */}
        <ellipse cx="26" cy="112" rx="19" ry="4.5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.6" />
        {/* Mug of cocoa with marshmallows */}
        <path d="M11 86h30l-3 22q-12 4-24 0Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2" strokeLinejoin="round" />
        <path d="M41 90q10 0 8 9-2 7-9 5" fill="none" stroke="#7f1d1d" strokeWidth="2.4" />
        <ellipse cx="26" cy="86" rx="15" ry="4" fill="#6b3410" />
        <circle cx="20" cy="84.5" r="3.4" fill="#fff7ed" />
        <circle cx="29" cy="85.5" r="2.8" fill="#ffedd5" />
        <circle cx="25" cy="82.8" r="2.2" fill="#ffffff" />
        <path d="M18 98q8 4 16 0" fill="none" stroke="#fecaca" strokeWidth="2.4" strokeLinecap="round" />
        {/* Steam curls */}
        <path d="M19 76q-4-6 0-11M28 76q-4-6 0-11" fill="none" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" className="cozy-mug-steam" />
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
