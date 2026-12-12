import { test, expect } from "@playwright/test";

const PAGES: { path: string; heading: string }[] = [
  { path: "/", heading: "Dashboard" },
  { path: "/jobs", heading: "Jobs" },
  { path: "/analytics", heading: "Analytics" },
  { path: "/answers", heading: "Answer Bank" },
  { path: "/documents", heading: "Documents" },
  { path: "/projects", heading: "Projects" },
  { path: "/email", heading: "Email" },
  { path: "/calendar", heading: "Calendar" },
  { path: "/posts", heading: "Post studio" },
  { path: "/profile", heading: "Profile" },
  { path: "/settings", heading: "Settings" },
];

test.describe("Command Center smoke test (mock mode)", () => {
  test("every page loads without a server/client error", async ({ page }) => {
    for (const { path, heading } of PAGES) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
      await expect(page.getByText(/application error|unhandled runtime error/i)).toHaveCount(0);
    }
  });

  test("open a job and generate a mock cover letter, then copy it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    await page.goto("/jobs");
    const firstJobLink = page.locator('table a[href^="/jobs/"]').first();
    await expect(firstJobLink).toBeVisible({ timeout: 15_000 });
    const jobTitle = (await firstJobLink.textContent())?.trim();
    await firstJobLink.click();

    await expect(page.getByText("Application kit")).toBeVisible();
    if (jobTitle) {
      await expect(page.getByRole("heading", { level: 1, name: jobTitle })).toBeVisible();
    }

    const coverLetterBox = page.locator("textarea").first();
    const generateButton = page.getByRole("button", { name: "Generate", exact: true }).first();
    await generateButton.click();

    await expect(page.getByText(/generated a new draft \(mock\)/i)).toBeVisible({ timeout: 10_000 });
    const content = await coverLetterBox.inputValue();
    expect(content.length).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Copy", exact: true }).first().click();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard.length).toBeGreaterThan(0);
  });
});
