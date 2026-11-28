package com.gatherr.backend.service;

import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.User;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Answer-deadline emails (issue #152): a reminder to participants who have not answered, and an
 * "answers are in" summary to the organiser. Like {@link ConfirmationMailService}, a failed send is
 * logged per recipient and never thrown, and without an SMTP host sending is skipped and logged.
 */
@Service
public class DeadlineMailService {

    private static final Logger log = LoggerFactory.getLogger(DeadlineMailService.class);
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("EEEE, d MMMM uuuu", Locale.ENGLISH);

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String from;
    private final String frontendUrl;

    public DeadlineMailService(
            Optional<JavaMailSender> mailSender,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${app.mail.from:}") String from,
            @Value("${app.frontend.url}") String frontendUrl
    ) {
        this.mailSender = mailSender.orElse(null);
        this.mailHost = mailHost;
        this.from = from;
        this.frontendUrl = frontendUrl;
    }

    public void sendReminders(Event event, List<User> recipients) {
        if (mailDisabled(event, "reminder")) {
            return;
        }
        String subject = "Reminder: answer by " + DAY.format(event.getAnswerBy()) + " for " + event.getName();
        for (User recipient : recipients) {
            send(event, recipient, subject, reminderBody(recipient.getName(), event, link(event)), "reminder");
        }
    }

    public void sendAnswersIn(Event event, int answered, int participants) {
        if (mailDisabled(event, "answers-in")) {
            return;
        }
        User organiser = event.getCreator();
        String subject = "Answers are in for " + event.getName();
        send(event, organiser, subject, answersInBody(organiser.getName(), event, answered, participants, link(event)),
                "answers-in");
    }

    private boolean mailDisabled(Event event, String kind) {
        if (mailSender == null || mailHost == null || mailHost.isBlank()) {
            log.info("Mail is disabled (no SMTP host configured); skipping {} email for event {}",
                    kind, event.getShortId());
            return true;
        }
        return false;
    }

    private void send(Event event, User recipient, String subject, String body, String kind) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            if (from != null && !from.isBlank()) {
                helper.setFrom(from);
            }
            helper.setTo(recipient.getEmail());
            helper.setSubject(subject);
            helper.setText(body);
            mailSender.send(message);
        } catch (MessagingException | RuntimeException e) {
            log.error("Failed to send {} email for event {} to user {}",
                    kind, event.getShortId(), recipient.getId(), e);
        }
    }

    private String link(Event event) {
        return frontendUrl.replaceAll("/+$", "") + "/e/" + event.getShortId();
    }

    private static String reminderBody(String recipientName, Event event, String link) {
        return "Hi " + recipientName + ",\n\n"
                + event.getCreator().getName() + " asked everyone to answer \"" + event.getName() + "\" by "
                + DAY.format(event.getAnswerBy()) + ". You haven't marked your times yet.\n\n"
                + "Mark your times: " + link + "\n\n"
                + "Gatherr\n";
    }

    private static String answersInBody(String organiserName, Event event, int answered, int participants,
                                        String link) {
        return "Hi " + organiserName + ",\n\n"
                + "The answer deadline for \"" + event.getName() + "\" (" + DAY.format(event.getAnswerBy())
                + ") has passed. " + answered + " of " + participants + " answered.\n\n"
                + "See the results: " + link + "\n\n"
                + "Gatherr\n";
    }
}
