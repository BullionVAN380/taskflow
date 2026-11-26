import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Kanban,
  BarChart3,
  CalendarDays,
  Sparkles,
  ShieldCheck,
  Layers,
  Moon,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: BarChart3,
    title: 'Executive Productivity Dashboard',
    description:
      'Monitor total, completed, pending, and overdue tasks with interactive Recharts analytics and live activity feeds.',
  },
  {
    icon: Kanban,
    title: 'Drag & Drop Kanban Workflow',
    description:
      'Move tasks smoothly across To Do, In Progress, Under Review, and Completed with instant PostgreSQL persistence.',
  },
  {
    icon: Sparkles,
    title: 'Gemini AI Smart Planner',
    description:
      'Turn any project goal into a prioritized, deadline-aware action plan powered by Gemini 4 Hydrogen.',
  },
  {
    icon: CalendarDays,
    title: 'Deadlines & Calendar View',
    description:
      'Visualize every milestone on a clean monthly calendar and stay ahead of upcoming due dates.',
  },
  {
    icon: CheckCircle2,
    title: 'Project Progress Tracking',
    description:
      'Group tasks into projects and watch real-time completion percentages update automatically.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Workspace & Preferences',
    description:
      'JWT authentication, bcrypt password hashing, notification controls, and adaptive light/dark themes.',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-navy-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-navy-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-navy-800 text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-navy-900 dark:text-white">
              Task<span className="text-brand-600 dark:text-brand-400">Flow</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-navy-900"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-800"
              >
                Open Workspace <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-900"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-800"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-50/70 via-white to-white py-20 dark:from-navy-900 dark:via-navy-950 dark:to-navy-950 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-300">
              <Sparkles className="h-3.5 w-3.5" />
              Modern SaaS Workspace + Gemini AI Smart Planner
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-6xl">
              Organize work, hit deadlines, and{' '}
              <span className="bg-gradient-to-r from-navy-700 via-brand-600 to-brand-500 bg-clip-text text-transparent dark:from-brand-300 dark:to-indigo-300">
                ship faster
              </span>
              .
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              TaskFlow brings together tasks, projects, Kanban boards, deadline calendars, and
              AI-assisted planning in one crisp, distraction-free workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-3.5 text-sm font-semibold text-white shadow-card transition-all hover:bg-brand-800"
              >
                {user ? 'Go to Dashboard' : 'Create Free Workspace'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-navy-900 shadow-soft hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-900 dark:text-white dark:hover:bg-navy-800"
              >
                Try Demo Account
              </Link>
            </div>
          </div>

          {/* Preview Card */}
          <div className="mx-auto mt-16 max-w-5xl rounded-3xl border border-slate-200/80 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-navy-900 sm:p-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Total Tasks', value: '12', accent: 'text-navy-900 dark:text-white' },
                { label: 'Completed', value: '5', accent: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'In Progress', value: '4', accent: 'text-brand-700 dark:text-brand-400' },
                { label: 'On-Time Rate', value: '92%', accent: 'text-indigo-700 dark:text-indigo-300' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-navy-950/70"
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {kpi.label}
                  </p>
                  <p className={`mt-1 text-2xl font-bold ${kpi.accent}`}>{kpi.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
              Everything your team needs to stay in flow
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Built with React, Tailwind CSS, Express, PostgreSQL, Recharts, and Gemini AI.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card dark:border-slate-800 dark:bg-navy-900"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-navy-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        TaskFlow Smart Task Management Platform &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
