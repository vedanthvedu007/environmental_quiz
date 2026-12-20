package com.environment.quiz.dto.quiz;

import java.time.LocalDateTime;

public record CreatorQuizSummaryResponse(
        Long id,
        String title,
        String topic,
        String difficulty,
        String questionType,
        int numberOfQuestions,
        boolean published,
        String shareCode,
        long totalSubmissions,
        LocalDateTime createdAt,
        LocalDateTime publishedAt
) {}
