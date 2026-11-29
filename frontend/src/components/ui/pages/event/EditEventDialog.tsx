import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { useUpdateEvent } from "../../../../hooks/mutation/useUpdateEvent";
import { answerByDate, todayIn } from "../../../../lib/answerBy";
import { isValidOnlineUrl, MAX_LOCATION_LENGTH } from "../../../../lib/eventPlace";
import { m } from "../../../../paraglide/messages";
import { Button } from "../../button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../dialog";
import { Input } from "../../input";
import { Label } from "../../label";
import { Textarea } from "../../textarea";
import { AnswerByPicker } from "../create/AnswerByPicker";
import { dateFnsLocale } from "../create/calendar/Calendar";

interface Props {
	shortId: string;
	name: string;
	description: string;
	/** "yyyy-MM-dd", unset without a deadline. */
	answerBy?: string;
	timezone: string;
	location: string;
	onlineUrl: string;
	/** Trips have no meeting place, so the place fields are hidden. */
	isTrip: boolean;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export const EditEventDialog = ({
	shortId,
	name,
	description,
	answerBy,
	timezone,
	location,
	onlineUrl,
	isTrip,
	open,
	onOpenChange,
}: Props) => {
	const { mutate: updateEvent, isPending } = useUpdateEvent();
	const nameId = useId();
	const descriptionId = useId();
	const answerById = useId();
	const locationId = useId();
	const onlineUrlId = useId();
	const [draftName, setDraftName] = useState(name);
	const [draftDescription, setDraftDescription] = useState(description);
	const [draftLocation, setDraftLocation] = useState(location);
	const [draftOnlineUrl, setDraftOnlineUrl] = useState(onlineUrl);
	const onlineUrlInvalid = !isTrip && !isValidOnlineUrl(draftOnlineUrl);
	const [draftAnswerBy, setDraftAnswerBy] = useState(answerBy ?? "");
	// The deadline calendar opens from the date button and closes again after a pick.
	const [isAnswerByOpen, setIsAnswerByOpen] = useState(false);
	// Today or later; a deadline that has already passed can be kept as it is.
	const today = todayIn(timezone);
	const minAnswerBy = answerBy && answerBy < today ? answerBy : today;

	// Prefill with the current values every time the dialog opens.
	useEffect(() => {
		if (open) {
			setDraftName(name);
			setDraftDescription(description);
			setDraftAnswerBy(answerBy ?? "");
			setIsAnswerByOpen(false);
			setDraftLocation(location);
			setDraftOnlineUrl(onlineUrl);
		}
	}, [open, name, description, answerBy, location, onlineUrl]);

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault();
		updateEvent(
			{
				shortId,
				data: {
					name: draftName.trim(),
					description: draftDescription.trim(),
					// An emptied date field removes the deadline.
					...(draftAnswerBy
						? { answerBy: draftAnswerBy }
						: answerBy
							? { clearAnswerBy: true }
							: {}),
					// Blank clears the field on the API.
					location: draftLocation.trim(),
					onlineUrl: draftOnlineUrl.trim(),
				},
			},
			{ onSuccess: () => onOpenChange(false) },
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				// The deadline calendar makes the form taller than a phone; scroll inside the dialog
				className="w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto"
				showCloseButton
				aria-describedby={undefined}
			>
				<DialogHeader>
					<DialogTitle className="font-medium text-2xl">{m.event_edit_title()}</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Label htmlFor={nameId}>{m.event_edit_name()}</Label>
						<Input
							id={nameId}
							value={draftName}
							onChange={e => setDraftName(e.target.value)}
							required
						/>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor={descriptionId}>{m.event_edit_description()}</Label>
						<Textarea
							id={descriptionId}
							value={draftDescription}
							onChange={e => setDraftDescription(e.target.value)}
							className="border-2 border-primary rounded-xl px-5 py-3 text-lg md:text-lg"
						/>
					</div>
					<div className="flex flex-col gap-2">
						<p id={answerById} className="text-sm leading-none font-medium">
							{m.create_answer_by_label()}
						</p>
						<div className="flex flex-row items-center gap-3">
							<Button
								variant="dark"
								size="sm"
								aria-labelledby={`${answerById} ${answerById}-value`}
								aria-expanded={isAnswerByOpen}
								className="flex flex-row items-center gap-2 border-b-4"
								onClick={() => setIsAnswerByOpen(open => !open)}
							>
								<CalendarIcon className="size-5 text-primary" aria-hidden />
								<span id={`${answerById}-value`}>
									{draftAnswerBy
										? format(answerByDate(draftAnswerBy), "EEE d MMM", { locale: dateFnsLocale })
										: m.event_answer_by_add()}
								</span>
							</Button>
							{draftAnswerBy && (
								<button
									type="button"
									className="text-sm text-info underline underline-offset-4 cursor-pointer"
									onClick={() => {
										setDraftAnswerBy("");
										setIsAnswerByOpen(false);
									}}
								>
									{m.event_answer_by_remove()}
								</button>
							)}
						</div>
						{isAnswerByOpen && (
							<AnswerByPicker
								value={draftAnswerBy}
								onChange={value => {
									setDraftAnswerBy(value);
									setIsAnswerByOpen(false);
								}}
								min={minAnswerBy}
								labelledBy={answerById}
							/>
						)}
					</div>
					{!isTrip && (
						<>
							<div className="flex flex-col gap-2">
								<Label htmlFor={locationId}>{m.event_location_label()}</Label>
								<Input
									id={locationId}
									value={draftLocation}
									maxLength={MAX_LOCATION_LENGTH}
									placeholder={m.event_location_placeholder()}
									onChange={e => setDraftLocation(e.target.value)}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor={onlineUrlId}>{m.event_online_url_label()}</Label>
								<Input
									id={onlineUrlId}
									type="url"
									inputMode="url"
									value={draftOnlineUrl}
									maxLength={2000}
									placeholder={m.event_online_url_placeholder()}
									aria-invalid={onlineUrlInvalid || undefined}
									onChange={e => setDraftOnlineUrl(e.target.value)}
								/>
								{onlineUrlInvalid && (
									<p className="text-sm text-secondary">{m.event_online_url_invalid()}</p>
								)}
							</div>
						</>
					)}
					<Button
						type="submit"
						size="sm"
						disabled={isPending || !draftName.trim() || onlineUrlInvalid}
					>
						{m.event_save()}
					</Button>
				</form>
			</DialogContent>
		</Dialog>
	);
};
