import React from 'react';
import { AnimationState, PetId } from '../../shared/types';

/**
 * Prop overlays for the cozy idle animations from discussion #10
 * (slow yawn, blanket tuck, reading, mug sip, tail/ear flick).
 * Tiny stretch was skipped: raised arms looked weird on the round
 * bodies and we could not make it look right.
 *
 * The animation states and the gentle body sway already existed in
 * pet.css, but nothing was actually drawn for them — blanket-tuck had no
 * blanket, reading had no book, mug-sip only worked if the coffee-mug
 * accessory happened to be equipped, and tail-flick flicked nothing.
 * This overlay draws the missing props for every pet, in the same
 * 140x140 stage the cozy accessories use.
 */
export const IDLE_ANIMATION_STATES = [
  'yawn',
  'blanket-tuck',
  'reading',
  'mug-sip',
  'tail-flick',
] as const;

export type IdleAnimationState = (typeof IDLE_ANIMATION_STATES)[number];

export const isIdleAnimation = (animation: AnimationState): animation is IdleAnimationState =>
  (IDLE_ANIMATION_STATES as readonly string[]).includes(animation);

interface IdleAnimationSvgProps {
  petId: PetId;
  animation: AnimationState;
  reducedMotion?: boolean;
}

export const IdleAnimationSvg: React.FC<IdleAnimationSvgProps> = ({
  petId,
  animation,
  reducedMotion = false,
}) => {
  if (!isIdleAnimation(animation)) return null;

  // Paw/hand colours matching each pet's own body, so props look held
  // by the pet instead of floating in front of it.
  const paw =
    petId === 'sprout'
      ? { fill: '#7ed675', stroke: '#367a3f' }
      : petId === 'robot'
        ? { fill: '#7dd3fc', stroke: '#0369a1' }
        : { fill: '#fff7ed', stroke: '#c2410c' };
  // Each pet's own mouth height; the pet SVGs hide their mouth while
  // yawning so this is the only mouth on the face.
  const yawnCy = petId === 'sprout' ? 80 : petId === 'robot' ? 86 : 89;

  return (
    <svg
      className={`idle-animation-fx idle-fx-${animation} ${reducedMotion ? 'idle-reduced-motion' : ''}`}
      viewBox="0 0 140 140"
      aria-hidden="true"
    >
      {animation === 'yawn' && (
        <g className="idle-yawn">
          {/* Open yawning mouth over the pet's own mouth */}
          <ellipse className="idle-yawn-mouth" cx="70" cy={yawnCy} rx="4.5" ry="5.5" fill="#9f3a4a" stroke="#7f2d3a" strokeWidth="1.2" />
          <ellipse cx="70" cy={yawnCy + 2.8} rx="2.6" ry="1.9" fill="#fda4af" opacity="0.9" />
          {/* Slow breath puffs drifting out */}
          <circle className="idle-yawn-puff puff-a" cx="83" cy="82" r="2.6" fill="#e0f2fe" opacity="0.5" />
          <circle className="idle-yawn-puff puff-b" cx="93" cy="75" r="3.4" fill="#e0f2fe" opacity="0.38" />
          <circle className="idle-yawn-puff puff-c" cx="103" cy="67" r="4.4" fill="#e0f2fe" opacity="0.25" />
        </g>
      )}

      {animation === 'blanket-tuck' && (
        <g className="idle-blanket">
          {/* Soft draped blanket hugging the body: curved top edge that
              dips at the sides, wavy hem, gentle fold lines */}
          <path
            d="M34 98q36-12 72 0q6 14 2 26q-9 6-18 2q-9 6-20 2q-11 4-20-2q-9 4-18-2q-4-12 2-26Z"
            fill="#93c5fd"
            stroke="#3b82c4"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Folded-over top cuff */}
          <path d="M34 98q36-12 72 0q1 6-2 9q-34-10-68 0q-3-3-2-9Z" fill="#bfdbfe" opacity="0.9" />
          {/* Soft vertical folds */}
          <path d="M52 104q-2 10 0 20M70 102q0 12 0 24M88 104q2 10 0 20" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          {/* Little stitched stars on the blanket */}
          <path d="M60 116l1.4 3 3.3.4-2.4 2.2.6 3.2-2.9-1.7-2.9 1.7.6-3.2-2.4-2.2 3.3-.4Z" fill="#fef9c3" />
          <path d="M82 118l1.1 2.4 2.7.3-2 1.8.5 2.7-2.3-1.4-2.4 1.4.5-2.7-2-1.8 2.7-.3Z" fill="#fef9c3" />
          {/* Paws resting on top of the blanket */}
          <ellipse className="idle-paw" cx="46" cy="101" rx="8" ry="6" fill={paw.fill} stroke={paw.stroke} strokeWidth="2" />
          <ellipse className="idle-paw" cx="94" cy="101" rx="8" ry="6" fill={paw.fill} stroke={paw.stroke} strokeWidth="2" />
          {/* No scarf tail or tail tip drawn on top of the blanket: the
              cozy scarf (z-index below this overlay) and the pet's own
              tail are both tucked behind the blanket, so only the scarf's
              neck band shows above the blanket edge. Redrawing them here
              made the scarf tail look like a red box standing on the
              blanket and the tail look poked through its side. */}
        </g>
      )}

      {animation === 'reading' && (
        <g className="idle-book" transform="translate(70 117) scale(0.88) translate(-70 -117)">
          {/* Soft shadow under the book */}
          <ellipse cx="70" cy="134" rx="36" ry="5" fill="rgba(0,0,0,0.25)" />
          {/* Cover peeking out below/behind the pages (thickness) */}
          <path d="M70 110q-17-9-37-5v26q20-4 37 5Z" fill="#9a3412" stroke="#7c2d12" strokeWidth="2" strokeLinejoin="round" />
          <path d="M70 110q17-9 37-5v26q-20-4-37 5Z" fill="#b45309" stroke="#7c2d12" strokeWidth="2" strokeLinejoin="round" />
          {/* Page block edges */}
          <path d="M36 127q17-3 34 5M104 127q-17-3-34 5" fill="none" stroke="#e7c9a9" strokeWidth="2.4" strokeLinecap="round" />
          {/* Open pages, slightly tilted in perspective */}
          <path d="M70 104q-16-9-34-5v25q18-4 34 5Z" fill="#fff7ed" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
          <path d="M70 104q16-9 34-5v25q-18-4-34 5Z" fill="#ffedd5" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
          <path d="M70 104v25" stroke="#9a3412" strokeWidth="2" />
          {/* Spine fold shadow */}
          <path d="M63 102q7 3 7 8v19q0-5-7-8Z" fill="#fed7aa" opacity="0.65" />
          <path d="M77 102q-7 3-7 8v19q0-5 7-8Z" fill="#fdba74" opacity="0.45" />
          <path d="M43 106q10-2 20 2M43 112q10-2 20 2M43 118q10-2 20 2" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <path d="M77 108q10-4 20-2M77 114q10-4 20-2M77 120q10-4 20-2" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          {/* No page turn: the pet just sits quietly with the open book,
              paws still underneath it. */}
          {/* Paws cradling the book from underneath */}
          {petId === 'robot' && (
            <>
              <path d="M36 102Q42 118 52 124" fill="none" stroke={paw.stroke} strokeWidth="9" strokeLinecap="round" />
              <path d="M36 102Q42 118 52 124" fill="none" stroke={paw.fill} strokeWidth="5.5" strokeLinecap="round" />
              <path d="M104 102Q98 118 88 124" fill="none" stroke={paw.stroke} strokeWidth="9" strokeLinecap="round" />
              <path d="M104 102Q98 118 88 124" fill="none" stroke={paw.fill} strokeWidth="5.5" strokeLinecap="round" />
            </>
          )}
          <ellipse className="idle-paw" cx="50" cy="129" rx="8" ry="5.5" fill={paw.fill} stroke={paw.stroke} strokeWidth="2" />
          <ellipse className="idle-paw" cx="90" cy="129" rx="8" ry="5.5" fill={paw.fill} stroke={paw.stroke} strokeWidth="2" />
        </g>
      )}

      {animation === 'mug-sip' && (
        <g className="idle-mug">
          {/* Mug held low at the side of the mouth, tilting in for a sip —
              never covering the face */}
          <path className="idle-mug-steam" d="M89 93q-4-4 0-8q4-4 0-8M97 93q-4-4 0-8q4-4 0-8" fill="none" stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round" opacity="0.35" />
          <rect x="80" y="96" width="24" height="20" rx="5" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
          <path d="M104 101q9 0 7 8-2 7-8 5" fill="none" stroke="#475569" strokeWidth="2" />
          <path d="M84 102h16" stroke="#b45309" strokeWidth="4" strokeLinecap="round" />
          <path d="M88 110c2-3 6-3 8 0-2 3-6 3-8 0Z" fill="#f472b6" />
          {/* Paws holding the mug: one on the side, one underneath */}
          <ellipse className="idle-paw" cx="92" cy="118" rx="7" ry="4.5" fill={paw.fill} stroke={paw.stroke} strokeWidth="2" />
          <ellipse className="idle-paw" cx="81" cy="107" rx="6" ry="7" fill={paw.fill} stroke={paw.stroke} strokeWidth="2" />
          <path d="M79 103v7M84 103v7" stroke={paw.stroke} strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
        </g>
      )}

      {animation === 'tail-flick' && (
        <g className="idle-tail">
          {petId === 'kitty' || petId === 'fox' || petId === 'bunny' ? (
            <>
              {/* Motion arcs by the pet's own tail tip (no second tail) */}
              <g className="idle-tail-wag" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round">
                <path d="M119 68q6 6 5 13" />
              </g>
            </>
          ) : (
            <>
              {/* Sprout leaves / robot antenna flick: motion arcs up top */}
              <path className="idle-ear-tick" d="M48 22q-8-8-4-16M92 22q8-8 4-16" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" />
              <g className="idle-tail-wag" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round">
                <path d="M112 92q8 4 8 13" />
                <path d="M120 86q10 6 10 17" opacity="0.6" />
              </g>
            </>
          )}
        </g>
      )}

    </svg>
  );
};
