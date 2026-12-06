import type { FinaleCelebrationPhase } from '../utils/birthdaySongTimeline';

interface BirthdayCelebrationCharactersProps {
  phase: FinaleCelebrationPhase;
  beatIndex: number;
  beatPulse: number;
}

/**
 * Three custom-illustrated birthday characters (Rose Bear, Cream Bunny, Blush Kitty)
 * that bounce, sway, clap, and cheer in sync with the "Happy Birthday to You" beat.
 */
export function BirthdayCelebrationCharacters({
  phase,
  beatIndex,
  beatPulse,
}: BirthdayCelebrationCharactersProps) {
  const isDancing = phase === 'celebrating';
  const dir = beatIndex % 2 === 0 ? 1 : -1;
  const bounceLift = isDancing ? -Math.round(beatPulse * 11) : 0;
  const clapAngle = isDancing ? Math.round(beatPulse * 24) : 6;
  const cheerBob = isDancing ? Math.round(beatPulse * 6) : 0;

  return (
    <div
      data-testid="celebration-characters"
      aria-label="Animated birthday characters dancing, clapping, and cheering"
      className="relative flex items-end justify-center gap-2 sm:gap-5 px-2 select-none"
    >
      {/* Character 1: Pip the Party Bear (claps & waves heart wand) */}
      <div
        className="relative flex flex-col items-center transition-transform duration-150 ease-out"
        style={{
          transform: `translateY(${bounceLift}px) rotate(${
            isDancing ? dir * 4 : -2
          }deg)`,
        }}
      >
        {/* Musical cheer note */}
        <span
          aria-hidden="true"
          className={`mb-0.5 text-xs sm:text-sm font-semibold text-[#a1415f] transition-all duration-200 ${
            isDancing ? 'opacity-95' : 'opacity-65'
          }`}
          style={{ transform: `translateY(${-cheerBob}px)` }}
        >
          {beatIndex % 2 === 0 ? '♪' : 'Yay!'}
        </span>

        <svg
          viewBox="0 0 110 120"
          className="w-24 sm:w-28 h-auto drop-shadow-[0_8px_16px_rgba(110,48,68,0.14)] overflow-visible"
          aria-hidden="true"
        >
          {/* Party Hat */}
          <polygon
            points="55,4 37,34 73,34"
            fill="#e8b878"
            stroke="#73394a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="44" y1="22" x2="66" y2="22" stroke="#b95674" strokeWidth="2.5" />
          <circle cx="55" cy="4" r="4.5" fill="#fffaf6" stroke="#73394a" strokeWidth="1.6" />

          {/* Bear Ears */}
          <circle cx="32" cy="39" r="10" fill="#c78b70" stroke="#73394a" strokeWidth="2" />
          <circle cx="32" cy="39" r="5" fill="#f3c5cf" />
          <circle cx="78" cy="39" r="10" fill="#c78b70" stroke="#73394a" strokeWidth="2" />
          <circle cx="78" cy="39" r="5" fill="#f3c5cf" />

          {/* Body */}
          <ellipse cx="55" cy="90" rx="26" ry="23" fill="#c78b70" stroke="#73394a" strokeWidth="2" />
          <ellipse cx="55" cy="92" rx="16" ry="15" fill="#f7e7dc" />
          {/* Little festive bowtie */}
          <polygon points="55,75 45,70 45,80" fill="#b95674" />
          <polygon points="55,75 65,70 65,80" fill="#b95674" />
          <circle cx="55" cy="75" r="2.5" fill="#efd29b" />

          {/* Head */}
          <ellipse cx="55" cy="54" rx="25" ry="22" fill="#d39a80" stroke="#73394a" strokeWidth="2" />
          {/* Muzzle */}
          <ellipse cx="55" cy="60" rx="11" ry="8" fill="#faece3" />
          <ellipse cx="55" cy="57" rx="3.4" ry="2.4" fill="#682d3f" />
          {/* Big happy open smile */}
          <path
            d="M 49 62 Q 55 68 61 62"
            fill="none"
            stroke="#682d3f"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Happy curved eyes */}
          <path d="M 41 50 Q 44 46 47 50" fill="none" stroke="#532332" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 63 50 Q 66 46 69 50" fill="none" stroke="#532332" strokeWidth="2.2" strokeLinecap="round" />
          {/* Rosy cheeks */}
          <ellipse cx="38" cy="57" rx="4.5" ry="2.6" fill="#e894aa" opacity="0.7" />
          <ellipse cx="72" cy="57" rx="4.5" ry="2.6" fill="#e894aa" opacity="0.7" />

          {/* Clapping / Cheering Left & Right Arms */}
          <g
            style={{
              transformOrigin: '31px 82px',
              transform: `rotate(${-clapAngle}deg)`,
            }}
          >
            <ellipse cx="22" cy="76" rx="9" ry="6" transform="rotate(-35 22 76)" fill="#d39a80" stroke="#73394a" strokeWidth="2" />
          </g>
          <g
            style={{
              transformOrigin: '79px 82px',
              transform: `rotate(${clapAngle}deg)`,
            }}
          >
            <ellipse cx="88" cy="76" rx="9" ry="6" transform="rotate(35 88 76)" fill="#d39a80" stroke="#73394a" strokeWidth="2" />
            {/* Tiny heart cheer wand */}
            <path
              d="M 96 66 C 96 62, 102 62, 102 66 C 102 70, 96 74, 96 74 C 96 74, 90 70, 90 66 C 90 62, 96 62, 96 66 Z"
              fill="#d2587c"
            />
          </g>

          {/* Feet */}
          <ellipse cx="42" cy="111" rx="9" ry="5.5" fill="#b87c62" stroke="#73394a" strokeWidth="2" />
          <ellipse cx="68" cy="111" rx="9" ry="5.5" fill="#b87c62" stroke="#73394a" strokeWidth="2" />
        </svg>
      </div>

      {/* Character 2: Momo the Cream Bunny (center joyful jumper & clapper) */}
      <div
        className="relative flex flex-col items-center transition-transform duration-150 ease-out"
        style={{
          transform: `translateY(${isDancing ? -Math.round((1 - beatPulse) * 12) : -4}px) rotate(${
            isDancing ? -dir * 3.5 : 0
          }deg)`,
        }}
      >
        <span
          aria-hidden="true"
          className={`mb-0.5 text-xs sm:text-sm font-semibold text-[#b85a77] transition-all duration-200 ${
            isDancing ? 'opacity-100' : 'opacity-75'
          }`}
          style={{ transform: `translateY(${-cheerBob}px)` }}
        >
          {beatIndex % 2 === 0 ? '♫ ♡' : 'Happy!'}
        </span>

        <svg
          viewBox="0 0 110 126"
          className="w-24 sm:w-32 h-auto drop-shadow-[0_10px_18px_rgba(110,48,68,0.16)] overflow-visible"
          aria-hidden="true"
        >
          {/* Long Bunny Ears (bob gently on beat) */}
          <g
            style={{
              transformOrigin: '42px 36px',
              transform: `rotate(${isDancing ? -6 - beatPulse * 10 : -4}deg)`,
            }}
          >
            <ellipse cx="40" cy="20" rx="8" ry="19" fill="#fffaf6" stroke="#73394a" strokeWidth="2" />
            <ellipse cx="40" cy="21" rx="4" ry="12" fill="#f3bfd0" />
          </g>
          <g
            style={{
              transformOrigin: '68px 36px',
              transform: `rotate(${isDancing ? 6 + beatPulse * 10 : 4}deg)`,
            }}
          >
            <ellipse cx="70" cy="20" rx="8" ry="19" fill="#fffaf6" stroke="#73394a" strokeWidth="2" />
            <ellipse cx="70" cy="21" rx="4" ry="12" fill="#f3bfd0" />
          </g>

          {/* Party Crown between ears */}
          <polygon
            points="46,35 50,24 55,31 60,24 64,35"
            fill="#efd29b"
            stroke="#73394a"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Body */}
          <ellipse cx="55" cy="95" rx="25" ry="23" fill="#fffaf6" stroke="#73394a" strokeWidth="2" />
          <ellipse cx="55" cy="96" rx="15" ry="15" fill="#fdeef3" />
          {/* Heart bib */}
          <path
            d="M 55 86 C 55 82, 62 82, 62 87 C 62 91, 55 95, 55 95 C 55 95, 48 91, 48 87 C 48 82, 55 82, 55 86 Z"
            fill="#c95e7e"
          />

          {/* Head */}
          <ellipse cx="55" cy="59" rx="25" ry="22" fill="#fffaf6" stroke="#73394a" strokeWidth="2" />
          {/* Eyes */}
          <path d="M 41 56 Q 44 52 47 56" fill="none" stroke="#532332" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 63 56 Q 66 52 69 56" fill="none" stroke="#532332" strokeWidth="2.2" strokeLinecap="round" />
          {/* Nose & Cheer Smile */}
          <ellipse cx="55" cy="61" rx="2.8" ry="2" fill="#d97592" />
          <path
            d="M 49 65 Q 55 71 61 65"
            fill="none"
            stroke="#682d3f"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="38" cy="63" rx="4.5" ry="2.6" fill="#f2a8be" opacity="0.75" />
          <ellipse cx="72" cy="63" rx="4.5" ry="2.6" fill="#f2a8be" opacity="0.75" />

          {/* Clapping Paws (move inward toward center to clap!) */}
          <g
            style={{
              transformOrigin: '34px 86px',
              transform: `rotate(${isDancing ? 24 - beatPulse * 34 : 10}deg)`,
            }}
          >
            <ellipse cx="26" cy="83" rx="9" ry="5.8" transform="rotate(-20 26 83)" fill="#fffaf6" stroke="#73394a" strokeWidth="2" />
          </g>
          <g
            style={{
              transformOrigin: '76px 86px',
              transform: `rotate(${isDancing ? -24 + beatPulse * 34 : -10}deg)`,
            }}
          >
            <ellipse cx="84" cy="83" rx="9" ry="5.8" transform="rotate(20 84 83)" fill="#fffaf6" stroke="#73394a" strokeWidth="2" />
          </g>

          {/* Feet */}
          <ellipse cx="43" cy="116" rx="9" ry="5.5" fill="#faedf1" stroke="#73394a" strokeWidth="2" />
          <ellipse cx="67" cy="116" rx="9" ry="5.5" fill="#faedf1" stroke="#73394a" strokeWidth="2" />
        </svg>
      </div>

      {/* Character 3: Lumi the Blush Kitty (sways, claps & cheers with sparkles) */}
      <div
        className="relative flex flex-col items-center transition-transform duration-150 ease-out"
        style={{
          transform: `translateY(${bounceLift}px) rotate(${
            isDancing ? dir * -4 : 2
          }deg)`,
        }}
      >
        <span
          aria-hidden="true"
          className={`mb-0.5 text-xs sm:text-sm font-semibold text-[#a1415f] transition-all duration-200 ${
            isDancing ? 'opacity-95' : 'opacity-65'
          }`}
          style={{ transform: `translateY(${-cheerBob}px)` }}
        >
          {beatIndex % 2 === 0 ? '✦ ♫' : 'Cheers!'}
        </span>

        <svg
          viewBox="0 0 110 120"
          className="w-24 sm:w-28 h-auto drop-shadow-[0_8px_16px_rgba(110,48,68,0.14)] overflow-visible"
          aria-hidden="true"
        >
          {/* Kitty Pointed Ears */}
          <polygon points="33,43 29,21 48,34" fill="#f2cfd9" stroke="#73394a" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="35,38 33,26 44,34" fill="#d989a2" />
          <polygon points="77,43 81,21 62,34" fill="#f2cfd9" stroke="#73394a" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="75,38 77,26 66,34" fill="#d989a2" />

          {/* Tiny Festive Cap */}
          <polygon
            points="55,10 43,32 67,32"
            fill="#b95674"
            stroke="#73394a"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="55" cy="10" r="3.8" fill="#efd29b" stroke="#73394a" strokeWidth="1.5" />

          {/* Curled Swishing Tail */}
          <path
            d="M 79 98 Q 98 92 94 76"
            fill="none"
            stroke="#f2cfd9"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M 79 98 Q 98 92 94 76"
            fill="none"
            stroke="#73394a"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Body */}
          <ellipse cx="55" cy="90" rx="25" ry="23" fill="#f2cfd9" stroke="#73394a" strokeWidth="2" />
          <ellipse cx="55" cy="92" rx="15" ry="15" fill="#fff7f9" />

          {/* Head */}
          <ellipse cx="55" cy="54" rx="25" ry="21" fill="#f2cfd9" stroke="#73394a" strokeWidth="2" />
          {/* Whiskers */}
          <line x1="25" y1="54" x2="34" y2="56" stroke="#73394a" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="25" y1="60" x2="34" y2="60" stroke="#73394a" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="85" y1="54" x2="76" y2="56" stroke="#73394a" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="85" y1="60" x2="76" y2="60" stroke="#73394a" strokeWidth="1.5" strokeLinecap="round" />

          {/* Happy Eyes */}
          <path d="M 41 51 Q 44 47 47 51" fill="none" stroke="#532332" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 63 51 Q 66 47 69 51" fill="none" stroke="#532332" strokeWidth="2.2" strokeLinecap="round" />
          {/* Kitty Smile */}
          <ellipse cx="55" cy="56" rx="2.6" ry="1.8" fill="#a84160" />
          <path d="M 49 60 Q 52 64 55 60 Q 58 64 61 60" fill="none" stroke="#682d3f" strokeWidth="1.8" strokeLinecap="round" />
          {/* Cheeks */}
          <ellipse cx="38" cy="57" rx="4.2" ry="2.5" fill="#e1839f" opacity="0.65" />
          <ellipse cx="72" cy="57" rx="4.2" ry="2.5" fill="#e1839f" opacity="0.65" />

          {/* Cheering Paws */}
          <g
            style={{
              transformOrigin: '31px 82px',
              transform: `rotate(${-clapAngle}deg)`,
            }}
          >
            <ellipse cx="22" cy="76" rx="8.5" ry="5.5" transform="rotate(-35 22 76)" fill="#f2cfd9" stroke="#73394a" strokeWidth="2" />
            {/* Gold star sparkle */}
            <path d="M 14 64 L 16 68 L 20 68 L 17 71 L 18 75 L 14 72 L 10 75 L 11 71 L 8 68 L 12 68 Z" fill="#e5b869" />
          </g>
          <g
            style={{
              transformOrigin: '79px 82px',
              transform: `rotate(${clapAngle}deg)`,
            }}
          >
            <ellipse cx="88" cy="76" rx="8.5" ry="5.5" transform="rotate(35 88 76)" fill="#f2cfd9" stroke="#73394a" strokeWidth="2" />
          </g>

          {/* Feet */}
          <ellipse cx="43" cy="111" rx="8.5" ry="5.5" fill="#e7b6c5" stroke="#73394a" strokeWidth="2" />
          <ellipse cx="67" cy="111" rx="8.5" ry="5.5" fill="#e7b6c5" stroke="#73394a" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
}
