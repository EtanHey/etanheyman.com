import { expect, test } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

for (const path of ["/", "/projects"]) {
  test(`Back reverses the same project title from ${path} at halfway`, async ({
    page,
  }, testInfo) => {
    await installFixtureRoutes(page, testInfo.project.use.baseURL);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    // Initial hydration can restore the top of the page after the load event.
    // Establish the scrolled source only once that navigation has settled.
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const card = page.locator('main a[href="/projects/brainlayer"]:has(h3)');
    await card.evaluate((link) =>
      link.scrollIntoView({ behavior: "instant", block: "center" }),
    );
    const before = await page.evaluate(() => ({
      scroll: scrollY,
      count: history.length,
    }));
    expect(before.scroll).toBeGreaterThan(0);

    // Latch the real animations before their first paint. A timer can miss
    // the whole transition when the browser is busy loading the route.
    await page.evaluate(() => {
      const observer = new MutationObserver(() => {
        const layer = document.querySelector("[data-project-flight]");
        if (!layer) return;
        observer.disconnect();
        for (const animation of document.getAnimations()) {
          if (animation.id !== "project-panel") continue;
          animation.pause();
          animation.currentTime =
            Number(animation.effect!.getTiming().duration) / 2;
        }
      });
      observer.observe(document.body, { childList: true });
    });
    await card.click();
    await expect(page).toHaveURL(/\/projects\/brainlayer$/);
    expect(await page.evaluate(() => history.length)).toBe(before.count + 1);
    const flight = page.locator("[data-project-flight]");
    await expect(flight).toHaveCount(1);
    const original = await flight.elementHandle();
    const position = () =>
      flight
        .locator("[data-flight-title]")
        .evaluateAll((parts) =>
          parts
            .filter((part) => getComputedStyle(part).opacity === "1")
            .map((part) => part.getBoundingClientRect().toJSON()),
        );
    const halfway = await position();
    expect(halfway).toHaveLength(1);

    await page.goBack();
    await expect(card).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(before.scroll);
    expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
    expect(await position()).toEqual(halfway);
    const rate = await flight.evaluate((layer) => {
      const [clock] = layer.getAnimations({ subtree: true });
      for (const animation of document.getAnimations()) {
        if (animation.id === "project-panel") animation.play();
      }
      return clock.playbackRate;
    });
    expect(rate).toBeLessThan(0);
    await expect(flight).toHaveCount(0);
    await expect(card.locator("h3")).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(before.scroll);
  });
}

test("a fresh Back starts every project animation at a positive rate", async ({
  page,
}, testInfo) => {
  await installFixtureRoutes(page, testInfo.project.use.baseURL);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const card = page.locator('main a[href="/projects/brainlayer"]:has(h3)');
  await card.evaluate((link) =>
    link.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  await card.click();
  await expect(page.locator("main h1")).toContainText("BrainLayer");
  await expect(page.locator("[data-project-flight]")).toHaveCount(0);

  // Capture the new layer before it can finish. updatePlaybackRate applies
  // asynchronously, so read each rate only once its pending play resolves.
  const timings = await page.evaluate(
    () =>
      new Promise<{ rate: number; direction: PlaybackDirection }[]>(
        (resolve, reject) => {
          const observer = new MutationObserver(() => {
            if (!document.querySelector("[data-project-flight]")) return;
            observer.disconnect();
            const animations = document
              .getAnimations()
              .filter((animation) => animation.id === "project-panel");
            Promise.all(animations.map((animation) => animation.ready)).then(
              (ready) =>
                resolve(
                  ready.map((animation) => ({
                    rate: animation.playbackRate,
                    direction: animation.effect!.getTiming().direction!,
                  })),
                ),
              reject,
            );
          });
          observer.observe(document.body, { childList: true });
          history.back();
        },
      ),
  );
  expect(timings.length).toBeGreaterThan(0);
  for (const timing of timings) {
    expect(timing.rate).toBeGreaterThan(0);
    expect(timing.direction).toBe("reverse");
  }
  await expect(card.locator("h3")).toBeVisible();
});

test("Back from a missing project never flies between cards", async ({
  page,
}, testInfo) => {
  await installFixtureRoutes(page, testInfo.project.use.baseURL);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Change the slug in both the rendered link and its hydration data. Let
  // Next handle the missing project itself so the client stays mounted.
  await page.route("**/projects", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replaceAll("brainlayer", "absentdemo");
    await route.fulfill({ response, body });
  });
  await page.goto("/projects", { waitUntil: "networkidle" });
  const card = page.locator('main a[href="/projects/absentdemo"]:has(h3)');
  await card.evaluate((link) =>
    link.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  await card.click();
  await expect(page).toHaveURL(/\/projects\/absentdemo$/);
  // Next can send 200 before the streamed notFound boundary resolves.
  const response = await page.request.get(page.url());
  expect(await response.text()).toContain("NEXT_HTTP_ERROR_FALLBACK;404");
  await expect(page.locator("[data-project-heading]")).toHaveCount(0);
  await expect(card).toHaveCount(0);
  await page.evaluate(() => {
    document.body.dataset.sawFlight = "no";
    const observer = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes)
          if (node instanceof Element && node.matches("[data-project-flight]"))
            document.body.dataset.sawFlight = "yes";
    });
    observer.observe(document.body, { childList: true });
  });
  await page.goBack();
  await expect(card.locator("h3")).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-saw-flight",
    "yes",
  );
});
