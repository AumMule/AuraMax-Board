package com.nexus.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<Task, UUID> {

    Optional<Task> findByIdAndUserId(UUID id, UUID userId);

    List<Task> findAllByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query("""
            SELECT t FROM Task t
            WHERE t.user.id = :userId
              AND (:includeArchived = true OR t.archivedAt IS NULL)
              AND (:status IS NULL OR t.status = :status)
              AND (:urgency IS NULL OR t.urgency = :urgency)
            ORDER BY t.createdAt DESC
            """)
    List<Task> findFiltered(
            @Param("userId") UUID userId,
            @Param("includeArchived") boolean includeArchived,
            @Param("status") TaskStatus status,
            @Param("urgency") Integer urgency
    );
}
