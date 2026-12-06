import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateHeartTree,
  heartParametricPoint,
  isInsideHeartShape,
  easeOutCubic,
  easeOutBack,
} from './treeGenerator';

test('generateHeartTree creates trunk, multi-depth branches, and heart-shaped blossoms', () => {
  const desktopTree = generateHeartTree({ width: 1440, height: 900 });
  assert.ok(desktopTree.branches.length >= 20, 'Tree should have organic multi-level branches');
  assert.equal(desktopTree.branches[0].depth, 0, 'First branch should be the trunk');
  assert.ok(desktopTree.branches[0].y1 < desktopTree.branches[0].y0, 'Trunk grows upward');
  assert.ok(desktopTree.blossoms.length >= 240, 'Canopy should have lush blossoms');

  // Verify blossoms stay bounded around the heart center
  for (const b of desktopTree.blossoms) {
    const dx = Math.abs(b.x - desktopTree.heartCenterX);
    const dy = Math.abs(b.y - desktopTree.heartCenterY);
    assert.ok(dx < desktopTree.heartScale * 18);
    assert.ok(dy < desktopTree.heartScale * 19);
  }
});

test('heartParametricPoint and isInsideHeartShape match heart geometry', () => {
  const topDip = heartParametricPoint(0, 10);
  const bottomTip = heartParametricPoint(Math.PI, 10);
  assert.ok(topDip.y < bottomTip.y, 'Top dip should be above bottom tip in screen coordinates');
  assert.equal(isInsideHeartShape(0, 0), true);
  assert.equal(isInsideHeartShape(1.5, 1.5), false);
});

test('easing functions stay bounded and start at 0, end at 1', () => {
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutBack(0), 0);
  assert.ok(Math.abs(easeOutBack(1) - 1) < 1e-6);
});
