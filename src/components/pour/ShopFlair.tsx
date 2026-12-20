import type { FlairId } from "@/lib/bartender";
import { CherryPair } from "./GlassArt";

export function ShopFlair({ flair }: { flair: FlairId }) {
  let art;
  switch (flair) {
    case "cherries":
      art = (
        <g transform="translate(86 30) rotate(15) scale(.44)">
          <CherryPair />
        </g>
      );
      break;
    case "headset":
      art = (
        <>
          <path d="M22 61C14 -10 105 -10 98 61H94C98 -4 22 -4 26 61Z" fill="#6852b7" />
          <path d="M30 26C42 4 79 3 91 26" stroke="#67fdff" fill="none" />
          {[-1, 1].map((i) => (
            <g key={i} transform={i < 0 ? "translate(120 0) scale(-1 1)" : undefined}>
              <path d="M23 34Q18 4 25 7L46 16Q34 20 29 34Z" fill="#413863" />
              <path d="M26 28L25 12L39 17Z" fill="#ff79bc" stroke="#ffb9e3" />
              <path d="M24 17L24 12L29 14" stroke="white" strokeWidth="1.3" fill="none" />
              <rect x="17" y="48" width="15" height="26" rx="6" fill="#4c4379" />
              <rect x="15" y="51" width="11" height="20" rx="5" fill="#f870bb" />
              <path d="M20 55V62" stroke="#fff7ff" />
              <path d="M29 53V67" stroke="#5ae8f3" />
            </g>
          ))}
        </>
      );
      break;
    case "squid":
      art = (
        <g transform="translate(59 17) rotate(-7)">
          <path
            fill="#d54e63"
            d="M-16 1C-25 0 -22 9 -28 7C-36 5 -28 -4 -27 1Q-31 -6 -35 1Q-38 12 -26 14Q-13 14 -11 5M14 3Q20 14 29 9C38 2 27 1 30 3Q26 -5 35 -1C43 8 31 21 18 15L11 8"
          />
          <path
            fill="#fc735f"
            d="M-15 4C-32 -24 25 -24 16 4Q27 9 20 16Q14 19 11 11Q11 21 4 18L0 12Q-6 24 -11 13Q-17 20 -21 15Q-26 10 -15 4Z"
          />
          <path d="M-13 -3Q-7 -15 8 -10" stroke="#ffac81" strokeWidth="4" fill="none" />
          <path d="M-11 -6L-7 -9" stroke="white" fill="none" />
          {[-1, 1].map((i) => (
            <g key={i}>
              <ellipse cx={i * 8} cy="1" rx="1.4" ry="2.1" fill="#251b31" />
              <ellipse cx={i * 11} cy="5" rx="3" ry="1.4" stroke="none" fill="#faadb4" />
              <circle cx={i * 30} cy="10" r="1.5" fill="#ffb891" stroke="none" />
            </g>
          ))}
          <circle cy="5" r="3" fill="#fdadb1" />
          <circle cy="5" r="1" fill="#431d41" stroke="none" />
        </g>
      );
      break;
    case "pirate":
      art = (
        <>
          <path d="M24 34Q25 22 41 21Q60 -13 80 21L101 18L93 36Q60 29 24 38Z" fill="#b42746" />
          <path d="M21 17Q39 26 43 14Q60 -8 78 15Q83 24 100 16L94 32Q60 25 26 32Z" fill="#2d2240" />
          <path
            d="M24 20Q39 28 45 16Q60 -4 76 16Q83 26 97 19M28 30Q60 23 92 30"
            stroke="#ffc653"
            fill="none"
            strokeWidth="2.6"
          />
          <path d="M50 14L70 25M50 25L70 14" stroke="#ffefd7" strokeWidth="2.4" />
          <path d="M56 22C47 9 73 7 64 22V25H56Z" fill="#fff3d6" strokeWidth="1.1" />
          <circle cx="57.4" cy="18.4" r="1.7" stroke="none" />
          <circle cx="62.6" cy="18.4" r="1.7" stroke="none" />
          <path d="M87 34Q100 34 101 45L91 43L94 52Q86 45 87 34Z" fill="#ea4053" />
        </>
      );
      break;
    case "western":
      art = (
        <>
          <path d="M33 33L40 11Q42 3 51 6L60 9Q79 0 81 12L87 32Z" fill="#d78136" />
          <path d="M42 18Q44 7 51 11L57 13" fill="none" stroke="#ffd17b" strokeWidth="3" />
          <path d="M36 21Q60 17 84 21L87 29H34Z" fill="#72343a" />
          <path
            d="M16 22C29 35 38 24 60 25S95 33 104 22Q107 37 82 36Q60 31 36 36Q13 38 16 22Z"
            fill="#eb9d45"
          />
          <path d="M22 29C29 35 45 26 60 28Q91 31 98 29" stroke="#ffe693" fill="none" />
          <path d="M60 15L63 20L70 21L65 26L66 32L60 29L54 32L55 26L50 21L57 20Z" fill="#ffcf4c" />
          <circle cx="60" cy="24" r="3.7" fill="#45eedc" strokeWidth="1.2" />
        </>
      );
      break;
    default:
      return null;
  }
  return (
    <g
      stroke="#211329"
      strokeWidth="1.85"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="#211329"
      data-shop-flair={flair}
    >
      {art}
    </g>
  );
}
