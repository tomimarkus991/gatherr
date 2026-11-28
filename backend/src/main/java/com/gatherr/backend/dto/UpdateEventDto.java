package com.gatherr.backend.dto;

/** Null leaves a field unchanged; a blank location or online link clears it. */
public record UpdateEventDto(
        String name,
        String description,
        String location,
        String onlineUrl
) {}
