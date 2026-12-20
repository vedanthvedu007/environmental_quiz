package com.environment.quiz.dto.quiz;

import java.time.LocalDateTime;
import java.util.List;

public record CreatorQuizResultsResponse(
        Long quizId,
        String title,
        String topic,
        String difficulty,
        int totalQuestions,
        boolean published,
        String shareCode,
        LocalDateTime publishedAt,
        long totalSubmissions,
        double averageScore,
        double averagePercentage,
        double highestPercentage,
        List<ParticipantLeaderboardEntry> leaderboard
) {}
