package com.nexus.goal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MilestoneRequest(
        @NotBlank(message = "Milestone text is required")
        @Size(max = 500)
        String text,
        Boolean done
) {}
