import React, { useEffect, useState } from 'react';
import { BreathingPattern } from '../../shared/types';

export interface BreathingPhase {
  label: string;
  durationSeconds: number;
  targetScale: number;
}

export function getBreathingPhases(pattern: Exclude<BreathingPattern, 'off'>): BreathingPhase[] {
  if (pattern === '4-7-8') {
    return [
      { label: 'Inhale', durationSeconds: 4, targetScale: 1.0 },
      { label: 'Hold', durationSeconds: 7, targetScale: 1.0 },
      { label: 'Exhale', durationSeconds: 8, targetScale: 0.58 },
    ];
  }
  return [
    { label: 'Inhale', durationSeconds: 4, targetScale: 1.0 },
    { label: 'Hold', durationSeconds: 4, targetScale: 1.0 },
    { label: 'Exhale', durationSeconds: 4, targetScale: 0.58 },
    { label: 'Hold', durationSeconds: 4, targetScale: 0.58 },
  ];
}

export function resolveBreathingStep(
  pattern: Exclude<BreathingPattern, 'off'>,
  elapsedSeconds: number
): { label: string; remainingSeconds: number; progress: number; orbScale: number } {
  const phases = getBreathingPhases(pattern);
  const totalCycle = phases.reduce((sum, p) => sum + p.durationSeconds, 0);
  const pos = ((elapsedSeconds % totalCycle) + totalCycle) % totalCycle;

  let acc = 0;
  for (let i = 0; i < phases.length; i += 1) {
    const phase = phases[i];
    if (pos < acc + phase.durationSeconds) {
      const within = pos - acc;
      const ratio = within / phase.durationSeconds;
      const prevScale = i === 0 ? 0.58 : phases[i - 1].targetScale;
      const orbScale = prevScale + (phase.targetScale - prevScale) * ratio;
      return {
        label: phase.label,
        remainingSeconds: Math.max(1, Math.ceil(phase.durationSeconds - within)),
        progress: ratio,
        orbScale,
      };
    }
    acc += phase.durationSeconds;
  }

  return { label: phases[0].label, remainingSeconds: phases[0].durationSeconds, progress: 0, orbScale: 0.58 };
}

interface BreathingRingSvgProps {
  pattern: BreathingPattern;
  reducedMotion?: boolean;
  size?: number;
}

export const BreathingRingSvg: React.FC<BreathingRingSvgProps> = ({
  pattern,
  reducedMotion = false,
  size = 64,
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (pattern === 'off') return;
    setElapsed(0);
    const startAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed((Date.now() - startAt) / 1000);
    }, reducedMotion ? 1000 : 120);
    return () => window.clearInterval(timer);
  }, [pattern, reducedMotion]);

  if (pattern === 'off') return null;

  const step = resolveBreathingStep(pattern, elapsed);
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - step.progress);
  const orbRadius = reducedMotion ? 14 : 16 * step.orbScale;

  return (
    <div className="breathing-widget" aria-label={`${pattern === '4-7-8' ? '4-7-8' : 'Box'} breathing: ${step.label} ${step.remainingSeconds}s`}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--border)" strokeWidth="4" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="var(--accent-strong)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 32 32)"
        />
        <circle
          cx="32"
          cy="32"
          r={orbRadius}
          fill="var(--accent)"
          fillOpacity={0.28}
        />
        <text
          x="32"
          y="36"
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="var(--text)"
        >
          {step.remainingSeconds}
        </text>
      </svg>
      <div className="breathing-meta">
        <span className="breathing-mode">{pattern === '4-7-8' ? '4-7-8' : 'Box'}</span>
        <strong className="breathing-phase">{step.label}</strong>
      </div>
    </div>
  );
};
