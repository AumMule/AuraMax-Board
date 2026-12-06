package com.nexus.goal;

import com.nexus.goal.dto.GoalDto;
import com.nexus.goal.dto.MilestoneDto;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class GoalMapper {

    public GoalDto toDto(Goal goal) {
        List<MilestoneDto> milestones = goal.getMilestones().stream()
                .map(m -> new MilestoneDto(m.getId(), m.getText(), m.isCompleted()))
                .toList();

        return new GoalDto(
                goal.getId(),
                goal.getTitle(),
                goal.getDescription(),
                goal.getReferenceLink(),
                goal.getDateKey(),
                goal.getColor(),
                goal.getStatus(),
                goal.getCreatedAt().toEpochMilli(),
                milestones
        );
    }
}
