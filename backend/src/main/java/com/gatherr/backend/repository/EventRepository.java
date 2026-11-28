package com.gatherr.backend.repository;

import com.gatherr.backend.model.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long> {
    boolean existsByShortId(String shortId);
    Optional<Event> findByShortIdAndIsDeletedFalse(String shortId);
    Optional<Event> findByShortId(String shortId);

    /** Events whose answer deadline still has reminders or the organiser summary to send (issue #152). */
    List<Event> findByAnswerByIsNotNullAndIsDeletedFalseAndConfirmedAtIsNullAndDeadlineSummarySentAtIsNull();
}
