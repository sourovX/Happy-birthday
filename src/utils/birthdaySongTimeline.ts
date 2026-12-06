/**
 * Pure note timing, lyric phrasing, and synchronized beat state for the
 * classic "Happy Birthday to You" finale song.
 * Decoupled for deterministic unit testing.
 */

export interface SongNoteEvent {
  /** Start time in milliseconds from the beginning of the song */
  startMs: number;
  /** Duration of the note in milliseconds */
  durationMs: number;
  /** Melody frequency in Hz */
  freq: number;
  /** Optional warm harmony chord frequencies played on phrase downbeats */
  chordFreqs?: number[];
  /** Phrase index (0..3) that this note belongs to */
  phraseIndex: number;
}

export interface SongPhrase {
  index: number;
  text: string;
  startMs: number;
  endMs: number;
}

export const HAPPY_BIRTHDAY_TOTAL_MS = 11400;
export const SONG_BEAT_MS = 500; // ~120 BPM crisp celebratory 3/4 waltz pulse

export function buildHappyBirthdayPhrases(recipientName: string): SongPhrase[] {
  const safeName = recipientName.trim() || 'You';
  return [
    { index: 0, text: 'Happy Birthday to You,', startMs: 0, endMs: 2650 },
    { index: 1, text: 'Happy Birthday to You,', startMs: 2650, endMs: 5300 },
    {
      index: 2,
      text: `Happy Birthday, Dear ${safeName},`,
      startMs: 5300,
      endMs: 8300,
    },
    { index: 3, text: 'Happy Birthday to You! ♡', startMs: 8300, endMs: 11400 },
  ];
}

/**
 * Classic "Happy Birthday to You" melody in F Major:
 * Phrase 1: C4 C4 D4 C4 F4 E4
 * Phrase 2: C4 C4 D4 C4 G4 F4
 * Phrase 3: C4 C4 C5 A4 F4 E4 D4
 * Phrase 4: Bb4 Bb4 A4 F4 G4 F4
 */
export const HAPPY_BIRTHDAY_NOTES: SongNoteEvent[] = [
  // Phrase 1: "Happy Birthday to You,"
  { startMs: 0, durationMs: 260, freq: 261.63, phraseIndex: 0 },
  { startMs: 280, durationMs: 240, freq: 261.63, phraseIndex: 0 },
  {
    startMs: 540,
    durationMs: 480,
    freq: 293.66,
    chordFreqs: [174.61, 220.0, 261.63], // F major
    phraseIndex: 0,
  },
  { startMs: 1040, durationMs: 480, freq: 261.63, phraseIndex: 0 },
  { startMs: 1540, durationMs: 480, freq: 349.23, phraseIndex: 0 },
  {
    startMs: 2040,
    durationMs: 580,
    freq: 329.63,
    chordFreqs: [196.0, 261.63, 329.63], // C/G
    phraseIndex: 0,
  },

  // Phrase 2: "Happy Birthday to You,"
  { startMs: 2650, durationMs: 260, freq: 261.63, phraseIndex: 1 },
  { startMs: 2930, durationMs: 240, freq: 261.63, phraseIndex: 1 },
  {
    startMs: 3190,
    durationMs: 480,
    freq: 293.66,
    chordFreqs: [196.0, 246.94, 293.66], // C7/G color
    phraseIndex: 1,
  },
  { startMs: 3690, durationMs: 480, freq: 261.63, phraseIndex: 1 },
  { startMs: 4190, durationMs: 480, freq: 392.0, phraseIndex: 1 },
  {
    startMs: 4690,
    durationMs: 580,
    freq: 349.23,
    chordFreqs: [174.61, 220.0, 261.63], // F major
    phraseIndex: 1,
  },

  // Phrase 3: "Happy Birthday, Dear ROJONI,"
  { startMs: 5300, durationMs: 260, freq: 261.63, phraseIndex: 2 },
  { startMs: 5580, durationMs: 240, freq: 261.63, phraseIndex: 2 },
  {
    startMs: 5840,
    durationMs: 480,
    freq: 523.25,
    chordFreqs: [174.61, 220.0, 349.23], // Fmaj octave
    phraseIndex: 2,
  },
  { startMs: 6340, durationMs: 480, freq: 440.0, phraseIndex: 2 },
  { startMs: 6840, durationMs: 460, freq: 349.23, phraseIndex: 2 },
  {
    startMs: 7320,
    durationMs: 460,
    freq: 329.63,
    chordFreqs: [233.08, 293.66, 349.23], // Bb major
    phraseIndex: 2,
  },
  { startMs: 7800, durationMs: 480, freq: 293.66, phraseIndex: 2 },

  // Phrase 4: "Happy Birthday to You! ♡"
  { startMs: 8300, durationMs: 260, freq: 466.16, phraseIndex: 3 },
  { startMs: 8580, durationMs: 240, freq: 466.16, phraseIndex: 3 },
  {
    startMs: 8840,
    durationMs: 480,
    freq: 440.0,
    chordFreqs: [174.61, 220.0, 261.63], // F major
    phraseIndex: 3,
  },
  { startMs: 9340, durationMs: 480, freq: 349.23, phraseIndex: 3 },
  {
    startMs: 9840,
    durationMs: 480,
    freq: 392.0,
    chordFreqs: [196.0, 261.63, 329.63], // C7 resolve
    phraseIndex: 3,
  },
  {
    startMs: 10340,
    durationMs: 980,
    freq: 349.23,
    chordFreqs: [174.61, 220.0, 261.63, 349.23], // Grand warm F major finale
    phraseIndex: 3,
  },
];

export type FinaleCelebrationPhase = 'idle' | 'celebrating' | 'finished';

export interface SongTimelineSnapshot {
  phase: FinaleCelebrationPhase;
  activePhraseIndex: number;
  beatIndex: number;
  beatPulse: number;
  progress: number;
}

export function getSongTimelineSnapshot(
  elapsedMs: number,
  totalMs = HAPPY_BIRTHDAY_TOTAL_MS,
  beatMs = SONG_BEAT_MS
): SongTimelineSnapshot {
  if (elapsedMs < 0) {
    return {
      phase: 'idle',
      activePhraseIndex: 0,
      beatIndex: 0,
      beatPulse: 0,
      progress: 0,
    };
  }

  if (elapsedMs >= totalMs) {
    return {
      phase: 'finished',
      activePhraseIndex: 3,
      beatIndex: Math.floor(totalMs / beatMs),
      beatPulse: 0,
      progress: 1,
    };
  }

  let activePhraseIndex = 0;
  if (elapsedMs >= 8300) {
    activePhraseIndex = 3;
  } else if (elapsedMs >= 5300) {
    activePhraseIndex = 2;
  } else if (elapsedMs >= 2650) {
    activePhraseIndex = 1;
  }

  const beatFloat = elapsedMs / beatMs;
  const beatIndex = Math.floor(beatFloat);
  const beatFraction = beatFloat - beatIndex;
  // Smooth bounce curve peaking shortly after each beat downstroke
  const beatPulse = Math.sin(beatFraction * Math.PI);

  return {
    phase: 'celebrating',
    activePhraseIndex,
    beatIndex,
    beatPulse,
    progress: Math.min(1, elapsedMs / totalMs),
  };
}
