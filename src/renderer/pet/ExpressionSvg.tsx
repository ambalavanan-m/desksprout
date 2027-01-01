import React from 'react';
import { AnimationState, PetId } from '../../shared/types';

/**
 * Face overlays for the new expressions from discussion #10
 * (half-awake, proud, cozy smile, squinting, shy, sleepy left/right
 * blinks). The states and gentle body motion already existed in
 * pet.css, but no face was drawn for them — every expression showed
 * the same wide-awake eyes. This overlay draws the face for the
 * three main pets in the same 140x140 stage the idle props use;
 * pet.css hides the pet's own eyes in these states and the pet SVGs
 * hide their mouth, so there is exactly one face. Expressions are
 * their own states, so they combine with accessories (scarf etc.)
 * the same way idle animations do.
 */
export const EXPRESSION_STATES = [
  'half-awake',
  'proud',
  'cozy-smile',
  'squint',
  'shy',
  'sleepy-left',
  'sleepy-right',
] as const;

export type ExpressionState = (typeof EXPRESSION_STATES)[number];

export const isExpression = (animation: AnimationState): animation is ExpressionState =>
  (EXPRESSION_STATES as readonly string[]).includes(animation);

interface ExpressionSvgProps {
  petId: PetId;
  animation: AnimationState;
  reducedMotion?: boolean;
}

// Eye/mouth anchors per pet, matching each pet SVG's own face.
const FACES: Partial<Record<PetId, { eyeY: number; mouthY: number; ink: string; blush: string }>> = {
  sprout: { eyeY: 69, mouthY: 78, ink: '#1e3521', blush: '#f79bb0' },
  kitty: { eyeY: 74, mouthY: 87, ink: '#451a03', blush: '#fb7185' },
  robot: { eyeY: 73, mouthY: 85, ink: '#38bdf8', blush: '#f472b6' },
};

export const ExpressionSvg: React.FC<ExpressionSvgProps> = ({
  petId,
  animation,
  reducedMotion = false,
}) => {
  const face = FACES[petId];
  if (!face || !isExpression(animation)) return null;
  const { eyeY, mouthY, ink, blush } = face;
  const lx = petId === 'robot' ? 58 : 57;
  const rx = petId === 'robot' ? 82 : 83;
  const eyeFill = petId === 'robot' ? '#34d399' : ink;

  const closedArc = (cx: number, flip = false) => (
    <path
      className="expr-closed-eye"
      d={`M${cx - 5} ${eyeY + (flip ? 2 : -1)} Q${cx} ${eyeY + (flip ? -3 : 4)} ${cx + 5} ${eyeY + (flip ? 2 : -1)}`}
      fill="none"
      stroke={ink}
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  );
  const halfEye = (cx: number) => (
    <g className="expr-half-eye">
      <ellipse cx={cx} cy={eyeY + 1.5} rx="4.2" ry="2.3" fill={eyeFill} />
      <path
        d={`M${cx - 5.5} ${eyeY - 1.5} Q${cx} ${eyeY - 4} ${cx + 5.5} ${eyeY - 1.5}`}
        fill="none"
        stroke={ink}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </g>
  );
  const mouth = (d: string, w = 2.4) => (
    <path className="expr-mouth" d={d} fill="none" stroke={ink} strokeWidth={w} strokeLinecap="round" />
  );
  const blushPair = (opacity: number, r = 5.5) => (
    <g className="expr-blush" fill={blush} opacity={opacity}>
      <ellipse cx="47" cy={eyeY + 8} rx={r} ry={r * 0.58} />
      <ellipse cx="93" cy={eyeY + 8} rx={r} ry={r * 0.58} />
    </g>
  );

  return (
    <svg
      className={`expression-fx expr-${animation} ${reducedMotion ? 'expr-reduced-motion' : ''}`}
      viewBox="0 0 140 140"
      aria-hidden="true"
    >
      {animation === 'half-awake' && (
        <g className="expr-face">
          {halfEye(lx)}
          {halfEye(rx)}
          {mouth(`M65 ${mouthY + 1} Q70 ${mouthY - 0.5} 75 ${mouthY + 1}`, 2.2)}
        </g>
      )}
      {animation === 'proud' && (
        <g className="expr-face">
          {closedArc(lx, true)}
          {closedArc(rx, true)}
          {/* Small smug smile, slightly off-centre */}
          {mouth(`M64 ${mouthY} Q71 ${mouthY + 5} 77 ${mouthY - 1}`)}
          <path
            className="expr-sparkle"
            d="M103 52l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z"
            fill="#fde68a"
            stroke="#ca8a04"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        </g>
      )}
      {animation === 'cozy-smile' && (
        <g className="expr-face">
          {closedArc(lx)}
          {closedArc(rx)}
          {mouth(`M63 ${mouthY - 1} Q70 ${mouthY + 6} 77 ${mouthY - 1}`, 2.6)}
          {blushPair(0.65)}
        </g>
      )}
      {animation === 'squint' && (
        <g className="expr-face">
          {/* Round >< eyes: each eye is one soft arc bowing toward the
              nose. Straight slanted lines read as angry, not squinting. */}
          <path className="expr-squint-eye expr-squint-left" d={`M${lx - 7.5} ${eyeY - 3.5} Q${lx + 6.5} ${eyeY} ${lx - 7.5} ${eyeY + 3.5}`} fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          <path className="expr-squint-eye expr-squint-right" d={`M${rx + 7.5} ${eyeY - 3.5} Q${rx - 6.5} ${eyeY} ${rx + 7.5} ${eyeY + 3.5}`} fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          {mouth(`M64 ${mouthY} Q70 ${mouthY + 4.8} 76 ${mouthY}`, 2.4)}
          {blushPair(0.55)}
        </g>
      )}
      {animation === 'shy' && (
        <g className="expr-face">
          {/* Eyes squeezed shut in soft arcs; the big blush does the
              talking. Floating pupils with no lids looked odd. */}
          <g className="expr-shy-eyes">
            <path d={`M${lx - 5.5} ${eyeY - 1.5} Q${lx} ${eyeY + 3.5} ${lx + 5.5} ${eyeY - 1.5}`} fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
            <path d={`M${rx - 5.5} ${eyeY - 1.5} Q${rx} ${eyeY + 3.5} ${rx + 5.5} ${eyeY - 1.5}`} fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          </g>
          {mouth(`M66 ${mouthY} Q70 ${mouthY + 3.2} 74 ${mouthY}`, 2.4)}
          {blushPair(0.9, 7)}
        </g>
      )}
      {(animation === 'sleepy-left' || animation === 'sleepy-right') && (
        <g className="expr-face">
          {/* One eye closed, the other half-open and slowly blinking */}
          {animation === 'sleepy-left' ? closedArc(lx) : halfEye(lx)}
          {animation === 'sleepy-right' ? closedArc(rx) : halfEye(rx)}
          {mouth(`M65 ${mouthY + 1} Q70 ${mouthY + 3.5} 75 ${mouthY + 1}`, 2.2)}
        </g>
      )}
    </svg>
  );
};
