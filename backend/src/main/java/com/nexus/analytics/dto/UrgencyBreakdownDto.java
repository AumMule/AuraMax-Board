package com.nexus.analytics.dto;

public record UrgencyBreakdownDto(
        long critical,
        long high,
        long medium,
        long low
) {}
