package com.gatherr.backend.service;

import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.EventUser;
import com.gatherr.backend.model.User;
import com.gatherr.backend.model.enums.EventType;
import com.gatherr.backend.repository.EventRepository;
import com.gatherr.backend.repository.EventUserRepository;
import com.gatherr.backend.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatcher;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

/** Runs the job against real repositories (H2) so "only once" is checked through the stored markers. */
@DataJpaTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        // H2 has no jsonb; alias it so the event tables can be created
        "spring.datasource.url=jdbc:h2:mem:deadline;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;"
                + "INIT=CREATE DOMAIN IF NOT EXISTS JSONB AS JSON"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class AnswerDeadlineServiceTest {

    private static final ZoneId TALLINN = ZoneId.of("Europe/Tallinn");
    private static final LocalDate ANSWER_BY = LocalDate.of(2026, 12, 5);

    @Autowired private EventRepository eventRepository;
    @Autowired private EventUserRepository eventUserRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private EntityManager entityManager;

    private final DeadlineMailService mailService = mock(DeadlineMailService.class);

    private final MutableClock clock = new MutableClock();
    private AnswerDeadlineService service;

    private User organiser;
    private User answered;
    private User silent;
    private Event event;

    @BeforeEach
    void setUp() {
        service = new AnswerDeadlineService(eventRepository, eventUserRepository, mailService, clock);

        organiser = user("Olivia", "olivia@example.com");
        answered = user("Ann", "ann@example.com");
        silent = user("Sam", "sam@example.com");
        event = eventRepository.save(Event.builder()
                .name("Team lunch")
                .shortId("happy-blue-fox-123456")
                .creator(organiser)
                .type(EventType.SPECIFIC_DATES)
                .times(List.of("05122026", "06122026"))
                .timezone("Europe/Tallinn")
                .answerBy(ANSWER_BY)
                .build());
        join(organiser, List.of());
        join(answered, List.of("05122026"));
        join(silent, List.of());
        flush();
    }

    @Test
    void beforeTenOnTheDayBefore_nothingIsSent() {
        at(LocalDate.of(2026, 12, 4), 9, 59);

        service.sendDueEmails();

        verifyNoInteractions(mailService);
    }

    @Test
    void atTenOnTheDayBefore_onlyUnansweredNonOrganisersGetOneReminder_evenWhenRerun() {
        at(LocalDate.of(2026, 12, 4), 10, 0);

        service.sendDueEmails();
        flush();
        at(LocalDate.of(2026, 12, 4), 11, 0);
        service.sendDueEmails();
        at(LocalDate.of(2026, 12, 5), 10, 0);
        service.sendDueEmails();

        verify(mailService, times(1)).sendReminders(any(Event.class), argThat(remindsOnly(silent)));
        verify(mailService, never()).sendAnswersIn(any(), anyInt(), anyInt());
        EventUser silentRow = eventUserRepository.findByEventShortIdAndUserId(event.getShortId(), silent.getId())
                .orElseThrow();
        assertThat(silentRow.getRemindedAt()).isNotNull();
    }

    @Test
    void tenOClockIsInTheEventTimezone() {
        // 09:00 UTC is 11:00 in Tallinn (UTC+2 in December): due. 07:59 UTC is 09:59 there: not yet.
        clock.set(Instant.parse("2026-12-04T07:59:00Z"));
        service.sendDueEmails();
        verifyNoInteractions(mailService);

        clock.set(Instant.parse("2026-12-04T08:00:00Z"));
        service.sendDueEmails();
        verify(mailService).sendReminders(any(Event.class), argThat(remindsOnly(silent)));
    }

    @Test
    void afterTheDeadline_organiserGetsOneSummary_andNoReminders() {
        at(LocalDate.of(2026, 12, 6), 0, 0);

        service.sendDueEmails();
        flush();
        at(LocalDate.of(2026, 12, 6), 1, 0);
        service.sendDueEmails();

        verify(mailService, times(1)).sendAnswersIn(any(Event.class), eq(1), eq(3));
        verify(mailService, never()).sendReminders(any(), any());
        assertThat(eventRepository.findById(event.getId()).orElseThrow().getDeadlineSummarySentAt()).isNotNull();
    }

    @Test
    void onTheDeadlineDay_noSummaryYet() {
        at(ANSWER_BY, 23, 59);

        service.sendDueEmails();

        verify(mailService, never()).sendAnswersIn(any(), anyInt(), anyInt());
    }

    @Test
    void confirmedEvent_getsNothing() {
        event.setConfirmedAt(OffsetDateTime.now(ZoneOffset.UTC));
        eventRepository.save(event);
        flush();

        at(LocalDate.of(2026, 12, 4), 10, 0);
        service.sendDueEmails();
        at(LocalDate.of(2026, 12, 6), 10, 0);
        service.sendDueEmails();

        verifyNoInteractions(mailService);
    }

    @Test
    void deletedEvent_getsNothing() {
        event.setDeleted(true);
        eventRepository.save(event);
        flush();

        at(LocalDate.of(2026, 12, 6), 10, 0);
        service.sendDueEmails();

        verifyNoInteractions(mailService);
    }

    @Test
    void eventWithoutDeadline_getsNothing() {
        event.setAnswerBy(null);
        eventRepository.save(event);
        flush();

        at(LocalDate.of(2026, 12, 6), 10, 0);
        service.sendDueEmails();

        verifyNoInteractions(mailService);
    }

    private static ArgumentMatcher<List<User>> remindsOnly(User user) {
        return recipients -> recipients.size() == 1 && recipients.get(0).getId().equals(user.getId());
    }

    private void at(LocalDate date, int hour, int minute) {
        clock.set(ZonedDateTime.of(date.atTime(hour, minute), TALLINN).toInstant());
    }

    private void flush() {
        entityManager.flush();
        entityManager.clear();
    }

    private User user(String name, String email) {
        return userRepository.save(User.builder().name(name).email(email).timezone("UTC").build());
    }

    private void join(User user, List<String> available) {
        eventUserRepository.save(EventUser.builder()
                .event(event)
                .user(user)
                .available(new ArrayList<>(available))
                .notAvailable(new ArrayList<>())
                .build());
    }

    private static final class MutableClock extends Clock {
        private Instant instant = Instant.EPOCH;

        void set(Instant instant) {
            this.instant = instant;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return Clock.fixed(instant, zone);
        }

        @Override
        public Instant instant() {
            return instant;
        }
    }
}
