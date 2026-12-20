package com.environment.quiz.controller;

import com.environment.quiz.dto.quiz.AssignmentQuizResponse;
import com.environment.quiz.dto.quiz.AssignmentResponse;
import com.environment.quiz.dto.quiz.AssignmentResultResponse;
import com.environment.quiz.dto.quiz.CreateAssignmentRequest;
import com.environment.quiz.dto.quiz.QuizResultResponse;
import com.environment.quiz.dto.quiz.QuizSubmissionRequest;
import com.environment.quiz.service.quiz.QuizAssignmentService;
import com.environment.quiz.service.quiz.QuizSubmissionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assignments")
@RequiredArgsConstructor
public class QuizAssignmentController {

    private final QuizAssignmentService assignmentService;
    private final QuizSubmissionService submissionService;

    @GetMapping
    public List<AssignmentResponse> getMyAssignments() {
        return assignmentService.getMyAssignments();
    }

    @PostMapping("/quiz/{quizId}")
    public ResponseEntity<AssignmentResponse> createAssignment(
            @PathVariable Long quizId,
            @Valid @RequestBody CreateAssignmentRequest request) {
        AssignmentResponse response = assignmentService.createAssignment(quizId, request.dueAt());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{shareToken}")
    public AssignmentQuizResponse getSharedAssignment(@PathVariable String shareToken) {
        return assignmentService.getSharedAssignment(shareToken);
    }

    @PostMapping("/{shareToken}/submit")
    public QuizResultResponse submitAssignment(
            @PathVariable String shareToken,
            @Valid @RequestBody QuizSubmissionRequest request) {
        return submissionService.submitAssignment(shareToken, request);
    }

    @GetMapping("/{assignmentId}/results")
    public Page<AssignmentResultResponse> getResults(
            @PathVariable Long assignmentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        return assignmentService.getResults(assignmentId, page, size);
    }
}
