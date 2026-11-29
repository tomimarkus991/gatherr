/** Feature switches. Flip one to true to bring that feature back. */
export const FEATURES = {
	/**
	 * Picking an event's timezone on the create page. Off: events use the organiser's browser
	 * timezone, since most people don't know which one to pick.
	 */
	timezonePicker: false,
} as const;
