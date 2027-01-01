import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CozyAccessorySvg } from '../src/renderer/pet/CozyAccessorySvg';

const renderScarf = (accessoryColors = {}) =>
  renderToStaticMarkup(
    React.createElement(CozyAccessorySvg, {
      petId: 'kitty',
      accessories: ['scarf'],
      accessoryColors,
      seasonalMood: 'off',
      animation: 'idle',
      reducedMotion: false,
    }),
  );

describe('cozy scarf accessory', () => {
  it('renders the knit scarf with stripes and fringe for kitty', () => {
    const html = renderScarf();
    expect(html).toContain('cozy-scarf');
    // Cream knit stripes on the band and tail.
    expect(html).toContain('M45 95q25 11 50 0');
    expect(html).toContain('M86 111q7 2 14 0M87 118q7 2 14 0');
    // Fringe tassels at the end of the tail.
    expect(html).toContain('M87 124l0 5M93 125l0 5M99 124l0 5');
  });

  it('defaults to a red scarf and honors a custom tint', () => {
    expect(renderScarf()).toContain('--cozy-tint:#ef4444');
    expect(renderScarf({ scarf: '#38bdf8' })).toContain('--cozy-tint:#38bdf8');
  });

  it('draws the four seasonal moods from discussion #10', () => {
    const renderMood = (seasonalMood: string, petId = 'kitty') =>
      renderToStaticMarkup(
        React.createElement(CozyAccessorySvg, {
          petId,
          accessories: ['scarf'],
          accessoryColors: {},
          seasonalMood,
          animation: 'idle',
          reducedMotion: false,
        }),
      );
    // Rainy window: frame plus sliding drops.
    expect(renderMood('rainy-window')).toContain('cozy-rainy-window');
    expect(renderMood('rainy-window')).toContain('cozy-raindrop');
    // Lamp glow: a little desk lamp beside the pet — round dome
    // shade, short vertical stem, round base (not a kite shade
    // on a slanted pole).
    expect(renderMood('lamp-glow')).toContain('cozy-lamp-fx');
    expect(renderMood('lamp-glow')).toContain('cozy-lamp-cone');
    expect(renderMood('lamp-glow')).toContain('cozy-lamp-body');
    expect(renderMood('lamp-glow')).toContain('M96 82 Q96 56 114 56 Q132 56 132 82');
    expect(renderMood('lamp-glow')).toContain('M114 118 L114 82');
    // Snowflake: falling flakes plus the tiny sticker.
    expect(renderMood('snowflake')).toContain('cozy-flake-sticker');
    expect(renderMood('snowflake')).toContain('flake-d');
    // Hot cocoa shows on its own, no coffee-mug accessory needed,
    // and never doubles up with the accessory mug.
    expect(renderMood('hot-cocoa')).toContain('cozy-hot-cocoa');
    expect(renderMood('hot-cocoa')).not.toContain('cozy-accessory cozy-mug');
    // Works for the other pets too.
    for (const petId of ['sprout', 'robot']) {
      expect(renderMood('rainy-window', petId)).toContain('cozy-rainy-window');
      expect(renderMood('hot-cocoa', petId)).toContain('cozy-hot-cocoa');
    }
  });

  it('does not render the scarf when it is not equipped', () => {
    const html = renderToStaticMarkup(
      React.createElement(CozyAccessorySvg, {
        petId: 'kitty',
        accessories: [],
        accessoryColors: {},
        seasonalMood: 'off',
        animation: 'idle',
        reducedMotion: false,
      }),
    );
    expect(html).not.toContain('cozy-scarf');
  });
});
