import { AmbientSleepTimer, AmbientSound, ChimeEvent, ChimeStyle } from '../../shared/types';

export const AMBIENT_SOUND_LABELS: Record<AmbientSound, string> = {
  off: 'Off',
  'soft-rain': 'Soft Rain',
  'brown-noise': 'Brown Noise',
  'pink-noise': 'Pink Noise',
  'gentle-wind': 'Gentle Wind',
  'cafe-hum': 'Cafe Hum',
};

export const CHIME_STYLE_LABELS: Record<ChimeStyle, string> = {
  bell: 'Bell',
  marimba: 'Marimba',
  'soft-pop': 'Soft Pop',
  silent: 'Silent',
};

export const SLEEP_TIMER_LABELS: Record<AmbientSleepTimer, string> = {
  off: 'Off',
  '15m': '15m',
  '30m': '30m',
  '60m': '60m',
  'follow-focus': 'Follow Focus Timer',
};

export function getSleepTimerDurationMs(timer: AmbientSleepTimer): number | null {
  switch (timer) {
    case '15m':
      return 15 * 60 * 1000;
    case '30m':
      return 30 * 60 * 1000;
    case '60m':
      return 60 * 60 * 1000;
    default:
      return null;
  }
}

export interface AmbientPlaybackConditions {
  sound: AmbientSound;
  volume: number;
  muted: boolean;
  autoFadeIdle: boolean;
  autoFadeMedia: boolean;
  isIdleOrPaused: boolean;
  systemMediaPlaying: boolean;
  sleepTimer: AmbientSleepTimer;
  sleepExpired: boolean;
  pomodoroRunning: boolean;
  pomodoroMode: 'focus' | 'break' | 'longBreak';
}

export function computeTargetAmbientGain(cond: AmbientPlaybackConditions): number {
  if (cond.sound === 'off' || cond.muted || cond.volume <= 0) return 0;
  if (cond.sleepExpired) return 0;
  if (cond.sleepTimer === 'follow-focus' && (!cond.pomodoroRunning || cond.pomodoroMode !== 'focus')) {
    return 0;
  }
  if (cond.autoFadeMedia && cond.systemMediaPlaying) return 0;
  if (cond.autoFadeIdle && cond.isIdleOrPaused) return 0;
  return Math.max(0, Math.min(1, cond.volume / 100)) * 0.45;
}

type AudioContextCtor = typeof AudioContext;

function createAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor: AudioContextCtor | undefined =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

function createNoiseBuffer(
  ctx: AudioContext,
  type: 'white' | 'pink' | 'brown',
  durationSeconds = 4
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSeconds));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    if (type === 'white') {
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    } else if (type === 'pink') {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    }
  }
  return buffer;
}

interface SoundGraph {
  sound: AmbientSound;
  output: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
}

function buildSoundGraph(ctx: AudioContext, sound: Exclude<AmbientSound, 'off'>): SoundGraph {
  const output = ctx.createGain();
  output.gain.value = 1;
  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [output];

  const startLoop = (buffer: AudioBuffer, target: AudioNode) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(target);
    src.start();
    sources.push(src);
    nodes.push(src);
  };

  if (sound === 'brown-noise') {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    lp.Q.value = 0.7;
    const trim = ctx.createGain();
    trim.gain.value = 0.9;
    lp.connect(trim);
    trim.connect(output);
    nodes.push(lp, trim);
    startLoop(createNoiseBuffer(ctx, 'brown', 5), lp);
  } else if (sound === 'pink-noise') {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    lp.Q.value = 0.6;
    const trim = ctx.createGain();
    trim.gain.value = 0.85;
    lp.connect(trim);
    trim.connect(output);
    nodes.push(lp, trim);
    startLoop(createNoiseBuffer(ctx, 'pink', 5), lp);
  } else if (sound === 'soft-rain') {
    // Cozy bed: warm filtered pink noise
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = 'lowpass';
    bedFilter.frequency.value = 900;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.65;
    bedFilter.connect(bedGain);
    bedGain.connect(output);
    nodes.push(bedFilter, bedGain);
    startLoop(createNoiseBuffer(ctx, 'pink', 5), bedFilter);

    // Subtle rain patter shimmer
    const patterFilter = ctx.createBiquadFilter();
    patterFilter.type = 'bandpass';
    patterFilter.frequency.value = 2600;
    patterFilter.Q.value = 0.85;
    const patterGain = ctx.createGain();
    patterGain.gain.value = 0.22;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.17;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain);
    lfoGain.connect(patterGain.gain);
    lfo.start();

    patterFilter.connect(patterGain);
    patterGain.connect(output);
    sources.push(lfo);
    nodes.push(patterFilter, patterGain, lfo, lfoGain);
    startLoop(createNoiseBuffer(ctx, 'white', 4), patterFilter);
  } else if (sound === 'gentle-wind') {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 1.6;

    const swell = ctx.createGain();
    swell.gain.value = 0.55;

    const freqLfo = ctx.createOscillator();
    freqLfo.type = 'sine';
    freqLfo.frequency.value = 0.11;
    const freqLfoDepth = ctx.createGain();
    freqLfoDepth.gain.value = 180;
    freqLfo.connect(freqLfoDepth);
    freqLfoDepth.connect(bp.frequency);
    freqLfo.start();

    const ampLfo = ctx.createOscillator();
    ampLfo.type = 'sine';
    ampLfo.frequency.value = 0.07;
    const ampLfoDepth = ctx.createGain();
    ampLfoDepth.gain.value = 0.22;
    ampLfo.connect(ampLfoDepth);
    ampLfoDepth.connect(swell.gain);
    ampLfo.start();

    bp.connect(swell);
    swell.connect(output);
    sources.push(freqLfo, ampLfo);
    nodes.push(bp, swell, freqLfo, freqLfoDepth, ampLfo, ampLfoDepth);
    startLoop(createNoiseBuffer(ctx, 'pink', 5), bp);
  } else if (sound === 'cafe-hum') {
    // Distant warm room rumble
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 210;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.55;
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(output);
    nodes.push(rumbleFilter, rumbleGain);
    startLoop(createNoiseBuffer(ctx, 'brown', 5), rumbleFilter);

    // Mid murmur bed with slow organic modulation
    const murmurFilter = ctx.createBiquadFilter();
    murmurFilter.type = 'bandpass';
    murmurFilter.frequency.value = 460;
    murmurFilter.Q.value = 0.9;
    const murmurGain = ctx.createGain();
    murmurGain.gain.value = 0.42;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.24;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.1;
    lfo.connect(lfoDepth);
    lfoDepth.connect(murmurGain.gain);
    lfo.start();

    const lfoFreq = ctx.createOscillator();
    lfoFreq.type = 'sine';
    lfoFreq.frequency.value = 0.09;
    const lfoFreqDepth = ctx.createGain();
    lfoFreqDepth.gain.value = 110;
    lfoFreq.connect(lfoFreqDepth);
    lfoFreqDepth.connect(murmurFilter.frequency);
    lfoFreq.start();

    murmurFilter.connect(murmurGain);
    murmurGain.connect(output);
    sources.push(lfo, lfoFreq);
    nodes.push(murmurFilter, murmurGain, lfo, lfoDepth, lfoFreq, lfoFreqDepth);
    startLoop(createNoiseBuffer(ctx, 'pink', 5), murmurFilter);

    // Soft distant high shimmer
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 1650;
    airFilter.Q.value = 1.4;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.06;
    airFilter.connect(airGain);
    airGain.connect(output);
    nodes.push(airFilter, airGain);
    startLoop(createNoiseBuffer(ctx, 'white', 4), airFilter);
  }

  return { sound, output, sources, nodes };
}

function getChimeNotes(event: ChimeEvent): number[] {
  switch (event) {
    case 'pomodoro-start':
      return [523.25, 783.99]; // C5 -> G5
    case 'pomodoro-break':
      return [783.99, 659.25]; // G5 -> E5
    case 'pomodoro-complete':
      return [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
    case 'todo-reminder':
      return [659.25, 880.0]; // E5 -> A5
  }
}

function scheduleTone(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  style: Exclude<ChimeStyle, 'silent'>,
  peakGain: number
): void {
  if (style === 'bell') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(peakGain * 0.22, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.55);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.15);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(dest);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + 1.2);
    overtone.stop(startTime + 0.65);
  } else if (style === 'marimba') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const partial = ctx.createOscillator();
    partial.type = 'triangle';
    partial.frequency.setValueAtTime(freq * 3, startTime);

    const partialGain = ctx.createGain();
    partialGain.gain.setValueAtTime(peakGain * 0.16, startTime);
    partialGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.42);

    osc.connect(env);
    partial.connect(partialGain);
    partialGain.connect(env);
    env.connect(dest);

    osc.start(startTime);
    partial.start(startTime);
    osc.stop(startTime + 0.45);
    partial.stop(startTime + 0.12);
  } else {
    // soft-pop
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.82, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.06);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain * 0.9, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.18);

    osc.connect(env);
    env.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + 0.22);
  }
}

export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeGraph: SoundGraph | null = null;
  private stopGraphTimer: number | null = null;
  private currentSound: AmbientSound = 'off';

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      this.ctx = createAudioContext();
      if (!this.ctx) return null;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Autoplay policy may keep context suspended until user interaction.
      });
    }
    return this.ctx;
  }

  public updateAmbient(sound: AmbientSound, targetGain: number, fadeSeconds = 0.65): void {
    const clampedGain = Math.max(0, Math.min(1, targetGain));

    if (sound === 'off' || clampedGain <= 0.0005) {
      this.currentSound = sound;
      this.fadeOutAndStop(fadeSeconds);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (this.stopGraphTimer !== null) {
      window.clearTimeout(this.stopGraphTimer);
      this.stopGraphTimer = null;
    }

    if (this.activeGraph?.sound !== sound) {
      this.teardownActiveGraph();
      const graph = buildSoundGraph(ctx, sound);
      graph.output.connect(this.masterGain);
      this.activeGraph = graph;
      this.currentSound = sound;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(clampedGain, now, Math.max(0.05, fadeSeconds / 3));
  }

  public getCurrentSound(): AmbientSound {
    return this.currentSound;
  }

  public playChime(style: ChimeStyle, event: ChimeEvent, volumePercent: number): void {
    if (style === 'silent' || volumePercent <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.01;
    const peakGain = Math.max(0, Math.min(1, volumePercent / 100)) * 0.28;
    const notes = getChimeNotes(event);
    const spacing = event === 'pomodoro-complete' ? 0.14 : 0.13;

    notes.forEach((freq, idx) => {
      scheduleTone(ctx, ctx.destination, freq, now + idx * spacing, style, peakGain);
    });
  }

  private fadeOutAndStop(fadeSeconds: number): void {
    if (!this.ctx || !this.masterGain || !this.activeGraph) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0, now, Math.max(0.04, fadeSeconds / 3));
    if (this.stopGraphTimer !== null) {
      window.clearTimeout(this.stopGraphTimer);
    }
    this.stopGraphTimer = window.setTimeout(() => {
      this.stopGraphTimer = null;
      this.teardownActiveGraph();
    }, Math.ceil(fadeSeconds * 1000) + 120);
  }

  private teardownActiveGraph(): void {
    if (!this.activeGraph) return;
    for (const src of this.activeGraph.sources) {
      try {
        src.stop();
      } catch {
        // Ignore already-stopped nodes.
      }
    }
    for (const node of this.activeGraph.nodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
    }
    this.activeGraph = null;
  }

  public dispose(): void {
    if (this.stopGraphTimer !== null) {
      window.clearTimeout(this.stopGraphTimer);
      this.stopGraphTimer = null;
    }
    this.teardownActiveGraph();
    if (this.ctx) {
      void this.ctx.close().catch(() => {
        // Ignore close errors.
      });
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

let sharedPreviewEngine: ProceduralAudioEngine | null = null;

export function previewChime(style: ChimeStyle, volumePercent: number): void {
  if (style === 'silent' || volumePercent <= 0) return;
  if (!sharedPreviewEngine) {
    sharedPreviewEngine = new ProceduralAudioEngine();
  }
  sharedPreviewEngine.playChime(style, 'pomodoro-start', volumePercent);
}
