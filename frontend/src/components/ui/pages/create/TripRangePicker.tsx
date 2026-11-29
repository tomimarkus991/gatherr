import { eachDayOfInterval } from "date-fns";
import { XIcon } from "lucide-react";
import {
	formatRange,
	parseRangeKey,
	rangeKeysOfDays,
	rangeLength,
} from "../../../../lib/dateRange";
import { AIRLINES, CURRENCIES, DEFAULT_CURRENCY, parsePrice } from "../../../../lib/tripPrice";
import * as m from "../../../../paraglide/messages";
import { ComponentExplainer } from "../../ComponentExplainer";
import { Input } from "../../input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../select";
import { Calendar, dateFnsLocale } from "./calendar/Calendar";

/** One date option of a trip event: its range key plus optional details, as typed. */
export interface TripRange {
	key: string;
	label: string;
	link: string;
	/** Price per person as typed, "" for none; see {@link parsePrice}. Missing in older drafts. */
	price?: string;
	/** ISO code; EUR when unset. */
	currency?: string;
	/** One of {@link AIRLINES}, "" or unset for none. */
	airline?: string;
}

/** True when the option's price is empty or a valid price. */
export const isValidTripPrice = (range: TripRange) => parsePrice(range.price ?? "") !== null;

const NO_AIRLINE = "none";

/** True for an empty link or an http(s) URL with a host, like the backend's check. */
export const isValidTripLink = (link: string) => {
	const value = link.trim();
	if (!value) return true;
	try {
		const url = new URL(value);
		return (url.protocol === "http:" || url.protocol === "https:") && url.hostname !== "";
	} catch {
		return false;
	}
};

interface Props {
	ranges: TripRange[];
	setRanges: React.Dispatch<React.SetStateAction<TripRange[]>>;
}

/** Trip events (#148): tap days like the date calendar; each run of consecutive days is one option. */
export const TripRangePicker = ({ ranges, setRanges }: Props) => {
	const selected = ranges.flatMap(range => {
		const parsed = parseRangeKey(range.key);
		return parsed ? eachDayOfInterval(parsed) : [];
	});

	// Options are rebuilt from the picked days; one whose days are unchanged keeps its label and link.
	const setSelected: React.Dispatch<React.SetStateAction<Date[]>> = action => {
		const days = typeof action === "function" ? action(selected) : action;
		setRanges(prev =>
			rangeKeysOfDays(days).map(
				key => prev.find(range => range.key === key) ?? { key, label: "", link: "" },
			),
		);
	};

	const update = (
		key: string,
		field: "label" | "link" | "price" | "currency" | "airline",
		value: string,
	) =>
		setRanges(prev =>
			prev.map(range => (range.key === key ? { ...range, [field]: value } : range)),
		);

	return (
		<div className="mt-10" data-testid="trip-range-picker">
			<ComponentExplainer title={m.create_trip_title()} text={m.create_trip_text()} />
			<div className="mb-8 bg-canvas rounded-xl py-6 max-w-xs m-auto px-4">
				<Calendar selected={selected} setSelected={setSelected} />
			</div>

			{ranges.length > 0 && (
				<div className="mb-8">
					<p className="text-xl mb-3">{m.create_trip_ranges_title()}</p>
					<ul className="space-y-3">
						{ranges.map(range => {
							const text = formatRange(range.key, dateFnsLocale);
							const linkInvalid = !isValidTripLink(range.link);
							const priceInvalid = !isValidTripPrice(range);
							return (
								<li
									key={range.key}
									data-range={range.key}
									className="bg-canvas rounded-xl p-4 space-y-2"
								>
									<div className="flex flex-row items-center justify-between gap-3">
										<div>
											<p className="text-lg font-semibold">{text}</p>
											<p className="text-sm text-info">
												{m.create_trip_days({ count: rangeLength(range.key) })}
											</p>
										</div>
										<button
											type="button"
											aria-label={m.create_trip_remove_range({ range: text })}
											className="p-2 rounded-lg cursor-pointer text-info hover:text-content"
											onClick={() => setRanges(prev => prev.filter(r => r.key !== range.key))}
										>
											<XIcon className="size-5" />
										</button>
									</div>
									<Input
										value={range.label}
										maxLength={200}
										placeholder={m.create_trip_label_placeholder()}
										aria-label={m.create_trip_label_placeholder()}
										className="text-base px-4 py-2"
										onChange={e => update(range.key, "label", e.target.value)}
									/>
									<Input
										type="url"
										inputMode="url"
										value={range.link}
										maxLength={2000}
										placeholder={m.create_trip_link_placeholder()}
										aria-label={m.create_trip_link_placeholder()}
										aria-invalid={linkInvalid || undefined}
										className="text-base px-4 py-2"
										onChange={e => update(range.key, "link", e.target.value)}
									/>
									{linkInvalid && (
										<p className="text-sm text-secondary">{m.create_trip_link_invalid()}</p>
									)}
									<div className="flex flex-row gap-2">
										<Input
											inputMode="decimal"
											value={range.price ?? ""}
											maxLength={10}
											placeholder={m.create_trip_price_placeholder()}
											aria-label={m.create_trip_price_placeholder()}
											aria-invalid={priceInvalid || undefined}
											className="text-base px-4 py-2 min-w-0 flex-1"
											onChange={e => update(range.key, "price", e.target.value)}
										/>
										<Select
											value={range.currency || DEFAULT_CURRENCY}
											onValueChange={value => update(range.key, "currency", value)}
										>
											<SelectTrigger
												aria-label={m.create_trip_currency()}
												className="w-24 shrink-0"
											>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{CURRENCIES.map(currency => (
													<SelectItem key={currency} value={currency}>
														{currency}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
									{priceInvalid && (
										<p className="text-sm text-secondary">{m.create_trip_price_invalid()}</p>
									)}
									<Select
										value={range.airline || NO_AIRLINE}
										onValueChange={value =>
											update(range.key, "airline", value === NO_AIRLINE ? "" : value)
										}
									>
										<SelectTrigger aria-label={m.create_trip_airline()} className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value={NO_AIRLINE}>{m.create_trip_airline_none()}</SelectItem>
											{AIRLINES.map(airline => (
												<SelectItem key={airline} value={airline}>
													{airline === "Other" ? m.create_trip_airline_other() : airline}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</li>
							);
						})}
					</ul>
				</div>
			)}
		</div>
	);
};
