package com.gatherr.backend.dto;

import com.gatherr.backend.model.enums.Rsvp;

import java.util.List;

public record EventUserDto(
        UserInfo user,
        List<String> available,
        List<String> notAvailable,
        /** Final answer once a time is confirmed; null means no answer yet. */
        Rsvp rsvp
) {
    public record UserInfo(
            Long id,
            String name,
            String profilePicture
    ) {}
}
