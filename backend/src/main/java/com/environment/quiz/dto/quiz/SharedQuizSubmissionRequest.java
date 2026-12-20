package com.environment.quiz.dto.quiz;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SharedQuizSubmissionRequest(

        @NotBlank(message = "Please enter your name")
        @Size(min = 2, max = 60, message = "Name must be between 2 and 60 characters")
        String participantName,

        @NotBlank(message = "Submission token is required")
        @Size(max = 64, message = "Invalid submission token")
        String submissionToken,

        @NotEmpty(message = "Answers cannot be empty")
        List<@Valid SubmitAnswerRequest> answers,

        @Min(value = 0, message = "Time taken cannot be negative")
        Long timeTakenSeconds
) {}
