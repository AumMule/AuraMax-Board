package com.nexus.goal;

import com.nexus.common.exception.BadRequestException;
import com.nexus.common.exception.ResourceNotFoundException;
import com.nexus.goal.dto.CreateGoalRequest;
import com.nexus.goal.dto.GoalDto;
import com.nexus.goal.dto.MilestoneDto;
import com.nexus.goal.dto.MilestoneRequest;
import com.nexus.goal.dto.UpdateGoalRequest;
import com.nexus.user.User;
import com.nexus.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class GoalService {

    private static final String DEFAULT_COLOR = "#f97316";

    private final GoalRepository goalRepository;
    private final UserRepository userRepository;
    private final GoalMapper goalMapper;

    public GoalService(GoalRepository goalRepository, UserRepository userRepository, GoalMapper goalMapper) {
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
        this.goalMapper = goalMapper;
    }

    @Transactional(readOnly = true)
    public List<GoalDto> listGoals(UUID userId, String dateKey) {
        List<Goal> goals = (dateKey != null && !dateKey.isBlank())
                ? goalRepository.findAllByUserIdAndDateKeyOrderByCreatedAtAsc(userId, dateKey.trim())
                : goalRepository.findAllByUserIdOrderByDateKeyAscCreatedAtAsc(userId);
        return goals.stream().map(goalMapper::toDto).toList();
    }

    @Transactional(readOnly = true)
    public GoalDto getGoal(UUID userId, UUID goalId) {
        return goalMapper.toDto(findOwnedGoal(userId, goalId));
    }

    @Transactional
    public GoalDto createGoal(UUID userId, CreateGoalRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Goal goal = new Goal();
        goal.setUser(user);
        goal.setTitle(request.title().trim());
        goal.setDescription(request.description());
        goal.setReferenceLink(request.referenceLink());
        goal.setDateKey(request.dateKey().trim());
        goal.setColor(request.color() != null && !request.color().isBlank() ? request.color().trim() : DEFAULT_COLOR);
        goal.setStatus(request.status() != null ? request.status() : GoalStatus.active);

        if (request.milestones() != null) {
            goal.replaceMilestones(toMilestoneEntities(request.milestones()));
        }

        return goalMapper.toDto(goalRepository.save(goal));
    }

    @Transactional
    public GoalDto updateGoal(UUID userId, UUID goalId, UpdateGoalRequest request) {
        Goal goal = findOwnedGoal(userId, goalId);

        if (request.title() != null) {
            String trimmedTitle = request.title().trim();
            if (trimmedTitle.isEmpty()) {
                throw new BadRequestException("Title cannot be blank");
            }
            goal.setTitle(trimmedTitle);
        }
        if (request.description() != null) {
            goal.setDescription(request.description());
        }
        if (request.referenceLink() != null) {
            goal.setReferenceLink(request.referenceLink());
        }
        if (request.dateKey() != null) {
            goal.setDateKey(request.dateKey().trim());
        }
        if (request.color() != null && !request.color().isBlank()) {
            goal.setColor(request.color().trim());
        }
        if (request.status() != null) {
            goal.setStatus(request.status());
        }
        if (request.milestones() != null) {
            goal.replaceMilestones(toMilestoneEntities(request.milestones()));
        }

        return goalMapper.toDto(goalRepository.save(goal));
    }

    @Transactional
    public void deleteGoal(UUID userId, UUID goalId) {
        Goal goal = findOwnedGoal(userId, goalId);
        goalRepository.delete(goal);
    }

    @Transactional
    public GoalDto addMilestone(UUID userId, UUID goalId, MilestoneRequest request) {
        Goal goal = findOwnedGoal(userId, goalId);

        Milestone milestone = new Milestone();
        milestone.setGoal(goal);
        milestone.setText(request.text().trim());
        milestone.setCompleted(Boolean.TRUE.equals(request.done()));
        milestone.setPosition(goal.getMilestones().size());

        goal.getMilestones().add(milestone);
        return goalMapper.toDto(goalRepository.saveAndFlush(goal));
    }

    @Transactional
    public GoalDto updateMilestone(UUID userId, UUID goalId, UUID milestoneId, MilestoneRequest request) {
        Goal goal = findOwnedGoal(userId, goalId);
        Milestone milestone = findMilestoneInGoal(goal, milestoneId);

        milestone.setText(request.text().trim());
        if (request.done() != null) {
            milestone.setCompleted(request.done());
        }

        return goalMapper.toDto(goalRepository.save(goal));
    }

    @Transactional
    public GoalDto toggleMilestone(UUID userId, UUID goalId, UUID milestoneId) {
        Goal goal = findOwnedGoal(userId, goalId);
        Milestone milestone = findMilestoneInGoal(goal, milestoneId);

        milestone.setCompleted(!milestone.isCompleted());
        return goalMapper.toDto(goalRepository.save(goal));
    }

    @Transactional
    public GoalDto deleteMilestone(UUID userId, UUID goalId, UUID milestoneId) {
        Goal goal = findOwnedGoal(userId, goalId);
        Milestone milestone = findMilestoneInGoal(goal, milestoneId);

        goal.getMilestones().remove(milestone);
        reindexMilestones(goal.getMilestones());

        return goalMapper.toDto(goalRepository.save(goal));
    }

    private Goal findOwnedGoal(UUID userId, UUID goalId) {
        return goalRepository.findByIdAndUserId(goalId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Goal not found"));
    }

    private Milestone findMilestoneInGoal(Goal goal, UUID milestoneId) {
        return goal.getMilestones().stream()
                .filter(m -> milestoneId.equals(m.getId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Milestone not found"));
    }

    private void reindexMilestones(List<Milestone> milestones) {
        for (int i = 0; i < milestones.size(); i++) {
            milestones.get(i).setPosition(i);
        }
    }

    private List<Milestone> toMilestoneEntities(List<MilestoneDto> items) {
        List<Milestone> entities = new ArrayList<>();
        for (MilestoneDto dto : items) {
            Milestone entity = new Milestone();
            entity.setText(dto.text().trim());
            entity.setCompleted(dto.done());
            entities.add(entity);
        }
        return entities;
    }
}
