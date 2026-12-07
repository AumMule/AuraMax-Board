package com.nexus.calendar.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record UpdateCalendarEventRequest(
        @Size(min = 1, max = 255)
        String title,
        String description,
        @Min(value = 1, message = "startAt must be positive")
        Long startAt,
        @Min(value = 1, message = "endAt must be positive")
        Long endAt,
        @Size(max = 32)
        String color
) {}
