import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const presets = (page: Page) => page.getByTestId("create-presets");
const nameInput = (page: Page) => page.getByPlaceholder(/Team meeting/);

async function expectSelectedTab(page: Page, tab: string) {
	await expect(page).toHaveURL(/\/create\?/);
	await expect(page.getByRole("tab", { name: tab, exact: true })).toHaveAttribute("aria-selected", "true");
}

test("a preset fills the name; Trip to Rome opens the create page on Trip", async ({ page }) => {
	await page.goto("/");
	await expect(presets(page).getByText("For example")).toBeVisible();

	await presets(page).getByRole("button", { name: "Trip to Rome" }).click();
	await expect(nameInput(page)).toHaveValue("Trip to Rome");
	await page.getByRole("button", { name: "Create event" }).click();

	await expectSelectedTab(page, "Trip");
	await expect(page).toHaveURL(/name=Trip(\+|%20)to(\+|%20)Rome/);
});

test("Beach volleyball opens the create page on Dates", async ({ page }) => {
	await page.goto("/");
	await presets(page).getByRole("button", { name: "Beach volleyball" }).click();
	await nameInput(page).press("Enter");
	await expectSelectedTab(page, "Dates");
});

test("an edited preset name falls back to the default type", async ({ page }) => {
	await page.goto("/");
	await presets(page).getByRole("button", { name: "Trip to Rome" }).click();
	await nameInput(page).fill("Trip to Paris");
	await page.getByRole("button", { name: "Create event" }).click();
	await expectSelectedTab(page, "Dates + times");
});

test("presets show for signed-in users too", async ({ signedIn: page }) => {
	await page.goto("/");
	await expect(presets(page).getByRole("button", { name: "Game night" })).toBeVisible();
});
