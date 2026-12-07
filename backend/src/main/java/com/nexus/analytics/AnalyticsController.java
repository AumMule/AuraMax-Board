package com.nexus.analytics;

import com.nexus.analytics.dto.AnalyticsOverviewDto;
import com.nexus.analytics.dto.DailyAnalyticsDto;
import com.nexus.analytics.dto.WeeklyAnalyticsResponse;
import com.nexus.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewDto> getOverview(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "UTC") String timezone
    ) {
        return ResponseEntity.ok(analyticsService.getOverview(principal.getId(), timezone));
    }

    @GetMapping("/daily")
    public ResponseEntity<List<DailyAnalyticsDto>> getDailyStats(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "7") int days,
            @RequestParam(defaultValue = "UTC") String timezone
    ) {
        return ResponseEntity.ok(analyticsService.getDailyStats(principal.getId(), days, timezone));
    }

    @GetMapping("/weekly")
    public ResponseEntity<WeeklyAnalyticsResponse> getWeeklyStats(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "4") int weeks,
            @RequestParam(defaultValue = "UTC") String timezone
    ) {
        return ResponseEntity.ok(analyticsService.getWeeklyStats(principal.getId(), weeks, timezone));
    }
}
