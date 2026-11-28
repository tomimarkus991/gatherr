/** biome-ignore-all lint/a11y/useKeyWithClickEvents: <explanation> */
/** biome-ignore-all lint/a11y/noStaticElementInteractions: <explanation> */
import { Link } from "@tanstack/react-router";
import {
	CalendarCheckIcon,
	CircleDotIcon,
	ClockIcon,
	EllipsisIcon,
	LogOutIcon,
	PencilIcon,
	Trash2Icon,
} from "lucide-react";
import toast from "react-hot-toast";
import { useDeleteEvent } from "../../../../hooks/mutation/useDeleteEvent";
import { useLeaveEvent } from "../../../../hooks/mutation/useLeaveEvent";
import { useGetMe } from "../../../../hooks/query/useGetMe";
import { useGetMyEvents } from "../../../../hooks/query/useGetMyEvents";
import { answerByDate, isAnswerByPassed } from "../../../../lib/answerBy";
import { type EventStatus, eventStatus, formatCreatedDate } from "../../../../lib/eventStatus";
import { cn } from "../../../../lib/utils";
import { m } from "../../../../paraglide/messages";
import { getLocale } from "../../../../paraglide/runtime";
import { ScrollFadeIn } from "../../../animations/ScrollFadeIn";
import { CopyLinkButton } from "../../CopyLinkButton";
import { Popover, PopoverContent, PopoverTrigger } from "../../popover";

const STATUS = {
	decided: {
		icon: CalendarCheckIcon,
		label: () => m.home_event_status_decided(),
		color: "text-primary",
	},
	pickingTime: {
		icon: ClockIcon,
		label: () => m.home_event_status_picking_time(),
		color: "text-content",
	},
	open: { icon: CircleDotIcon, label: () => m.home_event_status_open(), color: "text-info" },
} satisfies Record<EventStatus, { icon: typeof ClockIcon; label: () => string; color: string }>;

const RSVP = {
	GOING: () => m.home_event_rsvp_going(),
	NOT_GOING: () => m.home_event_rsvp_not_going(),
};

/** Status chip, your RSVP once decided, creation date, the answer deadline while open, and location, e.g. "Open · Created Nov 12 · Answer by Dec 5 · Kadriorg park". */
const EventMeta = ({
	status,
	createdAt,
	rsvp,
	answerBy,
	timezone,
	location,
}: {
	status: EventStatus;
	createdAt?: string;
	rsvp?: keyof typeof RSVP;
	answerBy?: string;
	timezone?: string;
	location?: string;
}) => {
	const { icon: Icon, label, color } = STATUS[status];
	const created = formatCreatedDate(createdAt, getLocale());
	const rsvpLabel = status === "decided" && rsvp ? RSVP[rsvp]() : null;
	const deadline =
		status === "open" && answerBy && !isAnswerByPassed(answerBy, timezone ?? "UTC")
			? new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "short" }).format(
					answerByDate(answerBy),
				)
			: null;
	return (
		<p className="flex items-center gap-1.5 text-xs mt-1" data-testid="event-meta">
			<span className={cn("flex items-center gap-1 font-semibold", color)}>
				<Icon className="size-3.5" aria-hidden />
				{label()}
			</span>
			{rsvpLabel && (
				<>
					<span className="text-info" aria-hidden>
						·
					</span>
					<span className="text-content" data-testid="event-rsvp">
						{rsvpLabel}
					</span>
				</>
			)}
			{created && (
				<>
					<span className="text-info" aria-hidden>
						·
					</span>
					<span className="text-info">{m.home_event_created({ date: created })}</span>
				</>
			)}
			{deadline && (
				<>
					<span className="text-info" aria-hidden>
						·
					</span>
					<span className="text-info" data-testid="event-answer-by">
						{m.home_event_answer_by({ date: deadline })}
					</span>
				</>
			)}
			{location && (
				<>
					<span className="text-info" aria-hidden>
						·
					</span>
					<span className="text-info truncate min-w-0" data-testid="event-meta-location">
						{location}
					</span>
				</>
			)}
		</p>
	);
};

/** The signed-in user's events; nothing without events (the home page shows the hero instead). */
export const MyEvents = () => {
	const { data: myEvents, isLoading } = useGetMyEvents();
	const { data: me } = useGetMe();
	const { mutate: deleteEvent } = useDeleteEvent();
	const { mutate: leaveEvent } = useLeaveEvent();
	const hasEvents = !!myEvents?.length && !isLoading;

	return (
		<>
			{hasEvents ? (
				<ScrollFadeIn
					from="right"
					className="flex flex-col space-y-4 bg-canvas rounded-xl px-6 py-6 mt-8 mx-4"
				>
					{myEvents.map(event => {
						const isCreator = me?.id === event.creatorId;

						return (
							<Link
								key={event.id}
								to="/e/$shortId"
								params={{ shortId: event.shortId ?? "" }}
								className="bg-paint p-3 rounded-xl"
							>
								<div className="flex flex-row justify-between items-center">
									<div className="flex flex-col min-w-0">
										<p className="text-xl">{event.name}</p>
										<p className="text-info text-sm">
											{!event.respondedCount
												? m.home_event_waiting()
												: m.home_event_responded({ count: event.respondedCount })}
										</p>
										<EventMeta
											status={eventStatus(event)}
											createdAt={event.createdAt}
											answerBy={event.answerBy}
											timezone={event.timezone}
											rsvp={event.myRsvp}
											location={event.location}
										/>
									</div>

									<div
										className={cn(
											"rounded-3xl px-3 py-1 mt-1 text-xs font-semibold uppercase tracking-wide",
											isCreator ? "bg-secondary" : "bg-primary",
										)}
									>
										<span>{isCreator ? m.home_event_creator() : m.home_event_joined()}</span>
									</div>

									<div className="flex flex-col items-center" onClick={e => e.preventDefault()}>
										<Popover>
											<PopoverTrigger>
												<EllipsisIcon className="size-6 text-white mb-4 cursor-pointer" />
											</PopoverTrigger>
											<PopoverContent className="w-36 p-2 flex flex-col gap-1">
												<button
													type="button"
													className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-paint w-full text-sm cursor-pointer"
													onClick={() => toast(m.home_event_coming_soon())}
												>
													<PencilIcon className="size-4" />
													{m.home_event_update()}
												</button>
												{isCreator ? (
													<button
														type="button"
														className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-paint w-full text-sm text-red-400 cursor-pointer"
														onClick={() => deleteEvent(event.shortId ?? "")}
													>
														<Trash2Icon className="size-4" />
														{m.home_event_delete()}
													</button>
												) : (
													<button
														type="button"
														className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-paint w-full text-sm text-red-400 cursor-pointer"
														onClick={() => leaveEvent(event.shortId ?? "")}
													>
														<LogOutIcon className="size-4" />
														{m.home_event_leave()}
													</button>
												)}
											</PopoverContent>
										</Popover>
										<CopyLinkButton shortId={event.shortId ?? ""} className="px-2 py-1" />
									</div>
								</div>
							</Link>
						);
					})}
				</ScrollFadeIn>
			) : null}
		</>
	);
};
