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
