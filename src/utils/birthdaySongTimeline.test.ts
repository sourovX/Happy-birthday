import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPPY_BIRTHDAY_NOTES,
  HAPPY_BIRTHDAY_TOTAL_MS,
  buildHappyBirthdayPhrases,
  getSongTimelineSnapshot,
} from './birthdaySongTimeline';

test('buildHappyBirthdayPhrases builds 4 classic phrases including recipient name', () => {
  const phrases = buildHappyBirthdayPhrases('ROJONI');
  assert.equal(phrases.length, 4);
  assert.ok(phrases[0].text.includes('Happy Birthday to You'));
  assert.ok(phrases[1].text.includes('Happy Birthday to You'));
  assert.ok(phrases[2].text.includes('Dear ROJONI'));
  assert.ok(phrases[3].text.includes('Happy Birthday to You'));
});

test('HAPPY_BIRTHDAY_NOTES covers classic 25-note melody within total song duration', () => {
  assert.equal(HAPPY_BIRTHDAY_NOTES.length, 25);
  const lastNote = HAPPY_BIRTHDAY_NOTES[HAPPY_BIRTHDAY_NOTES.length - 1];
  assert.ok(lastNote.startMs + lastNote.durationMs <= HAPPY_BIRTHDAY_TOTAL_MS);
  for (let i = 1; i < HAPPY_BIRTHDAY_NOTES.length; i++) {
    assert.ok(
      HAPPY_BIRTHDAY_NOTES[i].startMs > HAPPY_BIRTHDAY_NOTES[i - 1].startMs
    );
  }
});

test('getSongTimelineSnapshot tracks idle, celebrating phrases, beat pulse, and finished state', () => {
  const idle = getSongTimelineSnapshot(-10);
  assert.equal(idle.phase, 'idle');

  const p0 = getSongTimelineSnapshot(400);
  assert.equal(p0.phase, 'celebrating');
  assert.equal(p0.activePhraseIndex, 0);
  assert.ok(p0.beatPulse >= 0 && p0.beatPulse <= 1);

  const p2 = getSongTimelineSnapshot(6100);
  assert.equal(p2.phase, 'celebrating');
  assert.equal(p2.activePhraseIndex, 2);

  const p3 = getSongTimelineSnapshot(9400);
  assert.equal(p3.phase, 'celebrating');
  assert.equal(p3.activePhraseIndex, 3);

  const done = getSongTimelineSnapshot(HAPPY_BIRTHDAY_TOTAL_MS);
  assert.equal(done.phase, 'finished');
  assert.equal(done.progress, 1);
});
