import { describe, expect, it } from "vitest";
import { isAnswerByPassed, todayIn } from "./answerBy";

describe("todayIn", () => {
	it("uses the given timezone", () => {
		// 23:30 UTC on 4 Dec is already 5 Dec in Tallinn
		const now = new Date("2026-12-04T23:30:00Z");
		expect(todayIn("Europe/Tallinn", now)).toBe("2026-12-05");
		expect(todayIn("UTC", now)).toBe("2026-12-04");
	});
});

describe("isAnswerByPassed", () => {
	const now = new Date("2026-12-05T12:00:00Z");
	it("is open on the deadline day itself", () => {
		expect(isAnswerByPassed("2026-12-05", "Europe/Tallinn", now)).toBe(false);
	});
	it("has passed from the next day in the event timezone", () => {
		expect(isAnswerByPassed("2026-12-04", "Europe/Tallinn", now)).toBe(true);
		expect(
			isAnswerByPassed("2026-12-05", "Pacific/Kiritimati", new Date("2026-12-05T10:30:00Z")),
		).toBe(true);
	});
});
