import React from 'react';
import { AnimationState, StickerPack } from '../../shared/types';

interface StickerSvgProps {
  pack: Exclude<StickerPack, 'none'>;
  animation: AnimationState;
}

/**
 * Hand-crafted inline SVG sticker badges (zero emojis).
 */
export const StickerSvg: React.FC<StickerSvgProps> = ({ pack, animation }) => {
  if (pack === 'botanical') {
    if (animation === 'sleepy' || animation === 'yawn' || animation === 'low-battery') {
      return (
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill="var(--surface-solid, #12211a)" stroke="var(--accent, #10b981)" strokeWidth="2" />
          <path d="M20 19a7 7 0 1 1-7-10 5.5 5.5 0 0 0 7 10Z" fill="var(--accent, #34d399)" />
        </svg>
      );
    }
    if (animation === 'glasses' || animation === 'coding') {
      return (
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill="var(--surface-solid, #12211a)" stroke="var(--accent, #10b981)" strokeWidth="2" />
          <path d="M16 23V13" stroke="var(--accent, #34d399)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 15C10 15 9 10 10 8c4 0 6 3 6 7Z" fill="#a7f3d0" />
          <path d="M16 13c6 0 7-5 6-7-4 0-6 3-6 7Z" fill="#ffffff" />
        </svg>
      );
    }
    return (
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="var(--surface-solid, #12211a)" stroke="var(--accent, #10b981)" strokeWidth="2" />
        <path d="M16 9c4 4 7 6 7 10a7 7 0 0 1-14 0c0-4 3-6 7-10Z" fill="var(--accent, #34d399)" />
      </svg>
    );
  }

  if (pack === 'cozy') {
    if (animation === 'sleepy' || animation === 'yawn' || animation === 'low-battery') {
      return (
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill="var(--surface-solid, #1e1b2e)" stroke="#f59e0b" strokeWidth="2" />
          <path d="M9 14c2-2 12-2 14 0v6a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3v-6Z" fill="#fde68a" />
          <path d="M23 15h2a2 2 0 0 1 0 4h-2" fill="none" stroke="#fde68a" strokeWidth="2" />
        </svg>
      );
    }
    return (
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="var(--surface-solid, #1e1b2e)" stroke="#fb7185" strokeWidth="2" />
        <path d="M16 23s-7-4.5-7-9.5a4 4 0 0 1 7-2.6A4 4 0 0 1 23 13.5c0 5-7 9.5-7 9.5Z" fill="#fb7185" />
      </svg>
    );
  }

  // sparkle pack
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="var(--surface-solid, #131c2e)" stroke="#fbbf24" strokeWidth="2" />
      <path d="M16 7l2.2 6.8L25 16l-6.8 2.2L16 25l-2.2-6.8L7 16l6.8-2.2L16 7Z" fill="#fbbf24" />
    </svg>
  );
};
