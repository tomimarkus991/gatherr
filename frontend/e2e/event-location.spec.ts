import {
	chooseGoogleAccount,
	expect,
	signInFromUserMenu,
	signOutFromUserMenu,
	stubGoogleSignIn,
	test,
} from "./fixtures";

const LOCATION = "Kadriorg park, by the pond";
const MEET = "https://meet.google.com/abc-defg-hij";

test("organiser sets a location and online link on create; a participant sees Open in Maps and Join (#151)", async ({
	signedIn: page,
}) => {
	await stubGoogleSignIn(page);
	await page.goto("/");
	await expect(async () => {
		await page.getByPlaceholder(/Team meeting/).fill("Picnic");
		await page.getByPlaceholder(/Team meeting/).press("Enter");
		await expect(page).toHaveURL(/\/create\?name=/, { timeout: 2000 });
	}).toPass();

	await page.locator("button:has(svg.lucide-chevron-right)").first().click();
	await page.locator("[data-date]").nth(10).click();

	const onlineLink = page.getByLabel("Online link");
	await onlineLink.fill("meet.google.com/abc");
	await expect(page.getByText("Use a link that starts with http:// or https://")).toBeVisible();
	await expect(page.getByRole("button", { name: "Create Event" })).toBeDisabled();

	await page.getByLabel("Location").fill(LOCATION);
	await onlineLink.fill(MEET);
	await page.getByRole("button", { name: "Create Event" }).click();
	await page.getByRole("dialog", { name: "Add an answer-by date?" }).getByRole("button", { name: "Skip" }).click();

	await expect(page).toHaveURL(/\/e\/[\w-]+\?fromCreate=true$/);
	await expect(page.getByRole("dialog", { name: "Share this event with your friends" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page).toHaveURL(/\/e\/[\w-]+$/);

	// Switch to another account in the same page, so the mock data (and the new event) stays.
	await signOutFromUserMenu(page);
	await chooseGoogleAccount(page, 2);
	await signInFromUserMenu(page);

	await expect(page.getByTestId("event-location")).toHaveText(LOCATION);
	await expect(page.getByRole("link", { name: "Open in Maps" })).toHaveAttribute(
		"href",
		"https://www.google.com/maps/search/?api=1&query=Kadriorg%20park%2C%20by%20the%20pond",
	);
	const join = page.getByRole("link", { name: "Join" });
	await expect(join).toHaveAttribute("href", MEET);
	await expect(join).toHaveAttribute("target", "_blank");
});

test("organiser changes the location and online link in the Edit dialog; the home card shows the location (#151)", async ({
	signedIn: page,
}) => {
	await page.goto("/");
	await expect(async () => {
		await page.getByPlaceholder(/Team meeting/).fill("Book club");
		await page.getByPlaceholder(/Team meeting/).press("Enter");
		await expect(page).toHaveURL(/\/create\?name=/, { timeout: 2000 });
	}).toPass();
	await page.locator("button:has(svg.lucide-chevron-right)").first().click();
	await page.locator("[data-date]").nth(10).click();
	await page.getByLabel("Location").fill("Old library");
	await page.getByRole("button", { name: "Create Event" }).click();
	await page.getByRole("dialog", { name: "Add an answer-by date?" }).getByRole("button", { name: "Skip" }).click();
	await expect(page.getByRole("dialog", { name: "Share this event with your friends" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page).toHaveURL(/\/e\/[\w-]+$/);

	await expect(page.getByTestId("event-location")).toHaveText("Old library");
	await expect(page.getByRole("link", { name: "Join" })).toHaveCount(0);

	await page.getByRole("button", { name: "Edit" }).click();
	const dialog = page.getByRole("dialog", { name: "Edit event" });
	await expect(dialog.getByLabel("Location")).toHaveValue("Old library");
	await expect(dialog.getByLabel("Online link")).toHaveValue("");

	await dialog.getByLabel("Location").fill("Telliskivi 60a");
	await dialog.getByLabel("Online link").fill("https://zoom.us/j/123");
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).toBeHidden();

	await expect(page.getByTestId("event-location")).toHaveText("Telliskivi 60a");
	await expect(page.getByRole("link", { name: "Join" })).toHaveAttribute("href", "https://zoom.us/j/123");

	// Clearing the location removes it; the link stays.
	await page.getByRole("button", { name: "Edit" }).click();
	await dialog.getByLabel("Location").fill("");
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByTestId("event-location")).toHaveCount(0);
	await expect(page.getByRole("link", { name: "Join" })).toBeVisible();

	// Back home through the app (keeps the mock data): the card's meta line shows the location once set.
	await page.getByRole("button", { name: "Edit" }).click();
	await dialog.getByLabel("Location").fill("Telliskivi 60a");
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).toBeHidden();
	await page.getByRole("link", { name: "Gatherr" }).first().click();
	const card = page.getByRole("link", { name: /Book club/ });
	await expect(card.getByTestId("event-meta-location")).toHaveText("Telliskivi 60a");
});
