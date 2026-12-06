package com.nexus.session;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FocusSessionRepository extends JpaRepository<FocusSession, UUID> {

    Optional<FocusSession> findByIdAndUserId(UUID id, UUID userId);

    List<FocusSession> findAllByUserIdOrderByStartedAtDesc(UUID userId);

    @Query("""
            SELECT s FROM FocusSession s
            WHERE s.user.id = :userId
              AND (:type IS NULL OR s.type = :type)
              AND (:from IS NULL OR s.startedAt >= :from)
              AND (:to IS NULL OR s.startedAt < :to)
            ORDER BY s.startedAt DESC
            """)
    List<FocusSession> findFiltered(
            @Param("userId") UUID userId,
            @Param("type") SessionType type,
            @Param("from") Instant from,
            @Param("to") Instant to
    );
}
