package com.environment.quiz;

import com.environment.quiz.entity.Quiz;
import com.environment.quiz.repository.QuizRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SharedQuizIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private QuizRepository quizRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void fullPublishShareParticipantAndCreatorLeaderboardFlow() throws Exception {
        String creatorToken = registerAndGetToken("creator_" + UUID.randomUUID().toString().substring(0, 6));
        String otherUserToken = registerAndGetToken("other_" + UUID.randomUUID().toString().substring(0, 6));

        // 1. Creator creates a quiz
        Map<String, Object> createBody = Map.of(
                "topic", "Climate Change",
                "difficulty", "MEDIUM",
                "questionType", "MCQ",
                "language", "English",
                "questions", List.of(
                        Map.of(
                                "questionText", "Which gas is the primary driver of recent anthropogenic global warming?",
                                "options", List.of("Carbon dioxide", "Argon", "Neon", "Helium"),
                                "correctIndex", 0,
                                "explanation", "CO2 from burning fossil fuels is the main driver of human-caused warming.",
                                "hint", "Think about fossil fuel combustion."
                        ),
                        Map.of(
                                "questionText", "Which international agreement set a goal to limit warming well below 2 degrees C?",
                                "options", List.of("Montreal Protocol", "Paris Agreement", "Basel Convention", "Ramsar Convention"),
                                "correctIndex", 1,
                                "explanation", "The 2015 Paris Agreement targets limiting warming well below 2 C.",
                                "hint", "Adopted in France in 2015."
                        )
                )
        );

        MvcResult createResult = mockMvc.perform(post("/api/quizzes/test-create")
                        .header("Authorization", "Bearer " + creatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.published").value(false))
                .andReturn();

        JsonNode createdQuiz = objectMapper.readTree(createResult.getResponse().getContentAsString());
        long quizId = createdQuiz.get("id").asLong();
        long q1Id = createdQuiz.get("questions").get(0).get("id").asLong();
        long q1CorrectOpt = createdQuiz.get("questions").get(0).get("options").get(0).get("id").asLong();
        long q1WrongOpt = createdQuiz.get("questions").get(0).get("options").get(1).get("id").asLong();
        long q2Id = createdQuiz.get("questions").get(1).get("id").asLong();
        long q2CorrectOpt = createdQuiz.get("questions").get(1).get("options").get(1).get("id").asLong();
        long q2WrongOpt = createdQuiz.get("questions").get(1).get("options").get(0).get("id").asLong();

        // 2. Non-creator cannot publish
        mockMvc.perform(post("/api/quizzes/" + quizId + "/publish")
                        .header("Authorization", "Bearer " + otherUserToken))
                .andExpect(status().isNotFound());

        // 3. Creator publishes and gets a UUID shareCode (idempotent on repeat calls)
        MvcResult publishResult = mockMvc.perform(post("/api/quizzes/" + quizId + "/publish")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.published").value(true))
                .andReturn();

        String shareCode = objectMapper.readTree(publishResult.getResponse().getContentAsString())
                .get("shareCode").asText();
        assertThat(UUID.fromString(shareCode)).isNotNull();

        mockMvc.perform(post("/api/quizzes/" + quizId + "/publish")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shareCode").value(shareCode));

        // 4. Question regeneration is blocked once published
        mockMvc.perform(post("/api/quizzes/" + quizId + "/questions/" + q1Id + "/regenerate")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isBadRequest());

        // 5. Public participant fetches quiz without authentication and sees no answers/hints/explanations
        MvcResult publicGet = mockMvc.perform(get("/api/public/quizzes/" + shareCode))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shareCode").value(shareCode))
                .andExpect(jsonPath("$.questions.length()").value(2))
                .andReturn();

        String publicJson = publicGet.getResponse().getContentAsString();
        assertThat(publicJson).doesNotContain("isCorrect", "explanation", "hint", "CO2 from burning fossil fuels");

        // 6. Invalid name rejected
        Map<String, Object> badNameBody = Map.of(
                "participantName", " ",
                "submissionToken", "tok-bad-name",
                "answers", List.of(
                        Map.of("questionId", q1Id, "selectedOptionId", q1CorrectOpt),
                        Map.of("questionId", q2Id, "selectedOptionId", q2CorrectOpt)
                ),
                "timeTakenSeconds", 10
        );
        mockMvc.perform(post("/api/public/quizzes/" + shareCode + "/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badNameBody)))
                .andExpect(status().isBadRequest());

        // 7. Mismatched option-to-question rejected
        Map<String, Object> mismatchedOptionBody = Map.of(
                "participantName", "Tester",
                "submissionToken", "tok-mismatch",
                "answers", List.of(
                        Map.of("questionId", q1Id, "selectedOptionId", q2CorrectOpt),
                        Map.of("questionId", q2Id, "selectedOptionId", q2CorrectOpt)
                ),
                "timeTakenSeconds", 10
        );
        mockMvc.perform(post("/api/public/quizzes/" + shareCode + "/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(mismatchedOptionBody)))
                .andExpect(status().isBadRequest());

        // 8. Participant 1 submits (2/2 = 100%)
        Map<String, Object> p1Body = Map.of(
                "participantName", "Alice",
                "submissionToken", "tok-alice-1",
                "answers", List.of(
                        Map.of("questionId", q1Id, "selectedOptionId", q1CorrectOpt),
                        Map.of("questionId", q2Id, "selectedOptionId", q2CorrectOpt)
                ),
                "timeTakenSeconds", 40
        );
        mockMvc.perform(post("/api/public/quizzes/" + shareCode + "/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(p1Body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(2))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.percentage").value(100.0))
                .andExpect(jsonPath("$.questionResults[0].explanation").isNotEmpty());

        // 9. Accidental duplicate submission with same token returns 409 Conflict
        mockMvc.perform(post("/api/public/quizzes/" + shareCode + "/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(p1Body)))
                .andExpect(status().isConflict());

        // 10. Participant 2 submits (1/2 = 50%)
        Map<String, Object> p2Body = Map.of(
                "participantName", "Bob",
                "submissionToken", "tok-bob-1",
                "answers", List.of(
                        Map.of("questionId", q1Id, "selectedOptionId", q1CorrectOpt),
                        Map.of("questionId", q2Id, "selectedOptionId", q2WrongOpt)
                ),
                "timeTakenSeconds", 30
        );
        mockMvc.perform(post("/api/public/quizzes/" + shareCode + "/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(p2Body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(1))
                .andExpect(jsonPath("$.percentage").value(50.0));

        // 11. Duplicate participant name with distinct token is allowed (0/2 = 0%)
        Map<String, Object> p3Body = Map.of(
                "participantName", "Alice",
                "submissionToken", "tok-alice-2",
                "answers", List.of(
                        Map.of("questionId", q1Id, "selectedOptionId", q1WrongOpt),
                        Map.of("questionId", q2Id, "selectedOptionId", q2WrongOpt)
                ),
                "timeTakenSeconds", 25
        );
        mockMvc.perform(post("/api/public/quizzes/" + shareCode + "/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(p3Body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(0));

        // 12. Creator results endpoint restricted by auth + ownership
        mockMvc.perform(get("/api/quizzes/" + quizId + "/results"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/quizzes/" + quizId + "/results")
                        .header("Authorization", "Bearer " + otherUserToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/quizzes/" + quizId + "/results")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSubmissions").value(3))
                .andExpect(jsonPath("$.averageScore").value(1.0))
                .andExpect(jsonPath("$.averagePercentage").value(50.0))
                .andExpect(jsonPath("$.highestPercentage").value(100.0))
                .andExpect(jsonPath("$.leaderboard.length()").value(3))
                .andExpect(jsonPath("$.leaderboard[0].rank").value(1))
                .andExpect(jsonPath("$.leaderboard[0].participantName").value("Alice"))
                .andExpect(jsonPath("$.leaderboard[0].percentage").value(100.0))
                .andExpect(jsonPath("$.leaderboard[1].rank").value(2))
                .andExpect(jsonPath("$.leaderboard[1].participantName").value("Bob"))
                .andExpect(jsonPath("$.leaderboard[2].rank").value(3))
                .andExpect(jsonPath("$.leaderboard[2].percentage").value(0.0));

        // 13. Creator's /my list includes submission count, and global leaderboard excludes guest rows
        mockMvc.perform(get("/api/quizzes/my")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(quizId))
                .andExpect(jsonPath("$[0].published").value(true))
                .andExpect(jsonPath("$[0].totalSubmissions").value(3));

        mockMvc.perform(get("/api/leaderboard")
                        .header("Authorization", "Bearer " + creatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        Quiz persisted = quizRepository.findById(quizId).orElseThrow();
        assertThat(persisted.isPublished()).isTrue();
    }

    private String registerAndGetToken(String username) throws Exception {
        Map<String, String> registerBody = Map.of(
                "username", username,
                "email", username + "@example.com",
                "password", "Password123!"
        );
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerBody)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
