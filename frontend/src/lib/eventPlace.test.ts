import { describe, expect, it } from "vitest";
import { isValidOnlineUrl, mapsSearchUrl } from "./eventPlace";

describe("isValidOnlineUrl", () => {
	it("accepts empty and http(s) links", () => {
		expect(isValidOnlineUrl("")).toBe(true);
		expect(isValidOnlineUrl("  ")).toBe(true);
		expect(isValidOnlineUrl("https://meet.google.com/abc-defg-hij")).toBe(true);
		expect(isValidOnlineUrl("http://zoom.us/j/123")).toBe(true);
	});

	it("rejects other schemes and text", () => {
		expect(isValidOnlineUrl("javascript:alert(1)")).toBe(false);
		expect(isValidOnlineUrl("ftp://example.com")).toBe(false);
		expect(isValidOnlineUrl("meet.google.com/abc")).toBe(false);
	});
});

describe("mapsSearchUrl", () => {
	it("encodes the location as the query", () => {
		expect(mapsSearchUrl("Kadriorg park, by the pond")).toBe(
			"https://www.google.com/maps/search/?api=1&query=Kadriorg%20park%2C%20by%20the%20pond",
		);
	});
});
