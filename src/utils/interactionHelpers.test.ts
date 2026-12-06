import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANDLE_HOLD_DURATION_MS,
  SWIPE_THRESHOLD_PX,
  SmallCandleLitState,
  areAllSmallCandlesExtinguished,
  computeHoldProgress,
  computeTypewriterCount,
  evaluateSwipeDelta,
  extinguishSmallCandleAt,
  sanitizeTwoDigitInput,
  validateTwoDigitPassword,
} from './interactionHelpers';
import {
  secretLetterPassword,
  secretStoryPlaceholder,
} from '../config/birthdayConfig';

test('evaluateSwipeDelta ignores taps and small jitter, completes at threshold', () => {
  const tap = evaluateSwipeDelta(4);
  assert.equal(tap.completed, false);
  assert.ok(tap.progress < 0.1);

  const half = evaluateSwipeDelta(SWIPE_THRESHOLD_PX / 2);
  assert.equal(half.completed, false);
  assert.equal(half.progress, 0.5);

  const doneRight = evaluateSwipeDelta(SWIPE_THRESHOLD_PX);
  assert.equal(doneRight.completed, true);
  assert.equal(doneRight.progress, 1);

  const doneLeft = evaluateSwipeDelta(-SWIPE_THRESHOLD_PX - 10);
  assert.equal(doneLeft.completed, true);
});

test('computeHoldProgress never completes on quick tap and completes at 2s hold', () => {
  const quickTap = computeHoldProgress(180);
  assert.equal(quickTap.completed, false);
  assert.ok(quickTap.ratio < 0.15);

  const almost = computeHoldProgress(CANDLE_HOLD_DURATION_MS - 50);
  assert.equal(almost.completed, false);

  const full = computeHoldProgress(CANDLE_HOLD_DURATION_MS);
  assert.equal(full.completed, true);
  assert.equal(full.ratio, 1);
});

test('computeTypewriterCount advances gradually and caps at totalChars', () => {
  const start = computeTypewriterCount(0, 50, 40);
  assert.equal(start.count, 0);
  assert.equal(start.done, false);

  const mid = computeTypewriterCount(800, 50, 40);
  assert.equal(mid.count, 20);
  assert.equal(mid.done, false);

  const end = computeTypewriterCount(5000, 50, 40);
  assert.equal(end.count, 50);
  assert.equal(end.done, true);
});

test('sanitizeTwoDigitInput allows only numeric digits up to length 2', () => {
  assert.equal(sanitizeTwoDigitInput('a1b2c3'), '12');
  assert.equal(sanitizeTwoDigitInput('9876'), '98');
  assert.equal(sanitizeTwoDigitInput('hello'), '');
  assert.equal(sanitizeTwoDigitInput('07'), '07');
});

test('validateTwoDigitPassword enforces exact 2-digit match', () => {
  assert.deepEqual(validateTwoDigitPassword('7', '07'), {
    validFormat: false,
    matched: false,
  });
  assert.deepEqual(validateTwoDigitPassword('ab', '07'), {
    validFormat: false,
    matched: false,
  });
  assert.deepEqual(validateTwoDigitPassword('12', '07'), {
    validFormat: true,
    matched: false,
  });
  assert.deepEqual(validateTwoDigitPassword('07', '07'), {
    validFormat: true,
    matched: true,
  });
});

test('extinguishSmallCandleAt extinguishes only one candle per heart in any order and gates center candle', () => {
  let state: SmallCandleLitState = [true, true, true, true];
  assert.equal(areAllSmallCandlesExtinguished(state), false);

  // Pop heart 2 (3rd small candle)
  const r1 = extinguishSmallCandleAt(state, 2);
  assert.equal(r1.changed, true);
  state = r1.next;
  assert.deepEqual(state, [true, true, false, true]);
  assert.equal(areAllSmallCandlesExtinguished(state), false);

  // Re-popping heart 2 does nothing
  const rDup = extinguishSmallCandleAt(state, 2);
  assert.equal(rDup.changed, false);
  assert.deepEqual(rDup.next, [true, true, false, true]);

  // Pop remaining hearts 0, 3, 1
  state = extinguishSmallCandleAt(state, 0).next;
  state = extinguishSmallCandleAt(state, 3).next;
  assert.equal(areAllSmallCandlesExtinguished(state), false);
  state = extinguishSmallCandleAt(state, 1).next;
  assert.deepEqual(state, [false, false, false, false]);
  assert.equal(areAllSmallCandlesExtinguished(state), true);
});

test('secretStoryPlaceholder preserves exact Hinglish message paragraphs and new ending', () => {
  const parts = secretStoryPlaceholder
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  assert.equal(parts.length, 6);
  assert.equal(
    parts[0],
    'Asal me Massage Bohaat bara ho geya tha ... esiliye add nehi kiyaa.. or mere pass uthna time bhi nehi tha...'
  );
  assert.equal(
    parts[1],
    'ekbat eyaad raakh na.. na jane kiu ,, tumse ek alag taraka apnapan mehsoos hotahe .. esliye har saame, baat kaarna .. eya .. milnee kaabhi jaarurat nehi hoti..'
  );
  assert.equal(parts[2], '--something speacial!');
  assert.equal(parts[3], 'or akhribaat...');
  assert.equal(parts[4], 'Tumhe kabhi khona nehi chahta 🤍');
  assert.equal(
    parts[5],
    'Rab tumhe hamesha khush rakhe.. tumhare saare gunahon ko maaf farmaye.. aur tumhe hamesha Deen par qayam rehne ki taufeeq ata farmaye.'
  );
  assert.equal(
    secretStoryPlaceholder.includes('tumhe kabhi khona nehi chata'),
    false
  );
  assert.match(secretLetterPassword, /^\d{2}$/);
});
