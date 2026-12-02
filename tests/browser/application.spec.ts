import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the built application answers the health check", async ({ request }) => {
  const response = await request.get("/api/v1/health");

  expect(response.ok()).toBe(true);
  const health = await response.json();
  expect(health.status).toBe("ok");
  expect(Number.isNaN(Date.parse(health.timestamp))).toBe(false);
});

for (const width of [320, 1280]) {
  test(
    "the homepage renders without browser errors at " + width + "px",
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });

      await page.setViewportSize({ width, height: 800 });
      const response = await page.goto("/");
      expect(response?.ok()).toBe(true);
      await expect(page.locator("#__nuxt")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      expect(errors).toEqual([]);
    },
  );

  test("homepage accessibility at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const response = await page.goto("/");
    expect(response?.ok()).toBe(true);
    await expect(page.locator("#__nuxt")).toBeVisible();

    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      accessibility.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map(({ target }) => target),
      })),
    ).toEqual([]);
  });
}
