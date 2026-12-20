package com.environment.quiz.dto.quiz;

import java.time.Instant;

public record AssignmentQuizResponse(
        Long id,
        String title,
        Instant dueAt,
        QuizResponse quiz,
        boolean alreadySubmitted
) {}
