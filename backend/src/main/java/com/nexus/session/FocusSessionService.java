package com.nexus.session;

import com.nexus.common.exception.BadRequestException;
import com.nexus.common.exception.ResourceNotFoundException;
import com.nexus.session.dto.CreateFocusSessionRequest;
import com.nexus.session.dto.FocusSessionDto;
import com.nexus.session.dto.UpdateFocusSessionRequest;
import com.nexus.task.Task;
import com.nexus.task.TaskRepository;
import com.nexus.user.User;
import com.nexus.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class FocusSessionService {

    private final FocusSessionRepository focusSessionRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final FocusSessionMapper focusSessionMapper;

    public FocusSessionService(
            FocusSessionRepository focusSessionRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            FocusSessionMapper focusSessionMapper
    ) {
        this.focusSessionRepository = focusSessionRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.focusSessionMapper = focusSessionMapper;
    }

    @Transactional(readOnly = true)
    public List<FocusSessionDto> listSessions(UUID userId, SessionType type, Long fromMillis, Long toMillis) {
        if (fromMillis != null && toMillis != null && fromMillis > toMillis) {
            throw new BadRequestException("'from' must not be after 'to'");
        }
        Instant from = fromMillis != null ? Instant.ofEpochMilli(fromMillis) : null;
        Instant to = toMillis != null ? Instant.ofEpochMilli(toMillis) : null;

        return focusSessionRepository.findFiltered(userId, type, from, to)
                .stream()
                .map(focusSessionMapper::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public FocusSessionDto getSession(UUID userId, UUID sessionId) {
        return focusSessionMapper.toDto(findOwnedSession(userId, sessionId));
    }

    @Transactional
    public FocusSessionDto createSession(UUID userId, CreateFocusSessionRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Instant startedAt = Instant.ofEpochMilli(request.startTime());
        Instant endedAt = request.endTime() != null
                ? Instant.ofEpochMilli(request.endTime())
                : startedAt.plusSeconds(request.duration());

        if (endedAt.isBefore(startedAt)) {
            throw new BadRequestException("endTime must not be before startTime");
        }

        Task task = resolveOwnedTask(userId, request.taskId());

        FocusSession session = new FocusSession();
        session.setUser(user);
        session.setTask(task);
        session.setType(request.type());
        session.setStartedAt(startedAt);
        session.setEndedAt(endedAt);
        session.setDurationSeconds(request.duration());
        session.setCompleted(Boolean.TRUE.equals(request.completed()));

        return focusSessionMapper.toDto(focusSessionRepository.save(session));
    }

    @Transactional
    public FocusSessionDto updateSession(UUID userId, UUID sessionId, UpdateFocusSessionRequest request) {
        FocusSession session = findOwnedSession(userId, sessionId);

        if (request.type() != null) {
            session.setType(request.type());
        }
        if (request.duration() != null) {
            session.setDurationSeconds(request.duration());
        }
        if (request.completed() != null) {
            session.setCompleted(request.completed());
        }
        if (Boolean.TRUE.equals(request.clearTaskId())) {
            session.setTask(null);
        } else if (request.taskId() != null) {
            session.setTask(resolveOwnedTask(userId, request.taskId()));
        }

        Instant nextStart = request.startTime() != null
                ? Instant.ofEpochMilli(request.startTime())
                : session.getStartedAt();
        Instant nextEnd = request.endTime() != null
                ? Instant.ofEpochMilli(request.endTime())
                : (request.startTime() != null || request.duration() != null)
                        ? nextStart.plusSeconds(session.getDurationSeconds())
                        : session.getEndedAt();

        if (nextEnd.isBefore(nextStart)) {
            throw new BadRequestException("endTime must not be before startTime");
        }

        session.setStartedAt(nextStart);
        session.setEndedAt(nextEnd);

        return focusSessionMapper.toDto(focusSessionRepository.save(session));
    }

    @Transactional
    public void deleteSession(UUID userId, UUID sessionId) {
        FocusSession session = findOwnedSession(userId, sessionId);
        focusSessionRepository.delete(session);
    }

    private FocusSession findOwnedSession(UUID userId, UUID sessionId) {
        return focusSessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Focus session not found"));
    }

    private Task resolveOwnedTask(UUID userId, UUID taskId) {
        if (taskId == null) {
            return null;
        }
        return taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
    }
}
