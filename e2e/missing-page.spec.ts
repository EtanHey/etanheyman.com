import { expect, test, type Page } from "@playwright/test";
import { installFixtureRoutes } from "./support/browser";

const portfolioMissing = [
  "/no-such",
  "/no-such/deeper/still",
  "/projects/no-such",
  "/projects/no-such/docs",
  "/projects/no-such/features",
  "/projects/no-such/architecture",
  "/projects/brainlayer/no-such",
  // A real project without a docs page of its own.
  "/projects/cantaloupe-ai/docs",
];
const golemsMissing = [
  "/golems/no-such",
  "/golems/no-such/deeper",
  "/golems/docs/no-such",
  "/golems/skills/no-such",
  // Names every JavaScript object inherits are not skills.
  "/golems/skills/constructor",
];

async function open(page: Page, path: string) {
  await installFixtureRoutes(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto(path, { waitUntil: "load" });
  return { status: response?.status(), errors };
}

async function expectNoSidewaysScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

for (const path of portfolioMissing) {
  test(`${path} is a 404 with the drawing, menu, footer and a way on`, async ({
    page,
  }) => {
    const { status, errors } = await open(page, path);
    expect.soft(status).toBe(404);
    const main = page.getByRole("main");
    await expect(main.getByRole("img", { name: "404 Error" })).toBeVisible();
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation").first()).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page).toHaveTitle("Page not found | Etan Heyman");
    await expect(main.locator('a[href="/"]')).toBeVisible();
    await expect(main.locator('a[href="/projects"]')).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });
}

for (const path of golemsMissing) {
  test(`${path} is a 404 in the Golems look with its menu and a way on`, async ({
    page,
  }) => {
    const { status, errors } = await open(page, path);
    expect.soft(status).toBe(404);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Golems" }).first(),
    ).toBeVisible();
    await expect(page).toHaveTitle("Page not found | Golems");
    await expect(
      main.locator('a[href="/golems/docs/getting-started"]'),
    ).toBeVisible();
    await expect(main.locator('a[href="/golems/skills"]')).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });
}

test("the ways on lead to real pages", async ({ page }) => {
  for (const [from, to] of [
    ["/no-such", "/"],
    ["/projects/no-such", "/projects"],
    ["/golems/no-such", "/golems/docs/getting-started"],
    ["/golems/no-such", "/golems/skills"],
  ]) {
    await open(page, from);
    await page.getByRole("main").locator(`a[href="${to}"]`).click();
    await expect(page).toHaveURL((url) => url.pathname === to);
    await expect(page.getByRole("main").first()).toBeVisible();
    await expect(page).not.toHaveTitle(/not found/i);
  }
});

test("real pages, redirects and retired paths answer as before", async ({
  request,
}) => {
  const answer = async (path: string) => {
    const response = await request.get(path, { maxRedirects: 0 });
    return [path, response.status(), response.headers().location ?? null];
  };
  for (const path of [
    "/",
    "/about",
    "/contact",
    "/projects",
    "/projects/brainlayer",
    "/projects/brainlayer/docs",
    "/projects/cantaloupe-ai",
    "/golems",
    "/golems/docs/getting-started",
    "/golems/skills",
    "/golems/skills/pr-loop",
    "/sitemap.xml",
    "/robots.txt",
    "/llms.txt",
  ])
    expect.soft(await answer(path)).toEqual([path, 200, null]);
  expect
    .soft(await answer("/golems/docs"))
    .toEqual(["/golems/docs", 308, "/golems/docs/getting-started"]);
  expect
    .soft(await answer("/golems/docs/getting-started.md"))
    .toEqual([
      "/golems/docs/getting-started.md",
      308,
      "/golems/docs/getting-started",
    ]);
  for (const path of ["/admin", "/projects/add", "/projects/x/edit"]) {
    const response = await request.get(path);
    expect.soft(response.status()).toBe(404);
    expect.soft(await response.text()).toBe("");
  }
});
