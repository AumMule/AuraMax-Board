package com.nexus.calendar.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateCalendarEventRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 255)
        String title,
        String description,
        @NotNull(message = "startAt is required")
        @Min(value = 1, message = "startAt must be positive")
        Long startAt,
        @NotNull(message = "endAt is required")
        @Min(value = 1, message = "endAt must be positive")
        Long endAt,
        @Size(max = 32)
        String color
) {}
