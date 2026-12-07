package com.nexus.calendar;

import com.nexus.calendar.dto.CalendarEventDto;
import org.springframework.stereotype.Component;

@Component
public class CalendarEventMapper {

    public CalendarEventDto toDto(CalendarEvent event) {
        return new CalendarEventDto(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStartAt().toEpochMilli(),
                event.getEndAt().toEpochMilli(),
                event.getColor(),
                event.getCreatedAt().toEpochMilli(),
                event.getUpdatedAt().toEpochMilli()
        );
    }
}
