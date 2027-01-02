import { expect, test } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

type Frame = { loading: boolean; top: number | null };

// Short pages in a tall window are where a footer can also jump up.
for (const route of ["/accessibility", "/privacy", "/terms", "/about"]) {
  for (const height of [844, 2560]) {
    test(`${route} footer waits for the page at ${height}px`, async ({
      page,
      viewport,
    }) => {
      await page.setViewportSize({ width: viewport!.width, height });
      await installFixtureRoutes(page);
      await page.addInitScript(() => {
        const frames: Frame[] = [];
        Object.assign(window, { frames_: frames });
        const tick = () => {
          const footer = document.querySelector("footer");
          if (footer)
            frames.push({
              loading: [...document.querySelectorAll("p")].some(
                (p) => p.textContent === "Loading..." && p.checkVisibility(),
              ),
              top: footer.checkVisibility()
                ? Math.round(footer.getBoundingClientRect().top)
                : null,
            });
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page.locator("footer")).toBeVisible();
      const frames = await page.evaluate(
        () => (window as unknown as { frames_: Frame[] }).frames_,
      );
      expect(
        frames.some((f) => f.loading),
        "saw the loading screen",
      ).toBe(true);
      expect(frames.filter((f) => f.loading && f.top !== null)).toEqual([]);
      const tops = frames.flatMap((f) => (f.top === null ? [] : [f.top]));
      expect(tops.filter((top, i) => i > 0 && top < tops[i - 1])).toEqual([]);
    });
  }
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 1440, height: 2560 },
]) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    for (const walk of [false, true]) {
      test(walk ? "link walk and Back" : "direct project", async ({ page }) => {
        await installFixtureRoutes(page);
        await page.addInitScript(() => {
          type Sample = Frame & { path: string; at: number; inView: boolean };
          const samples: Sample[] = [];
          Object.assign(window, { samples });
          function tick() {
            const footer = document.querySelector("footer");
            if (footer) {
              const loading =
                !!document
                  .querySelector("main.animate-pulse")
                  ?.checkVisibility() ||
                [...document.querySelectorAll("p")].some(
                  (p) => p.textContent === "Loading..." && p.checkVisibility(),
                );
              const top = footer.checkVisibility()
                ? Math.round(footer.getBoundingClientRect().top + scrollY)
                : null;
              const rect = footer.getBoundingClientRect();
              const inView =
                top !== null && rect.top < innerHeight && rect.bottom > 0;
              const path = location.pathname;
              const prev = samples.at(-1);
              if (
                prev?.path !== path ||
                prev.loading !== loading ||
                prev.top !== top ||
                prev.inView !== inView
              )
                samples.push({
                  path,
                  loading,
                  top,
                  inView,
                  at: Math.round(performance.now()),
                });
            }
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
        const project = "/projects/brainlayer";
        await page.goto(walk ? "/" : project, { waitUntil: "networkidle" });
        const footer = page.locator("footer");
        await expect(footer).toBeVisible();
        if (walk) {
          for (const path of ["/projects", project, "/about", "/contact"]) {
            const scope = path === project ? page : footer;
            await scope.locator(`a[href="${path}"]:visible`).first().click();
            await page.waitForURL((url) => url.pathname === path);
            await expect(
              page.locator("main.animate-pulse:visible"),
            ).toHaveCount(0);
            await expect(
              page.getByText("Loading...", { exact: true }),
            ).toBeHidden();
            await expect(footer).toBeVisible();
            await page.evaluate(
              () =>
                new Promise<void>((resolve) =>
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => resolve()),
                  ),
                ),
            );
          }
          await page.goBack();
          await page.waitForURL((url) => url.pathname === "/about");
          await expect(footer).toBeVisible();
        }
        const samples = await page.evaluate(
          () =>
            (
              window as unknown as {
                samples: (Frame & { inView: boolean; path: string })[];
              }
            ).samples,
        );
        await test.info().attach("footer positions", {
          body: JSON.stringify({ viewport, walk, samples }),
          contentType: "application/json",
        });
        expect(
          samples.some(
            (f) => f.path === project && f.top !== null && !f.loading,
          ),
        ).toBe(true);
        expect(samples.filter((f) => f.loading && f.inView)).toEqual([]);
      });
    }
    if (viewport.height !== 2560) {
      test.describe("without JavaScript", () => {
        test.use({ javaScriptEnabled: false });
        test("footer links remain usable", async ({ page }) => {
          await installFixtureRoutes(page);
          await page.goto("/about");
          const link = page.locator('footer a[href="/accessibility"]');
          await expect(link).toBeVisible();
          await link.click();
          await expect(page).toHaveURL(/\/accessibility$/);
        });
      });
    }
  });
}
