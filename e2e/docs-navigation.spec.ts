import { expect, test } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

const article = "/golems/docs/architecture";
const destination = "/golems/docs/deployment/railway";

for (const source of ["article", "menu"]) {
  for (const input of ["click", "Enter"]) {
    test(`${source} ${input} survives a heading change during navigation`, async ({
      page,
      isMobile,
    }) => {
      if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
      await installFixtureRoutes(page);
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      let held = false;
      // Include prefetches so a cached response cannot win the race.
      await page.route(
        (url) => url.pathname === destination,
        async (route) => {
          held = true;
          await gate;
          await route.continue();
        },
      );
      try {
        await page.goto(article);
        await page
          .locator('nav a[href="#event-flow"]')
          .waitFor({ state: "attached" });
        if (source === "menu" && isMobile)
          await page.locator('button[aria-controls="mobile-nav"]').click();
        const container =
          source === "article" ? "article" : isMobile ? "#mobile-nav" : "aside";
        const link = page
          .locator(`${container} a[href="${destination}"]`)
          .first();
        await link.scrollIntoViewIfNeeded();
        if (input === "Enter") await link.press("Enter");
        else await link.click();
        await expect.poll(() => held).toBe(true);
        await page.locator("#event-flow").evaluate((heading) => {
          window.scrollBy({
            top: heading.getBoundingClientRect().top - 120,
            behavior: "instant",
          });
        });
        await expect(page).toHaveURL(article + "#event-flow");
      } finally {
        release();
      }
      await expect(page).toHaveURL(
        /\/golems\/docs\/deployment\/railway(?:#.*)?$/,
      );
      await page.goBack();
      await expect(page).toHaveURL(article + "#event-flow");
      await expect(page.locator("#event-flow")).toBeInViewport();
    });
  }
}

test("section links survive sharing and reloading", async ({
  page,
  isMobile,
}) => {
  await installFixtureRoutes(page);
  const section = article + "#event-flow";
  await page.goto(article);
  await page
    .locator('nav a[href="#event-flow"]')
    .waitFor({ state: "attached" });
  const heading = page.locator("#event-flow");
  await heading.evaluate((el) =>
    el.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  await expect(page).toHaveURL(section);
  await page.setViewportSize(
    isMobile ? { width: 390, height: 800 } : { width: 1440, height: 900 },
  );
  if (isMobile) {
    const toggle = page.locator('button[aria-controls="mobile-nav"]');
    await toggle.click();
    await expect(page.locator("#mobile-nav")).toBeVisible();
    await expect(page).toHaveURL(section);
    await toggle.click();
  }
  await expect(page).toHaveURL(section);
  await expect(heading).toBeInViewport();
  await page.reload();
  await expect(heading).toBeInViewport();
  await expect(page).toHaveURL(section);
  await page.goto("about:blank");
  await page.goto(section);
  await expect(heading).toBeInViewport();
  await expect(page).toHaveURL(section);
  // Switching Modes also brings its first subheading into the observer band.
  if (!isMobile) {
    await page.locator('nav a[href="#api-cost-tracking"]').click();
    await expect(page.locator("#api-cost-tracking")).toBeInViewport();
    await expect(page).toHaveURL(article + "#api-cost-tracking");
  }
});
