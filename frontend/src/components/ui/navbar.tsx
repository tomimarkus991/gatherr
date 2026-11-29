import { Link } from "@tanstack/react-router";
import * as m from "../../paraglide/messages";
import { UserButton } from "./UserButton";

export const Navbar = () => {
	return (
		<nav className="text-white max-w-lg m-auto">
			{/*
			 * Fire and user button sit equally far from the wordmark. Phones spread the three evenly, as
			 * far apart as fits (the wordmark sits a little right of centre); wider screens centre it.
			 */}
			<div className="flex justify-between items-center sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-x-10 mt-8 mx-4 sm:mx-6.5">
				{/* Same target as the wordmark; hidden from assistive tech so home is announced once */}
				<Link to="/" aria-hidden tabIndex={-1} className="sm:justify-self-end">
					<img src="/fireplace.svg" alt="" className="h-14 sm:h-16" />
				</Link>
				<Link to="/" aria-label={m.navbar_home_link()}>
					<span className="font-viking text-4xl sm:text-5xl">Gatherr</span>
				</Link>
				<div className="sm:justify-self-start">
					<UserButton />
				</div>
			</div>
		</nav>
	);
};
