package com.environment.quiz.dto.quiz;

import jakarta.validation.constraints.Future;

import java.time.Instant;

public record CreateAssignmentRequest(
        @Future(message = "Due date must be in the future")
        Instant dueAt
) {}
