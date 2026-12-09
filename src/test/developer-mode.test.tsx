import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEVELOPER_MODE, PhoneFrame } from "@/components/pour/PhoneFrame";
import { Route } from "@/routes/index";

// Developer mode adds a "View as phone" chip to the app view at a phone-width window.
// The same chip turns into "Exit phone view" on the framed phone, so the way out sits
// where the way in was. These tests keep a later edit from breaking that silently.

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

  it("shows the chip only while the saved developer mode is on", () => {
    renderFrame();
    // Guards the switch itself: the chip must never show while mode is off.
    if (DEVELOPER_MODE) {
      expect(screen.getByRole("button", { name: "View as phone" })).toBeTruthy();
    } else {
      expect(screen.queryByRole("button", { name: "View as phone" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Exit phone view" })).toBeNull();
    }
  });

  it.runIf(DEVELOPER_MODE)("pins the phone view, then the app view again", () => {
    const shells = renderFrame();
    fireEvent.click(screen.getByRole("button", { name: "View as phone" }));

    expect(shells.frame.className).toContain("is-shown");
    expect(shells.app.className).toContain("is-hidden");

    fireEvent.click(screen.getByRole("button", { name: "Exit phone view" }));

    expect(shells.app.className).toContain("is-shown");
    expect(shells.frame.className).toContain("is-hidden");
  });

  it.runIf(DEVELOPER_MODE)("opens the phone view again after an exit", () => {
    const shells = renderFrame();
    fireEvent.click(screen.getByRole("button", { name: "View as phone" }));
    fireEvent.click(screen.getByRole("button", { name: "Exit phone view" }));
    // The exit leaves the page in its desktop mode, which must not block the way back in.
    fireEvent.click(screen.getByRole("button", { name: "View as phone" }));

    expect(shells.frame.className).toContain("is-shown");
    expect(shells.app.className).toContain("is-hidden");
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
