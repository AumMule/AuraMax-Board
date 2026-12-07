package com.nexus.session.dto;

import com.nexus.session.SessionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreateFocusSessionRequest(
        @NotNull(message = "Session type is required")
        SessionType type,
        @NotNull(message = "startTime is required")
        @Min(value = 1, message = "startTime must be positive")
        Long startTime,
        @Min(value = 1, message = "endTime must be positive")
        Long endTime,
        @NotNull(message = "duration is required")
        @Min(value = 1, message = "Duration must be at least 1 second")
        @Max(value = 86400, message = "Duration cannot exceed 86400 seconds")
        Integer duration,
        Boolean completed,
        UUID taskId
) {}
