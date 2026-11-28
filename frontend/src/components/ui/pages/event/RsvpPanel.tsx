import { CheckIcon, XIcon } from "lucide-react";
import type { components } from "../../../../api/types.gen";
import { useRsvp } from "../../../../hooks/mutation/useRsvp";
import { m } from "../../../../paraglide/messages";
import { Button } from "../../button";

type EventUserDto = components["schemas"]["EventUserDto"];

interface Props {
	shortId: string;
	users: EventUserDto[];
	/** The signed-in user's id; without it the buttons are hidden and only the lists show. */
	meId?: number;
}

/** Who is coming once a time is confirmed: Going / Can't go buttons and the three lists (issue #153). */
export const RsvpPanel = ({ shortId, users, meId }: Props) => {
	const { mutate: rsvp, isPending } = useRsvp();
	const mine = meId === undefined ? undefined : users.find(u => u.user?.id === meId)?.rsvp;
	const going = users.filter(u => u.rsvp === "GOING");
	const notGoing = users.filter(u => u.rsvp === "NOT_GOING");
	const noAnswer = users.filter(u => !u.rsvp);
	const groups = [
		{ id: "going", label: m.event_rsvp_going_list({ count: going.length }), users: going },
		{
			id: "not-going",
			label: m.event_rsvp_not_going_list({ count: notGoing.length }),
			users: notGoing,
		},
		{
			id: "no-answer",
			label: m.event_rsvp_no_answer_list({ count: noAnswer.length }),
			users: noAnswer,
		},
	];

	return (
		<div data-testid="rsvp" className="p-4 mb-3 rounded-xl bg-canvas">
			{meId !== undefined && (
				<>
					<p className="text-sm text-info mb-2">{m.event_rsvp_question()}</p>
					<div className="flex flex-row gap-3 mb-4">
						<Button
							size="xs"
							variant={mine === "GOING" ? "orange" : "gray"}
							className="flex-1"
							aria-pressed={mine === "GOING"}
							disabled={isPending}
							onClick={() => rsvp({ shortId, rsvp: "GOING" })}
						>
							<CheckIcon className="size-4 mr-2" aria-hidden />
							{m.event_rsvp_going()}
						</Button>
						<Button
							size="xs"
							variant={mine === "NOT_GOING" ? "red" : "gray"}
							className="flex-1"
							aria-pressed={mine === "NOT_GOING"}
							disabled={isPending}
							onClick={() => rsvp({ shortId, rsvp: "NOT_GOING" })}
						>
							<XIcon className="size-4 mr-2" aria-hidden />
							{m.event_rsvp_not_going()}
						</Button>
					</div>
				</>
			)}
			<div className="space-y-2">
				{groups.map(group => (
					<div key={group.id} data-testid={`rsvp-${group.id}`}>
						<p className="text-sm font-semibold">{group.label}</p>
						{group.users.length > 0 && (
							<p className="text-sm text-info break-words">
								{group.users.map(u => u.user?.name).join(", ")}
							</p>
						)}
					</div>
				))}
			</div>
		</div>
	);
};
