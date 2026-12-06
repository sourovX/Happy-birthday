import { useEffect, useState } from 'react';
import { Cake, Heart, RotateCcw, Sparkles, Trees } from 'lucide-react';
import {
  birthdayMessage,
  birthdayPerson,
  birthdaySubtitle,
  secretStoryTitle,
} from '../config/birthdayConfig';
import { playSoftChime } from '../utils/soundEffects';

interface LetterSectionProps {
  onBackToTree: () => void;
  onGoToCake: () => void;
  onOpenSecretLetter: () => void;
  onReplay: () => void;
  soundEnabled?: boolean;
}

type LetterStage = 'sealed' | 'opening' | 'open';

export function LetterSection({
  onBackToTree,
  onGoToCake,
  onOpenSecretLetter,
  onReplay,
  soundEnabled = false,
}: LetterSectionProps) {
  const [letterStage, setLetterStage] = useState<LetterStage>('sealed');
  const [isLeavingToSecret, setIsLeavingToSecret] = useState(false);

  useEffect(() => {
    if (letterStage !== 'opening') return;
    const timer = window.setTimeout(() => {
      setLetterStage('open');
    }, 820);
    return () => window.clearTimeout(timer);
  }, [letterStage]);

  const handleOpenLetterBox = () => {
    if (letterStage !== 'sealed') return;
    playSoftChime('open', soundEnabled);
    setLetterStage('opening');
  };

  const handleOpenSecretClick = () => {
    if (isLeavingToSecret) return;
    playSoftChime('open', soundEnabled);
    setIsLeavingToSecret(true);
    window.setTimeout(() => {
      onOpenSecretLetter();
    }, 420);
  };

  const paragraphs = birthdayMessage
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      aria-label={`Personal Birthday Letter for ${birthdayPerson}`}
      data-testid="scene-letter"
      className="relative min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto px-4 sm:px-8 pt-20 pb-16 sm:py-20 flex flex-col items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at 20% 15%, #faf0f1 0%, #f5ebe4 48%, #ebd9de 100%)',
      }}
    >
      {/* Subtle decorative ambient paper grain + floating rose petals */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 paper-grain opacity-70"
      />
      {/* Smooth romantic transition curtain when navigating to the Secret Letter Password page */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 bg-[#f6eae7] transition-opacity duration-400 ease-in-out ${
          isLeavingToSecret ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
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

      {/* Stage 1 & 2: Glowing Romantic Letter Box -> Lid Opens & Letter Emerges */}
      <div className="relative z-10 w-full max-w-2xl mx-auto">
        {letterStage !== 'open' ? (
          <div className="min-h-[65dvh] flex flex-col items-center justify-center text-center px-2">
            <p
              className="animate-text-reveal font-display-serif italic text-base sm:text-lg text-[#8d4359] tracking-wide mb-6"
              style={{ animationDelay: '0.08s' }}
            >
              {letterStage === 'opening'
                ? `Unfolding your letter, ${birthdayPerson}...`
                : `A special letter is waiting for you, ${birthdayPerson}`}
            </p>

            <div className="relative w-full max-w-[340px] sm:max-w-[400px] flex items-center justify-center">
              {/* Ambient glowing sparkles & halo around the letter box */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-3xl bg-radial from-[#dfadc0]/30 via-[#f0d8e0]/14 to-transparent blur-xl"
              />
              <Sparkles
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 -left-2 w-5 h-5 text-[#b55a76]/75 animate-sparkle-float"
              />
              <Sparkles
                aria-hidden="true"
                className="pointer-events-none absolute -top-4 right-4 w-4 h-4 text-[#cfa368]/80 animate-sparkle-float"
                style={{ animationDelay: '0.45s' }}
              />
              <Sparkles
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -right-2 w-4 h-4 text-[#cfa368]/80 animate-sparkle-float"
                style={{ animationDelay: '0.8s' }}
              />

              <button
                type="button"
                onClick={handleOpenLetterBox}
                disabled={letterStage !== 'sealed'}
                data-testid="letter-box-btn"
                aria-label={`Tap the letter box to open ${birthdayPerson}'s birthday letter`}
                className="group relative w-full aspect-[4/3] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#963b57] rounded-2xl transition-transform duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ perspective: '1000px' }}
              >
                <div
                  className={`relative w-full h-full ${
                    letterStage === 'sealed' ? 'animate-letterbox-float' : ''
                  }`}
                >
                  {/* Soft ground shadow */}
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-5 inset-x-8 h-6 rounded-full bg-[#7c4154]/16 blur-md transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Envelope Back & Luminous Champagne-Blush Border */}
                  <div className="relative w-full h-full rounded-2xl bg-gradient-to-b from-[#f3dfe5] to-[#ecd0d9] border-2 border-[#e5c3ce] shadow-[0_0_30px_rgba(168,84,112,0.18),0_22px_50px_rgba(102,44,64,0.15)] overflow-visible">
                    {/* Inner folded letter sheet rising out when tapped */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-4 top-3 bottom-3 rounded-xl bg-[#fffaf6] border border-[#ebd3da] shadow-sm flex flex-col items-center justify-start pt-5 px-4 transition-all duration-700 ease-out ${
                        letterStage === 'opening'
                          ? '-translate-y-24 sm:-translate-y-28 scale-[1.03] opacity-100 z-30 shadow-[0_18px_38px_rgba(110,44,66,0.18)]'
                          : 'translate-y-0 scale-100 opacity-95 z-10'
                      }`}
                    >
                      <span className="text-[#9b3d59]">
                        <span className="font-calligraphy text-2xl sm:text-3xl">
                          Dear{' '}
                        </span>
                        <span className="font-display-serif font-semibold tracking-wide text-lg sm:text-xl">
                          {birthdayPerson},
                        </span>
                      </span>
                      <div className="mt-2.5 w-3/4 h-[1px] bg-[#eed9df]" />
                      <div className="mt-2 w-2/3 h-[1px] bg-[#eed9df]/70" />
                    </div>

                    {/* Envelope Front Pocket */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-2xl overflow-hidden z-20 pointer-events-none"
                    >
                      <svg
                        viewBox="0 0 400 300"
                        preserveAspectRatio="none"
                        className="w-full h-full"
                      >
                        <polygon
                          points="0,0 200,155 0,300"
                          fill="#fff7f3"
                          stroke="#e3c6cf"
                          strokeWidth="1.5"
                        />
                        <polygon
                          points="400,0 200,155 400,300"
                          fill="#fbf1ed"
                          stroke="#e3c6cf"
                          strokeWidth="1.5"
                        />
                        <polygon
                          points="0,300 200,136 400,300"
                          fill="#fffaf7"
                          stroke="#dfbec8"
                          strokeWidth="1.5"
                        />
                      </svg>

                      {/* Recipient nameplate */}
                      <div className="absolute inset-x-0 bottom-5 sm:bottom-6 flex flex-col items-center text-center px-4">
                        <span className="text-[10px] uppercase tracking-[0.28em] text-[#8d5c6b]">
                          With Love
                        </span>
                        <span className="mt-0.5 text-[#9b3d59]">
                          <span className="font-calligraphy text-2xl sm:text-3xl">
                            For{' '}
                          </span>
                          <span className="font-display-serif font-bold tracking-wide text-lg sm:text-xl">
                            {birthdayPerson}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Top Triangular Flap */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[56%] origin-top transition-transform duration-600 ease-in-out pointer-events-none"
                      style={{
                        transform:
                          letterStage === 'opening'
                            ? 'rotateX(175deg)'
                            : 'rotateX(0deg)',
                        zIndex: letterStage === 'opening' ? 5 : 30,
                      }}
                    >
                      <svg
                        viewBox="0 0 400 168"
                        preserveAspectRatio="none"
                        className="w-full h-full drop-shadow-[0_4px_10px_rgba(120,52,74,0.08)]"
                      >
                        <polygon
                          points="0,0 400,0 200,164"
                          fill="#fdf4f0"
                          stroke="#dfbec8"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </div>

                    {/* Center Antique-Rose Heart Wax Seal */}
                    <div
                      aria-hidden="true"
                      className={`absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-40 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#c15f7c] to-[#8f344f] border-2 border-[#f7e1e8]/85 shadow-[0_10px_24px_rgba(143,52,79,0.34)] flex items-center justify-center transition-all duration-400 ${
                        letterStage === 'opening'
                          ? 'scale-125 opacity-0'
                          : 'group-hover:scale-110'
                      }`}
                    >
                      <Heart className="w-6 h-6 sm:w-7 sm:h-7 text-white fill-white" />
                    </div>
                  </div>
                </div>
              </button>
            </div>

            <p
              className="animate-text-reveal mt-8 text-xs sm:text-sm uppercase tracking-[0.22em] text-[#7e4758] font-medium"
              style={{ animationDelay: '0.26s' }}
            >
              {letterStage === 'opening'
                ? 'Opening...'
                : 'Tap the letter box to open ♡'}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onBackToTree}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/75 hover:bg-white text-[#76374b] border border-[#dec0c9] text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57]"
              >
                <Trees className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Back to Blossom Tree</span>
              </button>
            </div>
          </div>
        ) : (
          <article className="animate-letter-unfold rounded-3xl bg-[#fffaf6]/96 border border-[#e6ccd4] shadow-[0_24px_60px_rgba(110,48,68,0.12)] px-6 sm:px-12 py-9 sm:py-12">
            {/* Wax-seal crest */}
            <div className="flex flex-col items-center text-center pb-7 border-b border-[#eedae0]">
              <div
                aria-hidden="true"
                className="w-12 h-12 rounded-full bg-gradient-to-br from-[#be5d7a] to-[#8f344f] flex items-center justify-center shadow-md mb-4"
              >
                <Heart className="w-5 h-5 text-white fill-white" />
              </div>
              <p
                className="animate-text-reveal text-xs uppercase tracking-[0.26em] text-[#965c6e] font-medium"
                style={{ animationDelay: '0.12s' }}
              >
                {birthdaySubtitle}
              </p>
              <h2
                aria-label={`Happy Birthday ${birthdayPerson}`}
                className="mt-2 text-[#9b3d59]"
              >
                <span
                  className="inline-block animate-text-reveal font-calligraphy text-4xl sm:text-5xl"
                  style={{ animationDelay: '0.22s' }}
                >
                  Happy Birthday{' '}
                </span>
                <span className="font-display-serif font-bold tracking-wide text-2xl sm:text-3xl inline-block ml-1.5">
                  {birthdayPerson.split('').map((char, idx) => (
                    <span
                      key={`${char}-${idx}`}
                      aria-hidden="true"
                      className="inline-block animate-letter-drop"
                      style={{
                        animationDelay: `${(0.36 + idx * 0.05).toFixed(3)}s`,
                      }}
                    >
                      {char}
                    </span>
                  ))}
                </span>
              </h2>
            </div>

            {/* Main Birthday Letter body paragraphs */}
            <div className="mt-7 space-y-5 font-letter-body text-[15.5px] sm:text-[17px] leading-[1.82] text-[#3d1e27]">
              {paragraphs.map((para, index) => {
                const isSalutation = index === 0;
                const isSignOff = index === paragraphs.length - 1;
                const delaySec = `${(0.32 + Math.min(index, 6) * 0.1).toFixed(2)}s`;

                if (isSalutation) {
                  return (
                    <p
                      key={index}
                      className="animate-text-reveal pt-1 text-[#9b3d59]"
                      style={{ animationDelay: delaySec }}
                    >
                      <span className="font-calligraphy text-3xl sm:text-4xl">
                        Dear{' '}
                      </span>
                      <span className="font-display-serif font-semibold tracking-wide text-xl sm:text-2xl">
                        {para.replace(/^Dear\s+/i, '')}
                      </span>
                    </p>
                  );
                }

                if (isSignOff) {
                  return (
                    <p
                      key={index}
                      className="animate-text-reveal whitespace-pre-line pt-4 font-display-serif italic text-lg sm:text-xl text-[#83334c] border-t border-[#eedae0]"
                      style={{ animationDelay: delaySec }}
                    >
                      {para}
                    </p>
                  );
                }

                return (
                  <p
                    key={index}
                    className="animate-text-reveal whitespace-pre-line"
                    style={{ animationDelay: delaySec }}
                  >
                    {para}
                  </p>
                );
              })}
            </div>

            {/* Secret Story Letter Keepsake Trigger -> navigates to Password Page */}
            <div className="mt-8 pt-6 border-t border-[#eedae0] flex flex-col items-center text-center">
              <p
                className="animate-text-reveal font-display-serif italic text-base sm:text-lg text-[#8c435a] mb-3"
                style={{ animationDelay: '0.84s' }}
              >
                {secretStoryTitle}
              </p>

              <button
                type="button"
                onClick={handleOpenSecretClick}
                disabled={isLeavingToSecret}
                data-testid="secret-heart-btn"
                className="group min-h-[48px] inline-flex items-center gap-3 px-6 py-2.5 rounded-full bg-[#fbf1f4] hover:bg-[#f6e4ea] border border-[#e3c4ce] text-[#8d3350] transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-[#f1d5de] text-[#9b3d59] group-hover:scale-110 transition-all duration-300"
                >
                  <Heart className="w-4 h-4 fill-[#ba607b]/75 group-hover:fill-[#9b3d59] transition-transform duration-300" />
                </span>
                <span className="font-display-serif italic text-sm sm:text-base tracking-wide">
                  Open My Secret Letter
                </span>
              </button>
            </div>

            {/* Finale Transition to Birthday Cake + Secondary Navigation */}
            <div
              className="animate-text-reveal mt-8 pt-6 border-t border-[#eedae0] flex flex-col items-center gap-4"
              style={{ animationDelay: '0.94s' }}
            >
              <button
                type="button"
                onClick={onGoToCake}
                data-testid="go-to-cake-btn"
                className="min-h-[48px] inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-sm sm:text-base font-medium tracking-wide shadow-[0_12px_28px_rgba(155,61,89,0.26)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap"
              >
                <Cake className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Continue to Birthday Cake ♡</span>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onBackToTree}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#faf1f4] hover:bg-[#f4e2e8] text-[#7a374c] border border-[#e3c6cf] text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap shrink-0"
                >
                  <Trees className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Blossom Tree</span>
                </button>

                <button
                  type="button"
                  onClick={onReplay}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#faf1f4] hover:bg-[#f4e2e8] text-[#7a374c] border border-[#e3c6cf] text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Replay From Start</span>
                </button>
              </div>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
