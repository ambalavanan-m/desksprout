import { readFileSync } from 'fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EXPRESSION_STATES, ExpressionSvg, isExpression } from '../src/renderer/pet/ExpressionSvg';
import { RuleEngine } from '../src/main/ruleEngine';
import { ANIMATION_STATES, AnimationState, DEFAULT_WELLNESS_PRESETS, PetId } from '../src/shared/types';

const render = (petId: PetId, animation: AnimationState, reducedMotion = false) =>
  renderToStaticMarkup(React.createElement(ExpressionSvg, { petId, animation, reducedMotion }));

describe('expression face overlays', () => {
  it('covers the seven discussion #10 expressions, all real states', () => {
    expect(EXPRESSION_STATES).toEqual([
      'half-awake',
      'proud',
      'cozy-smile',
      'squint',
      'shy',
      'sleepy-left',
      'sleepy-right',
    ]);
    for (const state of EXPRESSION_STATES) {
      expect(ANIMATION_STATES).toContain(state);
      expect(isExpression(state)).toBe(true);
    }
    expect(isExpression('idle')).toBe(false);
    expect(isExpression('reading')).toBe(false);
  });

  it('draws a face for every expression on all three main pets', () => {
    for (const petId of ['sprout', 'robot', 'kitty'] as PetId[]) {
      for (const state of EXPRESSION_STATES) {
        const html = render(petId, state);
        expect(html).toContain(`expr-${state}`);
        expect(html).toContain('expr-mouth');
      }
    }
    // Sleepy left/right are mirror images, not the same face twice.
    expect(render('kitty', 'sleepy-left')).not.toBe(render('kitty', 'sleepy-right'));
  });

  it('renders nothing for non-expression states or other pets', () => {
    expect(render('kitty', 'idle')).toBe('');
    expect(render('sprout', 'yawn')).toBe('');
    expect(render('bunny', 'proud')).toBe('');
  });

  it('hides the pet own eyes in expression states, so no double face', () => {
    const css = readFileSync('src/renderer/pet/pet.css', 'utf8');
    for (const pet of ['sprout', 'kitty', 'robot']) {
      for (const state of EXPRESSION_STATES) {
        expect(css).toContain(`.pet-kind-${pet}.state-${state} .sprout-eyes`);
      }
    }
  });

  it('every expression animates its eyes, not just the body', () => {
    const css = readFileSync('src/renderer/pet/pet.css', 'utf8');
    const eyeMotion: Record<string, string> = {
      'half-awake': 'expr-lid-droop',
      proud: 'expr-proud-sway',
      'cozy-smile': 'expr-cozy-blink',
      squint: 'expr-squint-left',
      shy: 'expr-shy-squeeze',
      'sleepy-left': 'expr-slow-blink',
      'sleepy-right': 'expr-slow-blink',
    };
    for (const state of EXPRESSION_STATES) {
      expect(css).toContain(`.expression-fx.expr-${state}`);
      expect(css).toContain(`animation: ${eyeMotion[state]}`);
      expect(css).toContain(`@keyframes ${eyeMotion[state]}`);
    }
    // The animated eye parts are actually rendered.
    expect(render('kitty', 'proud')).toContain('expr-closed-eye');
    expect(render('kitty', 'squint')).toContain('expr-squint-eye');
    expect(render('kitty', 'shy')).toContain('expr-shy-eyes');
    // Squint is round >< arcs bowing toward the nose, not straight
    // angry lines; shy is shut-eye arcs, no floating pupils.
    expect(render('kitty', 'squint')).toContain('M49.5 70.5 Q63.5 74 49.5 77.5');
    expect(render('kitty', 'squint')).toContain('M90.5 70.5 Q76.5 74 90.5 77.5');
    expect(render('kitty', 'shy')).toContain('Q57 77.5');
    expect(render('kitty', 'shy')).not.toContain('<circle');
    expect(render('kitty', 'half-awake')).toContain('expr-half-eye');
    // Reduced motion still switches all of it off.
    expect(css).toContain('.expression-fx.expr-reduced-motion *');
  });

  it('face layer sways with the body, not stuck in place like a sticker', () => {
    const css = readFileSync('src/renderer/pet/pet.css', 'utf8');
    // Same keyframes + duration as the body (.sprout-character) per state.
    const bodyMotion: Record<string, string> = {
      'half-awake': 'sleepy-sway 4.8s',
      'sleepy-left': 'sleepy-sway 4.8s',
      'sleepy-right': 'sleepy-sway 4.8s',
      proud: 'proud-puff 2.2s',
      'cozy-smile': 'cozy-breathe 3.4s',
      shy: 'shy-peek 2.8s',
      squint: 'breathe 3.4s',
    };
    for (const state of EXPRESSION_STATES) {
      // Squint body keeps the default .sprout-character breathe.
      if (state !== 'squint') expect(css).toContain(`.state-${state} .sprout-character`);
      const faceRule = new RegExp(
        `\\.expression-fx\\.expr-${state}[^{]*\\{[^}]*animation: ${bodyMotion[state]}`,
      );
      expect(css).toMatch(faceRule);
    }
    // Same pivot as the body, and reduced motion stops the face too.
    expect(css).toMatch(/\.expression-fx \{[^}]*transform-origin: 70px 120px/);
    expect(css).toContain('.expression-fx.expr-reduced-motion {');
  });

  it('honors reduced motion', () => {
    expect(render('kitty', 'proud', true)).toContain('expr-reduced-motion');
    expect(render('kitty', 'proud')).not.toContain('expr-reduced-motion');
  });
});

describe('local reminder rules', () => {
  const welcomeRule = {
    id: 'welcome-back',
    when: { category: 'any' as const, minutes: 5, trigger: 'return-from-idle' as const },
    then: { animation: 'cozy-smile' as const, say: 'Welcome back!' },
    cooldownMinutes: 10,
  };
  const obs = (category: 'idle' | 'coding', timestamp: number) => ({
    category,
    processName: 'code',
    idleSeconds: 0,
    timestamp,
  });

  it('welcome-back only fires after a real break, not a blip', () => {
    const engine = new RuleEngine({ rules: [welcomeRule] });
    const t0 = 1_000_000;
    engine.evaluate(obs('coding', t0));
    engine.evaluate(obs('idle', t0 + 60_000));
    // Back after 1 minute away: too soon, no welcome.
    expect(engine.evaluate(obs('coding', t0 + 2 * 60_000))).toBeNull();

    const engine2 = new RuleEngine({ rules: [welcomeRule] });
    engine2.evaluate(obs('coding', t0));
    engine2.evaluate(obs('idle', t0 + 60_000));
    // Back after 6 minutes away: warm welcome.
    expect(engine2.evaluate(obs('coding', t0 + 7 * 60_000))?.ruleId).toBe('welcome-back');
  });

  it('welcome-back respects its settings toggle', () => {
    const engine = new RuleEngine({
      rules: [welcomeRule],
      getSettings: () => ({
        longSessionMinutes: 50,
        breakReminderMinutes: 5,
        wellnessPresets: {
          ...DEFAULT_WELLNESS_PRESETS,
          welcomeBack: { enabled: false, intervalMinutes: 5 },
        },
      }),
    });
    const t0 = 1_000_000;
    engine.evaluate(obs('coding', t0));
    engine.evaluate(obs('idle', t0 + 60_000));
    expect(engine.evaluate(obs('coding', t0 + 30 * 60_000))).toBeNull();
  });

  it('default rules: hydration/eye/posture/welcome use cozy faces, no stretch', () => {
    const rules = JSON.parse(readFileSync('data/rules.json', 'utf8')) as Array<{
      id: string;
      then: { animation: string };
    }>;
    const byId = Object.fromEntries(rules.map((r) => [r.id, r.then.animation]));
    expect(byId['hydration-reminder']).toBe('mug-sip');
    expect(byId['eye-rest-reminder']).toBe('squint');
    expect(byId['posture-reminder']).toBe('proud');
    expect(byId['welcome-back']).toBe('cozy-smile');
  });
});
