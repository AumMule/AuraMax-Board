package com.nexus.goal;

import com.fasterxml.jackson.databind.JsonNode;
import com.nexus.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GoalIntegrationTest extends IntegrationTestBase {

    @Test
    void goalAndMilestoneCrudToggleAndUserIsolation() throws Exception {
        String tokenA = registerAndGetToken("goalA");
        String tokenB = registerAndGetToken("goalB");

        Map<String, Object> createGoal = Map.of(
                "title", "Launch NEXUS",
                "description", "Complete backend and offline sync",
                "dateKey", "2026-12-07",
                "color", "#a855f7",
                "milestones", List.of(Map.of("text", "Finish APIs", "done", false))
        );

        String goalJson = mockMvc.perform(post("/api/goals")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createGoal)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Launch NEXUS"))
                .andExpect(jsonPath("$.milestones", hasSize(1)))
                .andReturn().getResponse().getContentAsString();

        JsonNode goalNode = objectMapper.readTree(goalJson);
        String goalId = goalNode.get("id").asText();

        // Filter by dateKey
        mockMvc.perform(get("/api/goals?dateKey=2026-12-07")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        // Add milestone
        String afterAddJson = mockMvc.perform(post("/api/goals/" + goalId + "/milestones")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Write integration tests\",\"done\":false}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.milestones", hasSize(2)))
                .andReturn().getResponse().getContentAsString();

        String secondMilestoneId = objectMapper.readTree(afterAddJson).get("milestones").get(1).get("id").asText();

        // Toggle milestone completion
        mockMvc.perform(patch("/api/goals/" + goalId + "/milestones/" + secondMilestoneId + "/toggle")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.milestones[1].done").value(true));

        // Update milestone text
        mockMvc.perform(put("/api/goals/" + goalId + "/milestones/" + secondMilestoneId)
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Run full Maven test suite\",\"done\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.milestones[1].text").value("Run full Maven test suite"));

        // User B isolation checks
        mockMvc.perform(get("/api/goals/" + goalId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/goals/" + goalId + "/milestones/" + secondMilestoneId + "/toggle")
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/goals/" + goalId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        // Delete milestone then delete goal
        mockMvc.perform(delete("/api/goals/" + goalId + "/milestones/" + secondMilestoneId)
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.milestones", hasSize(1)));

        mockMvc.perform(delete("/api/goals/" + goalId)
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isNoContent());
    }
}
