import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { PREDEFINED_TOPICS } from "../constants/topics";
import { Button, ErrorNote, PageHeader, Panel, Segmented, Spinner } from "../components/ui";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const HINTS = {
  "Climate Change": "Causes, effects and the Paris Agreement",
  "Global Warming": "Greenhouse gases and rising temperature",
  "Renewable Energy": "Solar, wind, hydro and geothermal",
  Biodiversity: "Species, genes and ecosystems",
  Ecosystems: "Food webs and keystone species",
  Pollution: "Air, water, soil and plastics",
  "Water Conservation": "Freshwater use and how to save it",
  "Waste Management": "Reduce, reuse, recycle, landfill",
  Deforestation: "Forest loss and stored carbon",
  "Sustainable Development": "The 17 UN goals",
  "Air Pollution": "Particulates, ozone and health",
  "Ocean Pollution": "Plastic, acidification and runoff",
  "Wildlife Conservation": "Protected areas and endangered species",
  "Green Technology": "Clean tech and smart grids",
  "Environmental Health": "How surroundings affect people",
  "Carbon Footprint": "Measuring and cutting emissions",
};

const LEVELS = [
  { id: "EASY", name: "Easy", desc: "Definitions and basic facts", on: "border-leaf bg-leaf/10" },
  { id: "MEDIUM", name: "Medium", desc: "Cause and effect, applying ideas", on: "border-ember bg-ember/10" },
  { id: "HARD", name: "Hard", desc: "Scenarios, data and multi-step reasoning", on: "border-clay bg-clay/10" },
];

const FORMATS = [
  { id: "MCQ", name: "Standard quiz", desc: "Separate multiple-choice questions" },
  { id: "CASE_STUDY", name: "Case study", desc: "One long real-world case with 5 linked questions" },
];

const CASE_QUESTIONS = 5;

const STAGES = ["Reading your request", "Writing questions", "Checking every answer", "Almost ready"];

export default function GenerateQuizPage() {
  const navigate = useNavigate();

  const [source, setSource] = useState("topic");
  const [topicMode, setTopicMode] = useState("list");
  const [topic, setTopic] = useState(PREDEFINED_TOPICS[0]);
  const [customTopic, setCustomTopic] = useState("");
  const [file, setFile] = useState(null);
  const [format, setFormat] = useState("MCQ");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState(null);

  const isCase = format === "CASE_STUDY";
  const questionTotal = isCase ? CASE_QUESTIONS : count;
  const effectiveTopic = topicMode === "custom" ? customTopic.trim() : topic;
  const subject = source === "document" ? file?.name || "No file chosen" : effectiveTopic || "No topic chosen";

  useEffect(() => {
    if (!loading) return;
    setStage(0);
    const t = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 3000);
    return () => clearInterval(t);
  }, [loading]);

  const pickFile = (picked) => {
    if (!picked) return;
    const ext = picked.name.split(".").pop().toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(ext)) {
      setError("Only PDF, DOCX, TXT and MD files are supported.");
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setError("That file is larger than 5MB. Choose a smaller one.");
      return;
    }
    setError(null);
    setFile(picked);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (source === "topic" && !effectiveTopic) return setError("Choose a topic or type your own.");
    if (source === "topic" && effectiveTopic.length < 3) return setError("Type a topic of at least 3 characters.");
    if (source === "topic" && effectiveTopic.length > 100) return setError("The topic must be 100 characters or fewer.");
    if (source === "document" && !file) return setError("Choose a file to upload.");

    setLoading(true);
    try {
      let res;
      if (source === "topic") {
        res = await axiosClient.post("/quizzes/generate", {
          topic: effectiveTopic,
          difficulty,
          numberOfQuestions: questionTotal,
          questionType: format,
          language: "English",
        });
      } else {
        const form = new FormData();
        form.append("file", file);
        form.append("difficulty", difficulty);
        form.append("numberOfQuestions", questionTotal);
        form.append("questionType", format);
        form.append("language", "English");
        res = await axiosClient.post("/quizzes/generate-from-document", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }
      navigate(`/quiz/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate the quiz. The AI may be busy, so try again.");
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-lg items-center px-5">
        <Panel className="w-full p-8">
          <Spinner className="h-8 w-8" />
          <h2 className="mt-6 font-display text-2xl font-semibold">Building your quiz</h2>
          <p className="mt-2 text-bone-dim">
            {isCase
              ? `A ${difficulty.toLowerCase()} case study with ${CASE_QUESTIONS} questions`
              : `${count} ${difficulty.toLowerCase()} questions`}{" "}
            from {subject}.
          </p>
          <ul className="mt-6 space-y-2">
            {STAGES.map((s, i) => (
              <li
                key={s}
                className={`flex items-center gap-3 text-sm transition-colors ${
                  i < stage ? "text-bone-faint" : i === stage ? "text-bone" : "text-night-line"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    i < stage ? "bg-leaf-dim" : i === stage ? "bg-leaf" : "bg-night-line"
                  }`}
                />
                {s}
              </li>
            ))}
          </ul>
        </Panel>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <PageHeader title="New quiz" subtitle="Choose what to study, set the level, and we will write the questions." />

      <form onSubmit={handleSubmit} className="mt-8 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Panel className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">What to study</h2>
              <Segmented
                value={source}
                onChange={(v) => {
                  setSource(v);
                  setError(null);
                }}
                options={[
                  ["topic", "A topic"],
                  ["document", "My document"],
                ]}
              />
            </div>

            {source === "topic" ? (
              <>
                <div className="mt-5 flex items-center justify-between">
                  <p className="text-sm text-bone-dim">
                    {topicMode === "list"
                      ? "Pick one of the sixteen topics."
                      : "Type an environmental topic. Anything unrelated to the environment is rejected."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTopicMode(topicMode === "list" ? "custom" : "list")}
                    className="text-sm font-semibold text-leaf hover:text-bone"
                  >
                    {topicMode === "list" ? "Use my own topic" : "Back to the list"}
                  </button>
                </div>

                {topicMode === "list" ? (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {PREDEFINED_TOPICS.map((t) => (
                      <button
                        type="button"
                        key={t}
                        onClick={() => setTopic(t)}
                        aria-pressed={topic === t}
                        className={`rounded-xl border p-4 text-left transition ${
                          topic === t
                            ? "border-leaf bg-leaf/10"
                            : "border-night-line bg-night/40 hover:border-leaf/40"
                        }`}
                      >
                        <span className="block font-semibold">{t}</span>
                        <span className="mt-1 block text-sm text-bone-faint">{HINTS[t] || "Environmental topic"}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="For example: microplastics in freshwater lakes"
                    maxLength={100}
                    aria-label="Custom topic"
                    className="mt-4 w-full rounded-xl border border-night-line bg-night/60 px-4 py-3 text-bone placeholder:text-bone-faint focus:border-leaf focus:outline-none"
                  />
                )}
              </>
            ) : (
              <div className="mt-5">
                <label
                  htmlFor="doc-upload"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-night-line bg-night/40 px-6 py-12 text-center transition hover:border-leaf/60"
                >
                  {file ? (
                    <>
                      <span className="font-semibold">{file.name}</span>
                      <span className="mt-1 text-sm text-bone-faint">{(file.size / 1024).toFixed(0)} KB</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setFile(null);
                        }}
                        className="mt-3 text-sm font-semibold text-clay hover:text-bone"
                      >
                        Remove file
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold">Drop a file here, or click to browse</span>
                      <span className="mt-1 text-sm text-bone-faint">PDF, DOCX, TXT or MD, up to 5MB</span>
                    </>
                  )}
                </label>
                <input
                  id="doc-upload"
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="hidden"
                  onChange={(e) => pickFile(e.target.files?.[0])}
                />
                <p className="mt-3 text-sm text-bone-faint">
                  Questions are written only from your document, and it must be about the environment. Its text is
                  sent to the AI provider, so avoid confidential files.
                </p>
              </div>
            )}
          </Panel>

          <Panel className="p-6">
            <h2 className="font-display text-xl font-semibold">Quiz format</h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {FORMATS.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setFormat(f.id)}
                  aria-pressed={format === f.id}
                  className={`rounded-xl border p-4 text-left transition ${
                    format === f.id
                      ? "border-leaf bg-leaf/10"
                      : "border-night-line bg-night/40 hover:border-leaf/40"
                  }`}
                >
                  <span className="block font-semibold">{f.name}</span>
                  <span className="mt-1 block text-sm text-bone-faint">{f.desc}</span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel className="p-6">
            <h2 className="font-display text-xl font-semibold">Difficulty</h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {LEVELS.map((l) => (
                <button
                  type="button"
                  key={l.id}
                  onClick={() => setDifficulty(l.id)}
                  aria-pressed={difficulty === l.id}
                  className={`rounded-xl border p-4 text-left transition ${
                    difficulty === l.id ? l.on : "border-night-line bg-night/40 hover:border-leaf/40"
                  }`}
                >
                  <span className="block font-semibold">{l.name}</span>
                  <span className="mt-1 block text-sm text-bone-faint">{l.desc}</span>
                </button>
              ))}
            </div>
          </Panel>

          {!isCase && (
            <Panel className="p-6">
              <h2 className="font-display text-xl font-semibold">Length</h2>
              <div className="mt-4">
                <Segmented
                  value={count}
                  onChange={setCount}
                  options={[5, 10, 15, 20].map((n) => [n, `${n} questions`])}
                />
              </div>
            </Panel>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Panel className="p-6">
            <h2 className="font-display text-xl font-semibold">Your quiz</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-bone-faint">{source === "document" ? "Document" : "Topic"}</dt>
                <dd className="mt-0.5 break-words font-medium">{subject}</dd>
              </div>
              <div>
                <dt className="text-bone-faint">Difficulty</dt>
                <dd className="mt-0.5 font-medium">{LEVELS.find((l) => l.id === difficulty).name}</dd>
              </div>
              <div>
                <dt className="text-bone-faint">Questions</dt>
                <dd className="mt-0.5 font-medium">
                  {isCase ? `1 case study, ${CASE_QUESTIONS} questions` : `${count}, multiple choice`}
                </dd>
              </div>
            </dl>
            <div className="mt-6">
              <ErrorNote>{error}</ErrorNote>
            </div>
            <Button type="submit" className="mt-4 w-full">
              Generate quiz
            </Button>
            <p className="mt-3 text-center text-xs text-bone-faint">Larger quizzes take a little longer to write.</p>
          </Panel>
        </aside>
      </form>
    </main>
  );
}