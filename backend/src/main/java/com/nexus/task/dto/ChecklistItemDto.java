package com.nexus.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record ChecklistItemDto(
        UUID id,
        @NotBlank(message = "Checklist item text is required")
        @Size(max = 500)
        String text,
        boolean completed
) {}
