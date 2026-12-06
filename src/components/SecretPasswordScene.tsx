import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Cake, Heart, Lock, Sparkles, Unlock } from 'lucide-react';
import {
  birthdayPerson,
  secretLetterPassword,
} from '../config/birthdayConfig';
import {
  computeTypewriterCount,
  sanitizeTwoDigitInput,
  validateTwoDigitPassword,
} from '../utils/interactionHelpers';
import { playSoftChime } from '../utils/soundEffects';
import { CatMood, SecretCatCharacter } from './SecretCatCharacter';

interface SecretPasswordSceneProps {
  onBackToLetter: () => void;
  onUnlockSuccess: () => void;
  onContinueToCake: () => void;
  soundEnabled?: boolean;
}

const INITIAL_QUESTION = 'Tum kiya a massage parna chatiho?';
const OPTION_ONE = 'Hea .. bilkul';
const OPTION_TWO = 'obviously';

const DIALOGUE_1 =
  'Agar Tum A Msg Parna Chati Ho ... To Jo Likha He.. Usse password leke au... Muje lagta he a ek proposal msg  ho saktihe .. nehi vi ho sakti he... mene chupke se ek najar dekha tha';
const DIALOGUE_2 =
  'Or ek bath tum chaho to khudse vi try kar sakti ho.. asan password he ... tumhare liye to asan hi he...';

type DialogueStage = 'question' | 'dialogue1' | 'dialogue2' | 'ready';
type ScenePhase = 'password' | 'cake-transition';

export function SecretPasswordScene({
  onBackToLetter,
  onUnlockSuccess,
  onContinueToCake,
  soundEnabled = false,
}: SecretPasswordSceneProps) {
  const [scenePhase, setScenePhase] = useState<ScenePhase>('password');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [dialogueStage, setDialogueStage] = useState<DialogueStage>('question');
  const [typed1Count, setTyped1Count] = useState(0);
  const [typed2Count, setTyped2Count] = useState(0);

  const [catMood, setCatMood] = useState<CatMood>('curious');
  const [passcode, setPasscode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const [isLeavingToCake, setIsLeavingToCake] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  // Typewriter progression for Dialogue 1 -> pause -> Dialogue 2
  useEffect(() => {
    if (dialogueStage !== 'dialogue1' && dialogueStage !== 'dialogue2') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setTyped1Count(DIALOGUE_1.length);
      setTyped2Count(DIALOGUE_2.length);
      setDialogueStage('ready');
      return;
    }

    let rafId = 0;
    let pauseTimer = 0;
    const isFirst = dialogueStage === 'dialogue1';
    const text = isFirst ? DIALOGUE_1 : DIALOGUE_2;
    const startAt = performance.now();
    const msPerChar = 24;

    const tick = (now: number) => {
      const { count, done } = computeTypewriterCount(
        now - startAt,
        text.length,
        msPerChar
      );
      if (isFirst) {
        setTyped1Count(count);
      } else {
        setTyped2Count(count);
      }

      if (done) {
        if (isFirst) {
          pauseTimer = window.setTimeout(() => {
            setDialogueStage('dialogue2');
          }, 550);
        } else {
          setDialogueStage('ready');
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(pauseTimer);
    };
  }, [dialogueStage]);

  const handleContinueWithCakeClick = () => {
    if (isLeavingToCake) return;
    playSoftChime('open', soundEnabled);
    setIsLeavingToCake(true);
    window.setTimeout(() => {
      onContinueToCake();
    }, 420);
  };

  const handleSelectOption = (optionLabel: string) => {
    playSoftChime('open', soundEnabled);
    setSelectedOption(optionLabel);
    setCatMood('mischievous');
    setErrorMessage(null);
    setTyped1Count(0);
    setTyped2Count(0);
    setDialogueStage('dialogue1');
  };

  const handleFastForwardDialogue = () => {
    if (dialogueStage === 'dialogue1' || dialogueStage === 'dialogue2') {
      setTyped1Count(DIALOGUE_1.length);
      setTyped2Count(DIALOGUE_2.length);
      setDialogueStage('ready');
    }
  };

  const handlePasscodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = sanitizeTwoDigitInput(e.target.value);
    setPasscode(clean);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handlePasscodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const allowedControlKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'Escape',
      'Enter',
      'ArrowLeft',
      'ArrowRight',
      'Home',
      'End',
    ];
    if (allowedControlKeys.includes(e.key)) return;
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { validFormat, matched } = validateTwoDigitPassword(
      passcode,
      secretLetterPassword
    );

    if (!validFormat) {
      setCatMood('encouraging');
      setErrorMessage('Please enter a 2-digit number to unlock ♡');
      setShakeKey((k) => k + 1);
      inputRef.current?.focus();
      return;
    }

    if (!matched) {
      setCatMood('encouraging');
      setErrorMessage(
        'Hmm, those two digits did not match... try another guess ♡'
      );
      setShakeKey((k) => k + 1);
      inputRef.current?.focus();
      return;
    }

    // Password matched! Transition to "Let's celebrate with a little virtual cake!"
    setErrorMessage(null);
    setCatMood('delighted');
    playSoftChime('hit', soundEnabled);
    onUnlockSuccess();

    window.setTimeout(() => {
      setScenePhase('cake-transition');
    }, 450);
  };

  return (
    <section
      aria-label={`Secret Letter Passcode for ${birthdayPerson}`}
      data-testid="scene-secret-password"
      className="relative min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto px-4 sm:px-8 pt-20 pb-14 flex flex-col items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at 22% 18%, #fcf2f4 0%, #f6eae5 48%, #ecd8df 100%)',
      }}
    >
      {/* Ambient paper grain & drifting blush petals */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 paper-grain opacity-70"
      />
      {/* Smooth transition curtain when manually clicking Continue with Cake */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 bg-[#f6eae7] transition-opacity duration-400 ease-in-out ${
          isLeavingToCake ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {[
          { top: '14%', left: '10%', size: 11, delay: '0s', color: '#deb0be' },
          { top: '22%', left: '86%', size: 10, delay: '0.5s', color: '#e9c8d2' },
          { top: '70%', left: '9%', size: 12, delay: '1.1s', color: '#d59cae' },
          { top: '78%', left: '88%', size: 11, delay: '0.3s', color: '#deb0be' },
          { top: '48%', left: '6%', size: 9, delay: '1.4s', color: '#eed7df' },
          { top: '44%', left: '92%', size: 10, delay: '0.8s', color: '#deb0be' },
        ].map((petal, idx) => (
          <span
            key={idx}
            className="absolute rounded-full animate-sparkle-float opacity-55"
            style={{
              top: petal.top,
              left: petal.left,
              width: `${petal.size}px`,
              height: `${Math.round(petal.size * 0.62)}px`,
              backgroundColor: petal.color,
              transform: `rotate(${idx * 26 - 30}deg)`,
              animationDelay: petal.delay,
            }}
          />
        ))}
      </div>

      {scenePhase === 'password' ? (
        <div className="animate-scene-enter relative z-10 w-full max-w-5xl mx-auto">
          {/* Top quiet back navigation */}
          <div className="mb-5 flex items-center justify-start">
            <button
              type="button"
              onClick={onBackToLetter}
              data-testid="password-back-to-letter"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 hover:bg-white text-[#76374b] border border-[#dec0c9] text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back to Birthday Letter</span>
            </button>
          </div>

          {/* Main 2-column responsive layout: Cat + Dialogue on left, Password Card on right */}
          <div className="rounded-3xl bg-[#fffaf7]/92 backdrop-blur-md border border-[#e7cdd6] shadow-[0_24px_60px_rgba(110,48,68,0.12)] p-6 sm:p-9 lg:p-11">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Column: Animated Cat & Conversational Speech Bubble */}
              <div className="md:col-span-7 flex flex-col items-center md:items-start gap-5">
                <div className="w-full flex flex-col sm:flex-row items-center gap-5">
                  <div className="shrink-0">
                    <SecretCatCharacter mood={catMood} />
                  </div>

                  {/* Speech Bubble */}
                  <div
                    onClick={handleFastForwardDialogue}
                    role={
                      dialogueStage === 'dialogue1' ||
                      dialogueStage === 'dialogue2'
                        ? 'button'
                        : undefined
                    }
                    tabIndex={
                      dialogueStage === 'dialogue1' ||
                      dialogueStage === 'dialogue2'
                        ? 0
                        : undefined
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        handleFastForwardDialogue();
                      }
                    }}
                    aria-live="polite"
                    data-testid="cat-speech-bubble"
                    className="relative flex-1 w-full rounded-2xl bg-gradient-to-br from-[#fff5f8] to-[#fffaf7] border border-[#e6cad3] shadow-[0_10px_28px_rgba(155,61,89,0.08)] px-5 py-4 sm:px-6 sm:py-5 text-left"
                  >
                    {/* Speech bubble tail pointing to cat on sm+ screens */}
                    <span
                      aria-hidden="true"
                      className="hidden sm:block absolute -left-2.5 top-10 w-5 h-5 rotate-45 bg-[#fff5f8] border-l border-b border-[#e6cad3]"
                    />
                    {/* Speech bubble tail pointing up to cat on mobile */}
                    <span
                      aria-hidden="true"
                      className="sm:hidden absolute left-1/2 -translate-x-1/2 -top-2.5 w-5 h-5 rotate-45 bg-[#fff5f8] border-l border-t border-[#e6cad3]"
                    />

                    {dialogueStage === 'question' ? (
                      <div className="space-y-4">
                        <p
                          data-testid="cat-question-text"
                          className="font-display-serif text-lg sm:text-xl text-[#5a2435] leading-relaxed"
                        >
                          {INITIAL_QUESTION}
                        </p>

                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSelectOption(OPTION_ONE)}
                            data-testid="cat-option-1"
                            className="min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-sm font-medium tracking-wide shadow-[0_8px_20px_rgba(155,61,89,0.22)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap"
                          >
                            {OPTION_ONE}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectOption(OPTION_TWO)}
                            data-testid="cat-option-2"
                            className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#faf0f3] hover:bg-[#f4dfe6] text-[#7c3249] border border-[#dec0ca] text-sm font-medium tracking-wide active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap"
                          >
                            {OPTION_TWO}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {/* Visitor's selected reply echo */}
                        {selectedOption && (
                          <div className="flex justify-end">
                            <span className="inline-block rounded-2xl bg-[#f5e3e9] text-[#783148] px-3.5 py-1.5 text-xs sm:text-sm font-medium italic font-display-serif">
                              &ldquo;{selectedOption}&rdquo;
                            </span>
                          </div>
                        )}

                        {/* Dialogue 1 */}
                        <p
                          data-testid="cat-dialogue-1"
                          className="font-letter-body text-[15px] sm:text-[15.5px] leading-[1.72] text-[#4d2230]"
                        >
                          {DIALOGUE_1.slice(0, typed1Count)}
                          {dialogueStage === 'dialogue1' && (
                            <span
                              aria-hidden="true"
                              className="inline-block w-[2px] h-[1em] bg-[#9b3d59] ml-0.5 align-middle animate-cursor-blink"
                            />
                          )}
                        </p>

                        {/* Dialogue 2 */}
                        {(dialogueStage === 'dialogue2' ||
                          dialogueStage === 'ready') && (
                          <p
                            data-testid="cat-dialogue-2"
                            className="animate-text-reveal pt-2 border-t border-[#eedae0] font-letter-body text-[15px] sm:text-[15.5px] leading-[1.72] text-[#6d3145]"
                          >
                            {DIALOGUE_2.slice(0, typed2Count)}
                            {dialogueStage === 'dialogue2' && (
                              <span
                                aria-hidden="true"
                                className="inline-block w-[2px] h-[1em] bg-[#9b3d59] ml-0.5 align-middle animate-cursor-blink"
                              />
                            )}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Two-Digit Secret Password Form */}
              <div className="md:col-span-5 flex flex-col justify-center border-t md:border-t-0 md:border-l border-[#eedae0] pt-7 md:pt-0 md:pl-8 lg:pl-10">
                <div className="flex flex-col items-center text-center">
                  <div
                    aria-hidden="true"
                    className="w-12 h-12 rounded-full bg-gradient-to-br from-[#be5d7a] to-[#8f344f] flex items-center justify-center shadow-md mb-4"
                  >
                    {catMood === 'delighted' ? (
                      <Unlock className="w-5 h-5 text-white" />
                    ) : (
                      <Lock className="w-5 h-5 text-white" />
                    )}
                  </div>

                  <p className="text-xs uppercase tracking-[0.24em] text-[#965c6e] font-medium">
                    Secret Keepsake
                  </p>
                  <h1 className="mt-1.5 font-display-serif text-2xl sm:text-3xl font-semibold text-[#5a2435] text-balance">
                    Enter Two-Digit Code
                  </h1>
                  <p className="mt-2 font-letter-body text-sm text-[#7c5260] leading-relaxed max-w-xs">
                    Only two numbers stand between you and what&apos;s tucked inside.
                  </p>

                  <form
                    onSubmit={handleUnlockSubmit}
                    className="mt-6 w-full max-w-xs flex flex-col items-center"
                    noValidate
                  >
                    {/* Real functional 2-digit numeric input field */}
                    <div
                      key={shakeKey}
                      className={`relative w-full flex flex-col items-center ${
                        shakeKey > 0 && errorMessage ? 'animate-error-shake' : ''
                      }`}
                    >
                      <label htmlFor="secret-passcode-input" className="sr-only">
                        Two-digit numeric password
                      </label>

                      <div className="relative flex flex-col items-center">
                        <input
                          ref={inputRef}
                          id="secret-passcode-input"
                          data-testid="secret-password-input"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          enterKeyHint="done"
                          autoComplete="off"
                          maxLength={2}
                          placeholder="••"
                          value={passcode}
                          onChange={handlePasscodeChange}
                          onKeyDown={handlePasscodeKeyDown}
                          onFocus={() => setIsInputFocused(true)}
                          onBlur={() => setIsInputFocused(false)}
                          aria-invalid={Boolean(errorMessage)}
                          aria-describedby={
                            errorMessage ? 'secret-password-error' : undefined
                          }
                          className={`w-44 sm:w-48 h-16 px-4 pl-[calc(1rem+0.25em)] rounded-2xl bg-[#fffdf9] border-2 text-center font-display-serif text-3xl font-bold tabular-nums tracking-[0.5em] text-[#5e2337] caret-[#9e405c] placeholder:text-[#cfaeb9] placeholder:tracking-[0.5em] transition-all duration-200 focus:outline-none ${
                            errorMessage
                              ? 'border-[#c94a6a] shadow-[0_0_0_4px_rgba(201,74,106,0.12)]'
                              : isInputFocused
                              ? 'border-[#a54563] shadow-[0_0_0_5px_rgba(165,69,99,0.14),0_10px_24px_rgba(155,61,89,0.12)] scale-[1.02]'
                              : 'border-[#e3c6cf] hover:border-[#cf9eae]'
                          }`}
                        />
                        <span className="mt-2 text-xs text-[#8b5d6c] tracking-wide">
                          Type 2 digits ({passcode.length}/2)
                        </span>
                      </div>
                    </div>

                    {errorMessage && (
                      <p
                        id="secret-password-error"
                        data-testid="secret-password-error"
                        role="alert"
                        className="mt-3 text-xs sm:text-sm font-medium text-[#a83151] leading-snug"
                      >
                        {errorMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      data-testid="secret-password-submit"
                      className="mt-5 w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-sm sm:text-base font-medium tracking-wide shadow-[0_12px_28px_rgba(155,61,89,0.26)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap"
                    >
                      <Heart className="w-4 h-4 fill-white/90 shrink-0" aria-hidden="true" />
                      <span>Unlock Secret</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Step 4: Soft romantic transition screen before existing Birthday Cake celebration */
        <div
          data-testid="virtual-cake-transition"
          className="animate-celebration-in relative z-10 w-full max-w-xl mx-auto flex flex-col items-center text-center px-4"
        >
          <div className="w-full rounded-3xl bg-[#fffaf7]/94 backdrop-blur-md border border-[#e7cdd6] shadow-[0_24px_60px_rgba(110,48,68,0.14)] px-6 sm:px-10 py-10 sm:py-12">
            <div className="relative mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-[#be5d7a] to-[#8f344f] flex items-center justify-center shadow-[0_12px_28px_rgba(155,61,89,0.28)] mb-6">
              <Cake className="w-7 h-7 text-white" aria-hidden="true" />
              <Sparkles
                aria-hidden="true"
                className="absolute -top-2 -right-2 w-5 h-5 text-[#d49e56] animate-sparkle-float"
              />
            </div>

            <p className="animate-text-reveal text-xs uppercase tracking-[0.26em] text-[#965c6e] font-medium">
              Passcode Accepted ♡
            </p>

            <h2
              data-testid="virtual-cake-heading"
              className="animate-celebration-sub mt-3 font-display-serif text-3xl sm:text-4xl font-semibold text-[#5a2435] leading-snug text-balance"
            >
              Let&apos;s celebrate with a little virtual cake!
            </h2>

            <p
              className="animate-text-reveal mt-3 font-calligraphy text-2xl sm:text-3xl text-[#9b3d59]"
              style={{ animationDelay: '0.35s' }}
            >
              First make a wish, {birthdayPerson}...
            </p>

            <div
              className="animate-text-reveal mt-7"
              style={{ animationDelay: '0.55s' }}
            >
              <button
                type="button"
                onClick={handleContinueWithCakeClick}
                disabled={isLeavingToCake}
                data-testid="continue-to-virtual-cake-btn"
                className="min-h-[48px] inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-gradient-to-r from-[#9e405c] to-[#bf6680] text-white text-sm sm:text-base font-medium tracking-wide shadow-[0_12px_28px_rgba(155,61,89,0.24)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#963b57] whitespace-nowrap"
              >
                <Cake className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Continue with Cake</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
