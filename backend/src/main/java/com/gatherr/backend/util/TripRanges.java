package com.gatherr.backend.util;

import com.gatherr.backend.model.RangeDetail;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Checks a new trip event's range keys and its optional details per range (issue #148). */
public final class TripRanges {

    public static final int MAX_LABEL_LENGTH = 200;
    public static final int MAX_LINK_LENGTH = 2000;
    /** Currencies a price may be in; EUR when none is given. */
    public static final List<String> CURRENCIES = List.of("EUR", "USD", "GBP", "SEK", "NOK", "DKK", "PLN", "CHF");
    public static final String DEFAULT_CURRENCY = "EUR";
    public static final BigDecimal MAX_PRICE = new BigDecimal("1000000");
    /** The airlines the create page offers; "Other" for anything else. */
    public static final List<String> AIRLINES = List.of(
            "airBaltic", "Ryanair", "Wizz Air", "Finnair", "Lufthansa", "SAS", "Norwegian", "easyJet", "Other");

    private TripRanges() {}

    /**
     * Every key must be a distinct {@link DateRange} key; ranges may overlap. Details may only name
     * keys from {@code times}. Returns the details trimmed, without empty entries, or null if none are left.
     */
    public static Map<String, RangeDetail> validate(List<String> times, Map<String, RangeDetail> details) {
        Set<String> keys = new HashSet<>();
        for (String key : times) {
            try {
                DateRange.parse(key);
            } catch (IllegalArgumentException e) {
                throw badRequest(e.getMessage());
            }
            if (!keys.add(key)) {
                throw badRequest("Duplicate date range: " + key);
            }
        }
        if (details == null) {
            return null;
        }

        Map<String, RangeDetail> cleaned = new LinkedHashMap<>();
        for (Map.Entry<String, RangeDetail> entry : details.entrySet()) {
            if (!keys.contains(entry.getKey())) {
                throw badRequest("Range details name a range that is not one of the event's times: " + entry.getKey());
            }
            RangeDetail detail = entry.getValue();
            String label = blankToNull(detail == null ? null : detail.label());
            String link = blankToNull(detail == null ? null : detail.link());
            if (label != null && label.length() > MAX_LABEL_LENGTH) {
                throw badRequest("Label is longer than " + MAX_LABEL_LENGTH + " characters");
            }
            if (link != null) {
                checkLink(link);
            }
            BigDecimal price = detail == null ? null : detail.price();
            String currency = null;
            if (price != null) {
                checkPrice(price);
                currency = blankToNull(detail.currency());
                currency = currency == null ? DEFAULT_CURRENCY : currency.toUpperCase();
                if (!CURRENCIES.contains(currency)) {
                    throw badRequest("Currency must be one of " + CURRENCIES);
                }
            }
            String airline = blankToNull(detail == null ? null : detail.airline());
            if (airline != null && !AIRLINES.contains(airline)) {
                throw badRequest("Airline must be one of " + AIRLINES);
            }
            if (label != null || link != null || price != null || airline != null) {
                cleaned.put(entry.getKey(), new RangeDetail(label, link, price, currency, airline));
            }
        }
        return cleaned.isEmpty() ? null : cleaned;
    }

    /** Per person, whole cents, from 0 up to {@link #MAX_PRICE}. */
    private static void checkPrice(BigDecimal price) {
        if (price.signum() < 0 || price.compareTo(MAX_PRICE) > 0 || price.stripTrailingZeros().scale() > 2) {
            throw badRequest("Price must be between 0 and " + MAX_PRICE + " with at most 2 decimals");
        }
    }

    private static void checkLink(String link) {
        if (link.length() > MAX_LINK_LENGTH) {
            throw badRequest("Link is longer than " + MAX_LINK_LENGTH + " characters");
        }
        try {
            URI uri = new URI(link);
            String scheme = uri.getScheme();
            if (scheme == null
                    || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                    || uri.getHost() == null) {
                throw badRequest("Link must be an http or https URL");
            }
        } catch (URISyntaxException e) {
            throw badRequest("Link must be an http or https URL");
        }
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
