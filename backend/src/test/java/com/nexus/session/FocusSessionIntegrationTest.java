package com.nexus.session;

import com.nexus.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FocusSessionIntegrationTest extends IntegrationTestBase {

    @Test
    void focusSessionCrudFilteringValidationAndIsolation() throws Exception {
        String tokenA = registerAndGetToken("sessA");
        String tokenB = registerAndGetToken("sessB");

        // Create owned task for User A
        String taskJson = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Deep Work\",\"status\":\"doing\",\"urgency\":4,\"impact\":5}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String taskIdA = objectMapper.readTree(taskJson).get("id").asText();

        long now = System.currentTimeMillis();

        // Invalid duration -> 400
        mockMvc.perform(post("/api/focus-sessions")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "pomodoro",
                                "startTime", now - 1500_000L,
                                "duration", 0,
                                "completed", true
                        ))))
                .andExpect(status().isBadRequest());

        // User B cannot associate User A's task
        mockMvc.perform(post("/api/focus-sessions")
                        .header("Authorization", bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "pomodoro",
                                "startTime", now - 1500_000L,
                                "duration", 1500,
                                "completed", true,
                                "taskId", taskIdA
                        ))))
                .andExpect(status().isNotFound());

        // Create valid session for User A linked to taskIdA
        String sessionJson = mockMvc.perform(post("/api/focus-sessions")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "pomodoro",
                                "startTime", now - 1500_000L,
                                "duration", 1500,
                                "completed", true,
                                "taskId", taskIdA
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taskId").value(taskIdA))
                .andExpect(jsonPath("$.duration").value(1500))
                .andReturn().getResponse().getContentAsString();
        String sessionId = objectMapper.readTree(sessionJson).get("id").asText();

        // Filter by type and date range
        mockMvc.perform(get("/api/focus-sessions?type=pomodoro&from=" + (now - 2000_000L) + "&to=" + (now + 1000L))
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/focus-sessions?type=shortBreak")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // Update session and clear taskId
        mockMvc.perform(put("/api/focus-sessions/" + sessionId)
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"duration\":1800,\"clearTaskId\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duration").value(1800))
                .andExpect(jsonPath("$.taskId").value(nullValue()));

        // User B cannot read or delete User A's session
        mockMvc.perform(get("/api/focus-sessions/" + sessionId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/focus-sessions/" + sessionId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        // User A deletes session
        mockMvc.perform(delete("/api/focus-sessions/" + sessionId)
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isNoContent());
    }
}
