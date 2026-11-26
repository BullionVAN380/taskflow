import { useState } from 'react';
import { Moon, Sun, Shield, BellRing } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';

export function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [prefs, setPrefs] = useState({
    notify_email: user?.notify_email ?? true,
    notify_deadlines: user?.notify_deadlines ?? true,
    notify_project_updates: user?.notify_project_updates ?? true,
    notify_weekly_digest: user?.notify_weekly_digest ?? false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleThemeChange = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      const res = await api.updateSettings({ theme: nextTheme });
      updateUser(res.user);
      toast.success(`Switched to ${nextTheme} mode.`);
    } catch (err) {
      toast.error(err.message || 'Could not save theme preference.');
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await api.updateSettings({ ...prefs, theme });
      updateUser(res.user);
      toast.success('Notification preferences saved.');
    } catch (err) {
      toast.error(err.message || 'Failed to update preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Appearance */}
      <Card>
        <h3 className="text-base font-bold text-navy-900 dark:text-white">Appearance</h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Choose between crisp light mode or low-glare navy dark mode.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleThemeChange('light')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              theme === 'light'
                ? 'border-brand-600 bg-brand-50/50 ring-2 ring-brand-500/20'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-navy-800'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-amber-500 shadow-sm">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-900 dark:text-white">Light Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Clean white & navy contrast</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleThemeChange('dark')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              theme === 'dark'
                ? 'border-brand-500 bg-brand-900/25 ring-2 ring-brand-500/30'
                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-navy-800'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-brand-300 shadow-sm">
              <Moon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-900 dark:text-white">Dark Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Deep navy & subtle purple</p>
            </div>
          </button>
        </div>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-brand-600" />
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            Notification Preferences
          </h3>
        </div>
        <form onSubmit={handleSavePrefs} className="mt-4 space-y-3">
          {[
            {
              key: 'notify_email',
              label: 'Email alerts',
              desc: 'Receive email summaries for important workspace activity.',
            },
            {
              key: 'notify_deadlines',
              label: 'Deadline reminders',
              desc: 'Get notified when high-priority tasks or due dates approach.',
            },
            {
              key: 'notify_project_updates',
              label: 'Project updates',
              desc: 'Track new projects and milestone completion status.',
            },
            {
              key: 'notify_weekly_digest',
              label: 'Weekly productivity digest',
              desc: 'Receive a Monday recap of completed tasks and velocity.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-100 p-3.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-navy-950/60"
            >
              <div>
                <p className="text-sm font-semibold text-navy-900 dark:text-white">{item.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                className="h-4 w-4 accent-brand-700"
              />
            </label>
          ))}
          <div className="flex justify-end pt-2">
            <Button type="submit" loading={savingPrefs}>
              Save Preferences
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password */}
      <Card>
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-brand-600" />
          <h3 className="text-base font-bold text-navy-900 dark:text-white">Change Password</h3>
        </div>
        <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Current Password
            </label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                New Password
              </label>
              <input
                type="password"
                required
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                placeholder="Min 8 characters"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={savingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
