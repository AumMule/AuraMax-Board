package com.nexus.task;

import com.nexus.task.dto.ChecklistItemDto;
import com.nexus.task.dto.TaskDto;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class TaskMapper {

    public TaskDto toDto(Task task) {
        List<ChecklistItemDto> checklists = task.getChecklists().stream()
                .map(item -> new ChecklistItemDto(item.getId(), item.getText(), item.isCompleted()))
                .toList();

        return new TaskDto(
                task.getId(),
                task.getTitle(),
                task.getStatus(),
                task.getUrgency(),
                task.getImpact(),
                task.getCreatedAt().toEpochMilli(),
                task.getStatusChangedAt().toEpochMilli(),
                checklists,
                task.getDescription(),
                List.copyOf(task.getTags()),
                task.getCoverImage(),
                task.getColor(),
                task.getDueDate() != null ? task.getDueDate().toEpochMilli() : null,
                task.getCompletedAt() != null ? task.getCompletedAt().toEpochMilli() : null,
                task.getArchivedAt() != null ? task.getArchivedAt().toEpochMilli() : null
        );
    }
}
