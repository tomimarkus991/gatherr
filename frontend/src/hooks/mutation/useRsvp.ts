import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { components } from "../../api/types.gen";
import { GatherrApiClient } from "../../lib/axios";

type RsvpDto = components["schemas"]["RsvpDto"];

interface RsvpInput {
	shortId: string;
	rsvp: RsvpDto["rsvp"];
}

const mutationFn = async ({ shortId, rsvp }: RsvpInput): Promise<void> => {
	const body: RsvpDto = { rsvp };
	await GatherrApiClient.put(`/events/${shortId}/rsvp`, body);
};

/** Going / Can't go once the organiser confirmed a time (issue #153). */
export const useRsvp = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn,
		onSuccess: (_, { shortId }) => {
			queryClient.invalidateQueries({ queryKey: ["events", shortId] });
			queryClient.invalidateQueries({ queryKey: ["/events/mine"] });
		},
	});
};
