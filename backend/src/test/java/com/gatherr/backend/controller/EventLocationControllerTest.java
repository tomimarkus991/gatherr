package com.gatherr.backend.controller;

import com.gatherr.backend.model.Event;
import com.gatherr.backend.model.User;
import com.gatherr.backend.model.enums.EventType;
import com.gatherr.backend.repository.EventRepository;
import com.gatherr.backend.repository.EventUserRepository;
import com.gatherr.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Event location and online link (issue #151): accepted on create and update, checked, returned. */
@SpringBootTest
@AutoConfigureMockMvc
class EventLocationControllerTest {

    private static final String SHORT_ID = "happy-blue-fox-123456";

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EventRepository eventRepository;
    @MockBean
    private EventUserRepository eventUserRepository;
    @MockBean
    private UserRepository userRepository;

    private User organiser;

    @BeforeEach
    void setUp() {
        organiser = User.builder().id(1L).name("Olivia").email("olivia@example.com").build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(organiser));
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private static String createBody(String location, String onlineUrl) {
        return """
                {"name":"Picnic","type":"SPECIFIC_DATES","timezone":"Europe/Tallinn","timeIncrement":30,
                 "times":["01122026"],"location":%s,"onlineUrl":%s}
                """.formatted(json(location), json(onlineUrl));
    }

    private static String json(String value) {
        return value == null ? "null" : "\"" + value + "\"";
    }

    private Event existingEvent() {
        Event event = Event.builder()
                .id(10L).name("Picnic").shortId(SHORT_ID).creator(organiser)
                .type(EventType.SPECIFIC_DATES).times(List.of("01122026")).timezone("Europe/Tallinn")
                .location("Old place").onlineUrl("https://meet.google.com/old")
                .build();
        when(eventRepository.findByShortIdAndIsDeletedFalse(SHORT_ID)).thenReturn(Optional.of(event));
        return event;
    }

    @Test
    void create_withLocationAndOnlineLink_returnsAndStoresBoth() throws Exception {
        mockMvc.perform(post("/events")
                        .with(jwt().jwt(b -> b.subject("1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody("  Kadriorg park, by the pond ", "https://meet.google.com/abc-defg-hij")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.location").value("Kadriorg park, by the pond"))
                .andExpect(jsonPath("$.onlineUrl").value("https://meet.google.com/abc-defg-hij"));

        ArgumentCaptor<Event> saved = ArgumentCaptor.forClass(Event.class);
        verify(eventRepository).save(saved.capture());
        assertThat(saved.getValue().getLocation()).isEqualTo("Kadriorg park, by the pond");
        assertThat(saved.getValue().getOnlineUrl()).isEqualTo("https://meet.google.com/abc-defg-hij");
    }

    @Test
    void create_withoutEither_storesNull() throws Exception {
        mockMvc.perform(post("/events")
                        .with(jwt().jwt(b -> b.subject("1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody("   ", null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.location").doesNotExist())
                .andExpect(jsonPath("$.onlineUrl").doesNotExist());
    }

    @Test
    void create_withNonHttpOnlineLink_returns400() throws Exception {
        mockMvc.perform(post("/events")
                        .with(jwt().jwt(b -> b.subject("1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(null, "javascript:alert(1)")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Online link must be an http or https URL"));

        verify(eventRepository, never()).save(any());
    }

    @Test
    void create_withTooLongLocation_returns400() throws Exception {
        mockMvc.perform(post("/events")
                        .with(jwt().jwt(b -> b.subject("1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody("x".repeat(201), null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Location is longer than 200 characters"));

        verify(eventRepository, never()).save(any());
    }

    @Test
    void update_changesBoth() throws Exception {
        existingEvent();

        mockMvc.perform(patch("/events/" + SHORT_ID)
                        .with(jwt().jwt(b -> b.subject("1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"location\":\"Telliskivi 60a\",\"onlineUrl\":\"https://zoom.us/j/123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.location").value("Telliskivi 60a"))
                .andExpect(jsonPath("$.onlineUrl").value("https://zoom.us/j/123"));
    }

    @Test
    void update_blankClears_andOmittedKeeps() throws Exception {
        Event event = existingEvent();

        mockMvc.perform(patch("/events/" + SHORT_ID)
                        .with(jwt().jwt(b -> b.subject("1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"location\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.location").doesNotExist())
                .andExpect(jsonPath("$.onlineUrl").value("https://meet.google.com/old"));

        assertThat(event.getLocation()).isNull();
    }

    @Test
    void update_withNonHttpOnlineLink_returns400_andKeepsOldLink() throws Exception {
        Event event = existingEvent();

        mockMvc.perform(patch("/events/" + SHORT_ID)
                        .with(jwt().jwt(b -> b.subject("1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"onlineUrl\":\"ftp://example.com/file\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Online link must be an http or https URL"));

        assertThat(event.getOnlineUrl()).isEqualTo("https://meet.google.com/old");
        verify(eventRepository, never()).save(any());
    }
}
