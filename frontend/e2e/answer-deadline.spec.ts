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

/** Like createEvent in fixtures, with an answer deadline set on the create page. */
async function createEventWithDeadline(page: Page, name: string, answerBy: string) {
	await page.goto("/");
	await expect(async () => {
		await page.getByPlaceholder(/Team meeting/).fill(name);
		await page.getByPlaceholder(/Team meeting/).press("Enter");
		await expect(page).toHaveURL(/\/create\?name=/, { timeout: 2000 });
	}).toPass();

	await page.locator("button:has(svg.lucide-chevron-right)").first().click();
	await page.locator("[data-date]").nth(10).click();
	await (await answerByDay(page.locator("main"), answerBy)).click();
	await page.getByRole("button", { name: "Create Event" }).click();

	await expect(page).toHaveURL(/\/e\/[\w-]+\?fromCreate=true$/);
	await expect(page.getByRole("dialog", { name: "Share this event with your friends" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page).toHaveURL(/\/e\/[\w-]+$/);
}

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

test("organiser changes and then removes the deadline in the edit dialog", async ({ signedIn: page }) => {
	await createEventWithDeadline(page, "Movie night", tallinnDate(2).value);
	const later = tallinnDate(5);

	await page.getByRole("button", { name: "Edit" }).click();
	const dialog = page.getByRole("dialog", { name: "Edit event" });
	await (await answerByDay(dialog, later.value)).click();
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(page.getByTestId("answer-by")).toContainText(`Answer by ${later.long}`);

	await page.getByRole("button", { name: "Edit" }).click();
	// The current deadline is picked; tapping it again removes it.
	const picked = await answerByDay(dialog, later.value);
	await expect(picked).toHaveAttribute("aria-pressed", "true");
	await picked.click();
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByTestId("answer-by")).toHaveCount(0);
});
