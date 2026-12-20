package com.environment.quiz.service.quiz;

import com.environment.quiz.dto.quiz.*;
import com.environment.quiz.entity.*;
import com.environment.quiz.exception.AssignmentAlreadySubmittedException;
import com.environment.quiz.exception.AssignmentClosedException;
import com.environment.quiz.exception.ResourceNotFoundException;
import com.environment.quiz.repository.*;
import com.environment.quiz.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class QuizSubmissionService {

    private final CurrentUserProvider currentUserProvider;
    private final QuizRepository quizRepository;
    private final QuizAssignmentRepository quizAssignmentRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final QuizAttemptRepository quizAttemptRepository;

    @Transactional
    public QuizResultResponse submitQuiz(Long quizId, QuizSubmissionRequest request) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));

        User user = currentUserProvider.getCurrentUser();
        return gradeAndPersistAttempt(quiz, user, null, null, null, request.answers(), request.timeTakenSeconds());
    }

    @Transactional
    public QuizResultResponse submitAssignment(String shareToken, QuizSubmissionRequest request) {
        User student = currentUserProvider.getCurrentUser();
        QuizAssignment assignment = quizAssignmentRepository.findByShareToken(shareToken)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment link is invalid."));

        if (quizAttemptRepository.existsByAssignment_IdAndUser_Id(assignment.getId(), student.getId())) {
            throw new AssignmentAlreadySubmittedException("You have already submitted this assignment.");
        }
        if (assignment.getDueAt() != null && !Instant.now().isBefore(assignment.getDueAt())) {
            throw new AssignmentClosedException("This assignment is past its due date.");
        }

        return gradeAndPersistAttempt(
                assignment.getQuiz(),
                student,
                assignment,
                null,
                null,
                request.answers(),
                request.timeTakenSeconds()
        );
    }

    /**
     * Validates submitted answers against the quiz's questions and options, computes the score
     * on the backend, and persists the attempt for either a logged-in user or a link participant.
     */
    @Transactional
    public QuizResultResponse gradeAndPersistAttempt(Quiz quiz,
                                                     User user,
                                                     QuizAssignment assignment,
                                                     String participantName,
                                                     String submissionToken,
                                                     List<SubmitAnswerRequest> answers,
                                                     Long timeTakenSeconds) {
        if (timeTakenSeconds != null && timeTakenSeconds < 0) {
            throw new IllegalArgumentException("Time taken cannot be negative");
        }

        Map<Long, Question> questionById = new HashMap<>();
        for (Question q : quiz.getQuestions()) {
            questionById.put(q.getId(), q);
        }

        int correctCount = 0;
        int total = quiz.getQuestions().size();

        QuizAttempt attempt = QuizAttempt.builder()
                .user(user)
                .assignment(assignment)
                .participantName(participantName)
                .submissionToken(submissionToken)
                .quiz(quiz)
                .totalQuestions(total)
                .timeTakenSeconds(timeTakenSeconds)
                .build();

        List<QuestionResultResponse> questionResults = new ArrayList<>();
        Set<Long> seenQuestionIds = new HashSet<>();

        for (SubmitAnswerRequest answer : answers) {
            if (!seenQuestionIds.add(answer.questionId())) {
                throw new IllegalArgumentException("Duplicate answer for question id " + answer.questionId());
            }

            Question question = questionById.get(answer.questionId());
            if (question == null) {
                throw new IllegalArgumentException(
                        "Question id " + answer.questionId() + " does not belong to quiz " + quiz.getId());
            }

            QuestionOption correctOption = question.getOptions().stream()
                    .filter(QuestionOption::isCorrect)
                    .findFirst()
                    .orElseThrow(() -> new IllegalStateException(
                            "Question " + question.getId() + " has no correct option configured"));

            QuestionOption selectedOption = null;
            boolean isCorrect = false;

            if (answer.selectedOptionId() != null) {
                selectedOption = questionOptionRepository.findById(answer.selectedOptionId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Option not found with id: " + answer.selectedOptionId()));
                if (!selectedOption.getQuestion().getId().equals(question.getId())) {
                    throw new IllegalArgumentException(
                            "Option id " + answer.selectedOptionId()
                                    + " does not belong to question " + question.getId());
                }
                isCorrect = selectedOption.getId().equals(correctOption.getId());
            }

            if (isCorrect) correctCount++;

            UserAnswer userAnswer = UserAnswer.builder()
                    .quizAttempt(attempt)
                    .question(question)
                    .selectedOption(selectedOption)
                    .correct(isCorrect)
                    .build();
            attempt.getUserAnswers().add(userAnswer);

            questionResults.add(new QuestionResultResponse(
                    question.getId(),
                    question.getScenario(),
                    question.getQuestionText(),
                    selectedOption != null ? selectedOption.getOptionText() : null,
                    correctOption.getOptionText(),
                    isCorrect,
                    question.getExplanation()
            ));
        }

        int incorrectCount = total - correctCount;
        double percentage = total == 0 ? 0.0 : (correctCount * 100.0) / total;

        attempt.setCorrectAnswers(correctCount);
        attempt.setIncorrectAnswers(incorrectCount);
        attempt.setPercentage(percentage);

        QuizAttempt saved = quizAttemptRepository.save(attempt);

        return new QuizResultResponse(
                saved.getId(),
                correctCount,
                total,
                percentage,
                correctCount,
                incorrectCount,
                timeTakenSeconds,
                questionResults,
                buildPerformanceSummary(percentage)
        );
    }

    // Simple, honest summary — no unsupported claims (Section 10)
    private String buildPerformanceSummary(double percentage) {
        if (percentage >= 80) {
            return "Strong performance overall.";
        } else if (percentage >= 50) {
            return "Solid attempt, with room to improve in some areas.";
        } else {
            return "This topic needs more review — consider trying again.";
        }
    }
}
