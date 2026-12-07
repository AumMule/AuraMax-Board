package com.nexus.analytics;

import com.nexus.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AnalyticsIntegrationTest extends IntegrationTestBase {

    @Test
    void emptyDatasetReturnsZeroedMetrics() throws Exception {
        String token = registerAndGetToken("emptyAnalytics");

        mockMvc.perform(get("/api/analytics/overview")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.todayFocusSeconds").value(0))
                .andExpect(jsonPath("$.totalTasks").value(0))
                .andExpect(jsonPath("$.completionRatePercent").value(0))
                .andExpect(jsonPath("$.streakDays").value(0));

        mockMvc.perform(get("/api/analytics/daily?days=7")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(7)))
                .andExpect(jsonPath("$[6].focusSeconds").value(0));

        mockMvc.perform(get("/api/analytics/weekly?weeks=4")
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weeks", hasSize(4)))
                .andExpect(jsonPath("$.focusTrendPercent").value(0.0));
    }

    @Test
    void analyticsCalculatesTasksArchivedHistorySessionsAndIsolation() throws Exception {
        String tokenA = registerAndGetToken("analyticsA");
        String tokenB = registerAndGetToken("analyticsB");

        // Create 2 tasks for User A: 1 done & archived, 1 doing
        String doneTaskJson = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Completed Task\",\"status\":\"done\",\"urgency\":5,\"impact\":5}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String doneTaskId = objectMapper.readTree(doneTaskJson).get("id").asText();

        mockMvc.perform(patch("/api/tasks/" + doneTaskId + "/archive")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/tasks")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Active Task\",\"status\":\"doing\",\"urgency\":3,\"impact\":4}"))
                .andExpect(status().isCreated());

        // Add focus sessions today (2000s >= 1800s streak threshold) and a shortBreak (300s)
        Instant todayNoon = LocalDate.now(ZoneOffset.UTC).atTime(12, 0).toInstant(ZoneOffset.UTC);
        mockMvc.perform(post("/api/focus-sessions")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "pomodoro",
                                "startTime", todayNoon.toEpochMilli(),
                                "duration", 2000,
                                "completed", true
                        ))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/focus-sessions")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "shortBreak",
                                "startTime", todayNoon.plusSeconds(2100).toEpochMilli(),
                                "duration", 300,
                                "completed", true
                        ))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/analytics/overview?timezone=UTC")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.todayFocusSeconds").value(2000))
                .andExpect(jsonPath("$.totalFocusSeconds").value(2000))
                .andExpect(jsonPath("$.pomodoroCount").value(1))
                .andExpect(jsonPath("$.breakCount").value(1))
                .andExpect(jsonPath("$.streakDays").value(1))
                .andExpect(jsonPath("$.totalTasks").value(2))
                .andExpect(jsonPath("$.doingTasks").value(1))
                .andExpect(jsonPath("$.doneTasks").value(1))
                .andExpect(jsonPath("$.archivedTasks").value(1))
                .andExpect(jsonPath("$.archivedDoneTasks").value(1))
                .andExpect(jsonPath("$.completionRatePercent").value(50))
                .andExpect(jsonPath("$.urgencyBreakdown.critical").value(1))
                .andExpect(jsonPath("$.urgencyBreakdown.medium").value(1));

        // Invalid parameters -> 400
        mockMvc.perform(get("/api/analytics/daily?days=0")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/analytics/overview?timezone=Invalid/Zone")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isBadRequest());

        // User B remains isolated
        mockMvc.perform(get("/api/analytics/overview")
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTasks").value(0))
                .andExpect(jsonPath("$.totalFocusSeconds").value(0));
    }
}
