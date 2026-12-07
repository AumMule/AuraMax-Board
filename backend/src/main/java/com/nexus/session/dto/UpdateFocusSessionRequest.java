package com.nexus.session.dto;

import com.nexus.session.SessionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.util.UUID;

public record UpdateFocusSessionRequest(
        SessionType type,
        @Min(value = 1, message = "startTime must be positive")
        Long startTime,
        @Min(value = 1, message = "endTime must be positive")
        Long endTime,
        @Min(value = 1, message = "Duration must be at least 1 second")
        @Max(value = 86400, message = "Duration cannot exceed 86400 seconds")
        Integer duration,
        Boolean completed,
        UUID taskId,
        Boolean clearTaskId
) {}
