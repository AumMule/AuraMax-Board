package com.nexus.task;

import com.fasterxml.jackson.databind.JsonNode;
import com.nexus.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TaskIntegrationTest extends IntegrationTestBase {

    @Test
    void taskCrudStatusArchiveRestoreAndUserIsolation() throws Exception {
        String tokenA = registerAndGetToken("taskA");
        String tokenB = registerAndGetToken("taskB");

        Map<String, Object> createPayload = Map.of(
                "title", "Write Backend Tests",
                "status", "todo",
                "urgency", 5,
                "impact", 4,
                "tags", List.of("backend", "testing"),
                "checklists", List.of(Map.of("text", "Add Auth tests", "completed", false))
        );

        String createdJson = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Write Backend Tests"))
                .andExpect(jsonPath("$.status").value("todo"))
                .andExpect(jsonPath("$.checklists", hasSize(1)))
                .andReturn().getResponse().getContentAsString();

        String taskId = objectMapper.readTree(createdJson).get("id").asText();

        // Update status to done -> completedAt populated
        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                        .header("Authorization", bearer(tokenA))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"done\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("done"))
                .andExpect(jsonPath("$.completedAt").value(notNullValue()));

        // Archive -> hidden when includeArchived=false, visible when includeArchived=true
        mockMvc.perform(patch("/api/tasks/" + taskId + "/archive")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.archivedAt").value(notNullValue()));

        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/tasks?includeArchived=true")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        // Restore
        mockMvc.perform(patch("/api/tasks/" + taskId + "/restore")
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.archivedAt").value(nullValue()));

        // User B cannot access, update, archive, or delete User A's task
        mockMvc.perform(get("/api/tasks/" + taskId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/tasks/" + taskId)
                        .header("Authorization", bearer(tokenB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hijacked\"}"))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/tasks/" + taskId)
                        .header("Authorization", bearer(tokenB)))
                .andExpect(status().isNotFound());

        // User A deletes task
        mockMvc.perform(delete("/api/tasks/" + taskId)
                        .header("Authorization", bearer(tokenA)))
                .andExpect(status().isNoContent());

        JsonNode listAfterDelete = objectMapper.readTree(
                mockMvc.perform(get("/api/tasks?includeArchived=true")
                                .header("Authorization", bearer(tokenA)))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );
        org.junit.jupiter.api.Assertions.assertEquals(0, listAfterDelete.size());
    }
}
