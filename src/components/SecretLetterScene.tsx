import { useEffect, useState } from 'react';
import { Heart, Mail, RotateCcw, Sparkles, Trees } from 'lucide-react';
import {
  birthdayPerson,
  secretStoryPlaceholder,
  secretStoryTitle,
} from '../config/birthdayConfig';
import { playSoftChime } from '../utils/soundEffects';

interface SecretLetterSceneProps {
  onBackToLetter: () => void;
  onBackToTree: () => void;
  onReplay: () => void;
  soundEnabled?: boolean;
}

/**
 * Step 6: Reveals the actual Secret Message ONLY after password verification,
 * the virtual cake celebration, and clicking "Open Your Secret Message".
 * The letter starts positioned below the bottom of the screen and glides smoothly
 * upward into the center of the viewport with fade and gentle scale transitions.
 */
export function SecretLetterScene({
  onBackToLetter,
  onBackToTree,
  onReplay,
  soundEnabled = false,
}: SecretLetterSceneProps) {
  const [hasSettled, setHasSettled] = useState(false);

  useEffect(() => {
    playSoftChime('open', soundEnabled);
    const settleTimer = window.setTimeout(() => {
      setHasSettled(true);
    }, 1200);
    return () => {
      window.clearTimeout(settleTimer);
    };
  }, [soundEnabled]);

  const secretParagraphs = secretStoryPlaceholder
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      aria-label={`Secret Message for ${birthdayPerson}`}
      data-testid="scene-secret-letter"
      className="animate-secret-backdrop relative min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto px-4 sm:px-8 pt-20 pb-16 sm:py-20 flex flex-col items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at 20% 15%, #faf0f1 0%, #f5ebe4 48%, #ebd9de 100%)',
      }}
    >
      {/* Ambient paper grain & floating rose petals matching LetterSection */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 paper-grain opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {[
          { top: '16%', left: '14%', size: 12, delay: '0s', color: '#deb0be' },
          { top: '24%', left: '82%', size: 10, delay: '0.6s', color: '#e9c8d2' },
          { top: '68%', left: '12%', size: 11, delay: '1.1s', color: '#d59cae' },
          { top: '76%', left: '84%', size: 13, delay: '0.4s', color: '#deb0be' },
          { top: '44%', left: '8%', size: 9, delay: '1.5s', color: '#eed7df' },
          { top: '42%', left: '90%', size: 10, delay: '0.9s', color: '#deb0be' },
        ].map((petal, idx) => (
          <span
            key={idx}
            className="absolute rounded-full animate-sparkle-float opacity-60"
            style={{
              top: petal.top,
              left: petal.left,
              width: `${petal.size}px`,
              height: `${Math.round(petal.size * 0.62)}px`,
              backgroundColor: petal.color,
              transform: `rotate(${idx * 28 - 35}deg)`,
              animationDelay: petal.delay,
            }}
          />
        ))}
      </div>

      {/* Stage clips only during the bottom-up arrival so no transient vertical scrollbar appears */}
      <div
        className={`relative z-10 w-full max-w-2xl mx-auto ${
          hasSettled ? 'overflow-visible' : 'overflow-hidden'
        }`}
      >
        <article
          data-testid="secret-heart-message"
          onAnimationEnd={() => setHasSettled(true)}
          className="animate-secret-letter-rise relative rounded-3xl bg-[#fffaf6]/96 border border-[#e6ccd4] shadow-[0_24px_60px_rgba(110,48,68,0.14)] px-6 sm:px-12 py-9 sm:py-12"
        >
          {/* Subtle envelope-inspired top V fold accent & romantic sparkles */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 44"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-0 w-full h-7 sm:h-9 opacity-55"
          >
            <path
              d="M 16 2 L 300 38 L 584 2"
              fill="none"
              stroke="#e5c6d0"
              strokeWidth="1.4"
            />
          </svg>
          <Sparkles
            aria-hidden="true"
            className="pointer-events-none absolute top-5 right-6 w-4 h-4 text-[#cfa368]/75 animate-sparkle-float"
          />

          {/* Wax-seal crest */}
          <div className="flex flex-col items-center text-center pb-7 border-b border-[#eedae0]">
            <div
              aria-hidden="true"
              className="w-12 h-12 rounded-full bg-gradient-to-br from-[#be5d7a] to-[#8f344f] flex items-center justify-center shadow-md mb-4"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </div>
            <p className="text-xs uppercase tracking-[0.26em] text-[#965c6e] font-medium">
              Secret Story Keepsake
            </p>
            <h2 className="mt-2 font-display-serif italic text-2xl sm:text-3xl text-[#9b3d59] text-balance">
              {secretStoryTitle}
            </h2>
          </div>

          {/* Preserved Secret Story Keepsake Card */}
          <div className="mt-7 rounded-2xl bg-gradient-to-br from-[#fbf0f4] via-[#fffaf7] to-[#f6e6ec] border-2 border-dashed border-[#ddb8c4] px-5 sm:px-9 py-7 sm:py-9 text-center shadow-[inset_0_0_24px_rgba(180,110,134,0.08)]">
            <div className="space-y-6 font-letter-body text-[16px] sm:text-[17.5px] leading-[1.9] text-[#4b2030]">
              {secretParagraphs.map((line, i) => {
                const isSpecialHighlight = line === '--something speacial!';
                const isPreClosing = line === 'or akhribaat...';
                const isOwnHeartLine = line === 'Tumhe kabhi khona nehi chahta 🤍';
                const isFinalPrayer = i === secretParagraphs.length - 1;

                if (isSpecialHighlight) {
                  return (
                    <div
                      key={i}
                      data-testid="secret-special-highlight"
                      className="py-1 flex items-center justify-center gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-8 sm:w-12 bg-[#dfb7c4]"
                      />
                      <p className="font-display-serif italic font-medium text-[18px] sm:text-[21px] text-[#9b3d59] tracking-wide bg-[#fae9ef]/70 px-4 py-1.5 rounded-xl">
                        {line}
                      </p>
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-8 sm:w-12 bg-[#dfb7c4]"
                      />
                    </div>
                  );
                }

                if (isPreClosing) {
                  return (
                    <p
                      key={i}
                      className="font-display-serif italic text-[17px] sm:text-[18.5px] text-[#83364f] pt-1"
                    >
                      {line}
                    </p>
                  );
                }

                if (isOwnHeartLine) {
                  return (
                    <p
                      key={i}
                      data-testid="secret-heart-line"
                      className="pt-5 border-t border-[#e8cbd5] font-display-serif font-semibold text-[18px] sm:text-[21px] leading-[1.75] text-[#7c223f]"
                    >
                      {line}
                    </p>
                  );
                }

                if (isFinalPrayer) {
                  return (
                    <p
                      key={i}
                      data-testid="secret-closing-line"
                      className="font-display-serif italic font-medium text-[17px] sm:text-[19px] leading-[1.85] text-[#6d263e] bg-[#fae9ef]/55 rounded-2xl px-4 sm:px-6 py-4"
                    >
                      {line}
                    </p>
                  );
                }

                return (
                  <p key={i} className="whitespace-pre-line">
                    {line}
                  </p>
                );
              })}
            </div>
          </div>

          {/* Navigation actions */}
          <div className="mt-8 pt-6 border-t border-[#eedae0] flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBackToLetter}
              data-testid="secret-back-to-letter-btn"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#faf1f4] hover:bg-[#f4e2e8] text-[#7a374c] border border-[#e3c6cf] text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap shrink-0"
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Read Birthday Letter</span>
            </button>

            <button
              type="button"
              onClick={onBackToTree}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#faf1f4] hover:bg-[#f4e2e8] text-[#7a374c] border border-[#e3c6cf] text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap shrink-0"
            >
              <Trees className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Blossom Tree</span>
            </button>

            <button
              type="button"
              onClick={onReplay}
              data-testid="secret-replay-btn"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-xs sm:text-sm font-medium shadow-[0_10px_24px_rgba(155,61,89,0.22)] hover:brightness-105 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Replay From Start ♡</span>
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
