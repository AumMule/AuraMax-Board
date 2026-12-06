package com.nexus.task.dto;

import com.nexus.task.TaskStatus;

import java.util.List;
import java.util.UUID;

public record TaskDto(
        UUID id,
        String title,
        TaskStatus status,
        int urgency,
        int impact,
        long createdAt,
        long statusChangedAt,
        List<ChecklistItemDto> checklists,
        String description,
        List<String> tags,
        String coverImage,
        String color,
        Long dueDate,
        Long completedAt,
        Long archivedAt
) {}
