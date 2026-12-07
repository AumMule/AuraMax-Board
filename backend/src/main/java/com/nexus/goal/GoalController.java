package com.nexus.goal;

import com.nexus.goal.dto.CreateGoalRequest;
import com.nexus.goal.dto.GoalDto;
import com.nexus.goal.dto.MilestoneRequest;
import com.nexus.goal.dto.UpdateGoalRequest;
import com.nexus.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/goals")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    public ResponseEntity<List<GoalDto>> listGoals(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String dateKey
    ) {
        return ResponseEntity.ok(goalService.listGoals(principal.getId(), dateKey));
    }

    @GetMapping("/{id}")
    public ResponseEntity<GoalDto> getGoal(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(goalService.getGoal(principal.getId(), id));
    }

    @PostMapping
    public ResponseEntity<GoalDto> createGoal(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateGoalRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(goalService.createGoal(principal.getId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<GoalDto> updateGoal(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateGoalRequest request
    ) {
        return ResponseEntity.ok(goalService.updateGoal(principal.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGoal(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        goalService.deleteGoal(principal.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{goalId}/milestones")
    public ResponseEntity<GoalDto> addMilestone(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID goalId,
            @Valid @RequestBody MilestoneRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(goalService.addMilestone(principal.getId(), goalId, request));
    }

    @PutMapping("/{goalId}/milestones/{milestoneId}")
    public ResponseEntity<GoalDto> updateMilestone(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID goalId,
            @PathVariable UUID milestoneId,
            @Valid @RequestBody MilestoneRequest request
    ) {
        return ResponseEntity.ok(goalService.updateMilestone(principal.getId(), goalId, milestoneId, request));
    }

    @PatchMapping("/{goalId}/milestones/{milestoneId}/toggle")
    public ResponseEntity<GoalDto> toggleMilestone(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID goalId,
            @PathVariable UUID milestoneId
    ) {
        return ResponseEntity.ok(goalService.toggleMilestone(principal.getId(), goalId, milestoneId));
    }

    @DeleteMapping("/{goalId}/milestones/{milestoneId}")
    public ResponseEntity<GoalDto> deleteMilestone(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID goalId,
            @PathVariable UUID milestoneId
    ) {
        return ResponseEntity.ok(goalService.deleteMilestone(principal.getId(), goalId, milestoneId));
    }
}
