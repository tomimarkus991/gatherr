package com.gatherr.backend.util;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.URISyntaxException;

/** Checks an event's optional location and online link (issue #151). Blank values become null. */
public final class EventPlace {

    public static final int MAX_LOCATION_LENGTH = 200;
    public static final int MAX_ONLINE_URL_LENGTH = 2000;

    private EventPlace() {}

    /** Trimmed location, or null when blank; 400 when longer than {@value #MAX_LOCATION_LENGTH} characters. */
    public static String location(String value) {
        String location = blankToNull(value);
        if (location != null && location.length() > MAX_LOCATION_LENGTH) {
            throw badRequest("Location is longer than " + MAX_LOCATION_LENGTH + " characters");
        }
        return location;
    }

    /** Trimmed online link, or null when blank; 400 unless it is an http or https URL with a host. */
    public static String onlineUrl(String value) {
        String url = blankToNull(value);
        if (url == null) {
            return null;
        }
        if (url.length() > MAX_ONLINE_URL_LENGTH) {
            throw badRequest("Online link is longer than " + MAX_ONLINE_URL_LENGTH + " characters");
        }
        try {
            URI uri = new URI(url);
            String scheme = uri.getScheme();
            if (scheme == null
                    || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                    || uri.getHost() == null) {
                throw badRequest("Online link must be an http or https URL");
            }
        } catch (URISyntaxException e) {
            throw badRequest("Online link must be an http or https URL");
        }
        return url;
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.strip();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static ResponseStatusException badRequest(String reason) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason);
    }
}
