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
