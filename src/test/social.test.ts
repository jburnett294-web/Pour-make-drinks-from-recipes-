import { beforeEach, describe, expect, it } from "vitest";

import {
  derivedProfileFor,
  friendActionFor,
  GUEST_FRIENDS_KEY,
  loadGuestFriends,
  nameFromHandle,
  normalizeHandle,
  relationshipFor,
  saveGuestFriends,
} from "@/lib/social";
import { GLASS_SKINS, PROFILE_THEMES } from "@/lib/shop";

beforeEach(() => {
  window.localStorage.clear();
});

describe("public profiles", () => {
  it("normalizes handles and makes a readable name", () => {
    expect(normalizeHandle("@Maya_Mixes")).toBe("@maya_mixes");
    expect(normalizeHandle("  maya_mixes ")).toBe("@maya_mixes");
    expect(normalizeHandle("___")).toBe("");
    expect(nameFromHandle("@maya_mixes")).toBe("Maya Mixes");
    expect(nameFromHandle("@pourhouse")).toBe("Pourhouse");
  });

  it("gives every maker a steady, complete custom look", () => {
    const first = derivedProfileFor("@maya_mixes");
    const again = derivedProfileFor("maya_mixes");
    const other = derivedProfileFor("@zane_bar");
    expect(first).toEqual(again);
    expect(first.handle).toBe("@maya_mixes");
    expect(first.real).toBe(false);
    expect(PROFILE_THEMES.some((theme) => theme.id === first.theme)).toBe(true);
    expect(GLASS_SKINS.some((skin) => skin.id === first.glassSkin)).toBe(true);
    expect(first.bio.length).toBeGreaterThan(0);
    expect(first.icon).toBeTruthy();
    expect(first).not.toEqual(other);
  });
});

describe("friends", () => {
  it("works out the relationship between you and a handle", () => {
    const lists = { friends: ["@maya"], outgoing: ["@zane"], incoming: ["@kiwi"] };
    expect(relationshipFor("@maya", lists, "@me")).toBe("friends");
    expect(relationshipFor("@zane", lists, "@me")).toBe("outgoing");
    expect(relationshipFor("@kiwi", lists, "@me")).toBe("incoming");
    expect(relationshipFor("@new", lists, "@me")).toBe("none");
    expect(relationshipFor("@me", lists, "@me")).toBe("self");
    expect(relationshipFor("", lists, "@me")).toBe("none");
  });

  it("names the friend button for each state", () => {
    expect(friendActionFor("@maya", "none")).toMatchObject({ label: "Add friend", action: "add" });
    expect(friendActionFor("@maya", "outgoing")).toMatchObject({ label: "Request sent", action: "request" });
    expect(friendActionFor("@maya", "incoming")).toMatchObject({ label: "Accept request", action: "accept" });
    expect(friendActionFor("@maya", "friends")).toMatchObject({ label: "Friends ✓", action: "friends" });
    expect(friendActionFor("@maya", "self").action).toBe("none");
    expect(friendActionFor("@maya", "none").ariaLabel).toBe("Add @maya as a friend");
  });

  it("keeps a guest friend list in this browser", () => {
    expect(loadGuestFriends()).toEqual([]);
    saveGuestFriends(["@Maya", "maya", "@zane", "", "bad handle!"]);
    expect(JSON.parse(window.localStorage.getItem(GUEST_FRIENDS_KEY) || "[]")).toEqual([
      "@maya",
      "@zane",
      "@badhandle",
    ]);
    expect(loadGuestFriends()).toEqual(["@maya", "@zane", "@badhandle"]);
    window.localStorage.setItem(GUEST_FRIENDS_KEY, "not json");
    expect(loadGuestFriends()).toEqual([]);
  });
});
