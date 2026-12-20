import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import ShareQuizControls from "../components/ShareQuizControls";
import {
  Badge,
  Button,
  ErrorNote,
  PageHeader,
  PageLoader,
  Panel,
  Ring,
  scoreBar,
  scoreSoft,
  scoreText,
} from "../components/ui";

function Stat({ label, value, tone = "border-t-leaf/70" }) {
  return (
    <Panel className={`border-t-2 p-5 ${tone}`}>
      <p className="text-sm text-bone-faint">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
    </Panel>
  );
}

function Bar({ label, meta, value }) {
  return (
    <li className="py-3">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{label}</span>
        <span className="text-sm text-bone-faint">{meta}</span>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-night-3">
          <div className={`h-full rounded-full ${scoreBar(value)}`} style={{ width: `${Math.min(value, 100)}%` }} />
        </div>
        <span className="w-11 text-right text-sm font-semibold">{value.toFixed(0)}%</span>
      </div>
    </li>
  );
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function CreatedQuizzesPanel({ quizzes, onUpdateQuiz, navigate }) {
  if (!quizzes || quizzes.length === 0) return null;

  return (
    <Panel className="mt-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">My created quizzes</h2>
          <p className="mt-1 text-sm text-bone-dim">
            Publish a quiz to share its link, or open its participant leaderboard.
          </p>
        </div>
        <Button variant="ghost" className="px-4 py-2 text-xs" onClick={() => navigate("/generate")}>
          + Create quiz
        </Button>
      </div>

      <ul className="mt-4 divide-y divide-night-line">
        {quizzes.map((q) => (
          <li key={q.id} className="flex flex-col gap-3 py-4 first:pt-2 last:pb-0 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/quiz/${q.id}`)}
                  className="truncate text-left font-semibold text-bone transition hover:text-leaf"
                >
                  {q.title}
                </button>
                <Badge className={q.published ? "bg-leaf/15 text-leaf" : "bg-night-3 text-bone-faint"}>
                  {q.published ? "Published" : "Draft"}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-bone-faint">
                {q.topic} · {q.difficulty.toLowerCase()} · {plural(q.numberOfQuestions, "question")} ·{" "}
                {plural(q.totalSubmissions, "submission")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ShareQuizControls quiz={q} onPublished={onUpdateQuiz} compact />
              {!q.published && (
                <Button
                  type="button"
                  variant="ghost"
                  className="px-3.5 py-2 text-xs"
                  onClick={() => navigate(`/quiz/${q.id}/results`)}
                >
                  Results
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [myQuizzes, setMyQuizzes] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([axiosClient.get("/dashboard"), axiosClient.get("/quizzes/my")])
      .then(([dashRes, myRes]) => {
        setData(dashRes.data);
        setMyQuizzes(Array.isArray(myRes.data) ? myRes.data : []);
      })
      .catch(() => setError("Could not load your dashboard. Check that the backend is running, then refresh."));
  }, []);

  const handleQuizPublished = (updated) => {
    setMyQuizzes((prev) =>
      prev.map((item) =>
        item.id === updated.id
          ? {
              ...item,
              published: updated.published,
              shareCode: updated.shareCode,
              publishedAt: updated.publishedAt,
            }
          : item
      )
    );
  };

  const openAttempt = async (id) => {
    try {
      const r = await axiosClient.get(`/quizzes/attempts/${id}`);
      navigate("/result", { state: { result: r.data } });
    } catch {
      setError("Could not open that attempt.");
    }
  };

  if (error && !data)
    return (
      <div className="mx-auto max-w-3xl px-5 pt-16">
        <ErrorNote>{error}</ErrorNote>
      </div>
    );
  if (!data) return <PageLoader />;

  if (data.totalQuizzesAttempted === 0) {
    return (
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-16">
        <Panel className="p-10 text-center">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">No quizzes attempted yet</h1>
          <p className="mx-auto mt-4 max-w-md text-bone-dim">
            Finish your first quiz and your scores, weak topics and progress will show up here.
          </p>
          <Button className="mt-8" onClick={() => navigate("/generate")}>
            Start your first quiz
          </Button>
        </Panel>
        <CreatedQuizzesPanel quizzes={myQuizzes} onUpdateQuiz={handleQuizPublished} navigate={navigate} />
      </main>
    );
  }

  const n = data.totalQuizzesAttempted;
  const avg = Math.round(data.averageScorePercentage);
  const accuracy = data.totalQuestionsAnswered
    ? Math.round((data.totalCorrectAnswers / data.totalQuestionsAnswered) * 100)
    : 0;
  const message =
    avg >= 70
      ? "You are doing well. Try harder difficulty levels to keep improving."
      : avg >= 40
      ? "Solid progress. Review the weakest topics below to lift your average."
      : "Early days. Retake quizzes on your weakest topics to build confidence.";

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <PageHeader
        title="Dashboard"
        subtitle={`You have completed ${plural(n, "quiz")}. Here is how you are doing.`}
        action={<Button onClick={() => navigate("/generate")}>New quiz</Button>}
      />

      <div className="mt-8 grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel className="flex flex-col items-center justify-center p-8 text-center">
          <Ring value={avg} size={190} stroke={14}>
            <span className={`font-display text-5xl font-extrabold ${scoreText(avg)}`}>
              {avg}
              <span className="text-2xl text-bone-dim">%</span>
            </span>
            <span className="mt-1 text-xs text-bone-faint">average score</span>
          </Ring>
          <p className="mt-6 text-sm leading-relaxed text-bone-dim">{message}</p>
        </Panel>

        <div className="grid grid-cols-2 gap-4">
          <Stat label="Quizzes taken" value={n} />
          <Stat label="Best score" value={`${Math.round(data.bestScorePercentage)}%`} tone="border-t-ember/70" />
          <Stat label="Questions answered" value={data.totalQuestionsAnswered} tone="border-t-bone-dim/60" />
          <Stat label="Answer accuracy" value={`${accuracy}%`} tone="border-t-leaf/70" />
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel className="p-6">
          <h2 className="font-display text-xl font-semibold">Topics</h2>
          <p className="mt-1 text-sm text-bone-dim">Weakest first, so you know what to practise next.</p>
          <ul className="mt-4 divide-y divide-night-line">
            {data.topicPerformance.map((t) => (
              <Bar key={t.topic} label={t.topic} meta={plural(t.attemptCount, "attempt")} value={t.averagePercentage} />
            ))}
          </ul>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-6">
            <h2 className="font-display text-xl font-semibold">Difficulty</h2>
            <ul className="mt-3 divide-y divide-night-line">
              {data.difficultyPerformance.map((d) => (
                <Bar
                  key={d.difficulty}
                  label={d.difficulty[0] + d.difficulty.slice(1).toLowerCase()}
                  meta={plural(d.attemptCount, "attempt")}
                  value={d.averagePercentage}
                />
              ))}
            </ul>
          </Panel>

          <Panel className="p-6">
            <h2 className="font-display text-xl font-semibold">Recent quizzes</h2>
            <ul className="mt-3 space-y-2">
              {data.recentQuizzes.map((q) => (
                <li key={q.attemptId}>
                  <Panel
                    as="button"
                    interactive
                    onClick={() => openAttempt(q.attemptId)}
                    className="flex w-full items-center justify-between gap-3 p-3 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{q.title}</span>
                      <span className="block text-xs text-bone-faint">
                        {q.topic} on{" "}
                        {new Date(q.attemptedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                      </span>
                    </span>
                    <Badge className={scoreSoft(q.percentage)}>{q.percentage.toFixed(0)}%</Badge>
                  </Panel>
                </li>
              ))}
            </ul>
            {error && (
              <div className="mt-3">
                <ErrorNote>{error}</ErrorNote>
              </div>
            )}
          </Panel>
        </div>
      </div>

      <CreatedQuizzesPanel quizzes={myQuizzes} onUpdateQuiz={handleQuizPublished} navigate={navigate} />
    </main>
  );
}
