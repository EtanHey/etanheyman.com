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
      expect(frames.some((f) => f.loading), "saw the loading screen").toBe(true);
      expect(frames.filter((f) => f.loading && f.top !== null)).toEqual([]);
      const tops = frames.flatMap((f) => (f.top === null ? [] : [f.top]));
      expect(tops.filter((top, i) => i > 0 && top < tops[i - 1])).toEqual([]);
    });
  }
}
