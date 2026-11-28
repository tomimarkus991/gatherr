package com.gatherr.backend.dto;

import com.gatherr.backend.model.enums.Rsvp;
import jakarta.validation.constraints.NotNull;

/** Body of {@code PUT /events/{shortId}/rsvp}. */
public record RsvpDto(
        @NotNull Rsvp rsvp
) {}
