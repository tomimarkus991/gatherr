import { expect, test } from "./fixtures";

/** Trip events (#148): vote on whole date ranges. */

test("organiser creates a trip, answers it, sees the best range and confirms it", async ({
	signedIn: page,
}) => {
	await page.goto("/create?name=Rome%20trip");
	await page.getByRole("tab", { name: "Trip", exact: true }).click();
	const picker = page.getByTestId("trip-range-picker");
	await expect(picker.getByText("Tap the days of each trip option")).toBeVisible();

	// Next month: every day is in the future. Each run of tapped days is one option.
	await page.locator("button:has(svg.lucide-chevron-right)").first().click();
	const days = page.locator("[data-date]");
	for (const i of [8, 9, 10, 15, 16, 17, 18, 19, 22]) await days.nth(i).click();

	const options = picker.locator("li[data-range]");
	await expect(options).toHaveCount(3);
	await expect(options.nth(0)).toContainText("3 days");
	await expect(options.nth(1)).toContainText("5 days");
	await expect(options.nth(2)).toContainText("1 day");
	await options.nth(0).getByPlaceholder("Label (optional)").fill("Rome, Ryanair €89");

	// A link that is not http(s) blocks creating until it is fixed.
	const link = options.nth(0).getByPlaceholder("Link (optional)");
	await link.fill("ryanair.com");
	await expect(picker.getByText("Use a link that starts with http:// or https://")).toBeVisible();
	await expect(page.getByRole("button", { name: "Create Event" })).toBeDisabled();
	await link.fill("https://www.ryanair.com");

	const create = page.waitForRequest(
		req => req.method() === "POST" && req.url().endsWith("/api/v1/events"),
	);
	await page.getByRole("button", { name: "Create Event" }).click();
	await page.getByRole("dialog", { name: "Add an answer-by date?" }).getByRole("button", { name: "Skip" }).click();
	const body = (await create).postDataJSON();
	expect(body.type).toBe("DATE_RANGES");
	expect(body.times).toHaveLength(3);
	for (const key of body.times) expect(key).toMatch(/^\d{8}-\d{8}$/);
	expect(body.rangeDetails).toEqual({
		[body.times[0]]: { label: "Rome, Ryanair €89", link: "https://www.ryanair.com" },
	});
	const [first, second, third] = body.times as string[];

	await expect(page.getByRole("dialog", { name: "Share this event with your friends" })).toBeVisible();
	await page.keyboard.press("Escape");

	const answers = page.getByTestId("trip-answers");
	await expect(answers.locator("li[data-range]")).toHaveCount(3);
	await expect(answers.locator(`li[data-range="${first}"]`)).toContainText("Rome, Ryanair €89");
	await expect(
		answers.locator(`li[data-range="${first}"]`).getByRole("link", { name: "Open link" }),
	).toHaveAttribute("href", "https://www.ryanair.com");

	await answers.locator(`li[data-range="${first}"]`).getByRole("button", { name: "No" }).click();
	await answers.locator(`li[data-range="${second}"]`).getByRole("button", { name: "Yes" }).click();
	await answers.locator(`li[data-range="${third}"]`).getByRole("button", { name: "No" }).click();
	const respond = page.waitForRequest(
		req => req.method() === "PUT" && req.url().endsWith("/respond"),
	);
	await answers.getByRole("button", { name: "Save" }).click();
	const saved = (await respond).postDataJSON();
	expect(saved.available).toEqual([second]);
	expect(saved.notAvailable.sort()).toEqual([first, third].sort());

	const results = page.getByTestId("trip-results");
	const best = results.locator("li[data-best]");
	await expect(best).toHaveCount(1);
	await expect(best).toHaveAttribute("data-range", second);
	await expect(best).toContainText("1 / 1 yes");
	await expect(best).toContainText("Best");

	await best.getByRole("button", { name: /^Confirm / }).click();
	await expect(page.getByText("Final time confirmed.", { exact: false })).toBeVisible();
	const banner = page.getByTestId("confirmed-time");
	await expect(banner).toContainText(" – ");
	await expect(banner).toContainText("all day");
});

test("a participant answers a trip and the results move", async ({ signedIn: page }) => {
	await page.goto("/e/olivers-trip");
	await expect(page.getByText("Oliver's Rome trip", { exact: true })).toBeVisible();

	const results = page.getByTestId("trip-results");
	const dec14 = results.locator('li[data-range="14122026-18122026"]');
	await expect(dec14).toHaveAttribute("data-best", "true");
	await expect(dec14).toContainText("Mon 14 – Fri 18 Dec");
	await expect(dec14).toContainText("2 / 2 yes");
	// Not the organiser: no confirm action.
	await expect(results.getByRole("button", { name: /^Confirm / })).toHaveCount(0);

	const answers = page.getByTestId("trip-answers");
	await expect(answers.locator('li[data-range="01122026-03122026"]')).toContainText(
		"€89.00 per person · Ryanair",
	);
	await answers
		.locator('li[data-range="01122026-03122026"]')
		.getByRole("button", { name: "Yes" })
		.click();
	await answers
		.locator('li[data-range="23122026-26122026"]')
		.getByRole("button", { name: "No" })
		.click();
	await answers.getByRole("button", { name: "Save" }).click();

	await expect(dec14).toContainText("2 / 3 yes");
	const dec1 = results.locator('li[data-range="01122026-03122026"]');
	await expect(dec1).toContainText("2 / 3 yes");
	// A tie: both ranges with the most Yes answers are best.
	await expect(results.locator("li[data-best]")).toHaveCount(2);
	await expect(results.locator('li[data-range="23122026-26122026"]')).toContainText("0 / 3 yes");
});

test("trip days toggle like the date calendar; each run of days is one option, across months", async ({
	signedIn: page,
}) => {
	await page.goto("/create?name=Ski%20trip");
	await page.getByRole("tab", { name: "Trip", exact: true }).click();
	const picker = page.getByTestId("trip-range-picker");
	const nextMonth = picker.locator("button:has(svg.lucide-chevron-right)").first();
	const days = picker.locator("[data-date]");
	const options = picker.locator("li[data-range]");

	// Three days, then the next month, then three more: two 3-day options, nothing in between.
	await nextMonth.click();
	for (const i of [5, 6, 7]) await days.nth(i).click();
	await nextMonth.click();
	for (const i of [5, 6, 7]) await days.nth(i).click();
	await expect(options).toHaveCount(2);
	await expect(options.nth(0)).toContainText("3 days");
	await expect(options.nth(1)).toContainText("3 days");

	// Tapping a picked day unpicks it, splitting that option in two.
	await days.nth(6).click();
	await expect(options).toHaveCount(3);
	await expect(options.nth(1)).toContainText("1 day");
	await expect(options.nth(2)).toContainText("1 day");

	// A week button picks the whole week as one option.
	await picker.getByRole("button", { name: /^W\d+$/ }).nth(3).click();
	await expect(options).toHaveCount(4);
	await expect(options.nth(3)).toContainText("7 days");
});

test("trip options take a price per person (EUR by default) and an airline", async ({ signedIn: page }) => {
	await page.goto("/create?name=Rome%20trip");
	await page.getByRole("tab", { name: "Trip", exact: true }).click();
	const picker = page.getByTestId("trip-range-picker");
	await page.locator("button:has(svg.lucide-chevron-right)").first().click();
	const days = page.locator("[data-date]");
	for (const i of [8, 9, 15, 16, 22]) await days.nth(i).click();
	const options = picker.locator("li[data-range]");
	await expect(options).toHaveCount(3);

	// EUR unless another currency is picked; a comma works as the decimal mark.
	await expect(options.nth(0).getByRole("combobox", { name: "Currency" })).toHaveText("EUR");
	await options.nth(0).getByPlaceholder("Price per person").fill("89");
	const price = options.nth(1).getByPlaceholder("Price per person");
	await price.fill("12x");
	await expect(picker.getByText("Enter a price like 89 or 89.50")).toBeVisible();
	await expect(page.getByRole("button", { name: "Create Event" })).toBeDisabled();
	await price.fill("120,5");
	await options.nth(1).getByRole("combobox", { name: "Currency" }).click();
	await page.getByRole("option", { name: "USD" }).click();
	await options.nth(1).getByRole("combobox", { name: "Airline" }).click();
	await page.getByRole("option", { name: "airBaltic" }).click();
	await options.nth(2).getByRole("combobox", { name: "Airline" }).click();
	await page.getByRole("option", { name: "Ryanair" }).click();

	const create = page.waitForRequest(
		req => req.method() === "POST" && req.url().endsWith("/api/v1/events"),
	);
	await page.getByRole("button", { name: "Create Event" }).click();
	await page.getByRole("dialog", { name: "Add an answer-by date?" }).getByRole("button", { name: "Skip" }).click();
	const body = (await create).postDataJSON();
	const [first, second, third] = body.times as string[];
	expect(body.rangeDetails).toEqual({
		[first]: { price: 89, currency: "EUR" },
		[second]: { price: 120.5, currency: "USD", airline: "airBaltic" },
		[third]: { airline: "Ryanair" },
	});

	await page.keyboard.press("Escape");
	const answers = page.getByTestId("trip-answers");
	await expect(answers.locator(`li[data-range="${first}"]`)).toContainText("€89.00 per person");
	await expect(answers.locator(`li[data-range="${second}"]`)).toContainText("$120.50 per person · airBaltic");
	await expect(answers.locator(`li[data-range="${third}"]`)).toContainText("Ryanair");
});
