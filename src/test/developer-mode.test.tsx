import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEVELOPER_MODE, PhoneFrame } from "@/components/pour/PhoneFrame";
import { Route } from "@/routes/index";

// Developer mode adds one dev menu to the page: a Phone/Desktop switch, Home, relaunch,
// the theme button and the scroll-speed slider. The same menu shows in both views, so the
// way out of the phone sits where the way in was. These tests keep a later edit from
// breaking that silently.

const APP_MARKER = "app-view";

// The page draws the app view and the framed phone together, and CSS shows one by window
// width. A click pins one shell with is-shown or is-hidden.
function renderFrame() {
  const view = render(
    <PhoneFrame iframeSrc="/?embed=1" desktopView={<div data-testid={APP_MARKER}>App</div>} />,
  );
  return {
    app: view.container.querySelector(".pour-app-shell")!,
    frame: view.container.querySelector(".pour-frame-shell")!,
  };
}

describe("developer mode phone view", () => {
  it("draws both shells on the server, so the width picks one at the first paint", () => {
    const shells = renderFrame();
    expect(shells.app).toBeTruthy();
    expect(shells.frame).toBeTruthy();
    // Neither shell is pinned at load: the window width decides.
    expect(shells.app.className).not.toContain("is-");
    expect(shells.frame.className).not.toContain("is-");
    expect(screen.getByTestId(APP_MARKER)).toBeTruthy();
  });

  it("shows the dev menu only while the saved developer mode is on", () => {
    renderFrame();
    // Guards the switch itself: the menu must never show while mode is off.
    if (DEVELOPER_MODE) {
      expect(screen.getByRole("button", { name: "Phone" })).toBeTruthy();
      expect(screen.getByRole("button", { name: "Desktop" })).toBeTruthy();
      expect(screen.getByLabelText("Scroll speed")).toBeTruthy();
    } else {
      // The public build has no dev menu at all. The plain chips may still sit in the
      // page for the other view, so the menu itself is the thing to check.
      expect(screen.queryByTestId("dev-menu")).toBeNull();
      expect(screen.queryByLabelText("Scroll speed")).toBeNull();
    }
  });

  it.runIf(DEVELOPER_MODE)("pins the phone view, then the app view again", () => {
    const shells = renderFrame();
    fireEvent.click(screen.getByRole("button", { name: "Phone" }));

    expect(shells.frame.className).toContain("is-shown");
    expect(shells.app.className).toContain("is-hidden");

    fireEvent.click(screen.getByRole("button", { name: "Desktop" }));

    expect(shells.app.className).toContain("is-shown");
    expect(shells.frame.className).toContain("is-hidden");
  });

  it.runIf(DEVELOPER_MODE)("keeps one menu in both views", () => {
    const shells = renderFrame();
    fireEvent.click(screen.getByRole("button", { name: "Desktop" }));
    // The menu does not move or leave when the format changes.
    expect(screen.getByRole("button", { name: "Phone" })).toBeTruthy();
    expect(screen.getByLabelText("Scroll speed")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Phone" }));
    expect(shells.frame.className).toContain("is-shown");
    expect(screen.getByRole("button", { name: "Desktop" })).toBeTruthy();
    expect(screen.getByLabelText("Scroll speed")).toBeTruthy();
  });

  it("keeps the embed flag from the address, as a number or as text", () => {
    // The simulated phone loads the app at ?embed=1, and that page must not build a
    // second phone frame around itself. The router reads a bare 1 as a number, and its
    // own writes as a quoted string, so both must count as the flag.
    const search = Route.options.validateSearch as (next: Record<string, unknown>) => {
      embed?: string;
    };
    expect(search({ embed: "1", theme: "dark" }).embed).toBe("1");
    expect(search({ embed: 1 }).embed).toBe("1");
    expect(search({ theme: "dark" }).embed).toBeUndefined();
  });
});
