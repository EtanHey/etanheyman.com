import { expect, test } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

const skill = "/golems/skills/pr-loop";
const architecture = "/golems/docs/architecture";

test.beforeEach(async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
  await installFixtureRoutes(page);
});

test("one main, named navigation and a return to the catalogue", async ({
  page,
  isMobile,
}) => {
  for (const path of ["/golems", "/golems/skills", architecture, skill]) {
    await page.goto(path);
    if (path === architecture)
      await page
        .locator('nav a[href="#event-flow"]')
        .waitFor({ state: "attached" });
    if (isMobile)
      await page.locator('button[aria-controls="mobile-nav"]').click();
    expect.soft(await page.getByRole("main").count(), path).toBe(1);
    const navs = page.getByRole("navigation");
    expect(await navs.count()).toBeGreaterThan(0);
    for (const nav of await navs.all())
      await expect.soft(nav).toHaveAccessibleName(/\S/, { timeout: 300 });
  }
  if (isMobile)
    await page.locator('button[aria-controls="mobile-nav"]').click();
  await expect(
    page
      .getByRole("main")
      .first()
      .getByRole("link", { name: "Skills Library" })
      .first(),
  ).toHaveAttribute("href", "/golems/skills");
});

test("filters and documentation announce both states", async ({ page }) => {
  await page.goto("/golems");
  const filter = page.getByRole("button", { name: /^Development/ });
  expect.soft(await filter.getAttribute("aria-pressed")).toBe("false");
  await filter.click();
  expect.soft(await filter.getAttribute("aria-pressed")).toBe("true");
  expect
    .soft(
      await page
        .getByRole("button", { name: /^All \(/ })
        .getAttribute("aria-pressed"),
    )
    .toBe("false");
  await page.goto(skill);
  const toggle = page.getByRole("button", {
    name: /Show full documentation|Show less/,
  });
  expect.soft(await toggle.getAttribute("aria-expanded")).toBe("false");
  await toggle.click();
  await expect(toggle).toHaveText("Show less");
  expect.soft(await toggle.getAttribute("aria-expanded")).toBe("true");
});

test("copy controls remain visible and clear of short and scrolled code", async ({
  page,
}) => {
  for (const path of ["/golems/docs/getting-started", skill]) {
    await page.goto(path);
    if (path === skill)
      await page
        .getByRole("button", { name: "Show full documentation" })
        .click();
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    const blocks = page.locator(
      'div:has(> button[aria-label="Copy to clipboard"]) > pre:visible',
    );
    expect(await blocks.count()).toBeGreaterThan(0);
    for (const block of await blocks.all()) {
      const result = await block.evaluate((pre) => {
        const button = pre.parentElement!.querySelector("button")!;
        // Exercise the actual scroll container at both extremes, independent of content edits.
        const original = Array.from(pre.childNodes);
        const gaps = [1, 300].map((length) => {
          pre.textContent = "W".repeat(length);
          pre.scrollLeft = pre.scrollWidth;
          const line = document.createRange();
          line.selectNodeContents(pre);
          return (
            button.getBoundingClientRect().left -
            line.getBoundingClientRect().right
          );
        });
        pre.replaceChildren(...original);
        return {
          opacity: getComputedStyle(button).opacity,
          gap: Math.min(...gaps),
        };
      });
      expect.soft(result.opacity, path).toBe("1");
      expect.soft(result.gap, path).toBeGreaterThanOrEqual(0);
    }
  }
});

test("reduced motion reveals text immediately and keyboard focus exposes card cues", async ({
  page,
}) => {
  await page.goto("/golems");
  const lines = page.locator(
    '[aria-label^="Terminal demonstration"] > div, [class*="fadeSlideUp"], pre > div[style*="lineReveal"]',
  );
  expect(await lines.count()).toBeGreaterThan(1);
  expect
    .soft(
      await lines.evaluateAll(
        (nodes) =>
          nodes.filter((node) => {
            const style = getComputedStyle(node);
            return style.animationName !== "none" || style.opacity !== "1";
          }).length,
      ),
    )
    .toBe(0);
  const cards = page.getByRole("link", { name: /Visit site/ });
  await cards.first().focus();
  await page.keyboard.press("Tab");
  await expect(cards.nth(1)).toBeFocused();
  await expect(cards.nth(1).getByText(/Visit site/)).toHaveCSS("opacity", "1");
});

test("small labels meet 4.5:1 against their painted backgrounds", async ({
  page,
  isMobile,
}) => {
  for (const [path, selector] of [
    ["/golems", "span:text-is('golems-cli skills install')"],
    ["/golems/skills", "p:has-text('Looking for retired tools')"],
    [
      architecture,
      "article span:text-is('Previous'), article span:text-is('Next'), article span:text-is('Surfaces'):visible, article span:text-is('golems *'):visible",
    ],
  ]) {
    await page.goto(path);
    const labels = page.locator(selector);
    expect(await labels.count(), path).toBeGreaterThan(0);
    const failures = await labels.evaluateAll((nodes) => {
      const rgb = (s: string) => s.match(/[\d.]+/g)!.map(Number);
      const blend = (fg: number[], bg: number[], a = fg[3] ?? 1) =>
        bg.map((v, i) => v * (1 - a) + fg[i] * a);
      const lum = (color: number[]) =>
        color.reduce((sum, n, i) => {
          const c = n / 255;
          return (
            sum +
            [0.2126, 0.7152, 0.0722][i] *
              (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
          );
        }, 0.05);
      return nodes.flatMap((node) => {
        const layers = [];
        for (let el: Element | null = node; el; el = el.parentElement)
          layers.push(rgb(getComputedStyle(el).backgroundColor));
        const bg = layers
          .reverse()
          .reduce((base, c) => blend(c, base), [255, 255, 255]);
        const fg = blend(
          rgb(getComputedStyle(node).color),
          bg,
          Number(getComputedStyle(node).opacity),
        );
        const ratio = lum(fg) / lum(bg);
        return ratio < 4.5 ? [[node.textContent, ratio]] : [];
      });
    });
    expect.soft(failures, path).toEqual([]);
  }
  if (isMobile) return;
  await page.goto("/img/architecture-flow.svg");
  const results = await page.evaluate(async () => {
    const svg = document.querySelector("svg")!;
    const labels = Array.from(svg.querySelectorAll("text"), (el) => {
      let alpha = 1;
      for (let p: Element | null = el; p; p = p.parentElement)
        alpha *= Number(getComputedStyle(p).opacity);
      const box = el.getBoundingClientRect();
      const point = new DOMPoint(
        box.x + box.width / 2,
        box.y + box.height / 2,
      ).matrixTransform(svg.getScreenCTM()!.inverse());
      return {
        name: el.textContent,
        fill: getComputedStyle(el).fill,
        alpha,
        point,
      };
    });
    // Paint the original grid, gradient, and translucent panels without glyphs.
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.querySelectorAll("text").forEach((el) => el.remove());
    const image = new Image();
    image.src =
      "data:image/svg+xml," +
      encodeURIComponent(new XMLSerializer().serializeToString(copy));
    await image.decode();
    const { width, height } = svg.viewBox.baseVal;
    const ctx = new OffscreenCanvas(width, height).getContext("2d")!;
    ctx.drawImage(image, 0, 0, width, height);
    const lum = (values: number[]) =>
      values.reduce((sum, n, i) => {
        const c = n / 255;
        return (
          sum +
          [0.2126, 0.7152, 0.0722][i] *
            (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
        );
      }, 0.05);
    return labels.map(({ name, fill, alpha, point }) => {
      // Colour emoji have their own palette and no SVG text fill.
      if (fill === "none") return { name, fill, ratio: null };
      const bg = Array.from(
        ctx.getImageData(point.x, point.y, 1, 1).data.slice(0, 3),
      );
      const fg = fill
        .match(/[\d.]+/g)!
        .map((c, i) => Number(c) * alpha + bg[i] * (1 - alpha));
      return { name, fill, ratio: lum(fg) / lum(bg) };
    });
  });
  expect(results.length).toBeGreaterThan(30);
  expect(results.filter((r) => r.ratio !== null && r.ratio < 4.5)).toEqual([]);
});

test("the diagram is still only with reduced motion", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Desktop diagram");
  await page.goto("/img/architecture-flow.svg");
  const svg = page.locator("svg");
  const first = await svg.screenshot();
  await page.waitForTimeout(250);
  expect((await svg.screenshot()).equals(first)).toBe(true);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  const moving = await svg.screenshot();
  await expect
    .poll(async () => !(await svg.screenshot()).equals(moving))
    .toBe(true);
});
