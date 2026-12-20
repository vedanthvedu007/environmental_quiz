package com.environment.quiz.dto.quiz;

import java.time.LocalDateTime;

public record ParticipantLeaderboardEntry(
        int rank,
        Long attemptId,
        String participantName,
        int score,
        int totalQuestions,
        double percentage,
        Long timeTakenSeconds,
        LocalDateTime submittedAt
) {}
