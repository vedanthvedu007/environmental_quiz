import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { PREDEFINED_TOPICS } from "../constants/topics";
import { Button, ErrorNote, Field, Panel, Segmented, Spinner } from "../components/ui";

const STATS = [
  { value: "1.1°C", label: "rise in global average temperature since pre-industrial times", tone: "text-clay" },
  { value: "8M t", label: "of plastic enter the oceans every year", tone: "text-ember" },
  { value: "10%", label: "of global greenhouse gas emissions come from deforestation", tone: "text-leaf" },
  { value: "70%", label: "of freshwater withdrawals go to agriculture", tone: "text-bone" },
];

const FEATURES = [
  ["Fresh questions every time", "Generated on demand for your topic and level, never a fixed question bank."],
  ["Study from your own notes", "Upload a PDF, Word or text file and get questions based only on it."],
  ["Hints and explanations", "Ask for a nudge before you answer, and a plain explanation after."],
  ["Progress you can see", "Track scores by topic and difficulty, and compare yourself on the leaderboard."],
];

const STEPS = [
  ["Choose", "Pick a topic, type your own, or upload your notes."],
  ["Answer", "Work through the questions at your own pace. Hints are optional."],
  ["Review", "See your score, the correct answers and why they are correct."],
];

export default function LoginPage() {
  const location = useLocation();
  const [loginAs, setLoginAs] = useState("user");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await axiosClient.post("/auth/login", { username, password });
      const { token, username: name, role } = data;

      if (loginAs === "admin" && role !== "ADMIN") {
        setError("This account does not have admin access. Switch to Learner to sign in.");
        setLoading(false);
        return;
      }
      if (loginAs === "user" && role === "ADMIN") {
        setError("This is an admin account. Switch to Admin to sign in.");
        setLoading(false);
        return;
      }

      localStorage.setItem("token", token);
      localStorage.setItem("username", name);
      localStorage.setItem("role", role);
      window.location.href = role === "ADMIN" ? "/admin" : location.state?.from?.pathname || "/dashboard";
    } catch (err) {
      setError(err.response?.data?.message || "Incorrect username or password.");
      setLoading(false);
    }
  };

  return (
    <main>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-10 pt-12 lg:grid-cols-[1.3fr_1fr] lg:pt-20">
        <section>
          <p className="font-display text-lg font-extrabold tracking-tight">
            eco<span className="text-leaf">quiz</span>
          </p>
          <h1 className="mt-8 font-display text-[clamp(2.4rem,6.4vw,5rem)] font-extrabold leading-[0.98] tracking-tight">
            Quiz yourself on the planet.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-bone-dim">
            Pick a topic or upload your own notes. You get a fresh set of questions, instant scoring, and an
            explanation for every answer you miss.
          </p>
        </section>

        <Panel className="p-7 lg:sticky lg:top-24 lg:self-start">
          <Segmented
            className="w-full [&>button]:flex-1"
            value={loginAs}
            onChange={(v) => {
              setLoginAs(v);
              setError(null);
            }}
            options={[
              ["user", "Learner"],
              ["admin", "Admin"],
            ]}
          />
          <h2 className="mt-7 font-display text-2xl font-semibold">
            {loginAs === "admin" ? "Admin sign in" : "Welcome back"}
          </h2>
          <p className="mt-1 text-sm text-bone-dim">
            {loginAs === "admin"
              ? "Manage users, topics and platform statistics."
              : "Sign in to pick up where you left off."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <Field
              id="username"
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
            <Field
              id="password"
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <ErrorNote>{error}</ErrorNote>
            <Button type="submit" disabled={loading} className="w-full">
              {loading && <Spinner />}
              {loading ? "Signing in" : "Sign in"}
            </Button>
          </form>

          {loginAs === "user" && (
            <p className="mt-6 text-center text-sm text-bone-dim">
              New here?{" "}
              <Link to="/register" className="font-semibold text-leaf hover:text-bone">
                Create an account
              </Link>
            </p>
          )}
        </Panel>
      </div>

      <section className="mx-auto max-w-6xl px-5 py-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map((s) => (
            <Panel key={s.value} className="p-5">
              <p className={`font-display text-4xl font-extrabold ${s.tone}`}>{s.value}</p>
              <p className="mt-3 text-sm leading-snug text-bone-dim">{s.label}</p>
            </Panel>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="font-display text-3xl font-semibold tracking-tight">Built for studying, not scrolling</h2>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {FEATURES.map(([title, body]) => (
            <Panel key={title} interactive className="p-6">
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2 leading-relaxed text-bone-dim">{body}</p>
            </Panel>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-6">
        <h2 className="font-display text-xl font-semibold">Sixteen topics, or bring your own</h2>
        <div className="mt-5 flex flex-wrap gap-2.5">
          {PREDEFINED_TOPICS.map((t) => (
            <span
              key={t}
              className="rounded-full border border-night-line bg-night-2/60 px-4 py-2 text-sm text-bone-dim transition hover:border-leaf/50 hover:text-bone"
            >
              {t}
            </span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24 pt-14">
        <h2 className="font-display text-3xl font-semibold tracking-tight">How a session works</h2>
        <ol className="mt-8 grid gap-3 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <Panel as="li" key={title} className="p-6">
              <span className="font-display text-5xl font-extrabold text-leaf">{i + 1}</span>
              <h3 className="mt-4 text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-bone-dim">{body}</p>
            </Panel>
          ))}
        </ol>
      </section>
    </main>
  );
}