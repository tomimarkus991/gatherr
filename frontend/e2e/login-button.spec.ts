import { expect, signInFromUserMenu, signOutFromUserMenu, stubGoogleSignIn, test } from "./fixtures";

test("signed out shows a Log in button instead of the user menu; signed in shows the menu with settings", async ({
	page,
}) => {
	await stubGoogleSignIn(page);
	await page.goto("/");

	const logIn = page.getByRole("button", { name: "Log in", exact: true });
	await expect(logIn).toBeVisible();
	await expect(page.locator("svg.lucide-user-round")).toHaveCount(0);

	await signInFromUserMenu(page);
	await expect(logIn).toHaveCount(0);

	await page.locator("button:has(svg.lucide-user-round-check)").click();
	const menu = page.getByRole("dialog");
	await expect(menu.getByText("Language")).toBeVisible();
	await expect(menu.getByRole("button", { name: "Sign out" })).toBeVisible();
	await page.keyboard.press("Escape");

	await signOutFromUserMenu(page);
	await expect(logIn).toBeVisible();
});

test("the Log in button keeps clear of the wordmark at phone width (375px)", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 700 });
	await page.goto("/");
	const wordmark = await page.getByRole("link", { name: "Gatherr home" }).boundingBox();
	const logIn = await page.getByRole("button", { name: "Log in", exact: true }).boundingBox();
	expect(wordmark && logIn && logIn.x - (wordmark.x + wordmark.width)).toBeGreaterThanOrEqual(32);
});
