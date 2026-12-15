// Profile pictures for Pour, drawn in one bold-outline style: a white round
// badge, flat colours and thick near-black lines. People pick one in the Pour
// profile panel; the choice is saved in this browser. Speed Pour reads the same
// saved pick, and gives the rival a different picture for each shift.

import { useId, type ReactNode } from "react";

const INK = "#1a130f";

export type ProfileIconId = "bartender" | "landlady" | "beard" | "glasses" | "cap" | "veteran" | "martini" | "shaker";

export const PROFILE_ICONS: { id: ProfileIconId; name: string }[] = [
  { id: "bartender", name: "Bow-tie bartender" },
  { id: "landlady", name: "Barkeep with a bun" },
  { id: "beard", name: "Bearded bartender" },
  { id: "glasses", name: "Bartender with glasses" },
  { id: "cap", name: "Bartender in a cap" },
  { id: "veteran", name: "Old-school barkeep" },
  { id: "martini", name: "Martini glass" },
  { id: "shaker", name: "Cocktail shaker" },
];

export function isProfileIconId(value: unknown): value is ProfileIconId {
  return typeof value === "string" && PROFILE_ICONS.some((icon) => icon.id === value);
}

/** The saved profile picture key, shared by the Pour app and Speed Pour. */
export const PROFILE_ICON_KEY = "pourProfileIcon";

const DEFAULT_PROFILE_ICON: ProfileIconId = "bartender";

export function loadProfileIcon(): ProfileIconId {
  try {
    if (typeof window === "undefined") return DEFAULT_PROFILE_ICON;
    const saved = window.localStorage.getItem(PROFILE_ICON_KEY);
    if (isProfileIconId(saved)) return saved;
  } catch {
    // Storage can be blocked; then the default picture is used.
  }
  return DEFAULT_PROFILE_ICON;
}

export function saveProfileIcon(id: ProfileIconId) {
  try {
    window.localStorage.setItem(PROFILE_ICON_KEY, id);
  } catch {
    // Nothing to save: the pick still works for this visit.
  }
}

/* ------------------------------------------------------------- shared parts */

type PersonProps = {
  skin: string;
  shirt: string;
  vest: string;
  bow?: string;
  button?: string;
  earrings?: string;
  hairBack?: ReactNode;
  hairFront: ReactNode;
  mouth?: "smile" | "none";
  over?: ReactNode;
  prop?: ReactNode;
};

function Person({ skin, shirt, vest, bow, button, earrings, hairBack, hairFront, mouth = "smile", over, prop }: PersonProps) {
  return (
    <>
      {hairBack}
      {/* neck, behind the shirt */}
      <rect x="27.5" y="32" width="9" height="17" fill={skin} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      {/* shirt shoulders */}
      <path
        d="M4 69 C4 55.4 12.6 49.2 24 47.4 L40 47.4 C51.4 49.2 60 55.4 60 69 Z"
        fill={shirt}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* vest with a V neck */}
      <path
        d="M18.6 48.6 L26.8 51 L32 62 L37.2 51 L45.4 48.6 L49.4 69 L14.6 69 Z"
        fill={vest}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* ears */}
      <circle cx="20.2" cy="26.4" r="3.3" fill={skin} stroke={INK} strokeWidth="2.6" />
      <circle cx="43.8" cy="26.4" r="3.3" fill={skin} stroke={INK} strokeWidth="2.6" />
      {earrings ? (
        <>
          <circle cx="20" cy="30.6" r="1.8" fill={earrings} stroke={INK} strokeWidth="1.6" />
          <circle cx="44" cy="30.6" r="1.8" fill={earrings} stroke={INK} strokeWidth="1.6" />
        </>
      ) : null}
      {/* head */}
      <path
        d="M21.3 24.4 C21.3 15.2 25.6 10.6 32 10.6 C38.4 10.6 42.7 15.2 42.7 24.4 L42.7 28 C42.7 33.6 38.2 37.2 32 37.2 C25.8 37.2 21.3 33.6 21.3 28 Z"
        fill={skin}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {hairFront}
      <circle cx="27.6" cy="25.4" r="1.75" fill={INK} />
      <circle cx="36.4" cy="25.4" r="1.75" fill={INK} />
      {mouth === "smile" ? (
        <path d="M28.2 30.2 Q32 33.8 35.8 30.2" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      ) : null}
      {over}
      {bow ? (
        <>
          <path d="M32 51 L23.4 46.6 L23.4 55.4 Z" fill={bow} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M32 51 L40.6 46.6 L40.6 55.4 Z" fill={bow} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="32" cy="51" r="2.7" fill={bow} stroke={INK} strokeWidth="2.2" />
        </>
      ) : null}
      {button ? <circle cx="32" cy="61.4" r="2.3" fill={button} stroke={INK} strokeWidth="2" /> : null}
      {prop}
    </>
  );
}

/* -------------------------------------------------------------------- props */

function BottleProp({ glass, cap, label }: { glass: string; cap: string; label: string }) {
  return (
    <g>
      <rect x="47.3" y="24" width="6.4" height="12" fill={glass} stroke={INK} strokeWidth="2.4" />
      <rect x="45.4" y="19.6" width="10.2" height="5.4" rx="2" fill={cap} stroke={INK} strokeWidth="2.4" />
      <path
        d="M45.6 34 C42 37 40.6 41.4 40.6 47 L40.6 69 L60.4 69 L60.4 47 C60.4 41.4 59 37 55.4 34 Z"
        fill={glass}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <rect x="44.4" y="44.6" width="12.2" height="12.4" rx="1.8" fill={label} stroke={INK} strokeWidth="2" />
      <path d="M47.4 50.8 H53.6" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

function CoupeProp({ drink }: { drink: string }) {
  return (
    <g>
      <path d="M43 33 H59 C59 42 55.6 47 51 47 C46.4 47 43 42 43 33 Z" fill={drink} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M51 47 V62.4" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M44.4 63.4 H57.6" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="51" cy="31.4" r="2.6" fill="#e6296b" stroke={INK} strokeWidth="2" />
    </g>
  );
}

function HighballProp({ drink, straw }: { drink: string; straw: string }) {
  return (
    <g>
      <path d="M51.2 30.6 L55 19.4" fill="none" stroke={straw} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M44.4 30.6 H57.6 L56.2 66 H45.8 Z" fill={drink} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M46.8 36.6 H55.4" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    </g>
  );
}

function RocksProp({ drink }: { drink: string }) {
  return (
    <g>
      <path
        d="M43.6 37 H58.4 L57 65.4 C56.9 66.6 55.9 67.4 54.8 67.4 H47.2 C46.1 67.4 45.1 66.6 45 65.4 Z"
        fill={drink}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <rect x="47.2" y="45.6" width="6.6" height="6.6" rx="1.3" fill="#f6dfb8" stroke={INK} strokeWidth="2" transform="rotate(-9 50.5 48.9)" />
      <rect x="50.4" y="54.4" width="5.6" height="5.6" rx="1.2" fill="#f6dfb8" stroke={INK} strokeWidth="2" transform="rotate(11 53.2 57.2)" />
    </g>
  );
}

/* ------------------------------------------------------------------ icons */

function BartenderIcon() {
  return (
    <Person
      skin="#f7d0a8"
      shirt="#cfe6f5"
      vest="#6f5a8c"
      bow="#e6296b"
      button="#f4b62f"
      hairFront={
        <>
          <path
            d="M20.9 25.8 C20.3 14.6 25.2 9.2 32.4 9.2 C39.2 9.2 43.7 14 43.6 23.2 C41.4 18.6 37.8 16.4 33.6 16.4 C29 16.4 24.8 19.2 20.9 25.8 Z"
            fill="#a8623a"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M28 13.2 C31.4 11.2 35.8 11.4 39 14" fill="none" stroke="#8a4a28" strokeWidth="1.8" strokeLinecap="round" />
        </>
      }
      prop={<BottleProp glass="#6f5a8c" cap="#f4b62f" label="#f4ead6" />}
    />
  );
}

function LandladyIcon() {
  return (
    <Person
      skin="#c98455"
      shirt="#f6b39a"
      vest="#2f8f84"
      earrings="#f4b62f"
      button="#f4b62f"
      hairBack={<circle cx="32" cy="8.2" r="5.2" fill="#2c211d" stroke={INK} strokeWidth="2.8" />}
      hairFront={
        <path
          d="M20.9 26 C20.3 14.8 25.2 9.6 32 9.6 C38.8 9.6 43.7 14.8 43.1 26 C41 20.6 37.6 18.6 32 18.6 C26.4 18.6 23 20.6 20.9 26 Z"
          fill="#2c211d"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      }
      prop={<CoupeProp drink="#f4b62f" />}
    />
  );
}

function BeardIcon() {
  return (
    <Person
      skin="#8a5533"
      shirt="#dfe9f2"
      vest="#3a4f7a"
      button="#f4b62f"
      mouth="none"
      hairFront={
        <path
          d="M20.9 25.8 C20.3 14.6 25.2 9.2 32 9.2 C38.8 9.2 43.7 14.6 43.1 25.8 L43.1 21.6 C40.6 18.2 37 16.6 32 16.6 C27 16.6 23.4 18.2 20.9 21.6 Z"
          fill="#2a211c"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      }
      over={
        <>
          <path
            d="M21.6 26.4 C21.6 33.4 26.2 37.5 32 37.5 C37.8 37.5 42.4 33.4 42.4 26.4 C41 30.2 39 31.4 36.8 31.8 L32 32.8 L27.2 31.8 C25 31.4 23 30.2 21.6 26.4 Z"
            fill="#2a211c"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M26.2 29.2 C27.8 27.8 30.4 27.8 32 29.4 C33.6 27.8 36.2 27.8 37.8 29.2 C36.4 31.6 33.6 31.6 32 30.4 C30.4 31.6 27.6 31.6 26.2 29.2 Z"
            fill="#2a211c"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </>
      }
      prop={<BottleProp glass="#c9772b" cap="#f4b62f" label="#f4ead6" />}
    />
  );
}

function GlassesIcon() {
  return (
    <Person
      skin="#f2c49c"
      shirt="#d9d2f0"
      vest="#a8435a"
      button="#f4b62f"
      hairFront={
        <path
          d="M20.8 26.2 C20 15 25 9.2 32 9.2 C39 9.2 44 15 43.2 26.2 C41.8 22 40.4 19.6 38.6 18.4 C37.2 20.8 34.8 21.6 32.6 18.2 C30.6 21.2 27.8 22.2 25 19 C23.6 20.8 22 23.2 20.8 26.2 Z"
          fill="#c5542f"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      }
      over={
        <>
          <path d="M22.6 24.8 L20.2 23.4 M41.4 24.8 L43.8 23.4" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="27" cy="25.4" r="4.4" fill="rgba(255,255,255,0.28)" stroke={INK} strokeWidth="2.2" />
          <circle cx="37" cy="25.4" r="4.4" fill="rgba(255,255,255,0.28)" stroke={INK} strokeWidth="2.2" />
          <path d="M31.4 25.4 H32.6" fill="none" stroke={INK} strokeWidth="2.2" />
        </>
      }
      prop={<HighballProp drink="#bfe9df" straw="#e6296b" />}
    />
  );
}

function CapIcon() {
  return (
    <Person
      skin="#f7d3ad"
      shirt="#f3ead8"
      vest="#3c4a5c"
      button="#f4b62f"
      hairFront={
        <>
          <path d="M21.4 24.6 C21 22 21.4 20 22.6 18.4 L25 25.4 Z" fill="#e8b85a" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M42.6 24.6 C43 22 42.6 20 41.4 18.4 L39 25.4 Z" fill="#e8b85a" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M20.8 22 L9.8 24.6 C8.4 25 8.6 27.2 10.2 27.2 L21.6 26 Z" fill="#2f8f84" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path
            d="M20.4 22.2 C20.4 12.4 25.2 7.8 32 7.8 C38.8 7.8 43.6 12.4 43.6 22.2 Z"
            fill="#2f8f84"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="9" r="2" fill="#f4b62f" stroke={INK} strokeWidth="2.2" />
        </>
      }
    />
  );
}

function VeteranIcon() {
  return (
    <Person
      skin="#e7b28a"
      shirt="#f3ead8"
      vest="#6f7f45"
      bow="#f4b62f"
      mouth="none"
      hairFront={
        <path
          d="M20.9 25.8 C20.3 14.8 25.2 9.2 32 9.2 C38.8 9.2 43.7 14.8 43.1 25.8 L43.1 22 C40.6 18 37 16.2 32 16.2 C27 16.2 23.4 18 20.9 22 Z"
          fill="#c5c9d2"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      }
      over={
        <path
          d="M26 29.2 C27.8 27.6 30.4 27.6 32 29.4 C33.6 27.6 36.2 27.6 38 29.2 C36.6 31.6 33.6 31.6 32 30.4 C30.4 31.6 27.4 31.6 26 29.2 Z"
          fill="#c5c9d2"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      }
      prop={<RocksProp drink="#c9772b" />}
    />
  );
}

function MartiniIcon() {
  return (
    <>
      <path d="M11.6 13 H52.4 L32 38 Z" fill="#ffffff" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M17.8 18.6 H46.2 L32 36 Z" fill="#f28fa8" />
      <path d="M27.6 19.4 L37.6 33.4" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="34.6" cy="29.2" r="3.8" fill="#9bcf4e" stroke={INK} strokeWidth="2.2" />
      <circle cx="33.6" cy="28.4" r="1.1" fill="#e6296b" />
      <path d="M32 38 V54.6" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M19.4 56.6 H44.6" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    </>
  );
}

function ShakerIcon() {
  return (
    <>
      <path
        d="M20.6 31 H43.4 L41 57.4 C40.7 60 38.8 62 36.2 62 H27.8 C25.2 62 23.3 60 23 57.4 Z"
        fill="#2f8f84"
        stroke={INK}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M26 36.6 V53.6" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
      <path d="M22.4 31 L26.2 22.6 H37.8 L41.6 31 Z" fill="#dfe5ea" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <rect x="27.2" y="15.4" width="9.6" height="7.2" rx="2" fill="#cfd6dc" stroke={INK} strokeWidth="3.2" />
    </>
  );
}

const ICONS: Record<ProfileIconId, ReactNode> = {
  bartender: <BartenderIcon />,
  landlady: <LandladyIcon />,
  beard: <BeardIcon />,
  glasses: <GlassesIcon />,
  cap: <CapIcon />,
  veteran: <VeteranIcon />,
  martini: <MartiniIcon />,
  shaker: <ShakerIcon />,
};

/* ------------------------------------------------------------------ badge */

export function ProfileIcon({ id, size = 40, className }: { id: ProfileIconId; size?: number; className?: string }) {
  const clipId = `pf-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`pf-badge${className ? ` ${className}` : ""}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="32" fill="#ffffff" />
      <g clipPath={`url(#${clipId})`}>{ICONS[id]}</g>
    </svg>
  );
}
