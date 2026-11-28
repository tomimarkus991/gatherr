package com.gatherr.backend.service;

import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.User;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class DeadlineMailServiceTest {

    private static final String FROM = "Gatherr <noreply@gatherr.alber.ee>";

    @Mock
    private JavaMailSender mailSender;

    private User organiser;
    private User sam;
    private User ann;
    private Event event;

    @BeforeEach
    void setUp() {
        organiser = User.builder().id(1L).name("Olivia Organiser").email("olivia@example.com").build();
        sam = User.builder().id(2L).name("Sam").email("sam@example.com").build();
        ann = User.builder().id(3L).name("Ann").email("ann@example.com").build();
        event = Event.builder()
                .id(10L)
                .name("Team lunch")
                .shortId("happy-blue-fox-123456")
                .creator(organiser)
                .timezone("Europe/Tallinn")
                .answerBy(LocalDate.of(2026, 12, 5))
                .build();
    }

    private DeadlineMailService serviceWithSender() {
        lenient().when(mailSender.createMimeMessage())
                .thenAnswer(inv -> new MimeMessage(Session.getInstance(new Properties())));
        return new DeadlineMailService(Optional.of(mailSender), "smtp.example.com", FROM, "https://gatherr.alber.ee/");
    }

    @Test
    void reminder_goesToEachRecipient_withDeadlineAndEventLink() throws Exception {
        serviceWithSender().sendReminders(event, List.of(sam, ann));

        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, times(2)).send(captor.capture());
        MimeMessage message = captor.getAllValues().get(0);
        message.saveChanges();

        assertThat(((InternetAddress) message.getAllRecipients()[0]).getAddress()).isEqualTo("sam@example.com");
        assertThat(((InternetAddress) captor.getAllValues().get(1).getAllRecipients()[0]).getAddress())
                .isEqualTo("ann@example.com");
        assertThat(((InternetAddress) message.getFrom()[0]).getAddress()).isEqualTo("noreply@gatherr.alber.ee");
        assertThat(message.getSubject()).contains("Team lunch").contains("Saturday, 5 December 2026");
        assertThat((String) message.getContent())
                .contains("Hi Sam")
                .contains("Saturday, 5 December 2026")
                .contains("https://gatherr.alber.ee/e/happy-blue-fox-123456");
    }

    @Test
    void answersIn_goesToTheOrganiser_withCountAndLink() throws Exception {
        serviceWithSender().sendAnswersIn(event, 3, 5);

        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(captor.capture());
        MimeMessage message = captor.getValue();
        message.saveChanges();

        assertThat(((InternetAddress) message.getAllRecipients()[0]).getAddress()).isEqualTo("olivia@example.com");
        assertThat(message.getSubject()).isEqualTo("Answers are in for Team lunch");
        assertThat((String) message.getContent())
                .contains("3 of 5 answered")
                .contains("https://gatherr.alber.ee/e/happy-blue-fox-123456");
    }

    @Test
    void sendFailure_isLogged_andOtherRecipientsStillGetMail(CapturedOutput output) {
        DeadlineMailService service = serviceWithSender();
        doThrow(new MailSendException("SMTP down")).doNothing().when(mailSender).send(any(MimeMessage.class));

        assertThatCode(() -> service.sendReminders(event, List.of(sam, ann))).doesNotThrowAnyException();

        verify(mailSender, times(2)).send(any(MimeMessage.class));
        assertThat(output).contains("Failed to send reminder email").contains("happy-blue-fox-123456");
    }

    @Test
    void noSmtpHost_skipsAndLogs(CapturedOutput output) {
        DeadlineMailService service = new DeadlineMailService(Optional.of(mailSender), "", FROM, "http://x");

        service.sendReminders(event, List.of(sam));
        service.sendAnswersIn(event, 1, 2);

        verifyNoInteractions(mailSender);
        assertThat(output).contains("Mail is disabled");
    }
}
