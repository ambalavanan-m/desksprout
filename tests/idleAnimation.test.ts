import { readFileSync } from 'fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IDLE_ANIMATION_STATES, IdleAnimationSvg, isIdleAnimation } from '../src/renderer/pet/IdleAnimationSvg';
import { ANIMATION_STATES, AnimationState, PetId } from '../src/shared/types';

const render = (petId: PetId, animation: AnimationState, reducedMotion = false) =>
  renderToStaticMarkup(React.createElement(IdleAnimationSvg, { petId, animation, reducedMotion }));

describe('idle animation overlays', () => {
  it('covers five discussion #10 idle animations (stretch skipped), all real states', () => {
    expect(IDLE_ANIMATION_STATES).toEqual([
      'yawn',
      'blanket-tuck',
      'reading',
      'mug-sip',
      'tail-flick',
    ]);
    for (const state of IDLE_ANIMATION_STATES) {
      expect(ANIMATION_STATES).toContain(state);
      expect(isIdleAnimation(state)).toBe(true);
    }
    expect(isIdleAnimation('idle')).toBe(false);
    // Stretch looked weird on the round bodies; skipped for now. The
    // author's own 'stretch' state still exists, just no idle overlay.
    expect(isIdleAnimation('stretch')).toBe(false);
    expect(ANIMATION_STATES).toContain('stretch');
  });

  it('draws the missing prop for each idle animation on all three pets', () => {
    const markers: Record<string, string> = {
      yawn: 'idle-yawn-mouth',
      'blanket-tuck': 'idle-blanket',
      reading: 'idle-book',
      'mug-sip': 'idle-mug',
      'tail-flick': 'idle-tail-wag',
    };
    for (const petId of ['sprout', 'robot', 'kitty'] as PetId[]) {
      for (const state of IDLE_ANIMATION_STATES) {
        expect(render(petId, state)).toContain(markers[state]);
      }
    }
  });

  it('renders nothing for non-idle states', () => {
    expect(render('kitty', 'idle')).toBe('');
    expect(render('sprout', 'coding')).toBe('');
    expect(render('kitty', 'stretch')).toBe('');
  });

  it('draws exactly one pair of overlay paws, and only with a prop', () => {
    const pawCount = (petId: PetId, animation: AnimationState) =>
      (render(petId, animation).match(/idle-paw/g) ?? []).length;
    for (const petId of ['sprout', 'robot', 'kitty'] as PetId[]) {
      // Book, mug and blanket are held/rested on by one pair of paws.
      expect(pawCount(petId, 'reading')).toBe(2);
      expect(pawCount(petId, 'mug-sip')).toBe(2);
      expect(pawCount(petId, 'blanket-tuck')).toBe(2);
      // Yawn and tail-flick add no paws; the resting pair stays visible.
      expect(pawCount(petId, 'yawn')).toBe(0);
      expect(pawCount(petId, 'tail-flick')).toBe(0);
    }
  });

  it('hides resting paws while a prop pair is shown, so no pet has four hands', () => {
    const css = readFileSync('src/renderer/pet/pet.css', 'utf8');
    for (const pet of ['kitty', 'sprout']) {
      for (const state of ['reading', 'mug-sip', 'blanket-tuck']) {
        expect(css).toContain(`.pet-kind-${pet}.state-${state} .sprout-arm-left`);
        expect(css).toContain(`.pet-kind-${pet}.state-${state} .sprout-arm-right`);
      }
      // No overlay paws in these states, so resting paws must stay.
      expect(css).not.toContain(`.pet-kind-${pet}.state-yawn .sprout-arm`);
      expect(css).not.toContain(`.pet-kind-${pet}.state-tail-flick .sprout-arm`);
    }
  });

  it('reading is quiet: no page turn or book bob, only a tiny sway and blink', () => {
    for (const petId of ['sprout', 'robot', 'kitty'] as PetId[]) {
      expect(render(petId, 'reading')).not.toContain('idle-book-page');
      expect(render(petId, 'reading')).not.toContain('idle-book-curl');
    }
    const css = readFileSync('src/renderer/pet/pet.css', 'utf8');
    expect(css).not.toContain('idle-page-turn');
    expect(css).not.toContain('idle-book-bob');
    expect(css).not.toContain('idle-eye-scan');
    expect(css).not.toContain('reading-nod');
    // Body breathes/sways a touch and eyes blink; book and paws stay still.
    expect(css).toContain('animation: reading-sway');
    expect(css).toContain('@keyframes reading-sway');
    expect(css).toContain('animation: reading-blink');
    expect(css).toContain('@keyframes reading-blink');
  });

  it('blanket tuck draws no scarf tail or tail tip on top of the blanket', () => {
    // The scarf tail and the pet's tail are tucked behind the blanket;
    // redrawing them in the overlay made a red box on the blanket and a
    // tail poking through its side. Only the neck band shows (CSS lifts
    // the cozy scarf so the band peeks above the blanket edge).
    for (const petId of ['sprout', 'robot', 'kitty'] as PetId[]) {
      const html = render(petId, 'blanket-tuck');
      expect(html).toContain('idle-blanket');
      expect(html).not.toContain('#ef4444');
      expect(html).not.toContain('M104 118');
    }
    const css = readFileSync('src/renderer/pet/pet.css', 'utf8');
    expect(css).toContain('.state-blanket-tuck .cozy-scarf');
    expect(css).toContain('@keyframes blanket-scarf-tuck');
  });

  it('honors reduced motion', () => {
    expect(render('kitty', 'yawn', true)).toContain('idle-reduced-motion');
    expect(render('kitty', 'yawn')).not.toContain('idle-reduced-motion');
  });
});
