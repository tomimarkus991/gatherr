package com.gatherr.backend.service;

import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.EventUser;
import com.gatherr.backend.model.User;
import com.gatherr.backend.repository.EventRepository;
import com.gatherr.backend.repository.EventUserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.List;

/**
 * Answer-deadline emails (issue #152). Safe to run any number of times:
 * <ul>
 *   <li>From 10:00 on the day before {@code answerBy} (event timezone), each participant other than
 *       the organiser who has joined but not answered gets one reminder; {@code reminded_at} marks it sent.</li>
 *   <li>Once {@code answerBy} has passed, the organiser gets one "answers are in" email;
 *       {@code deadline_summary_sent_at} marks it sent.</li>
 *   <li>Confirmed and deleted events get nothing.</li>
 * </ul>
 * A row is marked before its email goes out, so a failed send is logged and never retried.
 */
@Service
@RequiredArgsConstructor
public class AnswerDeadlineService {

    static final LocalTime REMINDER_TIME = LocalTime.of(10, 0);
    private static final Logger log = LoggerFactory.getLogger(AnswerDeadlineService.class);

    private final EventRepository eventRepository;
    private final EventUserRepository eventUserRepository;
    private final DeadlineMailService deadlineMailService;
    private final Clock clock;

    @Transactional
    public void sendDueEmails() {
        OffsetDateTime now = clock.instant().atOffset(ZoneOffset.UTC);
        for (Event event : eventRepository
                .findByAnswerByIsNotNullAndIsDeletedFalseAndConfirmedAtIsNullAndDeadlineSummarySentAtIsNull()) {
            ZonedDateTime local;
            try {
                local = now.atZoneSameInstant(ZoneId.of(event.getTimezone()));
            } catch (DateTimeException e) {
                log.warn("Skipping answer deadline for event {}: invalid timezone {}",
                        event.getShortId(), event.getTimezone());
                continue;
            }
            LocalDate today = local.toLocalDate();
            LocalDate answerBy = event.getAnswerBy();

            if (today.isAfter(answerBy)) {
                sendSummary(event, now);
            } else if (today.equals(answerBy.minusDays(1)) && !local.toLocalTime().isBefore(REMINDER_TIME)) {
                sendReminders(event, now);
            }
        }
    }

    private void sendReminders(Event event, OffsetDateTime now) {
        Long organiserId = event.getCreator().getId();
        List<EventUser> due = eventUserRepository.findByEventShortId(event.getShortId()).stream()
                .filter(row -> row.getRemindedAt() == null)
                .filter(row -> !row.getUser().getId().equals(organiserId))
                .filter(row -> !hasAnswered(row))
                .toList();
        if (due.isEmpty()) {
            return;
        }
        due.forEach(row -> row.setRemindedAt(now));
        eventUserRepository.saveAll(due);

        List<User> recipients = due.stream().map(EventUser::getUser).toList();
        deadlineMailService.sendReminders(event, recipients);
    }

    private void sendSummary(Event event, OffsetDateTime now) {
        List<EventUser> rows = eventUserRepository.findByEventShortId(event.getShortId());
        int answered = (int) rows.stream().filter(AnswerDeadlineService::hasAnswered).count();

        event.setDeadlineSummarySentAt(now);
        eventRepository.save(event);

        deadlineMailService.sendAnswersIn(event, answered, rows.size());
    }

    /** Same rule as {@code respondedCount} on the event response. */
    private static boolean hasAnswered(EventUser row) {
        return !row.getAvailable().isEmpty() || !row.getNotAvailable().isEmpty();
    }
}
