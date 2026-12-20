import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import ShareQuizControls from "../components/ShareQuizControls";
import { Badge, Button, ErrorNote, PageLoader, Panel, Spinner } from "../components/ui";

const LETTERS = ["A", "B", "C", "D"];
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function QuizPage() {
  const { id, token } = useParams();
  const isAssignment = Boolean(token);
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [error, setError] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [hints, setHints] = useState({});
  const [hintLoading, setHintLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const url = isAssignment ? `/assignments/${token}` : `/quizzes/${id}`;
    axiosClient
      .get(url)
      .then((r) => {
        if (isAssignment) {
          setAssignment(r.data);
          setQuiz(r.data.quiz);
        } else {
          setQuiz(r.data);
        }
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load this quiz."));
  }, [id, isAssignment, token]);

  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  if (error && !quiz)
    return (
      <div className="mx-auto max-w-xl px-5 pt-16">
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  if (!quiz) return <PageLoader />;

  if (assignment?.alreadySubmitted) {
    return (
      <main className="mx-auto max-w-2xl px-5 pt-10">
        <Panel className="p-8">
          <h1 className="font-display text-2xl font-semibold">Assignment already submitted</h1>
          <p className="mt-3 text-bone-dim">
            You have already submitted {assignment.title}. Your teacher can see your result.
          </p>
        </Panel>
      </main>
    );
  }

  const questions = quiz.questions;
  const total = questions.length;
  const q = questions[index];
  const answered = Object.keys(answers).length;
  const isLast = index === total - 1;
  const hint = hints[q.id];

  const getHint = async () => {
    setHintLoading(true);
    try {
      const r = await axiosClient.post("/ai/hint", { questionId: q.id });
      setHints((h) => ({ ...h, [q.id]: r.data.hint }));
    } catch {
      setHints((h) => ({ ...h, [q.id]: "A hint is not available right now." }));
    } finally {
      setHintLoading(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const endpoint = isAssignment ? `/assignments/${token}/submit` : `/quizzes/${id}/submit`;
      const r = await axiosClient.post(endpoint, {
        answers: questions.map((x) => ({ questionId: x.id, selectedOptionId: answers[x.id] ?? null })),
        timeTakenSeconds: elapsed,
      });
      navigate("/result", { state: { result: r.data, quiz } });
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit the quiz. Try again.");
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-5 pb-24 pt-10">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl font-semibold sm:text-2xl">{quiz.title}</h1>
          <p className="mt-1 text-sm text-bone-faint">
            {quiz.topic}, {quiz.difficulty.toLowerCase()}
            {quiz.caseStudy ? ", case study" : ""}
          </p>
        </div>
        <Panel className="shrink-0 px-4 py-2 text-center">
          <p className="font-display text-lg font-semibold tabular-nums">{clock(elapsed)}</p>
          <p className="text-xs text-bone-faint">elapsed</p>
        </Panel>
      </div>

      <Panel className="mt-6 p-5">
        <ShareQuizControls quiz={quiz} onPublished={(updated) => setQuiz(updated)} />
      </Panel>

      <nav aria-label="Questions" className="mt-6 flex flex-wrap gap-2">
        {questions.map((x, i) => {
          const done = answers[x.id] != null;
          return (
            <button
              key={x.id}
              onClick={() => setIndex(i)}
              aria-label={`Question ${i + 1}${done ? ", answered" : ""}`}
              aria-current={i === index}
              className={`h-9 w-9 rounded-lg border text-sm font-semibold transition ${
                i === index
                  ? "border-leaf bg-leaf text-night"
                  : done
                  ? "border-leaf/40 bg-leaf/10 text-leaf"
                  : "border-night-line text-bone-dim hover:border-leaf/40"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </nav>

      {quiz.caseStudy && (
        <Panel className="mt-6 border-leaf/30 p-6 sm:p-8">
          <Badge className="bg-leaf/15 text-leaf">Case study</Badge>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-bone-dim">{quiz.caseStudy}</p>
          <p className="mt-4 text-sm text-bone-faint">Answer all {total} questions below using this case.</p>
        </Panel>
      )}

      <Panel className="mt-6 p-6 sm:p-8">
        <p className="text-sm text-bone-faint">
          Question {index + 1} of {total}
        </p>
        {q.scenario && !quiz.caseStudy && (
          <div className="mt-4 rounded-xl border border-night-line bg-night/40 p-4 text-sm leading-relaxed text-bone-dim">
            {q.scenario}
          </div>
        )}
        <h2 className="mt-3 text-xl font-semibold leading-snug sm:text-2xl">{q.questionText}</h2>

        <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
          {q.options.map((o, i) => {
            const on = answers[q.id] === o.id;
            return (
              <button
                key={o.id}
                role="radio"
                aria-checked={on}
                onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                  on ? "border-leaf bg-leaf/10" : "border-night-line bg-night/40 hover:border-leaf/40"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                    on ? "bg-leaf text-night" : "bg-night-3 text-bone-dim"
                  }`}
                >
                  {LETTERS[i]}
                </span>
                <span className={on ? "font-medium" : "text-bone-dim"}>{o.optionText}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          {hint ? (
            <div className="rounded-xl border border-ember/40 bg-ember/10 px-4 py-3 text-sm">
              <span className="font-semibold text-ember">Hint: </span>
              {hint}
            </div>
          ) : (
            <Button variant="ghost" type="button" onClick={getHint} disabled={hintLoading}>
              {hintLoading && <Spinner />}
              {hintLoading ? "Finding a hint" : "Show a hint"}
            </Button>
          )}
        </div>
      </Panel>

      <div className="mt-6">
        <ErrorNote>{error}</ErrorNote>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setIndex(index - 1)} disabled={index === 0}>
          Previous
        </Button>
        <span className="text-sm text-bone-faint">
          {answered} of {total} answered
        </span>
        {isLast ? (
          <Button onClick={submit} disabled={submitting}>
            {submitting && <Spinner />}
            {submitting ? "Submitting" : "Submit quiz"}
          </Button>
        ) : (
          <Button onClick={() => setIndex(index + 1)}>Next</Button>
        )}
      </div>

      {isLast && answered < total && (
        <p className="mt-4 text-right text-sm text-ember">
          {total - answered} unanswered question{total - answered === 1 ? "" : "s"} will be marked wrong.
        </p>
      )}
    </main>
  );
}