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
  await expect(page.locator("body")).toHaveAttribute("data-saw-flight", "no");
});

async function openList(
  page: import("@playwright/test").Page,
  baseURL?: string,
  slug = "brainlayer",
) {
  await installFixtureRoutes(page, baseURL);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const card = page.locator(`main a[href="/projects/${slug}"]:has(h3)`);
  await card.evaluate((link) =>
    link.scrollIntoView({ behavior: "instant", block: "center" }),
  );
  return card;
}

async function latchFlight(
  page: import("@playwright/test").Page,
  fraction: number,
) {
  await page.evaluate((progress) => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector("[data-project-flight]")) return;
      observer.disconnect();
      for (const animation of document.getAnimations()) {
        if (animation.id !== "project-panel") continue;
        animation.pause();
        animation.currentTime =
          Number(animation.effect!.getTiming().duration) * progress;
      }
    });
    observer.observe(document.body, { childList: true });
  }, fraction);
}

test("the returning card is visible even at time zero", async ({
  page,
}, info) => {
  const card = await openList(page, info.project.use.baseURL);
  await card.click();
  await expect(page).toHaveURL(/\/projects\/brainlayer$/);
  const flight = page.locator("[data-project-flight]");
  await expect(flight).toHaveCount(0);
  await latchFlight(page, 0);
  await page.goBack();
  await expect(flight).toHaveCount(1);
  const opacity = await card.evaluate((link) =>
    Number(getComputedStyle(link).opacity),
  );
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(1);
});

for (const back of [true, false]) {
  for (const fraction of [0.1, 0.5]) {
    test(`turn ${back ? "Back to Forward" : "Forward to Back"} at ${fraction * 100}%`, async ({
      page,
    }, info) => {
      const card = await openList(page, info.project.use.baseURL);
      const flight = page.locator("[data-project-flight]");
      if (back) {
        await card.click();
        await expect(page).toHaveURL(/\/projects\/brainlayer$/);
        await expect(flight).toHaveCount(0);
      }
      await latchFlight(page, fraction);
      if (back) await page.goBack();
      else await card.click();
      await expect(flight).toHaveCount(1);
      const original = await flight.elementHandle();
      const sample = () =>
        flight.evaluate((layer) => {
          const title = layer.querySelector("h1")!;
          return {
            position: title.getBoundingClientRect().toJSON(),
            rest: Number(
              getComputedStyle(title.querySelector("span")!).opacity,
            ),
            description: Number(
              getComputedStyle(title.nextElementSibling!).opacity,
            ),
          };
        });
      const before = await sample();
      // Adding or removing the picture on reversal creates new fades.
      // Freeze those at the time the app assigned, before the next paint.
      await flight.evaluate((layer) => {
        const observer = new MutationObserver(() => {
          observer.disconnect();
          for (const animation of document.getAnimations()) {
            if (animation.id === "project-panel") animation.pause();
          }
        });
        observer.observe(layer, { childList: true });
      });
      if (back) {
        expect
          .soft(
            await card.evaluate((link) =>
              Number(getComputedStyle(link).opacity),
            ),
          )
          .toBeGreaterThan(0);
        await expect
          .soft(flight.locator(":scope > div"))
          .toHaveCount(0, { timeout: 200 });
        await page.goForward();
        await expect(page.locator("[data-project-heading]")).toBeAttached();
      } else {
        await page.goBack();
        await expect(card).toBeAttached();
      }
      expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
      expect.soft(await sample()).toEqual(before);
      if (back)
        await expect
          .soft(flight.locator(":scope > div:not([data-project-picture])"))
          .toHaveCount(0, { timeout: 200 });
      await page.evaluate(() => {
        for (const animation of document.getAnimations()) {
          if (animation.id === "project-panel") animation.play();
        }
      });
      await expect(flight).toHaveCount(0);
      await expect(
        back ? page.locator("[data-project-heading] h1") : card.locator("h3"),
      ).toBeVisible();
    });
  }
}

test("Back restores the finished Tools count on hover", async ({
  page,
}, info) => {
  test.skip(info.project.use.hasTouch === true, "Stationary mouse hover");
  const card = await openList(page, info.project.use.baseURL);
  const count = card
    .getByText("Tools", { exact: true })
    .locator("..")
    .locator("p")
    .first();
  await card.hover();
  await expect(count).toHaveText(/^[1-9]$|^1[01]$/);
  await expect(count).toHaveText("12");
  await card.click();
  await expect(page).toHaveURL(/\/projects\/brainlayer$/);
  await expect(page.locator("[data-project-flight]")).toHaveCount(0);
  await page.goBack();
  await expect(card).toBeAttached();
  await card.hover();
  expect(await count.textContent()).toBe("12");
});

test("a shared PNG preview carries the mark", async ({ page }, info) => {
  const card = await openList(page, info.project.use.baseURL, "mayart-candles");
  await latchFlight(page, 0.5);
  await card.click();
  const flight = page.locator("[data-project-flight]");
  await expect(flight).toHaveCount(1);
  await expect(flight.locator(":scope > img")).toHaveCount(1);
  await expect(flight.locator("[data-project-picture] img")).toHaveCount(0);
});

test("leaving the project via navigation clears the flight on arrival", async ({
  page,
}, info) => {
  const card = await openList(page, info.project.use.baseURL);
  await latchFlight(page, 0.1);
  await card.click();
  const flight = page.locator("[data-project-flight]");
  await expect(flight).toHaveCount(1);
  const menu = page.locator("nav:has(button):has(a[href='/about'])");
  await menu.locator("button").click();
  await menu.locator('a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about$/);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );
  expect(await flight.count()).toBe(0);
});
