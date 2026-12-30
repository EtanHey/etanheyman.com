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

test("browsing reserves the wide photo's width before it loads", async ({
  page,
}) => {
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
  await thumb.evaluate(async (img: HTMLImageElement, svg) => {
    img.removeAttribute("srcset");
    img.src = "data:image/svg+xml," + encodeURIComponent(svg);
    img.loading = "eager";
    await img.decode();
  }, art);
  await page
    .getByRole("button", { name: "View Studio portrait" })
    .press("Enter");
  const wide = photos(page).getByRole("img", { name: "Wide artwork" });
  const expectedWidth = Math.min(540, page.viewportSize()!.width - 32);
  try {
    await photos(page).getByRole("button", { name: "Previous photo" }).click();
    const pending = await wide.evaluate(async (img: HTMLImageElement) => {
      await new Promise(requestAnimationFrame);
      const widths = new Set<number>();
      function sample() {
        widths.add(img.getBoundingClientRect().width);
        img.dataset.widths = JSON.stringify([...widths]);
        if (!img.complete) requestAnimationFrame(sample);
      }
      sample();
      return {
        complete: img.complete,
        width: img.getBoundingClientRect().width,
      };
    });
    expect(pending).toEqual({
      complete: false,
      width: expectedWidth,
    });
  } finally {
    release();
  }
  await wide.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    await new Promise(requestAnimationFrame);
  });
  await expect(wide).toHaveAttribute(
    "data-widths",
    JSON.stringify([expectedWidth]),
  );
  await expect(wide).toHaveCSS("width", expectedWidth + "px");
});
