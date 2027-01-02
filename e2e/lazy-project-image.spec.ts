import { expect, test } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

test("a pending lazy logo survives an early decode rejection", async ({
  page,
}, testInfo) => {
  await installFixtureRoutes(page, testInfo.project.use.baseURL);
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      if (this.src.endsWith("/songscript-logo.png") && !this.complete) {
        return Promise.reject(
          new DOMException("Still loading", "EncodingError"),
        );
      }
      return decode.call(this);
    };
  });

  // SongScript has only a lazy logo. Keep its valid PNG pending until we scroll.
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/songscript-logo.png", async (route) => {
    await pending;
    await route.fallback();
  });
  await page.goto("/projects");
  const card = page.locator('main a[href="/projects/songscript"]');
  try {
    await card.scrollIntoViewIfNeeded();
  } finally {
    release();
  }
  const logo = card.locator('img[loading="lazy"]');
  await expect(logo).toBeVisible();
  await expect
    .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(card.locator("[data-image-fallback] span")).toHaveCount(0);
});
