import { expect, test, type Page } from "@playwright/test";

async function openPlayground(page: Page) {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Pour Creation" });
  await expect(button).toBeVisible({ timeout: 15_000 });
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (await page.locator(".custom-visual").count()) return;
    await button.click();
    await page.waitForTimeout(600);
  }
  await expect(page.locator(".custom-visual")).toBeVisible();
}

type FieldState = {
  whole: boolean;
  gone: boolean;
  scrollTop: number;
  max: number;
  fieldTop: number;
  fieldBottom: number;
  fieldHeight: number;
};

async function readField(page: Page): Promise<FieldState> {
  return page.evaluate(() => {
    const controls = document.querySelector<HTMLElement>(".custom-controls");
    const field = document.querySelector<HTMLElement>(".custom-name-field");
    if (!controls || !field) throw new Error("The name field or the builder was not found.");
    const c = controls.getBoundingClientRect();
    const f = field.getBoundingClientRect();
    const whole = f.top >= c.top - 0.5 && f.bottom <= c.bottom + 0.5;
    const gone = f.bottom <= c.top + 0.5 || f.top >= c.bottom - 0.5;
    return {
      whole,
      gone,
      scrollTop: controls.scrollTop,
      max: controls.scrollHeight - controls.clientHeight,
      fieldTop: f.top - c.top,
      fieldBottom: f.bottom - c.top,
      fieldHeight: f.height,
    };
  });
}

test("the name field is whole or gone when the builder scrolls at 360x800", async ({ page }) => {
  expect(page.viewportSize()).toEqual({ width: 360, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem("pourPlus", "1");
  });
  await openPlayground(page);
  await expect(page.locator(".custom-name-field")).toBeVisible();
  await page.waitForTimeout(350);

  const initial = await readField(page);
  expect(initial.whole, JSON.stringify(initial)).toBe(true);
  expect(initial.max).toBeGreaterThan(initial.fieldHeight);

  const max = initial.max;
  const targets = [0, 8, 16, 24, 32, 40, 52, 68, Math.round(max / 2), max];
  for (const target of targets) {
    await page.evaluate((top) => {
      document.querySelector<HTMLElement>(".custom-controls")!.scrollTop = top;
    }, Math.min(target, max));
    await expect
      .poll(async () => {
        const state = await readField(page);
        return state.whole || state.gone;
      }, { timeout: 4_000, message: `name field left half-cut at scrollTop ${Math.min(target, max)}` })
      .toBe(true);
  }

  await page.evaluate(() => {
    document.querySelector<HTMLElement>(".custom-controls")!.scrollTop = 0;
  });
  await expect.poll(async () => (await readField(page)).whole, { timeout: 4_000 }).toBe(true);

  await page.evaluate(() => {
    const controls = document.querySelector<HTMLElement>(".custom-controls")!;
    controls.scrollTop = controls.scrollHeight;
  });
  await expect.poll(async () => (await readField(page)).gone, { timeout: 4_000 }).toBe(true);
});
