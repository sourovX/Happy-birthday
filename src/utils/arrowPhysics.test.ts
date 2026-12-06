import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBowLayout,
  computePullState,
  stepArrowFlight,
  checkHeartCollision,
  predictTrajectory,
  isArrowOutOfBounds,
} from './arrowPhysics';

test('computeBowLayout adapts cleanly to desktop and mobile portrait', () => {
  const desktop = computeBowLayout(1440, 900);
  assert.equal(desktop.isCompact, false);
  assert.ok(desktop.heartPos.x > desktop.bowPos.x);
  assert.ok(desktop.heartPos.y < desktop.bowPos.y);

  const mobile = computeBowLayout(390, 844);
  assert.equal(mobile.isCompact, true);
  assert.ok(mobile.heartPos.y < mobile.bowPos.y);
  assert.ok(mobile.heartPos.x > 0 && mobile.heartPos.x < 390);
});

test('pulling back from bow aims arrow forward toward the heart and reaches collision', () => {
  const layout = computeBowLayout(1440, 900);
  // Pull back in the direction opposite to the heart
  const dx = layout.heartPos.x - layout.bowPos.x;
  const dy = layout.heartPos.y - layout.bowPos.y;
  const dist = Math.hypot(dx, dy);
  const pullBackPoint = {
    x: layout.bowPos.x - (dx / dist) * 110,
    y: layout.bowPos.y - (dy / dist) * 110,
  };

  const pull = computePullState(layout, pullBackPoint);
  assert.ok(pull.powerRatio > 0.6);
  assert.ok(pull.launchVelocity.x > 0);
  assert.ok(pull.launchVelocity.y < 0);

  // Simulate arrow flight and verify it intersects the heart target
  let arrow = {
    x: pull.nockPos.x,
    y: pull.nockPos.y,
    vx: pull.launchVelocity.x,
    vy: pull.launchVelocity.y,
    angle: pull.aimAngle,
    active: true,
  };

  let hit = false;
  for (let i = 0; i < 120; i++) {
    const prev = { x: arrow.x, y: arrow.y };
    arrow = stepArrowFlight(arrow, 1 / 60, 520);
    if (checkHeartCollision(prev, { x: arrow.x, y: arrow.y }, layout.heartPos, layout.heartRadius)) {
      hit = true;
      break;
    }
  }
  assert.equal(hit, true, 'Aimed arrow should hit the glowing heart');
});

test('continuous segment check catches fast arrow passing through center', () => {
  const hit = checkHeartCollision(
    { x: 0, y: 100 },
    { x: 200, y: 100 },
    { x: 100, y: 105 },
    20
  );
  assert.equal(hit, true);

  const miss = checkHeartCollision(
    { x: 0, y: 0 },
    { x: 200, y: 0 },
    { x: 100, y: 80 },
    20
  );
  assert.equal(miss, false);
});

test('predictTrajectory and out-of-bounds detection behave consistently', () => {
  const pts = predictTrajectory({ x: 100, y: 500 }, { x: 400, y: -300 }, 500, 10, 0.05);
  assert.equal(pts.length, 10);
  assert.ok(pts[0].x > 100);
  assert.equal(isArrowOutOfBounds({ x: -200, y: 200 }, 1440, 900), true);
  assert.equal(isArrowOutOfBounds({ x: 500, y: 400 }, 1440, 900), false);
});
