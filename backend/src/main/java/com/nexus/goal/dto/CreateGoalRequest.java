package com.nexus.goal.dto;

import com.nexus.goal.GoalStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateGoalRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 255)
        String title,
        String description,
        @Size(max = 1024)
        String referenceLink,
        @NotBlank(message = "dateKey is required")
        @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}", message = "dateKey must match YYYY-MM-DD")
        String dateKey,
        @Size(max = 32)
        String color,
        GoalStatus status,
        @Valid List<MilestoneDto> milestones
) {}
