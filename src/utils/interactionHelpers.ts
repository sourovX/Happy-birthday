/**
 * Pure interaction math for swipe-to-continue, 2-second press-and-hold candle blow,
 * and typewriter progression — decoupled for deterministic unit testing.
 */

export const SWIPE_THRESHOLD_PX = 64;
export const CANDLE_HOLD_DURATION_MS = 2000;

export function evaluateSwipeDelta(
  deltaX: number,
  threshold = SWIPE_THRESHOLD_PX
): { progress: number; completed: boolean } {
  const abs = Math.abs(deltaX);
  const progress = Math.max(0, Math.min(1, abs / threshold));
  return {
    progress,
    completed: abs >= threshold,
  };
}

export function computeHoldProgress(
  elapsedMs: number,
  durationMs = CANDLE_HOLD_DURATION_MS
): { ratio: number; completed: boolean } {
  if (elapsedMs <= 0) return { ratio: 0, completed: false };
  const ratio = Math.min(1, elapsedMs / durationMs);
  return {
    ratio,
    completed: elapsedMs >= durationMs,
  };
}

export function computeTypewriterCount(
  elapsedMs: number,
  totalChars: number,
  msPerChar = 42
): { count: number; done: boolean } {
  if (totalChars <= 0) return { count: 0, done: true };
  if (elapsedMs <= 0) return { count: 0, done: false };
  const count = Math.min(totalChars, Math.floor(elapsedMs / msPerChar));
  return {
    count,
    done: count >= totalChars,
  };
}

export function sanitizeTwoDigitInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 2);
}

export function validateTwoDigitPassword(
  entered: string,
  expected: string
): { validFormat: boolean; matched: boolean } {
  const validFormat = /^\d{2}$/.test(entered);
  if (!validFormat) {
    return { validFormat: false, matched: false };
  }
  return {
    validFormat: true,
    matched: entered === expected,
  };
}

export type SmallCandleLitState = [boolean, boolean, boolean, boolean];

export function extinguishSmallCandleAt(
  litStates: SmallCandleLitState,
  index: number
): { next: SmallCandleLitState; changed: boolean } {
  if (index < 0 || index > 3 || !litStates[index]) {
    return { next: litStates, changed: false };
  }
  const copy: SmallCandleLitState = [...litStates] as SmallCandleLitState;
  copy[index] = false;
  return { next: copy, changed: true };
}

export function areAllSmallCandlesExtinguished(
  litStates: SmallCandleLitState
): boolean {
  return litStates.every((isLit) => !isLit);
}
