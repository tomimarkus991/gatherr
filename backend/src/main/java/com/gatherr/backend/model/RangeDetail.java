package com.gatherr.backend.model;

import java.math.BigDecimal;

/**
 * Optional details for one range of a trip event (issue #148): a label, a link, a price per person in
 * {@code currency} (an ISO code, EUR when a price is given without one) and the airline.
 */
public record RangeDetail(String label, String link, BigDecimal price, String currency, String airline) {}
