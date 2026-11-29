import { useId, useState } from "react";
import { m } from "../../../../paraglide/messages";
import { Button } from "../../button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../dialog";
import { AnswerByPicker } from "./AnswerByPicker";

interface Props {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Earliest day that can be picked, "yyyy-MM-dd". */
	min: string;
	/** Creates the event; `answerBy` is "yyyy-MM-dd", or "" when skipped. */
	onCreate: (answerBy: string) => void;
}

/** Last step before an event is created: an optional answer-by deadline. Closing it creates nothing. */
export const AnswerByDialog = ({ open, onOpenChange, min, onCreate }: Props) => {
	const [answerBy, setAnswerBy] = useState("");
	const labelId = useId();

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className="w-[calc(100%-2rem)] max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto"
				showCloseButton
			>
				<DialogHeader>
					<DialogTitle className="font-medium text-2xl pr-6">
						{m.create_answer_by_dialog_title()}
					</DialogTitle>
					<DialogDescription className="text-info">
						{m.create_answer_by_dialog_text()}
					</DialogDescription>
				</DialogHeader>
				<p id={labelId} className="sr-only">
					{m.create_answer_by_label()}
				</p>
				<AnswerByPicker value={answerBy} onChange={setAnswerBy} min={min} labelledBy={labelId} />
				<div className="flex flex-col gap-3">
					<Button disabled={!answerBy} onClick={() => onCreate(answerBy)}>
						{m.create_event_button()}
					</Button>
					<Button variant="dark" size="sm" onClick={() => onCreate("")}>
						{m.create_answer_by_skip()}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
};
