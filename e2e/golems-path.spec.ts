import { expect, test, type Page } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

const connections = {
  Voice: {
    product: "VoiceLayer",
    paths: ["M 105 70 L 195 70", "M 305 70 L 395 70"],
  },
  Memory: {
    product: "BrainLayer",
    paths: ["M 505 70 L 595 70", "M 650 96 L 650 140"],
  },
  Orchestrate: {
    product: "cmuxLayer",
    paths: [
      "M 450 96 L 450 150",
      "M 414 202 L 300 232",
      "M 450 202 L 450 232",
      "M 486 202 L 590 232",
    ],
  },
};

type Route = keyof typeof connections;

function selector(page: Page, name: Route) {
  return page.getByRole("button", { name, exact: true });
}

test.beforeEach(async ({ page, baseURL }) => {
  await installFixtureRoutes(page, baseURL);
  await page.goto("/golems");
  await expect(page.locator("main header button[aria-pressed]")).toHaveCount(3);
  await expect(selector(page, "Voice")).toBeVisible();
});

async function checkRoute(page: Page, route: Route | null, pinned = route) {
  const diagram = page.locator("main header svg[role=img]");
  for (const [label, { product }] of Object.entries(connections)) {
    await expect(selector(page, label as Route)).toHaveAttribute(
      "aria-pressed",
      String(label === pinned),
    );
    const card = page.locator("main header a").filter({ hasText: product });
    await expect(card).toHaveAttribute(
      "href",
      "https://" + product.toLowerCase() + ".etanheyman.com",
    );
    await expect(card).toHaveAttribute("target", "_blank");
    expect(
      await card.evaluate((el) => getComputedStyle(el, "::after").opacity),
    ).toBe(label === route ? "1" : "0");
  }
  if (await diagram.isVisible()) {
    const paths = await diagram
      .locator("use")
      .evaluateAll((edges) =>
        edges
          .filter((edge) => !getComputedStyle(edge).clipPath.includes("100%"))
          .map((edge) =>
            document
              .querySelector(edge.getAttribute("href")!)
              ?.getAttribute("d"),
          ),
      );
    expect(paths.sort()).toEqual(
      route ? [...connections[route].paths].sort() : [],
    );
  } else {
    const arrows = page.locator("main header [data-arrow]");
    await expect(arrows).toHaveCount(3);
    for (const [label, { product }] of Object.entries(connections)) {
      await expect(
        arrows.locator('xpath=self::*[@data-arrow="' + product + '"]'),
      ).toHaveCSS("opacity", route === label ? "1" : "0.6");
    }
  }
}

test("each key selects the right paths and card immediately, then toggles off", async ({
  page,
}) => {
  await checkRoute(page, null);
  for (const name of Object.keys(connections) as Route[]) {
    const button = selector(page, name);
    await button.press("Enter");
    await checkRoute(page, name);
    await button.press("Space");
    await checkRoute(page, null);
  }
});

test("the resting branches meet both box edges at each diagram size", async ({
  page,
}) => {
  for (const width of [640, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const geometry = await page
      .locator("main header svg[role=img]")
      .evaluate((svg) => {
        function box(label: string) {
          const text = Array.from(svg.querySelectorAll("text")).find(
            (t) => t.textContent === label,
          )!;
          // Read the box independently of the animated layer and its IDs.
          const rect = Array.from(svg.querySelectorAll("rect"))
            .filter(
              (r) =>
                r.compareDocumentPosition(text) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            )
            .at(-1)!;
          return rect.getBoundingClientRect();
        }
        const source = box("cmuxLayer");
        return ["test", "lint", "deploy"].map((name) => {
          const target = box(name);
          const path = svg.querySelector<SVGPathElement>("#pane-" + name)!;
          const project = (length: number) =>
            path.getPointAtLength(length).matrixTransform(path.getScreenCTM()!);
          const start = project(0);
          const end = project(path.getTotalLength());
          return [
            start.y - source.bottom,
            Math.abs(start.x - source.x - source.width / 2) / source.width,
            end.y - target.top,
            end.x - target.x - target.width / 2,
          ];
        });
      });
    for (const [startGap, offset, endGap, centerGap] of geometry) {
      expect(startGap).toBeCloseTo(0, 1);
      expect(offset).toBeLessThan(0.39); // Stay inside the straight part of the rounded frame.
      expect(endGap).toBeCloseTo(0, 1);
      expect(centerGap).toBeCloseTo(0, 1);
    }
  }
});

test("the cards follow the diagram's columns from left to right", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const names = (css: string, attribute: string) =>
    page.locator("main header " + css).evaluateAll(
      (els, attribute) =>
        els
          .map((el) => ({
            name: el.getAttribute(attribute)!,
            x: el.getBoundingClientRect().x,
          }))
          .filter(({ name }) => name.endsWith("Layer"))
          .sort((a, b) => a.x - b.x)
          .map(({ name }) => name),
      attribute,
    );
  const cards = await names("a[data-product]", "data-product");
  expect(cards).toHaveLength(3);
  expect(cards).toEqual(await names("rect[data-node]", "data-node"));
});

test("a card previews after dwell or immediately on focus, without changing the chosen word", async ({
  page,
  isMobile,
}) => {
  const card = (product: string) =>
    page.locator('main header a[data-product="' + product + '"]');
  const memory = card("BrainLayer");
  const voice = card("VoiceLayer");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await selector(page, "Orchestrate").press("Enter");
  await memory.scrollIntoViewIfNeeded();
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T12:00:01Z"));
  if (isMobile) {
    await memory.dispatchEvent("pointerover", { pointerType: "touch" });
    await page.clock.runFor(140);
    await checkRoute(page, "Orchestrate");
    await page.clock.resume();
    await selector(page, "Voice").tap();
    await checkRoute(page, "Voice");
    return;
  }

  const explorer = page
    .getByRole("group", { name: "Trace a connection" })
    .locator("..");
  const point = async (link: typeof memory) => {
    const { x, y } = (await link.boundingBox())!;
    await page.mouse.move(x + 30, y + 30);
  };
  await point(memory);
  await page.clock.runFor(100);
  await point(voice);
  await page.clock.runFor(100);
  await expect(explorer).toHaveAttribute("data-selected", "cmuxLayer");
  await page.clock.runFor(30);
  await expect(explorer).toHaveAttribute("data-selected", "VoiceLayer");
  await checkRoute(page, "Voice", "Orchestrate");
  const stops = await page
    .locator("main header a[data-product]")
    .evaluateAll(
      (links) =>
        links.findIndex(
          (link) => link.getAttribute("data-product") === "BrainLayer",
        ) + 1,
    );
  for (let i = 0; i < stops; i++) await page.keyboard.press("Tab");
  await expect(memory).toBeFocused();
  await checkRoute(page, "Memory", "Orchestrate");
  await page.mouse.move(5, 5);
  await checkRoute(page, "Memory", "Orchestrate");
  for (let i = 0; i < stops; i++) await page.keyboard.press("Shift+Tab");
  await checkRoute(page, "Orchestrate");
  await point(memory);
  await page.clock.runFor(130);
  await checkRoute(page, "Memory", "Orchestrate");
  await page.mouse.move(5, 5);
  await page.clock.runFor(130);
  await checkRoute(page, "Orchestrate");
  await point(voice);
  await page.clock.runFor(30);
  await page.keyboard.press("Enter");
  await page.clock.runFor(150);
  await checkRoute(page, null);
  await page.clock.resume();
});

test("one card preview hands over to the next without showing the pressed word", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Card previews need a fine pointer");
  const card = (product: string) =>
    page.locator('main header a[data-product="' + product + '"]');
  const memory = card("BrainLayer");
  const voice = card("VoiceLayer");
  const label = memory.getByText("Visit site");
  const explorer = page
    .getByRole("group", { name: "Trace a connection" })
    .locator("..");
  await selector(page, "Orchestrate").press("Enter");
  await memory.scrollIntoViewIfNeeded();
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T12:00:01Z"));
  const point = async (link: typeof memory) => {
    const { x, y } = (await link.boundingBox())!;
    await page.mouse.move(x + 30, y + 30);
  };

  for (const gap of [false, true]) {
    await point(memory);
    await page.clock.runFor(130);
    await expect(explorer).toHaveAttribute("data-selected", "BrainLayer");
    // Every selection from here on, however short.
    const seen = await explorer.evaluateHandle((root) => {
      const names: (string | null)[] = [];
      new MutationObserver(() =>
        names.push(root.getAttribute("data-selected")),
      ).observe(root, { attributeFilter: ["data-selected"] });
      return names;
    });
    if (gap) {
      const { x, y, width } = (await voice.boundingBox())!;
      await page.mouse.move(x + width + 6, y + 30);
      await page.clock.runFor(40);
      await expect(explorer).toHaveAttribute("data-selected", "BrainLayer");
      await expect(label).toHaveCSS("opacity", "1");
    }
    await point(voice);
    await page.clock.runFor(100);
    await expect(explorer).toHaveAttribute("data-selected", "BrainLayer");
    await page.clock.runFor(30);
    await checkRoute(page, "Voice", "Orchestrate");
    await expect(label).toHaveCSS("opacity", "0");
    expect(await seen.jsonValue()).toEqual(["VoiceLayer"]);
  }

  await page.mouse.move(5, 5);
  await page.clock.runFor(100);
  await checkRoute(page, "Voice", "Orchestrate");
  await page.clock.runFor(30);
  await checkRoute(page, "Orchestrate");
  await page.clock.resume();
});

test.describe("motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  test("nodes light in travel order and the frame starts only after the final arrival", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [route, first, last] of [
      ["Orchestrate", "cmuxLayer", ["deploy", "lint", "test"]],
      ["Memory", "BrainLayer", []],
      ["Voice", "VoiceLayer", ["Claude Code"]],
    ] as const) {
      const frames = await selector(page, route).evaluate(async (button) => {
        const root = button.closest("header")!;
        const ink = getComputedStyle(button).color;
        const card = root.querySelector(
          'a[data-product="' + button.getAttribute("data-product") + '"]',
        )!;
        button.dispatchEvent(
          new MouseEvent("click", { bubbles: true, detail: 1 }),
        );
        await Promise.resolve();
        const animations = root.getAnimations({ subtree: true });
        return [130, 310, 420, 500].map((ms) => {
          for (const a of animations) {
            a.pause();
            a.currentTime = ms;
          }
          return {
            nodes: Array.from(root.querySelectorAll("rect[data-node]"))
              .filter((el) => getComputedStyle(el).stroke === ink)
              .map((el) => el.getAttribute("data-node"))
              .sort(),
            remembered: getComputedStyle(
              root.querySelector('text[data-product="BrainLayer"]')!,
            ).fillOpacity,
            border: getComputedStyle(card, "::after").opacity,
          };
        });
      });
      const origin = route === "Voice" ? ["You"] : [];
      expect(frames[0].nodes).toEqual(origin);
      expect(frames[1].nodes).toEqual([...origin, first].sort());
      expect(frames[2].nodes).toEqual([...origin, first, ...last].sort());
      if (route === "Memory") {
        expect(frames[1].remembered).toBe("0.45");
        expect(frames[2].remembered).toBe("1");
      }
      expect(frames.map((frame) => frame.border)).toEqual(["0", "0", "0", "1"]);
      await selector(page, route).press("Space");
      await checkRoute(page, null);
    }
  });

  test("a switch halfway down the main leg cancels every pending branch", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const hero = page.locator("main header");
    await selector(page, "Orchestrate").scrollIntoViewIfNeeded();
    // AIDEV-NOTE: Hold real transitions at 130ms, before any branch can open.
    const during = await hero.evaluate(async (root) => {
      const choose = (name: string) => {
        const buttons = Array.from(root.querySelectorAll("button"));
        buttons
          .find((b) => b.textContent === name)!
          .dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
      };
      choose("Orchestrate");
      await Promise.resolve();
      const edges = Array.from(root.querySelectorAll("svg use"));
      for (const edge of edges) {
        for (const move of edge.getAnimations()) {
          move.pause();
          move.currentTime = 130;
        }
      }
      const clipped = edges.map((edge) => getComputedStyle(edge).clipPath);
      choose("Memory");
      return clipped.filter((clip) => !clip.includes("100%"));
    });
    expect(during).toHaveLength(1);
    expect(during[0]).toMatch(/[1-9][\d.]*%/);
    await hero.evaluate(async (root) => {
      await Promise.all(
        root.getAnimations({ subtree: true }).map((a) => a.finished),
      );
    });
    await checkRoute(page, "Memory");
  });
});
