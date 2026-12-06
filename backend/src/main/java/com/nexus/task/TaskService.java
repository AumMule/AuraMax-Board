package com.nexus.task;

import com.nexus.common.exception.ResourceNotFoundException;
import com.nexus.task.dto.ChecklistItemDto;
import com.nexus.task.dto.CreateTaskRequest;
import com.nexus.task.dto.TaskDto;
import com.nexus.task.dto.UpdateTaskRequest;
import com.nexus.user.User;
import com.nexus.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final TaskMapper taskMapper;

    public TaskService(TaskRepository taskRepository, UserRepository userRepository, TaskMapper taskMapper) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.taskMapper = taskMapper;
    }

    @Transactional(readOnly = true)
    public List<TaskDto> listTasks(UUID userId, boolean includeArchived, TaskStatus status, Integer urgency) {
        return taskRepository.findFiltered(userId, includeArchived, status, urgency)
                .stream()
                .map(taskMapper::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskDto getTask(UUID userId, UUID taskId) {
        Task task = findOwnedTask(userId, taskId);
        return taskMapper.toDto(task);
    }

    @Transactional
    public TaskDto createTask(UUID userId, CreateTaskRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Instant now = Instant.now();
        TaskStatus initialStatus = request.status() != null ? request.status() : TaskStatus.todo;

        Task task = new Task();
        task.setUser(user);
        task.setTitle(request.title().trim());
        task.setDescription(request.description());
        task.setStatus(initialStatus);
        task.setUrgency(request.urgency() != null ? request.urgency() : 3);
        task.setImpact(request.impact() != null ? request.impact() : 3);
        task.setCoverImage(request.coverImage());
        task.setColor(request.color());
        task.setDueDate(request.dueDate() != null ? Instant.ofEpochMilli(request.dueDate()) : null);
        task.setCreatedAt(now);
        task.setStatusChangedAt(now);
        task.setCompletedAt(initialStatus == TaskStatus.done ? now : null);

        if (request.tags() != null) {
            task.setTags(request.tags());
        }
        if (request.checklists() != null) {
            task.replaceChecklists(toChecklistEntities(request.checklists()));
        }

        return taskMapper.toDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto updateTask(UUID userId, UUID taskId, UpdateTaskRequest request) {
        Task task = findOwnedTask(userId, taskId);

        if (request.title() != null) {
            task.setTitle(request.title().trim());
        }
        if (request.description() != null) {
            task.setDescription(request.description());
        }
        if (request.urgency() != null) {
            task.setUrgency(request.urgency());
        }
        if (request.impact() != null) {
            task.setImpact(request.impact());
        }
        if (request.coverImage() != null) {
            task.setCoverImage(request.coverImage());
        }
        if (request.color() != null) {
            task.setColor(request.color());
        }
        if (Boolean.TRUE.equals(request.clearDueDate())) {
            task.setDueDate(null);
        } else if (request.dueDate() != null) {
            task.setDueDate(Instant.ofEpochMilli(request.dueDate()));
        }
        if (request.tags() != null) {
            task.setTags(request.tags());
        }
        if (request.checklists() != null) {
            task.replaceChecklists(toChecklistEntities(request.checklists()));
        }
        if (request.status() != null && request.status() != task.getStatus()) {
            applyStatusTransition(task, request.status());
        }

        return taskMapper.toDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto updateStatus(UUID userId, UUID taskId, TaskStatus newStatus) {
        Task task = findOwnedTask(userId, taskId);
        applyStatusTransition(task, newStatus);
        return taskMapper.toDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto archiveTask(UUID userId, UUID taskId) {
        Task task = findOwnedTask(userId, taskId);
        if (task.getArchivedAt() == null) {
            task.setArchivedAt(Instant.now());
        }
        return taskMapper.toDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto restoreTask(UUID userId, UUID taskId) {
        Task task = findOwnedTask(userId, taskId);
        if (task.getArchivedAt() != null) {
            task.setArchivedAt(null);
            task.setStatusChangedAt(Instant.now());
        }
        return taskMapper.toDto(taskRepository.save(task));
    }

    @Transactional
    public void deleteTask(UUID userId, UUID taskId) {
        Task task = findOwnedTask(userId, taskId);
        taskRepository.delete(task);
    }

    private Task findOwnedTask(UUID userId, UUID taskId) {
        return taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
    }

    private void applyStatusTransition(Task task, TaskStatus newStatus) {
        Instant now = Instant.now();
        TaskStatus previous = task.getStatus();
        task.setStatus(newStatus);
        task.setStatusChangedAt(now);
        if (newStatus == TaskStatus.done) {
            if (previous != TaskStatus.done || task.getCompletedAt() == null) {
                task.setCompletedAt(now);
            }
        } else {
            task.setCompletedAt(null);
        }
    }

    private List<ChecklistItem> toChecklistEntities(List<ChecklistItemDto> items) {
        List<ChecklistItem> entities = new ArrayList<>();
        for (ChecklistItemDto dto : items) {
            ChecklistItem entity = new ChecklistItem();
            entity.setText(dto.text().trim());
            entity.setCompleted(dto.completed());
            entities.add(entity);
        }
        return entities;
    }
}
