import { expect, test } from "@playwright/test";

test("a database outage is a server error, never a missing project", async ({
  page,
}) => {
  const response = await page.goto("/projects/e2e-unavailable");
  expect(response?.status()).toBe(500);
  await expect(page.getByText("Something went wrong!")).toBeVisible();
  await expect(page.getByRole("img", { name: "404 Error" })).toHaveCount(0);
});
