import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { Button, ErrorNote, PageHeader, PageLoader, Panel } from "../components/ui";

const assignmentLink = (shareToken) => `${window.location.origin}/assignment/${shareToken}`;
const displayDate = (value) => (value ? new Date(value).toLocaleString() : "No due date");

export default function QuizListPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedQuizId, setSelectedQuizId] = useState(null);
  const [dueAt, setDueAt] = useState("");
  const [creating, setCreating] = useState(false);
  const [copyError, setCopyError] = useState(null);
  const [expandedAssignmentId, setExpandedAssignmentId] = useState(null);
  const [results, setResults] = useState({});
  const [resultsLoading, setResultsLoading] = useState(null);
  const [resultsError, setResultsError] = useState(null);

  useEffect(() => {
    Promise.all([axiosClient.get("/quizzes"), axiosClient.get("/assignments")])
      .then(([quizResponse, assignmentResponse]) => {
        setQuizzes(quizResponse.data);
        setAssignments(assignmentResponse.data);
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load your quizzes and assignments."))
      .finally(() => setLoading(false));
  }, []);

  const createAssignment = async (quizId) => {
    setCreating(true);
    setError(null);
    setCopyError(null);
    try {
      const response = await axiosClient.post(`/assignments/quiz/${quizId}`, {
        dueAt: dueAt ? new Date(dueAt).toISOString() : null,
      });
      setAssignments((current) => [response.data, ...current]);
      setSelectedQuizId(null);
      setDueAt("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not create the assignment.");
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async (token) => {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(assignmentLink(token));
    } catch {
      setCopyError("Could not copy the link. Select and copy it manually.");
    }
  };

  const toggleResults = async (assignmentId) => {
    if (expandedAssignmentId === assignmentId) {
      setExpandedAssignmentId(null);
      return;
    }
    setExpandedAssignmentId(assignmentId);
    setResultsError(null);
    if (results[assignmentId]) return;

    setResultsLoading(assignmentId);
    try {
      const response = await axiosClient.get(`/assignments/${assignmentId}/results`);
      setResults((current) => ({ ...current, [assignmentId]: response.data.content }));
    } catch (err) {
      setResultsError(err.response?.data?.message || "Could not load assignment results.");
    } finally {
      setResultsLoading(null);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <PageHeader
        title="My quizzes"
        subtitle="Turn a generated quiz into a shareable assignment. Students sign in, submit once, and your results stay private."
        action={<Link to="/generate"><Button>Generate a quiz</Button></Link>}
      />

      <ErrorNote>{error}</ErrorNote>
      <ErrorNote>{copyError}</ErrorNote>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-semibold">Quizzes</h2>
        {quizzes.length === 0 ? (
          <Panel className="mt-4 p-6 text-bone-dim">Generate your first quiz to create an assignment.</Panel>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {quizzes.map((quiz) => (
              <Panel key={quiz.id} className="p-5">
                <h3 className="font-display text-lg font-semibold">{quiz.title}</h3>
                <p className="mt-1 text-sm text-bone-dim">
                  {quiz.topic} · {quiz.difficulty.toLowerCase()} · {quiz.numberOfQuestions} questions
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/quiz/${quiz.id}`}>
                    <Button variant="ghost">Preview</Button>
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setSelectedQuizId(selectedQuizId === quiz.id ? null : quiz.id);
                      setDueAt("");
                    }}
                  >
                    {selectedQuizId === quiz.id ? "Cancel" : "Create assignment"}
                  </Button>
                </div>
                {selectedQuizId === quiz.id && (
                  <form
                    className="mt-4 border-t border-night-line pt-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      createAssignment(quiz.id);
                    }}
                  >
                    <label htmlFor={`due-${quiz.id}`} className="mb-2 block text-sm text-bone-dim">
                      Due date and time (optional)
                    </label>
                    <input
                      id={`due-${quiz.id}`}
                      type="datetime-local"
                      value={dueAt}
                      onChange={(event) => setDueAt(event.target.value)}
                      className="w-full rounded-xl border border-night-line bg-night/60 px-4 py-3 text-bone focus:border-leaf focus:outline-none"
                    />
                    <Button type="submit" className="mt-3 w-full" disabled={creating}>
                      {creating ? "Creating link" : "Create share link"}
                    </Button>
                  </form>
                )}
              </Panel>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-semibold">Assignments</h2>
        {assignments.length === 0 ? (
          <Panel className="mt-4 p-6 text-bone-dim">Assignments you create will appear here.</Panel>
        ) : (
          <div className="mt-4 space-y-3">
            {assignments.map((assignment) => (
              <Panel key={assignment.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{assignment.quizTitle}</h3>
                    <p className="mt-1 text-sm text-bone-dim">Due: {displayDate(assignment.dueAt)}</p>
                    <p className="mt-1 text-sm text-bone-dim">
                      {assignment.submissionCount} submission{assignment.submissionCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" onClick={() => copyLink(assignment.shareToken)}>
                      Copy student link
                    </Button>
                    <Button variant="ghost" onClick={() => toggleResults(assignment.id)}>
                      {expandedAssignmentId === assignment.id ? "Hide results" : "View results"}
                    </Button>
                  </div>
                </div>
                <p className="mt-3 break-all rounded-lg bg-night/60 px-3 py-2 text-sm text-bone-faint">
                  {assignmentLink(assignment.shareToken)}
                </p>
                {expandedAssignmentId === assignment.id && (
                  <div className="mt-4 border-t border-night-line pt-4">
                    <ErrorNote>{resultsError}</ErrorNote>
                    {resultsLoading === assignment.id ? (
                      <p className="text-sm text-bone-dim">Loading results...</p>
                    ) : results[assignment.id]?.length ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="text-bone-faint">
                            <tr>
                              <th className="py-2 pr-4 font-medium">Student</th>
                              <th className="py-2 pr-4 font-medium">Score</th>
                              <th className="py-2 pr-4 font-medium">Submitted</th>
                            </tr>
                          </thead>
                          <tbody>
                            {results[assignment.id].map((result) => (
                              <tr key={`${result.studentUsername}-${result.submittedAt}`} className="border-t border-night-line">
                                <td className="py-3 pr-4">{result.studentUsername}</td>
                                <td className="py-3 pr-4">
                                  {result.correctAnswers}/{result.totalQuestions} ({Math.round(result.percentage)}%)
                                </td>
                                <td className="py-3 pr-4">{displayDate(result.submittedAt)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-sm text-bone-dim">No students have submitted yet.</p>
                    )}
                  </div>
                )}
              </Panel>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
