/** biome-ignore-all lint/correctness/useExhaustiveDependencies: <explanation> */
import { createFileRoute } from "@tanstack/react-router";
import { format, isBefore, setMinutes, startOfDay, subDays } from "date-fns";
import { User } from "lucide-react";
import { useEffect, useState } from "react";
import { ScrollFadeIn } from "../components/animations/ScrollFadeIn";
import { GoogleIcon } from "../components/icons/GoogleIcon";
import { Accordion } from "../components/ui/accordion";
import { Button } from "../components/ui/button";
import { ComponentExplainer } from "../components/ui/ComponentExplainer";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Navbar } from "../components/ui/navbar";
import { AnswerByDialog } from "../components/ui/pages/create/AnswerByDialog";
import { ChooseEventTypeSlider } from "../components/ui/pages/create/ChooseEventTypeSlider";
import { END_TIME, START_TIME, TimeSlider } from "../components/ui/pages/create/TimeSlider";
import {
	isValidTripLink,
	isValidTripPrice,
	type TripRange,
} from "../components/ui/pages/create/TripRangePicker";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../components/ui/select";
import { useCreateEvent } from "../hooks/mutation/useCreateEvent";
import { useGoogleAuth } from "../hooks/mutation/useGoogleAuth";
import { useGetMe } from "../hooks/query/useGetMe";
import { todayIn } from "../lib/answerBy";
import { isValidOnlineUrl, MAX_LOCATION_LENGTH } from "../lib/eventPlace";
import { FEATURES } from "../lib/features";
import { timeIncrementSlots } from "../lib/timeIncrementExample";
import { DEFAULT_CURRENCY, parsePrice } from "../lib/tripPrice";
import type { EventType } from "../mocks/types";
import * as m from "../paraglide/messages";

export const Route = createFileRoute("/create")({
	component: Create,
	validateSearch: (search): { name: string; type?: EventType } => ({
		name: (search.name as string) ?? "",
		// Set by a home page preset, e.g. "Trip to Rome" opens on Trip.
		type: EVENT_TYPES.includes(search.type as EventType) ? (search.type as EventType) : undefined,
	}),
});

const EVENT_TYPES: EventType[] = [
	"SPECIFIC_DATES_AND_TIMES",
	"SPECIFIC_DATES",
	"WEEKDAYS",
	"WEEKDAYS_AND_TIMES",
	"DATE_RANGES",
];

const DRAFT_KEY = "gatherr:create-event-draft";

interface Draft {
	eventType: EventType;
	calendarSelectedDates: string[];
	selectedDays: string[];
	startTime: number;
	endTime: number;
	timeIncrement: number;
	timezone: string;
	tripRanges?: TripRange[];
	location?: string;
	onlineUrl?: string;
}

function loadDraft(): Draft | null {
	try {
		const raw = localStorage.getItem(DRAFT_KEY);
		return raw ? (JSON.parse(raw) as Draft) : null;
	} catch {
		return null;
	}
}

function saveDraft(draft: Draft) {
	localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

function clearDraft() {
	localStorage.removeItem(DRAFT_KEY);
}

function Create() {
	const { name, type: presetType } = Route.useSearch();

	const { mutate: createEvent } = useCreateEvent();
	const handleLogin = useGoogleAuth();
	const { data: user } = useGetMe();

	const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
	const [pendingCreate, setPendingCreate] = useState(false);

	useEffect(() => {
		if (user && pendingCreate) {
			setPendingCreate(false);
			setIsLoginModalOpen(false);
			createEvent(eventPayload(), { onSuccess: clearDraft });
		}
	}, [user, pendingCreate]);

	const draft = loadDraft();

	const [calendarSelectedDates, setCalendarSelectedDates] = useState<Date[]>(
		draft?.calendarSelectedDates
			.map(d => new Date(d))
			.filter(d => !isBefore(d, subDays(new Date(), 1))) ?? [],
	);
	const [selectedDays, setSelectedDays] = useState<string[]>(draft?.selectedDays ?? []);

	const [startTime, setStartTime] = useState(draft?.startTime ?? START_TIME);
	const [endTime, setEndTime] = useState(draft?.endTime ?? END_TIME);
	const [timeIncrement, setTimeIncrement] = useState(draft?.timeIncrement ?? 30);

	const [timezone, setTimezone] = useState(
		(FEATURES.timezonePicker && draft?.timezone) ||
			Intl.DateTimeFormat().resolvedOptions().timeZone,
	);

	const [eventType, setEventType] = useState<EventType>(
		presetType ?? draft?.eventType ?? "SPECIFIC_DATES_AND_TIMES",
	);
	const [tripRanges, setTripRanges] = useState<TripRange[]>(draft?.tripRanges ?? []);
	/** Optional answer deadline, "yyyy-MM-dd"; today or later in the event timezone (issue #152). */
	const [answerBy, setAnswerBy] = useState("");
	// "Create Event" first asks for the optional deadline; the popup's buttons create the event.
	const [isAnswerByOpen, setIsAnswerByOpen] = useState(false);
	const [location, setLocation] = useState(draft?.location ?? "");
	const [onlineUrl, setOnlineUrl] = useState(draft?.onlineUrl ?? "");
	// A trip has no meeting place; each date range carries its own link instead.
	const hasPlace = eventType !== "DATE_RANGES";
	const onlineUrlInvalid = hasPlace && !isValidOnlineUrl(onlineUrl);

	useEffect(() => {
		saveDraft({
			eventType,
			calendarSelectedDates: calendarSelectedDates.map(d => d.toISOString()),
			selectedDays,
			startTime,
			endTime,
			timeIncrement,
			timezone,
			tripRanges,
			location,
			onlineUrl,
		});
	}, [
		eventType,
		calendarSelectedDates,
		selectedDays,
		startTime,
		endTime,
		timeIncrement,
		timezone,
		tripRanges,
		location,
		onlineUrl,
	]);

	const hasTimes = eventType === "SPECIFIC_DATES_AND_TIMES" || eventType === "WEEKDAYS_AND_TIMES";

	/**
	 * Calculates the times array based on the event type:
	 *
	 * SPECIFIC_DATES_AND_TIMES → ["HHmm-DDMMyyyy", ...]  ["0900-31032026", "0930-31032026", "0900-01042026"]
	 * SPECIFIC_DATES           → ["DDMMyyyy", ...]       ["31032026", "01042026"]
	 * WEEKDAYS_AND_TIMES       → ["HHmm-DDD", ...]       ["0900-MON", "0930-MON", "0900-TUE"]
	 * WEEKDAYS                 → ["DDD", ...]            ["MON", "TUE", "FRI"]
	 * DATE_RANGES              → ["DDMMyyyy-DDMMyyyy", ...] ["01122026-03122026", "14122026-18122026"]
	 */
	const calculateTimes = () => {
		if (eventType === "SPECIFIC_DATES_AND_TIMES") {
			const times = [];

			for (let time = startTime * 60; time <= endTime * 60; time = time + timeIncrement) {
				times.push(format(setMinutes(startOfDay(new Date()), time), "HHmm"));
			}

			const timesAndDates = [];
			for (const selectedDate of calendarSelectedDates) {
				const formattedDate = format(selectedDate, "ddMMyyyy");
				for (const time of times) {
					timesAndDates.push(`${time}-${formattedDate}`);
				}
			}
			return timesAndDates;
		} else if (eventType === "SPECIFIC_DATES") {
			const dates = [];
			for (const selectedDate of calendarSelectedDates) {
				const formattedDate = format(selectedDate, "ddMMyyyy");

				dates.push(`${formattedDate}`);
			}
			return dates;
		} else if (eventType === "WEEKDAYS") {
			return selectedDays;
		} else if (eventType === "DATE_RANGES") {
			return tripRanges.map(range => range.key);
		} else if (eventType === "WEEKDAYS_AND_TIMES") {
			const times = [];

			for (let time = startTime * 60; time <= endTime * 60; time = time + timeIncrement) {
				times.push(format(setMinutes(startOfDay(new Date()), time), "HHmm"));
			}

			const timesAndDays = [];
			for (const selectedDay of selectedDays) {
				for (const time of times) {
					timesAndDays.push(`${time}-${selectedDay}`);
				}
			}
			return timesAndDays;
		}
	};

	/** A trip's details by range key; only ranges that have one. A price is always sent with its currency. */
	const rangeDetails = () => {
		const details = Object.fromEntries(
			tripRanges.flatMap(range => {
				const label = range.label.trim();
				const link = range.link.trim();
				const price = parsePrice(range.price ?? "");
				const airline = range.airline ?? "";
				const detail = {
					...(label && { label }),
					...(link && { link }),
					...(typeof price === "number" && { price, currency: range.currency || DEFAULT_CURRENCY }),
					...(airline && { airline }),
				};
				return Object.keys(detail).length > 0 ? [[range.key, detail]] : [];
			}),
		);
		return Object.keys(details).length > 0 ? details : undefined;
	};

	const eventPayload = (deadline = answerBy) => ({
		name,
		type: eventType,
		times: calculateTimes() ?? [],
		timeIncrement,
		timezone,
		...(eventType === "DATE_RANGES" && { rangeDetails: rangeDetails() }),
		...(deadline && { answerBy: deadline }),
		...(hasPlace && location.trim() && { location: location.trim() }),
		...(hasPlace && onlineUrl.trim() && { onlineUrl: onlineUrl.trim() }),
	});

	return (
		<main className="max-w-md m-auto px-4 sm:px-0">
			<div className="mb-12">
				<Navbar />
			</div>
			<h1 className="text-3xl font-viking text-center mb-6">{name}</h1>
			<ScrollFadeIn from="left">
				<ChooseEventTypeSlider
					selected={calendarSelectedDates}
					setSelected={setCalendarSelectedDates}
					selectedDays={selectedDays}
					setSelectedDays={setSelectedDays}
					eventType={eventType}
					setEventType={setEventType}
					tripRanges={tripRanges}
					setTripRanges={setTripRanges}
				/>
			</ScrollFadeIn>
			<div>
				{hasTimes && (
					<ScrollFadeIn from="right">
						<ComponentExplainer
							title={m.create_pick_time_range_title()}
							text={m.create_pick_time_range_text()}
						/>
						<TimeSlider
							startTime={startTime}
							endTime={endTime}
							setStartTime={setStartTime}
							setEndTime={setEndTime}
						/>
					</ScrollFadeIn>
				)}
			</div>

			{hasPlace && (
				<ScrollFadeIn from="left" className="mt-16">
					<ComponentExplainer title={m.create_place_title()} text={m.create_place_text()} />
					<div className="flex flex-col gap-3 px-4">
						<Input
							value={location}
							maxLength={MAX_LOCATION_LENGTH}
							placeholder={m.event_location_placeholder()}
							aria-label={m.event_location_label()}
							className="text-base px-4 py-2"
							onChange={e => setLocation(e.target.value)}
						/>
					</div>
				</ScrollFadeIn>
			)}

			{hasPlace && (
				<ScrollFadeIn from="right" className="mt-16">
					<ComponentExplainer title={m.create_online_title()} text={m.create_online_text()} />
					<div className="flex flex-col gap-3 px-4">
						<Input
							type="url"
							inputMode="url"
							value={onlineUrl}
							maxLength={2000}
							placeholder={m.event_online_url_placeholder()}
							aria-label={m.event_online_url_label()}
							aria-invalid={onlineUrlInvalid || undefined}
							className="text-base px-4 py-2"
							onChange={e => setOnlineUrl(e.target.value)}
						/>
						{onlineUrlInvalid && (
							<p className="text-sm text-secondary">{m.event_online_url_invalid()}</p>
						)}
					</div>
				</ScrollFadeIn>
			)}

			{(hasTimes || FEATURES.timezonePicker) && (
				<ScrollFadeIn from="left" className="mt-16">
					<Accordion
						key="Advanced"
						title={m.create_advanced()}
						body={
							<div className="px-6 mb-2">
								{/* Time step: only types with times have slots to step through */}
								{hasTimes && (
									<div className="mb-4">
										<div className="flex flex-row items-center mb-1">
											<p className="mr-3 text-lg font-semibold">
												{m.create_time_increment_label()}
											</p>
											<Select
												value={timeIncrement.toString()}
												onValueChange={value => setTimeIncrement(parseInt(value))}
											>
												<SelectTrigger>
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectGroup>
														<SelectItem value="15">15 min</SelectItem>
														<SelectItem value="30">30 min</SelectItem>
														<SelectItem value="60">60 min</SelectItem>
													</SelectGroup>
												</SelectContent>
											</Select>
										</div>
										<p className="text-sm text-info">
											{m.create_time_increment_example({
												increment: timeIncrement,
												slots: timeIncrementSlots({
													startHour: startTime,
													endHour: endTime,
													increment: timeIncrement,
													timeFormat24: user?.timeFormat24 ?? true,
												}),
											})}
										</p>
									</div>
								)}

								{FEATURES.timezonePicker && (
									<div>
										<p className="mb-2 text-lg font-semibold">{m.create_timezone()}</p>
										<Select value={timezone} onValueChange={value => setTimezone(value)}>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectGroup>
													{Intl.supportedValuesOf("timeZone").map(_timezone => {
														return (
															<SelectItem key={_timezone} value={_timezone}>
																{_timezone}
															</SelectItem>
														);
													})}
												</SelectGroup>
											</SelectContent>
										</Select>
									</div>
								)}
							</div>
						}
					/>
				</ScrollFadeIn>
			)}
			<ScrollFadeIn from="bottom" className="flex justify-center mt-16 mb-12">
				<Button
					disabled={
						!name.trim() ||
						onlineUrlInvalid ||
						((eventType === "SPECIFIC_DATES" || eventType === "SPECIFIC_DATES_AND_TIMES") &&
							calendarSelectedDates.length === 0) ||
						((eventType === "WEEKDAYS" || eventType === "WEEKDAYS_AND_TIMES") &&
							selectedDays.length === 0) ||
						(eventType === "DATE_RANGES" &&
							(tripRanges.length === 0 ||
								tripRanges.some(range => !isValidTripLink(range.link) || !isValidTripPrice(range))))
					}
					onClick={() => setIsAnswerByOpen(true)}
				>
					{m.create_event_button()}
				</Button>
			</ScrollFadeIn>

			<AnswerByDialog
				open={isAnswerByOpen}
				onOpenChange={setIsAnswerByOpen}
				min={todayIn(timezone)}
				onCreate={deadline => {
					setIsAnswerByOpen(false);
					setAnswerBy(deadline);
					if (!user) {
						// Created by the effect once signed in, with the deadline from state.
						setPendingCreate(true);
						setIsLoginModalOpen(true);
						return;
					}
					createEvent(eventPayload(deadline), { onSuccess: clearDraft });
				}}
			/>

			<Dialog open={isLoginModalOpen} onOpenChange={setIsLoginModalOpen}>
				<DialogContent className="max-w-sm" showCloseButton={true}>
					<DialogHeader>
						<User className="text-amber-500 mb-8 size-12" />
						<DialogTitle className="font-medium text-2xl mb-8">
							{m.create_sign_in_title()}
						</DialogTitle>
						<Button onClick={handleLogin} className="mb-8 px-8">
							<GoogleIcon className="size-8 mr-3" />
							{m.create_continue_with_google()}
						</Button>
						<DialogDescription className="text-info -mb-1">
							{m.create_google_calendar_hint_1()}
						</DialogDescription>
						<DialogDescription className="text-info">
							{m.create_google_calendar_hint_2()}
						</DialogDescription>
					</DialogHeader>
				</DialogContent>
			</Dialog>
		</main>
	);
}
