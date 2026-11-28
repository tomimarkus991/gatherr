import { format } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

/** Today as "yyyy-MM-dd" in the given timezone (the browser's own if it is not a valid zone). */
export const todayIn = (timezone: string, now = new Date()) => {
	try {
		return formatInTimeZone(now, timezone, "yyyy-MM-dd");
	} catch {
		return format(now, "yyyy-MM-dd");
	}
};

/**
 * Whether an answer deadline ("yyyy-MM-dd", the last day to answer) has passed in the event timezone.
 * Answering stays possible after it (issue #152); only the wording changes.
 */
export const isAnswerByPassed = (answerBy: string, timezone: string, now = new Date()) =>
	todayIn(timezone, now) > answerBy;

/** A "yyyy-MM-dd" deadline as a local Date at midnight, for formatting. */
export const answerByDate = (answerBy: string) => new Date(`${answerBy}T00:00:00`);
