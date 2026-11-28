package com.gatherr.backend.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Runs the answer-deadline emails at the start of every hour; a failed run is logged and retried next hour. */
@Component
@RequiredArgsConstructor
public class AnswerDeadlineScheduler {

    private static final Logger log = LoggerFactory.getLogger(AnswerDeadlineScheduler.class);

    private final AnswerDeadlineService answerDeadlineService;

    @Scheduled(cron = "0 0 * * * *", zone = "UTC")
    public void runHourly() {
        try {
            answerDeadlineService.sendDueEmails();
        } catch (RuntimeException e) {
            log.error("Answer deadline job failed", e);
        }
    }
}
