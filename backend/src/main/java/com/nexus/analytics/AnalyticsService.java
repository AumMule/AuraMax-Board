package com.nexus.analytics;

import com.nexus.analytics.dto.AnalyticsOverviewDto;
import com.nexus.analytics.dto.DailyAnalyticsDto;
import com.nexus.analytics.dto.UrgencyBreakdownDto;
import com.nexus.analytics.dto.WeeklyAnalyticsDto;
import com.nexus.analytics.dto.WeeklyAnalyticsResponse;
import com.nexus.common.exception.BadRequestException;
import com.nexus.session.FocusSessionRepository;
import com.nexus.session.SessionType;
import com.nexus.task.TaskRepository;
import com.nexus.task.TaskStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class AnalyticsService {

    private static final Set<SessionType> FOCUS_TYPES = EnumSet.of(
            SessionType.pomodoro, SessionType.custom, SessionType.stopwatch
    );
    private static final Set<SessionType> BREAK_TYPES = EnumSet.of(
            SessionType.shortBreak, SessionType.longBreak
    );
    private static final long STREAK_DAILY_THRESHOLD_SECONDS = 1800L;
    private static final int STREAK_LOOKBACK_DAYS = 365;

    private final TaskRepository taskRepository;
    private final FocusSessionRepository focusSessionRepository;

    public AnalyticsService(TaskRepository taskRepository, FocusSessionRepository focusSessionRepository) {
        this.taskRepository = taskRepository;
        this.focusSessionRepository = focusSessionRepository;
    }

    @Transactional(readOnly = true)
    public AnalyticsOverviewDto getOverview(UUID userId, String timezone) {
        ZoneId zone = parseZoneId(timezone);
        LocalDate today = LocalDate.now(zone);
        Instant todayStart = today.atStartOfDay(zone).toInstant();
        Instant tomorrowStart = today.plusDays(1).atStartOfDay(zone).toInstant();
        Instant weekStart = today.minusDays(6).atStartOfDay(zone).toInstant();

        long todayFocusSeconds = focusSessionRepository.sumDurationByTypesBetween(
                userId, FOCUS_TYPES, todayStart, tomorrowStart
        );
        long weekTotalSeconds = focusSessionRepository.sumDurationByTypesBetween(
                userId, FOCUS_TYPES, weekStart, tomorrowStart
        );
        long totalFocusSeconds = focusSessionRepository.sumDurationByTypes(userId, FOCUS_TYPES);
        long focusSessionCount = focusSessionRepository.countByUserIdAndTypeIn(userId, FOCUS_TYPES);
        long averageSessionMinutes = focusSessionCount > 0
                ? Math.round((double) totalFocusSeconds / focusSessionCount / 60.0)
                : 0L;

        long pomodoroCount = focusSessionRepository.countByUserIdAndTypeInAndCompletedTrue(
                userId, EnumSet.of(SessionType.pomodoro)
        );
        long breakCount = focusSessionRepository.countByUserIdAndTypeInAndCompletedTrue(
                userId, BREAK_TYPES
        );

        int streakDays = calculateStreakDays(userId, zone, today, tomorrowStart);

        long totalTasks = taskRepository.countByUserId(userId);
        long todoTasks = taskRepository.countByUserIdAndStatusAndArchivedAtIsNull(userId, TaskStatus.todo);
        long doingTasks = taskRepository.countByUserIdAndStatusAndArchivedAtIsNull(userId, TaskStatus.doing);
        long doneTasks = taskRepository.countByUserIdAndStatus(userId, TaskStatus.done);
        long archivedTasks = taskRepository.countByUserIdAndArchivedAtIsNotNull(userId);
        long archivedDoneTasks = taskRepository.countByUserIdAndStatusAndArchivedAtIsNotNull(userId, TaskStatus.done);
        int completionRatePercent = totalTasks > 0
                ? (int) Math.round((double) doneTasks / totalTasks * 100.0)
                : 0;

        UrgencyBreakdownDto urgencyBreakdown = new UrgencyBreakdownDto(
                taskRepository.countByUserIdAndUrgency(userId, 5),
                taskRepository.countByUserIdAndUrgency(userId, 4),
                taskRepository.countByUserIdAndUrgency(userId, 3),
                taskRepository.countByUserIdAndUrgencyLessThanEqual(userId, 2)
        );

        return new AnalyticsOverviewDto(
                todayFocusSeconds,
                weekTotalSeconds,
                totalFocusSeconds,
                pomodoroCount,
                breakCount,
                averageSessionMinutes,
                streakDays,
                totalTasks,
                todoTasks,
                doingTasks,
                doneTasks,
                archivedTasks,
                archivedDoneTasks,
                completionRatePercent,
                urgencyBreakdown
        );
    }

    @Transactional(readOnly = true)
    public List<DailyAnalyticsDto> getDailyStats(UUID userId, int days, String timezone) {
        if (days < 1 || days > 90) {
            throw new BadRequestException("days must be between 1 and 90");
        }
        ZoneId zone = parseZoneId(timezone);
        LocalDate today = LocalDate.now(zone);
        LocalDate startDate = today.minusDays(days - 1L);

        Instant rangeStart = startDate.atStartOfDay(zone).toInstant();
        Instant rangeEnd = today.plusDays(1).atStartOfDay(zone).toInstant();

        Map<LocalDate, DayBucket> buckets = new HashMap<>();
        populateBuckets(userId, zone, rangeStart, rangeEnd, buckets);

        List<DailyAnalyticsDto> result = new ArrayList<>(days);
        for (int i = 0; i < days; i++) {
            LocalDate date = startDate.plusDays(i);
            DayBucket bucket = buckets.getOrDefault(date, DayBucket.EMPTY);
            result.add(new DailyAnalyticsDto(
                    date.toString(),
                    bucket.focusSeconds,
                    bucket.breakSeconds,
                    bucket.sessionCount,
                    bucket.completedSessions,
                    bucket.tasksCreated,
                    bucket.tasksCompleted
            ));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public WeeklyAnalyticsResponse getWeeklyStats(UUID userId, int weeks, String timezone) {
        if (weeks < 1 || weeks > 52) {
            throw new BadRequestException("weeks must be between 1 and 52");
        }
        ZoneId zone = parseZoneId(timezone);
        LocalDate today = LocalDate.now(zone);
        LocalDate currentWeekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate firstWeekStart = currentWeekStart.minusWeeks(weeks - 1L);

        Instant rangeStart = firstWeekStart.atStartOfDay(zone).toInstant();
        Instant rangeEnd = currentWeekStart.plusWeeks(1).atStartOfDay(zone).toInstant();

        Map<LocalDate, DayBucket> dailyBuckets = new HashMap<>();
        populateBuckets(userId, zone, rangeStart, rangeEnd, dailyBuckets);

        List<WeeklyAnalyticsDto> weeklyList = new ArrayList<>(weeks);
        for (int w = 0; w < weeks; w++) {
            LocalDate weekStart = firstWeekStart.plusWeeks(w);
            LocalDate weekEnd = weekStart.plusDays(6);

            long focusSeconds = 0L;
            long sessionCount = 0L;
            long completedSessions = 0L;
            long tasksCreated = 0L;
            long tasksCompleted = 0L;

            for (int d = 0; d < 7; d++) {
                DayBucket b = dailyBuckets.get(weekStart.plusDays(d));
                if (b != null) {
                    focusSeconds += b.focusSeconds;
                    sessionCount += b.sessionCount;
                    completedSessions += b.completedSessions;
                    tasksCreated += b.tasksCreated;
                    tasksCompleted += b.tasksCompleted;
                }
            }

            double avgDailyFocusMinutes = Math.round((focusSeconds / 7.0 / 60.0) * 10.0) / 10.0;
            weeklyList.add(new WeeklyAnalyticsDto(
                    weekStart.toString(),
                    weekEnd.toString(),
                    focusSeconds,
                    sessionCount,
                    completedSessions,
                    tasksCreated,
                    tasksCompleted,
                    avgDailyFocusMinutes
            ));
        }

        long currentWeekFocus = weeklyList.get(weeklyList.size() - 1).focusSeconds();
        long previousWeekFocus = weeklyList.size() >= 2
                ? weeklyList.get(weeklyList.size() - 2).focusSeconds()
                : 0L;

        double trendPercent;
        if (previousWeekFocus == 0L) {
            trendPercent = currentWeekFocus > 0L ? 100.0 : 0.0;
        } else {
            trendPercent = Math.round(((double) (currentWeekFocus - previousWeekFocus) / previousWeekFocus) * 1000.0) / 10.0;
        }

        return new WeeklyAnalyticsResponse(weeklyList, currentWeekFocus, previousWeekFocus, trendPercent);
    }

    private void populateBuckets(
            UUID userId,
            ZoneId zone,
            Instant rangeStart,
            Instant rangeEnd,
            Map<LocalDate, DayBucket> buckets
    ) {
        List<Object[]> sessionMetrics = focusSessionRepository.findSessionMetricsBetween(userId, rangeStart, rangeEnd);
        for (Object[] row : sessionMetrics) {
            Instant startedAt = (Instant) row[0];
            int durationSeconds = ((Number) row[1]).intValue();
            SessionType type = (SessionType) row[2];
            boolean completed = (Boolean) row[3];

            LocalDate date = startedAt.atZone(zone).toLocalDate();
            DayBucket bucket = buckets.computeIfAbsent(date, k -> new DayBucket());
            bucket.sessionCount++;
            if (completed) {
                bucket.completedSessions++;
            }
            if (FOCUS_TYPES.contains(type)) {
                bucket.focusSeconds += durationSeconds;
            } else if (BREAK_TYPES.contains(type)) {
                bucket.breakSeconds += durationSeconds;
            }
        }

        for (Instant createdAt : taskRepository.findCreatedTimestampsBetween(userId, rangeStart, rangeEnd)) {
            LocalDate date = createdAt.atZone(zone).toLocalDate();
            buckets.computeIfAbsent(date, k -> new DayBucket()).tasksCreated++;
        }

        for (Instant completedAt : taskRepository.findCompletedTimestampsBetween(userId, rangeStart, rangeEnd)) {
            LocalDate date = completedAt.atZone(zone).toLocalDate();
            buckets.computeIfAbsent(date, k -> new DayBucket()).tasksCompleted++;
        }
    }

    private int calculateStreakDays(UUID userId, ZoneId zone, LocalDate today, Instant tomorrowStart) {
        Instant lookbackStart = today.minusDays(STREAK_LOOKBACK_DAYS).atStartOfDay(zone).toInstant();
        List<Object[]> metrics = focusSessionRepository.findSessionMetricsBetween(userId, lookbackStart, tomorrowStart);

        Map<LocalDate, Long> dailyFocusTotals = new HashMap<>();
        for (Object[] row : metrics) {
            SessionType type = (SessionType) row[2];
            if (!FOCUS_TYPES.contains(type)) {
                continue;
            }
            Instant startedAt = (Instant) row[0];
            int durationSeconds = ((Number) row[1]).intValue();
            LocalDate date = startedAt.atZone(zone).toLocalDate();
            dailyFocusTotals.merge(date, (long) durationSeconds, Long::sum);
        }

        LocalDate cursor = today;
        if (dailyFocusTotals.getOrDefault(cursor, 0L) < STREAK_DAILY_THRESHOLD_SECONDS) {
            cursor = cursor.minusDays(1);
        }

        int streak = 0;
        while (dailyFocusTotals.getOrDefault(cursor, 0L) >= STREAK_DAILY_THRESHOLD_SECONDS) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    private ZoneId parseZoneId(String timezone) {
        try {
            return ZoneId.of(timezone);
        } catch (Exception ex) {
            throw new BadRequestException("Invalid timezone: " + timezone);
        }
    }

    private static final class DayBucket {
        static final DayBucket EMPTY = new DayBucket();
        long focusSeconds;
        long breakSeconds;
        long sessionCount;
        long completedSessions;
        long tasksCreated;
        long tasksCompleted;
    }
}
