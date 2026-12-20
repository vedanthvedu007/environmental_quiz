package com.environment.quiz.repository;

import com.environment.quiz.entity.Quiz;
import com.environment.quiz.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface QuizRepository extends JpaRepository<Quiz, Long> {
    Page<Quiz> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);

    List<Quiz> findAllByUserOrderByCreatedAtDesc(User user);

    List<Quiz> findByUserOrderByCreatedAtDesc(User user);

    Optional<Quiz> findByShareCodeAndPublishedTrue(String shareCode);

    @Transactional
    void deleteByUserId(Long userId);
}
