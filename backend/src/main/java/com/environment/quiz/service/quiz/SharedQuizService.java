package com.environment.quiz.service.quiz;

import com.environment.quiz.dto.quiz.QuizResultResponse;
import com.environment.quiz.dto.quiz.SharedQuizResponse;
import com.environment.quiz.dto.quiz.SharedQuizSubmissionRequest;
import com.environment.quiz.entity.Quiz;
import com.environment.quiz.exception.DuplicateSubmissionException;
import com.environment.quiz.exception.ResourceNotFoundException;
import com.environment.quiz.mapper.QuizMapper;
import com.environment.quiz.repository.QuizAttemptRepository;
import com.environment.quiz.repository.QuizRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Public operations for participants accessing and submitting a published quiz via share code. */
@Service
@RequiredArgsConstructor
public class SharedQuizService {

    private final QuizRepository quizRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final QuizSubmissionService quizSubmissionService;
    private final QuizMapper quizMapper;

    @Transactional(readOnly = true)
    public SharedQuizResponse getSharedQuiz(String shareCode) {
        Quiz quiz = findPublishedQuiz(shareCode);
        return quizMapper.toSharedQuizResponse(quiz);
    }

    @Transactional
    public QuizResultResponse submitSharedQuiz(String shareCode, SharedQuizSubmissionRequest request) {
        Quiz quiz = findPublishedQuiz(shareCode);

        String trimmedName = request.participantName().trim();
        if (trimmedName.length() < 2) {
            throw new IllegalArgumentException("Name must be at least 2 characters.");
        }

        String token = request.submissionToken().trim();
        if (quizAttemptRepository.findByQuizIdAndSubmissionToken(quiz.getId(), token).isPresent()) {
            throw new DuplicateSubmissionException("This quiz attempt has already been submitted.");
        }

        try {
            return quizSubmissionService.gradeAndPersistAttempt(
                    quiz,
                    null,
                    null,
                    trimmedName,
                    token,
                    request.answers(),
                    request.timeTakenSeconds()
            );
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateSubmissionException("This quiz attempt has already been submitted.");
        }
    }

    private Quiz findPublishedQuiz(String shareCode) {
        if (shareCode == null || shareCode.isBlank()) {
            throw new ResourceNotFoundException("Shared quiz not found.");
        }
        return quizRepository.findByShareCodeAndPublishedTrue(shareCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Shared quiz not found or no longer published."));
    }
}
