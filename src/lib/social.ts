// People, public profiles and friends for Pour.
// A signed-in account keeps friends on the server. A guest keeps a local list
// in this browser, so the friend button still works on a single device.

import type { ProfileIconId } from "@/components/pour/ProfileIcons";
import { bartenderForHandle, type BartenderLook } from "./bartender";
import {
  GLASS_SKINS,
  PROFILE_THEMES,
  type GlassSkinId,
  type ProfileThemeId,
} from "./shop";

export type Relationship = "none" | "outgoing" | "incoming" | "friends" | "self";

export type PersonProfile = {
  handle: string;
  name: string;
  icon: ProfileIconId;
  bartender: BartenderLook;
  theme: ProfileThemeId;
  glassSkin: GlassSkinId;
  bio: string;
  /** True for a Pour account with a profile saved on the server. */
  real: boolean;
  drinks: number;
  hearts: number;
  downloads: number;
  friends: number;
};

export type PublicProfileRecord = {
  handle: string;
  name: string;
  icon: ProfileIconId;
  bartender: BartenderLook;
  theme: ProfileThemeId;
  glassSkin: GlassSkinId;
  bio: string;
  drinks: number;
  hearts: number;
  downloads: number;
  friends: number;
  since: number;
  relationship: Relationship;
};

export const GUEST_FRIENDS_KEY = "pourGuestFriends";

/** "@Maya_Mixes" and "maya_mixes" become the same handle: "@maya_mixes". */
export function normalizeHandle(value: string): string {
  const clean = value
    .trim()
    .replace(/^@+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20)
    .replace(/^_+|_+$/g, "");
  return clean ? `@${clean}` : "";
}

/** A steady number from a handle, so a maker's look never changes between visits. */
export function seedFor(value: string, salt: number): number {
  let hash = 2166136261 ^ salt;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  return hash >>> 0;
}

const MAKER_BIOS = [
  "Sharing easy mixes and bar favourites.",
  "Fresh drinks, bright garnishes and good company.",
  "Small pours, big flavour. Always testing a new glass.",
  "Classic recipes and a few surprises from the home bar.",
  "Here for the citrus, the bubbles and the late-night pour.",
];

/** A readable name from a handle: "@maya_mixes" becomes "Maya Mixes". */
export function nameFromHandle(handle: string): string {
  const parts = normalizeHandle(handle)
    .replace(/^@/, "")
    .split(/[_]+/)
    .filter(Boolean);
  if (parts.length === 0) return "Community maker";
  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * A maker from the recipe board has no account profile. Their look is picked
 * from the handle, so two makers never look the same and a view always has a
 * full themed profile to show.
 */
export function derivedProfileFor(handle: string): PersonProfile {
  const clean = normalizeHandle(handle) || "@pourhouse";
  const seed = seedFor(clean, 23);
  const theme = PROFILE_THEMES[(seed >>> 7) % PROFILE_THEMES.length]!.id;
  const glassSkin = GLASS_SKINS[(seed >>> 15) % GLASS_SKINS.length]!.id;
  const bio = MAKER_BIOS[(seed >>> 22) % MAKER_BIOS.length]!;
  return {
    handle: clean,
    name: nameFromHandle(clean),
    icon: "bartender",
    bartender: bartenderForHandle(clean),
    theme,
    glassSkin,
    bio,
    real: false,
    drinks: 0,
    hearts: 0,
    downloads: 0,
    friends: 0,
  };
}

export function loadGuestFriends(): string[] {
  try {
    if (typeof window === "undefined") return [];
    const raw: unknown = JSON.parse(window.localStorage.getItem(GUEST_FRIENDS_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    const clean = raw
      .filter((entry): entry is string => typeof entry === "string")
      .map(normalizeHandle)
      .filter(Boolean);
    return [...new Set(clean)];
  } catch {
    return [];
  }
}

export function saveGuestFriends(handles: string[]) {
  try {
    if (typeof window === "undefined") return;
    const clean = [...new Set(handles.map(normalizeHandle).filter(Boolean))];
    window.localStorage.setItem(GUEST_FRIENDS_KEY, JSON.stringify(clean));
  } catch {
    // The list still works for this visit.
  }
}

/** The one-word relationship between the viewer and another handle. */
export function relationshipFor(
  handle: string,
  lists: { friends: string[]; outgoing?: string[]; incoming?: string[] },
  selfHandle?: string,
): Relationship {
  const clean = normalizeHandle(handle);
  if (!clean) return "none";
  if (selfHandle && normalizeHandle(selfHandle) === clean) return "self";
  if (lists.friends.includes(clean)) return "friends";
  if ((lists.outgoing ?? []).includes(clean)) return "outgoing";
  if ((lists.incoming ?? []).includes(clean)) return "incoming";
  return "none";
}

/** The label and accessible name for the one-tap friend button. */
export function friendActionFor(
  handle: string,
  relationship: Relationship,
): { label: string; ariaLabel: string; action: "add" | "request" | "accept" | "friends" | "self" | "none" } {
  if (relationship === "self") return { label: "You", ariaLabel: "This is your profile", action: "none" };
  if (relationship === "friends") {
    return { label: "Friends ✓", ariaLabel: `Remove ${handle} from friends`, action: "friends" };
  }
  if (relationship === "outgoing") {
    return { label: "Request sent", ariaLabel: `Cancel friend request to ${handle}`, action: "request" };
  }
  if (relationship === "incoming") {
    return { label: "Accept request", ariaLabel: `Accept friend request from ${handle}`, action: "accept" };
  }
  return { label: "Add friend", ariaLabel: `Add ${handle} as a friend`, action: "add" };
}
