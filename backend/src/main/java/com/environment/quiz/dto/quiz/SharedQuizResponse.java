package com.environment.quiz.dto.quiz;

import java.time.LocalDateTime;
import java.util.List;

/** Public view of a published quiz returned to link participants (never includes answers). */
public record SharedQuizResponse(
        String shareCode,
        String title,
        String topic,
        String difficulty,
        String questionType,
        int numberOfQuestions,
        String caseStudy,
        List<QuestionResponse> questions,
        LocalDateTime publishedAt
) {}
