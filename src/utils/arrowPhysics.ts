export interface Vec2 {
  x: number;
  y: number;
}

export interface BowSceneLayout {
  width: number;
  height: number;
  bowPos: Vec2;
  heartPos: Vec2;
  heartRadius: number;
  bowRadius: number;
  maxPull: number;
  minPull: number;
  defaultAngle: number;
  isCompact: boolean;
}

export interface PullState {
  pullDistance: number;
  aimAngle: number;
  nockPos: Vec2;
  powerRatio: number;
  launchVelocity: Vec2;
}

export interface ArrowFlightState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  active: boolean;
}

/**
 * Computes responsive bow & heart coordinates for desktop, tablet, and mobile
 * portrait/landscape screens so the arrow shot always feels natural and balanced.
 */
export function computeBowLayout(width: number, height: number): BowSceneLayout {
  const safeW = Math.max(320, width);
  const safeH = Math.max(360, height);
  const isPortrait = safeH > safeW * 1.05;
  const isCompact = safeW < 768;

  if (isPortrait) {
    // Mobile portrait: Heart centered-upper, bow centered-lower-left for comfortable thumb drag
    const heartPos = {
      x: safeW * 0.56,
      y: safeH * 0.34,
    };
    const bowPos = {
      x: safeW * 0.3,
      y: safeH * 0.72,
    };
    const heartRadius = Math.max(46, Math.min(68, safeW * 0.145));
    const bowRadius = Math.max(46, Math.min(62, safeW * 0.135));
    const dx = heartPos.x - bowPos.x;
    const dy = heartPos.y - bowPos.y;
    return {
      width: safeW,
      height: safeH,
      bowPos,
      heartPos,
      heartRadius,
      bowRadius,
      maxPull: Math.max(85, Math.min(130, safeW * 0.28)),
      minPull: 18,
      defaultAngle: Math.atan2(dy, dx),
      isCompact,
    };
  }

  // Desktop / Tablet / Mobile Landscape: matches reference video proportions
  // Heart in upper-right, bow in lower-left
  const heartPos = {
    x: safeW * (safeW < 900 ? 0.68 : 0.66),
    y: safeH * (safeH < 520 ? 0.38 : 0.41),
  };
  const bowPos = {
    x: safeW * (safeW < 900 ? 0.24 : 0.27),
    y: safeH * (safeH < 520 ? 0.73 : 0.72),
  };
  const scaleRef = Math.min(safeW, safeH * 1.45);
  const heartRadius = Math.max(48, Math.min(82, scaleRef * 0.085));
  const bowRadius = Math.max(48, Math.min(72, scaleRef * 0.075));
  const dx = heartPos.x - bowPos.x;
  const dy = heartPos.y - bowPos.y;

  return {
    width: safeW,
    height: safeH,
    bowPos,
    heartPos,
    heartRadius,
    bowRadius,
    maxPull: Math.max(95, Math.min(145, scaleRef * 0.16)),
    minPull: 18,
    defaultAngle: Math.atan2(dy, dx),
    isCompact,
  };
}

/**
 * Computes bow draw state from a pointer drag position.
 * Pulling back from the bow anchor aims forward toward the opposite direction.
 * Includes gentle aim assist when the player pulls close to the heart's direction.
 */
export function computePullState(
  layout: BowSceneLayout,
  dragPoint: Vec2,
  gravity = 520
): PullState {
  const rawDx = layout.bowPos.x - dragPoint.x;
  const rawDy = layout.bowPos.y - dragPoint.y;
  const rawDist = Math.hypot(rawDx, rawDy);

  const clampedDist = Math.min(layout.maxPull, rawDist);
  const powerRatio = Math.max(
    0,
    Math.min(1, (clampedDist - layout.minPull) / (layout.maxPull - layout.minPull))
  );

  let aimAngle =
    rawDist > 6 ? Math.atan2(rawDy, rawDx) : layout.defaultAngle;

  // Subtle romantic aim magnetism: if aiming within ~16 degrees of ideal arc, blend slightly toward target
  const targetDx = layout.heartPos.x - layout.bowPos.x;
  const targetDy = layout.heartPos.y - layout.bowPos.y;
  const distToHeart = Math.hypot(targetDx, targetDy);
  const speed = computeLaunchSpeed(layout, powerRatio);
  const flightTime = distToHeart / Math.max(250, speed);
  const gravityCompensatedY = targetDy - 0.5 * gravity * flightTime * flightTime;
  const idealAngle = Math.atan2(gravityCompensatedY, targetDx);

  const angleDiff = normalizeAngle(idealAngle - aimAngle);
  if (Math.abs(angleDiff) < 0.28) {
    // Gentle 32% magnetism so aiming feels silky smooth on touchscreens without removing player control
    aimAngle = normalizeAngle(aimAngle + angleDiff * 0.32);
  }

  const drawBack = Math.max(14, clampedDist * 0.62);
  const nockPos = {
    x: layout.bowPos.x - Math.cos(aimAngle) * drawBack,
    y: layout.bowPos.y - Math.sin(aimAngle) * drawBack,
  };

  const launchVelocity = {
    x: Math.cos(aimAngle) * speed,
    y: Math.sin(aimAngle) * speed,
  };

  return {
    pullDistance: clampedDist,
    aimAngle,
    nockPos,
    powerRatio,
    launchVelocity,
  };
}

export function computeLaunchSpeed(layout: BowSceneLayout, powerRatio: number): number {
  const diag = Math.hypot(
    layout.heartPos.x - layout.bowPos.x,
    layout.heartPos.y - layout.bowPos.y
  );
  const baseSpeed = Math.max(580, diag * 1.65);
  return baseSpeed * (0.62 + powerRatio * 0.68);
}

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Predicts subtle aim trajectory points for user feedback while pulling the bow.
 */
export function predictTrajectory(
  startPos: Vec2,
  velocity: Vec2,
  gravity: number,
  steps = 12,
  stepDt = 0.045
): Vec2[] {
  const points: Vec2[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i * stepDt;
    points.push({
      x: startPos.x + velocity.x * t,
      y: startPos.y + velocity.y * t + 0.5 * gravity * t * t,
    });
  }
  return points;
}

/**
 * Advances arrow physics by dt seconds.
 */
export function stepArrowFlight(
  arrow: ArrowFlightState,
  dt: number,
  gravity = 520
): ArrowFlightState {
  if (!arrow.active) return arrow;
  const nextVx = arrow.vx;
  const nextVy = arrow.vy + gravity * dt;
  const nextX = arrow.x + arrow.vx * dt;
  const nextY = arrow.y + arrow.vy * dt + 0.5 * gravity * dt * dt;
  const angle = Math.atan2(nextVy, nextVx);
  return {
    x: nextX,
    y: nextY,
    vx: nextVx,
    vy: nextVy,
    angle,
    active: true,
  };
}

/**
 * Continuous segment-circle intersection so fast arrows never tunnel through the heart.
 */
export function checkHeartCollision(
  prevTip: Vec2,
  currTip: Vec2,
  heartCenter: Vec2,
  hitRadius: number
): boolean {
  const dx = currTip.x - prevTip.x;
  const dy = currTip.y - prevTip.y;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    return Math.hypot(currTip.x - heartCenter.x, currTip.y - heartCenter.y) <= hitRadius;
  }

  let t =
    ((heartCenter.x - prevTip.x) * dx + (heartCenter.y - prevTip.y) * dy) /
    lenSq;
  t = Math.max(0, Math.min(1, t));

  const closestX = prevTip.x + t * dx;
  const closestY = prevTip.y + t * dy;
  const dist = Math.hypot(closestX - heartCenter.x, closestY - heartCenter.y);
  return dist <= hitRadius;
}

export function isArrowOutOfBounds(
  pos: Vec2,
  width: number,
  height: number,
  margin = 140
): boolean {
  return (
    pos.x < -margin ||
    pos.x > width + margin ||
    pos.y < -margin ||
    pos.y > height + margin
  );
}
