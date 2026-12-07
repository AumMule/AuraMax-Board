package com.nexus.analytics.dto;

import java.util.List;

public record WeeklyAnalyticsResponse(
        List<WeeklyAnalyticsDto> weeks,
        long currentWeekFocusSeconds,
        long previousWeekFocusSeconds,
        double focusTrendPercent
) {}
