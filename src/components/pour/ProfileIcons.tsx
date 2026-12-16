// Profile pictures for Pour, drawn in one bold-outline style: a white round
// badge, flat colours and thick near-black lines.
// People now use the custom bartender maker. The old people icons and the
// standalone drink glass pictures are gone. Only shop badge pictures remain.

import { useId, type ReactNode } from "react";

import { BartenderAvatar } from "./BartenderAvatar";
import type { BartenderLook } from "@/lib/bartender";

const INK = "#1a130f";

export type ProfileIconId =
  | "bartender"
  | "crown"
  | "pineapple"
  | "flamingo"
  | "tiki"
  | "disco"
  | "ace";

export type ProfileIconMeta = {
  id: ProfileIconId;
  name: string;
  /** 0 for a free icon; a point price for a Community shop icon. */
  price: number;
  blurb?: string;
};

/** "bartender" is the custom bartender look, so it is not in this grid. */
export const PROFILE_ICONS: ProfileIconMeta[] = [
  { id: "crown", name: "Crown keeper", price: 80, blurb: "A gold crown for a bar regular." },
  { id: "pineapple", name: "Pineapple club", price: 80, blurb: "A bright pineapple with a tropical twist." },
  { id: "flamingo", name: "Flamingo hour", price: 100, blurb: "A pink flamingo for slow afternoons." },
  { id: "tiki", name: "Tiki mug", price: 100, blurb: "A carved tiki mug with a bold grin." },
  { id: "disco", name: "Disco ball", price: 120, blurb: "A mirror-ball icon for party nights." },
  { id: "ace", name: "Lucky ace", price: 120, blurb: "A lucky card for the high roller." },
];

/** The custom bartender is free; no other picture comes free any more. */
export const FREE_PROFILE_ICONS = PROFILE_ICONS.filter((icon) => icon.price === 0);

export function isProfileIconId(value: unknown): value is ProfileIconId {
  return (
    value === "bartender" ||
    (typeof value === "string" && PROFILE_ICONS.some((icon) => icon.id === value))
  );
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

/* ------------------------------------------------------------------ icons */

function CrownIcon() {
  return (
    <>
      <path
        d="M11.8 21.8 L21.2 28.8 L26.6 13.8 L32 23.8 L37.4 13.8 L42.8 28.8 L52.2 21.8 L47.2 48.2 H16.8 Z"
        fill="#f4b62f"
        stroke={INK}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M22.8 27.8 L25.8 20.4" fill="none" stroke="#ffd97a" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
      <rect x="16.4" y="47.4" width="31.2" height="8" rx="2.6" fill="#e29a1f" stroke={INK} strokeWidth="3" />
      <circle cx="26.2" cy="28" r="2.5" fill="#e6296b" stroke={INK} strokeWidth="2" />
      <circle cx="37.8" cy="28" r="2.5" fill="#2f8f84" stroke={INK} strokeWidth="2" />
      <circle cx="32" cy="36.2" r="2.7" fill="#f4ead6" stroke={INK} strokeWidth="2" />
      <circle cx="23" cy="51.4" r="1.2" fill="#fff0c4" />
      <circle cx="32" cy="51.4" r="1.2" fill="#fff0c4" />
      <circle cx="41" cy="51.4" r="1.2" fill="#fff0c4" />
    </>
  );
}

function PineappleIcon() {
  return (
    <>
      <path d="M32 24.6 C26.4 19 23 12.8 24.8 6.4 C29 10.8 31.8 16.8 32 24.6 Z" fill="#42a86b" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M32 24.6 C37.6 19 41 12.8 39.2 6.4 C35 10.8 32.2 16.8 32 24.6 Z" fill="#2f8f84" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M32 24.8 C31.2 17 30.6 10.8 32 5 C33.8 10.8 33.8 17.4 32 24.8 Z" fill="#7bd47d" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <rect x="18.6" y="23.2" width="26.8" height="33" rx="12" fill="#f2bf3a" stroke={INK} strokeWidth="3.2" />
      <path
        d="M21.8 33.2 L42.2 43.2 M21.4 43.4 L35.8 50.4 M42.2 33.2 L25.2 46 M42.8 43.4 L31.2 49.8"
        fill="none"
        stroke="#a86317"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M22.4 28.2 C22.8 25.8 24.8 24.4 27 24.2" fill="none" stroke="#ffe08a" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
      <circle cx="27" cy="30" r="1.7" fill={INK} />
      <circle cx="37" cy="30" r="1.7" fill={INK} />
      <path d="M28 34 Q32 37 36 34" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
    </>
  );
}

function FlamingoIcon() {
  return (
    <>
      <path d="M34.8 48.6 V57.4" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M24.4 58.4 H41.6" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path
        d="M32.4 36 C27.4 32.2 26.8 26.6 29.4 22 C31.4 18.6 33.6 15.8 36.4 13.8"
        fill="none"
        stroke={INK}
        strokeWidth="8.2"
        strokeLinecap="round"
      />
      <path
        d="M32.4 36 C27.4 32.2 26.8 26.6 29.4 22 C31.4 18.6 33.6 15.8 36.4 13.8"
        fill="none"
        stroke="#f28fa8"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M24.8 40 C24.8 34.8 29.6 31.8 35.8 31.8 C42.8 31.8 48.4 35.4 48.4 40.6 C48.4 45.8 42.6 49 36 49 C29.4 49 24.8 45.2 24.8 40 Z"
        fill="#f28fa8"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M28.6 37.4 C33.4 34.2 41.2 35.4 44.2 39.8 C40.8 44 34.2 44.2 29.4 41.6 Z"
        fill="#e66f91"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="37" cy="12.8" r="5.5" fill="#f28fa8" stroke={INK} strokeWidth="2.8" />
      <path d="M41.4 11.4 L51.2 14.2 L42.2 16.8 Z" fill="#f4b62f" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M48 13.4 L51.2 14.2 L48.4 15.8 Z" fill={INK} />
      <circle cx="39" cy="11.6" r="1.5" fill={INK} />
      <path d="M34.4 8.8 C35.8 7.8 37.6 7.8 39 8.6" fill="none" stroke="#ffc4d4" strokeWidth="1.7" strokeLinecap="round" opacity="0.8" />
    </>
  );
}

function TikiIcon() {
  return (
    <>
      <path d="M18.4 21.2 C16.4 17 17.6 13.4 20.4 11.6 C22.6 14.8 22 18.2 20.8 21.4 Z" fill="#42a86b" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path
        d="M18 21.4 H46 L43.2 53.6 C42.8 57.8 39.8 60.4 36 60.4 H28 C24.2 60.4 21.2 57.8 20.8 53.6 Z"
        fill="#d79548"
        stroke={INK}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M17 21.2 H47" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M24.6 29.4 L30.4 32.8 M39.4 29.4 L33.6 32.8" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="27.4" cy="34.4" r="1.6" fill={INK} />
      <circle cx="36.6" cy="34.4" r="1.6" fill={INK} />
      <path d="M32 34 L29 39.6 H35 Z" fill="#b2732f" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M25.6 42.4 H38.4 C38 46.8 35.6 49.4 32 49.4 C28.4 49.4 26 46.8 25.6 42.4 Z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M29.2 42.8 V45.4 M34.8 42.8 V45.4" fill="none" stroke="#f4ead6" strokeWidth="2" strokeLinecap="round" />
      <path d="M22.6 52.4 H41.4" fill="none" stroke="#f4b62f" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 55.6 H40" fill="none" stroke="#b2732f" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
    </>
  );
}

function DiscoIcon() {
  return (
    <>
      <rect x="28.4" y="6.4" width="7.2" height="8.4" rx="2.2" fill="#dfe5ea" stroke={INK} strokeWidth="2.6" />
      <path d="M32 6.4 C32 4 36 3.8 36.6 6.4" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="32" cy="34.6" r="19.4" fill="#b9a7ff" stroke={INK} strokeWidth="3.2" />
      <path d="M32 15.2 V54" fill="none" stroke={INK} strokeWidth="1.8" opacity="0.35" />
      <path d="M12.8 34.6 H51.2 M16.4 24.2 H47.6 M16.4 45 H47.6" fill="none" stroke={INK} strokeWidth="1.8" opacity="0.35" />
      <path d="M23.4 17.6 C19.4 27 19.4 42.2 23.4 51.6 M40.6 17.6 C44.6 27 44.6 42.2 40.6 51.6" fill="none" stroke={INK} strokeWidth="1.8" opacity="0.35" />
      <path
        d="M22.2 21.8 L26 25.6 M38.6 42 L42.4 45.8 M39.8 22.8 L36.6 26"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.88"
      />
      <path d="M12.4 31.4 L18 30.6 L17.2 36.2 Z" fill="#f4b62f" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M45.2 47 L50.4 46.2 L49.6 51.4 Z" fill="#f28fa8" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="46.8" cy="18.6" r="2.2" fill="#2f8f84" stroke={INK} strokeWidth="1.8" />
    </>
  );
}

function AceIcon() {
  return (
    <>
      <g transform="rotate(-7 32 32)">
        <rect x="17" y="9" width="30" height="46" rx="6" fill="#fffdf7" stroke={INK} strokeWidth="3.2" />
        <rect x="20.2" y="12.2" width="23.6" height="39.6" rx="3.6" fill="none" stroke="#eadfc9" strokeWidth="1.4" />
        <path
          d="M32 18.6 C28.2 24 23.4 27.2 23.4 31.8 C23.4 35.4 27.2 37 29.8 35.2 L28.4 41 H35.6 L34.2 35.2 C36.8 37 40.6 35.4 40.6 31.8 C40.6 27.2 35.8 24 32 18.6 Z"
          fill={INK}
        />
        <path d="M23 15.4 H26.4 M23 18 H25" fill="none" stroke="#e6296b" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M37.6 44 H41 M39 46.6 H41" fill="none" stroke="#e6296b" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M36.6 14.2 l1.4 1.4 -1.4 1.4 -1.4 -1.4 z" fill="#f4b62f" />
      </g>
    </>
  );
}

const ICONS: Record<Exclude<ProfileIconId, "bartender">, ReactNode> = {
  crown: <CrownIcon />,
  pineapple: <PineappleIcon />,
  flamingo: <FlamingoIcon />,
  tiki: <TikiIcon />,
  disco: <DiscoIcon />,
  ace: <AceIcon />,
};

/* ------------------------------------------------------------------ badge */

export function ProfileIcon({
  id,
  size = 40,
  className,
  bartender,
}: {
  id: ProfileIconId;
  size?: number;
  className?: string | undefined;
  bartender?: BartenderLook | undefined;
}) {
  const clipId = `pf-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  if (id === "bartender") {
    return <BartenderAvatar look={bartender} size={size} className={className} />;
  }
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
