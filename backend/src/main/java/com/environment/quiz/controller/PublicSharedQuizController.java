package com.environment.quiz.controller;

import com.environment.quiz.dto.quiz.QuizResultResponse;
import com.environment.quiz.dto.quiz.SharedQuizResponse;
import com.environment.quiz.dto.quiz.SharedQuizSubmissionRequest;
import com.environment.quiz.service.quiz.SharedQuizService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Public endpoints allowing anyone with a published quiz's share link to take and submit it. */
@RestController
@RequestMapping("/api/public/quizzes")
@RequiredArgsConstructor
public class PublicSharedQuizController {

    private final SharedQuizService sharedQuizService;

    @GetMapping("/{shareCode}")
    public ResponseEntity<SharedQuizResponse> getSharedQuiz(@PathVariable String shareCode) {
        return ResponseEntity.ok(sharedQuizService.getSharedQuiz(shareCode));
    }

    @PostMapping("/{shareCode}/submit")
    public ResponseEntity<QuizResultResponse> submitSharedQuiz(
            @PathVariable String shareCode,
            @Valid @RequestBody SharedQuizSubmissionRequest request) {
        return ResponseEntity.ok(sharedQuizService.submitSharedQuiz(shareCode, request));
    }
}
