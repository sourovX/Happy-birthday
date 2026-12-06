/**
 * Emotional Web Audio synthesizer for warm felt-piano/celesta background music,
 * expressive interaction sound effects, and the classic "Happy Birthday to You" finale song.
 * Uses zero external audio dependencies and fails silently if AudioContext is unavailable or muted.
 */

import { HAPPY_BIRTHDAY_NOTES } from './birthdaySongTimeline';

let sharedCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Shared warm master chain with soft low-pass + delicate ambient room delay
 * so felt-piano and celesta notes feel resonant and emotional.
 */
function getMasterBus(ctx: AudioContext): AudioNode {
  if (masterBus) return masterBus;

  const input = ctx.createGain();
  input.gain.value = 0.92;

  const toneFilter = ctx.createBiquadFilter();
  toneFilter.type = 'lowpass';
  toneFilter.frequency.value = 3400;
  toneFilter.Q.value = 0.5;

  const delay = ctx.createDelay(1.0);
  delay.delayTime.value = 0.24;

  const delayFeedback = ctx.createGain();
  delayFeedback.gain.value = 0.24;

  const wetGain = ctx.createGain();
  wetGain.gain.value = 0.22;

  const dryGain = ctx.createGain();
  dryGain.gain.value = 0.88;

  input.connect(toneFilter);
  toneFilter.connect(dryGain);
  dryGain.connect(ctx.destination);

  toneFilter.connect(delay);
  delay.connect(delayFeedback);
  delayFeedback.connect(delay);
  delay.connect(wetGain);
  wetGain.connect(ctx.destination);

  masterBus = input;
  return input;
}

/**
 * Plays a warm felt-piano + celesta dual-oscillator note.
 */
function triggerWarmNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  when: number,
  durationSec: number,
  peakGain: number,
  style: 'piano' | 'celesta' | 'pad' = 'piano'
): void {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  if (style === 'celesta') {
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 2, when);
  } else if (style === 'pad') {
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 1.003, when);
  } else {
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq, when);
  }

  const subGain = ctx.createGain();
  subGain.gain.value = style === 'celesta' ? 0.16 : style === 'pad' ? 0.4 : 0.65;

  const attack = style === 'pad' ? 0.18 : 0.018;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, peakGain), when + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);

  osc1.connect(gain);
  osc2.connect(subGain);
  subGain.connect(gain);
  gain.connect(dest);

  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + durationSec + 0.06);
  osc2.stop(when + durationSec + 0.06);
}

/**
 * Soft breath/wind swoosh for blowing out candles.
 */
function triggerSoftWindWhoosh(ctx: AudioContext, dest: AudioNode): void {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.45;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(620, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 0.42);
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.44);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(ctx.currentTime);
}

export function playSoftChime(
  kind: 'hit' | 'swipe' | 'celebrate' | 'open',
  enabled: boolean
): void {
  if (!enabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const dest = getMasterBus(ctx);
    const now = ctx.currentTime;

    if (kind === 'celebrate') {
      triggerSoftWindWhoosh(ctx, dest);
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      fanfare.forEach((freq, idx) => {
        triggerWarmNote(
          ctx,
          dest,
          freq,
          now + 0.14 + idx * 0.075,
          0.95,
          0.036,
          'celesta'
        );
      });
      return;
    }

    const notes =
      kind === 'hit'
        ? [349.23, 440.0, 523.25, 659.25, 880.0] // Warm Fmaj9 heart bloom
        : kind === 'swipe'
        ? [392.0, 493.88, 587.33, 783.99, 987.77] // Ascending Gmaj9 wish sweep
        : [349.23, 440.0, 523.25, 659.25]; // Gentle letter seal release

    notes.forEach((freq, idx) => {
      triggerWarmNote(
        ctx,
        dest,
        freq,
        now + idx * 0.068,
        0.85,
        kind === 'hit' ? 0.042 : 0.036,
        idx >= notes.length - 2 ? 'celesta' : 'piano'
      );
    });
  } catch {
    // Ignore audio errors silently
  }
}

let loopTimerId: number | null = null;
let loopStep = 0;

interface WaltzMeasure {
  bass: number;
  pad: number[];
  melody: [number, number, number];
}

// Tender emotional 3/4 waltz progression in F Major: Fmaj7 -> C/E -> Dm7 -> Bbmaj7 -> Gm7 -> Csus4 -> Fmaj7 -> C9
const EMOTIONAL_WALTZ: WaltzMeasure[] = [
  { bass: 174.61, pad: [261.63, 329.63, 440.0], melody: [523.25, 659.25, 587.33] },
  { bass: 164.81, pad: [261.63, 329.63, 392.0], melody: [523.25, 587.33, 659.25] },
  { bass: 146.83, pad: [220.0, 293.66, 349.23], melody: [698.46, 659.25, 587.33] },
  { bass: 116.54, pad: [233.08, 293.66, 349.23], melody: [523.25, 440.0, 523.25] },
  { bass: 196.0, pad: [233.08, 293.66, 349.23], melody: [587.33, 659.25, 698.46] },
  { bass: 130.81, pad: [261.63, 349.23, 392.0], melody: [659.25, 587.33, 523.25] },
  { bass: 174.61, pad: [220.0, 261.63, 329.63], melody: [440.0, 523.25, 659.25] },
  { bass: 130.81, pad: [233.08, 293.66, 392.0], melody: [587.33, 523.25, 440.0] },
];

export function startRomanticLoop(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return false;
    if (loopTimerId !== null) return true;
    const dest = getMasterBus(ctx);

    const scheduleBeat = () => {
      const activeCtx = getAudioCtx();
      if (!activeCtx) return;
      const now = activeCtx.currentTime;

      const measureIndex = Math.floor(loopStep / 3) % EMOTIONAL_WALTZ.length;
      const beatInMeasure = loopStep % 3;
      const measure = EMOTIONAL_WALTZ[measureIndex];
      loopStep += 1;

      if (beatInMeasure === 0) {
        // Warm bass & sustained pad chord on beat 1
        triggerWarmNote(activeCtx, dest, measure.bass, now, 1.75, 0.024, 'pad');
        measure.pad.forEach((f, idx) => {
          triggerWarmNote(
            activeCtx,
            dest,
            f,
            now + idx * 0.035,
            1.65,
            0.012,
            'pad'
          );
        });
      }

      // Expressive felt-piano melody note on every waltz beat
      const melFreq = measure.melody[beatInMeasure];
      triggerWarmNote(
        activeCtx,
        dest,
        melFreq,
        now,
        beatInMeasure === 2 ? 1.05 : 0.85,
        beatInMeasure === 0 ? 0.024 : 0.019,
        'celesta'
      );
    };

    scheduleBeat();
    loopTimerId = window.setInterval(scheduleBeat, 560);
    return true;
  } catch {
    return false;
  }
}

export function stopRomanticLoop(): void {
  if (loopTimerId !== null) {
    window.clearInterval(loopTimerId);
    loopTimerId = null;
  }
}

const finaleTimers: number[] = [];

export function stopHappyBirthdaySong(): void {
  while (finaleTimers.length > 0) {
    const id = finaleTimers.pop();
    if (id !== undefined) {
      window.clearTimeout(id);
    }
  }
}

/**
 * Plays the classic "Happy Birthday to You" melody with warm chords and celesta shimmer.
 * Returns cleanly and cleans up scheduled timers when stopped.
 */
export function startHappyBirthdaySong(enabled: boolean): void {
  stopHappyBirthdaySong();
  if (!enabled || typeof window === 'undefined') return;

  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const dest = getMasterBus(ctx);

    HAPPY_BIRTHDAY_NOTES.forEach((note, index) => {
      const id = window.setTimeout(() => {
        const activeCtx = getAudioCtx();
        if (!activeCtx) return;
        const now = activeCtx.currentTime;
        const durSec = Math.max(0.28, note.durationMs / 1000 + 0.16);

        // Singing melody voice (felt piano + celesta sparkle)
        triggerWarmNote(activeCtx, dest, note.freq, now, durSec, 0.052, 'piano');
        triggerWarmNote(
          activeCtx,
          dest,
          note.freq * 2,
          now,
          durSec * 0.85,
          0.014,
          'celesta'
        );

        // Warm harmonic accompaniment on key phrase accents
        if (note.chordFreqs) {
          note.chordFreqs.forEach((cf, ci) => {
            triggerWarmNote(
              activeCtx,
              dest,
              cf,
              now + ci * 0.018,
              index === HAPPY_BIRTHDAY_NOTES.length - 1 ? 1.8 : 1.1,
              0.018,
              'pad'
            );
          });
        }
      }, note.startMs);

      finaleTimers.push(id);
    });
  } catch {
    // Ignore audio errors silently
  }
}
