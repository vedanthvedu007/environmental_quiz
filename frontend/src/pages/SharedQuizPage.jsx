import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { Badge, Button, ErrorNote, Field, PageLoader, Panel, Ring, Segmented, Spinner, scoreText } from "../components/ui";

const LETTERS = ["A", "B", "C", "D"];
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const duration = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

function createSubmissionToken() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function SharedQuizPage() {
  const { shareCode } = useParams();
  const storageKey = `shared_quiz_result_${shareCode}`;

  const [quiz, setQuiz] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const [participantName, setParticipantName] = useState("");
  const [nameError, setNameError] = useState(null);
  const [started, setStarted] = useState(false);
  const [submissionToken, setSubmissionToken] = useState(() => createSubmissionToken());

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const [result, setResult] = useState(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    axiosClient
      .get(`/public/quizzes/${shareCode}`)
      .then((r) => setQuiz(r.data))
      .catch((err) => {
        setLoadError(
          err.response?.data?.message || "This shared quiz link is invalid or is no longer published."
        );
      });
  }, [shareCode]);

  useEffect(() => {
    if (!started || result) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [started, result]);

  const handleStart = (e) => {
    e.preventDefault();
    const trimmed = participantName.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setNameError("Please enter your name (2 to 60 characters).");
      return;
    }
    setNameError(null);
    setParticipantName(trimmed);
    setSubmissionToken(createSubmissionToken());
    setStarted(true);
  };

  const handleSubmit = async () => {
    if (submitting || result) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        participantName: participantName.trim(),
        submissionToken,
        answers: quiz.questions.map((x) => ({
          questionId: x.id,
          selectedOptionId: answers[x.id] ?? null,
        })),
        timeTakenSeconds: elapsed,
      };
      const res = await axiosClient.post(`/public/quizzes/${shareCode}/submit`, payload);
      const saved = { participantName: participantName.trim(), data: res.data };
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(saved));
      } catch {
        // Ignore sessionStorage errors in restricted browser modes
      }
      setResult(saved);
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Could not submit your answers. Please try again.");
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <main className="mx-auto max-w-xl px-5 pt-20">
        <Panel className="p-8 text-center">
          <p className="font-display text-lg font-extrabold tracking-tight">
            eco<span className="text-leaf">quiz</span>
          </p>
          <h1 className="mt-4 font-display text-2xl font-semibold">Quiz unavailable</h1>
          <div className="mt-4">
            <ErrorNote>{loadError}</ErrorNote>
          </div>
        </Panel>
      </main>
    );
  }

  if (!quiz) return <PageLoader />;

  // Stage 3: Submitted result screen
  if (result) {
    const r = result.data;
    const all = Array.isArray(r.questionResults) ? r.questionResults : [];
    const shown = all.filter((x) => (filter === "all" ? true : filter === "correct" ? x.correct : !x.correct));
    const pct = r.percentage;

    const tiles = [
      ["Correct", r.correct, "text-leaf"],
      ["Incorrect", r.incorrect, "text-clay"],
      ["Time taken", r.timeTakenSeconds != null ? duration(r.timeTakenSeconds) : "n/a", "text-bone"],
    ];

    return (
      <main className="mx-auto max-w-4xl px-5 pb-24 pt-10">
        <div className="mb-6 flex items-center justify-between">
          <p className="font-display text-lg font-extrabold tracking-tight">
            eco<span className="text-leaf">quiz</span>
          </p>
          <Badge className="bg-leaf/15 text-leaf">Participant: {result.participantName}</Badge>
        </div>

        <Panel className="grid items-center gap-8 p-8 md:grid-cols-[auto_1fr]">
          <div className="mx-auto">
            <Ring value={pct} size={180} stroke={14}>
              <span className={`font-display text-5xl font-extrabold ${scoreText(pct)}`}>
                {pct.toFixed(0)}
                <span className="text-2xl text-bone-dim">%</span>
              </span>
            </Ring>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-bone-faint">{quiz.title}</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
              {r.score} of {r.total} correct
            </h1>
            <p className="mt-2 text-bone-dim">{r.performanceSummary}</p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {tiles.map(([label, value, tone]) => (
                <div key={label} className="rounded-xl border border-night-line bg-night/40 p-4">
                  <p className="text-xs text-bone-faint">{label}</p>
                  <p className={`mt-1 font-display text-xl font-semibold ${tone}`}>{value}</p>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold">Answer review</h2>
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              ["all", `All ${all.length}`],
              ["wrong", `Incorrect ${r.incorrect}`],
              ["correct", `Correct ${r.correct}`],
            ]}
          />
        </div>

        <ul className="mt-5 space-y-3">
          {shown.length === 0 && <li className="text-bone-dim">No questions in this view.</li>}
          {shown.map((x) => (
            <Panel as="li" key={x.questionId} className="p-6">
              {x.scenario && (
                <div className="mb-4 rounded-xl border border-leaf/30 bg-leaf/5 px-4 py-3 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-leaf">Scenario</p>
                  <p className="mt-1 leading-relaxed text-bone-dim">{x.scenario}</p>
                </div>
              )}
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-semibold leading-snug">{x.questionText}</h3>
                <Badge className={x.correct ? "bg-leaf/15 text-leaf" : "bg-clay/15 text-clay"}>
                  {x.correct ? "Correct" : "Incorrect"}
                </Badge>
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl border border-night-line bg-night/40 p-3">
                  <dt className="text-bone-faint">Your answer</dt>
                  <dd className={`mt-1 font-medium ${x.correct ? "text-leaf" : "text-clay"}`}>
                    {x.selectedOptionText ?? "Skipped"}
                  </dd>
                </div>
                <div className="rounded-xl border border-night-line bg-night/40 p-3">
                  <dt className="text-bone-faint">Correct answer</dt>
                  <dd className="mt-1 font-medium text-leaf">{x.correctOptionText}</dd>
                </div>
              </dl>

              {x.explanation && <p className="mt-4 text-sm leading-relaxed text-bone-dim">{x.explanation}</p>}
            </Panel>
          ))}
        </ul>
      </main>
    );
  }

  // Stage 1: Participant name entry
  if (!started) {
    return (
      <main className="mx-auto flex min-h-[80vh] max-w-xl items-center px-5 py-12">
        <Panel className="w-full p-8">
          <p className="font-display text-lg font-extrabold tracking-tight">
            eco<span className="text-leaf">quiz</span>
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <Badge className="bg-leaf/15 text-leaf">{quiz.topic}</Badge>
            <Badge className="bg-night-3 text-bone-dim">{quiz.difficulty}</Badge>
            <Badge className="bg-night-3 text-bone-dim">{quiz.numberOfQuestions} questions</Badge>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-3xl">{quiz.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-bone-dim">
            Enter your name below to start. No account or registration is required, and your score will be recorded
            for the quiz creator.
          </p>

          <form onSubmit={handleStart} className="mt-6 space-y-4">
            <Field
              id="participant-name"
              label="Your name"
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              placeholder="e.g., Alex Rivera"
              maxLength={60}
              required
              autoFocus
            />
            <ErrorNote>{nameError}</ErrorNote>
            <Button type="submit" className="w-full">
              Start quiz
            </Button>
          </form>
        </Panel>
      </main>
    );
  }

  // Stage 2: Taking the shared quiz
  const questions = quiz.questions;
  const total = questions.length;
  const q = questions[index];
  const answered = Object.keys(answers).length;
  const isLast = index === total - 1;

  return (
    <main className="mx-auto max-w-3xl px-5 pb-24 pt-10">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-leaf">Participant: {participantName}</p>
          <h1 className="mt-1 truncate font-display text-xl font-semibold sm:text-2xl">{quiz.title}</h1>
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
      </Panel>

      <div className="mt-6">
        <ErrorNote>{submitError}</ErrorNote>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setIndex(index - 1)} disabled={index === 0}>
          Previous
        </Button>
        <span className="text-sm text-bone-faint">
          {answered} of {total} answered
        </span>
        {isLast ? (
          <Button onClick={handleSubmit} disabled={submitting}>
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
