package com.gatherr.backend.service;

import com.gatherr.backend.dto.CreateEventDto;
import com.gatherr.backend.dto.EventResponseDto;
import com.gatherr.backend.dto.UpdateEventDto;
import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.User;
import com.gatherr.backend.model.enums.EventType;
import com.gatherr.backend.repository.EventRepository;
import com.gatherr.backend.repository.EventUserRepository;
import com.gatherr.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EventServiceAnswerByTest {

    private static final String SHORT_ID = "happy-blue-fox-123456";
    // 23:30 UTC on 4 Dec is already 01:30 on 5 Dec in Tallinn
    private static final Instant NOW = Instant.parse("2026-12-04T23:30:00Z");
    private static final LocalDate TALLINN_TODAY = LocalDate.of(2026, 12, 5);

    @Mock private EventRepository eventRepository;
    @Mock private EventUserRepository eventUserRepository;
    @Mock private UserRepository userRepository;

    private EventService eventService;
    private User organiser;
    private Event event;

    @BeforeEach
    void setUp() {
        eventService = new EventService(eventRepository, eventUserRepository, userRepository,
                null, null, Clock.fixed(NOW, ZoneOffset.UTC));
        organiser = User.builder().id(1L).name("Olivia").email("olivia@example.com").build();
        event = Event.builder()
                .id(10L)
                .name("Team lunch")
                .shortId(SHORT_ID)
                .creator(organiser)
                .type(EventType.SPECIFIC_DATES)
                .times(List.of("10122026"))
                .timezone("Europe/Tallinn")
                .eventUsers(new ArrayList<>())
                .build();
    }

    private CreateEventDto createDto(LocalDate answerBy) {
        CreateEventDto dto = new CreateEventDto();
        dto.setName("Team lunch");
        dto.setType(EventType.SPECIFIC_DATES);
        dto.setTimes(List.of("10122026"));
        dto.setTimezone("Europe/Tallinn");
        dto.setTimeIncrement(30);
        dto.setAnswerBy(answerBy);
        return dto;
    }

    @Test
    void create_todayInTheEventTimezone_isAccepted() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(organiser));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        EventResponseDto response = eventService.createEvent(1L, createDto(TALLINN_TODAY));

        assertThat(response.answerBy()).isEqualTo(TALLINN_TODAY);
    }

    @Test
    void create_yesterdayInTheEventTimezone_is400() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(organiser));
        assertThatThrownBy(() -> eventService.createEvent(1L, createDto(TALLINN_TODAY.minusDays(1))))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("400");
        verify(eventRepository, never()).save(any());
    }

    @Test
    void create_withoutDeadline_staysNull() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(organiser));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThat(eventService.createEvent(1L, createDto(null)).answerBy()).isNull();
    }

    @Test
    void update_setsAFutureDeadline() {
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        EventResponseDto response = eventService.updateEvent(1L, SHORT_ID,
                new UpdateEventDto(null, null, TALLINN_TODAY.plusDays(2), null, null, null));

        assertThat(response.answerBy()).isEqualTo(TALLINN_TODAY.plusDays(2));
    }

    @Test
    void update_pastDeadline_is400() {
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));

        assertThatThrownBy(() -> eventService.updateEvent(1L, SHORT_ID,
                new UpdateEventDto(null, null, TALLINN_TODAY.minusDays(1), null, null, null)))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("400");
        verify(eventRepository, never()).save(any());
    }

    @Test
    void update_keepingAPassedDeadline_isAllowed() {
        event.setAnswerBy(TALLINN_TODAY.minusDays(3));
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        EventResponseDto response = eventService.updateEvent(1L, SHORT_ID,
                new UpdateEventDto("New name", null, TALLINN_TODAY.minusDays(3), null, null, null));

        assertThat(response.name()).isEqualTo("New name");
        assertThat(response.answerBy()).isEqualTo(TALLINN_TODAY.minusDays(3));
    }

    @Test
    void update_clearAnswerBy_removesIt() {
        event.setAnswerBy(TALLINN_TODAY.plusDays(1));
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        EventResponseDto response = eventService.updateEvent(1L, SHORT_ID,
                new UpdateEventDto(null, null, null, true, null, null));

        assertThat(response.answerBy()).isNull();
    }

    @Test
    void update_withoutDeadlineFields_leavesItAlone() {
        event.setAnswerBy(TALLINN_TODAY.plusDays(1));
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        EventResponseDto response = eventService.updateEvent(1L, SHORT_ID, new UpdateEventDto("x", null, null, null, null, null));

        assertThat(response.answerBy()).isEqualTo(TALLINN_TODAY.plusDays(1));
    }
}
