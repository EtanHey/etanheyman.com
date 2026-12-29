import { expect, test, type Page } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

const connections = {
  Voice: {
    product: "VoiceLayer",
    paths: ["M 105 70 L 195 70", "M 305 70 L 395 70"],
  },
  Memory: {
    product: "BrainLayer",
    paths: ["M 505 70 L 595 70", "M 650 100 L 650 140"],
  },
  Orchestrate: {
    product: "cmuxLayer",
    paths: [
      "M 450 100 L 450 150",
      "M 370 195 L 310 230",
      "M 450 210 L 450 230",
      "M 530 195 L 590 230",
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

async function checkRoute(page: Page, route: Route | null) {
  const diagram = page.locator("main header svg[role=img]");
  for (const [label, { product }] of Object.entries(connections)) {
    await expect(selector(page, label as Route)).toHaveAttribute(
      "aria-pressed",
      String(label === route),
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

test.describe("motion", () => {
  test.use({ reducedMotion: "no-preference" });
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
