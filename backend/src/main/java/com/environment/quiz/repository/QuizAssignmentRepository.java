package com.environment.quiz.repository;

import com.environment.quiz.entity.QuizAssignment;
import com.environment.quiz.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface QuizAssignmentRepository extends JpaRepository<QuizAssignment, Long> {
    Optional<QuizAssignment> findByShareToken(String shareToken);

    List<QuizAssignment> findByCreatorOrderByCreatedAtDesc(User creator);

    @Transactional
    void deleteByCreator_Id(Long creatorId);
}
