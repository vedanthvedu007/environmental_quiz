import { useEffect, useState } from "react";

export const scoreText = (v) => (v >= 70 ? "text-leaf" : v >= 40 ? "text-ember" : "text-clay");
export const scoreBar = (v) => (v >= 70 ? "bg-leaf" : v >= 40 ? "bg-ember" : "bg-clay");
export const scoreSoft = (v) =>
  v >= 70 ? "bg-leaf/15 text-leaf" : v >= 40 ? "bg-ember/15 text-ember" : "bg-clay/15 text-clay";

export function Panel({ as: Tag = "div", interactive = false, className = "", ...props }) {
  return (
    <Tag
      className={`rounded-2xl border border-night-line bg-night-2/70 backdrop-blur-sm ${
        interactive ? "transition hover:border-leaf/50 hover:bg-night-3/80" : ""
      } ${className}`}
      {...props}
    />
  );
}

export function Badge({ className = "", ...props }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
      {...props}
    />
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-xl text-bone-dim">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Spinner({ className = "" }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-bone-faint border-t-leaf ${className}`}
    />
  );
}

export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl border border-clay/40 bg-clay/10 px-4 py-3 text-sm text-bone">
      {children}
    </p>
  );
}

export function Button({ variant = "solid", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "solid"
      ? "bg-leaf text-night hover:bg-bone"
      : "border border-night-line bg-night-2/60 text-bone hover:border-leaf/60 hover:text-leaf";
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}

export function Field({ label, id, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-bone-dim">
        {label}
      </label>
      <input
        id={id}
        className="w-full rounded-xl border border-night-line bg-night/60 px-4 py-3 text-bone placeholder:text-bone-faint focus:border-leaf focus:outline-none"
        {...props}
      />
    </div>
  );
}

export function Segmented({ options, value, onChange, className = "" }) {
  return (
    <div role="tablist" className={`inline-flex rounded-xl border border-night-line bg-night/60 p-1 ${className}`}>
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            value === id ? "bg-leaf text-night" : "text-bone-dim hover:text-bone"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Ring({ value, size = 160, stroke = 12, children }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 80);
    return () => clearTimeout(t);
  }, []);

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = value >= 70 ? "#5BE585" : value >= 40 ? "#F2A154" : "#F0735A";
  const filled = (Math.min(Math.max(value, 0), 100) / 100) * c;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1E2D24" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={on ? c - filled : c}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.22,.8,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}