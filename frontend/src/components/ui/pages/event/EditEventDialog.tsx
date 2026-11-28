import { type FormEvent, useEffect, useId, useState } from "react";
import { useUpdateEvent } from "../../../../hooks/mutation/useUpdateEvent";
import { todayIn } from "../../../../lib/answerBy";
import { m } from "../../../../paraglide/messages";
import { Button } from "../../button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../dialog";
import { Input } from "../../input";
import { Label } from "../../label";
import { Textarea } from "../../textarea";

interface Props {
	shortId: string;
	name: string;
	description: string;
	/** "yyyy-MM-dd", unset without a deadline. */
	answerBy?: string;
	timezone: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export const EditEventDialog = ({
	shortId,
	name,
	description,
	answerBy,
	timezone,
	open,
	onOpenChange,
}: Props) => {
	const { mutate: updateEvent, isPending } = useUpdateEvent();
	const nameId = useId();
	const descriptionId = useId();
	const answerById = useId();
	const [draftName, setDraftName] = useState(name);
	const [draftDescription, setDraftDescription] = useState(description);
	const [draftAnswerBy, setDraftAnswerBy] = useState(answerBy ?? "");
	// Today or later; a deadline that has already passed can be kept as it is.
	const today = todayIn(timezone);
	const minAnswerBy = answerBy && answerBy < today ? answerBy : today;

	// Prefill with the current values every time the dialog opens.
	useEffect(() => {
		if (open) {
			setDraftName(name);
			setDraftDescription(description);
			setDraftAnswerBy(answerBy ?? "");
		}
	}, [open, name, description, answerBy]);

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
				},
			},
			{ onSuccess: () => onOpenChange(false) },
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className="w-[calc(100%-2rem)] max-w-md"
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
						<Label htmlFor={answerById}>{m.create_answer_by_label()}</Label>
						<Input
							id={answerById}
							type="date"
							min={minAnswerBy}
							value={draftAnswerBy}
							onChange={e => setDraftAnswerBy(e.target.value)}
						/>
					</div>
					<Button type="submit" size="sm" disabled={isPending || !draftName.trim()}>
						{m.event_save()}
					</Button>
				</form>
			</DialogContent>
		</Dialog>
	);
};
