package com.nexus.session;

import com.nexus.security.UserPrincipal;
import com.nexus.session.dto.CreateFocusSessionRequest;
import com.nexus.session.dto.FocusSessionDto;
import com.nexus.session.dto.UpdateFocusSessionRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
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
@RequestMapping("/api/focus-sessions")
public class FocusSessionController {

    private final FocusSessionService focusSessionService;

    public FocusSessionController(FocusSessionService focusSessionService) {
        this.focusSessionService = focusSessionService;
    }

    @GetMapping
    public ResponseEntity<List<FocusSessionDto>> listSessions(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) SessionType type,
            @RequestParam(required = false) Long from,
            @RequestParam(required = false) Long to
    ) {
        return ResponseEntity.ok(focusSessionService.listSessions(principal.getId(), type, from, to));
    }

    @GetMapping("/{id}")
    public ResponseEntity<FocusSessionDto> getSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(focusSessionService.getSession(principal.getId(), id));
    }

    @PostMapping
    public ResponseEntity<FocusSessionDto> createSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateFocusSessionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(focusSessionService.createSession(principal.getId(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<FocusSessionDto> updateSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateFocusSessionRequest request
    ) {
        return ResponseEntity.ok(focusSessionService.updateSession(principal.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        focusSessionService.deleteSession(principal.getId(), id);
        return ResponseEntity.noContent().build();
    }
}
