package com.nexus.task.dto;

import com.nexus.task.TaskStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateTaskRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 255)
        String title,
        TaskStatus status,
        @Min(1) @Max(5) Integer urgency,
        @Min(1) @Max(5) Integer impact,
        String description,
        List<@Size(max = 100) String> tags,
        @Size(max = 1024) String coverImage,
        @Size(max = 32) String color,
        Long dueDate,
        @Valid List<ChecklistItemDto> checklists
) {}
