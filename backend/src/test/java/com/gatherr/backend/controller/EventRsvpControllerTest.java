package com.gatherr.backend.controller;

import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.EventUser;
import com.gatherr.backend.model.User;
import com.gatherr.backend.model.enums.EventType;
import com.gatherr.backend.model.enums.Rsvp;
import com.gatherr.backend.repository.EventRepository;
import com.gatherr.backend.repository.EventUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class EventRsvpControllerTest {

    private static final String SHORT_ID = "happy-blue-fox-123456";
    private static final String PATH = "/events/" + SHORT_ID + "/rsvp";

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EventRepository eventRepository;

    @MockBean
    private EventUserRepository eventUserRepository;

    private Event event;
    private EventUser answer;

    @BeforeEach
    void setUp() {
        User organiser = User.builder().id(1L).name("Olivia Organiser").email("olivia@example.com").build();
        User participant = User.builder().id(2L).name("Pat Participant").email("pat@example.com").build();
        event = Event.builder()
                .id(10L)
                .name("Team lunch")
                .shortId(SHORT_ID)
                .creator(organiser)
                .type(EventType.SPECIFIC_DATES_AND_TIMES)
                .times(List.of("0900-31032026"))
                .timeIncrement(30)
                .timezone("Europe/Tallinn")
                .eventUsers(new ArrayList<>())
                .build();
        answer = EventUser.builder().event(event).user(participant)
                .available(List.of()).notAvailable(List.of()).build();
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        when(eventUserRepository.findByEventShortIdAndUserId(SHORT_ID, 2L)).thenReturn(Optional.of(answer));
    }

    private static String body(String rsvp) {
        return "{\"rsvp\":\"" + rsvp + "\"}";
    }

    @Test
    void returns401_withoutJwt() throws Exception {
        mockMvc.perform(put(PATH).contentType(MediaType.APPLICATION_JSON).content(body("GOING")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void returns409_beforeTheEventIsConfirmed() throws Exception {
        mockMvc.perform(put(PATH)
                        .with(jwt().jwt(b -> b.subject("2")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("GOING")))
                .andExpect(status().isConflict());

        verify(eventUserRepository, never()).save(any());
    }

    @Test
    void returns200_andStoresTheAnswer_onceConfirmed() throws Exception {
        event.setConfirmedStart(OffsetDateTime.parse("2026-03-31T09:00:00+03:00"));

        mockMvc.perform(put(PATH)
                        .with(jwt().jwt(b -> b.subject("2")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("NOT_GOING")))
                .andExpect(status().isOk());

        assertThat(answer.getRsvp()).isEqualTo(Rsvp.NOT_GOING);
        verify(eventUserRepository).save(answer);
    }
}
