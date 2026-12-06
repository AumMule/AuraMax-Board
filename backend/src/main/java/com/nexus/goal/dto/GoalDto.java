package com.nexus.goal.dto;

import com.nexus.goal.GoalStatus;

import java.util.List;
import java.util.UUID;

public record GoalDto(
        UUID id,
        String title,
        String description,
        String referenceLink,
        String dateKey,
        String color,
        GoalStatus status,
        long createdAt,
        List<MilestoneDto> milestones
) {}
