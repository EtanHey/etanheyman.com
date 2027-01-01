import { expect, test, type Page } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

test.skip(!!process.env.BASE_URL, "Requires the invented journey fixture");

const photos = (page: Page) =>
  page.getByRole("dialog", { name: "Journey photos" });

test.beforeEach(async ({ page }) => {
  await installFixtureRoutes(page);
});

async function openJourney(page: Page) {
  await page.goto("/projects/beili-photographer", { waitUntil: "load" });
  const opener = page.getByRole("button", { name: "View Studio portrait" });
  await opener.scrollIntoViewIfNeeded();
  await opener.locator("img").evaluate((img: HTMLImageElement) => img.decode());
}

test("closing focuses the last viewed thumbnail and restores scrolling", async ({
  page,
}) => {
  await openJourney(page);
  const root = page.locator("html");
  await page.getByRole("button", { name: "View Studio portrait" }).click();
  await expect(photos(page)).toBeVisible();
  await expect(root).toHaveCSS("overflow", "hidden");
  await photos(page).getByRole("button", { name: "Next photo" }).click();
  await expect(
    photos(page).getByRole("img", { name: "A change of light" }),
  ).toBeVisible();
  await photos(page).getByRole("button", { name: "Close photos" }).click();
  await expect(photos(page)).toHaveCount(0);
  const last = page.getByRole("button", { name: "View A change of light" });
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport();
  await expect(root).not.toHaveCSS("overflow", "hidden");
  const y = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, -240);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(y);
});

test("Enter opens and Escape returns to the opener", async ({ page }) => {
  await openJourney(page);
  const opener = page.getByRole("button", { name: "View Studio portrait" });
  await opener.press("Enter");
  await expect(photos(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(photos(page)).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("reduced motion opens immediately", async ({ page }) => {
  await openJourney(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "View Studio portrait" }).click();
  await expect(photos(page).getByRole("img")).toBeVisible();
  expect(
    await photos(page).evaluate(
      (el) => el.getAnimations({ subtree: true }).length,
    ),
  ).toBe(0);
});

test("closing during animated entry reverses to the opener", async ({
  page,
}) => {
  await openJourney(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const opener = page.getByRole("button", { name: "View Studio portrait" });
  // Stop at a known point in the real animation, independent of runner speed.
  await opener.evaluate(async (button) => {
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await new Promise(requestAnimationFrame);
    const dialog = document.querySelector("dialog[open]")!;
    const entry = dialog.querySelector("img")!.getAnimations()[0];
    if (!entry) throw new Error("Expected animated entry");
    entry.currentTime = Number(entry.effect!.getTiming().duration) / 2;
    dialog
      .querySelector('button[aria-label="Close photos"]')!
      .dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await entry.ready;
    if (entry.playbackRate >= 0) throw new Error("Expected entry to reverse");
  });
  await expect(photos(page)).toHaveCount(0);
  await expect(opener).toBeFocused();
});

for (const cached of [true, false]) {
  test(
    cached
      ? "browsing reserves the wide photo's width before it loads"
      : "browsing holds the previous width when both images are pending",
    async ({ page }) => {
      const art =
        '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100"><rect width="300" height="100" fill="navy"/></svg>';
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(/domica-logo/, async (route) => {
        await gate;
        await route.fulfill({ contentType: "image/svg+xml", body: art });
      });
      await openJourney(page);
      // Simulate a cached thumbnail and a fresh request for the viewer.
      const thumb = page
        .getByRole("button", { name: "View Wide artwork" })
        .locator("img");
      if (cached)
        await thumb.evaluate(async (img: HTMLImageElement, svg) => {
          img.removeAttribute("srcset");
          img.src = "data:image/svg+xml," + encodeURIComponent(svg);
          img.loading = "eager";
          await img.decode();
        }, art);
      expect(
        await thumb.evaluate((img: HTMLImageElement) => img.naturalWidth > 0),
      ).toBe(cached);
      await page
        .getByRole("button", { name: "View Studio portrait" })
        .press("Enter");
      const dialog = photos(page);
      await dialog
        .getByRole("img")
        .evaluate((img: HTMLImageElement) => img.decode());
      const wide = dialog.getByRole("img", { name: "Wide artwork" });
      const expectedWidth = Math.min(540, page.viewportSize()!.width - 32);
      let prior: number;
      try {
        // Schedule the sampler before React replaces the keyed image. A locator
        // lookup after clicking can skip the first paint entirely.
        prior = await dialog
          .getByRole("button", { name: "Previous photo" })
          .evaluate(async (button: HTMLButtonElement) => {
            const modal = button.closest("dialog")!;
            const width = modal
              .querySelector("img")!
              .getBoundingClientRect().width;
            const frames: Array<[string, boolean, number]> = [];
            function sample() {
              const img = modal.querySelector("img")!;
              frames.push([
                img.alt,
                img.complete,
                img.getBoundingClientRect().width,
              ]);
              modal.dataset.frames = JSON.stringify(frames);
              if (!img.complete) requestAnimationFrame(sample);
            }
            requestAnimationFrame(sample);
            button.click();
            for (let i = 0; i < 6; i++)
              await new Promise(requestAnimationFrame);
            return width;
          });
        const pending = JSON.parse((await dialog.getAttribute("data-frames"))!);
        expect(pending.length).toBeGreaterThanOrEqual(6);
        for (const frame of pending)
          expect(frame).toEqual([
            "Wide artwork",
            false,
            cached ? expectedWidth : prior,
          ]);
      } finally {
        release();
      }
      await wide.evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        await new Promise(requestAnimationFrame);
      });
      await expect(wide).toHaveCSS("width", expectedWidth + "px");
      const frames: Array<[string, boolean, number]> = JSON.parse(
        (await dialog.getAttribute("data-frames"))!,
      );
      const widths = frames.map(([, , width]) => width);
      expect([...new Set(widths)]).toEqual([
        ...new Set([cached ? expectedWidth : prior, expectedWidth]),
      ]);
      expect(
        widths.filter((width, i) => i > 0 && widths[i - 1] !== width).length,
      ).toBeLessThanOrEqual(1);
    },
  );
}

test("opening describes the current photo and Tab wraps in both directions", async ({
  page,
}) => {
  await openJourney(page);
  await page
    .getByRole("button", { name: "View Studio portrait" })
    .press("Enter");
  const dialog = photos(page);
  await expect(dialog).toHaveAccessibleDescription("1 / 3 Studio portrait");
  const close = dialog.getByRole("button", { name: "Close photos" });
  const next = dialog.getByRole("button", { name: "Next photo" });
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(next).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator('[aria-live="polite"]')).toHaveText(
    "2 / 3A change of light",
  );
});
