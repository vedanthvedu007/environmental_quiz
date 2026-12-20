package com.environment.quiz.service.quiz;

import com.environment.quiz.dto.quiz.AssignmentQuizResponse;
import com.environment.quiz.dto.quiz.AssignmentResponse;
import com.environment.quiz.dto.quiz.AssignmentResultResponse;
import com.environment.quiz.dto.quiz.QuizResponse;
import com.environment.quiz.entity.Quiz;
import com.environment.quiz.entity.QuizAssignment;
import com.environment.quiz.entity.QuizAttempt;
import com.environment.quiz.entity.User;
import com.environment.quiz.exception.AssignmentClosedException;
import com.environment.quiz.exception.ResourceNotFoundException;
import com.environment.quiz.mapper.QuizMapper;
import com.environment.quiz.repository.QuizAssignmentRepository;
import com.environment.quiz.repository.QuizAttemptRepository;
import com.environment.quiz.repository.QuizRepository;
import com.environment.quiz.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class QuizAssignmentService {

    private final CurrentUserProvider currentUserProvider;
    private final QuizRepository quizRepository;
    private final QuizAssignmentRepository assignmentRepository;
    private final QuizAttemptRepository attemptRepository;
    private final QuizMapper quizMapper;

    @Transactional
    public AssignmentResponse createAssignment(Long quizId, Instant dueAt) {
        User creator = currentUserProvider.getCurrentUser();
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));

        if (!quiz.getUser().getId().equals(creator.getId())) {
            throw new ResourceNotFoundException("Quiz not found with id: " + quizId);
        }
        if (dueAt != null && !dueAt.isAfter(Instant.now())) {
            throw new IllegalArgumentException("Due date must be in the future.");
        }

        QuizAssignment assignment = QuizAssignment.builder()
                .quiz(quiz)
                .creator(creator)
                .shareToken(UUID.randomUUID().toString())
                .dueAt(dueAt)
                .build();
        assignment.getQuiz().getAssignments().add(assignment);
        QuizAssignment saved = assignmentRepository.save(assignment);
        return toAssignmentResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AssignmentResponse> getMyAssignments() {
        User creator = currentUserProvider.getCurrentUser();
        return assignmentRepository.findByCreatorOrderByCreatedAtDesc(creator).stream()
                .map(this::toAssignmentResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AssignmentQuizResponse getSharedAssignment(String shareToken) {
        User student = currentUserProvider.getCurrentUser();
        QuizAssignment assignment = findByShareToken(shareToken);
        boolean alreadySubmitted = attemptRepository.existsByAssignment_IdAndUser_Id(
                assignment.getId(), student.getId());

        if (!alreadySubmitted && isClosed(assignment)) {
            throw new AssignmentClosedException("This assignment is past its due date.");
        }

        return new AssignmentQuizResponse(
                assignment.getId(),
                assignment.getQuiz().getTitle(),
                assignment.getDueAt(),
                quizMapper.toQuizResponse(assignment.getQuiz()),
                alreadySubmitted
        );
    }

    @Transactional(readOnly = true)
    public Page<AssignmentResultResponse> getResults(Long assignmentId, int page, int size) {
        User creator = currentUserProvider.getCurrentUser();
        QuizAssignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Assignment not found with id: " + assignmentId));

        if (!assignment.getCreator().getId().equals(creator.getId())) {
            throw new ResourceNotFoundException("Assignment not found with id: " + assignmentId);
        }
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Page must be non-negative and size must be between 1 and 100.");
        }

        Pageable pageable = PageRequest.of(
                page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return attemptRepository.findByAssignment_IdOrderByCreatedAtDesc(assignmentId, pageable)
                .map(this::toResult);
    }

    private QuizAssignment findByShareToken(String shareToken) {
        return assignmentRepository.findByShareToken(shareToken)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment link is invalid."));
    }

    private AssignmentResponse toAssignmentResponse(QuizAssignment assignment) {
        return new AssignmentResponse(
                assignment.getId(),
                assignment.getQuiz().getTitle(),
                assignment.getShareToken(),
                assignment.getCreatedAt(),
                assignment.getDueAt(),
                attemptRepository.countByAssignment_Id(assignment.getId())
        );
    }

    private AssignmentResultResponse toResult(QuizAttempt attempt) {
        return new AssignmentResultResponse(
                attempt.getUser().getUsername(),
                attempt.getPercentage(),
                attempt.getCorrectAnswers(),
                attempt.getTotalQuestions(),
                attempt.getCreatedAt(),
                attempt.getTimeTakenSeconds()
        );
    }

    private boolean isClosed(QuizAssignment assignment) {
        return assignment.getDueAt() != null && !Instant.now().isBefore(assignment.getDueAt());
    }
}
