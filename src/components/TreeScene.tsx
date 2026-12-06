import { useEffect, useRef, useState } from 'react';
import { Mail, RotateCcw } from 'lucide-react';
import { birthdayPerson } from '../config/birthdayConfig';
import {
  HeartTreeData,
  TreeBranch,
  easeOutBack,
  easeOutCubic,
  generateHeartTree,
} from '../utils/treeGenerator';

interface TreeSceneProps {
  onOpenLetter: () => void;
  onReplay: () => void;
}

interface DriftingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  swayPhase: number;
  color: string;
  alpha: number;
}

interface GlowMote {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  vy: number;
}

const BLOSSOM_COLORS = [
  { fill: '#e83e76', hi: '#ff96b8' },
  { fill: '#f26a95', hi: '#ffc2d6' },
  { fill: '#c91c57', hi: '#f2729e' },
  { fill: '#f79bb7', hi: '#ffe1ec' },
  { fill: '#f9d4c4', hi: '#fff4ee' },
  { fill: '#e55c7a', hi: '#ffb3c4' },
];

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  size: number,
  fill: string,
  highlight: string
) {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.24);
  ctx.bezierCurveTo(-s * 0.08, -s * 0.22, -s * 0.92, -s * 0.22, -s * 0.92, s * 0.34);
  ctx.bezierCurveTo(-s * 0.92, s * 0.78, -s * 0.38, s * 1.05, 0, s * 1.32);
  ctx.bezierCurveTo(s * 0.38, s * 1.05, s * 0.92, s * 0.78, s * 0.92, s * 0.34);
  ctx.bezierCurveTo(s * 0.92, -s * 0.22, s * 0.08, -s * 0.22, 0, s * 0.24);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // Soft 3D top-left highlight matching reference video blossoms
  ctx.fillStyle = highlight;
  ctx.globalAlpha *= 0.6;
  ctx.beginPath();
  ctx.ellipse(-s * 0.34, s * 0.3, s * 0.24, s * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function createBlossomSprites(dpr: number): HTMLCanvasElement[] {
  const baseSize = 36;
  const px = Math.ceil(baseSize * dpr);
  return BLOSSOM_COLORS.map((palette) => {
    const off = document.createElement('canvas');
    off.width = px;
    off.height = px;
    const octx = off.getContext('2d');
    if (octx) {
      octx.scale(dpr, dpr);
      octx.translate(baseSize * 0.5, baseSize * 0.25);
      drawMiniHeart(octx, baseSize * 0.42, palette.fill, palette.hi);
    }
    return off;
  });
}

function drawPartialBranch(
  ctx: CanvasRenderingContext2D,
  branch: TreeBranch,
  progress: number
) {
  if (progress <= 0) return;

  const steps = Math.max(5, Math.ceil(8 * progress));
  ctx.strokeStyle = '#4c2427';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < steps; i++) {
    const t0 = (i / steps) * progress;
    const t1 = ((i + 1) / steps) * progress;

    const u0 = 1 - t0;
    const x0 = u0 * u0 * branch.x0 + 2 * u0 * t0 * branch.cx + t0 * t0 * branch.x1;
    const y0 = u0 * u0 * branch.y0 + 2 * u0 * t0 * branch.cy + t0 * t0 * branch.y1;

    const u1 = 1 - t1;
    const x1 = u1 * u1 * branch.x0 + 2 * u1 * t1 * branch.cx + t1 * t1 * branch.x1;
    const y1 = u1 * u1 * branch.y0 + 2 * u1 * t1 * branch.cy + t1 * t1 * branch.y1;

    const w =
      branch.widthStart + (branch.widthEnd - branch.widthStart) * ((t0 + t1) * 0.5);

    ctx.beginPath();
    ctx.lineWidth = w;
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

export function TreeScene({ onOpenLetter, onReplay }: TreeSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const treeRef = useRef<HeartTreeData | null>(null);
  const [showCopy, setShowCopy] = useState(false);
  const [showLetterCta, setShowLetterCta] = useState(false);

  useEffect(() => {
    const copyTimer = window.setTimeout(() => setShowCopy(true), 650);
    const ctaTimer = window.setTimeout(() => setShowLetterCta(true), 2400);
    return () => {
      window.clearTimeout(copyTimer);
      window.clearTimeout(ctaTimer);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const petals: DriftingPetal[] = [];
    const motes: GlowMote[] = [];
    let sprites: HTMLCanvasElement[] = [];
    let bgCache: HTMLCanvasElement | null = null;
    let branchCache: HTMLCanvasElement | null = null;
    let canopyCache: HTMLCanvasElement | null = null;
    let branchesCached = false;
    let canopyCached = false;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const initAmbient = (w: number, h: number, tree: HeartTreeData) => {
      petals.length = 0;
      motes.length = 0;
      const petalColors = ['#f2729e', '#f9a8c3', '#e83e76', '#f9d4c4'];
      const petalCount = w < 768 ? 14 : 20;
      for (let i = 0; i < petalCount; i++) {
        petals.push({
          x:
            tree.heartCenterX +
            (Math.random() - 0.5) * tree.heartScale * 26 -
            Math.random() * w * 0.2,
          y: tree.heartCenterY + Math.random() * h * 0.5,
          vx: -18 - Math.random() * 26,
          vy: 24 + Math.random() * 28,
          size: 4 + Math.random() * 4.5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 2.2,
          swayPhase: Math.random() * Math.PI * 2,
          color: petalColors[i % petalColors.length],
          alpha: 0.45 + Math.random() * 0.45,
        });
      }

      const moteCount = w < 768 ? 14 : 22;
      for (let i = 0; i < moteCount; i++) {
        motes.push({
          x: tree.heartCenterX + (Math.random() - 0.5) * tree.heartScale * 34,
          y: tree.heartCenterY + (Math.random() - 0.5) * tree.heartScale * 28,
          r: 1.5 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
          speed: 1.4 + Math.random() * 1.8,
          vy: -6 - Math.random() * 10,
        });
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const generated = generateHeartTree({ width: w, height: h });
      treeRef.current = generated;
      initAmbient(w, h, generated);

      sprites = createBlossomSprites(dpr);

      // Pre-render static cream/peach radial backdrop once per resize
      bgCache = document.createElement('canvas');
      bgCache.width = canvas.width;
      bgCache.height = canvas.height;
      const bctx = bgCache.getContext('2d');
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const bg = bctx.createRadialGradient(
          generated.heartCenterX,
          generated.heartCenterY,
          20,
          w * 0.48,
          h * 0.5,
          Math.max(w, h) * 0.85
        );
        bg.addColorStop(0, '#fcf6ef');
        bg.addColorStop(0.55, '#f5e7dc');
        bg.addColorStop(1, '#ead4c7');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, w, h);
      }

      branchCache = document.createElement('canvas');
      branchCache.width = canvas.width;
      branchCache.height = canvas.height;
      branchesCached = false;

      canopyCache = document.createElement('canvas');
      canopyCache.width = canvas.width;
      canopyCache.height = canvas.height;
      canopyCached = false;
    };

    resize();
    window.addEventListener('resize', resize);

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now - startTime;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const tree = treeRef.current;
      if (!tree) return;

      if (bgCache) {
        ctx.drawImage(bgCache, 0, 0, w, h);
      }

      // Soft ground shadow beneath trunk base
      const groundAlpha = Math.min(0.18, (elapsed / 900) * 0.18);
      ctx.save();
      ctx.fillStyle = `rgba(110, 56, 68, ${groundAlpha})`;
      ctx.beginPath();
      ctx.ellipse(
        tree.baseX,
        tree.baseY + 2,
        tree.heartScale * 3.8,
        tree.heartScale * 0.72,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      // Soft warm pink glow behind the blooming heart canopy
      if (elapsed > 1400) {
        const glowAlpha = Math.min(0.36, ((elapsed - 1400) / 2200) * 0.36);
        const canopyGlow = ctx.createRadialGradient(
          tree.heartCenterX,
          tree.heartCenterY,
          tree.heartScale * 2,
          tree.heartCenterX,
          tree.heartCenterY,
          tree.heartScale * 21
        );
        canopyGlow.addColorStop(0, `rgba(244, 128, 168, ${glowAlpha})`);
        canopyGlow.addColorStop(0.6, `rgba(249, 195, 180, ${glowAlpha * 0.45})`);
        canopyGlow.addColorStop(1, 'rgba(249, 195, 180, 0)');
        ctx.fillStyle = canopyGlow;
        ctx.beginPath();
        ctx.arc(
          tree.heartCenterX,
          tree.heartCenterY,
          tree.heartScale * 21,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Draw growing trunk and organic branches (cached to offscreen once growth finishes)
      const allBranchesDone = tree.branches.every(
        (br) => elapsed >= br.delay + br.duration
      );
      if (allBranchesDone && branchCache) {
        if (!branchesCached) {
          const brCtx = branchCache.getContext('2d');
          if (brCtx) {
            brCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            brCtx.clearRect(0, 0, w, h);
            for (const branch of tree.branches) {
              drawPartialBranch(brCtx, branch, 1);
            }
          }
          branchesCached = true;
        }
        ctx.drawImage(branchCache, 0, 0, w, h);
      } else {
        for (const branch of tree.branches) {
          if (elapsed < branch.delay) continue;
          const p = easeOutCubic((elapsed - branch.delay) / branch.duration);
          drawPartialBranch(ctx, branch, p);
        }
      }

      // Draw blooming heart-shaped blossoms (cached to offscreen once full canopy settles)
      const allBlossomsDone = tree.blossoms.every(
        (b) => elapsed >= b.delay + b.duration
      );
      if (allBlossomsDone && canopyCache) {
        if (!canopyCached) {
          const cCtx = canopyCache.getContext('2d');
          if (cCtx) {
            cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            cCtx.clearRect(0, 0, w, h);
            for (const b of tree.blossoms) {
              const sprite = sprites[b.paletteIndex];
              if (!sprite) continue;
              const drawSize = b.size * 2.15;
              cCtx.save();
              cCtx.translate(b.x, b.y);
              cCtx.rotate(b.rotation);
              cCtx.drawImage(
                sprite,
                -drawSize * 0.5,
                -drawSize * 0.4,
                drawSize,
                drawSize
              );
              cCtx.restore();
            }
          }
          canopyCached = true;
        }
        ctx.drawImage(canopyCache, 0, 0, w, h);
      } else {
        for (const b of tree.blossoms) {
          if (elapsed < b.delay) continue;
          const t = Math.min(1, (elapsed - b.delay) / b.duration);
          const scale = easeOutBack(t);
          const sprite = sprites[b.paletteIndex];
          if (!sprite) continue;
          const drawSize = b.size * 2.15 * scale;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rotation);
          ctx.globalAlpha = Math.min(1, t * 1.4);
          ctx.drawImage(
            sprite,
            -drawSize * 0.5,
            -drawSize * 0.4,
            drawSize,
            drawSize
          );
          ctx.restore();
        }
      }

      // Ambient drifting rose petals after canopy begins blooming
      if (elapsed > 2300) {
        const petalGlobal = Math.min(1, (elapsed - 2300) / 1400);
        for (const p of petals) {
          p.swayPhase += dt * 2.1;
          p.x += (p.vx + Math.sin(p.swayPhase) * 14) * dt;
          p.y += p.vy * dt;
          p.rotation += p.vRot * dt;

          if (p.y > h + 20 || p.x < -30) {
            p.x = tree.heartCenterX + (Math.random() - 0.5) * tree.heartScale * 22;
            p.y = tree.heartCenterY + (Math.random() - 0.5) * tree.heartScale * 14;
          }

          ctx.save();
          ctx.globalAlpha = p.alpha * petalGlobal;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          drawMiniHeart(ctx, p.size * 0.6, p.color, '#ffe8f0');
          ctx.restore();
        }

        // Subtle golden-pink glowing particles
        for (const m of motes) {
          m.phase += dt * m.speed;
          m.y += m.vy * dt;
          if (m.y < tree.heartCenterY - tree.heartScale * 16) {
            m.y = tree.heartCenterY + tree.heartScale * 12;
            m.x = tree.heartCenterX + (Math.random() - 0.5) * tree.heartScale * 30;
          }
          const alpha = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(m.phase))) * petalGlobal;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffd59a';
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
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

  return (
    <section
      aria-label="Blooming Heart Blossom Tree"
      data-testid="scene-tree"
      className="relative w-full h-[100dvh] overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="tree-canvas"
        className="block w-full h-full"
      />

      {/* Calligraphic Birthday Greeting — bottom-left on desktop (matching video 00:06-00:11), bottom-centered on portrait mobile */}
      <div
        className={`absolute inset-x-5 bottom-6 md:inset-x-auto md:left-12 lg:left-16 md:bottom-14 md:max-w-lg text-center md:text-left ${
          showCopy ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <p
          className={`font-display-serif italic text-base sm:text-xl text-[#98445e] tracking-wide ${
            showCopy ? 'animate-text-reveal' : 'opacity-0'
          }`}
          style={{ animationDelay: '0.05s' }}
        >
          ...make it count
        </p>

        <h2
          aria-label={`Happy Birthday ${birthdayPerson}`}
          className="mt-1 font-calligraphy text-[clamp(2.5rem,7vw,4.75rem)] leading-[1.02] text-[#9b3d59] drop-shadow-[0_2px_10px_rgba(155,61,89,0.12)]"
        >
          <span
            className={`inline-block ${showCopy ? 'animate-text-reveal' : 'opacity-0'}`}
            style={{ animationDelay: '0.24s' }}
          >
            Happy Birthday{' '}
          </span>
          <span className="font-display-serif font-bold tracking-wide text-[clamp(1.75rem,4.5vw,3.1rem)] block sm:inline sm:ml-2">
            {birthdayPerson.split('').map((char, idx) => (
              <span
                key={`${char}-${idx}`}
                aria-hidden="true"
                className={`inline-block ${showCopy ? 'animate-letter-drop' : 'opacity-0'}`}
                style={{
                  animationDelay: `${(0.46 + idx * 0.055).toFixed(3)}s`,
                }}
              >
                {char}
              </span>
            ))}
          </span>
        </h2>

        <p
          className={`mt-1.5 font-display-serif text-sm sm:text-base text-[#5a313d] ${
            showCopy ? 'animate-text-reveal' : 'opacity-0'
          }`}
          style={{ animationDelay: '0.82s' }}
        >
          Here&apos;s to a year that blooms
        </p>

        <div
          className={`mt-5 flex flex-wrap items-center justify-center md:justify-start gap-3 transition-all duration-700 ${
            showLetterCta
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={onOpenLetter}
            data-testid="open-letter-btn"
            className="min-h-[46px] inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-sm font-medium tracking-wide shadow-[0_10px_24px_rgba(155,61,89,0.24)] hover:shadow-[0_12px_28px_rgba(155,61,89,0.34)] hover:brightness-105 active:scale-[0.98] transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap shrink-0"
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Open Your Birthday Letter ♡</span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            data-testid="replay-btn"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/75 hover:bg-white text-[#6a3544] border border-[#dfc0c9] text-xs font-medium tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>
      </div>
    </section>
  );
}
