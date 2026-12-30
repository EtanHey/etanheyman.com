import { expect, test, type Page } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

test.skip(!!process.env.BASE_URL, "Requires the invented journey fixture");

const photos = (page: Page) =>
  page.getByRole("dialog", { name: "Journey photos" });

test.beforeEach(async ({ page }) => {
  await installFixtureRoutes(page);
  await page.goto("/projects/beili-photographer", { waitUntil: "load" });
  const opener = page.getByRole("button", { name: "View Studio portrait" });
  await opener.scrollIntoViewIfNeeded();
  await opener.locator("img").evaluate((img: HTMLImageElement) => img.decode());
});

test("closing focuses the last viewed thumbnail and restores scrolling", async ({
  page,
}) => {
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
  const opener = page.getByRole("button", { name: "View Studio portrait" });
  await opener.press("Enter");
  await expect(photos(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(photos(page)).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("reduced motion opens immediately", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "View Studio portrait" }).click();
  await expect(photos(page).getByRole("img")).toBeVisible();
  expect(
    await photos(page).evaluate(
      (el) => el.getAnimations({ subtree: true }).length,
    ),
  ).toBe(0);
});
