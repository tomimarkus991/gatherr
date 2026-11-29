import { faker } from "@faker-js/faker";
import type { Event, EventType, EventUser, User } from "./types";

// Fixed seed = same data every refresh
faker.seed(43);

// ─── Helpers ────────────────────────────────────────────────────────────────

function isoNow(): string {
	return new Date().toISOString();
}

/**
 * Generates time slot strings in backend format: "HHMM-DDMMYYYY"
 * e.g. "0700-10032026"
 */
function generateTimeSlots(startDate: Date, numberOfDays: number, increment: number): string[] {
	const slots: string[] = [];
	for (let d = 0; d <= numberOfDays; d++) {
		const date = new Date(startDate);
		date.setDate(date.getDate() + d);
		const dd = String(date.getDate()).padStart(2, "0");
		const mm = String(date.getMonth() + 1).padStart(2, "0");
		const yyyy = date.getFullYear();
		const dateStr = `${dd}${mm}${yyyy}`;
		for (let h = 10; h <= 22; h++) {
			for (let m = 0; m < 60; m += increment) {
				slots.push(`${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}-${dateStr}`);
			}
		}
	}
	return slots;
}

export function shortId(): string {
	return `cozy-hot-toast-${faker.string.alphanumeric(8)}`;
}

// ─── Users ───────────────────────────────────────────────────────────────────

function makeUser(id: number, overrides: Partial<User> = {}): User {
	return {
		id,
		name: faker.person.fullName(),
		email: faker.internet.email(),
		profilePicture: null,
		// profilePicture: faker.datatype.boolean(0.6) ? faker.image.avatar() : null,
		timezone: faker.helpers.arrayElement(["Europe/Tallinn", "Europe/London"]),
		startOnMonday: faker.datatype.boolean(0.7),
		timeFormat24: faker.datatype.boolean(0.6),
		language: faker.helpers.arrayElement(["EN", "ET"]),
		createdAt: faker.date.past({ years: 1 }).toISOString(),
		updatedAt: isoNow(),
		...overrides,
	};
}

/** The hardcoded "logged in" user — always returned by GET /users/me */
export const ME: User = makeUser(1, {
	name: "Tomi",
	email: "tomi@demo.ee",
	timezone: "Europe/Tallinn",
	startOnMonday: true,
	timeFormat24: true,
	language: "EN",
});

export const JAMES: User = makeUser(6, {
	name: "Britishhh Dudee",
	email: "james@demo.co.uk",
	timezone: "Europe/London",
	startOnMonday: true,
	timeFormat24: false,
	language: "EN",
});

export const USERS: User[] = [
	ME,
	makeUser(2, { name: "Oliver", email: "oliver@demo.ee" }),
	makeUser(3, { name: "Karina", email: "karina@demo.ee" }),
	makeUser(4, { name: "Kaur", email: "kaur@demo.ee" }),
	makeUser(5, { name: "Ingrid", email: "ingrid@demo.ee" }),
	JAMES,
];

// ─── Events ──────────────────────────────────────────────────────────────────

function makeEvent(id: number, creator: User, overrides: Partial<Event> = {}): Event {
	const increment = faker.helpers.arrayElement([30]);
	const type: EventType = "SPECIFIC_DATES";
	const startDate = faker.date.soon({ days: 5 });
	const times = generateTimeSlots(startDate, 12, increment);

	return {
		id,
		name: faker.helpers.arrayElement([
			"Palworld pela",
			"Game Night",
			"Birthday party",
			"Team Standup",
		]),
		description: faker.datatype.boolean(0.7) ? faker.lorem.sentences(2) : null,
		shortId: shortId(),
		creator,
		type,
		times,
		timeIncrement: increment,
		timezone: creator.timezone,
		respondedCount: faker.number.int({ min: 0, max: 5 }),
		isDeleted: false,
		createdAt: faker.date.past({ years: 0.5 }).toISOString(),
		updatedAt: isoNow(),
		...overrides,
	};
}

function demoSlots(): string[] {
	const slots: string[] = [];
	for (let d = 1; d <= 4; d++) {
		const date = new Date();
		date.setDate(date.getDate() + d);
		const dd = String(date.getDate()).padStart(2, "0");
		const mm = String(date.getMonth() + 1).padStart(2, "0");
		const yyyy = date.getFullYear();
		const dateStr = `${dd}${mm}${yyyy}`;
		for (let h = 9; h < 18; h++) {
			for (const min of [0, 30]) {
				slots.push(`${String(h).padStart(2, "0")}${String(min).padStart(2, "0")}-${dateStr}`);
			}
		}
	}
	return slots;
}

function gatherSlots(): string[] {
	const slots: string[] = [];
	const dates = [
		"11052026",
		"12052026",
		"13052026",
		"14052026",
		"15052026",
		"16052026",
		"17052026",
		"23052026",
		"24052026",
	];
	for (const dateStr of dates) {
		for (let h = 12; h <= 22; h++) {
			for (const min of [0, 30]) {
				if (h === 22 && min === 30) continue;
				slots.push(`${String(h).padStart(2, "0")}${String(min).padStart(2, "0")}-${dateStr}`);
			}
		}
	}
	return slots;
}

const DEMO_TIMES = demoSlots();
const GATHER_TIMES = gatherSlots();

export const GATHER_EVENT: Event = {
	id: 20,
	name: "Game Night",
	description: null,
	shortId: "game-night",
	creator: ME,
	type: "SPECIFIC_DATES_AND_TIMES",
	times: GATHER_TIMES,
	timeIncrement: 30,
	timezone: "Europe/Tallinn",
	isDeleted: false,
	respondedCount: 4,
	createdAt: new Date().toISOString(),
	updatedAt: new Date().toISOString(),
};

export const DEMO_EVENT: Event = {
	id: 10,
	name: "Gaming",
	description: null,
	shortId: "english",
	creator: ME,
	type: "SPECIFIC_DATES_AND_TIMES",
	times: DEMO_TIMES,
	timeIncrement: 30,
	timezone: "Europe/London",
	isDeleted: false,
	respondedCount: 2,
	createdAt: new Date().toISOString(),
	updatedAt: new Date().toISOString(),
};

// Two-step events (#94). Dates are fixed so e2e tests can name them.
export const TEAM_TRIP_EVENT: Event = {
	id: 30,
	name: "Team trip",
	description: null,
	shortId: "team-trip",
	creator: ME,
	type: "SPECIFIC_DATES",
	times: ["07122026", "08122026", "09122026"],
	timeIncrement: 30,
	timezone: "Europe/Tallinn",
	isDeleted: false,
	respondedCount: 0,
	createdAt: new Date().toISOString(),
	updatedAt: new Date().toISOString(),
};

export const OLIVERS_DAY_VOTE_EVENT: Event = {
	...TEAM_TRIP_EVENT,
	id: 31,
	name: "Oliver's day vote",
	shortId: "olivers-day-vote",
	creator: USERS[1],
};

/** Already in the time round on Tue 8 Dec 2026, 17:00–19:00 in 30-minute steps. */
export const OLIVERS_TIME_ROUND_EVENT: Event = {
	...TEAM_TRIP_EVENT,
	id: 32,
	name: "Oliver's time round",
	shortId: "olivers-time-round",
	creator: USERS[1],
	type: "SPECIFIC_DATES_AND_TIMES",
	times: ["1700-08122026", "1730-08122026", "1800-08122026", "1830-08122026", "1900-08122026"],
	timeRoundDate: "2026-12-08",
	dateTimes: ["07122026", "08122026"],
};

/** A trip by Oliver (#148): Mon 14 – Fri 18 Dec is the best range (2 of 2). */
export const OLIVERS_TRIP_EVENT: Event = {
	...TEAM_TRIP_EVENT,
	id: 33,
	name: "Oliver's Rome trip",
	shortId: "olivers-trip",
	creator: USERS[1],
	type: "DATE_RANGES",
	times: ["01122026-03122026", "14122026-18122026", "23122026-26122026"],
	rangeDetails: {
		"01122026-03122026": {
			label: "Rome",
			link: "https://www.ryanair.com",
			price: 89,
			currency: "EUR",
			airline: "Ryanair",
		},
		"14122026-18122026": { label: "Rome", price: 120, currency: "EUR", airline: "airBaltic" },
	},
};

export const EVENTS: Event[] = [
	GATHER_EVENT,
	DEMO_EVENT,
	makeEvent(1, ME, { shortId: "cozy-hot-toast-1234" }),
	makeEvent(2, ME),
	makeEvent(3, ME),
	// Fixed ID so e2e tests can open an event the signed-in user did not create.
	makeEvent(4, USERS[1], { name: "Oliver's picnic", shortId: "olivers-picnic" }),
	makeEvent(5, USERS[2]),
	makeEvent(6, USERS[3]),
	TEAM_TRIP_EVENT,
	OLIVERS_DAY_VOTE_EVENT,
	OLIVERS_TIME_ROUND_EVENT,
	OLIVERS_TRIP_EVENT,
];

// ─── EventUsers (availability responses) ─────────────────────────────────────

export function makeEventUser(
	id: number,
	event: Event,
	user: User,
	overrides: Partial<
		Pick<EventUser, "available" | "notAvailable" | "dateAvailable" | "dateNotAvailable">
	> = {},
): EventUser {
	// Pick a random subset of event.times as available
	// Other users get ~70% of slots marked available; ME starts with none
	const shuffled = faker.helpers.shuffle([...event.times]);
	const splitAt = faker.number.int({
		min: Math.floor(shuffled.length * 0.3),
		max: Math.floor(shuffled.length * 0.7),
	});
	const available = overrides.available ?? shuffled.slice(0, splitAt);
	const notAvailable = overrides.notAvailable ?? shuffled.slice(splitAt);

	return {
		id,
		event: { id: event.id, shortId: event.shortId, name: event.name },
		user: {
			id: user.id,
			name: user.name,
			email: user.email,
			profilePicture: user.profilePicture,
		},
		available,
		notAvailable,
		dateAvailable: overrides.dateAvailable,
		dateNotAvailable: overrides.dateNotAvailable,
		createdAt: faker.date.past({ years: 0.1 }).toISOString(),
		updatedAt: isoNow(),
	};
}

const jamesAvailable = DEMO_TIMES.filter(s => {
	const h = parseInt(s.slice(0, 2));
	return h >= 9 && h < 14;
});
const tomiAvailable = DEMO_TIMES.filter(s => {
	const h = parseInt(s.slice(0, 2));
	return h >= 12 && h < 18;
});

// "game-night" event availability — all three only overlap on Wed May 13 at 19:00 (peak)
const gatherOliver = GATHER_TIMES.filter(s => {
	const dateStr = s.slice(5);
	const h = parseInt(s.slice(0, 2));
	if (dateStr === "13052026") return h >= 18 && h < 21; // Wed: 18:00–20:30
	return h >= 14 && h < 17; // other days: 14:00–16:30 (no triple overlap)
});
const gatherKarina = GATHER_TIMES.filter(s => {
	const dateStr = s.slice(5);
	const h = parseInt(s.slice(0, 2));
	if (dateStr === "13052026") return h >= 19; // Wed: 19:00–22:00
	return h >= 20; // other days: 20:00–22:00 (no triple overlap)
});
const gatherKaur = GATHER_TIMES.filter(s => {
	const dateStr = s.slice(5);
	const h = parseInt(s.slice(0, 2));
	if (dateStr === "13052026") return h >= 16 && h < 20; // Wed: 16:00–19:30
	return h >= 12 && h < 15; // other days: 12:00–14:30 (no triple overlap)
});

export const EVENT_USERS: EventUser[] = [
	makeEventUser(20, GATHER_EVENT, ME, { available: [], notAvailable: [] }),
	makeEventUser(21, GATHER_EVENT, USERS[1], { available: gatherOliver, notAvailable: [] }),
	makeEventUser(22, GATHER_EVENT, USERS[2], { available: gatherKarina, notAvailable: [] }),
	makeEventUser(23, GATHER_EVENT, USERS[3], { available: gatherKaur, notAvailable: [] }),
	makeEventUser(11, DEMO_EVENT, JAMES, { available: jamesAvailable, notAvailable: [] }),
	makeEventUser(12, DEMO_EVENT, ME, { available: tomiAvailable, notAvailable: [] }),
	makeEventUser(1, EVENTS[2], ME, { available: [], notAvailable: [] }),
	makeEventUser(2, EVENTS[2], USERS[1]),
	makeEventUser(3, EVENTS[2], USERS[2]),
	makeEventUser(8, EVENTS[2], USERS[4]),
	makeEventUser(4, EVENTS[3], ME, { available: [], notAvailable: [] }),
	makeEventUser(5, EVENTS[3], USERS[3]),
	makeEventUser(6, EVENTS[5], ME, { available: [], notAvailable: [] }),
	// Team trip: Mon 7 Dec is the best day (2 of 3).
	makeEventUser(30, TEAM_TRIP_EVENT, ME, { available: [], notAvailable: [] }),
	makeEventUser(31, TEAM_TRIP_EVENT, USERS[1], {
		available: ["07122026", "08122026"],
		notAvailable: ["09122026"],
	}),
	makeEventUser(32, TEAM_TRIP_EVENT, USERS[2], {
		available: ["07122026"],
		notAvailable: ["08122026", "09122026"],
	}),
	makeEventUser(33, OLIVERS_DAY_VOTE_EVENT, USERS[1], {
		available: ["07122026"],
		notAvailable: [],
	}),
	makeEventUser(34, OLIVERS_DAY_VOTE_EVENT, ME, { available: ["08122026"], notAvailable: [] }),
	makeEventUser(35, OLIVERS_TIME_ROUND_EVENT, USERS[1], {
		available: ["1700-08122026", "1730-08122026"],
		notAvailable: [],
		dateAvailable: ["07122026", "08122026"],
		dateNotAvailable: [],
	}),
	makeEventUser(36, OLIVERS_TIME_ROUND_EVENT, ME, {
		available: [],
		notAvailable: [],
		dateAvailable: ["08122026"],
		dateNotAvailable: ["07122026"],
	}),
	makeEventUser(37, OLIVERS_TRIP_EVENT, USERS[1], {
		available: ["14122026-18122026"],
		notAvailable: ["01122026-03122026", "23122026-26122026"],
	}),
	makeEventUser(38, OLIVERS_TRIP_EVENT, USERS[2], {
		available: ["01122026-03122026", "14122026-18122026"],
		notAvailable: ["23122026-26122026"],
	}),
];

for (const event of EVENTS) {
	event.respondedCount = EVENT_USERS.filter(eu => eu.event.id === event.id).length;
}

// ─── Google Calendar import ──────────────────────────────────────────────────

/** The calendars GET /users/me/calendars lists, with the hours each one is busy every day. */
export const CALENDARS = [
	{ id: "primary", summary: "Personal", busyHours: [13] },
	{ id: "work", summary: "Work", busyHours: [10, 17] },
	{ id: "family", summary: "Family", busyHours: [21] },
];

/**
 * Busy slots for the chosen calendars: every timed slot whose hour one of them is busy, so the
 * result is the same on every call. None of the hours is 19, so `game-night` keeps its Wed 13 May
 * 19:00 peak. Events without times get no busy slots.
 */
export function busySlotsFor(event: Event, calendarIds: string[]): string[] {
	const busyHours = new Set(
		CALENDARS.filter(cal => calendarIds.includes(cal.id)).flatMap(cal => cal.busyHours),
	);
	return event.times.filter(slot => {
		const [time, day] = slot.split("-");
		return day !== undefined && busyHours.has(Number.parseInt(time.slice(0, 2), 10));
	});
}

/** For each busy slot, the names of the chosen calendars busy in its hour, in calendar-list order. */
export function busyCalendarsFor(event: Event, calendarIds: string[]): Map<string, string[]> {
	const chosen = CALENDARS.filter(cal => calendarIds.includes(cal.id));
	const result = new Map<string, string[]>();
	for (const slot of busySlotsFor(event, calendarIds)) {
		const hour = Number.parseInt(slot.slice(0, 2), 10);
		result.set(
			slot,
			chosen.filter(cal => cal.busyHours.includes(hour)).map(cal => cal.summary),
		);
	}
	return result;
}

// Connecting Google Calendar is a full-page round trip, which resets the mock data, so the
// connected flag lives in sessionStorage.
const CALENDAR_CONNECTED_KEY = "mockCalendarConnected";

export function isCalendarConnected(): boolean {
	try {
		return sessionStorage.getItem(CALENDAR_CONNECTED_KEY) === "true";
	} catch {
		return false;
	}
}

export function setCalendarConnected(connected: boolean) {
	try {
		if (connected) sessionStorage.setItem(CALENDAR_CONNECTED_KEY, "true");
		else sessionStorage.removeItem(CALENDAR_CONNECTED_KEY);
	} catch {
		// Storage blocked: the mock stays disconnected.
	}
}
