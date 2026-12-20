import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/", label: "My quizzes" },
  { to: "/generate", label: "New quiz" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/profile", label: "Profile" },
];

export default function NavBar() {
  const { isAuthenticated, username, role, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) return null;

  const links = role === "ADMIN" ? [...LINKS, { to: "/admin", label: "Admin" }] : LINKS;

  return (
    <header className="sticky top-0 z-50 border-b border-night-line bg-night/75 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <button
          onClick={() => navigate("/dashboard")}
          className="font-display text-lg font-extrabold tracking-tight text-bone"
        >
          eco<span className="text-leaf">quiz</span>
        </button>

        <nav className="scrollbar-hide flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `relative whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? "text-bone" : "text-bone-dim hover:text-bone"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  {isActive && <span className="absolute inset-x-3 -bottom-[15px] h-[2px] bg-leaf" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-5 sm:flex">
          <span className="text-sm text-bone-dim">{username}</span>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="text-sm font-medium text-clay transition-colors hover:text-bone"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}