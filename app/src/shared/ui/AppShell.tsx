import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAppStore } from "../lib/store";
import { MaterialIcon } from "./MaterialIcon";
import { ErrorBoundary } from "./ErrorBoundary";

interface NavItem {
  to: string;
  label: string;
  icon: string;
  dividerBefore?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Dashboard", icon: "dashboard" },
  { to: "/daily", label: "Daily", icon: "today" },
  { to: "/calendar", label: "Calendar", icon: "calendar_month" },
  { to: "/journal", label: "Journal", icon: "menu_book" },
  { to: "/projects", label: "Projects", icon: "tactic" },
  { to: "/areas", label: "Areas", icon: "category" },
  { to: "/workouts", label: "Workouts", icon: "fitness_center" },
  { to: "/nutrition", label: "Nutrition", icon: "restaurant" },
  { to: "/courses", label: "Courses", icon: "school" },
  { to: "/knowledge", label: "Knowledge", icon: "database" },
  { to: "/inbox", label: "Inbox", icon: "inbox", dividerBefore: true },
  { to: "/weekly-review", label: "Weekly Rev.", icon: "history" },
  { to: "/ai-chat", label: "AI Chat", icon: "smart_toy" },
  { to: "/templates", label: "Templates", icon: "description", dividerBefore: true },
  { to: "/archive", label: "Archive", icon: "archive" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

export function AppShell() {
  const { setCommandBarOpen } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Cmd/Ctrl+K opens command bar
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandBarOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setCommandBarOpen]);

  // No-op navigate usage to avoid unused var warning
  void navigate;

  return (
    <div className="flex h-full overflow-hidden bg-background text-on-surface">
      {/* Sidebar */}
      <aside
        className="fixed left-0 top-0 h-screen bg-surface border-r border-outline-variant flex flex-col z-20 overflow-y-auto"
        style={{ width: "224px" }}
      >
        <div className="flex flex-col gap-1 p-4 w-full h-full">
          {/* Logo */}
          <div className="mb-8 px-4 mt-2">
            <h1 className="text-primary tracking-tight font-bold" style={{ fontSize: 22, lineHeight: 1.3 }}>
              My Planner
            </h1>
            <p className="text-on-surface-variant mt-1" style={{ fontSize: 12 }}>
              Editorial Focus
            </p>
          </div>

          {/* Nav items */}
          <nav className="flex flex-col gap-1 w-full">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  isActive
                    ? "flex items-center gap-3 bg-primary text-on-primary rounded-full px-4 py-2 font-medium scale-95 transition-transform shadow-sm"
                    : `flex items-center gap-3 text-on-surface-variant hover:text-primary px-4 py-2 hover:bg-surface-container-high transition-colors duration-200 rounded-full${item.dividerBefore ? " mt-4" : ""}`
                }
                style={{ fontSize: 13, fontWeight: 500 }}
              >
                {({ isActive }) => (
                  <>
                    <MaterialIcon name={item.icon} size={18} filled={isActive} />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      {/* Right side: topbar + page */}
      <div
        className="flex flex-col flex-1 overflow-hidden"
        style={{ marginLeft: "224px" }}
      >
        {/* Topbar */}
        <header
          className="fixed top-0 right-0 bg-surface/80 backdrop-blur-md flex items-center justify-between z-10 border-b border-outline-variant/40"
          style={{ left: "224px", height: 56, padding: "0 24px" }}
        >
          {/* Search / AI bar */}
          <div className="relative group" style={{ width: 384 }}>
            <span
              className="material-symbols-outlined absolute text-outline pointer-events-none"
              style={{ left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 20 }}
            >
              search
            </span>
            <input
              className="w-full bg-surface-container-low border border-outline-variant/50 text-on-surface rounded-lg outline-none focus:border-primary/50 transition-colors"
              style={{ paddingLeft: 40, paddingRight: 16, paddingTop: 8, paddingBottom: 8, fontSize: 14 }}
              placeholder="Ask AI or search…"
              onFocus={() => setCommandBarOpen(true)}
              readOnly
            />
            <kbd
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-surface-container border border-outline-variant rounded px-1.5 py-0.5 text-on-surface-variant"
              style={{ fontSize: 11 }}
            >
              ⌘K
            </kbd>
          </div>

          {/* Trailing icons */}
          <div className="flex items-center gap-4">
            <button className="text-on-surface-variant hover:text-primary transition-colors hover:bg-surface-container-low p-2 rounded-full flex items-center justify-center">
              <MaterialIcon name="notifications" size={22} />
            </button>
            <button className="text-on-surface-variant hover:text-primary transition-colors hover:bg-surface-container-low p-2 rounded-full flex items-center justify-center">
              <MaterialIcon name="account_circle" size={24} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto" style={{ marginTop: 56 }}>
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
