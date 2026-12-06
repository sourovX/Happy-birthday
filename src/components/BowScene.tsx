import { useEffect, useRef, useState } from 'react';
import {
  ArrowFlightState,
  BowSceneLayout,
  PullState,
  Vec2,
  checkHeartCollision,
  computeBowLayout,
  computePullState,
  isArrowOutOfBounds,
  predictTrajectory,
  stepArrowFlight,
} from '../utils/arrowPhysics';
import { playSoftChime } from '../utils/soundEffects';

interface BowSceneProps {
  onFirstInteraction: () => void;
  onHeartHit: () => void;
  soundEnabled?: boolean;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  isHeart: boolean;
  rotation: number;
  vRot: number;
}

function drawHeartPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  // Classic plump, balanced Valentine heart centered vertically around (x, y + size*0.45)
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.24);
  ctx.bezierCurveTo(
    x - size * 0.08,
    y - size * 0.22,
    x - size * 0.92,
    y - size * 0.22,
    x - size * 0.92,
    y + size * 0.34
  );
  ctx.bezierCurveTo(
    x - size * 0.92,
    y + size * 0.78,
    x - size * 0.38,
    y + size * 1.05,
    x,
    y + size * 1.32
  );
  ctx.bezierCurveTo(
    x + size * 0.38,
    y + size * 1.05,
    x + size * 0.92,
    y + size * 0.78,
    x + size * 0.92,
    y + size * 0.34
  );
  ctx.bezierCurveTo(
    x + size * 0.92,
    y - size * 0.22,
    x + size * 0.08,
    y - size * 0.22,
    x,
    y + size * 0.24
  );
  ctx.closePath();
}

export function BowScene({
  onFirstInteraction,
  onHeartHit,
  soundEnabled = false,
}: BowSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<BowSceneLayout>(computeBowLayout(1280, 720));
  const isDraggingRef = useRef(false);
  const pullRef = useRef<PullState | null>(null);
  const arrowRef = useRef<ArrowFlightState>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: -0.5,
    active: false,
  });
  const embeddedRef = useRef<{
    hit: boolean;
    angle: number;
    offsetX: number;
    offsetY: number;
    hitTime: number;
  } | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const hitTriggeredRef = useRef(false);
  const onHeartHitRef = useRef(onHeartHit);
  onHeartHitRef.current = onHeartHit;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [hintText, setHintText] = useState('PULL & RELEASE');
  const [hasShotOnce, setHasShotOnce] = useState(false);

  // Helper to spawn glowing pink petal & spark bursts
  const spawnBurst = (cx: number, cy: number, count: number, speedScale = 1) => {
    const colors = ['#ff6b9d', '#ff9ebb', '#e0245e', '#ffd1df', '#f4a261'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (55 + Math.random() * 195) * speedScale;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3 + Math.random() * 5,
        alpha: 1,
        color: colors[i % colors.length],
        isHeart: i % 3 === 0,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 4,
      });
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let heartAuraCache: HTMLCanvasElement | null = null;
    let cachedAuraRadius = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layoutRef.current = computeBowLayout(w, h);

      // Pre-render glowing heart radial aura sprite once per resize
      const r = layoutRef.current.heartRadius;
      cachedAuraRadius = r * 2.65;
      const size = Math.ceil(cachedAuraRadius * 2);
      heartAuraCache = document.createElement('canvas');
      heartAuraCache.width = Math.ceil(size * dpr);
      heartAuraCache.height = Math.ceil(size * dpr);
      const actx = heartAuraCache.getContext('2d');
      if (actx) {
        actx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const aura = actx.createRadialGradient(
          cachedAuraRadius,
          cachedAuraRadius,
          r * 0.2,
          cachedAuraRadius,
          cachedAuraRadius,
          cachedAuraRadius
        );
        aura.addColorStop(0, 'rgba(232, 68, 122, 0.42)');
        aura.addColorStop(0.45, 'rgba(244, 130, 168, 0.18)');
        aura.addColorStop(1, 'rgba(244, 130, 168, 0)');
        actx.fillStyle = aura;
        actx.beginPath();
        actx.arc(cachedAuraRadius, cachedAuraRadius, cachedAuraRadius, 0, Math.PI * 2);
        actx.fill();
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();

    const drawArrow = (
      x: number,
      y: number,
      angle: number,
      length: number,
      alpha = 1
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Warm rose-gold shaft
      const grad = ctx.createLinearGradient(-length * 0.65, 0, length * 0.35, 0);
      grad.addColorStop(0, '#c88c65');
      grad.addColorStop(0.6, '#e7b98f');
      grad.addColorStop(1, '#9e544c');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-length * 0.65, 0);
      ctx.lineTo(length * 0.36, 0);
      ctx.stroke();

      // Pink heart-shaped feather fletching at the tail (matching reference video 00:00)
      ctx.fillStyle = '#e84a7f';
      ctx.beginPath();
      ctx.moveTo(-length * 0.68, 0);
      ctx.bezierCurveTo(-length * 0.82, -10, -length * 0.56, -12, -length * 0.54, -2);
      ctx.lineTo(-length * 0.54, 2);
      ctx.bezierCurveTo(-length * 0.56, 12, -length * 0.82, 10, -length * 0.68, 0);
      ctx.fill();

      // Sleek rose-crimson arrowhead tip
      ctx.fillStyle = '#5c182c';
      ctx.beginPath();
      ctx.moveTo(length * 0.45, 0);
      ctx.lineTo(length * 0.25, -5.2);
      ctx.lineTo(length * 0.29, 0);
      ctx.lineTo(length * 0.25, 5.2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawBow = (
      layout: BowSceneLayout,
      aimAngle: number,
      pullRatio: number,
      nockPos: Vec2,
      hasNockedArrow: boolean
    ) => {
      const { bowPos, bowRadius } = layout;
      const limbSpread = bowRadius * 1.14;
      const flex = pullRatio * 10;

      ctx.save();
      ctx.translate(bowPos.x, bowPos.y);
      ctx.rotate(aimAngle);

      // Top and bottom limb tips (flex slightly backward when pulled)
      const topTip = { x: -14 - flex, y: -limbSpread };
      const botTip = { x: -14 - flex, y: limbSpread };

      // Bowstring connecting tips to nock in local coordinates
      const localNockX = hasNockedArrow
        ? (nockPos.x - bowPos.x) * Math.cos(-aimAngle) -
          (nockPos.y - bowPos.y) * Math.sin(-aimAngle)
        : -14;
      const localNockY = hasNockedArrow
        ? (nockPos.x - bowPos.x) * Math.sin(-aimAngle) +
          (nockPos.y - bowPos.y) * Math.cos(-aimAngle)
        : 0;

      ctx.strokeStyle = 'rgba(72, 42, 48, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(topTip.x, topTip.y);
      ctx.lineTo(localNockX, localNockY);
      ctx.lineTo(botTip.x, botTip.y);
      ctx.stroke();

      // Curved mahogany recurve bow limbs
      const woodGrad = ctx.createLinearGradient(0, -limbSpread, 16, limbSpread);
      woodGrad.addColorStop(0, '#2b151a');
      woodGrad.addColorStop(0.5, '#592c37');
      woodGrad.addColorStop(1, '#261116');

      ctx.strokeStyle = woodGrad;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(topTip.x, topTip.y);
      ctx.bezierCurveTo(
        20,
        -limbSpread * 0.58,
        18,
        -limbSpread * 0.2,
        12,
        0
      );
      ctx.bezierCurveTo(
        18,
        limbSpread * 0.2,
        20,
        limbSpread * 0.58,
        botTip.x,
        botTip.y
      );
      ctx.stroke();

      // Subtle rose-gold grip wrap
      ctx.strokeStyle = '#c88c65';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(13, -7);
      ctx.lineTo(13, 7);
      ctx.stroke();

      ctx.restore();
    };

    const drawGlowingHeart = (
      cx: number,
      cy: number,
      radius: number,
      now: number,
      hitInfo: typeof embeddedRef.current
    ) => {
      const pulse = hitInfo
        ? 1 + Math.sin((now - hitInfo.hitTime) * 0.025) * 0.09
        : 1 + Math.sin(now * 0.0024) * 0.032;
      const floatY = hitInfo ? 0 : Math.sin(now * 0.002) * 5;
      const r = radius * pulse;

      // Soft ambient pink radial aura behind the heart (cached offscreen sprite)
      if (heartAuraCache && cachedAuraRadius > 0) {
        const auraDrawR = cachedAuraRadius * pulse;
        ctx.drawImage(
          heartAuraCache,
          cx - auraDrawR,
          cy + floatY - auraDrawR,
          auraDrawR * 2,
          auraDrawR * 2
        );
      }

      // Soft drop shadow layer beneath heart
      ctx.save();
      ctx.translate(cx, cy + floatY - r * 0.52 + 6);
      drawHeartPath(ctx, 0, 0, r * 1.15);
      ctx.fillStyle = 'rgba(156, 14, 62, 0.16)';
      ctx.fill();
      ctx.restore();

      // 3D glossy pink heart shape
      ctx.save();
      ctx.translate(cx, cy + floatY - r * 0.58);
      drawHeartPath(ctx, 0, 0, r * 1.12);

      const hGrad = ctx.createRadialGradient(
        -r * 0.28,
        r * 0.25,
        r * 0.06,
        0,
        r * 0.48,
        r * 1.25
      );
      hGrad.addColorStop(0, '#f2c1d1');
      hGrad.addColorStop(0.28, '#d47190');
      hGrad.addColorStop(0.7, '#ae4766');
      hGrad.addColorStop(1, '#7c2842');
      ctx.fillStyle = hGrad;
      ctx.fill();

      // Specular inner rim highlight
      ctx.fillStyle = 'rgba(255, 232, 240, 0.44)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, r * 0.3, r * 0.18, r * 0.1, -0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const layout = layoutRef.current;
      const { width, height } = layout;

      ctx.clearRect(0, 0, width, height);

      // Update flying arrow physics
      if (arrowRef.current.active) {
        const prevTip = {
          x: arrowRef.current.x + Math.cos(arrowRef.current.angle) * 24,
          y: arrowRef.current.y + Math.sin(arrowRef.current.angle) * 24,
        };
        arrowRef.current = stepArrowFlight(arrowRef.current, dt, 520);
        const currTip = {
          x: arrowRef.current.x + Math.cos(arrowRef.current.angle) * 24,
          y: arrowRef.current.y + Math.sin(arrowRef.current.angle) * 24,
        };

        // Trail spark behind arrow
        if (Math.random() < 0.7) {
          particlesRef.current.push({
            x: arrowRef.current.x - Math.cos(arrowRef.current.angle) * 20,
            y: arrowRef.current.y - Math.sin(arrowRef.current.angle) * 20,
            vx: (Math.random() - 0.5) * 30,
            vy: (Math.random() - 0.5) * 30,
            size: 2.2 + Math.random() * 2.2,
            alpha: 0.75,
            color: '#f472a0',
            isHeart: false,
            rotation: 0,
            vRot: 0,
          });
        }

        // Check continuous collision with heart center
        if (
          checkHeartCollision(
            prevTip,
            currTip,
            layout.heartPos,
            layout.heartRadius * 0.92
          )
        ) {
          arrowRef.current.active = false;
          embeddedRef.current = {
            hit: true,
            angle: arrowRef.current.angle,
            offsetX: -Math.cos(arrowRef.current.angle) * (layout.heartRadius * 0.35),
            offsetY: -Math.sin(arrowRef.current.angle) * (layout.heartRadius * 0.35),
            hitTime: now,
          };
          spawnBurst(layout.heartPos.x, layout.heartPos.y, 34, 1.2);
          playSoftChime('hit', soundEnabledRef.current);
          setHintText('♡');

          if (!hitTriggeredRef.current) {
            hitTriggeredRef.current = true;
            window.setTimeout(() => {
              onHeartHitRef.current();
            }, 1200);
          }
        } else if (isArrowOutOfBounds(arrowRef.current, width, height)) {
          arrowRef.current.active = false;
          setHintText('Almost! Pull back & aim for the heart ♡');
        }
      }

      // Draw glowing target heart
      drawGlowingHeart(
        layout.heartPos.x,
        layout.heartPos.y,
        layout.heartRadius,
        now,
        embeddedRef.current
      );

      // Draw magical impact shockwave rings + embedded arrow in the heart
      if (embeddedRef.current) {
        const sinceHit = now - embeddedRef.current.hitTime;
        if (sinceHit < 650) {
          const ringT = sinceHit / 650;
          const ringR = layout.heartRadius * (0.85 + ringT * 2.4);
          ctx.save();
          ctx.globalAlpha = (1 - ringT) * 0.72;
          ctx.strokeStyle = '#ff6b9d';
          ctx.lineWidth = Math.max(1, 4.5 * (1 - ringT));
          ctx.beginPath();
          ctx.arc(layout.heartPos.x, layout.heartPos.y, ringR, 0, Math.PI * 2);
          ctx.stroke();

          if (sinceHit > 90) {
            const innerT = (sinceHit - 90) / 560;
            ctx.globalAlpha = (1 - innerT) * 0.52;
            ctx.strokeStyle = '#ffd1df';
            ctx.lineWidth = Math.max(0.8, 2.5 * (1 - innerT));
            ctx.beginPath();
            ctx.arc(
              layout.heartPos.x,
              layout.heartPos.y,
              layout.heartRadius * (0.65 + innerT * 1.95),
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }
          ctx.restore();
        }

        drawArrow(
          layout.heartPos.x + embeddedRef.current.offsetX,
          layout.heartPos.y + embeddedRef.current.offsetY,
          embeddedRef.current.angle,
          68,
          1
        );
      }

      // Draw aim trajectory preview dots while pulling
      if (isDraggingRef.current && pullRef.current && pullRef.current.pullDistance > 14) {
        const pts = predictTrajectory(
          pullRef.current.nockPos,
          pullRef.current.launchVelocity,
          520,
          10,
          0.048
        );
        pts.forEach((pt, idx) => {
          const dotAlpha = Math.max(0.08, 0.5 - idx * 0.045);
          ctx.fillStyle = `rgba(196, 30, 86, ${dotAlpha})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(1.5, 3.3 - idx * 0.18), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Draw bow + nocked arrow
      const activePull = pullRef.current;
      const bowAngle = activePull ? activePull.aimAngle : layout.defaultAngle;
      const bowRatio = activePull ? activePull.powerRatio : 0;
      const idleNock = {
        x: layout.bowPos.x - Math.cos(bowAngle) * 14,
        y: layout.bowPos.y - Math.sin(bowAngle) * 14,
      };
      const showNockedArrow = !arrowRef.current.active && !embeddedRef.current;
      const arrowPos = activePull ? activePull.nockPos : idleNock;

      drawBow(layout, bowAngle, bowRatio, arrowPos, showNockedArrow);

      if (showNockedArrow) {
        const arrowLen = layout.isCompact ? 58 : 68;
        drawArrow(
          arrowPos.x + Math.cos(bowAngle) * 24,
          arrowPos.y + Math.sin(bowAngle) * 24,
          bowAngle,
          arrowLen,
          1
        );
      }

      // Draw flying arrow
      if (arrowRef.current.active) {
        drawArrow(
          arrowRef.current.x,
          arrowRef.current.y,
          arrowRef.current.angle,
          layout.isCompact ? 58 : 68,
          1
        );
      }

      // Draw & update burst particles
      const alive: BurstParticle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.rotation += p.vRot * dt;
        p.alpha -= dt * 1.15;
        if (p.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.isHeart) {
            drawHeartPath(ctx, 0, -p.size * 0.5, p.size);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          alive.push(p);
        }
      }
      particlesRef.current = alive;

      // Smooth rose-pink radial bloom expanding from the heart into the Happy Birthday screen (00:02)
      if (embeddedRef.current) {
        const sinceHit = now - embeddedRef.current.hitTime;
        if (sinceHit > 340) {
          const bloomT = Math.min(1, (sinceHit - 340) / 760);
          // Cubic ease-in-out so it opens gently then sweeps cleanly across the screen
          const eased =
            bloomT < 0.5
              ? 4 * bloomT * bloomT * bloomT
              : 1 - Math.pow(-2 * bloomT + 2, 3) / 2;
          const maxRadius = Math.hypot(width, height) * 1.12;
          const curRadius = eased * maxRadius;

          const bloomGrad = ctx.createRadialGradient(
            layout.heartPos.x,
            layout.heartPos.y,
            Math.max(1, curRadius * 0.25),
            layout.heartPos.x,
            layout.heartPos.y,
            Math.max(2, curRadius)
          );
          bloomGrad.addColorStop(0, '#b96278');
          bloomGrad.addColorStop(0.68, '#9b485e');
          bloomGrad.addColorStop(1, 'rgba(117, 48, 68, 0.96)');

          ctx.save();
          ctx.globalAlpha = Math.min(1, bloomT * 1.25);
          ctx.fillStyle = bloomGrad;
          ctx.beginPath();
          ctx.arc(layout.heartPos.x, layout.heartPos.y, curRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hitTriggeredRef.current || arrowRef.current.active) return;
    onFirstInteraction();

    const rect = e.currentTarget.getBoundingClientRect();
    const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const layout = layoutRef.current;

    // Generous touch hitbox around bow OR lower-left area so mobile thumbs never struggle
    const distToBow = Math.hypot(pt.x - layout.bowPos.x, pt.y - layout.bowPos.y);
    const inLowerDragZone =
      pt.x < layout.width * 0.62 && pt.y > layout.height * 0.45;

    if (distToBow <= layout.bowRadius * 2.4 || inLowerDragZone) {
      e.currentTarget.setPointerCapture(e.pointerId);
      isDraggingRef.current = true;
      pullRef.current = computePullState(layout, pt);
      setHintText('AIM AT THE HEART & RELEASE');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    pullRef.current = computePullState(layoutRef.current, pt);
  };

  const releaseArrow = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    const pull = pullRef.current;
    pullRef.current = null;

    if (!pull || pull.pullDistance < layoutRef.current.minPull) {
      setHintText('Drag back farther to pull the bowstring ♡');
      return;
    }

    setHasShotOnce(true);
    setHintText('');
    spawnBurst(layoutRef.current.bowPos.x, layoutRef.current.bowPos.y, 12, 0.55);

    arrowRef.current = {
      x: pull.nockPos.x + Math.cos(pull.aimAngle) * 24,
      y: pull.nockPos.y + Math.sin(pull.aimAngle) * 24,
      vx: pull.launchVelocity.x,
      vy: pull.launchVelocity.y,
      angle: pull.aimAngle,
      active: true,
    };
  };

  // Accessible quick-shoot fallback for keyboard-only users
  const handleQuickShoot = () => {
    if (hitTriggeredRef.current || arrowRef.current.active) return;
    onFirstInteraction();
    const layout = layoutRef.current;
    const dx = layout.heartPos.x - layout.bowPos.x;
    const dy = layout.heartPos.y - layout.bowPos.y;
    const dist = Math.hypot(dx, dy);
    const pull = computePullState(layout, {
      x: layout.bowPos.x - (dx / dist) * (layout.maxPull * 0.85),
      y: layout.bowPos.y - (dy / dist) * (layout.maxPull * 0.85),
    });
    setHasShotOnce(true);
    setHintText('');
    spawnBurst(layout.bowPos.x, layout.bowPos.y, 12, 0.55);
    arrowRef.current = {
      x: pull.nockPos.x + Math.cos(pull.aimAngle) * 24,
      y: pull.nockPos.y + Math.sin(pull.aimAngle) * 24,
      vx: pull.launchVelocity.x,
      vy: pull.launchVelocity.y,
      angle: pull.aimAngle,
      active: true,
    };
  };

  return (
    <section
      aria-label="Interactive Bow and Heart Surprise"
      data-testid="scene-bow"
      className="relative w-full h-[100dvh] overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 52% 44%, #fbf5ee 0%, #f4e7dc 55%, #e8d2c6 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        data-testid="bow-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releaseArrow}
        onPointerCancel={releaseArrow}
        className="block w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Top poetic phrase ONLY matching reference video 00:00 (no birthday text during bow scene) */}
      <div className="pointer-events-none absolute inset-x-0 top-16 sm:top-10 flex flex-col items-center text-center px-6">
        <p className="font-display-serif italic text-xl sm:text-2xl text-[#7a4b57] tracking-wide">
          a little something, for you
        </p>
      </div>

      {/* Bottom pull-and-release micro hint matching reference video 00:00 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-7 sm:bottom-9 flex flex-col items-center gap-3 px-4 text-center">
        {hintText && (
          <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.28em] text-[#8d5c68]/85 transition-opacity duration-300">
            {hintText}
          </p>
        )}

        {/* Keyboard-accessible shoot control (only prominently styled after a miss or keyboard focus) */}
        <button
          type="button"
          onClick={handleQuickShoot}
          className={`pointer-events-auto min-h-[44px] px-5 py-2 rounded-full text-xs font-medium tracking-wider uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9184a] cursor-pointer ${
            hasShotOnce
              ? 'bg-white/75 text-[#7a2940] border border-[#d9aab7] hover:bg-white shadow-sm opacity-95'
              : 'sr-only focus:not-sr-only focus:bg-white focus:text-[#7a2940] focus:border focus:border-[#d9aab7]'
          }`}
        >
          Shoot Arrow to Heart
        </button>
      </div>
    </section>
  );
}
