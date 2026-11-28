package com.gatherr.backend.dto;

import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.RangeDetail;
import com.gatherr.backend.model.enums.EventRound;
import com.gatherr.backend.model.enums.EventType;
import com.gatherr.backend.model.enums.Rsvp;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public record EventResponseDto(
        Long id,
        String name,
        String description,
        String shortId,
        Long creatorId,
        EventType type,
        List<String> times,
        int timeIncrement,
        String timezone,
        int respondedCount,
        int participantCount,
        OffsetDateTime confirmedAt,
        OffsetDateTime confirmedStart,
        OffsetDateTime confirmedEnd,
        EventRound round,
        LocalDate timeRoundDate,
        List<String> dateTimes,
        Map<String, RangeDetail> rangeDetails,
        LocalDate answerBy,
        String location,
        String onlineUrl,
        OffsetDateTime createdAt,
        /** The signed-in user's RSVP; set only in {@code GET /events/mine}. */
        Rsvp myRsvp
) {
    public static EventResponseDto from(Event event) {
        return from(event, null);
    }

    public static EventResponseDto from(Event event, Rsvp myRsvp) {
        int respondedCount = event.getEventUsers() == null ? 0 : (int) event.getEventUsers().stream()
                .filter(eu -> !eu.getAvailable().isEmpty() || !eu.getNotAvailable().isEmpty())
                .count();

        return new EventResponseDto(
                event.getId(),
                event.getName(),
                event.getDescription(),
                event.getShortId(),
                event.getCreator() != null ? event.getCreator().getId() : null,
                event.getType(),
                event.getTimes(),
                event.getTimeIncrement(),
                event.getTimezone(),
                respondedCount,
                event.getEventUsers() == null ? 0 : event.getEventUsers().size(),
                event.getConfirmedAt(),
                event.getConfirmedStart(),
                event.getConfirmedEnd(),
                event.getRound(),
                event.getTimeRoundDate(),
                event.getDateTimes(),
                event.getRangeDetails(),
                event.getAnswerBy(),
                event.getLocation(),
                event.getOnlineUrl(),
                event.getCreatedAt(),
                myRsvp
        );
    }
}