import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { Badge, Button, ErrorNote, Spinner } from "./ui";

export default function ShareQuizControls({ quiz, onPublished, compact = false }) {
  const navigate = useNavigate();
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const shareUrl = quiz?.shareCode ? `${window.location.origin}/share/${quiz.shareCode}` : "";

  const handlePublish = async () => {
    setPublishing(true);
    setError(null);
    try {
      const res = await axiosClient.post(`/quizzes/${quiz.id}/publish`);
      onPublished?.(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not publish this quiz.");
    } finally {
      setPublishing(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this shareable quiz link:", shareUrl);
    }
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {quiz.published && quiz.shareCode ? (
          <>
            <Button type="button" variant="ghost" className="px-3.5 py-2 text-xs" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy link"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="px-3.5 py-2 text-xs"
              onClick={() => navigate(`/quiz/${quiz.id}/results`)}
            >
              Results
            </Button>
          </>
        ) : (
          <Button
            type="button"
            className="px-3.5 py-2 text-xs"
            onClick={handlePublish}
            disabled={publishing}
          >
            {publishing && <Spinner className="h-3.5 w-3.5" />}
            {publishing ? "Publishing" : "Publish & Share"}
          </Button>
        )}
        {error && <span className="text-xs text-clay">{error}</span>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {quiz.published && quiz.shareCode ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Badge className="bg-leaf/15 text-leaf">Published</Badge>
              <span className="text-xs text-bone-faint">Anyone with this link can take the quiz</span>
            </div>
            <p className="mt-2 truncate rounded-lg border border-night-line bg-night/70 px-3 py-2 font-mono text-xs text-bone-dim">
              {shareUrl}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button type="button" onClick={handleCopy} className="px-4 py-2.5">
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(`/quiz/${quiz.id}/results`)}
              className="px-4 py-2.5"
            >
              View Results
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-bone">Share with others</p>
            <p className="mt-0.5 text-xs text-bone-dim">
              Publish this quiz to generate a unique link anyone can open without signing up.
            </p>
          </div>
          <Button type="button" onClick={handlePublish} disabled={publishing} className="shrink-0 px-5 py-2.5">
            {publishing && <Spinner />}
            {publishing ? "Publishing" : "Publish & Share Quiz"}
          </Button>
        </div>
      )}
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}
