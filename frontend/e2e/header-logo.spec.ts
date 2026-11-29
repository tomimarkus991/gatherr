import { createEvent, expect, test } from "./fixtures";

test("signed-in user goes home from the event page logo", async ({ signedIn: page }) => {
	await createEvent(page, "Pizza night");
	await page.getByRole("link", { name: "Gatherr" }).click();
	await expect(page).toHaveURL(/\/$/);
});

test("signed-out visitor goes home from the event page logo", async ({ page }) => {
	await page.goto("/e/game-night");
	await page.getByRole("link", { name: "Gatherr" }).click();
	await expect(page).toHaveURL(/\/$/);
});

test("logo shows top left on phone width without horizontal scroll", async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto("/e/game-night");

	const logo = page.getByRole("link", { name: "Gatherr" });
	await expect(logo).toBeVisible();
	const box = await logo.boundingBox();
	expect(box?.x).toBeLessThan(60);
	expect(box?.y).toBeLessThan(60);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("logo on the create page goes home", async ({ page }) => {
	await page.goto("/create?name=Test");
	await page.getByRole("link", { name: "Gatherr home" }).click();
	await expect(page).toHaveURL(/\/$/);
});

test("navbar wordmark sits in the centre with the fireplace on the left (desktop)", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto("/create?name=Test");

	const wordmark = page.getByRole("link", { name: "Gatherr home" });
	const box = await wordmark.boundingBox();
	const centre = box ? box.x + box.width / 2 : 0;
	expect(Math.abs(centre - 1280 / 2)).toBeLessThan(8);

	const fireplace = await page.locator("nav img[src='/fireplace.svg']").boundingBox();
	expect((fireplace?.x ?? 0) + (fireplace?.width ?? 0)).toBeLessThan(box?.x ?? 0);
});

for (const locale of ["en", "et"]) {
	for (const width of [375, 1280]) {
		test(`navbar: fire and Log in sit equally far from the wordmark (${locale}, ${width}px)`, async ({
			page,
			context,
		}) => {
			await context.addCookies([{ name: "PARAGLIDE_LOCALE", value: locale, url: "http://localhost" }]);
			await page.setViewportSize({ width, height: 800 });
			await page.goto("/create?name=Test");

			const nav = page.locator("nav").first();
			const fire = nav.locator('img[src="/fireplace.svg"]');
			const wordmark = nav.locator("span.font-viking");
			const logIn = nav.getByRole("button", { name: locale === "et" ? "logi sisse" : "log in" });
			await expect(logIn).toBeVisible();

			const [f, w, b] = await Promise.all([fire, wordmark, logIn].map(l => l.boundingBox()));
			if (!f || !w || !b) throw new Error("navbar item not laid out");
			const leftGap = w.x - (f.x + f.width);
			const rightGap = b.x - (w.x + w.width);
			expect(Math.abs(leftGap - rightGap)).toBeLessThanOrEqual(1);
			// Nothing spills past the page edge.
			expect(b.x + b.width).toBeLessThanOrEqual(width);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
		});
	}
}
