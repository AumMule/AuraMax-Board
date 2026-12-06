package com.nexus.auth.dto;

import java.util.UUID;

public record UserResponse(
        UUID id,
        String username,
        String email,
        long createdAt
) {}
