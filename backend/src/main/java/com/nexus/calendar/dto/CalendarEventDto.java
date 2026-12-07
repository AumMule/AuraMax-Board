package com.nexus.calendar.dto;

import java.util.UUID;

public record CalendarEventDto(
        UUID id,
        String title,
        String description,
        long startAt,
        long endAt,
        String color,
        long createdAt,
        long updatedAt
) {}
