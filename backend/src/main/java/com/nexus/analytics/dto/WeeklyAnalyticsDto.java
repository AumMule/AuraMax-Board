package com.nexus.analytics.dto;

public record WeeklyAnalyticsDto(
        String weekStart,
        String weekEnd,
        long focusSeconds,
        long sessionCount,
        long completedSessions,
        long tasksCreated,
        long tasksCompleted,
        double averageDailyFocusMinutes
) {}
