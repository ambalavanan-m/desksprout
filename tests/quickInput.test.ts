import { describe, expect, it } from 'vitest';
import { evaluateQuickInput } from '../src/shared/quickInput';

describe('evaluateQuickInput', () => {
  it('evaluates arithmetic with precedence and parentheses', () => {
    expect(evaluateQuickInput('128 * 4')).toBe('512');
    expect(evaluateQuickInput('(2 + 3) * 4')).toBe('20');
    expect(evaluateQuickInput('10 - 6 / 2')).toBe('7');
  });

  it('converts supported units', () => {
    expect(evaluateQuickInput('5 km to mi')).toBe('3.106856 mi');
    expect(evaluateQuickInput('25 C to F')).toBe('77 °F');
    expect(evaluateQuickInput('2 kg to lb')).toBe('4.409245 lb');
  });

  it('does not execute or reinterpret unsupported input', () => {
    expect(evaluateQuickInput('report.ts')).toBeNull();
    expect(evaluateQuickInput('5 km to seconds')).toBeNull();
    expect(evaluateQuickInput('1 / 0')).toBeNull();
    expect(evaluateQuickInput('2 ** 8')).toBeNull();
  });
});
