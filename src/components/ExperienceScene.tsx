import { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Mail, Music, RotateCcw, Sparkles, Trees } from 'lucide-react';
import { birthdayPerson } from '../config/birthdayConfig';
import { BirthdayCelebrationCharacters } from './BirthdayCelebrationCharacters';
import {
  HAPPY_BIRTHDAY_TOTAL_MS,
  SongTimelineSnapshot,
  buildHappyBirthdayPhrases,
  getSongTimelineSnapshot,
} from '../utils/birthdaySongTimeline';
import {
  CANDLE_HOLD_DURATION_MS,
  SmallCandleLitState,
  areAllSmallCandlesExtinguished,
  computeHoldProgress,
  extinguishSmallCandleAt,
} from '../utils/interactionHelpers';
import {
  playSoftChime,
  startHappyBirthdaySong,
  stopHappyBirthdaySong,
} from '../utils/soundEffects';

interface ExperienceSceneProps {
  onFirstInteraction?: () => void;
  onFinaleSongChange?: (playing: boolean) => void;
  onBackToLetter: () => void;
  onViewTree?: () => void;
  onReplay: () => void;
  soundEnabled?: boolean;
  secretUnlocked?: boolean;
  onSecretCakeFinished?: () => void;
  onOpenSecretMessage?: () => void;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  phase: number;
  kind: 'petal' | 'firefly' | 'confetti' | 'balloon' | 'sparkle' | 'heartSpark';
  rotation: number;
  vRot: number;
}

const SMALL_CANDLES = [
  { id: 0, x: 108, h: 33, stripe: '#f178a1', label: 'first' },
  { id: 1, x: 132, h: 37, stripe: '#f178a1', label: 'second' },
  { id: 2, x: 188, h: 37, stripe: '#f178a1', label: 'third' },
  { id: 3, x: 212, h: 33, stripe: '#f178a1', label: 'fourth' },
] as const;

const FLOATING_HEARTS = [
  {
    id: 0,
    positionClass: 'left-[2%] sm:left-[4%] top-[5%]',
    delay: '0s',
    gradientId: 'floatingHeartGrad0',
  },
  {
    id: 1,
    positionClass: 'left-[0%] sm:left-[1%] top-[44%]',
    delay: '0.55s',
    gradientId: 'floatingHeartGrad1',
  },
  {
    id: 2,
    positionClass: 'right-[2%] sm:right-[4%] top-[5%]',
    delay: '0.3s',
    gradientId: 'floatingHeartGrad2',
  },
  {
    id: 3,
    positionClass: 'right-[0%] sm:right-[1%] top-[44%]',
    delay: '0.85s',
    gradientId: 'floatingHeartGrad3',
  },
] as const;

export function ExperienceScene({
  onFirstInteraction,
  onFinaleSongChange,
  onBackToLetter,
  onViewTree,
  onReplay,
  soundEnabled = false,
  secretUnlocked = false,
  onSecretCakeFinished,
  onOpenSecretMessage,
}: ExperienceSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<AmbientParticle[]>([]);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const onFinaleSongChangeRef = useRef(onFinaleSongChange);
  onFinaleSongChangeRef.current = onFinaleSongChange;
  const onSecretCakeFinishedRef = useRef(onSecretCakeFinished);
  onSecretCakeFinishedRef.current = onSecretCakeFinished;

  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [smallCandlesLit, setSmallCandlesLit] = useState<SmallCandleLitState>([
    true,
    true,
    true,
    true,
  ]);
  const [poppingHearts, setPoppingHearts] = useState<
    [boolean, boolean, boolean, boolean]
  >([false, false, false, false]);
  const [poppedHearts, setPoppedHearts] = useState<
    [boolean, boolean, boolean, boolean]
  >([false, false, false, false]);
  const [extinguishingSmall, setExtinguishingSmall] = useState<
    [boolean, boolean, boolean, boolean]
  >([false, false, false, false]);
  const [centerExtinguishing, setCenterExtinguishing] = useState(false);

  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [candlesBlown, setCandlesBlown] = useState(false);
  const [hintMessage, setHintMessage] = useState(
    'Pop the 4 floating hearts around the cake to make your wishes ♡'
  );
  const [songState, setSongState] = useState<SongTimelineSnapshot>(() =>
    getSongTimelineSnapshot(-1)
  );

  const holdRafRef = useRef<number>(0);
  const holdStartRef = useRef<number | null>(null);
  const blownTriggeredRef = useRef(false);
  const celebrationStartedAtRef = useRef<number | null>(null);
  const cleanupTimersRef = useRef<number[]>([]);

  const phrases = useMemo(() => buildHappyBirthdayPhrases(birthdayPerson), []);
  const allSmallCandlesOut = areAllSmallCandlesExtinguished(smallCandlesLit);
  const poppedCount = smallCandlesLit.filter((lit) => !lit).length;

  // Ambient & celebration canvas: rose petals, fireflies, colorful confetti, rising balloons & twinkling sparkles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const petalColors = ['#dfb1bf', '#edd0d9', '#cf93a6', '#f7e4ea'];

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
        const count = w < 768 ? 22 : 34;
        for (let i = 0; i < count; i++) {
          const isFirefly = i % 2 === 0;
          particlesRef.current.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: isFirefly ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 16,
            vy: isFirefly ? -6 - Math.random() * 14 : 12 + Math.random() * 16,
            size: isFirefly ? 2.2 + Math.random() * 2.4 : 4.5 + Math.random() * 4.5,
            alpha: isFirefly ? 0.5 + Math.random() * 0.45 : 0.45 + Math.random() * 0.35,
            color: isFirefly ? '#ffd98a' : petalColors[i % petalColors.length],
            phase: Math.random() * Math.PI * 2,
            kind: isFirefly ? 'firefly' : 'petal',
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 1.3,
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

      const remaining: AmbientParticle[] = [];
      for (const p of particlesRef.current) {
        p.phase += dt * 2.8;
        p.rotation += p.vRot * dt;

        if (p.kind === 'confetti') {
          p.x += p.vx * dt + Math.sin(p.phase * 1.4) * 18 * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          p.alpha -= dt * 0.28;
          if (p.alpha <= 0.03 || p.y > h + 30) continue;
        } else if (p.kind === 'balloon') {
          p.x += p.vx * dt + Math.sin(p.phase * 0.9) * 16 * dt;
          p.y += p.vy * dt;
          if (p.y < -95) continue;
        } else if (p.kind === 'sparkle') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.alpha -= dt * 0.55;
          if (p.alpha <= 0.02) continue;
        } else if (p.kind === 'heartSpark') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 45 * dt;
          p.alpha -= dt * 0.95;
          if (p.alpha <= 0.02) continue;
        } else if (p.kind === 'petal') {
          p.x += p.vx * dt + Math.sin(p.phase) * 12 * dt;
          p.y += p.vy * dt;
          if (p.y > h + 16) {
            p.y = -14;
            p.x = Math.random() * w;
          }
          if (p.x < -16) p.x = w + 16;
          if (p.x > w + 16) p.x = -16;
        } else {
          p.x += p.vx * dt + Math.cos(p.phase * 0.8) * 10 * dt;
          p.y += p.vy * dt;
          if (p.y < -14) {
            p.y = h + 14;
            p.x = Math.random() * w;
          }
          if (p.x < -14) p.x = w + 14;
          if (p.x > w + 14) p.x = -14;
        }

        const glow =
          p.kind === 'firefly' ? 0.45 + 0.55 * Math.sin(p.phase) : 1;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha * glow);
        ctx.fillStyle = p.color;

        if (p.kind === 'confetti') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        } else if (p.kind === 'balloon') {
          const rx = p.size * 0.78;
          const ry = p.size;
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.sin(p.phase * 0.7) * 0.08);
          // Curly string
          ctx.beginPath();
          ctx.moveTo(0, ry + 3);
          ctx.quadraticCurveTo(
            Math.sin(p.phase) * 8,
            ry + 22,
            -Math.sin(p.phase) * 5,
            ry + 42
          );
          ctx.strokeStyle = 'rgba(130, 74, 92, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Balloon body
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Glossy highlight
          ctx.beginPath();
          ctx.ellipse(
            -rx * 0.34,
            -ry * 0.34,
            rx * 0.2,
            ry * 0.32,
            -0.35,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
          ctx.fill();

          // Knot
          ctx.beginPath();
          ctx.moveTo(-3, ry + 3);
          ctx.lineTo(3, ry + 3);
          ctx.lineTo(0, ry - 1);
          ctx.closePath();
          ctx.fillStyle = p.color;
          ctx.fill();
        } else if (p.kind === 'sparkle') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(0, 0, s, 0);
          ctx.quadraticCurveTo(0, 0, 0, s);
          ctx.quadraticCurveTo(0, 0, -s, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s);
          ctx.fill();
        } else if (p.kind === 'heartSpark') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.3);
          ctx.bezierCurveTo(-s * 0.1, -s * 0.25, -s, -s * 0.25, -s, s * 0.35);
          ctx.bezierCurveTo(-s, s * 0.8, -s * 0.4, s * 1.05, 0, s * 1.35);
          ctx.bezierCurveTo(s * 0.4, s * 1.05, s, s * 0.8, s, s * 0.35);
          ctx.bezierCurveTo(s, -s * 0.25, s * 0.1, -s * 0.25, 0, s * 0.3);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        remaining.push(p);
      }

      particlesRef.current = remaining;
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Clean up hold, timers, & song on unmount
  useEffect(() => {
    return () => {
      cancelAnimationFrame(holdRafRef.current);
      cleanupTimersRef.current.forEach((id) => window.clearTimeout(id));
      cleanupTimersRef.current = [];
      stopHappyBirthdaySong();
      onFinaleSongChangeRef.current?.(false);
    };
  }, []);

  // Stop Happy Birthday song immediately if visitor clicks Music Off mid-song
  useEffect(() => {
    if (!soundEnabled) {
      stopHappyBirthdaySong();
    }
  }, [soundEnabled]);

  const spawnCelebrationConfetti = (amount = 54) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.42;
    const colors = [
      '#c75479',
      '#e9c47c',
      '#84b8d6',
      '#dfa5b6',
      '#e88e73',
      '#b692d6',
      '#fffaf6',
    ];

    for (let i = 0; i < amount; i++) {
      const ang = -Math.PI * 0.96 + Math.random() * Math.PI * 0.92;
      const spd = 140 + Math.random() * 260;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * Math.min(260, w * 0.5),
        y: cy + (Math.random() - 0.5) * 60,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 80,
        vy: Math.sin(ang) * spd - 60,
        size: 4 + Math.random() * 4.5,
        alpha: 0.98,
        color: colors[i % colors.length],
        phase: Math.random() * Math.PI * 2,
        kind: 'confetti',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  };

  const spawnCelebrationBalloons = (count = 10, immediate = false) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const balloonColors = [
      '#d87493',
      '#ecc886',
      '#f0b5c7',
      '#9bc3db',
      '#e59c87',
      '#cbb0da',
    ];

    for (let i = 0; i < count; i++) {
      // Spread balloons primarily along left and right sides so they frame the cake & characters
      const onLeft = i % 2 === 0;
      const laneX = onLeft
        ? w * (0.06 + Math.random() * 0.24)
        : w * (0.7 + Math.random() * 0.24);
      particlesRef.current.push({
        x: laneX,
        y: immediate
          ? h * (0.62 + Math.random() * 0.36)
          : h + 30 + Math.random() * 110,
        vx: (Math.random() - 0.5) * 14,
        vy: -76 - Math.random() * 46,
        size: 20 + Math.random() * 11,
        alpha: 0.9,
        color: balloonColors[i % balloonColors.length],
        phase: Math.random() * Math.PI * 2,
        kind: 'balloon',
        rotation: 0,
        vRot: 0,
      });
    }
  };

  const spawnCelebrationSparkles = (count = 18) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const sparkleColors = ['#ffe5a3', '#fffaf6', '#f7bfd0', '#efd29b'];

    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: w * (0.14 + Math.random() * 0.72),
        y: h * (0.16 + Math.random() * 0.62),
        vx: (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 24,
        size: 5 + Math.random() * 7,
        alpha: 0.95,
        color: sparkleColors[i % sparkleColors.length],
        phase: Math.random() * Math.PI * 2,
        kind: 'sparkle',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 2.5,
      });
    }
  };

  // Drive synchronized lyrics, character dance beat, ongoing confetti/balloons, and transition to Final Animation
  useEffect(() => {
    if (!candlesBlown) return;

    celebrationStartedAtRef.current = performance.now();
    setSongState(getSongTimelineSnapshot(0));

    let rafId = 0;
    let lastBurstSlot = 0;
    let lastUiUpdateAt = 0;
    let finishedDispatched = false;

    const tick = (now: number) => {
      if (celebrationStartedAtRef.current === null) return;
      const elapsed = Math.max(0, now - celebrationStartedAtRef.current);
      const next = getSongTimelineSnapshot(elapsed, HAPPY_BIRTHDAY_TOTAL_MS);

      if (next.phase === 'celebrating') {
        if (now - lastUiUpdateAt >= 65) {
          lastUiUpdateAt = now;
          setSongState(next);
        }
        const slot = Math.floor(elapsed / 1450);
        if (slot > lastBurstSlot) {
          lastBurstSlot = slot;
          spawnCelebrationConfetti(22);
          spawnCelebrationSparkles(12);
          if (slot % 2 === 1) {
            spawnCelebrationBalloons(4, false);
          }
        }
        rafId = requestAnimationFrame(tick);
      } else if (next.phase === 'finished' && !finishedDispatched) {
        finishedDispatched = true;
        setSongState(next);
        onFinaleSongChangeRef.current?.(false);
        onSecretCakeFinishedRef.current?.();
        spawnCelebrationConfetti(48);
        spawnCelebrationBalloons(6, true);
        spawnCelebrationSparkles(22);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [candlesBlown]);

  const spawnHeartPopBurst = (cx: number, cy: number) => {
    const colors = ['#f06c97', '#ff9ebb', '#ffd98a', '#e83e76', '#fff2f6'];
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
      const spd = 48 + Math.random() * 88;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        size: i % 2 === 0 ? 4 + Math.random() * 2.5 : 3.5 + Math.random() * 2.5,
        alpha: 0.96,
        color: colors[i % colors.length],
        phase: Math.random() * Math.PI * 2,
        kind: i % 2 === 0 ? 'heartSpark' : 'sparkle',
        rotation: (Math.random() - 0.5) * 0.6,
        vRot: (Math.random() - 0.5) * 3,
      });
    }
  };

  const handlePopHeart = (
    heartIndex: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    if (
      blownTriggeredRef.current ||
      poppingHearts[heartIndex] ||
      poppedHearts[heartIndex] ||
      !smallCandlesLit[heartIndex]
    ) {
      return;
    }

    onFirstInteraction?.();

    const { next, changed } = extinguishSmallCandleAt(smallCandlesLit, heartIndex);
    if (!changed) return;

    const rect = e.currentTarget.getBoundingClientRect();
    spawnHeartPopBurst(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2
    );
    playSoftChime('open', soundEnabledRef.current);

    setSmallCandlesLit(next);
    setPoppingHearts((prev) => {
      const copy: [boolean, boolean, boolean, boolean] = [...prev] as [
        boolean,
        boolean,
        boolean,
        boolean,
      ];
      copy[heartIndex] = true;
      return copy;
    });
    setExtinguishingSmall((prev) => {
      const copy: [boolean, boolean, boolean, boolean] = [...prev] as [
        boolean,
        boolean,
        boolean,
        boolean,
      ];
      copy[heartIndex] = true;
      return copy;
    });

    const remainingCount = next.filter(Boolean).length;
    if (remainingCount === 0) {
      setHintMessage(
        'All 4 little candles are out! Now press & hold for the big center candle ♡'
      );
    } else {
      setHintMessage(
        `${remainingCount} little candle${
          remainingCount === 1 ? '' : 's'
        } left — pop the remaining hearts ♡`
      );
    }

    const popTimer = window.setTimeout(() => {
      setPoppedHearts((prev) => {
        const copy: [boolean, boolean, boolean, boolean] = [...prev] as [
          boolean,
          boolean,
          boolean,
          boolean,
        ];
        copy[heartIndex] = true;
        return copy;
      });
      setExtinguishingSmall((prev) => {
        const copy: [boolean, boolean, boolean, boolean] = [...prev] as [
          boolean,
          boolean,
          boolean,
          boolean,
        ];
        copy[heartIndex] = false;
        return copy;
      });
    }, 360);
    cleanupTimersRef.current.push(popTimer);
  };

  const completeCandleBlow = () => {
    if (blownTriggeredRef.current || !areAllSmallCandlesExtinguished(smallCandlesLit)) {
      return;
    }
    blownTriggeredRef.current = true;
    cancelAnimationFrame(holdRafRef.current);
    setIsHolding(false);
    setHoldProgress(1);
    setCenterExtinguishing(true);
    setCandlesBlown(true);
    setHintMessage(`Your wish is made, ${birthdayPerson} ♡`);

    const clearCenterTimer = window.setTimeout(() => {
      setCenterExtinguishing(false);
    }, 360);
    cleanupTimersRef.current.push(clearCenterTimer);

    const canPlay = soundEnabledRef.current;
    playSoftChime('celebrate', canPlay);
    onFinaleSongChangeRef.current?.(true);
    const songTimer = window.setTimeout(() => {
      startHappyBirthdaySong(soundEnabledRef.current);
    }, 340);
    cleanupTimersRef.current.push(songTimer);

    spawnCelebrationConfetti(60);
    spawnCelebrationBalloons(10, true);
    spawnCelebrationSparkles(24);
  };

  const startHold = (e?: React.PointerEvent<HTMLElement>) => {
    if (blownTriggeredRef.current) return;
    onFirstInteraction?.();

    if (!allSmallCandlesOut) {
      setHintMessage('Pop all 4 floating hearts around the cake first ♡');
      return;
    }

    if (e) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if synthetic event lacks active pointerId
      }
    }
    cancelAnimationFrame(holdRafRef.current);
    setIsHolding(true);
    setHintMessage('Keep holding... make your birthday wish ♡');
    holdStartRef.current = performance.now();

    const step = (now: number) => {
      if (holdStartRef.current === null || blownTriggeredRef.current) return;
      const elapsed = now - holdStartRef.current;
      const { ratio, completed } = computeHoldProgress(
        elapsed,
        CANDLE_HOLD_DURATION_MS
      );
      setHoldProgress(ratio);
      if (completed) {
        completeCandleBlow();
        return;
      }
      holdRafRef.current = requestAnimationFrame(step);
    };

    holdRafRef.current = requestAnimationFrame(step);
  };

  const cancelHoldEarly = () => {
    if (blownTriggeredRef.current || holdStartRef.current === null) return;
    cancelAnimationFrame(holdRafRef.current);
    holdStartRef.current = null;
    setIsHolding(false);
    setHoldProgress(0);
    setHintMessage(
      'Hold steadily for 2 seconds to blow out the big candle ♡'
    );
  };

  const handleScenePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 16;
    const ny = (e.clientY / window.innerHeight - 0.5) * 12;
    setParallax({ x: nx, y: ny });
  };

  const handleHoldKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.repeat) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      startHold();
    }
  };

  const handleHoldKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      cancelHoldEarly();
    }
  };

  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - holdProgress);

  const isCelebrating = candlesBlown && songState.phase === 'celebrating';
  const isFinished = candlesBlown && songState.phase === 'finished';
  const activePhrase = phrases[songState.activePhraseIndex] ?? phrases[0];

  return (
    <section
      aria-label="Romantic Birthday Cake Wish Scene"
      data-testid="scene-experience"
      data-celebration-phase={songState.phase}
      onPointerMove={handleScenePointerMove}
      className="relative w-full min-h-[100dvh] overflow-hidden flex flex-col items-center justify-center px-4 sm:px-8 pt-16 sm:pt-20 pb-10 select-none"
      style={{
        background: isFinished
          ? 'radial-gradient(circle at 50% 35%, #fff9f4 0%, #f5e5ea 48%, #e9cfd8 100%)'
          : 'radial-gradient(circle at 50% 28%, #fcf7f3 0%, #f5e7e9 48%, #ebd5db 100%)',
      }}
    >
      {/* Subtle interactive parallax champagne-rose glow layers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full bg-[#e6bcc9]/28 blur-3xl transition-transform duration-300 ease-out"
          style={{
            transform: `translate(calc(-50% + ${parallax.x * 0.8}px), ${
              parallax.y * 0.8
            }px)`,
          }}
        />
        <div
          className="absolute bottom-[-120px] right-[-80px] w-[420px] h-[420px] rounded-full bg-[#ebd4b1]/26 blur-3xl transition-transform duration-300 ease-out"
          style={{
            transform: `translate(${-parallax.x * 0.6}px, ${
              -parallax.y * 0.6
            }px)`,
          }}
        />
      </div>

      {/* Romantic corner bunting garlands in muted dusty-rose and cream */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 120"
        className="pointer-events-none absolute top-0 left-0 w-32 sm:w-56 h-auto opacity-80"
      >
        <path
          d="M -4 8 Q 110 78 248 6"
          fill="none"
          stroke="#b87e90"
          strokeWidth="1.5"
        />
        {[
          { x: 24, y: 24, ang: 24, c: '#cf8da1' },
          { x: 64, y: 40, ang: 16, c: '#ead0d7' },
          { x: 108, y: 46, ang: 2, c: '#b3617a' },
          { x: 152, y: 42, ang: -14, c: '#ead0d7' },
          { x: 196, y: 28, ang: -24, c: '#cf8da1' },
        ].map((flag, idx) => (
          <polygon
            key={idx}
            points="-12,0 12,0 0,24"
            fill={flag.c}
            transform={`translate(${flag.x}, ${flag.y}) rotate(${flag.ang})`}
          />
        ))}
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 260 120"
        className="pointer-events-none absolute top-0 right-0 w-32 sm:w-56 h-auto opacity-80 -scale-x-100"
      >
        <path
          d="M -4 8 Q 110 78 248 6"
          fill="none"
          stroke="#b87e90"
          strokeWidth="1.5"
        />
        {[
          { x: 24, y: 24, ang: 24, c: '#ead0d7' },
          { x: 64, y: 40, ang: 16, c: '#cf8da1' },
          { x: 108, y: 46, ang: 2, c: '#b3617a' },
          { x: 152, y: 42, ang: -14, c: '#cf8da1' },
          { x: 196, y: 28, ang: -24, c: '#ead0d7' },
        ].map((flag, idx) => (
          <polygon
            key={idx}
            points="-12,0 12,0 0,24"
            fill={flag.c}
            transform={`translate(${flag.x}, ${flag.y}) rotate(${flag.ang})`}
          />
        ))}
      </svg>

      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
        aria-hidden="true"
      />

      {!isFinished ? (
        <div className="relative z-20 w-full max-w-2xl mx-auto flex flex-col items-center text-center">
          {/* Header switches smoothly into Live Birthday Song & Lyrics when candles go out */}
          {!isCelebrating ? (
            <>
              <p
                className="animate-text-reveal font-calligraphy text-3xl sm:text-4xl text-[#9b3d59] leading-tight"
                style={{ animationDelay: '0.12s' }}
              >
                Make a Birthday Wish
              </p>
              <h2
                aria-label={`For ${birthdayPerson}`}
                className="animate-badge-expand mt-2 inline-flex items-center gap-2 px-5 py-1 rounded-full bg-white/75 border border-[#e3c4ce] shadow-sm font-display-serif text-base sm:text-xl font-semibold text-[#552b38] tracking-[0.14em] uppercase"
                style={{ animationDelay: '0.32s' }}
              >
                <span className="text-[#c19256] text-xs" aria-hidden="true">
                  ✦
                </span>
                <span>
                  For{' '}
                  {birthdayPerson.split('').map((char, idx) => (
                    <span
                      key={`${char}-${idx}`}
                      aria-hidden="true"
                      className="inline-block animate-letter-drop"
                      style={{
                        animationDelay: `${(0.48 + idx * 0.05).toFixed(3)}s`,
                      }}
                    >
                      {char}
                    </span>
                  ))}
                </span>
                <span className="text-[#c19256] text-xs" aria-hidden="true">
                  ✦
                </span>
              </h2>
            </>
          ) : (
            <div
              data-testid="birthday-lyrics"
              className="animate-celebration-in w-full max-w-xl flex flex-col items-center"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/80 border border-[#e3c4ce] text-[#9b3d59] text-xs font-medium tracking-[0.2em] uppercase shadow-sm">
                <Music className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                <span>Now Singing For {birthdayPerson}</span>
              </div>

              <div className="mt-2.5 w-full rounded-2xl bg-white/82 backdrop-blur-sm border border-[#e6ccd5] shadow-[0_14px_34px_rgba(110,48,68,0.12)] px-4 sm:px-7 py-3 sm:py-4">
                <p
                  key={activePhrase.index}
                  className="animate-text-reveal font-calligraphy text-3xl sm:text-4xl text-[#9b3d59] leading-snug"
                >
                  {activePhrase.text}
                </p>
                <p className="mt-1 font-letter-body text-xs sm:text-sm text-[#7a4b5a] tracking-wide">
                  &ldquo;Happy Birthday to You, Happy Birthday to You...&rdquo;
                </p>
                {/* Song celebration progress bar */}
                <div className="mt-2.5 mx-auto w-44 h-1 rounded-full bg-[#efd9e0] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#b85d78] to-[#e4bc78] transition-all duration-150"
                    style={{ width: `${Math.round(songState.progress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Interactive Layered Birthday Cake + 4 Floating Love Hearts */}
          <div
            className={`relative w-full flex items-center justify-center transition-all duration-500 ${
              isCelebrating
                ? 'mt-2 sm:mt-3 max-w-[270px]'
                : 'mt-4 sm:mt-5 max-w-[440px]'
            }`}
          >
            {/* 4 Floating Glowing Love Hearts representing the 4 smaller candles */}
            {!candlesBlown && !isCelebrating && (
              <div
                aria-label="Floating hearts for the four small candles"
                className="pointer-events-none absolute inset-0 z-30"
              >
                {FLOATING_HEARTS.map((heart) => {
                  const isPopped = poppedHearts[heart.id];
                  const isPopping = poppingHearts[heart.id];
                  if (isPopped) return null;

                  return (
                    <button
                      key={heart.id}
                      type="button"
                      onClick={(e) => handlePopHeart(heart.id, e)}
                      disabled={isPopping}
                      data-testid={`floating-heart-${heart.id}`}
                      aria-label={`Pop floating heart ${heart.id + 1} to extinguish small candle ${heart.id + 1}`}
                      style={{ animationDelay: heart.delay }}
                      className={`pointer-events-auto group absolute ${heart.positionClass} w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-transparent border-0 p-0 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] ${
                        isPopping ? 'animate-heart-pop' : 'animate-cake-heart'
                      }`}
                    >
                      {/* Soft romantic glow aura behind floating heart */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full bg-radial from-[#f585aa]/55 via-[#f7bfd1]/25 to-transparent blur-md transition-transform duration-300 group-hover:scale-125"
                      />
                      <svg
                        viewBox="0 0 40 38"
                        className="relative w-9 h-9 sm:w-11 sm:h-11 overflow-visible drop-shadow-[0_6px_14px_rgba(176,56,96,0.34)] transition-transform duration-200 group-hover:scale-115 group-active:scale-90"
                        aria-hidden="true"
                      >
                        <defs>
                          <radialGradient
                            id={heart.gradientId}
                            cx="38%"
                            cy="32%"
                            r="68%"
                          >
                            <stop offset="0%" stopColor="#ffc7da" />
                            <stop offset="45%" stopColor="#eb5e8c" />
                            <stop offset="100%" stopColor="#b02a58" />
                          </radialGradient>
                        </defs>
                        <path
                          d="M 20 35.2 C 20 35.2 4 24.4 4 12.8 C 4 7.1 8.5 2.8 14 2.8 C 17.3 2.8 19.1 4.6 20 6.4 C 20.9 4.6 22.7 2.8 26 2.8 C 31.5 2.8 36 7.1 36 12.8 C 36 24.4 20 35.2 20 35.2 Z"
                          fill={`url(#${heart.gradientId})`}
                          stroke="#fff7fa"
                          strokeWidth="1.4"
                        />
                        {/* Glossy highlight */}
                        <ellipse
                          cx="13.2"
                          cy="11.2"
                          rx="3.4"
                          ry="1.9"
                          transform="rotate(-32 13.2 11.2)"
                          fill="rgba(255, 250, 252, 0.65)"
                        />
                      </svg>
                    </button>
                  );
                })}
              </div>
            )}

            <div
              data-testid="cake-area"
              onPointerDown={startHold}
              onPointerUp={cancelHoldEarly}
              onPointerCancel={cancelHoldEarly}
              className={`relative flex items-center justify-center touch-none transition-all duration-500 ${
                allSmallCandlesOut && !candlesBlown ? 'cursor-pointer' : 'cursor-default'
              } ${
                isCelebrating
                  ? 'w-[210px] sm:w-[270px] h-[175px] sm:h-[215px]'
                  : 'w-[255px] sm:w-[340px] h-[225px] sm:h-[285px]'
              }`}
            >
              {!candlesBlown && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-56 h-32 rounded-full transition-opacity duration-300"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255, 224, 148, 0.44) 0%, rgba(255, 192, 168, 0.14) 55%, transparent 75%)',
                    opacity: isHolding
                      ? Math.max(0.25, 1 - holdProgress * 0.7)
                      : 0.65 + (4 - poppedCount) * 0.08,
                  }}
                />
              )}

              <svg
                viewBox="0 0 320 275"
                className="w-full h-full overflow-visible drop-shadow-[0_18px_32px_rgba(110,48,68,0.14)]"
                role="img"
                aria-label={
                  candlesBlown
                    ? 'Birthday cake with all five candles extinguished and rising smoke wisps'
                    : 'Layered dusty-rose and cream birthday cake with four small candles around one large center candle'
                }
              >
                <defs>
                  <linearGradient id="spongeBottom" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#6b414a" />
                    <stop offset="50%" stopColor="#83535e" />
                    <stop offset="100%" stopColor="#5f3740" />
                  </linearGradient>
                  <linearGradient id="spongeMid" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#b0657c" />
                    <stop offset="50%" stopColor="#ca8499" />
                    <stop offset="100%" stopColor="#a0566d" />
                  </linearGradient>
                  <linearGradient id="spongeTop" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#ead0d8" />
                    <stop offset="50%" stopColor="#f8e8ed" />
                    <stop offset="100%" stopColor="#e2c2cc" />
                  </linearGradient>
                  <linearGradient id="icingCream" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fffaf7" />
                    <stop offset="100%" stopColor="#f8eae8" />
                  </linearGradient>
                  <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(255, 224, 130, 0.74)" />
                    <stop offset="60%" stopColor="rgba(255, 168, 92, 0.28)" />
                    <stop offset="100%" stopColor="rgba(255, 168, 92, 0)" />
                  </radialGradient>
                </defs>

                <g className="animate-cake-plate">
                  <ellipse cx="160" cy="248" rx="112" ry="12" fill="rgba(130,36,68,0.12)" />
                  <path
                    d="M 134 236 L 186 236 L 196 247 L 124 247 Z"
                    fill="#f4dce4"
                    stroke="#ddb7c5"
                    strokeWidth="1.2"
                  />
                  <ellipse
                    cx="160"
                    cy="232"
                    rx="126"
                    ry="14"
                    fill="#fffaf7"
                    stroke="#e2c0cc"
                    strokeWidth="1.5"
                  />
                  <ellipse
                    cx="160"
                    cy="230"
                    rx="108"
                    ry="8"
                    fill="none"
                    stroke="#f0d3dc"
                    strokeWidth="1"
                  />
                </g>

                <g className="animate-cake-layer-1">
                  <rect x="62" y="186" width="196" height="42" rx="12" fill="url(#spongeBottom)" />
                  <ellipse cx="160" cy="186" rx="98" ry="10" fill="#9d5967" />
                  <path
                    d="M 62 206 Q 160 214 258 206"
                    fill="none"
                    stroke="#ffe9f0"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </g>

                <g className="animate-cake-layer-2">
                  <rect x="76" y="148" width="168" height="38" rx="11" fill="url(#spongeMid)" />
                  <ellipse cx="160" cy="148" rx="84" ry="9" fill="#eb8ba9" />
                  <path
                    d="M 76 167 Q 160 174 244 167"
                    fill="none"
                    stroke="#fff2f6"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>

                <g className="animate-cake-layer-3">
                  <rect x="92" y="112" width="136" height="36" rx="10" fill="url(#spongeTop)" />
                  <ellipse cx="160" cy="112" rx="68" ry="8" fill="#fff0f4" />
                </g>

                <g className="animate-cake-icing">
                  <path
                    d="M 90 112
                       C 90 102, 230 102, 230 112
                       L 230 124
                       C 224 134, 214 134, 210 122
                       C 206 116, 198 118, 195 130
                       C 192 142, 180 142, 177 125
                       C 173 116, 165 118, 162 135
                       C 158 148, 146 146, 144 126
                       C 140 116, 131 118, 128 131
                       C 124 141, 114 139, 111 124
                       C 107 117, 98 118, 94 127
                       C 91 132, 90 126, 90 122 Z"
                    fill="url(#icingCream)"
                    stroke="#f2c9d7"
                    strokeWidth="1.2"
                  />
                  <circle cx="116" cy="113" r="3" fill="#e9497e" />
                  <circle cx="140" cy="110" r="2.6" fill="#f7c873" />
                  <circle cx="160" cy="114" r="3.2" fill="#e9497e" />
                  <circle cx="182" cy="110" r="2.6" fill="#f7c873" />
                  <circle cx="204" cy="113" r="3" fill="#e9497e" />
                </g>

                {/* Five Candles: 4 smaller candles surrounding 1 prominent large center candle */}
                <g className="animate-cake-candles">
                  {SMALL_CANDLES.map((candle) => {
                    const topY = 108 - candle.h;
                    const isLit = smallCandlesLit[candle.id];
                    const isExtinguishing = extinguishingSmall[candle.id];
                    return (
                      <g
                        key={candle.id}
                        data-testid={`small-candle-${candle.id}`}
                        data-candle-lit={isLit ? 'true' : 'false'}
                      >
                        <rect
                          x={candle.x - 3.6}
                          y={topY}
                          width="7.2"
                          height={candle.h}
                          rx="3"
                          fill="#fff9f5"
                          stroke="#ebcad6"
                          strokeWidth="1"
                        />
                        <line
                          x1={candle.x - 3.2}
                          y1={topY + 9}
                          x2={candle.x + 3.2}
                          y2={topY + 14}
                          stroke={candle.stripe}
                          strokeWidth="2.1"
                        />
                        <line
                          x1={candle.x - 3.2}
                          y1={topY + 19}
                          x2={candle.x + 3.2}
                          y2={topY + 24}
                          stroke={candle.stripe}
                          strokeWidth="2.1"
                        />
                        <line
                          x1={candle.x}
                          y1={topY}
                          x2={candle.x}
                          y2={topY - 5}
                          stroke="#4a2831"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                        />

                        {(isLit || isExtinguishing) && (
                          <g
                            className={
                              isExtinguishing ? 'animate-flame-extinguish' : ''
                            }
                          >
                            <circle
                              cx={candle.x}
                              cy={topY - 13}
                              r="14"
                              fill="url(#flameGlow)"
                              className="animate-flame-halo"
                            />
                            <path
                              d={`M ${candle.x} ${topY - 22}
                                 C ${candle.x + 5.5} ${topY - 14.5}, ${
                                candle.x + 4.8
                              } ${topY - 6}, ${candle.x} ${topY - 5}
                                 C ${candle.x - 4.8} ${topY - 6}, ${
                                candle.x - 5.5
                              } ${topY - 14.5}, ${candle.x} ${topY - 22} Z`}
                              fill="#ff9e2c"
                              className="animate-flame-sway"
                              style={{ animationDelay: `${candle.id * 0.18}s` }}
                            />
                            <path
                              d={`M ${candle.x} ${topY - 17}
                                 C ${candle.x + 2.8} ${topY - 12}, ${
                                candle.x + 2.4
                              } ${topY - 7}, ${candle.x} ${topY - 6}
                                 C ${candle.x - 2.4} ${topY - 7}, ${
                                candle.x - 2.8
                              } ${topY - 12}, ${candle.x} ${topY - 17} Z`}
                              fill="#fff3a8"
                            />
                          </g>
                        )}

                        {!isLit && (
                          <g>
                            <circle
                              cx={candle.x}
                              cy={topY - 5}
                              r="1.5"
                              fill="#e85d3f"
                              opacity="0.65"
                            />
                            <path
                              d={`M ${candle.x} ${topY - 6}
                                 C ${candle.x - 5} ${topY - 16}, ${
                                candle.x + 6
                              } ${topY - 26}, ${candle.x - 2} ${topY - 38}
                                 C ${candle.x - 7} ${topY - 46}, ${
                                candle.x + 4
                              } ${topY - 56}, ${candle.x + 2} ${topY - 64}`}
                              fill="none"
                              stroke="rgba(130, 96, 108, 0.52)"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              className="animate-smoke-rise"
                            />
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Prominent Large Center Candle */}
                  {(() => {
                    const cx = 160;
                    const ch = 54;
                    const topY = 108 - ch;
                    return (
                      <g
                        data-testid="center-large-candle"
                        data-candle-lit={!candlesBlown ? 'true' : 'false'}
                      >
                        <rect
                          x={cx - 6.2}
                          y={topY}
                          width="12.4"
                          height={ch}
                          rx="4.2"
                          fill="#fff9f5"
                          stroke="#e6bccb"
                          strokeWidth="1.2"
                        />
                        {/* Gold collar & rose stripes distinguishing the center candle */}
                        <rect
                          x={cx - 6.2}
                          y={topY + 4}
                          width="12.4"
                          height="3.5"
                          rx="1.5"
                          fill="#efd29b"
                        />
                        <line
                          x1={cx - 5.4}
                          y1={topY + 14}
                          x2={cx + 5.4}
                          y2={topY + 21}
                          stroke="#d6336c"
                          strokeWidth="2.9"
                        />
                        <line
                          x1={cx - 5.4}
                          y1={topY + 28}
                          x2={cx + 5.4}
                          y2={topY + 35}
                          stroke="#d6336c"
                          strokeWidth="2.9"
                        />
                        <line
                          x1={cx - 5.4}
                          y1={topY + 42}
                          x2={cx + 5.4}
                          y2={topY + 49}
                          stroke="#d6336c"
                          strokeWidth="2.9"
                        />
                        <line
                          x1={cx}
                          y1={topY}
                          x2={cx}
                          y2={topY - 7}
                          stroke="#4a2831"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />

                        {(!candlesBlown || centerExtinguishing) && (
                          <g
                            className={
                              centerExtinguishing ? 'animate-flame-extinguish' : ''
                            }
                            style={{
                              transformOrigin: `${cx}px ${topY - 7}px`,
                              transform: isHolding
                                ? `rotate(${12}deg) scale(${
                                    1 - holdProgress * 0.28
                                  })`
                                : 'rotate(0deg) scale(1)',
                              transition: 'transform 160ms ease-out',
                            }}
                          >
                            <circle
                              cx={cx}
                              cy={topY - 19}
                              r="22"
                              fill="url(#flameGlow)"
                              className="animate-flame-halo"
                            />
                            <path
                              d={`M ${cx} ${topY - 32}
                                 C ${cx + 8.5} ${topY - 21}, ${cx + 7.5} ${
                                topY - 8
                              }, ${cx} ${topY - 7}
                                 C ${cx - 7.5} ${topY - 8}, ${cx - 8.5} ${
                                topY - 21
                              }, ${cx} ${topY - 32} Z`}
                              fill="#ff9e2c"
                              className={
                                isHolding ? 'animate-flame-flutter' : 'animate-flame-sway'
                              }
                            />
                            <path
                              d={`M ${cx} ${topY - 24}
                                 C ${cx + 4.2} ${topY - 16.5}, ${
                                cx + 3.6
                              } ${topY - 9}, ${cx} ${topY - 8}
                                 C ${cx - 3.6} ${topY - 9}, ${cx - 4.2} ${
                                topY - 16.5
                              }, ${cx} ${topY - 24} Z`}
                              fill="#fff3a8"
                            />
                          </g>
                        )}

                        {candlesBlown && (
                          <g>
                            <circle
                              cx={cx}
                              cy={topY - 7}
                              r="2"
                              fill="#e85d3f"
                              opacity="0.7"
                            />
                            <path
                              d={`M ${cx} ${topY - 8}
                                 C ${cx - 8} ${topY - 22}, ${
                                cx + 9
                              } ${topY - 36}, ${cx - 3} ${topY - 52}
                                 C ${cx - 10} ${topY - 62}, ${
                                cx + 5
                              } ${topY - 74}, ${cx + 2} ${topY - 84}`}
                              fill="none"
                              stroke="rgba(130, 96, 108, 0.56)"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              className="animate-smoke-rise"
                            />
                          </g>
                        )}
                      </g>
                    );
                  })()}
                </g>
              </svg>
            </div>
          </div>

          {/* 4-Heart Progress Gate -> Press-and-hold interaction -> Dancing/Clapping/Cheering Birthday Characters */}
          {!isCelebrating ? (
            <div className="mt-4 flex flex-col items-center">
              {!allSmallCandlesOut ? (
                <div
                  data-testid="hearts-progress-gate"
                  className="min-h-[68px] px-6 py-3 rounded-full bg-white/82 border border-[#e3c4ce] shadow-[0_10px_24px_rgba(110,48,68,0.1)] flex items-center gap-3.5"
                >
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {smallCandlesLit.map((lit, i) => (
                      <Heart
                        key={i}
                        className={`w-4 h-4 transition-all duration-300 ${
                          !lit
                            ? 'text-[#b5486b] fill-[#b5486b] scale-110'
                            : 'text-[#d9b3bf] fill-[#f7e7ec]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-left">
                    <span className="block text-sm font-display-serif font-semibold text-[#5a2536]">
                      Hearts Popped: {poppedCount} / 4
                    </span>
                    <span className="block text-[11px] uppercase tracking-[0.16em] text-[#8d5d6c]">
                      Pop all 4 hearts to unlock center candle
                    </span>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="cake-hold-btn"
                  onPointerDown={startHold}
                  onPointerUp={cancelHoldEarly}
                  onPointerLeave={cancelHoldEarly}
                  onPointerCancel={cancelHoldEarly}
                  onKeyDown={handleHoldKeyDown}
                  onKeyUp={handleHoldKeyUp}
                  aria-label="Press and hold for 2 seconds to blow out the large center birthday candle"
                  className="animate-celebration-in group relative min-h-[76px] px-7 py-3 rounded-full bg-white/88 hover:bg-white border border-[#e0c4cd] shadow-[0_12px_30px_rgba(110,48,68,0.14)] flex items-center gap-4 touch-none cursor-pointer transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#963b57]"
                >
                  <div className="relative w-[54px] h-[54px] flex items-center justify-center shrink-0">
                    <svg
                      viewBox="0 0 76 76"
                      className="w-full h-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="38"
                        cy="38"
                        r={ringRadius}
                        fill="none"
                        stroke="#eed8df"
                        strokeWidth="5"
                      />
                      <circle
                        cx="38"
                        cy="38"
                        r={ringRadius}
                        fill="none"
                        stroke="#9e405c"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringDashOffset}
                      />
                    </svg>
                    <Sparkles
                      className={`absolute w-5 h-5 transition-transform duration-200 ${
                        isHolding
                          ? 'text-[#963b57] scale-110'
                          : 'text-[#b5647c]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="text-left">
                    <span className="block text-sm sm:text-base font-display-serif font-semibold text-[#5a2536]">
                      {isHolding
                        ? `Blowing... ${Math.round(holdProgress * 100)}%`
                        : 'Press & Hold'}
                    </span>
                    <span className="block text-[11px] uppercase tracking-[0.18em] text-[#8d5d6c]">
                      Hold for 2 seconds for big candle
                    </span>
                  </div>
                </button>
              )}

              <p
                data-testid="cake-hint-text"
                aria-live="polite"
                className="animate-text-reveal mt-4 font-letter-body text-sm sm:text-base text-[#6d3748] max-w-md"
                style={{ animationDelay: '0.92s' }}
              >
                {hintMessage}
              </p>
            </div>
          ) : (
            <div className="mt-2 sm:mt-3 flex flex-col items-center animate-celebration-in">
              <BirthdayCelebrationCharacters
                phase={songState.phase}
                beatIndex={songState.beatIndex}
                beatPulse={songState.beatPulse}
              />
              <p
                data-testid="cake-hint-text"
                aria-live="polite"
                className="mt-1 font-display-serif italic text-sm sm:text-base text-[#7c354c]"
              >
                {hintMessage}
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Grand Final Animation Keepsake Card after Happy Birthday song finishes */
        <div
          data-testid="final-celebration-ending"
          className="animate-celebration-in relative z-20 w-full max-w-xl mx-auto flex flex-col items-center text-center"
        >
          <div className="w-full rounded-3xl bg-white/88 backdrop-blur-md border border-[#e6ccd5] shadow-[0_24px_60px_rgba(110,48,68,0.16)] px-6 sm:px-10 py-8 sm:py-10">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-[#be5d7a] to-[#8f344f] shadow-md mb-4">
              <Heart className="w-6 h-6 text-white fill-white animate-heart-pulse" aria-hidden="true" />
            </div>

            <p
              className="animate-text-reveal text-xs uppercase tracking-[0.26em] text-[#965c6e] font-medium"
              style={{ animationDelay: '0.1s' }}
            >
              A Little Surprise, Made With Love ♡
            </p>

            <h2
              aria-label={`Happy Birthday ${birthdayPerson}`}
              className="mt-2 text-[#9b3d59]"
            >
              <span
                className="inline-block animate-text-reveal font-calligraphy text-4xl sm:text-6xl leading-none"
                style={{ animationDelay: '0.22s' }}
              >
                Happy Birthday,{' '}
              </span>
              <span className="inline-block font-display-serif font-bold tracking-[0.12em] text-2xl sm:text-4xl ml-1">
                {birthdayPerson.split('').map((char, idx) => (
                  <span
                    key={`${char}-${idx}`}
                    aria-hidden="true"
                    className="inline-block animate-letter-drop"
                    style={{
                      animationDelay: `${(0.38 + idx * 0.055).toFixed(3)}s`,
                    }}
                  >
                    {char}
                  </span>
                ))}
              </span>
            </h2>

            <p
              data-testid="cake-hint-text"
              className="animate-text-reveal mt-3 font-letter-body text-sm sm:text-base text-[#5a313d] max-w-md mx-auto leading-relaxed"
              style={{ animationDelay: '0.72s' }}
            >
              May your year bloom with endless love, laughter, and every dream your heart holds ♡
            </p>

            <div className="mt-5">
              <BirthdayCelebrationCharacters
                phase="finished"
                beatIndex={0}
                beatPulse={0}
              />
            </div>

            <div
              className="animate-text-reveal mt-6 flex flex-col items-center gap-3"
              style={{ animationDelay: '0.92s' }}
            >
              {secretUnlocked && onOpenSecretMessage ? (
                <button
                  type="button"
                  data-testid="open-secret-message-btn"
                  onClick={onOpenSecretMessage}
                  className="min-h-[50px] inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-sm sm:text-base font-medium tracking-wide shadow-[0_12px_28px_rgba(155,61,89,0.28)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#963b57] whitespace-nowrap"
                >
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Open Your Secret Message</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="replay-from-cake-btn"
                  onClick={onReplay}
                  className="min-h-[48px] inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-sm font-medium tracking-wide shadow-[0_10px_24px_rgba(155,61,89,0.25)] hover:brightness-105 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#963b57]"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Replay From Start ♡</span>
                </button>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {secretUnlocked && (
                  <button
                    type="button"
                    data-testid="replay-from-cake-btn"
                    onClick={onReplay}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#faf1f4] hover:bg-[#f4e2e8] text-[#76374b] border border-[#dec0c9] text-xs font-medium tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57]"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Replay From Start</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onBackToLetter}
                  data-testid="cake-back-to-letter-btn"
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#faf1f4] hover:bg-[#f4e2e8] text-[#76374b] border border-[#dec0c9] text-xs font-medium tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57]"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Read Letter Again</span>
                </button>

                {onViewTree && (
                  <button
                    type="button"
                    onClick={onViewTree}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#faf1f4] hover:bg-[#f4e2e8] text-[#76374b] border border-[#dec0c9] text-xs font-medium tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57]"
                  >
                    <Trees className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Blossom Tree</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
