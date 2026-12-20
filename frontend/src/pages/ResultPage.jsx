import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import ShareQuizControls from "../components/ShareQuizControls";
import { Badge, Button, Panel, Ring, Segmented, Spinner, scoreText } from "../components/ui";

const duration = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

export default function ResultPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const result = state?.result;
  const [quiz, setQuiz] = useState(state?.quiz || null);

  const [filter, setFilter] = useState("all");
  const [explanations, setExplanations] = useState({});
  const [loadingId, setLoadingId] = useState(null);

  if (!result) {
    return (
      <main className="mx-auto max-w-xl px-5 pt-20">
        <Panel className="p-10 text-center">
          <h1 className="font-display text-2xl font-semibold">No result to show</h1>
          <p className="mt-3 text-bone-dim">Finish a quiz to see your results.</p>
          <div className="mt-8 flex justify-center gap-3">
            <Button onClick={() => navigate("/generate")}>New quiz</Button>
          </div>
        </Panel>
      </main>
    );
  }

  const all = Array.isArray(result.questionResults) ? result.questionResults : [];
  const shown = all.filter((x) => (filter === "all" ? true : filter === "correct" ? x.correct : !x.correct));
  const pct = result.percentage;

  const explain = async (x) => {
    setLoadingId(x.questionId);
    try {
      const r = await axiosClient.post("/ai/explain", { questionId: x.questionId, selectedOptionId: null });
      setExplanations((e) => ({ ...e, [x.questionId]: r.data.explanation }));
    } catch {
      setExplanations((e) => ({ ...e, [x.questionId]: "An explanation is not available right now." }));
    } finally {
      setLoadingId(null);
    }
  };

  const tiles = [
    ["Correct", result.correct, "text-leaf"],
    ["Incorrect", result.incorrect, "text-clay"],
    ["Time taken", result.timeTakenSeconds != null ? duration(result.timeTakenSeconds) : "n/a", "text-bone"],
  ];

  return (
    <main className="mx-auto max-w-4xl px-5 pb-24 pt-10">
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
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            {result.score} of {result.total} correct
          </h1>
          <p className="mt-2 text-bone-dim">{result.performanceSummary}</p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {tiles.map(([label, value, tone]) => (
              <div key={label} className="rounded-xl border border-night-line bg-night/40 p-4">
                <p className="text-xs text-bone-faint">{label}</p>
                <p className={`mt-1 font-display text-xl font-semibold ${tone}`}>{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => navigate("/generate")}>New quiz</Button>
          </div>
        </div>
      </Panel>

      {quiz && (
        <Panel className="mt-6 p-6">
          <ShareQuizControls quiz={quiz} onPublished={(updated) => setQuiz(updated)} />
        </Panel>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold">Review</h2>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            ["all", `All ${all.length}`],
            ["wrong", `Incorrect ${result.incorrect}`],
            ["correct", `Correct ${result.correct}`],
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

            <div className="mt-4">
              {explanations[x.questionId] ? (
                <div className="rounded-xl border border-leaf/30 bg-leaf/5 px-4 py-3 text-sm leading-relaxed">
                  {explanations[x.questionId]}
                </div>
              ) : (
                <Button variant="ghost" onClick={() => explain(x)} disabled={loadingId === x.questionId}>
                  {loadingId === x.questionId && <Spinner />}
                  {loadingId === x.questionId ? "Explaining" : "Explain in more detail"}
                </Button>
              )}
            </div>
          </Panel>
        ))}
      </ul>
    </main>
  );
}