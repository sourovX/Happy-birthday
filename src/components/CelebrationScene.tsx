import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Sparkles } from 'lucide-react';
import { birthdayPerson, typewriterWishMessage } from '../config/birthdayConfig';
import {
  SWIPE_THRESHOLD_PX,
  computeTypewriterCount,
  evaluateSwipeDelta,
} from '../utils/interactionHelpers';
import { playSoftChime } from '../utils/soundEffects';

interface CelebrationSceneProps {
  onComplete: () => void;
  soundEnabled?: boolean;
}

interface CelebrationParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  phase: number;
  isPetal: boolean;
  rotation: number;
  vRot: number;
}

function renderSplitLetters(text: string, baseDelaySec: number, stepSec = 0.045) {
  return text.split('').map((char, idx) => {
    if (char === ' ') {
      return (
        <span key={`sp-${idx}`} className="inline-block w-[0.26em]" aria-hidden="true">
          &nbsp;
        </span>
      );
    }
    return (
      <span
        key={`${char}-${idx}`}
        className="inline-block animate-letter-drop"
        style={{
          animationDelay: `${(baseDelaySec + idx * stepSec).toFixed(3)}s`,
        }}
      >
        {char}
      </span>
    );
  });
}

export function CelebrationScene({
  onComplete,
  soundEnabled = false,
}: CelebrationSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<CelebrationParticle[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [typedCount, setTypedCount] = useState(0);
  const [typingStarted, setTypingStarted] = useState(false);
  const [typingDone, setTypingDone] = useState(false);

  const [dragDeltaX, setDragDeltaX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [swipeHint, setSwipeHint] = useState('Swipe the heart to continue ♡');
  const [isReleasing, setIsReleasing] = useState(false);

  const dragStartXRef = useRef<number | null>(null);
  const hasTriggeredSwipeRef = useRef(false);

  // Typewriter progression starts right after the choreographed title, crest, and ROJONI badge unfold
  useEffect(() => {
    const totalChars = typewriterWishMessage.length;
    const startDelayMs = 1550;
    const msPerChar = 32;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setTypingStarted(true);
      setTypedCount(totalChars);
      setTypingDone(true);
      return;
    }

    let rafId = 0;
    let startAt = 0;

    const delayTimer = window.setTimeout(() => {
      setTypingStarted(true);
      startAt = performance.now();

      const tick = (now: number) => {
        const { count, done } = computeTypewriterCount(
          now - startAt,
          totalChars,
          msPerChar
        );
        setTypedCount(count);
        if (done) {
          setTypingDone(true);
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    }, startDelayMs);

    return () => {
      window.clearTimeout(delayTimer);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Lightweight floating rose petals + glowing sparkles on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dotColors = [
      'rgba(255, 248, 240, 0.88)',
      'rgba(247, 218, 228, 0.82)',
      'rgba(244, 216, 162, 0.86)',
    ];
    const petalColors = ['#f6cad8', '#ebb0c3', '#fae4ec'];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particlesRef.current.length === 0) {
        const total = w < 768 ? 24 : 38;
        for (let i = 0; i < total; i++) {
          const isPetal = i % 3 === 0;
          particlesRef.current.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: isPetal ? (Math.random() - 0.5) * 18 : (Math.random() - 0.5) * 14,
            vy: isPetal ? 14 + Math.random() * 18 : -12 - Math.random() * 22,
            size: isPetal ? 5 + Math.random() * 4.5 : 1.6 + Math.random() * 2.8,
            alpha: isPetal ? 0.45 + Math.random() * 0.35 : 0.4 + Math.random() * 0.5,
            color: isPetal
              ? petalColors[i % petalColors.length]
              : dotColors[i % dotColors.length],
            phase: Math.random() * Math.PI * 2,
            isPetal,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 1.4,
          });
        }
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const w = window.innerWidth;
      const h = window.innerHeight;

      ctx.clearRect(0, 0, w, h);

      for (const p of particlesRef.current) {
        p.x += p.vx * dt + (p.isPetal ? Math.sin(p.phase) * 10 * dt : 0);
        p.y += p.vy * dt;
        p.phase += dt * 2.6;
        p.rotation += p.vRot * dt;

        if (p.isPetal && p.y > h + 16) {
          p.y = -14;
          p.x = Math.random() * w;
        } else if (!p.isPetal && p.y < -14) {
          p.y = h + 14;
          p.x = Math.random() * w;
        }
        if (p.x < -16) p.x = w + 16;
        if (p.x > w + 16) p.x = -16;

        const twinkle = p.isPetal ? 1 : 0.55 + 0.45 * Math.sin(p.phase);
        ctx.save();
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;
        if (p.isPetal) {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const triggerHeartRelease = () => {
    if (hasTriggeredSwipeRef.current) return;
    hasTriggeredSwipeRef.current = true;
    setIsReleasing(true);
    setIsDragging(false);
    playSoftChime('swipe', soundEnabledRef.current);

    // Add upward sparkle burst in canvas
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < 20; i++) {
      const ang = (Math.PI * 2 * i) / 20;
      const spd = 85 + Math.random() * 140;
      particlesRef.current.push({
        x: w * 0.5,
        y: h * 0.78,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 3.5 + Math.random() * 4,
        alpha: 0.95,
        color: i % 2 === 0 ? '#ffe0eb' : '#fce0a2',
        phase: 0,
        isPetal: i % 2 === 0,
        rotation: ang,
        vRot: 2,
      });
    }

    window.setTimeout(() => {
      onCompleteRef.current();
    }, 760);
  };

  const handleSwipePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!typingDone || hasTriggeredSwipeRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartXRef.current = e.clientX;
    setIsDragging(true);
  };

  const handleSwipePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartXRef.current === null || hasTriggeredSwipeRef.current) {
      return;
    }
    const rawDelta = e.clientX - dragStartXRef.current;
    const clamped = Math.max(-118, Math.min(118, rawDelta));
    setDragDeltaX(clamped);

    const { completed } = evaluateSwipeDelta(clamped, SWIPE_THRESHOLD_PX);
    if (completed) {
      triggerHeartRelease();
    }
  };

  const handleSwipePointerEnd = () => {
    if (!isDragging || hasTriggeredSwipeRef.current) return;
    setIsDragging(false);
    dragStartXRef.current = null;
    const { completed } = evaluateSwipeDelta(dragDeltaX, SWIPE_THRESHOLD_PX);
    if (completed) {
      triggerHeartRelease();
    } else {
      // Quick tap or tiny movement does NOT advance
      setDragDeltaX(0);
      setSwipeHint('Drag the glowing heart across to continue ♡');
    }
  };

  const handleHandleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!typingDone || hasTriggeredSwipeRef.current) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setDragDeltaX(SWIPE_THRESHOLD_PX + 10);
      triggerHeartRelease();
    }
  };

  const visibleWish = typewriterWishMessage.slice(0, typedCount);
  const { progress: swipeProgress } = evaluateSwipeDelta(dragDeltaX, SWIPE_THRESHOLD_PX);

  return (
    <section
      aria-label="Birthday Celebration Reveal"
      data-testid="scene-celebration"
      className="relative w-full min-h-[100dvh] overflow-hidden flex flex-col items-center justify-center px-5 sm:px-8 pt-20 pb-12 select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #b96278 0%, #9b485e 52%, #753044 100%)',
      }}
    >
      {/* Subtle grid-paper texture & delicate corner bunting garlands matching reference video */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 soft-grid-pattern opacity-80"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 260 120"
        className="pointer-events-none absolute top-0 left-0 w-32 sm:w-52 h-auto opacity-55"
      >
        <path d="M -4 8 Q 110 78 248 6" fill="none" stroke="#f3cbd6" strokeWidth="1.4" />
        {[
          { x: 24, y: 24, ang: 24, c: '#f2bacb' },
          { x: 64, y: 40, ang: 16, c: '#fae2ea' },
          { x: 108, y: 46, ang: 2, c: '#e59ab0' },
          { x: 152, y: 42, ang: -14, c: '#fae2ea' },
          { x: 196, y: 28, ang: -24, c: '#f2bacb' },
        ].map((flag, idx) => (
          <polygon
            key={idx}
            points="-11,0 11,0 0,22"
            fill={flag.c}
            transform={`translate(${flag.x}, ${flag.y}) rotate(${flag.ang})`}
          />
        ))}
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 260 120"
        className="pointer-events-none absolute top-0 right-0 w-32 sm:w-52 h-auto opacity-55 -scale-x-100"
      >
        <path d="M -4 8 Q 110 78 248 6" fill="none" stroke="#f3cbd6" strokeWidth="1.4" />
        {[
          { x: 24, y: 24, ang: 24, c: '#fae2ea' },
          { x: 64, y: 40, ang: 16, c: '#f2bacb' },
          { x: 108, y: 46, ang: 2, c: '#e59ab0' },
          { x: 152, y: 42, ang: -14, c: '#f2bacb' },
          { x: 196, y: 28, ang: -24, c: '#fae2ea' },
        ].map((flag, idx) => (
          <polygon
            key={idx}
            points="-11,0 11,0 0,22"
            fill={flag.c}
            transform={`translate(${flag.x}, ${flag.y}) rotate(${flag.ang})`}
          />
        ))}
      </svg>

      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Soft champagne-cream transition curtain into the blooming Love Tree */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-30 bg-[#f6ede5] transition-opacity duration-700 ease-in-out ${
          isReleasing ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-3xl mx-auto w-full">
        {/* Soft luminous aura behind typography */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-[320px] sm:w-[540px] h-[190px] rounded-full bg-radial from-[#ffdce6]/25 via-[#f3d19a]/12 to-transparent blur-2xl animate-title-halo"
        />

        <p className="animate-text-reveal font-display-serif italic text-base sm:text-xl text-[#fae9ee]/92 tracking-wide mb-2.5 sm:mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#efd29b]/85 animate-sparkle-float" aria-hidden="true" />
          <span>make a wish...</span>
          <Sparkles
            className="w-4 h-4 text-[#efd29b]/85 animate-sparkle-float"
            style={{ animationDelay: '0.7s' }}
            aria-hidden="true"
          />
        </p>

        {/* Reference-video choreographed two-tone elastic pop title + corner party-hat crest + ROJONI ribbon */}
        <h1
          aria-label={`Happy Birthday ${birthdayPerson}`}
          className="relative font-display-serif font-extrabold tracking-tight leading-[0.98] uppercase text-[clamp(2.25rem,8.4vw,5.2rem)] text-balance"
        >
          <span className="block text-[#fffaf6] drop-shadow-[0_4px_0_rgba(88,28,46,0.42)]">
            {renderSplitLetters('HAPPY', 0.05, 0.048)}
          </span>
          <span className="relative inline-block mt-1 sm:mt-1.5 text-[#f7d5df] drop-shadow-[0_4px_0_rgba(88,28,46,0.42)]">
            {renderSplitLetters('BIRTHDAY', 0.34, 0.048)}
            {/* Festive tilted crest dropping onto top-right corner matching video 00:02 */}
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="pointer-events-none absolute -top-5 -right-7 sm:-top-7 sm:-right-9 w-8 h-8 sm:w-11 sm:h-11 animate-crest-drop drop-shadow-[0_4px_8px_rgba(62,18,32,0.3)]"
              style={{ animationDelay: '0.78s' }}
            >
              <polygon points="24,6 8,40 40,40" fill="#efd29b" stroke="#6d2a3d" strokeWidth="2.2" strokeLinejoin="round" />
              <line x1="16" y1="24" x2="32" y2="24" stroke="#b85472" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="12" y1="32" x2="36" y2="32" stroke="#b85472" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="24" cy="6" r="4" fill="#fffaf6" stroke="#6d2a3d" strokeWidth="1.8" />
            </svg>
          </span>

          {/* Expanding horizontal name badge matching video 00:03-00:05 */}
          <span
            className="mt-3 sm:mt-4 mx-auto w-fit px-7 sm:px-10 py-1.5 sm:py-2 rounded-full bg-[#622134]/55 border border-[#efd29b]/55 shadow-[0_8px_24px_rgba(52,14,27,0.28)] flex items-center justify-center gap-3 animate-badge-expand"
            style={{ animationDelay: '0.94s' }}
          >
            <span className="text-[#efd29b] text-xs sm:text-sm" aria-hidden="true">✦</span>
            <span className="tracking-[0.16em] text-[#fffaf6] text-[clamp(1.65rem,5.8vw,3.1rem)] font-bold">
              {renderSplitLetters(birthdayPerson, 1.12, 0.065)}
            </span>
            <span className="text-[#efd29b] text-xs sm:text-sm" aria-hidden="true">✦</span>
          </span>
        </h1>

        {/* Champagne-gold brush curve */}
        <svg
          viewBox="0 0 360 36"
          className="w-48 sm:w-72 h-5 sm:h-7 mt-2 sm:mt-3 overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 18 22 Q 180 4 342 18"
            fill="none"
            stroke="#efd29b"
            strokeWidth="3.6"
            strokeLinecap="round"
            className="animate-draw-curve"
            style={{ animationDelay: '1.25s' }}
          />
        </svg>

        {/* Unfolding typewriter romantic wish message (card unfold matching video 00:08) */}
        <div
          data-testid="typewriter-wish"
          aria-live="polite"
          style={{ animationDelay: '1.38s' }}
          className="animate-card-unfold mt-4 sm:mt-5 w-full max-w-xl min-h-[122px] sm:min-h-[136px] rounded-2xl bg-[#5e2234]/38 border border-[#fae6ec]/26 px-5 sm:px-8 py-4 sm:py-5 shadow-[0_12px_32px_rgba(52,14,27,0.22)]"
        >
          <p className="whitespace-pre-line font-letter-body text-[15.5px] sm:text-[18px] leading-[1.7] text-[#fff9f5] tracking-wide">
            {visibleWish}
            {typingStarted && !typingDone && (
              <span
                aria-hidden="true"
                className="inline-block w-[2px] h-[1.05em] bg-[#efd29b] ml-1 align-middle animate-cursor-blink"
              />
            )}
          </p>
        </div>

        {/* Glowing Love Heart swipe-to-continue track */}
        <div
          className={`mt-7 sm:mt-8 w-full max-w-[310px] sm:max-w-[350px] flex flex-col items-center transition-all duration-700 ${
            typingDone
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-4 pointer-events-none'
          }`}
        >
          <div
            data-testid="swipe-heart-track"
            className="relative w-full h-[76px] rounded-full bg-[#5c2032]/40 border border-[#fae6ec]/30 flex items-center justify-center px-4 shadow-[0_12px_34px_rgba(52,14,27,0.24)]"
          >
            {/* Subtle directional chevrons */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-5 flex items-center justify-between text-[#fff6f8]/60"
              style={{ opacity: Math.max(0.15, 1 - swipeProgress * 0.9) }}
            >
              <span className="flex items-center gap-0.5 text-[11px] uppercase tracking-[0.2em]">
                <ChevronLeft className="w-4 h-4" />
                <span>Swipe</span>
              </span>
              <span className="flex items-center gap-0.5 text-[11px] uppercase tracking-[0.2em]">
                <span>Swipe</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>

            {/* Draggable Love Heart Handle */}
            <div
              role="slider"
              tabIndex={typingDone ? 0 : -1}
              aria-label="Swipe the glowing heart left or right to continue"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(swipeProgress * 100)}
              data-testid="swipe-heart-handle"
              onPointerDown={handleSwipePointerDown}
              onPointerMove={handleSwipePointerMove}
              onPointerUp={handleSwipePointerEnd}
              onPointerCancel={handleSwipePointerEnd}
              onKeyDown={handleHandleKeyDown}
              style={{
                transform: isReleasing
                  ? `translateX(${dragDeltaX >= 0 ? 110 : -110}px) scale(1.38)`
                  : `translateX(${dragDeltaX}px)`,
                transition: isDragging
                  ? 'none'
                  : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative z-10 w-16 h-16 rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span
                className={`w-14 h-14 rounded-full bg-gradient-to-br from-[#e7a2b8] via-[#b85472] to-[#872c48] border-2 border-[#fae6ec] shadow-[0_0_24px_rgba(247,204,218,0.6)] flex items-center justify-center ${
                  !isDragging && !isReleasing ? 'animate-heart-pulse' : ''
                }`}
              >
                <Heart className="w-7 h-7 text-white fill-white" aria-hidden="true" />
              </span>
            </div>
          </div>

          <p
            data-testid="swipe-hint-text"
            className="mt-3 text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-[#faeef2]/90"
          >
            {swipeHint}
          </p>
        </div>
      </div>
    </section>
  );
}
