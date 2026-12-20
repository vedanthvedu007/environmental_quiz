package com.environment.quiz.exception;

public class AssignmentAlreadySubmittedException extends RuntimeException {
    public AssignmentAlreadySubmittedException(String message) {
        super(message);
    }
}
