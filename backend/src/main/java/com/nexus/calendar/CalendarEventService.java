package com.nexus.calendar;

import com.nexus.calendar.dto.CalendarEventDto;
import com.nexus.calendar.dto.CreateCalendarEventRequest;
import com.nexus.calendar.dto.UpdateCalendarEventRequest;
import com.nexus.common.exception.BadRequestException;
import com.nexus.common.exception.ResourceNotFoundException;
import com.nexus.user.User;
import com.nexus.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class CalendarEventService {

    private static final String DEFAULT_COLOR = "#f97316";

    private final CalendarEventRepository calendarEventRepository;
    private final UserRepository userRepository;
    private final CalendarEventMapper calendarEventMapper;

    public CalendarEventService(
            CalendarEventRepository calendarEventRepository,
            UserRepository userRepository,
            CalendarEventMapper calendarEventMapper
    ) {
        this.calendarEventRepository = calendarEventRepository;
        this.userRepository = userRepository;
        this.calendarEventMapper = calendarEventMapper;
    }

    @Transactional(readOnly = true)
    public List<CalendarEventDto> listEvents(UUID userId, Long fromMillis, Long toMillis) {
        if (fromMillis != null && toMillis != null && fromMillis > toMillis) {
            throw new BadRequestException("'from' must not be after 'to'");
        }
        Instant from = fromMillis != null ? Instant.ofEpochMilli(fromMillis) : null;
        Instant to = toMillis != null ? Instant.ofEpochMilli(toMillis) : null;

        return calendarEventRepository.findFiltered(userId, from, to)
                .stream()
                .map(calendarEventMapper::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public CalendarEventDto getEvent(UUID userId, UUID eventId) {
        return calendarEventMapper.toDto(findOwnedEvent(userId, eventId));
    }

    @Transactional
    public CalendarEventDto createEvent(UUID userId, CreateCalendarEventRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Instant startAt = Instant.ofEpochMilli(request.startAt());
        Instant endAt = Instant.ofEpochMilli(request.endAt());
        if (endAt.isBefore(startAt)) {
            throw new BadRequestException("endAt must not be before startAt");
        }

        CalendarEvent event = new CalendarEvent();
        event.setUser(user);
        event.setTitle(request.title().trim());
        event.setDescription(request.description());
        event.setStartAt(startAt);
        event.setEndAt(endAt);
        event.setColor(request.color() != null && !request.color().isBlank() ? request.color().trim() : DEFAULT_COLOR);

        return calendarEventMapper.toDto(calendarEventRepository.save(event));
    }

    @Transactional
    public CalendarEventDto updateEvent(UUID userId, UUID eventId, UpdateCalendarEventRequest request) {
        CalendarEvent event = findOwnedEvent(userId, eventId);

        if (request.title() != null) {
            String trimmedTitle = request.title().trim();
            if (trimmedTitle.isEmpty()) {
                throw new BadRequestException("Title cannot be blank");
            }
            event.setTitle(trimmedTitle);
        }
        if (request.description() != null) {
            event.setDescription(request.description());
        }
        if (request.color() != null && !request.color().isBlank()) {
            event.setColor(request.color().trim());
        }

        Instant nextStart = request.startAt() != null
                ? Instant.ofEpochMilli(request.startAt())
                : event.getStartAt();
        Instant nextEnd = request.endAt() != null
                ? Instant.ofEpochMilli(request.endAt())
                : event.getEndAt();

        if (nextEnd.isBefore(nextStart)) {
            throw new BadRequestException("endAt must not be before startAt");
        }

        event.setStartAt(nextStart);
        event.setEndAt(nextEnd);

        return calendarEventMapper.toDto(calendarEventRepository.save(event));
    }

    @Transactional
    public void deleteEvent(UUID userId, UUID eventId) {
        CalendarEvent event = findOwnedEvent(userId, eventId);
        calendarEventRepository.delete(event);
    }

    private CalendarEvent findOwnedEvent(UUID userId, UUID eventId) {
        return calendarEventRepository.findByIdAndUserId(eventId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Calendar event not found"));
    }
}
