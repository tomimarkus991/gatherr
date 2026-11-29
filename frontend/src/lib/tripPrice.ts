import { getLocale } from "../paraglide/runtime";

/** Currencies a trip option's price may be in, like the backend's list; EUR is the default. */
export const CURRENCIES = ["EUR", "USD", "GBP", "SEK", "NOK", "DKK", "PLN", "CHF"] as const;
export const DEFAULT_CURRENCY = "EUR";

/** Airlines the create page offers, like the backend's list; "Other" for anything else. */
export const AIRLINES = [
	"airBaltic",
	"Ryanair",
	"Wizz Air",
	"Finnair",
	"Lufthansa",
	"SAS",
	"Norwegian",
	"easyJet",
	"Other",
] as const;

const MAX_PRICE = 1_000_000;

/**
 * A typed price per person: undefined when empty, null when not a price.
 * Whole cents only; a comma works as the decimal mark ("120,5").
 */
export const parsePrice = (input: string): number | null | undefined => {
	const value = input.trim();
	if (!value) return undefined;
	if (!/^\d+([.,]\d{1,2})?$/.test(value)) return null;
	const price = Number(value.replace(",", "."));
	return price <= MAX_PRICE ? price : null;
};

/** "€89.00" in English, "89,00 €" in Estonian. */
export const formatPrice = (price: number, currency: string) =>
	new Intl.NumberFormat(getLocale() === "et" ? "et-EE" : "en-US", {
		style: "currency",
		currency,
	}).format(price);
