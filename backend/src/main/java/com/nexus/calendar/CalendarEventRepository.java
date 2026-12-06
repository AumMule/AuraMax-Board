package com.nexus.calendar;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, UUID> {

    Optional<CalendarEvent> findByIdAndUserId(UUID id, UUID userId);

    @Query("""
            SELECT e FROM CalendarEvent e
            WHERE e.user.id = :userId
              AND (:from IS NULL OR e.endAt >= :from)
              AND (:to IS NULL OR e.startAt <= :to)
            ORDER BY e.startAt ASC
            """)
    List<CalendarEvent> findFiltered(
            @Param("userId") UUID userId,
            @Param("from") Instant from,
            @Param("to") Instant to
    );
}
