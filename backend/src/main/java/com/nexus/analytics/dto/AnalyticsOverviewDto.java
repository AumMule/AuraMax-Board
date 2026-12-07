package com.nexus.analytics.dto;

public record AnalyticsOverviewDto(
        long todayFocusSeconds,
        long weekTotalSeconds,
        long totalFocusSeconds,
        long pomodoroCount,
        long breakCount,
        long averageSessionMinutes,
        int streakDays,
        long totalTasks,
        long todoTasks,
        long doingTasks,
        long doneTasks,
        long archivedTasks,
        long archivedDoneTasks,
        int completionRatePercent,
        UrgencyBreakdownDto urgencyBreakdown
) {}
