package com.nexus.calendar;

import com.nexus.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CalendarEventIntegrationTest extends IntegrationTestBase {

    @Test
    void calendarEventCrudFilteringValidationAndIsolation() throws Exception {
        String tokenA = registerAndGetToken("calA");
        String tokenB = registerAndGetToken("calB");

        long start = 1_765_000_000_000L;
        long end = start + 3_600_000L;

        // Invalid range (endAt < startAt) -> 400
        mockMvc.perform(post("/api/calendar-events")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Invalid Event",
                                "startAt", end,
                                "endAt", start
                        ))))
                .andExpect(status().isBadRequest());

        String createdJson = mockMvc.perform(post("/api/calendar-events")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Architecture Review",
                                "description", "Review offline sync design",
                                "startAt", start,
                                "endAt", end,
                                "color", "#06b6d4"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Architecture Review"))
                .andExpect(jsonPath("$.color").value("#06b6d4"))
                .andReturn().getResponse().getContentAsString();
        String eventId = objectMapper.readTree(createdJson).get("id").asText();

        // Overlapping range returns event; non-overlapping returns empty
        mockMvc.perform(get("/api/calendar-events?from=" + (start - 1000L) + "&to=" + (end + 1000L))
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/calendar-events?from=" + (end + 10_000L) + "&to=" + (end + 20_000L))
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // Update
        mockMvc.perform(put("/api/calendar-events/" + eventId)
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Updated Review\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Review"));

        // User B isolation
        mockMvc.perform(get("/api/calendar-events/" + eventId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/calendar-events/" + eventId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        // Delete
        mockMvc.perform(delete("/api/calendar-events/" + eventId)
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isNoContent());
    }
}
