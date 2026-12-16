import { expect, test, type Locator, type Page } from "@playwright/test";

type Issue = { pours: number; glass: string; kind: string; detail: string };

type Audit = {
  glass: string;
  issues: { kind: string; detail: string }[];
};

// Android raises the page's default font size with the system font setting.
// Chrome exposes the same setting, so the audit measures the same layout a
// phone draws at a larger text size. The label text is sized in rem.
async function setSystemFontSize(page: Page, scale: number) {
  const session = await page.context().newCDPSession(page);
  const px = Math.round(16 * scale);
  await session.send("Page.setFontSizes", { fontSizes: { standard: px, fixed: px } });
}

async function openPlayground(page: Page, desktop = false) {
  await page.goto("/");
  if (desktop) {
    // A wide window draws the phone frame first. The Desktop button shows the app itself.
    const desktopButton = page.getByRole("button", { name: "Desktop", exact: true });
    await expect(desktopButton).toBeVisible({ timeout: 15_000 });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (await page.locator(".pour-app-shell.is-shown").count()) break;
      await desktopButton.click();
      await page.waitForTimeout(500);
    }
    await expect(page.locator(".pour-app-shell")).toHaveClass(/is-shown/);
  }
  const button = page.getByRole("button", { name: "Pour Creation" });
  await expect(button).toBeVisible({ timeout: 15_000 });
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (await page.locator(".custom-visual").count()) return;
    await button.click();
    await page.waitForTimeout(600);
  }
  await expect(page.locator(".custom-visual")).toBeVisible();
}

async function openMixology(page: Page) {
  if (await page.locator(".custom-ingredients-window.open").count()) return;
  await page.locator(".custom-ingredients-open").click();
  await expect(page.locator(".custom-ingredients-window")).toHaveClass(/open/);
}

async function addPours(page: Page, count: number) {
  await openMixology(page);
  const openSection = async (details: Locator) => {
    await details.evaluate((el) => {
      const section = el as HTMLDetailsElement;
      if (section.open) return;
      section.open = true;
      section.dispatchEvent(new Event("toggle", { bubbles: true }));
    });
  };
  await openSection(page.locator('summary[aria-label="Alcohol"]').locator(".."));
  const group = page.locator('[data-ingredient-group="liquors"]');
  await openSection(group);
  const splashes = group.locator(".custom-splash");
  await expect(splashes.first()).toBeVisible();
  expect(await splashes.count()).toBeGreaterThanOrEqual(count);
  for (let i = 0; i < count; i += 1) {
    await splashes.nth(i).click();
  }
  await page.getByRole("button", { name: "Close Mixology" }).click();
  await expect(page.locator(".custom-wing")).toHaveCount(count);
}

async function resetDrink(page: Page) {
  // Empty glass shows only after an AI pour, so clear a hand-built drink row by row.
  // The rows sit in the Mixology window, which addPours closed.
  await openMixology(page);
  const removes = page.locator(".custom-mix-remove");
  while ((await removes.count()) > 0) {
    await removes.first().click();
  }
  await page.getByRole("button", { name: "Close Mixology" }).click();
  await expect(page.locator(".custom-wing")).toHaveCount(0);
}

/*
 * A label is good when its box does not overlap another on the same side, its
 * name and amount fit inside it, and its leader ends inside its colour band.
 * The geometry is read from the rendered page, so it also covers the shape of
 * each glass and the amount of space left beside a full bowl.
 */
async function audit(page: Page): Promise<Audit> {
  return page.evaluate(() => {
    const issues: { kind: string; detail: string }[] = [];
    const glass = document.querySelector(".custom-glass-name")?.textContent?.trim() ?? "";
    const wrap = document.querySelector<HTMLElement>(".custom-glass-wrap");
    const wings = Array.from(document.querySelectorAll<HTMLElement>(".custom-wing"));
    const lines = Array.from(document.querySelectorAll<SVGLineElement>(".custom-wing-lines line"));
    const layers = Array.from(document.querySelectorAll<SVGElement>(".custom-layer"));

    if (!wrap || wings.length === 0) {
      return { glass, issues: [{ kind: "layout", detail: "No glass or labels found." }] };
    }
    if (lines.length !== wings.length) {
      issues.push({
        kind: "leader-count",
        detail: `${lines.length} leaders for ${wings.length} labels`,
      });
    }
    if (layers.length !== wings.length) {
      issues.push({
        kind: "band-count",
        detail: `${layers.length} bands for ${wings.length} labels`,
      });
    }

    const wrapRect = wrap.getBoundingClientRect();
    const layerCenters = layers.map((layer) => {
      const rect = layer.getBoundingClientRect();
      return (rect.top + rect.bottom) / 2;
    });

    const items = wings.map((wing, index) => {
      const rect = wing.getBoundingClientRect();
      const name = wing.querySelector<HTMLElement>(".custom-wing-name");
      const amount = wing.querySelector<HTMLElement>("b");
      return {
        index,
        side: wing.classList.contains("left") ? "left" : "right",
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        name,
        amount,
        text: name?.textContent ?? "",
      };
    });

    for (const side of ["left", "right"] as const) {
      const sorted = items.filter((item) => item.side === side).sort((a, b) => a.top - b.top);
      for (let i = 1; i < sorted.length; i += 1) {
        if (sorted[i]!.top < sorted[i - 1]!.bottom - 0.5) {
          issues.push({
            kind: "label-overlap",
            detail: `${side}: "${sorted[i - 1]!.text}" and "${sorted[i]!.text}" overlap by ${Math.round(
              sorted[i - 1]!.bottom - sorted[i]!.top,
            )} px`,
          });
        }
      }
    }

    for (const item of items) {
      if (!item.name) {
        issues.push({ kind: "label-missing", detail: `Pour ${item.index + 1} has no name.` });
        continue;
      }
      const name = item.name;
      if (name.scrollWidth > name.clientWidth + 1 || name.scrollHeight > name.clientHeight + 1) {
        issues.push({
          kind: "label-cut",
          detail: `"${item.text}" is clipped (${name.scrollWidth}x${name.scrollHeight} in ${name.clientWidth}x${name.clientHeight})`,
        });
      }
      if (!item.amount?.textContent?.trim()) {
        issues.push({ kind: "amount-missing", detail: `"${item.text}" has no amount.` });
      }
    }

    // Bottom pour on the right, then left, then right again. The wings render in pour order.
    items.forEach((item, index) => {
      const expected = index % 2 === 0 ? "right" : "left";
      if (item.side !== expected) {
        issues.push({
          kind: "side-order",
          detail: `pour ${index + 1} is ${item.side}, expected ${expected}`,
        });
      }
    });

    items.forEach((item) => {
      const line = lines[item.index];
      if (!line) return;
      const x1 = Number(line.getAttribute("x1"));
      const x2 = Number(line.getAttribute("x2"));
      const y2 = Number(line.getAttribute("y2"));
      // The label starts on its own side; the line ends on the glass wall, which
      // can sit either side of the centre in a narrow V bowl.
      const onItsSide = item.side === "right" ? x1 > 100 : x1 < 0;
      if (!Number.isFinite(y2) || y2 < 0 || y2 > 100 || !onItsSide || !(x2 > 0 && x2 < 100)) {
        issues.push({
          kind: "leader-shape",
          detail: `"${item.text}" leader runs (${x1}, ${line.getAttribute("y1")}) to (${x2}, ${line.getAttribute("y2")})`,
        });
      }
      const bandCenter = layerCenters[item.index];
      if (!Number.isFinite(y2) || !Number.isFinite(bandCenter)) return;
      const endY = wrapRect.top + (y2 / 100) * wrapRect.height;
      const miss = Math.abs(endY - bandCenter);
      if (miss > 6) {
        issues.push({
          kind: "leader-miss",
          detail: `"${item.text}" leader ends ${Math.round(miss)} px from its band`,
        });
      }
    });

    // Nothing may reach past the panel's own edge: the glass and every name and
    // dot stay inside the window the drink is drawn in.
    const panel = document.querySelector<HTMLElement>(".custom-visual");
    if (panel) {
      const box = panel.getBoundingClientRect();
      const style = getComputedStyle(panel);
      const edge = {
        left: box.left + parseFloat(style.borderLeftWidth),
        right: box.right - parseFloat(style.borderRightWidth),
        top: box.top + parseFloat(style.borderTopWidth),
        bottom: box.bottom - parseFloat(style.borderBottomWidth),
      };
      const overhang = (rect: { left: number; right: number; top: number; bottom: number }) =>
        Math.max(
          edge.left - rect.left,
          rect.right - edge.right,
          edge.top - rect.top,
          rect.bottom - edge.bottom,
          0,
        );
      const glassOut = overhang(wrapRect);
      if (glassOut > 0.5) {
        issues.push({
          kind: "glass-outside",
          detail: `the glass runs ${Math.round(glassOut)} px past the panel edge`,
        });
      }
      for (const item of items) {
        const out = overhang(item);
        if (out > 0.5) {
          issues.push({
            kind: "label-outside",
            detail: `"${item.text}" runs ${Math.round(out)} px past the panel edge`,
          });
        }
      }
    }

    return { glass, issues };
  });
}

async function auditEveryLayout(page: Page, viewport: string, desktop = false) {
  await page.addInitScript(() => {
    localStorage.setItem("pourPlus", "1");
  });
  await openPlayground(page, desktop);
  const issues: Issue[] = [];

  for (let pours = 2; pours <= 8; pours += 1) {
    if (pours > 2) {
      await resetDrink(page);
    }
    await addPours(page, pours);

    for (let step = 0; step < 10; step += 1) {
      await page.waitForTimeout(180);
      const state = await audit(page);
      for (const issue of state.issues) {
        issues.push({ pours, glass: state.glass, ...issue });
      }
      if (step < 9) {
        const before = (await page.locator(".custom-glass-name").innerText()).trim();
        await page.getByRole("button", { name: "Next glass", exact: true }).click();
        await expect(page.locator(".custom-glass-name")).not.toHaveText(before);
        await page.waitForTimeout(180);
      }
    }
  }

  const report = issues
    .map((issue) => `${issue.pours} pours / ${issue.glass}: ${issue.kind} — ${issue.detail}`)
    .join("\n");
  expect(issues, `${viewport}\n${report}`).toEqual([]);
}

test("phone 360x800: 2 to 8 pours keep every label and leader true in all 10 glasses", async ({ page }) => {
  await auditEveryLayout(page, "phone 360x800");
});

// A larger system font makes every name taller. The labels must still show
// their full text and keep clear of each other.
for (const scale of [1.3, 1.5]) {
  test(`phone 360x800 at ${scale}x system font: no name is cut and no labels overlap`, async ({ page }) => {
    await setSystemFontSize(page, scale);
    await auditEveryLayout(page, `phone 360x800 at ${scale}x font`);
  });
}

// The panel has its own width on a computer, so the same rules run there.
test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test("1280x900: 2 to 8 pours keep every label and leader true in all 10 glasses", async ({ page }) => {
    await auditEveryLayout(page, "desktop 1280x900", true);
  });
});
