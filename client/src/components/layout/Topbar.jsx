import { Link } from 'react-router-dom';
import { Menu, Moon, Sun, Bell, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { api } from '../../api/client.js';

export function Topbar({ title, onOpenMobileMenu, unreadCount, onOpenAiPlanner }) {
  const { user, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handleToggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    try {
      const res = await api.updateSettings({ theme: next });
      updateUser(res.user);
    } catch {
      // Keep local theme change even if offline
    }
  };

  const initials = (user?.full_name || 'TF')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-navy-900/90 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold tracking-tight text-navy-900 dark:text-white sm:text-xl">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenAiPlanner}
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:border-brand-700/60 dark:bg-brand-900/40 dark:text-brand-300 dark:hover:bg-brand-900/70"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">AI Smart Planner</span>
          <span className="sm:hidden">AI Plan</span>
        </button>

        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label="Toggle theme"
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-950 dark:text-slate-300 dark:hover:bg-navy-800"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <Link
          to="/notifications"
          aria-label="Notifications"
          className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-950 dark:text-slate-300 dark:hover:bg-navy-800"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to="/profile"
          className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 py-1 pl-1.5 pr-3 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-navy-950 dark:hover:bg-navy-800"
        >
          <div
            style={{ backgroundColor: user?.avatar_color || '#6D28D9' }}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white"
          >
            {initials}
          </div>
          <div className="hidden text-left md:block">
            <p className="text-xs font-semibold leading-none text-navy-900 dark:text-white">
              {user?.full_name}
            </p>
            <p className="mt-0.5 text-[11px] leading-none text-slate-500 dark:text-slate-400">
              {user?.role || 'Member'}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
