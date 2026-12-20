import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import ShareQuizControls from "../components/ShareQuizControls";
import {
  Badge,
  Button,
  ErrorNote,
  PageHeader,
  PageLoader,
  Panel,
  Spinner,
  scoreSoft,
} from "../components/ui";

const duration = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

export default function CreatorQuizResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);

  const fetchResults = useCallback(async () => {
    const res = await axiosClient.get(`/quizzes/${id}/results`);
    return res.data;
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    fetchResults()
      .then((resData) => {
        if (cancelled) return;
        setData(resData);
        setLastUpdated(new Date());
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || "Could not load quiz results.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchResults]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const resData = await fetchResults();
      setData(resData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || "Could not load quiz results.");
    } finally {
      setRefreshing(false);
    }
  };

  if (loading && !data) return <PageLoader />;

  if (error && !data) {
    return (
      <main className="mx-auto max-w-3xl px-5 pt-16">
        <ErrorNote>{error}</ErrorNote>
        <Button variant="ghost" className="mt-4" onClick={() => navigate("/dashboard")}>
          Back to dashboard
        </Button>
      </main>
    );
  }

  const quizForShare = {
    id: data.quizId,
    published: data.published,
    shareCode: data.shareCode,
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="text-sm font-medium text-bone-dim transition hover:text-leaf"
        >
          ← Back to dashboard
        </button>
      </div>

      <PageHeader
        title={data.title}
        subtitle={`${data.topic} · ${data.difficulty.toLowerCase()} · ${data.totalQuestions} questions`}
        action={
          <div className="flex flex-wrap items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-bone-faint">
                Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            )}
            <Button variant="ghost" onClick={handleRefresh} disabled={refreshing}>
              {refreshing && <Spinner />}
              {refreshing ? "Refreshing" : "Refresh"}
            </Button>
          </div>
        }
      />

      <Panel className="mt-6 p-6">
        <ShareQuizControls
          quiz={quizForShare}
          onPublished={(updated) =>
            setData((prev) => ({
              ...prev,
              published: updated.published,
              shareCode: updated.shareCode,
              publishedAt: updated.publishedAt,
            }))
          }
        />
      </Panel>

      {error && (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Panel className="border-t-2 border-t-leaf/70 p-5">
          <p className="text-sm text-bone-faint">Total submissions</p>
          <p className="mt-2 font-display text-3xl font-semibold">{data.totalSubmissions}</p>
        </Panel>
        <Panel className="border-t-2 border-t-ember/70 p-5">
          <p className="text-sm text-bone-faint">Average score</p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {data.averagePercentage.toFixed(0)}%
            <span className="ml-2 text-sm font-normal text-bone-dim">
              ({data.averageScore.toFixed(1)} / {data.totalQuestions})
            </span>
          </p>
        </Panel>
        <Panel className="border-t-2 border-t-bone-dim/60 p-5">
          <p className="text-sm text-bone-faint">Highest score</p>
          <p className="mt-2 font-display text-3xl font-semibold">{data.highestPercentage.toFixed(0)}%</p>
        </Panel>
      </div>

      <Panel className="mt-6 overflow-hidden p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">Participant leaderboard</h2>
            <p className="mt-1 text-sm text-bone-dim">
              Ranked by percentage score, then fastest completion time.
            </p>
          </div>
        </div>

        {data.leaderboard.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-night-line bg-night/40 p-8 text-center">
            <p className="text-bone-dim">No participant submissions yet.</p>
            <p className="mt-1 text-xs text-bone-faint">
              Share your quiz link and click Refresh once participants submit their answers.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-night-line text-xs uppercase tracking-wide text-bone-faint">
                  <th className="py-3 pr-4">Rank</th>
                  <th className="py-3 pr-4">Participant</th>
                  <th className="py-3 pr-4">Score</th>
                  <th className="py-3 pr-4">Percentage</th>
                  <th className="py-3 pr-4">Time</th>
                  <th className="py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-night-line">
                {data.leaderboard.map((entry) => (
                  <tr key={entry.attemptId} className="hover:bg-night-3/40">
                    <td className="py-3.5 pr-4 font-display font-semibold text-leaf">#{entry.rank}</td>
                    <td className="py-3.5 pr-4 font-medium text-bone">{entry.participantName}</td>
                    <td className="py-3.5 pr-4 tabular-nums text-bone-dim">
                      {entry.score} / {entry.totalQuestions}
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge className={scoreSoft(entry.percentage)}>{entry.percentage.toFixed(0)}%</Badge>
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums text-bone-dim">
                      {entry.timeTakenSeconds != null ? duration(entry.timeTakenSeconds) : "—"}
                    </td>
                    <td className="py-3.5 text-xs text-bone-faint">
                      {new Date(entry.submittedAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </main>
  );
}
