import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { ScrollFadeIn } from "../components/animations/ScrollFadeIn";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Navbar } from "../components/ui/navbar";
import { FlameBackground, HomeHero } from "../components/ui/pages/home/HomeHero";
import { MyEvents } from "../components/ui/pages/home/MyEvents";
import { TotalEventsCount } from "../components/ui/pages/home/TotalEventsCount";
import { useGetMyEvents } from "../hooks/query/useGetMyEvents";
import { cn } from "../lib/utils";
import type { EventType } from "../mocks/types";
import { m } from "../paraglide/messages";

export const Route = createFileRoute("/")({ component: App });

function App() {
	// Kept here, not in the card: the card moves into the flame once events load, and a typed name must survive that
	const [name, setName] = useState("");
	const { data: myEvents, isLoading } = useGetMyEvents();
	const hasEvents = !!myEvents?.length;
	// Without events (or while they load) the hero shows instead of the event list
	const showHero = !hasEvents || isLoading;

	return (
		<main>
			<div className="mb-4">
				{showHero ? (
					<HomeHero>
						<Navbar />
					</HomeHero>
				) : (
					<FlameBackground className="pb-4">
						<div className="m-auto max-w-md">
							<Navbar />
							{/* Starting a new event comes first; the list of existing ones follows */}
							<CreateEventCard name={name} onNameChange={setName} />
							<MyEvents />
						</div>
					</FlameBackground>
				)}
				<div className="m-auto max-w-md">
					{showHero && <CreateEventCard name={name} onNameChange={setName} />}
					<ScrollFadeIn from="right">
						<TotalEventsCount variant="celebrate" />
					</ScrollFadeIn>
				</div>
			</div>
			<footer className="flex flex-row justify-center gap-6 pb-8">
				<Link to="/privacy" className="text-info text-sm underline">
					{m.footer_privacy()}
				</Link>
				<Link to="/terms" className="text-info text-sm underline">
					{m.footer_terms()}
				</Link>
			</footer>
		</main>
	);
}

/** Name a new event and continue to the create page. */
/** Example names above the create input; a few also open the create page on a fitting type. */
const PRESETS: { label: () => string; type?: EventType }[] = [
	{ label: m.home_preset_game_night },
	{ label: m.home_preset_running },
	{ label: m.home_preset_gaming },
	{ label: m.home_preset_movie_night },
	{ label: m.home_preset_beach_volleyball, type: "SPECIFIC_DATES" },
	{ label: m.home_preset_dinner },
	{ label: m.home_preset_trip_rome, type: "DATE_RANGES" },
];

function CreateEventCard({
	name,
	onNameChange,
}: {
	name: string;
	onNameChange: (name: string) => void;
}) {
	const navigate = useNavigate();
	// A preset's type applies only while the name is still exactly that preset.
	const createEvent = () => {
		const type = PRESETS.find(preset => preset.label() === name)?.type;
		navigate({ to: "/create", search: { name, ...(type && { type }) } });
	};

	return (
		<ScrollFadeIn
			from="left"
			className="bg-canvas rounded-xl flex flex-col justify-center space-y-9 px-6 my-12 py-12 mx-4"
		>
			<img src="/fireplace.svg" alt="Fireplace" className="h-16" />
			<p className="text-3xl font-semibold text-center">{m.home_create_title()}</p>
			<div data-testid="create-presets" className="text-center text-sm text-info">
				<p className="mb-1">{m.home_presets_title()}</p>
				<p className="leading-relaxed">
					{PRESETS.map((preset, i) => (
						<Fragment key={preset.label()}>
							{i > 0 && (
								<span aria-hidden className="mx-0.5">
									{" "}
									·{" "}
								</span>
							)}
							<button
								type="button"
								className={cn(
									"cursor-pointer whitespace-nowrap hover:underline underline-offset-2",
									name === preset.label() && "text-primary",
								)}
								onClick={() => onNameChange(preset.label())}
							>
								{preset.label()}
							</button>
						</Fragment>
					))}
				</p>
			</div>
			<Input
				value={name}
				onChange={e => onNameChange(e.target.value)}
				placeholder={m.home_create_input_placeholder()}
				onKeyDown={e => {
					if (e.key === "Enter" && name.trim()) createEvent();
				}}
			/>
			<Button disabled={!name.trim()} onClick={createEvent}>
				{m.home_create_button()}
			</Button>
		</ScrollFadeIn>
	);
}
