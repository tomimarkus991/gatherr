import { MapPinIcon, VideoIcon } from "lucide-react";
import { mapsSearchUrl } from "../../../../lib/eventPlace";
import { m } from "../../../../paraglide/messages";
import { buttonVariants } from "../../button";

interface Props {
	location?: string | null;
	onlineUrl?: string | null;
}

/** Where the event happens: the location with an "Open in Maps" link, and a "Join" button for the online link. */
export const EventPlace = ({ location, onlineUrl }: Props) => {
	if (!location && !onlineUrl) return null;
	return (
		<div data-testid="event-place" className="flex flex-col gap-3 mb-3">
			{location && (
				<div className="flex flex-row items-start gap-2">
					<MapPinIcon className="size-5 shrink-0 mt-0.5 text-primary" aria-hidden />
					<div className="min-w-0">
						<p data-testid="event-location" className="break-words">
							{location}
						</p>
						<a
							href={mapsSearchUrl(location)}
							target="_blank"
							rel="noopener noreferrer"
							className="text-sm text-primary underline underline-offset-2"
						>
							{m.event_open_in_maps()}
						</a>
					</div>
				</div>
			)}
			{onlineUrl && (
				<a
					href={onlineUrl}
					target="_blank"
					rel="noopener noreferrer"
					className={buttonVariants({ variant: "gray", size: "xs", className: "self-start" })}
				>
					<VideoIcon className="size-4 mr-2" aria-hidden />
					{m.event_join()}
				</a>
			)}
		</div>
	);
};
