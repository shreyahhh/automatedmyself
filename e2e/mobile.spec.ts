import { test, expect } from "@playwright/test";
import { PAGES } from "./fixtures/pages";

// iPhone 12/13 viewport — desktop was the explicit priority for this redesign,
// but every page should still be usable on a phone (no horizontal scroll, the
// slide-over nav works, the command palette is reachable).
test.use({ viewport: { width: 390, height: 844 } });

test.describe("Phone-width QA pass", () => {
  for (const { path, heading } of PAGES) {
    test(`${path || "/"} has no horizontal overflow and shows the mobile nav`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
      await expect(page.getByText(/application error|unhandled runtime error/i)).toHaveCount(0);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);

      // Mobile top bar (hamburger) is visible; the desktop-only sidebar is not.
      await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    });
  }

  test("opening the mobile menu reveals the grouped nav and closes after navigating", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();

    await expect(page.getByText("Job search", { exact: true })).toBeVisible();
    // exact: true — the dashboard also has a "New jobs today" stat tile linking
    // to /jobs, which would otherwise substring-match the same locator.
    await expect(page.getByRole("link", { name: "Jobs", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Jobs", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Jobs", level: 1 })).toBeVisible();
    // Menu auto-closes on navigation — back to the closed-state "Open menu" toggle.
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
  });

  test("command palette opens and navigates at phone width", async ({ page }) => {
    await page.goto("/");
    // Two elements share the accessible name "Search": the mobile top-bar icon
    // button (rendered first, always interactable here) and the desktop-only
    // "Search ⌘K" sidebar button (display:none below md, but still in the DOM).
    await page.getByRole("button", { name: "Search" }).first().click();

    const input = page.getByPlaceholder("Go to…");
    await expect(input).toBeVisible();
    await input.fill("settings");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  });
});
