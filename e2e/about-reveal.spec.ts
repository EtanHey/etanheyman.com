import { expect, test, type Page } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

async function introBoxes(page: Page) {
  return page
    .getByRole("heading", { name: "Etan Heyman", exact: true })
    .evaluate(async (heading) => {
      await document.fonts.ready;
      return Array.from(
        heading.parentElement!.querySelectorAll("h1, h3, p, a"),
        (el) => {
          const { left, top, width, height } = el.getBoundingClientRect();
          return { left, top, width, height };
        },
      );
    });
}

for (const width of [390, 768, 1280, 1920]) {
  test(`About intro stays put at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await installFixtureRoutes(page);

    // Pause HTML parsing after the shell, before React can reveal the page.
    // Holding just the external JS chunks misses the inline reveal script.
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/hold-about.js", async (route) => {
      await held;
      await route.fulfill({ contentType: "application/javascript", body: "" });
    });
    await page.route("**/about", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        "</footer>",
        '</footer><script src="/hold-about.js"></script>',
      );
      await route.fulfill({ response, body });
    });

    const loading = page.locator("[data-page-loading]");
    const paused = page.waitForRequest("**/hold-about.js");
    await page.goto("/about", { waitUntil: "commit" });
    await paused;
    let before;
    try {
      await expect(loading).toBeVisible();
      before = await introBoxes(page);
      expect(before).toHaveLength(5);
    } finally {
      release();
    }
    await expect(loading).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    const after = await introBoxes(page);
    expect(after).toHaveLength(5);
    await test.info().attach("intro boxes", {
      body: JSON.stringify({ width, before, after }),
      contentType: "application/json",
    });
    for (const [i, box] of before.entries()) {
      for (const key of ["left", "top", "width", "height"] as const) {
        expect(
          Math.abs(box[key] - after[i][key]),
          `box ${i} ${key}`,
        ).toBeLessThanOrEqual(1);
      }
    }
  });
}
