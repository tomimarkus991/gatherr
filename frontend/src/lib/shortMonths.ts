/**
 * Estonian has no fixed 3-letter month abbreviations; the standard ones run to five letters
 * ("veebr", "märts") and spill out of narrow cells, so short months always use these.
 */
export const ET_SHORT_MONTHS = [
	"jan",
	"veb",
	"mär",
	"apr",
	"mai",
	"jun",
	"jul",
	"aug",
	"sep",
	"okt",
	"nov",
	"det",
];

/** "29. nov" in Estonian, "Nov 29" in English: day and short month, never longer than 3 letters. */
export const formatDayMonth = (date: Date, locale: string) =>
	locale === "et"
		? `${date.getDate()}. ${ET_SHORT_MONTHS[date.getMonth()]}`
		: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(date);
