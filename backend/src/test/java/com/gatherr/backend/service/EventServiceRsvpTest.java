package com.gatherr.backend.service;

import com.gatherr.backend.dto.ConfirmEventDto;
import com.gatherr.backend.dto.RsvpDto;
import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.EventUser;
import com.gatherr.backend.model.User;
import com.gatherr.backend.model.enums.EventType;
import com.gatherr.backend.model.enums.Rsvp;
import com.gatherr.backend.repository.EventRepository;
import com.gatherr.backend.repository.EventUserRepository;
import com.gatherr.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Final RSVP after a time is confirmed (issue #153). */
@ExtendWith(MockitoExtension.class)
class EventServiceRsvpTest {

    private static final String SHORT_ID = "happy-blue-fox-123456";
    private static final Instant NOW = Instant.parse("2026-11-27T12:00:00Z");

    @Mock
    private EventRepository eventRepository;
    @Mock
    private EventUserRepository eventUserRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ConfirmationMailService confirmationMailService;

    private EventService eventService;
    private User organiser;
    private User yes;
    private User no;
    private Event event;

    @BeforeEach
    void setUp() {
        eventService = new EventService(eventRepository, eventUserRepository, userRepository,
                confirmationMailService, null, Clock.fixed(NOW, ZoneOffset.UTC));
        organiser = User.builder().id(1L).name("Olivia Organiser").email("olivia@example.com").build();
        yes = User.builder().id(2L).name("Yara Yes").email("yara@example.com").build();
        no = User.builder().id(3L).name("Nico No").email("nico@example.com").build();
        event = Event.builder()
                .id(10L)
                .name("Team lunch")
                .shortId(SHORT_ID)
                .creator(organiser)
                .type(EventType.SPECIFIC_DATES_AND_TIMES)
                .times(List.of("0900-31032026", "0930-31032026"))
                .timeIncrement(30)
                .timezone("Europe/Tallinn")
                .eventUsers(new ArrayList<>())
                .build();
    }

    private EventUser row(User user, List<String> available) {
        return EventUser.builder().event(event).user(user)
                .available(available).notAvailable(List.of()).build();
    }

    @SuppressWarnings("unchecked")
    private Map<String, Rsvp> confirm(String slot, List<EventUser> rows) {
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));
        when(eventUserRepository.findByEventShortId(SHORT_ID)).thenReturn(rows);

        eventService.confirmEvent(1L, SHORT_ID, new ConfirmEventDto(slot));

        ArgumentCaptor<List<EventUser>> saved = ArgumentCaptor.forClass(List.class);
        verify(eventUserRepository, atLeastOnce()).saveAll(saved.capture());
        Map<String, Rsvp> byName = new java.util.HashMap<>();
        for (EventUser eu : saved.getValue()) {
            byName.put(eu.getUser().getName(), eu.getRsvp());
        }
        return byName;
    }

    @Test
    void confirm_startsYesVotersAsGoing_andEveryoneElseWithNoAnswer() {
        Map<String, Rsvp> rsvps = confirm("0900-31032026", List.of(
                row(organiser, List.of()),
                row(yes, List.of("0900-31032026")),
                row(no, List.of("0930-31032026"))));

        assertThat(rsvps.get("Olivia Organiser")).isNull();
        assertThat(rsvps.get("Yara Yes")).isEqualTo(Rsvp.GOING);
        assertThat(rsvps.get("Nico No")).isNull();
    }

    @Test
    void tripConfirm_startsRangeVotersAsGoing() {
        event.setType(EventType.DATE_RANGES);
        event.setTimes(List.of("01122026-03122026", "10122026-12122026"));

        Map<String, Rsvp> rsvps = confirm("01122026-03122026", List.of(
                row(yes, List.of("01122026-03122026")),
                row(no, List.of("10122026-12122026"))));

        assertThat(rsvps.get("Yara Yes")).isEqualTo(Rsvp.GOING);
        assertThat(rsvps.get("Nico No")).isNull();
    }

    @Test
    void reconfirm_resetsEveryAnswerToTheNewDefault() {
        EventUser yesRow = row(yes, List.of("0900-31032026"));
        yesRow.setRsvp(Rsvp.NOT_GOING);
        EventUser noRow = row(no, List.of("0930-31032026"));
        noRow.setRsvp(Rsvp.GOING);
        event.setConfirmedStart(OffsetDateTime.parse("2026-03-31T09:30:00+03:00"));

        Map<String, Rsvp> rsvps = confirm("0900-31032026", List.of(yesRow, noRow));

        assertThat(rsvps.get("Yara Yes")).isEqualTo(Rsvp.GOING);
        assertThat(rsvps.get("Nico No")).isNull();
    }

    @Test
    void rsvp_updatesTheParticipantsAnswer_andCanChangeIt() {
        event.setConfirmedStart(OffsetDateTime.parse("2026-03-31T09:00:00+03:00"));
        EventUser yesRow = row(yes, List.of("0900-31032026"));
        yesRow.setRsvp(Rsvp.GOING);
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventUserRepository.findByEventShortIdAndUserId(SHORT_ID, 2L)).thenReturn(Optional.of(yesRow));

        eventService.rsvp(2L, SHORT_ID, new RsvpDto(Rsvp.NOT_GOING));
        assertThat(yesRow.getRsvp()).isEqualTo(Rsvp.NOT_GOING);

        eventService.rsvp(2L, SHORT_ID, new RsvpDto(Rsvp.GOING));
        assertThat(yesRow.getRsvp()).isEqualTo(Rsvp.GOING);
        verify(eventUserRepository, times(2)).save(yesRow);
    }

    @Test
    void rsvp_fromSignedInNonParticipant_addsThemWithEmptyAnswers() {
        event.setConfirmedStart(OffsetDateTime.parse("2026-03-31T09:00:00+03:00"));
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventUserRepository.findByEventShortIdAndUserId(SHORT_ID, 3L)).thenReturn(Optional.empty());
        when(userRepository.findById(3L)).thenReturn(Optional.of(no));

        eventService.rsvp(3L, SHORT_ID, new RsvpDto(Rsvp.GOING));

        ArgumentCaptor<EventUser> saved = ArgumentCaptor.forClass(EventUser.class);
        verify(eventUserRepository).save(saved.capture());
        assertThat(saved.getValue().getUser()).isEqualTo(no);
        assertThat(saved.getValue().getRsvp()).isEqualTo(Rsvp.GOING);
        assertThat(saved.getValue().getAvailable()).isEmpty();
        assertThat(saved.getValue().getNotAvailable()).isEmpty();
    }

    @Test
    void rsvp_beforeConfirm_gets409_andStoresNothing() {
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));

        assertThatThrownBy(() -> eventService.rsvp(2L, SHORT_ID, new RsvpDto(Rsvp.GOING)))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("409");

        verify(eventUserRepository, never()).save(any());
    }

    @Test
    void myEvents_carryTheUsersRsvp() {
        event.setConfirmedStart(OffsetDateTime.parse("2026-03-31T09:00:00+03:00"));
        EventUser yesRow = row(yes, List.of("0900-31032026"));
        yesRow.setRsvp(Rsvp.GOING);
        when(eventUserRepository.findByUserIdAndEvent_IsDeletedFalse(2L)).thenReturn(List.of(yesRow));

        assertThat(eventService.getMyEvents(2L)).singleElement()
                .satisfies(dto -> assertThat(dto.myRsvp()).isEqualTo(Rsvp.GOING));
    }
}
