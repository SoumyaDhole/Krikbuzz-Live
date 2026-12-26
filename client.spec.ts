import { test, expect } from "@playwright/test";
const url = process.env.LIVE_URL!;
for (const width of [380, 1280]) {
  test("fan at " + width, async ({ page, context }) => {
    test.setTimeout(65000);
    await page.setViewportSize({ width, height: 850 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url);
    await expect(page.locator(".online")).toBeVisible({ timeout: 15000 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByText("Sign in", { exact: true }).click();
    await page.getByLabel("Display name").fill("Browser Fan");
    await page
      .getByLabel("Email")
      .fill(crypto.randomUUID() + "@example.invalid");
    await page.getByLabel("Password").fill(crypto.randomUUID());
    await page.getByRole("button", { name: "Create account" }).press("Enter");
    await expect(page.locator("dialog")).not.toBeVisible();
    await page.locator(".buckets button").first().click();
    await expect(page.locator(".buckets button").first()).toBeDisabled();
    await page.getByText("Fan chat", { exact: true }).click();
    const text = "Great game " + width;
    await page.getByLabel("Fan chat").fill(text);
    await page.getByLabel("Fan chat").press("Enter");
    await expect(page.locator(".chat")).toContainText(text, { timeout: 12000 });
    await page.getByText("Ask AI", { exact: true }).click();
    const result = page.waitForResponse((r) => r.url().endsWith("/ask"));
    await page.getByText("Score", { exact: true }).click();
    expect((await result).status()).toBe(200);
    await expect(page.locator(".ask")).toContainText(/\d+\/\d+/, {
      timeout: 10000,
    });
    await page.getByText("Commentary", { exact: true }).click();
    await expect(page.locator(".row").first()).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator(".score")).toBeVisible();
    await context.setOffline(false);
    await expect(page.locator(".online")).toBeVisible({ timeout: 20000 });
    expect(errors).toEqual([]);
  });
}
