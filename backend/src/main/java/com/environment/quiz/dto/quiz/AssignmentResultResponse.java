package com.environment.quiz.dto.quiz;

import java.time.LocalDateTime;

public record AssignmentResultResponse(
        String studentUsername,
        double percentage,
        int correctAnswers,
        int totalQuestions,
        LocalDateTime submittedAt,
        Long timeTakenSeconds
) {}
