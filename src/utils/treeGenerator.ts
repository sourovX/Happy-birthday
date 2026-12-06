export interface TreeBranch {
  id: number;
  depth: number;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  widthStart: number;
  widthEnd: number;
  delay: number;
  duration: number;
}

export interface HeartBlossom {
  id: number;
  x: number;
  y: number;
  size: number;
  rotation: number;
  paletteIndex: number;
  layer: number;
  delay: number;
  duration: number;
}

export interface HeartTreeData {
  baseX: number;
  baseY: number;
  heartCenterX: number;
  heartCenterY: number;
  heartScale: number;
  branches: TreeBranch[];
  blossoms: HeartBlossom[];
}

export interface TreeLayoutParams {
  width: number;
  height: number;
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Parametric heart curve centered at (0, 0).
 * Range roughly x in [-16, 16], y in [-17, 13] (pointing downward in screen coords).
 */
export function heartParametricPoint(t: number, scale: number): { x: number; y: number } {
  const sinT = Math.sin(t);
  const cosT = Math.cos(t);
  const x = 16 * sinT * sinT * sinT * scale;
  const y =
    -(13 * cosT - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) *
    scale;
  return { x, y };
}

/**
 * Tests whether a normalized point (nx, ny) lies inside the heart implicit curve:
 * (x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0 (with y flipped for screen coords).
 */
export function isInsideHeartShape(nx: number, ny: number): boolean {
  const y = -ny;
  const a = nx * nx + y * y - 1;
  return a * a * a - nx * nx * y * y * y <= 0;
}

/**
 * Computes responsive placement for the heart-shaped flower tree.
 * On desktop: positioned cleanly on the right half so the left side holds
 * the calligraphic birthday greeting (matching the reference video).
 * On mobile portrait: positioned centered-upper so the greeting and CTA sit below.
 */
export function computeTreeLayout(width: number, height: number): {
  baseX: number;
  baseY: number;
  heartCenterX: number;
  heartCenterY: number;
  heartScale: number;
} {
  const safeW = Math.max(320, width);
  const safeH = Math.max(420, height);
  const isPortrait = safeH > safeW * 1.05;

  if (isPortrait) {
    const heartScale = Math.max(5.8, Math.min(9.5, safeW / 44));
    const heartCenterX = safeW * 0.5;
    const heartCenterY = safeH * 0.31;
    const baseX = heartCenterX;
    const baseY = safeH * 0.62;
    return { baseX, baseY, heartCenterX, heartCenterY, heartScale };
  }

  const heartScale = Math.max(7.2, Math.min(13.8, Math.min(safeW * 0.0096, safeH * 0.0155)));
  const heartCenterX = safeW * (safeW < 1024 ? 0.66 : 0.68);
  const heartCenterY = safeH * 0.41;
  const baseX = heartCenterX;
  const baseY = safeH * 0.94;
  return { baseX, baseY, heartCenterX, heartCenterY, heartScale };
}

/**
 * Deterministically builds the trunk, organic curved branches, and heart-shaped
 * blossom canopy so animations play smoothly at 60fps.
 */
export function generateHeartTree(
  layout: TreeLayoutParams,
  seed = 20260412
): HeartTreeData {
  const rng = createRng(seed);
  const { baseX, baseY, heartCenterX, heartCenterY, heartScale } =
    computeTreeLayout(layout.width, layout.height);

  const branches: TreeBranch[] = [];
  let branchId = 0;

  const trunkTopX = heartCenterX + (rng() - 0.5) * heartScale * 0.4;
  const trunkTopY = heartCenterY + heartScale * 7.8;
  const trunkWidth = Math.max(13, heartScale * 1.9);

  // Depth 0: Main trunk growing from ground upward
  branches.push({
    id: branchId++,
    depth: 0,
    x0: baseX,
    y0: baseY,
    cx: baseX + heartScale * 0.7,
    cy: (baseY + trunkTopY) * 0.5,
    x1: trunkTopX,
    y1: trunkTopY,
    widthStart: trunkWidth,
    widthEnd: trunkWidth * 0.52,
    delay: 0,
    duration: 1050,
  });

  // Helper to add curved organic branch segments reaching into the heart crown
  function addBranch(
    depth: number,
    x0: number,
    y0: number,
    angle: number,
    length: number,
    widthStart: number,
    delay: number
  ) {
    const x1 = x0 + Math.cos(angle) * length;
    const y1 = y0 + Math.sin(angle) * length;
    const bend = (rng() - 0.5) * length * 0.3;
    const perp = angle + Math.PI / 2;
    const cx = (x0 + x1) * 0.5 + Math.cos(perp) * bend;
    const cy = (y0 + y1) * 0.5 + Math.sin(perp) * bend;
    const widthEnd = Math.max(1.3, widthStart * 0.54);
    const duration = 500 + depth * 80;

    branches.push({
      id: branchId++,
      depth,
      x0,
      y0,
      cx,
      cy,
      x1,
      y1,
      widthStart,
      widthEnd,
      delay,
      duration,
    });

    if (depth < 3) {
      const spread = depth === 1 ? 0.42 : 0.36;
      for (let i = 0; i < 2; i++) {
        const sign = i === 0 ? -1 : 1;
        const childAngle =
          angle + sign * (spread + rng() * 0.14) - (depth === 1 ? 0.04 : 0);
        const childLen = length * (0.64 + rng() * 0.12);
        addBranch(
          depth + 1,
          x1,
          y1,
          childAngle,
          childLen,
          widthEnd,
          delay + duration * 0.56 + i * 65
        );
      }
    }
  }

  // Symmetrical main limbs fanning out to form the heart crown
  const limbAngles = [
    -Math.PI / 2 - 0.58,
    -Math.PI / 2 - 0.18,
    -Math.PI / 2 + 0.18,
    -Math.PI / 2 + 0.58,
  ];
  const limbLengths = [
    heartScale * 9.4,
    heartScale * 8.1,
    heartScale * 8.1,
    heartScale * 9.4,
  ];

  limbAngles.forEach((ang, idx) => {
    addBranch(
      1,
      trunkTopX,
      trunkTopY + heartScale * 0.4,
      ang,
      limbLengths[idx],
      trunkWidth * 0.46,
      780 + idx * 80
    );
  });

  // Generate lush, dense heart-shaped blossom canopy (~440 overlapping heart blossoms)
  const blossoms: HeartBlossom[] = [];
  const targetCount = layout.width < 768 ? 380 : 450;
  const boundaryCount = Math.floor(targetCount * 0.36);

  // 1. Crisp outer heart contour
  for (let i = 0; i < boundaryCount; i++) {
    const t = (i / boundaryCount) * Math.PI * 2 + (rng() - 0.5) * 0.08;
    const radialJitter = 0.85 + rng() * 0.15;
    const pt = heartParametricPoint(t, heartScale * radialJitter);
    const bx = heartCenterX + pt.x;
    const by = heartCenterY + pt.y - heartScale * 0.7;

    if (by > trunkTopY + heartScale * 6.5) continue;

    const distNorm = Math.min(
      1,
      Math.hypot(bx - trunkTopX, by - (heartCenterY + heartScale * 0.8)) /
        (heartScale * 19)
    );
    const sizeBase = Math.max(9.5, heartScale * 1.48);
    blossoms.push({
      id: blossoms.length,
      x: bx,
      y: by,
      size: sizeBase * (0.72 + rng() * 0.72),
      rotation: (rng() - 0.5) * 0.8,
      paletteIndex: Math.floor(rng() * 6),
      layer: Math.floor(rng() * 3),
      delay: 1800 + distNorm * 1550 + rng() * 600,
      duration: 480 + rng() * 260,
    });
  }

  // 2. Rich interior canopy fill
  let attempts = 0;
  while (blossoms.length < targetCount && attempts < 7000) {
    attempts++;
    const nx = (rng() * 2 - 1) * 1.22;
    const ny = (rng() * 2 - 1) * 1.22;
    if (!isInsideHeartShape(nx, ny)) continue;

    const bx = heartCenterX + nx * heartScale * 14.2;
    const by = heartCenterY + ny * heartScale * 13.2 - heartScale * 1.8;

    // Keep blossoms cleanly off the lower trunk shaft below the crown
    if (
      by > trunkTopY + heartScale * 5.2 ||
      (by > trunkTopY + heartScale * 1.4 && Math.abs(bx - trunkTopX) < heartScale * 1.5)
    ) {
      continue;
    }

    const distNorm = Math.min(
      1,
      Math.hypot(bx - trunkTopX, by - (heartCenterY + heartScale * 0.8)) /
        (heartScale * 19)
    );
    const sizeBase = Math.max(9.5, heartScale * 1.48);
    blossoms.push({
      id: blossoms.length,
      x: bx,
      y: by,
      size: sizeBase * (0.72 + rng() * 0.72),
      rotation: (rng() - 0.5) * 0.8,
      paletteIndex: Math.floor(rng() * 6),
      layer: Math.floor(rng() * 3),
      delay: 1800 + distNorm * 1550 + rng() * 600,
      duration: 480 + rng() * 260,
    });
  }

  blossoms.sort((a, b) => a.layer - b.layer || a.delay - b.delay);

  return {
    baseX,
    baseY,
    heartCenterX,
    heartCenterY,
    heartScale,
    branches,
    blossoms,
  };
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Spring-like bloom curve so heart blossoms pop gently and settle.
 */
export function easeOutBack(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
