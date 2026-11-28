import { expect, test } from "./fixtures";

// Issue #153: Going / Can't go once the organiser confirmed a time. Mock data resets on every full
// page load, so the test confirms, answers and goes home within one page.
test("after confirming, a participant answers Going or Can't go and home shows it", async ({
	signedIn: page,
}) => {
	await page.goto("/e/game-night");
	await expect(page.getByText("Game Night", { exact: true })).toBeVisible();
	await expect(page.getByTestId("rsvp")).toHaveCount(0);

	await page.getByRole("tab", { name: "Group availability" }).click();
	await page.getByRole("tabpanel").locator("button.relative").first().click();
	await page
		.getByRole("dialog")
		.getByRole("button", { name: /^Confirm / })
		.click();

	const rsvp = page.getByTestId("rsvp");
	const going = rsvp.getByRole("button", { name: "Going" });
	const notGoing = rsvp.getByRole("button", { name: "Can't go" });
	await expect(going).toBeVisible();
	// Tomi marked no slots, so starts with no answer.
	await expect(going).toHaveAttribute("aria-pressed", "false");
	await expect(rsvp.getByTestId("rsvp-no-answer")).toContainText("Tomi");

	await going.click();
	await expect(going).toHaveAttribute("aria-pressed", "true");
	await expect(rsvp.getByTestId("rsvp-going")).toContainText("Tomi");
	await expect(rsvp.getByTestId("rsvp-no-answer")).not.toContainText("Tomi");

	await notGoing.click();
	await expect(notGoing).toHaveAttribute("aria-pressed", "true");
	await expect(rsvp.getByTestId("rsvp-not-going")).toContainText("Can't go (1)");
	await expect(rsvp.getByTestId("rsvp-not-going")).toContainText("Tomi");
	await expect(rsvp.getByTestId("rsvp-going")).not.toContainText("Tomi");

	await going.click();
	await expect(rsvp.getByTestId("rsvp-going")).toContainText("Tomi");

	await page.getByRole("link", { name: "Gatherr" }).first().click();
	const card = page.getByRole("link", { name: /Game Night/ });
	await expect(card.getByTestId("event-meta")).toContainText("Decided");
	await expect(card.getByTestId("event-rsvp")).toHaveText("You're going");
});
