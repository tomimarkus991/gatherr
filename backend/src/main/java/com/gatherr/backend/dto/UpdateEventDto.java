package com.gatherr.backend.dto;

import java.time.LocalDate;

/**
 * Null fields stay unchanged. {@code answerBy} sets the answer deadline (today or later in the
 * event timezone, unless it is the stored value); {@code clearAnswerBy} removes it.
 */
public record UpdateEventDto(
        String name,
        String description,
        LocalDate answerBy,
        Boolean clearAnswerBy
) {}
