package com.nexus.session;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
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

    @Query("""
            SELECT COALESCE(SUM(s.durationSeconds), 0) FROM FocusSession s
            WHERE s.user.id = :userId
              AND s.type IN :types
              AND s.startedAt >= :from AND s.startedAt < :to
            """)
    long sumDurationByTypesBetween(
            @Param("userId") UUID userId,
            @Param("types") Collection<SessionType> types,
            @Param("from") Instant from,
            @Param("to") Instant to
    );

    @Query("""
            SELECT COALESCE(SUM(s.durationSeconds), 0) FROM FocusSession s
            WHERE s.user.id = :userId
              AND s.type IN :types
            """)
    long sumDurationByTypes(
            @Param("userId") UUID userId,
            @Param("types") Collection<SessionType> types
    );

    long countByUserIdAndTypeIn(UUID userId, Collection<SessionType> types);

    long countByUserIdAndTypeInAndCompletedTrue(UUID userId, Collection<SessionType> types);

    @Query("""
            SELECT s.startedAt, s.durationSeconds, s.type, s.completed FROM FocusSession s
            WHERE s.user.id = :userId
              AND s.startedAt >= :from AND s.startedAt < :to
            ORDER BY s.startedAt ASC
            """)
    List<Object[]> findSessionMetricsBetween(
            @Param("userId") UUID userId,
            @Param("from") Instant from,
            @Param("to") Instant to
    );
}
