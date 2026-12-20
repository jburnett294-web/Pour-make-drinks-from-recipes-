import { useId } from "react";
import type { ProfileThemeId } from "@/lib/shop";

const skies = {
  island: ["#313277", "#c3559b", "#ff9565", "#ffdf91"],
  skyline: ["#131448", "#4335a4", "#dc55ba", "#ff93aa"],
  reef: ["#30dbe1", "#098bc0", "#07457a", "#14114c"],
  aurora: ["#101738", "#15416a", "#247f92", "#8df6cb"],
  sakura: ["#77439a", "#ef83ad", "#ffc598", "#fff6bd"],
};

function Palm({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale},${Math.abs(scale)})`} fill="#111835">
      <path d="M-19 103Q8 48 -2 1L2 0 Q15 49 -8 103Z" />
      {[-155, -116, -72, -28, 16, 62, 103].map((a, i) => (
        <path
          key={a}
          transform={`rotate(${a}) scale(${i % 2 ? 0.89 : 1})`}
          d="M0 0Q21 -24 60 11L41 5L36 -1L37 4L27 0L22 -5L23 -1Q12 -5 0 2Z"
        />
      ))}
    </g>
  );
}

function Coral({ x, y, scale, color }: { x: number; y: number; scale: number; color: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale} ${Math.abs(scale)})`}
      stroke={color}
      fill="none"
      strokeLinecap="round"
      strokeWidth="6"
      d="M0 0Q-12 -28 3 -61M-5 -18Q23 -25 18 -52M-2 -30Q-24 -35 -23 -50M17 -38Q33 -39 33 -56M0 -51Q-10 -56 -9 -70M-15 -36L-14 -49"
    />
  );
}

// One illustrated scene follows the theme from its thumbnail to both profile headers.
export function ProfileScene({ theme }: { theme: ProfileThemeId }) {
  const uid = useId().replace(/:/g, "");
  if (!(theme in skies)) return null;
  const colors = skies[theme as keyof typeof skies];
  const sea = theme === "island" || theme === "skyline";
  const stars = theme === "skyline" || theme === "aurora";
  return (
    <svg
      className="pour-scene"
      data-scene={theme}
      aria-hidden="true"
      viewBox="0 0 480 180"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={uid + "sky"} x2="0" y2="1">
          {colors.map((c, i) => (
            <stop key={i} offset={i / 3} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={uid + "sea"} x2="0" y2="1">
          <stop stopColor={theme === "island" ? "#49ebe1" : "#665bda"} />
          <stop offset="1" stopColor="#081c43" />
        </linearGradient>
        <radialGradient id={uid + "sun"}>
          <stop stopColor="#ffe593" />
          <stop offset="1" stopColor="#ff9a62" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={uid + "wave"} x2="0" y2="1">
          <stop stopColor="#58469c" stopOpacity="0" />
          <stop offset=".67" stopColor="#14eac0" stopOpacity=".34" />
          <stop offset="1" stopColor="#96ffb8" />
        </linearGradient>
      </defs>
      <rect width="480" height="180" fill={`url(#${uid}sky)`} />
      {stars &&
        Array.from({ length: 64 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 103) % 480}
            cy={(i * i * 23) % 103}
            r={i % 3 === 0 ? 1.15 : 0.53}
            fill="#e1faff"
            opacity={i % 2 ? 0.6 : 1}
          />
        ))}
      {theme !== "reef" && theme !== "aurora" && (
        <g>
          <circle cx="302" cy="80" r="113" fill={`url(#${uid}sun)`} />
          <circle cx="302" cy="80" r="35" fill={theme === "skyline" ? "#ff96cb" : "#ffedac"} />
          {[80, 89, 96, 102, 107].map((y, i) => (
            <path key={y} d={`M265 ${y}h75`} stroke={colors[2]} strokeWidth={i * 0.7 + 1} />
          ))}
          {theme !== "skyline" && (
            <path
              fill="#ffe5bd"
              opacity=".52"
              d="M72 65l41 -4q10 -15 30 -6q22 -7 31 4l45 5Zm237 -16 60 -7q21 -21 42 -2l35 8Zm-148 40 52 -4q18 -11 29 -3l43 7Z"
            />
          )}
        </g>
      )}
      {theme === "island" && (
        <>
          <path
            d="M0 85L46 74 74 87 109 81 151 100 203 104 230 117H0M334 114L382 92 396 94 428 71 480 56V116Z"
            fill="#6a4474"
          />
          <path
            fill="#322452"
            d="M0 62Q80 69 118 106L232 118H0M335 119Q377 109 385 103T480 83V120Z"
          />
          <path
            d="M194 53q9 -4 16 4 3 -8 14 -9m7 16q5 -2 9 3 3 -6 9 -6"
            fill="none"
            stroke="#46315b"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
      {theme === "skyline" && (
        <>
          {[0, 1].map((n) => (
            <g key={n} fill={n ? "#111837" : "#4e398c"}>
              {Array.from({ length: 22 }, (_, i) => {
                const x = i * 24 - 10 * n,
                  y = (x > 256 && x < 334 ? 88 : 29 + ((i * 37 + n * 23) % 54)) + n * 15;
                return (
                  <g key={i}>
                    <rect x={x} y={y} width={22} height={121 - y} />
                    <path
                      d={`M${x + 3} ${y + 2}h16v${119 - y}`}
                      stroke={i % 3 ? "#00d6f5" : "#fa64bc"}
                      strokeWidth="2"
                      fill="none"
                    />
                    {i % 3 === 0 && (
                      <path d={`M${x + 11} ${y}v-18`} stroke="#303472" strokeWidth="3" />
                    )}
                    {Array.from({ length: Math.max(0, Math.floor((116 - y) / 9)) }, (_, j) => (
                      <path
                        key={j}
                        d={`M${x + 4} ${y + j * 9 + 8}h4m3 0h4`}
                        stroke={j % 3 ? "#ff92d9" : "#81edf9"}
                        strokeWidth="3"
                        opacity={j % 4 ? 0.85 : 0.32}
                      />
                    ))}
                  </g>
                );
              })}
            </g>
          ))}
        </>
      )}
      {sea && (
        <>
          <rect y="116" width="480" height="64" fill={`url(#${uid}sea)`} />
          {Array.from({ length: 62 }, (_, i) => (
            <path
              key={i}
              d={`M${(i * 73) % 475} ${119 + ((i * i * 7) % 58)}h${6 + (i % 16)}`}
              stroke={i % 3 ? "#c3f1ff" : "#f585ea"}
              strokeWidth="2"
              opacity=".38"
            />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d={`M${263 + i * 3} ${117 + i * 6}h${72 - i * 6}`}
              stroke={theme === "island" ? "#ffe8ac" : "#ff7fcc"}
              strokeWidth="3"
              opacity=".8"
            />
          ))}
          {theme === "island" && (
            <>
              <Palm x={110} y={49} scale={-1.38} />
              <Palm x={45} y={105} scale={0.8} />
              <Palm x={394} y={54} scale={1.29} />
              <Palm x={453} y={97} scale={-0.85} />
              <path d="M0 126Q111 134 156 180H0M480 127Q396 139 332 180H480" fill="#101a36" />
            </>
          )}
        </>
      )}
      {theme === "reef" && (
        <>
          <path
            d="M76 0H141L78 180H0ZM208 0H233L184 143H136ZM315 0H398L347 127H231Z"
            fill="#beffff"
            opacity=".12"
          />
          <path d="M0 106Q100 80 198 141T480 91V180H0" fill="#0d2763" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g
              key={i}
              transform={`translate(${145 + i * 53} ${55 + ((i * 73) % 60)}) scale(${i % 2 ? 0.55 : 0.85})`}
            >
              <path
                d="M-20 0Q1 -22 20 0Q2 24 -20 0L-33 11V-10Z"
                fill={i % 2 ? "#fe8391" : "#ffba4d"}
                stroke="#112852"
                strokeWidth="2"
              />
              <path
                d="M-6 -9Q-12 0 -6 10M3 -10Q-4 0 3 10"
                fill="none"
                stroke="#fff0cc"
                strokeWidth="5"
              />
              <circle cx="11" cy="-2" r="2" fill="#2d2051" />
            </g>
          ))}
          {Array.from({ length: 26 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 103) % 465}
              cy={(i * 37) % 149}
              r={(i % 6) + 1}
              fill="none"
              stroke="#bdfaff"
              opacity=".53"
              strokeWidth="1.3"
            />
          ))}
          {[33, 102, 144, 357, 390, 457].map((x, i) => (
            <Coral
              key={x}
              x={x}
              y={174}
              scale={[1.75, -1, 0.55, -0.6, -1.4, 1.9][i]!}
              color={["#f376ab", "#ffad54", "#31dbc6"][i % 3]!}
            />
          ))}
          <path fill="#0d1a42" d="M0 150Q122 170 174 154T303 151 480 146V180H0Z" />
        </>
      )}
      {theme === "aurora" && (
        <>
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              transform={`translate(0 ${i * 14 - 25})`}
              d="M0 -25H480V30Q435 0 310 63T130 56 0 105Z"
              opacity={1 - i * 0.2}
              fill={`url(#${uid}wave)`}
            />
          ))}
          <path
            d="M0 86L82 121 127 99 174 123 234 73 260 102 307 64 414 132 480 84V180H0"
            fill="#273863"
          />
          <path
            d="M192 108l42 -35 26 29 -22 -9 -11 10 1 -12ZM259 103l48 -39 61 39 -48 -17 2 11 -23 -11Z"
            fill="#afedf6"
          />
          <path d="M0 113Q210 132 228 156L480 103V180H0Z" fill="#0d2243" />
          {Array.from({ length: 33 }, (_, i) => (
            <path
              key={i}
              transform={`translate(${i * 16} ${143 + Math.sin(i / 9) * 20}) scale(${1 + (i % 4) * 0.3})`}
              fill="#061931"
              d="M0 -35L-8 -16H-4L-11 -7H-6L-14 4H-2V50H3V4H14L6 -7H11L4 -16H8Z"
            />
          ))}
        </>
      )}
      {theme === "sakura" && (
        <>
          <path d="M0 121Q170 153 227 83L247 83Q272 124 480 165V180H0" fill="#85629d" />
          <path
            d="M190 110L227 83H247L282 109L247 96 241 101 231 94 218 104 215 98Z"
            fill="#ffe8d6"
          />
          <path d="M0 110Q190 190 480 106V180H0" fill="#4a3464" />
          <path
            d="M483 8Q384 44 312 15M447 18Q397 63 356 67M-6 11Q61 46 96 119M46 45L122 57"
            fill="none"
            stroke="#421e47"
            strokeWidth="9"
          />
          {Array.from({ length: 44 }, (_, i) => (
            <g
              key={i}
              transform={`translate(${i % 2 ? 320 + ((i * 71) % 165) : (i * 57) % 133} ${i % 2 ? (i * 37) % 64 : (i * 73) % 105}) rotate(${i * 61}) scale(${0.6 + (i % 5) / 5})`}
            >
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse
                  key={a}
                  cy="-7"
                  rx="5.6"
                  ry="8.1"
                  transform={`rotate(${a})`}
                  fill={i % 3 ? "#ffa2ca" : "#ffdeea"}
                />
              ))}
              <circle r="3.4" fill="#ff597e" />
            </g>
          ))}
          {Array.from({ length: 22 }, (_, i) => (
            <ellipse
              key={i}
              rx="6"
              ry="2"
              transform={`translate(${(i * 91) % 480} ${(i * 17) % 180}) rotate(-35)`}
              fill="#ffe1e9"
            />
          ))}
        </>
      )}
    </svg>
  );
}
