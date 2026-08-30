/**
 * Synthesized move/game sounds via the Web Audio API — no audio assets, no
 * network. Every effect is built from oscillators + noise + gain envelopes so
 * nothing ever clicks or pops.
 */
import type { Move } from 'chess.js';
import type { SoundKind } from '../types';

let ctx: AudioContext | null = null;

/** Lazily create (once) and resume (autoplay policy) the shared AudioContext. */
function getContext(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') {
      // Fire-and-forget: resume() returns a promise that can reject in some
      // browsers when called outside a user gesture — never let that surface.
      void ctx.resume().catch(() => undefined);
    }
    return ctx;
  } catch {
    return null;
  }
}

/** One oscillator voice with an exponential attack/decay envelope. */
function tone(
  audio: AudioContext,
  bus: AudioNode,
  opts: {
    freq: number;
    endFreq?: number;
    start: number;
    duration: number;
    type?: OscillatorType;
    peak?: number;
  },
): void {
  const { freq, endFreq, start, duration, type = 'sine', peak = 0.3 } = opts;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), start + duration);
  }
  // Exponential ramps can't target 0, so we ramp to a hair above silence.
  const floor = 0.0001;
  gain.gain.setValueAtTime(floor, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(floor, peak), start + duration * 0.15);
  gain.gain.exponentialRampToValueAtTime(floor, start + duration);
  osc.connect(gain);
  gain.connect(bus);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** A short burst of filtered noise, for percussive knocks and buzzes. */
function noiseHit(
  audio: AudioContext,
  bus: AudioNode,
  opts: {
    start: number;
    duration: number;
    filterFreq: number;
    filterType?: BiquadFilterType;
    peak?: number;
  },
): void {
  const { start, duration, filterFreq, filterType = 'bandpass', peak = 0.4 } = opts;
  const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
  const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = filterFreq;
  filter.Q.value = 1.1;
  const gain = audio.createGain();
  const floor = 0.0001;
  gain.gain.setValueAtTime(floor, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(floor, peak), start + duration * 0.1);
  gain.gain.exponentialRampToValueAtTime(floor, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  source.start(start);
  source.stop(start + duration + 0.02);
}

function playMove(audio: AudioContext, bus: AudioNode, now: number): void {
  // Soft, short "thock" — a damped low tone plus a brief click of noise.
  tone(audio, bus, { freq: 340, endFreq: 190, start: now, duration: 0.06, type: 'triangle', peak: 0.22 });
  noiseHit(audio, bus, { start: now, duration: 0.03, filterFreq: 900, peak: 0.12 });
}

function playCapture(audio: AudioContext, bus: AudioNode, now: number): void {
  // Two-step lower knock: an initial hit followed by a slightly lower, heavier one.
  tone(audio, bus, { freq: 260, endFreq: 140, start: now, duration: 0.07, type: 'triangle', peak: 0.28 });
  noiseHit(audio, bus, { start: now, duration: 0.035, filterFreq: 700, peak: 0.18 });
  const t2 = now + 0.065;
  tone(audio, bus, { freq: 190, endFreq: 100, start: t2, duration: 0.09, type: 'triangle', peak: 0.3 });
  noiseHit(audio, bus, { start: t2, duration: 0.04, filterFreq: 500, peak: 0.2 });
}

function playCheck(audio: AudioContext, bus: AudioNode, now: number): void {
  // Bright two-note alert, rising.
  tone(audio, bus, { freq: 660, start: now, duration: 0.11, type: 'square', peak: 0.16 });
  tone(audio, bus, { freq: 880, start: now + 0.1, duration: 0.16, type: 'square', peak: 0.18 });
}

function playCastle(audio: AudioContext, bus: AudioNode, now: number): void {
  // Double thock — the king, then the rook landing just after.
  playMove(audio, bus, now);
  playMove(audio, bus, now + 0.09);
}

function playPromote(audio: AudioContext, bus: AudioNode, now: number): void {
  // Quick rising sweep with a shimmering overtone.
  tone(audio, bus, { freq: 300, endFreq: 900, start: now, duration: 0.22, type: 'sawtooth', peak: 0.14 });
  tone(audio, bus, { freq: 600, endFreq: 1400, start: now + 0.02, duration: 0.2, type: 'sine', peak: 0.12 });
}

function playError(audio: AudioContext, bus: AudioNode, now: number): void {
  // Muted low buzz.
  tone(audio, bus, { freq: 120, endFreq: 95, start: now, duration: 0.15, type: 'sawtooth', peak: 0.16 });
  noiseHit(audio, bus, { start: now, duration: 0.15, filterFreq: 220, filterType: 'lowpass', peak: 0.1 });
}

function playComplete(audio: AudioContext, bus: AudioNode, now: number): void {
  // A short, bright major arpeggio (root, third, fifth, octave) with a gentle envelope.
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  const step = 0.09;
  notes.forEach((freq, i) => {
    const start = now + i * step;
    tone(audio, bus, { freq, start, duration: 0.28, type: 'triangle', peak: 0.2 });
    tone(audio, bus, { freq: freq * 2, start, duration: 0.2, type: 'sine', peak: 0.05 });
  });
}

/** Synthesize and play one sound effect. Never throws. */
export function playSound(kind: SoundKind): void {
  try {
    const audio = getContext();
    if (!audio) return;
    const bus = audio.createGain();
    bus.gain.value = 1;
    bus.connect(audio.destination);
    const now = audio.currentTime;
    switch (kind) {
      case 'move':
        playMove(audio, bus, now);
        break;
      case 'capture':
        playCapture(audio, bus, now);
        break;
      case 'check':
        playCheck(audio, bus, now);
        break;
      case 'castle':
        playCastle(audio, bus, now);
        break;
      case 'promote':
        playPromote(audio, bus, now);
        break;
      case 'error':
        playError(audio, bus, now);
        break;
      case 'complete':
        playComplete(audio, bus, now);
        break;
    }
  } catch {
    // Audio unavailable or blocked — silently no-op.
  }
}

/** Classify a chess.js Move into the sound that should play for it. */
export function soundForMove(move: Move, opts: { check: boolean }): SoundKind {
  if (opts.check) return 'check';
  if (move.promotion) return 'promote';
  if (move.san.startsWith('O-O') || move.flags.includes('k') || move.flags.includes('q')) {
    return 'castle';
  }
  if (move.captured || move.flags.includes('c') || move.flags.includes('e')) {
    return 'capture';
  }
  return 'move';
}
