import { GoogleOAuthProvider } from "@react-oauth/google";
import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Scripts } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Toaster } from "react-hot-toast";
import { env } from "../env";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import TanStackQueryProvider from "../integrations/tanstack-query/root-provider";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "../lib/site";
import { getLocale } from "../paraglide/runtime";
import appCss from "../styles.css?url";

// Local dev has no Google client ID; loading Google's script without one errors on every page.
function GoogleProvider({ children }: { children: ReactNode }) {
	const clientId = env.VITE_GOOGLE_CLIENT_ID;
	return clientId ? (
		<GoogleOAuthProvider clientId={clientId}>{children}</GoogleOAuthProvider>
	) : (
		children
	);
}

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	beforeLoad: async () => {
		if (typeof document !== "undefined") {
			document.documentElement.setAttribute("lang", getLocale());
		}
	},

	notFoundComponent: () => {
		return <p>Not Found</p>;
	},

	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, maximum-scale=1",
			},
			{
				title: SITE_TITLE,
			},
			{
				name: "description",
				content: SITE_DESCRIPTION,
			},
			{
				property: "og:site_name",
				content: SITE_TITLE,
			},
			{
				property: "og:title",
				content: SITE_TITLE,
			},
			{
				property: "og:description",
				content: SITE_DESCRIPTION,
			},
			{
				property: "og:url",
				content: SITE_URL,
			},
			{
				property: "og:type",
				content: "website",
			},
			{
				property: "og:image",
				content: `${SITE_URL}/android-chrome-512x512.png`,
			},
			{
				name: "twitter:card",
				content: "summary",
			},
			{
				name: "twitter:title",
				content: SITE_TITLE,
			},
			{
				name: "twitter:description",
				content: SITE_DESCRIPTION,
			},
		],
		links: [
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	shellComponent: RootDocument,
});

function useMswReady(): boolean {
	"use no memo"; // opt out of React Compiler — async .then() chains in useEffect are not safe to memoize
	// In production or SSR: always ready
	const [ready, setReady] = useState(
		import.meta.env.VITE_ENABLE_MOCK !== "true" || typeof window === "undefined",
	);

	useEffect(() => {
		if (import.meta.env.VITE_ENABLE_MOCK !== "true") {
			// Unregister any leftover MSW service worker so it doesn't intercept real requests
			navigator.serviceWorker?.getRegistrations().then(registrations => {
				for (const r of registrations) r.unregister();
			});
			return;
		}
		import("../mocks/index").then(({ enableMocking }) =>
			enableMocking().then(() => setReady(true)),
		);
	}, []);

	return ready;
}

function RootDocument({ children }: { children: ReactNode }) {
	const mswReady = useMswReady();

	return (
		<html lang={getLocale()} suppressHydrationWarning>
			<head>
				<HeadContent />
			</head>
			<body className="font-main bg-surface text-content touch-manipulation">
				<TanStackQueryProvider>
					<GoogleProvider>
						{/* Under prefers-reduced-motion, entrances fade without sliding. */}
						<MotionConfig reducedMotion="user">{mswReady ? children : null}</MotionConfig>
					</GoogleProvider>
					<TanStackDevtools
						config={{ position: "bottom-right" }}
						plugins={[
							{
								name: "Tanstack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
							TanStackQueryDevtools,
						]}
					/>
				</TanStackQueryProvider>
				<Scripts />
				<Toaster
					position="top-center"
					toastOptions={{
						style: {
							background: "#1a1a1a",
							color: "#f5f5f5",
						},
					}}
				/>
			</body>
		</html>
	);
}
