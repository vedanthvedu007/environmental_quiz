import { useMemo } from "react";

const W = 1440;
const H = 900;
const LINES = 22;

function buildLine(i) {
  const base = 40 + i * (H / LINES) * 0.95;
  const a1 = 26 + i * 2.2;
  const a2 = 12 + (i % 5) * 3;
  const pts = [];
  for (let x = -40; x <= W + 40; x += 24) {
    const y =
      base +
      a1 * Math.sin(x / 210 + i * 0.55) +
      a2 * Math.sin(x / 83 + i * 0.9) +
      40 * Math.sin(x / 520 + i * 0.2);
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return "M" + pts.join("L");
}

export default function Contours() {
  const lines = useMemo(() => Array.from({ length: LINES }, (_, i) => buildLine(i)), []);

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-night">
      <div
        className="absolute -top-1/3 left-1/4 h-[70vw] w-[70vw] rounded-full"
        style={{ background: "radial-gradient(closest-side, rgba(46,139,87,.26), transparent)" }}
      />
      <svg
        className="absolute -inset-[4%] h-[108%] w-[108%] animate-drift"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {lines.map((d, i) => {
          const major = i % 6 === 0;
          return (
            <path
              key={i}
              d={d}
              pathLength="1"
              strokeDasharray="1"
              className="animate-draw"
              style={{ strokeDashoffset: 1, animationDelay: `${i * 90}ms` }}
              stroke={major ? "#5BE585" : "#2A4A38"}
              strokeOpacity={major ? 0.5 : 0.45}
              strokeWidth={major ? 1.4 : 1}
            />
          );
        })}
      </svg>
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(to bottom, rgba(6,10,8,0) 35%, #060A08 100%)" }}
      />
    </div>
  );
}