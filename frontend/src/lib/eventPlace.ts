/** Longest location the API accepts (`events.location varchar(200)`, issue #151). */
export const MAX_LOCATION_LENGTH = 200;

/** True for an empty value or an http(s) URL with a host, like the backend's online link check. */
export const isValidOnlineUrl = (value: string) => {
	const trimmed = value.trim();
	if (!trimmed) return true;
	try {
		const url = new URL(trimmed);
		return (url.protocol === "http:" || url.protocol === "https:") && url.hostname !== "";
	} catch {
		return false;
	}
};

/** Google Maps search for a free-text location. */
export const mapsSearchUrl = (location: string) =>
	`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
