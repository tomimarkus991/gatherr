import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** A date `days` from today in Europe/Tallinn (the e2e timezone), as the date input value and as shown. */
function tallinnDate(days: number) {
	const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
	const part = (options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Tallinn", ...options }).format(date);
	return {
		value: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Tallinn" }).format(date),
		// "Fri 5 Dec", like the event page's date-fns "EEE d MMM"
		long: `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "short" })}`,
		// "Dec 5", like Intl en-US on the home card
		short: part({ month: "short", day: "numeric" }),
	};
}

/** The day for a "yyyy-MM-dd" value in an answer-by calendar, moving to the next month if needed. */
async function answerByDay(scope: Locator, value: string) {
	const [y, mo, d] = value.split("-");
	const picker = scope.getByTestId("answer-by-picker");
	const day = picker.locator(`[data-date]:has(time[datetime="${d}-${mo}-${y}"])`).first();
	if (!(await day.isVisible())) {
		await picker.locator("button:has(svg.lucide-chevron-right)").first().click();
	}
	return day;
}

/** Picks a day on the create page and presses Create Event, which opens the answer-by popup. */
async function openAnswerByPopup(page: Page, name: string) {
	await page.goto("/");
	await expect(async () => {
		await page.getByPlaceholder(/Team meeting/).fill(name);
		await page.getByPlaceholder(/Team meeting/).press("Enter");
		await expect(page).toHaveURL(/\/create\?name=/, { timeout: 2000 });
	}).toPass();

	await page.locator("button:has(svg.lucide-chevron-right)").first().click();
	await page.locator("[data-date]").nth(10).click();
	await page.getByRole("button", { name: "Create Event" }).click();
	const popup = page.getByRole("dialog", { name: "Add an answer-by date?" });
	await expect(popup).toBeVisible();
	return popup;
}

/** Closes the share prompt the event page opens after create. */
async function closeSharePrompt(page: Page) {
	await expect(page).toHaveURL(/\/e\/[\w-]+\?fromCreate=true$/);
	await expect(page.getByRole("dialog", { name: "Share this event with your friends" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page).toHaveURL(/\/e\/[\w-]+$/);
}

/** Like createEvent in fixtures, with an answer deadline picked in the popup. */
async function createEventWithDeadline(page: Page, name: string, answerBy: string) {
	const popup = await openAnswerByPopup(page, name);
	await (await answerByDay(popup, answerBy)).click();
	await popup.getByRole("button", { name: "Create Event" }).click();
	await closeSharePrompt(page);
}

test("the create page has no answer-by calendar; it waits in the popup", async ({ signedIn: page }) => {
	await page.goto("/create?name=Quiz");
	await expect(page.getByTestId("answer-by-picker")).toHaveCount(0);
});

test("organiser sets a deadline on create; the event page shows it with the answered count", async ({
	signedIn: page,
}) => {
	const deadline = tallinnDate(3);
	await createEventWithDeadline(page, "Quiz night", deadline.value);

	const line = page.getByTestId("answer-by");
	await expect(line).toHaveText(`Answer by ${deadline.long} · 0 of 1 answered`);

	await page.getByRole("tab", { name: "Your availability" }).click();
	await page.locator("[data-slot]").nth(0).click();
	await page.getByRole("button", { name: "Save" }).click();
	await expect(line).toHaveText(`Answer by ${deadline.long} · 1 of 1 answered`);

	// The home card shows the deadline while the event is open
	await page.getByRole("link", { name: "Gatherr" }).first().click();
	const card = page.getByRole("link", { name: /Quiz night/ });
	await expect(card.getByTestId("event-answer-by")).toHaveText(`Answer by ${deadline.short}`);
});

test("the popup's Create waits for a day; Skip creates the event without a deadline", async ({
	signedIn: page,
}) => {
	const popup = await openAnswerByPopup(page, "Board games");
	await expect(popup.getByRole("button", { name: "Create Event" })).toBeDisabled();
	await popup.getByRole("button", { name: "Skip" }).click();
	await closeSharePrompt(page);
	await expect(page.getByTestId("answer-by")).toHaveCount(0);
});

test("closing the popup stays on the create page with the picked days kept", async ({ signedIn: page }) => {
	const popup = await openAnswerByPopup(page, "Picnic");
	await page.keyboard.press("Escape");
	await expect(popup).toBeHidden();
	await expect(page).toHaveURL(/\/create\?name=Picnic/);
	await expect(page.locator("[data-date]").nth(10)).toHaveAttribute("aria-pressed", "true");
});

test("the answer-by calendar has no empty week column: the days fill its width", async ({
	signedIn: page,
}) => {
	const popup = await openAnswerByPopup(page, "Layout");
	const picker = popup.getByTestId("answer-by-picker");
	const pickerBox = await picker.boundingBox();
	// Every day cell, past ones too (those have no data-date); the first 7 are the first week.
	const days = picker.locator("button[aria-pressed]");
	const firstDay = await days.first().boundingBox();
	const lastDay = await days.nth(6).boundingBox();
	if (!pickerBox || !firstDay || !lastDay) throw new Error("calendar not laid out");
	// Equal space left and right of the day grid (the fieldset padding), not a 2rem gap on the left.
	const left = firstDay.x - pickerBox.x;
	const right = pickerBox.x + pickerBox.width - (lastDay.x + lastDay.width);
	expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
});

test("edit dialog: the date button opens the calendar, a pick closes it, Remove clears it", async ({
	signedIn: page,
}) => {
	const first = tallinnDate(2);
	await createEventWithDeadline(page, "Movie night", first.value);
	const later = tallinnDate(5);

	await page.getByRole("button", { name: "Edit" }).click();
	const dialog = page.getByRole("dialog", { name: "Edit event" });
	await expect(dialog.getByTestId("answer-by-picker")).toHaveCount(0);
	await dialog.getByRole("button", { name: first.long }).click();
	await (await answerByDay(dialog, later.value)).click();
	await expect(dialog.getByTestId("answer-by-picker")).toHaveCount(0);
	await expect(dialog.getByRole("button", { name: later.long })).toBeVisible();
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(page.getByTestId("answer-by")).toContainText(`Answer by ${later.long}`);

	await page.getByRole("button", { name: "Edit" }).click();
	await dialog.getByRole("button", { name: "Remove" }).click();
	await expect(dialog.getByRole("button", { name: "Add deadline" })).toBeVisible();
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByTestId("answer-by")).toHaveCount(0);
});
