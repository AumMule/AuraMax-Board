package com.nexus.session.dto;

import com.nexus.session.SessionType;

import java.util.UUID;

public record FocusSessionDto(
        UUID id,
        UUID taskId,
        SessionType type,
        long startTime,
        long endTime,
        int duration,
        boolean completed,
        long createdAt
) {}
