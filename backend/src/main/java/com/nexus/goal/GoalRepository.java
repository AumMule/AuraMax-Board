package com.nexus.goal;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GoalRepository extends JpaRepository<Goal, UUID> {
    List<Goal> findAllByUserIdOrderByDateKeyAscCreatedAtAsc(UUID userId);
    List<Goal> findAllByUserIdAndDateKeyOrderByCreatedAtAsc(UUID userId, String dateKey);
    Optional<Goal> findByIdAndUserId(UUID id, UUID userId);
}
