package com.nexus.goal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record MilestoneDto(
        UUID id,
        @NotBlank(message = "Milestone text is required")
        @Size(max = 500)
        String text,
        boolean done
) {}
