import { format } from "date-fns";
import { answerByDate } from "../../../../lib/answerBy";
import { Calendar } from "./calendar/Calendar";

interface Props {
	/** "yyyy-MM-dd", or "" without a deadline. */
	value: string;
	onChange: (value: string) => void;
	/** Earliest day that can be picked, "yyyy-MM-dd". */
	min: string;
	/** Id of the element that names the picker. */
	labelledBy: string;
}

/** The answer-by deadline on the date calendar: tap a day to set it, tap it again to remove it. */
export const AnswerByPicker = ({ value, onChange, min, labelledBy }: Props) => (
	<fieldset
		data-testid="answer-by-picker"
		aria-labelledby={labelledBy}
		className="bg-canvas rounded-xl py-6 px-4 w-full max-w-xs m-auto"
	>
		<Calendar
			selected={value ? [answerByDate(value)] : []}
			minDate={answerByDate(min)}
			onDateClick={date => {
				const picked = format(date, "yyyy-MM-dd");
				onChange(picked === value ? "" : picked);
			}}
		/>
	</fieldset>
);
