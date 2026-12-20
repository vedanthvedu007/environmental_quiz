package com.environment.quiz.mapper;

import com.environment.quiz.dto.quiz.QuestionOptionResponse;
import com.environment.quiz.dto.quiz.QuestionResponse;
import com.environment.quiz.dto.quiz.QuizHistoryItemResponse;
import com.environment.quiz.dto.quiz.QuizResponse;
import com.environment.quiz.dto.quiz.SharedQuizResponse;
import com.environment.quiz.entity.Quiz;
import com.environment.quiz.entity.QuizAttempt;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class QuizMapper {

    public QuizResponse toQuizResponse(Quiz quiz) {
        return new QuizResponse(
                quiz.getId(),
                quiz.getTitle(),
                quiz.getTopic().getName(),
                quiz.getDifficulty().name(),
                resolveQuestionType(quiz),
                quiz.getNumberOfQuestions(),
                quiz.getCaseStudy(),
                toQuestionResponses(quiz),
                quiz.getCreatedAt(),
                quiz.isPublished(),
                quiz.getShareCode(),
                quiz.getPublishedAt()
        );
    }

    public SharedQuizResponse toSharedQuizResponse(Quiz quiz) {
        return new SharedQuizResponse(
                quiz.getShareCode(),
                quiz.getTitle(),
                quiz.getTopic().getName(),
                quiz.getDifficulty().name(),
                resolveQuestionType(quiz),
                quiz.getNumberOfQuestions(),
                quiz.getCaseStudy(),
                toQuestionResponses(quiz),
                quiz.getPublishedAt()
        );
    }

    public QuizHistoryItemResponse toHistoryItem(QuizAttempt attempt) {
        return new QuizHistoryItemResponse(
                attempt.getId(),
                attempt.getQuiz().getId(),
                attempt.getQuiz().getTitle(),
                attempt.getQuiz().getTopic().getName(),
                attempt.getQuiz().getDifficulty().name(),
                attempt.getPercentage(),
                attempt.getCorrectAnswers(),
                attempt.getTotalQuestions(),
                attempt.getCreatedAt()
        );
    }

    private List<QuestionResponse> toQuestionResponses(Quiz quiz) {
        return quiz.getQuestions().stream()
                .map(q -> new QuestionResponse(
                        q.getId(),
                        q.getScenario(),
                        q.getQuestionText(),
                        q.getOptions().stream()
                                .map(o -> new QuestionOptionResponse(o.getId(), o.getOptionText()))
                                .toList()
                ))
                .toList();
    }

    private String resolveQuestionType(Quiz quiz) {
        return quiz.getCaseStudy() != null ? "CASE_STUDY" : quiz.getQuestionType().name();
    }
}
