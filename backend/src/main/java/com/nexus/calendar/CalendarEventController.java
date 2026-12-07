package com.nexus.calendar;

import com.nexus.calendar.dto.CalendarEventDto;
import com.nexus.calendar.dto.CreateCalendarEventRequest;
import com.nexus.calendar.dto.UpdateCalendarEventRequest;
import com.nexus.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/calendar-events")
public class CalendarEventController {

    private final CalendarEventService calendarEventService;

    public CalendarEventController(CalendarEventService calendarEventService) {
        this.calendarEventService = calendarEventService;
    }

    @GetMapping
    public ResponseEntity<List<CalendarEventDto>> listEvents(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long from,
            @RequestParam(required = false) Long to
    ) {
        return ResponseEntity.ok(calendarEventService.listEvents(principal.getId(), from, to));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CalendarEventDto> getEvent(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(calendarEventService.getEvent(principal.getId(), id));
    }

    @PostMapping
    public ResponseEntity<CalendarEventDto> createEvent(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateCalendarEventRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(calendarEventService.createEvent(principal.getId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CalendarEventDto> updateEvent(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCalendarEventRequest request
    ) {
        return ResponseEntity.ok(calendarEventService.updateEvent(principal.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        calendarEventService.deleteEvent(principal.getId(), id);
        return ResponseEntity.noContent().build();
    }
}
