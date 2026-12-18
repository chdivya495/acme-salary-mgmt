import { NavLink, Outlet } from "react-router-dom";
import { cn } from "../../lib/utils";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Building2,
  TrendingUp,
  Sparkles,
  LineChart,
} from "lucide-react";

const NAV = [
  { to: "/",             icon: LayoutDashboard, label: "Dashboard",    color: "from-blue-400 to-indigo-500" },
  { to: "/employees",    icon: Users,           label: "Employees",    color: "from-violet-400 to-purple-500" },
  { to: "/analytics",    icon: BarChart3,       label: "Analytics",    color: "from-cyan-400 to-blue-500" },
  { to: "/pay-insights", icon: LineChart,       label: "Pay Insights", color: "from-rose-400 to-pink-500" },
  { to: "/departments",  icon: Building2,       label: "Departments",  color: "from-emerald-400 to-teal-500" },
];

export default function Layout() {
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside
        className="flex flex-col w-64 shrink-0 relative overflow-hidden"
        style={{ background: "var(--gradient-sidebar)" }}
      >
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        {/* Logo */}
        <div className="relative flex items-center gap-3 px-6 py-6 border-b border-white/10">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-blue-600 shadow-lg shadow-indigo-500/30">
            <TrendingUp className="h-5 w-5 text-white" />
            <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 hover:opacity-100 transition-opacity" />
          </div>
          <div>
            <p className="font-bold text-white text-sm tracking-wide">ACME Corp</p>
            <p className="text-indigo-200/70 text-xs">HR Portal</p>
          </div>
          <Sparkles className="h-3.5 w-3.5 text-indigo-300/50 ml-auto" />
        </div>

        {/* Nav label */}
        <p className="relative px-6 pt-5 pb-2 text-[10px] font-semibold uppercase tracking-widest text-indigo-300/50">
          Navigation
        </p>

        {/* Nav */}
        <nav className="relative flex-1 px-3 space-y-1 overflow-y-auto scrollbar-thin">
          {NAV.map(({ to, icon: Icon, label, color }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-white/15 text-white shadow-lg shadow-black/10"
                    : "text-indigo-200/70 hover:bg-white/8 hover:text-white"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={cn(
                      "flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200",
                      isActive
                        ? `bg-gradient-to-br ${color} shadow-md`
                        : "bg-white/8 group-hover:bg-white/15"
                    )}
                  >
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <span className="flex-1">{label}</span>
                  {isActive && (
                    <div className="w-1.5 h-1.5 rounded-full bg-white/70" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="relative px-5 py-5 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 text-white text-xs font-bold">
              HR
            </div>
            <div>
              <p className="text-white text-xs font-medium">HR Manager</p>
              <p className="text-indigo-300/50 text-[10px]">hr@acme.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto scrollbar-thin bg-mesh">
        <Outlet />
      </main>
    </div>
  );
}
