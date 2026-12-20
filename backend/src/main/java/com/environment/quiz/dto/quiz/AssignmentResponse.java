package com.environment.quiz.dto.quiz;

import java.time.Instant;

public record AssignmentResponse(
        Long id,
        String quizTitle,
        String shareToken,
        Instant createdAt,
        Instant dueAt,
        long submissionCount
) {}
