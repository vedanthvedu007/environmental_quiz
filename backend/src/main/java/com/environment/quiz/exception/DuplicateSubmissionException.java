package com.environment.quiz.exception;

/** Thrown when an identical submission token is submitted more than once for a quiz. */
public class DuplicateSubmissionException extends RuntimeException {
    public DuplicateSubmissionException(String message) {
        super(message);
    }
}
