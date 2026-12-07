package com.nexus.session;

import com.nexus.session.dto.FocusSessionDto;
import org.springframework.stereotype.Component;

@Component
public class FocusSessionMapper {

    public FocusSessionDto toDto(FocusSession session) {
        return new FocusSessionDto(
                session.getId(),
                session.getTask() != null ? session.getTask().getId() : null,
                session.getType(),
                session.getStartedAt().toEpochMilli(),
                session.getEndedAt().toEpochMilli(),
                session.getDurationSeconds(),
                session.isCompleted(),
                session.getCreatedAt().toEpochMilli()
        );
    }
}
