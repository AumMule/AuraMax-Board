package com.nexus.analytics.dto;

public record DailyAnalyticsDto(
        String date,
        long focusSeconds,
        long breakSeconds,
        long sessionCount,
        long completedSessions,
        long tasksCreated,
        long tasksCompleted
) {}
