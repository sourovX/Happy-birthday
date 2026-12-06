export type CatMood = 'curious' | 'mischievous' | 'encouraging' | 'delighted';

interface SecretCatCharacterProps {
  mood: CatMood;
}

/**
 * Charming, romantic blush-cream cat guardian for the Secret Letter Password page.
 * Harmonizes with the site's dusty-rose, warm cream, and champagne-gold palette.
 */
export function SecretCatCharacter({ mood }: SecretCatCharacterProps) {
  const isDelighted = mood === 'delighted';
  const isMischievous = mood === 'mischievous';
  const isEncouraging = mood === 'encouraging';

  const headTiltStyle = isMischievous
    ? 'rotate(4deg)'
    : isEncouraging
    ? 'rotate(-5deg)'
    : isDelighted
    ? 'translateY(-3px) scale(1.02)'
    : 'rotate(0deg)';

  return (
    <div
      data-testid="secret-cat-character"
      data-cat-mood={mood}
      className="relative flex items-center justify-center select-none"
    >
      {/* Soft ambient blush halo behind the cat */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full bg-radial from-[#f5cdd9]/55 via-[#fae6ec]/25 to-transparent blur-2xl"
      />

      {/* Subtle floating mood accents */}
      {isDelighted && (
        <div aria-hidden="true" className="pointer-events-none absolute -top-2 right-6 animate-sparkle-float">
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#b84c6d] fill-current">
            <path d="M12 20.5s-7.5-4.7-9.6-9.1C.8 8.1 2.7 4.5 6.3 4.5c2.1 0 3.9 1.1 5.7 3.1 1.8-2 3.6-3.1 5.7-3.1 3.6 0 5.5 3.6 3.9 6.9-2.1 4.4-9.6 9.1-9.6 9.1z" />
          </svg>
        </div>
      )}

      {isMischievous && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 right-6 font-display-serif italic text-sm text-[#9b3d59] animate-sparkle-float"
        >
          shh... ♡
        </span>
      )}

      <div className="animate-cat-float">
        <svg
          viewBox="0 0 220 230"
          className="w-44 sm:w-52 md:w-56 h-auto overflow-visible drop-shadow-[0_16px_28px_rgba(122,52,74,0.14)]"
          role="img"
          aria-label={`Cute blush-cream cat looking ${mood}`}
        >
          <defs>
            <linearGradient id="catFurBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fffaf7" />
              <stop offset="70%" stopColor="#faeef2" />
              <stop offset="100%" stopColor="#f3dbe3" />
            </linearGradient>
            <linearGradient id="catFurHead" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fffcfb" />
              <stop offset="100%" stopColor="#f8e8ee" />
            </linearGradient>
            <linearGradient id="catRibbon" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#c26380" />
              <stop offset="100%" stopColor="#9b3d59" />
            </linearGradient>
          </defs>

          {/* Soft ground shadow */}
          <ellipse cx="108" cy="212" rx="58" ry="10" fill="rgba(122, 52, 74, 0.12)" />

          {/* Swaying curled tail */}
          <g className="animate-cat-tail">
            <path
              d="M 146 184 C 178 182, 198 156, 186 130 C 178 114, 160 120, 165 135 C 168 145, 174 156, 150 168"
              fill="none"
              stroke="#73394a"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <path
              d="M 146 184 C 178 182, 198 156, 186 130 C 178 114, 160 120, 165 135 C 168 145, 174 156, 150 168"
              fill="none"
              stroke="#faeef2"
              strokeWidth="10.5"
              strokeLinecap="round"
            />
            {/* Soft blush tip on tail */}
            <circle cx="165" cy="133" r="4.5" fill="#f1c0cf" />
          </g>

          {/* Sitting Cat Body */}
          <path
            d="M 62 188 C 58 152, 74 128, 108 128 C 142 128, 158 152, 154 188 C 152 204, 134 208, 108 208 C 82 208, 64 204, 62 188 Z"
            fill="url(#catFurBody)"
            stroke="#73394a"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Soft Cream Belly Patch */}
          <ellipse cx="108" cy="174" rx="25" ry="26" fill="#fffaf7" opacity="0.92" />

          {/* Front Paws tucked neatly */}
          <ellipse
            cx="89"
            cy="198"
            rx="13"
            ry="8.5"
            fill="#fffaf7"
            stroke="#73394a"
            strokeWidth="2.2"
          />
          <line x1="85" y1="195" x2="85" y2="203" stroke="#b98b99" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="92" y1="195" x2="92" y2="203" stroke="#b98b99" strokeWidth="1.4" strokeLinecap="round" />

          <ellipse
            cx="127"
            cy="198"
            rx="13"
            ry="8.5"
            fill="#fffaf7"
            stroke="#73394a"
            strokeWidth="2.2"
          />
          <line x1="124" y1="195" x2="124" y2="203" stroke="#b98b99" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="131" y1="195" x2="131" y2="203" stroke="#b98b99" strokeWidth="1.4" strokeLinecap="round" />

          {/* Romantic Dusty-Rose Collar & Gold Heart Pendant */}
          <path
            d="M 78 134 Q 108 145 138 134"
            fill="none"
            stroke="url(#catRibbon)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="108" cy="144" r="7" fill="#efd29b" stroke="#73394a" strokeWidth="1.8" />
          <path
            d="M 108 141.5 C 108 139.5, 111.5 139.5, 111.5 142 C 111.5 144.2, 108 146.5, 108 146.5 C 108 146.5, 104.5 144.2, 104.5 142 C 104.5 139.5, 108 139.5, 108 141.5 Z"
            fill="#9b3d59"
          />

          {/* Cat Head Group (gentle breathing tilt + mood tilt) */}
          <g
            style={{
              transformOrigin: '108px 132px',
              transform: headTiltStyle,
              transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <g className="animate-cat-head">
              {/* Left Ear */}
              <g className="animate-cat-ear">
                <path
                  d="M 65 74 L 54 30 C 53 25, 59 22, 64 26 L 91 52 Z"
                  fill="#faeef2"
                  stroke="#73394a"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M 67 66 L 60 36 L 83 54 Z"
                  fill="#ebb7c7"
                />
              </g>

              {/* Right Ear */}
              <g className="animate-cat-ear" style={{ animationDelay: '0.6s' }}>
                <path
                  d="M 151 74 L 162 30 C 163 25, 157 22, 152 26 L 125 52 Z"
                  fill="#faeef2"
                  stroke="#73394a"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M 149 66 L 156 36 L 133 54 Z"
                  fill="#ebb7c7"
                />
              </g>

              {/* Head Silhouette */}
              <ellipse
                cx="108"
                cy="90"
                rx="52"
                ry="44"
                fill="url(#catFurHead)"
                stroke="#73394a"
                strokeWidth="2.4"
              />

              {/* Delicate Forehead Markings */}
              <path
                d="M 108 47 L 108 56 M 100 49 L 102 57 M 116 49 L 114 57"
                stroke="#dfb1c0"
                strokeWidth="2.4"
                strokeLinecap="round"
              />

              {/* Delicate Whiskers */}
              <g stroke="#8e5b6a" strokeWidth="1.5" strokeLinecap="round" opacity="0.82">
                <line x1="48" y1="88" x2="66" y2="91" />
                <line x1="45" y1="98" x2="65" y2="97" />
                <line x1="50" y1="107" x2="67" y2="103" />

                <line x1="168" y1="88" x2="150" y2="91" />
                <line x1="171" y1="98" x2="151" y2="97" />
                <line x1="166" y1="107" x2="149" y2="103" />
              </g>

              {/* Rosy Cheeks */}
              <ellipse
                cx="74"
                cy="101"
                rx="8.5"
                ry="4.8"
                fill="#eba1b7"
                opacity={isDelighted ? 0.82 : isMischievous ? 0.68 : 0.55}
              />
              <ellipse
                cx="142"
                cy="101"
                rx="8.5"
                ry="4.8"
                fill="#eba1b7"
                opacity={isDelighted ? 0.82 : isMischievous ? 0.68 : 0.55}
              />

              {/* Expressive Eyes */}
              {isDelighted ? (
                <g stroke="#532332" strokeWidth="2.8" fill="none" strokeLinecap="round">
                  <path d="M 77 86 Q 85 77 93 86" />
                  <path d="M 123 86 Q 131 77 139 86" />
                </g>
              ) : isMischievous ? (
                <g>
                  {/* Left eye open & sparkling */}
                  <g className="animate-cat-blink">
                    <ellipse cx="85" cy="84" rx="7.2" ry="8.4" fill="#4c202e" />
                    <circle cx="82.5" cy="80.5" r="2.7" fill="#ffffff" />
                    <circle cx="87.5" cy="87" r="1.3" fill="#ffffff" opacity="0.85" />
                  </g>
                  {/* Right eye playful wink */}
                  <path
                    d="M 123 85 Q 131 79 139 85"
                    fill="none"
                    stroke="#532332"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </g>
              ) : (
                <g className="animate-cat-blink">
                  {/* Left eye */}
                  <ellipse cx="85" cy="84" rx="7.4" ry="8.6" fill="#4c202e" />
                  <circle cx="82.4" cy="80.5" r="2.8" fill="#ffffff" />
                  <circle cx="87.8" cy="87.4" r="1.3" fill="#ffffff" opacity="0.85" />
                  {/* Right eye */}
                  <ellipse cx="131" cy="84" rx="7.4" ry="8.6" fill="#4c202e" />
                  <circle cx="128.4" cy="80.5" r="2.8" fill="#ffffff" />
                  <circle cx="133.8" cy="87.4" r="1.3" fill="#ffffff" opacity="0.85" />

                  {/* Gentle eyebrows when encouraging */}
                  {isEncouraging && (
                    <g stroke="#73394a" strokeWidth="1.8" strokeLinecap="round" fill="none">
                      <path d="M 77 71 Q 84 68 91 71" />
                      <path d="M 125 71 Q 132 68 139 71" />
                    </g>
                  )}
                </g>
              )}

              {/* Cute Pink Nose */}
              <path
                d="M 104 95 L 112 95 L 108 100 Z"
                fill="#d87594"
                stroke="#73394a"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />

              {/* Mouth Expression */}
              {isDelighted ? (
                <path
                  d="M 98 103 Q 103 110 108 103 Q 113 110 118 103"
                  fill="none"
                  stroke="#682d3f"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              ) : isMischievous ? (
                <path
                  d="M 99 103 Q 104 108 108 102 Q 113 108 118 101"
                  fill="none"
                  stroke="#682d3f"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              ) : isEncouraging ? (
                <path
                  d="M 101 104 Q 108 108 115 104"
                  fill="none"
                  stroke="#682d3f"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M 100 103 Q 104 107 108 102 Q 112 107 116 103"
                  fill="none"
                  stroke="#682d3f"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
